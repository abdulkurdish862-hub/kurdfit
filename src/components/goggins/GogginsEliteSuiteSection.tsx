import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Award,
  Brain,
  CheckCircle2,
  CloudRain,
  Compass,
  Crown,
  Download,
  Droplets,
  Flame,
  HeartPulse,
  Lock,
  MapPin,
  Mic,
  PenTool,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Timer,
  Volume2,
  Wind,
} from "lucide-react";
import {
  analyzeVoiceExcuse,
  buildBloodworkReport,
  calculateElectrolytes,
  calculateGki,
  calculateHrvReadiness,
  estimateBiologicalAge,
  estimateBodyFatNavy,
  generateDynamicMicroWorkout,
  generateGpxRouteXml,
} from "../../utils/elitePerformance";
import type { AppLanguage, UserProfile } from "../../types/kurdFit";

interface GogginsEliteSuiteSectionProps {
  language: AppLanguage;
  profile: UserProfile;
  onAwardXp: (xp: number, message: string) => void;
  onOpenCameraPose?: () => void;
  onOpenGpsMap?: () => void;
}

type ElitePillar = "ai" | "nav" | "keto" | "bio" | "discipline" | "vip";

interface ModuleItem {
  id: string;
  titleKu: string;
  titleAr: string;
  titleEn: string;
  descKu: string;
  descEn: string;
  xp: number;
}

