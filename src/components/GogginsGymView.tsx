import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Brain,
  Crown,
  Flame,
  MapPin,
  Moon,
  ShieldAlert,
  Skull,
  Users,
  Volume2,
} from "lucide-react";
import {
  computeGogginsRank,
  isGogginsTrialActive,
} from "../utils/gogginsEngine";
import type { AppLanguage, KurdishDialect, NavTab, UserProfile } from "../types/kurdFit";
import { WalkingMapCoachView } from "./WalkingMapCoachView";
import {
  createDefaultGogginsState,
  playGogginsGong,
  type GogginsOsState,
  type GogginsSectionTab,
} from "./goggins/gogginsTypes";
import { MentalToughnessSection } from "./goggins/MentalToughnessSection";
import { PhysicalTortureSection } from "./goggins/PhysicalTortureSection";
import { ExtremeDisciplineSection } from "./goggins/ExtremeDisciplineSection";
import { SquadSocialSection } from "./goggins/SquadSocialSection";
import { AiAnalyticsSection } from "./goggins/AiAnalyticsSection";
import { GogginsEliteSuiteSection } from "./goggins/GogginsEliteSuiteSection";

interface GogginsGymViewProps {
  language: AppLanguage;
  dialect: KurdishDialect;
  profile: UserProfile;
  onAwardXp: (xp: number, message: string) => void;
  onSaveWalkSession?: (summary: {
    distanceKm: number;
    calories: number;
    steps: number;
    durationMin: number;
  }) => void;
  onClaimGogginsTrial?: () => void;
  onClaimLiteTrial?: () => void;
  onNavigateTab?: (tab: NavTab) => void;
}

function loadInitialGogginsState(storageKey: string): GogginsOsState {
  const fallback = createDefaultGogginsState();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GogginsOsState>;
    return {
      ...fallback,
      ...parsed,
      squad: Array.isArray(parsed.squad) && parsed.squad.length > 0 ? parsed.squad : fallback.squad,
      timeBlocks: Array.isArray(parsed.timeBlocks) ? parsed.timeBlocks : fallback.timeBlocks,
      nonNegotiables: Array.isArray(parsed.nonNegotiables)
        ? parsed.nonNegotiables
        : fallback.nonNegotiables,
      moodActions: Array.isArray(parsed.moodActions) && parsed.moodActions.length > 0
        ? parsed.moodActions
        : fallback.moodActions,
    };
  } catch {
    return fallback;
  }
}

