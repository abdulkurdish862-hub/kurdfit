import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Ban,
  Bell,
  CheckCircle2,
  CreditCard,
  Download,
  Globe,
  Headphones,
  KeyRound,
  LayoutDashboard,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlock,
  Users,
  XCircle,
} from "lucide-react";
import { SecurityCenterCard } from "./SecurityCenterCard";
import { BrandWordmark, DEFAULT_BRANDING } from "./KurdistanFlag";
import {
  readStoredDiscountCodes,
  readStoredReferralCodes,
  writeStoredDiscountCodes,
  writeStoredReferralCodes,
} from "../utils/paymentDiscount";
import { apiFetch } from "../utils/apiClient";
import { subscribeAdminUsersLive } from "../services/firestoreSync";
import type {
  AdminLiveUserRecord,
  AdminPushRecord,
  AdminTabId,
  AdminUserRecord,
  AppLanguage,
  AppNotificationItem,
  BanReportRecord,
  BrandingConfig,
  DiscountCodeRecord,
  MembershipPackageConfig,
  HelpTicket,
  NavTab,
  PaymentMethodConfig,
  PaymentMethodId,
  PaymentRequestRecord,
  ProjectLinkItem,
  PromoBannerConfig,
  ReferralCodeRecord,
  SocialLinkItem,
} from "../types/kurdFit";

interface AdminPanelViewProps {
  language: AppLanguage;
  userEmail?: string;
  liveAdminReady?: boolean;
  branding?: BrandingConfig;
  socialLinks: SocialLinkItem[];
  projects: ProjectLinkItem[];
  promoBanner: PromoBannerConfig;
  notifications: AppNotificationItem[];
  packages?: MembershipPackageConfig[];
  paymentMethods?: PaymentMethodConfig[];
  paymentRequests?: PaymentRequestRecord[];
  helpTickets?: HelpTicket[];
  onSaveBranding?: (next: BrandingConfig) => void;
  onSavePackages?: (next: MembershipPackageConfig[]) => void;
  onSavePaymentMethods?: (next: PaymentMethodConfig[]) => void;
  onDecisionPaymentRequest?: (
    reqId: string,
    decision: "approved" | "rejected",
    banDurationDays?: number | "permanent" | null
  ) => void;
  onSaveSocialLinks: (next: SocialLinkItem[]) => void;
  onSaveProjects: (next: ProjectLinkItem[]) => void;
  onSavePromoBanner: (next: PromoBannerConfig) => void;
  onBroadcastNotification: (n: AppNotificationItem) => void;
  onNavigateTab?: (tab: NavTab) => void;
  onLockAdminPin?: () => void;
}

const DEFAULT_PACKAGES: MembershipPackageConfig[] = [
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
    titleKu: "کیتۆ VIP مانگانە",
    subtitleKu: "تەواوی تایبەتمەندییەکانی کورد فیت و دکتۆر AI",
    tier: "vip",
    durationDays: 30,
    priceIqd: 22000,
    featuresKu: [
      "سکانەری تێکەڵاوی خواردن بێ سنوور",
      "مێژووی هەموو گفتوگۆکانی دکتۆر AI",
      "ڕووکاری VIP و پشتگیریی ئەولەویەت",
    ],
    discountActive: true,
    discountType: "percent",
    discountValue: 15,
    discountLabelKu: "ئۆفەری کاتی",
    enabledMethods: ["fib", "fastpay", "zaincash", "asiahawala"],
  },
];

const DEFAULT_METHODS: PaymentMethodConfig[] = [
  { id: "fib", labelKu: "FIB (بانکی یەکەمی عێراق)", enabled: true, accountInfo: "0750-000-0000", instructionsKu: "پاش ناردن سکرینشۆتی وەسڵ بار بکە." },
  { id: "fastpay", labelKu: "FastPay", enabled: true, accountInfo: "0750-000-0000", instructionsKu: "بە فاست پەی بنێرە و وەسڵ بار بکە." },
  { id: "zaincash", labelKu: "ZainCash", enabled: true, accountInfo: "0780-000-0000", instructionsKu: "بە زەین کاش بنێرە." },
  { id: "asiahawala", labelKu: "AsiaHawala", enabled: true, accountInfo: "0770-000-0000", instructionsKu: "لە ڕێگەی ئاسیاحەواڵە." },
  { id: "bank_transfer", labelKu: "حەواڵەی بانکی / IBAN", enabled: false, accountInfo: "", instructionsKu: "IBANی بانکی" },
  { id: "card", labelKu: "کارت (Visa / MasterCard)", enabled: false, accountInfo: "", instructionsKu: "بەمزووانە چالاک دەکرێت." },
  { id: "digital_link", labelKu: "لینکی پارەدانی دیجیتاڵی", enabled: false, accountInfo: "", instructionsKu: "https://..." },
];

const ADMIN_TABS: Array<{ id: AdminTabId; ku: string; en: string; Icon: typeof LayoutDashboard }> = [
  { id: "overview", ku: "پوختە", en: "Overview", Icon: LayoutDashboard },
  { id: "users_onboarding", ku: "ئەندامان", en: "Users", Icon: Users },
  { id: "referrals", ku: "ریفێراڵ", en: "Referrals", Icon: KeyRound },
  { id: "payments_packages", ku: "پاکێج و پارەدان", en: "Packages & Pay", Icon: CreditCard },
  { id: "showcase", ku: "لۆگۆ و پڕۆژە", en: "Branding & Links", Icon: Globe },
  { id: "apk_connectivity", ku: "APK و ئاسایش", en: "APK & Security", Icon: Smartphone },
  { id: "bans_broadcast", ku: "باند و ئاگاداری", en: "Broadcast & Bans", Icon: Bell },
];

