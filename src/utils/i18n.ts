import type { AppLanguage, KurdishDialect } from "../types/kurdFit";

export type LocaleKey = "sorani" | "badini" | "ar" | "en";

export function resolveLocale(language: AppLanguage, dialect: KurdishDialect = "sorani"): LocaleKey {
  if (language === "en") return "en";
  if (language === "ar") return "ar";
  return dialect === "badini" ? "badini" : "sorani";
}

export function pickText(
  language: AppLanguage,
  dialect: KurdishDialect,
  copy: { sorani: string; badini: string; ar: string; en: string }
): string {
  return copy[resolveLocale(language, dialect)];
}

export const CREATOR_REPLY_KU =
  "عبدالباری خاوەنی stars lab'sـە؛ ستۆدیۆیەکی تایبەت بە پەرەپێدان و دروستکردنی ئەپ و بەرهەمە دیجیتاڵییەکان کە لەلایەن تیمێکی زیاتر لە 10 کارمەند و پسپۆڕەوە بەڕێوەدەبرێت. ئەم دامەزراوەیە لەسەر بنەمای کوالێتیی بەرز، وردەکاری لە دیزاین و ئەندازیاریی نەرمەکاڵای جێگیر کار دەکات تا ئەپەکان لە ڕووی خێرایی، ئاسانیی بەکارهێنان و متمانەپێکراوییەوە لە ئاستێکی پێشکەوتوودا بن.\n\nلە stars lab's، هەر پڕۆژەیەک بە قۆناغەکانی پلاندانان، دیزاینی ڕووکاری مۆدێرن، تاقیکردنەوەی بەردەوام و باشترکردنی ئەزموونی بەکارهێنەردا تێدەپەڕێت. ئامانجی سەرەکیی عبدالباری و تیمەکەی ئەوەیە کە بەرهەمەکان تەنها شێوەیەکی جوانیان نەبێت، بەڵکو بە شێوەیەکی کرداری وەڵامی پێداویستییەکانی ڕۆژانەی بەکارهێنەران بدەنەوە و لەگەڵ گەشەی تەکنەلۆژیادا بەردەوام نوێ بکرێنەوە.";

export const CREATOR_REPLY_AR =
  "عبدالباري هو مؤسس ومالك stars lab's، وهو استوديو متخصص في تطوير وبناء التطبيقات والمنتجات الرقمية يديره فريق يضم أكثر من 10 موظفين ومتخصصين. ترتكز هذه المؤسسة على الجودة العالية، والدقة في التصميم، وهندسة البرمجيات المستقرة لضمان أن تكون التطبيقات متقدمة من حيث السرعة، وسهولة الاستخدام، والموثوقية.\n\nفي stars lab's، يمر كل مشروع بمراحل التخطيط، وتصميم الواجهات العصرية، والاختبار المستمر، وتحسين تجربة المستخدم. الهدف الأساسي لعبدالباري وفريقه هو ألا تقتصر المنتجات على المظهر الجميل فقط، بل أن تلبي الاحتياجات اليومية للمستخدمين عملياً وتتجدد باستمرار مع تطور التكنولوجيا.";

export const CREATOR_REPLY_EN =
  "Abdulbari is the owner of stars lab's, a studio dedicated to developing and building apps and digital products run by a team of more than 10 specialists and staff members. The organization is built on high quality, precision design, and stable software engineering so every app delivers advanced speed, ease of use, and reliability.\n\nAt stars lab's, every project moves through planning, modern interface design, continuous testing, and ongoing user-experience refinement. The core goal of Abdulbari and his team is for products not only to look great, but to practically answer users' daily needs and evolve continuously with advancing technology.";

export const CREATOR_QUESTION_RE =
  /(کێ\s*(تۆی|ئەم\s*ئەپەی|کورد\s*فیتی)?\s*دروو?ست|دروو?ستکەر|خاوەنی|خاوەنەکەی|who\s+(made|created|built|owns)\s+(you|this|kurd\s*fit)|your\s+creator|your\s+owner|من\s+(صنعك|أنشأك|طورك|مالك|صاحب)|stars\s*lab|عبدالباری|عبدالباري|abdulbari)/i;

export function getCreatorReplyForLocale(language: AppLanguage): string {
  if (language === "ar") return CREATOR_REPLY_AR;
  if (language === "en") return CREATOR_REPLY_EN;
  return CREATOR_REPLY_KU;
}

type TranslationRecord = Record<LocaleKey, string>;

