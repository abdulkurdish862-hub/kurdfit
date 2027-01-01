export interface GeoPoint {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_M = 6_371_000;

/**
 * Great-circle Haversine distance in meters between two WGS84 coordinates.
 */
export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Height-calibrated step length in meters (standard biomechanical ratio ~0.415 for walking).
 */
export function estimateStrideMeters(heightCm: number, isRunning = false): number {
  const safeHeight = Number.isFinite(heightCm) ? Math.max(120, Math.min(220, heightCm)) : 172;
  const factor = isRunning ? 0.65 : 0.415;
  return (safeHeight / 100) * factor;
}

export function estimateSteps(distanceMeters: number, heightCm: number, speedKmh = 4.5): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) return 0;
  const stride = estimateStrideMeters(heightCm, speedKmh >= 7.2);
  return Math.round(distanceMeters / stride);
}

/**
 * Standard Compendium of Physical Activities MET lookup based on real walking/running speed.
 */
export function getActivityMet(speedKmh: number): number {
  if (speedKmh <= 0.4) return 1.0;
  if (speedKmh < 3.2) return 2.8; // Easy stroll
  if (speedKmh < 4.8) return 3.5; // Moderate walk
  if (speedKmh < 6.4) return 4.3; // Brisk walk
  if (speedKmh < 8.0) return 6.0; // Fast walk / light jog
  if (speedKmh < 10.0) return 8.3; // Jogging
  if (speedKmh < 12.0) return 10.0; // Running
  return 11.8; // Fast run
}

/**
 * Real calorie expenditure using MET * 3.5 * weightKg / 200 * minutes.
 */
export function estimateCaloriesBurned(
  weightKg: number,
  distanceMeters: number,
  elapsedSeconds: number
): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0 || elapsedSeconds <= 0) return 0;
  const safeWeight = Number.isFinite(weightKg) ? Math.max(35, Math.min(250, weightKg)) : 75;
  const minutes = elapsedSeconds / 60;
  const speedKmh = (distanceMeters / 1000) / Math.max(1 / 3600, elapsedSeconds / 3600);
  const met = getActivityMet(speedKmh);
  return Math.round((met * 3.5 * safeWeight * minutes) / 200);
}

/**
 * Pace formatted as MM:SS min/km.
 */
