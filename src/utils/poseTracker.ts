export type ExerciseKey =
  | "squat"
  | "pushup"
  | "bicep_curl"
  | "shoulder_press"
  | "lunge"
  | "jumping_jack"
  | "pullup"
  | "plank"
  | "wall_sit";

export type ExerciseMode = "reps" | "hold";
export type ExerciseStage = "up" | "down" | "holding" | "adjust" | null;
export type BodySide = "LEFT" | "RIGHT";

export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface ExerciseSpec {
  key: ExerciseKey;
  nameEn: string;
  nameKu: string;
  descKu: string;
  descEn: string;
  mode: ExerciseMode;
  joints: [number, number, number];
  downAngle: number;
  upAngle: number;
  inverted?: boolean;
  targetHoldMin: number;
  targetHoldMax: number;
  minVisibility: number;
}

export interface ExerciseRuntime {
  reps: number;
  stage: ExerciseStage;
  angle: number;
  holdSeconds: number;
  lastTickMs: number | null;
  feedback: string;
  feedbackKu: string;
  angleWindow: number[];
}

export interface PoseFramePayload {
  exercise: ExerciseKey;
  mode: ExerciseMode;
  reps: number;
  holdSeconds: number;
  stage: ExerciseStage;
  angle: number;
  feedback: string;
  feedbackKu: string;
  detected: boolean;
  side: BodySide;
  activeJoints: [number, number, number];
}

export const LEFT_TO_RIGHT: Record<number, number> = {
  11: 12, // shoulder
  13: 14, // elbow
  15: 16, // wrist
  23: 24, // hip
  25: 26, // knee
  27: 28, // ankle
};

export const POSE_CONNECTIONS: Array<[number, number]> = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

