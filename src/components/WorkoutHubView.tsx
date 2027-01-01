import { useState } from "react";
import { Dumbbell, FlaskConical, MapPin, ScanEye, ShieldAlert } from "lucide-react";
import { BEGINNER_EXERCISES } from "../data/beginnerExercises";
import { CameraWorkoutTrackerView } from "./CameraWorkoutTrackerView";
import { WalkingMapCoachView } from "./WalkingMapCoachView";
import { ExercisePreviewCanvas } from "./ExercisePreviewCanvas";
import { KetoGymBioLabView } from "./KetoGymBioLabView";
import { t } from "../utils/i18n";
import type { AppLanguage, KurdishDialect, TierMode, UserProfile } from "../types/kurdFit";

export type WorkoutSubTab = "camera" | "walking" | "gym" | "bio_lab";

interface WorkoutHubViewProps {
  language: AppLanguage;
  dialect: KurdishDialect;
  tier: TierMode;
  profile: UserProfile;
  initialSubTab?: WorkoutSubTab;
  onLogCameraSession: (summary: { exerciseName: string; reps: number; holdSeconds: number }) => void;
  onSaveWalkSession: (summary: { distanceKm: number; calories: number; steps: number; durationMin: number }) => void;
  onCompleteGymWorkout: () => void;
}