export function formatPaceMinPerKm(distanceMeters: number, elapsedSeconds: number): string {
  if (distanceMeters < 20 || elapsedSeconds <= 0) return "--:--";
  const secPerKm = elapsedSeconds / (distanceMeters / 1000);
  if (!Number.isFinite(secPerKm) || secPerKm > 3600) return "--:--";
  const mins = Math.floor(secPerKm / 60);
  const secs = Math.floor(secPerKm % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatDurationClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function estimateEtaMinutes(remainingMeters: number, speedKmh = 4.8): number {
  if (!Number.isFinite(remainingMeters) || remainingMeters <= 0) return 0;
  const effectiveKmh = speedKmh >= 2.2 ? speedKmh : 4.8; // Average human walking speed fallback
  return Math.max(1, Math.round((remainingMeters / 1000 / effectiveKmh) * 60));
}

export type FatigueLevel = "fresh" | "steady" | "moderate" | "high";

export function assessFatigueLevel(
  distanceMeters: number,
  elapsedSeconds: number,
  speedKmh: number
): FatigueLevel {
  const minutes = elapsedSeconds / 60;
  if (distanceMeters >= 5000 || minutes >= 45 || (speedKmh >= 8.5 && minutes >= 20)) {
    return "high";
  }
  if (distanceMeters >= 2500 || minutes >= 25 || (speedKmh >= 7.5 && minutes >= 12)) {
    return "moderate";
  }
  if (distanceMeters >= 600 || minutes >= 8) {
    return "steady";
  }
  return "fresh";
}

/**
 * Shortest distance in meters from a point to a polyline (used for live off-route alerts).
 */
export function distanceToPolylineMeters(point: GeoPoint, polyline: GeoPoint[]): number {
  if (!polyline || polyline.length === 0) return 0;
  if (polyline.length === 1) return haversineMeters(point, polyline[0]);

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const latRef = toRad(point.lat);
  const metersPerLat = 111_320;
  const metersPerLng = Math.max(10_000, 111_320 * Math.cos(latRef));

  const px = point.lng * metersPerLng;
  const py = point.lat * metersPerLat;
  let minDist = Infinity;

  for (let i = 0; i < polyline.length - 1; i += 1) {
    const ax = polyline[i].lng * metersPerLng;
    const ay = polyline[i].lat * metersPerLat;
    const bx = polyline[i + 1].lng * metersPerLng;
    const by = polyline[i + 1].lat * metersPerLat;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const d = Math.hypot(px - cx, py - cy);
    if (d < minDist) minDist = d;
  }

  return Number.isFinite(minDist) ? Math.round(minDist) : 0;
}

/**
 * Uphill calorie bonus from elevation gain (approx 1.2–1.5 kcal per kg per 100m climbed).
 */
export function estimateElevationCaloriesBonus(weightKg: number, elevationGainM: number): number {
  if (!Number.isFinite(elevationGainM) || elevationGainM <= 0) return 0;
  const safeWeight = Number.isFinite(weightKg) ? Math.max(35, Math.min(250, weightKg)) : 75;
  return Math.round((safeWeight * elevationGainM * 1.35) / 100);
}

export type WalkTriggerKind = "off_route" | "pace_drop" | "hydration" | "elevation" | "none";

export interface WalkCoachTriggerResult {
  trigger: WalkTriggerKind;
  shouldCallAi: boolean;
  localMessageKu: string;
  localMessageAr: string;
  localMessageEn: string;
}

/**
 * Deterministic low-cost coaching trigger evaluator before invoking the AI API.
 */
export function evaluateWalkCoachTriggers(input: {
  offRouteMeters: number;
  elapsedMinutes: number;
  distanceKm: number;
  baselineSpeedKmh: number;
  currentSpeedKmh: number;
  elevationGainM: number;
  lastHydrationAlertMin: number;
}): WalkCoachTriggerResult {
  if (input.offRouteMeters > 45) {
    return {
      trigger: "off_route",
      shouldCallAi: false,
      localMessageKu: `لە ڕێڕەوەکە دوورکەوتوویتەوە (${input.offRouteMeters} مەتر)! بگەڕێوە سەر هێڵی نەخشەکە.`,
      localMessageAr: `ابتعدت عن المسار (${input.offRouteMeters} م). عُد إلى خط الخريطة.`,
      localMessageEn: `Off route by ${input.offRouteMeters}m! Rejoin the mapped line.`,
    };
  }

  if (
    input.baselineSpeedKmh >= 4.0 &&
    input.currentSpeedKmh > 0.5 &&
    input.currentSpeedKmh <= input.baselineSpeedKmh * 0.72 &&
    input.elapsedMinutes >= 5
  ) {
    return {
      trigger: "pace_drop",
      shouldCallAi: true,
      localMessageKu: "هێواش بوویتەوە، بەڵام مەوەستە؛ ئاو بخۆ و ڕێتمەکە ڕێک بخەرەوە.",
      localMessageAr: "تباطأت سرعتك، لكن لا تتوقف؛ اشرب الماء واستعد إيقاعك.",
      localMessageEn: "Pace dropped — don't quit. Sip water, reset posture, and hold your rhythm.",
    };
  }

  if (input.elevationGainM >= 25 && input.elapsedMinutes >= 3) {
    return {
      trigger: "elevation",
      shouldCallAi: true,
      localMessageKu: `سەرکەوتن بەسەر هەورازدا (+${Math.round(input.elevationGainM)}م) — هەر ئێستا جەستەت بەهێزتر دەبێت!`,
      localMessageAr: `صعود مرتفع (+${Math.round(input.elevationGainM)}م) — جسمك يصبح أقوى الآن!`,
      localMessageEn: `Climbing (+${Math.round(input.elevationGainM)}m elevation) — lean forward and own the hill!`,
    };
  }

  if (input.elapsedMinutes - input.lastHydrationAlertMin >= 15) {
    return {
      trigger: "hydration",
      shouldCallAi: false,
      localMessageKu: "بیرخستنەوەی ١٥ خولەک: کەمێک ئاو و ئەلیکترۆلایت بخۆرەوە و بەردەوام بە.",
      localMessageAr: "تذكير ١٥ دقيقة: اشرب رشفة ماء مع أملاح واستمر.",
      localMessageEn: "15-min hydration check: take small sips of water & electrolytes and keep moving.",
    };
  }

  return {
    trigger: "none",
    shouldCallAi: false,
    localMessageKu: "",
    localMessageAr: "",
    localMessageEn: "",
  };
}