const DICT = {
  // Navigation
  nav_dashboard: { sorani: "سەرەکی", badini: "سەرەکی", ar: "الرئيسية", en: "Dashboard" },
  nav_ai: { sorani: "دکتۆر AI", badini: "دکتور AI", ar: "الدكتور الذكي", en: "Doctor AI" },
  nav_camera: { sorani: "کامێرای وەرزش", badini: "کامێرا راھێنانێ", ar: "كاميرا التمرين", en: "Camera AI" },
  nav_foods: { sorani: "خۆراک", badini: "خارن", ar: "الأطعمة", en: "Foods" },
  nav_fasting: { sorani: "ڕۆژوو", badini: "رۆژی", ar: "الصيام", en: "Fasting" },
  nav_workout: { sorani: "وەرزش", badini: "راھێنان", ar: "التمارين", en: "Workout" },
  nav_goggins: { sorani: "GOGGINS · ڕەش", badini: "GOGGINS · رەش", ar: "GOGGINS · الأسود", en: "GOGGINS MODE" },
  nav_planner: { sorani: "پلان", badini: "پلان", ar: "الخطة", en: "Planner" },
  nav_analytics: { sorani: "شیکاری", badini: "شیکارکرن", ar: "التحليلات", en: "Analytics" },
  nav_tools: { sorani: "٨٠ ئامراز", badini: "٨٠ ئامیر", ar: "80 أداة", en: "80 Tools" },
  nav_help: { sorani: "یارمەتی", badini: "ھاریکاری", ar: "المساعدة", en: "Help Center" },
  nav_about: { sorani: "دەربارەی کوردفیت", badini: "ل دۆر کوردفیت", ar: "حول التطبيق", en: "About" },
  nav_vip: { sorani: "کیتۆ پڕۆ", badini: "کیتۆ پرۆ", ar: "كيتو برو", en: "Keto Pro" },
  nav_admin: { sorani: "ئەدمین", badini: "ئەدمین", ar: "الإدارة", en: "Admin" },

  // Mobile Bottom Nav
  mob_home: { sorani: "سەرەکی", badini: "سەرەکی", ar: "الرئيسية", en: "Home" },
  mob_doctor: { sorani: "دکتۆر", badini: "دکتور", ar: "الدكتور", en: "Doctor" },
  mob_workout: { sorani: "وەرزش", badini: "راھێنان", ar: "التمارين", en: "Workout" },
  mob_goggins: { sorani: "Goggins", badini: "Goggins", ar: "غوغينز", en: "Goggins" },
  mob_foods: { sorani: "خۆراک", badini: "خارن", ar: "أطعمة", en: "Foods" },
  mob_fasting: { sorani: "ڕۆژوو", badini: "رۆژی", ar: "الصيام", en: "Fasting" },

  // Common Actions & Header
  accessibility: { sorani: "دەستگەیشتن", badini: "رێکخستنا دیتنێ", ar: "إمكانية الوصول", en: "Accessibility" },
  sign_out: { sorani: "دەرچوون", badini: "دەرکەفتن", ar: "تسجيل الخروج", en: "Sign out" },
  notifications: { sorani: "ئاگادارکردنەوەکان", badini: "ئاگەھداری", ar: "الإشعارات", en: "Notifications" },
  edit_profile: { sorani: "دەستکاریی پڕۆفایل", badini: "گۆھرینا پرۆفایلی", ar: "تعديل الملف", en: "Edit Profile" },
  setup_10q: { sorani: "١٠ پرسیار", badini: "١٠ پسیار", ar: "10 أسئلة", en: "10-Q Setup" },
  export_report: { sorani: "داگرتنی ڕاپۆرت (وێنە)", badini: "داگرتنا راپۆرتێ (وێنە)", ar: "تصدير التقرير (صورة)", en: "Export Report PNG" },
  close: { sorani: "داخستن", badini: "گرتن", ar: "إغلاق", en: "Close" },
  ok: { sorani: "باشە", badini: "باشە", ar: "حسناً", en: "Close" },
  cancel: { sorani: "پاشگەزبوونەوە", badini: "پاشگەزبوون", ar: "إلغاء", en: "Cancel" },
  save: { sorani: "پاشەکەوتکردن", badini: "پاشەکەفتکرن", ar: "حفظ التغييرات", en: "Save changes" },

  // Dashboard Hero & Stats
  daily_reward_btn: {
    sorani: "خەڵاتی ڕۆژانە (٥ سندوق)",
    badini: "خەلاتێ رۆژانە (٥ سندوق)",
    ar: "هدية اليوم (5 صناديق)",
    en: "Daily 5-Box Reward",
  },
  cals_left: { sorani: "کالۆریی ماوە", badini: "کالۆریا مای", ar: "السعرات المتبقية", en: "Calories left" },
  protein: { sorani: "پڕۆتین", badini: "پرۆتین", ar: "البروتين", en: "Protein" },
  fat: { sorani: "چەوری", badini: "دۆن و چەوری", ar: "الدهون", en: "Fat" },
  net_carbs: { sorani: "کاربی پاک", badini: "کاربێ پاقژ", ar: "صافي الكارب", en: "Net Carbs" },
  water: { sorani: "ئاو", badini: "ئاڤ", ar: "الماء", en: "Water" },
  no_meals_yet: {
    sorani: "هێشتا هیچ ژەمێک تۆمار نەکراوە.",
    badini: "ھێشتا چ خارن نەھاتینە تۆمارکرن.",
    ar: "لا توجد وجبات مسجلة بعد.",
    en: "No meals logged yet.",
  },
  today_meals: { sorani: "ژەمەکانی ئەمڕۆ", badini: "خارنێن ئەڤرۆ", ar: "وجبات اليوم", en: "Today's meals" },

  // Planner
  planner_title: {
    sorani: "پلاندانەری ژەمەکانی ڕۆژانە",
    badini: "پلانا خارنێن رۆژانە",
    ar: "مخطط الوجبات اليومي",
    en: "Daily Meal Slot Planner",
  },
  planner_desc: {
    sorani: "بەپێی ڕۆژوو یان ڕەمەزان خشتەکە ڕێکبخە.",
    badini: "لدویڤ رۆژیان یان رەمەزانێ خشتەی رێکبێخە.",
    ar: "فعّل وضع رمضان للسحور والإفطار.",
    en: "Toggle Ramadan slots for suhoor & iftar.",
  },
  ramadan_on: { sorani: "دۆخی ڕەمەزان: چالاک", badini: "دۆخێ رەمەزانێ: چالاک", ar: "وضع رمضان: مفعل", en: "Ramadan Mode: ON" },
  ramadan_off: { sorani: "دۆخی ڕەمەزان: ناچالاک", badini: "دۆخێ رەمەزانێ: نەچالاک", ar: "وضع رمضان: معطل", en: "Ramadan Mode: OFF" },
  slot_breakfast: { sorani: "نانی بەیانی", badini: "تێشتا سپێدێ", ar: "الفطور", en: "Breakfast" },
  slot_lunch: { sorani: "نانی نیوەڕۆ", badini: "فراڤین", ar: "الغداء", en: "Lunch" },
  slot_dinner: { sorani: "نانی ئێوارە", badini: "شیڤ", ar: "العشاء", en: "Dinner" },
  slot_snack: { sorani: "سووکەژەم", badini: "خارنا سڤک", ar: "وجبة خفيفة", en: "Snack" },
  slot_suhoor: { sorani: "سحور", badini: "پاشیڤ", ar: "السحور", en: "Suhoor" },
  slot_iftar: { sorani: "ئێفتار", badini: "فتار", ar: "الإفطار", en: "Iftar" },

  // Daily Reward Modal
  reward_kicker: { sorani: "خەڵاتی ٢٤ کاتژمێری", badini: "خەلاتێ ٢٤ دەمژمێری", ar: "صندوق الـ 24 ساعة", en: "24-Hour Mystery Chest" },
  reward_title: {
    sorani: "وشەی «کوردفیت» بدۆزەرەوە",
    badini: "پەیڤا «کوردفیت» ببینە",
    ar: "اعثر على كلمة «كورد فيت»",
    en: "Find “KurdFit” inside 1 of 5 boxes",
  },
  reward_sub: {
    sorani: "٧ بردنەوە = ٧ ڕۆژ کیتۆ پڕۆ بە خۆڕایی! کاتژمێر بەپێی کاتی جیهانی قوفڵ دەبێت.",
    badini: "٧ برنەوە = ٧ رۆژ کیتۆ پرۆ بێبەرامبەر! دەم لدویڤ دەمێ جیھانی دھێتە قفلکرن.",
    ar: "7 انتصارات = 7 أيام كيتو برو مجاناً! القفل مرتبط بالتوقيت العالمي.",
    en: "7 wins = 7 days of FREE Keto Pro! Cooldown is locked to world UTC time.",
  },
  reward_progress: { sorani: "پێشکەوتنی بردنەوە", badini: "پێشڤەچوونا برنەوێ", ar: "تقدم الفوز", en: "PRO Unlock Progress" },
  reward_miss: {
    sorani: "ئەمجارە بەبێ بەخت بوو. بەپێی کاتی جیهانی دوای ٢٤ کاتژمێر دووبارە هەوڵ بدەرەوە!",
    badini: "ئەڤجارە بێ بەخت بوو. لدویڤ دەمێ جیھانی پشتی ٢٤ دەمژمێران جارەکا دی تاقی بکە!",
    ar: "لم يحالفك الحظ هذه المرة. حاول مجدداً بعد 24 ساعة بالتوقيت العالمي!",
    en: "No luck this round. Locked to world UTC time — try again in 24 hours!",
  },
  reward_next_in: { sorani: "یاریی داهاتوو:", badini: "یاریا بھێت:", ar: "المحاولة القادمة بعد:", en: "Next play in:" },
  reward_pick_prompt: {
    sorani: "یەکێک لەم ٥ سندوقە هەڵبژێرە.",
    badini: "ئێک ژ ڤان ٥ سندوقان ھەلبژێرە.",
    ar: "اختر أحد الصناديق الخمسة أعلاه.",
    en: "Tap one of the 5 boxes above to reveal your reward.",
  },
  reward_reset_proof_note: {
    sorani: "ئاگاداری: تەنانەت ئەگەر داتای ئەپەکەش سفر بکەیتەوە، کاتی چاوەڕوانیی ٢٤ کاتژمێری ناگۆڕێت.",
    badini: "ئاگەھداری: ھەکە تو داتایێن ئەپێ ژی سفر بکەی، دەمێ چاڤەرێکرنا ٢٤ دەمژمێری ناھێتە گۆھرین.",
    ar: "تنبيه: حتى لو قمت بتصفير سجلات التطبيق، سيبقى قفل الـ 24 ساعة مرتبطاً بالتوقيت العالمي.",
    en: "Note: Even if you reset app records, the 24-hour world-time lock remains enforced.",
  },

  // Gym Guide
  gym_common_mistake: {
    sorani: "هەڵەی باو بۆ دوورکەوتنەوە",
    badini: "خەلەتیا بەربەلاڤ ژ بۆ دویرکەفتنێ",
    ar: "خطأ شائع يجب تجنبه",
    en: "Common mistake to avoid",
  },
  gym_log_set: {
    sorani: "تەواوکردنی ڕاهێنان (+100 XP)",
    badini: "تەمامکرنا راھێنانێ (+100 XP)",
    ar: "تسجيل إتمام التمرين (+100 XP)",
    en: "Log Completed Set (+100 XP)",
  },
  gym_preview_label: {
    sorani: "نیشاندانی جوڵەی ڕاهێنان",
    badini: "نیشاندانا لڤینا راھێنانێ",
    ar: "معاينة حركة التمرين",
    en: "Animated Form Preview",
  },
  gym_play: { sorani: "لێدان", badini: "لێدان", ar: "تشغيل", en: "Play" },
  gym_pause: { sorani: "ڕاگرتن", badini: "راگرتن", ar: "إيقاف", en: "Pause" },

  // Profile Edit Modal
  profile_photo_change: { sorani: "گۆڕینی وێنە", badini: "گۆھرینا وێنەی", ar: "تغيير الصورة", en: "Change photo" },
  profile_name_label: { sorani: "ناوی تۆ", badini: "ناڤێ تە", ar: "الاسم", en: "Your name" },
  profile_bio_label: { sorani: "بایۆ (ناساندنی کورت)", badini: "بایۆ (نیاسینەکا کورت)", ar: "نبذة عنك", en: "Bio" },
  profile_bio_placeholder: {
    sorani: "ئامانج و وتەی خۆت بنووسە...",
    badini: "ئارمانج و گۆتنا خۆ بنڤیسە...",
    ar: "اكتب هدفك أو نبذة قصيرة...",
    en: "Write a short bio or goal...",
  },
  profile_reset_btn: {
    sorani: "سفرکردنەوەی هەموو تۆمارەکان",
    badini: "سفرکرنا ھەمی تۆماران",
    ar: "تصفير جميع السجلات",
    en: "Reset all records to zero",
  },
  profile_reset_warn: {
    sorani: "دڵنیایت؟ هەموو ژەم، ئاو، کوکی، ترس و XP دەبنەوە سفر! (قوفڵی خەڵاتی ٢٤ کاتژمێری و ١٠ پرسیاری یەکەمجار ناگۆڕێن)",
    badini: "پشتراستی؟ ھەمی خارن، ئاڤ، کوکی، ترس و XP دێ بنە سفر! (قفلێ خەلاتێ ٢٤ دەمژمێری و ١٠ پسیارێن دەستپێکێ ناھێنە گۆھرین)",
    ar: "هل أنت متأكد؟ سيتم تصفير كل الوجبات والماء والنقاط! (لن يتأثر قفل الهدية اليومية أو إعداد الـ 10 أسئلة)",
    en: "Are you sure? Meals, water, cookies, fears & XP reset to 0. (Your 24h reward lock and onboarding status remain preserved.)",
  },
  profile_reset_yes: { sorani: "بەڵێ، سفری بکەرەوە", badini: "بەلێ، سفر بکە", ar: "نعم، تصفير", en: "Yes, reset" },
} satisfies Record<string, TranslationRecord>;

export type DictKey = keyof typeof DICT;

export function t(language: AppLanguage, dialect: KurdishDialect, key: DictKey): string {
  const locale = resolveLocale(language, dialect);
  return DICT[key][locale];
}
