import { useEffect, useState } from "react";
import {
  Activity,
  Droplets,
  Flame,
  Footprints,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Timer,
  VolumeX,
} from "lucide-react";
import { useGlobalAudio } from "../../contexts/AudioPlayerContext";
import {
  DAILY_STRETCH_PROTOCOL,
  GOGGINS_PULLUP_RECORD,
  build4x4x48Schedule,
  computePullupProgress,
  generatePrisonWorkout,
} from "../../utils/gogginsEngine";
import type { AppLanguage } from "../../types/kurdFit";
import { playGogginsGong, type GogginsOsState } from "./gogginsTypes";

interface Props {
  language: AppLanguage;
  state: GogginsOsState;
  updateState: (updater: (prev: GogginsOsState) => GogginsOsState) => void;
  onAwardXp: (xp: number, msg: string) => void;
  onOpenGpsMap: () => void;
}

const BODY_ZONES = [
  { id: "shoulders", ku: "شانەکان", en: "Shoulders", cx: 100, cy: 52 },
  { id: "chest", ku: "سنگ", en: "Chest", cx: 100, cy: 80 },
  { id: "core", ku: "سک و کەمەر", en: "Core / Back", cx: 100, cy: 118 },
  { id: "left_knee", ku: "ئەژنۆی چەپ", en: "Left Knee", cx: 82, cy: 186 },
  { id: "right_knee", ku: "ئەژنۆی ڕاست", en: "Right Knee", cx: 118, cy: 186 },
  { id: "calves", ku: "پەنجە و پشتی قاچ", en: "Calves / Ankles", cx: 100, cy: 230 },
];

