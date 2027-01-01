import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BookOpen,
  Bot,
  Camera,
  Check,
  Copy,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Loader2,
  Moon,
  Send,
  Smartphone,
  Sparkles,
  Upload,
  Utensils,
} from "lucide-react";
import { apiFetch } from "../../utils/apiClient";
import {
  GOGGINS_PRICING_TIERS,
  assessBurnoutVsLaziness,
  computeBadDayRatio,
  computeGogginsRank,
  isGogginsTrialActive,
} from "../../utils/gogginsEngine";
import type { AppLanguage, KurdishDialect, NavTab, UserProfile } from "../../types/kurdFit";
import { CameraWorkoutTrackerView } from "../CameraWorkoutTrackerView";
import { playGogginsGong, type GogginsOsState } from "./gogginsTypes";

interface Props {
  language: AppLanguage;
  dialect: KurdishDialect;
  profile: UserProfile;
  state: GogginsOsState;
  updateState: (updater: (prev: GogginsOsState) => GogginsOsState) => void;
  onAwardXp: (xp: number, msg: string) => void;
  onClaimGogginsTrial?: () => void;
  onClaimLiteTrial?: () => void;
  onNavigateTab?: (tab: NavTab) => void;
}

interface CoachMsg {
  role: "user" | "assistant";
  text: string;
}

