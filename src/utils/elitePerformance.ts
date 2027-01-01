export interface GkiResult {
  glucoseMmol: number;
  ketoneMmol: number;
  gki: number;
  zone: "deep_therapeutic" | "moderate_ketosis" | "light_ketosis" | "out_of_ketosis";
  labelKu: string;
  labelAr: string;
  labelEn: string;
}

/**
 * Glucose Ketone Index: (glucose_mg_dL / 18.0182) / ketone_mmol_L
 */
export function calculateGki(glucoseMgDl: number, ketoneMmol: number): GkiResult {
  const safeGlucose = Math.max(30, glucoseMgDl);
  const safeKetone = Math.max(0.1, ketoneMmol);
  const glucoseMmol = Number((safeGlucose / 18.0182).toFixed(2));
  const gki = Number((glucoseMmol / safeKetone).toFixed(2));

  if (gki <= 3) {
    return {
      glucoseMmol,
      ketoneMmol: safeKetone,
      gki,
      zone: "deep_therapeutic",
      labelKu: "کیتۆسیسی قووڵ (تەندروستی و ئۆتۆفاژی بەرز)",
      labelAr: "كيتوزيس عميق وعلاجي",
      labelEn: "Deep Therapeutic Ketosis",
    };
  }
  if (gki <= 6) {
    return {
      glucoseMmol,
      ketoneMmol: safeKetone,
      gki,
      zone: "moderate_ketosis",
      labelKu: "کیتۆسیسی مامناوەند (سووتانی چەوریی بەرز)",
      labelAr: "كيتوزيس متوسط (حرق دهون ممتاز)",
      labelEn: "Moderate Fat-Burning Ketosis",
    };
  }
  if (gki <= 9) {
    return {
      glucoseMmol,
      ketoneMmol: safeKetone,
      gki,
      zone: "light_ketosis",
      labelKu: "کیتۆسیسی سووک",
      labelAr: "كيتوزيس خفيف",
      labelEn: "Light Ketosis",
    };
  }
  return {
    glucoseMmol,
    ketoneMmol: safeKetone,
    gki,
    zone: "out_of_ketosis",
    labelKu: "دەرچوو لە کیتۆسیس — کارب کەم بکەرەوە",
    labelAr: "خارج الكيتوزيس — خفف الكربوهيدرات",
    labelEn: "Outside Ketosis — Lower Carbs",
  };
}

export interface ElectrolyteResult {
  sodiumMg: number;
  potassiumMg: number;
  magnesiumMg: number;
  extraWaterMl: number;
  adviceKu: string;
  adviceEn: string;
}

/**
 * Sweat & temperature adjusted electrolyte calculator for keto athletes / runs.
 */
export function calculateElectrolytes(input: {
  durationMin: number;
  ambientTempC: number;
  sweatRate: "low" | "moderate" | "heavy";
  ketoStrict: boolean;
}): ElectrolyteResult {
  const durH = Math.max(0.25, input.durationMin / 60);
  const heatMult = input.ambientTempC >= 32 ? 1.45 : input.ambientTempC >= 25 ? 1.2 : input.ambientTempC <= 10 ? 0.9 : 1;
  const sweatMult = input.sweatRate === "heavy" ? 1.4 : input.sweatRate === "low" ? 0.78 : 1;
  const ketoBonus = input.ketoStrict ? 1.25 : 1;

  const sodiumMg = Math.round(750 * durH * heatMult * sweatMult * ketoBonus);
  const potassiumMg = Math.round(280 * durH * heatMult * sweatMult * ketoBonus);
  const magnesiumMg = Math.round(110 * durH * ketoBonus + 180);
  const extraWaterMl = Math.round(520 * durH * heatMult * sweatMult);

  return {
    sodiumMg,
    potassiumMg,
    magnesiumMg,
    extraWaterMl,
    adviceKu: `لە کاتی مەشق/ڕاکردندا ${extraWaterMl} مل ئاو لەگەڵ ${sodiumMg}mg سۆدیۆم بخۆرەوە بۆ ڕێگری لە سەرئێشە و گرژبوون.`,
    adviceEn: `Drink ${extraWaterMl} ml water with ~${sodiumMg}mg sodium to prevent keto cramps and fatigue.`,
  };
}

