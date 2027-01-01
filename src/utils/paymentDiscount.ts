import type {
  DiscountCodeRecord,
  MembershipPackageConfig,
  PromoBannerConfig,
  ReferralCodeRecord,
} from "../types/kurdFit";

export const DISCOUNT_CODES_STORAGE_KEY = "kf_discount_codes_v1";
export const REFERRAL_CODES_STORAGE_KEY = "kf_referral_codes_v1";

export type DiscountErrorReason =
  | "empty"
  | "not_found"
  | "expired"
  | "inactive"
  | "max_uses"
  | "locked";

export interface DiscountEvaluationResult {
  valid: boolean;
  code: string;
  source: "discount" | "promo" | "referral" | null;
  discountType: "percent" | "fixed" | null;
  discountValue: number;
  label: string;
  packagePriceIqd: number;
  packageSavingsIqd: number;
  subtotalAfterPackageIqd: number;
  codeDiscountIqd: number;
  totalSavingsIqd: number;
  finalPriceIqd: number;
  errorReason: DiscountErrorReason | null;
}

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
}

export function computePackageSubtotal(pkg: MembershipPackageConfig): {
  original: number;
  packageSavings: number;
  subtotal: number;
} {
  const original = Math.max(0, Math.round(Number(pkg.priceIqd) || 0));
  if (!pkg.discountActive || pkg.discountValue <= 0) {
    return { original, packageSavings: 0, subtotal: original };
  }
  const savings =
    pkg.discountType === "percent"
      ? Math.round(original * (Math.min(100, pkg.discountValue) / 100))
      : Math.round(Math.min(original, pkg.discountValue));
  const subtotal = Math.max(0, original - savings);
  return { original, packageSavings: original - subtotal, subtotal };
}

export function readStoredDiscountCodes(): DiscountCodeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DISCOUNT_CODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeStoredDiscountCodes(codes: DiscountCodeRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DISCOUNT_CODES_STORAGE_KEY, JSON.stringify(codes));
  } catch {
    // Ignore storage quota errors
  }
}

export function readStoredReferralCodes(): ReferralCodeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REFERRAL_CODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeStoredReferralCodes(codes: ReferralCodeRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REFERRAL_CODES_STORAGE_KEY, JSON.stringify(codes));
  } catch {
    // Ignore storage quota errors
  }
}

export function evaluateDiscountCode(params: {
  rawCode: string;
  pkg: MembershipPackageConfig;
  discountCodes?: DiscountCodeRecord[];
  promoBanner?: PromoBannerConfig | null;
  referralCodes?: ReferralCodeRecord[];
  nowMs?: number;
}): DiscountEvaluationResult {
  const {
    rawCode,
    pkg,
    discountCodes = [],
    promoBanner = null,
    referralCodes = [],
    nowMs = Date.now(),
  } = params;

  const { original, packageSavings, subtotal } = computePackageSubtotal(pkg);
  const code = normalizeCouponCode(rawCode);

  const makeFailure = (errorReason: DiscountErrorReason): DiscountEvaluationResult => ({
    valid: false,
    code,
    source: null,
    discountType: null,
    discountValue: 0,
    label: "",
    packagePriceIqd: original,
    packageSavingsIqd: packageSavings,
    subtotalAfterPackageIqd: subtotal,
    codeDiscountIqd: 0,
    totalSavingsIqd: packageSavings,
    finalPriceIqd: subtotal,
    errorReason,
  });

  if (!code) return makeFailure("empty");

  const applyValue = (
    source: "discount" | "promo" | "referral",
    discountType: "percent" | "fixed",
    discountValue: number
  ): DiscountEvaluationResult => {
    const safeVal = Math.max(0, Number(discountValue) || 0);
    const codeDiscount =
      discountType === "percent"
        ? Math.min(subtotal, Math.round(subtotal * (Math.min(100, safeVal) / 100)))
        : Math.min(subtotal, Math.round(safeVal));
    const finalPrice = Math.max(0, subtotal - codeDiscount);
    const label =
      discountType === "percent"
        ? `${Math.min(100, safeVal)}%`
        : `${safeVal.toLocaleString()} IQD`;
    return {
      valid: true,
      code,
      source,
      discountType,
      discountValue: safeVal,
      label,
      packagePriceIqd: original,
      packageSavingsIqd: packageSavings,
      subtotalAfterPackageIqd: subtotal,
      codeDiscountIqd: codeDiscount,
      totalSavingsIqd: packageSavings + codeDiscount,
      finalPriceIqd: finalPrice,
      errorReason: null,
    };
  };

  // 1. Check Admin Discount Codes
  const matchedDiscount = discountCodes.find((d) => normalizeCouponCode(d.code) === code);
  if (matchedDiscount) {
    if (!matchedDiscount.active) return makeFailure("inactive");
    const expMs = Date.parse(matchedDiscount.expiresAtIso);
    if (Number.isFinite(expMs) && expMs < nowMs) return makeFailure("expired");
    if (matchedDiscount.maxUses > 0 && matchedDiscount.usedCount >= matchedDiscount.maxUses) {
      return makeFailure("max_uses");
    }
    return applyValue("discount", matchedDiscount.discountType, matchedDiscount.discountValue);
  }

  // 2. Check Live Promo Banner Code
  if (promoBanner && normalizeCouponCode(promoBanner.code) === code) {
    if (!promoBanner.active) return makeFailure("inactive");
    const expMs = Date.parse(promoBanner.expiresAtIso);
    if (Number.isFinite(expMs) && expMs < nowMs) return makeFailure("expired");
    if (promoBanner.maxUses > 0 && promoBanner.usedCount >= promoBanner.maxUses) {
      return makeFailure("max_uses");
    }
    return applyValue("promo", promoBanner.discountType, promoBanner.discountValue);
  }

  // 3. Check Referral Codes
  const matchedRef = referralCodes.find((r) => normalizeCouponCode(r.code) === code);
  if (matchedRef) {
    if (matchedRef.locked) return makeFailure("locked");
    if (matchedRef.maxUses > 0 && matchedRef.totalUses >= matchedRef.maxUses) {
      return makeFailure("max_uses");
    }
    return applyValue("referral", "percent", matchedRef.rewardPercent);
  }

  return makeFailure("not_found");
}
