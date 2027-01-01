import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  analyzeVoiceExcuse,
  buildBloodworkReport,
  calculateElectrolytes,
  calculateGki,
  calculateHrvReadiness,
  calculateOneRepMaxPlan,
  estimateBiologicalAge,
  estimateBodyFatNavy,
  generateDynamicMicroWorkout,
  generateGpxRouteXml,
  matchFridgeLeftoversToKeto,
  scanLabelForHiddenTraps,
} from "./elitePerformance.ts";

describe("elitePerformance", () => {
  it("calculates GKI zones accurately", () => {
    const deep = calculateGki(72, 2.0);
    assert.equal(deep.zone, "deep_therapeutic");
    const out = calculateGki(140, 0.2);
    assert.equal(out.zone, "out_of_ketosis");
  });

  it("scales electrolytes up in high heat and strict keto", () => {
    const cool = calculateElectrolytes({ durationMin: 60, ambientTempC: 15, sweatRate: "low", ketoStrict: false });
    const hot = calculateElectrolytes({ durationMin: 60, ambientTempC: 35, sweatRate: "heavy", ketoStrict: true });
    assert.ok(hot.sodiumMg > cool.sodiumMg * 2);
    assert.ok(hot.extraWaterMl > cool.extraWaterMl);
  });

  it("builds a 12-week 1RM progressive overload plan with deloads", () => {
    const plan = calculateOneRepMaxPlan(100, 5, 80);
    assert.equal(plan.oneRmKg, 117);
    assert.equal(plan.weeks.length, 12);
    assert.equal(plan.weeks[3].setsReps, "3×5 (سووک)");
    assert.equal(plan.weeks[11].setsReps, "1RM Test");
  });

  it("computes HRV readiness score and overtraining status", () => {
    const pr = calculateHrvReadiness({ hrvMs: 85, baselineHrvMs: 70, restingHr: 52, sleepHours: 8, soreness1To10: 2 });
    assert.equal(pr.status, "pr_day");
    const tired = calculateHrvReadiness({ hrvMs: 32, baselineHrvMs: 70, restingHr: 80, sleepHours: 4.5, soreness1To10: 9 });
    assert.equal(tired.status, "recovery");
  });

  it("generates dynamic micro-workout scaled to exact minutes", () => {
    const w = generateDynamicMicroWorkout(22, 80, 80);
    assert.equal(w.durationMin, 22);
    assert.equal(w.blocks.length, 5);
    assert.ok(w.estimatedBurnKcal > 150);
  });

  it("detects voice excuses vs real injury warnings", () => {
    const excuse = analyzeVoiceExcuse("ئەمڕۆ ماندووم و باران دەبارێت سبەی دەیکەم");
    assert.equal(excuse.isExcuse, true);
    const injury = analyzeVoiceExcuse("هەست بە ئازاری توند و پێکان دەکەم");
    assert.equal(injury.isExcuse, false);
  });

  it("flags hidden seed oils and sugars on food labels", () => {
    const dirty = scanLabelForHiddenTraps("Ingredients: Canola oil, Maltodextrin, salt");
    assert.equal(dirty.clean, false);
    assert.ok(dirty.seedOils.includes("canola"));
    assert.ok(dirty.hiddenSugars.includes("maltodextrin"));
    const clean = scanLabelForHiddenTraps("Olive oil, sea salt, garlic");
    assert.equal(clean.clean, true);
    assert.equal(clean.score, 100);
  });

  it("estimates body fat, bloodwork, biological age, leftovers, and valid GPX XML", () => {
    const bf = estimateBodyFatNavy({ sex: "male", heightCm: 178, neckCm: 38, waistCm: 84 });
    assert.ok(bf > 8 && bf < 25);
    const report = buildBloodworkReport({ ldl: 120, hdl: 65, triglycerides: 75, fastingInsulin: 4.2, testosterone: 620 });
    assert.equal(report[0].status, "optimal");
    const bioAge = estimateBiologicalAge({ chronologicalAge: 30, sleepHours: 8, restingHr: 54, bodyFatPct: 14, weeklyWorkouts: 5 });
    assert.ok(bioAge < 30);
    const meals = matchFridgeLeftoversToKeto("هێلکە و ئەڤۆکادۆ");
    assert.ok(meals.length >= 2);
    const gpx = generateGpxRouteXml("Azmar Climb", [{ lat: 35.56, lng: 45.44 }, { lat: 35.57, lng: 45.46 }]);
    assert.ok(gpx.includes("<gpx") && gpx.includes("Azmar Climb") && gpx.includes("</trk>"));
  });
});
