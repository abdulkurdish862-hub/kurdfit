export type GogginsRankId =
  | "civilian"
  | "recruit"
  | "warrior"
  | "savage"
  | "uncommon"
  | "goggins_tier";

export interface GogginsRank {
  id: GogginsRankId;
  minScore: number;
  labelKu: string;
  labelAr: string;
  labelEn: string;
  color: string;
}

export const GOGGINS_RANKS: GogginsRank[] = [
  { id: "civilian", minScore: 0, labelKu: "مەدەنی / تەمبەڵ", labelAr: "مدني", labelEn: "Civilian", color: "#9CA3AF" },
  { id: "recruit", minScore: 250, labelKu: "سەربازی نوێ (Recruit)", labelAr: "مجند", labelEn: "Recruit", color: "#D4D4D8" },
  { id: "warrior", minScore: 800, labelKu: "جەنگاوەر (Warrior)", labelAr: "محارب", labelEn: "Warrior", color: "#F59E0B" },
  { id: "savage", minScore: 2000, labelKu: "دڕندە (Savage)", labelAr: "شرس", labelEn: "Savage", color: "#EF4444" },
  { id: "uncommon", minScore: 4500, labelKu: "نائاسایی (Uncommon)", labelAr: "استثنائي", labelEn: "Uncommon", color: "#DC2626" },
  { id: "goggins_tier", minScore: 8000, labelKu: "ئاستی گۆگێنس (Goggins Tier)", labelAr: "مستوى غوغينز", labelEn: "Goggins Tier", color: "#FFFFFF" },
];

export function computeGogginsRank(stats: {
  xp?: number;
  hellDaysCompleted?: number;
  overtimeMinutes?: number;
  totalPullups?: number;
  fearsConquered?: number;
  soulsTaken?: number;
}): {
  score: number;
  rank: GogginsRank;
  nextRank: GogginsRank | null;
  progressPct: number;
} {
  const score = Math.max(
    0,
    Math.round(
      (stats.xp ?? 0) +
        (stats.hellDaysCompleted ?? 0) * 180 +
        (stats.overtimeMinutes ?? 0) * 8 +
        (stats.totalPullups ?? 0) * 2 +
        (stats.fearsConquered ?? 0) * 120 +
        (stats.soulsTaken ?? 0) * 100
    )
  );
  let rankIdx = 0;
  for (let i = 0; i < GOGGINS_RANKS.length; i += 1) {
    if (score >= GOGGINS_RANKS[i].minScore) rankIdx = i;
  }
  const rank = GOGGINS_RANKS[rankIdx];
  const nextRank = GOGGINS_RANKS[rankIdx + 1] ?? null;
  const progressPct = nextRank
    ? Math.min(100, Math.round(((score - rank.minScore) / Math.max(1, nextRank.minScore - rank.minScore)) * 100))
    : 100;
  return { score, rank, nextRank, progressPct };
}

const EXCUSE_PATTERNS: Array<{ term: string; label: string }> = [
  { term: "ماندووم", label: "ماندووم" },
  { term: "ماندوو", label: "ماندوو" },
  { term: "کەشوهەوا", label: "کەشوهەوا" },
  { term: "باران", label: "باران" },
  { term: "سەرمامە", label: "سەرمامە" },
  { term: "گەرمامە", label: "گەرمامە" },
  { term: "کاتم نییە", label: "کاتم نییە" },
  { term: "کاتی نییە", label: "کاتی نییە" },
  { term: "سبەی", label: "سبەی" },
  { term: "دواتر", label: "دواتر" },
  { term: "ناتوانم", label: "ناتوانم" },
  { term: "تاقەتم نییە", label: "تاقەتم نییە" },
  { term: "تەمبەڵ", label: "تەمبەڵ" },
  { term: "تعبان", label: "تعبان" },
  { term: "الطقس", label: "الطقس" },
  { term: "لا يوجد وقت", label: "لا يوجد وقت" },
  { term: "غدا", label: "غداً" },
  { term: "غداً", label: "غداً" },
  { term: "tired", label: "tired" },
  { term: "exhausted", label: "exhausted" },
  { term: "weather", label: "weather" },
  { term: "raining", label: "raining" },
  { term: "no time", label: "no time" },
  { term: "too busy", label: "too busy" },
  { term: "tomorrow", label: "tomorrow" },
  { term: "later", label: "later" },
  { term: "can't", label: "can't" },
  { term: "cannot", label: "cannot" },
  { term: "lazy", label: "lazy" },
  { term: "don't feel like", label: "don't feel like" },
];

