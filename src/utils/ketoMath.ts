import type { ActivityLevel, GenderType, GoalType, MealEntry } from "../types/kurdFit";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

/**
 * Mifflin-St Jeor Basal Metabolic Rate (BMR) calculation.
 */
export function calculateBmr(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: GenderType
): number {
  const safeWeight = Math.max(30, Math.min(300, weightKg));
  const safeHeight = Math.max(120, Math.min(240, heightCm));
  const safeAge = Math.max(14, Math.min(100, age));
  const base = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
  return Math.round(gender === "male" ? base + 5 : base - 161);
}

/**
 * Total Daily Energy Expenditure (TDEE).
 */
export function calculateTdee(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activityLevel] ?? 1.55));
}

/**
 * Computes recommended daily calories, macros (keto-first), and hydration goals.
 */
export function calculateMacroTargets(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  gender: GenderType;
  activityLevel: ActivityLevel;
  goal: GoalType;
}): {
  bmr: number;
  tdee: number;
  dailyCalorieGoal: number;
  dailyProteinGoalG: number;
  dailyFatGoalG: number;
  dailyNetCarbLimitG: number;
  dailyWaterGoalMl: number;
} {
  const bmr = calculateBmr(params.weightKg, params.heightCm, params.age, params.gender);
  const tdee = calculateTdee(bmr, params.activityLevel);

  let calorieDelta = 0;
  let carbLimit = 25;
  let proteinPerKg = 1.8;

  switch (params.goal) {
    case "keto_cut":
      calorieDelta = -450;
      carbLimit = 20;
      proteinPerKg = 1.9;
      break;
    case "muscle_gain":
      calorieDelta = 280;
      carbLimit = 35;
      proteinPerKg = 2.1;
      break;
    case "fasting":
      calorieDelta = -300;
      carbLimit = 25;
      proteinPerKg = 1.85;
      break;
    case "maintain":
    default:
      calorieDelta = 0;
      carbLimit = 30;
      proteinPerKg = 1.7;
      break;
  }

  const dailyCalorieGoal = Math.max(1250, tdee + calorieDelta);
  const dailyProteinGoalG = Math.round(params.weightKg * proteinPerKg);
  const proteinCals = dailyProteinGoalG * 4;
  const carbCals = carbLimit * 4;
  const remainingFatCals = Math.max(400, dailyCalorieGoal - proteinCals - carbCals);
  const dailyFatGoalG = Math.round(remainingFatCals / 9);
  const dailyWaterGoalMl = Math.max(2000, Math.round(params.weightKg * 35));

  return {
    bmr,
    tdee,
    dailyCalorieGoal,
    dailyProteinGoalG,
    dailyFatGoalG,
    dailyNetCarbLimitG: carbLimit,
    dailyWaterGoalMl,
  };
}

/**
 * Sums total nutrition from meal logs.
 */
export function sumMeals(meals: MealEntry[]): {
  calories: number;
  proteinG: number;
  fatG: number;
  netCarbsG: number;
} {
  return meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + Math.max(0, meal.calories || 0),
      proteinG: acc.proteinG + Math.max(0, meal.proteinG || 0),
      fatG: acc.fatG + Math.max(0, meal.fatG || 0),
      netCarbsG: +(acc.netCarbsG + Math.max(0, meal.netCarbsG || 0)).toFixed(1),
    }),
    { calories: 0, proteinG: 0, fatG: 0, netCarbsG: 0 }
  );
}

/**
 * Glucose Ketone Index (GKI) = (glucose in mg/dL / 18) / ketones in mmol/L.
 */
export function calculateGki(glucoseMgDl: number, ketoneMmol: number): number | null {
  if (glucoseMgDl <= 0 || ketoneMmol <= 0) return null;
  const glucoseMmol = glucoseMgDl / 18;
  return +(glucoseMmol / ketoneMmol).toFixed(2);
}

/**
 * Epley 1-Rep Max (1RM) estimator.
 */
export function calculateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg);
  return Math.round(weightKg * (1 + reps / 30));
}

/**
 * Computes athlete level & progress toward next level from XP.
 */
export function calculateLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const xpPerLevel = 500;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const currentLevelXp = safeXp % xpPerLevel;
  const progressPct = Math.min(100, Math.round((currentLevelXp / xpPerLevel) * 100));
  return { level, currentLevelXp, nextLevelXp: xpPerLevel, progressPct };
}
