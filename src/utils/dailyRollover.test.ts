import test from "node:test";
import assert from "node:assert/strict";
import {
  computeDailyLogEntry,
  detectDeviceLabel,
  formatCountdownToMidnight,
  getLocalDateKey,
  hasDayActivity,
  isUserOnlineNow,
  mergeDailyLogs,
  shouldRolloverDay,
} from "./dailyRollover";
import type { MealEntry } from "../types/kurdFit";

const sampleMeals: MealEntry[] = [
  {
    id: "m1",
    nameKu: "کەبابی کوردی",
    nameEn: "Kurdish Kebab",
    slot: "lunch",
    calories: 1200,
    proteinG: 80,
    fatG: 90,
    netCarbsG: 5,
    isKeto: true,
    timestamp: "13:00",
  },
  {
    id: "m2",
    nameKu: "هێلکە و کەرە",
    nameEn: "Eggs & Butter",
    slot: "breakfast",
    calories: 800,
    proteinG: 40,
    fatG: 65,
    netCarbsG: 3,
    isKeto: true,
    timestamp: "08:30",
  },
];

test("getLocalDateKey formats YYYY-MM-DD", () => {
  const key = getLocalDateKey(new Date(2027, 0, 5, 14, 30));
  assert.equal(key, "2027-01-05");
});

test("shouldRolloverDay detects date change safely", () => {
  assert.equal(shouldRolloverDay(null, "2027-01-02"), false);
  assert.equal(shouldRolloverDay("", "2027-01-02"), false);
  assert.equal(shouldRolloverDay("2027-01-02", "2027-01-02"), false);
  assert.equal(shouldRolloverDay("2027-01-01", "2027-01-02"), true);
});

test("computeDailyLogEntry computes eaten, remaining, and over-goal calories", () => {
  const entry = computeDailyLogEntry({
    dateKey: "2027-01-01",
    meals: sampleMeals,
    profile: { dailyCalorieGoal: 2400, dailyNetCarbLimitG: 20, dailyWaterGoalMl: 2800 },
    waterMl: 1750,
    ketoneMmol: 1.4,
    glucoseMgDl: 84,
    savedAtIso: "2027-01-02T00:00:05.000Z",
  });
  assert.equal(entry.caloriesEaten, 2000);
  assert.equal(entry.caloriesRemaining, 400);
  assert.equal(entry.proteinG, 120);
  assert.equal(entry.fatG, 155);
  assert.equal(entry.netCarbsG, 8);
  assert.equal(entry.mealsCount, 2);
  assert.ok(entry.mealsSummary.includes("کەبابی کوردی"));
  assert.equal(hasDayActivity(entry), true);

  const over = computeDailyLogEntry({
    dateKey: "2027-01-01",
    meals: sampleMeals,
    profile: { dailyCalorieGoal: 1800, dailyNetCarbLimitG: 20, dailyWaterGoalMl: 2800 },
    waterMl: 0,
    ketoneMmol: 0,
    glucoseMgDl: 0,
  });
  assert.equal(over.caloriesRemaining, -200);
});

test("hasDayActivity skips completely empty days", () => {
  const empty = computeDailyLogEntry({
    dateKey: "2027-01-01",
    meals: [],
    profile: { dailyCalorieGoal: 2000, dailyNetCarbLimitG: 20, dailyWaterGoalMl: 2500 },
    waterMl: 0,
    ketoneMmol: 0,
    glucoseMgDl: 0,
  });
  assert.equal(hasDayActivity(empty), false);
});

test("mergeDailyLogs deduplicates by dateKey and sorts newest first", () => {
  const a = computeDailyLogEntry({
    dateKey: "2027-01-01",
    meals: sampleMeals.slice(0, 1),
    profile: { dailyCalorieGoal: 2000, dailyNetCarbLimitG: 20, dailyWaterGoalMl: 2500 },
    waterMl: 500,
    ketoneMmol: 0,
    glucoseMgDl: 0,
    savedAtIso: "2027-01-01T10:00:00.000Z",
  });
  const aUpdated = { ...a, caloriesEaten: 2000, savedAtIso: "2027-01-01T23:59:00.000Z" };
  const b = { ...a, dateKey: "2027-01-03", savedAtIso: "2027-01-03T10:00:00.000Z" };
  const merged = mergeDailyLogs([a], [aUpdated, b]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].dateKey, "2027-01-03");
  assert.equal(merged[1].caloriesEaten, 2000);
});

test("formatCountdownToMidnight computes hours and minutes remaining", () => {
  const label = formatCountdownToMidnight(new Date(2027, 0, 1, 18, 30, 0));
  assert.equal(label, "05h 30m");
});

test("detectDeviceLabel identifies mobile/tablet/desktop accurately", () => {
  assert.equal(detectDeviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), "Mobile · iOS");
  assert.equal(detectDeviceLabel("Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile Safari/537.36"), "Mobile · Android");
  assert.equal(detectDeviceLabel("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)"), "Tablet");
  assert.equal(detectDeviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "Desktop · Windows");
});

test("isUserOnlineNow enforces 3-minute active heartbeat window", () => {
  const now = Date.parse("2027-01-01T12:00:00.000Z");
  assert.equal(isUserOnlineNow("2027-01-01T11:58:30.000Z", true, now), true);
  assert.equal(isUserOnlineNow("2027-01-01T11:56:00.000Z", true, now), false);
  assert.equal(isUserOnlineNow("2027-01-01T11:59:50.000Z", false, now), false);
  assert.equal(isUserOnlineNow(null, true, now), false);
});
