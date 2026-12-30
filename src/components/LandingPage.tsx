import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import {
  Plus,
  Camera,
  ScanBarcode,
  Mic,
  Star,
  ArrowRight,
  ArrowLeft,
  Flame,
  ShieldCheck,
  Eye,
  Dumbbell,
  Check,
} from "lucide-react";
import { ASSETS } from "../data/assets";
import { MARQUEE_FOODS } from "../data/kurdishFoods";
import type {
  AppLanguage,
  BrandingConfig,
  FoodItem,
  KurdishDialect,
  ProjectLinkItem,
  SocialLinkItem,
} from "../types/kurdFit";
import { LandingSections } from "./LandingSections";
import { CloudeeAvatar } from "./CloudeeAvatar";
import { BrandWordmark, DEFAULT_BRANDING } from "./KurdistanFlag";

const HERO_PLATES = [
  {
    id: "kebab-steak",
    src: ASSETS.heroKetoPlatter,
    netCarbs: "3.5g",
    nameKu: "کەباب و ستێکی کیتۆ",
    nameAr: "كباب وستيك كيتو",
    nameEn: "Kebab & Ribeye Keto",
    tagKu: "کیتۆی پاک",
    tagAr: "كيتو صافي",
    tagEn: "PURE KETO",
    altKu: "سینی کەباب و ستێکی کیتۆی شاهانە",
    altEn: "Royal Kurdish keto mixed grill platter",
  },
  {
    id: "dolma-chops",
    src: ASSETS.kurdishDolmaPlate,
    netCarbs: "2.8g",
    nameKu: "دۆڵمەی کیتۆ و بڕاشتی بەرخ",
    nameAr: "دولمة كيتو وريش لحم",
    nameEn: "Keto Dolma & Lamb Chops",
    tagKu: "خواردنی کوردی",
    tagAr: "طبق كردي",
    tagEn: "KURDISH KETO",
    altKu: "دۆڵمەی کیتۆ بە بڕاشتی بەرخ و ماستی کوردی",
    altEn: "Kurdish keto grape-leaf dolma with grilled lamb chops and labneh",
  },
  {
    id: "tikka-taouk",
    src: ASSETS.kurdishTikkaPlate,
    netCarbs: "3.2g",
    nameKu: "تیکای بەرخ و شیش تاووک",
    nameAr: "تكة لحم وشيش طاووق",
    nameEn: "Lamb Tikka & Shish Taouk",
    tagKu: "پڕۆتینی بەرز",
    tagAr: "غني بالبروتين",
    tagEn: "HIGH PROTEIN",
    altKu: "سینی تیکای بەرخ و شیش تاووکی کوردی بە پەنیری حەلووم",
    altEn: "Kurdish lamb tikka and chicken shish taouk platter with grilled halloumi",
  },
] as const;

interface LandingPageProps {
  language: AppLanguage;
  dialect: KurdishDialect;
  branding?: BrandingConfig;
  isAuthenticated?: boolean;
  onToggleLanguage: () => void;
  onEnterApp: (initialTab?: "dashboard" | "ai" | "foods" | "goggins" | "vip") => void;
  onQuickAddFood: (food: FoodItem) => void;
  onOpenAccessibility: () => void;
  onOpenOnboarding: () => void;
  loggedMealsCount: number;
  totalCalories: number;
  totalProteinG: number;
  totalFatG: number;
  totalNetCarbsG: number;
  calorieGoal: number;
  netCarbLimit: number;
  waterMl: number;
  waterGoalMl: number;
  ketoneMmol: number;
  onAddWater: () => void;
  socialLinks?: SocialLinkItem[];
  projects?: ProjectLinkItem[];
}

