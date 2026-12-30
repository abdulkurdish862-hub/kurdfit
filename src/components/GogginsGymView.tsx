import { useState, useRef, useEffect, useMemo, type ChangeEvent } from "react";
import { apiFetch } from "../utils/apiClient";
import {
  Plus,
  Check,
  Trash2,
  Flame,
  Dumbbell,
  ShieldAlert,
  Play,
  Pause,
  Repeat,
  Upload,
  Volume2,
  Film,
  Music,
  Award,
  Brain,
  Camera,
  HeartPulse,
  Lock,
  Sparkles,
  Timer,
  Crown,
} from "lucide-react";
import { useGlobalAudio } from "../contexts/AudioPlayerContext";
import { BEGINNER_EXERCISES } from "../data/beginnerExercises";
import {
  BRUTAL_TRUTHS_KU,
  CAMERA_EXERCISE_IDS,
  GOGGINS_100_FEATURES,
  GRIT_STORIES_KU,
  HOTEL_WORKOUTS_KU,
  MILITARY_RANKS_KU,
  TACTICAL_107_FEATURES,
  getAgeCalibration,
  getDisciplineRankInfo,
  getRankInfo,
  type GogginsGoal,
  type GogginsLevel,
} from "../utils/gogginsEngine";
import { ExercisePreviewCanvas } from "./ExercisePreviewCanvas";
import { t } from "../utils/i18n";
import type { AppLanguage, FearEntry, GogginsCookie, KurdishDialect } from "../types/kurdFit";

interface GogginsGymViewProps {
  mode: "goggins" | "gym_guide";
  language: AppLanguage;
  dialect?: KurdishDialect;
  userAge?: number;
  streakDays?: number;
  cookies: GogginsCookie[];
  fears: FearEntry[];
  penaltyPushups: number;
  onAddCookie: (title: string) => void;
  onDeleteCookie: (id: string) => void;
  onAddFear: (fear: string, counterAction: string) => void;
  onToggleFear: (id: string) => void;
  onUpdatePenaltyPushups: (delta: number) => void;
  onCompleteWorkout: () => void;
  onOpenCamera?: () => void;
  gogginsUnlocked?: boolean;
  gogginsTrialUsed?: boolean;
  onClaimGogginsTrial?: () => void;
  onOpenVip?: () => void;
}