export function detectExcuses(text: string): string[] {
  const lower = (text || "").toLowerCase();
  const hits: string[] = [];
  for (const item of EXCUSE_PATTERNS) {
    if (lower.includes(item.term.toLowerCase()) && !hits.includes(item.label)) {
      hits.push(item.label);
    }
  }
  return hits;
}

export function getOfflineExcusesRebuttal(excuse: string, lang: "ku" | "ar" | "en"): string {
  const hits = detectExcuses(excuse);
  const tag = hits[0] || "";
  if (lang === "ar") {
    return tag
      ? `توقف عن ترديد «${tag}». عقلك يحاول خداعك بالراحة — انهض ونفّذ ١٠ دقائق الآن قبل أن تكمل التبرير!`
      : "لن ينقذك أحد. الأعذار تقتل الانضباط. نفّذ أصعب مهمة أمامك الآن بلا نقاش!";
  }
  if (lang === "en") {
    return tag
      ? `"${tag}" is just your mind begging for comfort. Drop the story, lace up, and give me 10 unforgiving minutes right now.`
      : "Nobody cares about the excuse. You are still sitting at 40%. Stand up and attack the hardest thing in front of you.";
  }
  return tag
    ? `«${tag}» تەنها فێڵی مێشکی تەمبەڵە بۆ مانەوە لە ئارامیدا. هیچ بەهانەیەک قبوڵ نییە — هەستە و ئێستا ١٠ خولەکی ڕەق بکە!`
    : "هیچ کەسێک نایەت بۆ ڕزگارکردنت. بەهانە کوژەری دیسیپلینە — هەر ئێستا بچۆ ناو کارە سەختەکەوە!";
}

export interface MementoMoriResult {
  yearsLeft: number;
  daysLeft: number;
  hoursLeft: number;
  minutesLeft: number;
  secondsLeft: number;
  totalSecondsLeft: number;
  percentLived: number;
}

export function computeMementoMori(
  ageYears: number,
  lifeExpectancyYears = 80,
  tickOffsetSeconds = 0
): MementoMoriResult {
  const safeAge = Number.isFinite(ageYears) ? Math.max(5, Math.min(110, ageYears)) : 26;
  const safeExp = Number.isFinite(lifeExpectancyYears)
    ? Math.max(safeAge + 1, Math.min(115, lifeExpectancyYears))
    : 80;
  const secPerYear = 365.25 * 86400;
  const totalLifeSec = safeExp * secPerYear;
  const livedSec = safeAge * secPerYear + Math.max(0, tickOffsetSeconds);
  const remaining = Math.max(0, Math.floor(totalLifeSec - livedSec));

  const yearsLeft = Math.floor(remaining / secPerYear);
  const remAfterYears = remaining - yearsLeft * secPerYear;
  const daysLeft = Math.floor(remAfterYears / 86400);
  const hoursLeft = Math.floor((remaining % 86400) / 3600);
  const minutesLeft = Math.floor((remaining % 3600) / 60);
  const secondsLeft = remaining % 60;
  const percentLived = Math.min(100, Number(((livedSec / totalLifeSec) * 100).toFixed(4)));

  return {
    yearsLeft,
    daysLeft,
    hoursLeft,
    minutesLeft,
    secondsLeft,
    totalSecondsLeft: remaining,
    percentLived,
  };
}

export const GOGGINS_PULLUP_RECORD = 4030;