export function GogginsGymView({
  language,
  dialect,
  profile,
  onAwardXp,
  onSaveWalkSession,
  onClaimGogginsTrial,
  onClaimLiteTrial,
  onNavigateTab,
}: GogginsGymViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const tr = (ku: string, ar: string, en: string) => (isKu ? ku : isAr ? ar : en);

  const safeEmail = (profile.email || "guest").toLowerCase().replace(/[^a-z0-9]/g, "_");
  const storageKey = `kf_goggins_os_v2_${safeEmail}`;

  const [activeSection, setActiveSection] = useState<GogginsSectionTab>("mental");
  const [state, setState] = useState<GogginsOsState>(() => loadInitialGogginsState(storageKey));

  // #39 Surprise Pop-up Check modal state
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [surpriseSecLeft, setSurpriseSecLeft] = useState(120);

  // Re-hydrate when user account switches
  useEffect(() => {
    setState(loadInitialGogginsState(storageKey));
  }, [storageKey]);

  // Persist account-scoped state
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, state]);

  const updateState = useCallback((updater: (prev: GogginsOsState) => GogginsOsState) => {
    setState((prev) => updater(prev));
  }, []);

  // Optional surprise pop-up check timer when toggled ON
  useEffect(() => {
    if (!state.surpriseChecksEnabled) return;
    const delayMs = (6 + Math.floor(Math.random() * 8)) * 60_000;
    const id = window.setTimeout(() => {
      setSurpriseSecLeft(120);
      setSurpriseOpen(true);
      playGogginsGong(true);
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [state.surpriseChecksEnabled, surpriseOpen]);

  useEffect(() => {
    if (!surpriseOpen) return;
    const id = window.setInterval(() => {
      setSurpriseSecLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [surpriseOpen]);

  const rankInfo = useMemo(
    () =>
      computeGogginsRank({
        xp: profile.xp,
        hellDaysCompleted: state.hellWeekDay,
        overtimeMinutes: state.overtimeTotalMin,
        totalPullups: state.pullupsAllTime,
        fearsConquered: state.callousLogs.length,
        soulsTaken: state.souls.length,
      }),
    [
      profile.xp,
      state.hellWeekDay,
      state.overtimeTotalMin,
      state.pullupsAllTime,
      state.callousLogs.length,
      state.souls.length,
    ]
  );

  const gogginsTrial = isGogginsTrialActive(profile.gogginsTrialUntilIso);

  const tabs: Array<{
    id: GogginsSectionTab;
    label: string;
    Icon: typeof Brain;
  }> = [
    { id: "mental", label: tr("عەقڵییەت", "العقلية", "Mental"), Icon: Brain },
    { id: "physical", label: tr("جەستە", "البدنية", "Physical"), Icon: Flame },
    { id: "discipline", label: tr("دیسیپلین", "الانضباط", "Discipline"), Icon: ShieldAlert },
    { id: "squad", label: tr("گرووپ", "الفريق", "Squad"), Icon: Users },
    { id: "ai_pro", label: tr("AI & پلان", "AI والباقات", "AI & Pro"), Icon: Bot },
    { id: "elite", label: tr("٥٨ ئامراز", "58 أداة", "Elite 58"), Icon: Crown },
    { id: "gps", label: tr("نەخشەی GPS", "خريطة GPS", "Live GPS Map"), Icon: MapPin },
  ];

  const handleWalkSaved = useCallback(
    (summary: { distanceKm: number; calories: number; steps: number; durationMin: number }) => {
      if (onSaveWalkSession) onSaveWalkSession(summary);
      else onAwardXp(60, tr("ڕاکردن/ڕۆشتن تۆمارکرا!", "تم تسجيل الجلسة!", "GPS session saved!"));
    },
    [onSaveWalkSession, onAwardXp]
  );

  const handleTriggerSurpriseCheck = useCallback(() => {
    setSurpriseSecLeft(120);
    setSurpriseOpen(true);
    playGogginsGong(true);
  }, []);

  return (
    <div
      className={`relative overflow-hidden min-h-[82vh] rounded-[1.75rem] border p-3.5 sm:p-6 transition-colors ${
        state.darkestMode
          ? "bg-[#020202] border-red-900/40 text-white"
          : "bg-[#070708] border-white/[0.08] text-zinc-100"
      }`}
    >
      {/* Subtle Ambient Tactical Crimson Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 inset-x-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(220,38,38,0.22),rgba(0,0,0,0)_68%)]"
      />

      {/* Top Goggins OS Command Header */}
      <div className="relative z-10 rounded-2xl border border-white/[0.09] bg-black/70 backdrop-blur-xl p-4 sm:p-6 mb-4 sm:mb-5 shadow-[0_24px_60px_-30px_rgba(220,38,38,0.35)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-red-600/25 to-black border border-red-500/45 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(220,38,38,0.28)]">
              <Skull className="w-6 h-6 text-red-500" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-red-500/90">
                {tr("سیستەمی بەرەنگاربوونەوە", "نظام التحدي", "Goggins Tactical Suite")}
              </p>
              <h1 className="text-lg sm:text-3xl font-black tracking-tight text-white leading-tight mt-0.5">
                {tr("بەشی گۆگێنس — بێ بەهانە", "قسم غوغينز — بلا أعذار", "Stay Hard — Zero Excuses")}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400 mt-1.5">
                <span>{tr("پلە:", "الرتبة:", "Rank:")}</span>
                <strong style={{ color: rankInfo.rank.color }}>
                  {isKu ? rankInfo.rank.labelKu : isAr ? rankInfo.rank.labelAr : rankInfo.rank.labelEn}
                </strong>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span dir="ltr" className="tabular-nums font-mono text-zinc-300">{rankInfo.score.toLocaleString()} PTS</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span dir="ltr" className="tabular-nums font-mono text-red-400">{rankInfo.progressPct}%</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {gogginsTrial.active ? (
              <span className="text-xs font-bold text-red-300 tabular-nums px-2 py-1">
                {tr(`تاقیکردنەوە: ${gogginsTrial.daysRemaining} ڕۆژ ماوە`, `التجربة: ${gogginsTrial.daysRemaining} أيام`, `Trial: ${gogginsTrial.daysRemaining}d left`)}
              </span>
            ) : !profile.gogginsTrialUsed && onClaimGogginsTrial ? (
              <button
                type="button"
                onClick={onClaimGogginsTrial}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-red-500 px-4 py-2 text-xs font-black text-white shadow-[0_8px_24px_-6px_rgba(220,38,38,0.55)] hover:brightness-110 transition cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                {tr("٧ ڕۆژ بێبەرامبەر", "7 أيام مجاناً", "7-Day Free Trial")}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, darkestMode: !prev.darkestMode }))}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                state.darkestMode
                  ? "border-red-500/60 bg-red-950/30 text-red-300"
                  : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
              }`}
              title="Darkest Mode"
            >
              <Moon className="w-3.5 h-3.5" />
              {state.darkestMode ? "OLED" : "DARK"}
            </button>

            <button
              type="button"
              onClick={() => playGogginsGong(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-bold text-zinc-200 hover:border-red-500/60 hover:bg-red-950/30 transition cursor-pointer"
              title="Play Gong"
            >
              <Volume2 className="w-3.5 h-3.5 text-red-500" />
              GONG
            </button>
          </div>
        </div>

        {/* Clean Unboxed Hairline KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-white/[0.08]">
          <div>
            <p className="text-[11px] font-medium text-zinc-500">{tr("هەفتەی دۆزەخ", "أسبوع الجحيم", "Hell Week")}</p>
            <p dir="ltr" className="text-lg sm:text-xl font-black text-white tabular-nums mt-0.5 text-start">DAY {state.hellWeekDay}/7</p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-zinc-500">{tr("کاتژمێری زیادە", "الوقت الإضافي", "Overtime")}</p>
            <p dir="ltr" className="text-lg sm:text-xl font-black text-red-500 tabular-nums mt-0.5 text-start">{state.overtimeTotalMin} MIN</p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-zinc-500">{tr("بارفیکسی گشتی", "العقلة الكلي", "Pull-ups")}</p>
            <p dir="ltr" className="text-lg sm:text-xl font-black text-white tabular-nums mt-0.5 text-start">{state.pullupsAllTime.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-zinc-500">{tr("ڕۆژە بێ-دانوستانەکان", "السلسلة", "Streak")}</p>
            <p dir="ltr" className="text-lg sm:text-xl font-black text-white tabular-nums mt-0.5 text-start">{state.nonNegStreak} DAYS</p>
          </div>
        </div>

        {/* Glowing Rank Progress Line */}
        <div className="mt-4 h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-red-700 via-red-500 to-amber-500 transition-all duration-500 shadow-[0_0_12px_rgba(220,38,38,0.8)]"
            style={{ width: `${rankInfo.progressPct}%` }}
          />
        </div>
      </div>

      {/* 7 Primary Goggins OS Tabs (refined obsidian segmented grid — zero clipping on mobile) */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-5 p-1.5 rounded-2xl bg-black/60 border border-white/[0.07]">
        {tabs.map(({ id, label, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all cursor-pointer min-w-0 ${
                active
                  ? "bg-gradient-to-b from-red-500 to-red-700 text-white shadow-[0_6px_20px_-6px_rgba(220,38,38,0.65)]"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Pillar Content */}
      <div className="relative z-10">
      {activeSection === "mental" && (
        <MentalToughnessSection
          language={language}
          dialect={dialect}
          profile={profile}
          state={state}
          updateState={updateState}
          onAwardXp={onAwardXp}
        />
      )}

      {activeSection === "physical" && (
        <PhysicalTortureSection
          language={language}
          state={state}
          updateState={updateState}
          onAwardXp={onAwardXp}
          onOpenGpsMap={() => setActiveSection("gps")}
        />
      )}

      {activeSection === "discipline" && (
        <ExtremeDisciplineSection
          language={language}
          state={state}
          updateState={updateState}
          onAwardXp={onAwardXp}
          onOpenCameraForm={() => setActiveSection("ai_pro")}
        />
      )}

      {activeSection === "squad" && (
        <SquadSocialSection
          language={language}
          profile={profile}
          state={state}
          updateState={updateState}
          onAwardXp={onAwardXp}
          onTriggerSurpriseCheck={handleTriggerSurpriseCheck}
        />
      )}

      {activeSection === "ai_pro" && (
        <AiAnalyticsSection
          language={language}
          dialect={dialect}
          profile={profile}
          state={state}
          updateState={updateState}
          onAwardXp={onAwardXp}
          onClaimGogginsTrial={onClaimGogginsTrial}
          onClaimLiteTrial={onClaimLiteTrial}
          onNavigateTab={onNavigateTab}
        />
      )}

      {activeSection === "elite" && (
        <GogginsEliteSuiteSection
          language={language}
          profile={profile}
          onAwardXp={onAwardXp}
          onOpenCameraPose={() => onNavigateTab?.("workout")}
          onOpenGpsMap={() => setActiveSection("gps")}
        />
      )}

      {activeSection === "gps" && (
        <div className="rounded-2xl border border-white/[0.09] bg-black/70 p-3 sm:p-4">
          <WalkingMapCoachView
            language={language}
            dialect={dialect}
            profile={profile}
            theme="goggins"
            onSaveWalkSession={handleWalkSaved}
          />
        </div>
      )}
      </div>

      {/* #39 Surprise Pop-up Check Modal */}
      {surpriseOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/90 p-4">
          <div className="w-full max-w-sm rounded-3xl border-2 border-red-600 bg-zinc-950 p-6 text-center shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <h2 className="text-xl font-black text-white mb-1">
              {tr("پشکنینی لەناکاو!", "فحص مفاجئ!", "SURPRISE CHECK!")}
            </h2>
            <p className="text-xs text-zinc-400 mb-4">
              {tr(
                "ئایا هەر ئێستا خەریکی بەدەستهێنانی ئامانجەکەتیت یان تەمبەڵی دەکەیت؟",
                "هل لا تزال تقاتل الآن أم تتكاسل؟",
                "Are you earning your day right now or making excuses?"
              )}
            </p>
            <p className="text-4xl font-black font-mono text-red-500 tabular-nums mb-5">
              {Math.floor(surpriseSecLeft / 60)}:{String(surpriseSecLeft % 60).padStart(2, "0")}
            </p>
            <button
              type="button"
              onClick={() => {
                setSurpriseOpen(false);
                if (surpriseSecLeft > 0) {
                  onAwardXp(
                    30,
                    tr("پشکنینی لەناکاو تێپەڕێنرا!", "تم اجتياز الفحص المفاجئ!", "Surprise check cleared!")
                  );
                }
              }}
              className="w-full rounded-xl bg-red-600 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-red-700 cursor-pointer"
            >
              {surpriseSecLeft > 0
                ? tr("بەڵێ، هێشتا لە جەنگدام!", "نعم، ما زلت في المعركة!", "Still Earning It")
                : tr("درەنگ کەوتیت — ٥٠ بەرپی!", "تأخرت — 50 بيربي!", "Missed — Owe 50 Burpees")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
