import type { AiChatMessage, AppLanguage } from "../types/kurdFit";

export interface DoctorChatThread {
  id: string;
  title: string;
  mode: "coach" | "drill" | "motivation";
  messages: AiChatMessage[];
  createdAt: string;
  updatedAt: string;
}

const HISTORY_PREFIX = "kurd_fit_doctor_history_v1_";
const MAX_THREADS = 40;
const MAX_MESSAGES_PER_THREAD = 120;

export function makeHistoryStorageKey(accountId?: string | null): string {
  const safe = (accountId || "guest").trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "_").slice(0, 120);
  return `${HISTORY_PREFIX}${safe}`;
}

export function buildWelcomeMessage(language: AppLanguage): AiChatMessage {
  return {
    id: "welcome-cloudee",
    role: "assistant",
    text:
      language === "ar"
        ? "مرحباً! أنا دكتور — مدربك الذكي في كورد فيت. أخبرني ماذا أكلت أو شربت، امسح طبقك، أو اطلب مني أي نصيحة كيتو وتمارين. يتم حفظ جميع محادثاتك تلقائياً."
        : language === "en"
          ? "Hi! I am Doctor — your smart Kurd Fit AI coach. Tell me what you ate or drank, scan a plate, or ask any keto & workout question. Every conversation is saved automatically in History."
          : "سڵاو! من دکتۆرم — یارمەتیدەر و ڕاهێنەری زیرەکی کورد فیت. بڵێ چیت خوارد یان خواردەوە، وێنەی قاپ سکان بکە، یان پرسیار دەربارەی کیتۆ و وەرزش بکە. هەموو قسەکانت بە شێوەی خۆکار لە مێژوو سەیڤ دەکرێن.",
    auraLine:
      language === "ar"
        ? "حفظ تلقائي للمحادثات · 1-CLICK CONFIRMATION"
        : language === "en"
          ? "AUTO-SAVED HISTORY · 1-CLICK CONFIRMATION"
          : "سەیڤکردنی خۆکاری مێژوو · پشتڕاستکردنەوەی ١-کلیک",
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  };
}

export function deriveThreadTitle(messages: AiChatMessage[], language: AppLanguage): string {
  const firstUser = messages.find((m) => m.role === "user" && m.text.trim().length > 0);
  if (!firstUser) {
    return language === "ar" ? "محادثة جديدة" : language === "en" ? "New Chat" : "گفتوگۆی نوێ";
  }
  const clean = firstUser.text.trim().replace(/\s+/g, " ");
  return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean;
}

export function createChatThread(
  language: AppLanguage,
  mode: DoctorChatThread["mode"] = "coach",
  nowIso: string = new Date().toISOString()
): DoctorChatThread {
  const id = `thr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const welcome = buildWelcomeMessage(language);
  return {
    id,
    title: deriveThreadTitle([welcome], language),
    mode,
    messages: [welcome],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function upsertThreadMessages(
  threads: DoctorChatThread[],
  threadId: string,
  messages: AiChatMessage[],
  mode: DoctorChatThread["mode"],
  language: AppLanguage,
  nowIso: string = new Date().toISOString()
): DoctorChatThread[] {
  const trimmedMessages = messages.slice(-MAX_MESSAGES_PER_THREAD);
  const title = deriveThreadTitle(trimmedMessages, language);
  const existing = threads.find((t) => t.id === threadId);

  const updatedThread: DoctorChatThread = existing
    ? {
        ...existing,
        title,
        mode,
        messages: trimmedMessages,
        updatedAt: nowIso,
      }
    : {
        id: threadId,
        title,
        mode,
        messages: trimmedMessages,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

  const others = threads.filter((t) => t.id !== threadId);
  return [updatedThread, ...others].slice(0, MAX_THREADS);
}

export function deleteChatThread(
  threads: DoctorChatThread[],
  threadId: string
): DoctorChatThread[] {
  return threads.filter((t) => t.id !== threadId);
}

export function loadChatThreads(accountId?: string | null): DoctorChatThread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(makeHistoryStorageKey(accountId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (t): t is DoctorChatThread =>
          Boolean(t && typeof t === "object" && typeof t.id === "string" && Array.isArray(t.messages))
      )
      .slice(0, MAX_THREADS);
  } catch {
    return [];
  }
}

export function saveChatThreads(accountId: string | null | undefined, threads: DoctorChatThread[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      makeHistoryStorageKey(accountId),
      JSON.stringify(threads.slice(0, MAX_THREADS))
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}