export function computePullupProgress(today: number, month: number, allTime: number) {
  const safeToday = Math.max(0, Math.round(today || 0));
  const safeMonth = Math.max(0, Math.round(month || 0));
  const safeAll = Math.max(0, Math.round(allTime || 0));
  return {
    today: safeToday,
    month: safeMonth,
    allTime: safeAll,
    todayPctOfRecord: Math.min(100, Number(((safeToday / GOGGINS_PULLUP_RECORD) * 100).toFixed(2))),
    allTimePctOfRecord: Math.min(100, Number(((safeAll / GOGGINS_PULLUP_RECORD) * 100).toFixed(2))),
    remainingToRecord: Math.max(0, GOGGINS_PULLUP_RECORD - safeAll),
  };
}

export interface MoodActionEntry {
  date: string;
  mood: number; // 1..10
  action: number; // 1..10
  isHardDay?: boolean;
}

export function computeBadDayRatio(entries: MoodActionEntry[]): {
  hardDaysCount: number;
  hardDaysExecuted: number;
  ratioPct: number;
} {
  const hardDays = entries.filter((e) => e.isHardDay || e.mood <= 4);
  if (hardDays.length === 0) {
    return { hardDaysCount: 0, hardDaysExecuted: 0, ratioPct: 0 };
  }
  const executed = hardDays.filter((e) => e.action >= 7).length;
  return {
    hardDaysCount: hardDays.length,
    hardDaysExecuted: executed,
    ratioPct: Math.round((executed / hardDays.length) * 100),
  };
}

export interface BurnoutAssessment {
  verdict: "laziness" | "caution" | "burnout";
  score: number; // 0..100 fatigue score
  titleKu: string;
  titleEn: string;
  actionKu: string;
  actionEn: string;
}

export function assessBurnoutVsLaziness(input: {
  sleepHours: number;
  restingHr: number;
  soreness: number; // 1..10
  consecutiveHardDays: number;
}): BurnoutAssessment {
  const sleep = Math.max(0, Math.min(14, Number(input.sleepHours) || 7));
  const hr = Math.max(35, Math.min(140, Number(input.restingHr) || 62));
  const soreness = Math.max(1, Math.min(10, Number(input.soreness) || 4));
  const streak = Math.max(0, Math.min(30, Number(input.consecutiveHardDays) || 2));

  let score = 0;
  if (sleep < 5) score += 35;
  else if (sleep < 6.5) score += 20;
  else if (sleep >= 7.5) score -= 5;

  if (hr >= 78) score += 30;
  else if (hr >= 70) score += 15;

  score += soreness * 3.5;
  if (streak >= 10) score += 20;
  else if (streak >= 6) score += 10;

  score = Math.max(0, Math.min(100, Math.round(score)));

  if (score >= 65) {
    return {
      verdict: "burnout",
      score,
      titleKu: "ماندووبوونی ڕاستەقینەی جەستە (Burnout Risk)",
      titleEn: "Real Physiological Fatigue",
      actionKu: "جەستەت پێویستی بە ڕیکۆڤەریی زیرەکانە هەیە: ٢٠ خولەک کشان، خەوێکی ٨ کاتژمێری و ئاو و ئەلیکترۆلایت — بەڵام بێ خواردنی خراپ.",
      actionEn: "Real recovery signal: switch to active recovery, 20 min mobility/stretching, hydration, and 8h sleep — no junk comfort.",
    };
  }
  if (score >= 40) {
    return {
      verdict: "caution",
      score,
      titleKu: "ماندووی مامناوەند — ڕاهێنانی ڕێککراو",
      titleEn: "Moderate Strain — Controlled Grind",
      actionKu: "دەتوانیت ڕاهێنان بکەیت بەڵام بە قورسیی مامناوەند و سەرنج لەسەر فۆڕم و هەناسە.",
      actionEn: "Train today with strict form and slightly lowered volume. Stay disciplined, skip hero ego lifts.",
    };
  }
  return {
    verdict: "laziness",
    score,
    titleKu: "مێشکت درۆ دەکات — تەمبەڵی!",
    titleEn: "Mind Is Lying — Pure Laziness",
    actionKu: "خەو و لێدانی دڵت باشن. هیچ پشوویەکت ناوێت! هەستە و کارەکە بکە.",
    actionEn: "Your vitals say you are ready to work. Zero physiological excuse detected — get after it now.",
  };
}

