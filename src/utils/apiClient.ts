import { auth, getAppCheckToken, isWebAppCheckConfigured } from "../firebase";
import type { AppLanguage } from "../types/kurdFit";

export const CUSTOM_API_BASE_STORAGE_KEY = "kf_custom_api_base";

// Strictly in-memory Admin Step-Up token (never persisted to localStorage/sessionStorage)
let adminStepupTokenMemory: string | null = null;

export function setAdminStepupToken(token: string | null): void {
  adminStepupTokenMemory = token && token.trim() ? token.trim() : null;
}

export function getAdminStepupToken(): string | null {
  return adminStepupTokenMemory;
}

export type ApiErrorKind =
  | "offline"
  | "cors_or_network"
  | "auth_appcheck"
  | "not_found"
  | "rate_limit"
  | "timeout"
  | "api_key_missing"
  | "server_error";

export interface ApiClientErrorOptions {
  status: number;
  code: ApiErrorKind;
  userMessage: string;
  retryable: boolean;
  serverCode?: string;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorKind;
  readonly userMessage: string;
  readonly retryable: boolean;
  readonly serverCode?: string;

  constructor(opts: ApiClientErrorOptions) {
    super(opts.userMessage);
    this.name = "ApiClientError";
    this.status = opts.status;
    this.code = opts.code;
    this.userMessage = opts.userMessage;
    this.retryable = opts.retryable;
    this.serverCode = opts.serverCode;
  }
}

export function sanitizeApiBase(raw: string | undefined | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  // Enforce HTTPS-only everywhere (no cleartext http:// allowed in APK or release builds)
  if (!/^https:\/\/[a-zA-Z0-9.-]+(:\d+)?(\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)?$/.test(trimmed)) {
    return "";
  }
  return trimmed;
}

export function getConfiguredApiBase(opts?: {
  envBase?: string;
  storedBase?: string | null;
}): string {
  const fromStorage =
    opts && "storedBase" in opts
      ? opts.storedBase
      : typeof window !== "undefined"
        ? (() => {
            try {
              return window.localStorage.getItem(CUSTOM_API_BASE_STORAGE_KEY);
            } catch {
              return null;
            }
          })()
        : null;

  const safeStorage = sanitizeApiBase(fromStorage);
  if (safeStorage) return safeStorage;

  const fromEnv =
    opts && "envBase" in opts
      ? opts.envBase
      : typeof import.meta !== "undefined"
        ? (import.meta.env?.VITE_API_BASE_URL as string | undefined)
        : undefined;

  return sanitizeApiBase(fromEnv);
}

