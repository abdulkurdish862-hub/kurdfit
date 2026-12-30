import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Bot,
  Utensils,
  Dumbbell,
  Flame,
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
  ScanEye,
  Info,
  ShieldCheck,
  Gift,
  LogOut,
  Bell,
  User,
  FileImage,
} from "lucide-react";
import { calculateLevelFromXp } from "../utils/ketoMath";
import { TIER_THEMES } from "../utils/tierThemes";
import { isAdminEmail } from "../utils/authSecurity";
import { t, type DictKey } from "../utils/i18n";
import { useGlobalAudio } from "../contexts/AudioPlayerContext";
import type {
  AiActionProposal,
  AppLanguage,
  AppNotificationItem,
  BrandingConfig,
  FearEntry,
  FoodItem,
  GogginsCookie,
  GogginsPackageConfig,
  HelpTicket,
  KurdishDialect,
  MealEntry,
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
import { GogginsGymView } from "./GogginsGymView";
import { FastingAnalyticsView } from "./FastingAnalyticsView";
import { FeaturesCommunityVipView } from "./FeaturesCommunityVipView";
import { CameraWorkoutTrackerView } from "./CameraWorkoutTrackerView";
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
  totalCalories: number;
  totalProteinG: number;
  totalFatG: number;
  totalNetCarbsG: number;
  waterMl: number;
  sleepHours: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  cookies: GogginsCookie[];
  fears: FearEntry[];
  penaltyPushups: number;
  gogginsUnlocked?: boolean;
  socialLinks: SocialLinkItem[];
  projects: ProjectLinkItem[];
  promoBanner: PromoBannerConfig;
  notifications: AppNotificationItem[];
  packages?: GogginsPackageConfig[];
  paymentMethods?: PaymentMethodConfig[];
  paymentRequests?: PaymentRequestRecord[];
  helpTickets?: HelpTicket[];
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
  onSaveBranding?: (next: BrandingConfig) => void;
  onSavePackages?: (next: GogginsPackageConfig[]) => void;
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
  onAddCookie: (title: string) => void;
  onDeleteCookie: (id: string) => void;
  onAddFear: (fear: string, counterAction: string) => void;
  onToggleFear: (id: string) => void;
  onUpdatePenaltyPushups: (delta: number) => void;
  onCompleteWorkout: () => void;
  onUpdateBioMetrics: (glucose: number, ketones: number) => void;
  onToggleRamadan: () => void;
  onTogglePro: () => void;
}

const BASE_NAV_ITEMS: Array<{
  id: NavTab;
  key: DictKey;
  Icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", key: "nav_dashboard", Icon: LayoutDashboard },
  { id: "ai", key: "nav_ai", Icon: Bot },
  { id: "camera_tracker", key: "nav_camera", Icon: ScanEye },
  { id: "foods", key: "nav_foods", Icon: Utensils },
  { id: "fasting_gym", key: "nav_fasting", Icon: Timer },
  { id: "gym_guide", key: "nav_gym_guide", Icon: Dumbbell },
  { id: "goggins", key: "nav_goggins", Icon: Flame },
  { id: "planner", key: "nav_planner", Icon: Calendar },
  { id: "analytics", key: "nav_analytics", Icon: BarChart3 },
  { id: "features_100", key: "nav_tools", Icon: Grid2x2 },
  { id: "help", key: "nav_help", Icon: LifeBuoy },
  { id: "about", key: "nav_about", Icon: Info },
  { id: "vip", key: "nav_vip", Icon: Crown },
];

