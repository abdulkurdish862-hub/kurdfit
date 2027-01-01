import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Bot,
  Utensils,
  Dumbbell,
  Timer,
  BarChart3,
  Grid2x2,
  LifeBuoy,
  Crown,
  Calendar,
  Droplets,
  Trash2,
  Eye,
  SlidersHorizontal,
  Info,
  ShieldCheck,
  Gift,
  LogOut,
  Bell,
  User,
  FileImage,
  Skull,
  Menu,
  X,
  Clock,
  History,
} from "lucide-react";
import { calculateLevelFromXp } from "../utils/ketoMath";
import { formatCountdownToMidnight } from "../utils/dailyRollover";
import { TIER_THEMES } from "../utils/tierThemes";
import { isAdminEmail } from "../utils/authSecurity";
import { t, type DictKey } from "../utils/i18n";
import { useGlobalAudio } from "../contexts/AudioPlayerContext";
import type {
  AiActionProposal,
  AppLanguage,
  AppNotificationItem,
  BrandingConfig,
  DailyLogEntry,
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
} from "../types/kurdFit";
import { AiTitanView } from "./AiTitanView";
import { FoodDatabaseView } from "./FoodDatabaseView";
import { WorkoutHubView } from "./WorkoutHubView";
import { GogginsGymView } from "./GogginsGymView";
import { FastingAnalyticsView } from "./FastingAnalyticsView";
import { FeaturesCommunityVipView } from "./FeaturesCommunityVipView";
import { AboutKurdFitSection } from "./AboutKurdFitSection";
import { AdminPanelView } from "./AdminPanelView";
import { HelpCenterView } from "./HelpCenterView";
import { CloudeeAvatar } from "./CloudeeAvatar";
import { FrostPanelOverlay } from "./FrostPanelOverlay";
import { MacroDonutChart } from "./MacroDonutChart";
import { PromoCountdownBanner } from "./PromoCountdownBanner";
import { BrandWordmark, DEFAULT_BRANDING } from "./KurdistanFlag";
import { GlobalMiniAudioBar } from "./GlobalMiniAudioBar";

interface AppWorkspaceProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onBackToLanding: () => void;
  onLogout: () => void;
  language: AppLanguage;
  dialect: KurdishDialect;
  tier: TierMode;
  onChangeTier: (tier: TierMode) => void;
  onToggleLanguage: () => void;
  onToggleDialect: () => void;
  onSelectLanguageDialect?: (lang: AppLanguage, dialect?: KurdishDialect) => void;
  onOpenAccessibility: () => void;
  onOpenOnboarding: () => void;
  onOpenDailyReward: () => void;
  onOpenProfile?: () => void;
  onOpenExportCard?: () => void;
  branding?: BrandingConfig;
  profile: UserProfile;
  meals: MealEntry[];
  dailyLogs?: DailyLogEntry[];
  activeDateKey?: string;
  liveAdminReady?: boolean;
  totalCalories: number;
  totalProteinG: number;
  totalFatG: number;
  totalNetCarbsG: number;
  waterMl: number;
  sleepHours: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  socialLinks: SocialLinkItem[];
  projects: ProjectLinkItem[];
  promoBanner: PromoBannerConfig;
  notifications: AppNotificationItem[];
  packages?: MembershipPackageConfig[];
  paymentMethods?: PaymentMethodConfig[];
  paymentRequests?: PaymentRequestRecord[];
  helpTickets?: HelpTicket[];
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
  onSaveBranding?: (next: BrandingConfig) => void;
  onSavePackages?: (next: MembershipPackageConfig[]) => void;
  onSavePaymentMethods?: (next: PaymentMethodConfig[]) => void;
  onDecisionPaymentRequest?: (
    reqId: string,
    decision: "approved" | "rejected",
    banDurationDays?: number | "permanent" | null
  ) => void;
  onSubmitPaymentRequest?: (
    req: Omit<PaymentRequestRecord, "id" | "status" | "createdAt">
  ) => void;
  onClaimLiteTrial?: () => void;
  onClaimGogginsTrial?: () => void;
  onCreateTicket?: (ticket: HelpTicket, escalateToAdmin: boolean) => void;
  onAdminReplyTicket?: (ticketId: string, replyText: string) => void;
  onAdminCloseTicket?: (ticketId: string) => void;
  onSavePromoBanner: (next: PromoBannerConfig) => void;
  onBroadcastNotification: (n: AppNotificationItem) => void;
  onSaveSocialLinks: (next: SocialLinkItem[]) => void;
  onSaveProjects: (next: ProjectLinkItem[]) => void;
  onAddWater: (ml?: number) => void;
  onLogFood: (food: FoodItem, slot?: MealEntry["slot"]) => void;
  onLogMeal: (meal: Omit<MealEntry, "id" | "timestamp">) => void;
  onDeleteMeal: (id: string) => void;
  onApplyAiAction: (action: AiActionProposal) => void;
  onCompleteWorkout: () => void;
  onSaveWalkSession?: (summary: { distanceKm: number; calories: number; steps: number; durationMin: number }) => void;
  onUpdateBioMetrics: (glucose: number, ketones: number) => void;
  onToggleRamadan: () => void;
  onTogglePro: () => void;
  onAwardXp?: (xp: number, message: string) => void;
  onLockAdminPin?: () => void;
}

const BASE_NAV_ITEMS: Array<{
  id: NavTab;
  key: DictKey;
  Icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", key: "nav_dashboard", Icon: LayoutDashboard },
  { id: "ai", key: "nav_ai", Icon: Bot },
  { id: "workout", key: "nav_workout", Icon: Dumbbell },
  { id: "foods", key: "nav_foods", Icon: Utensils },
  { id: "fasting_gym", key: "nav_fasting", Icon: Timer },
  { id: "planner", key: "nav_planner", Icon: Calendar },
  { id: "analytics", key: "nav_analytics", Icon: BarChart3 },
  { id: "features_100", key: "nav_tools", Icon: Grid2x2 },
  { id: "help", key: "nav_help", Icon: LifeBuoy },
  { id: "about", key: "nav_about", Icon: Info },
  { id: "vip", key: "nav_vip", Icon: Crown },
];

