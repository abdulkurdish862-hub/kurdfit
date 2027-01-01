import { useState, useEffect, useMemo, useRef } from "react";
import { MotionConfig, AnimatePresence, motion } from "framer-motion";
import { Ban, Check, LogOut } from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, isFirestoreOfflineError, testConnection } from "./firebase";
import {
  addMealDoc,
  broadcastNotificationAdmin,
  clearMealsDocs,
  deleteMealDoc,
  ensureUserWorkspace,
  loadPublicProjects,
  loadPublicPromoConfig,
  loadPublicSocialLinks,
  loadRecentNotifications,
  saveDailyLogDoc,
  saveDailyRewardDoc,
  saveProjectsAdmin,
  savePromoConfigAdmin,
  saveSocialLinksAdmin,
  sendPresenceHeartbeat,
  updateProfileDoc,
} from "./services/firestoreSync";
import { GlobalAudioProvider } from "./contexts/AudioPlayerContext";
import { DEFAULT_BRANDING } from "./components/KurdistanFlag";
import { LandingPage } from "./components/LandingPage";
import { AppWorkspace } from "./components/AppWorkspace";
import { AuthGate } from "./components/AuthGate";
import { AccessibilityModal } from "./components/Modals";
import { TenQuestionOnboardingModal } from "./components/TenQuestionOnboardingModal";
import { DailyChestModal } from "./components/DailyChestModal";
import { PromoCountdownBanner } from "./components/PromoCountdownBanner";
import { NotificationsModal } from "./components/NotificationsModal";
import { ProfileEditModal } from "./components/ProfileEditModal";
import { DataExportCardModal } from "./components/DataExportCardModal";
import { AdminPinGateModal } from "./components/AdminPinGateModal";
import {
  SubscriptionCelebrationModal,
  type CelebrationPlanId,
} from "./components/SubscriptionCelebrationModal";
import { sumMeals } from "./utils/ketoMath";
import { DEFAULT_REWARD_STATE } from "./utils/dailyReward";
import {
  computeDailyLogEntry,
  detectDeviceLabel,
  getLocalDateKey,
  hasDayActivity,
  mergeDailyLogs,
  shouldRolloverDay,
} from "./utils/dailyRollover";
import { ADMIN_EMAIL, isAdminEmail } from "./utils/authSecurity";
import { apiFetch, setAdminStepupToken } from "./utils/apiClient";
import type {
  AccessibilitySettings,
  AiActionProposal,
  AppLanguage,
  AppNotificationItem,
  AuthUser,
  BrandingConfig,
  DailyLogEntry,
  DailyRewardState,
  FoodItem,
  HelpTicket,
  KurdishDialect,
  MealEntry,
  MembershipPackageConfig,
  NavTab,
  PaymentMethodConfig,
  PaymentRequestRecord,
  ProjectLinkItem,
  PromoBannerConfig,
  SocialLinkItem,
  TierMode,
  UserProfile,
} from "./types/kurdFit";

const GLOBAL_STORAGE_KEY = "kurd_fit_global_v4";
const SESSION_KEY = "kurd_fit_session_v4";
const ACCOUNT_PREFIX = "kurd_fit_acct_v4_";
const ONBOARDED_LOCK_PREFIX = "kurd_fit_onboarded_v1_";
const REWARD_LOCK_PREFIX = "kurd_fit_reward_lock_v1_";

function makeAccountKey(emailOrUid: string): string {
  return `${ACCOUNT_PREFIX}${emailOrUid.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "_")}`;
}

function hasPermanentOnboarding(key?: string | null): boolean {
  if (!key) return false;
  try {
    return window.localStorage.getItem(`${ONBOARDED_LOCK_PREFIX}${key.trim().toLowerCase()}`) === "1";
  } catch {
    return false;
  }
}

function markPermanentOnboarding(key?: string | null): void {
  if (!key) return;
  try {
    window.localStorage.setItem(`${ONBOARDED_LOCK_PREFIX}${key.trim().toLowerCase()}`, "1");
  } catch {
    // Ignore storage errors
  }
}

function readPermanentRewardLock(key?: string | null): string | null {
  if (!key) return null;
  try {
    const raw = window.localStorage.getItem(`${REWARD_LOCK_PREFIX}${key.trim().toLowerCase()}`);
    return raw && Number.isFinite(Date.parse(raw)) ? raw : null;
  } catch {
    return null;
  }
}

function writePermanentRewardLock(key: string | null | undefined, iso: string | null): void {
  if (!key || !iso) return;
  try {
    window.localStorage.setItem(`${REWARD_LOCK_PREFIX}${key.trim().toLowerCase()}`, iso);
  } catch {
    // Ignore storage errors
  }
}

function isFutureIso(iso?: string | null): boolean {
  if (!iso) return false;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) && ms > Date.now();
}

function makeEmptyProfile(name = "بەکارهێنەر", email = "", role: "user" | "admin" = "user"): UserProfile {
  return {
    name,
    email,
    role,
    tier: "standard",
    bio: "",
    avatarDataUrl: null,
    age: 26,
    heightCm: 175,
    weightKg: 78,
    targetWeightKg: 72,
    gender: "male",
    activityLevel: "moderate",
    goal: "keto_cut",
    fastingSchedule: "16_8",
    dietStyle: "keto",
    trainingDaysPerWeek: 4,
    ramadanMode: false,
    dailyCalorieGoal: 2000,
    dailyProteinGoalG: 140,
    dailyFatGoalG: 145,
    dailyNetCarbLimitG: 20,
    dailyWaterGoalMl: 2500,
    xp: 0,
    streakDays: 0,
    onboardingComplete: false,
    isPro: false,
    freeProUntilIso: null,
    liteTrialUsed: false,
    liteTrialUntilIso: null,
    gogginsTrialUsed: false,
    gogginsTrialUntilIso: null,
    bannedUntilIso: null,
    banReason: undefined,
  };
}

const DEFAULT_SOCIALS: SocialLinkItem[] = [
  {
    id: "soc-ig",
    platform: "instagram",
    label: "Instagram · a.b.k.9",
    handle: "@a.b.k.9",
    url: "https://instagram.com/a.b.k.9",
    order: 1,
    visible: true,
  },
];

const DEFAULT_PROJECTS: ProjectLinkItem[] = [
  {
    id: "prj-kf",
    titleKu: "سیستەمی کیتۆ و جیمی کوردفیت",
    titleEn: "KurdFit Keto & Gym OS",
    descKu: "شیکاریی زیرەکی خۆراک لەگەڵ دکتۆر، ڕۆژوو و کامێرای وەرزش",
    descEn: "Smart meal scanning with Doctor AI, fasting, and real-time pose rep tracking",
    url: "https://instagram.com/a.b.k.9",
    tag: "FLAGSHIP",
    order: 1,
    visible: true,
  },
];

const DEFAULT_PROMO_BANNER: PromoBannerConfig = {
  active: true,
  discountType: "percent",
  discountValue: 20,
  code: "KURDFIT20",
  expiresAtIso: new Date(Date.now() + 48 * 3600_000).toISOString(),
  durationHours: 48,
  maxUses: 100,
  usedCount: 0,
  maxUsesPerUser: 1,
  labelKu: "ئۆفەری تایبەتی کردنەوەی کورد فیت",
  labelEn: "Kurd Fit Launch Offer",
};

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
    enabledMethods: ["fastpay", "fib", "zaincash"],
  },
  {
    id: "pkg_pro",
    titleKu: "پاکێجی کیتۆ پڕۆ (Pro)",
    subtitleKu: "پڕۆ و تەواوی تایبەتمەندییەکانی دکتۆر AI و وەرزش",
    tier: "pro",
    durationDays: 30,
    priceIqd: 15000,
    featuresKu: [
      "سکانەری تێکەڵاوی خواردن بێ سنوور",
      "مێژووی هەموو گفتوگۆکانی دکتۆر AI",
      "دەنگ لە باکگراوند و ڕووکاری PRO",
    ],
    discountActive: false,
    discountType: "percent",
    discountValue: 0,
    discountLabelKu: "",
    enabledMethods: ["fastpay", "fib", "zaincash", "asiahawala"],
  },
  {
    id: "pkg_vip",
    titleKu: "پاکێجی ئیڵێت VIP",
    subtitleKu: "هەموو شتێک + ٣ ڕووکاری STD/PRO/VIP + پشتگیریی خێرا",
    tier: "vip",
    durationDays: 30,
    priceIqd: 25000,
    featuresKu: [
      "هەموو تایبەتمەندییەکانی لایت و پڕۆ",
      "گۆڕینی ڕووکاری STD / PRO / VIP",
      "ئەولەویەت لە ناوەندی یارمەتیی کورد فیت",
    ],
    discountActive: true,
    discountType: "percent",
    discountValue: 20,
    discountLabelKu: "داشکاندنی تایبەت",
    enabledMethods: ["fastpay", "fib", "zaincash", "asiahawala", "bank_transfer"],
  },
];

