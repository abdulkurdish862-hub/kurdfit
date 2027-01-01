import { useState, useMemo, type ChangeEvent } from "react";
import {
  Search,
  Check,
  Crown,
  ArrowRight,
  ArrowLeft,
  Upload,
  Sparkles,
  ImageIcon,
  ShieldCheck,
  Flame,
  Tag,
  X,
} from "lucide-react";
import { ALL_80_FEATURES, COMPARISON_ROWS } from "../data/featuresData";
import { SecurityCenterCard } from "./SecurityCenterCard";
import {
  computePackageSubtotal,
  evaluateDiscountCode,
  readStoredDiscountCodes,
  readStoredReferralCodes,
  type DiscountErrorReason,
} from "../utils/paymentDiscount";
import { apiFetch } from "../utils/apiClient";
import type {
  AppLanguage,
  FeatureItem,
  MembershipPackageConfig,
  NavTab,
  PaymentMethodConfig,
  PaymentMethodId,
  PaymentRequestRecord,
  PromoBannerConfig,
} from "../types/kurdFit";

interface FeaturesCommunityVipViewProps {
  mode: "features_100" | "vip";
  language: AppLanguage;
  userXp: number;
  userName: string;
  userEmail?: string;
  isPro: boolean;
  liteTrialUsed?: boolean;
  gogginsTrialUsed?: boolean;
  packages?: MembershipPackageConfig[];
  paymentMethods?: PaymentMethodConfig[];
  promoBanner?: PromoBannerConfig;
  onNavigateTab: (tab: NavTab) => void;
  onClaimLiteTrial?: () => void;
  onClaimGogginsTrial?: () => void;
  onSubmitPaymentRequest?: (req: Omit<PaymentRequestRecord, "id" | "status" | "createdAt">) => void;
  onTogglePro?: () => void;
}

const FALLBACK_PACKAGES: MembershipPackageConfig[] = [
  {
    id: "pkg_lite",
    titleKu: "پاکێجی لایت (Lite)",
    subtitleKu: "٧ ڕۆژ تاقیکردنەوەی بێبەرامبەر · ١ جار",
    tier: "lite",
    durationDays: 30,
    priceIqd: 8000,
    featuresKu: [
      "تۆمارکردنی ماکرۆ و ١١٤ خواردنی کوردی",
      "دۆخی تاریک و گۆڕینی دیزاینی پرێمیۆم",
      "تایمەری ڕۆژووی ١٦:٨ و ١٨:٦",
    ],
    discountActive: false,
    discountType: "percent",
    discountValue: 0,
    discountLabelKu: "",
    enabledMethods: ["fib", "fastpay", "zaincash", "asiahawala"],
  },
  {
    id: "pkg_pro",
    titleKu: "پاکێجی کیتۆ پڕۆ (Pro)",
    subtitleKu: "پڕۆ و تەواوی تایبەتمەندییەکانی دکتۆر AI",
    tier: "pro",
    durationDays: 30,
    priceIqd: 15000,
    featuresKu: [
      "سکانەری تێکەڵاوی خواردن بێ سنوور",
      "دکتۆری زیرەک بە هەموو ٢٠ دۆخەکەوە",
      "هەموو ڕووکارەکانی PRO و VIP",
    ],
    discountActive: false,
    discountType: "percent",
    discountValue: 0,
    discountLabelKu: "",
    enabledMethods: ["fib", "fastpay", "zaincash", "asiahawala"],
  },
  {
    id: "pkg_vip",
    titleKu: "پاکێجی کیتۆ VIP",
    subtitleKu: "هەموو تایبەتمەندییەکان + یارمەتیی ئەولەویەت",
    tier: "vip",
    durationDays: 30,
    priceIqd: 22000,
    featuresKu: [
      "سکانەری تێکەڵاوی خواردن بێ سنوور",
      "مێژووی هەموو گفتوگۆکانی دکتۆر AI",
      "ڕووکاری VIPی زێڕین و پشتگیریی خێرا",
    ],
    discountActive: true,
    discountType: "percent",
    discountValue: 15,
    discountLabelKu: "ئۆفەری تایبەت",
    enabledMethods: ["fib", "fastpay", "zaincash", "asiahawala"],
  },
];

