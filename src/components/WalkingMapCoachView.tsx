import { useState, useEffect, useRef, useCallback } from "react";
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  Navigation,
  Play,
  Square,
  RotateCcw,
  Footprints,
  Flame,
  Clock,
  MapPin,
  Sparkles,
  Loader2,
  AlertCircle,
  LocateFixed,
  Check,
  Route as RouteIcon,
  AlertTriangle,
  Mountain,
} from "lucide-react";
import { ApiClientError, apiFetch, getLocalizedApiError, parseApiErrorResponse } from "../utils/apiClient";
import {
  assessFatigueLevel,
  distanceToPolylineMeters,
  estimateCaloriesBurned,
  estimateElevationCaloriesBonus,
  estimateEtaMinutes,
  estimateSteps,
  evaluateWalkCoachTriggers,
  formatDurationClock,
  formatPaceMinPerKm,
  haversineMeters,
  type GeoPoint,
} from "../utils/walkingMath";
import type { AppLanguage, KurdishDialect, UserProfile } from "../types/kurdFit";

interface WalkingMapCoachViewProps {
  language: AppLanguage;
  dialect: KurdishDialect;
  profile: UserProfile;
  theme?: "default" | "goggins";
  onSaveWalkSession: (summary: { distanceKm: number; calories: number; steps: number; durationMin: number }) => void;
}

const DEFAULT_FALLBACK_CENTER: GeoPoint = { lat: 36.1912, lng: 44.0092 }; // Erbil center view before GPS lock
const GOOGLE_MAPS_KEY = (
  (typeof import.meta !== "undefined" ? import.meta.env?.VITE_GOOGLE_MAPS_API_KEY : "") || ""
).trim();

