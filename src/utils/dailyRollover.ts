import type { DailyLogEntry, MealEntry, UserProfile } from "../types/kurdFit";

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shouldRolloverDay(
  activeDateKey: string | null | undefined,
  todayKey: string = getLocalDateKey()
): boolean {
  if (!activeDateKey || !/^\d{4}-\d{2}-\d{2}$/.test(activeDateKey)) {
    return false;
  }
  return activeDateKey !== todayKey;
}

export function computeDailyLogEntry(params: {
  dateKey: string;
  meals: MealEntry[];
  profile: Pick<UserProfile, "dailyCalorieGoal" | "dailyNetCarbLimitG" | "dailyWaterGoalMl">;
  waterMl: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  savedAtIso?: string;
}): DailyLogEntry {
  const { dateKey, meals, profile, waterMl, ketoneMmol, glucoseMgDl } = params;
  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + (Number(m.calories) || 0),
      proteinG: acc.proteinG + (Number(m.proteinG) || 0),
      fatG: acc.fatG + (Number(m.fatG) || 0),
      netCarbsG: acc.netCarbsG + (Number(m.netCarbsG) || 0),
    }),
    { calories: 0, proteinG: 0, fatG: 0, netCarbsG: 0 }
  );

  const caloriesEaten = Math.round(totals.calories);
  const calorieGoal = Math.max(0, Math.round(Number(profile.dailyCalorieGoal) || 0));
  const caloriesRemaining = calorieGoal - caloriesEaten;

  const summaryParts = meals
    .slice(0, 8)
    .map((m) => (m.nameKu || m.nameEn || "Meal").trim())
    .filter(Boolean);
  const mealsSummary = summaryParts.join(" · ").slice(0, 260);

  return {
    dateKey,
    caloriesEaten,
    calorieGoal,
    caloriesRemaining,
    proteinG: Math.round(totals.proteinG * 10) / 10,
    fatG: Math.round(totals.fatG * 10) / 10,
    netCarbsG: Math.round(totals.netCarbsG * 10) / 10,
    netCarbLimitG: Math.max(0, Math.round(Number(profile.dailyNetCarbLimitG) || 0)),
    waterMl: Math.max(0, Math.round(Number(waterMl) || 0)),
    ketoneMmol: Math.max(0, Math.round((Number(ketoneMmol) || 0) * 10) / 10),
    glucoseMgDl: Math.max(0, Math.round(Number(glucoseMgDl) || 0)),
    mealsCount: meals.length,
    mealsSummary,
    savedAtIso: params.savedAtIso || new Date().toISOString(),
  };
}

export function hasDayActivity(entry: DailyLogEntry): boolean {
  return (
    entry.mealsCount > 0 ||
    entry.caloriesEaten > 0 ||
    entry.waterMl > 0 ||
    entry.ketoneMmol > 0 ||
    entry.glucoseMgDl > 0
  );
}

export function mergeDailyLogs(
  existing: DailyLogEntry[],
  incoming: DailyLogEntry[],
  maxEntries = 180
): DailyLogEntry[] {
  const byKey = new Map<string, DailyLogEntry>();
  for (const item of [...existing, ...incoming]) {
    if (!item || !/^\d{4}-\d{2}-\d{2}$/.test(item.dateKey)) continue;
    const prev = byKey.get(item.dateKey);
    if (!prev || Date.parse(item.savedAtIso) >= Date.parse(prev.savedAtIso)) {
      byKey.set(item.dateKey, item);
    }
  }
  return Array.from(byKey.values())
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, maxEntries);
}

export function getMsUntilNextMidnight(now: Date = new Date()): number {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function formatCountdownToMidnight(now: Date = new Date()): string {
  const ms = getMsUntilNextMidnight(now);
  const totalMin = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return `${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m`;
}

export function detectDeviceLabel(userAgent?: string): string {
  const ua = (
    userAgent ??
    (typeof navigator !== "undefined" ? navigator.userAgent : "")
  ).toLowerCase();
  if (!ua) return "Web";
  if (/ipad|tablet/.test(ua)) return "Tablet";
  if (/iphone|ipod/.test(ua)) return "Mobile · iOS";
  if (/android/.test(ua)) {
    return /mobile/.test(ua) ? "Mobile · Android" : "Tablet · Android";
  }
  if (/macintosh|mac os x/.test(ua)) return "Desktop · Mac";
  if (/windows/.test(ua)) return "Desktop · Windows";
  if (/linux/.test(ua)) return "Desktop · Linux";
  return "Web";
}

export function isUserOnlineNow(
  lastSeenIso?: string | null,
  isOnline?: boolean,
  nowMs: number = Date.now(),
  freshWindowMs: number = 180_000
): boolean {
  if (isOnline === false) return false;
  if (!lastSeenIso) return false;
  const parsed = Date.parse(lastSeenIso);
  if (!Number.isFinite(parsed)) return false;
  const age = nowMs - parsed;
  return age >= -60_000 && age <= freshWindowMs;
}
