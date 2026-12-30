// Pure logic & complete catalogs for David Goggins Mode & Tactical Studio.
// Includes age/level calibration, dual ranking systems, 13 camera exercises,
// all 100 Goggins features, all 107 Tactical Studio features, 5 Brutal Truths,
// 2 Hotel Workouts, and 3 Grit Stories.

export type GogginsLevel = "beginner" | "intermediate" | "advanced";
export type GogginsGoal = "endurance" | "fat_loss" | "mental_strength";

export interface GogginsAgeCalibration {
  ageBracket: "13-17" | "18-35" | "36-49" | "50+";
  labelKu: string;
  labelEn: string;
  intensityFactor: number;
  restSeconds: number;
  deloadEveryWeeks: number;
  basePushupsTarget: number;
  maxHeartRateHint: number;
  safetyNoteKu: string;
  briefingKu: string;
}

export function getAgeCalibration(
  ageRaw: number,
  level: GogginsLevel = "intermediate",
  goal: GogginsGoal = "mental_strength"
): GogginsAgeCalibration {
  const age = Math.max(13, Math.min(95, Math.round(ageRaw || 25)));
  const levelFactor = level === "beginner" ? 0.7 : level === "advanced" ? 1.25 : 1.0;
  const goalBonus = goal === "endurance" ? 1.1 : goal === "fat_loss" ? 1.05 : 1.0;
  const maxHeartRateHint = Math.max(120, Math.round(208 - 0.7 * age));

  if (age <= 17) {
    return {
      ageBracket: "13-17",
      labelKu: "گەنجی سەرەتایی (١٣–١٧ ساڵ)",
      labelEn: "Youth Builder (13–17)",
      intensityFactor: Math.round(0.7 * levelFactor * 100) / 100,
      restSeconds: 75,
      deloadEveryWeeks: 3,
      basePushupsTarget: Math.round(45 * levelFactor * goalBonus),
      maxHeartRateHint,
      safetyNoteKu: "فۆرم پێش قورسایی و ژمارە؛ بەلانیکەم ٨–٩ کاتژمێر خەو و پشووی نێوان سێتەکان بپارێزە.",
      briefingKu: "ئەمڕۆ بناغەی جەستە و مێشکت بە فۆرمی دروست و دیسپلینی ڕۆژانە دروست بکە!",
    };
  }
  if (age <= 35) {
    return {
      ageBracket: "18-35",
      labelKu: "لووتکەی وزە (١٨–٣٥ ساڵ)",
      labelEn: "Peak Output (18–35)",
      intensityFactor: Math.round(1.0 * levelFactor * 100) / 100,
      restSeconds: 45,
      deloadEveryWeeks: 4,
      basePushupsTarget: Math.round(100 * levelFactor * goalBonus),
      maxHeartRateHint,
      safetyNoteKu: "توانای بەرگەگرتنت لە لووتکەدایە؛ سەرنجی خەو، خوێ و ئەلیکترۆلایت بدە لە کاتی ڕاهێنانی توند.",
      briefingKu: "بێ بەهانە! یاسای ٤٠٪ بشکێنە و زیاتر لەوەی مێشکت ڕێگەی پێ دەدات ئەنجام بدە.",
    };
  }
  if (age <= 49) {
    return {
      ageBracket: "36-49",
      labelKu: "پێگەیشتووی بەهێز (٣٦–٤٩ ساڵ)",
      labelEn: "Iron Prime (36–49)",
      intensityFactor: Math.round(0.9 * levelFactor * 100) / 100,
      restSeconds: 60,
      deloadEveryWeeks: 3,
      basePushupsTarget: Math.round(80 * levelFactor * goalBonus),
      maxHeartRateHint,
      safetyNoteKu: "١٠ خولەک گەرمکردنی جومگەکان پێش هەر مەشقێک و چاودێریی لێدانی دڵ بپارێزە.",
      briefingKu: "بەهێزی ڕاستەقینە بەردەوامییە — زیرەکانە و بێ پاشگەزبوونەوە مەشق بکە!",
    };
  }
  return {
    ageBracket: "50+",
    labelKu: "ژیری و خۆڕاگریی باڵا (٥٠+ ساڵ)",
    labelEn: "Master Resilience (50+)",
    intensityFactor: Math.round(0.75 * levelFactor * 100) / 100,
    restSeconds: 75,
    deloadEveryWeeks: 2,
    basePushupsTarget: Math.round(60 * levelFactor * goalBonus),
    maxHeartRateHint,
    safetyNoteKu: "جومگە و دڵ بپارێزە؛ هەناسەی ڕێک، ئاوی زۆر و پشووی چاکبوونەوە بنەمای سەرکەوتنن.",
    briefingKu: "ئەزموون و خۆڕاگریت چەکە گەورەکەتە — هەموو ڕۆژێک هەنگاوێک بەهێزتر بە!",
  };
}

export interface RankTier {
  minScore: number;
  titleKu: string;
  titleEn: string;
  badge: string;
}