export function LandingPage({
  language,
  dialect,
  branding = DEFAULT_BRANDING,
  isAuthenticated = false,
  onToggleLanguage,
  onEnterApp,
  onQuickAddFood,
  onOpenAccessibility,
  onOpenOnboarding,
  loggedMealsCount,
  totalCalories,
  totalProteinG,
  totalFatG,
  totalNetCarbsG,
  calorieGoal,
  netCarbLimit,
  waterMl,
  waterGoalMl,
  ketoneMmol,
  onAddWater,
  socialLinks = [],
  projects = [],
}: LandingPageProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const isRtl = isKu || isAr;
  const heroRef = useRef<HTMLDivElement>(null);
  const phonesRef = useRef<HTMLDivElement>(null);

  // Strict visitor lockdown: unauthenticated clicks redirect cleanly to sign-in
  const guardedQuickAdd = (food: FoodItem) => {
    if (!isAuthenticated) {
      onEnterApp("dashboard");
      return;
    }
    onQuickAddFood(food);
  };
  const guardedWater = () => {
    if (!isAuthenticated) {
      onEnterApp("dashboard");
      return;
    }
    onAddWater();
  };
  const guardedOnboarding = () => {
    if (!isAuthenticated) {
      onEnterApp("dashboard");
      return;
    }
    onOpenOnboarding();
  };

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const plateRotate = useTransform(heroScroll, [0, 1], [0, 26]);
  const plateY = useTransform(heroScroll, [0, 1], [0, 40]);
  const badgeY = useTransform(heroScroll, [0, 1], [0, -30]);

  const [activePlateIdx, setActivePlateIdx] = useState(0);
  const [manualOverrideUntil, setManualOverrideUntil] = useState(0);

  // Scroll smoothly swaps the hero food plate across all 3 Kurdish keto dishes
  useMotionValueEvent(heroScroll, "change", (latest) => {
    if (Date.now() < manualOverrideUntil) return;
    const nextIdx = latest < 0.22 ? 0 : latest < 0.52 ? 1 : 2;
    setActivePlateIdx((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  // Gentle auto-cycle when idle at the top so visitors see all Kurdish keto plates immediately
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Date.now() < manualOverrideUntil) return;
      if (heroScroll.get() > 0.16) return;
      setActivePlateIdx((prev) => (prev + 1) % HERO_PLATES.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [heroScroll, manualOverrideUntil]);

  const currentPlate = HERO_PLATES[activePlateIdx];

  const { scrollYProgress: phoneScroll } = useScroll({
    target: phonesRef,
    offset: ["start end", "end start"],
  });
  const phoneLeftY = useTransform(phoneScroll, [0, 1], [28, -22]);
  const phoneMidY = useTransform(phoneScroll, [0, 1], [48, -32]);
  const phoneRightY = useTransform(phoneScroll, [0, 1], [20, -18]);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const marqueeLoop = [...MARQUEE_FOODS, ...MARQUEE_FOODS];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0B0D0C] overflow-x-clip">
      {/* Zone 1-2-3 Sticky Minimal Liquid Glass Top Bar */}
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/75 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
          {/* Zone 1: Kurdistan Flag + Admin-editable text-only wordmark */}
          <a href="#top" className="shrink-0">
            <BrandWordmark branding={branding} language={language} size="md" />
          </a>

          {/* Zone 2: Compact single-line nav links */}
          <nav
            aria-label={isKu ? "پێڕستی سەرەکی" : "Primary navigation"}
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#0B0D0C]/70"
          >
            <a
              href="#features"
              className="hover:text-[#0B0D0C] transition-colors whitespace-nowrap shrink-0"
            >
              {isKu ? "تایبەتمەندییەکان" : "Features"}
            </a>
            <a
              href="#macros"
              className="hover:text-[#0B0D0C] transition-colors whitespace-nowrap shrink-0"
            >
              {isKu ? "ماکرۆ" : "Macros"}
            </a>
            <a
              href="#titan"
              className="hover:text-[#0B0D0C] transition-colors whitespace-nowrap shrink-0"
            >
              {isKu ? "تایتنی AI" : "AI Titan"}
            </a>
            <a
              href="#pricing"
              className="hover:text-[#0B0D0C] transition-colors whitespace-nowrap shrink-0"
            >
              {isKu ? "کیتۆ پڕۆ" : "Keto Pro"}
            </a>
          </nav>

          {/* Zone 3: Primary CTA + clean language switch */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label="Change language"
              className="px-3 py-1.5 text-xs font-semibold text-[#0B0D0C]/75 hover:text-[#0B0D0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isKu ? "AR / EN" : isAr ? "EN" : "کوردی"}
            </button>
            <button
              type="button"
              onClick={() => onEnterApp("dashboard")}
              className="liquid-glass-lime rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0B0D0C] hover:scale-[1.03] active:scale-[0.98] transition-transform whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated
                ? isKu ? "چوونە ناو ئەپ" : isAr ? "دخول التطبيق" : "Enter App"
                : isKu ? "چوونە ژوورەوە" : isAr ? "تسجيل الدخول" : "Sign In"}
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section
        id="top"
        ref={heroRef}
        className="relative mx-auto max-w-7xl px-5 pt-8 pb-10 sm:px-8 lg:pt-12 lg:pb-14"
      >
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Copy & Actions */}
          <div className="lg:col-span-6 space-y-6">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="text-sm font-semibold text-[#0B0D0C]/65 tracking-tight"
            >
              {isKu
                ? dialect === "badini"
                  ? "جیم · ڕێجیمی کیتۆ · ڕۆژووی ١٦:٨"
                  : "جیم · ڕێجیمی کیتۆ · ڕۆژووی ١٦:٨"
                : "Gym strength · Ketogenic macros · 16:8 fasting"}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="font-display-kf text-[clamp(2.55rem,5.2vw,4.7rem)] font-extrabold rtl:leading-[1.24] ltr:leading-[1.04] tracking-tight text-[#0B0D0C] [text-wrap:balance]"
            >
              {isKu ? (
                <>
                  جەستەیەکی کیتۆ،{" "}
                  <span className="inline-block text-[#389E0D]">عەقڵێکی پۆڵایین.</span>
                </>
              ) : isAr ? (
                <>
                  جسم كيتو،{" "}
                  <span className="inline-block text-[#389E0D]">عقل من فولاذ.</span>
                </>
              ) : (
                <>
                  A Keto Body,{" "}
                  <span className="inline-block text-[#389E0D]">An Iron Mind.</span>
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="max-w-xl text-base sm:text-lg leading-relaxed text-[#0B0D0C]/70"
            >
              {isKu
                ? "بە وردیی شاهانە شوێنی ماکرۆ، کاربی سافی، کەباب و خواردنی کوردی، ڕۆژووی پچڕپچڕ، و ڕاهێنەری AIی تایتنی 4K پێکسڵ بکەوە — هەموو لە ناو دیزاینی لکوید گڵاسدا."
                : "Track macros, net carbs, Kurdish grill platters, intermittent fasting, and lift stronger with an intimidating 4K pixel-art AI Titan coach inside a crisp Liquid Glass interface."}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <button
                type="button"
                onClick={() => onEnterApp("dashboard")}
                className="liquid-glass-lime inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm sm:text-base font-bold text-[#0B0D0C] hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
              >
                <span>{isKu ? "دەستپێکردن بە خۆڕایی" : "Start Kurd Fit Free"}</span>
                <ArrowIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={guardedOnboarding}
                className="liquid-glass inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm sm:text-base font-semibold text-[#0B0D0C] hover:bg-[#F4F6F4] transition-colors cursor-pointer"
              >
                <Dumbbell className="h-4 w-4" />
                <span>{isKu ? "هەژمارکەری کیتۆ" : isAr ? "حاسبة الكيتو" : "Keto Calculator"}</span>
              </button>
            </motion.div>

            {/* Store badges & Rating + Accessibility trigger */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.22 }}
              className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-3 border-t border-black/[0.06]"
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0B0D0C] tabular-nums">
                <div className="flex items-center text-[#389E0D]" aria-hidden="true">
                  <Star className="h-4 w-4 fill-current" />
                  <Star className="h-4 w-4 fill-current" />
                  <Star className="h-4 w-4 fill-current" />
                  <Star className="h-4 w-4 fill-current" />
                  <Star className="h-4 w-4 fill-current" />
                </div>
                <span>4.9</span>
                <span className="text-[#0B0D0C]/45 font-normal">·</span>
                <span className="text-[#0B0D0C]/65 font-medium">
                  {isKu ? "App Store & Google Play" : "App Store & Google Play"}
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenAccessibility}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B0D0C]/65 hover:text-[#0B0D0C] transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{isKu ? "قەبارەی نووسین" : "Accessibility"}</span>
              </button>
            </motion.div>

            {/* Live logged count indicator (only after quick-add or seed) */}
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#0B0D0C]/70 tabular-nums">
              <span className="font-semibold text-[#0B0D0C]">
                {isKu ? "تۆماری ئەمڕۆ:" : "Today logged:"}{" "}
                <bdi dir="ltr">{totalCalories} kcal</bdi>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isKu ? "کاربی سافی:" : "Net carbs:"}{" "}
                <bdi dir="ltr">{totalNetCarbsG}g</bdi>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isKu ? `${loggedMealsCount} ژەم` : `${loggedMealsCount} meals`}
              </span>
            </div>
          </div>

          {/* Focal Hero Visual: Scroll-Driven Kurdish Keto Platter + Floating Circular Lime Badge + Titan Sneak Card */}
          <div className="relative lg:col-span-6 flex flex-col items-center justify-center">
            <motion.div
              style={{ rotate: plateRotate, y: plateY }}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-[490px] aspect-square rounded-full p-2 bg-white shadow-[0_40px_90px_-30px_rgba(11,13,12,0.28)] overflow-hidden"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.img
                  key={currentPlate.id}
                  src={currentPlate.src}
                  alt={isKu ? currentPlate.altKu : currentPlate.altEn}
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0, scale: 1.07, rotate: -10 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.95, rotate: 10 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)] rounded-full object-cover"
                />
              </AnimatePresence>
            </motion.div>

            {/* Dish label & quick-select dots */}
            <div className="mt-4 z-10 flex items-center gap-3 rounded-full bg-white/85 backdrop-blur-xl px-4 py-1.5 border border-black/[0.06] shadow-sm">
              <span className="text-xs font-extrabold text-[#0B0D0C] whitespace-nowrap">
                {isKu ? currentPlate.nameKu : isAr ? currentPlate.nameAr : currentPlate.nameEn}
              </span>
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Kurdish keto dishes">
                {HERO_PLATES.map((plate, idx) => (
                  <button
                    key={plate.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activePlateIdx}
                    aria-label={isKu ? plate.nameKu : plate.nameEn}
                    onClick={() => {
                      setActivePlateIdx(idx);
                      setManualOverrideUntil(Date.now() + 8000);
                    }}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activePlateIdx
                        ? "w-6 bg-[#389E0D]"
                        : "w-2 bg-black/20 hover:bg-black/40"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Floating circular lime green badge */}
            <motion.div
              style={{ y: badgeY }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.25 }}
              className={`liquid-glass-lime absolute top-4 ${isRtl ? "left-2 sm:left-6" : "right-2 sm:right-6"} flex h-28 w-28 sm:h-32 sm:w-32 flex-col items-center justify-center rounded-full text-center text-[#0B0D0C] select-none`}
            >
              <span className="font-mono text-[11px] font-bold tracking-wider uppercase">
                {isKu ? "کاربی سافی" : isAr ? "كارب صافي" : "NET CARBS"}
              </span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={currentPlate.netCarbs}
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.9 }}
                  transition={{ duration: 0.28 }}
                  className="font-display-kf text-3xl sm:text-4xl font-extrabold leading-none tabular-nums"
                  dir="ltr"
                >
                  {currentPlate.netCarbs}
                </motion.span>
              </AnimatePresence>
              <span className="text-[11px] font-bold mt-0.5">
                {isKu ? currentPlate.tagKu : isAr ? currentPlate.tagAr : currentPlate.tagEn}
              </span>
            </motion.div>

            {/* Floating Obsidian Liquid Glass Cloudee AI Card */}
            <motion.button
              type="button"
              onClick={() => onEnterApp("ai")}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className={`liquid-glass-dark titan-aura-frame absolute -bottom-4 ${isRtl ? "right-2 sm:right-4" : "left-2 sm:left-4"} flex items-center gap-3.5 rounded-3xl p-2.5 pe-5 text-start text-white hover:scale-[1.03] transition-transform cursor-pointer`}
            >
              <CloudeeAvatar mood="happy" size={56} interactive={false} />
              <div>
                <p className="text-xs font-bold text-[#6CE52B]">
                  {isKu ? "دکتۆر · یارمەتیدەری AI" : "Doctor · Smart AI"}
                </p>
                <p className="text-sm font-bold text-white whitespace-nowrap">
                  {isKu ? "قسە لەگەڵ دکتۆر بکە" : "Talk to Doctor"}
                </p>
              </div>
            </motion.button>
          </div>
        </div>
      </section>

      {/* FULL-BLEED LIME GREEN HORIZONTAL FOOD MARQUEE */}
      <section
        aria-label={isKu ? "خواردنە کیتۆکان" : "Keto food quick-add marquee"}
        className="relative mt-10 w-full bg-[#6CE52B] py-10 sm:py-12 overflow-hidden"
      >
        <div className="mx-auto mb-6 flex max-w-7xl flex-wrap items-end justify-between gap-4 px-5 sm:px-8">
          <div>
            <p className="text-xs font-bold text-[#0B0D0C]/70">
              {isKu ? "زیادکردنی خێرا بە یەک کلیک" : "One-tap quick add"}
            </p>
            <h2 className="font-display-kf text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B0D0C]">
              {isKu ? "خواردنە کیتۆی کوردستان و جیم" : "Kurdish grill plates, ready for ketosis"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onEnterApp("foods")}
            className="rounded-full bg-[#0B0D0C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#1E2220] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isKu ? "هەموو بنکەی خۆراک" : "Full food database"}
          </button>
        </div>

        <div className="kf-marquee-wrap w-full overflow-hidden" dir="ltr">
          <div className="kf-marquee-track gap-5 px-4">
            {marqueeLoop.map((food, idx) => (
              <div
                key={`${food.id}-${idx}`}
                className="flex w-[300px] shrink-0 items-center gap-4 rounded-full bg-white/95 p-3 pr-4 shadow-[0_18px_40px_-20px_rgba(11,13,12,0.28)]"
              >
                <img
                  src={food.imageUrl || ASSETS.heroKetoPlatter}
                  alt={isKu ? food.nameSorani : food.nameEn}
                  referrerPolicy="no-referrer"
                  className="h-20 w-20 shrink-0 rounded-full object-cover ring-2 ring-[#6CE52B]"
                />
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-bold text-[#0B0D0C]">
                    {isKu
                      ? dialect === "badini"
                        ? food.nameBadini
                        : food.nameSorani
                      : food.nameEn}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#0B0D0C]/65 tabular-nums">
                    {food.calories} kcal · {food.netCarbsG}g net
                  </p>
                  <p className="text-[11px] font-medium text-[#389E0D] tabular-nums">
                    {food.proteinG}g P · {food.fatG}g F
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => guardedQuickAdd(food)}
                  aria-label={`${isKu ? "زیادکردنی" : "Add"} ${isKu ? food.nameSorani : food.nameEn}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B0D0C] text-[#6CE52B] hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3-COLUMN FEATURE SHOWCASE WITH SCROLL-LINKED IPHONE MOCKUPS */}
      <section
        id="features"
        ref={phonesRef}
        className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28"
      >
        <div className="mx-auto max-w-3xl text-center space-y-4">
          <h2 className="font-display-kf text-[clamp(2.1rem,4.5vw,3.6rem)] font-extrabold tracking-tight text-[#0B0D0C] [text-wrap:balance]">
            {isKu ? "تۆمارکردن لە چرکەیەکدا." : "Log every meal in seconds."}
          </h2>
          <p className="text-base sm:text-lg text-[#0B0D0C]/68">
            {isKu
              ? "وێنە بگرە، بارکۆد سکان بکە، یان تەنها بیڵێ — تایتنی زیرەک کالۆری و کاربی سافی بۆ ڕۆژانەت هەژمار دەکات."
              : "Snap a plate, scan any barcode, or speak your order. Kurd Fit calculates calories, protein, fat, and net carbs instantly."}
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3 items-stretch">
          {/* Mockup 1: AI Meal Scanner */}
          <motion.div
            style={{ y: phoneLeftY }}
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.55 }}
            className="flex flex-col rounded-[2.2rem] bg-[#F4F6F4] p-6 border border-black/[0.06]"
          >
            <div className="mb-6 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B0D0C] text-[#6CE52B]">
                <Camera className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-semibold text-[#0B0D0C]/50">01</span>
            </div>
            <h3 className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">
              {isKu ? "سکانەری وێنەی خواردن" : "AI Meal Scanner"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#0B0D0C]/68">
              {isKu
                ? "وێنەی قاپی کەباب یان ستێک بگرە و لە ڕێگەی دکتۆری زیرەکەوە هەموو ماکرۆکان بزانە."
                : isAr
                  ? "صوّر طبقك ليقوم دكتور الذكي بتحليل السعرات والماكروز فوراً."
                  : "Point your camera at kebab, steak, or salad bowls to extract exact macros via Doctor Smart Vision."}
            </p>

            {/* Interactive iPhone Frame */}
            <div className="mt-6 flex-1 rounded-[2rem] bg-[#0B0D0C] p-3 text-white shadow-2xl">
              <div className="overflow-hidden rounded-[1.5rem] bg-[#141715] p-3 space-y-3">
                <div className="mx-auto h-4 w-20 rounded-full bg-black" />
                <div className="relative overflow-hidden rounded-2xl aspect-[4/3]">
                  <img
                    src={ASSETS.steakButter}
                    alt={isKu ? "پشکنینی ستێکی کیتۆ" : "Scanning ribeye steak"}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end p-3">
                    <span className="font-mono text-[11px] font-bold text-[#6CE52B]">
                      {isKu ? "کیتۆ پشتڕاستکرایەوە ✓" : "KETO VERIFIED ✓"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-bold">640 kcal</span>
                  <span className="text-[#6CE52B] font-semibold">1.5g net carbs</span>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterApp("ai")}
                  className="w-full rounded-xl bg-[#6CE52B] py-2 text-xs font-bold text-[#0B0D0C] cursor-pointer"
                >
                  {isKu ? "تاقیکردنەوەی سکانەر" : "Open AI Scanner"}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Mockup 2: Barcode Scanner */}
          <motion.div
            style={{ y: phoneMidY }}
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="flex flex-col rounded-[2.2rem] bg-[#0B0D0C] p-6 text-white border border-white/10"
          >
            <div className="mb-6 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6CE52B] text-[#0B0D0C]">
                <ScanBarcode className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-semibold text-white/40">02</span>
            </div>
            <h3 className="font-display-kf text-xl font-extrabold text-white">
              {isKu ? "سکانەری بارکۆد و مارکێت" : "Barcode & Label Guard"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              {isKu
                ? "شەکری شاراوەی ناو سۆس و خواردنەوەکان بناسەرەوە پێش ئەوەی کیتۆسیس تێکبچێت."
                : "Spot hidden sugars in sauces, breads, and supermarket drinks before they break ketosis."}
            </p>

            {/* Interactive iPhone Frame */}
            <div className="mt-6 flex-1 rounded-[2rem] bg-[#161B18] p-3 border border-white/10">
              <div className="rounded-[1.5rem] bg-[#0B0D0C] p-4 space-y-4">
                <div className="mx-auto h-4 w-20 rounded-full bg-white/10" />
                <div className="rounded-2xl border border-[#6CE52B]/40 bg-[#6CE52B]/10 p-4 text-center space-y-2">
                  <ScanBarcode className="mx-auto h-10 w-10 text-[#6CE52B]" />
                  <p className="font-mono text-xs font-bold text-[#6CE52B]">
                    {isKu ? "پەنیری حەلووم · کیتۆ" : "HALLOUMI · KETO"}
                  </p>
                  <p className="text-xs text-white/75 tabular-nums">
                    26g P · 33g F · 2.6g net
                  </p>
                </div>
                <div className="space-y-2 text-xs text-white/80">
                  <div className="flex items-center justify-between">
                    <span>{isKu ? "نانی سەموون" : "Samoon flatbread"}</span>
                    <span className="font-mono text-rose-400">48g carb</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{isKu ? "دۆی خوێدار" : "Salted mint doogh"}</span>
                    <span className="font-mono text-[#6CE52B]">4.0g carb</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onEnterApp("foods")}
                  className="w-full rounded-xl bg-white py-2 text-xs font-bold text-[#0B0D0C] cursor-pointer"
                >
                  {isKu ? "گەڕان لە خۆراکەکان" : "Browse Foods"}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Mockup 3: Voice Macro Log & Titan */}
          <motion.div
            style={{ y: phoneRightY }}
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="flex flex-col rounded-[2.2rem] bg-[#F4F6F4] p-6 border border-black/[0.06]"
          >
            <div className="mb-6 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B0D0C] text-[#6CE52B]">
                <Mic className="h-5 w-5" />
              </div>
              <span className="font-mono text-xs font-semibold text-[#0B0D0C]/50">03</span>
            </div>
            <h3 className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">
              {isKu ? "تۆماری دەنگی و فەرمانی AI" : "Voice & Confirmation Log"}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#0B0D0C]/68">
              {isKu
                ? "بڵێ «٢ شیش کەبابم خوارد»، تایتن کارتی پشتڕاستکردنەوەی ١-کلیکت پێ دەدات."
                : "Say what you ate; the Titan AI proposes a clean 1-click confirmation card before saving."}
            </p>

            {/* Interactive iPhone Frame */}
            <div className="mt-6 flex-1 rounded-[2rem] bg-[#0B0D0C] p-3 text-white shadow-2xl">
              <div className="rounded-[1.5rem] bg-[#141715] p-4 space-y-3">
                <div className="mx-auto h-4 w-20 rounded-full bg-black" />
                <div className="rounded-2xl bg-white/10 p-3 text-xs leading-relaxed">
                  {isKu
                    ? "«٢ شیش کەبابی بەرخ و پەرداخێک دۆم خوارد»"
                    : "“I ate 2 lamb kebab skewers and salted doogh.”"}
                </div>
                <div className="rounded-2xl border border-[#6CE52B]/40 bg-[#6CE52B]/15 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#6CE52B]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>{isKu ? "پشتڕاستکردنەوە" : "Confirm log"}</span>
                  </div>
                  <p className="text-xs text-white/90 tabular-nums">
                    605 kcal · 41g P · 46g F · 5.8g net
                  </p>
                  <button
                    type="button"
                    onClick={() => guardedQuickAdd(MARQUEE_FOODS[0])}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6CE52B] py-2 text-xs font-bold text-[#0B0D0C] cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{isKu ? "تۆماری بکە" : "Log Now"}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-white/60">
                  <Flame className="h-3.5 w-3.5 text-[#6CE52B]" />
                  <span>{isKu ? "تایتن چاودێریت دەکات" : "Titan approval-gated"}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <LandingSections
        language={language}
        onEnterApp={onEnterApp}
        onAddWater={guardedWater}
        totalCalories={totalCalories}
        totalProteinG={totalProteinG}
        totalFatG={totalFatG}
        totalNetCarbsG={totalNetCarbsG}
        calorieGoal={calorieGoal}
        netCarbLimit={netCarbLimit}
        waterMl={waterMl}
        waterGoalMl={waterGoalMl}
        ketoneMmol={ketoneMmol}
        socialLinks={socialLinks}
        projects={projects}
      />
    </div>
  );
}
