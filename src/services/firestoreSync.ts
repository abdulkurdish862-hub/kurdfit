import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type FieldValue,
  type Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db, handleFirestoreError, isFirestoreOfflineError, OperationType } from "../firebase";
import { ADMIN_EMAIL } from "../utils/authSecurity";
import { DEFAULT_REWARD_STATE } from "../utils/dailyReward";
import { detectDeviceLabel, isUserOnlineNow } from "../utils/dailyRollover";
import type {
  AccessibilitySettings,
  AdminLiveUserRecord,
  AppLanguage,
  AppNotificationItem,
  DailyLogEntry,
  DailyRewardState,
  KurdishDialect,
  MealEntry,
  ProjectLinkItem,
  PromoBannerConfig,
  SocialLinkItem,
  UserProfile,
} from "../types/kurdFit";

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 120);
  if (cleaned && SAFE_ID_RE.test(cleaned)) return cleaned;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function clampStr(val: string | undefined | null, fallback: string, maxLen: number): string {
  const s = (val ?? "").trim();
  return (s || fallback).slice(0, maxLen);
}

function clampNum(val: number | undefined, fallback: number, min: number, max: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function sanitizeUrl(raw: string): string {
  const t = raw.trim().slice(0, 300);
  if (/^https?:\/\//i.test(t)) return t;
  return "https://instagram.com/a.b.k.9";
}

function oneOf<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

const VALID_TIERS = ["standard", "pro", "vip"] as const;
const VALID_ACTIVITY = ["sedentary", "light", "moderate", "active", "athlete"] as const;
const VALID_GOALS = ["keto_cut", "recomp", "muscle_gain", "fasting", "maintain"] as const;
const VALID_FASTING = ["none", "16_8", "18_6", "20_4", "omad", "ramadan"] as const;
const VALID_DIETS = ["keto", "low_carb", "high_protein", "carnivore", "balanced"] as const;
const VALID_LANGUAGES = ["ku", "ar", "en"] as const;
const VALID_DIALECTS = ["sorani", "badini"] as const;
const VALID_FONT_SCALES = ["normal", "large", "xlarge", "xxlarge"] as const;

function sanitizeBoxIndices(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (const item of raw) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= 0 && n <= 4 && !out.includes(n)) {
      out.push(n);
    }
    if (out.length >= 10) break;
  }
  return out;
}

function sanitizeOptStr(val: string | undefined | null, maxLen: number): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeProfileFields(profile: UserProfile, meta: ProfileMetaState) {
  return {
    name: clampStr(profile.name, "ئەندامی کورد فیت", 80),
    tier: oneOf(profile.tier, VALID_TIERS, "standard"),
    age: clampNum(profile.age, 26, 10, 120),
    heightCm: clampNum(profile.heightCm, 175, 90, 260),
    weightKg: clampNum(profile.weightKg, 78, 25, 350),
    targetWeightKg: clampNum(profile.targetWeightKg, 72, 25, 350),
    gender: profile.gender === "female" ? "female" : "male",
    activityLevel: oneOf(profile.activityLevel, VALID_ACTIVITY, "moderate"),
    goal: oneOf(profile.goal, VALID_GOALS, "keto_cut"),
    fastingSchedule: oneOf(profile.fastingSchedule, VALID_FASTING, "16_8"),
    dietStyle: oneOf(profile.dietStyle, VALID_DIETS, "keto"),
    trainingDaysPerWeek: clampNum(profile.trainingDaysPerWeek, 4, 0, 7),
    ramadanMode: Boolean(profile.ramadanMode),
    onboardingComplete: Boolean(profile.onboardingComplete),
    isPro: Boolean(profile.isPro),
    dailyCalorieGoal: clampNum(profile.dailyCalorieGoal, 2150, 800, 10000),
    dailyProteinGoalG: clampNum(profile.dailyProteinGoalG, 150, 20, 600),
    dailyFatGoalG: clampNum(profile.dailyFatGoalG, 150, 10, 600),
    dailyNetCarbLimitG: clampNum(profile.dailyNetCarbLimitG, 20, 0, 500),
    dailyWaterGoalMl: clampNum(profile.dailyWaterGoalMl, 2800, 500, 12000),
    xp: clampNum(profile.xp, 0, 0, 10000000),
    streakDays: clampNum(profile.streakDays, 0, 0, 10000),
    waterMl: clampNum(meta.waterMl, 0, 0, 25000),
    ketoneMmol: clampNum(meta.ketoneMmol, 0, 0, 20),
    glucoseMgDl: clampNum(meta.glucoseMgDl, 0, 0, 600),
    penaltyPushups: clampNum(meta.penaltyPushups ?? 0, 0, 0, 100000),
    language: oneOf(meta.language, VALID_LANGUAGES, "ku"),
    dialect: oneOf(meta.dialect, VALID_DIALECTS, "sorani"),
    fontScale: oneOf(meta.accessibility.fontScale, VALID_FONT_SCALES, "normal"),
    boldText: Boolean(meta.accessibility.boldText),
    highContrast: Boolean(meta.accessibility.highContrast),
    readNotificationIds: Array.isArray(meta.readNotificationIds)
      ? meta.readNotificationIds
          .filter((x) => typeof x === "string" && x.length > 0)
          .slice(0, 100)
          .map((x) => x.slice(0, 80))
      : [],
    freeProUntilIso: sanitizeOptStr(profile.freeProUntilIso, 40),
    bio: sanitizeOptStr(profile.bio, 280),
    avatarDataUrl: sanitizeOptStr(profile.avatarDataUrl, 650000),
    liteTrialUsed: Boolean(profile.liteTrialUsed),
    liteTrialUntilIso: sanitizeOptStr(profile.liteTrialUntilIso, 40),
    gogginsTrialUsed: Boolean(profile.gogginsTrialUsed),
    gogginsTrialUntilIso: sanitizeOptStr(profile.gogginsTrialUntilIso, 40),
    activeDateKey: sanitizeOptStr(meta.activeDateKey ?? profile.activeDateKey, 12),
    isOnline: typeof meta.isOnline === "boolean" ? meta.isOnline : undefined,
    lastSeenIso: sanitizeOptStr(meta.lastSeenIso ?? profile.lastSeenIso, 40),
    deviceLabel: sanitizeOptStr(meta.deviceLabel ?? profile.deviceLabel, 60),
    todayCalories:
      typeof meta.todayCalories === "number"
        ? clampNum(Math.round(meta.todayCalories), 0, 0, 25000)
        : undefined,
    todayNetCarbsG:
      typeof meta.todayNetCarbsG === "number"
        ? clampNum(Math.round(meta.todayNetCarbsG * 10) / 10, 0, 0, 2000)
        : undefined,
  };
}

