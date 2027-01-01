import { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BellRing,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  MapPin,
  Mic,
  ShieldCheck,
  Square,
  Swords,
  Trash2,
  Trophy,
  Unlock,
  Users,
} from "lucide-react";
import {
  GOGGINS_RANKS,
  computeGogginsRank,
  evaluateAntiSoftBadges,
} from "../../utils/gogginsEngine";
import type { AppLanguage, UserProfile } from "../../types/kurdFit";
import type { GogginsOsState } from "./gogginsTypes";

interface Props {
  language: AppLanguage;
  profile: UserProfile;
  state: GogginsOsState;
  updateState: (updater: (prev: GogginsOsState) => GogginsOsState) => void;
  onAwardXp: (xp: number, msg: string) => void;
  onTriggerSurpriseCheck: () => void;
}

interface VoiceNote {
  id: string;
  label: string;
  url: string;
  durationSec: number;
}

export function SquadSocialSection({
  language,
  profile,
  state,
  updateState,
  onAwardXp,
  onTriggerSurpriseCheck,
}: Props) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const tr = (ku: string, ar: string, en: string) => (isKu ? ku : isAr ? ar : en);

  // #31 Lie Detector Check-in
  const [proofTask, setProofTask] = useState("");
  const [proofStatus, setProofStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // #32 Squad
  const [newMateName, setNewMateName] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // #35 Duel
  const [duelOpp, setDuelOpp] = useState("");
  const [duelMetric, setDuelMetric] = useState("Push-ups / Pull-ups");

  // #37 Voice Notes (MediaRecorder)
  const [recording, setRecording] = useState(false);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  const [recError, setRecError] = useState("");
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recStartRef = useRef<number>(0);

  // #38 Proof Card Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [proofHeadline, setProofHeadline] = useState("STAY HARD");

  // #40 Future Self Letter
  const [letterText, setLetterText] = useState("");
  const defaultUnlock = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().slice(0, 10);
  }, []);
  const [unlockDate, setUnlockDate] = useState(defaultUnlock);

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

  const badges = useMemo(
    () =>
      evaluateAntiSoftBadges({
        fourAmCount: state.fourAmCount,
        sugarFreeDays: state.sugarFreeDays,
        noSocialDays: state.noSocialDays,
        hellDaysCompleted: state.hellWeekDay,
        totalPullups: state.pullupsAllTime,
        coldPlunges: state.coldPlungeCount,
      }),
    [state.fourAmCount, state.sugarFreeDays, state.noSocialDays, state.hellWeekDay, state.pullupsAllTime, state.coldPlungeCount]
  );

  const leaderboard = useMemo(() => {
    return [...state.squad]
      .map((m) => ({
        ...m,
        powerScore: m.overtimeMin * 5 + m.hellDays * 150 + m.pullups * 2 + m.streak * 40,
      }))
      .sort((a, b) => b.powerScore - a.powerScore);
  }, [state.squad]);

  // Draw Proof Card onto HTML5 canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = 720;
    const H = 960;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);

    // Subtle red glow bar
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "rgba(220,38,38,0.22)");
    grad.addColorStop(0.5, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(220,38,38,0.18)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.fillStyle = "#DC2626";
    ctx.font = "900 28px sans-serif";
    ctx.fillText("KURD FIT · GOGGINS OS", 72, 110);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 72px sans-serif";
    ctx.fillText((proofHeadline || "STAY HARD").toUpperCase().slice(0, 14), 72, 230);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 24px sans-serif";
    ctx.fillText(`RANK: ${rankInfo.rank.labelEn.toUpperCase()}`, 72, 290);
    ctx.fillText(`OPERATOR: ${(profile.name || "WARRIOR").toUpperCase()}`, 72, 330);

    const metrics = [
      ["HELL WEEK DAY", `${state.hellWeekDay} / 7`],
      ["OVERTIME", `${state.overtimeTotalMin} MIN`],
      ["PULL-UPS", `${state.pullupsAllTime}`],
      ["COLD PLUNGES", `${state.coldPlungeCount}`],
      ["SOULS TAKEN", `${state.souls.length}`],
      ["STREAK", `${state.nonNegStreak} DAYS`],
    ];
    let y = 430;
    metrics.forEach(([label, val]) => {
      ctx.fillStyle = "#18181B";
      ctx.fillRect(72, y - 40, W - 144, 62);
      ctx.fillStyle = "#A1A1AA";
      ctx.font = "700 20px sans-serif";
      ctx.fillText(label, 96, y - 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 26px monospace";
      const textW = ctx.measureText(val).width;
      ctx.fillText(val, W - 96 - textW, y);
      y += 78;
    });

    ctx.fillStyle = "#71717A";
    ctx.font = "600 18px monospace";
    ctx.fillText(new Date().toLocaleDateString() + " · NO EXCUSES", 72, H - 72);
  }, [
    proofHeadline,
    rankInfo.rank.labelEn,
    profile.name,
    state.hellWeekDay,
    state.overtimeTotalMin,
    state.pullupsAllTime,
    state.coldPlungeCount,
    state.souls.length,
    state.nonNegStreak,
  ]);

  const handleCopy = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(""), 2000);
  };

  const handleGpsProof = () => {
    if (!navigator.geolocation) {
      setProofStatus(tr("GPS لەم بڕاوزەرەدا نییە.", "GPS غير مدعوم.", "Geolocation unsupported."));
      return;
    }
    setProofStatus(tr("خەریکی وەرگرتنی GPS...", "جارٍ تحديد الموقع...", "Capturing GPS stamp..."));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const detail = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
        updateState((prev) => ({
          ...prev,
          lieProofLogs: [
            {
              id: `lp-${Date.now()}`,
              task: proofTask.trim() || "Verified outdoor mission",
              proofType: "gps" as const,
              detail,
              date: new Date().toLocaleTimeString(),
            },
            ...prev.lieProofLogs,
          ].slice(0, 15),
        }));
        setProofTask("");
        setProofStatus(tr("بەڵگەی GPS تۆمارکرا!", "تم تسجيل إثبات GPS!", "GPS proof stamped!"));
        onAwardXp(40, tr("چێک-ئینی بێ درۆ تۆمارکرا!", "تم التحقق من الإنجاز!", "Lie Detector proof logged!"));
      },
      () => {
        setProofStatus(tr("ڕێگەپێدانی GPS دراوە نییە.", "تم رفض إذن GPS.", "Location permission denied."));
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  };

  const handlePhotoProof = (file?: File) => {
    if (!file) return;
    updateState((prev) => ({
      ...prev,
      lieProofLogs: [
        {
          id: `lp-${Date.now()}`,
          task: proofTask.trim() || "Verified photo proof",
          proofType: "photo" as const,
          detail: file.name,
          date: new Date().toLocaleTimeString(),
        },
        ...prev.lieProofLogs,
      ].slice(0, 15),
    }));
    setProofTask("");
    setProofStatus(tr("بەڵگەی وێنە تۆمارکرا!", "تم تسجيل إثبات الصورة!", "Photo proof verified!"));
    onAwardXp(40, tr("بەڵگەی وێنە پشتڕاستکرایەوە!", "تم إثبات الصورة!", "Photo check-in logged!"));
  };

  const startRecording = async () => {
    setRecError("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setRecError(tr("تۆمارکردنی دەنگ بەردەست نییە.", "التسجيل الصوتي غير مدعوم.", "MediaRecorder not supported here."));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const dur = Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000));
        setVoiceNotes((prev) => [
          { id: `vn-${Date.now()}`, label: `War Note #${prev.length + 1}`, url, durationSec: dur },
          ...prev,
        ]);
        stream.getTracks().forEach((t) => t.stop());
      };
      recStartRef.current = Date.now();
      mediaRecRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setRecError(tr("ڕێگەی مایکرۆفۆن نەدرا.", "تم رفض إذن الميكروفون.", "Microphone permission denied."));
    }
  };

  const stopRecording = () => {
    mediaRecRef.current?.stop();
    setRecording(false);
  };

  const downloadProofCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "goggins-proof-card.png";
    a.click();
    onAwardXp(30, tr("کارتی بەڵگە داگیرا!", "تم تحميل بطاقة الإثبات!", "Proof Card exported!"));
  };

  const squadMissedCount = state.squad.filter((m) => !m.doneToday).length;

  return (
    <div className="space-y-5">
      {/* Row 1: #34 Military Rank System + #31 Lie Detector Check-in */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("سیستەمی پلەی سەربازی (#34)", "الرتب العسكرية (#34)", "Military Rank System (#34)")}
              </h3>
            </div>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">
              {rankInfo.score.toLocaleString()} PTS
            </span>
          </div>
          <p className="text-2xl font-black text-white mb-1" style={{ color: rankInfo.rank.color }}>
            {isKu ? rankInfo.rank.labelKu : isAr ? rankInfo.rank.labelAr : rankInfo.rank.labelEn}
          </p>
          <p className="text-xs text-zinc-400 mb-3">
            {rankInfo.nextRank
              ? `${rankInfo.progressPct}% → ${isKu ? rankInfo.nextRank.labelKu : rankInfo.nextRank.labelEn} (${rankInfo.nextRank.minScore.toLocaleString()} PTS)`
              : tr("گەیشتیتە بەرزترین پلە!", "بلغت أعلى رتبة!", "Maximum Tier Reached!")}
          </p>
          <div className="h-3 w-full rounded-full bg-black border border-zinc-800 overflow-hidden mb-4">
            <div
              className="h-full bg-red-600 transition-all"
              style={{ width: `${rankInfo.progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {GOGGINS_RANKS.map((r) => {
              const reached = rankInfo.score >= r.minScore;
              return (
                <div
                  key={r.id}
                  className={`rounded-lg border px-1.5 py-2 text-center text-[10px] font-bold ${
                    reached
                      ? "border-red-600 bg-red-950/30 text-white"
                      : "border-zinc-800 bg-black text-zinc-600"
                  }`}
                >
                  {r.labelEn.split(" ")[0]}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <ShieldCheck className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("چێک-ئینی دژە-درۆ (#31)", "التحقق المضاد للكذب (#31)", "Lie Detector Check-in (#31)")}
            </h3>
          </div>
          <input
            value={proofTask}
            onChange={(e) => setProofTask(e.target.value)}
            placeholder={tr("کام ڕاهێنانەت تەواو کرد؟", "ما التمرين المنجز؟", "Which hard task did you finish?")}
            className="w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs text-white mb-3 focus:border-red-600 focus:outline-none"
          />
          <div className="flex flex-wrap gap-2 mb-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handlePhotoProof(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              {tr("بەڵگەی وێنە", "إثبات بصورة", "Attach Photo Proof")}
            </button>
            <button
              type="button"
              onClick={handleGpsProof}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs font-bold text-white hover:border-red-600 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-red-500" />
              {tr("مۆری GPS", "ختم GPS", "Stamp GPS")}
            </button>
          </div>
          {proofStatus && <p className="text-xs text-emerald-400 mb-2">{proofStatus}</p>}
          <div className="space-y-1.5 max-h-28 overflow-y-auto">
            {state.lieProofLogs.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between text-[11px] rounded-lg border border-zinc-800 bg-black px-2.5 py-1.5"
              >
                <span className="text-zinc-200 truncate">{l.task}</span>
                <span className="text-red-400 font-mono shrink-0 ml-2">
                  {l.proofType.toUpperCase()} · {l.date}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: #32 Squad Accountability + #33 Savage Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("گرووپی لێپرسینەوە (Squad #32)", "مجموعة المساءلة (#32)", "Squad Accountability (#32)")}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy("squad", "Join my Kurd Fit Goggins OS Squad — no excuses, daily proof!")
              }
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-black px-2.5 py-1 text-[11px] text-zinc-200 cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              {copiedKey === "squad" ? "Copied" : tr("بانگهێشت", "دعوة", "Invite")}
            </button>
          </div>
          {squadMissedCount > 0 && (
            <div className="rounded-xl border border-red-600/60 bg-red-950/30 px-3 py-2 text-xs text-red-300 mb-3">
              {tr(
                `ئاگاداری: ${squadMissedCount} ئەندام هێشتا چێک-ئینیان نەکردووە!`,
                `تنبيه: ${squadMissedCount} أعضاء لم يسجلوا إنجازهم اليوم!`,
                `Streak Risk Alert: ${squadMissedCount} squad member(s) haven't checked in today.`
              )}
            </div>
          )}
          <div className="flex gap-2 mb-3">
            <input
              value={newMateName}
              onChange={(e) => setNewMateName(e.target.value)}
              placeholder={tr("ناوی هاوڕێی جەنگ (3-5 کەس)...", "اسم الشريك...", "Add teammate name (max 5)...")}
              className="flex-1 rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              disabled={state.squad.length >= 5}
              onClick={() => {
                if (!newMateName.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  squad: [
                    ...prev.squad,
                    {
                      id: `sq-${Date.now()}`,
                      name: newMateName.trim(),
                      streak: 0,
                      doneToday: false,
                      overtimeMin: 0,
                      pullups: 0,
                      hellDays: 0,
                    },
                  ],
                }));
                setNewMateName("");
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
            >
              +
            </button>
          </div>
          <div className="space-y-2">
            {state.squad.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs"
              >
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      squad: prev.squad.map((it) =>
                        it.id === m.id
                          ? { ...it, doneToday: !it.doneToday, streak: !it.doneToday ? it.streak + 1 : Math.max(0, it.streak - 1) }
                          : it
                      ),
                    }))
                  }
                  className="flex items-center gap-2 text-left cursor-pointer"
                >
                  <CheckCircle2 className={`w-4 h-4 ${m.doneToday ? "text-emerald-400" : "text-red-500"}`} />
                  <span className="font-bold text-white">{m.name}</span>
                  <span className="text-zinc-500 tabular-nums">{m.streak}d</span>
                </button>
                {m.id !== "sq-me" && (
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        squad: prev.squad.filter((it) => it.id !== m.id),
                      }))
                    }
                    className="text-zinc-600 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("لیستی ڕکابەری دڕندان (#33)", "لوحة المتصدرين (#33)", "Savage Leaderboard (#33)")}
              </h3>
            </div>
            <span className="text-[10px] font-mono text-zinc-500">LOCAL SQUAD</span>
          </div>
          <div className="space-y-2">
            {leaderboard.map((m, i) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-black px-3 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className={`font-black tabular-nums ${i === 0 ? "text-red-500" : "text-zinc-500"}`}>
                    #{i + 1}
                  </span>
                  <span className="font-bold text-white">{m.name}</span>
                </div>
                <div className="text-right font-mono text-[11px] text-zinc-400 tabular-nums">
                  {m.powerScore} pts · {m.overtimeMin}m OT · {m.pullups} PU
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: #35 1v1 Duel + #36 Anti-Soft Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Swords className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("تەحەددای ١ بە ١ (#35)", "تحدي 1 ضد 1 (#35)", "1v1 Duel Mode (#35)")}
            </h3>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            <input
              value={duelOpp}
              onChange={(e) => setDuelOpp(e.target.value)}
              placeholder={tr("ناوی ڕکابەر...", "اسم المنافس...", "Opponent name...")}
              className="flex-1 min-w-[120px] rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white"
            />
            <input
              value={duelMetric}
              onChange={(e) => setDuelMetric(e.target.value)}
              placeholder="Metric"
              className="w-36 rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!duelOpp.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  duels: [
                    {
                      id: `d-${Date.now()}`,
                      opponent: duelOpp.trim(),
                      metric: duelMetric.trim() || "Pull-ups",
                      myScore: 0,
                      oppScore: 0,
                      daysLeft: 7,
                    },
                    ...prev.duels,
                  ],
                }));
                setDuelOpp("");
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              {tr("دەستپێکردن", "ابدأ", "Start 7d Duel")}
            </button>
          </div>
          <div className="space-y-2">
            {state.duels.map((d) => (
              <div key={d.id} className="rounded-xl border border-zinc-800 bg-black p-3 text-xs">
                <div className="flex justify-between mb-2">
                  <span className="font-bold text-white">YOU vs {d.opponent}</span>
                  <span className="text-red-400 font-mono">{d.metric} · {d.daysLeft}d</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        duels: prev.duels.map((x) => (x.id === d.id ? { ...x, myScore: x.myScore + 1 } : x)),
                      }))
                    }
                    className="rounded bg-red-600 px-2.5 py-1 font-bold text-white tabular-nums cursor-pointer"
                  >
                    ME: {d.myScore} (+1)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        duels: prev.duels.map((x) => (x.id === d.id ? { ...x, oppScore: x.oppScore + 1 } : x)),
                      }))
                    }
                    className="rounded bg-zinc-800 px-2.5 py-1 font-bold text-zinc-200 tabular-nums cursor-pointer"
                  >
                    {d.opponent}: {d.oppScore} (+1)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <h3 className="text-base font-bold text-white mb-3">
            {tr("مەدالیاکانی دژە-تەمبەڵی (#36)", "أوسمة مكافحة الكسل (#36)", "Anti-Soft Badges (#36)")}
          </h3>
          <div className="flex flex-wrap gap-2 mb-3">
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, fourAmCount: prev.fourAmCount + 1 }))}
              className="rounded-lg border border-zinc-700 bg-black px-2.5 py-1 text-[11px] text-zinc-200 cursor-pointer"
            >
              +1 4AM ({state.fourAmCount})
            </button>
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, sugarFreeDays: prev.sugarFreeDays + 1 }))}
              className="rounded-lg border border-zinc-700 bg-black px-2.5 py-1 text-[11px] text-zinc-200 cursor-pointer"
            >
              +1 No Sugar ({state.sugarFreeDays}d)
            </button>
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, noSocialDays: prev.noSocialDays + 1 }))}
              className="rounded-lg border border-zinc-700 bg-black px-2.5 py-1 text-[11px] text-zinc-200 cursor-pointer"
            >
              +1 No Social ({state.noSocialDays}d)
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`rounded-xl border p-2.5 text-xs ${
                  b.unlocked
                    ? "border-red-600 bg-red-950/30 text-white"
                    : "border-zinc-800 bg-black text-zinc-500"
                }`}
              >
                <p className="font-bold">{isKu ? b.ku : b.en}</p>
                <p className="text-[10px] mt-0.5">{b.unlocked ? "UNLOCKED" : "LOCKED"}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 4: #37 Voice Notes + #38 Proof Card Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-2">
            <Mic className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("تۆماری دەنگی هاندان (#37)", "مذكرات صوتية (#37)", "Motivation Voice Notes (#37)")}
            </h3>
          </div>
          <p className="text-xs text-zinc-400 mb-3">
            {tr(
              "دەنگی خۆت تۆمار بکە بۆ ساتە قورسەکانت. دەقێکی ئامادە: «هیچ کەس نایەت، هەستە!»",
              "سجّل صوتك للحظات الصعبة!",
              "Record raw self-accountability audio for low-energy days."
            )}
          </p>
          <div className="flex gap-2 mb-3">
            {!recording ? (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                {tr("دەستپێکی تۆمار", "بدء التسجيل", "Record Voice Note")}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-black text-black cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-black" />
                {tr("وەستان", "إيقاف", "Stop Recording")}
              </button>
            )}
          </div>
          {recError && <p className="text-xs text-red-400 mb-2">{recError}</p>}
          <div className="space-y-2">
            {voiceNotes.map((vn) => (
              <div key={vn.id} className="rounded-xl border border-zinc-800 bg-black p-2.5">
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>{vn.label}</span>
                  <span>{vn.durationSec}s</span>
                </div>
                <audio controls src={vn.url} className="w-full h-8" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 flex flex-col items-center">
          <div className="flex items-center justify-between w-full mb-3">
            <h3 className="text-base font-bold text-white">
              {tr("کارتی بەڵگە (Proof Card #38)", "بطاقة الإثبات (#38)", "Proof Card Generator (#38)")}
            </h3>
            <button
              type="button"
              onClick={downloadProofCard}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              PNG
            </button>
          </div>
          <input
            value={proofHeadline}
            onChange={(e) => setProofHeadline(e.target.value)}
            placeholder="Headline..."
            className="w-full rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white mb-3"
          />
          <canvas
            ref={canvasRef}
            width={720}
            height={960}
            className="w-full max-w-[220px] rounded-xl border border-zinc-800"
          />
        </div>
      </div>

      {/* Row 5: #39 Surprise Check + #40 Future Self Letter */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <BellRing className="w-5 h-5 text-red-500" />
              <h3 className="text-base font-bold text-white">
                {tr("پشکنینی لەناکاو (#39)", "الفحص المفاجئ (#39)", "Surprise Pop-up Check (#39)")}
              </h3>
            </div>
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  surpriseChecksEnabled: !prev.surpriseChecksEnabled,
                }))
              }
              className={`rounded-lg px-3 py-1 text-xs font-bold border cursor-pointer ${
                state.surpriseChecksEnabled
                  ? "bg-red-600 border-red-500 text-white"
                  : "bg-black border-zinc-700 text-zinc-400"
              }`}
            >
              {state.surpriseChecksEnabled ? "ON" : "OFF"}
            </button>
          </div>
          <p className="text-xs text-zinc-400 mb-4">
            {tr(
              "لە ناوەڕاستی ڕۆژدا شاشەیەکی لەناکاو دێتە پێشەوە و دەبێت لە ٢ خولەکدا پشتڕاستی بکەیتەوە کە تەمبەڵی ناکەیت.",
              "نافذة مفاجئة تسألك إن كنت لا تزال تعمل بجد مع عداد دقيقتين.",
              "Random mid-day readiness check with a strict 2-minute countdown."
            )}
          </p>
          <button
            type="button"
            onClick={onTriggerSurpriseCheck}
            className="rounded-xl border border-red-600 bg-black px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-950/40 cursor-pointer"
          >
            {tr("ئێستا تاقیبکەرەوە", "اختبر الآن", "Trigger Surprise Check Now")}
          </button>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Lock className="w-5 h-5 text-red-500" />
            <h3 className="text-base font-bold text-white">
              {tr("نامە بۆ خۆت لە داهاتوو (#40)", "رسالة للذات المستقبلية (#40)", "Future Self Message (#40)")}
            </h3>
          </div>
          <textarea
            rows={2}
            value={letterText}
            onChange={(e) => setLetterText(e.target.value)}
            placeholder={tr("نامەیەک بنووسە بۆ ٦ مانگ یان ساڵێکی تر...", "اكتب رسالة لنسختك المستقبلية...", "Write a brutally honest letter for your future self...")}
            className="w-full rounded-xl border border-zinc-800 bg-black px-3 py-2 text-xs text-white mb-2"
          />
          <div className="flex items-center gap-2 mb-3">
            <input
              type="date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              className="rounded-lg border border-zinc-800 bg-black px-3 py-1.5 text-xs text-white tabular-nums"
            />
            <button
              type="button"
              onClick={() => {
                if (!letterText.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  futureLetters: [
                    {
                      id: `fl-${Date.now()}`,
                      text: letterText.trim(),
                      createdAt: new Date().toLocaleDateString(),
                      unlockIso: new Date(unlockDate).toISOString(),
                    },
                    ...prev.futureLetters,
                  ],
                }));
                setLetterText("");
                onAwardXp(35, tr("نامە لە کەپسوولی کاتدا قوفڵدرا!", "تم قفل الرسالة!", "Future letter sealed!"));
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              {tr("قوفڵی بدە", "اقفلها", "Seal Letter")}
            </button>
          </div>
          <div className="space-y-2 max-h-28 overflow-y-auto">
            {state.futureLetters.map((fl) => {
              const unlocked = Date.now() >= Date.parse(fl.unlockIso);
              return (
                <div key={fl.id} className="rounded-lg border border-zinc-800 bg-black p-2.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
                    <span className="inline-flex items-center gap-1">
                      {unlocked ? <Unlock className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-red-500" />}
                      {unlocked ? "UNLOCKED" : `Locked until ${fl.unlockIso.slice(0, 10)}`}
                    </span>
                  </div>
                  <p className="text-zinc-200">{unlocked ? fl.text : "••••••••••••••••••••••••"}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
