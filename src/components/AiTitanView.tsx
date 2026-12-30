import { useState, useRef, useMemo, useEffect, type ChangeEvent, type FormEvent } from "react";
import { motion } from "framer-motion";
import { useGlobalAudio } from "../contexts/AudioPlayerContext";
import { apiFetch } from "../utils/apiClient";
import {
  Send,
  Camera,
  Flame,
  ShieldCheck,
  Check,
  Sparkles,
  Loader2,
  AlertCircle,
  AlertTriangle,
  HeartHandshake,
  Scale,
  FlaskConical,
} from "lucide-react";
import { CloudeeAvatar } from "./CloudeeAvatar";
import { BotanicalPetalDiagram } from "./BotanicalPetalDiagram";
import { MacroDonutChart } from "./MacroDonutChart";
import {
  DEMO_HYBRID_PLATE,
  calculateHybridPlate,
  type DetectedFoodItem,
  type DietMode,
} from "../utils/hybridFoodScanner";
import { CREATOR_QUESTION_RE, getCreatorReplyForLocale } from "../utils/i18n";
import type {
  AiActionProposal,
  AiChatMessage,
  AppLanguage,
  CloudeeMood,
  KurdishDialect,
  MealEntry,
  NavTab,
  TierMode,
  UserProfile,
} from "../types/kurdFit";

interface AiTitanViewProps {
  language: AppLanguage;
  dialect: KurdishDialect;
  tier: TierMode;
  profile: UserProfile;
  totalCalories: number;
  totalNetCarbsG: number;
  waterMl: number;
  onApplyAction: (action: AiActionProposal) => void;
  onLogMeal: (meal: Omit<MealEntry, "id" | "timestamp">) => void;
  onNavigateTab: (tab: NavTab) => void;
}

