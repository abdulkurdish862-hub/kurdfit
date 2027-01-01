import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlarmClock,
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  Lock,
  Moon,
  Plus,
  RotateCcw,
  Shield,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  PUNISHMENT_WHEEL_ITEMS,
  spinPunishmentWheel,
} from "../../utils/gogginsEngine";
import type { AppLanguage } from "../../types/kurdFit";
import { playGogginsGong, type GogginsOsState } from "./gogginsTypes";

interface Props {
  language: AppLanguage;
  state: GogginsOsState;
  updateState: (updater: (prev: GogginsOsState) => GogginsOsState) => void;
  onAwardXp: (xp: number, msg: string) => void;
  onOpenCameraForm: () => void;
}

function makeMathChallenge() {
  const a = 12 + Math.floor(Math.random() * 19);
  const b = 7 + Math.floor(Math.random() * 13);
  const c = 11 + Math.floor(Math.random() * 25);
  return { question: `${a} × ${b} + ${c}`, answer: a * b + c };
}

function parseMinutes(hhmm: string): number {
  const [h, m] = (hhmm || "00:00").split(":").map((n) => Number(n) || 0);
  return h * 60 + m;
}

export function ExtremeDisciplineSection({
  language,
  state,
  updateState,
  onAwardXp,
  onOpenCameraForm,
}: Props) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const tr = (ku: string, ar: string, en: string) => (isKu ? ku : isAr ? ar : en);

  // #21 5-Min Block Scheduler
  const [blockTime, setBlockTime] = useState("06:30 – 07:00");
  const [blockTask, setBlockTask] = useState("");

  // #22 Brutal Alarm
  const [alarmModalOpen, setAlarmModalOpen] = useState(false);
  const [alarmChallenge, setAlarmChallenge] = useState(() => makeMathChallenge());
  const [alarmInput, setAlarmInput] = useState("");
  const [alarmMode, setAlarmMode] = useState<"math" | "type">("math");
  const [alarmPhrase] = useState("I DO NOT NEGOTIATE WITH WEAKNESS");
  const [alarmError, setAlarmError] = useState("");
  const lastFiredMinRef = useRef<string>("");

  // #23 Anti-Doomscrolling
  const [doomTimerRunning, setDoomTimerRunning] = useState(false);

  // #24 Non-Negotiables
  const [newNonNeg, setNewNonNeg] = useState("");

  // #25 Sleep Audit
  const [bedTime, setBedTime] = useState("22:30");
  const [wakeTime, setWakeTime] = useState("05:15");
  const [targetWake, setTargetWake] = useState("04:30");
  const [sleepEnergy, setSleepEnergy] = useState(6);

  // #26 Financial Pact
  const [pledgeAmtInput, setPledgeAmtInput] = useState(String(state.pledgeAmountIqd));
  const [pledgeCharityInput, setPledgeCharityInput] = useState(state.pledgeCharity);
  const [pledgeStatusMsg, setPledgeStatusMsg] = useState("");

  // #27 After Action Report
  const [aarSoft, setAarSoft] = useState("");
  const [aarImprove, setAarImprove] = useState("");
  const [aarTomorrow, setAarTomorrow] = useState("");
  const [aarError, setAarError] = useState("");

  // #28 Punishment Wheel
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelResult, setWheelResult] = useState<(typeof PUNISHMENT_WHEEL_ITEMS)[number] | null>(null);

  // #29 Focus Bunker
  const [bunkerMinutes, setBunkerMinutes] = useState(25);
  const [bunkerRunning, setBunkerRunning] = useState(false);
  const [bunkerSecLeft, setBunkerSecLeft] = useState(25 * 60);
  const [bunkerFailedReason, setBunkerFailedReason] = useState("");

  // #30 Mood vs Action
  const [moodInput, setMoodInput] = useState(4);
  const [actionInput, setActionInput] = useState(9);

  // Check real-time clock for Brutal Alarm
  useEffect(() => {
    if (!state.brutalAlarmEnabled) return;
    const id = window.setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const cur = `${hh}:${mm}`;
      if (cur === state.brutalAlarmTime && lastFiredMinRef.current !== cur) {
        lastFiredMinRef.current = cur;
        setAlarmChallenge(makeMathChallenge());
        setAlarmInput("");
        setAlarmError("");
        setAlarmModalOpen(true);
        playGogginsGong(true);
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [state.brutalAlarmEnabled, state.brutalAlarmTime]);

  // Repeat alarm gong while open
  useEffect(() => {
    if (!alarmModalOpen) return;
    const id = window.setInterval(() => playGogginsGong(true), 4500);
    return () => window.clearInterval(id);
  }, [alarmModalOpen]);

  // Doomscroll live ticker
  useEffect(() => {
    if (!doomTimerRunning) return;
    const id = window.setInterval(() => {
      updateState((prev) => ({
        ...prev,
        doomscrollUsedMin: prev.doomscrollUsedMin + 1,
      }));
    }, 60_000);
    return () => window.clearInterval(id);
  }, [doomTimerRunning, updateState]);

  // Focus Bunker timer + visibilitychange abort listener
  useEffect(() => {
    if (!bunkerRunning) return;
    const id = window.setInterval(() => {
      setBunkerSecLeft((prev) => {
        if (prev <= 1) {
          setBunkerRunning(false);
          playGogginsGong(true);
          onAwardXp(80, tr("بنکەری سەرنج تەواو بوو!", "اكتمل خندق التركيز!", "Focus Bunker completed!"));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const onVisibility = () => {
      if (document.hidden) {
        setBunkerRunning(false);
        setBunkerFailedReason(
          tr(
            "تابت جێهێشت! سیشنەکە پەکخرا و هەڵوەشایەوە.",
            "غادرت التبويب! تم إلغاء الجلسة.",
            "You left the tab! Focus session voided."
          )
        );
        playGogginsGong(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [bunkerRunning, onAwardXp]);

  const doomscrollLocked = state.doomscrollUsedMin >= state.doomscrollLimitMin;

  const wheelPaths = useMemo(() => {
    const count = PUNISHMENT_WHEEL_ITEMS.length;
    const slice = 360 / count;
    const r = 100;
    const cx = 110;
    const cy = 110;
    return PUNISHMENT_WHEEL_ITEMS.map((item, idx) => {
      const startDeg = idx * slice - 90;
      const endDeg = startDeg + slice;
      const sRad = (startDeg * Math.PI) / 180;
      const eRad = (endDeg * Math.PI) / 180;
      const x1 = cx + r * Math.cos(sRad);
      const y1 = cy + r * Math.sin(sRad);
      const x2 = cx + r * Math.cos(eRad);
      const y2 = cy + r * Math.sin(eRad);
      const midRad = ((startDeg + slice / 2) * Math.PI) / 180;
      const tx = cx + 62 * Math.cos(midRad);
      const ty = cy + 62 * Math.sin(midRad);
      return {
        item,
        d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`,
        tx,
        ty,
        midDeg: startDeg + slice / 2,
      };
    });
  }, []);

  const handleSpinWheel = () => {
    if (wheelSpinning) return;
    setWheelSpinning(true);
    const { index, item } = spinPunishmentWheel();
    const slice = 360 / PUNISHMENT_WHEEL_ITEMS.length;
    const targetSectorAngle = index * slice + slice / 2;
    const nextAngle = wheelAngle + 1440 + (360 - ((wheelAngle + targetSectorAngle) % 360));
    setWheelAngle(nextAngle);
    window.setTimeout(() => {
      setWheelSpinning(false);
      setWheelResult(item);
      playGogginsGong(true);
    }, 3200);
  };

  const handleAddBlock = () => {
    if (!blockTask.trim()) return;
    updateState((prev) => ({
      ...prev,
      timeBlocks: [
        ...prev.timeBlocks,
        {
          id: `tb-${Date.now()}`,
          timeRange: blockTime.trim() || "07:00 – 07:30",
          task: blockTask.trim(),
          done: false,
        },
      ],
    }));
    setBlockTask("");
  };

  const handleDismissAlarm = () => {
    if (alarmMode === "math") {
      if (Number(alarmInput.trim()) !== alarmChallenge.answer) {
        setAlarmError(tr("هەڵەیە! دیسان حیسابی بکە.", "خطأ! احسب مجدداً.", "Wrong answer! Wake up and calculate."));
        return;
      }
    } else {
      if (alarmInput.trim().toUpperCase() !== alarmPhrase) {
        setAlarmError(tr("دەقەکە بە وردی بنووسە.", "اكتب العبارة بدقة.", "Type the exact phrase."));
        return;
      }
    }
    setAlarmModalOpen(false);
    setAlarmError("");
    onAwardXp(40, tr("ئەلارمی دڕندانە خامۆشکرا!", "تم إيقاف المنبه القاسي!", "Brutal alarm defeated!"));
  };

  const handleLogSleepAudit = () => {
    const wakeMin = parseMinutes(wakeTime);
    const targetMin = parseMinutes(targetWake);
    const oversleptMin = Math.max(0, wakeMin - targetMin);
    const penaltyReps = oversleptMin > 0 ? Math.min(250, Math.ceil(oversleptMin / 5) * 15) : 0;
    updateState((prev) => ({
      ...prev,
      sleepAudits: [
        {
          id: `sl-${Date.now()}`,
          date: new Date().toLocaleDateString(),
          bedTime,
          wakeTime,
          targetWake,
          energy: sleepEnergy,
          penaltyReps,
        },
        ...prev.sleepAudits,
      ].slice(0, 14),
    }));
    onAwardXp(
      penaltyReps === 0 ? 45 : 15,
      penaltyReps === 0
        ? tr("لە کاتی خۆتدا هەستایت!", "استيقظت في الوقت المحدد!", "Woke up on time!")
        : tr(`سزای خەوی زیادە: ${penaltyReps} بەرپی`, `عقوبة النوم الزائد: ${penaltyReps} بيربي`, `Oversleep penalty: ${penaltyReps} burpees`)
    );
  };

  const handleSaveAar = () => {
    if (!aarSoft.trim() || !aarImprove.trim() || !aarTomorrow.trim()) {
      setAarError(
        tr(
          "هەر سێ پرسیارە ناچارییەکە پڕ بکەرەوە.",
          "أجب عن الأسئلة الثلاثة الإلزامية.",
          "All 3 After Action questions are mandatory."
        )
      );
      return;
    }
    setAarError("");
    updateState((prev) => ({
      ...prev,
      afterActionReports: [
        {
          id: `aar-${Date.now()}`,
          date: new Date().toLocaleDateString(),
          softMoment: aarSoft.trim(),
          improvement: aarImprove.trim(),
          tomorrowMission: aarTomorrow.trim(),
        },
        ...prev.afterActionReports,
      ].slice(0, 30),
    }));
    setAarSoft("");
    setAarImprove("");
    setAarTomorrow("");
    onAwardXp(55, tr("ڕاپۆرتی شەوانە تۆمارکرا!", "تم حفظ تقرير ما بعد العمل!", "After Action Report logged!"));
  };

  const handleCompleteNonNegDay = () => {
    const allDone = state.nonNegotiables.length > 0 && state.nonNegotiables.every((n) => n.done);
    if (!allDone) return;
    updateState((prev) => ({
      ...prev,
      nonNegStreak: prev.nonNegStreak + 1,
      nonNegotiables: prev.nonNegotiables.map((n) => ({ ...n, done: false })),
    }));
    onAwardXp(75, tr("ڕۆژی بێ-دانوستان تەواوکرا!", "اكتمل يوم غير القابل للتفاوض!", "Non-negotiables streak extended!"));
  };

  const handleBreakNonNegDay = () => {
    updateState((prev) => ({
      ...prev,
      nonNegStreak: 0,
      nonNegotiables: prev.nonNegotiables.map((n) => ({ ...n, done: false })),
    }));
    playGogginsGong(true);
  };

  const handleAddMoodAction = () => {
    const label = new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
    updateState((prev) => ({
      ...prev,
      moodActions: [
        ...prev.moodActions.slice(-13),
        {
          date: label,
          mood: moodInput,
          action: actionInput,
          isHardDay: moodInput <= 4,
        },
      ],
    }));
    onAwardXp(25, tr("پێوەری مەزاج و کردار تۆمارکرا", "تم تسجيل المزاج والفعل", "Mood vs Action logged"));
  };

  const allNonNegDone =
    state.nonNegotiables.length > 0 && state.nonNegotiables.every((n) => n.done);
  const bunkerMin = String(Math.floor(bunkerSecLeft / 60)).padStart(2, "0");
  const bunkerSec = String(bunkerSecLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-5">
      {/* Row 1: #21 Block Scheduler + #22 Brutal Alarm */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("خشتەی بلۆکی ٥ خولەکی (#21)", "جدول الكتل الدقيقة (#21)", "5-Minute Block Scheduler (#21)")}
              </h3>
            </div>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">
              {state.timeBlocks.filter((b) => b.done).length}/{state.timeBlocks.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            <input
              value={blockTime}
              onChange={(e) => setBlockTime(e.target.value)}
              placeholder="06:30 – 07:00"
              className="w-32 rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none tabular-nums"
            />
            <input
              value={blockTask}
              onChange={(e) => setBlockTask(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddBlock()}
              placeholder={tr("ئەرکی ئەم بلۆکە...", "مهمة هذه الكتلة...", "Mission for this block...")}
              className="flex-1 min-w-[160px] rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddBlock}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {tr("زیادکردن", "إضافة", "Add")}
            </button>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {state.timeBlocks.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-black/70 px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      timeBlocks: prev.timeBlocks.map((it) =>
                        it.id === b.id ? { ...it, done: !it.done } : it
                      ),
                    }))
                  }
                  className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${b.done ? "text-red-500" : "text-zinc-600"}`}
                  />
                  <div>
                    <p className="text-[11px] font-mono text-red-400 tabular-nums">{b.timeRange}</p>
                    <p className={`text-xs ${b.done ? "line-through text-zinc-500" : "text-zinc-100"}`}>
                      {b.task}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      timeBlocks: prev.timeBlocks.filter((it) => it.id !== b.id),
                    }))
                  }
                  className="text-zinc-600 hover:text-red-500 cursor-pointer"
                  aria-label="Delete block"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <AlarmClock className="w-5 h-5 text-red-500" />
                <h3 className="text-base font-bold text-white">
                  {tr("ئەلارمی دڕندانە (#22)", "المنبه القاسي (#22)", "Brutal Alarm (#22)")}
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    brutalAlarmEnabled: !prev.brutalAlarmEnabled,
                  }))
                }
                className={`rounded-lg px-3 py-1 text-xs font-bold border cursor-pointer ${
                  state.brutalAlarmEnabled
                    ? "bg-red-600 border-red-500 text-white"
                    : "bg-black border-zinc-700 text-zinc-400"
                }`}
              >
                {state.brutalAlarmEnabled ? tr("چالاکە", "مفعل", "ARMED") : tr("ناچالاکە", "معطل", "OFF")}
              </button>
            </div>
            <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
              {tr(
                "بە هیچ جۆرێک ناوەستێت تا پرسیارێکی بیرکاری حەل نەکەیت، یان دەقێکی قورس بنووسیت، یان ١٠ سکوات بە کامێرا نەکەیت.",
                "لا يتوقف إلا بحل معادلة رياضية، كتابة عبارة، أو أداء السكوات أمام الكاميرا.",
                "Cannot be silenced until you solve a math problem, type the oath, or switch to Camera Squats."
              )}
            </p>
            <div className="flex items-center gap-3 mb-4">
              <input
                type="time"
                value={state.brutalAlarmTime}
                onChange={(e) =>
                  updateState((prev) => ({ ...prev, brutalAlarmTime: e.target.value }))
                }
                className="rounded-xl border border-zinc-700 bg-black px-4 py-2.5 text-xl font-mono font-bold text-white tabular-nums focus:border-red-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setAlarmChallenge(makeMathChallenge());
                  setAlarmInput("");
                  setAlarmError("");
                  setAlarmModalOpen(true);
                  playGogginsGong(true);
                }}
                className="rounded-xl bg-red-600 px-4 py-3 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
              >
                {tr("تاقیکردنەوەی ئەلارم", "اختبار المنبه", "Test Brutal Alarm")}
              </button>
            </div>
          </div>
          <p className="text-[11px] text-zinc-500">
            {tr(
              "تێبینی: بۆ زەنگلێدان لە کاتی خۆیدا، پەڕەکە کراوە بهێڵەرەوە.",
              "ملاحظة: أبقِ الصفحة مفتوحة للتنبيه في الوقت المحدد.",
              "Note: Keep this tab open for scheduled in-app alarm firing."
            )}
          </p>
        </div>
      </div>

      {/* Row 2: #23 Anti-Doomscrolling + #24 Non-Negotiables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div
          className={`rounded-2xl border p-5 ${
            doomscrollLocked
              ? "border-red-600 bg-red-950/35"
              : "border-zinc-800 bg-zinc-950"
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("داخستنی دژی Doomscrolling (#23)", "قفل مكافحة التصفح (#23)", "Anti-Doomscrolling Lock (#23)")}
              </h3>
            </div>
            {doomscrollLocked && (
              <span className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                <Lock className="w-3 h-3" /> LOCKED
              </span>
            )}
          </div>
          <div className="flex items-end justify-between gap-4 mb-3">
            <div>
              <p className="text-xs text-zinc-400">
                {tr("بەکارهێنراوی ئەمڕۆ", "استخدام اليوم", "Used Today")}
              </p>
              <p className="text-3xl font-black text-white tabular-nums">
                {state.doomscrollUsedMin}
                <span className="text-sm font-medium text-zinc-500">
                  {" "}
                  / {state.doomscrollLimitMin} min
                </span>
              </p>
            </div>
            <label className="text-xs text-zinc-400">
              {tr("سنوور (خولەک)", "الحد (دقيقة)", "Limit (min)")}
              <input
                type="number"
                min={5}
                max={120}
                value={state.doomscrollLimitMin}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    doomscrollLimitMin: Math.max(5, Math.min(180, Number(e.target.value) || 20)),
                  }))
                }
                className="mt-1 block w-20 rounded-lg border border-zinc-700 bg-black px-2 py-1 text-white tabular-nums"
              />
            </label>
          </div>
          <div className="h-2.5 w-full rounded-full bg-black overflow-hidden mb-4 border border-zinc-800">
            <div
              className="h-full bg-red-600 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.round((state.doomscrollUsedMin / Math.max(1, state.doomscrollLimitMin)) * 100)
                )}%`,
              }}
            />
          </div>
          {doomscrollLocked ? (
            <div className="rounded-xl border border-red-500/60 bg-black/80 p-3 text-center mb-3">
              <p className="text-sm font-black text-red-400">
                {tr(
                  "تۆ سنووری سۆشیاڵ میدیات تێپەڕاند — مۆبایل دابنێ و بگەڕێوە بۆ جەنگ!",
                  "تجاوزت الحد المسموح — ضع الهاتف وعد للعمل!",
                  "DAILY LIMIT BREACHED — DROP THE PHONE AND EARN YOUR TIME!"
                )}
              </p>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDoomTimerRunning((v) => !v)}
              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
            >
              {doomTimerRunning
                ? tr("ڕاگرتنی تایمەر", "إيقاف المؤقت", "Pause Timer")
                : tr("دەستپێکی تایمەر", "بدء المؤقت", "Start Scroll Timer")}
            </button>
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({ ...prev, doomscrollUsedMin: prev.doomscrollUsedMin + 5 }))
              }
              className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-red-600 cursor-pointer"
            >
              +5 min
            </button>
            <button
              type="button"
              onClick={() => {
                setDoomTimerRunning(false);
                updateState((prev) => ({ ...prev, doomscrollUsedMin: 0 }));
              }}
              className="rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
              {tr("سفرکردنەوە", "تصفير", "Reset")}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("یاسا بێ-دانوستانەکان (#24)", "غير القابل للتفاوض (#24)", "Non-Negotiables (#24)")}
              </h3>
            </div>
            <span className="text-sm font-black text-red-500 tabular-nums">
              {state.nonNegStreak} {tr("ڕۆژ", "أيام", "DAY STREAK")}
            </span>
          </div>
          <div className="space-y-2 mb-3">
            {state.nonNegotiables.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      nonNegotiables: prev.nonNegotiables.map((n) =>
                        n.id === item.id ? { ...n, done: !n.done } : n
                      ),
                    }))
                  }
                  className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${item.done ? "text-red-500" : "text-zinc-600"}`}
                  />
                  <span className={`text-xs ${item.done ? "text-white font-semibold" : "text-zinc-400"}`}>
                    {item.label}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      nonNegotiables: prev.nonNegotiables.filter((n) => n.id !== item.id),
                    }))
                  }
                  className="text-zinc-600 hover:text-red-500 cursor-pointer"
                  aria-label="Remove"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          {state.nonNegotiables.length < 5 && (
            <div className="flex gap-2 mb-3">
              <input
                value={newNonNeg}
                onChange={(e) => setNewNonNeg(e.target.value)}
                placeholder={tr("ئەرکێکی ناچاری زیاد بکە...", "أضف مهمة إلزامية...", "Add mandatory item (max 5)...")}
                className="flex-1 rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white focus:border-red-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newNonNeg.trim()) return;
                  updateState((prev) => ({
                    ...prev,
                    nonNegotiables: [
                      ...prev.nonNegotiables,
                      { id: `nn-${Date.now()}`, label: newNonNeg.trim(), done: false },
                    ],
                  }));
                  setNewNonNeg("");
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                +
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!allNonNegDone}
              onClick={handleCompleteNonNegDay}
              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
            >
              {tr("تەواوکردنی ئەمڕۆ (+1)", "إكمال اليوم (+1)", "Lock Day (+1 Streak)")}
            </button>
            <button
              type="button"
              onClick={handleBreakNonNegDay}
              className="rounded-lg border border-red-900 bg-black px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-950/50 cursor-pointer"
            >
              {tr("لەدەستدان = سفر", "فشل = تصفير السلسلة", "Missed One (Reset to 0)")}
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: #25 Sleep Audit + #26 Financial Pact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Moon className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("پشکنینی خەو و سزای دواکەوتن (#25)", "تدقيق النوم (#25)", "Sleep Audit & Penalty (#25)")}
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
            <label className="text-zinc-400">
              {tr("خەوتن", "النوم", "Bed")}
              <input
                type="time"
                value={bedTime}
                onChange={(e) => setBedTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-black px-2 py-1.5 text-white tabular-nums"
              />
            </label>
            <label className="text-zinc-400">
              {tr("هەستان", "الاستيقاظ", "Woke")}
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-black px-2 py-1.5 text-white tabular-nums"
              />
            </label>
            <label className="text-zinc-400">
              {tr("ئامانج", "الهدف", "Target")}
              <input
                type="time"
                value={targetWake}
                onChange={(e) => setTargetWake(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-black px-2 py-1.5 text-white tabular-nums"
              />
            </label>
          </div>
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs text-zinc-400">
              {tr(`وزەی بەیانی: ${sleepEnergy}/10`, `الطاقة: ${sleepEnergy}/10`, `Energy: ${sleepEnergy}/10`)}
            </span>
            <input
              type="range"
              min={1}
              max={10}
              value={sleepEnergy}
              onChange={(e) => setSleepEnergy(Number(e.target.value))}
              className="flex-1 accent-red-600"
            />
            <button
              type="button"
              onClick={handleLogSleepAudit}
              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {tr("تۆمارکردن", "تسجيل", "Audit")}
            </button>
          </div>
          {state.sleepAudits.slice(0, 3).map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between border-t border-zinc-800/80 py-2 text-xs"
            >
              <span className="text-zinc-400 tabular-nums">
                {s.date} · {s.bedTime} → {s.wakeTime} ({s.energy}/10)
              </span>
              <span className={s.penaltyReps > 0 ? "text-red-400 font-bold" : "text-emerald-400 font-bold"}>
                {s.penaltyReps > 0 ? `${s.penaltyReps} penalty reps` : "ON TIME"}
              </span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Wallet className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("گرەوی دارایی و لێپرسینەوە (#26)", "العهد المالي (#26)", "Accountability Pact (#26)")}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  pledgeActive: !prev.pledgeActive,
                  pledgeAmountIqd: Math.max(1000, Number(pledgeAmtInput) || 25000),
                  pledgeCharity: pledgeCharityInput.trim() || "Local Charity",
                }))
              }
              className={`rounded-lg px-3 py-1 text-xs font-bold border cursor-pointer ${
                state.pledgeActive
                  ? "bg-red-600 border-red-500 text-white"
                  : "bg-black border-zinc-700 text-zinc-400"
              }`}
            >
              {state.pledgeActive ? tr("گرەو چالاکە", "العهد نشط", "LOCKED IN") : tr("چالاککردن", "تفعيل", "Activate")}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <label className="text-xs text-zinc-400">
              {tr("بڕی پارە (دینار)", "المبلغ (دينار)", "Stake (IQD)")}
              <input
                type="number"
                value={pledgeAmtInput}
                onChange={(e) => setPledgeAmtInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-black px-3 py-2 text-white tabular-nums"
              />
            </label>
            <label className="text-xs text-zinc-400">
              {tr("ڕێکخراو / خێرخوازی", "الجهة الخيرية", "Recipient Charity")}
              <input
                value={pledgeCharityInput}
                onChange={(e) => setPledgeCharityInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-black px-3 py-2 text-white"
              />
            </label>
          </div>
          <p className="text-[11px] text-zinc-500 mb-3">
            {tr(
              "ئەمە پەیمانێکی ڕاستەقینەی خۆتە؛ هیچ پارەیەک بە ئۆتۆماتیکی ناکێشرێتەوە — شکستهێنان واتا بەڵێنی بەخشین بە خێرخوازی.",
              "هذا عهد شخصي — لا يتم سحب أموال تلقائياً؛ الإخفاق يعني التزامك بالتبرع.",
              "Honor-based pledge (no auto-charging). Breaking your oath means you owe the donation."
            )}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setPledgeStatusMsg(
                  tr("پەیمانت پاراست! سەربەرزیت.", "حافظت على عهدك!", "Pact honored today. Respect earned.")
                );
                onAwardXp(50, tr("پەیمانی لێپرسینەوە پارێزرا!", "تم الالتزام بالعهد!", "Accountability pact kept!"));
              }}
              className="flex-1 rounded-lg bg-zinc-800 py-2 text-xs font-bold text-white hover:bg-zinc-700 cursor-pointer"
            >
              {tr("پەیمانم پاراست", "التزمت اليوم", "I Kept My Word")}
            </button>
            <button
              type="button"
              onClick={() => {
                setPledgeStatusMsg(
                  tr(
                    `شکستت هێنا: ${(Number(pledgeAmtInput) || 25000).toLocaleString()} دینار قەرزاریت بۆ ${pledgeCharityInput}.`,
                    `فشلت: تدين بـ ${(Number(pledgeAmtInput) || 25000).toLocaleString()} دينار لـ ${pledgeCharityInput}.`,
                    `Oath broken: you owe ${(Number(pledgeAmtInput) || 25000).toLocaleString()} IQD to ${pledgeCharityInput}.`
                  )
                );
                playGogginsGong(true);
              }}
              className="flex-1 rounded-lg border border-red-800 bg-red-950/40 py-2 text-xs font-bold text-red-400 cursor-pointer"
            >
              {tr("شکستم هێنا", "فشلت اليوم", "I Failed")}
            </button>
          </div>
          {pledgeStatusMsg && (
            <p className="mt-3 rounded-lg border border-zinc-800 bg-black px-3 py-2 text-xs text-zinc-200">
              {pledgeStatusMsg}
            </p>
          )}
        </div>
      </div>

      {/* Row 4: #27 Nightly After Action Report + #28 Punishment Wheel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <ClipboardCheck className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("ڕاپۆرتی شەوانە (After Action Report #27)", "تقرير ما بعد العمل (#27)", "After Action Report (#27)")}
            </h3>
          </div>
          <div className="space-y-2.5 mb-3">
            <textarea
              rows={2}
              value={aarSoft}
              onChange={(e) => setAarSoft(e.target.value)}
              placeholder={tr("١. ئەمڕۆ لە کوێدا نەرم و لاواز بوویت؟", "1. أين كنت ضعيفاً اليوم؟", "1. Where were you soft today?")}
              className="w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
            />
            <textarea
              rows={2}
              value={aarImprove}
              onChange={(e) => setAarImprove(e.target.value)}
              placeholder={tr("٢. چیت دەتوانی باشتر بکەیت؟", "2. ما الذي يمكنك تحسينه؟", "2. What could you have done better?")}
              className="w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
            />
            <textarea
              rows={2}
              value={aarTomorrow}
              onChange={(e) => setAarTomorrow(e.target.value)}
              placeholder={tr("٣. سبەی چی جەنگێکت لەبەردەمدایە؟", "3. ما هي معركة الغد؟", "3. Tomorrow's primary battle?")}
              className="w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
            />
          </div>
          {aarError && <p className="text-xs text-red-400 mb-2">{aarError}</p>}
          <button
            type="button"
            onClick={handleSaveAar}
            className="w-full rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
          >
            {tr("قوفڵدانی ڕاپۆرتی شەوانە", "حفظ التقرير الليلي", "Lock Nightly Report")}
          </button>
          {state.afterActionReports.length > 0 && (
            <div className="mt-3 rounded-xl border border-zinc-800 bg-black p-3 text-xs text-zinc-300">
              <p className="text-[11px] font-mono text-red-400 mb-1">
                {tr("دوایین ڕاپۆرت", "آخر تقرير", "Latest")} · {state.afterActionReports[0].date}
              </p>
              <p className="truncate">{state.afterActionReports[0].tomorrowMission}</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 flex flex-col items-center">
          <div className="flex items-center gap-2.5 self-start mb-2">
            <Flame className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("چەرخی سزا (Punishment Wheel #28)", "عجلة العقاب (#28)", "Punishment Wheel (#28)")}
            </h3>
          </div>
          <div className="relative my-2">
            <div className="absolute left-1/2 -top-2 -translate-x-1/2 z-10 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-white" />
            <svg
              width={220}
              height={220}
              viewBox="0 0 220 220"
              style={{
                transform: `rotate(${wheelAngle}deg)`,
                transition: wheelSpinning ? "transform 3.1s cubic-bezier(0.16, 1, 0.3, 1)" : "none",
              }}
            >
              {wheelPaths.map(({ item, d, tx, ty, midDeg }) => (
                <g key={item.id}>
                  <path d={d} fill={item.color} stroke="#3F3F46" strokeWidth="1.5" />
                  <text
                    x={tx}
                    y={ty}
                    fill="#FFFFFF"
                    fontSize="8.5"
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midDeg + 90} ${tx} ${ty})`}
                  >
                    {item.en.split(" ").slice(0, 2).join(" ")}
                  </text>
                </g>
              ))}
              <circle cx="110" cy="110" r="16" fill="#000000" stroke="#DC2626" strokeWidth="3" />
            </svg>
          </div>
          <button
            type="button"
            disabled={wheelSpinning}
            onClick={handleSpinWheel}
            className="mt-2 rounded-xl bg-red-600 px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
          >
            {wheelSpinning
              ? tr("دەسووڕێت...", "يدور...", "SPINNING...")
              : tr("بیسووڕێنە!", "أدر العجلة!", "SPIN FOR PUNISHMENT")}
          </button>
          {wheelResult && (
            <div className="mt-3 w-full rounded-xl border border-red-600/60 bg-black p-3 text-center">
              <p className="text-sm font-black text-red-400">
                {isKu ? wheelResult.ku : wheelResult.en}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Row 5: #29 Focus Bunker + #30 Mood vs Action Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-2">
            <Lock className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("بنکەری سەرنج (Focus Bunker #29)", "خندق التركيز (#29)", "Focus Bunker (#29)")}
            </h3>
          </div>
          <p className="text-xs text-zinc-400 mb-4">
            {tr(
              "ئەگەر لەم پەڕەیە بچیتە دەرەوە یان تابەکە بگۆڕیت، سیشنەکە دەستبەجێ هەڵدەوەشێتەوە.",
              "إذا غادرت التبويب أثناء العد التنازلي تُلغى الجلسة فوراً.",
              "Powered by live tab visibility monitoring: leaving this tab aborts your session."
            )}
          </p>
          <div className="rounded-2xl border border-zinc-800 bg-black p-6 text-center mb-4">
            <p className="text-5xl font-black font-mono text-white tabular-nums tracking-wider">
              {bunkerMin}:{bunkerSec}
            </p>
            {bunkerFailedReason && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-red-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                {bunkerFailedReason}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[15, 25, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                disabled={bunkerRunning}
                onClick={() => {
                  setBunkerMinutes(m);
                  setBunkerSecLeft(m * 60);
                  setBunkerFailedReason("");
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold border cursor-pointer disabled:opacity-40 ${
                  bunkerMinutes === m
                    ? "bg-zinc-800 border-red-600 text-white"
                    : "bg-black border-zinc-800 text-zinc-400"
                }`}
              >
                {m}m
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                if (bunkerRunning) {
                  setBunkerRunning(false);
                } else {
                  setBunkerFailedReason("");
                  if (bunkerSecLeft <= 0) setBunkerSecLeft(bunkerMinutes * 60);
                  setBunkerRunning(true);
                }
              }}
              className="ml-auto rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
            >
              {bunkerRunning
                ? tr("ڕاگرتن", "إيقاف", "Abort / Pause")
                : tr("چوونە ناو بنکەر", "دخول الخندق", "Enter Bunker")}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-white">
              {tr("گرافی مەزاج vs کردار (#30)", "المزاج مقابل الفعل (#30)", "Mood vs Action Graph (#30)")}
            </h3>
            <span className="text-[11px] text-zinc-500">1 – 10</span>
          </div>
          <div className="h-48 w-full mb-3" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.moodActions}>
                <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="#71717A" fontSize={10} />
                <YAxis domain={[0, 10]} stroke="#71717A" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09090B",
                    borderColor: "#3F3F46",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line
                  type="monotone"
                  dataKey="mood"
                  name={tr("مەزاج", "المزاج", "Mood")}
                  stroke="#71717A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="action"
                  name={tr("کردار", "الفعل", "Action")}
                  stroke="#DC2626"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-zinc-400">
              Mood: <strong className="text-white tabular-nums">{moodInput}</strong>
              <input
                type="range"
                min={1}
                max={10}
                value={moodInput}
                onChange={(e) => setMoodInput(Number(e.target.value))}
                className="w-20 accent-zinc-500"
              />
            </label>
            <label className="flex items-center gap-2 text-zinc-400">
              Action: <strong className="text-red-400 tabular-nums">{actionInput}</strong>
              <input
                type="range"
                min={1}
                max={10}
                value={actionInput}
                onChange={(e) => setActionInput(Number(e.target.value))}
                className="w-20 accent-red-600"
              />
            </label>
            <button
              type="button"
              onClick={handleAddMoodAction}
              className="ml-auto rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white cursor-pointer"
            >
              {tr("تۆمارکردن", "حفظ", "Log Day")}
            </button>
          </div>
        </div>
      </div>

      {/* Brutal Alarm Fullscreen Lock Modal */}
      {alarmModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/95 p-4">
          <div className="w-full max-w-md rounded-3xl border-2 border-red-600 bg-zinc-950 p-6 text-center shadow-2xl">
            <AlarmClock className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h2 className="text-2xl font-black text-white uppercase mb-1">
              {tr("هەستە! هیچ دواکەوتنێک نییە!", "استيقظ! لا تأجيل!", "GET UP! NO SNOOZE!")}
            </h2>
            <p className="text-xs text-zinc-400 mb-4">
              {tr("پرسیارەکە حەل بکە یان بچۆ بۆ سکواتی کامێرا", "حل التحدي أو افتح كاميرا السكوات", "Solve to dismiss or switch to Camera Squats")}
            </p>
            <div className="flex justify-center gap-2 mb-4">
              <button
                type="button"
                onClick={() => {
                  setAlarmMode("math");
                  setAlarmInput("");
                  setAlarmError("");
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  alarmMode === "math" ? "bg-red-600 text-white" : "bg-zinc-900 text-zinc-400"
                }`}
              >
                Math
              </button>
              <button
                type="button"
                onClick={() => {
                  setAlarmMode("type");
                  setAlarmInput("");
                  setAlarmError("");
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  alarmMode === "type" ? "bg-red-600 text-white" : "bg-zinc-900 text-zinc-400"
                }`}
              >
                Type Oath
              </button>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-black p-4 mb-3">
              <p className="text-lg font-mono font-black text-red-400 select-none">
                {alarmMode === "math" ? `${alarmChallenge.question} = ?` : alarmPhrase}
              </p>
            </div>
            <input
              value={alarmInput}
              onChange={(e) => setAlarmInput(e.target.value)}
              placeholder={alarmMode === "math" ? "Answer..." : "Type exact phrase..."}
              className="w-full rounded-xl border border-zinc-700 bg-black px-4 py-3 text-center text-sm text-white mb-2 focus:border-red-600 focus:outline-none"
            />
            {alarmError && <p className="text-xs text-red-400 mb-2">{alarmError}</p>}
            <button
              type="button"
              onClick={handleDismissAlarm}
              className="w-full rounded-xl bg-red-600 py-3 text-sm font-black text-white hover:bg-red-700 mb-2 cursor-pointer"
            >
              {tr("خامۆشکردنی ئەلارم", "إيقاف المنبه", "SILENCE ALARM")}
            </button>
            <button
              type="button"
              onClick={() => {
                setAlarmModalOpen(false);
                onOpenCameraForm();
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-black py-2.5 text-xs font-bold text-zinc-200 hover:border-red-500 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-red-500" />
              {tr("بچۆ بۆ سکواتی کامێرا (AI)", "انتقل إلى سكوات الكاميرا", "Switch to Camera Squats (AI)")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