export interface OneRepMaxPlan {
  oneRmKg: number;
  strengthToWeightRatio: number;
  level: "beginner" | "novice" | "intermediate" | "advanced" | "elite";
  weeks: Array<{ week: number; targetWeightKg: number; setsReps: string; noteKu: string; noteEn: string }>;
}

/**
 * Epley 1RM Estimator + 12-Week Progressive Overload Plan + Strength-to-Weight Ratio.
 */
export function calculateOneRepMaxPlan(
  weightKg: number,
  reps: number,
  bodyWeightKg: number
): OneRepMaxPlan {
  const safeW = Math.max(5, weightKg);
  const safeReps = Math.max(1, Math.min(30, reps));
  const oneRmKg = safeReps === 1 ? Math.round(safeW) : Math.round(safeW * (1 + safeReps / 30));
  const ratio = Number((oneRmKg / Math.max(30, bodyWeightKg)).toFixed(2));

  const level: OneRepMaxPlan["level"] =
    ratio >= 2.0 ? "elite" : ratio >= 1.5 ? "advanced" : ratio >= 1.15 ? "intermediate" : ratio >= 0.85 ? "novice" : "beginner";

  const weeks = Array.from({ length: 12 }, (_, idx) => {
    const week = idx + 1;
    const isDeload = week === 4 || week === 8;
    const isPeak = week === 12;
    const pct = isDeload ? 0.65 : isPeak ? 1.03 : 0.72 + idx * 0.025;
    const targetWeightKg = Math.max(5, Math.round((oneRmKg * pct) / 2.5) * 2.5);
    const setsReps = isDeload ? "3×5 (سووک)" : isPeak ? "1RM Test" : week >= 9 ? "5×3" : week >= 5 ? "4×5" : "4×8";
    return {
      week,
      targetWeightKg,
      setsReps,
      noteKu: isDeload ? "هەفتەی پشووی زیرەک (Deload)" : isPeak ? "تاقیکردنەوەی ڕیکۆردی نوێ!" : "زیادکردنی وردی قورسایی",
      noteEn: isDeload ? "Smart Deload Week" : isPeak ? "New PR Test Week!" : "Progressive Overload",
    };
  });

  return { oneRmKg, strengthToWeightRatio: ratio, level, weeks };
}

export interface ReadinessResult {
  score: number;
  status: "pr_day" | "steady" | "recovery";
  labelKu: string;
  labelAr: string;
  labelEn: string;
  suggestedVolumePct: number;
}

export function calculateHrvReadiness(input: {
  hrvMs: number;
  baselineHrvMs: number;
  restingHr: number;
  sleepHours: number;
  soreness1To10: number;
}): ReadinessResult {
  const hrvRatio = input.hrvMs / Math.max(15, input.baselineHrvMs);
  const hrvPts = Math.min(40, Math.max(0, hrvRatio * 34));
  const sleepPts = Math.min(30, Math.max(0, (input.sleepHours / 8) * 30));
  const hrPts = input.restingHr <= 56 ? 20 : input.restingHr <= 66 ? 15 : input.restingHr <= 76 ? 10 : 5;
  const sorePenalty = Math.max(0, (input.soreness1To10 - 3) * 2.8);
  const score = Math.round(Math.max(10, Math.min(100, hrvPts + sleepPts + hrPts + 10 - sorePenalty)));

  if (score >= 78) {
    return {
      score,
      status: "pr_day",
      labelKu: "ڕۆژی شکاندنی ڕیکۆرد (PR Day)",
      labelAr: "يوم تحطيم الأرقام القياسية",
      labelEn: "PR Day — Push Heavy",
      suggestedVolumePct: 105,
    };
  }
  if (score >= 52) {
    return {
      score,
      status: "steady",
      labelKu: "ڕۆژی ڕاهێنانی جێگیر",
      labelAr: "يوم تدريب متوازن",
      labelEn: "Steady Training Day",
      suggestedVolumePct: 90,
    };
  }
  return {
    score,
    status: "recovery",
    labelKu: "ئاگاداری Overtraining — پشوو و کشان (Deload)",
    labelAr: "تحذير إجهاد — يوم استشفاء وتمدد",
    labelEn: "Overtraining Alert — Deload / Mobility",
    suggestedVolumePct: 60,
  };
}

