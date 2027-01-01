import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Droplets,
  Flame,
  Zap,
  ChevronDown,
  Check,
  Minus,
  Star,
  ArrowRight,
  ArrowLeft,
  Shield,
  Users,
  Skull,
  Target,
  Timer,
  Trophy,
} from "lucide-react";
import { ASSETS } from "../data/assets";
import {
  WEEKLY_ADHERENCE_DATA,
  LANDING_REVIEWS,
  COMPARISON_ROWS,
  FAQ_ITEMS,
} from "../data/featuresData";
import { AboutKurdFitSection } from "./AboutKurdFitSection";
import { CloudeeAvatar } from "./CloudeeAvatar";
import type { AppLanguage, ProjectLinkItem, SocialLinkItem } from "../types/kurdFit";

interface LandingSectionsProps {
  language: AppLanguage;
  onEnterApp: (initialTab?: "dashboard" | "ai" | "foods" | "workout" | "goggins" | "vip") => void;
  onAddWater: () => void;
  totalCalories: number;
  totalProteinG: number;
  totalFatG: number;
  totalNetCarbsG: number;
  calorieGoal: number;
  netCarbLimit: number;
  waterMl: number;
  waterGoalMl: number;
  ketoneMmol: number;
  socialLinks?: SocialLinkItem[];
  projects?: ProjectLinkItem[];
}

function MacroRing({
  label,
  value,
  target,
  unit,
  color,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
  color: string;
}) {
  const pct = Math.min(100, Math.round((value / Math.max(1, target)) * 100));
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="flex flex-col items-center rounded-3xl bg-white p-5 border border-black/[0.06]">
      <div className="relative h-28 w-28">
        <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#EEF1EE"
            strokeWidth="9"
          />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
          <span className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">
            {value}
            {unit}
          </span>
          <span className="text-[11px] font-medium text-[#0B0D0C]/50">{pct}%</span>
        </div>
      </div>
      <p className="mt-3 text-sm font-bold text-[#0B0D0C]">{label}</p>
      <p className="text-xs text-[#0B0D0C]/55 tabular-nums">
        / {target}
        {unit}
      </p>
    </div>
  );
}

