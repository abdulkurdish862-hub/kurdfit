import { useState, useEffect, useRef, useCallback } from "react";
import {
  Camera,
  CameraOff,
  RotateCcw,
  Check,
  AlertCircle,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import {
  calculateAngle3D,
  createInitialRuntime,
  EXERCISE_ORDER,
  EXERCISE_SPECS,
  POSE_CONNECTIONS,
  selectVisibleSide,
  updateExerciseRuntime,
  type BodySide,
  type ExerciseKey,
  type ExerciseRuntime,
  type PoseLandmark,
} from "../utils/poseTracker";
import type { AppLanguage } from "../types/kurdFit";

interface CameraWorkoutTrackerViewProps {
  language: AppLanguage;
  onLogCompletedSession: (summary: {
    exerciseName: string;
    reps: number;
    holdSeconds: number;
  }) => void;
}

const MEDIAPIPE_WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm";
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export function CameraWorkoutTrackerView({
  language,
  onLogCompletedSession,
}: CameraWorkoutTrackerViewProps) {
  const isKu = language === "ku";
  const [activeKey, setActiveKey] = useState<ExerciseKey>("squat");
  const [states, setStates] = useState<Record<ExerciseKey, ExerciseRuntime>>(() => {
    const init = {} as Record<ExerciseKey, ExerciseRuntime>;
    EXERCISE_ORDER.forEach((k) => {
      init[k] = createInitialRuntime();
    });
    return init;
  });

  const [cameraActive, setCameraActive] = useState(false);
  const [loadingModel, setLoadingModel] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [detected, setDetected] = useState(false);
  const [activeSide, setActiveSide] = useState<BodySide>("LEFT");
  const [simAngle, setSimAngle] = useState(165);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const activeKeyRef = useRef<ExerciseKey>(activeKey);
  const statesRef = useRef(states);
  const lastUiSyncRef = useRef(0);

  activeKeyRef.current = activeKey;
  statesRef.current = states;

  const spec = EXERCISE_SPECS[activeKey];
  const currentState = states[activeKey];

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setDetected(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, [stopCamera]);

  const resetCurrent = useCallback(() => {
    const key = activeKeyRef.current;
    setStates((prev) => ({
      ...prev,
      [key]: createInitialRuntime(),
    }));
  }, []);

  const selectExercise = useCallback((key: ExerciseKey) => {
    setActiveKey(key);
    setStates((prev) => ({
      ...prev,
      [key]: { ...prev[key], lastTickMs: null },
    }));
    const targetSpec = EXERCISE_SPECS[key];
    setSimAngle(
      targetSpec.mode === "hold"
        ? Math.round((targetSpec.targetHoldMin + targetSpec.targetHoldMax) / 2)
        : targetSpec.inverted
          ? Math.round(targetSpec.downAngle + 10)
          : Math.round(targetSpec.upAngle + 10)
    );
  }, []);

  // Keyboard shortcuts [1-9] switch exercise, [r] reset (matches Python script)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.key === "r" || e.key === "R") {
        resetCurrent();
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 9 && EXERCISE_ORDER[num - 1]) {
        selectExercise(EXERCISE_ORDER[num - 1]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resetCurrent, selectExercise]);

  // Draw live pose loop
  const runDetectionLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !canvas || !landmarker || !streamRef.current) return;

    const ctx = canvas.getContext("2d");
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    if (ctx && video.readyState >= 2) {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.scale(-1, 1);
      ctx.drawImage(video, -width, 0, width, height);
      ctx.restore();

      const nowMs = performance.now();
      const result = landmarker.detectForVideo(video, nowMs);
      const exKey = activeKeyRef.current;
      const exSpec = EXERCISE_SPECS[exKey];
      const runtime = statesRef.current[exKey];

      if (result.landmarks && result.landmarks.length > 0) {
        const rawLm = result.landmarks[0] as PoseLandmark[];
        // Mirror x coordinates so skeleton matches flipped video
        const lm: PoseLandmark[] = rawLm.map((p) => ({ ...p, x: 1 - p.x }));

        // Draw skeleton lines
        ctx.strokeStyle = "rgba(108, 229, 43, 0.72)";
        ctx.lineWidth = 3;
        POSE_CONNECTIONS.forEach(([a, b]) => {
          const pa = lm[a];
          const pb = lm[b];
          if (!pa || !pb) return;
          ctx.beginPath();
          ctx.moveTo(pa.x * width, pa.y * height);
          ctx.lineTo(pb.x * width, pb.y * height);
          ctx.stroke();
        });

        // Draw joints
        lm.forEach((p, idx) => {
          if (idx > 28) return;
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(p.x * width, p.y * height, 4, 0, Math.PI * 2);
          ctx.fill();
        });

        const { joints, side } = selectVisibleSide(lm, exSpec.joints);
        const visibleEnough = joints.every(
          (j) => (lm[j]?.visibility ?? 0) >= exSpec.minVisibility
        );

        if (visibleEnough) {
          const rawAngle = calculateAngle3D(lm[joints[0]], lm[joints[1]], lm[joints[2]]);
          const updated = updateExerciseRuntime(exSpec, runtime, rawAngle, nowMs, lm);
          statesRef.current = { ...statesRef.current, [exKey]: updated };

          // Highlight active joints
          joints.forEach((j) => {
            const p = lm[j];
            ctx.fillStyle = "#6CE52B";
            ctx.beginPath();
            ctx.arc(p.x * width, p.y * height, 7, 0, Math.PI * 2);
            ctx.fill();
          });

          // Draw degree readout next to pivot joint
          const pivot = lm[joints[1]];
          const px = pivot.x * width + 12;
          const py = pivot.y * height - 10;
          ctx.fillStyle = "rgba(11,13,12,0.82)";
          ctx.fillRect(px - 4, py - 18, 128, 24);
          ctx.fillStyle = "#6CE52B";
          ctx.font = "bold 14px 'JetBrains Mono', monospace";
          ctx.fillText(`${Math.round(updated.angle)}° (${side})`, px, py);

          if (nowMs - lastUiSyncRef.current > 80) {
            lastUiSyncRef.current = nowMs;
            setDetected(true);
            setActiveSide(side);
            setStates((prev) => ({ ...prev, [exKey]: updated }));
          }
        } else if (nowMs - lastUiSyncRef.current > 150) {
          lastUiSyncRef.current = nowMs;
          setDetected(true);
          setStates((prev) => ({
            ...prev,
            [exKey]: {
              ...runtime,
              lastTickMs: null,
              feedback: "Full body not visible",
              feedbackKu: "هەموو جەستە دیار نییە",
            },
          }));
        }
      } else if (nowMs - lastUiSyncRef.current > 200) {
        lastUiSyncRef.current = nowMs;
        setDetected(false);
        setStates((prev) => ({
          ...prev,
          [exKey]: { ...runtime, lastTickMs: null },
        }));
      }
    }

    rafRef.current = requestAnimationFrame(runDetectionLoop);
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    setLoadingModel(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          isKu
            ? "ئەم وێبگەڕە پشتگیریی کامێرا ناکات."
            : "Camera access is not supported in this browser."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      if (!landmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
        landmarkerRef.current = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: POSE_MODEL_URL,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.6,
          minPosePresenceConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });
      }

      setCameraActive(true);
      rafRef.current = requestAnimationFrame(runDetectionLoop);
    } catch (err: unknown) {
      stopCamera();
      const msg =
        err instanceof Error
          ? err.message
          : isKu
            ? "کامێرا نەکرایەوە. دەتوانیت تاقیکردنەوەی گۆشە لە خوارەوە بەکار بهێنیت."
            : "Camera could not start. Use the angle calibration slider below to test reps and holds.";
      setCameraError(msg);
    } finally {
      setLoadingModel(false);
    }
  };

  // Manual angle calibration feed (works offline/no webcam)
  const applySimulatedAngle = (nextAngle: number) => {
    setSimAngle(nextAngle);
    const updated = updateExerciseRuntime(
      spec,
      states[activeKey],
      nextAngle,
      Date.now()
    );
    setStates((prev) => ({ ...prev, [activeKey]: updated }));
  };

  // Hold tick helper when testing hold mode via slider
  useEffect(() => {
    if (cameraActive || spec.mode !== "hold") return;
    if (simAngle < spec.targetHoldMin || simAngle > spec.targetHoldMax) return;
    const id = window.setInterval(() => {
      setStates((prev) => {
        const curr = prev[activeKey];
        if (curr.stage !== "holding") return prev;
        return {
          ...prev,
          [activeKey]: updateExerciseRuntime(spec, curr, simAngle, Date.now()),
        };
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [cameraActive, spec, activeKey, simAngle]);

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="rounded-[2rem] bg-white p-5 border border-black/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display-kf text-xl sm:text-2xl font-extrabold text-[#0B0D0C]">
              {isKu
                ? "کامێرای زیرەکی وەرزش (٩ جوڵە)"
                : "AI Camera Workout Tracker (9 Exercises)"}
            </h2>
            <p className="text-xs text-[#0B0D0C]/65 mt-0.5">
              {isKu
                ? "کورتەکانی تەختەکلیل: [1-9] گۆڕینی جوڵە · [R] سفرکردنەوە"
                : "Keyboard shortcuts: [1–9] switch exercise · [R] reset"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loadingModel}
              onClick={cameraActive ? stopCamera : startCamera}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold transition-transform hover:scale-[1.02] cursor-pointer ${
                cameraActive
                  ? "bg-rose-600 text-white"
                  : "liquid-glass-lime text-[#0B0D0C]"
              }`}
            >
              {loadingModel ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : cameraActive ? (
                <CameraOff className="h-4 w-4" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              <span>
                {loadingModel
                  ? isKu ? "ئامادەکردن..." : "Loading AI..."
                  : cameraActive
                    ? isKu ? "داخستنی کامێرا" : "Stop Camera"
                    : isKu ? "کردنەوەی کامێرا" : "Start Camera"}
              </span>
            </button>
            <button
              type="button"
              onClick={resetCurrent}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F4] px-4 py-2.5 text-xs font-bold text-[#0B0D0C] hover:bg-black/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isKu ? "سفرکردنەوە" : "Reset"}</span>
            </button>
          </div>
        </div>

        {/* 9 Exercise Selector Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
          {EXERCISE_ORDER.map((key, idx) => {
            const ex = EXERCISE_SPECS[key];
            const active = key === activeKey;
            const rt = states[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => selectExercise(key)}
                className={`rounded-2xl px-3 py-2.5 text-start border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0B0D0C] text-white border-[#6CE52B]"
                    : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent hover:border-black/15"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono opacity-65">
                  <span>{idx + 1}</span>
                  <span>{ex.mode === "reps" ? rt.reps : `${rt.holdSeconds.toFixed(0)}s`}</span>
                </div>
                <p className="mt-0.5 text-xs font-extrabold truncate">
                  {isKu ? ex.nameKu : ex.nameEn}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Stage: Camera Canvas + HUD Overlay */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 relative overflow-hidden rounded-[2rem] bg-[#0B0D0C] border border-white/10 aspect-[4/3] flex items-center justify-center">
          <video ref={videoRef} playsInline muted className="hidden" />
          <canvas
            ref={canvasRef}
            data-testid="pose-tracker-canvas"
            className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"}`}
          />

          {!cameraActive && (
            <div className="p-8 text-center text-white space-y-4 max-w-md">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#6CE52B]/15 text-[#6CE52B] border border-[#6CE52B]/40">
                <Camera className="h-8 w-8" />
              </div>
              <h3 className="font-display-kf text-2xl font-extrabold">
                {isKu ? spec.nameKu : spec.nameEn}
              </h3>
              <p className="text-sm text-white/70">
                {isKu ? spec.descKu : spec.descEn}
              </p>
              {cameraError && (
                <div className="flex items-start gap-2 rounded-2xl bg-rose-950/70 border border-rose-500/40 p-3 text-start text-xs text-rose-100">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{cameraError}</span>
                </div>
              )}
              <button
                type="button"
                onClick={startCamera}
                className="liquid-glass-lime inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-[#0B0D0C] cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                <span>{isKu ? "چالاککردنی کامێرای MediaPipe" : "Launch Live Pose Camera"}</span>
              </button>
            </div>
          )}

          {/* On-Screen HUD Dashboard (matches Python cv2 overlay) */}
          <div className="pointer-events-none absolute top-4 start-4 rounded-2xl bg-black/80 backdrop-blur-md border border-[#6CE52B]/35 p-4 text-white min-w-[215px] space-y-1 tabular-nums">
            <p className="text-xs font-bold text-white/80">
              {isKu ? spec.nameKu : spec.nameEn} ({spec.mode})
            </p>
            <p
              data-testid="tracker-metric"
              className="font-display-kf text-3xl font-extrabold text-[#6CE52B]"
            >
              {spec.mode === "reps"
                ? `${currentState.reps} ${isKu ? "جار" : "Reps"}`
                : `${currentState.holdSeconds.toFixed(1)}s`}
            </p>
            <p className="text-xs text-white/75">
              {isKu ? "دۆخ" : "Stage"}: {currentState.stage ?? "-"} ·{" "}
              {isKu ? "گۆشە" : "Angle"}: {Math.round(currentState.angle)}°
            </p>
            <p className="text-xs font-semibold text-amber-300">
              {isKu ? currentState.feedbackKu : currentState.feedback}
            </p>
            {cameraActive && (
              <p className="text-[11px] text-white/55">
                {detected ? `${activeSide} · Detected` : isKu ? "چاوەڕێی جەستە..." : "Seeking pose..."}
              </p>
            )}
          </div>
        </div>

        {/* Right Panel: Spec & Calibration Controls */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-[2rem] bg-white p-5 border border-black/[0.08] space-y-3 tabular-nums">
            <h3 className="font-display-kf text-base font-extrabold text-[#0B0D0C]">
              {isKu ? "زانیاریی تەکنیکیی جوڵەکە" : "Joint Angle Spec"}
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5">
                <span className="text-[#0B0D0C]/65">{isKu ? "جومگەکان" : "Joint indices"}</span>
                <bdi dir="ltr" className="font-mono font-bold">({spec.joints.join(", ")})</bdi>
              </div>
              <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5">
                <span className="text-[#0B0D0C]/65">{isKu ? "جۆر" : "Tracking mode"}</span>
                <bdi dir="ltr" className="font-mono font-bold">{spec.mode}</bdi>
              </div>
              {spec.mode === "reps" ? (
                <>
                  <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5">
                    <span className="text-[#0B0D0C]/65">{isKu ? "گۆشەی خوارەوە" : "Down angle"}</span>
                    <bdi dir="ltr" className="font-mono font-bold">{spec.downAngle}°</bdi>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5">
                    <span className="text-[#0B0D0C]/65">{isKu ? "گۆشەی سەرەوە" : "Up angle"}</span>
                    <bdi dir="ltr" className="font-mono font-bold">{spec.upAngle}°</bdi>
                  </div>
                </>
              ) : (
                <div className="flex justify-between rounded-xl bg-[#F4F6F4] px-3.5 py-2.5">
                  <span className="text-[#0B0D0C]/65">{isKu ? "مەودای ڕاگرتن" : "Target hold range"}</span>
                  <bdi dir="ltr" className="font-mono font-bold">
                    {spec.targetHoldMin}° – {spec.targetHoldMax}°
                  </bdi>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Angle Tester (great when camera is off) */}
          <div className="rounded-[2rem] bg-white p-5 border border-black/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B0D0C]">
              <SlidersHorizontal className="h-4 w-4 text-[#389E0D]" />
              <span>
                {isKu ? "تاقیکردنەوەی گۆشە (بێ کامێرا)" : "Angle Simulator (No Camera)"}
              </span>
            </div>
            <label className="block space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-[#0B0D0C]/70">
                <span>{isKu ? "گۆشەی جومگە" : "Joint angle"}</span>
                <span className="font-mono font-bold">{simAngle}°</span>
              </div>
              <input
                type="range"
                min={25}
                max={180}
                value={simAngle}
                onChange={(e) => applySimulatedAngle(Number(e.target.value))}
                className="w-full accent-[#6CE52B]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  applySimulatedAngle(spec.mode === "hold" ? spec.targetHoldMin + 5 : spec.upAngle + (spec.inverted ? -10 : 12))
                }
                className="rounded-xl bg-[#F4F6F4] py-2 text-xs font-bold text-[#0B0D0C] hover:bg-black/10 cursor-pointer"
              >
                {spec.mode === "hold" ? (isKu ? "دۆخی ڕاگرتن" : "Enter Hold") : (isKu ? "سەرەوە" : "Up Position")}
              </button>
              <button
                type="button"
                onClick={() =>
                  applySimulatedAngle(spec.mode === "hold" ? Math.max(30, spec.targetHoldMin - 30) : spec.downAngle + (spec.inverted ? 12 : -10))
                }
                className="rounded-xl bg-[#F4F6F4] py-2 text-xs font-bold text-[#0B0D0C] hover:bg-black/10 cursor-pointer"
              >
                {spec.mode === "hold" ? (isKu ? "دەرچوون" : "Exit Hold") : (isKu ? "خوارەوە" : "Down Position")}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onLogCompletedSession({
                exerciseName: isKu ? spec.nameKu : spec.nameEn,
                reps: currentState.reps,
                holdSeconds: currentState.holdSeconds,
              })
            }
            className="liquid-glass-lime inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-[#0B0D0C] cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>{isKu ? "تۆمارکردنی وەرزش (+100 XP)" : "Save Session (+100 XP)"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