export interface DynamicWorkout {
  durationMin: number;
  focusKu: string;
  focusEn: string;
  blocks: Array<{ nameKu: string; nameEn: string; target: string; seconds: number }>;
  estimatedBurnKcal: number;
}

export function generateDynamicMicroWorkout(
  availableMinutes: number,
  readinessScore: number,
  bodyWeightKg = 78
): DynamicWorkout {
  const mins = Math.max(5, Math.min(90, Math.round(availableMinutes)));
  const hard = readinessScore >= 60;
  const blocks: DynamicWorkout["blocks"] = [
    { nameKu: "گەرمکردنی خێرا و جوڵەی جومگە", nameEn: "Fast Warm-up", target: "Jumping Jacks + Arm Circles", seconds: Math.min(180, Math.round(mins * 60 * 0.14)) },
    { nameKu: hard ? "شناوی خێرا + بەرپی" : "شناوی کۆنترۆڵکراو", nameEn: hard ? "Push-ups + Burpees" : "Controlled Push-ups", target: hard ? "EMOM 4 rounds" : "3×12 reps", seconds: Math.round(mins * 60 * 0.28) },
    { nameKu: "سکواتی قووڵ بێ وەستان", nameEn: "Deep Air Squats", target: hard ? "100 reps cap" : "4×15 reps", seconds: Math.round(mins * 60 * 0.28) },
    { nameKu: "پلانک + کۆڕ (Abs)", nameEn: "Core Plank Finisher", target: hard ? "3×90s hold" : "3×45s hold", seconds: Math.round(mins * 60 * 0.2) },
    { nameKu: "هەناسەدانی Box Breathing", nameEn: "Box Breathing Reset", target: "4-4-4-4 × 5", seconds: Math.round(mins * 60 * 0.1) },
  ];
  const met = hard ? 9.2 : 6.4;
  const estimatedBurnKcal = Math.round(((met * 3.5 * bodyWeightKg) / 200) * mins);
  return {
    durationMin: mins,
    focusKu: hard ? `ڕاهێنانی توند بۆ ${mins} خولەک (بێ بەهانە)` : `ڕاهێنانی چاکبوونەوە بۆ ${mins} خولەک`,
    focusEn: hard ? `Brutal ${mins}-Min EMOM Blast` : `Smart ${mins}-Min Mobility & Conditioning`,
    blocks,
    estimatedBurnKcal,
  };
}

export interface ExcuseAnalysis {
  isExcuse: boolean;
  confidence: number;
  triggers: string[];
  verdictKu: string;
  verdictEn: string;
}

const EXCUSE_WORDS = [
  "ماندووم", "ماندوو", "تەمبەڵ", "باران", "گەرمە", "ساردە", "کاتم نییە", "دوای", "سبەی", "ناتوانم", "بێزار", "خەو",
  "tired", "busy", "tomorrow", "rain", "cold", "hot", "can't", "cannot", "later", "skip", "exhausted", "sore",
  "تعبان", "غدا", "مشغول", "مطر", "لا أستطيع", "بعدين",
];

const INJURY_WORDS = ["پێکان", "ئازاری توند", "شکاوە", "خوێن", "دڵ", "سەرگێژ", "injury", "sharp pain", "dizzy", "bleeding", "إصابة", "ألم حاد"];

export function analyzeVoiceExcuse(transcript: string): ExcuseAnalysis {
  const lower = transcript.trim().toLowerCase();
  const realInjury = INJURY_WORDS.some((w) => lower.includes(w));
  if (realInjury) {
    return {
      isExcuse: false,
      confidence: 88,
      triggers: INJURY_WORDS.filter((w) => lower.includes(w)),
      verdictKu: "ئەمە ئاگادارکردنەوەی پێکان/تەندروستییە — ڕاهێنان بوەستێنە و پشکنین بکە.",
      verdictEn: "Real injury/safety signal detected — pause intensity and recover safely.",
    };
  }
  const triggers = EXCUSE_WORDS.filter((w) => lower.includes(w));
  if (triggers.length > 0) {
    const confidence = Math.min(96, 62 + triggers.length * 14);
    return {
      isExcuse: true,
      confidence,
      triggers,
      verdictKu: "بیانوو دۆزرایەوە! مێشکت دەتترسێنێت. تەنها ١٠ خولەکی یەکەم دەست پێ بکە و بیشکێنە.",
      verdictEn: "Excuse pattern detected! That's the comfort zone talking. Execute the first 10 minutes right now.",
    };
  }
  return {
    isExcuse: false,
    confidence: 70,
    triggers: [],
    verdictKu: "دەنگی بڕیار و ئامادەیی — بەبێ دواخستن بچۆ ناو ئەرکەکەت.",
    verdictEn: "Focused signal detected — lock in and execute your mission.",
  };
}

