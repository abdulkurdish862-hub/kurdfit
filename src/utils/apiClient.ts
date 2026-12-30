import { auth } from "../firebase";
import type { AppLanguage } from "../types/kurdFit";

export const CUSTOM_API_BASE_STORAGE_KEY = "kf_custom_api_base";

export interface ApiClientErrorOptions {
  status: number;
  code: "offline" | "timeout" | "http" | "network" | "invalid_base";
  userMessage: string;
  retryable: boolean;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiClientErrorOptions["code"];
  readonly userMessage: string;
  readonly retryable: boolean;

  constructor(opts: ApiClientErrorOptions) {
    super(opts.userMessage);
    this.name = "ApiClientError";
    this.status = opts.status;
    this.code = opts.code;
    this.userMessage = opts.userMessage;
    this.retryable = opts.retryable;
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

export function getLocalizedApiError(
  lang: AppLanguage,
  kind: "offline" | "timeout" | "rate_limit" | "server" | "network"
): string {
  const copy: Record<typeof kind, Record<AppLanguage, string>> = {
    offline: {
      ku: "هێڵی ئینتەرنێت نییە. تکایە پەیوەندییەکەت بپشکنە و دووبارە هەوڵبدەرەوە.",
      ar: "لا يوجد اتصال بالإنترنت. يرجى التحقق من الشبكة والمحاولة مجدداً.",
      en: "You appear to be offline. Check your connection and try again.",
    },
    timeout: {
      ku: "کاتی وەڵامدانەوەی سێرڤەر تەواو بوو. تکایە دووبارە هەوڵبدەرەوە.",
      ar: "انتهت مهلة استجابة الخادم. يرجى المحاولة مرة أخرى.",
      en: "The server request timed out. Please try again.",
    },
    rate_limit: {
      ku: "داواکارییەکانت زۆر خێران. تکایە چەند چرکەیەک چاوەڕوان بە.",
      ar: "طلباتك سريعة جداً. يرجى الانتظار بضع ثوانٍ.",
      en: "Too many requests. Please wait a few seconds and try again.",
    },
    server: {
      ku: "سێرڤەر بە شێوەیەکی کاتی قەرەباڵغە. تکایە کەمێکی تر هەوڵبدەرەوە.",
      ar: "الخادم مشغول مؤقتاً. يرجى المحاولة بعد قليل.",
      en: "Server is temporarily busy. Please try again shortly.",
    },
    network: {
      ku: "پەیوەندی بە سێرڤەر نەکرا. تکایە دڵنیابە لە ئینتەرنێتەکەت.",
      ar: "تعذر الاتصال بالخادم. يرجى التأكد من اتصالك بالإنترنت.",
      en: "Could not reach the server. Please check your internet connection.",
    },
  };
  return copy[kind][lang];
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
  maxRetries?: number;
  language?: AppLanguage;
  idempotencyKey?: string;
  skipAuth?: boolean;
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

export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<Response> {
  const {
    timeoutMs = 20_000,
    maxRetries = 2,
    language = "ku",
    idempotencyKey,
    skipAuth = false,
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

  let lastError: ApiClientError | null = null;
  const totalAttempts = Math.max(1, maxRetries + 1);

  for (let attempt = 1; attempt <= totalAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...rest,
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
      lastError = new ApiClientError({
        status: 0,
        code: isAbort ? "timeout" : "network",
        userMessage: getLocalizedApiError(language, isAbort ? "timeout" : "network"),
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
      code: "network",
      userMessage: getLocalizedApiError(language, "network"),
      retryable: true,
    })
  );
}