export function PhysicalTortureSection({
  language,
  state,
  updateState,
  onAwardXp,
  onOpenGpsMap,
}: Props) {
  const isKu = language === "ku";
  const audio = useGlobalAudio();

  // 13. Overtime mode
  const [otMins, setOtMins] = useState(15);
  const [otLeft, setOtLeft] = useState(0);
  const [otRunning, setOtRunning] = useState(false);

  // 14. Pullups
  const [pullAdd, setPullAdd] = useState("10");

  // 15. No Music Raw Run
  const [rawRunning, setRawRunning] = useState(false);
  const [rawSec, setRawSec] = useState(0);

  // 16. Daily Stretching (no skip lock)
  const [stretchIdx, setStretchIdx] = useState(0);
  const [stretchLeft, setStretchLeft] = useState(60); // demo 1m scaled or toggle full
  const [stretchScale, setStretchScale] = useState<"focus" | "full">("focus");
  const [stretchRunning, setStretchRunning] = useState(false);

  // 17. Pain Log & Body Heat Map
  const [selectedZone, setSelectedZone] = useState(BODY_ZONES[0]);
  const [painSev, setPainSev] = useState<"soreness" | "warning" | "injury">("soreness");
  const [painNote, setPainNote] = useState("");

  // 18. Indoor Pace & Steps
  const [indoorRunning, setIndoorRunning] = useState(false);
  const [indoorBpm, setIndoorBpm] = useState(120);

  // 19. Cold Plunge Timer
  const [coldTarget, setColdTarget] = useState(180);
  const [coldElapsed, setColdElapsed] = useState(0);
  const [coldRunning, setColdRunning] = useState(false);
  const [coldMood, setColdMood] = useState("Unbreakable");

  // 20. Prison Workout
  const [prisonLevel, setPrisonLevel] = useState<"standard" | "savage" | "hell">("savage");
  const prisonPlan = generatePrisonWorkout(prisonLevel);

  useEffect(() => {
    if (!otRunning || otLeft <= 0) return;
    const t = window.setInterval(() => {
      setOtLeft((s) => {
        if (s <= 1) {
          setOtRunning(false);
          playGogginsGong(true);
          updateState((prev) => ({ ...prev, overtimeTotalMin: prev.overtimeTotalMin + otMins }));
          onAwardXp(55, isKu ? `Overtime تەواو کرا (+${otMins} خولەک)` : `Overtime crushed (+${otMins} min)`);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [otRunning, otLeft, otMins, isKu, onAwardXp, updateState]);

  useEffect(() => {
    if (!rawRunning) return;
    const t = window.setInterval(() => setRawSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [rawRunning]);

  useEffect(() => {
    if (!stretchRunning || stretchLeft <= 0) return;
    const t = window.setInterval(() => {
      setStretchLeft((s) => {
        if (s <= 1) {
          setStretchRunning(false);
          playGogginsGong(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [stretchRunning, stretchLeft]);

  useEffect(() => {
    if (!coldRunning) return;
    const t = window.setInterval(() => {
      setColdElapsed((s) => {
        if (s + 1 === coldTarget) playGogginsGong(true);
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [coldRunning, coldTarget]);

  useEffect(() => {
    if (!indoorRunning) return;
    const ms = Math.max(250, Math.round(60_000 / indoorBpm));
    const t = window.setInterval(() => {
      updateState((prev) => ({ ...prev, indoorSteps: prev.indoorSteps + 1 }));
    }, ms);
    return () => window.clearInterval(t);
  }, [indoorRunning, indoorBpm, updateState]);

  const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  const pullProgress = computePullupProgress(state.pullupsToday, state.pullupsMonth, state.pullupsAllTime);
  const schedule = state.fourByFourStartIso ? build4x4x48Schedule(state.fourByFourStartIso) : [];
  const currentStretch = DAILY_STRETCH_PROTOCOL[stretchIdx % DAILY_STRETCH_PROTOCOL.length];

  return (
    <div className="space-y-6">
      <div className="border-b border-white/10 pb-3">
        <p className="text-xs font-mono text-red-400">02 · Physical Torture & Endurance</p>
        <h2 className="font-display-kf text-2xl font-bold text-white mt-1">
          {isKu ? "ڕاهێنانی سەخت و فیزیکی" : "Physical Endurance & Brutal Output"}
        </h2>
      </div>

      {/* 11. Hell Week Generator + 12. 4x4x48 Live Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-[#09090B] border border-red-600/35 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Flame className="h-4 w-4 text-red-500" />
              <span>11. Hell Week (7-Day Protocol)</span>
            </h3>
            <span className="font-mono text-xs text-red-400 tabular-nums">DAY {state.hellWeekDay}/7</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <div
                key={d}
                className={`rounded-lg py-2 text-center font-mono text-xs font-bold ${
                  d < state.hellWeekDay || (d === state.hellWeekDay && state.hellWeekDoneToday)
                    ? "bg-red-600 text-white"
                    : d === state.hellWeekDay
                      ? "bg-white text-black"
                      : "bg-black border border-white/10 text-zinc-500"
                }`}
              >
                {d}
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400">
            {isKu ? "ئەگەر یەک ڕۆژ لەدەست بدەیت، پرۆگرامەکە دەگەڕێتەوە بۆ ڕۆژی ١." : "Miss a single day and you restart from Day 1."}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                updateState((prev) => ({
                  ...prev,
                  hellWeekDay: Math.min(7, prev.hellWeekDay < 7 ? prev.hellWeekDay + 1 : 7),
                  hellWeekDoneToday: true,
                }));
                onAwardXp(100, isKu ? "ڕۆژێکی دۆزەخ تەواو کرا (+100 XP)" : "Hell Week day crushed (+100 XP)");
              }}
              className="rounded-lg bg-red-600 py-2.5 text-xs font-black text-white cursor-pointer"
            >
              {isKu ? "ئەرکی ئەمڕۆ تەواو بوو" : "Complete Today"}
            </button>
            <button
              type="button"
              onClick={() => {
                updateState((prev) => ({ ...prev, hellWeekDay: 1, hellWeekDoneToday: false }));
                playGogginsGong(true);
              }}
              className="rounded-lg bg-white/10 py-2.5 text-xs font-bold text-zinc-300 cursor-pointer"
            >
              {isKu ? "سفرکردنەوە بۆ ١" : "Missed — Reset Day 1"}
            </button>
          </div>
        </div>

        {/* 12. 4x4x48 Live Tracker */}
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <MapPin className="h-4 w-4 text-red-500" />
              <span>12. 4x4x48 Challenge</span>
            </h3>
            <button
              type="button"
              onClick={onOpenGpsMap}
              className="rounded-lg bg-white/10 px-3 py-1 text-[11px] font-bold text-red-300 hover:bg-white/20 cursor-pointer"
            >
              {isKu ? "نەخشەی GPS" : "Open GPS Map"}
            </button>
          </div>
          {!state.fourByFourStartIso ? (
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  fourByFourStartIso: new Date().toISOString(),
                  fourByFourCompletedLegs: [],
                }))
              }
              className="w-full rounded-lg bg-red-600 py-3 text-xs font-black text-white cursor-pointer"
            >
              {isKu ? "دەستپێکردنی ٤ میل هەر ٤ کاتژمێر (١٢ قۆناغ)" : "Start 4x4x48 (12 Legs · 4 mi each)"}
            </button>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                {schedule.map((leg) => {
                  const done = state.fourByFourCompletedLegs.includes(leg.legNumber);
                  return (
                    <button
                      key={leg.legNumber}
                      type="button"
                      onClick={() => {
                        updateState((prev) => ({
                          ...prev,
                          fourByFourCompletedLegs: done
                            ? prev.fourByFourCompletedLegs.filter((n) => n !== leg.legNumber)
                            : [...prev.fourByFourCompletedLegs, leg.legNumber],
                        }));
                        if (!done) onAwardXp(80, `4x4x48 Leg ${leg.legNumber}/12 Done (+80 XP)`);
                      }}
                      className={`rounded-lg py-2 text-center font-mono text-[11px] font-bold cursor-pointer ${
                        done ? "bg-red-600 text-white" : "bg-black border border-white/15 text-zinc-300"
                      }`}
                    >
                      #{leg.legNumber}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
                <span>{state.fourByFourCompletedLegs.length}/12 completed ({(state.fourByFourCompletedLegs.length * 6.44).toFixed(1)} km)</span>
                <button
                  type="button"
                  onClick={() => updateState((prev) => ({ ...prev, fourByFourStartIso: null, fourByFourCompletedLegs: [] }))}
                  className="text-red-400 hover:underline cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 13. Overtime + 14. Pull-up World Record + 15. No Music Raw Run */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Timer className="h-4 w-4 text-amber-400" />
            <span>13. Overtime Mode</span>
          </h3>
          <p dir="ltr" className="text-center font-mono text-4xl font-black text-amber-400 tabular-nums">
            {fmt(otLeft)}
          </p>
          <div className="flex justify-center gap-2">
            {[15, 20, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setOtMins(m);
                  setOtLeft(m * 60);
                  setOtRunning(false);
                }}
                className={`rounded px-3 py-1 font-mono text-xs cursor-pointer ${
                  otMins === m ? "bg-amber-400 text-black font-bold" : "bg-white/10 text-zinc-300"
                }`}
              >
                +{m}m
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (otLeft === 0) setOtLeft(otMins * 60);
              setOtRunning((r) => !r);
            }}
            className="w-full rounded-lg bg-red-600 py-2 text-xs font-black text-white cursor-pointer"
          >
            {otRunning ? (isKu ? "ڕاگرتن" : "Pause Overtime") : isKu ? "دەستپێکردنی Overtime" : "Start Overtime"}
          </button>
          <p className="text-[11px] text-zinc-500 text-center tabular-nums">Total overtime: {state.overtimeTotalMin} min</p>
        </div>

        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <h3 className="text-base font-bold text-white">14. Pull-up Record</h3>
          <p className="text-xs text-zinc-400 tabular-nums">
            Target: {GOGGINS_PULLUP_RECORD.toLocaleString()} in 17h
          </p>
          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="rounded-lg bg-black p-2 border border-white/10">
              <p className="text-[10px] text-zinc-500">Today</p>
              <p className="font-mono text-lg font-black text-white">{pullProgress.today}</p>
            </div>
            <div className="rounded-lg bg-black p-2 border border-white/10">
              <p className="text-[10px] text-zinc-500">Month</p>
              <p className="font-mono text-lg font-black text-white">{pullProgress.month}</p>
            </div>
            <div className="rounded-lg bg-black p-2 border border-white/10">
              <p className="text-[10px] text-zinc-500">All</p>
              <p className="font-mono text-lg font-black text-red-400">{pullProgress.allTime}</p>
            </div>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-red-600" style={{ width: `${pullProgress.allTimePctOfRecord}%` }} />
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={pullAdd}
              onChange={(e) => setPullAdd(e.target.value)}
              className="w-20 rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white text-center tabular-nums"
            />
            <button
              type="button"
              onClick={() => {
                const n = Math.max(1, Math.round(Number(pullAdd) || 0));
                updateState((prev) => ({
                  ...prev,
                  pullupsToday: prev.pullupsToday + n,
                  pullupsMonth: prev.pullupsMonth + n,
                  pullupsAllTime: prev.pullupsAllTime + n,
                }));
                onAwardXp(Math.min(60, n), `+${n} Pull-ups logged`);
              }}
              className="flex-1 rounded-lg bg-white py-2 text-xs font-black text-black cursor-pointer"
            >
              Log Pull-ups
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 flex flex-col justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <VolumeX className="h-4 w-4 text-red-500" />
              <span>15. No Music / Raw Run</span>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              {isKu ? "هەموو دەنگ و میوزیک دەوەستێنێت تا تەنها گوێت لە هەناسەت بێت." : "Silences in-app audio immediately. Just breath & pavement."}
            </p>
          </div>
          <p dir="ltr" className="text-center font-mono text-3xl font-black text-white tabular-nums">
            {fmt(rawSec)}
          </p>
          <button
            type="button"
            onClick={() => {
              if (!rawRunning) {
                audio.stopAndClear();
                setRawRunning(true);
              } else {
                setRawRunning(false);
                onAwardXp(30, "Raw run logged (+30 XP)");
              }
            }}
            className={`w-full rounded-lg py-2.5 text-xs font-black cursor-pointer ${
              rawRunning ? "bg-amber-400 text-black" : "bg-red-600 text-white"
            }`}
          >
            {rawRunning ? (isKu ? "کۆتایی هێنان" : "Stop Raw Run") : isKu ? "بێ میوزیک دەستپێبکە" : "Mute & Start Raw Run"}
          </button>
        </div>
      </div>

      {/* 16. Daily Stretching + 17. Pain Log SVG Body Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">16. Daily Stretching Mandate</h3>
            <div className="flex gap-1">
              {(["focus", "full"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setStretchScale(m);
                    setStretchLeft(m === "full" ? currentStretch.minutesFull * 60 : 60);
                    setStretchRunning(false);
                  }}
                  className={`rounded px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                    stretchScale === m ? "bg-white text-black" : "bg-white/10 text-zinc-400"
                  }`}
                >
                  {m === "full" ? "120m Full" : "7m Focus"}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-black border border-white/10 p-4 text-center">
            <p className="text-xs font-bold text-red-400">{isKu ? currentStretch.muscleKu : currentStretch.muscleEn}</p>
            <p dir="ltr" className="font-mono text-4xl font-black text-white mt-1 tabular-nums">{fmt(stretchLeft)}</p>
            <p className="text-[10px] text-zinc-500 mt-1">
              {stretchIdx + 1}/{DAILY_STRETCH_PROTOCOL.length} · No-skip locked until 00:00
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStretchRunning((r) => !r)}
              className="rounded-lg bg-red-600 py-2 text-xs font-black text-white cursor-pointer"
            >
              {stretchRunning ? "Pause" : "Start Hold"}
            </button>
            <button
              type="button"
              disabled={stretchLeft > 0}
              onClick={() => {
                const next = (stretchIdx + 1) % DAILY_STRETCH_PROTOCOL.length;
                setStretchIdx(next);
                setStretchLeft(stretchScale === "full" ? DAILY_STRETCH_PROTOCOL[next].minutesFull * 60 : 60);
                onAwardXp(20, "Stretch block completed (+20 XP)");
              }}
              className="rounded-lg bg-white text-black py-2 text-xs font-black disabled:opacity-35 cursor-pointer"
            >
              {stretchLeft > 0 ? "Locked" : "Next Muscle"}
            </button>
          </div>
        </div>

        {/* 17. Interactive Pain Heat Map */}
        <div className="lg:col-span-6 rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              <Activity className="h-4 w-4 text-red-500" />
              <span>17. Pain Log & Health Map</span>
            </h3>
            <span className="text-[10px] text-zinc-400">Safety monitor</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <svg viewBox="0 0 200 265" className="h-48 w-full rounded-xl bg-black border border-white/10">
              <circle cx="100" cy="24" r="14" fill="#27272A" />
              <rect x="74" y="42" width="52" height="90" rx="14" fill="#27272A" />
              <rect x="52" y="48" width="18" height="72" rx="8" fill="#18181B" />
              <rect x="130" y="48" width="18" height="72" rx="8" fill="#18181B" />
              <rect x="74" y="136" width="22" height="106" rx="10" fill="#27272A" />
              <rect x="104" y="136" width="22" height="106" rx="10" fill="#27272A" />
              {BODY_ZONES.map((z) => {
                const logged = state.painLogs.find((p) => p.zone === z.id);
                const fill =
                  logged?.severity === "injury"
                    ? "#EF4444"
                    : logged?.severity === "warning"
                      ? "#F59E0B"
                      : selectedZone.id === z.id
                        ? "#FFFFFF"
                        : "#52525B";
                return (
                  <circle
                    key={z.id}
                    cx={z.cx}
                    cy={z.cy}
                    r={selectedZone.id === z.id ? 9 : 7}
                    fill={fill}
                    className="cursor-pointer"
                    onClick={() => setSelectedZone(z)}
                  />
                );
              })}
            </svg>
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-white">{isKu ? selectedZone.ku : selectedZone.en}</p>
              <div className="grid grid-cols-3 gap-1">
                {(["soreness", "warning", "injury"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPainSev(s)}
                    className={`rounded py-1 text-[10px] font-bold cursor-pointer ${
                      painSev === s ? (s === "injury" ? "bg-red-600 text-white" : s === "warning" ? "bg-amber-400 text-black" : "bg-white text-black") : "bg-white/10 text-zinc-400"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={painNote}
                onChange={(e) => setPainNote(e.target.value)}
                placeholder={isKu ? "تێبینی سەلامەتی..." : "Note (sharp vs dull)..."}
                className="w-full rounded-lg bg-black border border-white/15 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  updateState((prev) => ({
                    ...prev,
                    painLogs: [
                      {
                        zone: selectedZone.id,
                        labelKu: selectedZone.ku,
                        labelEn: selectedZone.en,
                        severity: painSev,
                        note: painNote.trim(),
                        date: new Date().toLocaleDateString(),
                      },
                      ...prev.painLogs.filter((p) => p.zone !== selectedZone.id),
                    ],
                  }));
                  setPainNote("");
                }}
                className="w-full rounded-lg bg-red-600 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Save Zone
              </button>
              <p className="text-[10px] text-zinc-500">
                {isKu ? "ئەگەر ئازاری تیژ یان پێکان بوو، ڕاوێژ بە پزیشک بکە." : "Sharp/injury pain means recover smart — never break your body."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 18. Indoor Pace & Steps + 19. Cold Plunge + 20. Prison Workout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Footprints className="h-4 w-4 text-white" />
            <span>18. Indoor Pace Steps</span>
          </h3>
          <p className="text-center font-mono text-4xl font-black text-white tabular-nums">
            {state.indoorSteps.toLocaleString()}
          </p>
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Cadence: {indoorBpm} SPM</span>
            <input type="range" min={80} max={180} value={indoorBpm} onChange={(e) => setIndoorBpm(Number(e.target.value))} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIndoorRunning((r) => !r)}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 py-2 text-xs font-black text-white cursor-pointer"
            >
              {indoorRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {indoorRunning ? "Stop" : "March"}
            </button>
            <button
              type="button"
              onClick={() => updateState((prev) => ({ ...prev, indoorSteps: 0 }))}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/10 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-white">
            <Droplets className="h-4 w-4 text-sky-400" />
            <span>19. Cold Plunge Timer</span>
          </h3>
          <p dir="ltr" className={`text-center font-mono text-4xl font-black tabular-nums ${coldElapsed >= coldTarget ? "text-red-500" : "text-sky-300"}`}>
            {fmt(coldElapsed)}
          </p>
          <div className="flex justify-center gap-1.5">
            {[60, 120, 180, 300].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setColdTarget(s)}
                className={`rounded px-2.5 py-1 font-mono text-[11px] cursor-pointer ${coldTarget === s ? "bg-sky-400 text-black font-bold" : "bg-white/10 text-zinc-300"}`}
              >
                {s / 60}m
              </button>
            ))}
          </div>
          <input
            type="text"
            value={coldMood}
            onChange={(e) => setColdMood(e.target.value)}
            placeholder="Mental note after..."
            className="w-full rounded-lg bg-black border border-white/15 px-3 py-1.5 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setColdRunning((r) => !r)}
              className="rounded-lg bg-sky-500 py-2 text-xs font-black text-black cursor-pointer"
            >
              {coldRunning ? "Pause" : "Start"}
            </button>
            <button
              type="button"
              onClick={() => {
                setColdRunning(false);
                updateState((prev) => ({
                  ...prev,
                  coldPlungeCount: prev.coldPlungeCount + 1,
                  coldPlungeHistory: [{ id: `cp-${Date.now()}`, sec: coldElapsed || coldTarget, mood: coldMood, date: new Date().toLocaleDateString() }, ...prev.coldPlungeHistory],
                }));
                setColdElapsed(0);
                onAwardXp(40, "Cold plunge conquered (+40 XP)");
              }}
              className="rounded-lg bg-white/10 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Log ({state.coldPlungeCount})
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#09090B] border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">20. Prison Workout</h3>
            <span className="text-[11px] font-mono text-zinc-400">{prisonPlan.rounds} rounds</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(["standard", "savage", "hell"] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setPrisonLevel(lv)}
                className={`rounded py-1 text-[10px] font-bold uppercase cursor-pointer ${
                  prisonLevel === lv ? "bg-red-600 text-white" : "bg-white/10 text-zinc-400"
                }`}
              >
                {lv}
              </button>
            ))}
          </div>
          <ul className="space-y-1.5 text-xs">
            {prisonPlan.exercises.map((ex) => (
              <li key={ex.nameEn} className="flex justify-between rounded bg-black px-2.5 py-1.5 border border-white/5">
                <span className="text-zinc-200">{isKu ? ex.nameKu : ex.nameEn}</span>
                <span className="font-mono font-bold text-red-400">{ex.reps}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onAwardXp(75, `Prison ${prisonLevel} workout crushed (+75 XP)`)}
            className="w-full rounded-lg bg-white py-2 text-xs font-black text-black cursor-pointer"
          >
            Complete ({prisonPlan.totalMinutesEstimate}m)
          </button>
        </div>
      </div>
    </div>
  );
}