const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  { id: "fastpay", labelKu: "FastPay", accountInfo: "0750 000 0000", instructionsKu: "پارە بنێرە و سکرینشۆتی وەسڵەکە هاوپێچ بکە.", enabled: true },
  { id: "fib", labelKu: "FIB (First Iraqi Bank)", accountInfo: "FIB-KURDFIT-01", instructionsKu: "لەڕێی FIB بیگوازەرەوە و وێنەی وەسڵەکە بار بکە.", enabled: true },
  { id: "zaincash", labelKu: "ZainCash", accountInfo: "0780 000 0000", instructionsKu: "پاش ناردن، سکرینشۆتی دڵنیابوونەوە بنێرە.", enabled: true },
  { id: "asiahawala", labelKu: "AsiaHawala", accountInfo: "0770 000 0000", instructionsKu: "لەڕێی AsiaHawala بنێرە و وەسڵەکە هاوپێچ بکە.", enabled: true },
  { id: "bank_transfer", labelKu: "گواستنەوەی بانکی", accountInfo: "IQ00-KURDFIT-BANK", instructionsKu: "پاش گواستنەوە، وێنەی وەسڵەکە دیاری بکە.", enabled: false },
];

const DEFAULT_NOTIFICATIONS: AppNotificationItem[] = [
  {
    id: "notif-welcome-v4",
    title: "بەخێربێیت بۆ وەشانی نوێی کورد فیت",
    body: "دکتۆر AI ئامادەیە، ١١٤ خواردنی کوردی بەردەستن و ناوەندی یارمەتی چالاکە.",
    kind: "public",
    targetUid: "all",
    createdAt: "2026-12-29T08:00:00.000Z",
  },
];

const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  fontScale: "normal",
  boldText: false,
  highContrast: false,
};

const FONT_SCALE_MAP = {
  normal: "100%",
  large: "115%",
  xlarge: "130%",
  xxlarge: "145%",
} as const;

interface AccountSnapshot {
  profile: UserProfile;
  meals: MealEntry[];
  dailyLogs?: DailyLogEntry[];
  activeDateKey?: string;
  waterMl: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  rewardState: DailyRewardState;
  readNotificationIds: string[];
  language: AppLanguage;
  dialect: KurdishDialect;
  accessibility: AccessibilitySettings;
}

function readAccountSnapshot(key: string): AccountSnapshot | null {
  try {
    const raw = window.localStorage.getItem(makeAccountKey(key));
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return null;
    return p as AccountSnapshot;
  } catch {
    return null;
  }
}