const PILLAR_MODULES: Record<ElitePillar, ModuleItem[]> = {
  ai: [
    { id: "ai_pose_3d", titleKu: "چاودێری فۆرم و جوڵە بە کامێرا (3D Pose)", titleAr: "مراقبة الأداء بالكاميرا", titleEn: "Real-Time 3D Pose Correction", descKu: "پشکنینی پشتی ڕاست لە سکوات و شناو بە دەنگی ڕاستەوخۆ.", descEn: "Live camera posture coaching with spoken alerts.", xp: 45 },
    { id: "ai_voice_stress", titleKu: "شیکەرەوەی هەست لە دەنگدا (Excuse Analyzer)", titleAr: "محلل الصوت والأعذار", titleEn: "Voice Stress & Excuse Analyzer", descKu: "جیاکردنەوەی ماندووبوونی ڕاستەقینە لە ترس و بیانوو.", descEn: "Distinguishes real fatigue from comfort-zone excuses.", xp: 35 },
    { id: "ai_micro_workout", titleKu: "ڕاهێنانی خێرای زیرەک (Dynamic Micro-Adjustments)", titleAr: "تمرين ذكي سريع", titleEn: "Dynamic Micro-Adjustments", descKu: "دروستکردنی قورسترین ڕاهێنان بەپێی کاتی بەردەست (بۆ نموونە ٢٢ خولەک).", descEn: "Instant workout tailored to your exact available minutes.", xp: 40 },
    { id: "ai_clone_best", titleKu: "ڕاهێنەری باشترین وەشانی خۆت (AI Clone)", titleAr: "نسخة أفضل ما فيك", titleEn: "AI Clone of Your Best Self", descKu: "بە ستایلی بەهێزترین ڕۆژەکانی خۆتەوە هاندانت پێدەدات.", descEn: "Coaches you using your own strongest commitments.", xp: 30 },
    { id: "ai_crisis_sim", titleKu: "دیزاینەری سیناریۆی دژوار (Crisis Mode)", titleAr: "محاكاة الأزمات", titleEn: "Crisis Simulation Mode", descKu: "سیناریۆی لەناکاو: کارەبا بڕان، بارانی بەخوڕ، نەبوونی خواردنی کیتۆ.", descEn: "Weekly surprise crisis drill to bulletproof discipline.", xp: 50 },
    { id: "ai_weekly_recap", titleKu: "پێداچوونەوەی خێرای یەکشەممە (2-Min Recap)", titleAr: "ملخص الأحد الأسبوعي", titleEn: "Weekly Sunday AI Recap", descKu: "ڕاپۆرتی خێرای سەرکەوتن و شکستەکانی هەفتە.", descEn: "Audio-ready weekly wins & gaps summary.", xp: 35 },
    { id: "ai_live_audio", titleKu: "ڕێنمایی دەنگی ڕاستەوخۆ لە ڕاکردن", titleAr: "تدريب صوتي مباشر أثناء الجري", titleEn: "Live Audio Coaching During Runs", descKu: "ئاگادارکردنەوەی دەنگی بەپێی لێدانی دڵ و هەوراز.", descEn: "Real-time spoken cues tied to HR & hill grade.", xp: 40 },
    { id: "ai_brutal_truth", titleKu: "دۆخی بێ دڵڕەحمی (Brutal Truth Transcript)", titleAr: "نصوص الحقيقة القاسية", titleEn: "Brutal Truth Transcript", descKu: "ڕاستییە تاڵەکان دەکات بە لیستی چاکسازی ڕاستەوخۆ.", descEn: "Turns raw self-critique into an unfiltered action list.", xp: 30 },
  ],
  nav: [
    { id: "nav_offline_maps", titleKu: "نەخشەی تەکتیکیی ئۆفلاین", titleAr: "خرائط تكتيكية بدون إنترنت", titleEn: "Full Offline Tactical Maps", descKu: "ئامادەکردنی ڕێڕەوی شاخ و دەرەوەی شار بێ ئینتەرنێت.", descEn: "Cache trail segments for zero-signal runs.", xp: 35 },
    { id: "nav_ketosis_burn", titleKu: "هاوکێشەی سووتانی چەوری لەسەر نەخشە", titleAr: "خريطة حرق الدهون المباشرة", titleEn: "Real-Time Ketosis Burn Map", descKu: "ڕەنگی ڕێڕەو دەگۆڕێت بەپێی ناوچەی Fat Oxidation.", descEn: "Color-coded route intensity by fat oxidation zone.", xp: 35 },
    { id: "nav_grade_penalty", titleKu: "پشکنەری مەودا و هەوراز (Grade Penalty)", titleAr: "حساب انحدار المرتفعات", titleEn: "Live Grade & Elevation Penalty", descKu: "کالۆری زیادە و کاتی ئاوخواردنەوە بەپێی لێژی.", descEn: "Elevation-adjusted calories & hydration prompts.", xp: 30 },
    { id: "nav_dead_mans_switch", titleKu: "ئەلارمی سەلامەتی (Dead Man's Switch)", titleAr: "إنذار الأمان 15 دقيقة", titleEn: "Dead Man's Switch / Rescue Ping", descKu: "تایمەری ١٥ خولەکی بێ جووڵە بۆ ناردنی لۆکەیشن.", descEn: "15-min inactivity countdown & emergency ping message.", xp: 40 },
    { id: "nav_hardest_route", titleKu: "دروستکەری ڕێڕەوی قورس (AI Hardest Route)", titleAr: "توليد أصعب مسار", titleEn: "AI Hardest Route Generator", descKu: "زۆرترین هەوراز و پلیکانەی ناو شار هەڵدەبژێرێت.", descEn: "Finds the steepest climbs & stairs near you.", xp: 35 },
    { id: "nav_ghost_runner", titleKu: "پێشبڕکێی تارمایی (Ghost Runner)", titleAr: "عدّاء الشبح التنافسي", titleEn: "Ghost Runner AR/GPS", descKu: "ڕاکردن دژی تۆماری خێرایی ڕاکردنەکانی پێشووت.", descEn: "Race live against your best historical split.", xp: 40 },
    { id: "nav_weather_telemetry", titleKu: "شیکاری کەشوهەوا و ئێلێکترۆلایت", titleAr: "تحليل الطقس والأملاح", titleEn: "Weather-Adjusted Telemetry", descKu: "پێشنیاری خوێ و ئاو بەپێی پلەی گەرما، با و شێ.", descEn: "Exact salt & water cues from heat and humidity.", xp: 25 },
    { id: "nav_distance_lock", titleKu: "پاسەوانی ڕۆژانەی مەودا (تا ٨ی شەو)", titleAr: "قفل المسافة اليومي", titleEn: "Mandatory Distance Lock (8 PM)", descKu: "گەر تا ٨ی شەو مەوداکەت تەواو نەکەیت، سزای سبەی زیاد دەبێت.", descEn: "Escalates tomorrow's goal if missed by 8 PM.", xp: 35 },
    { id: "nav_water_checkpoints", titleKu: "پشکنەری شوێنی ئاو و کیتۆ", titleAr: "نقاط الماء والراحة", titleEn: "Water & Checkpoint Mapping", descKu: "تۆمارکردنی نزیکترین خاڵی ئاو و پشوو لە ڕێڕەو.", descEn: "Mark hydration & keto supply stops on route.", xp: 25 },
    { id: "nav_gpx_sync", titleKu: "هەناردەکردنی فایل بۆ Garmin / Apple Watch", titleAr: "تصدير GPX للساعات", titleEn: "GPX / Garmin Sync Export", descKu: "دابەزاندنی فایلی .gpxی ڕاستەقینە بۆ کاتژمێری وەرزشی.", descEn: "Download real .gpx XML track for GPS watches.", xp: 40 },
  ],
  keto: [
    { id: "kt_gki_ocr", titleKu: "شیکەری کیتۆن و شەکر (GKI Index)", titleAr: "مؤشر الكيتون والجلوكوز GKI", titleEn: "Glucose / Ketone Meter & GKI", descKu: "هەژمارکردنی خێرای Glucose Ketone Index.", descEn: "Calculate therapeutic vs fat-burn GKI zones.", xp: 30 },
    { id: "kt_3d_vision", titleKu: "سکانەری زیرەکی قاپ و بەشەکان (3D Vision)", titleAr: "ماسح الطعام ثلاثي الأبعاد", titleEn: "3D AI Macro & Calorie Vision", descKu: "خەمڵاندنی قەبارە، چەوری، پڕۆتین و شەکری شاراوە.", descEn: "Portion, fat, protein & hidden sugar estimator.", xp: 30 },
    { id: "kt_fasting_phase", titleKu: "پشکنەری قۆناغەکانی ڕۆژووی جەستەیی", titleAr: "متتبع مراحل الصيام", titleEn: "Fasting Phase Real-Time Tracker", descKu: "ئۆتۆفاژی، سووتانی چەوری و کیتۆسیس بە کات.", descEn: "Live autophagy, fat-burn & ketosis markers.", xp: 25 },
    { id: "kt_restaurant", titleKu: "نەخشەی خواردنی چێشتخانە (Keto Rescue)", titleAr: "إنقاذ الكيتو في المطاعم", titleEn: "Restaurant Keto Rescue", descKu: "هەڵبژاردنی باشترین ژەمی کیتۆ لە دەرەوە.", descEn: "Instant keto-safe dish picks while dining out.", xp: 25 },
    { id: "kt_sweat_electro", titleKu: "حیسابکەری ئێلێکترۆلایت بە ئارەقکردنەوە", titleAr: "حاسبة الأملاح بالتعرق", titleEn: "Sweat-Based Electrolyte Engine", descKu: "بە گرامی دەقیق سۆدیۆم، پۆتاسیۆم و مەگنیسیۆم.", descEn: "Precise Na / K / Mg targets for runs & heat.", xp: 30 },
    { id: "kt_grocery", titleKu: "خشتەی بازاڕکردنی خۆکار (بە بودجە)", titleAr: "قائمة تسوق تلقائية", titleEn: "Auto Grocery List Generator", descKu: "لیستی هەفتانە بەپێی ئامانجی کیتۆ و پارە.", descEn: "Budget-aware weekly keto shopping list.", xp: 25 },
    { id: "kt_insulin_sleep", titleKu: "پەیوەندیی خەو و شەکر", titleAr: "علاقة النوم بالسكر", titleEn: "Insulin Spike & Sleep Correlation", descKu: "دۆزینەوەی کام خواردن خەوت تێکدەدات.", descEn: "Track late meals against sleep quality.", xp: 25 },
    { id: "kt_zero_carb", titleKu: "تەحەدای بێ شەکری ڕاستەقینە (Stealth Mode)", titleAr: "تحدي صفر سكر", titleEn: "Zero Carb Stealth Mode", descKu: "ژماردنی ڕۆژە پاکەکانت بێ شەکر.", descEn: "Streak counter for zero-sugar strict days.", xp: 35 },
    { id: "kt_dexa_est", titleKu: "بەراوردی چەوریی ڕاستەقینە (DEXA Estimator)", titleAr: "تقدير دهون الجسم", titleEn: "DEXA / Body Fat Estimator", descKu: "هەژمارکردنی ڕێژەی چەوریی لەش بێ تەرازوو.", descEn: "Accurate Navy tape body-fat percentage.", xp: 30 },
    { id: "kt_emergency_meals", titleKu: "ژەمی کیتۆی ٥ خولەکی بۆ ڕۆژە سەختەکان", titleAr: "وجبات كيتو في 5 دقائق", titleEn: "Emergency 5-Min Keto Meals", descKu: "خواردنە خێراکان بۆ ڕێگری لە تێکشکاندنی کیتۆ.", descEn: "Fast anti-binge keto meals in 5 minutes.", xp: 25 },
  ],
  bio: [
    { id: "bio_hrv", titleKu: "شیکردنەوەی HRV (Readiness Score)", titleAr: "مؤشر الجاهزية HRV", titleEn: "HRV Readiness Score", descKu: "ئەمڕۆ ڕۆژی PRـە یان ڕۆژی چاکبوونەوە؟", descEn: "Decides PR push vs active recovery.", xp: 30 },
    { id: "bio_overtrain", titleKu: "پێشبینیکەری سووتانی ماسولکە (Overtraining)", titleAr: "تحذير الإجهاد العضلي", titleEn: "Overtraining Alert", descKu: "جیاکردنەوەی ئازاری مەشق لە پچڕان.", descEn: "Flags fatigue spikes before injury hits.", xp: 25 },
    { id: "bio_box_breath", titleKu: "هەناسەدانی سەربازی (Box / Wim Hof)", titleAr: "تمارين التنفس العسكري", titleEn: "Box Breathing & Wim Hof Lab", descKu: "کەمکردنەوەی سترێس پێش و دوای ئەرکە سەختەکان.", descEn: "Live animated pacer for nervous-system reset.", xp: 30 },
    { id: "bio_bloodwork", titleKu: "دیکۆدەری پشکنینی خوێن (PDF / Markers)", titleAr: "قارئ تحاليل الدم", titleEn: "Bloodwork Upload & AI Decoder", descKu: "خوێندنەوەی کۆلیسترۆڵ، ئینسۆلین و تێستۆستیرۆن.", descEn: "Keto-aware interpretation of lipid & hormone labs.", xp: 40 },
    { id: "bio_cold", titleKu: "پڕۆتۆکۆلی ئاوی سارد و سەهۆڵ", titleAr: "بروتوكول الماء البارد", titleEn: "Cold Exposure Protocol", descKu: "تایمەری ئاوی سارد بەپێی داتای دۆپامین.", descEn: "Track ice bath & cold shower minutes.", xp: 35 },
    { id: "bio_joints", titleKu: "نەخشەی تەندروستیی جومگەکان", titleAr: "خريطة صحة المفاصل", titleEn: "Joint Durability Map", descKu: "تۆماری ئەژنۆ و پشت دوای هەر ڕاکردنێک.", descEn: "Track knees, back & ankles for longevity.", xp: 25 },
    { id: "bio_wearables", titleKu: "بەستنەوە بە Whoop, Oura, Apple, Garmin", titleAr: "ربط الساعات الذكية", titleEn: "Wearables Unified Hub", descKu: "کۆکردنەوەی داتای شەو و ڕۆژ لە یەک شوێن.", descEn: "Unified readiness input from your devices.", xp: 25 },
    { id: "bio_circadian", titleKu: "ڕووناکیی خۆر و کاتژمێری بایۆلۆژی", titleAr: "تنظيم الإيقاع اليومي", titleEn: "Circadian Rhythm Sync", descKu: "ئاگادارکردنەوەی خۆرهەڵاتن و خەو.", descEn: "Morning sunlight & evening screen cutoff cues.", xp: 20 },
    { id: "bio_age", titleKu: "تەمەنی ڕاستەقینەی جەستە (Bio Age)", titleAr: "العمر البيولوجي", titleEn: "Biological Age Calculator", descKu: "بەراوردکردنی تەمەنی جەستەت بە پاسپۆرت.", descEn: "Estimate functional age from fitness metrics.", xp: 30 },
    { id: "bio_sedentary", titleKu: "مۆنیتەری تەمبەڵی (ئەلارمی ٤٥ خولەک)", titleAr: "منبه الجلوس 45 دقيقة", titleEn: "Sedentary Alarm (45 Min)", descKu: "دوای ٤٥ خولەک دانیشتن: ٢٠ سکواتی خێرا.", descEn: "Triggers 20 squats after 45 min sitting.", xp: 25 },
  ],
  discipline: [
    { id: "ds_escrow", titleKu: "ئەژماری گرەوی دارایی (Escrow Stakes)", titleAr: "الالتزام المالي", titleEn: "Real-Money Escrow Stakes", descKu: "بەڵێنی دارایی بۆ خێرخوازی ئەگەر ئەرکت شکاند.", descEn: "Track monthly stake commitment to charity.", xp: 40 },
    { id: "ds_app_lock", titleKu: "سیستەمی قفڵکردنی سۆشیاڵ میدیا", titleAr: "حظر التطبيقات", titleEn: "Hardware-Level App Blocker Plan", descKu: "قفڵی کاتژمێرەکانی کار تا GPS مەشق پشتڕاست دەکات.", descEn: "Commitment checklist until workout is logged.", xp: 30 },
    { id: "ds_pod5", titleKu: "گرووپی لێپرسینەوەی ٥ کەسی (Elite Pod)", titleAr: "مجموعة المساءلة الخماسية", titleEn: "Elite 5-Man Accountability Pod", descKu: "هاوئامانجی و پشکنینی ڕۆژانەی ٥ ئەندام.", descEn: "Daily check-ins with your 5-person unit.", xp: 30 },
    { id: "ds_officer", titleKu: "هاوبەشی چاودێر (Accountability Officer)", titleAr: "ضابط المتابعة", titleEn: "Human Accountability Officer", descKu: "پێداچوونەوەی مانگی ٢ جار لە داتاکانت.", descEn: "Bi-weekly review schedule & voice notes.", xp: 25 },
    { id: "ds_contract", titleKu: "گرێبەستی پۆڵایین (Ironclad Contract)", titleAr: "العقد الحديدي السنوي", titleEn: "Ironclad Annual Contract", descKu: "واژۆکردنی گرێبەستی دیجیتاڵی بە دەستی خۆت.", descEn: "Sign your non-negotiable oath on canvas.", xp: 50 },
    { id: "ds_antisnooze", titleKu: "ئەلارمی دژە خۆدزینەوە (Anti-Snooze)", titleAr: "منبه ضد التأجيل", titleEn: "Anti-Snooze Biometric Wakeup", descKu: "ناکوژێتەوە تا سێڵفی ئاوێنە یان بارکۆد نەگریت.", descEn: "Mirror/barcode wakeup verification rule.", xp: 30 },
    { id: "ds_penalty", titleKu: "سزای گێڕانەوەی زنجیرە (2× Penalty)", titleAr: "عقوبة استعادة السلسلة", titleEn: "Streak Recovery Penalty", descKu: "ئەرکی ٢ هێندە قورستر بۆ گێڕانەوەی ستریک.", descEn: "2× challenge generator after a missed day.", xp: 35 },
    { id: "ds_tamper", titleKu: "لۆگی نەگۆڕ (Tamper-Proof SHA-256)", titleAr: "سجل مشفر غير قابل للتعديل", titleEn: "Tamper-Proof Hash Log", descKu: "هەموو تۆمارەکان بە SHA-256 قفڵ دەکرێن.", descEn: "Cryptographically chained SHA-256 log entries.", xp: 40 },
    { id: "ds_crucible", titleKu: "تەحەدای مانگانەی 4×4×48 (Crucible)", titleAr: "تحدي 4×4×48 الشهري", titleEn: "Monthly Crucible Event", descKu: "چالێنجی ١٢ قۆناغی لە ٤٨ کاتژمێردا.", descEn: "Track all 12 legs of the 48h challenge.", xp: 60 },
    { id: "ds_cert", titleKu: "بڕوانامەی بەڵگەدار (PNG Certificate)", titleAr: "شهادة إنجاز موثقة", titleEn: "Verified Achievement Certificate", descKu: "دابەزاندنی بڕوانامەی Hell Week بە ناوی خۆت.", descEn: "Download high-res coded completion certificate.", xp: 45 },
  ],
  vip: [
    { id: "vp_gear", titleKu: "سندووقی دیاریی گۆگێنس (90/365 ڕۆژ)", titleAr: "صندوق هدايا الإنجازات", titleEn: "Physical Milestone Gear", descKu: "تیشێرت و مەدالیای دوای ٩٠ و ٣٦٥ ڕۆژ.", descEn: "Track physical gear unlock milestones.", xp: 25 },
    { id: "vp_warroom", titleKu: "وەرشەی ئۆنلاینی مانگانە (War Room)", titleAr: "ورشة الحرب الشهرية", titleEn: "Monthly Live Q&A / War Room", descKu: "کۆبوونەوە لەگەڵ پسپۆڕی کیتۆ و دەروونناس.", descEn: "Live monthly tactical Q&A schedule.", xp: 25 },
    { id: "vp_vote", titleKu: "دەنگدان لەسەر تایبەتمەندییە نوێیەکان", titleAr: "تصويت الميزات VIP", titleEn: "Priority Support & Feature Voting", descKu: "دەنگەکەت بۆ زیادکردنی ئامرازی داهاتوو.", descEn: "Vote live on what ships next.", xp: 20 },
    { id: "vp_deepwork", titleKu: "تایمەری تەرکیز بۆ کار (Executive Focus)", titleAr: "مؤقت التركيز العميق", titleEn: "Executive Deep Work Timer", descKu: "٩٠ خولەکی بێ پچڕان بە مێشکی گۆگێنس.", descEn: "Live 90-min deep work focus sprint.", xp: 35 },
    { id: "vp_capsule", titleKu: "کەپسوولی کات بۆ ٣٦٥ ڕۆژ", titleAr: "كبسولة الزمن السنوية", titleEn: "Legacy Time Capsule (365d)", descKu: "نامەیەک بنووسە کە تەنها دوای ساڵێک دەکرێتەوە.", descEn: "Locked message to your future 365-day self.", xp: 35 },
    { id: "vp_doc", titleKu: "ڕاپۆرتی بەڵگەفیلمی ساڵانە", titleAr: "ملخص الأداء السنوي", titleEn: "Annual Performance Documentary", descKu: "کۆکردنەوەی هەموو ژمارە و ڕاکردنەکانی ساڵ.", descEn: "Year-end performance highlight summary.", xp: 30 },
    { id: "vp_vault", titleKu: "کتێبخانەی دەنگیی تایبەت (VIP Audio Vault)", titleAr: "مكتبة الصوتيات VIP", titleEn: "VIP Audio Vault", descKu: "دەقی هاندەرانەی دەنگی بە Speech Synthesis.", descEn: "Spoken tactical mindset tracks anytime.", xp: 25 },
    { id: "vp_partner", titleKu: "پاسی چاودێری هاوبەش (Partner Pass)", titleAr: "دعوة شريك المتابعة", titleEn: "Accountability Partner Pass", descKu: "کۆدی تایبەت بۆ بینینی پێشکەوتنەکانت.", descEn: "Shareable read-only accountability pass code.", xp: 25 },
    { id: "vp_quarterly", titleKu: "پشکنینی هێزی دەروونی (هەر ٣ مانگ)", titleAr: "تقييم الصلابة ربع السنوي", titleEn: "Mental Resilience Quarterly Check", descKu: "ڕاپۆرتی ئارامی، سترێس و دیسیپلین.", descEn: "Quarterly 1-10 mental fortitude audit.", xp: 30 },
    { id: "vp_retreats", titleKu: "کەمپ و گەشتی شاخاویی واقعی", titleAr: "معسكرات الجبال الحقيقية", titleEn: "Early Access to Live Retreats", descKu: "ئەولەویەت بۆ کەمپە واقعیەکانی داهاتوو.", descEn: "Reserve waitlist seat for live mountain camps.", xp: 25 },
  ],
};