export interface HydratedWorkspaceData {
  profile: UserProfile;
  meals: MealEntry[];
  dailyLogs: DailyLogEntry[];
  rewardState: DailyRewardState;
  waterMl: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  penaltyPushups?: number;
  language: AppLanguage;
  dialect: KurdishDialect;
  accessibility: AccessibilitySettings;
  readNotificationIds: string[];
  activeDateKey?: string | null;
}

export interface ProfileMetaState {
  waterMl: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  penaltyPushups?: number;
  language: AppLanguage;
  dialect: KurdishDialect;
  accessibility: AccessibilitySettings;
  readNotificationIds: string[];
  activeDateKey?: string | null;
  isOnline?: boolean;
  lastSeenIso?: string | null;
  deviceLabel?: string | null;
  todayCalories?: number;
  todayNetCarbsG?: number;
}

function buildProfilePayload(
  uid: string,
  profile: UserProfile,
  meta: ProfileMetaState,
  opts: { emailVerified: boolean; isCreate: boolean; existingCreatedAt?: Timestamp | null }
) {
  const safeEmail = clampStr(profile.email, "user@kurdfit.app", 160).toLowerCase();
  const safeRole: "user" | "admin" =
    opts.isCreate && safeEmail === ADMIN_EMAIL && opts.emailVerified
      ? "admin"
      : profile.role === "admin" && safeEmail === ADMIN_EMAIL && opts.emailVerified
        ? "admin"
        : "user";

  return {
    ownerId: uid,
    email: safeEmail,
    role: opts.isCreate ? safeRole : profile.role === "admin" ? "admin" : "user",
    ...sanitizeProfileFields(profile, meta),
    createdAt: opts.isCreate ? serverTimestamp() : opts.existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function ensureUserWorkspace(
  uid: string,
  emailVerified: boolean,
  fallbackProfile: UserProfile,
  fallbackMeta: ProfileMetaState
): Promise<HydratedWorkspaceData> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, "users", uid);
  let snap;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      snap = await getDoc(userRef);
      break;
    } catch (error) {
      if (isFirestoreOfflineError(error)) {
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 1800));
          continue;
        }
        throw new Error("FIRESTORE_OFFLINE: Could not reach Cloud Firestore backend.");
      }
      handleFirestoreError(error, OperationType.GET, userPath);
    }
  }
  if (!snap) {
    throw new Error("FIRESTORE_OFFLINE: Could not reach Cloud Firestore backend.");
  }

  let profile: UserProfile = fallbackProfile;
  let meta: ProfileMetaState = fallbackMeta;

  if (!snap.exists()) {
    const payload = buildProfilePayload(uid, fallbackProfile, fallbackMeta, {
      emailVerified,
      isCreate: true,
    });
    try {
      await setDoc(userRef, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    const d = snap.data();
    profile = {
      ...fallbackProfile,
      name: typeof d.name === "string" ? d.name : fallbackProfile.name,
      email: typeof d.email === "string" ? d.email : fallbackProfile.email,
      role: d.role === "admin" ? "admin" : "user",
      tier: oneOf(d.tier, VALID_TIERS, "standard"),
      bio: typeof d.bio === "string" ? d.bio : fallbackProfile.bio,
      avatarDataUrl: typeof d.avatarDataUrl === "string" ? d.avatarDataUrl : fallbackProfile.avatarDataUrl,
      age: Number(d.age) || fallbackProfile.age,
      heightCm: Number(d.heightCm) || fallbackProfile.heightCm,
      weightKg: Number(d.weightKg) || fallbackProfile.weightKg,
      targetWeightKg: Number(d.targetWeightKg) || fallbackProfile.targetWeightKg,
      gender: d.gender === "female" ? "female" : "male",
      activityLevel: oneOf(d.activityLevel, VALID_ACTIVITY, fallbackProfile.activityLevel),
      goal: oneOf(d.goal, VALID_GOALS, fallbackProfile.goal),
      fastingSchedule: oneOf(d.fastingSchedule, VALID_FASTING, fallbackProfile.fastingSchedule),
      dietStyle: oneOf(d.dietStyle, VALID_DIETS, fallbackProfile.dietStyle),
      trainingDaysPerWeek: Number(d.trainingDaysPerWeek ?? fallbackProfile.trainingDaysPerWeek),
      ramadanMode: Boolean(d.ramadanMode),
      onboardingComplete: Boolean(d.onboardingComplete),
      isPro: Boolean(d.isPro),
      dailyCalorieGoal: Number(d.dailyCalorieGoal) || fallbackProfile.dailyCalorieGoal,
      dailyProteinGoalG: Number(d.dailyProteinGoalG) || fallbackProfile.dailyProteinGoalG,
      dailyFatGoalG: Number(d.dailyFatGoalG) || fallbackProfile.dailyFatGoalG,
      dailyNetCarbLimitG: Number(d.dailyNetCarbLimitG ?? fallbackProfile.dailyNetCarbLimitG),
      dailyWaterGoalMl: Number(d.dailyWaterGoalMl) || fallbackProfile.dailyWaterGoalMl,
      xp: Number(d.xp ?? 0),
      streakDays: Number(d.streakDays ?? 0),
      freeProUntilIso: typeof d.freeProUntilIso === "string" ? d.freeProUntilIso : null,
      liteTrialUsed: Boolean(d.liteTrialUsed),
      liteTrialUntilIso: typeof d.liteTrialUntilIso === "string" ? d.liteTrialUntilIso : null,
      gogginsTrialUsed: Boolean(d.gogginsTrialUsed),
      gogginsTrialUntilIso: typeof d.gogginsTrialUntilIso === "string" ? d.gogginsTrialUntilIso : null,
      bannedUntilIso: typeof d.bannedUntilIso === "string" ? d.bannedUntilIso : null,
      banReason: typeof d.banReason === "string" ? d.banReason : undefined,
      activeDateKey: typeof d.activeDateKey === "string" ? d.activeDateKey : null,
      isOnline: typeof d.isOnline === "boolean" ? d.isOnline : undefined,
      lastSeenIso: typeof d.lastSeenIso === "string" ? d.lastSeenIso : null,
      deviceLabel: typeof d.deviceLabel === "string" ? d.deviceLabel : null,
      todayCalories: typeof d.todayCalories === "number" ? d.todayCalories : undefined,
      todayNetCarbsG: typeof d.todayNetCarbsG === "number" ? d.todayNetCarbsG : undefined,
    };
    meta = {
      waterMl: Number(d.waterMl ?? 0),
      ketoneMmol: Number(d.ketoneMmol ?? 0),
      glucoseMgDl: Number(d.glucoseMgDl ?? 0),
      penaltyPushups: Number(d.penaltyPushups ?? 0),
      language: oneOf(d.language, VALID_LANGUAGES, "ku"),
      dialect: oneOf(d.dialect, VALID_DIALECTS, "sorani"),
      accessibility: {
        fontScale: oneOf(d.fontScale, VALID_FONT_SCALES, "normal"),
        boldText: Boolean(d.boldText),
        highContrast: Boolean(d.highContrast),
      },
      readNotificationIds: Array.isArray(d.readNotificationIds)
        ? d.readNotificationIds.filter((x: unknown): x is string => typeof x === "string").slice(0, 100)
        : [],
      activeDateKey: typeof d.activeDateKey === "string" ? d.activeDateKey : null,
    };
  }

  // Bounded one-time reads for user subcollections
  const mealsPath = `users/${uid}/meals`;
  let meals: MealEntry[] = [];
  try {
    const q = query(collection(db, "users", uid, "meals"), where("ownerId", "==", uid), limit(200));
    const ms = await getDocs(q);
    meals = ms.docs.map((docSnap) => {
      const m = docSnap.data();
      return {
        id: docSnap.id,
        nameKu: String(m.nameKu || ""),
        nameEn: String(m.nameEn || ""),
        slot: m.slot || "lunch",
        calories: Number(m.calories) || 0,
        proteinG: Number(m.proteinG) || 0,
        fatG: Number(m.fatG) || 0,
        netCarbsG: Number(m.netCarbsG) || 0,
        isKeto: Boolean(m.isKeto),
        timestamp: String(m.timestamp || "12:00"),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, mealsPath);
  }

  const rewardPath = `users/${uid}/rewards/daily`;
  let rewardState: DailyRewardState = DEFAULT_REWARD_STATE;
  try {
    const rs = await getDoc(doc(db, "users", uid, "rewards", "daily"));
    if (rs.exists()) {
      const r = rs.data();
      rewardState = {
        winsCount: clampNum(Number(r.winsCount), 0, 0, 7),
        totalAttempts: clampNum(Number(r.totalAttempts), 0, 0, 100000),
        lastPlayedAt: typeof r.lastPlayedAt === "string" ? r.lastPlayedAt : null,
        lastWonBoxIndex:
          typeof r.lastWonBoxIndex === "number" ? clampNum(r.lastWonBoxIndex, 0, 0, 4) : null,
        usedWinningBoxIndices: sanitizeBoxIndices(r.usedWinningBoxIndices),
        lastResult: r.lastResult === "win" || r.lastResult === "miss" ? r.lastResult : null,
        freeProUnlockedCount: clampNum(Number(r.freeProUnlockedCount), 0, 0, 1000),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, rewardPath);
  }

  // Load archived daily history logs (bounded)
  let dailyLogs: DailyLogEntry[] = [];
  try {
    const dlQuery = query(
      collection(db, "users", uid, "dailyLogs"),
      where("ownerId", "==", uid),
      limit(90)
    );
    const dls = await getDocs(dlQuery);
    dailyLogs = dls.docs
      .map((docSnap) => {
        const x = docSnap.data();
        return {
          dateKey: String(x.dateKey || docSnap.id),
          caloriesEaten: Number(x.caloriesEaten) || 0,
          calorieGoal: Number(x.calorieGoal) || 0,
          caloriesRemaining: Number(x.caloriesRemaining) || 0,
          proteinG: Number(x.proteinG) || 0,
          fatG: Number(x.fatG) || 0,
          netCarbsG: Number(x.netCarbsG) || 0,
          netCarbLimitG: Number(x.netCarbLimitG) || 0,
          waterMl: Number(x.waterMl) || 0,
          ketoneMmol: Number(x.ketoneMmol) || 0,
          glucoseMgDl: Number(x.glucoseMgDl) || 0,
          mealsCount: Number(x.mealsCount) || 0,
          mealsSummary: String(x.mealsSummary || ""),
          savedAtIso: String(x.savedAtIso || new Date().toISOString()),
        };
      })
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  } catch (error) {
    // Do not block workspace hydration if newly-deployed dailyLogs rules are still propagating
    console.warn("Could not load dailyLogs:", error);
  }

  return { profile, meals, dailyLogs, rewardState, ...meta };
}

const ALLOWED_PROFILE_KEYS = new Set([
  "ownerId",
  "name",
  "email",
  "role",
  "tier",
  "age",
  "heightCm",
  "weightKg",
  "targetWeightKg",
  "gender",
  "activityLevel",
  "goal",
  "fastingSchedule",
  "dietStyle",
  "trainingDaysPerWeek",
  "ramadanMode",
  "onboardingComplete",
  "isPro",
  "dailyCalorieGoal",
  "dailyProteinGoalG",
  "dailyFatGoalG",
  "dailyNetCarbLimitG",
  "dailyWaterGoalMl",
  "xp",
  "streakDays",
  "waterMl",
  "ketoneMmol",
  "glucoseMgDl",
  "penaltyPushups",
  "language",
  "dialect",
  "fontScale",
  "boldText",
  "highContrast",
  "readNotificationIds",
  "freeProUntilIso",
  "bio",
  "avatarDataUrl",
  "liteTrialUsed",
  "liteTrialUntilIso",
  "gogginsTrialUsed",
  "gogginsTrialUntilIso",
  "gogginsPaidUntilIso",
  "bannedUntilIso",
  "banReason",
  "activeDateKey",
  "isOnline",
  "lastSeenIso",
  "deviceLabel",
  "todayCalories",
  "todayNetCarbsG",
  "createdAt",
  "updatedAt",
]);

function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }
  return false;
}

const REQUIRED_PROFILE_KEYS = [
  "ownerId",
  "name",
  "email",
  "role",
  "tier",
  "age",
  "heightCm",
  "weightKg",
  "targetWeightKg",
  "gender",
  "activityLevel",
  "goal",
  "fastingSchedule",
  "dietStyle",
  "trainingDaysPerWeek",
  "ramadanMode",
  "onboardingComplete",
  "isPro",
  "dailyCalorieGoal",
  "dailyProteinGoalG",
  "dailyFatGoalG",
  "dailyNetCarbLimitG",
  "dailyWaterGoalMl",
  "xp",
  "streakDays",
  "waterMl",
  "ketoneMmol",
  "glucoseMgDl",
  "penaltyPushups",
  "language",
  "dialect",
  "fontScale",
  "boldText",
  "highContrast",
  "createdAt",
  "updatedAt",
] as const;

function isFirestoreTimestampLike(v: unknown): boolean {
  return Boolean(
    v &&
      typeof v === "object" &&
      typeof (v as { toMillis?: unknown }).toMillis === "function"
  );
}

function collectProfileRuleDiagnostics(
  uid: string,
  existing: Record<string, unknown>,
  patchKeys: string[],
  legacyKeys: string[],
  desired: Record<string, unknown>
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...existing, ...desired };
  for (const lk of legacyKeys) delete merged[lk];
  const missingRequired = REQUIRED_PROFILE_KEYS.filter(
    (k) => k !== "updatedAt" && !(k in merged)
  );
  const badTypes: string[] = [];
  if (typeof existing.ownerId !== "string" || existing.ownerId !== uid || !SAFE_ID_RE.test(existing.ownerId)) {
    badTypes.push(`ownerId:${typeof existing.ownerId}:matches=${existing.ownerId === uid}`);
  }
  if (typeof existing.role !== "string" || !["user", "admin"].includes(existing.role)) {
    badTypes.push(`role:${String(existing.role)}`);
  }
  if (typeof existing.email !== "string" || existing.email.length < 3 || existing.email.length > 160) {
    badTypes.push(`email:${typeof existing.email}:len=${typeof existing.email === "string" ? existing.email.length : -1}`);
  }
  if (!isFirestoreTimestampLike(existing.createdAt)) {
    badTypes.push(`createdAt:${typeof existing.createdAt}`);
  }
  for (const optBoolKey of ["liteTrialUsed", "gogginsTrialUsed"] as const) {
    if (optBoolKey in merged && merged[optBoolKey] !== null && typeof merged[optBoolKey] !== "boolean") {
      badTypes.push(`${optBoolKey}:${typeof merged[optBoolKey]}`);
    }
  }
  if (
    "readNotificationIds" in merged &&
    merged.readNotificationIds !== null &&
    (!Array.isArray(merged.readNotificationIds) ||
      merged.readNotificationIds.length > 100 ||
      (merged.readNotificationIds.length > 0 && typeof merged.readNotificationIds[0] !== "string"))
  ) {
    badTypes.push(
      `readNotificationIds:${Array.isArray(merged.readNotificationIds) ? `len=${merged.readNotificationIds.length}` : typeof merged.readNotificationIds}`
    );
  }
  for (const optKey of [
    "freeProUntilIso",
    "bio",
    "avatarDataUrl",
    "liteTrialUntilIso",
    "gogginsTrialUntilIso",
    "gogginsPaidUntilIso",
    "bannedUntilIso",
    "banReason",
  ] as const) {
    if (optKey in merged && merged[optKey] !== null) {
      const val = merged[optKey];
      const maxLen =
        optKey === "banReason" ? 200 : optKey === "bio" ? 280 : optKey === "avatarDataUrl" ? 650000 : 40;
      if (typeof val !== "string" || val.length > maxLen) {
        badTypes.push(`${optKey}:${typeof val}:len=${typeof val === "string" ? val.length : -1}`);
      }
    }
  }
  return {
    patchKeys,
    legacyKeys: legacyKeys.slice(0, 20),
    missingRequired,
    badTypes,
    existingKeyCount: Object.keys(existing).length,
  };
}

export async function updateProfileDoc(
  uid: string,
  profile: UserProfile,
  meta: ProfileMetaState,
  emailVerified: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, "users", uid);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, buildProfilePayload(uid, profile, meta, { emailVerified, isCreate: true }));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const existing = snap.data();
  const desired = sanitizeProfileFields(profile, meta);
  const patch: Record<string, unknown | FieldValue> = {};
  let changedCount = 0;

  for (const [key, nextVal] of Object.entries(desired)) {
    if (nextVal === undefined) continue;
    const hasExisting = Object.prototype.hasOwnProperty.call(existing, key);
    const prevVal = hasExisting ? existing[key] : undefined;
    // Skip adding null for optional fields that are absent on the existing document
    if (!hasExisting && nextVal === null) continue;
    if (!valuesEqual(prevVal, nextVal)) {
      patch[key] = nextVal;
      changedCount += 1;
    }
  }

  // Heal invalid optional Goggins trial fields left behind on existing documents
  if (
    Object.prototype.hasOwnProperty.call(existing, "gogginsTrialUsed") &&
    existing.gogginsTrialUsed !== null &&
    typeof existing.gogginsTrialUsed !== "boolean"
  ) {
    patch.gogginsTrialUsed = Boolean(existing.gogginsTrialUsed);
    changedCount += 1;
  }
  if (
    Object.prototype.hasOwnProperty.call(existing, "gogginsTrialUntilIso") &&
    existing.gogginsTrialUntilIso !== null &&
    (typeof existing.gogginsTrialUntilIso !== "string" || existing.gogginsTrialUntilIso.length > 40)
  ) {
    patch.gogginsTrialUntilIso = null;
    changedCount += 1;
  }

  // Self-heal deprecated legacy keys so strict hasOnly schema checks pass
  const legacyKeys = Object.keys(existing).filter((k) => !ALLOWED_PROFILE_KEYS.has(k));
  if (legacyKeys.length > 0) {
    for (const legacyKey of legacyKeys.slice(0, 20)) {
      patch[legacyKey] = deleteField();
      changedCount += 1;
    }
  }

  // Skip no-op writes to minimize Firestore quota usage and permission noise
  if (changedCount === 0) return;

  patch.updatedAt = serverTimestamp();

  try {
    await updateDoc(ref, patch);
  } catch (error) {
    const diag = collectProfileRuleDiagnostics(
      uid,
      existing,
      Object.keys(patch),
      legacyKeys,
      desired
    );
    const baseMsg = error instanceof Error ? error.message : String(error);
    const enriched = new Error(
      `${baseMsg} | diag=${JSON.stringify({ ...diag, tokenEmailVerified: emailVerified })}`
    );
    handleFirestoreError(enriched, OperationType.UPDATE, path);
  }
}