function writeAccountSnapshot(key: string, snapshot: AccountSnapshot): void {
  try {
    window.localStorage.setItem(makeAccountKey(key), JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

export default function App() {
  const autoStart = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get("autostart") === "1";
    } catch {
      return false;
    }
  }, []);

  const [authUser, setAuthUser] = useState<AuthUser | null>(
    autoStart
      ? {
          id: "auto-admin",
          name: "ئارام",
          email: ADMIN_EMAIL,
          role: "admin",
          provider: "guest",
          goals: ["keto"],
          rememberMe: false,
          createdAt: new Date().toISOString(),
        }
      : null
  );
  const [view, setView] = useState<"auth" | "landing" | "app">(autoStart ? "app" : "landing");
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get("tab");
      if (requested === "workout" || requested === "camera_tracker" || requested === "gym_guide") {
        return "workout";
      }
      if (requested === "goggins" || requested === "ai" || requested === "foods" || requested === "fasting_gym" || requested === "planner" || requested === "analytics" || requested === "vip") {
        return requested;
      }
    } catch {
      // ignore
    }
    return "dashboard";
  });
  const [language, setLanguage] = useState<AppLanguage>("ku");
  const [dialect, setDialect] = useState<KurdishDialect>("sorani");

  const initialAutoSnap = useMemo(() => {
    if (!autoStart) return null;
    try {
      return readAccountSnapshot(ADMIN_EMAIL);
    } catch {
      return null;
    }
  }, [autoStart]);

  const [profile, setProfile] = useState<UserProfile>(() =>
    autoStart
      ? initialAutoSnap?.profile ?? makeEmptyProfile("ئارام", ADMIN_EMAIL, "admin")
      : makeEmptyProfile("بەکارهێنەر", "", "user")
  );
  const [meals, setMeals] = useState<MealEntry[]>(() => initialAutoSnap?.meals ?? []);
  const [dailyLogs, setDailyLogs] = useState<DailyLogEntry[]>(() =>
    Array.isArray(initialAutoSnap?.dailyLogs) ? initialAutoSnap.dailyLogs : []
  );
  const [activeDateKey, setActiveDateKey] = useState<string>(
    () => initialAutoSnap?.activeDateKey || getLocalDateKey()
  );
  const [waterMl, setWaterMl] = useState(() => initialAutoSnap?.waterMl ?? 0);
  const [sleepHours] = useState(0);
  const [ketoneMmol, setKetoneMmol] = useState(() => initialAutoSnap?.ketoneMmol ?? 0);
  const [glucoseMgDl, setGlucoseMgDl] = useState(() => initialAutoSnap?.glucoseMgDl ?? 0);
  const [rewardState, setRewardState] = useState<DailyRewardState>(
    () => initialAutoSnap?.rewardState ?? DEFAULT_REWARD_STATE
  );
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(() =>
    Array.isArray(initialAutoSnap?.readNotificationIds) ? initialAutoSnap.readNotificationIds : []
  );

  const [branding, setBranding] = useState<BrandingConfig>(DEFAULT_BRANDING);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(DEFAULT_SOCIALS);
  const [projects, setProjects] = useState<ProjectLinkItem[]>(DEFAULT_PROJECTS);
  const [promoBanner, setPromoBanner] = useState<PromoBannerConfig>(DEFAULT_PROMO_BANNER);
  const [notifications, setNotifications] = useState<AppNotificationItem[]>(DEFAULT_NOTIFICATIONS);
  const [packages, setPackages] = useState<MembershipPackageConfig[]>(DEFAULT_PACKAGES);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(DEFAULT_PAYMENT_METHODS);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequestRecord[]>([]);
  const [helpTickets, setHelpTickets] = useState<HelpTicket[]>([]);
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(DEFAULT_ACCESSIBILITY);

  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [adminPinUnlocked, setAdminPinUnlocked] = useState(false);
  const [adminPinOpen, setAdminPinOpen] = useState(false);
  const [celebration, setCelebration] = useState<{
    open: boolean;
    plan: CelebrationPlanId;
    durationLabel?: string;
  }>(() => {
    try {
      const p = new URLSearchParams(window.location.search).get("celebrate");
      if (p === "lite" || p === "pro" || p === "vip" || p === "goggins") {
        return { open: true, plan: p, durationLabel: "30 DAYS" };
      }
    } catch {
      // ignore
    }
    return { open: false, plan: "pro" };
  });
  const [toast, setToast] = useState<string | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const skipNextProfileSyncRef = useRef(true);
  const snapshotHydratedRef = useRef(autoStart);

  const activeAccountKey = authUser
    ? authUser.email && authUser.email !== "guest@kurdfit.app"
      ? authUser.email
      : authUser.id
    : null;

  const isAdmin = profile.role === "admin" || isAdminEmail(profile.email);
  const isBanned = Boolean(authUser && !isAdmin && isFutureIso(profile.bannedUntilIso));

  // Hydrate global settings
  useEffect(() => {
    try {
      const savedGlobal = window.localStorage.getItem(GLOBAL_STORAGE_KEY);
      if (savedGlobal) {
        const g = JSON.parse(savedGlobal);
        if (g.language === "ku" || g.language === "en" || g.language === "ar") setLanguage(g.language);
        if (g.dialect === "sorani" || g.dialect === "badini") setDialect(g.dialect);
        if (g.accessibility) setAccessibility(g.accessibility);
        if (g.branding) setBranding(g.branding);
        if (Array.isArray(g.socialLinks) && g.socialLinks.length > 0) setSocialLinks(g.socialLinks);
        if (Array.isArray(g.projects) && g.projects.length > 0) setProjects(g.projects);
        if (g.promoBanner) setPromoBanner(g.promoBanner);
        if (Array.isArray(g.notifications) && g.notifications.length > 0) setNotifications(g.notifications);
        if (Array.isArray(g.packages) && g.packages.length > 0) setPackages(g.packages);
        if (Array.isArray(g.paymentMethods) && g.paymentMethods.length > 0) setPaymentMethods(g.paymentMethods);
        if (Array.isArray(g.paymentRequests)) setPaymentRequests(g.paymentRequests);
        if (Array.isArray(g.helpTickets)) setHelpTickets(g.helpTickets);
      }

      if (!autoStart) {
        const savedSession = window.localStorage.getItem(SESSION_KEY);
        if (savedSession) {
          const sUser = JSON.parse(savedSession) as AuthUser;
          if (sUser?.rememberMe && sUser.email) {
            const snap = readAccountSnapshot(sUser.email);
            setAuthUser(sUser);
            if (snap) {
              setProfile(snap.profile);
              setMeals(snap.meals || []);
              setDailyLogs(Array.isArray(snap.dailyLogs) ? snap.dailyLogs : []);
              setActiveDateKey(snap.activeDateKey || getLocalDateKey());
              setWaterMl(snap.waterMl || 0);
              setKetoneMmol(snap.ketoneMmol || 0);
              setGlucoseMgDl(snap.glucoseMgDl || 0);
              setRewardState(snap.rewardState || DEFAULT_REWARD_STATE);
              setReadNotificationIds(Array.isArray(snap.readNotificationIds) ? snap.readNotificationIds : []);
              if (snap.language) setLanguage(snap.language);
              if (snap.dialect) setDialect(snap.dialect);
              if (snap.accessibility) setAccessibility(snap.accessibility);
            }
            setView("app");
          }
        }
      }
      snapshotHydratedRef.current = true;
    } catch {
      snapshotHydratedRef.current = true;
      // Ignore storage errors
    }

    void testConnection();
    void apiFetch("/api/security/admin-pin/status", { method: "GET", maxRetries: 0, dedupe: false })
      .then((r) => r.json())
      .then((d) => {
        if (d?.unlocked) setAdminPinUnlocked(true);
      })
      .catch(() => {});
    void (async () => {
      const [links, prjs, promo, notifs] = await Promise.all([
        loadPublicSocialLinks(),
        loadPublicProjects(),
        loadPublicPromoConfig(),
        loadRecentNotifications(),
      ]);
      if (links.length > 0) setSocialLinks(links);
      if (prjs.length > 0) setProjects(prjs);
      if (promo) setPromoBanner(promo);
      if (notifs.length > 0) {
        setNotifications((prev) => {
          const byId = new Map<string, AppNotificationItem>();
          [...notifs, ...prev].forEach((n) => {
            if (!byId.has(n.id)) byId.set(n.id, n);
          });
          return Array.from(byId.values()).sort(
            (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
          );
        });
      }
    })();
  }, [autoStart]);

  // Persist global config changes
  useEffect(() => {
    try {
      window.localStorage.setItem(
        GLOBAL_STORAGE_KEY,
        JSON.stringify({
          language,
          dialect,
          accessibility,
          branding,
          socialLinks,
          projects,
          promoBanner,
          notifications,
          packages,
          paymentMethods,
          paymentRequests,
          helpTickets,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    language,
    dialect,
    accessibility,
    branding,
    socialLinks,
    projects,
    promoBanner,
    notifications,
    packages,
    paymentMethods,
    paymentRequests,
    helpTickets,
  ]);

  // Persist per-account snapshot (guarded so initial unhydrated mount never overwrites saved data)
  useEffect(() => {
    if (!activeAccountKey || !snapshotHydratedRef.current) return;
    writeAccountSnapshot(activeAccountKey, {
      profile,
      meals,
      dailyLogs,
      activeDateKey,
      waterMl,
      ketoneMmol,
      glucoseMgDl,
      rewardState,
      readNotificationIds,
      language,
      dialect,
      accessibility,
    });
  }, [
    activeAccountKey,
    profile,
    meals,
    dailyLogs,
    activeDateKey,
    waterMl,
    ketoneMmol,
    glucoseMgDl,
    rewardState,
    readNotificationIds,
    language,
    dialect,
    accessibility,
  ]);

  // Subscribe to real Firebase Auth state
  useEffect(() => {
    let active = true;
    let retryTimer: number | null = null;
    let onlineHandler: (() => void) | null = null;

    const clearPendingRetry = () => {
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
      if (onlineHandler) {
        window.removeEventListener("online", onlineHandler);
        onlineHandler = null;
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      clearPendingRetry();
      if (!fbUser) {
        setFirebaseUid(null);
        setCloudReady(false);
        return;
      }
      setFirebaseUid(fbUser.uid);
      const email = (fbUser.email || "").trim().toLowerCase();
      const role: "admin" | "user" =
        isAdminEmail(email) && fbUser.emailVerified ? "admin" : "user";
      const mappedAuth: AuthUser = {
        id: fbUser.uid,
        name: fbUser.displayName || email.split("@")[0] || "ئەندام",
        email,
        role,
        provider: "google",
        goals: ["keto"],
        rememberMe: true,
        createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
      };
      setAuthUser(mappedAuth);
      setView("app");

      const localSnap = readAccountSnapshot(email);
      const zeroProfile = makeEmptyProfile(mappedAuth.name, mappedAuth.email, mappedAuth.role);

      const applyLocalFallback = () => {
        const todayKey = getLocalDateKey();
        if (localSnap) {
          const prevKey = localSnap.activeDateKey || todayKey;
          const prevLogs = Array.isArray(localSnap.dailyLogs) ? localSnap.dailyLogs : [];
          if (shouldRolloverDay(prevKey, todayKey)) {
            const archived = computeDailyLogEntry({
              dateKey: prevKey,
              meals: localSnap.meals || [],
              profile: localSnap.profile,
              waterMl: localSnap.waterMl || 0,
              ketoneMmol: localSnap.ketoneMmol || 0,
              glucoseMgDl: localSnap.glucoseMgDl || 0,
            });
            const nextLogs = hasDayActivity(archived)
              ? mergeDailyLogs(prevLogs, [archived])
              : prevLogs;
            setProfile({
              ...localSnap.profile,
              streakDays: hasDayActivity(archived)
                ? (localSnap.profile.streakDays || 0) + 1
                : localSnap.profile.streakDays,
            });
            setMeals([]);
            setWaterMl(0);
            setKetoneMmol(0);
            setGlucoseMgDl(0);
            setDailyLogs(nextLogs);
            setActiveDateKey(todayKey);
          } else {
            setProfile(localSnap.profile);
            setMeals(localSnap.meals || []);
            setDailyLogs(prevLogs);
            setActiveDateKey(prevKey);
            setWaterMl(localSnap.waterMl || 0);
            setKetoneMmol(localSnap.ketoneMmol || 0);
            setGlucoseMgDl(localSnap.glucoseMgDl || 0);
          }
          setRewardState(localSnap.rewardState || DEFAULT_REWARD_STATE);
          setReadNotificationIds(localSnap.readNotificationIds || []);
        } else {
          setProfile(zeroProfile);
          setMeals([]);
          setDailyLogs([]);
          setActiveDateKey(todayKey);
          setWaterMl(0);
          setKetoneMmol(0);
          setGlucoseMgDl(0);
          setRewardState(DEFAULT_REWARD_STATE);
          setReadNotificationIds([]);
        }
        setCloudReady(false);
      };

      const hydrateWorkspace = async (retryCount: number) => {
        if (!active) return;
        try {
          skipNextProfileSyncRef.current = true;
          const hydrated = await ensureUserWorkspace(
            fbUser.uid,
            fbUser.emailVerified,
            localSnap?.profile
              ? { ...zeroProfile, ...localSnap.profile, email: mappedAuth.email, role: mappedAuth.role }
              : zeroProfile,
            {
              waterMl: localSnap?.waterMl ?? 0,
              ketoneMmol: localSnap?.ketoneMmol ?? 0,
              glucoseMgDl: localSnap?.glucoseMgDl ?? 0,
              language: localSnap?.language ?? "ku",
              dialect: localSnap?.dialect ?? "sorani",
              accessibility: localSnap?.accessibility ?? DEFAULT_ACCESSIBILITY,
              readNotificationIds: localSnap?.readNotificationIds ?? [],
              activeDateKey: localSnap?.activeDateKey || getLocalDateKey(),
            }
          );
          if (!active) return;
          const permOnboarded = hasPermanentOnboarding(email) || Boolean(hydrated.profile.onboardingComplete) || Boolean(localSnap?.profile?.onboardingComplete);
          if (permOnboarded) markPermanentOnboarding(email);
          const todayKey = getLocalDateKey();
          const storedDateKey = hydrated.activeDateKey || hydrated.profile.activeDateKey || localSnap?.activeDateKey || todayKey;
          let nextLogs = mergeDailyLogs(localSnap?.dailyLogs ?? [], hydrated.dailyLogs ?? []);
          let nextMeals = hydrated.meals;
          let nextWaterMl = hydrated.waterMl;
          let nextKetoneMmol = hydrated.ketoneMmol;
          let nextGlucoseMgDl = hydrated.glucoseMgDl;
          let nextStreak = hydrated.profile.streakDays || 0;

          if (shouldRolloverDay(storedDateKey, todayKey)) {
            const archived = computeDailyLogEntry({
              dateKey: storedDateKey,
              meals: hydrated.meals,
              profile: hydrated.profile,
              waterMl: hydrated.waterMl,
              ketoneMmol: hydrated.ketoneMmol,
              glucoseMgDl: hydrated.glucoseMgDl,
            });
            if (hasDayActivity(archived)) {
              nextLogs = mergeDailyLogs(nextLogs, [archived]);
              nextStreak += 1;
              void saveDailyLogDoc(fbUser.uid, archived).catch((e) =>
                console.warn("Archive daily log failed:", e)
              );
            }
            if (hydrated.meals.length > 0) {
              void clearMealsDocs(fbUser.uid, hydrated.meals.map((m) => m.id)).catch((e) =>
                console.warn("Clear rolled-over meals failed:", e)
              );
            }
            nextMeals = [];
            nextWaterMl = 0;
            nextKetoneMmol = 0;
            nextGlucoseMgDl = 0;
          }

          setProfile({
            ...hydrated.profile,
            onboardingComplete: permOnboarded,
            streakDays: nextStreak,
            activeDateKey: todayKey,
          });
          setMeals(nextMeals);
          setDailyLogs(nextLogs);
          setActiveDateKey(todayKey);
          const permRewardLock = readPermanentRewardLock(email);
          const mergedRewardLast =
            permRewardLock && (!hydrated.rewardState?.lastPlayedAt || Date.parse(permRewardLock) > Date.parse(hydrated.rewardState.lastPlayedAt))
              ? permRewardLock
              : hydrated.rewardState?.lastPlayedAt || null;
          if (mergedRewardLast) writePermanentRewardLock(email, mergedRewardLast);
          setRewardState({ ...hydrated.rewardState, lastPlayedAt: mergedRewardLast });
          setWaterMl(nextWaterMl);
          setKetoneMmol(nextKetoneMmol);
          setGlucoseMgDl(nextGlucoseMgDl);
          setLanguage(hydrated.language);
          setDialect(hydrated.dialect);
          setAccessibility(hydrated.accessibility);
          setReadNotificationIds(
            Array.from(
              new Set([...(localSnap?.readNotificationIds ?? []), ...(hydrated.readNotificationIds ?? [])])
            )
          );
          setCloudReady(true);
        } catch (err) {
          if (!active) return;
          if (isFirestoreOfflineError(err)) {
            console.warn(
              "[KurdFit] Cloud Firestore temporarily unreachable; using local snapshot and will retry sync automatically."
            );
            applyLocalFallback();
            if (retryCount < 3) {
              clearPendingRetry();
              onlineHandler = () => {
                clearPendingRetry();
                void hydrateWorkspace(retryCount + 1);
              };
              window.addEventListener("online", onlineHandler, { once: true });
              retryTimer = window.setTimeout(() => {
                clearPendingRetry();
                void hydrateWorkspace(retryCount + 1);
              }, 15_000);
            }
            return;
          }
          console.error("Failed to hydrate Firestore workspace:", err);
          applyLocalFallback();
        }
      };

      void hydrateWorkspace(0);
    });
    return () => {
      active = false;
      clearPendingRetry();
      unsubscribe();
    };
  }, []);

  // Debounced cloud sync
  useEffect(() => {
    if (!firebaseUid || !cloudReady || !auth.currentUser) return;
    if (skipNextProfileSyncRef.current) {
      skipNextProfileSyncRef.current = false;
      return;
    }
    const totalsNow = sumMeals(meals);
    const timer = window.setTimeout(() => {
      void updateProfileDoc(
        firebaseUid,
        profile,
        {
          waterMl,
          ketoneMmol,
          glucoseMgDl,
          language,
          dialect,
          accessibility,
          readNotificationIds,
          activeDateKey,
          isOnline: true,
          lastSeenIso: new Date().toISOString(),
          deviceLabel: detectDeviceLabel(),
          todayCalories: totalsNow.calories,
          todayNetCarbsG: totalsNow.netCarbsG,
        },
        Boolean(auth.currentUser?.emailVerified)
      ).catch((e) => console.error("Profile sync failed:", e));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [
    firebaseUid,
    cloudReady,
    profile,
    meals,
    waterMl,
    ketoneMmol,
    glucoseMgDl,
    language,
    dialect,
    accessibility,
    readNotificationIds,
    activeDateKey,
  ]);

  // Apply RTL/LTR (Ku + Ar = RTL, En = LTR) and accessibility classes to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.dir = language === "ku" || language === "ar" ? "rtl" : "ltr";
    html.lang = language === "ku" ? "ckb" : language === "ar" ? "ar" : "en";
    html.style.fontSize = FONT_SCALE_MAP[accessibility.fontScale];
    html.classList.toggle("kf-bold-text", accessibility.boldText);
    html.classList.toggle("kf-high-contrast", accessibility.highContrast);
  }, [language, accessibility]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2900);
  };

  const totals = useMemo(() => sumMeals(meals), [meals]);

  // Live 24h midnight rollover check (runs every 60s when app stays open past midnight)
  const rolloverSnapshotRef = useRef({
    activeDateKey,
    meals,
    profile,
    waterMl,
    ketoneMmol,
    glucoseMgDl,
    firebaseUid,
    cloudReady,
    language,
  });
  rolloverSnapshotRef.current = {
    activeDateKey,
    meals,
    profile,
    waterMl,
    ketoneMmol,
    glucoseMgDl,
    firebaseUid,
    cloudReady,
    language,
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      const snap = rolloverSnapshotRef.current;
      const todayKey = getLocalDateKey();
      if (!shouldRolloverDay(snap.activeDateKey, todayKey)) return;
      const archived = computeDailyLogEntry({
        dateKey: snap.activeDateKey,
        meals: snap.meals,
        profile: snap.profile,
        waterMl: snap.waterMl,
        ketoneMmol: snap.ketoneMmol,
        glucoseMgDl: snap.glucoseMgDl,
      });
      if (hasDayActivity(archived)) {
        setDailyLogs((prev) => mergeDailyLogs(prev, [archived]));
        setProfile((p) => ({ ...p, streakDays: (p.streakDays || 0) + 1, activeDateKey: todayKey }));
        if (snap.firebaseUid && snap.cloudReady) {
          void saveDailyLogDoc(snap.firebaseUid, archived).catch((e) =>
            console.warn("Midnight archive failed:", e)
          );
        }
      } else {
        setProfile((p) => ({ ...p, activeDateKey: todayKey }));
      }
      if (snap.firebaseUid && snap.cloudReady && snap.meals.length > 0) {
        void clearMealsDocs(snap.firebaseUid, snap.meals.map((m) => m.id)).catch((e) =>
          console.warn("Midnight clear meals failed:", e)
        );
      }
      setMeals([]);
      setWaterMl(0);
      setKetoneMmol(0);
      setGlucoseMgDl(0);
      setActiveDateKey(todayKey);
      showToast(
        snap.language === "ku"
          ? "ڕۆژی نوێ دەستی پێکرد — داتاکانی دوێنێ لە خشتەی مێژوودا پاشەکەوت کران"
          : "New day started — yesterday's totals were archived to history"
      );
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Multi-device real-time online presence heartbeat (visible to Admin)
  const liveTotalsRef = useRef({ calories: 0, netCarbsG: 0, waterMl: 0, activeDateKey: "" });
  liveTotalsRef.current = {
    calories: totals.calories,
    netCarbsG: totals.netCarbsG,
    waterMl,
    activeDateKey,
  };

  useEffect(() => {
    if (!firebaseUid || !cloudReady) return;
    const ping = (isOnline: boolean) => {
      const t = liveTotalsRef.current;
      void sendPresenceHeartbeat(firebaseUid, {
        isOnline,
        todayCalories: t.calories,
        todayNetCarbsG: t.netCarbsG,
        waterMl: t.waterMl,
        activeDateKey: t.activeDateKey,
      });
    };
    ping(true);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        ping(true);
      }
    }, 60_000);
    const onVisibility = () => {
      ping(document.visibilityState === "visible");
    };
    const onPageHide = () => {
      ping(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [firebaseUid, cloudReady]);

  const visibleNotifications = useMemo(
    () => notifications.filter((n) => n.targetUid !== "admin" || isAdmin),
    [notifications, isAdmin]
  );

  const unreadNotificationsCount = useMemo(() => {
    const readSet = new Set(readNotificationIds);
    return visibleNotifications.filter((n) => !readSet.has(n.id)).length;
  }, [visibleNotifications, readNotificationIds]);

  const pushAdminAlert = (title: string, body: string) => {
    const alertItem: AppNotificationItem = {
      id: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      body,
      kind: "admin_alert",
      targetUid: "admin",
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [alertItem, ...prev]);
  };

  const handleMarkNotificationRead = (id: string) => {
    setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleMarkAllNotificationsRead = () => {
    setReadNotificationIds((prev) =>
      Array.from(new Set([...prev, ...visibleNotifications.map((n) => n.id)]))
    );
    showToast(
      language === "ar"
        ? "تم تعليم جميع الإشعارات كمقروءة"
        : language === "ku"
          ? "هەموو ئاگادارکردنەوەکان وەک خوێندراو تۆمار کران"
          : "All notifications marked as read"
    );
  };

  const handleLogMeal = (meal: Omit<MealEntry, "id" | "timestamp">) => {
    const entry: MealEntry = {
      ...meal,
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMeals((prev) => [entry, ...prev]);
    setProfile((prev) => ({ ...prev, xp: prev.xp + 25 }));
    if (firebaseUid && cloudReady) {
      void addMealDoc(firebaseUid, entry).catch((e) => {
        console.error("Meal write failed:", e);
        showToast(
          language === "ar"
            ? "تم حفظ الوجبة محلياً — فشل المزامنة السحابية"
            : language === "ku"
              ? "خواردنەکە لەسەر مۆبایلەکەت سەیڤ کرا — پەیوەندیی سێرڤەر سەرکەوتوو نەبوو"
              : "Saved locally — cloud sync failed for this meal"
        );
      });
    }
    showToast(language === "ku" ? `${meal.nameKu} زیاد کرا (+25 XP)` : `Logged ${meal.nameEn} (+25 XP)`);
  };

  const handleLogFood = (food: FoodItem, slot: MealEntry["slot"] = "lunch") => {
    handleLogMeal({
      nameKu: dialect === "badini" ? food.nameBadini : food.nameSorani,
      nameEn: food.nameEn,
      slot,
      calories: food.calories,
      proteinG: food.proteinG,
      fatG: food.fatG,
      netCarbsG: food.netCarbsG,
      isKeto: food.isKeto,
    });
  };

  const handleAddWater = (ml = 250) => {
    setWaterMl((prev) => prev + ml);
    setProfile((prev) => ({ ...prev, xp: prev.xp + 10 }));
    showToast(language === "ku" ? `+${ml} مل ئاو زیاد کرا` : `+${ml}ml water logged`);
  };

  const handleChangeTier = (nextTier: TierMode) => {
    if (!(profile.isPro || isAdmin)) {
      showToast(
        language === "ku"
          ? "گۆڕینی دیزاین تەنها بۆ ئەندامانی پڕۆ و ئیڵێت بەردەستە."
          : "Theme switching is available for Pro & Elite members only."
      );
      return;
    }
    setProfile((prev) => ({ ...prev, tier: nextTier, isPro: nextTier !== "standard" }));
    showToast(
      language === "ku"
        ? `دیزاینی ${nextTier.toUpperCase()} چالاک کرا`
        : `Switched to ${nextTier.toUpperCase()} UI theme`
    );
  };

  const handleResetAllRecords = () => {
    const mealIdsToClear = meals.map((m) => m.id);
    setMeals([]);
    setWaterMl(0);
    setKetoneMmol(0);
    setGlucoseMgDl(0);
    if (firebaseUid && cloudReady && mealIdsToClear.length > 0) {
      void clearMealsDocs(firebaseUid, mealIdsToClear).catch((e) => {
        console.error("Clear meals on reset failed:", e);
        showToast(
          language === "ar"
            ? "فشل حذف الوجبات من السحابة"
            : language === "ku"
              ? "سڕینەوەی خواردنەکان لە سێرڤەر سەرکەوتوو نەبوو"
              : "Failed to clear meals from cloud"
        );
      });
    }
    // NEVER reset rewardState cooldown lock OR onboardingComplete!
    const lockedAt = readPermanentRewardLock(activeAccountKey) || rewardState.lastPlayedAt;
    if (lockedAt) {
      setRewardState((prev) => ({ ...prev, lastPlayedAt: lockedAt }));
    }
    setProfile((prev) => ({
      ...prev,
      xp: 0,
      streakDays: 0,
      onboardingComplete: prev.onboardingComplete || hasPermanentOnboarding(activeAccountKey),
    }));
    setProfileOpen(false);
    showToast(
      language === "ar"
        ? "تم تصفير جميع السجلات بنجاح"
        : language === "ku"
          ? "هەموو تۆمارەکانت سفر کرانەوە"
          : "All records reset to zero"
    );
  };

  const triggerCelebration = (plan: CelebrationPlanId, durationLabel?: string) => {
    setCelebration({ open: true, plan, durationLabel });
  };

  const handleClaimLiteTrial = () => {
    if (profile.liteTrialUsed) return;
    const until = new Date(Date.now() + 7 * 86_400_000).toISOString();
    setProfile((prev) => ({
      ...prev,
      liteTrialUsed: true,
      liteTrialUntilIso: until,
      isPro: true,
      tier: prev.tier === "standard" ? "pro" : prev.tier,
    }));
    triggerCelebration(
      "lite",
      language === "ku" ? "٧ ڕۆژ بێبەرامبەر" : language === "ar" ? "7 أيام مجاناً" : "7-DAY FREE TRIAL"
    );
    showToast(
      language === "ar"
        ? "تم تفعيل تجربة لايت المجانية لمدة 7 أيام"
        : language === "ku"
          ? "٧ ڕۆژ تاقیکردنەوەی بێبەرامبەری لایت چالاک کرا"
          : "7-day Lite trial activated!"
    );
  };

  const handleClaimGogginsTrial = () => {
    if (profile.gogginsTrialUsed) return;
    const until = new Date(Date.now() + 7 * 86_400_000).toISOString();
    setProfile((prev) => ({
      ...prev,
      gogginsTrialUsed: true,
      gogginsTrialUntilIso: until,
    }));
    triggerCelebration(
      "goggins",
      language === "ku" ? "٧ ڕۆژ بێبەرامبەر" : language === "ar" ? "7 أيام مجاناً" : "7-DAY FREE TRIAL"
    );
    showToast(
      language === "ar"
        ? "تم تفعيل تجربة غوغينز المجانية لمدة 7 أيام — لا أعذار!"
        : language === "ku"
          ? "٧ ڕۆژ تاقیکردنەوەی بێبەرامبەری گۆگێنس چالاک کرا — هیچ بەهانەیەک نییە!"
          : "7-day Goggins OS free trial activated — STAY HARD!"
    );
  };

  const handleSubmitPaymentRequest = (
    req: Omit<PaymentRequestRecord, "id" | "status" | "createdAt">
  ) => {
    const newReq: PaymentRequestRecord = {
      ...req,
      id: `pay-${Date.now()}`,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    setPaymentRequests((prev) => [newReq, ...prev]);
    pushAdminAlert(
      "وەسڵێکی نوێی پارەدان هات",
      `${req.userName} داواکاریی ${req.packageTitleKu} (${req.amountFinalIqd} IQD) بە سکرینشۆتەوە نارد.`
    );
    showToast(
      language === "ar"
        ? "تم إرسال إيصال الدفع لمراجعة الإدارة"
        : language === "ku"
          ? "وەسڵەکەت نێردرا بۆ پشکنینی ئەدمین"
          : "Payment receipt submitted for Admin review"
    );
  };

  const handleDecisionPaymentRequest = (
    reqId: string,
    decision: "approved" | "rejected",
    banDurationDays?: number | "permanent" | null
  ) => {
    const target = paymentRequests.find((r) => r.id === reqId);
    setPaymentRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: decision } : r))
    );
    if (!target) return;

    if (decision === "approved") {
      const pkg = packages.find((p) => p.id === target.packageId);
      if (target.userEmail === profile.email) {
        const nextPlan: CelebrationPlanId =
          pkg?.tier === "vip" ? "vip" : pkg?.tier === "lite" ? "lite" : "pro";
        setProfile((prev) => ({
          ...prev,
          isPro: true,
          tier: pkg?.tier === "vip" ? "vip" : "pro",
        }));
        triggerCelebration(
          nextPlan,
          `${target.durationDays} ${language === "ku" ? "ڕۆژ" : language === "ar" ? "يوم" : "DAYS"}`
        );
      }
      showToast(language === "ku" ? "داواکارییەکە پەسەند کرا و پاکێج چالاک کرا" : "Payment approved");
    } else {
      if (banDurationDays) {
        const banIso =
          banDurationDays === "permanent"
            ? new Date("2099-12-31T23:59:59.000Z").toISOString()
            : new Date(Date.now() + banDurationDays * 86_400_000).toISOString();
        if (target.userEmail === profile.email && !isAdmin) {
          setProfile((prev) => ({
            ...prev,
            bannedUntilIso: banIso,
            banReason: "وەسڵی نادروست / Invalid receipt proof",
          }));
        }
      }
      showToast(language === "ku" ? "داواکارییەکە ڕەتکرایەوە" : "Payment rejected");
    }
  };

  const handleCreateTicket = (ticket: HelpTicket, escalateToAdmin: boolean) => {
    setHelpTickets((prev) => [ticket, ...prev]);
    if (escalateToAdmin) {
      pushAdminAlert(
        `بلیتی بەپەلە: ${ticket.subject}`,
        `${ticket.userName} داوای یارمەتیی ئەدمینی کرد لە بەشی ${ticket.category}.`
      );
      showToast(
        language === "ku"
          ? "بلیتەکەت بۆ ئەدمین بەرزکرایەوە"
          : "Ticket escalated to Admin"
      );
    } else {
      showToast(
        language === "ku"
          ? "دکتۆر AI وەڵامی پرسیارەکەتی دایەوە"
          : "Doctor answered your question"
      );
    }
  };

  const handleAdminReplyTicket = (ticketId: string, replyText: string) => {
    if (!isAdmin) return;
    const nowIso = new Date().toISOString();
    setHelpTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: "pending_admin",
              updatedAt: nowIso,
              messages: [
                ...t.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: "admin",
                  text: replyText,
                  timestamp: nowIso,
                },
              ],
            }
          : t
      )
    );
    showToast(language === "ku" ? "وەڵامی ئەدمین نێردرا" : "Admin reply sent");
  };

  const handleAdminCloseTicket = (ticketId: string) => {
    if (!isAdmin) return;
    setHelpTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status: "closed_by_admin", updatedAt: new Date().toISOString() }
          : t
      )
    );
    showToast(language === "ku" ? "بلیتەکە لەلایەن ئەدمینەوە داخرا" : "Ticket closed by Admin");
  };

  const handleApplyAiAction = (action: AiActionProposal) => {
    const p = action.payload;
    if (action.type === "log_meal" && p) {
      handleLogMeal({
        nameKu: p.name || action.label,
        nameEn: p.nameEn || p.name || action.label,
        slot: p.slot || "lunch",
        calories: Number(p.calories) || 350,
        proteinG: Number(p.proteinG) || 28,
        fatG: Number(p.fatG) || 24,
        netCarbsG: Number(p.netCarbsG) || 3,
        isKeto: (Number(p.netCarbsG) || 3) <= 10,
      });
    } else if (action.type === "update_daily_log" && p?.addWaterMl) {
      handleAddWater(Number(p.addWaterMl));
    } else if (action.type === "update_profile" && p) {
      setProfile((prev) => ({
        ...prev,
        ...(p.userName ? { name: p.userName } : {}),
        ...(typeof p.dailyCalorieGoal === "number" ? { dailyCalorieGoal: p.dailyCalorieGoal } : {}),
        ...(typeof p.dailyProteinGoalG === "number" ? { dailyProteinGoalG: p.dailyProteinGoalG } : {}),
        ...(typeof p.dailyFatGoalG === "number" ? { dailyFatGoalG: p.dailyFatGoalG } : {}),
        ...(typeof p.dailyNetCarbLimitG === "number" ? { dailyNetCarbLimitG: p.dailyNetCarbLimitG } : {}),
        ...(typeof p.dailyWaterGoalMl === "number" ? { dailyWaterGoalMl: p.dailyWaterGoalMl } : {}),
        ...(typeof p.weightKg === "number" ? { weightKg: p.weightKg } : {}),
        ...(typeof p.targetWeightKg === "number" ? { targetWeightKg: p.targetWeightKg } : {}),
        ...(typeof p.ramadanMode === "boolean" ? { ramadanMode: p.ramadanMode } : {}),
        ...(typeof p.isPro === "boolean" ? { isPro: p.isPro } : {}),
      }));
      showToast(language === "ku" ? "ڕێکخستنی پڕۆفایل نوێکرایەوە" : "Profile settings updated");
    } else if (action.type === "set_dialect" && (p?.dialect === "sorani" || p?.dialect === "badini")) {
      setDialect(p.dialect);
      showToast(language === "ku" ? "زاراوە گۆڕدرا" : "Dialect updated");
    } else if (action.type === "set_language" && (p?.language === "ku" || p?.language === "en" || p?.language === "ar")) {
      setLanguage(p.language);
    } else if (action.type === "set_accessibility" && p) {
      setAccessibility((prev) => ({
        fontScale: p.fontScale || prev.fontScale,
        boldText: typeof p.boldText === "boolean" ? p.boldText : prev.boldText,
        highContrast: typeof p.highContrast === "boolean" ? p.highContrast : prev.highContrast,
      }));
      showToast(language === "ku" ? "ڕێکخستنی خوێندنەوە نوێکرایەوە" : "Accessibility updated");
    } else if (action.type === "set_tier_preview" && p?.tier) {
      handleChangeTier(p.tier);
    } else if (action.type === "toggle_ramadan") {
      setProfile((prev) => ({
        ...prev,
        ramadanMode: typeof p?.ramadanMode === "boolean" ? p.ramadanMode : !prev.ramadanMode,
      }));
      showToast(language === "ku" ? "دۆخی ڕەمەزان گۆڕدرا" : "Ramadan mode updated");
    } else if (action.type === "open_accessibility") {
      setAccessOpen(true);
    } else if (action.type === "open_profile") {
      setProfileOpen(true);
    } else if (action.type === "open_daily_reward") {
      setRewardOpen(true);
    } else if (action.type === "open_admin") {
      handleSelectWorkspaceTab("admin");
    } else if (action.type === "navigate_tab" && p?.tab) {
      handleSelectWorkspaceTab(p.tab as NavTab);
    } else {
      showToast(language === "ku" ? "فەرمانەکە پەسەند کرا" : "Action approved");
    }
  };

  const handleAuthenticate = (user: AuthUser, isNewAccount: boolean) => {
    const key = user.email && user.email !== "guest@kurdfit.app" ? user.email : user.id;
    const existing = isNewAccount ? null : readAccountSnapshot(key);

    setAuthUser(user);
    if (user.rememberMe) {
      try {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      } catch {
        // Ignore storage errors
      }
    }

    const alreadyOnboarded = hasPermanentOnboarding(key) || Boolean(existing?.profile?.onboardingComplete);
    const permRewardLock = readPermanentRewardLock(key);

    if (existing) {
      setProfile({
        ...existing.profile,
        email: user.email,
        role: user.role,
        onboardingComplete: alreadyOnboarded,
      });
      setMeals(existing.meals || []);
      setWaterMl(existing.waterMl || 0);
      setKetoneMmol(existing.ketoneMmol || 0);
      setGlucoseMgDl(existing.glucoseMgDl || 0);
      const baseReward = existing.rewardState || DEFAULT_REWARD_STATE;
      const mergedLast =
        permRewardLock && (!baseReward.lastPlayedAt || Date.parse(permRewardLock) > Date.parse(baseReward.lastPlayedAt))
          ? permRewardLock
          : baseReward.lastPlayedAt;
      setRewardState({ ...baseReward, lastPlayedAt: mergedLast });
      setReadNotificationIds(Array.isArray(existing.readNotificationIds) ? existing.readNotificationIds : []);
      if (existing.language) setLanguage(existing.language);
      if (existing.dialect) setDialect(existing.dialect);
      if (existing.accessibility) setAccessibility(existing.accessibility);
    } else {
      setProfile({
        ...makeEmptyProfile(user.name || "بەکارهێنەر", user.email, user.role),
        onboardingComplete: alreadyOnboarded,
      });
      setMeals([]);
      setWaterMl(0);
      setKetoneMmol(0);
      setGlucoseMgDl(0);
      setRewardState({ ...DEFAULT_REWARD_STATE, lastPlayedAt: permRewardLock });
      setReadNotificationIds([]);
    }

    setView("app");
    setActiveTab("dashboard");
    // Prompt Admin Step-Up PIN Gate immediately when an admin account signs in
    if (user.role === "admin" || isAdminEmail(user.email)) {
      if (!adminPinUnlocked) {
        setAdminPinOpen(true);
      }
    }
    // Strictly show 10-question onboarding ONCE on brand-new account first login ONLY
    if (isNewAccount && !alreadyOnboarded) {
      setOnboardingOpen(true);
    }
    showToast(language === "ku" ? `بەخێربێیت ${user.name}` : `Welcome, ${user.name}`);
  };

  const handleSelectWorkspaceTab = (tab: NavTab) => {
    if (tab === "admin") {
      if (!isAdmin) return;
      if (!adminPinUnlocked) {
        setAdminPinOpen(true);
        return;
      }
    }
    setActiveTab(tab);
  };

  const handleLockAdminPin = () => {
    void apiFetch("/api/security/admin-pin/lock", { method: "POST", maxRetries: 0 }).catch(() => {});
    setAdminStepupToken(null);
    setAdminPinUnlocked(false);
    if (activeTab === "admin") setActiveTab("dashboard");
    showToast(language === "ku" ? "دەرگای ئادمین قوفڵ کرایەوە" : "Admin gate locked");
  };

  const handleEnterApp = (tab: NavTab = "dashboard") => {
    if (!authUser) {
      setView("auth");
      return;
    }
    setActiveTab(tab);
    setView("app");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogout = () => {
    if (firebaseUid && cloudReady) {
      void sendPresenceHeartbeat(firebaseUid, { isOnline: false });
    }
    if (activeAccountKey) {
      writeAccountSnapshot(activeAccountKey, {
        profile,
        meals,
        dailyLogs,
        activeDateKey,
        waterMl,
        ketoneMmol,
        glucoseMgDl,
        rewardState,
        readNotificationIds,
        language,
        dialect,
        accessibility,
      });
    }
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
    if (auth.currentUser) {
      void signOut(auth).catch((e) => console.error("Sign out error:", e));
    }
    setAdminStepupToken(null);
    setAdminPinUnlocked(false);
    setAdminPinOpen(false);
    setFirebaseUid(null);
    setCloudReady(false);
    setAuthUser(null);
    setProfile(makeEmptyProfile("بەکارهێنەر", "", "user"));
    setMeals([]);
    setDailyLogs([]);
    setActiveDateKey(getLocalDateKey());
    setWaterMl(0);
    setKetoneMmol(0);
    setGlucoseMgDl(0);
    setRewardState(DEFAULT_REWARD_STATE);
    setReadNotificationIds([]);
    setView("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(language === "ku" ? "لە هەژمارەکەت دەرچوویت" : "Signed out");
  };

  const handleSelectLanguageDialect = (lang: AppLanguage, d?: KurdishDialect) => {
    setLanguage(lang);
    if (d) setDialect(d);
  };

  return (
    <MotionConfig reducedMotion="user">
      <GlobalAudioProvider>
        {isBanned ? (
          <div className="min-h-screen flex items-center justify-center bg-[#0B0D0C] text-white p-6">
            <div className="max-w-md w-full rounded-[32px] liquid-glass-dark border border-rose-500/40 p-8 text-center space-y-5">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
                <Ban className="h-8 w-8" />
              </div>
              <h1 className="font-display-kf text-2xl font-black">
                {language === "ar"
                  ? "تم تعليق حسابك مؤقتاً"
                  : language === "ku"
                    ? "هەژمارەکەت بە شێوەی کاتی ڕاگیراوە"
                    : "Account Temporarily Suspended"}
              </h1>
              <p className="text-sm text-white/75">
                {profile.banReason || (language === "ku" ? "لەلایەن ئەدمینەوە باند کراوە" : "Restricted by Admin")}
              </p>
              {profile.bannedUntilIso && (
                <p className="font-mono text-xs text-rose-300" dir="ltr">
                  Until: {new Date(profile.bannedUntilIso).toLocaleString()}
                </p>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-full bg-white text-[#0B0D0C] px-6 py-3 text-sm font-extrabold cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{language === "ku" ? "چوونە دەرەوە" : "Sign Out"}</span>
              </button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {view === "auth" ? (
              <motion.div
                key="view-auth"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <AuthGate
                  language={language}
                  branding={branding}
                  onToggleLanguage={() =>
                    setLanguage((l) => (l === "ku" ? "ar" : l === "ar" ? "en" : "ku"))
                  }
                  onOpenAccessibility={() => setAccessOpen(true)}
                  onBackToLanding={() => {
                    setView("landing");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  onAuthenticate={handleAuthenticate}
                />
              </motion.div>
            ) : view === "landing" ? (
              <motion.div
                key="view-landing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="min-h-screen flex flex-col"
              >
                <PromoCountdownBanner
                  config={promoBanner}
                  language={language}
                  onCtaClick={() => handleEnterApp("vip")}
                />
                <LandingPage
                  language={language}
                  dialect={dialect}
                  branding={branding}
                  isAuthenticated={Boolean(authUser)}
                  onToggleLanguage={() =>
                    setLanguage((l) => (l === "ku" ? "ar" : l === "ar" ? "en" : "ku"))
                  }
                  onEnterApp={(tab) => handleEnterApp(tab || "dashboard")}
                  onQuickAddFood={(food) => {
                    if (!authUser) {
                      setView("auth");
                      return;
                    }
                    handleLogFood(food, "lunch");
                  }}
                  onOpenAccessibility={() => setAccessOpen(true)}
                  onOpenOnboarding={() => {
                    if (!authUser) {
                      setView("auth");
                      return;
                    }
                    setOnboardingOpen(true);
                  }}
                  loggedMealsCount={meals.length}
                  totalCalories={totals.calories}
                  totalProteinG={totals.proteinG}
                  totalFatG={totals.fatG}
                  totalNetCarbsG={totals.netCarbsG}
                  calorieGoal={profile.dailyCalorieGoal}
                  netCarbLimit={profile.dailyNetCarbLimitG}
                  waterMl={waterMl}
                  waterGoalMl={profile.dailyWaterGoalMl}
                  ketoneMmol={ketoneMmol}
                  onAddWater={() => {
                    if (!authUser) {
                      setView("auth");
                      return;
                    }
                    handleAddWater(250);
                  }}
                  socialLinks={socialLinks}
                  projects={projects}
                />
              </motion.div>
            ) : (
              <motion.div
                key="view-app"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <AppWorkspace
                  activeTab={activeTab}
                  onSelectTab={handleSelectWorkspaceTab}
                  onBackToLanding={() => setActiveTab("dashboard")}
                  onLogout={handleLogout}
                  language={language}
                  dialect={dialect}
                  tier={profile.isPro || isAdmin ? profile.tier : "standard"}
                  onChangeTier={handleChangeTier}
                  onToggleLanguage={() =>
                    setLanguage((l) => (l === "ku" ? "ar" : l === "ar" ? "en" : "ku"))
                  }
                  onToggleDialect={() => setDialect((d) => (d === "sorani" ? "badini" : "sorani"))}
                  onSelectLanguageDialect={handleSelectLanguageDialect}
                  onOpenAccessibility={() => setAccessOpen(true)}
                  onOpenOnboarding={() => {
                    if (profile.onboardingComplete || hasPermanentOnboarding(activeAccountKey)) {
                      setProfileOpen(true);
                      return;
                    }
                    setOnboardingOpen(true);
                  }}
                  onOpenDailyReward={() => setRewardOpen(true)}
                  onOpenProfile={() => setProfileOpen(true)}
                  onOpenExportCard={() => setExportOpen(true)}
                  branding={branding}
                  profile={profile}
                  meals={meals}
                  dailyLogs={dailyLogs}
                  activeDateKey={activeDateKey}
                  liveAdminReady={Boolean(isAdmin && cloudReady && firebaseUid)}
                  totalCalories={totals.calories}
                  totalProteinG={totals.proteinG}
                  totalFatG={totals.fatG}
                  totalNetCarbsG={totals.netCarbsG}
                  waterMl={waterMl}
                  sleepHours={sleepHours}
                  ketoneMmol={ketoneMmol}
                  glucoseMgDl={glucoseMgDl}
                  socialLinks={socialLinks}
                  projects={projects}
                  promoBanner={promoBanner}
                  notifications={notifications}
                  packages={packages}
                  paymentMethods={paymentMethods}
                  paymentRequests={paymentRequests}
                  helpTickets={helpTickets}
                  unreadNotificationsCount={unreadNotificationsCount}
                  onOpenNotifications={() => setNotifOpen(true)}
                  onSaveBranding={(next) => {
                    setBranding(next);
                    showToast(language === "ku" ? "لۆگۆی نوێ پاشەکەوت کرا" : "Brand wordmark saved");
                  }}
                  onSavePackages={(next) => {
                    setPackages(next);
                    showToast(language === "ku" ? "پاکێجەکان پاشەکەوت کران" : "Packages saved");
                  }}
                  onSavePaymentMethods={(next) => {
                    setPaymentMethods(next);
                    showToast(language === "ku" ? "شێوازەکانی پارەدان نوێکرانەوە" : "Payment methods saved");
                  }}
                  onDecisionPaymentRequest={handleDecisionPaymentRequest}
                  onSubmitPaymentRequest={handleSubmitPaymentRequest}
                  onClaimLiteTrial={handleClaimLiteTrial}
                  onClaimGogginsTrial={handleClaimGogginsTrial}
                  onCreateTicket={handleCreateTicket}
                  onAdminReplyTicket={handleAdminReplyTicket}
                  onAdminCloseTicket={handleAdminCloseTicket}
                  onSavePromoBanner={(next) => {
                    setPromoBanner(next);
                    if (firebaseUid && cloudReady && isAdmin) {
                      void savePromoConfigAdmin(firebaseUid, next).catch((e) =>
                        console.error("Save promo failed:", e)
                      );
                    }
                    showToast(language === "ku" ? "شریتی داشکاندن نوێکرایەوە" : "Promo banner updated");
                  }}
                  onBroadcastNotification={(n) => {
                    setNotifications((prev) => [n, ...prev]);
                    if (firebaseUid && cloudReady && isAdmin) {
                      void broadcastNotificationAdmin(firebaseUid, n).catch((e) =>
                        console.error("Broadcast notification failed:", e)
                      );
                    }
                    showToast(language === "ku" ? "ئاگادارکردنەوە نێردرا" : "Notification broadcast");
                  }}
                  onSaveSocialLinks={(next) => {
                    setSocialLinks(next);
                    if (firebaseUid && cloudReady && isAdmin) {
                      void saveSocialLinksAdmin(firebaseUid, next).catch((e) =>
                        console.error("Save socials failed:", e)
                      );
                    }
                  }}
                  onSaveProjects={(next) => {
                    setProjects(next);
                    if (firebaseUid && cloudReady && isAdmin) {
                      void saveProjectsAdmin(firebaseUid, next).catch((e) =>
                        console.error("Save projects failed:", e)
                      );
                    }
                  }}
                  onAddWater={handleAddWater}
                  onLogFood={handleLogFood}
                  onLogMeal={handleLogMeal}
                  onDeleteMeal={(id) => {
                    setMeals((prev) => prev.filter((m) => m.id !== id));
                    if (firebaseUid && cloudReady) {
                      void deleteMealDoc(firebaseUid, id).catch((e) => {
                        console.error("Delete meal failed:", e);
                        showToast(
                          language === "ar"
                            ? "فشل حذف الوجبة من السحابة"
                            : language === "ku"
                              ? "سڕینەوەی خواردنەکە لە سێرڤەر سەرکەوتوو نەبوو"
                              : "Cloud delete failed for this meal"
                        );
                      });
                    }
                  }}
                  onApplyAiAction={handleApplyAiAction}
                  onCompleteWorkout={() => {
                    setProfile((prev) => ({ ...prev, xp: prev.xp + 100 }));
                    showToast(language === "ku" ? "ڕاهێنان تۆمار کرا (+100 XP)" : "Workout logged (+100 XP)");
                  }}
                  onSaveWalkSession={(summary) => {
                    setProfile((prev) => ({ ...prev, xp: prev.xp + 120 }));
                    showToast(
                      language === "ku"
                        ? `ڕۆشتنەکە سەیڤ کرا: ${summary.distanceKm.toFixed(2)} كم · ${summary.calories} kcal (+120 XP)`
                        : language === "ar"
                          ? `تم حفظ المشي: ${summary.distanceKm.toFixed(2)} كم · ${summary.calories} سعرة (+120 XP)`
                          : `Walk saved: ${summary.distanceKm.toFixed(2)} km · ${summary.calories} kcal (+120 XP)`
                    );
                  }}
                  onUpdateBioMetrics={(glucose, ketones) => {
                    setGlucoseMgDl(glucose);
                    setKetoneMmol(ketones);
                    showToast(language === "ku" ? "کیتۆن و گلۆکۆز پاشەکەوت کران" : "Biometrics saved");
                  }}
                  onToggleRamadan={() =>
                    setProfile((prev) => ({ ...prev, ramadanMode: !prev.ramadanMode }))
                  }
                  onTogglePro={() => {
                    const willEnable = !profile.isPro;
                    setProfile((prev) => ({
                      ...prev,
                      isPro: willEnable,
                      tier: willEnable ? "pro" : "standard",
                    }));
                    if (willEnable) {
                      triggerCelebration("pro", language === "ku" ? "چالاککراو" : "ACTIVE");
                    }
                  }}
                  onAwardXp={(xp, message) => {
                    setProfile((prev) => ({ ...prev, xp: prev.xp + xp }));
                    showToast(message);
                  }}
                  onLockAdminPin={handleLockAdminPin}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}

        <NotificationsModal
          open={notifOpen}
          language={language}
          notifications={notifications}
          readIds={readNotificationIds}
          isAdmin={isAdmin}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onClose={() => setNotifOpen(false)}
        />

        <ProfileEditModal
          open={profileOpen}
          language={language}
          dialect={dialect}
          profile={profile}
          onSave={(patch) => {
            setProfile((prev) => ({ ...prev, ...patch }));
            showToast(
              language === "ku" ? "پڕۆفایلەکەت نوێکرایەوە" : "Profile updated"
            );
          }}
          onResetAllRecords={handleResetAllRecords}
          onOpenExportCard={() => setExportOpen(true)}
          onClose={() => setProfileOpen(false)}
        />

        <DataExportCardModal
          open={exportOpen}
          language={language}
          dialect={dialect}
          profile={profile}
          meals={meals}
          totalCalories={totals.calories}
          totalProteinG={totals.proteinG}
          totalFatG={totals.fatG}
          totalNetCarbsG={totals.netCarbsG}
          waterMl={waterMl}
          ketoneMmol={ketoneMmol}
          glucoseMgDl={glucoseMgDl}
          onClose={() => setExportOpen(false)}
        />

        <TenQuestionOnboardingModal
          open={onboardingOpen}
          language={language}
          profile={profile}
          onClose={() => setOnboardingOpen(false)}
          onComplete={(patch, focusTrack) => {
            markPermanentOnboarding(activeAccountKey);
            if (focusTrack) {
              try {
                window.localStorage.setItem(`kf_focus_track_${activeAccountKey || "guest"}`, focusTrack);
              } catch {
                // ignore storage errors
              }
            }
            setProfile((prev) => ({ ...prev, ...patch, onboardingComplete: true }));
            if (focusTrack === "goggins") {
              setActiveTab("goggins");
              showToast(
                language === "ku"
                  ? "بەخێربێیت بۆ گۆگێنس — هیچ بەهانەیەک نییە!"
                  : "Welcome to Goggins OS — STAY HARD!"
              );
            } else {
              showToast(language === "ku" ? "پلان و ئامانجەکان پاشەکەوت کران" : "Plan targets saved");
            }
          }}
        />

        <AccessibilityModal
          open={accessOpen}
          language={language}
          settings={accessibility}
          onClose={() => setAccessOpen(false)}
          onChange={setAccessibility}
        />

        <DailyChestModal
          open={rewardOpen}
          language={language}
          dialect={dialect}
          accountKey={activeAccountKey || "guest"}
          rewardState={rewardState}
          onClose={() => setRewardOpen(false)}
          onRewardUpdate={(nextState, unlockedFreePro, freeProUntilIso) => {
            setRewardState(nextState);
            writePermanentRewardLock(activeAccountKey, nextState.lastPlayedAt);
            if (firebaseUid && cloudReady) {
              void saveDailyRewardDoc(firebaseUid, nextState).catch((e) =>
                console.error("Save reward failed:", e)
              );
            }
            if (unlockedFreePro) {
              setProfile((prev) => ({
                ...prev,
                isPro: true,
                tier: "pro",
                freeProUntilIso,
              }));
              triggerCelebration(
                "pro",
                language === "ku" ? "٧ ڕۆژ خەڵات" : language === "ar" ? "7 أيام هدية" : "7-DAY REWARD"
              );
            }
          }}
        />

        <SubscriptionCelebrationModal
          open={celebration.open}
          plan={celebration.plan}
          userName={profile.name}
          durationLabel={celebration.durationLabel}
          language={language}
          onClose={() => setCelebration((prev) => ({ ...prev, open: false }))}
        />

        <AdminPinGateModal
          open={adminPinOpen && isAdmin}
          language={language}
          userEmail={profile.email}
          onUnlocked={() => {
            setAdminPinUnlocked(true);
            setAdminPinOpen(false);
            setActiveTab("admin");
            showToast(language === "ku" ? "پانێڵی ئادمین کرایەوە" : "Admin unlocked");
          }}
          onCancel={() => {
            setAdminPinOpen(false);
            if (activeTab === "admin") setActiveTab("dashboard");
          }}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              role="status"
              className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 liquid-glass-dark flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white shadow-2xl whitespace-nowrap"
            >
              <Check className="h-4 w-4 text-[#6CE52B]" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </GlobalAudioProvider>
    </MotionConfig>
  );
}
