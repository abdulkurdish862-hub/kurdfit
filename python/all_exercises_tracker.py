import time
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

import cv2
import mediapipe as mp
import numpy as np


@dataclass
class ExerciseSpec:
    key: str
    name: str
    mode: str  # "reps" یان "hold"
    joints: Tuple[int, int, int]
    down_angle: float
    up_angle: float
    inverted: bool = False
    target_hold_min: float = 75.0
    target_hold_max: float = 115.0
    min_visibility: float = 0.6


@dataclass
class ExerciseRuntime:
    reps: int = 0
    stage: Optional[str] = None
    angle: float = 0.0
    hold_seconds: float = 0.0
    last_tick: Optional[float] = None
    feedback: str = "Ready"
    angle_window: List[float] = field(default_factory=list)


class PoseGeometry:
    @staticmethod
    def angle_3d(a: np.ndarray, b: np.ndarray, c: np.ndarray) -> float:
        ba = a - b
        bc = c - b
        na = np.linalg.norm(ba)
        nc = np.linalg.norm(bc)
        if na == 0.0 or nc == 0.0:
            return 0.0
        cos_val = float(np.dot(ba, bc) / (na * nc))
        cos_val = float(np.clip(cos_val, -1.0, 1.0))
        return float(np.degrees(np.arccos(cos_val)))