function RouteAndTrackOverlay({
  origin,
  destination,
  trackPoints,
  onRouteMetrics,
}: {
  origin: GeoPoint | null;
  destination: GeoPoint | null;
  trackPoints: GeoPoint[];
  onRouteMetrics: (info: {
    distanceM: number;
    durationSec: number;
    error: string | null;
    pathPoints: GeoPoint[];
  }) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary("routes");
  const mapsLib = useMapsLibrary("maps");
  type PolylineLike = { setMap: (m: unknown) => void; setPath: (path: GeoPoint[]) => void };
  const routePolylinesRef = useRef<PolylineLike[]>([]);
  const breadcrumbRef = useRef<PolylineLike | null>(null);

  // Draw live walked GPS path breadcrumb polyline
  useEffect(() => {
    if (!map || !mapsLib) return;
    if (!breadcrumbRef.current) {
      breadcrumbRef.current = new mapsLib.Polyline({
        path: trackPoints,
        geodesic: true,
        strokeColor: "#0B0D0C",
        strokeOpacity: 0.9,
        strokeWeight: 5,
        map,
      });
    } else {
      breadcrumbRef.current.setPath(trackPoints);
    }
    return () => {
      if (trackPoints.length === 0 && breadcrumbRef.current) {
        breadcrumbRef.current.setMap(null);
        breadcrumbRef.current = null;
      }
    };
  }, [map, mapsLib, trackPoints]);

  // Compute real walking route using modern Routes JS SDK (Route.computeRoutes — never legacy DirectionsService)
  useEffect(() => {
    let cancelled = false;
    routePolylinesRef.current.forEach((p) => p.setMap(null));
    routePolylinesRef.current = [];

    if (!map || !routesLib || !origin || !destination) {
      onRouteMetrics({ distanceM: 0, durationSec: 0, error: null, pathPoints: [] });
      return;
    }

    const compute = async () => {
      try {
        const req = {
          origin,
          destination,
          travelMode: "WALKING",
          fields: ["path", "distanceMeters", "durationMillis"],
        };
        const { routes } = await routesLib.Route.computeRoutes(
          req as Parameters<typeof routesLib.Route.computeRoutes>[0]
        );
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          onRouteMetrics({ distanceM: 0, durationSec: 0, error: "NO_ROUTE", pathPoints: [] });
          return;
        }
        const first = routes[0];
        const lines = first.createPolylines({
          polylineOptions: {
            strokeColor: "#389E0D",
            strokeOpacity: 0.92,
            strokeWeight: 6,
          },
        }) as PolylineLike[];
        lines.forEach((l: PolylineLike) => l.setMap(map));
        routePolylinesRef.current = lines;

        const rawPath = (first as { path?: Array<{ lat: number | (() => number); lng: number | (() => number) }> }).path;
        const normalizedPath: GeoPoint[] = Array.isArray(rawPath)
          ? rawPath
              .map((pt) => ({
                lat: typeof pt.lat === "function" ? pt.lat() : Number(pt.lat),
                lng: typeof pt.lng === "function" ? pt.lng() : Number(pt.lng),
              }))
              .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
          : [origin, destination];

        const dist = Number(first.distanceMeters ?? haversineMeters(origin, destination));
        const durSec = first.durationMillis
          ? Math.round(first.durationMillis / 1000)
          : estimateEtaMinutes(dist, 4.8) * 60;
        onRouteMetrics({
          distanceM: dist,
          durationSec: durSec,
          error: null,
          pathPoints: normalizedPath.length > 0 ? normalizedPath : [origin, destination],
        });
      } catch {
        if (cancelled) return;
        // Fallback straight-line geodesic guide if Routes API is blocked/unactivated for this key
        if (mapsLib) {
          const line = new mapsLib.Polyline({
            path: [origin, destination],
            geodesic: true,
            strokeColor: "#6CE52B",
            strokeOpacity: 0.9,
            strokeWeight: 5,
            map,
          });
          routePolylinesRef.current = [line];
        }
        const dist = haversineMeters(origin, destination);
        onRouteMetrics({
          distanceM: dist,
          durationSec: estimateEtaMinutes(dist, 4.8) * 60,
          error: "DIRECT_LINE",
          pathPoints: [origin, destination],
        });
      }
    };

    void compute();
    return () => {
      cancelled = true;
      routePolylinesRef.current.forEach((p) => p.setMap(null));
      routePolylinesRef.current = [];
    };
  }, [map, routesLib, mapsLib, origin, destination, onRouteMetrics]);

  return null;
}

