import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  ChefHat,
  Crown,
  Dumbbell,
  FlaskConical,
  HeartPulse,
  Ruler,
  ScanBarcode,
  ShieldCheck,
} from "lucide-react";
import {
  buildBloodworkReport,
  calculateElectrolytes,
  calculateHrvReadiness,
  calculateOneRepMaxPlan,
  estimateBiologicalAge,
  matchFridgeLeftoversToKeto,
  scanLabelForHiddenTraps,
} from "../utils/elitePerformance";
import type { AppLanguage, TierMode, UserProfile } from "../types/kurdFit";

interface KetoGymBioLabViewProps {
  language: AppLanguage;
  tier: TierMode;
  profile: UserProfile;
  onCompleteItem?: (xp: number, label: string) => void;
}

type BioTab = "keto_lab" | "strength" | "kitchen" | "recovery" | "body" | "vip";

interface BioModule {
  id: string;
  titleKu: string;
  titleAr: string;
  titleEn: string;
  descKu: string;
  descEn: string;
}

const BIO_MODULES: Record<BioTab, BioModule[]> = {
  keto_lab: [
    { id: "kl_blood", titleKu: "شیکردنەوەی پشکنینی خوێن بە AI (LDL/HDL/TG/Insulin)", titleAr: "تحليل فحوصات الدم", titleEn: "AI Lab & Bloodwork Decoder", descKu: "خوێندنەوەی کۆلیسترۆڵ، ئینسۆلین، تێستۆستیرۆن و فێریتین.", descEn: "Keto-aware review of lipids, insulin & hormones." },
    { id: "kl_keto_flu", titleKu: "پێشبینیکەری کیتۆ فلو و چارەسەر", titleAr: "الوقاية من أنفلونزا الكيتو", titleEn: "Keto Flu Predictor & Pre-Protocol", descKu: "پڕۆتۆکۆلی خوێ و مەگنیسیۆم پێش سەرئێشە.", descEn: "Early sodium/Mg protocol before headaches strike." },
    { id: "kl_anticat", titleKu: "چاودێریی پاراستنی ماسولکە لە کیتۆدا", titleAr: "حماية العضلات في الكيتو", titleEn: "Anti-Catabolic Muscle Calculator", descKu: "هاوسەنگیی پرۆتین و چەوری بۆ ڕێگری لە سووتانی ماسولکە.", descEn: "Balances protein & fats during fat loss." },
    { id: "kl_cgm", titleKu: "تاقیکردنەوەی کاردانەوەی خۆراک بە CGM", titleAr: "تتبع حساسات السكر CGM", titleEn: "CGM Food Response Tracker", descKu: "کام خواردن ئینسۆلین و شەکر بەرز دەکاتەوە؟", descEn: "Spot which meals spike glucose most." },
    { id: "kl_fast_gym", titleKu: "ڕێکخستنی پەنجەرەی ڕۆژوو بەپێی کاتی جیم", titleAr: "توقيت الصيام مع الجيم", titleEn: "Fasting-to-Gym Window Optimizer", descKu: "باشترین کاتی خواردن پێش و دوای مەشق.", descEn: "Optimal pre/post-lift fat & protein timing." },
    { id: "kl_autophagy", titleKu: "پشکنەری ئۆتۆفاژی و ڕۆژی Refeed", titleAr: "فحص الأوتوفاجي وRefeed", titleEn: "Autophagy & Refeed Advisor", descKu: "Clean/Dirty Keto و کاتی چاکبوونەوە.", descEn: "Guides clean keto refeed intervals." },
    { id: "kl_electro", titleKu: "حیسابکەری ئێلێکترۆلایتی جیم", titleAr: "أملاح التمرين في الجيم", titleEn: "Gym Electrolyte Calculator", descKu: "بەپێی پلەی گەرمای هۆڵ و کاتی مەشق.", descEn: "Na / K / Mg grams by hall heat & duration." },
    { id: "kl_seed_oil", titleKu: "پشکنەری ڕۆنی ڕووەکی و شەکری شاراوە", titleAr: "فحص الزيوت والسكر الخفي", titleEn: "Hidden Seed Oil & Sugar Scanner", descKu: "سکانکردنی پێکهاتەکانی سەر لیبڵی خواردن.", descEn: "Flags canola, maltodextrin & hidden sugars." },
    { id: "kl_travel", titleKu: "پڕۆتۆکۆلی گەشت و ڕێستۆرانت", titleAr: "بروتوكول السفر والمطاعم", titleEn: "Travel & Restaurant Keto Protocol", descKu: "هەڵبژاردنی گونجاوترین خواردنی مینیۆ.", descEn: "Quick menu choices anywhere you travel." },
  ],
  strength: [
    { id: "st_barbell", titleKu: "شیکردنەوەی ڤیدیۆیی جوڵە (Barbell Biomechanics)", titleAr: "تحليل ميكانيكا الرفع", titleEn: "Barbell & Form Biomechanics", descKu: "سکوات، دێدلیفت، بێنچ پرێس — گۆشەی پشت و سەلامەتی.", descEn: "Report on back angle, speed & injury risk." },
    { id: "st_vbt", titleKu: "پێوانی خێرایی بار (CNS Fatigue)", titleAr: "قياس إجهاد الجهاز العصبي", titleEn: "Velocity-Based Training Estimates", descKu: "خەمڵاندنی ماندووبوونی دەماری لە سێتەکانی کۆتایی.", descEn: "Detects central nervous system fatigue." },
    { id: "st_auto_adj", titleKu: "گۆڕینی خۆکاری بەرنامە بە وزەی ڕۆژ", titleAr: "تعديل التمرين حسب الطاقة", titleEn: "Energy-Adjusted Gym Session", descKu: "کەمبوونەوەی خەو = کەمکردنەوەی زیرەکانەی سێت.", descEn: "Auto-tunes sets/load from sleep & ketosis." },
    { id: "st_1rm", titleKu: "پێشبینیکەری 1RM و پلانی ١٢ هەفتە", titleAr: "حاسبة 1RM وخطة 12 أسبوعاً", titleEn: "1RM Predictor & 12-Week Plan", descKu: "Progressive Overload بە هەفتەی پشوو.", descEn: "Epley 1RM with smart deload weeks." },
    { id: "st_ratio", titleKu: "بەراوردی کێش لەگەڵ هێز (Strength Ratio)", titleAr: "نسبة القوة إلى الوزن", titleEn: "Strength-to-Weight Ratio", descKu: "پێوانی گەشەی ڕاستەقینەی هێزت.", descEn: "Tracks true relative strength progress." },
    { id: "st_hr_rest", titleKu: "تایمەری پشووی زیرەک بەپێی لێدانی دڵ", titleAr: "مؤقت راحة ذكي بالنبض", titleEn: "Heart-Rate Smart Rest Timer", descKu: "سێتی نوێ کاتێک لێدانی دڵ ئارام دەبێت.", descEn: "Wait until HR recovers before the next set." },
    { id: "st_swap", titleKu: "جێگرەوەی خێرای ئامێری گیراو", titleAr: "بدائل الأجهزة المشغولة", titleEn: "Occupied Machine Swap Finder", descKu: "هاوسەنگیی ماسولکە بە یەک کلیک.", descEn: "Instant equivalent lifts when machines are taken." },
    { id: "st_imbalance", titleKu: "نەخشەی هاوسەنگیی ماسولکە (چەپ vs ڕاست)", titleAr: "خريطة عدم التوازن العضلي", titleEn: "Muscle Imbalance Map", descKu: "دۆزینەوەی جیاوازیی هێزی نێوان دوو لا.", descEn: "Log left vs right rep/weight discrepancies." },
    { id: "st_warmup", titleKu: "گەرمکردنی تایبەت بە کیتۆ", titleAr: "إحماء خاص بالكيتو", titleEn: "Keto-Specific Warm-up Protocol", descKu: "کەمکردنەوەی گرژبوونی ماسولکە پێش بار.", descEn: "Joint prep & circulation for low-carb lifters." },
    { id: "st_injury", titleKu: "لۆگی پێکان و Stabilizer", titleAr: "سجل الوقاية من الإصابات", titleEn: "Injury Prevention Protocol", descKu: "پێشنیاری Mobility بۆ ئەژنۆ و شان.", descEn: "Knee & shoulder stabilizer routines." },
  ],
  kitchen: [
    { id: "kn_3d", titleKu: "سکانەری 3Dی قاپ و خواردن", titleAr: "ماسح الطبق 3D", titleEn: "3D Plate & Macro Vision", descKu: "هەژمارکردنی چەوری، پرۆتین و نێت-کارب.", descEn: "Instant portion & net-carb analysis." },
    { id: "kn_prep", titleKu: "ڕێچکەی خواردنی هەفتانە (Adaptive Meal Prep)", titleAr: "تجهيز وجبات أسبوعي", titleEn: "Adaptive Weekly Meal Prep", descKu: "بەپێی بودجە و کاتی ئامادەکردن.", descEn: "Fits budget, cook time & taste." },
    { id: "kn_grocery", titleKu: "لیستی بازاڕکردنی دابەشکراو", titleAr: "قائمة تسوق مقسمة", titleEn: "Categorized Live Grocery List", descKu: "بەشی گۆشت، سەوزە، چەوری و پێداویستیی هۆڵ.", descEn: "Grouped by meat, veg, fats & gym items." },
    { id: "kn_leftovers", titleKu: "پاشماوەی سەلاجە بۆ ژەمی کیتۆ", titleAr: "تحويل بقايا الثلاجة لكيتو", titleEn: "Fridge Leftover Keto Matcher", descKu: "خێراترین ژەم لەوەی لە ماڵەوە هەتە.", descEn: "Matches fridge ingredients into fast keto meals." },
    { id: "kn_cost", titleKu: "حیسابکەری تێچووی ژەمەکان", titleAr: "حاسبة تكلفة الوجبات", titleEn: "Meal Cost & Monthly Budget", descKu: "زانینی تێچووی مانگانەی کیتۆ.", descEn: "Estimates per-meal & monthly spend." },
    { id: "kn_split", titleKu: "جیاوازی ژەمی ڕۆژی جیم و پشوو", titleAr: "توزيع أيام الجيم والراحة", titleEn: "Training vs Rest Day Split", descKu: "پرۆتینی زیادە دوای مەشقی قورس.", descEn: "Higher protein on heavy lift days." },
    { id: "kn_sauce", titleKu: "پشکنەری سۆس و بەهارات", titleAr: "فحص الصلصات والبهارات", titleEn: "Hidden Sauce & Spice Checker", descKu: "دوورکەوتنەوە لەو سۆسانەی کیتۆ دەشکێنن.", descEn: "Spots sugary sauces before they stall ketosis." },
    { id: "kn_supp", titleKu: "تۆمارکردنی تەواوکەرە خۆراکییەکان", titleAr: "متتبع المكملات الغذائية", titleEn: "Supplement Stack Tracker", descKu: "کڕیاتین، کۆلاجین، مەگنیسیۆم، ڤیتامین D.", descEn: "Daily timing & absorption checklist." },
    { id: "kn_hp", titleKu: "گۆڕینی خێرا: کیتۆ vs های-پرۆتین", titleAr: "كيتو مقابل عالي البروتين", titleEn: "Keto vs High-Protein Switch", descKu: "بەپێی ئامانجی چەوری سووتاندن یان ماسولکە.", descEn: "Flip macro ratios between cut & build." },
    { id: "kn_bpc", titleKu: "ڕێبەری ئاو و قاوەی Bulletproof", titleAr: "دليل الماء والقهوة", titleEn: "Bulletproof Coffee & Caffeine Cutoff", descKu: "پاراستنی خەو و کۆرتیزۆل.", descEn: "Smart caffeine cutoff timing for deep sleep." },
  ],
  recovery: [
    { id: "rc_hub", titleKu: "داشبۆردی یەکگرتووی ئامێرەکان", titleAr: "لوحة الساعات الموحدة", titleEn: "Unified Wearables Hub", descKu: "Apple Watch, Garmin, Oura & Whoop.", descEn: "Central HRV, RHR & sleep dashboard." },
    { id: "rc_ready", titleKu: "پێوەری ئامادەیی ڕۆژانە (Readiness)", titleAr: "مؤشر الجاهزية اليومي", titleEn: "Daily Readiness Score", descKu: "بڕیاری PR یان Deload.", descEn: "Instant training intensity signal." },
    { id: "rc_sleep", titleKu: "قۆناغەکانی خەو و چەوری درەنگانی شەو", titleAr: "مراحل النوم والكيتو", titleEn: "Sleep & Late-Fat Correlation", descKu: "هۆکاری بەئاگاهاتنەوەی شەوانە بدۆزەرەوە.", descEn: "Avoid heavy late meals hurting REM." },
    { id: "rc_sauna", titleKu: "پڕۆتۆکۆلی سەونا و ئاوی سارد", titleAr: "الساونا والماء البارد", titleEn: "Sauna & Cold Plunge Lab", descKu: "کات و پلەی گەرمای زانستی.", descEn: "Optimal recovery exposure protocols." },
    { id: "rc_over", titleKu: "پێشبینیکەری Overtraining", titleAr: "تحذير الإجهاد الزائد", titleEn: "Overtraining Predictor", descKu: "ئاگاداری دابەزینی ئەدای چەند ڕۆژی ڕیزبەند.", descEn: "Flags cumulative performance drops." },
    { id: "rc_joint", titleKu: "تۆماری دۆخی جومگە و پشت", titleAr: "خريطة المفاصل والظهر", titleEn: "Joint & Back Pain Map", descKu: "ڕێگری لە پێکانی درێژخایەن.", descEn: "Daily mobility & pain logs." },
    { id: "rc_cort", titleKu: "هەناسەدانی کەمکردنەوەی کۆرتیزۆل", titleAr: "تنفس خفض الكورتيزول", titleEn: "Post-Lift Cortisol Reset", descKu: "سێشنی کورتی دوای جیم.", descEn: "Down-regulate fast after heavy training." },
    { id: "rc_bioage", titleKu: "پێوانەی تەمەنی زیندەیی", titleAr: "اتجاه العمر البيولوجي", titleEn: "Biological Age Trend", descKu: "چاودێری گۆڕانکاری درێژخایەن.", descEn: "Track long-term longevity progress." },
    { id: "rc_light", titleKu: "ڕووناکیی ڕۆژ و دوورکەوتن لە شاشە", titleAr: "ضوء الصباح والشاشات", titleEn: "Circadian Light & Screen Cutoff", descKu: "بۆ پاراستنی هۆرمۆنی گەشە و خەو.", descEn: "Protect GH & melatonin naturally." },
    { id: "rc_deload", titleKu: "هەفتەی پشووی زیرەک (Auto-Deload)", titleAr: "أسبوع الاستشفاء التلقائي", titleEn: "Auto-Deload Week Trigger", descKu: "کەمکردنەوەی قورسایی کاتێک جەستە ماندووە.", descEn: "Auto-schedules lighter volume when fatigued." },
  ],
  body: [
    { id: "bd_recomp", titleKu: "شیکاریی پێش و پاش (AI Body Recomp)", titleAr: "مقارنة صور الجسم", titleEn: "AI Body Recomp Compare", descKu: "بەراوردکردنی وێنەی پێش و پاش بە ڕێکی.", descEn: "Consistent lighting side-by-side preview." },
    { id: "bd_tape", titleKu: "قەبارەی ئەندامەکان (کەمەر، سنگ، باسک، ڕان)", titleAr: "قياسات الجسم بالمتر", titleEn: "Tape Measurements Tracker", descKu: "هێڵکاریی گۆڕانکاری مانگانە.", descEn: "Waist, chest, arm & thigh tracking." },
    { id: "bd_pdf", titleKu: "ڕاپۆرتی مانگانەی گۆڕانکاری", titleAr: "تقرير التقدم الشهري", titleEn: "Monthly Progress Report", descKu: "کێش، کیتۆن و ڕیکۆردەکانی جیم لەیەک ڕاپۆرت.", descEn: "Summary of weight, ketones & lifts." },
    { id: "bd_water", titleKu: "حیسابکەری کێشی ئاو بەرامبەر چەوری", titleAr: "وزن الماء مقابل الدهون", titleEn: "Water Weight vs Real Fat Loss", descKu: "جیاکردنەوەی هەفتەی یەکەمی کیتۆ.", descEn: "Separates glycogen water drop from fat." },
    { id: "bd_hydro", titleKu: "تاقیکردنەوەی ئاستی هایدرەیشن", titleAr: "فحص الترطيب الصباحي", titleEn: "Morning Hydration Check", descKu: "بەراوردی ئاو و خوێ لەگەڵ کێشی بەیانی.", descEn: "Pairs electrolytes with morning scale." },
    { id: "bd_pr", titleKu: "ئەرشیفی PRs (ڕیکۆردە کەسییەکان)", titleAr: "أرشيف الأرقام القياسية", titleEn: "PR Number & Video Archive", descKu: "هەموو ڕیکۆردەکانی هۆڵ لە یەک لیست.", descEn: "Lifetime log of your strongest lifts." },
    { id: "bd_audit", titleKu: "بەڵگەی پابەندبوون (Consistency Audit)", titleAr: "تدقيق الالتزام", titleEn: "Consistency Audit %", descKu: "ڕێژەی ڕاستەقینەی جێبەجێکردنی ژەم و جیم.", descEn: "Real execution percentage over time." },
    { id: "bd_eta", titleKu: "نەخشەی خێرایی دابەزاندنی چەوری", titleAr: "معدل خسارة الدهون", titleEn: "Fat-Loss Velocity ETA", descKu: "خەمڵاندنی کاتی گەیشتن بە ئامانج.", descEn: "Projected date to hit target body fat." },
    { id: "bd_bulkcut", titleKu: "گونجاندنی ماکرۆ لە Bulk/Cut", titleAr: "تعديل الماكرو كل أسبوعين", titleEn: "Bi-Weekly Bulk/Cut Adjust", descKu: "گۆڕینی کالۆری هەر ٢ هەفتە جارێک.", descEn: "Adaptive calorie shifts every 14 days." },
    { id: "bd_restart", titleKu: "دۆخی گەڕانەوە (7-Day Restart Protocol)", titleAr: "بروتوكول العودة 7 أيام", titleEn: "7-Day Restart Protocol", descKu: "دوای سەفەر یان نەخۆشی بێ فشار بگەڕێوە.", descEn: "Stress-free rebound plan after breaks." },
  ],
  vip: [
    { id: "vv_review", titleKu: "پێداچوونەوەی مانگانەی ڕاهێنەر / پسپۆڕ", titleAr: "مراجعة المدرب الشهرية", titleEn: "Monthly Coach / Specialist Review", descKu: "هەڵسەنگاندنی کیتۆ و ڤیدیۆی جیم.", descEn: "Expert audit of labs & lifting clips." },
    { id: "vv_desk", titleKu: "پرسیار و وەڵامی خێرا (Priority Desk)", titleAr: "مكتب الدعم السريع", titleEn: "Priority Coaching Desk", descKu: "وەڵامدانەوەی خێرا بۆ گۆڕینی ژەم.", descEn: "Direct ticket support for instant swaps." },
    { id: "vv_travel", titleKu: "دەستکاریی بەرنامە بۆ سەفەر", titleAr: "خطة السفر والجيم المصغر", titleEn: "Travel Mini-Gym & Keto Plan", descKu: "پلانی جیمی بچووک لە شاری نوێ.", descEn: "Hotel-gym & local city keto menus." },
    { id: "vv_prelab", titleKu: "ڕێنمایی پێش سەردانی تاقیگە", titleAr: "إرشادات قبل التحليل", titleEn: "Pre-Lab Test Checklist", descKu: "چ لیستێک داوا بکەیت لە تاقیگە.", descEn: "Exact panel to ask your lab for." },
    { id: "vv_chal", titleKu: "چالێنجی داخراوی VIP", titleAr: "تحدي VIP المغلق", titleEn: "Closed VIP Adherence Challenge", descKu: "کێبڕکێی مانگانە لەسەر پابەندبوون.", descEn: "Monthly top-adherence competition." },
    { id: "vv_disc", titleKu: "داشکاندنی براندە هاوبەشەکان", titleAr: "خصومات الشركاء", titleEn: "Partner Brand Discount Codes", descKu: "کۆدی کەرەستە و ئامێری کیتۆن.", descEn: "Exclusive codes for gear & meters." },
    { id: "vv_kit", titleKu: "پاکێجی دیاریی ساڵانە (Member Kit)", titleAr: "هدية العضوية السنوية", titleEn: "Annual Member Kit", descKu: "شەیکەر، دەستبەند یان تیشێرتی تایبەت.", descEn: "Annual welcome kit tracking." },
    { id: "vv_yir", titleKu: "ڕاپۆرتی کۆتایی ساڵ (Year-in-Review)", titleAr: "تقرير نهاية العام", titleEn: "Year-in-Review Summary", descKu: "هەموو ژمارە و گۆڕانکارییەکانی ساڵ.", descEn: "Full 12-month transformation recap." },
  ],
};

