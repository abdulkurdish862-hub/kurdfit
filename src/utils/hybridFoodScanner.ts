// TypeScript precision nutrition engine for Doctor Hybrid Food Scanner.
// Combines server vision item detections with deterministic macro math,
// oil retention factors, spice micronutrient/sodium profiles, reference-object
// confidence boosting, gram weigh-in overrides, and diet-mode safety alerts.

export type DietMode = "standard" | "keto" | "high_protein" | "cutting";

export type CookingMethod =
  | "raw"
  | "boiled"
  | "steamed"
  | "grilled"
  | "baked"
  | "pan_fried"
  | "deep_fried"
  | "sauteed";

export interface FoodDbEntry {
  id: string;
  nameKu: string;
  nameEn: string;
  per100g: {
    calories: number;
    proteinG: number;
    fatG: number;
    carbsG: number;
    fiberG: number;
    sodiumMg: number;
  };
  defaultCooking: CookingMethod;
  color: string;
}

export const FOOD_DB: Record<string, FoodDbEntry> = {
  chicken_breast_grilled: {
    id: "chicken_breast_grilled",
    nameKu: "سنگی مریشکی برژاو",
    nameEn: "Grilled Chicken Breast",
    per100g: { calories: 165, proteinG: 31, fatG: 3.6, carbsG: 0, fiberG: 0, sodiumMg: 74 },
    defaultCooking: "grilled",
    color: "#6CE52B",
  },
  kurdish_rice_pilaf: {
    id: "kurdish_rice_pilaf",
    nameKu: "برنجی کوردی",
    nameEn: "Kurdish Rice Pilaf",
    per100g: { calories: 158, proteinG: 2.9, fatG: 3.2, carbsG: 29.5, fiberG: 0.6, sodiumMg: 190 },
    defaultCooking: "steamed",
    color: "#F59E0B",
  },
  avocado: {
    id: "avocado",
    nameKu: "ئەڤۆکادۆ",
    nameEn: "Avocado",
    per100g: { calories: 160, proteinG: 2, fatG: 14.7, carbsG: 8.5, fiberG: 6.7, sodiumMg: 7 },
    defaultCooking: "raw",
    color: "#10B981",
  },
  egg_whole_boiled: {
    id: "egg_whole_boiled",
    nameKu: "هێلکەی کوڵاو",
    nameEn: "Boiled Whole Egg",
    per100g: { calories: 155, proteinG: 12.6, fatG: 10.6, carbsG: 1.1, fiberG: 0, sodiumMg: 124 },
    defaultCooking: "boiled",
    color: "#FBBF24",
  },
  olive_oil: {
    id: "olive_oil",
    nameKu: "زەیتی زەیتوون",
    nameEn: "Extra Virgin Olive Oil",
    per100g: { calories: 884, proteinG: 0, fatG: 100, carbsG: 0, fiberG: 0, sodiumMg: 2 },
    defaultCooking: "raw",
    color: "#84CC16",
  },
  butter_ghee: {
    id: "butter_ghee",
    nameKu: "کەرە / ڕۆنی خۆماڵی",
    nameEn: "Butter / Ghee",
    per100g: { calories: 717, proteinG: 0.9, fatG: 81.1, carbsG: 0.1, fiberG: 0, sodiumMg: 11 },
    defaultCooking: "pan_fried",
    color: "#FACC15",
  },
  cucumber_tomato_salad: {
    id: "cucumber_tomato_salad",
    nameKu: "زەڵاتەی خەیار و تەماتە",
    nameEn: "Cucumber & Tomato Salad",
    per100g: { calories: 22, proteinG: 0.9, fatG: 0.2, carbsG: 4.1, fiberG: 1.3, sodiumMg: 85 },
    defaultCooking: "raw",
    color: "#34D399",
  },
  lamb_kebab: {
    id: "lamb_kebab",
    nameKu: "کەبابی بەرخ",
    nameEn: "Lamb Kebab",
    per100g: { calories: 272, proteinG: 19.5, fatG: 21.0, carbsG: 1.5, fiberG: 0.3, sodiumMg: 460 },
    defaultCooking: "grilled",
    color: "#FB7185",
  },
  beef_steak: {
    id: "beef_steak",
    nameKu: "ستێکی گۆشتی گا",
    nameEn: "Beef Ribeye Steak",
    per100g: { calories: 291, proteinG: 24.5, fatG: 21.2, carbsG: 0, fiberG: 0, sodiumMg: 62 },
    defaultCooking: "pan_fried",
    color: "#EF4444",
  },
  salmon_fillet: {
    id: "salmon_fillet",
    nameKu: "ماسی سالمۆن",
    nameEn: "Grilled Salmon",
    per100g: { calories: 206, proteinG: 22.1, fatG: 12.4, carbsG: 0, fiberG: 0, sodiumMg: 59 },
    defaultCooking: "grilled",
    color: "#38BDF8",
  },
  halloumi_cheese: {
    id: "halloumi_cheese",
    nameKu: "پەنیری حەلووم",
    nameEn: "Grilled Halloumi",
    per100g: { calories: 321, proteinG: 21.4, fatG: 25.0, carbsG: 2.2, fiberG: 0, sodiumMg: 980 },
    defaultCooking: "grilled",
    color: "#E2E8F0",
  },
  lentil_soup: {
    id: "lentil_soup",
    nameKu: "شۆربای نیسک",
    nameEn: "Lentil Soup",
    per100g: { calories: 68, proteinG: 4.5, fatG: 1.4, carbsG: 10.2, fiberG: 2.8, sodiumMg: 310 },
    defaultCooking: "boiled",
    color: "#D97706",
  },
  torshi_pickles: {
    id: "torshi_pickles",
    nameKu: "تورشی",
    nameEn: "Torshi Pickles",
    per100g: { calories: 26, proteinG: 0.9, fatG: 0.2, carbsG: 4.8, fiberG: 1.6, sodiumMg: 890 },
    defaultCooking: "raw",
    color: "#A855F7",
  },
  chicken_thigh_roasted: {
    id: "chicken_thigh_roasted",
    nameKu: "ڕانی مریشکی برژاو",
    nameEn: "Roasted Chicken Thigh",
    per100g: { calories: 209, proteinG: 25.2, fatG: 11.4, carbsG: 0, fiberG: 0, sodiumMg: 86 },
    defaultCooking: "baked",
    color: "#F97316",
  },
  lamb_boiled_broth: {
    id: "lamb_boiled_broth",
    nameKu: "گۆشتی بەرخی کوڵاو بە گۆشتاو",
    nameEn: "Boiled Lamb with Broth",
    per100g: { calories: 235, proteinG: 21.8, fatG: 16.0, carbsG: 0.5, fiberG: 0, sodiumMg: 320 },
    defaultCooking: "boiled",
    color: "#DC2626",
  },
  onion_herb_salad: {
    id: "onion_herb_salad",
    nameKu: "زەڵاتەی پیاز و سەوزە",
    nameEn: "Onion & Herb Salad",
    per100g: { calories: 34, proteinG: 1.4, fatG: 0.2, carbsG: 6.9, fiberG: 1.9, sodiumMg: 45 },
    defaultCooking: "raw",
    color: "#22C55E",
  },
  cooked_rice: {
    id: "cooked_rice",
    nameKu: "برنج",
    nameEn: "Cooked White Rice",
    per100g: { calories: 130, proteinG: 2.7, fatG: 0.3, carbsG: 28.2, fiberG: 0.4, sodiumMg: 145 },
    defaultCooking: "steamed",
    color: "#FDE047",
  },
};