export function scanLabelForHiddenTraps(ingredientsText: string): {
  clean: boolean;
  seedOils: string[];
  hiddenSugars: string[];
  score: number;
} {
  const text = ingredientsText.toLowerCase();
  const seedOilList = ["canola", "soybean", "sunflower", "corn oil", "vegetable oil", "rapeseed", "cottonseed", "safflower", "ڕۆنی گوڵەبەڕۆژە", "ڕۆنی گەنمەشامی", "ڕۆنی ڕووەکی"];
  const sugarList = ["maltodextrin", "dextrose", "corn syrup", "hfcs", "sucrose", "fructose", "glucose syrup", "cane sugar", "honey", "agave", "starch", "شەکر", "شروب", "نشاستە"];

  const seedOils = seedOilList.filter((w) => text.includes(w));
  const hiddenSugars = sugarList.filter((w) => text.includes(w));
  const score = Math.max(0, 100 - seedOils.length * 25 - hiddenSugars.length * 22);
  return {
    clean: seedOils.length === 0 && hiddenSugars.length === 0,
    seedOils,
    hiddenSugars,
    score,
  };
}

export function estimateBodyFatNavy(input: {
  sex: "male" | "female";
  heightCm: number;
  neckCm: number;
  waistCm: number;
  hipCm?: number;
}): number {
  const h = Math.max(120, input.heightCm);
  const n = Math.max(25, input.neckCm);
  const w = Math.max(n + 5, input.waistCm);
  if (input.sex === "male") {
    const val = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
    return Number(Math.max(4, Math.min(55, val)).toFixed(1));
  }
  const hip = Math.max(60, input.hipCm ?? 95);
  const val = 495 / (1.29579 - 0.35004 * Math.log10(w + hip - n) + 0.221 * Math.log10(h)) - 450;
  return Number(Math.max(10, Math.min(60, val)).toFixed(1));
}

export function buildBloodworkReport(markers: {
  ldl: number;
  hdl: number;
  triglycerides: number;
  fastingInsulin: number;
  testosterone?: number;
  ferritin?: number;
}): Array<{ name: string; value: number; status: "optimal" | "watch" | "high"; noteKu: string; noteEn: string }> {
  const tgHdl = markers.triglycerides / Math.max(10, markers.hdl);
  return [
    {
      name: "TG / HDL Ratio",
      value: Number(tgHdl.toFixed(2)),
      status: tgHdl <= 1.5 ? "optimal" : tgHdl <= 2.5 ? "watch" : "high",
      noteKu: tgHdl <= 1.5 ? "کیتۆ و دڵت لە ئاستی نایابدایە." : "کارب و ڕۆنی ڕووەکی کەمتر بکەرەوە.",
      noteEn: tgHdl <= 1.5 ? "Excellent insulin sensitivity." : "Reduce refined fats/carbs.",
    },
    {
      name: "LDL (mg/dL)",
      value: markers.ldl,
      status: markers.ldl <= 130 ? "optimal" : markers.ldl <= 190 ? "watch" : "high",
      noteKu: markers.ldl > 130 ? "لە کیتۆدا دەکرێت LDL بەرز بێت؛ گرنگ ڕێژەی TG/HDLـە و ڕاوێژی پزیشک." : "لە ئاستی گونجاودایە.",
      noteEn: markers.ldl > 130 ? "Common Lean Mass Hyper-Responder pattern; review with physician." : "Healthy range.",
    },
    {
      name: "Fasting Insulin (µIU/mL)",
      value: markers.fastingInsulin,
      status: markers.fastingInsulin <= 6 ? "optimal" : markers.fastingInsulin <= 12 ? "watch" : "high",
      noteKu: markers.fastingInsulin <= 6 ? "سووتانی چەوریت زۆر چالاکە." : "بەرگری ئینسۆلین هەیە — ڕۆژووی ١٦:٨ یارمەتیت دەدات.",
      noteEn: markers.fastingInsulin <= 6 ? "Optimal fat oxidation window." : "Elevated insulin — extend fasting window.",
    },
    {
      name: "Testosterone (ng/dL)",
      value: markers.testosterone ?? 0,
      status: !markers.testosterone ? "watch" : markers.testosterone >= 500 ? "optimal" : "watch",
      noteKu: !markers.testosterone ? "ئەگەر هەتە بنووسە." : markers.testosterone >= 500 ? "هێزی چاکبوونەوە و ماسولکەت بەرزە." : "خەو و چەوری تەندروست زیاد بکە.",
      noteEn: !markers.testosterone ? "Optional marker." : markers.testosterone >= 500 ? "Strong recovery & anabolic signal." : "Prioritize sleep, zinc & healthy fats.",
    },
  ];
}