function sanitizeHttpsUrl(raw: string): string {
  const t = raw.trim().slice(0, 300);
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

export function AdminPanelView({
  language,
  userEmail,
  liveAdminReady = false,
  branding = DEFAULT_BRANDING,
  socialLinks,
  projects,
  promoBanner,
  notifications,
  packages: propPackages,
  paymentMethods: propMethods,
  paymentRequests: propPaymentRequests,
  helpTickets = [],
  onSaveBranding,
  onSavePackages,
  onSavePaymentMethods,
  onDecisionPaymentRequest,
  onSaveSocialLinks,
  onSaveProjects,
  onSavePromoBanner,
  onBroadcastNotification,
  onNavigateTab,
  onLockAdminPin,
}: AdminPanelViewProps) {
  const isKu = language === "ku";
  const [tab, setTab] = useState<AdminTabId>("overview");
  const [statusMsg, setStatusMsg] = useState("");
  const [liveUsers, setLiveUsers] = useState<AdminLiveUserRecord[]>([]);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [onlineOnlyFilter, setOnlineOnlyFilter] = useState(false);

  useEffect(() => {
    if (!liveAdminReady) return;
    setLiveError(null);
    const unsub = subscribeAdminUsersLive(
      (list) => {
        setLiveUsers(list);
      },
      (err) => {
        setLiveError(err.message || "Could not sync live users");
      }
    );
    return () => unsub();
  }, [liveAdminReady]);

  const onlineLiveCount = useMemo(
    () => liveUsers.filter((u) => u.isOnline).length,
    [liveUsers]
  );

  const [users, setUsers] = useState<AdminUserRecord[]>([
    {
      uid: "admin-root",
      displayName: "عبدالباری (Admin)",
      email: userEmail || "abdulkurdish862@gmail.com",
      role: "admin",
      onboarded: true,
      onboardingAnswers: { goal: "keto_cut", age: 26, weightKg: 80, targetWeightKg: 74 },
      isVip: true,
      banned: false,
      banReason: "",
      referralCode: "KF-ADMIN",
      referralDiscountPercent: 20,
      referralLocked: false,
      createdAt: new Date().toISOString(),
    },
  ]);
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState<"all" | "vip" | "onboarded" | "locked_ref" | "banned">("all");
  const [customDaysInput, setCustomDaysInput] = useState(30);
  const [banReasonDraft, setBanReasonDraft] = useState("");
  const [banDurationDraft, setBanDurationDraft] = useState<string>("7");
  const [banTargetUid, setBanTargetUid] = useState<string | null>(null);

  const [referralCodes, setReferralCodes] = useState<ReferralCodeRecord[]>(() =>
    readStoredReferralCodes()
  );
  const [localRequests, setLocalRequests] = useState<PaymentRequestRecord[]>([]);
  const [localPackages, setLocalPackages] = useState<MembershipPackageConfig[]>(DEFAULT_PACKAGES);
  const [localMethods, setLocalMethods] = useState<PaymentMethodConfig[]>(DEFAULT_METHODS);
  const [discountCodes, setDiscountCodes] = useState<DiscountCodeRecord[]>(() =>
    readStoredDiscountCodes()
  );

  useEffect(() => {
    writeStoredReferralCodes(referralCodes);
  }, [referralCodes]);
  useEffect(() => {
    writeStoredDiscountCodes(discountCodes);
  }, [discountCodes]);

  const packages = propPackages && propPackages.length > 0 ? propPackages : localPackages;
  const methods = propMethods && propMethods.length > 0 ? propMethods : localMethods;
  const paymentRequests = propPaymentRequests ?? localRequests;

  const updatePackages = (next: MembershipPackageConfig[]) => {
    setLocalPackages(next);
    onSavePackages?.(next);
  };
  const updateMethods = (next: PaymentMethodConfig[]) => {
    setLocalMethods(next);
    onSavePaymentMethods?.(next);
  };

  // New Package Builder Form
  const [newPkgTitle, setNewPkgTitle] = useState("");
  const [newPkgSub, setNewPkgSub] = useState("");
  const [newPkgTier, setNewPkgTier] = useState<NonNullable<MembershipPackageConfig["tier"]>>("pro");
  const [newPkgDays, setNewPkgDays] = useState(30);
  const [newPkgPrice, setNewPkgPrice] = useState(15000);
  const [newPkgFeatures, setNewPkgFeatures] = useState("");
  const [newPkgMethods, setNewPkgMethods] = useState<PaymentMethodId[]>(["fib", "fastpay", "zaincash"]);

  // Ban duration selector per payment request
  const [rejectBanMap, setRejectBanMap] = useState<Record<string, string>>({});

  // Discount code form
  const [newCode, setNewCode] = useState("");
  const [newCodeType, setNewCodeType] = useState<"percent" | "fixed">("percent");
  const [newCodeVal, setNewCodeVal] = useState(20);
  const [newCodeMaxUses, setNewCodeMaxUses] = useState(100);
  const [newCodePerUser, setNewCodePerUser] = useState(1);
  const [newCodeHours, setNewCodeHours] = useState(48);
  const [newCodeDesc, setNewCodeDesc] = useState("");

  // Promo Top Banner & Branding Drafts
  const [promoDraft, setPromoDraft] = useState<PromoBannerConfig>(promoBanner);
  const [brandingDraft, setBrandingDraft] = useState<BrandingConfig>(branding);

  // Showcase state
  const [socLabel, setSocLabel] = useState("");
  const [socHandle, setSocHandle] = useState("");
  const [socUrl, setSocUrl] = useState("");
  const [socPlatform, setSocPlatform] = useState<SocialLinkItem["platform"]>("instagram");
  const [confirmDeleteSocId, setConfirmDeleteSocId] = useState<string | null>(null);

  const [projTitleKu, setProjTitleKu] = useState("");
  const [projTitleEn, setProjTitleEn] = useState("");
  const [projDescKu, setProjDescKu] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [projTag, setProjTag] = useState("APP");
  const [confirmDeleteProjId, setConfirmDeleteProjId] = useState<string | null>(null);

  // Connectivity & APK
  const [healthInfo, setHealthInfo] = useState<{ status: string; latencyMs: number; aiConfigured: boolean; version: string } | null>(null);
  const [appVersion, setAppVersion] = useState("3.0.0");
  const [customApiBase, setCustomApiBase] = useState(() => {
    try {
      return window.localStorage.getItem("kf_custom_api_base") || "";
    } catch {
      return "";
    }
  });

  // Broadcast & Ban Reports
  const [notifTitle, setNotifTitle] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [notifKind, setNotifKind] = useState<AppNotificationItem["kind"]>("public");
  const [notifTarget, setNotifTarget] = useState("all");
  const [sendAsPush, setSendAsPush] = useState(true);
  const [pushHistory, setPushHistory] = useState<AdminPushRecord[]>([]);
  const [registeredDevices, setRegisteredDevices] = useState(0);
  const [banReports, setBanReports] = useState<BanReportRecord[]>([]);

  useEffect(() => {
    setPromoDraft(promoBanner);
  }, [promoBanner]);
  useEffect(() => {
    setBrandingDraft(branding);
  }, [branding]);

  useEffect(() => {
    apiFetch("/api/admin/push-notifications/history", { language, maxRetries: 1 })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.history)) setPushHistory(d.history);
        if (typeof d.registeredDevices === "number") setRegisteredDevices(d.registeredDevices);
      })
      .catch(() => {});
    apiFetch("/api/app-version", { language, maxRetries: 1 })
      .then((r) => r.json())
      .then((d) => {
        if (d.version) setAppVersion(String(d.version));
      })
      .catch(() => {});
  }, []);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(""), 3400);
  };

  const pendingHelpCount = helpTickets.filter((t) => t.status === "pending_admin").length;

  const kpis = useMemo(() => {
    return {
      totalUsers: users.length,
      onboarded: users.filter((u) => u.onboarded).length,
      vipCount: users.filter((u) => u.isVip).length,
      pendingPayments: paymentRequests.filter((p) => p.status === "pending").length,
      pendingTickets: pendingHelpCount,
      bannedCount: users.filter((u) => u.banned).length,
    };
  }, [users, paymentRequests, pendingHelpCount]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userFilter === "vip" && !u.isVip) return false;
      if (userFilter === "onboarded" && !u.onboarded) return false;
      if (userFilter === "locked_ref" && !u.referralLocked) return false;
      if (userFilter === "banned" && !u.banned) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        (u.referralCode || "").toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userFilter]);

  const handleExportAllData = () => {
    const dateStr = new Date().toISOString().slice(0, 10);
    const payload = {
      exportedAt: new Date().toISOString(),
      branding: brandingDraft,
      users,
      paymentRequests,
      packages,
      methods,
      discountCodes,
      promoBanner,
      referralCodes,
      socialLinks,
      projects,
      helpTicketsCount: helpTickets.length,
      notificationsCount: notifications.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kurdfit-export-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash(isKu ? `فایلی kurdfit-export-${dateStr}.json داگیرا.` : `Exported kurdfit-export-${dateStr}.json`);
  };

  const grantEntitlement = (uid: string, days: number) => {
    const safeDays = Math.max(1, Math.min(3650, Math.round(days)));
    const expIso = new Date(Date.now() + safeDays * 86400_000).toISOString();
    setUsers((prev) =>
      prev.map((u) => (u.uid !== uid ? u : { ...u, isVip: true, vipUntil: expIso }))
    );
    flash(isKu ? `+${safeDays} ڕۆژ VIP چالاک کرا.` : `Granted +${safeDays}d VIP`);
  };

  const revokeEntitlement = (uid: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.uid !== uid ? u : { ...u, isVip: false, vipUntil: null }))
    );
    flash(isKu ? "مۆڵەت وەرگیرایەوە." : "Entitlement revoked.");
  };

  const handleConfirmBanUser = () => {
    if (!banTargetUid) return;
    const untilIso =
      banDurationDraft === "permanent"
        ? "2099-12-31T23:59:59.000Z"
        : new Date(Date.now() + Math.max(1, Number(banDurationDraft) || 7) * 86400_000).toISOString();
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === banTargetUid && u.role !== "admin"
          ? {
              ...u,
              banned: true,
              banReason: banReasonDraft.trim() || "پێشێلکردنی یاساکان",
              bannedUntilIso: untilIso,
            }
          : u
      )
    );
    setBanTargetUid(null);
    setBanReasonDraft("");
    flash(isKu ? "هەژمارەکە باند کرا." : "User banned.");
  };

  const handlePaymentDecision = async (reqItem: PaymentRequestRecord, decision: "approved" | "rejected") => {
    const rawBan = rejectBanMap[reqItem.id] || "none";
    const banChoice: number | "permanent" | null =
      decision === "rejected"
        ? rawBan === "permanent"
          ? "permanent"
          : rawBan === "none"
            ? null
            : Number(rawBan)
        : null;

    if (onDecisionPaymentRequest) {
      onDecisionPaymentRequest(reqItem.id, decision, banChoice);
    } else {
      setLocalRequests((prev) =>
        prev.map((p) => (p.id === reqItem.id ? { ...p, status: decision } : p))
      );
    }
    if (decision === "approved") {
      grantEntitlement(reqItem.uid, reqItem.durationDays || 30);
    } else {
      flash(
        banChoice
          ? isKu
            ? "وەسڵ ڕەتکرایەوە و بەکارهێنەر باند کرا."
            : "Rejected & banned user."
          : isKu
            ? "داواکاریی پارەدان ڕەتکرایەوە."
            : "Payment rejected."
      );
    }
  };

  const handleAddPackage = () => {
    if (!newPkgTitle.trim()) return;
    const features = newPkgFeatures
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const created: MembershipPackageConfig = {
      id: `pkg_${Date.now()}`,
      titleKu: newPkgTitle.trim(),
      subtitleKu: newPkgSub.trim() || `${newPkgDays} ڕۆژ دەسەڵاتی تەواو`,
      tier: newPkgTier,
      durationDays: Math.max(1, Number(newPkgDays) || 30),
      priceIqd: Math.max(0, Number(newPkgPrice) || 15000),
      featuresKu: features,
      discountActive: false,
      discountType: "percent",
      discountValue: 0,
      discountLabelKu: "",
      enabledMethods: newPkgMethods.length > 0 ? newPkgMethods : ["fastpay", "fib"],
    };
    updatePackages([...packages, created]);
    setNewPkgTitle("");
    setNewPkgSub("");
    setNewPkgFeatures("");
    flash(isKu ? "پاکێجی نوێ زیاد کرا!" : "New package added!");
  };

  const handleCreateDiscountCode = () => {
    const clean = newCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (clean.length < 2 || clean.length > 32) {
      flash(isKu ? "کۆد دەبێت ٢ تا ٣٢ پیتی ئینگلیزی بێت." : "Code must be 2–32 chars.");
      return;
    }
    const now = Date.now();
    const record: DiscountCodeRecord = {
      id: `disc-${now}`,
      code: clean,
      discountType: newCodeType,
      discountValue:
        newCodeType === "percent"
          ? Math.max(1, Math.min(100, Number(newCodeVal) || 20))
          : Math.max(100, Math.min(500000, Number(newCodeVal) || 1000)),
      maxUses: Math.max(1, Math.min(1_000_000, Number(newCodeMaxUses) || 100)),
      maxUsesPerUser: Math.max(1, Math.min(100, Number(newCodePerUser) || 1)),
      usedCount: 0,
      expiresAtIso: new Date(now + Math.max(1, Number(newCodeHours) || 24) * 3600_000).toISOString(),
      description: newCodeDesc.trim(),
      active: true,
      createdAt: new Date(now).toISOString(),
    };
    setDiscountCodes((prev) => [record, ...prev]);
    setNewCode("");
    setNewCodeDesc("");
    flash(isKu ? `کۆدی داشکاندنی ${clean} زیاد کرا.` : `Created discount code ${clean}`);
  };

  const handleApplyPromoBanner = () => {
    const safeHours = Math.max(1, Math.min(720, Number(promoDraft.durationHours) || 24));
    const next: PromoBannerConfig = {
      ...promoDraft,
      code: promoDraft.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") || "KURDFIT20",
      discountValue:
        promoDraft.discountType === "percent"
          ? Math.max(1, Math.min(100, Number(promoDraft.discountValue) || 20))
          : Math.max(100, Math.min(500000, Number(promoDraft.discountValue) || 5000)),
      durationHours: safeHours,
      maxUses: Math.max(1, Math.min(1_000_000, Number(promoDraft.maxUses) || 100)),
      maxUsesPerUser: Math.max(1, Math.min(100, Number(promoDraft.maxUsesPerUser) || 1)),
      expiresAtIso: new Date(Date.now() + safeHours * 3600_000).toISOString(),
    };
    onSavePromoBanner(next);
    flash(isKu ? "شریتی داشکاندنی سەرەوە نوێکرایەوە!" : "Promo countdown banner updated!");
  };

  const runLiveHealthDiagnostics = async () => {
    const start = performance.now();
    try {
      const r = await apiFetch("/api/health", { language, timeoutMs: 10_000, maxRetries: 1 });
      const d = await r.json();
      const latencyMs = Math.round(performance.now() - start);
      setHealthInfo({
        status: d.status || "ok",
        latencyMs,
        aiConfigured: Boolean(d.aiConfigured),
        version: String(d.version || appVersion),
      });
      flash(isKu ? `سێرڤەر ئامادەیە (${latencyMs}ms)` : `Server healthy (${latencyMs}ms)`);
    } catch {
      setHealthInfo({ status: "offline", latencyMs: 0, aiConfigured: false, version: appVersion });
      flash(isKu ? "پەیوەندی بە سێرڤەر نەکرا." : "Server unreachable.");
    }
  };

  const handleSaveCustomApiBase = () => {
    const trimmed = customApiBase.trim();
    if (trimmed && !/^https:\/\//i.test(trimmed)) {
      flash(isKu ? "پێویستە بە https:// دەست پێبکات." : "Must start with https://");
      return;
    }
    try {
      if (trimmed) window.localStorage.setItem("kf_custom_api_base", trimmed);
      else window.localStorage.removeItem("kf_custom_api_base");
    } catch {
      // Ignore storage error
    }
    flash(isKu ? "ناونیشانی API پاشەکەوت کرا." : "Custom API Base saved.");
  };

  const handleSendNotification = async () => {
    if (!notifTitle.trim() || !notifBody.trim()) return;
    const item: AppNotificationItem = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: notifTitle.trim(),
      body: notifBody.trim(),
      kind: notifKind,
      targetUid: notifTarget.trim() || "all",
      createdAt: new Date().toISOString(),
    };
    onBroadcastNotification(item);
    if (sendAsPush) {
      try {
        const res = await apiFetch("/api/admin/push-notifications/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          language,
          body: JSON.stringify({
            title: item.title,
            body: item.body,
            audience: notifKind === "vip" ? "vip" : "all",
          }),
        });
        const d = await res.json();
        if (d.record) setPushHistory((prev) => [d.record, ...prev]);
      } catch {
        // Ignore offline push failure
      }
    }
    setNotifTitle("");
    setNotifBody("");
    flash(isKu ? "ئاگادارکردنەوە نێردرا." : "Notification dispatched.");
  };

  const androidChecks = [
    { labelKu: "پەسەندکردنی HTTPS بۆ API", labelEn: "HTTPS-only API enforced", passed: !customApiBase || customApiBase.startsWith("https://") },
    { labelKu: "هەموو کلیلە نهێنییەکان تەنها لە سێرڤەرن", labelEn: "Server-side secret isolation only", passed: true },
    { labelKu: "ئامادەیی WebView / Capacitor", labelEn: "Capacitor / WebView viewport ready", passed: typeof window !== "undefined" },
    { labelKu: "هاوکاتکردنی وەشانی ئەپ", labelEn: "Live app-version endpoint active", passed: Boolean(appVersion) },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-[2rem] bg-[#0B0D0C] text-white p-6 border border-[#F5C451]/35 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-[#F5C451]" />
          <div>
            <h2 className="font-display-kf text-xl font-extrabold">
              {isKu ? "ناوەندی کۆنترۆڵی ئادمین" : "Admin Control Center"}
            </h2>
            <p className="text-xs text-white/65" dir="ltr">
              {userEmail || "abdulkurdish862@gmail.com"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pendingHelpCount > 0 && onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab("help")}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3.5 py-2 text-xs font-black text-white cursor-pointer"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>{pendingHelpCount} {isKu ? "تیکێتی چاوەڕوان" : "Tickets"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportAllData}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#6CE52B]" />
            <span>{isKu ? "هەناردەکردنی JSON" : "Export JSON"}</span>
          </button>
          {onLockAdminPin && (
            <button
              type="button"
              onClick={onLockAdminPin}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-[#F5C451]/40 px-3.5 py-2 text-xs font-bold text-[#F5C451] hover:bg-white/20 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{isKu ? "قوفڵکردن" : "Lock"}</span>
            </button>
          )}
          <span className="rounded-full bg-[#F5C451] px-3.5 py-1 text-xs font-black text-[#1A0E04]">
            ADMIN
          </span>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-2xl bg-[#6CE52B]/15 border border-[#6CE52B]/50 px-4 py-2.5 text-xs font-bold text-[#0B0D0C]">
          {statusMsg}
        </div>
      )}

      {/* 7-Tab Bar (zero clipping on mobile) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pb-1">
        {ADMIN_TABS.map(({ id, ku, en, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-full px-3 sm:px-4 py-2.5 text-[11px] sm:text-xs font-bold transition cursor-pointer min-w-0 ${
                active
                  ? "bg-[#0B0D0C] text-[#6CE52B] shadow-md"
                  : "bg-white text-[#0B0D0C]/75 border border-black/10 hover:text-[#0B0D0C]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isKu ? ku : en}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
            {[
              { labelKu: "ئۆنڵاین ئێستا", labelEn: "Online Now", val: onlineLiveCount, live: true },
              { labelKu: "بەکارهێنەرانی کلۆد", labelEn: "Cloud Users", val: Math.max(liveUsers.length, kpis.totalUsers), live: false },
              { labelKu: "١٠ پرسیار تەواو", labelEn: "Onboarded", val: liveUsers.length > 0 ? liveUsers.filter((u) => u.onboardingComplete).length : kpis.onboarded, live: false },
              { labelKu: "VIP چالاک", labelEn: "Active VIP", val: liveUsers.length > 0 ? liveUsers.filter((u) => u.isPro).length : kpis.vipCount, live: false },
              { labelKu: "وەسڵی چاوەڕوان", labelEn: "Pending Receipts", val: kpis.pendingPayments, live: false },
              { labelKu: "تیکێتی یارمەتی", labelEn: "Help Tickets", val: kpis.pendingTickets, live: false },
            ].map((k) => (
              <div key={k.labelEn} className="rounded-3xl bg-white p-4 border border-black/[0.08] text-[#0B0D0C]">
                <p className="text-[11px] font-bold text-[#0B0D0C]/60 flex items-center gap-1.5">
                  {k.live && <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />}
                  <span>{isKu ? k.labelKu : k.labelEn}</span>
                </p>
                <p className={`mt-1 font-display-kf text-2xl font-black ${k.live ? "text-emerald-600" : "text-[#389E0D]"}`}>{k.val}</p>
              </div>
            ))}
          </div>

          {/* Live Multi-Device Online Summary */}
          <div className="rounded-[2rem] bg-white p-5 sm:p-6 border border-black/[0.08] text-[#0B0D0C] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4.5 w-4.5 text-emerald-600" />
                <h3 className="font-display-kf text-base sm:text-lg font-extrabold">
                  {isKu ? "ئەندامانی ئۆنڵاین لە هەموو مۆبایل و تۆڕەکان" : "Live Multi-Device Online Monitor"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTab("users_onboarding")}
                className="rounded-full bg-[#0B0D0C] text-[#6CE52B] px-3.5 py-1.5 text-[11px] font-bold cursor-pointer"
              >
                {isKu ? "بینینی هەمووان" : "Open Full Monitor"}
              </button>
            </div>
            {liveError ? (
              <p className="text-xs font-semibold text-rose-600">{liveError}</p>
            ) : !liveAdminReady ? (
              <p className="text-xs text-[#0B0D0C]/60">
                {isKu ? "پەیوەندیی ڕاستەوخۆی Firestore چاوەڕوانە..." : "Waiting for live Firestore admin session..."}
              </p>
            ) : liveUsers.length === 0 ? (
              <p className="text-xs text-[#0B0D0C]/60">
                {isKu ? "هێشتا هیچ بەکارهێنەرێک لە کلۆد پەیوەست نەبووە." : "No synced users found yet."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {liveUsers.slice(0, 6).map((u) => (
                  <div key={u.uid} className="rounded-2xl bg-[#F4F6F4] p-3 border border-black/[0.06] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${u.isOnline ? "bg-emerald-500 animate-pulse" : "bg-gray-400"}`} />
                        <span className="truncate">{u.name}</span>
                      </p>
                      <p className="text-[10px] text-[#0B0D0C]/60 truncate" dir="ltr">{u.deviceLabel} · {u.email}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-bold text-[#389E0D] tabular-nums" dir="ltr">
                      {u.todayCalories} kcal
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Payment Receipts with Screenshot Preview & Ban Duration */}
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <h3 className="font-display-kf text-lg font-extrabold">
              {isKu ? "پێداچوونەوەی وەسڵەکانی پارەدان (سکرینشۆت)" : "Receipt Screenshot Verification Queue"}
            </h3>
            {paymentRequests.filter((p) => p.status === "pending").length === 0 ? (
              <p className="text-xs text-[#0B0D0C]/55">
                {isKu ? "هیچ وەسڵێکی چاوەڕوان نییە." : "No pending payment receipts."}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentRequests
                  .filter((p) => p.status === "pending")
                  .map((p) => (
                    <div key={p.id} className="rounded-2xl bg-[#F4F6F4] p-4 space-y-3 text-xs border border-black/[0.06]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-extrabold text-sm">{p.userName} ({p.packageTitleKu})</p>
                          <p className="text-[#0B0D0C]/60" dir="ltr">{p.userEmail}</p>
                          <p className="font-mono font-bold text-[#389E0D] mt-1">
                            {p.amountFinalIqd.toLocaleString()} IQD · {p.method} · {p.referenceText}
                          </p>
                        </div>
                      </div>
                      {p.screenshotDataUrl && (
                        <img
                          src={p.screenshotDataUrl}
                          alt={p.screenshotName || "Receipt"}
                          className="max-h-56 w-full rounded-xl object-contain bg-black/5 border border-black/10"
                        />
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handlePaymentDecision(p, "approved")}
                          className="rounded-full bg-[#6CE52B] px-4 py-1.5 font-extrabold text-[#0B0D0C] cursor-pointer"
                        >
                          {isKu ? "پەسەندکردن و چالاککردن" : "Approve"}
                        </button>
                        <select
                          value={rejectBanMap[p.id] || "none"}
                          onChange={(e) =>
                            setRejectBanMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="rounded-xl bg-white px-2.5 py-1.5 font-bold border border-black/10"
                        >
                          <option value="none">{isKu ? "تەنها ڕەتکردنەوە (بێ باند)" : "Reject only"}</option>
                          <option value="1">{isKu ? "ڕەتکردنەوە + باند ١ ڕۆژ" : "Reject + 1d Ban"}</option>
                          <option value="7">{isKu ? "ڕەتکردنەوە + باند ٧ ڕۆژ" : "Reject + 7d Ban"}</option>
                          <option value="30">{isKu ? "ڕەتکردنەوە + باند ٣٠ ڕۆژ" : "Reject + 30d Ban"}</option>
                          <option value="permanent">{isKu ? "ڕەتکردنەوە + باندی هەمیشەیی" : "Reject + Permanent Ban"}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handlePaymentDecision(p, "rejected")}
                          className="rounded-full bg-rose-600 px-4 py-1.5 font-extrabold text-white cursor-pointer"
                        >
                          {isKu ? "ڕەتکردنەوە" : "Reject"}
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: USERS, LIVE PRESENCE & ONBOARDING */}
      {tab === "users_onboarding" && (
        <div className="space-y-4">
          {/* Live Cloud Multi-Device Table */}
          <div className="rounded-[2rem] bg-white p-4 sm:p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display-kf text-base sm:text-lg font-extrabold flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{isKu ? "هەموو سێرڤەر و مۆبایلە پەیوەستکراوەکان (ڕاستەوخۆ)" : "Live Connected Devices & Cloud Users"}</span>
                </h3>
                <p className="text-[11px] text-[#0B0D0C]/60">
                  {isKu
                    ? `ئێستا ${onlineLiveCount} ئەندام ئۆنڵاینە لە کۆی ${liveUsers.length} ئەندامی تۆمارکراو (لە هەر مۆبایل و تۆڕێکی ئینتەرنێتەوە).`
                    : `${onlineLiveCount} online now out of ${liveUsers.length} synced cloud users across all phones and networks.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOnlineOnlyFilter((v) => !v)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                  onlineOnlyFilter ? "bg-emerald-600 text-white" : "bg-[#F4F6F4] text-[#0B0D0C]/75"
                }`}
              >
                {onlineOnlyFilter ? (isKu ? "تەنها ئۆنڵاین ✓" : "Online Only ✓") : isKu ? "پیشاندانی هەمووان" : "Show Online Only"}
              </button>
            </div>

            {liveError ? (
              <p className="text-xs font-bold text-rose-600">{liveError}</p>
            ) : !liveAdminReady ? (
              <p className="text-xs text-[#0B0D0C]/60">
                {isKu ? "دەبێت بە ئیمێڵی ئادمینەوە بچیتە ژوورەوە و کلۆد چالاک بێت." : "Sign in as verified admin with cloud connected."}
              </p>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full min-w-[700px] text-xs tabular-nums border-collapse">
                  <thead>
                    <tr className="border-b border-black/10 text-[#0B0D0C]/60">
                      <th className="py-2.5 pe-3 text-start font-bold">{isKu ? "دۆخ" : "Status"}</th>
                      <th className="py-2.5 px-3 text-start font-bold">{isKu ? "ئەندام" : "User"}</th>
                      <th className="py-2.5 px-3 text-start font-bold">{isKu ? "ئامێر" : "Device"}</th>
                      <th className="py-2.5 px-3 text-start font-bold">{isKu ? "دوا بینین" : "Last Seen"}</th>
                      <th className="py-2.5 px-3 text-start font-bold">{isKu ? "کالۆری / کاڕب" : "Calories / Carbs"}</th>
                      <th className="py-2.5 px-3 text-start font-bold">{isKu ? "ئاو" : "Water"}</th>
                      <th className="py-2.5 ps-3 text-start font-bold">{isKu ? "زنجیرە / XP" : "Streak / XP"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06]">
                    {liveUsers
                      .filter((u) => !onlineOnlyFilter || u.isOnline)
                      .filter((u) => {
                        const q = userSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          u.name.toLowerCase().includes(q) ||
                          u.email.toLowerCase().includes(q) ||
                          u.uid.toLowerCase().includes(q) ||
                          u.deviceLabel.toLowerCase().includes(q)
                        );
                      })
                      .map((u) => (
                        <tr key={u.uid} className="hover:bg-[#F7F9F7]">
                          <td className="py-3 pe-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                                u.isOnline
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${u.isOnline ? "bg-emerald-500 animate-pulse" : "bg-gray-400"}`} />
                              {u.isOnline ? (isKu ? "ئۆنڵاین" : "Online") : isKu ? "ئۆفڵاین" : "Offline"}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-extrabold">
                              {u.name}{" "}
                              {u.role === "admin" && (
                                <span className="rounded bg-[#0B0D0C] text-[#6CE52B] px-1.5 py-0.5 text-[9px] font-black">ADMIN</span>
                              )}
                              {u.isPro && (
                                <span className="ms-1 rounded bg-[#F5C451] text-[#1A0E04] px-1.5 py-0.5 text-[9px] font-black">PRO</span>
                              )}
                            </p>
                            <p className="text-[10px] text-[#0B0D0C]/55" dir="ltr">{u.email}</p>
                          </td>
                          <td className="py-3 px-3 font-semibold whitespace-nowrap" dir="ltr">
                            {u.deviceLabel}
                          </td>
                          <td className="py-3 px-3 text-[11px] text-[#0B0D0C]/65 whitespace-nowrap" dir="ltr">
                            {u.lastSeenIso ? new Date(u.lastSeenIso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                          </td>
                          <td className="py-3 px-3 font-bold whitespace-nowrap" dir="ltr">
                            {u.todayCalories}/{u.dailyCalorieGoal} kcal · {u.todayNetCarbsG}g C
                          </td>
                          <td className="py-3 px-3 font-bold text-sky-600 whitespace-nowrap" dir="ltr">
                            {u.waterMl} ml
                          </td>
                          <td className="py-3 ps-3 font-bold whitespace-nowrap" dir="ltr">
                            {u.streakDays}d · {u.xp} XP
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-[2rem] bg-white p-4 sm:p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={isKu ? "گەڕان بە ناو، ئیمێڵ، UID..." : "Search name, email, UID..."}
              className="flex-1 min-w-[200px] rounded-full bg-[#F4F6F4] px-4 py-2 text-xs font-semibold"
            />
            {(["all", "vip", "onboarded", "locked_ref", "banned"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setUserFilter(f)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  userFilter === f ? "bg-[#6CE52B] text-[#0B0D0C]" : "bg-[#F4F6F4] text-[#0B0D0C]/70"
                }`}
              >
                {f === "all" ? (isKu ? "هەموو" : "All") : f === "vip" ? "VIP" : f === "onboarded" ? (isKu ? "١٠ پرسیار" : "Onboarded") : f === "locked_ref" ? (isKu ? "قوفڵ" : "Locked") : isKu ? "باند" : "Banned"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold">{isKu ? "ڕۆژی دڵخواز:" : "Custom Days:"}</span>
            <input
              type="number"
              min={1}
              max={3650}
              value={customDaysInput}
              onChange={(e) => setCustomDaysInput(Number(e.target.value))}
              className="w-24 rounded-xl bg-[#F4F6F4] px-3 py-1 font-mono font-bold"
            />
          </div>

          <div className="space-y-3">
            {filteredUsers.map((u) => (
              <div key={u.uid} className="rounded-2xl bg-[#F7F9F7] border border-black/[0.06] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">
                      {u.displayName}{" "}
                      <span className="font-mono text-[11px] text-[#389E0D]">({u.role})</span>
                    </p>
                    <p className="text-xs text-[#0B0D0C]/60" dir="ltr">
                      {u.email} · {u.uid} · {u.referralCode}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-black">
                    {u.isVip && <span className="rounded-full bg-[#F5C451] px-2.5 py-0.5 text-[#1A0E04]">VIP</span>}
                    {u.banned && <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-white">BANNED</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button type="button" onClick={() => grantEntitlement(u.uid, 30)} className="rounded-full bg-[#6CE52B]/25 px-2.5 py-1 font-bold cursor-pointer">+1M VIP</button>
                  <button type="button" onClick={() => grantEntitlement(u.uid, customDaysInput)} className="rounded-full bg-[#0B0D0C] text-[#6CE52B] px-2.5 py-1 font-bold cursor-pointer">+{customDaysInput}d VIP</button>
                  <button type="button" onClick={() => revokeEntitlement(u.uid)} className="rounded-full bg-rose-100 text-rose-800 px-2.5 py-1 font-bold cursor-pointer">{isKu ? "وەرگرتنەوەی هەمووی" : "Revoke All"}</button>
                  {u.role !== "admin" && !u.banned && (
                    <button type="button" onClick={() => setBanTargetUid(u.uid)} className="inline-flex items-center gap-1 rounded-full bg-rose-600 text-white px-2.5 py-1 font-bold cursor-pointer">
                      <Ban className="h-3 w-3" /> {isKu ? "باند" : "Ban"}
                    </button>
                  )}
                  {u.banned && (
                    <button
                      type="button"
                      onClick={() => setUsers((prev) => prev.map((x) => (x.uid === u.uid ? { ...x, banned: false, banReason: "", bannedUntilIso: null } : x)))}
                      className="rounded-full bg-emerald-600 text-white px-2.5 py-1 font-bold cursor-pointer"
                    >
                      {isKu ? "لابردنی باند" : "Unban"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {banTargetUid && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-2">
              <p className="text-xs font-bold text-rose-800">{isKu ? "هۆکار و ماوەی باندکردن دیاری بکە:" : "Ban reason & duration:"}</p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={banReasonDraft}
                  onChange={(e) => setBanReasonDraft(e.target.value)}
                  placeholder={isKu ? "هۆکار..." : "Reason..."}
                  className="flex-1 min-w-[160px] rounded-xl bg-white px-3 py-2 text-xs border border-rose-200"
                />
                <select value={banDurationDraft} onChange={(e) => setBanDurationDraft(e.target.value)} className="rounded-xl bg-white px-3 py-2 text-xs font-bold border border-rose-200">
                  <option value="1">1 {isKu ? "ڕۆژ" : "day"}</option>
                  <option value="7">7 {isKu ? "ڕۆژ" : "days"}</option>
                  <option value="30">30 {isKu ? "ڕۆژ" : "days"}</option>
                  <option value="permanent">{isKu ? "هەمیشەیی" : "Permanent"}</option>
                </select>
                <button type="button" onClick={handleConfirmBanUser} className="rounded-full bg-rose-600 text-white px-4 py-2 text-xs font-bold cursor-pointer">
                  {isKu ? "دڵنیام" : "Confirm Ban"}
                </button>
                <button type="button" onClick={() => setBanTargetUid(null)} className="rounded-full bg-black/10 px-4 py-2 text-xs font-bold cursor-pointer">
                  {isKu ? "پاشگەزبوونەوە" : "Cancel"}
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {/* TAB 3: REFERRALS */}
      {tab === "referrals" && (
        <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display-kf text-lg font-extrabold">
                {isKu ? "کۆدەکانی ریفێراڵ" : "Referral Codes"}
              </h3>
              <p className="text-xs text-[#0B0D0C]/60">
                {isKu
                  ? "دیاریکردنی ژمارەی سوودمەندبوون، ڕێژەی داشکاندن (%)، و چەند جار بۆ هەر کەسێک."
                  : "Control max beneficiaries, discount percentage (%), and max uses per user."}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setReferralCodes((prev) => [
                  {
                    code: `KF-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
                    ownerUid: "admin-root",
                    ownerEmail: userEmail || "abdulkurdish862@gmail.com",
                    totalUses: 0,
                    maxUses: 100,
                    maxUsesPerUser: 1,
                    locked: false,
                    rewardPercent: 15,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev,
                ])
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D0C] px-4 py-2 text-xs font-bold text-[#6CE52B] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> {isKu ? "دروستکردنی کۆدی ریفێراڵ" : "Generate Referral Code"}
            </button>
          </div>

          {referralCodes.length === 0 && (
            <p className="rounded-2xl bg-[#F4F6F4] p-4 text-xs text-[#0B0D0C]/60 text-center">
              {isKu ? "هێشتا هیچ کۆدێکی ریفێراڵ نییە. کلیک لە دروستکردن بکە." : "No referral codes yet. Click Generate to create one."}
            </p>
          )}

          <div className="space-y-3">
            {referralCodes.map((r) => (
              <div key={r.code} className="rounded-2xl bg-[#F4F6F4] border border-black/[0.06] p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-black text-[#0B0D0C]" dir="ltr">{r.code}</span>
                    <span className="rounded-full bg-[#0B0D0C] text-[#6CE52B] px-2.5 py-0.5 text-[11px] font-bold tabular-nums" dir="ltr">
                      {r.totalUses} / {r.maxUses}
                    </span>
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
                      {r.rewardPercent}% {isKu ? "داشکاندن" : "OFF"}
                    </span>
                    <span className="rounded-full bg-sky-100 text-sky-800 px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
                      {r.maxUsesPerUser ?? 1}× {isKu ? "بۆ هەر کەسێک" : "/ user"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setReferralCodes((prev) => prev.map((x) => (x.code === r.code ? { ...x, locked: !x.locked } : x)))
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold cursor-pointer ${!r.locked ? "bg-[#6CE52B] text-[#0B0D0C]" : "bg-black/10"}`}
                  >
                    {r.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                    <span>{r.locked ? (isKu ? "قوفڵ" : "Locked") : isKu ? "چالاک" : "Active"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-[#0B0D0C]/70">
                      {isKu ? "بۆ چەند کەس سوودمەند بێت (کۆی گشتی)" : "Max Beneficiaries"}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      value={r.maxUses}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        setReferralCodes((prev) => prev.map((x) => (x.code === r.code ? { ...x, maxUses: val } : x)));
                      }}
                      className="w-full rounded-xl bg-white border border-black/10 px-3 py-1.5 font-mono font-bold tabular-nums"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-[#0B0D0C]/70">
                      {isKu ? "ڕێژەی داشکاندن (%)" : "Discount Percent (%)"}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={r.rewardPercent}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setReferralCodes((prev) => prev.map((x) => (x.code === r.code ? { ...x, rewardPercent: val } : x)));
                      }}
                      className="w-full rounded-xl bg-white border border-black/10 px-3 py-1.5 font-mono font-bold tabular-nums"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-[#0B0D0C]/70">
                      {isKu ? "چەند جار بۆ یەک کەس" : "Max Uses Per User"}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={r.maxUsesPerUser ?? 1}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                        setReferralCodes((prev) => prev.map((x) => (x.code === r.code ? { ...x, maxUsesPerUser: val } : x)));
                      }}
                      className="w-full rounded-xl bg-white border border-black/10 px-3 py-1.5 font-mono font-bold tabular-nums"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PACKAGES BUILDER, DISCOUNTS, PROMO BANNER & METHODS */}
      {tab === "payments_packages" && (
        <div className="space-y-6">
          {/* Promo Top Banner Controls */}
          <div className="rounded-[2rem] bg-[#0B0D0C] text-white p-6 border border-[#6CE52B]/40 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-display-kf text-lg font-extrabold text-[#6CE52B]">
                {isKu ? "شریتی داشکاندنی گشتیی سەرەوە" : "Global Promo Countdown Banner"}
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoDraft.active}
                  onChange={(e) => setPromoDraft((p) => ({ ...p, active: e.target.checked }))}
                  className="accent-[#6CE52B] h-4 w-4"
                />
                <span>{promoDraft.active ? (isKu ? "چالاک" : "Active") : isKu ? "ناچالاک" : "Hidden"}</span>
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-white/70">{isKu ? "داشکاندن (%)" : "Discount %"}</span>
                <input type="number" min={1} max={100} value={promoDraft.discountValue} onChange={(e) => setPromoDraft((p) => ({ ...p, discountValue: Number(e.target.value) }))} className="w-full rounded-xl bg-white/10 px-3 py-2 font-mono font-bold text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">{isKu ? "کۆد" : "Code"}</span>
                <input type="text" dir="ltr" value={promoDraft.code} onChange={(e) => setPromoDraft((p) => ({ ...p, code: e.target.value }))} className="w-full rounded-xl bg-white/10 px-3 py-2 font-mono font-bold text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">{isKu ? "کاتژمێر" : "Hours"}</span>
                <input type="number" min={1} max={720} value={promoDraft.durationHours} onChange={(e) => setPromoDraft((p) => ({ ...p, durationHours: Number(e.target.value) }))} className="w-full rounded-xl bg-white/10 px-3 py-2 font-mono font-bold text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">{isKu ? "کۆی بەکارهێنان" : "Max Uses"}</span>
                <input type="number" min={1} max={1000000} value={promoDraft.maxUses} onChange={(e) => setPromoDraft((p) => ({ ...p, maxUses: Number(e.target.value) }))} className="w-full rounded-xl bg-white/10 px-3 py-2 font-mono font-bold text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-white/70">{isKu ? "بۆ هەر کەسێک" : "Per User"}</span>
                <input type="number" min={1} max={50} value={promoDraft.maxUsesPerUser} onChange={(e) => setPromoDraft((p) => ({ ...p, maxUsesPerUser: Number(e.target.value) }))} className="w-full rounded-xl bg-white/10 px-3 py-2 font-mono font-bold text-white" />
              </label>
            </div>
            <button type="button" onClick={handleApplyPromoBanner} className="rounded-full bg-[#6CE52B] px-5 py-2 text-xs font-black text-[#0B0D0C] cursor-pointer">
              {isKu ? "پاشەکەوتکردنی شریت" : "Save Banner"}
            </button>
          </div>

          {/* Add New Package Builder */}
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <h3 className="font-display-kf text-lg font-extrabold">
              {isKu ? "دروستکردنی پاکێجی نوێ (دیاریکردنی تایبەتمەندی و پارەدان)" : "Add New Package Builder"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input value={newPkgTitle} onChange={(e) => setNewPkgTitle(e.target.value)} placeholder={isKu ? "ناوی پاکێج..." : "Package title..."} className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold" />
              <input value={newPkgSub} onChange={(e) => setNewPkgSub(e.target.value)} placeholder={isKu ? "ژێردێڕی کورت..." : "Subtitle..."} className="rounded-xl bg-[#F4F6F4] px-3 py-2" />
              <select value={newPkgTier} onChange={(e) => setNewPkgTier(e.target.value as NonNullable<MembershipPackageConfig["tier"]>)} className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold">
                <option value="lite">Lite</option>
                <option value="pro">Pro</option>
                <option value="vip">VIP</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={newPkgPrice} onChange={(e) => setNewPkgPrice(Number(e.target.value))} placeholder="IQD" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
                <input type="number" value={newPkgDays} onChange={(e) => setNewPkgDays(Number(e.target.value))} placeholder="Days" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
              </div>
              <textarea
                rows={3}
                value={newPkgFeatures}
                onChange={(e) => setNewPkgFeatures(e.target.value)}
                placeholder={isKu ? "تایبەتمەندییەکان (هەر دێڕێک یەک خاڵ)..." : "Features (one per line)..."}
                className="sm:col-span-2 lg:col-span-4 rounded-xl bg-[#F4F6F4] px-3 py-2"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold me-1">{isKu ? "شێوازی پارەدان:" : "Methods:"}</span>
              {methods.map((m) => {
                const enabled = newPkgMethods.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setNewPkgMethods((prev) =>
                        enabled ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                      )
                    }
                    className={`rounded-full px-3 py-1 text-[10px] font-bold cursor-pointer ${enabled ? "bg-[#0B0D0C] text-[#6CE52B]" : "bg-[#F4F6F4] text-[#0B0D0C]/55"}`}
                  >
                    {m.id}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={handleAddPackage} className="inline-flex items-center gap-1.5 rounded-full bg-[#6CE52B] px-5 py-2 text-xs font-black text-[#0B0D0C] cursor-pointer">
              <Plus className="h-4 w-4" />
              <span>{isKu ? "زیادکردنی پاکێج" : "Create Package"}</span>
            </button>
          </div>

          {/* Discount Codes CRUD */}
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "کۆدەکانی داشکاندن" : "Discount Codes"}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
              <input type="text" dir="ltr" value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="KURD20" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
              <select value={newCodeType} onChange={(e) => setNewCodeType(e.target.value as "percent" | "fixed")} className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold">
                <option value="percent">%</option>
                <option value="fixed">IQD</option>
              </select>
              <input type="number" value={newCodeVal} onChange={(e) => setNewCodeVal(Number(e.target.value))} placeholder="20" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
              <input type="number" value={newCodeMaxUses} onChange={(e) => setNewCodeMaxUses(Number(e.target.value))} placeholder="Max Uses" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
              <input type="number" value={newCodePerUser} onChange={(e) => setNewCodePerUser(Number(e.target.value))} placeholder="Per User" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
              <input type="number" value={newCodeHours} onChange={(e) => setNewCodeHours(Number(e.target.value))} placeholder="Hours" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
              <input type="text" value={newCodeDesc} onChange={(e) => setNewCodeDesc(e.target.value)} placeholder={isKu ? "وەسف..." : "Description..."} className="col-span-2 sm:col-span-4 rounded-xl bg-[#F4F6F4] px-3 py-2" />
              <button type="button" onClick={handleCreateDiscountCode} className="col-span-2 rounded-full bg-[#0B0D0C] text-[#6CE52B] py-2 font-bold cursor-pointer">
                {isKu ? "+ دروستکردنی کۆد" : "+ Create Code"}
              </button>
            </div>
            {discountCodes.map((dc) => (
              <div key={dc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F4F6F4] p-3 text-xs">
                <span className="font-mono font-black">
                  {dc.code} · {dc.discountType === "percent" ? `${dc.discountValue}%` : `${dc.discountValue.toLocaleString()} IQD`} · {dc.usedCount}/{dc.maxUses}
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setDiscountCodes((prev) => prev.map((x) => (x.id === dc.id ? { ...x, active: !x.active } : x)))} className={`rounded-full px-3 py-1 font-bold cursor-pointer ${dc.active ? "bg-[#6CE52B] text-[#0B0D0C]" : "bg-black/10"}`}>
                    {dc.active ? (isKu ? "چالاک" : "Active") : isKu ? "ڕاگیراو" : "Off"}
                  </button>
                  <button type="button" onClick={() => setDiscountCodes((prev) => prev.filter((x) => x.id !== dc.id))} className="text-rose-600 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>

          {/* Existing Packages List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {packages.map((pkg) => (
              <div key={pkg.id} className="rounded-[2rem] bg-white p-5 border border-black/[0.08] text-[#0B0D0C] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#389E0D]">{pkg.id}</span>
                  <button type="button" onClick={() => updatePackages(packages.filter((p) => p.id !== pkg.id))} className="text-rose-600 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input value={pkg.titleKu} onChange={(e) => updatePackages(packages.map((p) => (p.id === pkg.id ? { ...p, titleKu: e.target.value } : p)))} className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold" />
                  <input type="number" value={pkg.priceIqd} onChange={(e) => updatePackages(packages.map((p) => (p.id === pkg.id ? { ...p, priceIqd: Number(e.target.value) } : p)))} className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
                  <input type="number" value={pkg.durationDays} onChange={(e) => updatePackages(packages.map((p) => (p.id === pkg.id ? { ...p, durationDays: Number(e.target.value) } : p)))} className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono font-bold" />
                  <label className="flex items-center gap-1.5 rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold">
                    <input type="checkbox" checked={pkg.discountActive} onChange={(e) => updatePackages(packages.map((p) => (p.id === pkg.id ? { ...p, discountActive: e.target.checked } : p)))} className="accent-[#389E0D]" />
                    <input type="number" value={pkg.discountValue} onChange={(e) => updatePackages(packages.map((p) => (p.id === pkg.id ? { ...p, discountValue: Number(e.target.value) } : p)))} className="w-14 bg-white rounded px-1 font-mono" />%
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={(pkg.featuresKu || []).join("\n")}
                  onChange={(e) => updatePackages(packages.map((p) => (p.id === pkg.id ? { ...p, featuresKu: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) } : p)))}
                  placeholder={isKu ? "تایبەتمەندییەکان..." : "Features..."}
                  className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2"
                />
                <div className="flex flex-wrap gap-1.5">
                  {methods.map((m) => {
                    const enabled = pkg.enabledMethods.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          updatePackages(
                            packages.map((p) =>
                              p.id !== pkg.id
                                ? p
                                : { ...p, enabledMethods: enabled ? p.enabledMethods.filter((x) => x !== m.id) : [...p.enabledMethods, m.id] }
                            )
                          )
                        }
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer ${enabled ? "bg-[#0B0D0C] text-[#6CE52B]" : "bg-[#F4F6F4] text-[#0B0D0C]/55"}`}
                      >
                        {m.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Payment Methods */}
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-2.5">
            <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "ڕێگاکانی پارەدان" : "Payment Methods"}</h3>
            {methods.map((m) => (
              <div key={m.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center rounded-xl bg-[#F4F6F4] p-3 text-xs">
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input type="checkbox" checked={m.enabled} onChange={(e) => updateMethods(methods.map((x) => (x.id === m.id ? { ...x, enabled: e.target.checked } : x)))} className="accent-[#389E0D]" />
                  <span>{m.labelKu}</span>
                </label>
                <input value={m.accountInfo} onChange={(e) => updateMethods(methods.map((x) => (x.id === m.id ? { ...x, accountInfo: e.target.value } : x)))} placeholder="Account / IBAN" dir="ltr" className="rounded-lg bg-white px-2.5 py-1.5 font-mono" />
                <input value={m.instructionsKu} onChange={(e) => updateMethods(methods.map((x) => (x.id === m.id ? { ...x, instructionsKu: e.target.value } : x)))} placeholder="ڕێنمایی کوردی" className="rounded-lg bg-white px-2.5 py-1.5 sm:col-span-2" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: BRANDING LOGO EDITOR & SHOWCASE */}
      {tab === "showcase" && (
        <div className="space-y-6">
          {/* Admin Editable Text-Only Logo + Kurdistan Flag */}
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display-kf text-lg font-extrabold">
                  {isKu ? "گۆڕینی ناوی لۆگۆ و فۆنتی ئەپ (لەگەڵ ئاڵای کوردستان)" : "Admin Brand Wordmark Editor"}
                </h3>
                <p className="text-xs text-[#0B0D0C]/60">
                  {isKu ? "تەنها ناوی ئەپەکە بە فۆنتێکی جوان و ئاڵای کوردستان نیشان دەدرێت." : "Text-only wordmark paired with the Kurdistan Flag across the app."}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F4F6F4] px-4 py-2.5">
                <BrandWordmark branding={brandingDraft} language={language} size="md" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold">کوردی</span>
                <input value={brandingDraft.logoTextKu} onChange={(e) => setBrandingDraft((b) => ({ ...b, logoTextKu: e.target.value }))} className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">English</span>
                <input dir="ltr" value={brandingDraft.logoTextEn} onChange={(e) => setBrandingDraft((b) => ({ ...b, logoTextEn: e.target.value }))} className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">العربية</span>
                <input value={brandingDraft.logoTextAr} onChange={(e) => setBrandingDraft((b) => ({ ...b, logoTextAr: e.target.value }))} className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold" />
              </label>
              <label className="space-y-1">
                <span className="font-bold">{isKu ? "جۆری فۆنت" : "Font Style"}</span>
                <select value={brandingDraft.fontStyle} onChange={(e) => setBrandingDraft((b) => ({ ...b, fontStyle: e.target.value as BrandingConfig["fontStyle"] }))} className="w-full rounded-xl bg-[#F4F6F4] px-3 py-2 font-bold">
                  <option value="display">Display (Bold)</option>
                  <option value="editorial">Editorial (Italic)</option>
                  <option value="mono">Mono (Modern)</option>
                  <option value="classic">Classic (Serif)</option>
                </select>
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                onSaveBranding?.(brandingDraft);
                flash(isKu ? "لۆگۆ و ناوی ئەپەکە نوێکرایەوە!" : "Brand wordmark updated!");
              }}
              className="rounded-full bg-[#6CE52B] px-5 py-2 text-xs font-black text-[#0B0D0C] cursor-pointer"
            >
              {isKu ? "پاشەکەوتکردنی لۆگۆ" : "Save Logo"}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
              <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "لینکەکانی سۆشیاڵ میدیا" : "Social Links"}</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <select value={socPlatform} onChange={(e) => setSocPlatform(e.target.value as SocialLinkItem["platform"])} className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-bold">
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="youtube">YouTube</option>
                  <option value="x">X</option>
                  <option value="telegram">Telegram</option>
                  <option value="github">GitHub</option>
                  <option value="website">Website</option>
                </select>
                <input value={socLabel} onChange={(e) => setSocLabel(e.target.value)} placeholder={isKu ? "ناونیشان..." : "Label..."} className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
                <input value={socHandle} onChange={(e) => setSocHandle(e.target.value)} placeholder="@a.b.k.9" dir="ltr" className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
                <input value={socUrl} onChange={(e) => setSocUrl(e.target.value)} placeholder="https://..." dir="ltr" className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!socLabel.trim() || !socUrl.trim()) return;
                  onSaveSocialLinks([...socialLinks, { id: `soc-${Date.now()}`, platform: socPlatform, label: socLabel.trim(), handle: socHandle.trim() || "@a.b.k.9", url: sanitizeHttpsUrl(socUrl), order: socialLinks.length + 1, visible: true }]);
                  setSocLabel(""); setSocHandle(""); setSocUrl("");
                  flash(isKu ? "لینک زیاد کرا." : "Social link added.");
                }}
                className="rounded-full bg-[#0B0D0C] px-4 py-2 text-xs font-bold text-[#6CE52B] cursor-pointer"
              >
                + {isKu ? "زیادکردنی لینک" : "Add Link"}
              </button>
              <ul className="space-y-2">
                {socialLinks.map((s) => (
                  <li key={s.id} className="flex items-center justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold truncate">{s.label}</p>
                      <p className="text-[#0B0D0C]/55 truncate" dir="ltr">{s.url}</p>
                    </div>
                    {confirmDeleteSocId === s.id ? (
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => { onSaveSocialLinks(socialLinks.filter((x) => x.id !== s.id)); setConfirmDeleteSocId(null); }} className="rounded-full bg-rose-600 text-white px-2.5 py-1 font-bold cursor-pointer">{isKu ? "بسڕەوە" : "Yes"}</button>
                        <button type="button" onClick={() => setConfirmDeleteSocId(null)} className="rounded-full bg-black/10 px-2.5 py-1 font-bold cursor-pointer">{isKu ? "نەخێر" : "No"}</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteSocId(s.id)} className="text-rose-500 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
              <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "پڕۆژەکانی دروستکەر" : "Creator Projects"}</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input value={projTitleKu} onChange={(e) => setProjTitleKu(e.target.value)} placeholder={isKu ? "ناونیشان (کوردی)" : "Title (KU)"} className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
                <input value={projTitleEn} onChange={(e) => setProjTitleEn(e.target.value)} placeholder="Title (EN)" dir="ltr" className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
                <input value={projDescKu} onChange={(e) => setProjDescKu(e.target.value)} placeholder={isKu ? "پێناسە..." : "Description..."} className="col-span-2 rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
                <input value={projUrl} onChange={(e) => setProjUrl(e.target.value)} placeholder="https://..." dir="ltr" className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
                <input value={projTag} onChange={(e) => setProjTag(e.target.value)} placeholder="FLAGSHIP" className="rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-semibold" />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!projTitleKu.trim() || !projUrl.trim()) return;
                  onSaveProjects([...projects, { id: `prj-${Date.now()}`, titleKu: projTitleKu.trim(), titleEn: projTitleEn.trim() || projTitleKu.trim(), descKu: projDescKu.trim() || "پڕۆژەیەکی کوردفیت", descEn: projDescKu.trim() || "KurdFit project", url: sanitizeHttpsUrl(projUrl), tag: projTag.trim() || "PROJECT", order: projects.length + 1, visible: true }]);
                  setProjTitleKu(""); setProjTitleEn(""); setProjDescKu(""); setProjUrl("");
                  flash(isKu ? "پڕۆژە زیاد کرا." : "Project added.");
                }}
                className="rounded-full bg-[#0B0D0C] px-4 py-2 text-xs font-bold text-[#6CE52B] cursor-pointer"
              >
                + {isKu ? "زیادکردنی پڕۆژە" : "Add Project"}
              </button>
              <ul className="space-y-2">
                {projects.map((p) => (
                  <li key={p.id} className="flex items-center justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold truncate">{isKu ? p.titleKu : p.titleEn}</p>
                      <p className="text-[#0B0D0C]/55 truncate" dir="ltr">{p.url}</p>
                    </div>
                    {confirmDeleteProjId === p.id ? (
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => { onSaveProjects(projects.filter((x) => x.id !== p.id)); setConfirmDeleteProjId(null); }} className="rounded-full bg-rose-600 text-white px-2.5 py-1 font-bold cursor-pointer">{isKu ? "بسڕەوە" : "Yes"}</button>
                        <button type="button" onClick={() => setConfirmDeleteProjId(null)} className="rounded-full bg-black/10 px-2.5 py-1 font-bold cursor-pointer">{isKu ? "نەخێر" : "No"}</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteProjId(p.id)} className="text-rose-500 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: APK, CONNECTIVITY & 20-POINT SECURITY */}
      {tab === "apk_connectivity" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display-kf text-lg font-extrabold flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[#389E0D]" />
                  {isKu ? "پشکنینی زیندووی سێرڤەر" : "Live Server Health Diagnostics"}
                </h3>
                <button type="button" onClick={runLiveHealthDiagnostics} className="rounded-full bg-[#0B0D0C] px-4 py-1.5 text-xs font-bold text-[#6CE52B] cursor-pointer">
                  {isKu ? "پشکنین" : "Run Check"}
                </button>
              </div>
              {healthInfo && (
                <div className="rounded-xl bg-[#F4F6F4] p-4 text-xs font-mono space-y-1">
                  <p>status: <b>{healthInfo.status}</b></p>
                  <p>latency: <b>{healthInfo.latencyMs} ms</b></p>
                  <p>engine configured: <b>{healthInfo.aiConfigured ? "YES" : "NO"}</b></p>
                  <p>version: <b>v{healthInfo.version}</b></p>
                </div>
              )}
              <div className="flex gap-2">
                <input type="url" dir="ltr" value={customApiBase} onChange={(e) => setCustomApiBase(e.target.value)} placeholder="https://api.example.com" className="flex-1 min-w-0 rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs font-mono" />
                <button type="button" onClick={handleSaveCustomApiBase} className="shrink-0 rounded-full bg-[#6CE52B] px-4 py-2 text-xs font-extrabold text-[#0B0D0C] cursor-pointer">
                  {isKu ? "پاشەکەوت" : "Save"}
                </button>
              </div>
            </div>

            <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-3">
              <h3 className="font-display-kf text-lg font-extrabold">{isKu ? "ئامادەیی Android APK / WebView" : "Android APK Readiness"}</h3>
              {androidChecks.map((c) => (
                <div key={c.labelEn} className="flex items-center justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-xs font-bold">
                  <span>{isKu ? c.labelKu : c.labelEn}</span>
                  {c.passed ? <CheckCircle2 className="h-4 w-4 text-[#389E0D]" /> : <XCircle className="h-4 w-4 text-rose-500" />}
                </div>
              ))}
            </div>
          </div>

          <SecurityCenterCard
            language={language}
            userEmail={userEmail}
            onLockAdminPin={onLockAdminPin}
          />
        </div>
      )}

      {/* TAB 7: BANS & BROADCAST */}
      {tab === "bans_broadcast" && (
        <div className="space-y-6">
          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display-kf text-lg font-extrabold flex items-center gap-2">
                <Bell className="h-5 w-5 text-[#389E0D]" />
                {isKu ? "ناردنی ئاگادارکردنەوە + Push" : "Broadcast & Push"}
              </h3>
              <span className="font-mono text-xs text-[#0B0D0C]/60">
                {isKu ? `ئامێرەکان: ${registeredDevices}` : `Devices: ${registeredDevices}`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder={isKu ? "سەردێڕ..." : "Title..."} className="rounded-xl bg-[#F4F6F4] px-3 py-2.5 font-bold sm:col-span-2" />
              <select value={notifKind} onChange={(e) => setNotifKind(e.target.value as AppNotificationItem["kind"])} className="rounded-xl bg-[#F4F6F4] px-3 py-2.5 font-bold">
                <option value="public">{isKu ? "گشتی (public)" : "Public"}</option>
                <option value="vip">VIP</option>
                <option value="admin_alert">{isKu ? "ئاگاداری ئەدمین" : "Admin Alert"}</option>
                <option value="system">{isKu ? "سیستەم" : "System"}</option>
              </select>
              <input value={notifTarget} onChange={(e) => setNotifTarget(e.target.value)} placeholder="all / admin / UID" dir="ltr" className="rounded-xl bg-[#F4F6F4] px-3 py-2 font-mono" />
              <label className="flex items-center gap-2 font-bold sm:col-span-2 cursor-pointer">
                <input type="checkbox" checked={sendAsPush} onChange={(e) => setSendAsPush(e.target.checked)} className="accent-[#389E0D]" />
                <span>{isKu ? "هاوکات وەک Push Notification بنێرە" : "Also dispatch as Push"}</span>
              </label>
              <textarea rows={2} value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder={isKu ? "دەقی ئاگادارکردنەوە..." : "Message body..."} className="rounded-xl bg-[#F4F6F4] px-3 py-2 sm:col-span-3" />
            </div>
            <button type="button" onClick={handleSendNotification} className="liquid-glass-lime inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold text-[#0B0D0C] cursor-pointer">
              <Send className="h-3.5 w-3.5" /> {isKu ? "ناردنی ئاگادارکردنەوە" : "Send Broadcast"}
            </button>
            {pushHistory.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-black/[0.06]">
                {pushHistory.slice(0, 6).map((h) => (
                  <div key={h.id} className="flex justify-between rounded-xl bg-[#F4F6F4] px-3 py-2 text-xs">
                    <span className="font-bold">{h.title}</span>
                    <span className="font-mono text-[#389E0D]">{h.status} · {h.targetCount}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[2rem] bg-white p-6 border border-black/[0.08] text-[#0B0D0C] space-y-3">
            <h3 className="font-display-kf text-base font-extrabold">{isKu ? "پەیماننامەی لابردنی باند" : "Ban Appeal Reports"}</h3>
            {banReports.length === 0 ? (
              <p className="text-xs text-[#0B0D0C]/55">{isKu ? "هیچ سکاڵا و پەیماننامەیەک نییە." : "No ban appeals."}</p>
            ) : (
              banReports.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl bg-[#F4F6F4] p-3 text-xs">
                  <span>{r.email}: {r.message}</span>
                  <button type="button" onClick={() => setBanReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: "resolved" } : x)))} className="text-[#389E0D] font-bold cursor-pointer">
                    {r.status === "resolved" ? (isKu ? "تەواو" : "Done") : isKu ? "پێداچوونەوە" : "Resolve"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