export interface FourByFourLeg {
  legNumber: number; // 1..12
  offsetHours: number;
  label: string;
  targetTimeIso: string;
  distanceKm: number;
}

export function build4x4x48Schedule(startIso: string): FourByFourLeg[] {
  const startMs = Date.parse(startIso) || Date.now();
  return Array.from({ length: 12 }, (_, i) => {
    const legNum = i + 1;
    const offsetHours = i * 4;
    return {
      legNumber: legNum,
      offsetHours,
      label: `Leg ${legNum}/12 · +${offsetHours}h`,
      targetTimeIso: new Date(startMs + offsetHours * 3600_000).toISOString(),
      distanceKm: 6.44, // 4 miles
    };
  });
}

export interface SuckItUpTask {
  id: string;
  ku: string;
  ar: string;
  en: string;
  xp: number;
}

export const SUCK_IT_UP_TASKS: SuckItUpTask[] = [
  { id: "su1", ku: "٣ خولەک دوشێکی ئاوی تەواو سارد — هیچ ناڕەزاییەک نا!", ar: "دش ماء بارد بالكامل لمدة 3 دقائق بلا شكوى.", en: "3-minute freezing cold shower — zero flinching.", xp: 70 },
  { id: "su2", ku: "٢ کاتژمێر بێدەنگی تەواو: مۆبایل دابنێ و تەنها لەگەڵ بیرکردنەوەکانت بمێنەرەوە.", ar: "صمت كامل لساعتين دون هاتف.", en: "2 hours pure silence: phone locked away, zero distractions.", xp: 65 },
  { id: "su3", ku: "٥ كم ڕۆشتن یان ڕاکردن بێ میوزیک و بێ هێدفۆن.", ar: "مشي أو جري 5 كم بدون موسيقى.", en: "5 km raw walk or run — zero music, zero podcasts.", xp: 80 },
  { id: "su4", ku: "١٠٠ بەرپی (Burpee) پێش ئەوەی ژەمێک بخۆیت.", ar: "100 تمرين بيربي قبل وجبتك القادمة.", en: "100 burpees before your next meal.", xp: 90 },
  { id: "su5", ku: "سەرت ڕێک بکە و ٥ خولەک پلانی قورسی سبەی بنووسە.", ar: "اكتب خطة الغد القاسية في 5 دقائق بلا تأجيل.", en: "Plan tomorrow down to 5-minute blocks right now.", xp: 50 },
  { id: "su6", ku: "٢٤ کاتژمێر سفر شەکر و سفر سۆشیاڵ میدیا.", ar: "24 ساعة صفر سكر وصفر سوشيال ميديا.", en: "24 hours zero sugar and zero social scrolling.", xp: 85 },
];

export const PUNISHMENT_WHEEL_ITEMS = [
  { id: "p1", ku: "١٠٠ بەرپی هەر ئێستا", en: "100 Burpees Right Now", color: "#DC2626" },
  { id: "p2", ku: "٥ خولەک پڵانک بێ وەستان", en: "5 Min Continuous Plank", color: "#18181B" },
  { id: "p3", ku: "دوشی ئاوی سارد (٣ خولەک)", en: "3 Min Cold Shower", color: "#991B1B" },
  { id: "p4", ku: "١٠٠ سکوات + ١٠٠ شناو", en: "100 Squats + 100 Push-ups", color: "#27272A" },
  { id: "p5", ku: "٣ كم ڕاکردنی بێ میوزیک", en: "3 KM Raw Run (No Music)", color: "#B91C1C" },
  { id: "p6", ku: "٤٨ کاتژمێر بێ سۆشیاڵ میدیا", en: "48h Social Media Lockout", color: "#09090B" },
];