export async function addMealDoc(uid: string, meal: MealEntry): Promise<void> {
  const id = sanitizeId(meal.id, "meal");
  const path = `users/${uid}/meals/${id}`;
  try {
    await setDoc(doc(db, "users", uid, "meals", id), {
      ownerId: uid,
      nameKu: clampStr(meal.nameKu, "ژەم", 140),
      nameEn: clampStr(meal.nameEn, "Meal", 140),
      slot: meal.slot,
      calories: clampNum(meal.calories, 0, 0, 10000),
      proteinG: clampNum(meal.proteinG, 0, 0, 500),
      fatG: clampNum(meal.fatG, 0, 0, 500),
      netCarbsG: clampNum(meal.netCarbsG, 0, 0, 500),
      isKeto: Boolean(meal.isKeto),
      timestamp: clampStr(meal.timestamp, "12:00", 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMealDoc(uid: string, mealId: string): Promise<void> {
  const id = sanitizeId(mealId, "meal");
  const path = `users/${uid}/meals/${id}`;
  try {
    await deleteDoc(doc(db, "users", uid, "meals", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDailyRewardDoc(uid: string, reward: DailyRewardState): Promise<void> {
  const path = `users/${uid}/rewards/daily`;
  const ref = doc(db, "users", uid, "rewards", "daily");
  const fields = {
    winsCount: clampNum(reward.winsCount, 0, 0, 7),
    totalAttempts: clampNum(reward.totalAttempts, 0, 0, 100000),
    lastPlayedAt: sanitizeOptStr(reward.lastPlayedAt, 40),
    lastWonBoxIndex:
      typeof reward.lastWonBoxIndex === "number" ? clampNum(reward.lastWonBoxIndex, 0, 0, 4) : null,
    usedWinningBoxIndices: sanitizeBoxIndices(reward.usedWinningBoxIndices),
    lastResult: reward.lastResult === "win" || reward.lastResult === "miss" ? reward.lastResult : null,
    freeProUnlockedCount: clampNum(reward.freeProUnlockedCount, 0, 0, 1000),
    updatedAt: serverTimestamp(),
  };

  // Check existence first: Firestore rules deny updateDoc on missing documents with permission-denied
  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!exists) {
    try {
      const parentSnap = await getDoc(doc(db, "users", uid));
      if (!parentSnap.exists()) {
        console.warn("Skipping daily reward create because parent user profile does not exist yet.");
        return;
      }
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  try {
    await updateDoc(ref, fields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadPublicSocialLinks(): Promise<SocialLinkItem[]> {
  try {
    const q = query(collection(db, "socialLinks"), where("published", "==", true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        platform: d.platform || "instagram",
        label: String(d.label || ""),
        handle: String(d.handle || ""),
        url: String(d.url || "https://instagram.com/a.b.k.9"),
      };
    });
  } catch (error) {
    console.warn("Could not load public social links:", error);
    return [];
  }
}

export async function loadPublicProjects(): Promise<ProjectLinkItem[]> {
  try {
    const q = query(collection(db, "projects"), where("published", "==", true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        titleKu: String(d.titleKu || ""),
        titleEn: String(d.titleEn || ""),
        descKu: String(d.descKu || ""),
        descEn: String(d.descEn || ""),
        url: String(d.url || "https://instagram.com/a.b.k.9"),
        tag: String(d.tag || "PROJECT"),
      };
    });
  } catch (error) {
    console.warn("Could not load public projects:", error);
    return [];
  }
}

export async function saveSocialLinksAdmin(uid: string, links: SocialLinkItem[]): Promise<void> {
  const path = "socialLinks";
  try {
    const existingSnap = await getDocs(query(collection(db, "socialLinks"), limit(30)));
    const batch = writeBatch(db);
    const keepIds = new Set(links.map((l) => sanitizeId(l.id, "soc")));
    existingSnap.docs.forEach((docSnap) => {
      if (!keepIds.has(docSnap.id)) batch.delete(docSnap.ref);
    });
    links.slice(0, 20).forEach((l) => {
      const id = sanitizeId(l.id, "soc");
      batch.set(doc(db, "socialLinks", id), {
        ownerId: uid,
        platform: l.platform,
        label: clampStr(l.label, "Social", 80),
        handle: clampStr(l.handle, "@a.b.k.9", 80),
        url: sanitizeUrl(l.url),
        published: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProjectsAdmin(uid: string, projects: ProjectLinkItem[]): Promise<void> {
  const path = "projects";
  try {
    const existingSnap = await getDocs(query(collection(db, "projects"), limit(30)));
    const batch = writeBatch(db);
    const keepIds = new Set(projects.map((p) => sanitizeId(p.id, "prj")));
    existingSnap.docs.forEach((docSnap) => {
      if (!keepIds.has(docSnap.id)) batch.delete(docSnap.ref);
    });
    projects.slice(0, 20).forEach((p) => {
      const id = sanitizeId(p.id, "prj");
      batch.set(doc(db, "projects", id), {
        ownerId: uid,
        titleKu: clampStr(p.titleKu, "پڕۆژە", 120),
        titleEn: clampStr(p.titleEn, "Project", 120),
        descKu: clampStr(p.descKu, "ناساندن", 280),
        descEn: clampStr(p.descEn, "Description", 280),
        url: sanitizeUrl(p.url),
        tag: clampStr(p.tag, "PROJECT", 40),
        published: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadPublicPromoConfig(): Promise<PromoBannerConfig | null> {
  try {
    const snap = await getDoc(doc(db, "promo_config", "main"));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      active: Boolean(d.active),
      discountType: d.discountType === "fixed" ? "fixed" : "percent",
      discountValue: Number(d.discountValue) || 20,
      code: String(d.code || "KURDFIT20"),
      expiresAtIso: String(d.expiresAtIso || new Date(Date.now() + 48 * 3600_000).toISOString()),
      durationHours: Number(d.durationHours) || 48,
      maxUses: Number(d.maxUses) || 100,
      usedCount: Number(d.usedCount) || 0,
      maxUsesPerUser: Number(d.maxUsesPerUser) || 1,
      labelKu: String(d.labelKu || "ئۆفەری کاتی"),
      labelEn: String(d.labelEn || "Limited Offer"),
    };
  } catch (error) {
    console.warn("Could not load promo config:", error);
    return null;
  }
}

export async function savePromoConfigAdmin(uid: string, cfg: PromoBannerConfig): Promise<void> {
  const path = "promo_config/main";
  try {
    await setDoc(doc(db, "promo_config", "main"), {
      ownerId: uid,
      active: Boolean(cfg.active),
      discountType: cfg.discountType === "fixed" ? "fixed" : "percent",
      discountValue: clampNum(cfg.discountValue, 20, 0, 1000000),
      code: clampStr(cfg.code, "KURDFIT20", 40).toUpperCase(),
      expiresAtIso: clampStr(cfg.expiresAtIso, new Date(Date.now() + 48 * 3600_000).toISOString(), 40),
      durationHours: clampNum(cfg.durationHours, 48, 1, 720),
      maxUses: clampNum(cfg.maxUses, 100, 1, 1000000),
      usedCount: clampNum(cfg.usedCount, 0, 0, 1000000),
      maxUsesPerUser: clampNum(cfg.maxUsesPerUser, 1, 1, 100),
      labelKu: clampStr(cfg.labelKu, "ئۆفەری کاتی", 120),
      labelEn: clampStr(cfg.labelEn, "Limited Offer", 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadRecentNotifications(): Promise<AppNotificationItem[]> {
  try {
    const q = query(collection(db, "notifications"), where("targetUid", "==", "all"), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.title || ""),
          body: String(d.body || ""),
          kind:
            d.kind === "vip" || d.kind === "admin_alert" || d.kind === "system"
              ? d.kind
              : "public",
          targetUid: String(d.targetUid || "all"),
          createdAt: String(d.createdAtIso || new Date().toISOString()),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch (error) {
    console.warn("Could not load notifications:", error);
    return [];
  }
}

export async function broadcastNotificationAdmin(
  uid: string,
  n: AppNotificationItem
): Promise<void> {
  const id = sanitizeId(n.id, "notif");
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, "notifications", id), {
      ownerId: uid,
      title: clampStr(n.title, "ئاگاداری", 120),
      body: clampStr(n.body, "", 500),
      kind: n.kind,
      targetUid: clampStr(n.targetUid, "all", 128),
      createdAtIso: clampStr(n.createdAt, new Date().toISOString(), 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveDailyLogDoc(uid: string, entry: DailyLogEntry): Promise<void> {
  const dateKey = entry.dateKey.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  const ref = doc(db, "users", uid, "dailyLogs", dateKey);
  try {
    const existing = await getDoc(ref);
    const payload = {
      ownerId: uid,
      dateKey,
      caloriesEaten: clampNum(Math.round(entry.caloriesEaten), 0, 0, 25000),
      calorieGoal: clampNum(Math.round(entry.calorieGoal), 0, 0, 25000),
      caloriesRemaining: clampNum(Math.round(entry.caloriesRemaining), 0, -25000, 25000),
      proteinG: clampNum(Math.round(entry.proteinG * 10) / 10, 0, 0, 2000),
      fatG: clampNum(Math.round(entry.fatG * 10) / 10, 0, 0, 2000),
      netCarbsG: clampNum(Math.round(entry.netCarbsG * 10) / 10, 0, 0, 2000),
      netCarbLimitG: clampNum(Math.round(entry.netCarbLimitG), 0, 0, 1000),
      waterMl: clampNum(Math.round(entry.waterMl), 0, 0, 30000),
      ketoneMmol: clampNum(Math.round(entry.ketoneMmol * 10) / 10, 0, 0, 25),
      glucoseMgDl: clampNum(Math.round(entry.glucoseMgDl), 0, 0, 700),
      mealsCount: clampNum(Math.round(entry.mealsCount), 0, 0, 200),
      mealsSummary: String(entry.mealsSummary || "").slice(0, 260),
      savedAtIso: clampStr(entry.savedAtIso, new Date().toISOString(), 40),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, {
        caloriesEaten: payload.caloriesEaten,
        calorieGoal: payload.calorieGoal,
        caloriesRemaining: payload.caloriesRemaining,
        proteinG: payload.proteinG,
        fatG: payload.fatG,
        netCarbsG: payload.netCarbsG,
        netCarbLimitG: payload.netCarbLimitG,
        waterMl: payload.waterMl,
        ketoneMmol: payload.ketoneMmol,
        glucoseMgDl: payload.glucoseMgDl,
        mealsCount: payload.mealsCount,
        mealsSummary: payload.mealsSummary,
        savedAtIso: payload.savedAtIso,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn("[KurdFit] Offline: daily log queued locally for", dateKey);
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearMealsDocs(uid: string, mealIds: string[]): Promise<void> {
  if (!mealIds.length) return;
  try {
    for (let i = 0; i < mealIds.length; i += 100) {
      const chunk = mealIds.slice(i, i + 100);
      const batch = writeBatch(db);
      chunk.forEach((rawId) => {
        const id = sanitizeId(rawId, "meal");
        batch.delete(doc(db, "users", uid, "meals", id));
      });
      await batch.commit();
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/meals`);
  }
}

export async function sendPresenceHeartbeat(
  uid: string,
  payload: {
    isOnline: boolean;
    todayCalories?: number;
    todayNetCarbsG?: number;
    waterMl?: number;
    activeDateKey?: string;
  }
): Promise<void> {
  const ref = doc(db, "users", uid);
  const patch: Record<string, unknown> = {
    isOnline: Boolean(payload.isOnline),
    lastSeenIso: new Date().toISOString(),
    deviceLabel: detectDeviceLabel(),
    updatedAt: serverTimestamp(),
  };
  if (typeof payload.todayCalories === "number") {
    patch.todayCalories = clampNum(Math.round(payload.todayCalories), 0, 0, 25000);
  }
  if (typeof payload.todayNetCarbsG === "number") {
    patch.todayNetCarbsG = clampNum(Math.round(payload.todayNetCarbsG * 10) / 10, 0, 0, 2000);
  }
  if (typeof payload.waterMl === "number") {
    patch.waterMl = clampNum(Math.round(payload.waterMl), 0, 0, 25000);
  }
  if (payload.activeDateKey && /^\d{4}-\d{2}-\d{2}$/.test(payload.activeDateKey)) {
    patch.activeDateKey = payload.activeDateKey;
  }
  try {
    await updateDoc(ref, patch);
  } catch (error) {
    if (isFirestoreOfflineError(error)) return;
    // Non-fatal background heartbeat: log warning only
    console.warn("[KurdFit] Presence heartbeat skipped:", error);
  }
}

export function subscribeAdminUsersLive(
  onUsers: (users: AdminLiveUserRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, "users"), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const nowMs = Date.now();
      const mapped: AdminLiveUserRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const lastSeenIso = typeof d.lastSeenIso === "string" ? d.lastSeenIso : null;
        const explicitOnline = typeof d.isOnline === "boolean" ? d.isOnline : undefined;
        return {
          uid: docSnap.id,
          name: typeof d.name === "string" ? d.name : "ئەندام",
          email: typeof d.email === "string" ? d.email : "",
          role: d.role === "admin" ? "admin" : "user",
          tier: oneOf(d.tier, VALID_TIERS, "standard"),
          isPro: Boolean(d.isPro),
          onboardingComplete: Boolean(d.onboardingComplete),
          isOnline: isUserOnlineNow(lastSeenIso, explicitOnline, nowMs),
          lastSeenIso,
          deviceLabel: typeof d.deviceLabel === "string" && d.deviceLabel ? d.deviceLabel : "Web",
          todayCalories: Number(d.todayCalories ?? 0),
          dailyCalorieGoal: Number(d.dailyCalorieGoal ?? 2000),
          todayNetCarbsG: Number(d.todayNetCarbsG ?? 0),
          waterMl: Number(d.waterMl ?? 0),
          streakDays: Number(d.streakDays ?? 0),
          xp: Number(d.xp ?? 0),
          bannedUntilIso: typeof d.bannedUntilIso === "string" ? d.bannedUntilIso : null,
          banReason: typeof d.banReason === "string" ? d.banReason : undefined,
          goal: oneOf(d.goal, VALID_GOALS, "keto_cut"),
          age: Number(d.age ?? 0),
          weightKg: Number(d.weightKg ?? 0),
          targetWeightKg: Number(d.targetWeightKg ?? 0),
        };
      });
      mapped.sort((a, b) => {
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return Date.parse(b.lastSeenIso || "0") - Date.parse(a.lastSeenIso || "0");
      });
      onUsers(mapped);
    },
    (error) => {
      if (onError) onError(error);
      else console.warn("[KurdFit] Live admin users listener error:", error);
    }
  );
}


