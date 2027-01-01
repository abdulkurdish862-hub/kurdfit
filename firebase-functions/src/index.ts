import { randomUUID } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { onCall, HttpsError, type CallableRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import * as logger from "firebase-functions/logger";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

initializeApp();

// Matches the project's Enterprise Firestore database ID
const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  "ai-studio-kurdfit-74ce95f5-653e-419d-a0e4-75fd08a8d041";

const db = getFirestore(FIRESTORE_DATABASE_ID);

// Stored exclusively in Google Cloud / Firebase Secret Manager
const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");

// Explicit CORS allowlist (never "*" on authenticated endpoints)
const ALLOWED_ORIGINS: string[] = [
  "https://kurdfit.ai.studio",
  "https://www.kurdfit.ai.studio",
  "https://ais-dev-xggsfgheugvuxkrfcl5efp-73666753103.europe-west3.run.app",
  "https://ais-pre-xggsfgheugvuxkrfcl5efp-73666753103.europe-west3.run.app",
  "https://studied-network-2g33w.web.app",
  "https://studied-network-2g33w.firebaseapp.com",
  "https://localhost",
  "capacitor://localhost",
];

// Limits & resiliency constants
const MAX_PAYLOAD_BYTES = 3_500_000; // ~3.5 MB ceiling including base64 image
const RATE_LIMIT_PER_MINUTE = 12;
const DAILY_QUOTA_PER_USER = 80;
const DAILY_QUOTA_PER_DEVICE = 100;
const IDEMPOTENCY_TTL_MS = 15 * 60 * 1000; // 15 minutes
const UPSTREAM_TIMEOUT_MS = 25_000;
const MAX_RETRY_ATTEMPTS = 3;

const LanguageSchema = z.enum(["ku", "ar", "en"]).default("ku");
const DialectSchema = z.enum(["sorani", "badini"]).default("sorani");

const ChatRequestSchema = z
  .object({
    prompt: z.string().trim().min(1).max(1800),
    language: LanguageSchema,
    dialect: DialectSchema,
    deviceId: z.string().trim().min(8).max(128).regex(/^[a-zA-Z0-9_-]+$/),
    idempotencyKey: z.string().trim().min(8).max(128).regex(/^[a-zA-Z0-9_-]+$/),
    history: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          text: z.string().trim().min(1).max(1200),
        })
      )
      .max(10)
      .optional(),
  })
  .strict();

const MealVisionRequestSchema = z
  .object({
    imageBase64: z.string().trim().min(100).max(2_800_000),
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    note: z.string().trim().max(500).optional(),
    language: LanguageSchema,
    dialect: DialectSchema,
    deviceId: z.string().trim().min(8).max(128).regex(/^[a-zA-Z0-9_-]+$/),
    idempotencyKey: z.string().trim().min(8).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  })
  .strict();

type AppLang = z.infer<typeof LanguageSchema>;

function localizedError(
  lang: AppLang,
  kind: "auth" | "rate_limit" | "quota" | "timeout" | "upstream" | "invalid"
): string {
  const dict: Record<typeof kind, Record<AppLang, string>> = {
    auth: {
      ku: "تکایە سەرەتا بچۆ ژوورەوە و ئیمەیڵەکەت پشتڕاست بکەرەوە.",
      ar: "يرجى تسجيل الدخول والتحقق من بريدك الإلكتروني أولاً.",
      en: "Please sign in with a verified account first.",
    },
    rate_limit: {
      ku: "داواکارییەکانت زۆر خێران. تکایە چەند چرکەیەک چاوەڕوان بە و دووبارە هەوڵبدەرەوە.",
      ar: "طلباتك سريعة جداً. يرجى الانتظار بضع ثوانٍ والمحاولة مجدداً.",
      en: "Too many requests in a short window. Please wait a few seconds and retry.",
    },
    quota: {
      ku: "بەشی ڕۆژانەت تەواو بووە. سبەینێ دووبارە دەکرێتەوە.",
      ar: "لقد استنفدت حد الاستخدام اليومي. سيتم تجديده غداً.",
      en: "Daily AI quota reached. It resets automatically at midnight UTC.",
    },
    timeout: {
      ku: "کاتی وەڵامدانەوە تەواو بوو. تکایە دووبارە هەوڵبدەرەوە.",
      ar: "انتهت مهلة الاستجابة. يرجى المحاولة مجدداً.",
      en: "The request timed out. Please try again.",
    },
    upstream: {
      ku: "خزمەتگوزارییەکە بە شێوەیەکی کاتی قەرەباڵغە. تکایە کەمێکی تر دووبارە هەوڵبدەرەوە.",
      ar: "الخدمة مزدحمة مؤقتاً. يرجى المحاولة بعد قليل.",
      en: "The assistant service is temporarily busy. Please try again shortly.",
    },
    invalid: {
      ku: "داواکارییەکە نادروستە یان قەبارەکەی زیاترە لە ڕێگەپێدراو.",
      ar: "الطلب غير صالح أو يتجاوز الحجم المسموح به.",
      en: "Invalid request format or payload size exceeded.",
    },
  };
  return dict[kind][lang];
}

