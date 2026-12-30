import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateBmr,
  calculateTdee,
  calculateMacroTargets,
  sumMeals,
  calculateGki,
  calculateOneRepMax,
  calculateLevelFromXp,
} from "./ketoMath";

test("calculateBmr returns expected Mifflin-St Jeor values", () => {
  assert.equal(calculateBmr(80, 180, 25, "male"), 1805);
  assert.equal(calculateBmr(65, 165, 28, "female"), 1380);
});

test("calculateTdee scales BMR by activity multiplier", () => {
  assert.equal(calculateTdee(1800, "moderate"), 2790);
  assert.equal(calculateTdee(1800, "sedentary"), 2160);
});

test("calculateMacroTargets enforces strict 20g net carb limit on keto_cut", () => {
  const targets = calculateMacroTargets({
    weightKg: 82,
    heightCm: 180,
    age: 26,
    gender: "male",
    activityLevel: "moderate",
    goal: "keto_cut",
  });
  assert.equal(targets.dailyNetCarbLimitG, 20);
  assert.ok(targets.dailyCalorieGoal < targets.tdee);
  assert.ok(targets.dailyProteinGoalG >= 150);
  assert.ok(targets.dailyFatGoalG > 80);
  assert.equal(targets.dailyWaterGoalMl, 2870);
});

test("sumMeals aggregates calories and macros accurately", () => {
  const total = sumMeals([
    {
      id: "1",
      nameKu: "کەباب",
      nameEn: "Kebab",
      slot: "lunch",
      calories: 520,
      proteinG: 42,
      fatG: 36,
      netCarbsG: 2.5,
      isKeto: true,
      timestamp: "12:00",
    },
    {
      id: "2",
      nameKu: "ئەڤۆکادۆ",
      nameEn: "Avocado",
      slot: "snack",
      calories: 240,
      proteinG: 3,
      fatG: 22,
      netCarbsG: 2.2,
      isKeto: true,
      timestamp: "16:00",
    },
  ]);
  assert.deepEqual(total, {
    calories: 760,
    proteinG: 45,
    fatG: 58,
    netCarbsG: 4.7,
  });
});

test("calculateGki returns accurate index and handles zero safely", () => {
  assert.equal(calculateGki(90, 2.0), 2.5);
  assert.equal(calculateGki(80, 0), null);
});

test("calculateOneRepMax uses Epley formula", () => {
  assert.equal(calculateOneRepMax(100, 1), 100);
  assert.equal(calculateOneRepMax(100, 6), 120);
});

test("calculateLevelFromXp calculates level and progress percentage", () => {
  assert.deepEqual(calculateLevelFromXp(750), {
    level: 2,
    currentLevelXp: 250,
    nextLevelXp: 500,
    progressPct: 50,
  });
});
