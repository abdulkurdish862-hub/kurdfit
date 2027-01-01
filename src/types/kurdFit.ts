export type AppLanguage = "ku" | "en" | "ar";
export type KurdishDialect = "sorani" | "badini";
export type FontScaleLevel = "normal" | "large" | "xlarge" | "xxlarge";
export type GenderType = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "athlete";
export type GoalType = "keto_cut" | "recomp" | "muscle_gain" | "fasting" | "maintain";
export type TierMode = "standard" | "pro" | "vip";
export type AuthRole = "user" | "admin";

export type DoctorMood =
  | "idle"
  | "happy"
  | "laugh"
  | "proud"
  | "solo"
  | "listening"
  | "thinking"
  | "streaming"
  | "searching"
  | "reading"
  | "working"
  | "coding"
  | "running"
  | "computer"
  | "controlling"
  | "waiting"
  | "blocked"
  | "completed"
  | "failed"
  | "sleeping"
  | "waking"
  | "music"
  | "alert"
  | "workout"
  | "keto_ok"
  | "keto_warn";

export type CloudeeMood = DoctorMood;

export type NavTab =
  | "dashboard"
  | "ai"
  | "workout"
  | "goggins"
  | "foods"
  | "fasting_gym"
  | "planner"
  | "analytics"
  | "features_100"
  | "help"
  | "about"
  | "vip"
  | "admin";

export interface BrandingConfig {
  logoTextKu: string;
  logoTextEn: string;
  logoTextAr: string;
  fontStyle: "display" | "editorial" | "mono" | "classic";
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  provider: "email" | "google" | "apple" | "passkey" | "guest";
  goals: string[];
  rememberMe: boolean;
  createdAt: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: AuthRole;
  tier: TierMode;
  bio?: string;
  avatarDataUrl?: string | null;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  gender: GenderType;
  activityLevel: ActivityLevel;
  goal: GoalType;
  fastingSchedule: "none" | "16_8" | "18_6" | "20_4" | "omad" | "ramadan";
  dietStyle: "keto" | "low_carb" | "high_protein" | "carnivore" | "balanced";
  trainingDaysPerWeek: number;
  ramadanMode: boolean;
  dailyCalorieGoal: number;
  dailyProteinGoalG: number;
  dailyFatGoalG: number;
  dailyNetCarbLimitG: number;
  dailyWaterGoalMl: number;
  xp: number;
  streakDays: number;
  onboardingComplete: boolean;
  isPro: boolean;
  freeProUntilIso?: string | null;
  liteTrialUsed?: boolean;
  liteTrialUntilIso?: string | null;
  gogginsTrialUsed?: boolean;
  gogginsTrialUntilIso?: string | null;
  bannedUntilIso?: string | null;
  banReason?: string;
  activeDateKey?: string | null;
  isOnline?: boolean | null;
  lastSeenIso?: string | null;
  deviceLabel?: string | null;
  todayCalories?: number | null;
  todayNetCarbsG?: number | null;
}

export interface MealEntry {
  id: string;
  nameKu: string;
  nameEn: string;
  slot: "breakfast" | "lunch" | "dinner" | "snack" | "suhoor" | "iftar";
  calories: number;
  proteinG: number;
  fatG: number;
  netCarbsG: number;
  isKeto: boolean;
  timestamp: string;
}

export interface DailyLogEntry {
  dateKey: string;
  caloriesEaten: number;
  calorieGoal: number;
  caloriesRemaining: number;
  proteinG: number;
  fatG: number;
  netCarbsG: number;
  netCarbLimitG: number;
  waterMl: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  mealsCount: number;
  mealsSummary: string;
  savedAtIso: string;
}

export interface AdminLiveUserRecord {
  uid: string;
  name: string;
  email: string;
  role: "user" | "admin";
  tier: TierMode;
  isPro: boolean;
  onboardingComplete: boolean;
  isOnline: boolean;
  lastSeenIso: string | null;
  deviceLabel: string;
  todayCalories: number;
  dailyCalorieGoal: number;
  todayNetCarbsG: number;
  waterMl: number;
  streakDays: number;
  xp: number;
  bannedUntilIso?: string | null;
  banReason?: string;
  goal?: GoalType;
  age?: number;
  weightKg?: number;
  targetWeightKg?: number;
}