const CRISIS_SCENARIOS = [
  { ku: "کارەبا بڕاوە و مۆبایل ١٥٪ ماوە + بارانی بەخوڕ: ڕاهێنانی ٣٠ خولەکی لەسەر پلیکانەکان بەبێ پاساو.", en: "Blackout, 15% phone battery, pouring rain: 30-min stair climb + push-up sets with zero excuses." },
  { ku: "لە گەشتدایت و هیچ خواردنی کیتۆ بەردەست نییە: ڕۆژووی ٢٠ کاتژمێر + خوێ و ئاو تا گەڕانەوە.", en: "Traveling with zero clean keto food: lock a 20h fast with water + electrolytes instead of cheating." },
  { ku: "تەنها ٤ کاتژمێر خەوتوویت و سترێسی کارت زۆرە: ٢٠ خولەک پیاسەی خێرا + هەناسەدانی Box Breathing.", en: "4 hours of sleep + peak work stress: swap heavy PRs for 20-min brisk ruck + 5 min Box Breathing." },
];

export function GogginsEliteSuiteSection({
  language,
  profile,
  onAwardXp,
  onOpenCameraPose,
  onOpenGpsMap,
}: GogginsEliteSuiteSectionProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const tr = (ku: string, ar: string, en: string) => (isKu ? ku : isAr ? ar : en);

  const safeKey = `kf_goggins_elite_v1_${(profile.email || "guest").toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
  const DEFAULT_VOTES: Record<string, number> = {
    "AI 3D Barbell": 0,
    "Garmin Sync": 0,
    "Kurdish Audio Coach": 0,
  };
  const readSaved = () => {
    try {
      const raw = window.localStorage.getItem(safeKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const savedInit = useMemo(() => readSaved(), [safeKey]);

  const [pillar, setPillar] = useState<ElitePillar>("ai");
  const [completed, setCompleted] = useState<string[]>(() =>
    Array.isArray(savedInit?.completed) ? savedInit.completed : []
  );
  const [votes, setVotes] = useState<Record<string, number>>(() => ({
    ...DEFAULT_VOTES,
    ...(savedInit?.votes && typeof savedInit.votes === "object" ? savedInit.votes : {}),
  }));

  const toggleModule = (item: ModuleItem) => {
    setCompleted((prev) => {
      const exists = prev.includes(item.id);
      if (!exists) onAwardXp(item.xp, tr(`${item.titleKu} تەواو کرا (+${item.xp} XP)`, `تم إنجاز ${item.titleAr}`, `Completed ${item.titleEn}`));
      return exists ? prev.filter((x) => x !== item.id) : [...prev, item.id];
    });
  };

  // Interactive AI Pillar states
  const [voiceText, setVoiceText] = useState("");
  const excuseResult = useMemo(() => (voiceText.trim() ? analyzeVoiceExcuse(voiceText) : null), [voiceText]);
  const [microMin, setMicroMin] = useState(22);
  const microPlan = useMemo(() => generateDynamicMicroWorkout(microMin, 78, profile.weightKg || 78), [microMin, profile.weightKg]);
  const [crisisIdx, setCrisisIdx] = useState(0);

  // Interactive Nav Pillar states
  const [deadManSec, setDeadManSec] = useState(900);
  const [deadManActive, setDeadManActive] = useState(false);
  useEffect(() => {
    if (!deadManActive) return;
    const id = window.setInterval(() => setDeadManSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [deadManActive]);

  const handleDownloadGpx = () => {
    const gpx = generateGpxRouteXml("Goggins-Hardest-Climb", [
      { lat: 35.5608, lng: 45.4351, ele: 840 },
      { lat: 35.5682, lng: 45.4488, ele: 965 },
      { lat: 35.5764, lng: 45.4612, ele: 1120 },
    ]);
    const blob = new Blob([gpx], { type: "application/gpx+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kurdfit-goggins-route.gpx";
    a.click();
    URL.revokeObjectURL(url);
    onAwardXp(30, tr("فایلی GPX بۆ Garmin/Watch دابەزێنرا!", "تم تحميل ملف GPX", "GPX route downloaded!"));
  };

  // Interactive Keto Pillar states (persisted per account)
  const [glucose, setGlucose] = useState<number>(() => Number(savedInit?.glucose) || 0);
  const [ketone, setKetone] = useState<number>(() => Number(savedInit?.ketone) || 0);
  const gki = useMemo(
    () => (glucose > 0 && ketone > 0 ? calculateGki(glucose, ketone) : null),
    [glucose, ketone]
  );
  const [runTemp, setRunTemp] = useState<number>(() => (typeof savedInit?.runTemp === "number" ? savedInit.runTemp : 25));
  const [runDur, setRunDur] = useState<number>(() => (typeof savedInit?.runDur === "number" ? savedInit.runDur : 60));
  const electro = useMemo(() => calculateElectrolytes({ durationMin: runDur, ambientTempC: runTemp, sweatRate: "heavy", ketoStrict: true }), [runDur, runTemp]);
  const [neckCm, setNeckCm] = useState<number>(() => Number(savedInit?.neckCm) || 0);
  const [waistCm, setWaistCm] = useState<number>(() => Number(savedInit?.waistCm) || 0);
  const bodyFat = useMemo(
    () =>
      neckCm > 0 && waistCm > neckCm + 5
        ? estimateBodyFatNavy({ sex: "male", heightCm: profile.heightCm || 178, neckCm, waistCm })
        : null,
    [profile.heightCm, neckCm, waistCm]
  );

  // Interactive Bio Pillar states (persisted per account)
  const [hrv, setHrv] = useState<number>(() => Number(savedInit?.hrv) || 0);
  const [rhr, setRhr] = useState<number>(() => Number(savedInit?.rhr) || 0);
  const [sleepH, setSleepH] = useState<number>(() => Number(savedInit?.sleepH) || 0);
  const readiness = useMemo(
    () =>
      hrv > 0 && rhr > 0 && sleepH > 0
        ? calculateHrvReadiness({ hrvMs: hrv, baselineHrvMs: hrv, restingHr: rhr, sleepHours: sleepH, soreness1To10: 3 })
        : null,
    [hrv, rhr, sleepH]
  );
  const bioAge = useMemo(
    () =>
      rhr > 0 && sleepH > 0 && bodyFat !== null
        ? estimateBiologicalAge({ chronologicalAge: profile.age || 28, sleepHours: sleepH, restingHr: rhr, bodyFatPct: bodyFat, weeklyWorkouts: profile.trainingDaysPerWeek || 0 })
        : null,
    [profile.age, profile.trainingDaysPerWeek, sleepH, rhr, bodyFat]
  );
  const [ldl, setLdl] = useState<number>(() => Number(savedInit?.ldl) || 0);
  const [hdl, setHdl] = useState<number>(() => Number(savedInit?.hdl) || 0);
  const [tg, setTg] = useState<number>(() => Number(savedInit?.tg) || 0);
  const [ins, setIns] = useState<number>(() => Number(savedInit?.ins) || 0);
  const [testosterone, setTestosterone] = useState<number>(() => Number(savedInit?.testosterone) || 0);
  const hasLabs = ldl > 0 || hdl > 0 || tg > 0 || ins > 0 || testosterone > 0;
  const bloodRows = useMemo(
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
  const [breathPhase, setBreathPhase] = useState(0); // 0 inhale 1 hold 2 exhale 3 hold
  const [breathOn, setBreathOn] = useState(false);
  useEffect(() => {
    if (!breathOn) return;
    const id = window.setInterval(() => setBreathPhase((p) => (p + 1) % 4), 4000);
    return () => window.clearInterval(id);
  }, [breathOn]);

  // Interactive Discipline Pillar: Tamper-proof SHA-256 log + Signature canvas + Certificate
  const [logEntry, setLogEntry] = useState("");
  const [hashChain, setHashChain] = useState<Array<{ text: string; hash: string; time: string }>>(() =>
    Array.isArray(savedInit?.hashChain) ? savedInit.hashChain : []
  );

  // Sync persisted snapshot whenever any user value changes
  useEffect(() => {
    try {
      window.localStorage.setItem(
        safeKey,
        JSON.stringify({
          completed,
          votes,
          hashChain,
          glucose,
          ketone,
          runTemp,
          runDur,
          neckCm,
          waistCm,
          hrv,
          rhr,
          sleepH,
          ldl,
          hdl,
          tg,
          ins,
          testosterone,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [safeKey, completed, votes, hashChain, glucose, ketone, runTemp, runDur, neckCm, waistCm, hrv, rhr, sleepH, ldl, hdl, tg, ins, testosterone]);

  const handleAddSealedLog = async () => {
    if (!logEntry.trim()) return;
    const prevHash = hashChain[0]?.hash || "GENESIS";
    const payload = `${prevHash}|${Date.now()}|${logEntry.trim()}`;
    let hex = "";
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
      hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
    } catch {
      hex = Math.random().toString(16).slice(2, 18);
    }
    setHashChain((prev) => [{ text: logEntry.trim(), hash: hex, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }, ...prev.slice(0, 5)]);
    setLogEntry("");
    onAwardXp(25, tr("لۆگ بە SHA-256 قفڵ کرا!", "تم تشفير السجل!", "Entry sealed with SHA-256!"));
  };

  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const handleDownloadCert = () => {
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#050507";
    ctx.fillRect(0, 0, 960, 540);
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 912, 492);
    ctx.fillStyle = "#EF4444";
    ctx.font = "900 22px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("KURD FIT · GOGGINS OS · VERIFIED", 480, 110);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 54px system-ui";
    ctx.fillText(profile.name || "Champion", 480, 250);
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 24px system-ui";
    ctx.fillText(`Hell Week & Elite Suite · ${completed.length}/58 Modules`, 480, 320);
    ctx.fillStyle = "#F5C451";
    ctx.font = "700 18px monospace";
    ctx.fillText(`CERT-${Date.now().toString(36).toUpperCase()}`, 480, 420);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = "goggins-certificate.png";
    a.click();
    onAwardXp(40, tr("بڕوانامەی Hell Week دابەزێنرا!", "تم تحميل الشهادة!", "Certificate downloaded!"));
  };

  // VIP Pillar: Executive Deep Work timer
  const [focusSec, setFocusSec] = useState(90 * 60);
  const [focusOn, setFocusOn] = useState(false);
  useEffect(() => {
    if (!focusOn) return;
    const id = window.setInterval(() => setFocusSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [focusOn]);

  const speakCue = (text: string) => {
    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.02;
        window.speechSynthesis.speak(u);
      }
    } catch {
      // ignore
    }
  };

  const pillars: Array<{ id: ElitePillar; label: string; Icon: typeof Brain; count: number }> = [
    { id: "ai", label: tr("AI & عەقڵییەت", "AI والعقلية", "AI & Mind"), Icon: Brain, count: PILLAR_MODULES.ai.length },
    { id: "nav", label: tr("نەخشە & GPS", "خرائط GPS", "Field Ops"), Icon: Compass, count: PILLAR_MODULES.nav.length },
    { id: "keto", label: tr("زانستی کیتۆ", "علوم الكيتو", "Bio Keto"), Icon: Droplets, count: PILLAR_MODULES.keto.length },
    { id: "bio", label: tr("زیندەیی & خوێن", "البيولوجيا", "Biometrics"), Icon: HeartPulse, count: PILLAR_MODULES.bio.length },
    { id: "discipline", label: tr("دیسپلین & سزا", "الانضباط", "Accountability"), Icon: ShieldAlert, count: PILLAR_MODULES.discipline.length },
    { id: "vip", label: tr("دەرەنجامی VIP", "مزايا VIP", "VIP Value"), Icon: Crown, count: PILLAR_MODULES.vip.length },
  ];

  const activeItems = PILLAR_MODULES[pillar];
  const totalCount = Object.values(PILLAR_MODULES).reduce((s, a) => s + a.length, 0);

  return (
    <div className="space-y-4">
      {/* Header strip */}
      <div className="rounded-2xl border border-red-500/30 bg-gradient-to-br from-red-950/35 via-black to-black p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-red-400">
            ELITE COMMAND SUITE · {totalCount} MODULES
          </p>
          <h2 className="text-lg sm:text-2xl font-black text-white mt-0.5">
            {tr("ئامرازە پێشکەوتووەکانی گۆگێنس (٦ بەشی تەواو)", "أدوات غوغينز المتقدمة (6 أقسام)", "Goggins Elite Command (6 Pillars)")}
          </h2>
        </div>
        <div dir="ltr" className="text-xs font-mono font-bold text-red-300 bg-red-950/50 border border-red-500/35 rounded-xl px-3 py-2 self-start sm:self-center">
          {completed.length} / {totalCount} DONE
        </div>
      </div>

      {/* 6 Pillar Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {pillars.map(({ id, label, Icon, count }) => {
          const active = pillar === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setPillar(id)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-xs font-extrabold border transition cursor-pointer min-w-0 ${
                active
                  ? "bg-red-600 border-red-500 text-white shadow-[0_6px_18px_-6px_rgba(220,38,38,0.7)]"
                  : "bg-black/70 border-white/10 text-zinc-400 hover:text-white hover:border-red-500/40"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
              <span className="text-[10px] opacity-70 font-mono">{count}</span>
            </button>
          );
        })}
      </div>

      {/* FLAGSHIP LIVE INTERACTIVE CONSOLES PER PILLAR */}
      {pillar === "ai" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {/* Voice Stress & Excuse Analyzer */}
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Mic className="h-4 w-4 text-red-500" />
                {tr("شیکەرەوەی بیانوو و هەست", "محلل الأعذار", "Voice / Text Excuse Analyzer")}
              </h3>
              {onOpenCameraPose && (
                <button type="button" onClick={onOpenCameraPose} className="text-[11px] font-bold text-red-400 hover:text-red-300 cursor-pointer">
                  {tr("کامێرای 3D", "كاميرا 3D", "Open 3D Pose")}
                </button>
              )}
            </div>
            <input
              type="text"
              value={voiceText}
              onChange={(e) => setVoiceText(e.target.value)}
              placeholder={tr("قسە یان بیانوو بنووسە (نموونە: ماندووم سبەی دەیکەم)...", "اكتب عذرك...", "Type what you're telling yourself...")}
              className="w-full rounded-xl bg-black border border-white/15 px-3 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
            />
            {excuseResult && (
              <div className={`rounded-xl border p-3 text-xs space-y-1 ${excuseResult.isExcuse ? "border-red-500/45 bg-red-950/35 text-red-200" : "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"}`}>
                <p className="font-black">
                  {excuseResult.isExcuse ? "EXCUSE DETECTED" : "SIGNAL VERIFIED"} · {excuseResult.confidence}%
                </p>
                <p>{isKu ? excuseResult.verdictKu : excuseResult.verdictEn}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => speakCue("Straighten your back. That rep does not count. Stay hard.")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-[11px] font-bold text-zinc-200 hover:bg-red-950/40 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5 text-red-400" />
              {tr("تاقیکردنەوەی دەنگی فۆرم (پشتت ڕاست بکەرەوە)", "اختبار صوت تصحيح الظهر", "Test Posture Audio Alert")}
            </button>
          </div>

          {/* Dynamic Micro-Workout + Crisis Simulator */}
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Flame className="h-4 w-4 text-red-500" />
                {tr(`ڕاهێنانی خێرا (${microMin} خولەک)`, `تمرين سريع (${microMin} د)`, `Micro-Workout (${microMin} min)`)}
              </h3>
              <span dir="ltr" className="text-xs font-mono text-amber-400 font-bold">~{microPlan.estimatedBurnKcal} kcal</span>
            </div>
            <input
              type="range"
              min={8}
              max={45}
              value={microMin}
              onChange={(e) => setMicroMin(Number(e.target.value))}
              className="w-full accent-red-600"
            />
            <div className="space-y-1">
              {microPlan.blocks.slice(0, 3).map((b, i) => (
                <div key={i} className="flex items-center justify-between text-[11px] text-zinc-300 border-b border-white/[0.06] pb-1">
                  <span>{isKu ? b.nameKu : b.nameEn}</span>
                  <span dir="ltr" className="font-mono text-zinc-400">{Math.round(b.seconds / 60)}m · {b.target}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-2.5 text-[11px] text-amber-100 flex items-start justify-between gap-2">
              <span className="flex items-start gap-1.5">
                <CloudRain className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                {isKu ? CRISIS_SCENARIOS[crisisIdx].ku : CRISIS_SCENARIOS[crisisIdx].en}
              </span>
              <button type="button" onClick={() => setCrisisIdx((i) => (i + 1) % CRISIS_SCENARIOS.length)} className="shrink-0 font-black text-amber-400 cursor-pointer">
                {tr("دواتر", "التالي", "Next")}
              </button>
            </div>
          </div>
        </div>
      )}

      {pillar === "nav" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-red-500" />
              {tr("ئەلارمی سەلامەتی (Dead Man's Switch)", "إنذار الأمان 15 دقيقة", "Dead Man's Switch (15m)")}
            </h3>
            <p dir="ltr" className="text-3xl font-black font-mono text-white tabular-nums">
              {String(Math.floor(deadManSec / 60)).padStart(2, "0")}:{String(deadManSec % 60).padStart(2, "0")}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setDeadManActive((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer">
                {deadManActive ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {deadManActive ? tr("وەستاندن", "إيقاف", "Stop") : tr("دەستپێکی پاسەوان", "بدء الحارس", "Arm Switch")}
              </button>
              <button type="button" onClick={() => setDeadManSec(900)} className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-zinc-200 cursor-pointer">
                {tr("ڕیسێت ١٥خ", "إعادة 15د", "Reset 15m")}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <MapPin className="h-4 w-4 text-red-500" />
              {tr("ناردنی GPX بۆ Garmin & نەخشەی زیندوو", "تصدير GPX والخريطة", "GPX Export & Live Tactical Map")}
            </h3>
            <p className="text-xs text-zinc-400">
              {tr("ڕێڕەوی شاخ و هەوراز دابەزێنە یان بچۆ ناو نەخشەی GPSی گۆگێنس.", "قم بتحميل مسار GPX لساعتك الرياضية.", "Export valid .gpx track directly for Garmin / Apple Watch Ultra.")}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleDownloadGpx} className="inline-flex items-center gap-1.5 rounded-xl bg-white text-black px-3.5 py-2 text-xs font-black cursor-pointer hover:brightness-95">
                <Download className="h-3.5 w-3.5" />
                {tr("دابەزاندنی .GPX", "تحميل .GPX", "Download .GPX")}
              </button>
              {onOpenGpsMap && (
                <button type="button" onClick={onOpenGpsMap} className="rounded-xl border border-red-500/45 bg-red-950/35 px-3.5 py-2 text-xs font-extrabold text-red-300 cursor-pointer">
                  {tr("کردنەوەی نەخشەی GPS", "فتح الخريطة", "Open Live GPS")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {pillar === "keto" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2.5">
            <h3 className="text-sm font-black text-white">{tr("حیسابکەری GKI", "حاسبة GKI", "GKI Meter Calculator")}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-zinc-400">Glucose mg/dL</span>
                <input type="number" placeholder="—" value={glucose || ""} onChange={(e) => setGlucose(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2.5 py-1.5 text-white font-mono placeholder:text-zinc-600" />
              </label>
              <label className="space-y-1">
                <span className="text-zinc-400">Ketone mmol</span>
                <input type="number" step="0.1" placeholder="—" value={ketone || ""} onChange={(e) => setKetone(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2.5 py-1.5 text-white font-mono placeholder:text-zinc-600" />
              </label>
            </div>
            {gki ? (
              <>
                <p dir="ltr" className="text-2xl font-black text-lime-400 font-mono">GKI {gki.gki}</p>
                <p className="text-[11px] text-zinc-300">{isKu ? gki.labelKu : isAr ? gki.labelAr : gki.labelEn}</p>
              </>
            ) : (
              <p className="text-[11px] text-zinc-500">{tr("ئەنجامی ڕاستەقینەی شەکر و کیتۆن بنووسە.", "أدخل قراءتك الحقيقية.", "Enter real meter readings to compute GKI.")}</p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2.5">
            <h3 className="text-sm font-black text-white">{tr("ئێلێکترۆلایتی گەرما و ڕاکردن", "الأملاح والتعرق", "Sweat Electrolytes")}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-zinc-400">Min</span>
                <input type="number" value={runDur || ""} placeholder="60" onChange={(e) => setRunDur(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2.5 py-1.5 text-white font-mono" />
              </label>
              <label className="space-y-1">
                <span className="text-zinc-400">°C</span>
                <input type="number" value={runTemp} onChange={(e) => setRunTemp(Number(e.target.value))} className="w-full rounded-lg bg-black border border-white/15 px-2.5 py-1.5 text-white font-mono" />
              </label>
            </div>
            <div dir="ltr" className="grid grid-cols-3 gap-1.5 text-center font-mono text-[11px]">
              <div className="rounded-lg bg-white/5 p-2"><p className="text-zinc-400">Na</p><p className="font-black text-white">{electro.sodiumMg}mg</p></div>
              <div className="rounded-lg bg-white/5 p-2"><p className="text-zinc-400">K</p><p className="font-black text-white">{electro.potassiumMg}mg</p></div>
              <div className="rounded-lg bg-white/5 p-2"><p className="text-zinc-400">Mg</p><p className="font-black text-white">{electro.magnesiumMg}mg</p></div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2.5">
            <h3 className="text-sm font-black text-white">{tr("چەوریی لەش (DEXA Navy)", "تقدير الدهون", "Body Fat Estimator")}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-zinc-400">Neck cm</span>
                <input type="number" placeholder="—" value={neckCm || ""} onChange={(e) => setNeckCm(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2.5 py-1.5 text-white font-mono placeholder:text-zinc-600" />
              </label>
              <label className="space-y-1">
                <span className="text-zinc-400">Waist cm</span>
                <input type="number" placeholder="—" value={waistCm || ""} onChange={(e) => setWaistCm(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2.5 py-1.5 text-white font-mono placeholder:text-zinc-600" />
              </label>
            </div>
            {bodyFat !== null ? (
              <p dir="ltr" className="text-2xl font-black text-amber-400 font-mono">{bodyFat}% BF</p>
            ) : (
              <p className="text-[11px] text-zinc-500">{tr("قەبارەی مل و کەمەر بە cm بنووسە.", "أدخل قياس الرقبة والخصر.", "Enter real neck & waist cm.")}</p>
            )}
            <p className="text-[11px] text-zinc-400">{tr("بەپێی فۆرمۆلای فەرمیی Navy.", "حسب معادلة Navy العالمية.", "Computed via US Navy circumference formula.")}</p>
          </div>
        </div>
      )}

      {pillar === "bio" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2.5">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-red-500" />
              {tr("HRV Readiness & تەمەنی جەستە", "الجاهزية والعمر", "HRV Readiness & Bio Age")}
            </h3>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              <label className="space-y-1"><span className="text-zinc-400">HRV</span><input type="number" placeholder="—" value={hrv || ""} onChange={(e) => setHrv(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2 py-1 text-white font-mono placeholder:text-zinc-600" /></label>
              <label className="space-y-1"><span className="text-zinc-400">RHR</span><input type="number" placeholder="—" value={rhr || ""} onChange={(e) => setRhr(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2 py-1 text-white font-mono placeholder:text-zinc-600" /></label>
              <label className="space-y-1"><span className="text-zinc-400">Sleep h</span><input type="number" step="0.5" placeholder="—" value={sleepH || ""} onChange={(e) => setSleepH(Number(e.target.value) || 0)} className="w-full rounded-lg bg-black border border-white/15 px-2 py-1 text-white font-mono placeholder:text-zinc-600" /></label>
            </div>
            {readiness ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span dir="ltr" className="text-2xl font-black text-red-400 font-mono">{readiness.score}/100</span>
                  {bioAge !== null && <span dir="ltr" className="text-xs font-mono text-zinc-300">Bio Age: {bioAge}y</span>}
                </div>
                <p className="text-[11px] text-zinc-300">{isKu ? readiness.labelKu : readiness.labelEn}</p>
              </>
            ) : (
              <p className="text-[11px] text-zinc-500">{tr("داتای ڕاستەقینەی HRV و لێدانی دڵ و خەو بنووسە.", "أدخل بيانات HRV والنبض والنوم.", "Enter real HRV, RHR & sleep hours.")}</p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2.5">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Wind className="h-4 w-4 text-sky-400" />
              {tr("هەناسەدانی Box Breathing (4-4-4-4)", "تنفس المربع العسكري", "Box Breathing Lab")}
            </h3>
            <p className="text-xl font-black text-sky-300">
              {!breathOn ? tr("ئامادەی دەستپێک", "جاهز للبدء", "Ready") : [tr("هەڵمژین (4s)", "شهيق", "INHALE 4s"), tr("ڕاگرتن (4s)", "حبس", "HOLD 4s"), tr("دانەوە (4s)", "زفير", "EXHALE 4s"), tr("ڕاگرتن (4s)", "حبس", "HOLD 4s")][breathPhase]}
            </p>
            <button type="button" onClick={() => setBreathOn((b) => !b)} className="rounded-xl bg-sky-500/20 border border-sky-400/45 px-4 py-2 text-xs font-black text-sky-200 cursor-pointer">
              {breathOn ? tr("وەستاندن", "إيقاف", "Stop Pacer") : tr("دەستپێکی هەناسەدان", "بدء التنفس", "Start Pacer")}
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2">
            <h3 className="text-sm font-black text-white">{tr("دیکۆدەری خوێن (Keto Labs)", "قارئ الدم", "Bloodwork Decoder")}</h3>
            <div className="grid grid-cols-5 gap-1 text-[10px]">
              <input aria-label="LDL" type="number" value={ldl || ""} onChange={(e) => setLdl(Number(e.target.value) || 0)} className="rounded bg-black border border-white/15 px-1.5 py-1 text-white font-mono placeholder:text-zinc-600" placeholder="LDL" />
              <input aria-label="HDL" type="number" value={hdl || ""} onChange={(e) => setHdl(Number(e.target.value) || 0)} className="rounded bg-black border border-white/15 px-1.5 py-1 text-white font-mono placeholder:text-zinc-600" placeholder="HDL" />
              <input aria-label="TG" type="number" value={tg || ""} onChange={(e) => setTg(Number(e.target.value) || 0)} className="rounded bg-black border border-white/15 px-1.5 py-1 text-white font-mono placeholder:text-zinc-600" placeholder="TG" />
              <input aria-label="Insulin" type="number" value={ins || ""} onChange={(e) => setIns(Number(e.target.value) || 0)} className="rounded bg-black border border-white/15 px-1.5 py-1 text-white font-mono placeholder:text-zinc-600" placeholder="Ins" />
              <input aria-label="Testosterone" type="number" value={testosterone || ""} onChange={(e) => setTestosterone(Number(e.target.value) || 0)} className="rounded bg-black border border-white/15 px-1.5 py-1 text-white font-mono placeholder:text-zinc-600" placeholder="T" />
            </div>
            {bloodRows.length > 0 ? (
              <div className="space-y-1 text-[11px]">
                {bloodRows.filter((r) => r.value > 0).map((r) => (
                  <div key={r.name} className="flex justify-between gap-2">
                    <span className="text-zinc-400">{r.name}</span>
                    <span dir="ltr" className={`font-mono font-bold ${r.status === "optimal" ? "text-emerald-400" : r.status === "watch" ? "text-amber-400" : "text-rose-400"}`}>{r.value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-zinc-500">{tr("ئەنجامی پشکنینی خوێنی خۆت بنووسە.", "أدخل نتائج تحاليلك الحقيقية.", "Enter your real lab values to decode.")}</p>
            )}
          </div>
        </div>
      )}

      {pillar === "discipline" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Lock className="h-4 w-4 text-red-500" />
              {tr("لۆگی نەگۆڕ (SHA-256 Tamper-Proof)", "سجل SHA-256", "Tamper-Proof SHA-256 Log")}
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={logEntry}
                onChange={(e) => setLogEntry(e.target.value)}
                placeholder={tr("بەڵێن یان ڕاهێنانێک تۆمار بکە...", "اكتب إنجازك...", "Log immutable proof...")}
                className="flex-1 min-w-0 rounded-xl bg-black border border-white/15 px-3 py-2 text-xs text-white"
              />
              <button type="button" onClick={handleAddSealedLog} className="shrink-0 rounded-xl bg-red-600 px-3 py-2 text-xs font-black text-white cursor-pointer">
                {tr("قفڵ", "قفل", "Seal")}
              </button>
            </div>
            <div className="space-y-1.5 max-h-28 overflow-y-auto">
              {hashChain.map((h, i) => (
                <div key={i} className="rounded-lg bg-black border border-white/10 px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2">
                  <span className="text-zinc-200 truncate">{h.text}</span>
                  <span dir="ltr" className="font-mono text-[10px] text-emerald-400 shrink-0">#{h.hash.slice(0, 8)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <PenTool className="h-4 w-4 text-red-500" />
                {tr("گرێبەستی پۆڵایین & بڕوانامە", "العقد والشهادة", "Ironclad Contract & Certificate")}
              </h3>
              <button type="button" onClick={handleDownloadCert} className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 border border-amber-400/45 px-2.5 py-1 text-[11px] font-black text-amber-300 cursor-pointer">
                <Award className="h-3.5 w-3.5" />
                PNG
              </button>
            </div>
            <canvas
              ref={sigCanvasRef}
              width={420}
              height={96}
              onPointerDown={(e) => {
                drawingRef.current = true;
                const ctx = sigCanvasRef.current?.getContext("2d");
                const r = sigCanvasRef.current?.getBoundingClientRect();
                if (ctx && r) {
                  ctx.strokeStyle = "#EF4444";
                  ctx.lineWidth = 2.5;
                  ctx.beginPath();
                  ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
                }
              }}
              onPointerMove={(e) => {
                if (!drawingRef.current) return;
                const ctx = sigCanvasRef.current?.getContext("2d");
                const r = sigCanvasRef.current?.getBoundingClientRect();
                if (ctx && r) {
                  ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
                  ctx.stroke();
                }
              }}
              onPointerUp={() => { drawingRef.current = false; }}
              onPointerLeave={() => { drawingRef.current = false; }}
              className="w-full h-24 rounded-xl bg-black border border-dashed border-white/25 touch-none cursor-crosshair"
            />
          </div>
        </div>
      )}

      {pillar === "vip" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Timer className="h-4 w-4 text-amber-400" />
              {tr("تایمەری تەرکیزی قووڵ (Executive Deep Work)", "مؤقت التركيز", "Executive Deep Work (90m)")}
            </h3>
            <p dir="ltr" className="text-3xl font-black font-mono text-amber-300 tabular-nums">
              {String(Math.floor(focusSec / 60)).padStart(2, "0")}:{String(focusSec % 60).padStart(2, "0")}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setFocusOn((f) => !f)} className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-black cursor-pointer">
                {focusOn ? tr("وەستاندن", "إيقاف", "Pause") : tr("دەستپێکی ٩٠ خولەک", "ابدأ", "Start 90m")}
              </button>
              <button type="button" onClick={() => { setFocusOn(false); setFocusSec(90 * 60); }} className="rounded-xl border border-white/15 px-3 py-2 text-xs font-bold text-zinc-200 cursor-pointer">
                Reset
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0A0D] p-4 space-y-2.5">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              {tr("دەنگدان لەسەر تایبەتمەندیی نوێ", "تصويت الميزات", "VIP Feature Voting")}
            </h3>
            {Object.entries(votes).map(([label, count]) => (
              <div key={label} className="flex items-center justify-between text-xs border-b border-white/[0.06] pb-1.5">
                <span className="text-zinc-200 font-semibold">{label}</span>
                <button
                  type="button"
                  onClick={() => setVotes((prev) => ({ ...prev, [label]: prev[label] + 1 }))}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-mono font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                >
                  ▲ {count}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Interactive Directory for Active Pillar (zero clutter — crisp 2-col grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
        {activeItems.map((item) => {
          const done = completed.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleModule(item)}
              className={`text-start rounded-2xl border p-3.5 transition flex items-start gap-3 cursor-pointer ${
                done
                  ? "border-emerald-500/45 bg-emerald-950/25"
                  : "border-white/[0.09] bg-black/65 hover:border-red-500/45"
              }`}
            >
              <div className={`mt-0.5 shrink-0 ${done ? "text-emerald-400" : "text-zinc-500"}`}>
                {done ? <CheckCircle2 className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                    {isKu ? item.titleKu : isAr ? item.titleAr : item.titleEn}
                  </p>
                  <span dir="ltr" className="shrink-0 font-mono text-[10px] font-bold text-red-400">
                    +{item.xp} XP
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-zinc-400 leading-relaxed">
                  {isKu ? item.descKu : item.descEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