export const OIL_RETENTION: Record<CookingMethod, number> = {
  raw: 0.0,
  boiled: 0.0,
  steamed: 0.0,
  grilled: 0.25,
  baked: 0.35,
  sauteed: 0.6,
  pan_fried: 0.72,
  deep_fried: 0.9,
};

export interface SpiceProfile {
  labelKu: string;
  labelEn: string;
  sodiumMgPerServing: number;
  caloriesPerServing: number;
  netCarbsPerServing: number;
}

export const SPICE_PROFILES: Record<string, SpiceProfile> = {
  salt: { labelKu: "خوێ", labelEn: "Salt", sodiumMgPerServing: 380, caloriesPerServing: 0, netCarbsPerServing: 0 },
  sumac: { labelKu: "سوماق", labelEn: "Sumac", sodiumMgPerServing: 2, caloriesPerServing: 6, netCarbsPerServing: 1.0 },
  turmeric: { labelKu: "زەردەچەوە", labelEn: "Turmeric", sodiumMgPerServing: 2, caloriesPerServing: 9, netCarbsPerServing: 1.3 },
  black_pepper: { labelKu: "بیبەری ڕەش", labelEn: "Black Pepper", sodiumMgPerServing: 1, caloriesPerServing: 5, netCarbsPerServing: 0.8 },
  garlic_powder: { labelKu: "پۆدەری سیر", labelEn: "Garlic Powder", sodiumMgPerServing: 2, caloriesPerServing: 10, netCarbsPerServing: 2.0 },
  soy_sauce: { labelKu: "سۆسی سۆیا", labelEn: "Soy Sauce", sodiumMgPerServing: 920, caloriesPerServing: 8, netCarbsPerServing: 0.8 },
  baharat: { labelKu: "بەهاراتی کوردی", labelEn: "Kurdish Baharat", sodiumMgPerServing: 6, caloriesPerServing: 8, netCarbsPerServing: 1.2 },
};