export type AiActionType =
  | "log_meal"
  | "update_daily_log"
  | "update_profile"
  | "set_dialect"
  | "set_language"
  | "set_accessibility"
  | "set_tier_preview"
  | "toggle_ramadan"
  | "navigate_tab"
  | "open_profile"
  | "open_accessibility"
  | "open_daily_reward"
  | "open_admin";

export interface AiActionProposal {
  type: AiActionType;
  label: string;
  payload?: {
    name?: string;
    nameEn?: string;
    calories?: number;
    proteinG?: number;
    fatG?: number;
    netCarbsG?: number;
    slot?: MealEntry["slot"];
    addWaterMl?: number;
    tab?: NavTab;
    dialect?: KurdishDialect;
    language?: AppLanguage;
    fontScale?: FontScaleLevel;
    boldText?: boolean;
    highContrast?: boolean;
    dailyCalorieGoal?: number;
    dailyProteinGoalG?: number;
    dailyFatGoalG?: number;
    dailyNetCarbLimitG?: number;
    dailyWaterGoalMl?: number;
    weightKg?: number;
    targetWeightKg?: number;
    userName?: string;
    ramadanMode?: boolean;
    tier?: TierMode;
    isPro?: boolean;
  };
}

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  auraLine?: string;
  followUpQuestions?: string[];
  actions?: AiActionProposal[];
  actionsApplied?: boolean;
  timestamp: string;
  isError?: boolean;
  errorKind?: string;
  retryPrompt?: string;
  mood?: DoctorMood;
}

export interface AccessibilitySettings {
  fontScale: FontScaleLevel;
  boldText: boolean;
  highContrast: boolean;
}

export interface FoodItem {
  id: string;
  nameSorani: string;
  nameBadini: string;
  nameEn: string;
  nameAr?: string;
  ingredientsKu?: string;
  category: "grill" | "protein" | "mezze" | "breakfast" | "dairy" | "drinks" | "stews" | "bread" | "sweets";
  servingLabelKu: string;
  servingLabelEn: string;
  calories: number;
  proteinG: number;
  fatG: number;
  netCarbsG: number;
  isKeto: boolean;
  ketoTipKu: string;
  ketoTipEn: string;
  imageUrl?: string;
}

export interface BeginnerExercise {
  id: string;
  nameKu: string;
  nameEn: string;
  muscleGroupKu: string;
  muscleGroupEn: string;
  setsReps: string;
  restSec: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  formCuesKu: string[];
  formCuesEn: string[];
  mistakeKu: string;
  mistakeEn: string;
}

export interface LegacyNote {
  id: string;
  title: string;
  date: string;
}

export interface FeatureItem {
  id: number;
  category: "nutrition" | "keto_fasting" | "gym" | "recovery" | "mindset";
  titleKu: string;
  titleEn: string;
  descKu: string;
  descEn: string;
  isPro: boolean;
  actionTab: NavTab;
}

export interface SocialLinkItem {
  id: string;
  platform: "instagram" | "tiktok" | "youtube" | "telegram" | "x" | "github" | "website" | "other";
  label: string;
  handle: string;
  url: string;
  order?: number;
  visible?: boolean;
}

export interface ProjectLinkItem {
  id: string;
  titleKu: string;
  titleEn: string;
  descKu: string;
  descEn: string;
  url: string;
  tag: string;
  category?: string;
  order?: number;
  visible?: boolean;
}

export interface AdminPushRecord {
  id: string;
  title: string;
  body: string;
  audience: "all" | "pro" | "vip" | "token";
  targetCount: number;
  status: "queued_local" | "delivered" | "failed" | "skipped";
  createdAt: string;
}

export interface DailyRewardState {
  winsCount: number;
  totalAttempts: number;
  lastPlayedAt: string | null;
  lastWonBoxIndex: number | null;
  usedWinningBoxIndices?: number[];
  lastResult: "win" | "miss" | null;
  freeProUnlockedCount: number;
}

