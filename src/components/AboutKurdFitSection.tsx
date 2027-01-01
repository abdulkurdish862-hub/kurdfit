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
  ExternalLink,
  Flame,
  ShieldCheck,
  Sparkles,
  Target,
  Brain,
  Dumbbell,
  Globe,
} from "lucide-react";
import { WEEKLY_ADHERENCE_DATA } from "../data/featuresData";
import type { AppLanguage, ProjectLinkItem, SocialLinkItem } from "../types/kurdFit";

interface AboutKurdFitSectionProps {
  language: AppLanguage;
  socialLinks?: SocialLinkItem[];
  projects?: ProjectLinkItem[];
  dark?: boolean;
}

const PILLARS = [
  {
    Icon: Target,
    titleKu: "وردیی کیتۆ و ماکرۆ",
    titleEn: "Keto & Macro Precision",
    descKu: "هەژمارکردنی کاربی سافی، پڕۆتین و چەوری بۆ خواردنە کوردییەکان و قاپی ڕۆژانە.",
    descEn: "Net carbs, protein, and healthy fat tracking calibrated for real Kurdish dishes.",
  },
  {
    Icon: Brain,
    titleKu: "زیرەکیی دەستکردی دکتۆر",
    titleEn: "Smart Doctor AI",
    descKu: "پرسیاری ورد، سکانەری تێکەڵاوی وێنە و پشتڕاستکردنەوەی ١-کلیک بۆ هەموو فەرمانەکان.",
    descEn: "Smart follow-up questions, hybrid photo scanning, and 1-click confirmation control.",
  },
  {
    Icon: Dumbbell,
    titleKu: "هێزی جیم و چاودێریی کامێرا",
    titleEn: "Iron & Camera Tracking",
    descKu: "هەژمارکردنی خۆکاری جوڵەکان بە کامێرا لەگەڵ ڕێنماییکەری ڕۆشتن بەپێ و گوگڵ ماپس.",
    descEn: "Real-time camera rep counting paired with Google Maps walking & pacing coach.",
  },
  {
    Icon: ShieldCheck,
    titleKu: "پارێزراوی و دەستگەیشتن",
    titleEn: "Security & Accessibility",
    descKu: "پشتیوانیی گەورەکردنی نووسین، کۆنتراستی بەرز و گەیشتنی پارێزراوی سێرڤەر.",
    descEn: "Low-vision font scaling up to 145%, bold mode, and server-secured AI gateway.",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: "01",
    titleKu: "پڕۆفایل و ١٠ پرسیاری زیرەک",
    titleEn: "10-Question Personalized Setup",
    descKu: "کێش، باڵا، ئامانج، ڕۆژوو و چالاکیت دیاری بکە تا پلانە وردەکەت بۆ دابنرێت.",
    descEn: "Set body stats, fasting window, and training days to compute custom macro goals.",
  },
  {
    num: "02",
    titleKu: "تۆماری خێرا بە وێنە و دکتۆر",
    titleEn: "Scan or Tell Doctor",
    descKu: "وێنەی قاپەکەت سکان بکە یان بە شێوەی سروشتی بە کوردی بە دکتۆر بڵێ چیت خوارد.",
    descEn: "Scan a plate photo with gram overrides or casually report food/drinks to Doctor.",
  },
  {
    num: "03",
    titleKu: "ڕاهێنان و دیسپلین",
    titleEn: "Train & Lock In Discipline",
    descKu: "کامێرای وەرزش، ڕۆشتن بەپێ بە گوگڵ ماپس و ڕێنمایی جیم لە بەشی وەرزش بەکار بهێنە.",
    descEn: "Use the camera rep tracker, walking map coach, and beginner gym guide to finish every session.",
  },
  {
    num: "04",
    titleKu: "چاودێریی پێشکەوتن و خەڵات",
    titleEn: "Track Progress & Earn Rewards",
    descKu: "گرافی کیتۆن و کالۆری ببینە و هەموو ٢٤ کاتژمێرێک بەشداری خەڵاتی ٥ سندوق بکە.",
    descEn: "Inspect live adherence graphs and play the 24-hour 5-box reward for free PRO.",
  },
];