export interface DetectedFoodItem {
  item_id: string;
  estimated_grams: number;
  confidence: number;
  cooking_method?: CookingMethod;
  spices?: string[];
  oil_type?: "olive_oil" | "butter_ghee" | "none";
  estimated_oil_grams?: number;
  notes_ku?: string;
}

export interface ComputedFoodBreakdown {
  item_id: string;
  nameKu: string;
  nameEn: string;
  grams: number;
  confidence: number;
  calories: number;
  proteinG: number;
  fatG: number;
  netCarbsG: number;
  sodiumMg: number;
  oilAddedG: number;
  color: string;
  sharePct: number;
  cookingMethod: CookingMethod;
  spices: string[];
  notesKu: string;
}

export interface HybridPlateSummary {
  items: ComputedFoodBreakdown[];
  totals: {
    calories: number;
    proteinG: number;
    fatG: number;
    netCarbsG: number;
    sodiumMg: number;
    totalGrams: number;
  };
  averageConfidence: number;
  referenceObjectDetected: boolean;
  dietMode: DietMode;
  warningsKu: string[];
  warningsEn: string[];
  isKetoFriendly: boolean;
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function calculateHybridPlate(params: {
  items: DetectedFoodItem[];
  overrides?: Record<string, number>;
  referenceObjectDetected?: boolean;
  dietMode?: DietMode;
  aiWarningsKu?: string[];
}): HybridPlateSummary {
  const {
    items,
    overrides = {},
    referenceObjectDetected = false,
    dietMode = "keto",
    aiWarningsKu = [],
  } = params;

  const confBoost = referenceObjectDetected ? 0.08 : 0;
  let totalCalories = 0;
  let totalProteinG = 0;
  let totalFatG = 0;
  let totalNetCarbsG = 0;
  let totalSodiumMg = 0;
  let totalGrams = 0;
  let confSum = 0;

  const computed: ComputedFoodBreakdown[] = items.map((raw) => {
    const db = FOOD_DB[raw.item_id] ?? FOOD_DB.chicken_breast_grilled;
    const rawGrams = overrides[raw.item_id] ?? raw.estimated_grams;
    const grams = Math.max(0, Math.min(2500, Number(rawGrams) || 0));
    const ratio = grams / 100;
    const method: CookingMethod = raw.cooking_method ?? db.defaultCooking;
    const retention = OIL_RETENTION[method] ?? 0;

    // Base nutrition
    let calories = db.per100g.calories * ratio;
    const proteinG = db.per100g.proteinG * ratio;
    let fatG = db.per100g.fatG * ratio;
    let netCarbsG = Math.max(0, (db.per100g.carbsG - db.per100g.fiberG) * ratio);
    let sodiumMg = db.per100g.sodiumMg * ratio;

    // Retained cooking oil contribution
    const rawOil = Math.max(0, Number(raw.estimated_oil_grams) || 0);
    const oilType = raw.oil_type && raw.oil_type !== "none" ? raw.oil_type : null;
    const oilAddedG = oilType ? rawOil * retention : 0;
    if (oilType && oilAddedG > 0) {
      const oilDb = FOOD_DB[oilType] ?? FOOD_DB.olive_oil;
      const oilRatio = oilAddedG / 100;
      calories += oilDb.per100g.calories * oilRatio;
      fatG += oilDb.per100g.fatG * oilRatio;
    }

    // Spice profile contributions
    const spices = Array.isArray(raw.spices) ? raw.spices : [];
    for (const spKey of spices) {
      const sp = SPICE_PROFILES[spKey];
      if (!sp) continue;
      sodiumMg += sp.sodiumMgPerServing;
      calories += sp.caloriesPerServing;
      netCarbsG += sp.netCarbsPerServing;
    }

    const confidence = Math.min(0.99, Math.max(0.25, (Number(raw.confidence) || 0.7) + confBoost));

    totalCalories += calories;
    totalProteinG += proteinG;
    totalFatG += fatG;
    totalNetCarbsG += netCarbsG;
    totalSodiumMg += sodiumMg;
    totalGrams += grams;
    confSum += confidence;

    return {
      item_id: raw.item_id,
      nameKu: db.nameKu,
      nameEn: db.nameEn,
      grams: Math.round(grams),
      confidence: Math.round(confidence * 100) / 100,
      calories: Math.round(calories),
      proteinG: round1(proteinG),
      fatG: round1(fatG),
      netCarbsG: round1(netCarbsG),
      sodiumMg: Math.round(sodiumMg),
      oilAddedG: round1(oilAddedG),
      color: db.color,
      sharePct: 0,
      cookingMethod: method,
      spices,
      notesKu: raw.notes_ku || "",
    };
  });

  const safeCal = Math.max(1, totalCalories);
  for (const item of computed) {
    item.sharePct = Math.round((item.calories / safeCal) * 100);
  }

  const dedupeStrings = (arr: string[]): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of arr) {
      const normalized = raw.trim().replace(/\s+/g, " ");
      if (!normalized) continue;
      // Normalize sodium/keto warning prefix keys so duplicate AI + deterministic warnings collapse into one
      const key = normalized.startsWith("ئاگاداری سۆدیۆم:")
        ? "__sodium_ku__"
        : normalized.startsWith("Sodium warning:")
          ? "__sodium_en__"
          : normalized.startsWith("ئاگاداری کیتۆ:")
            ? "__keto_ku__"
            : normalized.startsWith("Keto warning:")
              ? "__keto_en__"
              : normalized;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(normalized);
      }
    }
    return out;
  };

  const warningsKuRaw = [...aiWarningsKu];
  const warningsEnRaw: string[] = [];

  if (dietMode === "keto" && totalNetCarbsG > 25) {
    warningsKuRaw.push(
      `ئاگاداری کیتۆ: کاربی سافی (${round1(totalNetCarbsG)}g) لە سنووری ٢٥ گرام تێپەڕیوە.`
    );
    warningsEnRaw.push(
      `Keto warning: Net carbs (${round1(totalNetCarbsG)}g) exceed the 25g daily cap.`
    );
  }

  if (totalSodiumMg > 1200) {
    warningsKuRaw.push(
      `ئاگاداری سۆدیۆم: بڕی خوێ/سۆدیۆم (${Math.round(totalSodiumMg)} mg) لە ١٢٠٠ ملگم زیاترە.`
    );
    warningsEnRaw.push(
      `Sodium warning: Plate sodium (${Math.round(totalSodiumMg)} mg) exceeds 1200 mg.`
    );
  }

  if (dietMode === "cutting" && totalCalories > 750) {
    warningsKuRaw.push(`تێبینی چەوری سووتاندن: ئەم ژەمە ${Math.round(totalCalories)} کالۆرییە — لەگەڵ ئامانجی ڕۆژانە بگونجێنە.`);
    warningsEnRaw.push(`Cutting note: This meal is ${Math.round(totalCalories)} kcal — balance your remaining budget.`);
  }

  const warningsKu = dedupeStrings(warningsKuRaw);
  const warningsEn = dedupeStrings(warningsEnRaw);

  return {
    items: computed,
    totals: {
      calories: Math.round(totalCalories),
      proteinG: round1(totalProteinG),
      fatG: round1(totalFatG),
      netCarbsG: round1(totalNetCarbsG),
      sodiumMg: Math.round(totalSodiumMg),
      totalGrams: Math.round(totalGrams),
    },
    averageConfidence: computed.length ? Math.round((confSum / computed.length) * 100) / 100 : 0,
    referenceObjectDetected,
    dietMode,
    warningsKu,
    warningsEn,
    isKetoFriendly: totalNetCarbsG <= 15,
  };
}