export interface TenQuestionAnswers {
  age: number;
  gender: GenderType;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  goal: GoalType;
  activityLevel: ActivityLevel;
  fastingSchedule: "none" | "16_8" | "18_6" | "20_4" | "omad" | "ramadan";
  dietStyle: "keto" | "low_carb" | "high_protein" | "carnivore" | "balanced";
  trainingDaysPerWeek: number;
  focusTrack?: "keto_gym" | "goggins" | "both";
}

export interface SecurityAuditLog {
  id: string;
  event: string;
  severity: "info" | "warn" | "critical";
  ip: string;
  timestamp: string;
  detail: string;
  prevHash?: string;
  entryHash?: string;
}

export interface PromoBannerConfig {
  active: boolean;
  discountType: "percent" | "fixed";
  discountValue: number;
  code: string;
  expiresAtIso: string;
  durationHours: number;
  maxUses: number;
  usedCount: number;
  maxUsesPerUser: number;
  labelKu: string;
  labelEn: string;
}

export interface AppNotificationItem {
  id: string;
  title: string;
  body: string;
  kind: "public" | "vip" | "admin_alert" | "system";
  targetUid: string | "all" | "admin";
  createdAt: string;
}

export interface HelpTicketMessage {
  id: string;
  sender: "user" | "doctor" | "admin";
  text: string;
  timestamp: string;
}

export interface HelpTicket {
  id: string;
  userEmail: string;
  userName: string;
  category: "general" | "keto" | "billing" | "account" | "bug" | "urgent";
  subject: string;
  status: "answered_by_doctor" | "pending_admin" | "closed_by_admin";
  messages: HelpTicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export type AdminTabId =
  | "overview"
  | "users_onboarding"
  | "referrals"
  | "payments_packages"
  | "showcase"
  | "apk_connectivity"
  | "bans_broadcast";

export interface AdminUserRecord {
  uid: string;
  displayName: string;
  email: string;
  role: "user" | "admin";
  onboarded: boolean;
  onboardingAnswers: Partial<TenQuestionAnswers>;
  isVip: boolean;
  vipUntil?: string | null;
  banned: boolean;
  banReason?: string;
  bannedUntilIso?: string | null;
  referralCode?: string;
  referralLocked?: boolean;
  referralDiscountPercent?: number;
  referredByCode?: string;
  createdAt: string;
}

export interface ReferralCodeRecord {
  code: string;
  ownerUid: string;
  ownerEmail: string;
  totalUses: number;
  maxUses: number;
  maxUsesPerUser?: number;
  locked: boolean;
  rewardPercent: number;
  createdAt: string;
}

export interface ReferralRedemptionRecord {
  id: string;
  code: string;
  ownerUid: string;
  buyerUid: string;
  buyerEmail: string;
  discountPercent: number;
  createdAt: string;
}

export type PaymentMethodId =
  | "fib"
  | "fastpay"
  | "zaincash"
  | "asiahawala"
  | "bank_transfer"
  | "card"
  | "digital_link";

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  labelKu: string;
  enabled: boolean;
  accountInfo: string;
  instructionsKu: string;
}

export interface MembershipPackageConfig {
  id: string;
  titleKu: string;
  subtitleKu: string;
  tier?: "lite" | "pro" | "vip";
  durationDays: number;
  priceIqd: number;
  featuresKu?: string[];
  discountActive: boolean;
  discountType: "percent" | "fixed";
  discountValue: number;
  discountLabelKu: string;
  enabledMethods: PaymentMethodId[];
}

export interface DiscountCodeRecord {
  id: string;
  code: string;
  description: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  active: boolean;
  maxUses: number;
  usedCount: number;
  maxUsesPerUser: number;
  expiresAtIso: string;
  createdAt: string;
}

export interface PaymentRequestRecord {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  packageId: string;
  packageTitleKu: string;
  durationDays: number;
  method: PaymentMethodId;
  amountOriginalIqd: number;
  amountFinalIqd: number;
  discountCode?: string;
  referenceText: string;
  screenshotName?: string;
  screenshotDataUrl?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  note?: string;
}

export interface CommunityPostRecord {
  id: string;
  authorUid: string;
  authorName: string;
  category: string;
  text: string;
  likes: number;
  createdAt: string;
}

export interface BanReportRecord {
  id: string;
  uid: string;
  email: string;
  message: string;
  status: "open" | "resolved";
  createdAt: string;
}
