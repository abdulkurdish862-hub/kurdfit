import assert from "node:assert/strict";
import test from "node:test";
import {
  assessBurnoutVsLaziness,
  build4x4x48Schedule,
  computeBadDayRatio,
  computeGogginsRank,
  computeMementoMori,
  computePullupProgress,
  detectExcuses,
  evaluateAntiSoftBadges,
  generatePrisonWorkout,
  isGogginsTrialActive,
  spinPunishmentWheel,
} from "./gogginsEngine";

test("computeGogginsRank progresses cleanly from Civilian to Goggins Tier", () => {
  assert.equal(computeGogginsRank({ xp: 0 }).rank.id, "civilian");
  assert.equal(computeGogginsRank({ xp: 300 }).rank.id, "recruit");
  assert.equal(computeGogginsRank({ xp: 900 }).rank.id, "warrior");
  assert.equal(computeGogginsRank({ hellDaysCompleted: 7, totalPullups: 500 }).rank.id, "savage");
  assert.equal(computeGogginsRank({ xp: 9000 }).rank.id, "goggins_tier");
});

test("detectExcuses catches Kurdish, Arabic, and English excuse keywords", () => {
  assert.ok(detectExcuses("ئەمڕۆ زۆر ماندووم و کەشوهەوا خراپە").length >= 2);
  assert.ok(detectExcuses("أنا تعبان اليوم والطقس سيئ").length >= 2);
  assert.ok(detectExcuses("I am too tired and have no time tomorrow").length >= 3);
  assert.equal(detectExcuses("Completed 10km in the rain at 4am.").length, 0);
});

test("computeMementoMori returns remaining time and advances on tick", () => {
  const a = computeMementoMori(30, 80, 0);
  const b = computeMementoMori(30, 80, 60);
  assert.equal(a.yearsLeft, 50);
  assert.equal(a.totalSecondsLeft - b.totalSecondsLeft, 60);
  assert.ok(a.percentLived > 35 && a.percentLived < 40);
});

test("computePullupProgress compares accurately against 4030 record", () => {
  const p = computePullupProgress(100, 1000, 2015);
  assert.equal(p.allTimePctOfRecord, 50);
  assert.equal(p.remainingToRecord, 2015);
});

test("computeBadDayRatio computes percentage executed on hard days", () => {
  const res = computeBadDayRatio([
    { date: "2026-01-01", mood: 2, action: 9 },
    { date: "2026-01-02", mood: 3, action: 4 },
    { date: "2026-01-03", mood: 8, action: 9 },
  ]);
  assert.equal(res.hardDaysCount, 2);
  assert.equal(res.hardDaysExecuted, 1);
  assert.equal(res.ratioPct, 50);
});

test("assessBurnoutVsLaziness distinguishes rested mind vs physiological burnout", () => {
  const lazy = assessBurnoutVsLaziness({ sleepHours: 8, restingHr: 56, soreness: 2, consecutiveHardDays: 2 });
  assert.equal(lazy.verdict, "laziness");

  const burnt = assessBurnoutVsLaziness({ sleepHours: 4, restingHr: 84, soreness: 9, consecutiveHardDays: 12 });
  assert.equal(burnt.verdict, "burnout");
});

test("build4x4x48Schedule produces 12 exact 4-hour legs", () => {
  const legs = build4x4x48Schedule("2026-12-31T00:00:00.000Z");
  assert.equal(legs.length, 12);
  assert.equal(legs[0].offsetHours, 0);
  assert.equal(legs[11].offsetHours, 44);
  assert.equal(legs[0].distanceKm, 6.44);
});

test("spinPunishmentWheel and generatePrisonWorkout return valid items", () => {
  const spin = spinPunishmentWheel(() => 0.01);
  assert.equal(spin.index, 0);
  assert.ok(spin.item.en.length > 0);
  const hell = generatePrisonWorkout("hell");
  assert.equal(hell.rounds, 5);
  assert.ok(hell.exercises.length >= 4);
});

test("evaluateAntiSoftBadges unlocks only earned milestones", () => {
  const badges = evaluateAntiSoftBadges({
    fourAmCount: 2,
    sugarFreeDays: 10,
    noSocialDays: 7,
    hellDaysCompleted: 0,
    totalPullups: 1200,
    coldPlunges: 3,
  });
  assert.equal(badges.find((b) => b.id === "b1")?.unlocked, true);
  assert.equal(badges.find((b) => b.id === "b2")?.unlocked, false);
  assert.equal(badges.find((b) => b.id === "b3")?.unlocked, true);
  assert.equal(badges.find((b) => b.id === "b5")?.unlocked, true);
});

test("isGogginsTrialActive detects active and expired 7-day trial timestamps", () => {
  const now = Date.parse("2026-12-31T00:00:00.000Z");
  const active = isGogginsTrialActive("2027-01-05T00:00:00.000Z", now);
  assert.equal(active.active, true);
  assert.equal(active.daysRemaining, 5);
  assert.equal(isGogginsTrialActive("2026-12-30T00:00:00.000Z", now).active, false);
});