const MACHINE_SWAPS: Record<string, string> = {
  "Leg Press": "Bulgarian Split Squat / Hack Squat / Goblet Squat",
  "Lat Pulldown": "Assisted Pull-up / Single-Arm Dumbbell Row",
  "Bench Press": "Dumbbell Floor Press / Weighted Dips / Cable Fly",
  "Leg Extension": "Sissy Squat / Terminal Knee Extension Band",
};

export function KetoGymBioLabView({
  language,
  tier,
  profile,
  onCompleteItem,
}: KetoGymBioLabViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const isDark = tier !== "standard";
  const tr = (ku: string, ar: string, en: string) => (isKu ? ku : isAr ? ar : en);

  const safeKey = `kf_bio_lab_v1_${(profile.email || "guest").toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
  const savedInit = useMemo(() => {
    try {
      const raw = window.localStorage.getItem(safeKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? { doneIds: parsed } : parsed;
    } catch {
      return null;
    }
  }, [safeKey]);

  const [activeTab, setActiveTab] = useState<BioTab>("keto_lab");
  const [doneIds, setDoneIds] = useState<string[]>(() =>
    Array.isArray(savedInit?.doneIds) ? savedInit.doneIds : []
  );

  const toggle = (m: BioModule) => {
    setDoneIds((prev) => {
      const has = prev.includes(m.id);
      if (!has && onCompleteItem) onCompleteItem(20, tr(m.titleKu, m.titleAr, m.titleEn));
      return has ? prev.filter((x) => x !== m.id) : [...prev, m.id];
    });
  };

  // Interactive states — all start honestly blank/zero until the user enters real data
  const [ingredients, setIngredients] = useState("");
  const labelScan = useMemo(
    () => (ingredients.trim().length > 0 ? scanLabelForHiddenTraps(ingredients) : null),
    [ingredients]
  );
  const [ldl, setLdl] = useState<number>(() => Number(savedInit?.ldl) || 0);
  const [hdl, setHdl] = useState<number>(() => Number(savedInit?.hdl) || 0);
  const [tg, setTg] = useState<number>(() => Number(savedInit?.tg) || 0);
  const [ins, setIns] = useState<number>(() => Number(savedInit?.ins) || 0);
  const [testosterone, setTestosterone] = useState<number>(() => Number(savedInit?.testosterone) || 0);
  const hasLabs = ldl > 0 || hdl > 0 || tg > 0 || ins > 0 || testosterone > 0;
  const labReport = useMemo(
    () =>
      hasLabs
        ? buildBloodworkReport({
            ldl,
            hdl,
            triglycerides: tg,
            fastingInsulin: ins,
            testosterone: testosterone > 0 ? testosterone : undefined,
          })
        : [],
    [hasLabs, ldl, hdl, tg, ins, testosterone]
  );

  const [liftKg, setLiftKg] = useState<number>(() => Number(savedInit?.liftKg) || 0);
  const [liftReps, setLiftReps] = useState<number>(() => Number(savedInit?.liftReps) || 0);
  const oneRm = useMemo(
    () =>
      liftKg > 0 && liftReps > 0
        ? calculateOneRepMaxPlan(liftKg, liftReps, profile.weightKg || 80)
        : null,
    [liftKg, liftReps, profile.weightKg]
  );
  const [busyMachine, setBusyMachine] = useState("Bench Press");

  const [fridge, setFridge] = useState("");
  const recipes = useMemo(
    () => (fridge.trim().length > 0 ? matchFridgeLeftoversToKeto(fridge) : []),
    [fridge]
  );
  const [supps, setSupps] = useState<Record<string, boolean>>(() => ({
    Creatine: Boolean(savedInit?.supps?.Creatine),
    Magnesium: Boolean(savedInit?.supps?.Magnesium),
    Collagen: Boolean(savedInit?.supps?.Collagen),
    "Vitamin D3": Boolean(savedInit?.supps?.["Vitamin D3"]),
  }));

  const [hrv, setHrv] = useState<number>(() => Number(savedInit?.hrv) || 0);
  const [sleepH, setSleepH] = useState<number>(() => Number(savedInit?.sleepH) || 0);
  const readiness = useMemo(
    () =>
      hrv > 0 && sleepH > 0
        ? calculateHrvReadiness({ hrvMs: hrv, baselineHrvMs: hrv, restingHr: 60, sleepHours: sleepH, soreness1To10: 3 })
        : null,
    [hrv, sleepH]
  );
  const bioAge = useMemo(
    () =>
      sleepH > 0
        ? estimateBiologicalAge({ chronologicalAge: profile.age || 28, sleepHours: sleepH, restingHr: 60, bodyFatPct: 18, weeklyWorkouts: profile.trainingDaysPerWeek || 0 })
        : null,
    [profile.age, profile.trainingDaysPerWeek, sleepH]
  );
  const gymElec = useMemo(() => calculateElectrolytes({ durationMin: 60, ambientTempC: 24, sweatRate: "moderate", ketoStrict: true }), []);

  const [tape, setTape] = useState<{ waist: number; chest: number; arm: number; thigh: number }>(() => ({
    waist: Number(savedInit?.tape?.waist) || 0,
    chest: Number(savedInit?.tape?.chest) || 0,
    arm: Number(savedInit?.tape?.arm) || 0,
    thigh: Number(savedInit?.tape?.thigh) || 0,
  }));

  useEffect(() => {
    try {
      window.localStorage.setItem(
        safeKey,
        JSON.stringify({
          doneIds,
          ldl,
          hdl,
          tg,
          ins,
          testosterone,
          supps,
          tape,
          hrv,
          sleepH,
          liftKg,
          liftReps,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [safeKey, doneIds, ldl, hdl, tg, ins, testosterone, supps, tape, hrv, sleepH, liftKg, liftReps]);

  const totalModules = Object.values(BIO_MODULES).reduce((s, a) => s + a.length, 0);
  const cardCls = isDark ? "bg-white/6 border-white/12 text-white" : "bg-white border-black/[0.08] text-[#0B0D0C]";
  const inputCls = isDark ? "bg-black/40 border-white/15 text-white" : "bg-[#F4F6F4] border-black/10 text-[#0B0D0C]";

  const tabs: Array<{ id: BioTab; label: string; Icon: typeof FlaskConical }> = [
    { id: "keto_lab", label: tr("کیتۆ & خوێن", "الكيتو والدم", "Keto & Labs"), Icon: FlaskConical },
    { id: "strength", label: tr("هێز & جیم", "القوة والجيم", "Strength"), Icon: Dumbbell },
    { id: "kitchen", label: tr("چێشتخانە", "المطبخ", "Kitchen OS"), Icon: ChefHat },
    { id: "recovery", label: tr("چاکبوونەوە", "الاستشفاء", "Recovery"), Icon: HeartPulse },
    { id: "body", label: tr("پێوانەی جەستە", "القياسات", "Body Proof"), Icon: Ruler },
    { id: "vip", label: tr("VIP Concierge", "كبار الشخصيات", "VIP Desk"), Icon: Crown },
  ];

  return (
    <div className="space-y-4">
      <div className={`rounded-[1.75rem] border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${cardCls}`}>
        <div>
          <p className="font-mono text-[11px] font-bold tracking-wider text-[#389E0D]">
            BIO-OPTIMIZED KETO & GYM · {totalModules} TOOLS
          </p>
          <h2 className="text-xl sm:text-2xl font-black mt-0.5">
            {tr("لابۆراتۆریی کیتۆ، هێز و چاکبوونەوە", "مختبر الكيتو والقوة والاستشفاء", "Keto & Gym Bio-Performance Lab")}
          </h2>
        </div>
        <span dir="ltr" className="self-start sm:self-center rounded-xl bg-[#6CE52B]/18 border border-[#6CE52B]/40 px-3 py-1.5 text-xs font-mono font-black text-[#2E7D0B] dark:text-[#6CE52B]">
          {doneIds.length} / {totalModules}
        </span>
      </div>

      {/* 6 Pillar Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-extrabold border transition cursor-pointer min-w-0 ${
                active
                  ? "bg-[#6CE52B] border-[#6CE52B] text-[#0B0D0C]"
                  : isDark
                    ? "bg-white/5 border-white/10 text-white/75 hover:text-white"
                    : "bg-white border-black/[0.08] text-[#0B0D0C]/75 hover:bg-black/[0.03]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Consoles */}
      {activeTab === "keto_lab" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="text-sm font-black flex items-center gap-2">
              <ScanBarcode className="h-4 w-4 text-[#389E0D]" />
              {tr("پشکنەری ڕۆنی ڕووەکی و شەکری شاراوە", "فاحص الزيوت والسكر الخفي", "Seed Oil & Hidden Sugar Scanner")}
            </h3>
            <textarea
              rows={2}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder={tr("پێکهاتەکانی سەر لیبڵی خواردنەکە لێرە بنووسە...", "اكتب المكونات هنا للفحص...", "Paste product ingredients to scan...")}
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#6CE52B] ${inputCls}`}
            />
            {labelScan ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`font-black px-2.5 py-1 rounded-lg ${labelScan.clean ? "bg-emerald-500/20 text-emerald-500" : "bg-rose-500/20 text-rose-500"}`}>
                  Score {labelScan.score}/100 · {labelScan.clean ? tr("پاکە بۆ کیتۆ", "نظيف للكيتو", "Keto Clean") : tr("خۆت بپارێزە!", "تحذير!", "Trap Detected")}
                </span>
                {labelScan.seedOils.length > 0 && <span className="text-[11px] opacity-80">Oils: {labelScan.seedOils.join(", ")}</span>}
                {labelScan.hiddenSugars.length > 0 && <span className="text-[11px] opacity-80">Sugars: {labelScan.hiddenSugars.join(", ")}</span>}
              </div>
            ) : (
              <p className="text-[11px] opacity-60">{tr("پێکهاتەیەکی ڕاستەقینە بنووسە بۆ پشکنینی خۆکار.", "اكتب مكونات المنتج لفحصها فوراً.", "Enter ingredients to scan for seed oils & hidden sugars.")}</p>
            )}
          </div>

          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="text-sm font-black flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-[#389E0D]" />
              {tr("دیکۆدەری پشکنینی خوێن & ئێلێکترۆلایتی جیم", "قارئ الدم", "Bloodwork Decoder & Gym Salts")}
            </h3>
            <div className="grid grid-cols-5 gap-1.5 text-[11px]">
              <input aria-label="LDL" type="number" value={ldl || ""} onChange={(e) => setLdl(Number(e.target.value) || 0)} className={`rounded-lg border px-2 py-1 font-mono ${inputCls}`} placeholder="LDL" />
              <input aria-label="HDL" type="number" value={hdl || ""} onChange={(e) => setHdl(Number(e.target.value) || 0)} className={`rounded-lg border px-2 py-1 font-mono ${inputCls}`} placeholder="HDL" />
              <input aria-label="TG" type="number" value={tg || ""} onChange={(e) => setTg(Number(e.target.value) || 0)} className={`rounded-lg border px-2 py-1 font-mono ${inputCls}`} placeholder="TG" />
              <input aria-label="Insulin" type="number" value={ins || ""} onChange={(e) => setIns(Number(e.target.value) || 0)} className={`rounded-lg border px-2 py-1 font-mono ${inputCls}`} placeholder="Ins" />
              <input aria-label="Testosterone" type="number" value={testosterone || ""} onChange={(e) => setTestosterone(Number(e.target.value) || 0)} className={`rounded-lg border px-2 py-1 font-mono ${inputCls}`} placeholder="T" />
            </div>
            {labReport.length > 0 ? (
              <div className="space-y-1 text-xs">
                {labReport.filter((r) => r.value > 0).map((r) => (
                  <div key={r.name} className="flex justify-between gap-2">
                    <span className="opacity-75">{r.name}</span>
                    <span dir="ltr" className={`font-mono font-bold ${r.status === "optimal" ? "text-emerald-500" : r.status === "watch" ? "text-amber-500" : "text-rose-500"}`}>{r.value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] opacity-60">{tr("ژمارەی تاقیگەی خۆت بنووسە بۆ شیکاری.", "أدخل أرقام التحليل الحقيقية.", "Enter real lab results to analyze.")}</p>
            )}
            <p className="text-[11px] opacity-75">
              {tr(`ئێلێکترۆلایتی هۆڵ (60m): Na ${gymElec.sodiumMg}mg · K ${gymElec.potassiumMg}mg · Mg ${gymElec.magnesiumMg}mg`, `أملاح الجيم: Na ${gymElec.sodiumMg}mg`, `Gym Salts (60m): Na ${gymElec.sodiumMg}mg · K ${gymElec.potassiumMg}mg · Mg ${gymElec.magnesiumMg}mg`)}
            </p>
          </div>
        </div>
      )}

      {activeTab === "strength" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="text-sm font-black">{tr("پێشبینیکەری 1RM و پلانی ١٢ هەفتە", "حاسبة 1RM وخطة 12 أسبوعاً", "1RM Predictor & 12-Week Overload")}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1"><span className="opacity-70">Weight kg</span><input type="number" placeholder="—" value={liftKg || ""} onChange={(e) => setLiftKg(Number(e.target.value) || 0)} className={`w-full rounded-lg border px-2.5 py-1.5 font-mono ${inputCls}`} /></label>
              <label className="space-y-1"><span className="opacity-70">Reps</span><input type="number" min={1} max={25} placeholder="—" value={liftReps || ""} onChange={(e) => setLiftReps(Number(e.target.value) || 0)} className={`w-full rounded-lg border px-2.5 py-1.5 font-mono ${inputCls}`} /></label>
            </div>
            {oneRm ? (
              <>
                <div className="flex items-baseline justify-between">
                  <p dir="ltr" className="text-2xl font-black font-mono text-[#389E0D]">1RM: {oneRm.oneRmKg} kg</p>
                  <p dir="ltr" className="text-xs font-mono opacity-80">Ratio {oneRm.strengthToWeightRatio}× ({oneRm.level})</p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
                  {[oneRm.weeks[0], oneRm.weeks[3], oneRm.weeks[11]].map((w) => (
                    <div key={w.week} className={`rounded-lg border p-2 ${inputCls}`}>
                      <p className="font-black">W{w.week}</p>
                      <p>{w.targetWeightKg}kg</p>
                      <p className="opacity-70">{w.setsReps}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-[11px] opacity-60">{tr("کێش و دووبارەبوونەوەی ڕاستەقینەت بنووسە.", "أدخل الوزن والتكرارات الحقيقية.", "Enter a real lift weight and reps.")}</p>
            )}
          </div>

          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="text-sm font-black">{tr("جێگرەوەی خێرای ئامێری گیراو", "بدائل الأجهزة", "Occupied Machine Swap Finder")}</h3>
            <select value={busyMachine} onChange={(e) => setBusyMachine(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs font-bold ${inputCls}`}>
              {Object.keys(MACHINE_SWAPS).map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <p className="text-xs font-semibold text-[#389E0D]">→ {MACHINE_SWAPS[busyMachine]}</p>
          </div>
        </div>
      )}

      {activeTab === "kitchen" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="text-sm font-black">{tr("پاشماوەی سەلاجە بۆ ژەمی کیتۆ", "بقايا الثلاجة لكيتو", "Fridge Leftover Keto Matcher")}</h3>
            <input
              type="text"
              value={fridge}
              onChange={(e) => setFridge(e.target.value)}
              placeholder={tr("ئەو شتانە بنووسە کە لە سەلاجە هەتە (نموونە: هێلکە، مریشک، ئەڤۆکادۆ)...", "اكتب ما لديك في الثلاجة...", "Type what's in your fridge...")}
              className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`}
            />
            {recipes.length > 0 ? (
              <div className="space-y-1.5">
                {recipes.map((r) => (
                  <div key={r.titleEn} className={`rounded-xl border px-3 py-2 flex items-center justify-between text-xs ${inputCls}`}>
                    <span className="font-bold">{isKu ? r.titleKu : r.titleEn}</span>
                    <span dir="ltr" className="font-mono text-[11px] opacity-75 shrink-0">{r.mins}m · {r.netCarbG}g C</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] opacity-60">{tr("پێکهاتەکانی ماڵەوەت بنووسە بۆ پێشنیاری ژەمی کیتۆ.", "أدخل مكوناتك لاقتراح وجبات كيتو.", "Enter real ingredients to match keto recipes.")}</p>
            )}
          </div>

          <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
            <h3 className="text-sm font-black">{tr("تۆماری تەواوکەرەکان (Supplement Stack)", "المكملات اليومية", "Supplement Stack Tracker")}</h3>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(supps).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSupps((prev) => ({ ...prev, [k]: !prev[k] }))}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold flex items-center justify-between cursor-pointer ${v ? "border-[#6CE52B] bg-[#6CE52B]/20 text-[#2E7D0B] dark:text-[#6CE52B]" : inputCls}`}
                >
                  <span>{k}</span>
                  <span>{v ? "✓" : "○"}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "recovery" && (
        <div className={`rounded-2xl border p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center ${cardCls}`}>
          <div className="space-y-2">
            <h3 className="text-sm font-black flex items-center gap-1.5"><Activity className="h-4 w-4 text-[#389E0D]" /> {tr("پێوەری ئامادەیی", "الجاهزية", "Readiness")}</h3>
            <div className="flex gap-2 text-xs">
              <input aria-label="HRV" placeholder="HRV" type="number" value={hrv || ""} onChange={(e) => setHrv(Number(e.target.value) || 0)} className={`w-full rounded-lg border px-2 py-1 font-mono ${inputCls}`} />
              <input aria-label="Sleep" placeholder="Sleep h" type="number" step="0.5" value={sleepH || ""} onChange={(e) => setSleepH(Number(e.target.value) || 0)} className={`w-full rounded-lg border px-2 py-1 font-mono ${inputCls}`} />
            </div>
          </div>
          <div className="text-center">
            {readiness ? (
              <>
                <p dir="ltr" className="text-3xl font-black font-mono text-[#389E0D]">{readiness.score}/100</p>
                <p className="text-xs opacity-75">{isKu ? readiness.labelKu : readiness.labelEn}</p>
              </>
            ) : (
              <p className="text-xs opacity-60">{tr("HRV و کاتژمێری خەو بنووسە.", "أدخل HRV وساعات النوم.", "Enter HRV & sleep hours.")}</p>
            )}
          </div>
          <div className="text-center sm:text-end">
            <p className="text-[11px] opacity-65">{tr("تەمەنی بایۆلۆژی", "العمر البيولوجي", "Biological Age")}</p>
            <p dir="ltr" className="text-2xl font-black font-mono">{bioAge !== null ? `${bioAge} yrs` : "—"}</p>
          </div>
        </div>
      )}

      {activeTab === "body" && (
        <div className={`rounded-2xl border p-4 space-y-2.5 ${cardCls}`}>
          <h3 className="text-sm font-black">{tr("تۆماری قەبارەی ئەندامەکان (cm)", "قياسات الجسم", "Tape Measurements (cm)")}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {(["waist", "chest", "arm", "thigh"] as const).map((k) => (
              <label key={k} className="space-y-1">
                <span className="capitalize opacity-70">{k}</span>
                <input
                  type="number"
                  placeholder="—"
                  value={tape[k] || ""}
                  onChange={(e) => setTape((prev) => ({ ...prev, [k]: Number(e.target.value) || 0 }))}
                  className={`w-full rounded-xl border px-3 py-2 font-mono ${inputCls}`}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {activeTab === "vip" && (
        <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${cardCls}`}>
          <div>
            <h3 className="text-sm font-black">{tr("کۆدی داشکاندنی براندە هاوبەشەکان", "كود خصم الشركاء", "VIP Partner Perk Code")}</h3>
            <p className="text-xs opacity-75">{tr("بۆ ئامێری کیتۆن، تەواوکەر و کەرەستەی هۆڵ.", "لأجهزة الكيتون والمكملات.", "Use on partner keto meters & gym gear.")}</p>
          </div>
          <span dir="ltr" className="rounded-xl bg-[#0B0D0C] text-[#6CE52B] font-mono text-sm font-black px-4 py-2 self-start sm:self-center">
            KURDFIT-VIP15
          </span>
        </div>
      )}

      {/* Full Interactive Directory */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {BIO_MODULES[activeTab].map((m) => {
          const done = doneIds.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggle(m)}
              className={`text-start rounded-2xl border p-3.5 transition flex items-start gap-3 cursor-pointer ${
                done
                  ? "border-[#6CE52B] bg-[#6CE52B]/12"
                  : cardCls
              }`}
            >
              <span className={`mt-0.5 shrink-0 ${done ? "text-[#389E0D]" : "opacity-45"}`}>
                {done ? <CheckCircle2 className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold leading-snug">
                  {isKu ? m.titleKu : isAr ? m.titleAr : m.titleEn}
                </p>
                <p className="mt-0.5 text-[11px] opacity-70 leading-relaxed">
                  {isKu ? m.descKu : m.descEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