export function AppWorkspace(props: AppWorkspaceProps) {
  const { activeTab, language, dialect, tier, profile, meals } = props;
  const audio = useGlobalAudio();
  const isKu = language === "ku";
  const isAr = language === "ar";
  const theme = TIER_THEMES[tier];
  const levelInfo = calculateLevelFromXp(profile.xp);
  const canSeeAdmin = profile.role === "admin" || isAdminEmail(profile.email);
  // Strict: Free users MUST NOT see or switch theme tiers (STD / PRO / VIP)
  const canSwitchTier = profile.isPro || canSeeAdmin;
  const branding = props.branding || DEFAULT_BRANDING;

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
        />
      );
    }

    if (activeTab === "camera_tracker") {
      return (
        <CameraWorkoutTrackerView
          language={language}
          onLogCompletedSession={() => props.onCompleteWorkout()}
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

    if (activeTab === "goggins" || activeTab === "gym_guide") {
      return (
        <GogginsGymView
          mode={activeTab}
          language={language}
          dialect={dialect}
          userAge={profile.age}
          streakDays={profile.streakDays}
          cookies={props.cookies}
          fears={props.fears}
          penaltyPushups={props.penaltyPushups}
          onAddCookie={props.onAddCookie}
          onDeleteCookie={props.onDeleteCookie}
          onAddFear={props.onAddFear}
          onToggleFear={props.onToggleFear}
          onUpdatePenaltyPushups={props.onUpdatePenaltyPushups}
          onCompleteWorkout={props.onCompleteWorkout}
          onOpenCamera={() => props.onSelectTab("camera_tracker")}
          gogginsUnlocked={props.gogginsUnlocked ?? canSeeAdmin}
          gogginsTrialUsed={Boolean(profile.gogginsTrialUsed)}
          onClaimGogginsTrial={props.onClaimGogginsTrial}
          onOpenVip={() => props.onSelectTab("vip")}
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
      </div>
    );
  };

  const tierOptions: Array<{ id: TierMode; label: string }> = [
    { id: "standard", label: "STD" },
    { id: "pro", label: "PRO" },
    { id: "vip", label: "VIP" },
  ];

  const activeNavObj = navItems.find((n) => n.id === activeTab);

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${theme.pageBg}`}>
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
          {/* Top Compact Bar */}
          <header className={`sticky top-0 z-30 flex items-center justify-between gap-2 backdrop-blur-xl border-b px-4 sm:px-8 h-16 ${theme.headerBg}`}>
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => props.onSelectTab("dashboard")}
                className="lg:hidden cursor-pointer"
              >
                <BrandWordmark branding={branding} language={language} className="text-base" />
              </button>
              <h1 className="hidden sm:block font-display-kf text-base sm:text-lg font-extrabold truncate">
                {activeNavObj ? labelOf(activeNavObj) : ""}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Compact mobile tier switcher ONLY for Pro/VIP/Admin */}
              {canSwitchTier && (
                <div className="flex lg:hidden items-center gap-0.5 rounded-full bg-black/10 p-0.5">
                  {tierOptions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => props.onChangeTier(t.id)}
                      className={`rounded-full px-2 py-1 text-[10px] font-extrabold cursor-pointer ${
                        tier === t.id
                          ? t.id === "vip"
                            ? "bg-[#F5C451] text-[#1A0E04]"
                            : t.id === "pro"
                              ? "bg-cyan-400 text-[#051019]"
                              : "bg-[#6CE52B] text-[#0B0D0C]"
                          : "opacity-65"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={props.onOpenNotifications}
                aria-label={isAr ? "الإشعارات" : isKu ? "ئاگادارکردنەوەکان" : "Notifications"}
                className="relative inline-flex items-center justify-center rounded-full bg-black/10 p-2 hover:opacity-80 transition cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {props.unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -end-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white tabular-nums">
                    {props.unreadNotificationsCount > 9 ? "9+" : props.unreadNotificationsCount}
                  </span>
                )}
              </button>

              {props.onOpenProfile && (
                <button
                  type="button"
                  onClick={props.onOpenProfile}
                  aria-label={isAr ? "تعديل الملف" : isKu ? "دەستکاریی پڕۆفایل" : "Edit profile"}
                  className="inline-flex lg:hidden items-center justify-center rounded-full bg-black/10 p-1.5 cursor-pointer"
                >
                  {profile.avatarDataUrl ? (
                    <img
                      src={profile.avatarDataUrl}
                      alt={profile.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={props.onOpenAccessibility}
                aria-label={isKu ? "دەستگەیشتن" : "Accessibility"}
                className="inline-flex items-center justify-center rounded-full bg-black/10 p-2 cursor-pointer lg:hidden"
              >
                <Eye className="h-4 w-4" />
              </button>

              {!profile.onboardingComplete && (
                <button
                  type="button"
                  onClick={props.onOpenOnboarding}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/10 px-3 py-2 text-xs font-bold hover:opacity-80 transition cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {t(language, dialect, "setup_10q")}
                  </span>
                </button>
              )}

              <select
                aria-label="Language"
                value={currentLangValue}
                onChange={(e) => handleLangSelect(e.target.value)}
                className="lg:hidden rounded-full bg-black/10 px-2 py-1.5 text-[11px] font-bold cursor-pointer"
              >
                <option value="ku-sorani">سۆرانی</option>
                <option value="ku-badini">بادینی</option>
                <option value="ar">عربي</option>
                <option value="en">EN</option>
              </select>
            </div>
          </header>

          {/* Persistent Background Audio Mini Bar (hidden when no track loaded) */}
          <GlobalMiniAudioBar language={language} />

          {/* Scrollable horizontal tabs on mobile */}
          <nav
            aria-label="Mobile workspace tabs"
            className={`lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar px-4 py-2.5 border-b ${theme.borderSubtle} ${theme.headerBg}`}
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => props.onSelectTab(item.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id ? theme.activeNavClass : "bg-black/10 opacity-75"
                }`}
              >
                {labelOf(item)}
              </button>
            ))}
          </nav>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-6xl w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                {renderMainContent()}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Clean, Solid Mobile Bottom Navigation Bar */}
          <nav
            aria-label="Quick bottom navigation"
            className={`lg:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t px-2 py-2 backdrop-blur-2xl ${theme.headerBg}`}
          >
            {(
              [
                { id: "dashboard", key: "mob_home" as DictKey, Icon: LayoutDashboard },
                { id: "ai", key: "mob_doctor" as DictKey, Icon: Bot },
                { id: "camera_tracker", key: "mob_cam" as DictKey, Icon: ScanEye },
                { id: "foods", key: "mob_foods" as DictKey, Icon: Utensils },
                { id: "goggins", key: "mob_goggins" as DictKey, Icon: Flame },
              ] as const
            ).map((item) => {
              const { id, Icon } = item;
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => props.onSelectTab(id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition cursor-pointer ${
                    active ? "opacity-100" : "opacity-60"
                  }`}
                  style={active ? { color: theme.accentHex } : undefined}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span>{labelOf(item)}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