export function AppWorkspace(props: AppWorkspaceProps) {
  const { activeTab, language, dialect, tier, profile, meals, dailyLogs = [] } = props;
  const audio = useGlobalAudio();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetCountdown, setResetCountdown] = useState(() => formatCountdownToMidnight());
  const isKu = language === "ku";
  const isAr = language === "ar";
  const theme = TIER_THEMES[tier];
  const levelInfo = calculateLevelFromXp(profile.xp);
  const canSeeAdmin = profile.role === "admin" || isAdminEmail(profile.email);
  // Strict: Free users MUST NOT see or switch theme tiers (STD / PRO / VIP)
  const canSwitchTier = profile.isPro || canSeeAdmin;
  const branding = props.branding || DEFAULT_BRANDING;

  useEffect(() => {
    const id = window.setInterval(() => setResetCountdown(formatCountdownToMidnight()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const selectTabAndClose = (tab: NavTab) => {
    setMobileMenuOpen(false);
    props.onSelectTab(tab);
  };

  const navItems = canSeeAdmin
    ? [
        ...BASE_NAV_ITEMS,
        { id: "admin" as NavTab, key: "nav_admin" as DictKey, Icon: ShieldCheck },
      ]
    : BASE_NAV_ITEMS;

  const labelOf = (item: { key: DictKey }) => t(language, dialect, item.key);

  const handleLangSelect = (value: string) => {
    if (props.onSelectLanguageDialect) {
      if (value === "ku-sorani") props.onSelectLanguageDialect("ku", "sorani");
      else if (value === "ku-badini") props.onSelectLanguageDialect("ku", "badini");
      else if (value === "ar") props.onSelectLanguageDialect("ar");
      else props.onSelectLanguageDialect("en");
      return;
    }
    if (value === "ku-sorani") {
      if (language !== "ku") props.onToggleLanguage();
      if (dialect !== "sorani") props.onToggleDialect();
    } else if (value === "ku-badini") {
      if (language !== "ku") props.onToggleLanguage();
      if (dialect !== "badini") props.onToggleDialect();
    } else if (value === "en" && language !== "en") {
      props.onToggleLanguage();
    }
  };

  const currentLangValue =
    language === "ar" ? "ar" : language === "en" ? "en" : dialect === "badini" ? "ku-badini" : "ku-sorani";

  const renderMainContent = () => {
    if (activeTab === "ai") {
      return (
        <AiTitanView
          language={language}
          dialect={dialect}
          tier={tier}
          profile={profile}
          totalCalories={props.totalCalories}
          totalNetCarbsG={props.totalNetCarbsG}
          waterMl={props.waterMl}
          onApplyAction={props.onApplyAiAction}
          onLogMeal={props.onLogMeal}
          onNavigateTab={props.onSelectTab}
          isAdmin={canSeeAdmin}
        />
      );
    }

    if (activeTab === "workout") {
      return (
        <WorkoutHubView
          language={language}
          dialect={dialect}
          tier={tier}
          profile={profile}
          onLogCameraSession={() => props.onCompleteWorkout()}
          onSaveWalkSession={(summary) => {
            if (props.onSaveWalkSession) props.onSaveWalkSession(summary);
            else props.onCompleteWorkout();
          }}
          onCompleteGymWorkout={props.onCompleteWorkout}
        />
      );
    }

    if (activeTab === "goggins") {
      return (
        <GogginsGymView
          language={language}
          dialect={dialect}
          profile={profile}
          onAwardXp={(xp, message) => {
            if (props.onAwardXp) props.onAwardXp(xp, message);
            else props.onCompleteWorkout();
          }}
          onSaveWalkSession={(summary) => {
            if (props.onSaveWalkSession) props.onSaveWalkSession(summary);
            else props.onCompleteWorkout();
          }}
          onClaimGogginsTrial={props.onClaimGogginsTrial}
          onClaimLiteTrial={props.onClaimLiteTrial}
          onNavigateTab={props.onSelectTab}
        />
      );
    }

    if (activeTab === "foods") {
      return (
        <FoodDatabaseView
          language={language}
          dialect={dialect}
          onLogFood={(food, slot) => props.onLogFood(food, slot)}
        />
      );
    }

    if (activeTab === "fasting_gym" || activeTab === "analytics") {
      return (
        <FastingAnalyticsView
          mode={activeTab}
          language={language}
          glucoseMgDl={props.glucoseMgDl}
          ketoneMmol={props.ketoneMmol}
          onUpdateBioMetrics={props.onUpdateBioMetrics}
        />
      );
    }

    if (activeTab === "help") {
      return (
        <HelpCenterView
          language={language}
          profile={profile}
          tickets={props.helpTickets || []}
          isAdmin={canSeeAdmin}
          onCreateTicket={props.onCreateTicket || (() => {})}
          onAdminReplyTicket={props.onAdminReplyTicket || (() => {})}
          onAdminCloseTicket={props.onAdminCloseTicket || (() => {})}
        />
      );
    }

    if (activeTab === "about") {
      return (
        <AboutKurdFitSection
          language={language}
          socialLinks={props.socialLinks}
          projects={props.projects}
          dark={theme.isDark}
        />
      );
    }

    if (activeTab === "admin") {
      return (
        <AdminPanelView
          language={language}
          userEmail={profile.email}
          liveAdminReady={props.liveAdminReady}
          branding={branding}
          socialLinks={props.socialLinks}
          projects={props.projects}
          promoBanner={props.promoBanner}
          notifications={props.notifications}
          packages={props.packages}
          paymentMethods={props.paymentMethods}
          paymentRequests={props.paymentRequests}
          helpTickets={props.helpTickets}
          onSaveBranding={props.onSaveBranding}
          onSavePackages={props.onSavePackages}
          onSavePaymentMethods={props.onSavePaymentMethods}
          onDecisionPaymentRequest={props.onDecisionPaymentRequest}
          onSaveSocialLinks={props.onSaveSocialLinks}
          onSaveProjects={props.onSaveProjects}
          onSavePromoBanner={props.onSavePromoBanner}
          onBroadcastNotification={props.onBroadcastNotification}
          onNavigateTab={props.onSelectTab}
          onLockAdminPin={props.onLockAdminPin}
        />
      );
    }

    if (activeTab === "features_100" || activeTab === "vip") {
      return (
        <FeaturesCommunityVipView
          mode={activeTab}
          language={language}
          userXp={profile.xp}
          userName={profile.name}
          userEmail={profile.email}
          isPro={profile.isPro || tier !== "standard"}
          liteTrialUsed={Boolean(profile.liteTrialUsed)}
          gogginsTrialUsed={Boolean(profile.gogginsTrialUsed)}
          packages={props.packages}
          paymentMethods={props.paymentMethods}
          promoBanner={props.promoBanner}
          onNavigateTab={props.onSelectTab}
          onClaimLiteTrial={props.onClaimLiteTrial}
          onClaimGogginsTrial={props.onClaimGogginsTrial}
          onSubmitPaymentRequest={props.onSubmitPaymentRequest}
          onTogglePro={props.onTogglePro}
        />
      );
    }

    if (activeTab === "planner") {
      const slots: Array<{ id: MealEntry["slot"]; key: DictKey }> = profile.ramadanMode
        ? [
            { id: "suhoor", key: "slot_suhoor" },
            { id: "iftar", key: "slot_iftar" },
            { id: "dinner", key: "slot_dinner" },
            { id: "snack", key: "slot_snack" },
          ]
        : [
            { id: "breakfast", key: "slot_breakfast" },
            { id: "lunch", key: "slot_lunch" },
            { id: "dinner", key: "slot_dinner" },
            { id: "snack", key: "slot_snack" },
          ];

      return (
        <div className="space-y-6">
          <div className={`flex flex-wrap items-center justify-between gap-4 p-5 ${theme.cardRadius} ${theme.cardClass}`}>
            <div>
              <h2 className="font-display-kf text-xl font-extrabold">
                {t(language, dialect, "planner_title")}
              </h2>
              <p className={`text-xs ${theme.textMuted}`}>
                {t(language, dialect, "planner_desc")}
              </p>
            </div>
            <button
              type="button"
              onClick={props.onToggleRamadan}
              className={`rounded-full px-5 py-2.5 text-xs font-bold cursor-pointer ${
                profile.ramadanMode ? theme.buttonPrimaryClass : "bg-black/10 dark:bg-white/10"
              }`}
            >
              {profile.ramadanMode
                ? t(language, dialect, "ramadan_on")
                : t(language, dialect, "ramadan_off")}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {slots.map((slot) => {
              const slotMeals = meals.filter((m) => m.slot === slot.id);
              const slotCals = slotMeals.reduce((sum, m) => sum + m.calories, 0);
              return (
                <div
                  key={slot.id}
                  className={`relative overflow-hidden p-5 space-y-3 ${theme.cardRadius} ${theme.cardClass}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display-kf text-base font-extrabold">{labelOf(slot)}</h3>
                    <bdi dir="ltr" className="font-mono text-xs font-bold tabular-nums" style={{ color: theme.accentHex }}>
                      {slotCals} kcal
                    </bdi>
                  </div>
                  {slotMeals.length === 0 ? (
                    <p className={`text-xs ${theme.textMuted}`}>
                      {isAr ? "لا توجد وجبات مسجلة بعد." : isKu ? "هێشتا هیچ ژەمێک تۆمار نەکراوە." : "No meals logged in this slot."}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {slotMeals.map((m) => (
                        <li
                          key={m.id}
                          className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                            theme.isDark ? "bg-white/8" : "bg-[#F4F6F4]"
                          }`}
                        >
                          <span className="font-semibold">{isKu || isAr ? m.nameKu : m.nameEn}</span>
                          <bdi dir="ltr" className="tabular-nums opacity-75">
                            {m.calories} kcal · {m.netCarbsG}g net
                          </bdi>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // DASHBOARD — Clean Liquid Glass cards (ZERO snowball creatures!)
    const remainingCals = Math.max(0, profile.dailyCalorieGoal - props.totalCalories);
    const waterPct = Math.min(100, Math.round((props.waterMl / Math.max(1, profile.dailyWaterGoalMl)) * 100));

    return (
      <div className="space-y-6">
        {/* Tier Status Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${theme.badgeClass}`}>
            {tier === "vip" ? <Crown className="h-3.5 w-3.5" /> : null}
            <span>
              {isKu || isAr ? theme.labelKu : theme.labelEn} · {isKu || isAr ? theme.taglineKu : theme.taglineEn}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {props.onOpenExportCard && (
              <button
                type="button"
                onClick={props.onOpenExportCard}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D0C] border border-[#6CE52B]/40 px-4 py-1.5 text-xs font-extrabold text-[#6CE52B] shadow-md hover:scale-[1.03] transition cursor-pointer"
              >
                <FileImage className="h-3.5 w-3.5" />
                <span>{t(language, dialect, "export_report")}</span>
              </button>
            )}
            <button
              type="button"
              onClick={props.onOpenDailyReward}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F5C451] to-[#D99B26] px-4 py-1.5 text-xs font-extrabold text-[#1A0E04] shadow-md hover:scale-[1.03] transition cursor-pointer"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>{t(language, dialect, "daily_reward_btn")}</span>
            </button>
          </div>
        </div>

        {/* Hero Command Card + Doctor AI Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div
            className={`relative overflow-hidden lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6 ${theme.cardRadius} ${theme.heroCardClass}`}
          >
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold" style={{ color: theme.accentHex }}>
                  {isAr
                    ? `المستوى ${levelInfo.level} · سلسلة ${profile.streakDays} يوم`
                    : isKu
                      ? `ئاستی ${levelInfo.level} · زنجیرەی ${profile.streakDays} ڕۆژ`
                      : `Level ${levelInfo.level} · ${profile.streakDays}-day streak`}
                </p>
                <h2 className="mt-1 font-display-kf text-2xl sm:text-3xl font-extrabold">
                  {isAr
                    ? `أهلاً بك، ${profile.name}`
                    : isKu
                      ? `بەخێربێیتەوە، ${profile.name}`
                      : `Lock in, ${profile.name}`}
                </h2>
                {profile.bio && (
                  <p className="mt-1 text-xs opacity-70 max-w-md truncate">{profile.bio}</p>
                )}
              </div>
              <div className="text-end tabular-nums">
                <p className="text-xs opacity-70">
                  {t(language, dialect, "cals_left")}
                </p>
                <p className="font-display-kf text-3xl font-extrabold" style={{ color: theme.accentHex }}>
                  {remainingCals}
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-2">
              <div className="flex justify-between text-xs opacity-75 tabular-nums">
                <bdi dir="ltr">XP {profile.xp}</bdi>
                <bdi dir="ltr">
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp}
                </bdi>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${levelInfo.progressPct}%`, backgroundColor: theme.accentHex }}
                />
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
              <div className="rounded-2xl bg-white/10 p-3.5">
                <p className="text-[11px] opacity-70">{t(language, dialect, "protein")}</p>
                <p className="mt-0.5 text-lg font-extrabold"><bdi dir="ltr">{props.totalProteinG}g</bdi></p>
                <p className="text-[11px] opacity-55"><bdi dir="ltr">/ {profile.dailyProteinGoalG}g</bdi></p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5">
                <p className="text-[11px] opacity-70">{t(language, dialect, "fat")}</p>
                <p className="mt-0.5 text-lg font-extrabold"><bdi dir="ltr">{props.totalFatG}g</bdi></p>
                <p className="text-[11px] opacity-55"><bdi dir="ltr">/ {profile.dailyFatGoalG}g</bdi></p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5">
                <p className="text-[11px] opacity-70">{t(language, dialect, "net_carbs")}</p>
                <p
                  className={`mt-0.5 text-lg font-extrabold ${
                    props.totalNetCarbsG <= profile.dailyNetCarbLimitG
                      ? "text-[#6CE52B]"
                      : "text-rose-400"
                  }`}
                >
                  <bdi dir="ltr">{props.totalNetCarbsG}g</bdi>
                </p>
                <p className="text-[11px] opacity-55"><bdi dir="ltr">/ {profile.dailyNetCarbLimitG}g</bdi></p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5">
                <p className="text-[11px] opacity-70">{isAr ? "الكيتون" : isKu ? "کیتۆن" : "Ketones"}</p>
                <p className="mt-0.5 text-lg font-extrabold" style={{ color: theme.accentHex }}>
                  {props.ketoneMmol}
                </p>
                <p className="text-[11px] opacity-55"><bdi dir="ltr">mmol/L</bdi></p>
              </div>
            </div>
          </div>

          {/* Reactive Flat 2D Doctor AI Quick Card — wears headphones whenever audio plays */}
          <button
            type="button"
            onClick={() => props.onSelectTab("ai")}
            className={`relative overflow-hidden lg:col-span-4 p-6 text-start flex flex-col items-center justify-between gap-4 hover:scale-[1.01] transition-transform cursor-pointer ${theme.cardRadius} ${theme.cardClass}`}
          >
            <CloudeeAvatar
              mood={props.totalNetCarbsG <= profile.dailyNetCarbLimitG ? "happy" : "keto_warn"}
              isAudioPlaying={audio.isPlaying}
              showMoodBadge
              size={136}
              label={isAr ? "الدكتور الذكي" : isKu ? "دکتۆر — یارمەتیدەری زیرەک" : "Doctor AI"}
            />
            <div className="text-center relative z-10">
              <p className="font-mono text-[11px] font-bold" style={{ color: theme.accentSecondaryHex }}>
                DOCTOR · SMART AI
              </p>
              <p className="font-display-kf text-lg font-extrabold mt-0.5">
                {isAr ? "تحدث مع الدكتور" : isKu ? "قسە لەگەڵ دکتۆر بکە" : "Ask Doctor anything"}
              </p>
            </div>
          </button>
        </div>

        {/* Hydration (Optional subtle wipe frost, NO creatures) + Macro Donut + Tools */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 tabular-nums">
          <div className={`relative overflow-hidden p-6 pt-11 flex flex-col justify-between gap-4 pb-16 ${theme.cardRadius} ${theme.cardClass}`}>
            <FrostPanelOverlay
              wipeable
              frostColor={theme.frostTint}
              wipeHint={isAr ? "امسح الطبقة بلطف" : isKu ? "بۆ لابردنی تەم پەنجەی پێدا بهێنە" : "Swipe to wipe frost"}
            />
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs font-bold ${theme.textMuted}`}>
                  {isAr ? "الماء اليوم" : isKu ? "ئاوی ئەمڕۆ" : "Water intake"}
                </p>
                <p className="mt-1 font-display-kf text-2xl font-extrabold">
                  <bdi dir="ltr">{props.waterMl} ml</bdi>
                </p>
              </div>
              <Droplets className="h-7 w-7 text-sky-500" />
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div className="h-full rounded-full bg-sky-500 transition-all" style={{ width: `${waterPct}%` }} />
            </div>
            <button
              type="button"
              onClick={() => props.onAddWater(250)}
              className="relative z-30 rounded-full bg-[#0B0D0C] py-2.5 text-xs font-bold text-[#6CE52B] cursor-pointer"
            >
              {isAr ? "+250 مل ماء" : isKu ? "+٢٥٠ مل ئاو" : "+250 ml Water"}
            </button>
          </div>

          <div className={`relative overflow-hidden p-5 flex flex-col justify-center ${theme.cardRadius} ${theme.cardClass}`}>
            <p className={`mb-2 text-center text-xs font-bold ${theme.textMuted}`}>
              {isAr ? "توزيع الماكرو اليوم" : isKu ? "دابەشبوونی ماکرۆی ئەمڕۆ" : "Today's Macro Split"}
            </p>
            <MacroDonutChart
              proteinG={props.totalProteinG}
              fatG={props.totalFatG}
              netCarbsG={props.totalNetCarbsG}
              language={language}
              dark={theme.isDark}
            />
          </div>

          <div className={`relative overflow-hidden p-6 flex flex-col justify-between gap-4 ${theme.cardRadius} ${theme.heroCardClass}`}>
            <div className="relative z-10">
              <p className="text-xs font-bold opacity-75">
                {isAr ? "80 أداة ذكية" : isKu ? "٨٠ ئامرازی کورد فیت" : "80 Kurd Fit Tools"}
              </p>
              <p className="mt-1 font-display-kf text-2xl font-extrabold">
                {isAr ? "كيتو، جيم، صيام" : isKu ? "کیتۆ، جیم، ڕۆژوو" : "Keto, Gym, Fasting"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => props.onSelectTab("features_100")}
              className={`relative z-10 rounded-full py-2.5 text-xs font-extrabold cursor-pointer ${theme.buttonPrimaryClass}`}
            >
              {isAr ? "استكشاف الكل" : isKu ? "بینینی هەمووان" : "Explore All 80"}
            </button>
          </div>
        </div>

        {/* Logged Meals Today */}
        <div className={`relative overflow-hidden p-6 space-y-4 ${theme.cardRadius} ${theme.cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display-kf text-lg font-extrabold">
              {t(language, dialect, "today_meals")}
            </h3>
            <button
              type="button"
              onClick={() => props.onSelectTab("foods")}
              className={`rounded-full px-4 py-2 text-xs font-bold cursor-pointer ${theme.buttonPrimaryClass}`}
            >
              {isAr ? "+ إضافة طعام" : isKu ? (dialect === "badini" ? "+ زێدەکرنا خارنێ" : "+ زیادکردنی خواردن") : "+ Add food"}
            </button>
          </div>

          {meals.length === 0 ? (
            <p className={`text-sm ${theme.textMuted}`}>
              {t(language, dialect, "no_meals_yet")}
            </p>
          ) : (
            <ul className="divide-y divide-current/10">
              {meals.map((meal) => (
                <li
                  key={meal.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <p className="text-sm font-bold">{isKu || isAr ? meal.nameKu : meal.nameEn}</p>
                    <p className={`text-xs tabular-nums ${theme.textMuted}`}>
                      {meal.slot} · {meal.timestamp}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <bdi dir="ltr" className="text-xs font-bold">
                      {meal.calories} kcal · {meal.proteinG}g P ·{" "}
                      <span className={meal.isKeto ? "text-[#389E0D]" : "text-rose-400"}>
                        {meal.netCarbsG}g net
                      </span>
                    </bdi>
                    <button
                      type="button"
                      onClick={() => props.onDeleteMeal(meal.id)}
                      aria-label={`${isKu ? "سڕینەوەی" : "Delete"} ${isKu ? meal.nameKu : meal.nameEn}`}
                      className="opacity-50 hover:text-rose-500 hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Saved Daily History Table (24-Hour Rollover Archive) */}
        <div className={`relative overflow-hidden p-5 sm:p-6 space-y-4 ${theme.cardRadius} ${theme.cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${theme.accentHex}22`, color: theme.accentHex }}
              >
                <History className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display-kf text-base sm:text-lg font-extrabold">
                  {isAr ? "سجل الأيام المحفوظة (كل 24 ساعة)" : isKu ? "خشتەی مێژووی ڕۆژەکان (ڕیسێتی ٢٤ کاتژمێر)" : "Daily History Log (24h Auto-Reset)"}
                </h3>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  {isAr
                    ? "يتم تصفير عدادات اليوم تلقائياً عند منتصف الليل وحفظ التفاصيل هنا."
                    : isKu
                      ? "هەموو ٢٤ کاتژمێر جارێک کالۆری و ماکرۆ سفر دەبنەوە و وردەکارییەکان لێرە پاشەکەوت دەبن."
                      : "Today's counters automatically reset at midnight and archive permanently below."}
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-black/10 dark:bg-white/10 px-3 py-1.5 text-[11px] font-bold tabular-nums">
              <Clock className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />
              <span dir="ltr">
                {props.activeDateKey ? `${props.activeDateKey} · ` : ""}
                {isKu ? `ڕیسێت: ${resetCountdown}` : `Reset: ${resetCountdown}`}
              </span>
            </div>
          </div>

          {/* Live Today Preview Row + Saved Days */}
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full min-w-[640px] text-xs tabular-nums border-collapse">
              <thead>
                <tr className={`border-b border-current/15 ${theme.textMuted}`}>
                  <th className="py-2.5 pe-3 text-start font-bold">{isAr ? "التاريخ" : isKu ? "بەروار" : "Date"}</th>
                  <th className="py-2.5 px-3 text-start font-bold">{isAr ? "السعرات" : isKu ? "کالۆری / ئامانج" : "Calories / Goal"}</th>
                  <th className="py-2.5 px-3 text-start font-bold">{isAr ? "المتبقي" : isKu ? "ماوە / زیاد" : "Left / Over"}</th>
                  <th className="py-2.5 px-3 text-start font-bold">{isAr ? "الكارب" : isKu ? "کاڕب (Net)" : "Net Carbs"}</th>
                  <th className="py-2.5 px-3 text-start font-bold">{isAr ? "بروتين / دهون" : isKu ? "پڕۆتین / چەوری" : "Protein / Fat"}</th>
                  <th className="py-2.5 px-3 text-start font-bold">{isAr ? "الماء" : isKu ? "ئاو" : "Water"}</th>
                  <th className="py-2.5 ps-3 text-start font-bold">{isAr ? "الوجبات" : isKu ? "ژەمەکان" : "Meals"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-current/10">
                <tr className={theme.isDark ? "bg-white/5" : "bg-[#6CE52B]/10"}>
                  <td className="py-3 pe-3 font-extrabold whitespace-nowrap">
                    <span dir="ltr">{props.activeDateKey || "Today"}</span>{" "}
                    <span className="ms-1 rounded-full px-2 py-0.5 text-[10px] font-black bg-[#6CE52B] text-[#0B0D0C]">
                      {isAr ? "اليوم" : isKu ? "ئەمڕۆ" : "TODAY"}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-bold" dir="ltr">
                    {props.totalCalories} / {profile.dailyCalorieGoal} kcal
                  </td>
                  <td className="py-3 px-3 font-extrabold" dir="ltr">
                    {profile.dailyCalorieGoal - props.totalCalories >= 0 ? (
                      <span className="text-[#389E0D]">
                        +{profile.dailyCalorieGoal - props.totalCalories} {isKu ? "ماوە" : "left"}
                      </span>
                    ) : (
                      <span className="text-rose-500">
                        {profile.dailyCalorieGoal - props.totalCalories} {isKu ? "زیاد" : "over"}
                      </span>
                    )}
                  </td>
                  <td className={`py-3 px-3 font-bold ${props.totalNetCarbsG <= profile.dailyNetCarbLimitG ? "text-[#389E0D]" : "text-rose-500"}`} dir="ltr">
                    {props.totalNetCarbsG}g / {profile.dailyNetCarbLimitG}g
                  </td>
                  <td className="py-3 px-3" dir="ltr">
                    {props.totalProteinG}g P · {props.totalFatG}g F
                  </td>
                  <td className="py-3 px-3 font-bold text-sky-500" dir="ltr">
                    {props.waterMl} ml
                  </td>
                  <td className="py-3 ps-3 font-bold">{meals.length}</td>
                </tr>

                {dailyLogs.map((log) => (
                  <tr key={log.dateKey} className="hover:bg-current/5 transition-colors">
                    <td className="py-3 pe-3 font-bold whitespace-nowrap" dir="ltr">
                      {log.dateKey}
                    </td>
                    <td className="py-3 px-3 font-bold" dir="ltr">
                      {log.caloriesEaten} / {log.calorieGoal} kcal
                    </td>
                    <td className="py-3 px-3 font-bold" dir="ltr">
                      {log.caloriesRemaining >= 0 ? (
                        <span className="text-[#389E0D]">+{log.caloriesRemaining}</span>
                      ) : (
                        <span className="text-rose-500">{log.caloriesRemaining}</span>
                      )}
                    </td>
                    <td className={`py-3 px-3 font-bold ${log.netCarbsG <= log.netCarbLimitG ? "text-[#389E0D]" : "text-rose-500"}`} dir="ltr">
                      {log.netCarbsG}g / {log.netCarbLimitG}g
                    </td>
                    <td className="py-3 px-3" dir="ltr">
                      {log.proteinG}g P · {log.fatG}g F
                    </td>
                    <td className="py-3 px-3 text-sky-500 font-bold" dir="ltr">
                      {log.waterMl} ml
                    </td>
                    <td className="py-3 ps-3 max-w-[200px]">
                      <span className="font-bold">{log.mealsCount}</span>
                      {log.mealsSummary ? (
                        <p className={`text-[10px] truncate ${theme.textMuted}`}>{log.mealsSummary}</p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {dailyLogs.length === 0 && (
            <p className={`text-xs ${theme.textMuted}`}>
              {isAr
                ? "لا توجد أيام مؤرشفة بعد. بعد مرور 24 ساعة سيتم حفظ بيانات اليوم هنا تلقائياً."
                : isKu
                  ? "هێشتا هیچ ڕۆژێکی ڕابردوو پاشەکەوت نەکراوە. دوای تەواوبوونی ٢٤ کاتژمێر، داتای ئەمڕۆ بە خۆکارانە لێرە دەمێنێتەوە و ئەژمێرەکە سفر دەبێتەوە."
                  : "No archived days yet. At midnight, today's totals will automatically save here and reset to zero."}
            </p>
          )}
        </div>
      </div>
    );
  };

  const tierOptions: Array<{ id: TierMode; label: string }> = [
    { id: "standard", label: "STD" },
    { id: "pro", label: "PRO" },
    { id: "vip", label: "VIP" },
  ];

  const activeNavObj = navItems.find((n) => n.id === activeTab);
  const isGogginsActive = activeTab === "goggins";

  return (
    <div
      className={`min-h-screen w-full max-w-full overflow-x-hidden flex flex-col transition-colors duration-300 ${
        isGogginsActive ? "bg-[#000000] text-white" : theme.pageBg
      }`}
    >
      <PromoCountdownBanner
        config={props.promoBanner}
        language={language}
        onCtaClick={() => props.onSelectTab("vip")}
      />
      <div className="flex-1 flex flex-col lg:flex-row min-w-0">
        {/* Desktop Sidebar */}
        <aside className={`hidden lg:flex lg:w-64 lg:shrink-0 flex-col justify-between border-e p-4 sticky top-0 h-[calc(100vh-2.25rem)] overflow-y-auto ${theme.sidebarBg}`}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => props.onSelectTab("dashboard")}
                className="inline-flex items-center gap-2 text-lg cursor-pointer"
              >
                <BrandWordmark branding={branding} language={language} />
              </button>
            </div>

            {/* Theme switcher ONLY for Pro/VIP/Admin users */}
            {canSwitchTier && (
              <div className="grid grid-cols-3 gap-1 rounded-2xl bg-black/10 p-1">
                {tierOptions.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={tier === t.id}
                    onClick={() => props.onChangeTier(t.id)}
                    className={`rounded-xl py-1.5 text-[11px] font-extrabold transition cursor-pointer ${
                      tier === t.id
                        ? t.id === "vip"
                          ? "bg-[#F5C451] text-[#1A0E04]"
                          : t.id === "pro"
                            ? "bg-cyan-400 text-[#051019]"
                            : "bg-[#6CE52B] text-[#0B0D0C]"
                        : "opacity-65 hover:opacity-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}

            {/* STANDALONE LARGE JET-BLACK GOGGINS TAB */}
            <button
              type="button"
              onClick={() => props.onSelectTab("goggins")}
              className={`group flex w-full items-center justify-between gap-2 rounded-2xl bg-[#000000] px-4 py-3.5 text-white border transition-all cursor-pointer ${
                isGogginsActive
                  ? "border-red-500 shadow-[0_0_24px_rgba(220,38,38,0.4)] scale-[1.01]"
                  : "border-white/20 hover:border-red-500/70"
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                  <Skull className="h-4.5 w-4.5" />
                </span>
                <span className="text-start leading-tight min-w-0">
                  <span className="block text-sm font-black tracking-wide truncate">
                    GOGGINS
                  </span>
                  <span className="block text-[10px] font-bold text-red-400 truncate">
                    {isAr ? "لا أعذار" : isKu ? "هیچ بەهانەیەک نییە" : "STAY HARD"}
                  </span>
                </span>
              </span>
              <span className="shrink-0 rounded-full bg-red-600/20 px-2 py-0.5 font-mono text-[9px] font-black text-red-400">
                BLK
              </span>
            </button>

            <nav aria-label="Workspace navigation" className="space-y-0.5">
              {navItems.map((item) => {
                const { id, Icon } = item;
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => props.onSelectTab(id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                      active ? theme.activeNavClass : theme.inactiveNavClass
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{labelOf(item)}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className={`space-y-2 pt-4 border-t ${theme.borderSubtle}`}>
            {/* Profile Edit Quick Button */}
            {props.onOpenProfile && (
              <button
                type="button"
                onClick={props.onOpenProfile}
                className="flex w-full items-center gap-2.5 rounded-xl bg-black/8 dark:bg-white/10 px-3 py-2 text-xs font-bold hover:opacity-90 transition cursor-pointer"
              >
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={profile.name}
                    className="h-6 w-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <User className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">{profile.name}</span>
              </button>
            )}

            {/* 4-Way Language & Dialect Selector */}
            <select
              aria-label="Language and dialect"
              value={currentLangValue}
              onChange={(e) => handleLangSelect(e.target.value)}
              className="w-full rounded-xl bg-black/8 dark:bg-white/10 px-3 py-2 text-xs font-bold cursor-pointer focus:outline-none"
            >
              <option value="ku-sorani">کوردی (سۆرانی)</option>
              <option value="ku-badini">کوردی (بادینی)</option>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={props.onOpenAccessibility}
                aria-label={isKu ? "دەستگەیشتن" : "Accessibility"}
                className="inline-flex items-center justify-center rounded-xl bg-black/8 dark:bg-white/10 py-2 cursor-pointer"
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={props.onLogout}
                aria-label={isKu ? "دەرچوون" : "Sign out"}
                className="inline-flex items-center justify-center rounded-xl bg-rose-500/15 text-rose-500 py-2 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Compact Bar — Clean & Non-Crowded on Mobile with Visible Logout + Menu Drawer */}
          <header className={`sticky top-0 z-30 flex items-center justify-between gap-2 backdrop-blur-xl border-b px-3 sm:px-6 lg:px-8 h-16 max-w-full ${
            isGogginsActive ? "bg-black/95 border-red-600/30 text-white" : theme.headerBg
          }`}>
            <div className="flex items-center gap-2 min-w-0 shrink">
              <button
                type="button"
                onClick={() => props.onSelectTab("dashboard")}
                className="lg:hidden cursor-pointer truncate min-w-0"
              >
                <BrandWordmark branding={branding} language={language} className="text-sm sm:text-base" />
              </button>
              <h1 className="hidden lg:block font-display-kf text-lg font-extrabold truncate">
                {isGogginsActive ? "GOGGINS · STAY HARD" : activeNavObj ? labelOf(activeNavObj) : ""}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={props.onOpenNotifications}
                aria-label={isAr ? "الإشعارات" : isKu ? "ئاگادارکردنەوەکان" : "Notifications"}
                className="relative inline-flex items-center justify-center rounded-full bg-black/10 p-2 hover:opacity-80 transition cursor-pointer shrink-0"
              >
                <Bell className="h-4 w-4" />
                {props.unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -end-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white tabular-nums">
                    {props.unreadNotificationsCount > 9 ? "9+" : props.unreadNotificationsCount}
                  </span>
                )}
              </button>

              {!profile.onboardingComplete && (
                <button
                  type="button"
                  onClick={props.onOpenOnboarding}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-black/10 px-3 py-2 text-xs font-bold hover:opacity-80 transition cursor-pointer shrink-0"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{t(language, dialect, "setup_10q")}</span>
                </button>
              )}

              {/* VISIBLE Mobile Logout Button */}
              <button
                type="button"
                onClick={props.onLogout}
                aria-label={isAr ? "تسجيل الخروج" : isKu ? "چوونە دەرەوە" : "Sign out"}
                className="inline-flex lg:hidden items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/35 px-2.5 sm:px-3 py-1.5 text-[11px] font-extrabold text-rose-500 hover:bg-rose-500/25 transition cursor-pointer shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden xs:inline sm:inline">
                  {isAr ? "خروج" : isKu ? "دەرچوون" : "Logout"}
                </span>
              </button>

              {/* Mobile Menu Drawer Trigger (reveals ALL tabs without clipping) */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={isAr ? "فتح القائمة" : isKu ? "کردنەوەی هەموو تابەکان" : "Open all tabs menu"}
                className={`inline-flex lg:hidden items-center justify-center rounded-full p-2 cursor-pointer shrink-0 ${
                  isGogginsActive
                    ? "bg-red-600/20 text-red-400 border border-red-500/40"
                    : "bg-black/10 hover:opacity-80"
                }`}
              >
                <Menu className="h-4.5 w-4.5" />
              </button>
            </div>
          </header>

          {/* Persistent Background Audio Mini Bar (hidden when no track loaded) */}
          <GlobalMiniAudioBar language={language} />

          {/* Mobile Quick Tab Strip (compact + All Tabs pill so nothing ever disappears) */}
          <nav
            aria-label="Mobile workspace tabs"
            className={`lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full px-3 py-2 border-b ${theme.borderSubtle} ${
              isGogginsActive ? "bg-black text-white" : theme.headerBg
            }`}
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex items-center gap-1 rounded-full bg-black/10 dark:bg-white/10 border border-current/15 px-3 py-1.5 text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Menu className="h-3 w-3" />
              <span>{isAr ? "الكل" : isKu ? "هەموو تابەکان" : "All Tabs"}</span>
            </button>
            <button
              type="button"
              onClick={() => props.onSelectTab("goggins")}
              className={`inline-flex items-center gap-1.5 rounded-full bg-[#000000] border px-3.5 py-1.5 text-[11px] font-black text-white whitespace-nowrap shrink-0 cursor-pointer ${
                isGogginsActive ? "border-red-500 shadow-[0_0_16px_rgba(220,38,38,0.45)]" : "border-white/25"
              }`}
            >
              <Skull className="h-3 w-3 text-red-500" />
              <span>GOGGINS</span>
            </button>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => props.onSelectTab(item.id)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id ? theme.activeNavClass : "bg-black/10 opacity-80"
                }`}
              >
                {labelOf(item)}
              </button>
            ))}
          </nav>

          {/* Mobile Slide-Over Navigation Drawer — Shows ALL tabs, Profile, Settings, Language, & Logout */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setMobileMenuOpen(false)}
                  className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
                />
                <motion.div
                  initial={{ x: language === "en" ? "100%" : "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: language === "en" ? "100%" : "-100%" }}
                  transition={{ type: "spring", stiffness: 320, damping: 32 }}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Mobile navigation menu"
                  className={`fixed inset-y-0 ${
                    language === "en" ? "right-0 border-s" : "left-0 border-e"
                  } z-50 w-[86vw] max-w-[330px] flex flex-col justify-between p-4 lg:hidden ${
                    isGogginsActive
                      ? "bg-[#050505] text-white border-red-600/40"
                      : `${theme.sidebarBg} shadow-2xl`
                  }`}
                >
                  {/* Drawer Header */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-current/10">
                    <BrandWordmark branding={branding} language={language} className="text-base" />
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label={isKu ? "داخستن" : "Close"}
                      className="rounded-full bg-black/10 dark:bg-white/10 p-2 cursor-pointer"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  {/* Scrollable Drawer Body */}
                  <div className="flex-1 overflow-y-auto py-3 space-y-3">
                    {/* Profile Card */}
                    {props.onOpenProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          props.onOpenProfile?.();
                        }}
                        className="w-full flex items-center gap-3 rounded-2xl bg-black/10 dark:bg-white/10 p-3 text-start cursor-pointer"
                      >
                        {profile.avatarDataUrl ? (
                          <img
                            src={profile.avatarDataUrl}
                            alt={profile.name}
                            className="h-10 w-10 rounded-full object-cover shrink-0 border border-[#6CE52B]/60"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6CE52B]/20 text-[#389E0D] font-bold">
                            {profile.name.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold truncate">{profile.name}</p>
                          <p className="text-[11px] opacity-65 truncate" dir="ltr">{profile.email}</p>
                        </div>
                        <User className="h-4 w-4 opacity-60 shrink-0" />
                      </button>
                    )}

                    {/* Standalone GOGGINS Button */}
                    <button
                      type="button"
                      onClick={() => selectTabAndClose("goggins")}
                      className={`w-full flex items-center justify-between rounded-2xl bg-[#000000] border px-4 py-3 text-xs font-black text-white cursor-pointer ${
                        isGogginsActive
                          ? "border-red-500 shadow-[0_0_20px_rgba(220,38,38,0.45)]"
                          : "border-red-500/40"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Skull className="h-4 w-4 text-red-500" />
                        <span>GOGGINS · STAY HARD</span>
                      </span>
                      <span className="rounded-full bg-red-600 px-2 py-0.5 text-[9px]">OS</span>
                    </button>

                    {/* ALL Workspace Tabs (guaranteed visible) */}
                    <div className="space-y-1">
                      {navItems.map(({ id, key, Icon }) => {
                        const active = activeTab === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => selectTabAndClose(id)}
                            className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold transition cursor-pointer ${
                              active ? theme.activeNavClass : "hover:bg-black/10 dark:hover:bg-white/10 opacity-85"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{labelOf({ key })}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Tier Switcher ONLY for Pro/VIP/Admin */}
                    {canSwitchTier && (
                      <div className="pt-2 border-t border-current/10 space-y-1.5">
                        <p className="text-[10px] font-bold opacity-60 px-1">
                          {isKu ? "ڕووکاری ئەپ" : "App Theme"}
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {tierOptions.map((tOpt) => (
                            <button
                              key={tOpt.id}
                              type="button"
                              onClick={() => props.onChangeTier(tOpt.id)}
                              className={`rounded-xl py-2 text-xs font-extrabold cursor-pointer ${
                                tier === tOpt.id
                                  ? tOpt.id === "vip"
                                    ? "bg-[#F5C451] text-[#1A0E04]"
                                    : tOpt.id === "pro"
                                      ? "bg-cyan-400 text-[#051019]"
                                      : "bg-[#6CE52B] text-[#0B0D0C]"
                                  : "bg-black/10 dark:bg-white/10 opacity-75"
                              }`}
                            >
                              {tOpt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Language + Accessibility + 10Q */}
                    <div className="pt-2 border-t border-current/10 space-y-2">
                      <select
                        aria-label="Language"
                        value={currentLangValue}
                        onChange={(e) => handleLangSelect(e.target.value)}
                        className="w-full rounded-xl bg-black/10 dark:bg-white/10 px-3 py-2.5 text-xs font-bold cursor-pointer"
                      >
                        <option value="ku-sorani">کوردی — سۆرانی</option>
                        <option value="ku-badini">کوردی — بادینی</option>
                        <option value="ar">العربية</option>
                        <option value="en">English</option>
                      </select>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            props.onOpenAccessibility();
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-black/10 dark:bg-white/10 py-2.5 text-xs font-bold cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>{isKu ? "دەستگەیشتن" : "Display"}</span>
                        </button>
                        {!profile.onboardingComplete && (
                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              props.onOpenOnboarding();
                            }}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-black/10 dark:bg-white/10 py-2.5 text-xs font-bold cursor-pointer"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            <span>{t(language, dialect, "setup_10q")}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Sticky Prominent Logout Footer */}
                  <div className="pt-3 border-t border-current/10">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        props.onLogout();
                      }}
                      className="w-full flex items-center justify-center gap-2 rounded-2xl bg-rose-600 text-white py-3 text-sm font-extrabold shadow-lg hover:bg-rose-700 transition cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{isAr ? "تسجيل الخروج" : isKu ? "چوونە دەرەوە (Logout)" : "Sign Out"}</span>
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          <main className="flex-1 min-w-0 w-full max-w-6xl mx-auto overflow-x-hidden p-3 sm:p-6 lg:p-8 pb-28 lg:pb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="min-w-0 w-full"
              >
                {renderMainContent()}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Clean, Solid Mobile Bottom Navigation Bar (5 clear slots incl. GOGGINS & Menu/More) */}
          <nav
            aria-label="Quick bottom navigation"
            className={`lg:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t px-1.5 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-2xl ${
              isGogginsActive ? "bg-black/95 border-red-600/40 text-white" : theme.headerBg
            }`}
          >
            {(
              [
                { id: "dashboard" as NavTab, label: t(language, dialect, "mob_home"), Icon: LayoutDashboard },
                { id: "ai" as NavTab, label: t(language, dialect, "mob_doctor"), Icon: Bot },
                { id: "goggins" as NavTab, label: "GOGGINS", Icon: Skull },
                { id: "foods" as NavTab, label: t(language, dialect, "mob_foods"), Icon: Utensils },
              ] as const
            ).map((item) => {
              const { id, Icon, label } = item;
              const active = activeTab === id;
              const isGog = id === "goggins";
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => props.onSelectTab(id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition cursor-pointer ${
                    isGog
                      ? active
                        ? "bg-red-600 text-white"
                        : "bg-black text-red-400 border border-red-500/35"
                      : active
                        ? "opacity-100"
                        : "opacity-65"
                  }`}
                  style={!isGog && active ? { color: theme.accentHex } : undefined}
                >
                  <Icon className="h-4 w-4" />
                  <span className="truncate max-w-full px-0.5">{label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold opacity-80 hover:opacity-100 transition cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              <span className="truncate max-w-full px-0.5">
                {isAr ? "المزيد" : isKu ? "زیاتر" : "More"}
              </span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