export function AiAnalyticsSection({
  language,
  dialect,
  profile,
  state,
  updateState,
  onAwardXp,
  onClaimGogginsTrial,
  onClaimLiteTrial,
  onNavigateTab,
}: Props) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const tr = (ku: string, ar: string, en: string) => (isKu ? ku : isAr ? ar : en);

  // #41 AI Goggins Coach
  const [coachInput, setCoachInput] = useState("");
  const [coachBusy, setCoachBusy] = useState(false);
  const [coachMsgs, setCoachMsgs] = useState<CoachMsg[]>([
    {
      role: "assistant",
      text: tr(
        "هیچ قسەیەکی نەرمم بۆت نییە. چی کێشەت هەیە یان چی ڕاهێنانێک دەشاریتەوە؟ قسە بکە.",
        "لا أعذار هنا. ما الذي تتجنبه اليوم؟ تكلم.",
        "No soft talk here. Tell me what you're avoiding right now."
      ),
    },
  ]);

  // #42 Burnout vs Laziness
  const [sleepHours, setSleepHours] = useState(6);
  const [restingHr, setRestingHr] = useState(64);
  const [soreness, setSoreness] = useState(5);
  const [consecutiveDays, setConsecutiveDays] = useState(4);
  const [burnoutAiNote, setBurnoutAiNote] = useState("");
  const [burnoutBusy, setBurnoutBusy] = useState(false);

  // #46 Knowledge Protocol
  const [bookTitle, setBookTitle] = useState("");
  const [bookTarget, setBookTarget] = useState(250);
  const [readSec, setReadSec] = useState(0);
  const [readRunning, setReadRunning] = useState(false);

  // #48 Fuel vs Pleasure
  const [foodText, setFoodText] = useState("");

  // #49 Why Vault
  const [whyCaption, setWhyCaption] = useState("");
  const [whyBlur, setWhyBlur] = useState(false);
  const whyFileRef = useRef<HTMLInputElement | null>(null);

  // #50 Widget copy
  const [copiedWidget, setCopiedWidget] = useState(false);

  useEffect(() => {
    if (!readRunning) return;
    const id = window.setInterval(() => setReadSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [readRunning]);

  const burnout = useMemo(
    () =>
      assessBurnoutVsLaziness({
        sleepHours,
        restingHr,
        soreness,
        consecutiveHardDays: consecutiveDays,
      }),
    [sleepHours, restingHr, soreness, consecutiveDays]
  );

  const badDayStats = useMemo(() => computeBadDayRatio(state.moodActions), [state.moodActions]);

  const fuelStats = useMemo(() => {
    const total = state.fuelLogs.length;
    const fuel = state.fuelLogs.filter((f) => f.tag === "fuel").length;
    return { total, fuel, pct: total === 0 ? 100 : Math.round((fuel / total) * 100) };
  }, [state.fuelLogs]);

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
    [profile.xp, state.hellWeekDay, state.overtimeTotalMin, state.pullupsAllTime, state.callousLogs.length, state.souls.length]
  );

  const gogginsTrial = isGogginsTrialActive(profile.gogginsTrialUntilIso);
  const liteTrial = isGogginsTrialActive(profile.liteTrialUntilIso);

  const handleSendCoach = async () => {
    const msg = coachInput.trim();
    if (!msg || coachBusy) return;
    setCoachInput("");
    setCoachMsgs((prev) => [...prev, { role: "user", text: msg }]);
    setCoachBusy(true);
    try {
      const res = await apiFetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          mode: "goggins",
          language,
          dialect,
        }),
      });
      const data = (await res.json()) as { reply?: string; text?: string };
      const reply =
        data.reply ||
        data.text ||
        tr(
          "هەر ئێستا ڕاوەستە و بچۆ ١٠ خولەک کار بکە — قسە زۆر بەسە!",
          "توقف عن الكلام ونفّذ 10 دقائق الآن!",
          "Stop talking. Go execute 10 hard minutes right now."
        );
      setCoachMsgs((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch {
      setCoachMsgs((prev) => [
        ...prev,
        {
          role: "assistant",
          text: tr(
            "مێشکت بەهانە دەهێنێتەوە — کارەکەت تەواو بکە پێش ئەوەی بگەڕێیتەوە.",
            "عقلك يختلق الأعذار — أنجز المهمة أولاً.",
            "Network blip doesn't stop discipline. Execute the task right now."
          ),
        },
      ]);
    } finally {
      setCoachBusy(false);
    }
  };

  const handleAskBurnoutAi = async () => {
    setBurnoutBusy(true);
    try {
      const res = await apiFetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Evaluate burnout vs laziness: sleep=${sleepHours}h, restingHR=${restingHr}, soreness=${soreness}/10, consecutiveHardDays=${consecutiveDays}. Score=${burnout.score}/100 (${burnout.verdict}). Give 2 concise, blunt sentences.`,
          mode: "goggins",
          language,
          dialect,
        }),
      });
      const data = (await res.json()) as { reply?: string; text?: string };
      setBurnoutAiNote(data.reply || data.text || (isKu ? burnout.actionKu : burnout.actionEn));
    } catch {
      setBurnoutAiNote(isKu ? burnout.actionKu : burnout.actionEn);
    } finally {
      setBurnoutBusy(false);
    }
  };

  const handleDownloadUncommonReport = () => {
    const html = `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="UTF-8" />
<title>The Uncommon Report — ${profile.name}</title>
<style>
  body { background: #000; color: #fff; font-family: system-ui, sans-serif; padding: 36px; }
  h1 { color: #dc2626; letter-spacing: 0.08em; margin-bottom: 4px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 24px 0; }
  .card { background: #09090b; border: 1px solid #27272a; border-radius: 12px; padding: 16px; }
  .num { font-size: 28px; font-weight: 900; color: #dc2626; }
  @media print { body { background: #fff; color: #000; } .card { background: #f4f4f5; } }
</style>
</head>
<body>
  <h1>THE UNCOMMON REPORT</h1>
  <p>Operator: <strong>${profile.name}</strong> · Rank: <strong>${rankInfo.rank.labelEn}</strong> · ${new Date().toLocaleDateString()}</p>
  <div class="grid">
    <div class="card"><div>Hell Week Day</div><div class="num">${state.hellWeekDay} / 7</div></div>
    <div class="card"><div>Overtime Minutes</div><div class="num">${state.overtimeTotalMin}</div></div>
    <div class="card"><div>All-Time Pull-ups</div><div class="num">${state.pullupsAllTime}</div></div>
    <div class="card"><div>Bad Day Ratio</div><div class="num">${badDayStats.ratioPct}%</div></div>
    <div class="card"><div>Fuel Purity</div><div class="num">${fuelStats.pct}%</div></div>
    <div class="card"><div>Cold Plunges</div><div class="num">${state.coldPlungeCount}</div></div>
  </div>
  <h2>Cookies Earned (${state.cookies.length})</h2>
  <ul>${state.cookies.slice(0, 12).map((c) => `<li>${c.text}</li>`).join("") || "<li>Keep earning cookies.</li>"}</ul>
  <h2>Latest After Action Reports</h2>
  ${state.afterActionReports.slice(0, 5).map((r) => `<p><strong>${r.date}:</strong> Soft: ${r.softMoment} | Improve: ${r.improvement} | Tomorrow: ${r.tomorrowMission}</p>`).join("") || "<p>No reports logged yet.</p>"}
  <p style="margin-top:32px;color:#71717a;">Generated by Kurd Fit · Goggins OS — Print to PDF via Ctrl/Cmd+P.</p>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "uncommon-report.html";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onAwardXp(40, tr("ڕاپۆرتی Uncommon داگیرا!", "تم تنزيل تقرير Uncommon!", "Uncommon Report exported!"));
  };

  const handleAddWhyImage = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateState((prev) => ({
        ...prev,
        whyVault: [
          {
            id: `why-${Date.now()}`,
            caption: whyCaption.trim() || "Remember WHY you started.",
            imageDataUrl: String(reader.result || ""),
          },
          ...prev.whyVault,
        ].slice(0, 12),
      }));
      setWhyCaption("");
    };
    reader.readAsDataURL(file);
  };

  const verdictStyle =
    burnout.verdict === "burnout"
      ? "border-amber-500/60 bg-amber-950/30 text-amber-300"
      : burnout.verdict === "caution"
        ? "border-zinc-600 bg-zinc-900 text-zinc-200"
        : "border-red-600 bg-red-950/40 text-red-300";

  return (
    <div className="space-y-5">
      {/* Row 1: #41 AI Goggins Coach + #42 Burnout vs Laziness AI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 flex flex-col">
          <div className="flex items-center gap-2.5 mb-3">
            <Bot className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("ڕاهێنەری AI گۆگێنس (#41)", "مدرب الذكاء الاصطناعي (#41)", "AI Goggins Coach (#41)")}
            </h3>
          </div>
          <div className="flex-1 min-h-[200px] max-h-64 overflow-y-auto space-y-2 mb-3 pr-1">
            {coachMsgs.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "bg-zinc-900 text-zinc-200 ml-8 border border-zinc-800"
                    : "bg-red-950/35 text-white mr-8 border border-red-900/50"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={coachInput}
              onChange={(e) => setCoachInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleSendCoach()}
              placeholder={tr("قسە لەگەڵ ڕاهێنەری دڕندە بکە...", "تحدث مع المدرب...", "Confront your coach...")}
              className="flex-1 rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs text-white focus:border-red-600 focus:outline-none"
            />
            <button
              type="button"
              disabled={coachBusy}
              onClick={() => void handleSendCoach()}
              className="inline-flex items-center justify-center rounded-xl bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
            >
              {coachBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("Burnout یان تەمبەڵی؟ (#42)", "إرهاق أم كسل؟ (#42)", "Burnout vs Laziness AI (#42)")}
              </h3>
            </div>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">{burnout.score}/100</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs mb-3">
            <label className="text-zinc-400">
              {tr(`خەو: ${sleepHours}h`, `النوم: ${sleepHours}س`, `Sleep: ${sleepHours}h`)}
              <input type="range" min={2} max={10} step={0.5} value={sleepHours} onChange={(e) => setSleepHours(Number(e.target.value))} className="w-full accent-red-600 mt-1" />
            </label>
            <label className="text-zinc-400">
              {tr(`دڵی ئارام: ${restingHr}`, `نبض الراحة: ${restingHr}`, `Resting HR: ${restingHr}`)}
              <input type="range" min={45} max={105} value={restingHr} onChange={(e) => setRestingHr(Number(e.target.value))} className="w-full accent-red-600 mt-1" />
            </label>
            <label className="text-zinc-400">
              {tr(`ئازاری ماسوولکە: ${soreness}/10`, `الألم: ${soreness}/10`, `Soreness: ${soreness}/10`)}
              <input type="range" min={1} max={10} value={soreness} onChange={(e) => setSoreness(Number(e.target.value))} className="w-full accent-red-600 mt-1" />
            </label>
            <label className="text-zinc-400">
              {tr(`ڕۆژانی بەردەوام: ${consecutiveDays}`, `أيام متتالية: ${consecutiveDays}`, `Hard Streak: ${consecutiveDays}d`)}
              <input type="range" min={0} max={14} value={consecutiveDays} onChange={(e) => setConsecutiveDays(Number(e.target.value))} className="w-full accent-red-600 mt-1" />
            </label>
          </div>
          <div className={`rounded-xl border p-3 mb-3 ${verdictStyle}`}>
            <p className="text-sm font-black mb-1">{isKu ? burnout.titleKu : burnout.titleEn}</p>
            <p className="text-xs leading-relaxed">{burnoutAiNote || (isKu ? burnout.actionKu : burnout.actionEn)}</p>
          </div>
          <button
            type="button"
            disabled={burnoutBusy}
            onClick={() => void handleAskBurnoutAi()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-black py-2 text-xs font-bold text-white hover:border-red-600 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-red-500" />
            {burnoutBusy ? "Analyzing..." : tr("شیکردنەوەی زیاتر بە AI", "تحليل أعمق بالذكاء الاصطناعي", "Get Live AI Verdict")}
          </button>
        </div>
      </div>

      {/* Row 2: #43 Uncommon Report + #45 Darkest Mode + #47 Bad Day Ratio */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-5 h-5 text-red-500" />
            <h3 className="text-sm font-bold text-white">
              {tr("ڕاپۆرتی Uncommon PDF (#43)", "تقرير Uncommon (#43)", "The Uncommon Report (#43)")}
            </h3>
          </div>
          <p className="text-xs text-zinc-400 mb-4">
            {tr(
              "پەڕەیەکی پرێنتکەر (HTML→PDF) دروست دەکات بە هەموو ئامار و کوکی و ڕاپۆرتەکانت.",
              "يُنشئ تقريراً قابلاً للطباعة كـ PDF لكل إنجازاتك.",
              "Downloads a styled printable report (Save as PDF via browser print)."
            )}
          </p>
          <button
            type="button"
            onClick={handleDownloadUncommonReport}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {tr("داگرتنی ڕاپۆرت", "تحميل التقرير", "Export Report")}
          </button>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2 mb-2">
            <Moon className="w-5 h-5 text-red-500" />
            <h3 className="text-sm font-bold text-white">
              {tr("دۆخی تاریکترین (#45)", "الوضع الأشد ظلاماً (#45)", "Darkest Mode (#45)")}
            </h3>
          </div>
          <p className="text-xs text-zinc-400 mb-4">
            {tr(
              "شاشەی تەواو ڕەش (#000000) + سووری خوێناوی (#DC2626) لەگەڵ دەنگی گۆنگ.",
              "خلفية سوداء خالصة مع أحمر دموي وصوت الغونغ.",
              "Pure #000000 OLED blackness, #DC2626 accents & gong audio."
            )}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, darkestMode: !prev.darkestMode }))}
              className={`flex-1 rounded-xl py-2.5 text-xs font-bold border cursor-pointer ${
                state.darkestMode
                  ? "bg-red-600 border-red-500 text-white"
                  : "bg-black border-zinc-700 text-zinc-300"
              }`}
            >
              {state.darkestMode ? "PURE BLACK ON" : "DARKEST OFF"}
            </button>
            <button
              type="button"
              onClick={() => playGogginsGong(true)}
              className="rounded-xl border border-zinc-700 bg-black px-3 py-2.5 text-xs font-bold text-zinc-200 cursor-pointer"
            >
              GONG
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2 mb-2">
            <Flame className="w-5 h-5 text-red-500" />
            <h3 className="text-sm font-bold text-white">
              {tr("ڕێژەی ڕۆژە خراپەکان (#47)", "نسبة الأيام الصعبة (#47)", "Bad Day Ratio (#47)")}
            </h3>
          </div>
          <p className="text-4xl font-black text-red-500 tabular-nums mb-1">{badDayStats.ratioPct}%</p>
          <p className="text-xs text-zinc-400">
            {badDayStats.hardDaysExecuted} / {badDayStats.hardDaysCount}{" "}
            {tr("ڕۆژی قورس جێبەجێکراون", "أيام صعبة تم إنجازها", "hard days executed (mood ≤ 4, action ≥ 7)")}
          </p>
        </div>
      </div>

      {/* Row 3: #44 Live Camera AI Form & Rep Counter */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
        <div className="flex items-center gap-2.5 mb-3">
          <Camera className="w-5 h-5 text-red-500" />
          <h3 className="text-base font-bold text-white">
            {tr("پشکنەری فۆڕم و ژمێرەری AI کامێرا (#44)", "عداد التكرار بالذكاء الاصطناعي (#44)", "AI Form & Rep Counter (#44)")}
          </h3>
        </div>
        <CameraWorkoutTrackerView
          language={language}
          onLogCompletedSession={({ exerciseName, reps, holdSeconds }) => {
            if (/pull/i.test(exerciseName)) {
              updateState((prev) => ({
                ...prev,
                pullupsToday: prev.pullupsToday + reps,
                pullupsMonth: prev.pullupsMonth + reps,
                pullupsAllTime: prev.pullupsAllTime + reps,
              }));
            }
            onAwardXp(
              60,
              tr(
                `کامێرا تۆماری کرد: ${reps || holdSeconds} (${exerciseName})`,
                `تم تسجيل ${reps || holdSeconds} (${exerciseName})`,
                `Camera session logged: ${reps || holdSeconds} (${exerciseName})`
              )
            );
          }}
        />
      </div>

      {/* Row 4: #46 Knowledge Protocol + #48 Fuel Not Pleasure */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("پڕۆتۆکۆڵی مەعریفە (#46)", "بروتوكول المعرفة (#46)", "Knowledge Protocol (#46)")}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setReadRunning((v) => !v)}
              className="rounded-lg border border-zinc-700 bg-black px-2.5 py-1 text-[11px] font-mono text-white tabular-nums cursor-pointer"
            >
              {Math.floor(readSec / 60)}:{String(readSec % 60).padStart(2, "0")} {readRunning ? "PAUSE" : "READ"}
            </button>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder={tr("ناوی کتێب...", "اسم الكتاب...", "Book title...")}
              className="flex-1 rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white"
            />
            <input
              type="number"
              value={bookTarget}
              onChange={(e) => setBookTarget(Number(e.target.value) || 200)}
              className="w-20 rounded-lg border border-zinc-800 bg-black px-2 py-1.5 text-xs text-white tabular-nums"
            />
            <button
              type="button"
              onClick={() => {
                if (!bookTitle.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  books: [
                    { id: `bk-${Date.now()}`, title: bookTitle.trim(), pagesRead: 0, targetPages: bookTarget },
                    ...prev.books,
                  ],
                }));
                setBookTitle("");
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              +
            </button>
          </div>
          <div className="space-y-2">
            {state.books.map((bk) => (
              <div key={bk.id} className="rounded-xl border border-zinc-800 bg-black p-2.5 text-xs">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-white truncate">{bk.title}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        books: prev.books.map((it) =>
                          it.id === bk.id ? { ...it, pagesRead: Math.min(it.targetPages, it.pagesRead + 10) } : it
                        ),
                      }))
                    }
                    className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-white cursor-pointer"
                  >
                    +10 pg
                  </button>
                </div>
                <p className="text-[11px] text-zinc-400 tabular-nums">
                  {bk.pagesRead} / {bk.targetPages} pages
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Utensils className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("خواردن بۆ وزە نەک چێژ (#48)", "وقود لا متعة (#48)", "Fuel, Not Pleasure (#48)")}
              </h3>
            </div>
            <span className="text-sm font-black text-red-400 tabular-nums">{fuelStats.pct}% FUEL</span>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              value={foodText}
              onChange={(e) => setFoodText(e.target.value)}
              placeholder={tr("چیت خوارد؟", "ماذا أكلت؟", "What did you eat?")}
              className="flex-1 rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!foodText.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  fuelLogs: [
                    { id: `fl-${Date.now()}`, food: foodText.trim(), tag: "fuel" as const, time: new Date().toLocaleTimeString() },
                    ...prev.fuelLogs,
                  ].slice(0, 20),
                }));
                setFoodText("");
              }}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              FUEL
            </button>
            <button
              type="button"
              onClick={() => {
                if (!foodText.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  fuelLogs: [
                    { id: `fl-${Date.now()}`, food: foodText.trim(), tag: "pleasure" as const, time: new Date().toLocaleTimeString() },
                    ...prev.fuelLogs,
                  ].slice(0, 20),
                }));
                setFoodText("");
              }}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              JUNK
            </button>
          </div>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {state.fuelLogs.map((f) => (
              <div key={f.id} className="flex items-center justify-between text-xs rounded-lg border border-zinc-800 bg-black px-2.5 py-1.5">
                <span className="text-zinc-200">{f.food}</span>
                <span className={`font-bold text-[10px] ${f.tag === "fuel" ? "text-emerald-400" : "text-red-400"}`}>
                  {f.tag.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 5: #49 Personal Why Vault + #50 Home Screen Widget Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-white">
              {tr("کەزێنەی 'بۆچی' (#49)", "خزنة اللماذا (#49)", "Personal 'Why' Vault (#49)")}
            </h3>
            <button
              type="button"
              onClick={() => setWhyBlur((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-black px-2.5 py-1 text-xs text-zinc-300 cursor-pointer"
            >
              {whyBlur ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {whyBlur ? "Show" : "Blur"}
            </button>
          </div>
          <div className="flex gap-2 mb-3">
            <input
              value={whyCaption}
              onChange={(e) => setWhyCaption(e.target.value)}
              placeholder={tr("بۆچی دەستت پێکرد؟", "لماذا بدأت؟", "Why do you refuse to quit?")}
              className="flex-1 rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white"
            />
            <input ref={whyFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleAddWhyImage(e.target.files?.[0])} />
            <button
              type="button"
              onClick={() => whyFileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Photo
            </button>
          </div>
          <div className={`grid grid-cols-2 gap-2 ${whyBlur ? "blur-md select-none" : ""}`}>
            {state.whyVault.map((w) => (
              <div key={w.id} className="rounded-xl border border-zinc-800 bg-black overflow-hidden">
                {w.imageDataUrl && <img src={w.imageDataUrl} alt={w.caption} className="w-full h-24 object-cover" />}
                <p className="p-2 text-[11px] text-zinc-200">{w.caption}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Smartphone className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("ویجێتی شاشەی سەرەکی (#50)", "ويدجت الشاشة الرئيسية (#50)", "Home Screen Widget (#50)")}
            </h3>
          </div>
          <div className="rounded-2xl border border-red-900/60 bg-black p-4 mb-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black tracking-widest text-red-500">GOGGINS OS</span>
              <span className="text-[10px] font-mono text-zinc-500 tabular-nums">DAY {state.hellWeekDay}/7</span>
            </div>
            <p className="text-lg font-black text-white leading-tight mb-1">
              {tr("کەس نایەت بۆ ڕزگارکردنت.", "لن ينقذك أحد.", "NOBODY IS COMING.")}
            </p>
            <p className="text-xs text-zinc-400 tabular-nums">
              {state.pullupsAllTime} PU · {state.overtimeTotalMin}m OT · {state.nonNegStreak}d Streak
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(
                "Install Kurd Fit on your home screen: Share / Menu -> Add to Home Screen."
              );
              setCopiedWidget(true);
              window.setTimeout(() => setCopiedWidget(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs font-bold text-white cursor-pointer"
          >
            {copiedWidget ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {tr("ڕێنمایی دانان لەسەر شاشە", "نسخ دليل الإضافة", "Copy Install Guide")}
          </button>
        </div>
      </div>

      {/* 3-Tier Goggins OS Pricing Matrix + Dual 7-Day Free Trials */}
      <div className="rounded-2xl border border-red-900/60 bg-black p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-xl font-black text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-red-500" />
              {tr("پلانەکانی Goggins OS + ٧ ڕۆژ تاقیکردنەوەی بێبەرامبەر", "باقات غوغينز + تجربة مجانية 7 أيام", "Goggins OS Tiers & 7-Day Free Trials")}
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              {tr(
                "دەتوانیت ٧ ڕۆژ بێبەرامبەر لە بەشی Goggins و ٧ ڕۆژ لە بەشی Keto/Gym تاقی بکەیتەوە.",
                "يمكنك تجربة 7 أيام مجانية في Goggins و 7 أيام في Keto/Gym.",
                "Unlock a 7-day free trial in Goggins OS AND a separate 7-day free trial in Keto/Gym Lite."
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {gogginsTrial.active ? (
              <span className="rounded-xl border border-red-500 bg-red-950/50 px-4 py-2 text-xs font-bold text-red-300 tabular-nums">
                Goggins Trial: {gogginsTrial.daysRemaining}d left
              </span>
            ) : !profile.gogginsTrialUsed && onClaimGogginsTrial ? (
              <button
                type="button"
                onClick={onClaimGogginsTrial}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-black text-white hover:bg-red-700 cursor-pointer"
              >
                {tr("٧ ڕۆژ تاقیکردنەوەی Goggins", "ابدأ تجربة Goggins (7 أيام)", "Start 7-Day Goggins Trial")}
              </button>
            ) : null}
            {liteTrial.active ? (
              <span className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-200 tabular-nums">
                Keto/Gym Trial: {liteTrial.daysRemaining}d left
              </span>
            ) : !profile.liteTrialUsed && onClaimLiteTrial ? (
              <button
                type="button"
                onClick={onClaimLiteTrial}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:border-red-500 cursor-pointer"
              >
                {tr("٧ ڕۆژ Keto/Gym بێبەرامبەر", "تجربة Keto/Gym (7 أيام)", "Start 7-Day Keto/Gym Trial")}
              </button>
            ) : onNavigateTab ? (
              <button
                type="button"
                onClick={() => onNavigateTab("vip")}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {tr("پلانەکانی VIP", "خطط VIP", "View All Plans")}
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {GOGGINS_PRICING_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between ${
                tier.id === "savage"
                  ? "border-red-600 bg-red-950/20"
                  : tier.id === "warrior"
                    ? "border-zinc-700 bg-zinc-950"
                    : "border-zinc-800 bg-zinc-950/60"
              }`}
            >
              <div>
                <p className="text-xs font-bold text-red-400 uppercase tracking-wider mb-1">
                  {isKu ? tier.nameKu : tier.nameEn}
                </p>
                <p className="text-2xl font-black text-white tabular-nums mb-1">{tier.priceLabel}</p>
                <p className="text-xs text-zinc-400 mb-4">{isKu ? tier.summaryKu : tier.summaryEn}</p>
                <ul className="space-y-2 text-xs text-zinc-200 mb-5">
                  {(isKu ? tier.featuresKu : tier.featuresEn).map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (tier.id !== "free" && !profile.gogginsTrialUsed && onClaimGogginsTrial) {
                    onClaimGogginsTrial();
                  } else if (onNavigateTab) {
                    onNavigateTab("vip");
                  }
                }}
                className={`w-full rounded-xl py-2.5 text-xs font-bold cursor-pointer ${
                  tier.id === "savage"
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "border border-zinc-700 bg-black text-white hover:border-red-500"
                }`}
              >
                {tier.id === "free"
                  ? tr("چالاکە", "مفعل", "Active")
                  : !profile.gogginsTrialUsed
                    ? tr("دەستپێکی ٧ ڕۆژی بێبەرامبەر", "ابدأ 7 أيام مجانية", "Try 7 Days Free")
                    : tr("هەڵبژاردنی پلان", "اختر الباقة", "Upgrade Plan")}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