const DEFAULT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  fib: "FIB",
  fastpay: "FastPay",
  zaincash: "ZainCash",
  asiahawala: "AsiaHawala",
  bank_transfer: "Bank / IBAN",
  card: "Visa / Master",
  digital_link: "Digital Link",
};

export function FeaturesCommunityVipView({
  mode,
  language,
  userName,
  userEmail = "member@kurdfit.app",
  isPro,
  liteTrialUsed = false,
  gogginsTrialUsed = false,
  packages,
  paymentMethods,
  promoBanner,
  onNavigateTab,
  onClaimLiteTrial,
  onClaimGogginsTrial,
  onSubmitPaymentRequest,
}: FeaturesCommunityVipViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const ArrowIcon = isKu || isAr ? ArrowLeft : ArrowRight;

  // 80 Features filter state
  const [fQuery, setFQuery] = useState("");
  const [fCat, setFCat] = useState<"all" | FeatureItem["category"]>("all");

  // Checkout state (mandatory receipt screenshot!)
  const activePackages = packages && packages.length > 0 ? packages : FALLBACK_PACKAGES;
  const [selectedPkgId, setSelectedPkgId] = useState<string>(activePackages[1]?.id || activePackages[0].id);
  const selectedPkg = activePackages.find((p) => p.id === selectedPkgId) || activePackages[0];
  const allowedMethods = selectedPkg.enabledMethods?.length
    ? selectedPkg.enabledMethods
    : (["fastpay", "fib", "zaincash", "asiahawala"] as PaymentMethodId[]);
  const [selectedPay, setSelectedPay] = useState<PaymentMethodId>(allowedMethods[0] || "fastpay");
  const [referenceText, setReferenceText] = useState("");
  const [discountInput, setDiscountInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [codeFeedback, setCodeFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [receiptName, setReceiptName] = useState("");
  const [receiptDataUrl, setReceiptDataUrl] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutSubmitted, setCheckoutSubmitted] = useState(false);

  const filteredFeatures = useMemo(() => {
    return ALL_80_FEATURES.filter((item) => {
      if (fCat !== "all" && item.category !== fCat) return false;
      if (!fQuery.trim()) return true;
      const q = fQuery.trim().toLowerCase();
      return (
        item.titleKu.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.descEn.toLowerCase().includes(q)
      );
    });
  }, [fQuery, fCat]);

  const computeFinalPrice = (pkg: MembershipPackageConfig) => computePackageSubtotal(pkg).subtotal;

  const discountErrorText = (reason: DiscountErrorReason | null): string => {
    switch (reason) {
      case "empty":
        return isKu
          ? "تکایە سەرەتا کۆدی داشکاندن بنووسە."
          : isAr
            ? "يرجى إدخال كود الخصم أولاً."
            : "Please enter a discount code first.";
      case "expired":
        return isKu
          ? "ئەم کۆدە بەسەرچووە."
          : isAr
            ? "انتهت صلاحية هذا الكود."
            : "This code has expired.";
      case "inactive":
        return isKu
          ? "ئەم کۆدە لە ئێستادا ناچالاکە."
          : isAr
            ? "هذا الكود غير نشط حالياً."
            : "This code is currently inactive.";
      case "max_uses":
        return isKu
          ? "ئەم کۆدە گەیشتووەتە کۆتا ژمارەی بەکارهێنان."
          : isAr
            ? "تم استنفاد الحد الأقصى لاستخدام هذا الكود."
            : "This code has reached its maximum uses.";
      case "locked":
        return isKu
          ? "ئەم کۆدەی بانگهێشتنە قوفڵ کراوە."
          : isAr
            ? "كود الإحالة هذا مقفل حالياً."
            : "This referral code is locked.";
      default:
        return isKu
          ? "کۆدەکە نادروستە یان بوونی نییە."
          : isAr
            ? "كود الخصم غير صحيح أو غير موجود."
            : "Invalid or unknown discount code.";
    }
  };

  const priceBreakdown = useMemo(() => {
    return evaluateDiscountCode({
      rawCode: appliedCode,
      pkg: selectedPkg,
      discountCodes: readStoredDiscountCodes(),
      promoBanner: promoBanner || null,
      referralCodes: readStoredReferralCodes(),
    });
  }, [appliedCode, selectedPkg, promoBanner]);

  const handleApplyDiscountCode = () => {
    const result = evaluateDiscountCode({
      rawCode: discountInput,
      pkg: selectedPkg,
      discountCodes: readStoredDiscountCodes(),
      promoBanner: promoBanner || null,
      referralCodes: readStoredReferralCodes(),
    });
    if (!result.valid) {
      setAppliedCode("");
      setCodeFeedback({ ok: false, text: discountErrorText(result.errorReason) });
      return;
    }
    setAppliedCode(result.code);
    setDiscountInput(result.code);
    setCodeFeedback({
      ok: true,
      text: isKu
        ? `کۆدی ${result.code} ئەپڵای کرا (${result.label}) — ${result.codeDiscountIqd.toLocaleString()} د.ع داشکاندن!`
        : isAr
          ? `تم تطبيق الكود ${result.code} (${result.label}) — خصم ${result.codeDiscountIqd.toLocaleString()} د.ع!`
          : `Code ${result.code} applied (${result.label}) — saved ${result.codeDiscountIqd.toLocaleString()} IQD!`,
    });
  };

  const handleClearDiscountCode = () => {
    setAppliedCode("");
    setDiscountInput("");
    setCodeFeedback(null);
  };

  if (mode === "features_100") {
    const cats: Array<{ id: "all" | FeatureItem["category"]; ku: string; ar: string; en: string }> = [
      { id: "all", ku: "هەموو (٨٠)", ar: "الكل (80)", en: "All (80)" },
      { id: "nutrition", ku: "خۆراک و AI", ar: "التغذية", en: "Nutrition" },
      { id: "keto_fasting", ku: "کیتۆ و ڕۆژوو", ar: "الكيتو والصيام", en: "Keto & Fasting" },
      { id: "gym", ku: "جیم", ar: "النادي", en: "Gym" },
      { id: "recovery", ku: "پشوو", ar: "الاستشفاء", en: "Recovery" },
      { id: "mindset", ku: "مێشک و یارمەتی", ar: "العقلية والدعم", en: "Mindset & Help" },
    ];

    return (
      <div className="space-y-6">
        <div className="rounded-[2rem] bg-white p-5 border border-black/[0.08] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">
                {isKu
                  ? "٨٠ تایبەتمەندیی کارای کورد فیت"
                  : isAr
                    ? "80 أداة وميزة نشطة في كورد فيت"
                    : "80 Interactive Kurd Fit Modules"}
              </h2>
              <p className="text-xs text-[#0B0D0C]/60">
                {isKu
                  ? "هەموو ئامرازەکان بە ڕاستەوخۆ بە بەشە کاراکانەوە بەستراونەتەوە."
                  : isAr
                    ? "جميع الأدوات مرتبطة مباشرة داخل التطبيق."
                    : "Every module opens its live tool inside the workspace."}
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-[#389E0D] tabular-nums">
              {filteredFeatures.length} / {ALL_80_FEATURES.length}
            </span>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-4 h-4 w-4 text-[#0B0D0C]/45" />
            <input
              type="search"
              value={fQuery}
              onChange={(e) => setFQuery(e.target.value)}
              placeholder={
                isKu
                  ? "گەڕان لە ناو ٨٠ تایبەتمەندی..."
                  : isAr
                    ? "ابحث في 80 ميزة..."
                    : "Search all 80 modules..."
              }
              className="w-full rounded-full bg-[#F4F6F4] ps-11 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setFCat(c.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  fCat === c.id
                    ? "bg-[#0B0D0C] text-[#6CE52B]"
                    : "bg-[#F4F6F4] text-[#0B0D0C]/70 hover:text-[#0B0D0C]"
                }`}
              >
                {isKu ? c.ku : isAr ? c.ar : c.en}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFeatures.map((feat) => (
            <button
              key={feat.id}
              type="button"
              onClick={() => onNavigateTab(feat.actionTab)}
              className="text-start flex flex-col justify-between rounded-3xl bg-white p-5 border border-black/[0.08] hover:border-[#6CE52B] transition-colors cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-mono font-bold text-[#0B0D0C]/45 tabular-nums">
                    {String(feat.id).padStart(2, "0")}
                  </span>
                  {feat.isPro && <span className="font-bold text-[#389E0D]">PRO</span>}
                </div>
                <p className="font-display-kf text-sm font-extrabold text-[#0B0D0C]">
                  {isKu ? feat.titleKu : feat.titleEn}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#0B0D0C]/65">
                  {isKu ? feat.descKu : feat.descEn}
                </p>
              </div>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#389E0D]">
                <span>{isKu ? "کردنەوە" : isAr ? "فتح" : "Open tool"}</span>
                <ArrowIcon className="h-3.5 w-3.5" />
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // VIP HUB — Packages + 1-Time 7-Day Free Trials + Receipt Screenshot Proof Checkout
  const handleReceiptUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setCheckoutError(isKu ? "وێنەی وەسڵ نابێت لە ٤ مێگابایت گەورەتر بێت." : "Receipt must be under 4 MB.");
      return;
    }
    setCheckoutError("");
    const reader = new FileReader();
    reader.onload = () => {
      setReceiptName(file.name);
      setReceiptDataUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitCheckout = async () => {
    setCheckoutError("");
    if (!receiptDataUrl) {
      setCheckoutError(
        isKu
          ? "تکایە پێش تەواوکردن، سکرینشۆتی وەسڵی پارەدان بار بکە."
          : isAr
            ? "يرجى رفع صورة إيصال الدفع قبل الإرسال."
            : "Please upload your payment receipt screenshot first."
      );
      return;
    }
    const finalPrice = priceBreakdown.valid
      ? priceBreakdown.finalPriceIqd
      : priceBreakdown.subtotalAfterPackageIqd;
    const idemKey = `pay-${selectedPkg.id}-${selectedPay}-${Date.now()}`;
    try {
      await apiFetch("/api/security/validate-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        idempotencyKey: idemKey,
        timeoutMs: 15_000,
        maxRetries: 2,
        body: JSON.stringify({
          idempotencyKey: idemKey,
          method: selectedPay,
          plan: selectedPkg.id,
        }),
      });
    } catch {
      // Proceed locally so request still lands in Admin queue
    }

    onSubmitPaymentRequest?.({
      uid: userEmail,
      userEmail,
      userName,
      packageId: selectedPkg.id,
      packageTitleKu: selectedPkg.titleKu,
      durationDays: selectedPkg.durationDays,
      method: selectedPay,
      amountOriginalIqd: selectedPkg.priceIqd,
      amountFinalIqd: finalPrice,
      discountCode: priceBreakdown.valid ? priceBreakdown.code : undefined,
      referenceText: referenceText.trim() || "Screenshot attached",
      screenshotName: receiptName,
      screenshotDataUrl: receiptDataUrl,
    });
    setCheckoutSubmitted(true);
    setReceiptDataUrl("");
    setReceiptName("");
    setReferenceText("");
  };

  const finalPrice = priceBreakdown.valid
    ? priceBreakdown.finalPriceIqd
    : priceBreakdown.subtotalAfterPackageIqd;
  const methodInfo = paymentMethods?.find((m) => m.id === selectedPay);

  return (
    <div className="space-y-6">
      {/* 1-Time 7-Day Free Trials Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[2rem] bg-gradient-to-br from-[#0B0D0C] to-[#132215] text-white p-6 border border-[#6CE52B]/35 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#6CE52B]">
              <Sparkles className="h-3.5 w-3.5" />
              {isKu ? "تاقیکردنەوەی ١ جار · لایت" : isAr ? "تجربة مرة واحدة · لايت" : "1-TIME TRIAL · LITE"}
            </p>
            <h3 className="font-display-kf text-xl font-extrabold">
              {isKu ? "٧ ڕۆژ پاکێجی لایت بێبەرامبەر" : isAr ? "7 أيام باقة لايت مجاناً" : "7 Days Lite Free Trial"}
            </h3>
            <p className="text-xs text-white/70">
              {isKu
                ? "هەموو ڕووکارەکان و ئامرازە بنەڕەتییەکان بۆ ٧ ڕۆژ بە خۆڕایی تاقی بکەرەوە."
                : "Try themes and core nutrition tools free for 7 days (once per account)."}
            </p>
          </div>
          <button
            type="button"
            disabled={liteTrialUsed}
            onClick={onClaimLiteTrial}
            className="rounded-full bg-[#6CE52B] px-5 py-2.5 text-xs font-black text-[#0B0D0C] disabled:opacity-40 cursor-pointer"
          >
            {liteTrialUsed
              ? isKu
                ? "پێشتر بەکارهێنراوە ✓"
                : "Already Used ✓"
              : isKu
                ? "چالاککردنی ٧ ڕۆژ بێبەرامبەر"
                : "Claim 7-Day Free Trial"}
          </button>
        </div>

        <div className="rounded-[2rem] bg-[#000000] text-white p-6 border border-red-500/45 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-bold text-red-400">
              {isKu ? "تاقیکردنەوەی ١ جار · گۆگێنس" : isAr ? "تجربة مرة واحدة · غوغينز" : "1-TIME TRIAL · GOGGINS"}
            </p>
            <h3 className="font-display-kf text-xl font-extrabold">
              {isKu ? "٧ ڕۆژ بەشی گۆگێنس بێبەرامبەر" : isAr ? "7 أيام قسم غوغينز مجاناً" : "7 Days Goggins OS Free Trial"}
            </h3>
            <p className="text-xs text-white/70">
              {isKu
                ? "هەموو ٥٠ ئامرازەکەی گۆگێنس، ڕاهێنەری AI، کامێرای فۆڕم، گرووپی Squad و ڕاپۆرتی Uncommon بۆ ٧ ڕۆژ."
                : "Unlock all 50 Goggins tools, AI Coach, Camera Form, Squad & Uncommon report free for 7 days."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={gogginsTrialUsed}
              onClick={() => {
                onClaimGogginsTrial?.();
                onNavigateTab("goggins");
              }}
              className="rounded-full bg-red-600 px-5 py-2.5 text-xs font-black text-white disabled:opacity-45 cursor-pointer"
            >
              {gogginsTrialUsed
                ? isKu ? "پێشتر بەکارهێنراوە ✓" : "Already Used ✓"
                : isKu ? "چالاککردنی ٧ ڕۆژ گۆگێنس" : "Claim 7-Day Goggins Trial"}
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("goggins")}
              className="rounded-full border border-white/25 px-4 py-2.5 text-xs font-bold text-white hover:border-white/60 cursor-pointer"
            >
              {isKu ? "چوون بۆ گۆگێنس" : "Open Goggins"}
            </button>
          </div>
        </div>
      </div>

      {/* Packages & Screenshot Proof Checkout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activePackages.map((pkg) => {
              const selected = pkg.id === selectedPkg.id;
              const discounted = computeFinalPrice(pkg);
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => {
                    setSelectedPkgId(pkg.id);
                    if (pkg.enabledMethods?.length && !pkg.enabledMethods.includes(selectedPay)) {
                      setSelectedPay(pkg.enabledMethods[0]);
                    }
                    setCheckoutSubmitted(false);
                  }}
                  className={`text-start rounded-[1.75rem] p-5 border transition cursor-pointer flex flex-col justify-between gap-3 ${
                    selected
                      ? "bg-[#0B0D0C] text-white border-[#6CE52B] shadow-xl"
                      : "bg-white text-[#0B0D0C] border-black/[0.08] hover:border-[#6CE52B]"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#F5C451]">
                        <Crown className="h-3.5 w-3.5" />
                        {pkg.durationDays} {isKu ? "ڕۆژ" : "days"}
                      </span>
                      {pkg.discountActive && pkg.discountValue > 0 && (
                        <span className="rounded-full bg-[#6CE52B] px-2 py-0.5 text-[10px] font-black text-[#0B0D0C]">
                          {pkg.discountType === "percent" ? `-${pkg.discountValue}%` : `-${pkg.discountValue.toLocaleString()} IQD`}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display-kf text-lg font-extrabold">{pkg.titleKu}</h3>
                    <p className={`text-xs ${selected ? "text-white/70" : "text-[#0B0D0C]/60"}`}>
                      {pkg.subtitleKu}
                    </p>
                    {pkg.featuresKu && pkg.featuresKu.length > 0 && (
                      <ul className="pt-2 space-y-1.5 text-xs">
                        {pkg.featuresKu.map((f, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <Check className="h-3.5 w-3.5 text-[#6CE52B] shrink-0 mt-0.5" />
                            <span className={selected ? "text-white/85" : "text-[#0B0D0C]/80"}>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="pt-2 border-t border-current/10 flex items-baseline gap-2 tabular-nums">
                    <span className="font-display-kf text-2xl font-black text-[#6CE52B]">
                      {discounted.toLocaleString()} IQD
                    </span>
                    {discounted < pkg.priceIqd && (
                      <span className="text-xs line-through opacity-50">
                        {pkg.priceIqd.toLocaleString()}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-[2rem] bg-[#0B0D0C] p-6 text-white border border-white/10 space-y-3">
            <h3 className="font-display-kf text-base font-extrabold flex items-center gap-2 text-[#6CE52B]">
              <ShieldCheck className="h-4 w-4" />
              {isKu ? "تایبەتمەندییەکانی ئەندامێتیی پڕۆ" : "Pro Membership Benefits"}
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {COMPARISON_ROWS.filter((r) => r.pro).map((r, i) => (
                <li key={i} className="flex items-center gap-2 text-white/85">
                  <Check className="h-3.5 w-3.5 text-[#6CE52B] shrink-0" />
                  <span>{isKu ? r.labelKu : r.labelEn}</span>
                </li>
              ))}
            </ul>
            <p className="pt-2 border-t border-white/10 text-[11px] text-white/60 leading-relaxed">
              {isKu
                ? "هەموو داواکارییەکانی پارەدان و بەکارهێنانی دکتۆری زیرەک لە ڕێگەی سێرڤەری پارێزراوی کورد فیتەوە پشتڕاست دەکرێنەوە."
                : "All payment validations and smart coaching requests are processed through Kurd Fit's hardened server gateway."}
            </p>
          </div>
        </div>

        {/* Checkout Card with Mandatory Screenshot Upload */}
        <div className="lg:col-span-5 rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display-kf text-lg font-extrabold">
              {isKu ? "تەواوکردنی کڕین و ناردنی وەسڵ" : isAr ? "إتمام الطلب ورفع الإيصال" : "Checkout & Receipt Proof"}
            </h3>
            {isPro && (
              <span className="rounded-full bg-[#F5C451] px-2.5 py-0.5 text-[10px] font-black text-[#1A0E04]">
                ACTIVE
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {allowedMethods.map((mId) => (
              <button
                key={mId}
                type="button"
                onClick={() => setSelectedPay(mId)}
                className={`rounded-2xl py-2.5 text-xs font-bold border transition cursor-pointer ${
                  selectedPay === mId
                    ? "bg-[#0B0D0C] text-[#6CE52B] border-[#0B0D0C]"
                    : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent hover:border-black/15"
                }`}
              >
                {DEFAULT_METHOD_LABELS[mId] || mId}
              </button>
            ))}
          </div>

          {methodInfo?.accountInfo && (
            <div className="rounded-2xl bg-[#F4F6F4] p-3 text-xs space-y-1">
              <p className="font-bold text-[#0B0D0C]">{methodInfo.labelKu}</p>
              <p className="font-mono text-[#389E0D] font-bold" dir="ltr">
                {methodInfo.accountInfo}
              </p>
              {methodInfo.instructionsKu && (
                <p className="text-[11px] text-[#0B0D0C]/65">{methodInfo.instructionsKu}</p>
              )}
            </div>
          )}

          <input
            type="text"
            value={referenceText}
            onChange={(e) => setReferenceText(e.target.value)}
            placeholder={isKu ? "ژمارەی وەسڵ یان ژمارەی مۆبایلی نێرەر..." : "Receipt number or sender phone..."}
            className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-xs"
          />

          {/* Discount / Promo / Referral Code Input + Apply Button */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 h-3.5 w-3.5 text-[#0B0D0C]/45" />
                <input
                  type="text"
                  dir="ltr"
                  value={discountInput}
                  onChange={(e) => {
                    setDiscountInput(e.target.value);
                    if (codeFeedback && !codeFeedback.ok) setCodeFeedback(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyDiscountCode();
                    }
                  }}
                  placeholder={
                    isKu
                      ? "کۆدی داشکاندن (نموونە: KURDFIT20)"
                      : isAr
                        ? "كود الخصم (مثال: KURDFIT20)"
                        : "Discount code (e.g. KURDFIT20)"
                  }
                  className="w-full rounded-xl bg-[#F4F6F4] ps-9 pe-3 py-2.5 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
                />
              </div>
              {appliedCode ? (
                <button
                  type="button"
                  onClick={handleClearDiscountCode}
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{isKu ? "لابردن" : isAr ? "إزالة" : "Remove"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyDiscountCode}
                  className="shrink-0 rounded-xl bg-[#0B0D0C] px-4 py-2.5 text-xs font-black text-[#6CE52B] hover:bg-[#1A1F1C] cursor-pointer whitespace-nowrap"
                >
                  {isKu ? "ئەپڵای" : isAr ? "تطبيق" : "Apply"}
                </button>
              )}
            </div>

            {promoBanner?.active && !appliedCode && promoBanner.code && (
              <button
                type="button"
                onClick={() => {
                  setDiscountInput(promoBanner.code);
                  const res = evaluateDiscountCode({
                    rawCode: promoBanner.code,
                    pkg: selectedPkg,
                    discountCodes: readStoredDiscountCodes(),
                    promoBanner,
                    referralCodes: readStoredReferralCodes(),
                  });
                  if (res.valid) {
                    setAppliedCode(res.code);
                    setCodeFeedback({
                      ok: true,
                      text: isKu
                        ? `کۆدی ${res.code} ئەپڵای کرا (${res.label}) — ${res.codeDiscountIqd.toLocaleString()} د.ع داشکاندن!`
                        : isAr
                          ? `تم تطبيق الكود ${res.code} (${res.label}) — خصم ${res.codeDiscountIqd.toLocaleString()} د.ع!`
                          : `Code ${res.code} applied (${res.label}) — saved ${res.codeDiscountIqd.toLocaleString()} IQD!`,
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#389E0D] hover:underline cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                <span>
                  {isKu
                    ? `بەکارهێنانی ئۆفەری ئێستا: ${promoBanner.code}`
                    : isAr
                      ? `استخدم العرض الحالي: ${promoBanner.code}`
                      : `Tap to apply active offer: ${promoBanner.code}`}
                </span>
              </button>
            )}

            {codeFeedback && (
              <p
                role={codeFeedback.ok ? "status" : "alert"}
                className={`rounded-xl px-3 py-2 text-[11px] font-bold ${
                  codeFeedback.ok
                    ? "bg-[#6CE52B]/20 text-[#1F5C06] border border-[#6CE52B]/50"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {codeFeedback.text}
              </p>
            )}
          </div>

          {/* Mandatory Receipt Screenshot Upload */}
          <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#389E0D]/40 bg-[#F0FDF4] p-4 text-center cursor-pointer hover:border-[#389E0D] transition">
            <input
              type="file"
              accept="image/*"
              onChange={handleReceiptUpload}
              className="sr-only"
            />
            {receiptDataUrl ? (
              <div className="space-y-2 w-full">
                <img
                  src={receiptDataUrl}
                  alt={receiptName}
                  className="mx-auto max-h-36 rounded-xl object-contain"
                />
                <p className="text-[11px] font-bold text-[#389E0D] truncate">{receiptName} ✓</p>
              </div>
            ) : (
              <>
                <ImageIcon className="h-6 w-6 text-[#389E0D]" />
                <span className="text-xs font-bold text-[#0B0D0C]">
                  {isKu
                    ? "سکرینشۆتی وەسڵی پارەدان بار بکە (پێویستە) *"
                    : "Upload payment receipt screenshot (Required) *"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0B0D0C] px-3 py-1 text-[10px] font-bold text-[#6CE52B]">
                  <Upload className="h-3 w-3" /> {isKu ? "هەڵبژاردنی وێنە" : "Choose Image"}
                </span>
              </>
            )}
          </label>

          {/* Full Live Price & Discount Breakdown */}
          <div className="rounded-2xl bg-[#F4F6F4] p-4 space-y-2 text-xs tabular-nums">
            <div className="flex items-center justify-between text-[#0B0D0C]/75">
              <span>{isKu ? "نرخی بنەڕەتی" : isAr ? "السعر الأصلي" : "Original price"}</span>
              <span className="font-semibold" dir="ltr">
                {priceBreakdown.packagePriceIqd.toLocaleString()} IQD
              </span>
            </div>

            {priceBreakdown.packageSavingsIqd > 0 && (
              <div className="flex items-center justify-between text-[#389E0D] font-bold">
                <span>
                  {isKu ? "داشکاندنی پاکێج" : isAr ? "خصم الباقة" : "Package offer"}
                </span>
                <span dir="ltr">-{priceBreakdown.packageSavingsIqd.toLocaleString()} IQD</span>
              </div>
            )}

            {priceBreakdown.valid && (
              <div className="flex items-center justify-between text-[#389E0D] font-bold">
                <span>
                  {isKu
                    ? `داشکاندنی کۆد (${priceBreakdown.code} · ${priceBreakdown.label})`
                    : isAr
                      ? `خصم الكود (${priceBreakdown.code} · ${priceBreakdown.label})`
                      : `Code discount (${priceBreakdown.code} · ${priceBreakdown.label})`}
                </span>
                <span dir="ltr">-{priceBreakdown.codeDiscountIqd.toLocaleString()} IQD</span>
              </div>
            )}

            {priceBreakdown.totalSavingsIqd > 0 && (
              <div className="flex items-center justify-between rounded-xl bg-[#6CE52B]/20 px-2.5 py-1.5 font-extrabold text-[#1F5C06]">
                <span>
                  {isKu ? "کۆی گشتیی داشکاندن" : isAr ? "إجمالي التوفير" : "Total savings"}
                </span>
                <span dir="ltr">{priceBreakdown.totalSavingsIqd.toLocaleString()} IQD</span>
              </div>
            )}

            <div className="pt-2 border-t border-black/10 flex items-center justify-between">
              <span className="font-bold text-[#0B0D0C]">{selectedPkg.titleKu}</span>
              <div className="text-end">
                {priceBreakdown.totalSavingsIqd > 0 && (
                  <p className="text-[11px] line-through text-[#0B0D0C]/45" dir="ltr">
                    {priceBreakdown.packagePriceIqd.toLocaleString()} IQD
                  </p>
                )}
                <span className="font-display-kf text-xl font-black text-[#0B0D0C]" dir="ltr">
                  {finalPrice.toLocaleString()} IQD
                </span>
              </div>
            </div>
          </div>

          {checkoutError && (
            <p className="text-xs font-bold text-rose-600" role="alert">
              {checkoutError}
            </p>
          )}

          {checkoutSubmitted && (
            <div className="rounded-2xl bg-[#6CE52B]/20 border border-[#6CE52B] p-3 text-xs font-bold text-[#0B0D0C]">
              {isKu
                ? "داواکاری و وەسڵەکەت نێردرا بۆ ئادمین! پاش پشتڕاستکردنەوە دەستبەجێ پاکێجەکەت چالاک دەبێت."
                : "Your payment request & receipt screenshot were sent to Admin for verification!"}
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmitCheckout}
            className="liquid-glass-lime w-full rounded-full py-3.5 text-sm font-black text-[#0B0D0C] cursor-pointer"
          >
            {isKu ? "ناردنی داواکاری بۆ پەسەندکردن" : isAr ? "إرسال الإيصال للمراجعة" : "Submit Receipt for Approval"}
          </button>
          <p className="text-[11px] text-[#0B0D0C]/55 text-center leading-relaxed">
            {isKu
              ? "ئاگاداری: ناردنی وێنەی ساختە یان نادروست دەبێتە هۆی باندکردنی هەژمارەکەت لەلایەن ئادمینەوە."
              : "Submitting fraudulent payment screenshots will result in account suspension."}
          </p>
        </div>
      </div>

      <SecurityCenterCard language={language} userEmail={userEmail} />
    </div>
  );
}