export const DISCIPLINE_RANKS_KU: RankTier[] = [
  { minScore: 0, titleKu: "سەربازی نوێ", titleEn: "Recruit", badge: "01" },
  { minScore: 250, titleKu: "پابەندی ڕۆژانە", titleEn: "Disciplined", badge: "02" },
  { minScore: 800, titleKu: "تێپەڕێنەری سنوور", titleEn: "40% Breaker", badge: "03" },
  { minScore: 2000, titleKu: "هەڵگری بەلەم", titleEn: "Boat Crew", badge: "04" },
  { minScore: 4500, titleKu: "سەختی پۆڵایین", titleEn: "Calloused Mind", badge: "05" },
  { minScore: 9000, titleKu: "جەنگاوەری نائاسایی", titleEn: "Uncommon Warrior", badge: "06" },
];

export const MILITARY_RANKS_KU: RankTier[] = [
  { minScore: 0, titleKu: "سەربازی نوێ (قۆناغی ١)", titleEn: "Recruit (Stage 1)", badge: "M1" },
  { minScore: 300, titleKu: "ڕاکەری بەرەبەیان (قۆناغی ٢)", titleEn: "Dawn Runner (Stage 2)", badge: "M2" },
  { minScore: 900, titleKu: "تێپەڕێنەری ٤٠٪ (قۆناغی ٣)", titleEn: "40% Breaker (Stage 3)", badge: "M3" },
  { minScore: 2000, titleKu: "سەرۆکی بەلەم (قۆناغی ٤)", titleEn: "Boat Crew Leader (Stage 4)", badge: "M4" },
  { minScore: 4500, titleKu: "مێشکی پۆڵایین (قۆناغی ٥)", titleEn: "Calloused Mind (Stage 5)", badge: "M5" },
  { minScore: 8500, titleKu: "جەنگاوەری ئاسنین (باڵا)", titleEn: "Iron Warrior (Apex)", badge: "M6" },
];

export function getRankInfo(score: number, ranks: RankTier[]) {
  const safeScore = Math.max(0, Math.round(score));
  let current = ranks[0];
  let next: RankTier | null = ranks[1] ?? null;
  for (let i = 0; i < ranks.length; i++) {
    if (safeScore >= ranks[i].minScore) {
      current = ranks[i];
      next = ranks[i + 1] ?? null;
    }
  }
  const progressPct = next
    ? Math.min(100, Math.round(((safeScore - current.minScore) / (next.minScore - current.minScore)) * 100))
    : 100;
  return { score: safeScore, current, next, progressPct };
}

export function getDisciplineRankInfo(totalReps: number, streakDays: number) {
  return getRankInfo(totalReps + streakDays * 50, DISCIPLINE_RANKS_KU);
}

export const CAMERA_EXERCISE_IDS = [
  "pushups",
  "squats",
  "plank",
  "burpees",
  "lunges",
  "situps",
  "mountain_climbers",
  "jumping_jacks",
  "wall_sit",
  "pullups",
  "pike_pushups",
  "high_knees",
  "glute_bridge",
] as const;

export interface GogginsCatalogItem {
  id: string;
  num: number;
  group: string;
  titleKu: string;
  descKu: string;
}

const F = (num: number, id: string, group: string, titleKu: string, descKu: string): GogginsCatalogItem => ({
  id,
  num,
  group,
  titleKu,
  descKu,
});

