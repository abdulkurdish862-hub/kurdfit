import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  Skull,
  Trash2,
  Trophy,
  Unlock,
  Upload,
} from "lucide-react";
import { apiFetch } from "../../utils/apiClient";
import {
  SUCK_IT_UP_TASKS,
  computeMementoMori,
  detectExcuses,
  getOfflineExcusesRebuttal,
} from "../../utils/gogginsEngine";
import type { AppLanguage, KurdishDialect, UserProfile } from "../../types/kurdFit";
import { playGogginsGong, type GogginsOsState } from "./gogginsTypes";

interface Props {
  language: AppLanguage;
  dialect: KurdishDialect;
  profile: UserProfile;
  state: GogginsOsState;
  updateState: (updater: (prev: GogginsOsState) => GogginsOsState) => void;
  onAwardXp: (xp: number, msg: string) => void;
}

export function MentalToughnessSection({
  language,
  dialect,
  profile,
  state,
  updateState,
  onAwardXp,
}: Props) {
  const isKu = language === "ku";
  const isAr = language === "ar";

  // 1. Accountability Mirror (selfie upload + camera capture + unremovable stickers until resolved)
  const [stickerDraft, setStickerDraft] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camOpen, setCamOpen] = useState(false);

  // 2. Cookie Jar + emergency "Pop Cookie"
  const [cookieDraft, setCookieDraft] = useState("");
  const [poppedCookie, setPoppedCookie] = useState<string | null>(null);

  // 3. 40% Rule Timer
  const [r40Running, setR40Running] = useState(false);
  const [r40Elapsed, setR40Elapsed] = useState(0);
  const [hit40At, setHit40At] = useState<number | null>(null);

  // 4. Suck It Up Button
  const [suckTaskIdx, setSuckTaskIdx] = useState(0);

  // 5. Inner Bitch Silencer
  const [excuseDraft, setExcuseDraft] = useState("");
  const [silencerReply, setSilencerReply] = useState("");
  const [silencerLoading, setSilencerLoading] = useState(false);

  // 6. Callous Your Mind Log
  const [callousDraft, setCallousDraft] = useState("");

  // 7. Memento Mori live ticking offset
  const [tickSec, setTickSec] = useState(0);

  // 8. Zero Excuse Journal
  const [journalDraft, setJournalDraft] = useState("");
  const [journalError, setJournalError] = useState<string | null>(null);

  // 9. Taking Souls Tracker
  const [soulRival, setSoulRival] = useState("");
  const [soulReason, setSoulReason] = useState("");

  // 10. Isolation / Ghost Mode
  const [ghostOpen, setGhostOpen] = useState(false);
  const [ghostMins, setGhostMins] = useState(30);
  const [ghostLeftSec, setGhostLeftSec] = useState(0);
  const [ghostExitConfirm, setGhostExitConfirm] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setTickSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!r40Running) return;
    const id = window.setInterval(() => setR40Elapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [r40Running]);

  useEffect(() => {
    if (!ghostOpen || ghostLeftSec <= 0) return;
    const id = window.setInterval(() => {
      setGhostLeftSec((s) => {
        if (s <= 1) {
          playGogginsGong(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [ghostOpen, ghostLeftSec]);

  const mori = computeMementoMori(profile.age || 26, state.lifeExpectancy || 80, tickSec);
  const liveExcuseHits = detectExcuses(journalDraft);
  const currentSuck = SUCK_IT_UP_TASKS[suckTaskIdx % SUCK_IT_UP_TASKS.length];

  const fmtClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleMirrorUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateState((prev) => ({ ...prev, mirrorPhotoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenMirrorCam = async () => {
    try {
      setCamOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCamOpen(false);
    }
  };

  const handleSnapMirror = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/jpeg", 0.72);
      updateState((prev) => ({ ...prev, mirrorPhotoUrl: url }));
    }
    const stream = video.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    setCamOpen(false);
  };

  const handleAddSticker = () => {
    if (!stickerDraft.trim()) return;
    const idx = state.mirrorStickers.length;
    updateState((prev) => ({
      ...prev,
      mirrorStickers: [
        ...prev.mirrorStickers,
        {
          id: `stk-${Date.now()}`,
          text: stickerDraft.trim().slice(0, 60),
          x: 10 + ((idx * 23) % 62),
          y: 12 + ((idx * 19) % 64),
          resolved: false,
        },
      ],
    }));
    setStickerDraft("");
    onAwardXp(15, isKu ? "ڕاستییە تاڵەکە لە ئاوێنە لکێندرا (+15 XP)" : "Mirror truth locked (+15 XP)");
  };

  const handleSilenceExcuse = async () => {
    const txt = excuseDraft.trim();
    if (!txt || silencerLoading) return;
    setSilencerLoading(true);
    try {
      const res = await apiFetch("/api/ai/drill-sergeant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        timeoutMs: 12_000,
        body: JSON.stringify({ excuse: txt, language, dialect }),
      });
      if (res.ok) {
        const data = await res.json();
        setSilencerReply(String(data.message || "").trim() || getOfflineExcusesRebuttal(txt, language));
      } else {
        setSilencerReply(getOfflineExcusesRebuttal(txt, language));
      }
    } catch {
      setSilencerReply(getOfflineExcusesRebuttal(txt, language));
    } finally {
      setSilencerLoading(false);
      playGogginsGong(true);
      onAwardXp(20, isKu ? "مێشکی تەمبەڵ بێدەنگ کرا (+20 XP)" : "Excuse silenced (+20 XP)");
    }
  };

  const handleSaveZeroExcuse = () => {
    const txt = journalDraft.trim();
    if (!txt) return;
    const hits = detectExcuses(txt);
    if (hits.length > 0) {
      setJournalError(
        isKu
          ? `بەهانە دۆزرایەوە (${hits.join("، ")})! تکایە بیسڕەوە و ڕاستییە بێ بیانووەکە بنووسە.`
          : `Excuse blocked (${hits.join(", ")}). Strip the excuses and write the raw truth.`
      );
      playGogginsGong(true);
      return;
    }
    setJournalError(null);
    updateState((prev) => ({
      ...prev,
      zeroExcuseLogs: [{ id: `ze-${Date.now()}`, text: txt, date: new Date().toLocaleDateString() }, ...prev.zeroExcuseLogs],
    }));
    setJournalDraft("");
    onAwardXp(30, isKu ? "ڕۆژانەی بێ بیانوو تۆمار کرا (+30 XP)" : "Zero-excuse entry saved (+30 XP)");
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="border-b border-white/10 pb-3">
        <p className="text-xs font-mono text-red-400">01 · Mental Toughness</p>
        <h2 className="font-display-kf text-2xl font-bold text-white mt-1">
          {isKu ? "عەقڵییەت و بەرەنگاربوونەوەی دەروونی" : isAr ? "الصلابة العقلية ومواجهة النفس" : "Mental Toughness Arsenal"}
        </h2>
      </div>

      {/* 1. Accountability Mirror + 2. Cookie Jar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">1. Accountability Mirror</h3>
              <p className="text-xs text-zinc-400">
                {isKu ? "سێڵفییەک دابنێ و ڕاستییە تاڵەکان لەسەر شاشەکە بلکێنە تا چارەسەریان نەکەیت لایان نابات." : "Pin raw truths onto your selfie until you actually fix them."}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleOpenMirrorCam()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{isKu ? "کامێرا" : "Selfie"}</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isKu ? "وێنە" : "Upload"}</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleMirrorUpload} />
            </div>
          </div>

          <div className="relative h-64 overflow-hidden rounded-xl bg-black border border-white/10 flex items-center justify-center">
            {camOpen ? (
              <div className="relative h-full w-full">
                <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={handleSnapMirror}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  {isKu ? "وێنە بگرە" : "Capture"}
                </button>
              </div>
            ) : state.mirrorPhotoUrl ? (
              <img src={state.mirrorPhotoUrl} alt="Accountability Mirror" className="h-full w-full object-cover opacity-80" />
            ) : (
              <div className="text-center space-y-2 p-6">
                <Skull className="h-8 w-8 text-zinc-700 mx-auto" />
                <p className="text-xs text-zinc-500">
                  {isKu ? "هیچ وێنەیەک نییە — سێڵفییەکی بێ فلتەر بگرە" : "No mirror selfie yet — face the real you."}
                </p>
              </div>
            )}

            {state.mirrorStickers
              .filter((s) => !s.resolved)
              .map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      mirrorStickers: prev.mirrorStickers.map((x) =>
                        x.id === stk.id ? { ...x, resolved: true } : x
                      ),
                    }));
                    onAwardXp(35, isKu ? "ئەو ڕاستییە چارەسەر کرا! (+35 XP)" : "Mirror flaw solved (+35 XP)");
                  }}
                  style={{ left: `${stk.x}%`, top: `${stk.y}%` }}
                  title={isKu ? "کلیک بکە دوای چارەسەرکردن" : "Click once fixed"}
                  className="absolute max-w-[160px] rounded bg-amber-300 px-2.5 py-1.5 text-[11px] font-black text-black shadow-lg -rotate-2 hover:scale-105 transition cursor-pointer"
                >
                  {stk.text}
                </button>
              ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={stickerDraft}
              onChange={(e) => setStickerDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddSticker()}
              placeholder={isKu ? "ڕاستییە تاڵەکە بنووسە (نموونە: تەمبەڵیت)..." : "Raw truth (e.g., Making excuses)..."}
              className="flex-1 min-w-0 rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddSticker}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {isKu ? "لکاندن" : "Stick"}
            </button>
          </div>
          <p className="text-[11px] text-zinc-500 tabular-nums">
            {state.mirrorStickers.filter((s) => !s.resolved).length} active · {state.mirrorStickers.filter((s) => s.resolved).length} fixed
          </p>
        </div>

        {/* 2. Cookie Jar */}
        <div className="lg:col-span-5 rounded-2xl bg-[#09090B] border border-white/10 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span>2. The Cookie Jar</span>
            </h3>
            <span className="font-mono text-xs text-amber-400 tabular-nums">{state.cookies.length}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (state.cookies.length === 0) {
                setPoppedCookie(isKu ? "سەرەتا سەرکەوتنێکی کۆن بنووسە!" : "Add past victories first!");
                return;
              }
              const pick = state.cookies[Math.floor(Math.random() * state.cookies.length)];
              setPoppedCookie(pick.text);
              playGogginsGong(true);
            }}
            className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-black text-black hover:bg-amber-300 cursor-pointer"
          >
            {isKu ? "تەواو ناتوانم — کوکییەک دەربهێنە!" : "I'm Done — Pull a Cookie"}
          </button>

          {poppedCookie && (
            <div className="rounded-xl bg-black border border-amber-400/50 p-3.5 text-center">
              <p className="text-[10px] font-mono text-amber-400">REMEMBER WHO YOU ARE</p>
              <p className="text-sm font-bold text-white mt-1">{poppedCookie}</p>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={cookieDraft}
              onChange={(e) => setCookieDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && cookieDraft.trim()) {
                  updateState((prev) => ({
                    ...prev,
                    cookies: [{ id: `ck-${Date.now()}`, text: cookieDraft.trim(), createdAt: new Date().toLocaleDateString() }, ...prev.cookies],
                  }));
                  setCookieDraft("");
                  onAwardXp(20, isKu ? "کوکییەک زیاد کرا (+20 XP)" : "Cookie banked (+20 XP)");
                }
              }}
              placeholder={isKu ? "سەرکەوتنێکی قورس..." : "Hard victory you survived..."}
              className="flex-1 min-w-0 rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!cookieDraft.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  cookies: [{ id: `ck-${Date.now()}`, text: cookieDraft.trim(), createdAt: new Date().toLocaleDateString() }, ...prev.cookies],
                }));
                setCookieDraft("");
                onAwardXp(20, isKu ? "کوکییەک زیاد کرا (+20 XP)" : "Cookie banked (+20 XP)");
              }}
              aria-label="Add cookie"
              className="rounded-lg bg-white/15 px-3 text-white hover:bg-white/25 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <ul className="space-y-1.5 max-h-40 overflow-y-auto">
            {state.cookies.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg bg-black px-3 py-2 text-xs border border-white/5">
                <span className="text-zinc-200 truncate">{c.text}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({ ...prev, cookies: prev.cookies.filter((x) => x.id !== c.id) }))
                  }
                  className="text-zinc-500 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 3. 40% Rule Tracker + 4. Suck It Up Button + 7. Memento Mori */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-4">
          <h3 className="text-base font-bold text-white">3. The 40% Rule Tracker</h3>
          <div className="rounded-xl bg-black border border-white/10 p-4 text-center tabular-nums">
            <p dir="ltr" className={`font-mono text-4xl font-black ${hit40At !== null ? "text-red-500" : "text-white"}`}>
              {fmtClock(hit40At !== null ? r40Elapsed - hit40At : r40Elapsed)}
            </p>
            <p className="mt-1 text-[11px] font-mono text-zinc-400">
              {hit40At !== null
                ? isKu ? "ئێستا لە ٦٠٪ی ڕاستەقینەدایت!" : "UNLOCKING THE REAL 60%"
                : isKu ? "قۆناغی یەکەم (تا ٤٠٪)" : "First 40% threshold"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setR40Running((r) => !r)}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/10 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {r40Running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {r40Running ? (isKu ? "ڕاگرتن" : "Pause") : isKu ? "دەستپێک" : "Start"}
            </button>
            <button
              type="button"
              onClick={() => {
                setR40Running(false);
                setR40Elapsed(0);
                setHit40At(null);
              }}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/10 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isKu ? "سفر" : "Reset"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!r40Running) setR40Running(true);
              setHit40At(r40Elapsed);
              playGogginsGong(true);
              onAwardXp(40, isKu ? "گەیشتیتە ٤٠٪ — ئێستا ٦٠٪ی تر دەستپێدەکات! (+40 XP)" : "40% barrier crossed (+40 XP)");
            }}
            className="w-full rounded-lg bg-red-600 py-2.5 text-xs font-black text-white hover:bg-red-500 cursor-pointer"
          >
            {isKu ? "گەیشتمە ٤٠٪ — بەردەوام بە!" : "I Hit 40% — Start 60% Reserve"}
          </button>
        </div>

        {/* 4. Suck It Up Button */}
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Flame className="h-4 w-4 text-red-500" />
              <span>4. Suck It Up Button</span>
            </h3>
            <div className="rounded-xl bg-black border border-red-500/30 p-4 min-h-[88px] flex items-center">
              <p className="text-xs font-semibold text-zinc-100 leading-relaxed">
                {isKu ? currentSuck.ku : isAr ? currentSuck.ar : currentSuck.en}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSuckTaskIdx((i) => i + 1)}
              className="rounded-lg bg-white/10 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              {isKu ? "کارێکی تر" : "New Pain Task"}
            </button>
            <button
              type="button"
              onClick={() => {
                onAwardXp(currentSuck.xp, isKu ? `ئەرکە ناخۆشەکە تەواو کرا (+${currentSuck.xp} XP)` : `Sucked it up (+${currentSuck.xp} XP)`);
                setSuckTaskIdx((i) => i + 1);
              }}
              className="rounded-lg bg-red-600 py-2 text-xs font-black text-white cursor-pointer"
            >
              {isKu ? "تەواوم کرد" : "Done"}
            </button>
          </div>
        </div>

        {/* 7. Memento Mori Death Clock */}
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Clock className="h-4 w-4 text-zinc-400" />
              <span>7. Memento Mori</span>
            </h3>
            <select
              value={state.lifeExpectancy}
              onChange={(e) => updateState((prev) => ({ ...prev, lifeExpectancy: Number(e.target.value) }))}
              className="rounded bg-black border border-white/15 px-2 py-0.5 text-[11px] text-zinc-300"
            >
              {[70, 75, 80, 85, 90].map((age) => (
                <option key={age} value={age}>{age}y</option>
              ))}
            </select>
          </div>
          <div className="rounded-xl bg-black border border-white/10 p-4 text-center tabular-nums">
            <p dir="ltr" className="font-mono text-2xl font-black text-white">
              {mori.yearsLeft}y {mori.daysLeft}d
            </p>
            <p dir="ltr" className="font-mono text-lg font-bold text-red-500 mt-0.5">
              {String(mori.hoursLeft).padStart(2, "0")}:{String(mori.minutesLeft).padStart(2, "0")}:{String(mori.secondsLeft).padStart(2, "0")}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">{mori.percentLived.toFixed(4)}% lived</p>
          </div>
          <p className="text-[11px] text-zinc-400">
            {isKu ? "چەند چرکەت بەفیڕۆ دا ئەمڕۆ؟" : "Stop wasting seconds you will never get back."}
          </p>
        </div>
      </div>

      {/* 5. Inner Bitch Silencer + 8. Zero Excuse Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <MessageSquare className="h-4 w-4 text-red-500" />
            <span>5. Inner Bitch Silencer</span>
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={excuseDraft}
              onChange={(e) => setExcuseDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleSilenceExcuse()}
              placeholder={isKu ? "بیانووەکەت بنووسە..." : "Type the weak excuse in your head..."}
              className="flex-1 min-w-0 rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={silencerLoading || !excuseDraft.trim()}
              onClick={() => void handleSilenceExcuse()}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {silencerLoading ? "..." : isKu ? "بیشکێنە" : "Crush"}
            </button>
          </div>
          {silencerReply && (
            <div className="rounded-xl bg-black border border-red-500/35 p-3.5 text-xs leading-relaxed text-red-100">
              {silencerReply}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <span>8. Zero Excuse Journal</span>
          </h3>
          <textarea
            rows={2}
            value={journalDraft}
            onChange={(e) => {
              setJournalDraft(e.target.value);
              setJournalError(null);
            }}
            placeholder={isKu ? "وشەکانی وەک ماندووم / کەشوهەوا / کاتم نییە ڕەتدەکرێنەوە..." : "Words like tired, weather, no time, tomorrow are blocked..."}
            className="w-full rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-red-500 focus:outline-none"
          />
          {liveExcuseHits.length > 0 && (
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-red-400">
              <AlertCircle className="h-3.5 w-3.5" />
              {isKu ? `وشەی بەهانە دۆزرایەوە: ${liveExcuseHits.join("، ")}` : `Blocked excuse detected: ${liveExcuseHits.join(", ")}`}
            </p>
          )}
          {journalError && <p className="text-[11px] font-bold text-red-400">{journalError}</p>}
          <button
            type="button"
            onClick={handleSaveZeroExcuse}
            className="rounded-lg bg-white px-4 py-2 text-xs font-black text-black cursor-pointer"
          >
            {isKu ? "پاشەکەوتی ڕاستی" : "Log Raw Truth"}
          </button>
          <ul className="space-y-1.5 max-h-24 overflow-y-auto">
            {state.zeroExcuseLogs.slice(0, 4).map((e) => (
              <li key={e.id} className="text-xs text-zinc-300 border-b border-white/5 pb-1">
                {e.text} <span className="text-[10px] text-zinc-500">· {e.date}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 6. Callous Your Mind Log + 9. Taking Souls + 10. Isolation / Ghost Mode */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <h3 className="text-base font-bold text-white">6. Callous Your Mind</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={callousDraft}
              onChange={(e) => setCallousDraft(e.target.value)}
              placeholder={isKu ? "حەزت لێ نەبوو بەڵام کردت..." : "Hated it, did it anyway..."}
              className="flex-1 min-w-0 rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
            />
            <button
              type="button"
              onClick={() => {
                if (!callousDraft.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  callousLogs: [{ id: `cl-${Date.now()}`, text: callousDraft.trim(), date: new Date().toLocaleDateString() }, ...prev.callousLogs],
                }));
                setCallousDraft("");
                onAwardXp(25, "+25 XP Callous");
              }}
              className="rounded-lg bg-white/15 px-3 text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <ul className="space-y-1 max-h-28 overflow-y-auto text-xs text-zinc-300">
            {state.callousLogs.map((l) => (
              <li key={l.id} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-red-500 shrink-0" />
                <span className="truncate">{l.text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">9. Taking Souls</h3>
            <span className="font-mono text-xs text-red-400 tabular-nums">{state.souls.length}</span>
          </div>
          <input
            type="text"
            value={soulRival}
            onChange={(e) => setSoulRival(e.target.value)}
            placeholder={isKu ? "ڕکابەر یان وێنەی کۆنت..." : "Rival / old self..."}
            className="w-full rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={soulReason}
              onChange={(e) => setSoulReason(e.target.value)}
              placeholder={isKu ? "چۆن زیاترت کرد؟" : "How you outworked them..."}
              className="flex-1 min-w-0 rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!soulRival.trim()) return;
                updateState((prev) => ({
                  ...prev,
                  souls: [{ id: `sl-${Date.now()}`, rival: soulRival.trim(), reason: soulReason.trim() || "Outworked", date: new Date().toLocaleDateString() }, ...prev.souls],
                }));
                setSoulRival("");
                setSoulReason("");
                onAwardXp(35, isKu ? "ڕۆحی ڕکابەر برا! (+35 XP)" : "Soul taken (+35 XP)");
              }}
              className="rounded-lg bg-red-600 px-3 text-xs font-bold text-white cursor-pointer"
            >
              +
            </button>
          </div>
          <ul className="space-y-1 max-h-20 overflow-y-auto text-[11px] text-zinc-400">
            {state.souls.slice(0, 3).map((s) => (
              <li key={s.id}>{s.rival} · {s.reason}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Lock className="h-4 w-4 text-zinc-300" />
              <span>10. Isolation / Ghost Mode</span>
            </h3>
            <p className="text-xs text-zinc-400">
              {isKu ? "شاشەی ڕەشی تەواو بۆ دوورکەوتنەوە لە نۆتیفیکەیشن و سۆشیاڵ میدیا." : "Full-screen blackout focus lock."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {[15, 30, 60, 120].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setGhostMins(m)}
                className={`rounded px-2.5 py-1 text-xs font-mono cursor-pointer ${
                  ghostMins === m ? "bg-white text-black font-bold" : "bg-white/10 text-zinc-300"
                }`}
              >
                {m}m
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setGhostLeftSec(ghostMins * 60);
              setGhostExitConfirm(false);
              setGhostOpen(true);
            }}
            className="w-full rounded-lg bg-white py-2.5 text-xs font-black text-black cursor-pointer"
          >
            {isKu ? "چوونە ناو دۆخی تارمایی" : "Enter Ghost Mode"}
          </button>
        </div>
      </div>

      {/* Full-Screen Ghost Mode Lockdown Overlay */}
      {ghostOpen && (
        <div className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black text-white p-6 space-y-6">
          <p className="font-mono text-xs tracking-widest text-red-500">ISOLATION · GHOST MODE</p>
          <p dir="ltr" className="font-mono text-7xl font-black tabular-nums">
            {fmtClock(ghostLeftSec)}
          </p>
          <p className="text-sm text-zinc-400 max-w-sm text-center">
            {isKu ? "هەموو نۆتیفیکەیشن و سۆشیاڵ میدیا قفڵ کراوە. تەنها ئەرکەکەت." : "Zero notifications. Zero noise. Stay locked in."}
          </p>
          {ghostLeftSec === 0 || ghostExitConfirm ? (
            <button
              type="button"
              onClick={() => {
                setGhostOpen(false);
                if (ghostLeftSec === 0) onAwardXp(60, "Ghost Mode Complete (+60 XP)");
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-xs font-black text-white cursor-pointer"
            >
              <Unlock className="h-4 w-4" />
              {isKu ? "دەرچوون" : "Exit Lockdown"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setGhostExitConfirm(true)}
              className="rounded-lg border border-white/25 px-5 py-2.5 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
            >
              {isKu ? "وازهێنان؟" : "Break Lockdown?"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