export function spinPunishmentWheel(rng: () => number = Math.random) {
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * PUNISHMENT_WHEEL_ITEMS.length);
  return { index: idx, item: PUNISHMENT_WHEEL_ITEMS[idx] };
}

export interface PrisonWorkoutPlan {
  level: "standard" | "savage" | "hell";
  rounds: number;
  exercises: Array<{ nameKu: string; nameEn: string; reps: string }>;
  totalMinutesEstimate: number;
}

export function generatePrisonWorkout(level: "standard" | "savage" | "hell"): PrisonWorkoutPlan {
  if (level === "hell") {
    return {
      level,
      rounds: 5,
      totalMinutesEstimate: 45,
      exercises: [
        { nameKu: "بەرپی تەواو", nameEn: "Burpees", reps: "20" },
        { nameKu: "شناوی دایمۆند", nameEn: "Diamond Push-ups", reps: "25" },
        { nameKu: "سکواتی بازی", nameEn: "Jump Squats", reps: "30" },
        { nameKu: "پلانکی بەرز", nameEn: "Hollow Hold / Plank", reps: "90s" },
      ],
    };
  }
  if (level === "savage") {
    return {
      level,
      rounds: 4,
      totalMinutesEstimate: 30,
      exercises: [
        { nameKu: "بەرپی", nameEn: "Burpees", reps: "15" },
        { nameKu: "شناو", nameEn: "Push-ups", reps: "20" },
        { nameKu: "سکوات", nameEn: "Air Squats", reps: "25" },
        { nameKu: "سەرکەوتنی شاخ", nameEn: "Mountain Climbers", reps: "40" },
      ],
    };
  }
  return {
    level,
    rounds: 3,
    totalMinutesEstimate: 18,
    exercises: [
      { nameKu: "شناو", nameEn: "Push-ups", reps: "12" },
      { nameKu: "سکوات", nameEn: "Squats", reps: "20" },
      { nameKu: "لەنج", nameEn: "Lunges (each leg)", reps: "10" },
      { nameKu: "پلانک", nameEn: "Plank", reps: "45s" },
    ],
  };
}

export interface StretchBlock {
  id: string;
  muscleKu: string;
  muscleEn: string;
  minutesFull: number;
}

export const DAILY_STRETCH_PROTOCOL: StretchBlock[] = [
  { id: "st1", muscleKu: "پشتی ڕان (Hamstrings)", muscleEn: "Hamstrings", minutesFull: 20 },
  { id: "st2", muscleKu: "سەری ڕان و هەڵگەڕان (Quads & Psoas)", muscleEn: "Quads & Hip Flexors", minutesFull: 20 },
  { id: "st3", muscleKu: "مێخی پاشەوە (Glutes & Piriformis)", muscleEn: "Glutes & Piriformis", minutesFull: 20 },
  { id: "st4", muscleKu: "کەمەر و خوارەوەی پشت (Lower Back)", muscleEn: "Lower Back & Spine", minutesFull: 15 },
  { id: "st5", muscleKu: "شان و سنگ (Shoulders & Chest)", muscleEn: "Shoulders & Chest", minutesFull: 15 },
  { id: "st6", muscleKu: "قاچ و ئەستێرەی پێ (Calves & Ankles)", muscleEn: "Calves & Ankles", minutesFull: 15 },
  { id: "st7", muscleKu: "مل و دەستەکان (Neck & Wrists)", muscleEn: "Neck, Forearms & Wrists", minutesFull: 15 },
];

export interface AntiSoftBadge {
  id: string;
  ku: string;
  en: string;
  unlocked: boolean;
}