export function LandingSections({
  language,
  onEnterApp,
  onAddWater,
  totalCalories,
  totalProteinG,
  totalFatG,
  totalNetCarbsG,
  calorieGoal,
  netCarbLimit,
  waterMl,
  waterGoalMl,
  ketoneMmol,
  socialLinks = [],
  projects = [],
}: LandingSectionsProps) {
  const isKu = language === "ku";
  const ArrowIcon = isKu ? ArrowLeft : ArrowRight;
  const [chartMode, setChartMode] = useState<"calories" | "ketones" | "weight">("calories");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* DEEP-DIVE SPLIT 1: KNOW WHAT'S IN YOUR MACROS */}
      <section id="macros" className="bg-[#F4F6F4] py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 space-y-6"
          >
            <h2 className="font-display-kf text-[clamp(2rem,4vw,3.3rem)] font-extrabold tracking-tight leading-[1.08] text-[#0B0D0C] [text-wrap:balance]">
              {isKu ? "بزانە چی لە ماکرۆکانتدایە." : "Know what's in your macros."}
            </h2>
            <p className="text-base leading-relaxed text-[#0B0D0C]/70">
              {isKu
                ? "هەموو پڕۆتین، چەوری، کاربی سافی، ئەلیکترۆلایت، کیتۆن و ئاو بە ڕاستەوخۆ چاودێری بکە تا لە قووڵترین دۆخی کیتۆسیسدا بمێنیتەوە."
                : "Monitor protein, clean fats, net carbs, electrolytes, blood ketones, and hydration in one live view calibrated for heavy training."}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onAddWater}
                className="inline-flex items-center gap-2 rounded-full bg-[#0B0D0C] px-5 py-3 text-sm font-bold text-[#6CE52B] hover:scale-[1.02] transition-transform cursor-pointer"
              >
                <Droplets className="h-4 w-4" />
                <span>{isKu ? "+٢٥٠ مل ئاو" : "+250ml Water"}</span>
              </button>
              <button
                type="button"
                onClick={() => onEnterApp("dashboard")}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#0B0D0C] border border-black/10 hover:bg-black/5 transition-colors cursor-pointer"
              >
                <span>{isKu ? "کردنەوەی داشبۆرد" : "Open Dashboard"}</span>
                <ArrowIcon className="h-4 w-4" />
              </button>
            </div>
          </motion.div>

          <div className="lg:col-span-7 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <MacroRing
                label={isKu ? "کالۆری" : "Calories"}
                value={totalCalories}
                target={calorieGoal}
                unit=""
                color="#0B0D0C"
              />
              <MacroRing
                label={isKu ? "پڕۆتین" : "Protein"}
                value={totalProteinG}
                target={155}
                unit="g"
                color="#389E0D"
              />
              <MacroRing
                label={isKu ? "چەوری" : "Fat"}
                value={totalFatG}
                target={135}
                unit="g"
                color="#6CE52B"
              />
              <MacroRing
                label={isKu ? "کاربی سافی" : "Net Carbs"}
                value={totalNetCarbsG}
                target={netCarbLimit}
                unit="g"
                color="#F59E0B"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
              <div className="liquid-glass rounded-3xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#0B0D0C]/60">
                    {isKu ? "ئاوی ئەمڕۆ" : "Hydration"}
                  </p>
                  <p className="mt-1 font-display-kf text-xl font-extrabold text-[#0B0D0C]">
                    {(waterMl / 1000).toFixed(2)}L
                  </p>
                  <p className="text-xs text-[#0B0D0C]/50">
                    / {(waterGoalMl / 1000).toFixed(1)}L
                  </p>
                </div>
                <Droplets className="h-7 w-7 text-sky-600" />
              </div>

              <div className="liquid-glass rounded-3xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#0B0D0C]/60">
                    {isKu ? "کیتۆنی خوێن" : "Ketones"}
                  </p>
                  <p className="mt-1 font-display-kf text-xl font-extrabold text-[#0B0D0C]">
                    {ketoneMmol} mmol/L
                  </p>
                  <p className="text-xs text-[#389E0D] font-semibold">
                    {isKu ? "کیتۆسیسی قووڵ" : "Optimal ketosis"}
                  </p>
                </div>
                <Flame className="h-7 w-7 text-[#389E0D]" />
              </div>

              <div className="liquid-glass rounded-3xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#0B0D0C]/60">
                    {isKu ? "ئەلیکترۆلایت" : "Electrolytes"}
                  </p>
                  <p className="mt-1 font-display-kf text-xl font-extrabold text-[#0B0D0C]">
                    92%
                  </p>
                  <p className="text-xs text-[#0B0D0C]/55">
                    Na · K · Mg
                  </p>
                </div>
                <Zap className="h-7 w-7 text-amber-500" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DEEP-DIVE SPLIT 2: SEE THE BIGGER PICTURE */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-[2rem] bg-[#0B0D0C] p-6 sm:p-8 text-white shadow-2xl border border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-semibold text-[#6CE52B]">
                    {isKu ? "شیکاریی هەفتانە · جیم بەرامبەر پشوو" : "Weekly adherence · Gym vs Rest"}
                  </p>
                  <h3 className="font-display-kf text-xl font-extrabold">
                    {chartMode === "calories"
                      ? isKu ? "کالۆریی هەفتانە" : "Calorie intake"
                      : chartMode === "ketones"
                        ? isKu ? "ئاستی کیتۆن" : "Ketone depth"
                        : isKu ? "دابەزینی کێش" : "Weight trend"}
                  </h3>
                </div>
                <div className="flex items-center gap-1 rounded-full bg-white/10 p-1">
                  {(["calories", "ketones", "weight"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setChartMode(m)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        chartMode === m
                          ? "bg-[#6CE52B] text-[#0B0D0C]"
                          : "text-white/70 hover:text-white"
                      }`}
                    >
                      {m === "calories"
                        ? isKu ? "کالۆری" : "Calories"
                        : m === "ketones"
                          ? isKu ? "کیتۆن" : "Ketones"
                          : isKu ? "کێش" : "Weight"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[280px] w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={WEEKLY_ADHERENCE_DATA}>
                    <defs>
                      <linearGradient id="kfLimeArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6CE52B" stopOpacity={0.55} />
                        <stop offset="95%" stopColor="#6CE52B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey={isKu ? "dayKu" : "dayEn"}
                      stroke="rgba(255,255,255,0.55)"
                      fontSize={12}
                    />
                    <YAxis
                      stroke="rgba(255,255,255,0.55)"
                      fontSize={12}
                      domain={chartMode === "weight" ? ["dataMin - 0.5", "dataMax + 0.5"] : ["auto", "auto"]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#141715",
                        border: "1px solid rgba(108,229,43,0.4)",
                        borderRadius: "14px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey={chartMode}
                      stroke="#6CE52B"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#kfLimeArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 space-y-5 order-1 lg:order-2"
          >
            <h2 className="font-display-kf text-[clamp(2rem,4vw,3.3rem)] font-extrabold tracking-tight leading-[1.08] text-[#0B0D0C] [text-wrap:balance]">
              {isKu ? "وێنە گەورەکە ببینە." : "See the bigger picture."}
            </h2>
            <p className="text-base leading-relaxed text-[#0B0D0C]/70">
              {isKu
                ? "ڕۆژی جیم بەرامبەر ڕۆژی پشوو بەراورد بکە، گۆڕانی کیتۆن و کێش لە هەفتانە و مانگانەدا ببینە و بەشداری چالنجی گرووپەکان ببە."
                : "Compare gym days against rest days, smooth weekly weight fluctuations, and stay locked in alongside Kurd Fit community challenges."}
            </p>
            <button
              type="button"
              onClick={() => onEnterApp("workout")}
              className="inline-flex items-center gap-2 rounded-full bg-[#F4F6F4] px-6 py-3 text-sm font-bold text-[#0B0D0C] hover:bg-[#6CE52B] transition-colors cursor-pointer"
            >
              <Users className="h-4 w-4" />
              <span>{isKu ? "بەشی وەرزش و گوگڵ ماپس" : "Explore Workout & Maps"}</span>
            </button>
          </motion.div>
        </div>
      </section>

      {/* SOCIAL PROOF BENTO GRID */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          <div className="md:col-span-4 rounded-[2rem] bg-[#0B0D0C] p-8 text-white flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[#6CE52B]">
                {isKu ? "هەڵسەنگاندنی ئەندامان" : "Verified ratings"}
              </p>
              <p className="mt-3 font-display-kf text-6xl font-extrabold tabular-nums">4.9</p>
              <div className="mt-2 flex items-center gap-1 text-[#6CE52B]" aria-hidden="true">
                <Star className="h-5 w-5 fill-current" />
                <Star className="h-5 w-5 fill-current" />
                <Star className="h-5 w-5 fill-current" />
                <Star className="h-5 w-5 fill-current" />
                <Star className="h-5 w-5 fill-current" />
              </div>
            </div>
            <p className="mt-8 text-sm text-white/70">
              {isKu
                ? "پەسەندکراوە لەلایەن ١٨٤,٠٠٠+ وەرزشوان لە هەولێر، سلێمانی، دهۆک و جیهان."
                : "Trusted by 184,000+ lifters and keto athletes across Erbil, Sulaymaniyah, Duhok, and worldwide."}
            </p>
          </div>

          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {LANDING_REVIEWS.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-[2rem] bg-[#F4F6F4] p-6 border border-black/[0.06]"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-[#389E0D] tabular-nums">
                    {isKu ? rev.metricKu : rev.metricEn}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#0B0D0C]/85">
                    “{isKu ? rev.quoteKu : rev.quoteEn}”
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-black/[0.07]">
                  <p className="text-sm font-bold text-[#0B0D0C]">
                    {isKu ? rev.nameKu : rev.nameEn}
                  </p>
                  <p className="text-xs text-[#0B0D0C]/60">
                    {isKu ? rev.roleKu : rev.roleEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BOLD GREEN COUNTER BANNER WITH FLOATING FOOD CUTOUTS */}
      <section className="relative w-full bg-[#6CE52B] py-16 sm:py-24 overflow-hidden">
        <img
          src={ASSETS.salmonAvocado}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="hidden lg:block pointer-events-none absolute -left-16 top-1/2 -translate-y-1/2 h-64 w-64 rounded-full object-cover shadow-2xl ring-8 ring-white/40"
        />
        <img
          src={ASSETS.shawarmaBowl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="hidden lg:block pointer-events-none absolute -right-16 top-1/2 -translate-y-1/2 h-64 w-64 rounded-full object-cover shadow-2xl ring-8 ring-white/40"
        />
        <div className="relative mx-auto max-w-3xl px-5 text-center space-y-5">
          <p className="text-sm font-bold text-[#0B0D0C]/75">
            {isKu ? "کۆمەڵگای وەرزشوانانی کورد فیت" : "The Kurd Fit athlete community"}
          </p>
          <p className="font-display-kf text-[clamp(3rem,7vw,5.8rem)] font-extrabold leading-none tracking-tight text-[#0B0D0C] tabular-nums">
            184,000+
          </p>
          <p className="text-lg font-bold text-[#0B0D0C]/85">
            {isKu
              ? "وەرزشوانی کیتۆ و جیم کە هەموو ڕۆژێک ئامانجەکانیان دەپێکن."
              : "keto & gym athletes locking in their macros daily."}
          </p>
          <button
            type="button"
            onClick={() => onEnterApp("dashboard")}
            className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#0B0D0C] px-8 py-4 text-sm sm:text-base font-bold text-[#6CE52B] hover:scale-[1.03] transition-transform cursor-pointer"
          >
            <span>{isKu ? "ئێستا بچۆرە ناو ئەپ" : "Launch Kurd Fit"}</span>
            <ArrowIcon className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* REACTIVE CLOUDY AI COACH SECTION */}
      <section id="titan" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="liquid-glass-dark titan-aura-frame overflow-hidden rounded-[2.5rem] p-8 sm:p-12 lg:p-16 text-white">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="relative flex h-64 w-64 sm:h-72 sm:w-72 items-center justify-center rounded-full border border-[#6CE52B]/35 bg-white/5">
                <CloudeeAvatar mood="happy" size={220} label={isKu ? "دکتۆر — یارمەتیدەری زیرەک" : "Doctor AI"} />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-6">
              <p className="font-mono text-xs font-bold text-[#6CE52B]">
                {isKu ? "یارمەتیدەری دکتۆر · زیرەک و هەستیار" : "Meet Doctor · Your Smart AI Coach"}
              </p>
              <h2 className="font-display-kf text-[clamp(2rem,4vw,3.4rem)] font-extrabold leading-[1.18] tracking-tight text-white [text-wrap:balance]">
                {isKu
                  ? "هەست بە هەموو شتێک دەکات و هەموو ئەپەکە کۆنتڕۆڵ دەکات."
                  : "Reacts to everything and controls every setting on command."}
              </h2>
              <p className="text-base leading-relaxed text-white/75">
                {isKu
                  ? "دکتۆر بە فەرمانی تۆ خواردن دەپێوێت، پرسیاری وردتر دەپرسێت (نموونە: پێپسیی ئاسایی یان زیرۆ؟)، فۆنت گەورە دەکات، و هەموو کارەکان بە پشتڕاستکردنەوەی ١-کلیک جێبەجێ دەکات."
                  : "Doctor asks smart follow-up questions on casual food/drink logs, runs hybrid plate vision with gram overrides, adjusts accessibility font size, and gates every change with 1-click confirmation."}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onEnterApp("ai")}
                  className="liquid-glass-lime inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-[#0B0D0C] hover:scale-[1.03] transition-transform cursor-pointer"
                >
                  <span>{isKu ? "قسە لەگەڵ دکتۆر بکە" : "Chat with Doctor"}</span>
                  <ArrowIcon className="h-4 w-4" />
                </button>
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-white/60">
                  <Shield className="h-4 w-4 text-[#6CE52B]" />
                  {isKu ? "پارێزراو لەسەر سێرڤەر" : "Server-secured AI gateway"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STANDALONE JET-BLACK GOGGINS SPOTLIGHT SECTION */}
      <section id="goggins" className="w-full bg-[#000000] text-white py-20 lg:py-28 border-y border-white/10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-red-600/20 border border-red-500/40 px-4 py-1 text-xs font-black tracking-widest uppercase text-red-400">
                <Skull className="h-3.5 w-3.5" />
                <span>{isKu ? "تابی تایبەت و سەربەخۆی ڕەش" : "STANDALONE BLACK TAB"}</span>
              </div>
              <h2 className="font-display-kf text-[clamp(2.2rem,5vw,4rem)] font-black leading-[1.08] tracking-tight text-white [text-wrap:balance]">
                {isKu
                  ? "تابی Goggins — جیهانێکی تەواو ڕەش بۆ دیسیپلینی پۆڵایین."
                  : "The Obsidian Goggins Tab — Zero Excuses."}
              </h2>
              <p className="text-base leading-relaxed text-white/70">
                {isKu
                  ? "لە ناو کورد فیتدا تابێکی گەورە و سەربەخۆمان بە ڕەنگی ڕەشی تەواو دروستکردووە کە تەنها بۆ ئەوەیە عەقڵت بەهێز بکات: قاپی کوکیی سەرکەوتنەکان، ڕووخاندنی ترسەکان، ئاوێنەی لێپرسینەوە، کاتژمێری ٤٠٪ و ئاوی سارد، و ڕاهێنەری ڕەقی Goggins AI."
                  : "Inside Kurd Fit lives a massive, jet-black standalone tab engineered strictly for mental toughness: Cookie Jar, Fear Killer, Accountability Mirror, 40% Rule & Cold-Plunge Timer, and direct Drill Sergeant AI."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEnterApp("goggins")}
              className="shrink-0 inline-flex items-center gap-2 rounded-full bg-red-600 px-8 py-4 text-sm sm:text-base font-black text-white hover:bg-red-500 hover:scale-[1.03] transition cursor-pointer"
            >
              <Flame className="h-4 w-4" />
              <span>{isKu ? "چوونە ناو تابی Goggins" : "Enter Black Goggins Tab"}</span>
              <ArrowIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                Icon: Trophy,
                titleKu: "قاپی کوکی (Cookie Jar)",
                titleEn: "Cookie Jar",
                descKu: "سەرکەوتنە قورسەکانت پاشەکەوت بکە بۆ ساتە لاوازەکان.",
                descEn: "Bank your hardest past victories for when your mind tries to quit.",
                color: "text-amber-400",
              },
              {
                Icon: Target,
                titleKu: "ڕووخاندنی ترسەکان",
                titleEn: "Fear Killer",
                descKu: "ترسەکانت بنووسە و بە پلانی ڕاستەوخۆ تێکیان بشکێنە.",
                descEn: "Log every fear alongside a direct counter-attack and mark it conquered.",
                color: "text-red-500",
              },
              {
                Icon: Shield,
                titleKu: "ئاوێنەی لێپرسینەوە",
                titleEn: "Accountability Mirror",
                descKu: "ڕاستیی تاڵی ئامانجەکانت بە بێ درۆ لەگەڵ خۆتدا بنووسە.",
                descEn: "Brutally honest daily standards with zero sugar-coating.",
                color: "text-white",
              },
              {
                Icon: Timer,
                titleKu: "کاتژمێری ٤٠٪ و سارد",
                titleEn: "40% & Cold-Plunge Timer",
                descKu: "کاتژمێری بێوەستان بۆ ئاوی سارد، پلانک و خۆڕاگری.",
                descEn: "Hold past the quit impulse with preset targets and audio finish alarm.",
                color: "text-red-400",
              },
            ].map((item) => (
              <div
                key={item.titleEn}
                className="rounded-[2rem] bg-[#090909] border border-white/12 p-6 space-y-3"
              >
                <item.Icon className={`h-6 w-6 ${item.color}`} />
                <h3 className="font-display-kf text-lg font-black text-white">
                  {isKu ? item.titleKu : item.titleEn}
                </h3>
                <p className="text-xs leading-relaxed text-white/60">
                  {isKu ? item.descKu : item.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT KURDFIT SECTION (EXACT KURDISH COPY + ADMIN SOCIAL/PROJECTS) */}
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <AboutKurdFitSection language={language} socialLinks={socialLinks} projects={projects} />
      </section>

      {/* FREE VS KETO PRO COMPARISON TABLE */}
      <section id="pricing" className="bg-[#F4F6F4] py-20 lg:py-28">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="text-center mb-12 space-y-3">
            <h2 className="font-display-kf text-[clamp(2rem,4vw,3.2rem)] font-extrabold tracking-tight text-[#0B0D0C]">
              {isKu ? "خۆڕایی بەرامبەر کیتۆ پڕۆ" : "Free vs. Keto Pro"}
            </h2>
            <p className="text-base text-[#0B0D0C]/68">
              {isKu
                ? "بە خۆڕایی دەست پێ بکە، هەر کاتێک ویستت هێزی تەواوی ٨٠+ ئامرازەکە بکەرەوە."
                : "Start free and unlock all 80+ Kurd Fit Pro modules whenever you're ready."}
            </p>
          </div>

          <div className="overflow-hidden rounded-[2rem] bg-white border border-black/[0.07] shadow-xl">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-black/[0.07] bg-[#FBFDFB]">
                  <th className="py-5 px-6 text-start text-sm font-bold text-[#0B0D0C]">
                    {isKu ? "تایبەتمەندی" : "Capability"}
                  </th>
                  <th className="py-5 px-4 text-center text-sm font-bold text-[#0B0D0C]/70">
                    {isKu ? "خۆڕایی" : "Free"}
                  </th>
                  <th className="py-5 px-4 text-center text-sm font-extrabold text-[#0B0D0C] bg-[#6CE52B]/25">
                    {isKu ? "کیتۆ پڕۆ" : "Keto Pro"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-black/[0.05] last:border-b-0"
                  >
                    <td className="py-4 px-6 text-sm font-medium text-[#0B0D0C]">
                      {isKu ? row.labelKu : row.labelEn}
                    </td>
                    <td className="py-4 px-4 text-center">
                      {row.free ? (
                        <Check className="mx-auto h-5 w-5 text-[#389E0D]" />
                      ) : (
                        <Minus className="mx-auto h-4 w-4 text-[#0B0D0C]/25" />
                      )}
                    </td>
                    <td className="py-4 px-4 text-center bg-[#6CE52B]/12">
                      <Check className="mx-auto h-5 w-5 text-[#0B0D0C]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ACCORDION FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
        <h2 className="font-display-kf text-center text-[clamp(2rem,4vw,3rem)] font-extrabold tracking-tight text-[#0B0D0C] mb-10">
          {isKu ? "پرسیارە باوەکان" : "Frequently asked questions"}
        </h2>
        <div className="divide-y divide-black/10 border-y border-black/10">
          {FAQ_ITEMS.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={idx} className="py-5">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-start font-bold text-base text-[#0B0D0C] cursor-pointer"
                >
                  <span>{isKu ? item.qKu : item.qEn}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                      open ? "rotate-180 text-[#389E0D]" : "text-[#0B0D0C]/50"
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 text-sm leading-relaxed text-[#0B0D0C]/70">
                        {isKu ? item.aKu : item.aEn}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL GREEN APP-PREVIEW CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="liquid-glass-lime rounded-[2.5rem] px-8 py-14 sm:px-14 sm:py-20 text-center space-y-6">
          <h2 className="font-display-kf text-[clamp(2.2rem,5vw,4rem)] font-extrabold leading-[1.04] tracking-tight text-[#0B0D0C] [text-wrap:balance]">
            {isKu ? "ئامادەیت بۆ جەستەیەکی بەهێزتر؟" : "Ready to own your macros?"}
          </h2>
          <p className="mx-auto max-w-xl text-base sm:text-lg font-medium text-[#0B0D0C]/80">
            {isKu
              ? "ئێستا بچۆرە ناو ئەپی کورد فیت و هەموو ٨٠+ تایبەتمەندییەکە بەکار بهێنە."
              : "Step into Kurd Fit right now and explore all 80+ keto, fasting, gym, and AI Titan modules."}
          </p>
          <button
            type="button"
            onClick={() => onEnterApp("dashboard")}
            className="inline-flex items-center gap-2 rounded-full bg-[#0B0D0C] px-8 py-4 text-base font-bold text-[#6CE52B] hover:scale-[1.03] transition-transform cursor-pointer"
          >
            <span>{isKu ? "چوونە ناو کورد فیت" : "Enter Kurd Fit"}</span>
            <ArrowIcon className="h-5 w-5" />
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-black/[0.06] bg-white pt-12 pb-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#0B0D0C]/65">
          <span className="font-display-kf text-lg font-extrabold text-[#0B0D0C]">
            {isKu ? "کورد فیت · Kurd Fit" : "Kurd Fit · کورد فیت"}
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => onEnterApp("dashboard")}
              className="hover:text-[#0B0D0C] cursor-pointer"
            >
              {isKu ? "داشبۆرد" : "Dashboard"}
            </button>
            <button
              type="button"
              onClick={() => onEnterApp("foods")}
              className="hover:text-[#0B0D0C] cursor-pointer"
            >
              {isKu ? "خواردنە کوردییەکان" : "Foods"}
            </button>
            <button
              type="button"
              onClick={() => onEnterApp("ai")}
              className="hover:text-[#0B0D0C] cursor-pointer"
            >
              {isKu ? "تایتنی AI" : "AI Titan"}
            </button>
            <button
              type="button"
              onClick={() => onEnterApp("vip")}
              className="hover:text-[#0B0D0C] cursor-pointer"
            >
              {isKu ? "کیتۆ پڕۆ" : "Keto Pro"}
            </button>
          </div>
          <p className="text-xs text-[#0B0D0C]/50">
            © 2026 Kurd Fit
          </p>
        </div>
      </footer>
    </>
  );
}