export function GogginsGymView({
  mode,
  language,
  dialect = "sorani",
  userAge = 26,
  streakDays = 0,
  cookies,
  fears,
  penaltyPushups,
  onAddCookie,
  onDeleteCookie,
  onAddFear,
  onToggleFear,
  onUpdatePenaltyPushups,
  onCompleteWorkout,
  onOpenCamera,
  gogginsUnlocked = true,
  gogginsTrialUsed = false,
  onClaimGogginsTrial,
  onOpenVip,
}: GogginsGymViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const [cookieInput, setCookieInput] = useState("");
  const [fearInput, setFearInput] = useState("");
  const [counterInput, setCounterInput] = useState("");
  const [selectedExId, setSelectedExId] = useState(BEGINNER_EXERCISES[0].id);

  // Goggins studio interactive tabs
  const [studioTab, setStudioTab] = useState<"command" | "features100" | "tactical107" | "workouts_stories">("command");
  const [age, setAge] = useState(userAge);
  const [level, setLevel] = useState<GogginsLevel>("intermediate");
  const [goal, setGoal] = useState<GogginsGoal>("mental_strength");
  const [totalReps, setTotalReps] = useState(0);
  const [strictNoHalfReps, setStrictNoHalfReps] = useState(true);
  const [truthIndex, setTruthIndex] = useState(0);
  const [featureSearch, setFeatureSearch] = useState("");
  const [checkedFeatures, setCheckedFeatures] = useState<Record<string, boolean>>({});
  const [legs4x4x48, setLegs4x4x48] = useState<boolean[]>(() => Array(12).fill(false));

  // Server AI quick tools (Drill Sergeant / Motivation / Workout Summary)
  const [excuseInput, setExcuseInput] = useState("");
  const [aiMessage, setAiMessage] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  // Cold shower / Box breathing timer
  const [timerSec, setTimerSec] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Global Persistent Audio/Video Upload & Loop Player (survives tab switches & lock screen!)
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const {
    trackUrl: mediaUrl,
    trackName: mediaName,
    trackKind: mediaKind,
    isPlaying,
    loopEnabled,
    volume,
    currentTime,
    duration,
    loadFile,
    togglePlay,
    setLoopEnabled,
    setVolume,
    seek,
    stopAndClear,
  } = useGlobalAudio();

  const calibration = useMemo(() => getAgeCalibration(age, level, goal), [age, level, goal]);
  const disciplineRank = useMemo(
    () => getDisciplineRankInfo(totalReps, streakDays),
    [totalReps, streakDays]
  );
  const militaryRank = useMemo(
    () => getRankInfo(totalReps + streakDays * 50, MILITARY_RANKS_KU),
    [totalReps, streakDays]
  );

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleMediaUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    loadFile(file);
    if (mediaInputRef.current) mediaInputRef.current.value = "";
  };

  const formatTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const callGogginsAi = async (endpoint: "drill-sergeant" | "motivation-support" | "workout-summary") => {
    setAiBusy(true);
    setAiMessage("");
    try {
      const body =
        endpoint === "drill-sergeant"
          ? { excuse: excuseInput || "ماندوم ئەمڕۆ", language }
          : endpoint === "motivation-support"
            ? { mood: excuseInput || "پێویستم بە هاندانە", language }
            : { workout: { reps: totalReps, age, level, streakDays }, language };
      const res = await apiFetch(`/api/ai/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        timeoutMs: 20_000,
        maxRetries: 1,
        body: JSON.stringify(body),
      });
      const d = await res.json();
      setAiMessage(
        d.message ||
          d.summary ||
          d.error ||
          BRUTAL_TRUTHS_KU[truthIndex % BRUTAL_TRUTHS_KU.length]
      );
    } catch {
      setAiMessage(BRUTAL_TRUTHS_KU[truthIndex % BRUTAL_TRUTHS_KU.length]);
    } finally {
      setAiBusy(false);
    }
  };

  const toggleCatalogCheck = (id: string) => {
    setCheckedFeatures((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (mode === "gym_guide") {
    const selected =
      BEGINNER_EXERCISES.find((e) => e.id === selectedExId) || BEGINNER_EXERCISES[0];

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {BEGINNER_EXERCISES.map((ex) => {
            const active = ex.id === selected.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedExId(ex.id)}
                className={`w-full text-start rounded-3xl p-4 border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0B0D0C] text-white border-[#6CE52B]"
                    : "bg-white text-[#0B0D0C] border-black/[0.08] hover:border-black/25"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display-kf text-base font-extrabold">
                    {isKu ? ex.nameKu : ex.nameEn}
                  </p>
                  <span className={`font-mono text-xs font-bold tabular-nums ${active ? "text-[#6CE52B]" : "text-[#389E0D]"}`}>
                    <bdi dir="ltr">{ex.setsReps}</bdi>
                  </span>
                </div>
                <p className={`mt-1 text-xs ${active ? "text-white/70" : "text-[#0B0D0C]/60"}`}>
                  {isKu ? ex.muscleGroupKu : ex.muscleGroupEn}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-[2rem] bg-white p-6 sm:p-8 border border-black/[0.08] text-[#0B0D0C] space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#389E0D]">
                  {isKu ? selected.muscleGroupKu : selected.muscleGroupEn}
                </p>
                <h2 className="mt-1 font-display-kf text-2xl sm:text-3xl font-extrabold text-[#0B0D0C]">
                  {isKu ? selected.nameKu : selected.nameEn}
                </h2>
              </div>
              <div className="text-end tabular-nums">
                <p className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">
                  <bdi dir="ltr">{selected.setsReps}</bdi>
                </p>
                <p className="text-xs text-[#0B0D0C]/60">
                  {isKu ? `پشوو: ${selected.restSec} چرکە` : `Rest: ${selected.restSec}s`}
                </p>
              </div>
            </div>
            <ExercisePreviewCanvas
              exerciseId={selected.id}
              language={language}
              dialect={dialect}
            />
            <ul className="space-y-2.5">
              {(isKu ? selected.formCuesKu : selected.formCuesEn).map((cue, i) => (
                <li key={i} className="flex items-start gap-3 rounded-2xl bg-[#F4F6F4] p-3.5 text-sm text-[#0B0D0C]/85">
                  <span className="font-mono text-xs font-bold text-[#389E0D] mt-0.5">0{i + 1}</span>
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-rose-700">
                  {t(language, dialect, "gym_common_mistake")}
                </p>
                <p className="mt-1 text-sm text-rose-900">{isKu ? selected.mistakeKu : selected.mistakeEn}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCompleteWorkout}
              className="liquid-glass-lime inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-[#0B0D0C] cursor-pointer"
            >
              <Dumbbell className="h-4 w-4" />
              <span>{t(language, dialect, "gym_log_set")}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filtered100 = GOGGINS_100_FEATURES.filter((f) =>
    !featureSearch.trim() ? true : f.titleKu.includes(featureSearch.trim()) || f.descKu.includes(featureSearch.trim()) || f.id.includes(featureSearch.trim())
  );
  const filtered107 = TACTICAL_107_FEATURES.filter((f) =>
    !featureSearch.trim() ? true : f.titleKu.includes(featureSearch.trim()) || f.descKu.includes(featureSearch.trim()) || f.id.includes(featureSearch.trim())
  );

  // Goggins Paid / 1-Time 7-Day Free Trial Gate
  if (!gogginsUnlocked) {
    return (
      <div className="rounded-[2.25rem] bg-[#0B0D0C] text-white border border-[#F5C451]/40 p-8 sm:p-10 text-center space-y-6 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.6)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F5C451]/15 border border-[#F5C451]/40 text-[#F5C451]">
          <Crown className="h-8 w-8" />
        </div>
        <div className="max-w-lg mx-auto space-y-2">
          <p className="font-mono text-xs font-black tracking-widest text-[#6CE52B]">
            GOGGINS IRON MODE · PREMIUM
          </p>
          <h2 className="font-display-kf text-2xl sm:text-3xl font-black">
            {isKu
              ? "بەشی دەیڤد گۆگێنس بە پارەیە"
              : isAr
                ? "وضع ديفيد غوغينز مخصص للمشتركين"
                : "David Goggins Mode is Premium"}
          </h2>
          <p className="text-sm text-white/70 leading-relaxed">
            {isKu
              ? "ئەم بەشە هەموو ١٠٠+١٠٧ تایبەتمەندیی سەربازی، Drill Sergeant AI، لێدەری میوزیک لە پاشبنەما (بۆ قورئان و میوزیک لە کاتی کوژانەوەی شاشەش) و چالنجی 4x4x48 لەخۆدەگرێت."
              : isAr
                ? "يضم هذا القسم 100+107 ميزة عسكرية، ومشغل صوت مستمر في الخلفية، وتحدي 4x4x48."
                : "Unlock 100+107 tactical modules, Drill Sergeant coaching, persistent background/lock-screen audio player, and 4x4x48 tracking."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!gogginsTrialUsed && onClaimGogginsTrial && (
            <button
              type="button"
              onClick={onClaimGogginsTrial}
              className="liquid-glass-lime rounded-full px-7 py-3.5 text-sm font-black text-[#0B0D0C] hover:scale-105 transition-transform cursor-pointer"
            >
              {isKu
                ? "٧ ڕۆژ بێبەرامبەر تاقی بکەرەوە (تەنها ١ جار)"
                : isAr
                  ? "تجربة مجانية 7 أيام (مرة واحدة فقط)"
                  : "Claim 1-Time 7-Day Free Trial"}
            </button>
          )}
          {onOpenVip && (
            <button
              type="button"
              onClick={onOpenVip}
              className="rounded-full bg-[#F5C451] px-7 py-3.5 text-sm font-black text-[#1A0E04] hover:brightness-105 transition cursor-pointer"
            >
              {isKu
                ? "بینینی پاکێجەکان و کڕین"
                : isAr
                  ? "عرض الباقات والاشتراك"
                  : "View Paid Packages"}
            </button>
          )}
        </div>
        {gogginsTrialUsed && (
          <p className="text-xs font-semibold text-amber-300">
            {isKu
              ? "تاقیکردنەوەی ٧ ڕۆژەی بێبەرامبەرت پێشتر بەکارهێناوە. تکایە یەکێک لە پاکێجەکان هەڵبژێرە."
              : "You have already used your 1-time 7-day Goggins trial. Please choose a package."}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dual Rank & Penalty Push-up Hero */}
      <div className="liquid-glass-dark rounded-[2rem] p-6 sm:p-8 text-white space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#6CE52B]">
              <Flame className="h-4 w-4" />
              {isKu ? "سزای شناو · بێ بەهانە" : "PENALTY PUSH-UP DEBT"}
            </p>
            <p className="font-display-kf text-5xl font-extrabold tabular-nums">{penaltyPushups}</p>
            <p className="text-xs text-white/65">
              {isKu ? "هەر بەهانەیەک +٢٥ شناو قەرزدار دەکات." : "Every skipped commitment adds 25 strict reps."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => onUpdatePenaltyPushups(25)} className="rounded-full bg-white/10 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer">
              {isKu ? "+٢٥ سزا" : "+25 Debt"}
            </button>
            <button
              type="button"
              disabled={penaltyPushups === 0}
              onClick={() => {
                onUpdatePenaltyPushups(-25);
                setTotalReps((r) => r + 25);
              }}
              className="liquid-glass-lime rounded-full px-5 py-2.5 text-xs font-bold text-[#0B0D0C] disabled:opacity-40 cursor-pointer"
            >
              {isKu ? "تەواوکردنی ٢٥ شناو" : "Clear 25 Reps"}
            </button>
          </div>
        </div>

        {/* Dual Rank Display */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
          <div className="rounded-2xl bg-white/8 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#6CE52B]">
                <Award className="h-4 w-4" /> {isKu ? "پلەی دیسپلین:" : "Discipline Rank:"}
              </span>
              <span className="font-mono font-bold tabular-nums">{disciplineRank.score} pts</span>
            </div>
            <p className="font-display-kf text-base font-extrabold">{isKu ? disciplineRank.current.titleKu : disciplineRank.current.titleEn}</p>
            <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full bg-[#6CE52B]" style={{ width: `${disciplineRank.progressPct}%` }} />
            </div>
          </div>
          <div className="rounded-2xl bg-white/8 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#F5C451]">
                <ShieldAlert className="h-4 w-4" /> {isKu ? "پلەی ستۆدیۆی تاکتیکی:" : "Military Rank:"}
              </span>
              <span className="font-mono font-bold">{militaryRank.current.badge}</span>
            </div>
            <p className="font-display-kf text-base font-extrabold">{isKu ? militaryRank.current.titleKu : militaryRank.current.titleEn}</p>
            <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full bg-[#F5C451]" style={{ width: `${militaryRank.progressPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Studio Sub-tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: "command", ku: "ستۆدیۆی ناوەندی", en: "Command Studio" },
            { id: "features100", ku: "١٠٠ تایبەتمەندیی گۆگێنس", en: "100 Goggins Features" },
            { id: "tactical107", ku: "١٠٧ تایبەتمەندیی تاکتیکی", en: "107 Tactical Studio" },
            { id: "workouts_stories", ku: "ڕاهێنان و چیرۆکەکان", en: "Hotel & Grit Stories" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStudioTab(t.id)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${
              studioTab === t.id
                ? "bg-[#0B0D0C] text-[#6CE52B]"
                : "bg-white text-[#0B0D0C]/75 border border-black/10"
            }`}
          >
            {isKu ? t.ku : t.en}
          </button>
        ))}
      </div>

      {studioTab === "command" && (
        <div className="space-y-6">
          {/* Age & Level Calibration Engine */}
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display-kf text-lg font-extrabold flex items-center gap-2">
                <HeartPulse className="h-5 w-5 text-[#389E0D]" />
                {isKu ? "بزوێنەری ڕێکخستن بەپێی تەمەن و ئاست" : "Age & Level Calibration Engine"}
              </h3>
              <span className="rounded-full bg-[#6CE52B]/20 px-3 py-1 text-xs font-extrabold text-[#0B0D0C]">
                {isKu ? calibration.labelKu : calibration.labelEn}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold">{isKu ? "تەمەن (١٣–٩٥):" : "Age (13–95):"}</span>
                <input type="number" min={13} max={95} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{isKu ? "ئاست:" : "Level:"}</span>
                <select value={level} onChange={(e) => setLevel(e.target.value as GogginsLevel)} className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold">
                  <option value="beginner">{isKu ? "سەرەتایی" : "Beginner"}</option>
                  <option value="intermediate">{isKu ? "مامناوەند" : "Intermediate"}</option>
                  <option value="advanced">{isKu ? "پێشکەوتوو" : "Advanced"}</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold">{isKu ? "ئامانج:" : "Goal:"}</span>
                <select value={goal} onChange={(e) => setGoal(e.target.value as GogginsGoal)} className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold">
                  <option value="mental_strength">{isKu ? "بەهێزیی دەروونی" : "Mental Strength"}</option>
                  <option value="endurance">{isKu ? "خۆڕاگری" : "Endurance"}</option>
                  <option value="fat_loss">{isKu ? "چەوری سووتاندن" : "Fat Loss"}</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
              <div className="rounded-2xl bg-[#F4F6F4] p-3">
                <p className="text-[11px] text-[#0B0D0C]/60">{isKu ? "ئامانجی شناو" : "Push-up Target"}</p>
                <p className="font-display-kf text-xl font-black text-[#389E0D]">{calibration.basePushupsTarget}</p>
              </div>
              <div className="rounded-2xl bg-[#F4F6F4] p-3">
                <p className="text-[11px] text-[#0B0D0C]/60">{isKu ? "پشووی نێوان سێت" : "Rest Seconds"}</p>
                <p className="font-display-kf text-xl font-black">{calibration.restSeconds}s</p>
              </div>
              <div className="rounded-2xl bg-[#F4F6F4] p-3">
                <p className="text-[11px] text-[#0B0D0C]/60">{isKu ? "زۆرترین لێدانی دڵ" : "Max HR Hint"}</p>
                <p className="font-display-kf text-xl font-black">{calibration.maxHeartRateHint}</p>
              </div>
              <div className="rounded-2xl bg-[#F4F6F4] p-3">
                <p className="text-[11px] text-[#0B0D0C]/60">{isKu ? "هەفتەی Deload" : "Deload Every"}</p>
                <p className="font-display-kf text-xl font-black">{calibration.deloadEveryWeeks}w</p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#0B0D0C] text-white p-4 space-y-1 text-xs">
              <p className="font-bold text-[#6CE52B]">{calibration.briefingKu}</p>
              <p className="text-white/70">{calibration.safetyNoteKu}</p>
            </div>
          </div>

          {/* 13 AI Camera Exercises + Strict Mode */}
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display-kf text-lg font-extrabold flex items-center gap-2">
                <Camera className="h-5 w-5 text-[#389E0D]" />
                {isKu ? "١٣ وەرزشی کامێرای AI (No-Half-Reps)" : "13 AI Camera Exercises"}
              </h3>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={strictNoHalfReps} onChange={(e) => setStrictNoHalfReps(e.target.checked)} className="accent-[#389E0D]" />
                  <span>{isKu ? "دۆخی توندی بێ نیوە-جووڵە" : "Strict No-Half-Reps"}</span>
                </label>
                {onOpenCamera && (
                  <button type="button" onClick={onOpenCamera} className="rounded-full bg-[#0B0D0C] px-4 py-1.5 text-xs font-bold text-[#6CE52B] cursor-pointer">
                    {isKu ? "کردنەوەی کامێرا" : "Open Camera"}
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {CAMERA_EXERCISE_IDS.map((exId) => (
                <span key={exId} className="rounded-full bg-[#F4F6F4] px-3 py-1 font-mono text-[11px] font-bold">
                  {exId}
                </span>
              ))}
            </div>
            <p className="text-xs font-semibold text-[#389E0D]">
              {isKu ? "خەڵاتی ١٠٠ شناوی بەردەوامی پشتڕاستکراو بە کامێرا: ٧ ڕۆژ بێبەرامبەر!" : "100 verified strict push-ups unlocks 7 days FREE!"}
            </p>
          </div>

          {/* Cold Shower / Breathing Timer + 4x4x48 Tracker + AI Drill Sergeant */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
              <h3 className="font-display-kf text-lg font-extrabold flex items-center gap-2">
                <Timer className="h-5 w-5 text-[#389E0D]" />
                {isKu ? "تایمەری ئاوی سارد / هەناسەدانی ٤-٤-٤-٤" : "Cold Shower & Box Breathing"}
              </h3>
              <p className="font-display-kf text-4xl font-black text-center tabular-nums" dir="ltr">
                {formatTime(timerSec)}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[30, 60, 120, 180].map((sec) => (
                  <button key={sec} type="button" onClick={() => { setTimerRunning(false); setTimerSec(sec); }} className="rounded-full bg-[#F4F6F4] px-3 py-1.5 text-xs font-bold cursor-pointer">
                    {sec}s
                  </button>
                ))}
                <button type="button" onClick={() => setTimerRunning((r) => !r)} className="rounded-full bg-[#0B0D0C] text-[#6CE52B] px-5 py-1.5 text-xs font-bold cursor-pointer">
                  {timerRunning ? (isKu ? "ڕاگرتن" : "Pause") : isKu ? "دەستپێک" : "Start"}
                </button>
              </div>

              <div className="pt-3 border-t border-black/[0.06] space-y-2">
                <p className="text-xs font-bold">{isKu ? "تەحەدای 4x4x48 (١٢ قۆناغ):" : "4x4x48 Challenge (12 Legs):"}</p>
                <div className="grid grid-cols-6 gap-1.5">
                  {legs4x4x48.map((done, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLegs4x4x48((prev) => prev.map((x, idx) => (idx === i ? !x : x)))}
                      className={`rounded-xl py-2 text-xs font-mono font-bold cursor-pointer ${done ? "bg-[#6CE52B] text-[#0B0D0C]" : "bg-[#F4F6F4] text-[#0B0D0C]/65"}`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] bg-[#0B0D0C] text-white p-6 border border-[#6CE52B]/25 space-y-4">
              <h3 className="font-display-kf text-lg font-extrabold flex items-center gap-2 text-[#6CE52B]">
                <Brain className="h-5 w-5" />
                {isKu ? "ڕاهێنەری سەربازیی AI (دکتۆر)" : "AI Drill Sergeant & Motivation"}
              </h3>
              <input
                value={excuseInput}
                onChange={(e) => setExcuseInput(e.target.value)}
                placeholder={isKu ? "بیانووت یان هەستی ئێستات بنووسە..." : "Enter excuse or current mood..."}
                className="w-full rounded-xl bg-white/10 px-4 py-2.5 text-xs text-white placeholder:text-white/45"
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={aiBusy} onClick={() => callGogginsAi("drill-sergeant")} className="rounded-full bg-[#6CE52B] text-[#0B0D0C] px-4 py-2 text-xs font-extrabold cursor-pointer">
                  {isKu ? "Drill Sergeant" : "Drill Sergeant"}
                </button>
                <button type="button" disabled={aiBusy} onClick={() => callGogginsAi("motivation-support")} className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold cursor-pointer">
                  {isKu ? "هاندانی دەروونی" : "Motivation"}
                </button>
                <button type="button" disabled={aiBusy} onClick={() => callGogginsAi("workout-summary")} className="rounded-full bg-white/15 px-4 py-2 text-xs font-bold cursor-pointer">
                  {isKu ? "پوختەی سێت" : "Workout Summary"}
                </button>
              </div>
              <div className="rounded-2xl bg-white/8 p-4 text-xs leading-relaxed">
                {aiBusy ? (isKu ? "چاوەڕێ بە..." : "Thinking...") : aiMessage || BRUTAL_TRUTHS_KU[truthIndex]}
              </div>
              <button type="button" onClick={() => setTruthIndex((i) => (i + 1) % BRUTAL_TRUTHS_KU.length)} className="text-[11px] font-bold text-[#6CE52B] hover:underline cursor-pointer">
                <Sparkles className="inline h-3.5 w-3.5 me-1" />
                {isKu ? "ڕاستییەکی تاڵی دیکە" : "Next Brutal Truth"}
              </button>
            </div>
          </div>

          {/* Local Audio / Video Upload & Loop Player */}
          <div className="rounded-[2rem] bg-[#0B0D0C] text-white border border-[#6CE52B]/30 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#6CE52B]">
                  {mediaKind === "video" ? <Film className="h-4 w-4" /> : <Music className="h-4 w-4" />}
                  {isKu ? "لێدەری میوزیک و ڤیدیۆی دەیڤد گۆگێنس" : "DAVID GOGGINS MEDIA & LOOP PLAYER"}
                </p>
                <h3 className="mt-1 font-display-kf text-xl font-extrabold">
                  {isKu ? "فایلی دەنگی یان ڤیدیۆ بار بکە و لوپی بکە" : "Upload local audio/video and loop it"}
                </h3>
              </div>
              <input ref={mediaInputRef} type="file" accept="audio/*,video/*" onChange={handleMediaUpload} className="sr-only" id="goggins-media-input" />
              <button type="button" onClick={() => mediaInputRef.current?.click()} className="liquid-glass-lime inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold text-[#0B0D0C] cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>{isKu ? "بارکردنی دەنگ / ڤیدیۆ" : "Upload Audio / Video"}</span>
              </button>
            </div>

            {!mediaUrl ? (
              <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-6 text-center text-xs text-white/65">
                {isKu
                  ? "فایلی MP3 / WAV / MP4 / WebM هەڵبژێرە — تەنانەت کاتێک دەچیتە بەشی تر یان شاشەی مۆبایل دەکوژێنیتەوە میوزیک یان قورئانەکە بەردەوام دەبێت."
                  : "Choose any MP3, WAV, MP4, or WebM file — playback keeps running across tabs and when the screen is locked."}
              </div>
            ) : (
              <div className="space-y-4">
                {mediaKind === "video" && (
                  <video src={mediaUrl} muted loop={loopEnabled} autoPlay={isPlaying} playsInline className="w-full max-h-[260px] rounded-2xl bg-black object-contain" />
                )}
                <div className="rounded-2xl bg-white/8 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold truncate max-w-[65%]">{mediaName}</span>
                    <bdi dir="ltr" className="font-mono text-[#6CE52B] tabular-nums">{formatTime(currentTime)} / {formatTime(duration)}</bdi>
                  </div>
                  <input type="range" min={0} max={Math.max(1, duration)} step={0.1} value={currentTime} onChange={(e) => seek(Number(e.target.value))} className="w-full accent-[#6CE52B] cursor-pointer" />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => void togglePlay()} className="inline-flex items-center gap-1.5 rounded-full bg-[#6CE52B] px-5 py-2 text-xs font-extrabold text-[#0B0D0C] cursor-pointer">
                        {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        <span>{isPlaying ? (isKu ? "ڕاگرتن" : "Pause") : isKu ? "لێدان" : "Play"}</span>
                      </button>
                      <button type="button" aria-pressed={loopEnabled} onClick={() => setLoopEnabled(!loopEnabled)} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border cursor-pointer ${loopEnabled ? "bg-[#6CE52B]/20 border-[#6CE52B] text-[#6CE52B]" : "bg-white/10 border-white/15 text-white/75"}`}>
                        <Repeat className="h-3.5 w-3.5" />
                        <span>{loopEnabled ? (isKu ? "لوپ: چالاک" : "Loop: ON") : isKu ? "لوپ: ناچالاک" : "Loop: OFF"}</span>
                      </button>
                      <button type="button" onClick={stopAndClear} className="rounded-full bg-rose-500/20 border border-rose-400/40 px-3.5 py-2 text-xs font-bold text-rose-200 cursor-pointer">
                        {isKu ? "لابردن" : "Clear"}
                      </button>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-white/75">
                      <Volume2 className="h-4 w-4 text-[#6CE52B]" />
                      <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="w-24 accent-[#6CE52B] cursor-pointer" />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Cookie Jar + Fear Journal */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
              <h3 className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">{isKu ? "ئامێری Cookie Jar" : "The Cookie Jar"}</h3>
              <div className="flex gap-2">
                <input type="text" value={cookieInput} onChange={(e) => setCookieInput(e.target.value)} placeholder={isKu ? "نموونە: ٣٠ ڕۆژ بێ شەکر..." : "e.g., 30 days zero sugar..."} className="flex-1 min-w-0 rounded-full bg-[#F4F6F4] px-4 py-2.5 text-sm text-[#0B0D0C]" />
                <button type="button" onClick={() => { if (!cookieInput.trim()) return; onAddCookie(cookieInput.trim()); setCookieInput(""); }} aria-label={isKu ? "زیادکردنی سەرکەوتن" : "Add cookie victory"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B0D0C] text-[#6CE52B] cursor-pointer">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <ul className="space-y-2">
                {cookies.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[#F4F6F4] px-4 py-3 text-sm">
                    <div>
                      <p className="font-semibold text-[#0B0D0C]">{c.title}</p>
                      <p className="text-[11px] text-[#0B0D0C]/50">{c.date}</p>
                    </div>
                    <button type="button" onClick={() => onDeleteCookie(c.id)} className="text-[#0B0D0C]/40 hover:text-rose-600 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
              <h3 className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">{isKu ? "دەفتەری ترس" : "Fear Journal"}</h3>
              <div className="space-y-2">
                <input type="text" value={fearInput} onChange={(e) => setFearInput(e.target.value)} placeholder={isKu ? "ترسەکە بنووسە..." : "Write the fear..."} className="w-full rounded-full bg-[#F4F6F4] px-4 py-2.5 text-sm text-[#0B0D0C]" />
                <div className="flex gap-2">
                  <input type="text" value={counterInput} onChange={(e) => setCounterInput(e.target.value)} placeholder={isKu ? "کاردانەوەی جەنگاوەر..." : "Direct counter-action..."} className="flex-1 min-w-0 rounded-full bg-[#F4F6F4] px-4 py-2.5 text-sm text-[#0B0D0C]" />
                  <button type="button" onClick={() => { if (!fearInput.trim()) return; onAddFear(fearInput.trim(), counterInput.trim() || (isKu ? "ئێستا ئەنجامی دەدەم" : "Execute immediately")); setFearInput(""); setCounterInput(""); }} className="shrink-0 whitespace-nowrap rounded-full bg-[#0B0D0C] px-4 py-2.5 text-xs font-bold text-[#6CE52B] cursor-pointer">
                    {isKu ? "زیادکردن" : "Add"}
                  </button>
                </div>
              </div>
              <ul className="space-y-2">
                {fears.map((f) => (
                  <li key={f.id} className="flex items-start justify-between gap-3 rounded-2xl bg-[#F4F6F4] p-3.5 text-sm">
                    <div className={f.completed ? "line-through opacity-55" : ""}>
                      <p className="font-bold text-[#0B0D0C]">{f.fear}</p>
                      <p className="text-xs text-[#389E0D] mt-0.5">{f.counterAction}</p>
                    </div>
                    <button type="button" onClick={() => onToggleFear(f.id)} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border cursor-pointer ${f.completed ? "bg-[#6CE52B] border-[#6CE52B] text-[#0B0D0C]" : "bg-white border-black/15 text-transparent"}`}>
                      <Check className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-black/[0.04] px-4 py-3 text-xs text-[#0B0D0C]/70">
            <Lock className="h-4 w-4 text-[#389E0D] shrink-0" />
            <span>
              {isKu
                ? "وێنە تایبەتەکانی پێش و پاش (gogginsPhotos) تەنها بۆ خاوەن هەژمار پارێزراون و تەنانەت ئادمینیش ناتوانێت بڵاویان بکاتەوە."
                : "Private progress photos (gogginsPhotos) are strictly owner-only in Firestore rules."}
            </span>
          </div>
        </div>
      )}

      {/* 100 GOGGINS FEATURES */}
      {studioTab === "features100" && (
        <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "هەموو ١٠٠ تایبەتمەندیی دەیڤد گۆگێنس" : "All 100 Goggins Features"}</h3>
            <input value={featureSearch} onChange={(e) => setFeatureSearch(e.target.value)} placeholder={isKu ? "گەڕان..." : "Search..."} className="rounded-full bg-[#F4F6F4] px-4 py-1.5 text-xs font-semibold" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filtered100.map((f) => {
              const done = Boolean(checkedFeatures[f.id]);
              return (
                <button key={f.id} type="button" onClick={() => toggleCatalogCheck(f.id)} className={`text-start rounded-2xl border p-3 text-xs transition cursor-pointer ${done ? "bg-[#F0FDF4] border-[#6CE52B]" : "bg-[#F7F8F7] border-black/[0.06]"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold"><bdi className="font-mono text-[#389E0D] me-1">#{f.num}</bdi>{f.titleKu}</span>
                    {done && <Check className="h-3.5 w-3.5 text-[#389E0D] shrink-0" />}
                  </div>
                  <p className="mt-1 text-[11px] text-[#0B0D0C]/60">{f.descKu}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 107 TACTICAL STUDIO FEATURES */}
      {studioTab === "tactical107" && (
        <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "هەموو ١٠٧ تایبەتمەندیی ستۆدیۆی تاکتیکی" : "All 107 Tactical Studio Features"}</h3>
            <input value={featureSearch} onChange={(e) => setFeatureSearch(e.target.value)} placeholder={isKu ? "گەڕان..." : "Search..."} className="rounded-full bg-[#F4F6F4] px-4 py-1.5 text-xs font-semibold" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filtered107.map((f) => {
              const done = Boolean(checkedFeatures[f.id]);
              return (
                <button key={f.id} type="button" onClick={() => toggleCatalogCheck(f.id)} className={`text-start rounded-2xl border p-3 text-xs transition cursor-pointer ${done ? "bg-[#0B0D0C] text-white border-[#6CE52B]" : "bg-[#F7F8F7] border-black/[0.06]"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold"><bdi className="font-mono text-[#389E0D] me-1">{f.group}·{f.num}</bdi>{f.titleKu}</span>
                    {done && <Check className="h-3.5 w-3.5 text-[#6CE52B] shrink-0" />}
                  </div>
                  <p className={`mt-1 text-[11px] ${done ? "text-white/70" : "text-[#0B0D0C]/60"}`}>{f.descKu}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* HOTEL WORKOUTS & GRIT STORIES */}
      {studioTab === "workouts_stories" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "ڕاهێنانەکانی ژووری هۆتێل" : "Hotel Room Workouts"}</h3>
            {HOTEL_WORKOUTS_KU.map((w) => (
              <div key={w.id} className="rounded-2xl bg-[#F4F6F4] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm">{w.titleKu}</p>
                  <span className="font-mono text-xs font-bold text-[#389E0D]">{w.durationMin}m</span>
                </div>
                <ul className="flex flex-wrap gap-2 text-xs">
                  {w.exercises.map((ex) => (
                    <li key={ex} className="rounded-full bg-white px-3 py-1 font-semibold">{ex}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="rounded-[2rem] bg-[#0B0D0C] text-white p-6 border border-[#6CE52B]/25 space-y-4">
            <h3 className="font-display-kf text-lg font-extrabold text-[#6CE52B]">{isKu ? "چیرۆکەکانی کۆڵنەدان" : "Grit Stories"}</h3>
            {GRIT_STORIES_KU.map((s) => (
              <div key={s.id} className="rounded-2xl bg-white/8 p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm">{s.titleKu}</p>
                  <span className="font-mono text-[11px] font-black text-[#F5C451]">{s.metric}</span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">{s.descKu}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