export const GOGGINS_100_FEATURES: GogginsCatalogItem[] = [
  // Category 1 (1–25)
  F(1, "cam_body_pose", "physical", "شوێنپێهەڵگرتنی جەستە بە کامێرای AI", "MediaPipe Pose بێ فێڵ"),
  F(2, "cond_4x4x48", "physical", "تەحەدای 4x4x48", "١٢ قۆناغ — ٤ میل هەر ٤ کاتژمێر"),
  F(3, "phys_pullup_4000", "physical", "تۆماری ٤,٠٠٠ بارفیکس", "بەرەو ژمارە پێوانەییەکەی گۆگێنس (٤,٠٣٠)"),
  F(4, "cam_pushups", "physical", "ژماردنی شناو بە کامێرا", "پشتڕاستکردنەوەی ١٠٠ شناوی بێ وەستان"),
  F(5, "cam_squats", "physical", "ژماردنی سکوات بە کامێرا", "چاودێریی قووڵایی ئەژنۆ"),
  F(6, "cam_plank", "physical", "تایمەری پلانک و جێگیریی پشت", "ئاگادارکردنەوە لە لاربوون"),
  F(7, "cam_burpees", "physical", "بەرپیز و بەرگەگرتنی دڵ", "ژماردنی سووڕی تەواو"),
  F(8, "cond_pyramid", "physical", "ڕاهێنانی پیرامیدی ١-تا-١٠", "١-٢-٣...١٠...١"),
  F(9, "cond_100_pushups", "physical", "چالێنجی ١٠٠ شناو لەسەریەک", "خەڵاتی ٧ ڕۆژ بێبەرامبەر بە کامێرا"),
  F(10, "cond_100_squats", "physical", "چالێنجی ١٠٠ سکوات بە کامێرا", "گۆشە-تەواو بۆ بەهێزکردنی ڕان"),
  F(11, "phys_raw_run", "physical", "ڕاکردنی بێ کات و بێ مۆسیقا", "تەنها دەنگی هەناسە و مێشک"),
  F(12, "cond_murph", "physical", "ڕاهێنانی قورسی Murph", "ڕاکردن + بارفیکس + شناو + سکوات"),
  F(13, "cam_mountain_climbers", "physical", "شاخەوان", "جووڵەی خێرای ئەژنۆ بۆ سک و دڵ"),
  F(14, "cam_lunges", "physical", "لانجز", "چاودێریی هاوسەنگی و دابەزینی قاچ"),
  F(15, "cam_wall_sit", "physical", "تایمەری دانیشتنی سەر دیوار", "گۆشەی ٩٠ پلە"),
  F(16, "cam_situps", "physical", "دانیشتنی سک", "فۆرمی دروست و پاراستنی پشت"),
  F(17, "cond_running", "physical", "تۆمارکەری ڕاکردنی ئەلتراماراسۆن", "١٠ تا ١٠٠ میل هەفتانە"),
  F(18, "cond_tabata", "physical", "ڕاهێنانی Tabata", "٨ گەڕی ٢٠چ کار / ١٠چ پشوو"),
  F(19, "cond_emom", "physical", "تایمەری EMOM و AMRAP", "هەر خولەکێک سێتێک"),
  F(20, "cam_strict", "physical", "دۆخی توندی «بێ نیوە-جووڵە»", "تەنها ١٠٠٪ دەژمێردرێت"),
  F(21, "keto_rpe", "physical", "پێوانی ئازار و ماندووبوون RPE 1–10", "جیاکردنەوەی ئازار لە پێکان"),
  F(22, "phys_penalty_pushups", "physical", "سزای ڕۆژی لادان", "شناوی زیادە بۆ ڕۆژی فەوتاو"),
  F(23, "cond_grip", "physical", "هێزی گرتن و خۆهەڵواسین", "Dead-Hang Timer"),
  F(24, "keto_mobility", "physical", "کشان و پاراستنی جومگە", "ڕۆتینی ١٥ خولەکی"),
  F(25, "cond_pr", "physical", "ژمارەی پێوانەیی کەسی (PR Vault)", "ڕاکردن، شناو، پلانک و بارفیکس"),
  // Category 2 (26–50)
  F(26, "mind_mirror", "mental", "ئاوێنەی لێپرسینەوە", "ڕاستییە تاڵەکان بێ درۆ"),
  F(27, "mind_cookie_jar", "mental", "قاپە بسکیتەکە (Cookie Jar)", "کۆکردنەوەی سەرکەوتنە سەختەکان"),
  F(28, "mind_rule40", "mental", "یاسای ٤٠٪", "٦٠٪ی توانات هێشتا ماوە"),
  F(29, "mind_taking_souls", "mental", "بردنەوەی ڕۆحەکان", "+٢٥٪ی زیادە لە کاتی شەکەتیدا"),
  F(30, "mind_callous", "mental", "زبرکردنی مێشک", "کارێکی ناخۆش هەموو ڕۆژێک"),
  F(31, "mind_anti_excuse", "mental", "لێدانی زەنگی مۆراڵ و دژە-بیانوو", "ڕاستییە ڕەقەکە بە دەستبەجێ"),
  F(32, "mind_voice_memo", "mental", "تۆمارکردنی دەنگ بۆ ساتە تاریکەکان", "گوێگرتنەوە لە دەنگی خۆت"),
  F(33, "mind_negative_counter", "mental", "ڕەواندنەوەی دەنگی نەرێنی", "Inner Bitch Counter"),
  F(34, "mind_weakness", "mental", "گۆڕینی خاڵی لاواز بۆ چەک", "ترس بکە بە ئامانج"),
  F(35, "mind_fear", "mental", "دەفتەری ترس و ڕووبەڕووبوونەوە", "ترس + یەکەم هەنگاوی ئەمڕۆ"),
  F(36, "mind_what_if", "mental", "پرسیارەکانی «ئەگەر چی بێت؟»", "شکاندنی سنوورە زەینییەکان"),
  F(37, "mind_contract", "mental", "گرێبەستی هەفتانەی خود", "پەیماننامەی ٧ ڕۆژە"),
  F(38, "mind_boats", "mental", "کێ بەلەمەکان هەڵدەگرێت؟", "تایمەری تەرکیزی بێ بڕانەوە"),
  F(39, "mind_cold_shower", "mental", "تایمەری خۆشۆردن بە ئاوی سارد", "٣٠ تا ١٨٠ چرکە"),
  F(40, "mind_breathing", "mental", "هەناسەدانی سەربازی ٤-٤-٤-٤", "Box Breathing"),
  F(41, "mind_comfort_zone", "mental", "دەرچوون لە ناوچەی ئارامی", "لیستی کارە ناخۆشەکان"),
  F(42, "mind_detox", "mental", "دۆپامین دیتۆکس", "دوور لە سۆشیاڵ میدیا"),
  F(43, "mind_audit", "mental", "پشکنینی ڕاستگۆیانەی شەوانە ١–١٠", "هەڵسەنگاندنی کۆتایی ڕۆژ"),
  F(44, "mind_tough_day", "mental", "پرۆتۆکۆڵی ڕۆژی نەخۆشی", "پاراستنی زنجیرە بە ٣٠٪"),
  F(45, "mind_briefing", "mental", "وتەکانی بەیانیان بەپێی تەمەن", "Briefingی ڕۆژانە"),
  F(46, "mind_ranks", "mental", "دەستخۆشینەکردن لە خۆت زوو", "Stay Hungry"),
  F(47, "ai_motivation_jump", "mental", "مۆتۆڤەیشن و پشتگیریی AI", "گفتوگۆی دەروونی لەسەر سێرڤەر"),
  F(48, "ai_drill_jump", "mental", "ڕاهێنەری سەربازیی AI", "Drill Sergeant"),
  F(49, "mind_uncommon", "mental", "بەرزکردنەوەی ئاستی نائاسایی", "Uncommon Level"),
  F(50, "mind_after_midnight", "mental", "سەرکەوتن بەسەر ساردبوونەوە", "مەدالیای باران، سەرما و خەو"),
  // Category 3 (51–75)
  F(51, "disc_math_alarm", "discipline", "زەنگی بیرکاریی بێ بەزەیی", "مەتەڵ بۆ کوژاندنەوەی زەنگ"),
  F(52, "disc_time_blocker", "discipline", "خشتەی ٢٤ کاتژمێریی بێ بەفیڕۆدان", "٤ی بەیانی تا خەوتن"),
  F(53, "disc_non_negotiables", "discipline", "لیستی ئەرکە حەتمییەکان", "٣ تا ٥ کاری سەرەکی"),
  F(54, "disc_100_days", "discipline", "تەحەدای ١٠٠ ڕۆژەی بەردەوامی", "شکاندن = گەڕانەوە بۆ سفر"),
  F(55, "disc_deep_work", "discipline", "کاتی سەرنجی قووڵ", "٤٥ تا ٩٠ خولەک بێ مۆبایل"),
  F(56, "mind_morning", "discipline", "ڕۆتینی پێش خۆرهەڵاتن", "٤:٣٠–٥:٠٠ ئاو و خوێ"),
  F(57, "mind_streak", "discipline", "زنجیرەی تەواوی ڕۆژەکان", "Strict Streak"),
  F(58, "cond_30day", "discipline", "نەخشەی ٣٠ ڕۆژەی سەربازگە", "ئەرکی ڕۆژی ١ تا ٣٠"),
  F(59, "cam_rest", "discipline", "تایمەری پشووی نێوان سێتەکان", "بەپێی تەمەن و ئاست"),
  F(60, "cond_custom", "discipline", "دروستکەری خشتەی ڕاهێنان", "پاشەکەوت لە هەژماردا"),
  F(61, "keto_macros", "discipline", "ژمێرەری ماکرۆی کیتۆ", "پڕۆتین، چەوری و کارب"),
  F(62, "keto_carb_alert", "discipline", "ئاگادارکەرەوەی کاربی سافی < 25g", "پاراستنی کیتۆسیس"),
  F(63, "keto_protein", "discipline", "چاودێری پڕۆتین بۆ ماسولکە", "١.٦–٢.٢ گرام/کیلۆ"),
  F(64, "keto_kurdish_meals", "discipline", "ژەمە کیتۆ کوردییەکان", "کەباب، بەرخ و هێلکە"),
  F(65, "keto_fasting", "discipline", "تایمەری ڕۆژووی پچڕپچڕ", "16:8 و OMAD"),
  F(66, "keto_electrolytes", "discipline", "ئاوی ڕۆژانە و ئەلیکترۆلایت", "سۆدیۆم، پۆتاسیۆم، مەگنیسیۆم"),
  F(67, "keto_no_sugar", "discipline", "ژماردنی ڕۆژانی بێ شەکر", "Zero Sugar"),
  F(68, "keto_cheat_shield", "discipline", "قەڵغانی دژی ژەمی فریودان", "Cheat Shield"),
  F(69, "keto_sleep", "discipline", "تۆماری خەوی ٧–٨ کاتژمێری", "چاکبوونەوە"),
  F(70, "keto_restaurant", "discipline", "کیتۆ لە چێشتخانە و گەشت", "هەڵبژاردنی زیرەک"),
  F(71, "keto_flu_fixer", "discipline", "چارەسەری کیتۆ-فلو", "ئاو و خوێ و مەگنیسیۆم"),
  F(72, "keto_adherence", "discipline", "نمرەی هەفتانەی پابەندبوون", "Weekly Adherence"),
  F(73, "cond_deload", "discipline", "هەفتەی سووککردنی فشار", "بەپێی تەمەن"),
  F(74, "disc_five_sec", "discipline", "بەرگری دژی دواخستن", "یاسای ٥ چرکە"),
  F(75, "trans_offline_cache", "discipline", "پاشەکەوتی ئۆفلاین", "کارکردن بێ ئینتەرنێت"),
  // Category 4 (76–100)
  F(76, "exp_biography", "community", "ژیاننامە و گەلەریی گۆگێنس", "٤ وێنەی پێشەنگی"),
  F(77, "trans_baseline_photo", "community", "وێنەی ناچاریی ڕۆژی یەکەم", "تایبەت و پارێزراو"),
  F(78, "trans_progress_photo", "community", "وێنەی پێشکەوتن بە گۆشە", "ڕێنیشاندەری گۆشە"),
  F(79, "trans_slider", "community", "سلایدەری بەراوردی پێش و پاش", "Before / After"),
  F(80, "trans_gallery", "community", "گەلەریی تایبەتی گۆڕانکاری", "تەنها خاوەنەکە دەیبینێت"),
  F(81, "trans_measurements", "community", "پێوانەی کێش، کەمەر، سنگ و قۆڵ", "چاودێریی قەبارە"),
  F(82, "trans_body_fat", "community", "ڕێژەی چەوریی جەستە", "Navy Body Fat"),
  F(83, "trans_lifetime_reps", "community", "کۆی دووبارەبوونەوەی کامێرا", "Lifetime Reps"),
  F(84, "trans_hours_distance", "community", "کاتژمێری مەشق و کیلۆمەتر", "تۆماری گشتی"),
  F(85, "trans_heatmap", "community", "نەخشەی گەرمیی مانگانە", "Monthly Heatmap"),
  F(86, "trans_report", "community", "ڕاپۆرتی چاپکراوی PDF", "بە لۆگۆی کوردفیت"),
  F(87, "trans_benchmarks", "community", "پێوانەی ٣٠ / ٦٠ / ٩٠ ڕۆژ", "بەپێی تەمەن"),
  F(88, "trans_privacy", "community", "یاسای نهێنیی وێنەکان", "تەنها خاوەن هەژمار"),
  F(89, "trans_export_card", "community", "کارتی دەسکەوت بۆ هاوبەشیکردن", "Share Card"),
  F(90, "trans_trial_banner", "community", "تاقیکردنەوەی ٧ ڕۆژەی گۆگێنس", "یەکجار بۆ هەر هەژمارێک"),
  F(91, "trans_checkout", "community", "پاکێجی تایبەتی گۆگێنس", "مانگانە و ٣ مانگە"),
  F(92, "trans_price_breakdown", "community", "لێکدانەوەی نرخ بە دینار", "کۆدی داشکاندن"),
  F(93, "trans_code_validation", "community", "پشکنینی کاتی ماوە", "تاقیکردنەوەی خۆڕایی"),
  F(94, "trans_admin_discounts", "community", "کۆدی داشکاندنی ئەدمین", "FIB و ڕێگە ناوخۆییەکان"),
  F(95, "trans_nudge", "community", "ئاگادارکەرەوەی پێش لەدەستدان", "Streak Nudge"),
  F(96, "cam_framing", "community", "ڕێکخستنی گۆشەی کامێرا", "چاودێریی فۆرم"),
  F(97, "cam_fatigue", "community", "دۆزینەوەی ماندووبوون", "ڕاستەوخۆ لە کامێرا"),
  F(98, "cam_cues", "community", "هاندانی دەنگی بە کوردی", "لە کاتی مەشقدا"),
  F(99, "cam_summary", "community", "پوختەی کۆتایی بە AI", "شیکردنەوەی سێت"),
  F(100, "exp_community_push", "community", "خشتەی پێشبڕکێی کوردفیت", "XP و زنجیرە"),
];

