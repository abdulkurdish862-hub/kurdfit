import test from "node:test";
import assert from "node:assert/strict";
import { computePackageSubtotal, evaluateDiscountCode } from "./paymentDiscount";
import type {
  DiscountCodeRecord,
  MembershipPackageConfig,
  PromoBannerConfig,
  ReferralCodeRecord,
} from "../types/kurdFit";

const BASE_PKG: MembershipPackageConfig = {
  id: "pkg_pro",
  titleKu: "کیتۆ پڕۆ",
  subtitleKu: "مانگانە",
  tier: "pro",
  durationDays: 30,
  priceIqd: 20000,
  discountActive: false,
  discountType: "percent",
  discountValue: 0,
  discountLabelKu: "",
  enabledMethods: ["fib", "fastpay"],
};

const SALE_PKG: MembershipPackageConfig = {
  ...BASE_PKG,
  discountActive: true,
  discountType: "percent",
  discountValue: 10,
};

test("computePackageSubtotal handles percent sale and no sale", () => {
  assert.deepEqual(computePackageSubtotal(BASE_PKG), {
    original: 20000,
    packageSavings: 0,
    subtotal: 20000,
  });
  assert.deepEqual(computePackageSubtotal(SALE_PKG), {
    original: 20000,
    packageSavings: 2000,
    subtotal: 18000,
  });
});

test("evaluateDiscountCode applies percent admin code accurately", () => {
  const nowMs = Date.parse("2026-12-30T10:00:00Z");
  const codes: DiscountCodeRecord[] = [
    {
      id: "d1",
      code: "SAVE25",
      description: "25% off",
      discountType: "percent",
      discountValue: 25,
      active: true,
      maxUses: 10,
      usedCount: 2,
      maxUsesPerUser: 1,
      expiresAtIso: "2027-01-10T00:00:00Z",
      createdAt: "2026-12-01T00:00:00Z",
    },
  ];
  const res = evaluateDiscountCode({ rawCode: " save25 ", pkg: BASE_PKG, discountCodes: codes, nowMs });
  assert.equal(res.valid, true);
  assert.equal(res.code, "SAVE25");
  assert.equal(res.codeDiscountIqd, 5000);
  assert.equal(res.finalPriceIqd, 15000);
  assert.equal(res.totalSavingsIqd, 5000);
  assert.equal(res.label, "25%");
});

test("evaluateDiscountCode stacks fixed code on top of package sale and caps at 0", () => {
  const nowMs = Date.parse("2026-12-30T10:00:00Z");
  const codes: DiscountCodeRecord[] = [
    {
      id: "d2",
      code: "FLAT5000",
      description: "5000 off",
      discountType: "fixed",
      discountValue: 5000,
      active: true,
      maxUses: 10,
      usedCount: 0,
      maxUsesPerUser: 1,
      expiresAtIso: "2027-01-10T00:00:00Z",
      createdAt: "2026-12-01T00:00:00Z",
    },
  ];
  const res = evaluateDiscountCode({ rawCode: "FLAT5000", pkg: SALE_PKG, discountCodes: codes, nowMs });
  assert.equal(res.valid, true);
  assert.equal(res.packageSavingsIqd, 2000);
  assert.equal(res.codeDiscountIqd, 5000);
  assert.equal(res.totalSavingsIqd, 7000);
  assert.equal(res.finalPriceIqd, 13000);
});

test("evaluateDiscountCode validates promo banner and rejects expired or exhausted codes", () => {
  const nowMs = Date.parse("2026-12-30T10:00:00Z");
  const promo: PromoBannerConfig = {
    active: true,
    discountType: "percent",
    discountValue: 20,
    code: "KURDFIT20",
    expiresAtIso: "2027-01-01T00:00:00Z",
    durationHours: 48,
    maxUses: 5,
    usedCount: 1,
    maxUsesPerUser: 1,
    labelKu: "ئۆفەر",
    labelEn: "Offer",
  };
  const ok = evaluateDiscountCode({ rawCode: "kurdfit20", pkg: BASE_PKG, promoBanner: promo, nowMs });
  assert.equal(ok.valid, true);
  assert.equal(ok.source, "promo");
  assert.equal(ok.codeDiscountIqd, 4000);
  assert.equal(ok.finalPriceIqd, 16000);

  const expired = evaluateDiscountCode({
    rawCode: "KURDFIT20",
    pkg: BASE_PKG,
    promoBanner: { ...promo, expiresAtIso: "2026-01-01T00:00:00Z" },
    nowMs,
  });
  assert.equal(expired.valid, false);
  assert.equal(expired.errorReason, "expired");

  const refLocked: ReferralCodeRecord[] = [
    {
      code: "FRIEND15",
      ownerUid: "u1",
      ownerEmail: "a@b.com",
      totalUses: 0,
      maxUses: 10,
      locked: true,
      rewardPercent: 15,
      createdAt: "2026-12-01T00:00:00Z",
    },
  ];
  const locked = evaluateDiscountCode({ rawCode: "FRIEND15", pkg: BASE_PKG, referralCodes: refLocked, nowMs });
  assert.equal(locked.valid, false);
  assert.equal(locked.errorReason, "locked");

  const refActive = evaluateDiscountCode({
    rawCode: "FRIEND15",
    pkg: BASE_PKG,
    referralCodes: [{ ...refLocked[0], locked: false }],
    nowMs,
  });
  assert.equal(refActive.valid, true);
  assert.equal(refActive.source, "referral");
  assert.equal(refActive.codeDiscountIqd, 3000);
  assert.equal(refActive.finalPriceIqd, 17000);
});