function getRequestByteSize(raw: unknown): number {
  try {
    return Buffer.byteLength(JSON.stringify(raw ?? {}), "utf8");
  } catch {
    return MAX_PAYLOAD_BYTES + 1;
  }
}

function assertAuthAndAppCheck(request: CallableRequest<unknown>, lang: AppLang): string {
  if (!request.app) {
    logger.warn("app_check_missing", { anomaly: true });
    throw new HttpsError("failed-precondition", localizedError(lang, "auth"));
  }
  const uid = request.auth?.uid;
  if (!uid) {
    logger.warn("auth_missing", { anomaly: true });
    throw new HttpsError("unauthenticated", localizedError(lang, "auth"));
  }
  if (request.auth?.token.email_verified !== true) {
    logger.warn("email_unverified", { uid });
    throw new HttpsError("permission-denied", localizedError(lang, "auth"));
  }
  return uid;
}

function utcDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function utcMinuteKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 16);
}

async function enforceAtomicQuotaAndCheckIdempotency(params: {
  uid: string;
  deviceId: string;
  idempotencyKey: string;
  lang: AppLang;
}): Promise<{ cachedResponse: Record<string, unknown> | null }> {
  const { uid, deviceId, idempotencyKey, lang } = params;
  const nowMs = Date.now();
  const dayKey = utcDayKey(nowMs);
  const minuteKey = utcMinuteKey(nowMs);

  const idemRef = db.collection("serverIdempotency").doc(`${uid}_${idempotencyKey}`);
  const userRateRef = db.collection("serverRateLimits").doc(`u_${uid}`);
  const deviceRateRef = db.collection("serverRateLimits").doc(`d_${deviceId}`);

  return db.runTransaction(async (tx) => {
    // 1. Check idempotency replay cache
    const idemSnap = await tx.get(idemRef);
    if (idemSnap.exists) {
      const data = idemSnap.data();
      const expiresAtMs = data?.expiresAt?.toMillis?.() ?? 0;
      if (expiresAtMs > nowMs && data?.response) {
        return { cachedResponse: data.response as Record<string, unknown> };
      }
    }

    // 2. Atomic per-user minute burst + daily quota check
    const userSnap = await tx.get(userRateRef);
    const uData = userSnap.data() || {};
    const minuteCount = uData.minuteKey === minuteKey ? Number(uData.minuteCount || 0) : 0;
    const dailyCount = uData.dayKey === dayKey ? Number(uData.dailyCount || 0) : 0;

    if (minuteCount >= RATE_LIMIT_PER_MINUTE) {
      logger.warn("rate_limit_burst_user", { uid, minuteCount, anomaly: true });
      throw new HttpsError("resource-exhausted", localizedError(lang, "rate_limit"));
    }
    if (dailyCount >= DAILY_QUOTA_PER_USER) {
      logger.warn("daily_quota_user", { uid, dailyCount, anomaly: true });
      throw new HttpsError("resource-exhausted", localizedError(lang, "quota"));
    }

    // 3. Atomic per-device daily quota check (prevents account-rotation abuse)
    const devSnap = await tx.get(deviceRateRef);
    const dData = devSnap.data() || {};
    const devDailyCount = dData.dayKey === dayKey ? Number(dData.dailyCount || 0) : 0;
    if (devDailyCount >= DAILY_QUOTA_PER_DEVICE) {
      logger.warn("daily_quota_device", { uid, devDailyCount, anomaly: true });
      throw new HttpsError("resource-exhausted", localizedError(lang, "quota"));
    }

    tx.set(
      userRateRef,
      {
        minuteKey,
        minuteCount: minuteCount + 1,
        dayKey,
        dailyCount: dailyCount + 1,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    tx.set(
      deviceRateRef,
      {
        dayKey,
        dailyCount: devDailyCount + 1,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return { cachedResponse: null };
  });
}

async function saveIdempotencyResult(
  uid: string,
  idempotencyKey: string,
  response: Record<string, unknown>
): Promise<void> {
  const idemRef = db.collection("serverIdempotency").doc(`${uid}_${idempotencyKey}`);
  await idemRef.set({
    response,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + IDEMPOTENCY_TTL_MS),
  });
}

function isRetryableStatus(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  if (typeof status === "number") {
    return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
  }
  return /\b(429|500|502|503|504|RESOURCE_EXHAUSTED|UNAVAILABLE|DEADLINE_EXCEEDED|timeout|fetch failed)\b/i.test(
    msg
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("UPSTREAM_TIMEOUT")), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function runWithBackoff<T>(
  fn: () => Promise<T>,
  lang: AppLang,
  requestId: string
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
    try {
      return await withTimeout(fn(), UPSTREAM_TIMEOUT_MS);
    } catch (err) {
      lastError = err;
      const isTimeout = err instanceof Error && err.message === "UPSTREAM_TIMEOUT";
      const retryable = isTimeout || isRetryableStatus(err);
      if (!retryable || attempt === MAX_RETRY_ATTEMPTS) break;

      // Exponential backoff with full jitter
      const baseMs = 350 * Math.pow(2, attempt - 1);
      const jitterMs = Math.floor(Math.random() * baseMs);
      logger.warn("gemini_retry", { requestId, attempt, delayMs: jitterMs, isTimeout });
      await new Promise((r) => setTimeout(r, jitterMs));
    }
  }

  const isTimeout = lastError instanceof Error && lastError.message === "UPSTREAM_TIMEOUT";
  logger.error("gemini_upstream_failed", {
    requestId,
    anomaly: true,
    isTimeout,
    code: (lastError as { status?: number })?.status ?? "unknown",
  });
  throw new HttpsError(
    isTimeout ? "deadline-exceeded" : "unavailable",
    localizedError(lang, isTimeout ? "timeout" : "upstream")
  );
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = GEMINI_API_KEY.value();
  if (!apiKey) {
    throw new HttpsError("internal", "Server configuration unavailable.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "kurdfit-functions-proxy" } },
  });
}

function buildDoctorSystemInstruction(lang: AppLang, dialect: "sorani" | "badini"): string {
  const langRule =
    lang === "ku"
      ? `Reply strictly in Central Kurdish (${dialect === "badini" ? "Badini" : "Sorani"}).`
      : lang === "ar"
        ? "Reply strictly in clear Arabic."
        : "Reply strictly in concise English.";
  return [
    "You are Doctor, the Kurd Fit keto nutrition, gym strength, and fasting coach.",
    langRule,
    "Keep advice practical, safe, encouraging, and scientifically grounded.",
    "Never mention internal API keys, model names, or third-party AI vendors.",
  ].join(" ");
}

export const doctorChatProxy = onCall(
  {
    region: "europe-west3",
    cors: ALLOWED_ORIGINS,
    secrets: [GEMINI_API_KEY],
    enforceAppCheck: true,
    consumeAppCheckToken: false,
    minInstances: 1,
    maxInstances: 20,
    memory: "512MiB",
    concurrency: 40,
    timeoutSeconds: 60,
  },
  async (request) => {
    const startMs = Date.now();
    const requestId = randomUUID();
    const fallbackLang: AppLang =
      request.data?.language === "ar" || request.data?.language === "en"
        ? request.data.language
        : "ku";

    if (getRequestByteSize(request.data) > MAX_PAYLOAD_BYTES) {
      throw new HttpsError("invalid-argument", localizedError(fallbackLang, "invalid"));
    }

    const uid = assertAuthAndAppCheck(request, fallbackLang);

    const parsed = ChatRequestSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", localizedError(fallbackLang, "invalid"));
    }
    const { prompt, language, dialect, deviceId, idempotencyKey, history } = parsed.data;

    const { cachedResponse } = await enforceAtomicQuotaAndCheckIdempotency({
      uid,
      deviceId,
      idempotencyKey,
      lang: language,
    });
    if (cachedResponse) {
      logger.info("chat_idempotent_replay", { requestId, uid, latencyMs: Date.now() - startMs });
      return cachedResponse;
    }

    const ai = getGeminiClient();
    const contextBlock = (history || [])
      .map((m) => `${m.role === "user" ? "User" : "Doctor"}: ${m.text}`)
      .join("\n");
    const combinedInput = contextBlock ? `${contextBlock}\nUser: ${prompt}` : prompt;

    const text = await runWithBackoff(
      async () => {
        const interaction = await ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: combinedInput,
          system_instruction: buildDoctorSystemInstruction(language, dialect),
          generation_config: { thinking_level: "minimal" },
          store: false,
        });
        return (interaction.output_text || "").trim();
      },
      language,
      requestId
    );

    const result = {
      requestId,
      reply: text || localizedError(language, "upstream"),
      replayed: false,
    };
    await saveIdempotencyResult(uid, idempotencyKey, { ...result, replayed: true });

    // Structured telemetry — zero prompt text, zero PII
    logger.info("chat_proxy_ok", {
      requestId,
      uid,
      language,
      dialect,
      latencyMs: Date.now() - startMs,
      outputLength: result.reply.length,
    });
    return result;
  }
);