export const TACTICAL_107_FEATURES: GogginsCatalogItem[] = [
  // Section A: Map & Telemetry (11 items)
  F(1, "map_elevation", "A", "پرۆفایلی بەرزی و لێژی", "ڕێژەی لێژی % و VAM"),
  F(2, "map_heatmap", "A", "نەخشەی گەرمیی هەوڵ", "بەپێی لێدانی دڵ و خێرایی"),
  F(3, "map_breaking_point", "A", "خاڵی بردنەوەی دەروونی", "بەردەوامبوون لە لووتکە"),
  F(4, "map_biomechanics", "A", "بایۆمیکانیکی هەنگاو", "Cadence و هاوسەنگی چەپ/ڕاست"),
  F(5, "map_blind", "A", "دۆخی نەخشەی کوێر", "شاردنەوەی دووری و کات"),
  F(6, "map_ghost", "A", "پێشبڕکێکاری تارمایی", "Ghost Pacer"),
  F(7, "map_weather", "A", "کەشوهەوا و لەدەستدانی خوێ", "خەمڵاندنی سۆدیۆم"),
  F(8, "map_hazards", "A", "نیشانەکردنی مەترسیی ڕێگا", "تاریکی و بەربەست"),
  F(9, "tech_territory", "A", "داگیرکردنی گەڕەکەکانی شار", "ناوچەی داگیرکراو"),
  F(10, "tech_gpx_fit", "A", "هەناردەکردنی GPX و FIT", "پاشەکەوتی نەخشە"),
  F(11, "tech_dont_stop", "A", "دوگمەی فریاگوزاری «ناوەستم!»", "دەنگی جەنگاوەر"),
  // Section B: Endurance & Body (19 items)
  F(12, "res_4x4x48", "B", "تەحەدای 4x4x48", "١٢ قۆناغ"),
  F(13, "res_rule40", "B", "پێوانەی یاسای ٤٠٪", "زیندوو"),
  F(14, "res_unknown_dist", "B", "ڕاکردنی دووریی نەزانراو", "٥–٢٠ کم"),
  F(15, "res_stop_penalty", "B", "تایمەری سزای وەستان", "+٢ کم خۆکار"),
  F(16, "res_no_ride_back", "B", "گەڕانەوە بە پێ", "بێ ئۆتۆمبێل"),
  F(17, "res_bad_weather", "B", "پاداشتی ٢ هێندە بۆ کەشوهەوا", "باران، بەفر، ٤٥°+"),
  F(18, "res_4am_club", "B", "یانەی کاتژمێر ٤:٠٠ی بەیانی", "مەدالیای بەرەبەیان"),
  F(19, "res_ruck", "B", "ئیلەکی قورسایی و کۆڵەپشت", "Ruck Calories"),
  F(20, "res_raw_mind", "B", "دۆخی مێشکی خاو", "بێ مۆسیقا"),
  F(21, "res_camera_reps", "B", "ژمێرەری بارفیکس و شناو", "کامێرا و دەستی"),
  F(22, "res_1000_pullups", "B", "تەحەدای ١,٠٠٠ بارفیکس", "خۆڕاگری"),
  F(23, "res_squat_sensor", "B", "هەستەوەری قووڵایی سکوات", "ڕەتکردنەوەی نیوە-سکوات"),
  F(24, "res_failure_set", "B", "تۆمارکەری سێتی شکست", "Failure Sets"),
  F(25, "res_micro_rest", "B", "تایمەری پشووی کورت", "کەمکردنەوەی پشوو"),
  F(26, "res_after_work", "B", "جەنگی دوای کار و خوێندن", "بێ بیانوو"),
  F(27, "res_buds_week", "B", "هاوشێوەکردنی هەفتەی دۆزەخ", "٥ ڕۆژە"),
  F(28, "res_vo2_breath", "B", "VO2 Max و ڕاگرتنی هەناسە", "ئاستی سی"),
  F(29, "res_stairs", "B", "پلیکانە بۆ دۆزەخ", "تۆماری قات"),
  F(30, "res_cold_ice", "B", "تایمەری ئاوی سارد و سەهۆڵ", "Ice Bath"),
  // Section C: Mental Warfare (25 items)
  F(31, "t_mind_cookie_jar", "C", "کۆکی جار", "سەرکەوتنەکان"),
  F(32, "t_mind_mirror", "C", "ئاوێنەی لێپرسینەوە", "ڕاستی"),
  F(33, "t_mind_brutal_truth", "C", "ئاگادارکردنەوەی ڕاستیی تاڵ", "دژە-بیانوو"),
  F(34, "t_mind_taking_souls", "C", "بردنەوەی ڕۆحەکان", "Taking Souls"),
  F(35, "t_mind_callous", "C", "پۆڵایینکردنی مێشک", "Callous Mind"),
  F(36, "t_mind_excuse_eliminator", "C", "لەناوبەری بیانوو", "No Excuses"),
  F(37, "t_mind_audio_vault", "C", "گەنجینەی دەنگی خۆقسەکردن", "Audio Vault"),
  F(38, "t_mind_unbroken_streak", "C", "زنجیرەی نەپچڕاو", "Unbroken"),
  F(39, "t_mind_hate_task", "C", "کارێکی ناخۆشی ڕۆژانە", "Daily Discomfort"),
  F(40, "t_mind_pain_growth", "C", "گرافی ئازار بۆ گەشە", "Pain → Growth"),
  F(41, "t_mind_monk_mode", "C", "دۆخی ڕەهبەنی", "دوور لە سەرقاڵی"),
  F(42, "t_mind_nightly_audit", "C", "پشکنینی ٥ پرسیاری شەوانە", "Nightly Audit"),
  F(43, "t_mind_stay_hard", "C", "دۆخی بەردەوامی توند", "STAY HARD"),
  F(44, "t_mind_fear_log", "C", "تۆماری ڕووبەڕووبوونەوەی ترس", "Fear Log"),
  F(45, "t_mind_fasted", "C", "ڕاهێنان لە کاتی ڕۆژوودا", "Fasted Mode"),
  F(46, "t_mind_memento_mori", "C", "بیرخەرەوەی تەمەن", "Memento Mori"),
  F(47, "t_mind_emotion_shift", "C", "گۆڕانی هەست پێش و پاش", "Emotion Shift"),
  F(48, "t_mind_zero_complaint", "C", "تەحەدای بێ گلەیی", "سزای ٥٠ شناو"),
  F(49, "t_mind_lone_wolf", "C", "دۆخی گورگی تەنها", "Lone Wolf"),
  F(50, "t_mind_deep_focus", "C", "تایمەری تەرکیزی قووڵ", "٩٠ خولەک"),
  F(51, "t_mind_failure_resume", "C", "تۆماری شکست و وانەکان", "Failure Resume"),
  F(52, "t_mind_anti_comfort", "C", "دژی ئاسوودەیی", "پاش ٣ ڕۆژ ڕۆتین"),
  F(53, "t_mind_willpower", "C", "نمرەی ئیرادە 0–100", "Willpower Score"),
  F(54, "t_mind_future_letter", "C", "نامە بۆ خودی داهاتوو", "٦ مانگ / ١ ساڵ"),
  F(55, "t_mind_hotel_workout", "C", "ڕاهێنانی ژووری هۆتێل", "بێ ئامێر"),
  // Section D: Plan, Time & Routine (20 items)
  F(56, "plan_blocks", "D", "خشتەی بلۆکی ١٥ و ٣٠ خولەکی", "Time Blocking"),
  F(57, "plan_time_leak", "D", "دۆزەرەوەی بەفیڕۆچوونی کات", "هاوتا بە کم"),
  F(58, "plan_5sec", "D", "دەستپێکی ٥ چرکەیی", "5-4-3-2-1"),
  F(59, "plan_morning_alarm", "D", "تەحەدای ئەلارمی بەیانی", "وێنەی ئامادەبوون"),
  F(60, "plan_impossible_goal", "D", "دابەشکردنی ئامانجی مەحاڵ", "١٠٠ میل → ڕۆژانە"),
  F(61, "plan_sleep", "D", "ڕێکوپێکیی خەو و چاکبوونەوە", "Sleep"),
  F(62, "plan_fuel", "D", "خواردن وەک سووتەمەنی", "Fuel Not Pleasure"),
  F(63, "plan_hydration", "D", "ئاو و ئەلیکترۆلایت", "بەپێی ئارەقە"),
  F(64, "plan_reading", "D", "تۆمارکەری خوێندنەوە", "فێربوونی ڕۆژانە"),
  F(65, "plan_no_zero", "D", "ڕۆژژمێری بێ-سفر", "No Zero Days"),
  F(66, "plan_periodization", "D", "بزوێنەری خولی ٣ مانگە", "١٢ هەفتەیی"),
  F(67, "plan_mobility", "D", "مۆبیلیتی و کشانی ناچاری", "Mobility"),
  F(68, "plan_pain_injury", "D", "پشکنینی ئازار دژی پێکان", "Safety Check"),
  F(69, "plan_weight_fat", "D", "گرافی کێش و چەوری", "Weight/Fat"),
  F(70, "plan_readiness", "D", "ئامادەباشی شەوی پێشوو", "جل، پێڵاو، ئاو"),
  F(71, "plan_tactical_reward", "D", "سیستەمی پاداشتی تاکتیکی", "Tactical Reward"),
  F(72, "plan_6months", "D", "بەراوردکردنی ٦ مانگە", "6-Month Diff"),
  F(73, "plan_zero_sugar", "D", "بێ-شەکر و کەم-کافایین", "Zero Sugar"),
  F(74, "plan_emergency_min", "D", "کەمترین ئاستی فریاگوزاری", "Minimum Dose"),
  F(75, "plan_annual_wrapped", "D", "پوختەی ساڵانەی جەنگاوەر", "Annual Wrapped"),
  // Section E: AI, Community & Tech (32 items -> total 107)
  F(76, "tech_partner", "E", "هاوبەشی لێپرسینەوە", "Accountability Partner"),
  F(77, "tech_elimination", "E", "دەرکردنی ١٠٪ی خوارەوە", "Elimination Cycle"),
  F(78, "tech_team_5", "E", "تەحەدای تیپی ٥ کەسی", "٥٠٠ کم هەفتانە"),
  F(79, "tech_live_duel", "E", "ڕکابەری نەخشەی ڕاستەوخۆ", "Live Duel"),
  F(80, "tech_effort_board", "E", "ڕیزبەندی بەپێی هەوڵ", "Effort Leaderboard"),
  F(81, "tech_share_card", "E", "کارتی هاوبەشکردنی جەنگاوەر", "Share Card"),
  F(82, "tech_smartwatch", "E", "پەیوەندیی کاتژمێری زیرەک", "Garmin, Apple, Coros, Whoop"),
  F(83, "tech_drill_sergeant", "E", "ڕاهێنەری سەربازیی AI", "Server AI"),
  F(84, "tech_breath_audio", "E", "شیکردنەوەی دەنگی هەناسە", "Fatigue Audio"),
  F(85, "tech_custom_route", "E", "دروستکەری ڕێگای سەخت", "Custom Route"),
  F(86, "tech_radar", "E", "ڕاداری هاوڕێ جەنگاوەرەکان", "Nearby Warriors"),
  F(87, "tech_ranks", "E", "پلە و مەدالیای سەربازی", "6 Ranks"),
  F(88, "tech_midnight", "E", "ڕاکردنی نیوەشەو ١٢–٣", "Midnight Run"),
  F(89, "tech_pacing_score", "E", "نمرەی جێگیریی ڕیتم", "Pacing Score"),
  F(90, "tech_archive", "E", "ئەرشیفی چرکە بە چرکە", "Archive"),
  F(91, "tech_treadmill", "E", "دۆخی ترادمیلی توند", "Treadmill Grit"),
  F(92, "tech_swim", "E", "مەلەوانی حەوز و ئاوی سارد", "Cold Swim"),
  F(93, "tech_cycling", "E", "تەلیمێتری پایسکلسواری", "Cycling"),
  F(94, "tech_sos", "E", "فریاگوزاریی SOS و پۆتانەکان", "Live SOS"),
  F(95, "tech_grit_stories", "E", "چیرۆکەکانی کۆڵنەدان", "Grit Stories"),
  F(96, "tech_monthly_test", "E", "تاقیکردنەوەی مانگانەی توانست", "٥ کم + شناو + بارفیکس"),
  F(97, "tech_hrr", "E", "خێرایی گەڕانەوەی لێدانی دڵ", "HRR"),
  F(98, "tech_battery_saver", "E", "پاشەکەوتی باتری ٢٤+ کاتژمێر", "Battery Saver"),
  F(99, "tech_tabata_hiit", "E", "تایمەری Tabata/HIIT دەنگی", "Voice Cues"),
  F(100, "tech_shoes", "E", "تۆماری پێڵاو و کیلۆمەتر", "Gear Tracker"),
  F(101, "tech_100days", "E", "تەحەدای ١٠٠ ڕۆژ بێ وەستان", "100 Days"),
  F(102, "tech_boredom", "E", "بەرگەگرتنی خولگەی ٤٠٠م", "Boredom 耐"),
  F(103, "tech_wim_hof", "E", "هەناسەدانی سندوق و ویم هۆف", "Breathwork"),
  F(104, "tech_comeback", "E", "تۆمارکەری گەڕانەوە دوای پێکان", "Comeback"),
  F(105, "tech_vip_50km", "E", "کۆدی گەنجینەی VIP (٥٠ کم)", "50km Unlock"),
  F(106, "tech_offline", "E", "دۆخی تەواو ئۆفلاین", "Full Offline"),
  F(107, "tech_lock_widget", "E", "وێجێتی شاشەی قوفڵ", "Lock Widget"),
];