export function WorkoutHubView({
  language,
  dialect,
  tier,
  profile,
  initialSubTab = "camera",
  onLogCameraSession,
  onSaveWalkSession,
  onCompleteGymWorkout,
}: WorkoutHubViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const isDarkTier = tier !== "standard";

  const [activeSubTab, setActiveSubTab] = useState<WorkoutSubTab>(initialSubTab);
  const [selectedExId, setSelectedExId] = useState(BEGINNER_EXERCISES[0].id);

  const tabs: Array<{
    id: WorkoutSubTab;
    label: string;
    hint: string;
    Icon: typeof ScanEye;
  }> = [
    {
      id: "camera",
      label: isKu ? "هەژمارکەری کامێرا" : isAr ? "عداد الكاميرا" : "Camera Counter",
      hint: isKu ? "ژماردنی خۆکار" : isAr ? "عد تلقائي" : "Auto rep tracking",
      Icon: ScanEye,
    },
    {
      id: "walking",
      label: isKu ? "ڕۆشتن بەپێ و نەخشە" : isAr ? "المشي والخريطة" : "Walk & Maps",
      hint: isKu ? "GPS + کالۆری + دکتۆر" : isAr ? "GPS + سعرات + مدرب" : "Live GPS & AI Coach",
      Icon: MapPin,
    },
    {
      id: "gym",
      label: isKu ? "ڕێنمایی جیم" : isAr ? "دليل الجيم" : "Gym Guide",
      hint: isKu ? "فۆرمی دروست" : isAr ? "أداء صحيح" : "Beginner form cues",
      Icon: Dumbbell,
    },
    {
      id: "bio_lab",
      label: isKu ? "لابۆراتۆری (57)" : isAr ? "مختبر الكيتو" : "Bio Lab (57)",
      hint: isKu ? "خوێن · 1RM · چێشتخانە" : isAr ? "الدم · القوة · المطبخ" : "Labs · 1RM · Recovery",
      Icon: FlaskConical,
    },
  ];

  const selectedExercise =
    BEGINNER_EXERCISES.find((e) => e.id === selectedExId) || BEGINNER_EXERCISES[0];

  return (
    <div className="space-y-6">
      {/* Unified Workout Header & Sub-Tab Switcher */}
      <div
        className={`rounded-[2rem] border p-5 sm:p-6 ${
          isDarkTier
            ? "bg-white/6 border-white/12 text-white"
            : "bg-white border-black/[0.08] text-[#0B0D0C]"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-wider text-[#389E0D]">
              KURD FIT · WORKOUT HUB
            </p>
            <h1 className="mt-1 font-display-kf text-2xl sm:text-3xl font-black">
              {isKu ? "بەشی وەرزش" : isAr ? "قسم التمارين" : "Workout Hub"}
            </h1>
            <p className={`mt-1 text-xs sm:text-sm ${isDarkTier ? "text-white/70" : "text-[#0B0D0C]/65"}`}>
              {isKu
                ? "هەژمارکەری زیرەکی کامێرا، ڕۆشتن بەپێ بە گوگڵ ماپس و ڕێنمایی جیم لە یەک شوێندا."
                : isAr
                  ? "عداد الكاميرا الذكي، تتبع المشي عبر خرائط جوجل، ودليل الجيم في مكان واحد."
                  : "Auto camera rep counter, Google Maps walking tracker, and clean gym form guide in one hub."}
            </p>
          </div>

          <div
            className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-2xl p-1.5 sm:min-w-[490px] ${
              isDarkTier ? "bg-white/10" : "bg-[#F4F6F4]"
            }`}
          >
            {tabs.map(({ id, label, hint, Icon }) => {
              const active = activeSubTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveSubTab(id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2.5 text-center transition cursor-pointer ${
                    active
                      ? "bg-[#6CE52B] text-[#0B0D0C] shadow-sm"
                      : isDarkTier
                        ? "text-white/80 hover:text-white hover:bg-white/5"
                        : "text-[#0B0D0C]/75 hover:text-[#0B0D0C] hover:bg-white/70"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="text-[11px] font-extrabold leading-tight">{label}</span>
                  <span
                    className={`text-[9px] font-semibold hidden sm:block ${
                      active ? "text-[#0B0D0C]/70" : "opacity-60"
                    }`}
                  >
                    {hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sub-Tab Content */}
      {activeSubTab === "camera" && (
        <CameraWorkoutTrackerView
          language={language}
          onLogCompletedSession={onLogCameraSession}
        />
      )}

      {activeSubTab === "walking" && (
        <WalkingMapCoachView
          language={language}
          dialect={dialect}
          profile={profile}
          onSaveWalkSession={onSaveWalkSession}
        />
      )}

      {activeSubTab === "gym" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {BEGINNER_EXERCISES.map((ex) => {
              const active = ex.id === selectedExercise.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedExId(ex.id)}
                  className={`w-full text-start rounded-3xl p-4 border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0B0D0C] text-white border-[#6CE52B]"
                      : isDarkTier
                        ? "bg-white/6 text-white border-white/12 hover:border-[#6CE52B]/60"
                        : "bg-white text-[#0B0D0C] border-black/[0.08] hover:border-black/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display-kf text-base font-extrabold">
                      {isKu ? ex.nameKu : ex.nameEn}
                    </p>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums ${
                        active ? "text-[#6CE52B]" : "text-[#389E0D]"
                      }`}
                    >
                      <bdi dir="ltr">{ex.setsReps}</bdi>
                    </span>
                  </div>
                  <p className={`mt-1 text-xs ${active ? "text-white/70" : "opacity-65"}`}>
                    {isKu ? ex.muscleGroupKu : ex.muscleGroupEn}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <div
              className={`rounded-[2rem] p-6 sm:p-8 border space-y-6 ${
                isDarkTier
                  ? "bg-white/6 border-white/12 text-white"
                  : "bg-white border-black/[0.08] text-[#0B0D0C]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-[#389E0D]">
                    {isKu ? selectedExercise.muscleGroupKu : selectedExercise.muscleGroupEn}
                  </p>
                  <h2 className="mt-1 font-display-kf text-2xl sm:text-3xl font-extrabold">
                    {isKu ? selectedExercise.nameKu : selectedExercise.nameEn}
                  </h2>
                </div>
                <div className="text-end tabular-nums">
                  <p className="font-display-kf text-xl font-extrabold">
                    <bdi dir="ltr">{selectedExercise.setsReps}</bdi>
                  </p>
                  <p className="text-xs opacity-60">
                    {isKu
                      ? `پشوو: ${selectedExercise.restSec} چرکە`
                      : isAr
                        ? `راحة: ${selectedExercise.restSec} ثانية`
                        : `Rest: ${selectedExercise.restSec}s`}
                  </p>
                </div>
              </div>

              <ExercisePreviewCanvas
                exerciseId={selectedExercise.id}
                language={language}
                dialect={dialect}
              />

              <ul className="space-y-2.5">
                {(isKu ? selectedExercise.formCuesKu : selectedExercise.formCuesEn).map((cue, i) => (
                  <li
                    key={i}
                    className={`flex items-start gap-3 rounded-2xl p-3.5 text-sm ${
                      isDarkTier ? "bg-white/8 text-white/90" : "bg-[#F4F6F4] text-[#0B0D0C]/85"
                    }`}
                  >
                    <span className="font-mono text-xs font-bold text-[#389E0D] mt-0.5">
                      0{i + 1}
                    </span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-rose-500">
                    {t(language, dialect, "gym_common_mistake")}
                  </p>
                  <p className="mt-1 text-sm opacity-90">
                    {isKu ? selectedExercise.mistakeKu : selectedExercise.mistakeEn}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onCompleteGymWorkout}
                className="liquid-glass-lime inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-[#0B0D0C] cursor-pointer"
              >
                <Dumbbell className="h-4 w-4" />
                <span>{t(language, dialect, "gym_log_set")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === "bio_lab" && (
        <KetoGymBioLabView
          language={language}
          tier={tier}
          profile={profile}
        />
      )}
    </div>
  );
}