export function evaluateAntiSoftBadges(stats: {
  fourAmCount: number;
  sugarFreeDays: number;
  noSocialDays: number;
  hellDaysCompleted: number;
  totalPullups: number;
  coldPlunges: number;
}): AntiSoftBadge[] {
  return [
    { id: "b1", ku: "ڕاکردن لە ٤:٠٠ی بەیانی", en: "4 AM Club", unlocked: stats.fourAmCount >= 1 },
    { id: "b2", ku: "٣٠ ڕۆژ بێ شەکر", en: "30 Days Zero Sugar", unlocked: stats.sugarFreeDays >= 30 },
    { id: "b3", ku: "٧ ڕۆژ بێ سۆشیاڵ میدیا", en: "7 Days Zero Social", unlocked: stats.noSocialDays >= 7 },
    { id: "b4", ku: "تەواوکردنی هەفتەی دۆزەخ", en: "Hell Week Survivor", unlocked: stats.hellDaysCompleted >= 7 },
    { id: "b5", ku: "١٠٠٠ بارفیکس", en: "1,000 Pull-ups", unlocked: stats.totalPullups >= 1000 },
    { id: "b6", ku: "شێری ئاوی سارد (١٠ جار)", en: "Cold Plunge Veteran", unlocked: stats.coldPlunges >= 10 },
  ];
}

export interface GogginsPricingTier {
  id: "free" | "warrior" | "savage";
  nameKu: string;
  nameEn: string;
  priceLabel: string;
  summaryKu: string;
  summaryEn: string;
  featuresKu: string[];
  featuresEn: string[];
}

export const GOGGINS_PRICING_TIERS: GogginsPricingTier[] = [
  {
    id: "free",
    nameKu: "بێبەرامبەر (Free)",
    nameEn: "Free Tier",
    priceLabel: "$0",
    summaryKu: "دەستپێکی بناغەی لێپرسینەوە",
    summaryEn: "Foundational accountability",
    featuresKu: ["Accountability Mirror + سێڵفی", "تایمەری ڕاهێنانی ئاسایی و یاسای ٤٠٪", "قاپی کوکی (Cookie Jar)"],
    featuresEn: ["Accountability Mirror & stickers", "Basic timer & 40% Rule", "The Cookie Jar"],
  },
  {
    id: "warrior",
    nameKu: "جەنگاوەر (Warrior)",
    nameEn: "Warrior",
    priceLabel: "$4.99 – $9.99 / mo",
    summaryKu: "هەموو ئامرازەکانی جەستە و دیسیپلین",
    summaryEn: "All discipline & torture tools",
    featuresKu: [
      "هەفتەی دۆزەخ، 4x4x48، Overtime و Prison Workout",
      "بلۆکی ٥ خولەکی، چەرخی سزا و ئەلارمی دڕندانە",
      "ڕاپۆرتی شەوانە، Focus Bunker و Pain Map",
    ],
    featuresEn: [
      "Hell Week, 4x4x48, Overtime & Prison Workouts",
      "5-Min Scheduler, Punishment Wheel & Brutal Alarm",
      "After Action Report, Focus Bunker & Pain Map",
    ],
  },
  {
    id: "savage",
    nameKu: "دڕندە (Savage / Goggins Tier)",
    nameEn: "Savage / Goggins Tier",
    priceLabel: "$14.99 – $19.99 / mo",
    summaryKu: "هەموو ئەپەکە + AI و کامێرا و گرووپ",
    summaryEn: "Full OS + AI + Camera + Squad",
    featuresKu: [
      "ڕاهێنەری زیرەکی دەستکردی Goggins AI + Burnout AI",
      "ژماردنی شناو و سکوات بە کامێرا (AI Form Check)",
      "گرووپی Squad، Proof Card، و ڕاپۆرتی Uncommon PDF",
    ],
    featuresEn: [
      "AI Goggins Coach & Burnout vs Laziness AI",
      "Camera AI Form & Rep Counter",
      "Squad Accountability, Proof Card & Uncommon Report",
    ],
  },
];

export function isGogginsTrialActive(untilIso?: string | null, nowMs = Date.now()): {
  active: boolean;
  daysRemaining: number;
} {
  if (!untilIso) return { active: false, daysRemaining: 0 };
  const target = Date.parse(untilIso);
  if (!Number.isFinite(target) || target <= nowMs) {
    return { active: false, daysRemaining: 0 };
  }
  return {
    active: true,
    daysRemaining: Math.max(1, Math.ceil((target - nowMs) / 86_400_000)),
  };
}