export const BRUTAL_TRUTHS_KU: string[] = [
  "هیچ کەس نایەت ڕزگارت بکات — بەرپرسیارێتی ١٠٠٪ لە ئەستۆی خۆتە.",
  "کاتێک مێشکت پێت دەڵێت ماندوویت، هێشتا تەنها ٤٠٪ی توانات بەکارهێناوە.",
  "ئەو کارەی دەترسیت لێی و دوای دەخەیت، ڕێک هەمان ئەو کارەیە کە بەهێزت دەکات.",
  "ئاسوودەیی ژەهری گەشەکردنە؛ هەموو ڕۆژێک شتێکی ناخۆش ئەنجام بدە.",
  "مۆتیڤەیشن دێت و دەڕوات — تەنها دیسپلین دەتباتە لووتکە.",
];

export const HOTEL_WORKOUTS_KU = [
  {
    id: "hotel-20",
    titleKu: "پاکێجی ٢٠ خولەکی ٢ مەتر چوارگۆشە",
    durationMin: 20,
    exercises: ["١٠٠ شناو", "١٥٠ سکوات", "٥ خولەک پلانک", "٥٠ بەرپیز"],
  },
  {
    id: "hotel-15",
    titleKu: "سووڕی گەشتی ١٥ خولەکی",
    durationMin: 15,
    exercises: ["٤٠ سیت-ئەپ", "٤٠ لانجز", "٤٠ شناوی ئەڵماس/سادە", "٣ خولەک بەرزکردنەوەی ئەژنۆ"],
  },
];

export const GRIT_STORIES_KU = [
  {
    id: "grit-erbil",
    titleKu: "ڕاکردنی ٣٠ کم لە سەرما و بارانی هەولێر",
    descKu: "کاتێک هەمووان لە ماڵەوە بوون، بەرەبەیانی سارد نەبووە هۆی وەستان و تەواوی ٣٠ کم بڕدرا.",
    metric: "30 KM",
  },
  {
    id: "grit-pullups",
    titleKu: "تەواوکردنی ١,٠٠٠ بارفیکس لە ٣ ڕۆژدا",
    descKu: "بە دابەشکردنی سێتی بچووک بە بێ بیانوو و پشووی کۆنترۆڵکراو، ئامانجی ١,٠٠٠ بارفیکس تۆمار کرا.",
    metric: "1,000 REPS",
  },
  {
    id: "grit-4x4x48",
    titleKu: "گەڕانەوە دوای پێکان بۆ 4x4x48",
    descKu: "بە پرۆگرامی چاکبوونەوە و مۆبیلیتی ڕۆژانە، لە ٤٨ کاتژمێردا ٧٧ کیلۆمەتر بە سەرکەوتوویی تەواو کرا.",
    metric: "77 KM / 48H",
  },
];