class AllExercisesTracker:
    """سیستەمی هەژمارکردنی جوڵە وەرزشییەکان بە MediaPipe Pose."""

    LEFT_TO_RIGHT = {
        11: 12,  # shoulder
        13: 14,  # elbow
        15: 16,  # wrist
        23: 24,  # hip
        25: 26,  # knee
        27: 28,  # ankle
    }

    def __init__(self, initial_exercise: str = "squat") -> None:
        self.mp_pose = mp.solutions.pose
        self.mp_drawing = mp.solutions.drawing_utils
        self.pose = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            smooth_landmarks=True,
            enable_segmentation=False,
            min_detection_confidence=0.6,
            min_tracking_confidence=0.6,
        )

        self.specs: Dict[str, ExerciseSpec] = self._build_default_exercises()
        self.states: Dict[str, ExerciseRuntime] = {
            k: ExerciseRuntime() for k in self.specs
        }

        if initial_exercise not in self.specs:
            raise ValueError(f"Unsupported exercise: {initial_exercise}")
        self.current_key = initial_exercise

    @staticmethod
    def _build_default_exercises() -> Dict[str, ExerciseSpec]:
        return {
            "squat": ExerciseSpec(
                key="squat",
                name="Squat",
                mode="reps",
                joints=(23, 25, 27),
                down_angle=95.0,
                up_angle=160.0,
            ),
            "pushup": ExerciseSpec(
                key="pushup",
                name="Push-up",
                mode="reps",
                joints=(11, 13, 15),
                down_angle=90.0,
                up_angle=155.0,
            ),
            "bicep_curl": ExerciseSpec(
                key="bicep_curl",
                name="Bicep Curl",
                mode="reps",
                joints=(11, 13, 15),
                down_angle=155.0,
                up_angle=45.0,
                inverted=True,
            ),
            "shoulder_press": ExerciseSpec(
                key="shoulder_press",
                name="Shoulder Press",
                mode="reps",
                joints=(23, 11, 13),
                down_angle=80.0,
                up_angle=160.0,
            ),
            "lunge": ExerciseSpec(
                key="lunge",
                name="Lunge",
                mode="reps",
                joints=(23, 25, 27),
                down_angle=95.0,
                up_angle=160.0,
            ),
            "jumping_jack": ExerciseSpec(
                key="jumping_jack",
                name="Jumping Jack",
                mode="reps",
                joints=(23, 11, 15),
                down_angle=35.0,
                up_angle=145.0,
            ),
            "pullup": ExerciseSpec(
                key="pullup",
                name="Pull-up",
                mode="reps",
                joints=(11, 13, 15),
                down_angle=155.0,
                up_angle=65.0,
                inverted=True,
            ),
            "plank": ExerciseSpec(
                key="plank",
                name="Plank",
                mode="hold",
                joints=(11, 23, 27),
                down_angle=160.0,
                up_angle=180.0,
                target_hold_min=155.0,
                target_hold_max=180.0,
            ),
            "wall_sit": ExerciseSpec(
                key="wall_sit",
                name="Wall Sit",
                mode="hold",
                joints=(23, 25, 27),
                down_angle=90.0,
                up_angle=110.0,
                target_hold_min=75.0,
                target_hold_max=115.0,
            ),
        }

    def set_exercise(self, key: str) -> None:
        if key in self.specs:
            self.current_key = key
            self.states[key].last_tick = None

    def reset_current(self) -> None:
        self.states[self.current_key] = ExerciseRuntime()

    def _select_visible_side(
        self, landmarks, joints: Tuple[int, int, int]
    ) -> Tuple[Tuple[int, int, int], str]:
        left_joints = joints
        right_joints = tuple(self.LEFT_TO_RIGHT.get(j, j) for j in joints)

        left_vis = float(np.mean([landmarks[i].visibility for i in left_joints]))
        right_vis = float(np.mean([landmarks[i].visibility for i in right_joints]))

        if right_vis > left_vis:
            return right_joints, "RIGHT"
        return left_joints, "LEFT"

    def _form_check(self, key: str, landmarks, angle: float) -> str:
        if key == "squat":
            if abs(landmarks[11].x - landmarks[23].x) > 0.28:
                return "Keep chest up"
            return "Deep squat" if angle < 75 else "Good form"

        if key == "pushup":
            hip_offset = abs(
                landmarks[23].y - ((landmarks[11].y + landmarks[27].y) / 2.0)
            )
            return "Keep core straight" if hip_offset > 0.14 else "Good form"

        if key == "plank":
            return "Hold straight line" if angle < 155 else "Good plank"

        if key == "wall_sit":
            return "Adjust knee to ~90 deg" if not (75 <= angle <= 115) else "Good wall sit"

        return "Tracking"

    def process_frame(self, frame: np.ndarray) -> Tuple[np.ndarray, Dict]:
        h, w, _ = frame.shape
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.pose.process(rgb)

        spec = self.specs[self.current_key]
        state = self.states[self.current_key]
        now = time.monotonic()

        payload = {
            "exercise": spec.key,
            "mode": spec.mode,
            "reps": state.reps,
            "hold_seconds": round(state.hold_seconds, 1),
            "stage": state.stage,
            "angle": round(state.angle, 1),
            "feedback": state.feedback,
            "detected": False,
        }

        if results.pose_landmarks:
            payload["detected"] = True
            lm = results.pose_landmarks.landmark

            self.mp_drawing.draw_landmarks(
                frame,
                results.pose_landmarks,
                self.mp_pose.POSE_CONNECTIONS,
            )

            joints, side = self._select_visible_side(lm, spec.joints)
            if all(lm[i].visibility >= spec.min_visibility for i in joints):
                pts = [np.array([lm[i].x, lm[i].y, lm[i].z]) for i in joints]
                raw_angle = PoseGeometry.angle_3d(pts[0], pts[1], pts[2])

                state.angle_window.append(raw_angle)
                if len(state.angle_window) > 5:
                    state.angle_window.pop(0)
                angle = float(np.mean(state.angle_window))
                state.angle = angle

                if spec.mode == "reps":
                    if not spec.inverted:
                        if angle > spec.up_angle:
                            state.stage = "up"
                        if angle < spec.down_angle and state.stage == "up":
                            state.stage = "down"
                            state.reps += 1
                    else:
                        if angle > spec.down_angle:
                            state.stage = "down"
                        if angle < spec.up_angle and state.stage == "down":
                            state.stage = "up"
                            state.reps += 1
                else:
                    in_hold = spec.target_hold_min <= angle <= spec.target_hold_max
                    if in_hold:
                        if state.last_tick is not None:
                            state.hold_seconds += max(0.0, now - state.last_tick)
                        state.last_tick = now
                        state.stage = "holding"
                    else:
                        state.last_tick = None
                        state.stage = "adjust"

                state.feedback = self._form_check(spec.key, lm, angle)

                jx = int(lm[joints[1]].x * w)
                jy = int(lm[joints[1]].y * h)
                cv2.putText(
                    frame,
                    f"{int(angle)} deg ({side})",
                    (jx + 10, jy - 10),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    (0, 255, 255),
                    2,
                )

                payload.update(
                    {
                        "reps": state.reps,
                        "hold_seconds": round(state.hold_seconds, 1),
                        "stage": state.stage,
                        "angle": round(angle, 1),
                        "feedback": state.feedback,
                    }
                )
            else:
                state.last_tick = None
                state.feedback = "Full body not visible"
                payload["feedback"] = state.feedback
        else:
            state.last_tick = None

        # داشبۆردی سەر شاشە
        cv2.rectangle(frame, (15, 15), (410, 155), (20, 20, 20), -1)
        cv2.putText(frame, f"Exercise: {spec.name} ({spec.mode})", (25, 45), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2)
        metric_text = (
            f"Reps: {state.reps}"
            if spec.mode == "reps"
            else f"Hold: {state.hold_seconds:.1f}s"
        )
        cv2.putText(frame, metric_text, (25, 82), cv2.FONT_HERSHEY_SIMPLEX, 0.85, (0, 255, 0), 2)
        cv2.putText(frame, f"Stage: {state.stage or '-'} | Angle: {int(state.angle)}", (25, 115), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (210, 210, 210), 2)
        cv2.putText(frame, f"Form: {state.feedback}", (25, 142), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 215, 255), 2)

        return frame, payload

    def release(self) -> None:
        self.pose.close()


def main() -> None:
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        raise RuntimeError("کامێرا نەکرایەوە.")

    tracker = AllExercisesTracker(initial_exercise="squat")
    keys = list(tracker.specs.keys())

    print("کورتەکانی تەختەکلیل: [1-9] گۆڕینی جوڵە | [r] سفرکردنەوە | [q] دەرچوون")
    for i, k in enumerate(keys, start=1):
        print(f"  {i}: {tracker.specs[k].name}")

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        frame = cv2.flip(frame, 1)
        annotated, _ = tracker.process_frame(frame)
        cv2.imshow("AI Workout Tracker - All Exercises", annotated)

        key = cv2.waitKey(1) & 0xFF
        if key == ord("q"):
            break
        if key == ord("r"):
            tracker.reset_current()
        if ord("1") <= key <= ord("9"):
            idx = key - ord("1")
            if idx < len(keys):
                tracker.set_exercise(keys[idx])

    cap.release()
    cv2.destroyAllWindows()
    tracker.release()


if __name__ == "__main__":
    main()