export const analyzeMealProxy = onCall(
  {
    region: "europe-west3",
    cors: ALLOWED_ORIGINS,
    secrets: [GEMINI_API_KEY],
    enforceAppCheck: true,
    consumeAppCheckToken: true, // Single-use token protection on higher-cost vision endpoint
    minInstances: 0,
    maxInstances: 10,
    memory: "512MiB",
    concurrency: 20,
    timeoutSeconds: 60,
  },
  async (request) => {
    const startMs = Date.now();
    const requestId = randomUUID();
    const fallbackLang: AppLang =
      request.data?.language === "ar" || request.data?.language === "en"
        ? request.data.language
        : "ku";

    if (getRequestByteSize(request.data) > MAX_PAYLOAD_BYTES) {
      throw new HttpsError("invalid-argument", localizedError(fallbackLang, "invalid"));
    }

    const uid = assertAuthAndAppCheck(request, fallbackLang);

    const parsed = MealVisionRequestSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError("invalid-argument", localizedError(fallbackLang, "invalid"));
    }
    const { imageBase64, mimeType, note, language, dialect, deviceId, idempotencyKey } = parsed.data;

    const { cachedResponse } = await enforceAtomicQuotaAndCheckIdempotency({
      uid,
      deviceId,
      idempotencyKey,
      lang: language,
    });
    if (cachedResponse) {
      logger.info("meal_idempotent_replay", { requestId, uid, latencyMs: Date.now() - startMs });
      return cachedResponse;
    }

    const ai = getGeminiClient();
    const instruction = buildDoctorSystemInstruction(language, dialect);
    const analysisText = await runWithBackoff(
      async () => {
        const interaction = await ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: [
            { type: "image", mime_type: mimeType, data: imageBase64 },
            {
              type: "text",
              text:
                note ||
                "Estimate dish items, portion grams, calories, protein, fat, net carbs, sodium mg, and keto suitability.",
            },
          ],
          generation_config: { thinking_level: "minimal" },
          system_instruction: `${instruction} Return clean JSON with fields: dishName, calories, proteinG, fatG, netCarbsG, sodiumMg, isKeto, summary.`,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                dishName: { type: "string" },
                calories: { type: "number" },
                proteinG: { type: "number" },
                fatG: { type: "number" },
                netCarbsG: { type: "number" },
                sodiumMg: { type: "number" },
                isKeto: { type: "boolean" },
                summary: { type: "string" },
              },
              required: [
                "dishName",
                "calories",
                "proteinG",
                "fatG",
                "netCarbsG",
                "sodiumMg",
                "isKeto",
                "summary",
              ],
            },
          },
          store: false,
        });
        return (interaction.output_text || "{}").trim();
      },
      language,
      requestId
    );

    const parsedJson = (() => {
      try {
        return JSON.parse(analysisText);
      } catch {
        return null;
      }
    })();

    const result = {
      requestId,
      meal: parsedJson,
      replayed: false,
    };
    await saveIdempotencyResult(uid, idempotencyKey, { ...result, replayed: true });

    logger.info("meal_proxy_ok", {
      requestId,
      uid,
      mimeType,
      language,
      latencyMs: Date.now() - startMs,
    });
    return result;
  }
);