export function resolveApiUrl(
  path: string,
  opts?: { envBase?: string; storedBase?: string | null }
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = getConfiguredApiBase(opts);
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function classifyApiFailure(
  status: number,
  serverCode?: string,
  isOffline = false,
  isAbort = false
): ApiErrorKind {
  if (isOffline) return "offline";
  const normalizedCode = (serverCode || "").toUpperCase();
  if (isAbort || status === 504 || normalizedCode === "TIMEOUT" || normalizedCode === "AI_TIMEOUT") {
    return "timeout";
  }
  if (normalizedCode === "API_KEY_MISSING") return "api_key_missing";
  if (status === 401 || status === 403 || normalizedCode === "AUTH_APPCHECK" || normalizedCode === "AUTH_UPSTREAM") {
    return "auth_appcheck";
  }
  if (status === 404 || normalizedCode === "ROUTE_NOT_FOUND") return "not_found";
  if (status === 429 || normalizedCode === "RATE_LIMITED") return "rate_limit";
  if (status >= 500) return "server_error";
  return "cors_or_network";
}

export function getLocalizedApiError(lang: AppLanguage, kind: ApiErrorKind): string {
  const copy: Record<ApiErrorKind, Record<AppLanguage, string>> = {
    offline: {
      ku: "هێڵی ئینتەرنێت نییە. تکایە پەیوەندییەکەت بپشکنە و دووبارە هەوڵبدەرەوە.",
      ar: "لا يوجد اتصال بالإنترنت. يرجى التحقق من الشبكة والمحاولة مجدداً.",
      en: "You appear to be offline. Check your connection and try again.",
    },
    cors_or_network: {
      ku: "پەیوەندی بە سێرڤەر نەکرا (کێشەی تۆڕ یان ڕێگەپێدانی دۆمەین). تکایە دووبارە هەوڵبدەرەوە.",
      ar: "تعذر الاتصال بالخادم (مشكلة في الشبكة أو إذن النطاق). يرجى المحاولة مجدداً.",
      en: "Could not reach the server (network or CORS origin block). Please try again.",
    },
    auth_appcheck: {
      ku: "پشتڕاستکردنەوەی هەژمار یان ئاسایش (Auth / App Check) سەرکەوتوو نەبوو. تکایە دووبارە بچۆ ژوورەوە.",
      ar: "فشل التحقق من الحساب أو الأمان (Auth / App Check). يرجى تسجيل الدخول مجدداً.",
      en: "Authentication or App Check verification failed (401/403). Please sign in again.",
    },
    not_found: {
      ku: "ناونیشانی خزمەتگوزارییەکە نەدۆزرایەوە (404). تکایە ئەپەکە نوێ بکەرەوە.",
      ar: "لم يتم العثور على مسار الخدمة (404). يرجى تحديث الصفحة.",
      en: "The requested service route was not found (404). Please refresh the app.",
    },
    rate_limit: {
      ku: "داواکارییەکانت زۆر خێران یان سنووری کاتی پڕ بووە (429). تکایە چەند چرکەیەک چاوەڕوان بە.",
      ar: "طلباتك سريعة جداً أو تم بلوغ الحد المؤقت (429). يرجى الانتظار بضع ثوانٍ.",
      en: "Too many requests or temporary quota limit (429). Please wait a few seconds.",
    },
    timeout: {
      ku: "کاتی وەڵامدانەوەی سێرڤەر تەواو بوو. تکایە دوگمەی دووبارە هەوڵدانەوە دابگرە.",
      ar: "انتهت مهلة استجابة الخادم. يرجى الضغط على إعادة المحاولة.",
      en: "The server request timed out. Please press Retry.",
    },
    api_key_missing: {
      ku: "بزوێنەری زیرەکی دکتۆر لەسەر سێرڤەر هێشتا چالاک نەکراوە. تکایە پەیوەندی بە ئادمینەوە بکە.",
      ar: "محرك الدكتور الذكي غير مهيأ على الخادم بعد. يرجى التواصل مع الإدارة.",
      en: "Doctor AI is not configured on the server yet. Please contact the admin.",
    },
    server_error: {
      ku: "سێرڤەر تووشی کێشەیەکی کاتی بوو (5xx). تکایە کەمێکی تر دووبارە هەوڵبدەرەوە.",
      ar: "واجه الخادم خطأً مؤقتاً (5xx). يرجى المحاولة مرة أخرى بعد قليل.",
      en: "The server hit a temporary outage (5xx). Please try again shortly.",
    },
  };
  return copy[kind][lang];
}

export function isRetryableKind(kind: ApiErrorKind): boolean {
  return (
    kind === "offline" ||
    kind === "cors_or_network" ||
    kind === "rate_limit" ||
    kind === "timeout" ||
    kind === "server_error"
  );
}

export async function parseApiErrorResponse(
  res: Response,
  language: AppLanguage = "ku"
): Promise<ApiClientError> {
  let serverError = "";
  let serverCode = "";
  let serverRetryable: boolean | undefined;
  try {
    const data = (await res.clone().json()) as {
      error?: unknown;
      code?: unknown;
      retryable?: unknown;
    };
    if (typeof data?.error === "string") serverError = data.error.trim();
    if (typeof data?.code === "string") serverCode = data.code.trim();
    if (typeof data?.retryable === "boolean") serverRetryable = data.retryable;
  } catch {
    // Non-JSON response body (e.g. HTML 404/502 proxy page)
  }

  const kind = classifyApiFailure(res.status, serverCode);
  // Prefer localized message for known HTTP/code categories so users never see raw English proxy errors
  const useServerMsg =
    Boolean(serverError) &&
    language === "en" &&
    kind !== "cors_or_network";

  return new ApiClientError({
    status: res.status,
    code: kind,
    userMessage: useServerMsg
      ? serverError
      : serverError && /[\u0600-\u06FF]/.test(serverError) && language !== "en"
        ? serverError
        : getLocalizedApiError(language, kind),
    retryable: serverRetryable ?? isRetryableKind(kind),
    serverCode: serverCode || undefined,
  });
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  maxRetries?: number;
  language?: AppLanguage;
  idempotencyKey?: string;
  skipAuth?: boolean;
  skipAppCheck?: boolean;
  /** Coalesce concurrent identical in-flight requests (default: true). */
  dedupe?: boolean;
  /** Optional hook for unit tests to supply a custom fetch implementation. */
  fetchImpl?: typeof fetch;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

export function computeBackoffDelayMs(attempt: number, rng: () => number = Math.random): number {
  const base = Math.min(4000, 350 * Math.pow(2, Math.max(0, attempt - 1)));
  return Math.floor(rng() * base);
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

// Coalesce identical concurrent in-flight requests to prevent duplicate upstream calls
const inFlightRequests = new Map<string, Promise<Response>>();

function buildDedupeKey(method: string, url: string, body: BodyInit | null | undefined): string {
  const bodyKey = typeof body === "string" ? body : body ? `[${body.constructor?.name || "body"}]` : "";
  return `${method.toUpperCase()}::${url}::${bodyKey}`;
}

export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<Response> {
  const {
    timeoutMs = 20_000,
    maxRetries = 2,
    language = "ku",
    idempotencyKey,
    skipAuth = false,
    skipAppCheck = false,
    dedupe = true,
    fetchImpl,
    headers: rawHeaders,
    ...rest
  } = options;

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new ApiClientError({
      status: 0,
      code: "offline",
      userMessage: getLocalizedApiError(language, "offline"),
      retryable: true,
    });
  }

  const url = resolveApiUrl(path);
  const method = (rest.method || "GET").toUpperCase();
  const dedupeKey = dedupe ? buildDedupeKey(method, url, rest.body) : "";

  if (dedupe && inFlightRequests.has(dedupeKey)) {
    const sharedPromise = inFlightRequests.get(dedupeKey)!;
    const sharedRes = await sharedPromise;
    return sharedRes.clone();
  }

  const execute = async (): Promise<Response> => {
    const headers = new Headers(rawHeaders || {});
    if (!headers.has("X-Requested-With")) {
      headers.set("X-Requested-With", "KurdFit-Client");
    }
    if (idempotencyKey && !headers.has("X-Idempotency-Key")) {
      headers.set("X-Idempotency-Key", idempotencyKey);
    }
    if (!skipAuth && !headers.has("Authorization") && auth?.currentUser) {
      try {
        const token = await auth.currentUser.getIdToken();
        if (token) headers.set("Authorization", `Bearer ${token}`);
      } catch {
        // Allow server to enforce auth gracefully without crashing client
      }
    }
    if (!skipAppCheck && !headers.has("X-Firebase-AppCheck") && isWebAppCheckConfigured()) {
      const appCheckToken = await getAppCheckToken();
      if (appCheckToken) {
        headers.set("X-Firebase-AppCheck", appCheckToken);
      }
    }

    if (!headers.has("X-Admin-Stepup") && adminStepupTokenMemory) {
      headers.set("X-Admin-Stepup", adminStepupTokenMemory);
    }

    const doFetch = fetchImpl || fetch;
    let lastError: ApiClientError | null = null;
    const totalAttempts = Math.max(1, maxRetries + 1);

    for (let attempt = 1; attempt <= totalAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await doFetch(url, {
          ...rest,
          credentials: rest.credentials ?? "include",
          headers,
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (isRetryableStatus(res.status) && attempt < totalAttempts) {
          await sleep(computeBackoffDelayMs(attempt));
          continue;
        }
        return res;
      } catch (err) {
        clearTimeout(timer);
        const isAbort = err instanceof Error && err.name === "AbortError";
        const kind = classifyApiFailure(0, undefined, false, isAbort);
        lastError = new ApiClientError({
          status: 0,
          code: kind,
          userMessage: getLocalizedApiError(language, kind),
          retryable: true,
        });
        if (attempt < totalAttempts) {
          await sleep(computeBackoffDelayMs(attempt));
          continue;
        }
      }
    }

    throw (
      lastError ||
      new ApiClientError({
        status: 0,
        code: "cors_or_network",
        userMessage: getLocalizedApiError(language, "cors_or_network"),
        retryable: true,
      })
    );
  };

  if (!dedupe) {
    return execute();
  }

  const promise = execute().finally(() => {
    inFlightRequests.delete(dedupeKey);
  });
  inFlightRequests.set(dedupeKey, promise);
  const res = await promise;
  return res.clone();
}

export interface DoctorDiagnosticCheck {
  name: string;
  ok: boolean;
  httpStatus: number;
  kind: ApiErrorKind | "ok";
  latencyMs: number;
  detail: string;
}

export interface DoctorDiagnosticsReport {
  checkedAtIso: string;
  apiBase: string;
  origin: string;
  appCheckConfigured: boolean;
  aiConfigured: boolean;
  corsOriginAllowed: boolean | null;
  checks: DoctorDiagnosticCheck[];
}

/**
 * Dev/admin-only connectivity probe that clearly distinguishes 401/403 (auth/App Check),
 * 404 (wrong route), 429 (quota/rate limit), 5xx (upstream), timeout, and CORS/network blocks.
 */
export async function runDoctorDiagnostics(
  language: AppLanguage = "ku"
): Promise<DoctorDiagnosticsReport> {
  const apiBase = getConfiguredApiBase() || "(same-origin)";
  const origin = typeof window !== "undefined" ? window.location.origin : "server";
  const appCheckConfigured = isWebAppCheckConfigured();
  const checks: DoctorDiagnosticCheck[] = [];
  let aiConfigured = false;
  let corsOriginAllowed: boolean | null = null;

  const probe = async (name: string, path: string): Promise<Record<string, unknown> | null> => {
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      const res = await apiFetch(path, {
        method: "GET",
        language,
        timeoutMs: 8_000,
        maxRetries: 0,
        dedupe: false,
      });
      const latencyMs = Math.round(
        (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0
      );
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        checks.push({
          name,
          ok: true,
          httpStatus: res.status,
          kind: "ok",
          latencyMs,
          detail: `HTTP ${res.status} (${latencyMs}ms)`,
        });
        return data;
      }
      const parsed = await parseApiErrorResponse(res, language);
      checks.push({
        name,
        ok: false,
        httpStatus: res.status,
        kind: parsed.code,
        latencyMs,
        detail: `HTTP ${res.status} [${parsed.code}] — ${parsed.userMessage}`,
      });
      return null;
    } catch (err) {
      const latencyMs = Math.round(
        (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0
      );
      const apiErr =
        err instanceof ApiClientError
          ? err
          : new ApiClientError({
              status: 0,
              code: "cors_or_network",
              userMessage: getLocalizedApiError(language, "cors_or_network"),
              retryable: true,
            });
      checks.push({
        name,
        ok: false,
        httpStatus: apiErr.status,
        kind: apiErr.code,
        latencyMs,
        detail: `${apiErr.code} (${latencyMs}ms) — ${apiErr.userMessage}`,
      });
      return null;
    }
  };

  const health = await probe("GET /api/health", "/api/health");
  if (health) {
    aiConfigured = Boolean(health.aiConfigured);
    if (typeof health.corsOriginAllowed === "boolean") {
      corsOriginAllowed = health.corsOriginAllowed;
    }
  }
  const quota = await probe("GET /api/ai/quota", "/api/ai/quota");
  if (quota && typeof quota.aiAvailable === "boolean") {
    aiConfigured = aiConfigured || quota.aiAvailable;
  }

  return {
    checkedAtIso: new Date().toISOString(),
    apiBase,
    origin,
    appCheckConfigured,
    aiConfigured,
    corsOriginAllowed,
    checks,
  };
}