export function AboutKurdFitSection({
  language,
  socialLinks = [],
  projects = [],
  dark = false,
}: AboutKurdFitSectionProps) {
  const isKu = language === "ku";
  const cardCls = dark
    ? "bg-white/6 border border-white/12 text-white"
    : "bg-white border border-black/[0.08] text-[#0B0D0C]";
  const mutedCls = dark ? "text-white/70" : "text-[#0B0D0C]/70";

  return (
    <section
      id="about-kurdfit"
      className="space-y-8"
      aria-label={isKu ? "دەربارەی کورد فیت" : "About Kurd Fit"}
    >
      {/* Hero Headline & Long Intro (Exact user Kurdish copy) */}
      <div className={`rounded-[2.25rem] p-7 sm:p-10 ${cardCls} space-y-5`}>
        <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#389E0D]">
          <Sparkles className="h-4 w-4" />
          {isKu ? "دەربارەی کورد فیت" : "ABOUT KURD FIT"}
        </p>
        <h2 className="font-display-kf text-[clamp(1.65rem,3.4vw,2.7rem)] font-extrabold leading-[1.35] [text-wrap:balance]">
          {isKu
            ? "کوردفیت: هاوڕێی زیرەکی تۆ بۆ کیتۆ، چەوری سووتاندن و هێزی جیم — بەبێ ئاڵۆزی."
            : "KurdFit: Your smart companion for keto, fat loss, and gym strength — without the clutter."}
        </h2>
        <p className={`max-w-4xl text-sm sm:text-base leading-loose ${mutedCls}`}>
          {isKu
            ? "کوردفیت (KurdFit) تەنها ئەپێکی سادە نییە بۆ هەژمارکردنی کالۆری؛ بەڵکو سیستەمێکی تەواوی تەندروستی و وەرزشە کە بەتایبەتی بۆ خواردنی ڕۆژانەی کوردستان، شێوازی ژیانی کیتۆ، ڕۆژووی پچڕپچڕ و ڕاهێنانی هێزی جیم دیزاین کراوە. لێرەدا هیچ ئامانجێک بێ بەرنامە نییە و هەموو ژمارەیەک ڕوونە تا بزانیت چۆن بەرەو جەستەیەکی بەهێزتر و تەندروستتر هەنگاو دەنێیت."
            : "KurdFit is more than a simple calorie counter. It is a complete health and performance system built around Kurdish everyday foods, ketogenic nutrition, intermittent fasting, and progressive gym strength—keeping every macro, ketone reading, and workout metric crystal clear."}
        </p>
      </div>

      {/* Creator Card — عبدالباری (a.b.k.9) + 4 Pillars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className={`lg:col-span-5 rounded-[2rem] p-6 sm:p-7 flex flex-col justify-between gap-5 ${dark ? "bg-[#0B0D0C]/90 border border-[#6CE52B]/35 text-white" : "bg-[#0B0D0C] text-white"}`}>
          <div className="space-y-3">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#6CE52B]">
              <Flame className="h-4 w-4" />
              {isKu ? "دروستکەری کوردفیت" : "CREATOR"}
            </p>
            <h3 className="font-display-kf text-2xl sm:text-3xl font-extrabold">
              <bdi dir="rtl">عبدالباری (a.b.k.9)</bdi>
            </h3>
            <p className="text-sm leading-relaxed text-white/75">
              {isKu
                ? "بە دیدگایەک بۆ دروستکردنی یەکەمین ئەپی شاهانەی کوردی لە بواری کیتۆ، وەرزش و زیرەکیی دەستکرد — بە دیزاینێکی سادە، خێرا و گونجاو بۆ هەموو کەسێک، تەنانەت ئەوانەش کە پێویستیان بە نووسینی گەورە و ڕوونە."
                : "Created with the mission of delivering a royal-grade Kurdish keto, gym, and AI coaching platform that stays fast, secure, and accessible for everyone—including low-vision readers."}
            </p>
          </div>
          {socialLinks.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-3 border-t border-white/10">
              {socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-[#6CE52B] hover:bg-white/20 transition"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PILLARS.map(({ Icon, titleKu, titleEn, descKu, descEn }) => (
            <div key={titleEn} className={`rounded-[1.75rem] p-5 space-y-2 ${cardCls}`}>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6CE52B]/20 text-[#389E0D]">
                <Icon className="h-5 w-5" />
              </div>
              <h4 className="font-display-kf text-base font-extrabold">
                {isKu ? titleKu : titleEn}
              </h4>
              <p className={`text-xs leading-relaxed ${mutedCls}`}>
                {isKu ? descKu : descEn}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4-Stage "چۆن کار دەکات؟" + Recharts Adherence Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className={`lg:col-span-6 rounded-[2rem] p-6 space-y-4 ${cardCls}`}>
          <h3 className="font-display-kf text-xl font-extrabold">
            {isKu ? "چۆن کار دەکات؟" : "How it works"}
          </h3>
          <div className="space-y-3">
            {HOW_IT_WORKS_STEPS.map((st) => (
              <div
                key={st.num}
                className={`flex items-start gap-3.5 rounded-2xl p-3.5 ${
                  dark ? "bg-white/5" : "bg-[#F4F6F4]"
                }`}
              >
                <span className="font-mono text-xs font-black text-[#389E0D] mt-0.5 tabular-nums">
                  {st.num}
                </span>
                <div>
                  <p className="text-sm font-bold">{isKu ? st.titleKu : st.titleEn}</p>
                  <p className={`mt-0.5 text-xs leading-relaxed ${mutedCls}`}>
                    {isKu ? st.descKu : st.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`lg:col-span-6 rounded-[2rem] p-6 flex flex-col justify-between ${cardCls}`}>
          <div className="mb-3">
            <p className="text-xs font-bold text-[#389E0D]">
              {isKu ? "گرافی پێشکەوتنی کیتۆ و کالۆری" : "Weekly Keto & Calorie Graph"}
            </p>
            <h3 className="font-display-kf text-lg font-extrabold">
              {isKu ? "ئەنجامی هەفتانەی وەرزشوان" : "Athlete Weekly Trajectory"}
            </h3>
          </div>
          <div className="h-[250px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={WEEKLY_ADHERENCE_DATA}>
                <defs>
                  <linearGradient id="aboutLimeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6CE52B" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#6CE52B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={dark ? "rgba(255,255,255,0.08)" : "rgba(11,13,12,0.08)"} strokeDasharray="3 3" />
                <XAxis dataKey={isKu ? "dayKu" : "dayEn"} stroke={dark ? "#94A3B8" : "#475569"} fontSize={12} />
                <YAxis stroke={dark ? "#94A3B8" : "#475569"} fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0B0D0C",
                    border: "1px solid rgba(108,229,43,0.4)",
                    borderRadius: "12px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area type="monotone" dataKey="calories" stroke="#5AD61F" strokeWidth={3} fill="url(#aboutLimeGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Other Projects managed by Admin */}
      {projects.length > 0 && (
        <div className={`rounded-[2rem] p-6 space-y-4 ${cardCls}`}>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[#389E0D]" />
            <h3 className="font-display-kf text-lg font-extrabold">
              {isKu ? "پڕۆژەکانی دیکە" : "Other Projects"}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => (
              <a
                key={p.id}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`group rounded-2xl p-4 border transition hover:border-[#6CE52B] ${
                  dark ? "bg-white/5 border-white/10" : "bg-[#F4F6F4] border-transparent"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#389E0D]">
                  <span>{p.tag}</span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
                </div>
                <p className="mt-1.5 font-display-kf text-sm font-extrabold">
                  {isKu ? p.titleKu : p.titleEn}
                </p>
                <p className={`mt-1 text-xs leading-relaxed ${mutedCls}`}>
                  {isKu ? p.descKu : p.descEn}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
