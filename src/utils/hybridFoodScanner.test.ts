import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateHybridPlate, DEMO_HYBRID_PLATE } from "./hybridFoodScanner.ts";

test("calculateHybridPlate boosts confidence when reference object detected", () => {
  const withoutRef = calculateHybridPlate({
    items: DEMO_HYBRID_PLATE,
    referenceObjectDetected: false,
    dietMode: "keto",
  });
  const withRef = calculateHybridPlate({
    items: DEMO_HYBRID_PLATE,
    referenceObjectDetected: true,
    dietMode: "keto",
  });
  assert.ok(withRef.averageConfidence > withoutRef.averageConfidence);
  assert.ok(Math.abs(withRef.averageConfidence - withoutRef.averageConfidence - 0.08) < 0.02);
});

test("calculateHybridPlate applies user gram overrides accurately", () => {
  const base = calculateHybridPlate({
    items: [{ item_id: "chicken_breast_grilled", estimated_grams: 100, confidence: 0.8 }],
  });
  const doubled = calculateHybridPlate({
    items: [{ item_id: "chicken_breast_grilled", estimated_grams: 100, confidence: 0.8 }],
    overrides: { chicken_breast_grilled: 200 },
  });
  assert.equal(doubled.totals.proteinG, base.totals.proteinG * 2);
  assert.equal(doubled.totals.calories, base.totals.calories * 2);
});

test("calculateHybridPlate emits keto warning above 25g net carbs and sodium warning above 1200mg", () => {
  const res = calculateHybridPlate({
    items: [
      { item_id: "kurdish_rice_pilaf", estimated_grams: 200, confidence: 0.9, spices: ["soy_sauce"] },
      { item_id: "halloumi_cheese", estimated_grams: 100, confidence: 0.9 },
    ],
    dietMode: "keto",
  });
  assert.equal(res.isKetoFriendly, false);
  assert.ok(res.warningsEn.some((w) => w.toLowerCase().includes("keto")));
  assert.ok(res.warningsEn.some((w) => w.toLowerCase().includes("sodium")));
});

test("calculateHybridPlate applies cooking oil retention for pan_fried vs boiled", () => {
  const boiled = calculateHybridPlate({
    items: [
      {
        item_id: "egg_whole_boiled",
        estimated_grams: 100,
        confidence: 0.85,
        cooking_method: "boiled",
        oil_type: "olive_oil",
        estimated_oil_grams: 10,
      },
    ],
  });
  const panFried = calculateHybridPlate({
    items: [
      {
        item_id: "egg_whole_boiled",
        estimated_grams: 100,
        confidence: 0.85,
        cooking_method: "pan_fried",
        oil_type: "olive_oil",
        estimated_oil_grams: 10,
      },
    ],
  });
  assert.equal(boiled.items[0].oilAddedG, 0);
  assert.ok(panFried.items[0].oilAddedG > 6);
  assert.ok(panFried.totals.calories > boiled.totals.calories);
});

test("calculateHybridPlate supports newly added Kurdish dishes and deduplicates sodium warnings", () => {
  const res = calculateHybridPlate({
    items: [
      { item_id: "lentil_soup", estimated_grams: 200, confidence: 0.88 },
      { item_id: "torshi_pickles", estimated_grams: 80, confidence: 0.85 },
      { item_id: "chicken_thigh_roasted", estimated_grams: 180, confidence: 0.9 },
      { item_id: "lamb_boiled_broth", estimated_grams: 150, confidence: 0.86 },
      { item_id: "onion_herb_salad", estimated_grams: 70, confidence: 0.82 },
      { item_id: "cooked_rice", estimated_grams: 150, confidence: 0.89 },
    ],
    referenceObjectDetected: true,
    dietMode: "keto",
    aiWarningsKu: [
      "ئاگاداری سۆدیۆم: بڕی خوێ/سۆدیۆم (2758 mg) لە ١٢٠٠ ملگم زیاترە.",
      "ئاگاداری سۆدیۆم: بڕی خوێ/سۆدیۆم (2758 mg) لە ١٢٠٠ ملگم زیاترە.",
    ],
  });
  assert.equal(res.items.length, 6);
  assert.ok(res.items.some((i) => i.nameKu === "شۆربای نیسک"));
  assert.ok(res.items.some((i) => i.nameKu === "تورشی"));
  assert.ok(res.items.some((i) => i.nameKu === "ڕانی مریشکی برژاو"));
  assert.ok(res.items.some((i) => i.nameKu === "گۆشتی بەرخی کوڵاو بە گۆشتاو"));
  assert.ok(res.items.some((i) => i.nameKu === "زەڵاتەی پیاز و سەوزە"));
  const sodiumWarnings = res.warningsKu.filter((w) => w.startsWith("ئاگاداری سۆدیۆم:"));
  assert.equal(sodiumWarnings.length, 1);
});