export const DEMO_HYBRID_PLATE: DetectedFoodItem[] = [
  {
    item_id: "chicken_breast_grilled",
    estimated_grams: 180,
    confidence: 0.86,
    cooking_method: "grilled",
    spices: ["sumac", "black_pepper", "salt"],
    oil_type: "olive_oil",
    estimated_oil_grams: 12,
    notes_ku: "سنگی مریشکی برژاو بە سوماق و زەیتی زەیتوون",
  },
  {
    item_id: "avocado",
    estimated_grams: 85,
    confidence: 0.88,
    cooking_method: "raw",
    spices: ["salt"],
    oil_type: "none",
    estimated_oil_grams: 0,
    notes_ku: "نیو ئەڤۆکادۆی تازە",
  },
  {
    item_id: "egg_whole_boiled",
    estimated_grams: 100,
    confidence: 0.84,
    cooking_method: "boiled",
    spices: ["black_pepper"],
    oil_type: "none",
    estimated_oil_grams: 0,
    notes_ku: "٢ هێلکەی کوڵاو",
  },
  {
    item_id: "cucumber_tomato_salad",
    estimated_grams: 140,
    confidence: 0.81,
    cooking_method: "raw",
    spices: ["sumac"],
    oil_type: "olive_oil",
    estimated_oil_grams: 6,
    notes_ku: "زەڵاتەی سەوزە بە سوماق",
  },
];
