import test from "node:test";
import assert from "node:assert/strict";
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
} from "./walkingMath";

test("haversineMeters computes accurate distance between real coordinates", () => {
  // Erbil Citadel to Sami Abdulrahman Park (~2.7 km)
  const d = haversineMeters(
    { lat: 36.1912, lng: 44.0092 },
    { lat: 36.1886, lng: 43.9814 }
  );
  assert.ok(d > 2400 && d < 2700, `expected ~2.5km, got ${d}`);
});

test("estimateSteps scales with user height and speed", () => {
  const walkSteps = estimateSteps(1000, 175, 4.5);
  const runSteps = estimateSteps(1000, 175, 9.0);
  assert.ok(walkSteps > 1200 && walkSteps < 1500);
  assert.ok(runSteps < walkSteps);
});

test("estimateCaloriesBurned increases with speed, distance, and weight", () => {
  const walkCal = estimateCaloriesBurned(80, 2000, 25 * 60);
  const runCal = estimateCaloriesBurned(80, 4000, 25 * 60);
  assert.ok(walkCal > 80 && walkCal < 200);
  assert.ok(runCal > walkCal * 1.6);
});

test("formatPaceMinPerKm and formatDurationClock format accurately", () => {
  assert.equal(formatPaceMinPerKm(1000, 360), "06:00");
  assert.equal(formatDurationClock(125), "02:05");
  assert.equal(formatDurationClock(3725), "1:02:05");
  assert.equal(estimateEtaMinutes(1600, 4.8), 20);
  assert.equal(assessFatigueLevel(5200, 2400, 7.8), "high");
});

test("distanceToPolylineMeters detects on-route and off-route distance accurately", () => {
  const line = [
    { lat: 36.19, lng: 44.0 },
    { lat: 36.19, lng: 44.01 },
  ];
  assert.ok(distanceToPolylineMeters({ lat: 36.19, lng: 44.005 }, line) <= 5);
  const off = distanceToPolylineMeters({ lat: 36.191, lng: 44.005 }, line);
  assert.ok(off > 90 && off < 130, `expected ~111m off-route, got ${off}`);
});

test("estimateElevationCaloriesBonus and evaluateWalkCoachTriggers fire correctly", () => {
  assert.ok(estimateElevationCaloriesBonus(80, 100) >= 100);
  assert.equal(
    evaluateWalkCoachTriggers({
      offRouteMeters: 80,
      elapsedMinutes: 10,
      distanceKm: 1,
      baselineSpeedKmh: 5,
      currentSpeedKmh: 5,
      elevationGainM: 0,
      lastHydrationAlertMin: 0,
    }).trigger,
    "off_route"
  );
  assert.equal(
    evaluateWalkCoachTriggers({
      offRouteMeters: 0,
      elapsedMinutes: 10,
      distanceKm: 1.2,
      baselineSpeedKmh: 6.0,
      currentSpeedKmh: 3.5,
      elevationGainM: 0,
      lastHydrationAlertMin: 0,
    }).trigger,
    "pace_drop"
  );
  assert.equal(
    evaluateWalkCoachTriggers({
      offRouteMeters: 0,
      elapsedMinutes: 18,
      distanceKm: 1.5,
      baselineSpeedKmh: 5,
      currentSpeedKmh: 5,
      elevationGainM: 5,
      lastHydrationAlertMin: 0,
    }).trigger,
    "hydration"
  );
  assert.equal(
    evaluateWalkCoachTriggers({
      offRouteMeters: 0,
      elapsedMinutes: 6,
      distanceKm: 0.7,
      baselineSpeedKmh: 5,
      currentSpeedKmh: 5,
      elevationGainM: 40,
      lastHydrationAlertMin: 0,
    }).trigger,
    "elevation"
  );
});

