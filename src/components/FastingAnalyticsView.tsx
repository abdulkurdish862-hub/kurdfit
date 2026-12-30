import { useState, useEffect } from "react";
import { Play, Pause, RotateCcw, Flame, Zap, Activity } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { WEEKLY_ADHERENCE_DATA } from "../data/featuresData";
import { calculateGki, calculateOneRepMax } from "../utils/ketoMath";
import type { AppLanguage } from "../types/kurdFit";

interface FastingAnalyticsViewProps {
  mode: "fasting_gym" | "analytics";
  language: AppLanguage;
  glucoseMgDl: number;
  ketoneMmol: number;
  onUpdateBioMetrics: (glucose: number, ketones: number) => void;
}

const PROTOCOLS = [
  { id: "16:8", hours: 16, ku: "١٦:٨ کلاسیک", en: "16:8 Classic" },
  { id: "18:6", hours: 18, ku: "١٨:٦ چەوری سووتێن", en: "18:6 Deep Burn" },
  { id: "20:4", hours: 20, ku: "٢٠:٤ جەنگاوەر", en: "20:4 Warrior" },
  { id: "OMAD", hours: 23, ku: "OMAD یەک ژەم", en: "OMAD (23h)" },
] as const;

export function FastingAnalyticsView({
  mode,
  language,
  glucoseMgDl,
  ketoneMmol,
  onUpdateBioMetrics,
}: FastingAnalyticsViewProps) {
  const isKu = language === "ku";
  const [protocolIdx, setProtocolIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(14 * 3600 + 22 * 60);

  // Analytics calculator inputs
  const [liftWeight, setLiftWeight] = useState(100);
  const [liftReps, setLiftReps] = useState(5);
  const [gInput, setGInput] = useState(String(glucoseMgDl));
  const [kInput, setKInput] = useState(String(ketoneMmol));

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const protocol = PROTOCOLS[protocolIdx];
  const targetSec = protocol.hours * 3600;
  const pct = Math.min(100, Math.round((elapsedSec / targetSec) * 100));
  const hrs = Math.floor(elapsedSec / 3600);
  const mins = Math.floor((elapsedSec % 3600) / 60);
  const secs = elapsedSec % 60;

  if (mode === "fasting_gym") {
    const phaseLabel =
      hrs < 4
        ? isKu ? "هەرسکردن" : "Fed / Digestion"
        : hrs < 12
          ? isKu ? "کەمبوونەوەی شەکر" : "Blood Sugar Stabilizing"
          : hrs < 16
            ? isKu ? "دەستپێکردنی کیتۆسیس" : "Fat Burning / Ketosis"
            : isKu ? "ئۆتۆفاژی قووڵ" : "Deep Autophagy";

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-[2rem] bg-[#0B0D0C] p-8 text-white text-center space-y-6">
          <div className="flex flex-wrap justify-center gap-2">
            {PROTOCOLS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProtocolIdx(idx)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  idx === protocolIdx
                    ? "bg-[#6CE52B] text-[#0B0D0C]"
                    : "bg-white/10 text-white/75 hover:text-white"
                }`}
              >
                {isKu ? p.ku : p.en}
              </button>
            ))}
          </div>

          <div>
            <p className="font-mono text-xs font-bold text-[#6CE52B]">{phaseLabel}</p>
            <p className="mt-2 font-mono text-5xl sm:text-6xl font-extrabold tabular-nums tracking-tight">
              {String(hrs).padStart(2, "0")}:{String(mins).padStart(2, "0")}:
              {String(secs).padStart(2, "0")}
            </p>
            <p className="mt-2 text-xs text-white/60 tabular-nums">
              {pct}% · {isKu ? `ئامانج: ${protocol.hours} کاتژمێر` : `Target: ${protocol.hours}h`}
            </p>
          </div>

          <div className="mx-auto h-3 max-w-md overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#6CE52B] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="liquid-glass-lime inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-[#0B0D0C] cursor-pointer"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{running ? (isKu ? "ڕاگرتن" : "Pause") : (isKu ? "دەستپێکردن" : "Start Fast")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setElapsedSec(0);
              }}
              aria-label={isKu ? "سفرکردنەوەی تایمەر" : "Reset fasting timer"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-[#389E0D]">
              <Zap className="h-5 w-5" />
              <h3 className="font-display-kf text-lg font-extrabold text-[#0B0D0C]">
                {isKu ? "ئەلیکترۆلایتی ڕۆژانە" : "Daily Electrolyte Targets"}
              </h3>
            </div>
            <div className="space-y-2 text-sm tabular-nums">
              <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-4 py-2.5">
                <span className="font-medium">{isKu ? "سۆدیۆم (خوێی دەریا)" : "Sodium (Sea Salt)"}</span>
                <span className="font-bold">4,000 mg</span>
              </div>
              <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-4 py-2.5">
                <span className="font-medium">{isKu ? "پۆتاسیۆم" : "Potassium"}</span>
                <span className="font-bold">3,500 mg</span>
              </div>
              <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-4 py-2.5">
                <span className="font-medium">{isKu ? "مەگنیسیۆم" : "Magnesium"}</span>
                <span className="font-bold">400 mg</span>
              </div>
            </div>
          </div>
          <div className="rounded-[2rem] bg-[#F4F6F4] p-6 border border-black/[0.06] space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#389E0D]">
              <Flame className="h-4 w-4" />
              {isKu ? "ڕاهێنان لە کاتی ڕۆژوو" : "Fasted Gym Tip"}
            </p>
            <p className="text-sm leading-relaxed text-[#0B0D0C]/75">
              {isKu
                ? "پەرداخێک ئاو و کەوچکێکی بچووک خوێی دەریا بخۆ پێش جیم؛ دۆی کوردی بێ شەکر دوای شکاندنی ڕۆژوو باشترین بژاردەیە."
                : "Drink water with a pinch of sea salt before fasted lifts. Break your fast with protein-first Kurdish kebab or eggs."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const gki = calculateGki(Number(gInput), Number(kInput));
  const est1rm = calculateOneRepMax(liftWeight, liftReps);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* GKI Calculator */}
        <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display-kf text-lg font-extrabold text-[#0B0D0C]">
              {isKu ? "هەژمارکەری GKI" : "GKI Ketone Index"}
            </h3>
            <Activity className="h-5 w-5 text-[#389E0D]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-[#0B0D0C]/70 space-y-1">
              <span>{isKu ? "گلۆکۆز (mg/dL)" : "Glucose (mg/dL)"}</span>
              <input
                type="number"
                value={gInput}
                onChange={(e) => setGInput(e.target.value)}
                className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-bold text-[#0B0D0C] tabular-nums"
              />
            </label>
            <label className="text-xs font-semibold text-[#0B0D0C]/70 space-y-1">
              <span>{isKu ? "کیتۆن (mmol/L)" : "Ketones (mmol/L)"}</span>
              <input
                type="number"
                step="0.1"
                value={kInput}
                onChange={(e) => setKInput(e.target.value)}
                className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-bold text-[#0B0D0C] tabular-nums"
              />
            </label>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-[#0B0D0C] p-4 text-white tabular-nums">
            <div>
              <p className="text-xs text-white/60">GKI</p>
              <p className="font-display-kf text-3xl font-extrabold text-[#6CE52B]">
                {gki ?? "—"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateBioMetrics(Number(gInput) || 86, Number(kInput) || 1.8)}
              className="rounded-full bg-[#6CE52B] px-4 py-2 text-xs font-bold text-[#0B0D0C] cursor-pointer"
            >
              {isKu ? "پاشەکەوت" : "Save"}
            </button>
          </div>
        </div>

        {/* 1RM Estimator */}
        <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] space-y-4">
          <h3 className="font-display-kf text-lg font-extrabold text-[#0B0D0C]">
            {isKu ? "هەژمارکەری 1RM (زۆرترین کێش)" : "1-Rep Max Estimator"}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-[#0B0D0C]/70 space-y-1">
              <span>{isKu ? "کێش (kg)" : "Weight (kg)"}</span>
              <input
                type="number"
                value={liftWeight}
                onChange={(e) => setLiftWeight(Number(e.target.value))}
                className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-bold text-[#0B0D0C] tabular-nums"
              />
            </label>
            <label className="text-xs font-semibold text-[#0B0D0C]/70 space-y-1">
              <span>{isKu ? "دووبارەبوونەوە" : "Reps"}</span>
              <input
                type="number"
                min={1}
                max={20}
                value={liftReps}
                onChange={(e) => setLiftReps(Number(e.target.value))}
                className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-bold text-[#0B0D0C] tabular-nums"
              />
            </label>
          </div>
          <div className="rounded-2xl bg-[#F4F6F4] p-4 flex items-center justify-between tabular-nums">
            <span className="text-sm font-semibold text-[#0B0D0C]/75">
              {isKu ? "1RMی خەمڵێنراو" : "Estimated 1RM"}
            </span>
            <span className="font-display-kf text-3xl font-extrabold text-[#0B0D0C]">
              {est1rm} kg
            </span>
          </div>
        </div>
      </div>

      {/* Weekly Chart */}
      <div className="rounded-[2rem] bg-[#0B0D0C] p-6 text-white">
        <h3 className="font-display-kf text-lg font-extrabold mb-4">
          {isKu ? "کالۆریی هەفتانە (جیم vs پشوو)" : "Weekly Calorie Adherence"}
        </h3>
        <div className="h-[260px] w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={WEEKLY_ADHERENCE_DATA}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <XAxis dataKey={isKu ? "dayKu" : "dayEn"} stroke="rgba(255,255,255,0.6)" fontSize={12} />
              <YAxis stroke="rgba(255,255,255,0.6)" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#141715",
                  border: "1px solid rgba(108,229,43,0.4)",
                  borderRadius: "12px",
                  color: "#fff",
                }}
              />
              <Bar dataKey="calories" fill="#6CE52B" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