export function AiTitanView({
  language,
  dialect,
  tier,
  profile,
  totalCalories,
  totalNetCarbsG,
  waterMl,
  onApplyAction,
  onLogMeal,
}: AiTitanViewProps) {
  const isKu = language === "ku";
  const isDarkTier = tier !== "standard";
  const { isPlaying: isAudioPlaying } = useGlobalAudio();

  const [mode, setMode] = useState<"coach" | "drill" | "motivation">("coach");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: "welcome-cloudee",
      role: "assistant",
      text: isKu
        ? "سڵاو! من دکتۆرم — یارمەتیدەر و ڕاهێنەری زیرەکی کورد فیت. بڵێ چیت خوارد یان خواردەوە (نموونە: قوتویەک پێپسیم خواردەوە)، یان هەر ڕێکخستنێکی ئەپەکە بە فەرمان بگۆڕە."
        : "Hi! I am Doctor — your smart Kurd Fit AI coach. Tell me what you ate or drank (e.g., I drank a can of Pepsi), scan a plate with gram overrides, or ask me to change any app setting.",
      auraLine: isKu ? "هەموو فەرمانێک بە پشتڕاستکردنەوەی ١-کلیک" : "1-CLICK CONFIRMATION GATED",
      timestamp: "now",
    },
  ]);

  // Hybrid Food Vision Scanner state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dietMode, setDietMode] = useState<DietMode>("keto");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [detectedItems, setDetectedItems] = useState<DetectedFoodItem[] | null>(null);
  const [refDetected, setRefDetected] = useState(false);
  const [aiWarningsKu, setAiWarningsKu] = useState<string[]>([]);
  const [gramOverrides, setGramOverrides] = useState<Record<string, number>>({});
  const [selectedPetalId, setSelectedPetalId] = useState<string | null>(null);

  const hybridSummary = useMemo(() => {
    if (!detectedItems) return null;
    return calculateHybridPlate({
      items: detectedItems,
      overrides: gramOverrides,
      referenceObjectDetected: refDetected,
      dietMode,
      aiWarningsKu,
    });
  }, [detectedItems, gramOverrides, refDetected, dietMode, aiWarningsKu]);

  // Automatic 20-state Doctor AI Mood Engine
  const [autoMood, setAutoMood] = useState<CloudeeMood>("happy");
  const moodTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  const flashMood = (m: CloudeeMood, holdMs = 2800) => {
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    setAutoMood(m);
    if (holdMs > 0) {
      moodTimerRef.current = window.setTimeout(() => {
        setAutoMood("happy");
      }, holdMs);
    }
  };

  useEffect(() => {
    const resetIdle = () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      setAutoMood((prev) => (prev === "sleeping" ? "waking" : prev));
      idleTimerRef.current = window.setTimeout(() => {
        setAutoMood("sleeping");
      }, 45000);
    };
    resetIdle();
    window.addEventListener("pointerdown", resetIdle, { passive: true });
    window.addEventListener("keydown", resetIdle, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", resetIdle);
      window.removeEventListener("keydown", resetIdle);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    };
  }, []);

  const cloudeeMood: CloudeeMood = scanLoading
    ? "searching"
    : loading
      ? "thinking"
      : input.trim().length > 0
        ? "listening"
        : autoMood !== "happy"
          ? autoMood
          : hybridSummary
            ? hybridSummary.isKetoFriendly
              ? "keto_ok"
              : "keto_warn"
            : totalNetCarbsG > profile.dailyNetCarbLimitG
              ? "alert"
              : mode === "drill"
                ? "workout"
                : "happy";

  const handleSend = async (e?: FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const trimmed = (overrideText ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput("");

    // Instant sub-millisecond creator/owner identity reply (exact stars lab's & عبدالباری copy)
    if (CREATOR_QUESTION_RE.test(trimmed)) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-creator-${Date.now()}`,
          role: "assistant",
          text: getCreatorReplyForLocale(language),
          auraLine: "stars lab's · عبدالباری",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          mood: "proud",
        },
      ]);
      flashMood("proud", 4000);
      return;
    }

    setLoading(true);
    setAutoMood("thinking");

    try {
      const res = await apiFetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        timeoutMs: 25_000,
        maxRetries: 2,
        body: JSON.stringify({
          message: trimmed,
          language,
          dialect,
          mode,
          snapshot: {
            name: profile.name,
            goal: profile.goal,
            tier,
            calorieGoal: profile.dailyCalorieGoal,
            totalCalories,
            netCarbLimitG: profile.dailyNetCarbLimitG,
            totalNetCarbsG,
            waterMl,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to reach AI coach.");
      }

      const replyMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply || "",
        auraLine: data.auraLine || "",
        followUpQuestions: Array.isArray(data.followUpQuestions) ? data.followUpQuestions : [],
        actions: Array.isArray(data.actions) ? data.actions : [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, replyMsg]);
      if (Array.isArray(data.actions) && data.actions.length > 0) {
        flashMood("controlling", 3200);
      } else if (/کۆد|code|تایمەر/i.test(trimmed)) {
        flashMood("coding", 3000);
      } else if (/ڕاکردن|جیم|وەرزش|run|gym/i.test(trimmed)) {
        flashMood("running", 3000);
      } else if (/پێکەنین|هاها|haha/i.test(trimmed)) {
        flashMood("laugh", 3000);
      } else if (/سەرکەوت|شانازی|proud|great/i.test(trimmed)) {
        flashMood("proud", 3000);
      } else {
        flashMood("streaming", 2200);
      }
    } catch (err: unknown) {
      flashMood("failed", 3000);
      // Smart clarifying fallback when server coaching engine is temporarily busy
      const lower = trimmed.toLowerCase();
      if (lower.includes("پێپسی") || lower.includes("pepsi") || lower.includes("کۆلا") || lower.includes("cola")) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-local-${Date.now()}`,
            role: "assistant",
            text: isKu
              ? "پێپسیت خواردەوە! پێش ئەوەی هەژماری بکەم تکایە پێم بڵێ: ئایا پێپسیی ئاسایی بوو (شەکردار) یان زیرۆ (بێ شەکر)؟ و قەبارەکەی قوتوی ٣٣٠ مل بوو یان بوتڵ؟"
              : "Got it — a Pepsi! Before I log it, was it regular (sugar) or Zero/Diet? And was it a 330ml can or a bottle?",
            followUpQuestions: isKu
              ? ["پێپسیی ئاسایی ٣٣٠ مل", "پێپسیی زیرۆ / بێ شەکر"]
              : ["Regular 330ml can", "Zero Sugar 330ml can"],
            actions: [
              {
                type: "log_meal",
                label: isKu
                  ? "ئەمەت بۆ هەژمار بکەم؟ پێپسی ٣٣٠ مل (140 kcal · 36g کارب)"
                  : "Log Pepsi 330ml can (140 kcal · 36g carbs)?",
                payload: { name: "پێپسی ٣٣٠ مل", nameEn: "Pepsi 330ml", calories: 140, proteinG: 0, fatG: 0, netCarbsG: 36, slot: "snack" },
              },
            ],
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      } else {
        const errText = err instanceof Error ? err.message : "Request failed.";
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            text: errText,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            isError: true,
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFoodUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    setDetectedItems(null);
    setGramOverrides({});
    setScanLoading(true);

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch("/api/ai/food-analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        timeoutMs: 30_000,
        maxRetries: 1,
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type || "image/jpeg",
          dietMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Food analysis failed.");
      }
      setDetectedItems(data.rawItems || DEMO_HYBRID_PLATE);
      setRefDetected(Boolean(data.summary?.referenceObjectDetected));
      setAiWarningsKu(Array.isArray(data.summary?.warningsKu) ? data.summary.warningsKu : []);
    } catch (err: unknown) {
      setScanError(err instanceof Error ? err.message : "Could not scan photo.");
    } finally {
      setScanLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const loadSampleHybridPlate = () => {
    setScanError(null);
    setGramOverrides({});
    setDetectedItems(DEMO_HYBRID_PLATE);
    setRefDetected(true);
    setAiWarningsKu([]);
  };

  const quickPrompts = isKu
    ? [
        "قوتویەک پێپسیم خواردەوە",
        "فۆنتی ئەپەکە گەورە بکە بۆ ١٣٠٪",
        "٥٠٠ مل ئاو زیاد بکە",
        "دیزاینی VIP چالاک بکە",
      ]
    : [
        "I drank a can of Pepsi",
        "Make the font size larger (130%)",
        "Add 500ml water",
        "Switch preview to VIP theme",
      ];

  const chatSurfaceCls = isDarkTier
    ? "bg-[#0F172A]/75 border border-white/15 text-white"
    : "bg-gradient-to-br from-[#F8FAFC] via-[#EEF3FF] to-[#F3EEFF] border border-white/90 text-[#0B0D0C] shadow-[0_24px_60px_-24px_rgba(99,102,241,0.22)]";

  const cardSurfaceCls = isDarkTier
    ? "bg-white/6 border border-white/12 text-white"
    : "bg-white border border-black/[0.08] text-[#0B0D0C]";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Cloudee Reactive Chamber + Hybrid Food Vision Scanner */}
      <div className="lg:col-span-5 space-y-5">
        <div
          className={`rounded-[2rem] p-5 border backdrop-blur-xl ${
            isDarkTier
              ? "bg-white/6 border-white/15 text-white"
              : "bg-gradient-to-b from-white to-[#F2F6FF] border-black/[0.08] text-[#0B0D0C]"
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <CloudeeAvatar
              mood={cloudeeMood}
              isAudioPlaying={isAudioPlaying}
              showMoodBadge
              size={104}
              label={isKu ? "دکتۆر — یارمەتیدەری زیرەک" : "Doctor AI"}
            />
            <div className="flex-1 min-w-0 space-y-1">
              <p className="font-mono text-[11px] font-bold text-[#389E0D]">
                DOCTOR · SMART AI
              </p>
              <h2 className="font-display-kf text-xl font-extrabold">
                {isKu ? "دکتۆر — یارمەتیدەری زیرەکت" : "Doctor AI Companion"}
              </h2>
              <p className={`text-xs leading-relaxed ${isDarkTier ? "text-white/70" : "text-[#0B0D0C]/65"}`}>
                {isKu
                  ? "هەست بە چاو، نووسین، کیتۆ، بەفر و هەموو فەرمانەکان دەکات."
                  : "Reacts to your pointer, ketosis, workouts, typing, and snow."}
              </p>
            </div>
          </div>

          <div className={`mt-4 grid grid-cols-3 gap-1.5 rounded-2xl p-1 ${isDarkTier ? "bg-white/10" : "bg-black/[0.05]"}`}>
            {(
              [
                { id: "coach", labelKu: "کیتۆ", labelEn: "Coach", Icon: Sparkles },
                { id: "drill", labelKu: "توند", labelEn: "Drill", Icon: Flame },
                { id: "motivation", labelKu: "هاندان", labelEn: "Focus", Icon: HeartHandshake },
              ] as const
            ).map(({ id, labelKu, labelEn, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
                  mode === id
                    ? "bg-[#6CE52B] text-[#0B0D0C] shadow-sm"
                    : isDarkTier
                      ? "text-white/75 hover:text-white"
                      : "text-[#0B0D0C]/70 hover:text-[#0B0D0C]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{isKu ? labelKu : labelEn}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Hybrid Food Vision Scanner */}
        <div className={`rounded-[2rem] p-5 space-y-4 ${cardSurfaceCls}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B0D0C] text-[#6CE52B]">
                <Camera className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display-kf text-sm font-extrabold">
                  {isKu ? "سکانەری تێکەڵاوی خواردن (Hybrid)" : "Hybrid Food Vision Scanner"}
                </h3>
                <p className={`text-[11px] ${isDarkTier ? "text-white/60" : "text-[#0B0D0C]/60"}`}>
                  {isKu ? "هەڵسەنگاندنی گرام + ڕۆن + خوێ + کیتۆ" : "Oil retention · Spices · Gram overrides"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {(["keto", "high_protein", "cutting", "standard"] as DietMode[]).map((dm) => (
              <button
                key={dm}
                type="button"
                onClick={() => setDietMode(dm)}
                className={`rounded-xl py-1.5 text-[10px] font-bold cursor-pointer ${
                  dietMode === dm
                    ? "bg-[#6CE52B] text-[#0B0D0C]"
                    : isDarkTier
                      ? "bg-white/10 text-white/75"
                      : "bg-[#F4F6F4] text-[#0B0D0C]/70"
                }`}
              >
                {dm === "keto"
                  ? isKu ? "کیتۆ" : "Keto"
                  : dm === "high_protein"
                    ? isKu ? "پڕۆتین" : "Prot+"
                    : dm === "cutting"
                      ? isKu ? "کات" : "Cut"
                      : isKu ? "ئاسایی" : "Std"}
              </button>
            ))}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            id="kf-food-scan-input"
            onChange={handleFoodUpload}
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={scanLoading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#0B0D0C] py-2.5 text-xs font-bold text-[#6CE52B] disabled:opacity-60 cursor-pointer"
            >
              {scanLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              <span>{isKu ? "وێنەی قاپ" : "Upload Photo"}</span>
            </button>
            <button
              type="button"
              onClick={loadSampleHybridPlate}
              className={`inline-flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold cursor-pointer ${
                isDarkTier ? "bg-white/12 text-white hover:bg-white/20" : "bg-[#F4F6F4] text-[#0B0D0C] hover:bg-black/10"
              }`}
            >
              <FlaskConical className="h-4 w-4 text-[#389E0D]" />
              <span>{isKu ? "قاپی نموونە" : "Sample Plate"}</span>
            </button>
          </div>

          {scanError && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-500/15 p-3 text-xs text-rose-500 border border-rose-500/30">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          {hybridSummary && (
            <div className="space-y-4 pt-2">
              <BotanicalPetalDiagram
                items={hybridSummary.items}
                language={language}
                totalCalories={hybridSummary.totals.calories}
                selectedId={selectedPetalId}
                onSelect={setSelectedPetalId}
              />

              <MacroDonutChart
                proteinG={hybridSummary.totals.proteinG}
                fatG={hybridSummary.totals.fatG}
                netCarbsG={hybridSummary.totals.netCarbsG}
                centerCalories={hybridSummary.totals.calories}
                language={language}
                dark={isDarkTier}
              />

              {(isKu ? hybridSummary.warningsKu : hybridSummary.warningsEn).length > 0 && (
                <div className="space-y-1.5">
                  {(isKu ? hybridSummary.warningsKu : hybridSummary.warningsEn).map((w, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-xl bg-amber-500/15 border border-amber-500/35 p-2.5 text-xs font-semibold text-amber-600 dark:text-amber-200"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Gram Override Controls */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold opacity-70">
                  <span className="inline-flex items-center gap-1">
                    <Scale className="h-3.5 w-3.5" />
                    {isKu ? "دەستکاریکردنی گرام (کێشان)" : "Gram Weigh-In Overrides"}
                  </span>
                  <span className="tabular-nums">
                    {isKu ? "دڵنیایی:" : "Conf:"} {Math.round(hybridSummary.averageConfidence * 100)}%
                  </span>
                </div>
                {hybridSummary.items.map((it) => (
                  <div
                    key={it.item_id}
                    className={`flex items-center justify-between gap-2 rounded-xl p-2.5 text-xs border transition ${
                      selectedPetalId === it.item_id
                        ? "border-[#6CE52B] bg-[#6CE52B]/10"
                        : isDarkTier
                          ? "border-white/10 bg-white/5"
                          : "border-black/[0.05] bg-[#F4F6F4]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold truncate">{isKu ? it.nameKu : it.nameEn}</p>
                      <p className="text-[10px] opacity-65 tabular-nums">
                        <bdi dir="ltr">
                          {it.calories} kcal · {it.proteinG}g P · {it.netCarbsG}g C
                        </bdi>
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={1500}
                      value={gramOverrides[it.item_id] ?? it.grams}
                      onChange={(e) =>
                        setGramOverrides((prev) => ({
                          ...prev,
                          [it.item_id]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      aria-label={`${isKu ? "گرامی" : "Grams for"} ${it.nameEn}`}
                      className={`w-16 rounded-lg px-2 py-1 text-center font-mono text-xs font-bold tabular-nums ${
                        isDarkTier ? "bg-white/15 text-white" : "bg-white text-[#0B0D0C]"
                      }`}
                    />
                    <span className="text-[10px] font-bold opacity-60">g</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onLogMeal({
                    nameKu: isKu
                      ? `قاپی سکانکراو (${hybridSummary.items.length} پێکهاتە)`
                      : "Scanned Hybrid Plate",
                    nameEn: `Scanned Hybrid Plate (${hybridSummary.items.length} items)`,
                    slot: "lunch",
                    calories: hybridSummary.totals.calories,
                    proteinG: hybridSummary.totals.proteinG,
                    fatG: hybridSummary.totals.fatG,
                    netCarbsG: hybridSummary.totals.netCarbsG,
                    isKeto: hybridSummary.isKetoFriendly,
                  });
                  setDetectedItems(null);
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#6CE52B] py-2.5 text-xs font-extrabold text-[#0B0D0C] cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>
                  {isKu
                    ? `تۆمارکردن (${hybridSummary.totals.calories} kcal)`
                    : `Log Plate (${hybridSummary.totals.calories} kcal)`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Luminous Glass Chat Stream + Follow-Up Clarification & Full-Control Action Cards */}
      <div className={`lg:col-span-7 flex flex-col rounded-[2rem] overflow-hidden min-h-[620px] backdrop-blur-2xl ${chatSurfaceCls}`}>
        <div className={`flex items-center justify-between border-b px-6 py-4 ${isDarkTier ? "border-white/10" : "border-black/[0.06] bg-white/55"}`}>
          <div>
            <h2 className="font-display-kf text-lg font-extrabold">
              {isKu ? "چاتی زیرەکی دکتۆر" : "Doctor Smart Chat"}
            </h2>
            <p className="text-xs font-semibold text-[#389E0D]">
              {isKu
                ? "پرسیاری ورد + کۆنترۆڵی هەموو ڕێکخستنەکان"
                : "Follow-up questions · Full app control"}
            </p>
          </div>
          <span className="font-mono text-xs font-bold opacity-65 tabular-nums">
            <bdi dir="ltr">
              {totalCalories} / {profile.dailyCalorieGoal} kcal
            </bdi>
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="shrink-0 mt-1">
                  <CloudeeAvatar
                    mood={msg.isError ? "alert" : "happy"}
                    size={36}
                    interactive={false}
                  />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-3xl px-4.5 py-3.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[#0B0D0C] text-white font-medium shadow-md"
                    : msg.isError
                      ? "bg-rose-500/15 text-rose-500 border border-rose-500/35"
                      : isDarkTier
                        ? "bg-white/10 text-white border border-white/12"
                        : "bg-white/85 text-[#0B0D0C] border border-white shadow-[0_10px_30px_-14px_rgba(99,102,241,0.18)]"
                }`}
              >
                {msg.auraLine && (
                  <p className="mb-1 font-mono text-[10px] font-bold text-[#389E0D]">
                    {msg.auraLine}
                  </p>
                )}
                <p>{msg.text}</p>

                {/* Follow-up clarifying questions chips */}
                {msg.followUpQuestions && msg.followUpQuestions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {msg.followUpQuestions.map((fq, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSend(undefined, fq)}
                        className="rounded-full bg-[#6CE52B]/20 border border-[#6CE52B]/40 px-3 py-1 text-xs font-bold text-[#2E7D0B] dark:text-[#6CE52B] hover:bg-[#6CE52B]/35 cursor-pointer"
                      >
                        {fq}
                      </button>
                    ))}
                  </div>
                )}

                {/* Confirmation-Gated Action Cards */}
                {msg.actions && msg.actions.length > 0 && !msg.actionsApplied && (
                  <div className="mt-3 space-y-2 border-t border-current/10 pt-3">
                    {msg.actions.map((action, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#6CE52B]/15 border border-[#6CE52B]/45 p-3"
                      >
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <ShieldCheck className="h-4 w-4 text-[#389E0D] shrink-0" />
                          <span>{action.label}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onApplyAction(action);
                            flashMood("completed", 3200);
                            setMessages((prev) =>
                              prev.map((m) =>
                                m.id === msg.id ? { ...m, actionsApplied: true } : m
                              )
                            );
                          }}
                          className="rounded-full bg-[#6CE52B] px-3.5 py-1 text-xs font-extrabold text-[#0B0D0C] hover:scale-105 transition-transform cursor-pointer"
                        >
                          {isKu ? "پەسەندکردن" : "Approve"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {msg.actionsApplied && (
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#389E0D]">
                    <Check className="h-3.5 w-3.5" />
                    {isKu ? "جێبەجێ کرا" : "Applied"}
                  </p>
                )}
              </div>
            </motion.div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs font-bold text-[#389E0D]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{isKu ? "دکتۆر بیر دەکاتەوە..." : "Doctor is thinking..."}</span>
            </div>
          )}
        </div>

        {/* Quick prompts */}
        <div className="flex flex-wrap gap-2 px-5 pb-3">
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setInput(qp)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                isDarkTier
                  ? "bg-white/8 border-white/15 text-white/85 hover:bg-white/15"
                  : "bg-white/80 border-black/[0.08] text-[#0B0D0C]/80 hover:bg-white"
              }`}
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Floating glass composer dock */}
        <form
          onSubmit={handleSend}
          className={`flex items-center gap-2 border-t p-4 ${
            isDarkTier ? "border-white/10 bg-black/20" : "border-black/[0.06] bg-white/70"
          }`}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isKu
                ? "بڵێ چیت خوارد یان داوای گۆڕینی هەر ڕێکخستنێک بکە..."
                : "Report a meal/drink or ask Doctor to change any setting..."
            }
            aria-label={isKu ? "نامە بۆ دکتۆر" : "Message Doctor"}
            className={`flex-1 rounded-full px-5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6CE52B] ${
              isDarkTier
                ? "bg-white/10 text-white placeholder:text-white/45"
                : "bg-white text-[#0B0D0C] placeholder:text-[#0B0D0C]/45 shadow-inner border border-black/[0.06]"
            }`}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={isKu ? "ناردن" : "Send message"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#6CE52B] text-[#0B0D0C] hover:scale-105 disabled:opacity-50 transition-transform cursor-pointer"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