export const EXERCISE_SPECS: Record<ExerciseKey, ExerciseSpec> = {
  squat: {
    key: "squat",
    nameEn: "Squat",
    nameKu: "سکوات",
    descKu: "هەژمارکردنی دووبارە بە گۆشەی ئەژنۆ.",
    descEn: "Rep counting using knee angle.",
    mode: "reps",
    joints: [23, 25, 27],
    downAngle: 95.0,
    upAngle: 160.0,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
  pushup: {
    key: "pushup",
    nameEn: "Push-up",
    nameKu: "شناو",
    descKu: "هەژمارکردنی دووبارە بە گۆشەی ئەنیشک.",
    descEn: "Rep counting using elbow angle.",
    mode: "reps",
    joints: [11, 13, 15],
    downAngle: 90.0,
    upAngle: 155.0,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
  bicep_curl: {
    key: "bicep_curl",
    nameEn: "Bicep Curl",
    nameKu: "بایسێپس",
    descKu: "هەژمارکردنی دووبارە بە گۆشەی قۆڵ.",
    descEn: "Rep counting using arm curl angle.",
    mode: "reps",
    joints: [11, 13, 15],
    downAngle: 155.0,
    upAngle: 45.0,
    inverted: true,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
  shoulder_press: {
    key: "shoulder_press",
    nameEn: "Shoulder Press",
    nameKu: "پێچی شان",
    descKu: "هەژمارکردنی دووبارە بە گۆشەی شان و ئەنیشک.",
    descEn: "Rep counting using shoulder-elbow angle.",
    mode: "reps",
    joints: [23, 11, 13],
    downAngle: 80.0,
    upAngle: 160.0,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
  lunge: {
    key: "lunge",
    nameEn: "Lunge",
    nameKu: "لانج",
    descKu: "هەژمارکردنی دووبارە بە گۆشەی قاچی پێشەوە.",
    descEn: "Rep counting using front knee angle.",
    mode: "reps",
    joints: [23, 25, 27],
    downAngle: 95.0,
    upAngle: 160.0,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
  jumping_jack: {
    key: "jumping_jack",
    nameEn: "Jumping Jack",
    nameKu: "جەمپینگ جاک",
    descKu: "هەژمارکردنی دووبارە بە گۆشەی کردنەوە و داخستنی قۆڵ.",
    descEn: "Rep counting using arm abduction angle.",
    mode: "reps",
    joints: [23, 11, 15],
    downAngle: 35.0,
    upAngle: 145.0,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
  pullup: {
    key: "pullup",
    nameEn: "Pull-up",
    nameKu: "بارفیکس",
    descKu: "هەژمارکردنی دووبارە بە گۆشەی ئەنیشک لە کاتی بەرزبوونەوە.",
    descEn: "Rep counting using elbow flexion while pulling.",
    mode: "reps",
    joints: [11, 13, 15],
    downAngle: 155.0,
    upAngle: 65.0,
    inverted: true,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
  plank: {
    key: "plank",
    nameEn: "Plank",
    nameKu: "پلانک",
    descKu: "هەژمارکردنی کات (چرکە) بە ڕێکیی جەستە.",
    descEn: "Hold timer (seconds) keeping body straight.",
    mode: "hold",
    joints: [11, 23, 27],
    downAngle: 160.0,
    upAngle: 180.0,
    targetHoldMin: 155.0,
    targetHoldMax: 180.0,
    minVisibility: 0.38,
  },
  wall_sit: {
    key: "wall_sit",
    nameEn: "Wall Sit",
    nameKu: "دانیشتنی دیوار",
    descKu: "هەژمارکردنی کات (چرکە) لە دۆخی دانیشتن بەرامبەر دیوار.",
    descEn: "Hold timer (seconds) against a wall at ~90 deg.",
    mode: "hold",
    joints: [23, 25, 27],
    downAngle: 90.0,
    upAngle: 110.0,
    targetHoldMin: 75.0,
    targetHoldMax: 115.0,
    minVisibility: 0.38,
  },
};

export const EXERCISE_ORDER: ExerciseKey[] = [
  "squat",
  "pushup",
  "bicep_curl",
  "shoulder_press",
  "lunge",
  "jumping_jack",
  "pullup",
  "plank",
  "wall_sit",
];

/**
 * 3D joint angle in degrees (matches PoseGeometry.angle_3d from Python).
 */
export function calculateAngle3D(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const baz = (a.z ?? 0) - (b.z ?? 0);

  const bcx = c.x - b.x;
  const bcy = c.y - b.y;
  const bcz = (c.z ?? 0) - (b.z ?? 0);

  const na = Math.hypot(bax, bay, baz);
  const nc = Math.hypot(bcx, bcy, bcz);
  if (na === 0 || nc === 0) return 0;

  const dot = bax * bcx + bay * bcy + baz * bcz;
  const cosVal = Math.max(-1, Math.min(1, dot / (na * nc)));
  return (Math.acos(cosVal) * 180) / Math.PI;
}

export function createInitialRuntime(): ExerciseRuntime {
  return {
    reps: 0,
    stage: null,
    angle: 0,
    holdSeconds: 0,
    lastTickMs: null,
    feedback: "Ready",
    feedbackKu: "ئامادە",
    angleWindow: [],
  };
}

export function selectVisibleSide(
  landmarks: PoseLandmark[],
  joints: [number, number, number]
): { joints: [number, number, number]; side: BodySide } {
  const leftJoints = joints;
  const rightJoints: [number, number, number] = [
    LEFT_TO_RIGHT[joints[0]] ?? joints[0],
    LEFT_TO_RIGHT[joints[1]] ?? joints[1],
    LEFT_TO_RIGHT[joints[2]] ?? joints[2],
  ];

  const leftVis =
    leftJoints.reduce((sum, idx) => sum + (landmarks[idx]?.visibility ?? 0), 0) / 3;
  const rightVis =
    rightJoints.reduce((sum, idx) => sum + (landmarks[idx]?.visibility ?? 0), 0) / 3;

  return rightVis > leftVis
    ? { joints: rightJoints, side: "RIGHT" }
    : { joints: leftJoints, side: "LEFT" };
}

export function evaluateFormCheck(
  key: ExerciseKey,
  landmarks: PoseLandmark[],
  angle: number
): { en: string; ku: string } {
  if (key === "squat") {
    const torsoLean = Math.abs((landmarks[11]?.x ?? 0) - (landmarks[23]?.x ?? 0));
    if (torsoLean > 0.28) return { en: "Keep chest up", ku: "سنگت بەرز ڕابگرە" };
    return angle < 75
      ? { en: "Deep squat", ku: "سکواتی قووڵ" }
      : { en: "Good form", ku: "فۆرمی باش" };
  }

  if (key === "pushup") {
    const shoulderY = landmarks[11]?.y ?? 0;
    const ankleY = landmarks[27]?.y ?? 0;
    const hipY = landmarks[23]?.y ?? 0;
    const hipOffset = Math.abs(hipY - (shoulderY + ankleY) / 2);
    return hipOffset > 0.14
      ? { en: "Keep core straight", ku: "ناوکت ڕێک ڕابگرە" }
      : { en: "Good form", ku: "فۆرمی باش" };
  }

  if (key === "plank") {
    return angle < 155
      ? { en: "Hold straight line", ku: "جەستەت بە هێڵی ڕێک ڕابگرە" }
      : { en: "Good plank", ku: "پلانکی نایاب" };
  }

  if (key === "wall_sit") {
    return angle < 75 || angle > 115
      ? { en: "Adjust knee to ~90 deg", ku: "ئەژنۆت لە نزیک ٩٠ پلە دابنێ" }
      : { en: "Good wall sit", ku: "دانیشتنی دیواری دروست" };
  }

  return { en: "Tracking", ku: "چاودێری دەکرێت" };
}

/**
 * Pure step update for rep/hold state machine (matches AllExercisesTracker.process_frame).
 */
export function updateExerciseRuntime(
  spec: ExerciseSpec,
  state: ExerciseRuntime,
  rawAngle: number,
  nowMs: number,
  landmarks?: PoseLandmark[]
): ExerciseRuntime {
  const nextWindow = [...state.angleWindow, rawAngle];
  if (nextWindow.length > 3) nextWindow.shift();
  const angle = nextWindow.reduce((s, v) => s + v, 0) / nextWindow.length;

  let reps = state.reps;
  let stage: ExerciseStage = state.stage;
  let holdSeconds = state.holdSeconds;
  let lastTickMs = state.lastTickMs;

  if (spec.mode === "reps") {
    if (!spec.inverted) {
      if (angle > spec.upAngle) stage = "up";
      else if (angle < spec.downAngle && (stage === "up" || stage === null)) {
        if (stage === "up") reps += 1;
        stage = "down";
      }
    } else {
      if (angle > spec.downAngle) stage = "down";
      else if (angle < spec.upAngle && (stage === "down" || stage === null)) {
        if (stage === "down") reps += 1;
        stage = "up";
      }
    }
  } else {
    const inHold = angle >= spec.targetHoldMin && angle <= spec.targetHoldMax;
    if (inHold) {
      if (lastTickMs !== null) {
        holdSeconds += Math.max(0, (nowMs - lastTickMs) / 1000);
      }
      lastTickMs = nowMs;
      stage = "holding";
    } else {
      lastTickMs = null;
      stage = "adjust";
    }
  }

  const fb = landmarks
    ? evaluateFormCheck(spec.key, landmarks, angle)
    : spec.mode === "hold" && stage === "holding"
      ? { en: `Good ${spec.nameEn.toLowerCase()}`, ku: "فۆرمی باش" }
      : { en: "Tracking", ku: "چاودێری دەکرێت" };

  return {
    reps,
    stage,
    angle,
    holdSeconds,
    lastTickMs,
    feedback: fb.en,
    feedbackKu: fb.ku,
    angleWindow: nextWindow,
  };
}