export function WalkingMapCoachView({
  language,
  dialect,
  profile,
  theme = "default",
  onSaveWalkSession,
}: WalkingMapCoachViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const isDark = theme === "goggins";

  const [currentPos, setCurrentPos] = useState<GeoPoint | null>(null);
  const [mapCenter, setMapCenter] = useState<GeoPoint>(DEFAULT_FALLBACK_CENTER);
  const [destination, setDestination] = useState<GeoPoint | null>(null);
  const [routePath, setRoutePath] = useState<GeoPoint[]>([]);
  const [trackPoints, setTrackPoints] = useState<GeoPoint[]>([]);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceM, setDistanceM] = useState(0);
  const [elevationGainM, setElevationGainM] = useState(0);
  const [routeDistanceM, setRouteDistanceM] = useState(0);
  const [routeDurationSec, setRouteDurationSec] = useState(0);
  const [routeModeNote, setRouteModeNote] = useState<string | null>(null);
  const [triggerBanner, setTriggerBanner] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  // Live Doctor AI guidance state
  const [coachMessage, setCoachMessage] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const lastCoachMilestoneRef = useRef(0);
  const lastHydrationAlertMinRef = useRef(0);
  const lastAltRef = useRef<number | null>(null);
  const baselineSpeedRef = useRef(0);
  const monotonicStartRef = useRef<number | null>(null);
  const accumulatedSecRef = useRef(0);

  const watchIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const speedKmh =
    elapsedSec >= 5 && distanceM > 0 ? (distanceM / 1000) / (elapsedSec / 3600) : 0;
  const steps = estimateSteps(distanceM, profile.heightCm, speedKmh || 4.6);
  const baseCalories = estimateCaloriesBurned(profile.weightKg, distanceM, elapsedSec);
  const elevationCalories = estimateElevationCaloriesBonus(profile.weightKg, elevationGainM);
  const calories = baseCalories + elevationCalories;
  const pace = formatPaceMinPerKm(distanceM, elapsedSec);
  const fatigue = assessFatigueLevel(distanceM, elapsedSec, speedKmh);
  const offRouteMeters =
    currentPos && routePath.length >= 2 ? distanceToPolylineMeters(currentPos, routePath) : 0;
  const remainingM =
    destination && currentPos ? Math.max(0, routeDistanceM || haversineMeters(currentPos, destination)) : 0;
  const etaMin =
    routeDurationSec > 0
      ? Math.max(1, Math.round(routeDurationSec / 60))
      : estimateEtaMinutes(remainingM, speedKmh || 4.8);

  const handleRouteMetrics = useCallback(
    (info: { distanceM: number; durationSec: number; error: string | null; pathPoints: GeoPoint[] }) => {
      setRouteDistanceM(info.distanceM);
      setRouteDurationSec(info.durationSec);
      setRouteModeNote(info.error);
      setRoutePath(info.pathPoints);
    },
    []
  );

  const locateOnce = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError(
        isKu
          ? "ئامێرەکەت پشتگیریی GPS ناکات."
          : isAr
            ? "جهازك لا يدعم نظام GPS."
            : "Geolocation is not supported by your browser."
      );
      return;
    }
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentPos(pt);
        setMapCenter(pt);
      },
      () => {
        setGpsError(
          isKu
            ? "دەستگەیشتن بە شوێنی GPS ڕێگەی پێنەدراوە. تکایە لە ڕێکخستنی وێبگەڕەکەت مۆڵەتی Location بدە."
            : isAr
              ? "تم رفض إذن الموقع GPS. يرجى تفعيل خدمة الموقع في المتصفح."
              : "Location permission denied. Please enable GPS access in your browser settings."
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 5_000 }
    );
  }, [isAr, isKu]);

  useEffect(() => {
    locateOnce();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [locateOnce]);

  const askDoctorWalkCoach = useCallback(async () => {
    if (coachLoading) return;
    setCoachLoading(true);
    setCoachError(null);
    try {
      const res = await apiFetch("/api/ai/walk-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        timeoutMs: 18_000,
        maxRetries: 1,
        body: JSON.stringify({
          distanceKm: Number((distanceM / 1000).toFixed(2)),
          elapsedMinutes: Math.max(1, Math.round(elapsedSec / 60)),
          steps,
          calories,
          speedKmh: Number(speedKmh.toFixed(1)),
          pace,
          fatigue,
          remainingKm: Number((remainingM / 1000).toFixed(2)),
          etaMinutes: etaMin,
          language,
          dialect,
          dietStyle: profile.dietStyle,
        }),
      });
      if (!res.ok) {
        throw await parseApiErrorResponse(res, language);
      }
      const data = await res.json();
      setCoachMessage(String(data.advice || data.message || "").trim());
    } catch (err: unknown) {
      setCoachError(
        err instanceof ApiClientError
          ? err.userMessage
          : getLocalizedApiError(language, "cors_or_network")
      );
    } finally {
      setCoachLoading(false);
    }
  }, [
    calories,
    coachLoading,
    dialect,
    distanceM,
    elapsedSec,
    etaMin,
    fatigue,
    language,
    pace,
    profile.dietStyle,
    remainingM,
    speedKmh,
    steps,
  ]);

  // Deterministic coaching triggers evaluated BEFORE calling AI API (saves API quota & catches off-route immediately)
  useEffect(() => {
    if (!tracking) return;
    if (speedKmh > baselineSpeedRef.current && elapsedSec >= 30) {
      baselineSpeedRef.current = speedKmh;
    }
    const elapsedMin = elapsedSec / 60;
    const t = evaluateWalkCoachTriggers({
      offRouteMeters,
      elapsedMinutes: elapsedMin,
      distanceKm: distanceM / 1000,
      baselineSpeedKmh: baselineSpeedRef.current,
      currentSpeedKmh: speedKmh,
      elevationGainM,
      lastHydrationAlertMin: lastHydrationAlertMinRef.current,
    });
    if (t.trigger === "off_route") {
      setTriggerBanner(isKu ? t.localMessageKu : isAr ? t.localMessageAr : t.localMessageEn);
    } else if (t.trigger === "hydration") {
      lastHydrationAlertMinRef.current = elapsedMin;
      setTriggerBanner(isKu ? t.localMessageKu : isAr ? t.localMessageAr : t.localMessageEn);
    } else if (t.trigger === "pace_drop" || t.trigger === "elevation") {
      setTriggerBanner(isKu ? t.localMessageKu : isAr ? t.localMessageAr : t.localMessageEn);
    } else if (offRouteMeters <= 30) {
      setTriggerBanner((prev) => (prev && prev.includes("45") ? null : prev));
    }

    const milestone = Math.floor(distanceM / 500);
    if ((milestone >= 1 && milestone > lastCoachMilestoneRef.current) || (t.shouldCallAi && elapsedSec > 300 && milestone > lastCoachMilestoneRef.current)) {
      lastCoachMilestoneRef.current = milestone;
      void askDoctorWalkCoach();
    }
  }, [askDoctorWalkCoach, distanceM, elapsedSec, elevationGainM, isAr, isKu, offRouteMeters, speedKmh, tracking]);

  const startTracking = () => {
    if (!navigator.geolocation) {
      setGpsError(isKu ? "ئامێرەکەت پشتگیریی GPS ناکات." : "Geolocation is not supported.");
      return;
    }
    setGpsError(null);
    setSavedNotice(false);
    setTriggerBanner(null);
    setTracking(true);
    // Monotonic clock anchor prevents wall-clock drift or manipulation
    monotonicStartRef.current = performance.now();

    timerRef.current = window.setInterval(() => {
      if (monotonicStartRef.current !== null) {
        const deltaSec = (performance.now() - monotonicStartRef.current) / 1000;
        setElapsedSec(Math.floor(accumulatedSecRef.current + deltaSec));
      }
    }, 1000);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const pt: GeoPoint = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCurrentPos(pt);
        setMapCenter(pt);
        if (typeof pos.coords.altitude === "number" && Number.isFinite(pos.coords.altitude)) {
          if (lastAltRef.current !== null) {
            const gain = pos.coords.altitude - lastAltRef.current;
            if (gain >= 1.5 && gain <= 40) {
              setElevationGainM((prev) => prev + gain);
            }
          }
          lastAltRef.current = pos.coords.altitude;
        }
        setTrackPoints((prev) => {
          if (prev.length === 0) return [pt];
          const last = prev[prev.length - 1];
          const delta = haversineMeters(last, pt);
          // Filter GPS jitter (<4m) and unrealistic jumps (>150m in a single tick)
          if (delta < 4 || delta > 150) return prev;
          setDistanceM((d) => d + delta);
          return [...prev, pt];
        });
      },
      () => {
        setGpsError(
          isKu
            ? "سیگناڵی GPS وەستا. تکایە دڵنیابە Location چالاکە."
            : isAr
              ? "تعذر التقاط إشارة GPS."
              : "Could not receive live GPS updates."
        );
      },
      { enableHighAccuracy: true, maximumAge: 1500, timeout: 10_000 }
    );
  };

  const stopTracking = () => {
    setTracking(false);
    if (monotonicStartRef.current !== null) {
      accumulatedSecRef.current += (performance.now() - monotonicStartRef.current) / 1000;
      monotonicStartRef.current = null;
    }
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const resetSession = () => {
    stopTracking();
    accumulatedSecRef.current = 0;
    lastAltRef.current = null;
    baselineSpeedRef.current = 0;
    lastHydrationAlertMinRef.current = 0;
    setTrackPoints([]);
    setRoutePath([]);
    setDistanceM(0);
    setElevationGainM(0);
    setElapsedSec(0);
    setDestination(null);
    setRouteDistanceM(0);
    setRouteDurationSec(0);
    setTriggerBanner(null);
    setCoachMessage("");
    setCoachError(null);
    lastCoachMilestoneRef.current = 0;
    setSavedNotice(false);
  };

  const handleSave = () => {
    onSaveWalkSession({
      distanceKm: Number((distanceM / 1000).toFixed(2)),
      calories,
      steps,
      durationMin: Math.max(1, Math.round(elapsedSec / 60)),
    });
    setSavedNotice(true);
  };

  return (
    <div className="space-y-5">
      {/* Live Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 tabular-nums">
        {[
          {
            label: isKu ? "مەودای ڕۆشتوو" : isAr ? "المسافة" : "Distance",
            value: `${(distanceM / 1000).toFixed(2)} km`,
            Icon: RouteIcon,
            accent: isDark ? "text-red-400" : "text-[#389E0D]",
          },
          {
            label: isKu ? "هەنگاوەکان" : isAr ? "الخطوات" : "Steps",
            value: steps.toLocaleString(),
            Icon: Footprints,
            accent: isDark ? "text-white" : "text-[#0B0D0C]",
          },
          {
            label: isKu ? "کالۆری سووتاو" : isAr ? "السعرات" : "Calories",
            value: `${calories} kcal`,
            Icon: Flame,
            accent: "text-orange-500",
          },
          {
            label: isKu ? "هەوراز (Elevation)" : "Elevation",
            value: `+${Math.round(elevationGainM)} m`,
            Icon: Mountain,
            accent: isDark ? "text-amber-400" : "text-teal-600",
          },
          {
            label: isKu ? "کاتی تێپەڕیو" : isAr ? "الوقت" : "Elapsed",
            value: formatDurationClock(elapsedSec),
            Icon: Clock,
            accent: "text-sky-500",
          },
          {
            label: isKu ? "خێرایی / گەیشتن" : isAr ? "السرعة / الوصول" : "Pace / ETA",
            value: destination ? `${etaMin} min` : `${pace}`,
            Icon: Navigation,
            accent: isDark ? "text-red-400" : "text-emerald-700",
          },
        ].map(({ label, value, Icon, accent }) => (
          <div
            key={label}
            className={`rounded-2xl p-4 border ${
              isDark ? "bg-[#09090B] border-white/10 text-white" : "bg-white border-black/[0.08] text-[#0B0D0C]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold ${isDark ? "text-white/55" : "text-[#0B0D0C]/55"}`}>{label}</span>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <p className="mt-1.5 font-display-kf text-xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      {/* Controls & GPS Error */}
      <div
        className={`rounded-[2rem] p-5 border space-y-4 ${
          isDark ? "bg-[#09090B] border-white/12 text-white" : "bg-white border-black/[0.08] text-[#0B0D0C]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display-kf text-lg font-extrabold">
              {isKu
                ? "ڕۆشتن بەپێ و نەخشەی Google Maps"
                : isAr
                  ? "المشي وتتبع المسار عبر Google Maps"
                  : "Live Walking Tracker & Google Maps"}
            </h3>
            <p className={`text-xs ${isDark ? "text-white/60" : "text-[#0B0D0C]/65"}`}>
              {isKu
                ? "لەسەر نەخشەکە کلیک بکە تا ئامانج دیاری بکەیت، هێڵی ڕێنیشاندەر و ETA و هۆشداری لادان لە ڕێڕەو چالاک دەبن."
                : isAr
                  ? "اضغط على أي مكان في الخريطة لتحديد وجهتك ورسم مسار المشي."
                  : "Tap anywhere on the map to pin a destination with route polyline, ETA, elevation, and off-route alerts."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={locateOnce}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F4] px-3.5 py-2 text-xs font-bold text-[#0B0D0C] hover:bg-black/10 cursor-pointer"
            >
              <LocateFixed className="h-3.5 w-3.5 text-[#389E0D]" />
              <span>{isKu ? "شوێنم" : isAr ? "موقعي" : "My GPS"}</span>
            </button>
            <button
              type="button"
              onClick={tracking ? stopTracking : startTracking}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold cursor-pointer ${
                tracking ? "bg-rose-600 text-white" : "liquid-glass-lime text-[#0B0D0C]"
              }`}
            >
              {tracking ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>
                {tracking
                  ? isKu ? "وەستاندن" : isAr ? "إيقاف" : "Stop"
                  : isKu ? "دەستپێکردنی ڕۆشتن" : isAr ? "بدء المشي" : "Start Walk"}
              </span>
            </button>
            <button
              type="button"
              onClick={resetSession}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F4] px-3.5 py-2 text-xs font-bold text-[#0B0D0C] hover:bg-black/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isKu ? "نوێ" : "Reset"}</span>
            </button>
          </div>
        </div>

        {gpsError && (
          <div className="flex items-start gap-2 rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{gpsError}</span>
          </div>
        )}

        {triggerBanner && (
          <div className={`flex items-start gap-2 rounded-2xl border p-3 text-xs font-bold ${
            offRouteMeters > 45
              ? "bg-red-950/80 border-red-500/60 text-red-200"
              : isDark
                ? "bg-zinc-900 border-amber-500/40 text-amber-200"
                : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}>
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{triggerBanner}</span>
          </div>
        )}

        {/* Interactive Google Map */}
        <div className="overflow-hidden rounded-[1.5rem] border border-black/10 h-[380px] sm:h-[440px] bg-[#F4F6F4] relative">
          {GOOGLE_MAPS_KEY ? (
            <APIProvider apiKey={GOOGLE_MAPS_KEY} libraries={["routes", "marker"]}>
              <GoogleMap
                defaultCenter={mapCenter}
                center={mapCenter}
                defaultZoom={14}
                mapId="DEMO_MAP_ID"
                gestureHandling="greedy"
                disableDefaultUI={false}
                internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
                onClick={(ev) => {
                  const latLng = ev.detail?.latLng;
                  if (latLng) {
                    setDestination({ lat: latLng.lat, lng: latLng.lng });
                  }
                }}
              >
                {currentPos && (
                  <AdvancedMarker position={currentPos} title={isKu ? "شوێنی تۆ" : "Your position"}>
                    <Pin background="#0B0D0C" borderColor="#6CE52B" glyphColor="#6CE52B" />
                  </AdvancedMarker>
                )}
                {destination && (
                  <AdvancedMarker position={destination} title={isKu ? "ئامانج" : "Destination"}>
                    <Pin background="#6CE52B" borderColor="#0B0D0C" glyphColor="#0B0D0C" />
                  </AdvancedMarker>
                )}
                <RouteAndTrackOverlay
                  origin={currentPos}
                  destination={destination}
                  trackPoints={trackPoints}
                  onRouteMetrics={handleRouteMetrics}
                />
              </GoogleMap>
            </APIProvider>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-2">
              <MapPin className="h-8 w-8 text-[#389E0D]" />
              <p className="text-sm font-bold text-[#0B0D0C]">
                {isKu
                  ? "کلیلی Google Maps هێشتا بار نەکراوە (VITE_GOOGLE_MAPS_API_KEY)"
                  : "Google Maps key is not loaded yet (VITE_GOOGLE_MAPS_API_KEY)"}
              </p>
              <p className="text-xs text-[#0B0D0C]/60 max-w-sm">
                {isKu
                  ? "دوای ڕیستارتکردنی سێرڤەر نەخشە و ڕێنیشاندەری هێڵ بە تەواوی چالاک دەبێت."
                  : "Restart the app server to load your provisioned Google Maps key."}
              </p>
            </div>
          )}

          {destination && (
            <div className="absolute bottom-3 start-3 rounded-2xl bg-[#0B0D0C]/90 text-white px-4 py-2.5 text-xs flex items-center gap-3 backdrop-blur-md">
              <span className="font-bold text-[#6CE52B]">
                {(remainingM / 1000).toFixed(2)} km
              </span>
              <span>·</span>
              <span>
                {etaMin} {isKu ? "خولەک ماوە" : isAr ? "دقيقة متبقية" : "min ETA"}
              </span>
              {routeModeNote === "DIRECT_LINE" && (
                <span className="text-[10px] text-amber-300">(direct)</span>
              )}
              <button
                type="button"
                onClick={() => setDestination(null)}
                className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer"
              >
                {isKu ? "لابردن" : "Clear"}
              </button>
            </div>
          )}
        </div>

        {/* Save Session + AI Coaching Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 rounded-2xl bg-[#F4F6F4] p-4 border border-black/[0.06] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0B0D0C]">
                <Sparkles className="h-4 w-4 text-[#389E0D]" />
                <span>
                  {isKu ? "ڕێنماییکەری زیرەکی دکتۆر لە کاتی ڕۆشتن" : isAr ? "مدرب المشي الذكي دكتور" : "Doctor AI Live Walking Coach"}
                </span>
              </div>
              <button
                type="button"
                disabled={coachLoading}
                onClick={() => void askDoctorWalkCoach()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D0C] px-3.5 py-1.5 text-[11px] font-bold text-[#6CE52B] cursor-pointer disabled:opacity-60"
              >
                {coachLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>{isKu ? "ڕێنمایی ئێستا" : isAr ? "نصيحة الآن" : "Get AI Guidance"}</span>
              </button>
            </div>

            {coachError ? (
              <p className="text-xs text-rose-600 font-semibold">{coachError}</p>
            ) : coachMessage ? (
              <p className="text-xs sm:text-sm leading-relaxed text-[#0B0D0C]">{coachMessage}</p>
            ) : (
              <p className="text-xs text-[#0B0D0C]/65">
                {isKu
                  ? "لە کاتی ڕۆشتندا دکتۆر هەموو ٥٠٠ مەترێک یان هەر کاتێک دوگمەکە دابگریت بەپێی مەودا و کالۆری و ماندووبوونت ڕێنماییت دەکات (ئاو خواردنەوە، خێرایی، ئەلیکترۆلایت)."
                  : "Doctor analyzes your real distance, calories, pace, and effort every 500m (or on demand) to guide hydration, electrolytes, and pacing."}
              </p>
            )}
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl bg-[#0B0D0C] text-white p-4 gap-3">
            <div className="text-xs space-y-1">
              <p className="font-bold text-[#6CE52B]">
                {isKu ? "دۆخی جەستە" : "Effort Level"}: {fatigue.toUpperCase()}
              </p>
              <p className="text-white/70">
                {isKu
                  ? "بەپێی کێش و باڵای پرۆفایلەکەت کالۆری و هەنگاو هەژمار دەکرێن."
                  : `Calibrated to ${profile.weightKg} kg & ${profile.heightCm} cm.`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={distanceM < 5 && elapsedSec < 5}
              className="liquid-glass-lime inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-extrabold text-[#0B0D0C] disabled:opacity-45 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>
                {savedNotice
                  ? isKu ? "تۆمارکرا!" : "Saved!"
                  : isKu ? "تۆمارکردنی ڕۆشتن (+120 XP)" : "Save Walk (+120 XP)"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
