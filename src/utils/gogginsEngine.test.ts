import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BRUTAL_TRUTHS_KU,
  CAMERA_EXERCISE_IDS,
  GOGGINS_100_FEATURES,
  GRIT_STORIES_KU,
  HOTEL_WORKOUTS_KU,
  MILITARY_RANKS_KU,
  TACTICAL_107_FEATURES,
  getAgeCalibration,
  getDisciplineRankInfo,
  getRankInfo,
} from "./gogginsEngine.ts";

test("getAgeCalibration returns all 4 brackets and expected max heart rate formula", () => {
  const youth = getAgeCalibration(16, "beginner", "mental_strength");
  const peak = getAgeCalibration(26, "intermediate", "mental_strength");
  const prime = getAgeCalibration(42, "intermediate", "mental_strength");
  const senior = getAgeCalibration(58, "beginner", "endurance");
  assert.equal(youth.ageBracket, "13-17");
  assert.equal(peak.ageBracket, "18-35");
  assert.equal(prime.ageBracket, "36-49");
  assert.equal(senior.ageBracket, "50+");
  assert.equal(peak.maxHeartRateHint, Math.round(208 - 0.7 * 26));
  assert.ok(peak.restSeconds < youth.restSeconds);
});

test("dual ranking systems calculate rank progression cleanly", () => {
  const d = getDisciplineRankInfo(500, 10); // 1000 pts -> 40% Breaker
  assert.equal(d.current.titleEn, "40% Breaker");
  const m = getRankInfo(9000, MILITARY_RANKS_KU);
  assert.equal(m.progressPct, 100);
});

test("Goggins catalogs contain exact 13 camera exercises, 100 features, 107 tactical features, and built-in content", () => {
  assert.equal(CAMERA_EXERCISE_IDS.length, 13);
  assert.equal(GOGGINS_100_FEATURES.length, 100);
  assert.equal(TACTICAL_107_FEATURES.length, 107);
  assert.equal(BRUTAL_TRUTHS_KU.length, 5);
  assert.equal(HOTEL_WORKOUTS_KU.length, 2);
  assert.equal(GRIT_STORIES_KU.length, 3);
});