export function generateGpxRouteXml(name: string, points: Array<{ lat: number; lng: number; ele?: number }>): string {
  const safeName = name.replace(/[<>&'"]/g, "");
  const trkpts = points
    .map(
      (p, i) =>
        `      <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lng.toFixed(6)}"><ele>${p.ele ?? 420 + i * 12}</ele></trkpt>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="KurdFit-GogginsOS" xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>${safeName}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}

export function matchFridgeLeftoversToKeto(rawItems: string): Array<{ titleKu: string; titleEn: string; mins: number; netCarbG: number }> {
  const q = rawItems.toLowerCase();
  const catalog = [
    { keys: ["egg", "هێلکە", "بيض"], titleKu: "ئۆملێتی کیتۆ بە کەرە و پەنیر", titleEn: "Butter Cheese Keto Omelette", mins: 6, netCarbG: 2 },
    { keys: ["chicken", "مریشک", "دجاج"], titleKu: "سنگە مریشک بە زەیتی زەیتوون و سیر", titleEn: "Garlic Olive-Oil Chicken Skillet", mins: 12, netCarbG: 2 },
    { keys: ["tuna", "تونە", "تونة"], titleKu: "زەڵاتەی تونە بە مایۆنیز و کەرەوز", titleEn: "Quick Tuna Mayo Keto Bowl", mins: 4, netCarbG: 1 },
    { keys: ["avocado", "ئەڤۆکادۆ", "أفوكادو"], titleKu: "ئەڤۆکادۆ بە هێلکە و بیبەری تیژ", titleEn: "Avocado Egg Power Plate", mins: 5, netCarbG: 3 },
    { keys: ["beef", "meat", "گۆشت", "لحم"], titleKu: "گۆشتی وردکراو بە کەرە و کەبابی خێرا", titleEn: "5-Min Seared Keto Beef Bowl", mins: 10, netCarbG: 1 },
    { keys: ["yogurt", "ماست", "لبن"], titleKu: "ماستی یۆنانی بە گوێز و دارچین", titleEn: "Greek Yogurt Walnut Crunch", mins: 3, netCarbG: 4 },
  ];
  const matched = catalog.filter((item) => item.keys.some((k) => q.includes(k)));
  return matched.length > 0 ? matched : catalog.slice(0, 3);
}

export function estimateBiologicalAge(input: {
  chronologicalAge: number;
  sleepHours: number;
  restingHr: number;
  bodyFatPct: number;
  weeklyWorkouts: number;
}): number {
  let delta = 0;
  if (input.sleepHours >= 7.5) delta -= 2;
  else if (input.sleepHours < 6) delta += 2.5;
  if (input.restingHr <= 56) delta -= 2.5;
  else if (input.restingHr >= 78) delta += 2.5;
  if (input.bodyFatPct <= 16) delta -= 2;
  else if (input.bodyFatPct >= 28) delta += 3;
  if (input.weeklyWorkouts >= 4) delta -= 2.5;
  else if (input.weeklyWorkouts <= 1) delta += 2.5;
  return Math.max(16, Math.round(input.chronologicalAge + delta));
}
