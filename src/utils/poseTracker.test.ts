import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateAngle3D,
  createInitialRuntime,
  EXERCISE_ORDER,
  EXERCISE_SPECS,
  selectVisibleSide,
  updateExerciseRuntime,
} from "./poseTracker";

test("all 9 requested exercises are registered in order", () => {
  assert.deepEqual(EXERCISE_ORDER, [
    "squat",
    "pushup",
    "bicep_curl",
    "shoulder_press",
    "lunge",
    "jumping_jack",
    "pullup",
    "plank",
    "wall_sit",
  ]);
  assert.equal(EXERCISE_SPECS.plank.mode, "hold");
  assert.equal(EXERCISE_SPECS.wall_sit.mode, "hold");
  assert.equal(EXERCISE_SPECS.bicep_curl.inverted, true);
  assert.equal(EXERCISE_SPECS.pullup.inverted, true);
});

test("calculateAngle3D returns 90 and 180 degrees accurately", () => {
  const rightAngle = calculateAngle3D(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 }
  );
  assert.ok(Math.abs(rightAngle - 90) < 0.01);

  const straight = calculateAngle3D(
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 }
  );
  assert.ok(Math.abs(straight - 180) < 0.01);
});

test("updateExerciseRuntime counts squat reps through up -> down transition", () => {
  let state = createInitialRuntime();
  const spec = EXERCISE_SPECS.squat;

  // Standing straight (up)
  for (let i = 0; i < 5; i++) {
    state = updateExerciseRuntime(spec, state, 172, i * 100);
  }
  assert.equal(state.stage, "up");
  assert.equal(state.reps, 0);

  // Squatting deep (down)
  for (let i = 0; i < 5; i++) {
    state = updateExerciseRuntime(spec, state, 82, 600 + i * 100);
  }
  assert.equal(state.stage, "down");
  assert.equal(state.reps, 1);
});

test("updateExerciseRuntime counts inverted bicep_curl reps through down -> up", () => {
  let state = createInitialRuntime();
  const spec = EXERCISE_SPECS.bicep_curl;

  // Arm extended (down)
  for (let i = 0; i < 5; i++) {
    state = updateExerciseRuntime(spec, state, 168, i * 100);
  }
  assert.equal(state.stage, "down");
  assert.equal(state.reps, 0);

  // Curled up
  for (let i = 0; i < 5; i++) {
    state = updateExerciseRuntime(spec, state, 38, 600 + i * 100);
  }
  assert.equal(state.stage, "up");
  assert.equal(state.reps, 1);
});

test("updateExerciseRuntime accumulates plank hold seconds inside 155-180 deg", () => {
  let state = createInitialRuntime();
  const spec = EXERCISE_SPECS.plank;

  state = updateExerciseRuntime(spec, state, 170, 1000);
  state = updateExerciseRuntime(spec, state, 172, 2500);
  assert.equal(state.stage, "holding");
  assert.ok(Math.abs(state.holdSeconds - 1.5) < 0.01);

  // Out of range pauses hold timer
  state = updateExerciseRuntime(spec, state, 120, 3500);
  state = updateExerciseRuntime(spec, state, 120, 4500);
  state = updateExerciseRuntime(spec, state, 120, 5500);
  assert.equal(state.stage, "adjust");
});

test("selectVisibleSide chooses side with higher average landmark visibility", () => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0.4 }));
  lm[12].visibility = 0.95;
  lm[14].visibility = 0.92;
  lm[16].visibility = 0.9;
  const picked = selectVisibleSide(lm, [11, 13, 15]);
  assert.equal(picked.side, "RIGHT");
  assert.deepEqual(picked.joints, [12, 14, 16]);
});
