import { useState, type FormEvent } from "react";
import { X, Check, Eye } from "lucide-react";
import { calculateMacroTargets } from "../utils/ketoMath";
import type {
  AccessibilitySettings,
  ActivityLevel,
  AppLanguage,
  FontScaleLevel,
  GenderType,
  GoalType,
  UserProfile,
} from "../types/kurdFit";

export function OnboardingModal({
  open,
  language,
  profile,
  onClose,
  onSave,
}: {
  open: boolean;
  language: AppLanguage;
  profile: UserProfile;
  onClose: () => void;
  onSave: (patch: Partial<UserProfile>) => void;
}) {
  const isKu = language === "ku";
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age);
  const [heightCm, setHeightCm] = useState(profile.heightCm);
  const [weightKg, setWeightKg] = useState(profile.weightKg);
  const [targetWeightKg, setTargetWeightKg] = useState(profile.targetWeightKg);
  const [gender, setGender] = useState<GenderType>(profile.gender);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [goal, setGoal] = useState<GoalType>(profile.goal);

  if (!open) return null;

  const preview = calculateMacroTargets({
    weightKg,
    heightCm,
    age,
    gender,
    activityLevel,
    goal,
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim() || profile.name,
      age,
      heightCm,
      weightKg,
      targetWeightKg,
      gender,
      activityLevel,
      goal,
      dailyCalorieGoal: preview.dailyCalorieGoal,
      dailyProteinGoalG: preview.dailyProteinGoalG,
      dailyFatGoalG: preview.dailyFatGoalG,
      dailyNetCarbLimitG: preview.dailyNetCarbLimitG,
      dailyWaterGoalMl: preview.dailyWaterGoalMl,
      onboardingComplete: true,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isKu ? "هەژمارکەری کیتۆ و پرۆفایل" : "Keto Calculator & Profile"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[2rem] bg-white p-6 sm:p-7 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">
            {isKu ? "هەژمارکەری کیتۆ و ئامانجەکان" : "Keto Calculator & Goals"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isKu ? "داخستن" : "Close modal"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F6F4] hover:bg-black/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "ناو" : "Name"}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold text-[#0B0D0C]"
            />
          </label>
          <label className="text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "تەمەن" : "Age"}</span>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </label>
          <label className="text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "باڵا (cm)" : "Height (cm)"}</span>
            <input
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </label>
          <label className="text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "کێشی ئێستا (kg)" : "Current Weight (kg)"}</span>
            <input
              type="number"
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </label>
          <label className="text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "کێشی ئامانج (kg)" : "Target Weight (kg)"}</span>
            <input
              type="number"
              value={targetWeightKg}
              onChange={(e) => setTargetWeightKg(Number(e.target.value))}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold tabular-nums"
            />
          </label>
          <label className="text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "ڕەگەز" : "Gender"}</span>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as GenderType)}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="male">{isKu ? "نێر" : "Male"}</option>
              <option value="female">{isKu ? "مێ" : "Female"}</option>
            </select>
          </label>
          <label className="text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "ئامانج" : "Goal"}</span>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as GoalType)}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="keto_cut">{isKu ? "دابەزاندنی چەوری (کیتۆ)" : "Keto Fat Cut"}</option>
              <option value="muscle_gain">{isKu ? "گەشەی ماسولکە" : "Lean Muscle Gain"}</option>
              <option value="fasting">{isKu ? "ڕۆژوو و چەوری سووتێن" : "Fasting Recomp"}</option>
              <option value="maintain">{isKu ? "پاراستنی کێش" : "Maintenance"}</option>
            </select>
          </label>
          <label className="col-span-2 text-xs font-bold text-[#0B0D0C]/70 space-y-1">
            <span>{isKu ? "ئاستی چالاکی" : "Activity Level"}</span>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="w-full rounded-xl bg-[#F4F6F4] px-3.5 py-2.5 text-sm font-semibold"
            >
              <option value="sedentary">{isKu ? "کەم چالاک" : "Sedentary"}</option>
              <option value="light">{isKu ? "سووک (١–٢ جیم)" : "Light (1–2x/wk)"}</option>
              <option value="moderate">{isKu ? "مامناوەند (٣–٤ جیم)" : "Moderate (3–4x/wk)"}</option>
              <option value="active">{isKu ? "چالاک (٥–٦ جیم)" : "Active (5–6x/wk)"}</option>
              <option value="athlete">{isKu ? "وەرزشوانی بەهێز" : "Athlete"}</option>
            </select>
          </label>
        </div>

        {/* Live Calculation Summary */}
        <div className="rounded-2xl bg-[#0B0D0C] p-4 text-white grid grid-cols-4 gap-2 text-center tabular-nums">
          <div>
            <p className="text-[10px] text-white/55">{isKu ? "کالۆری" : "kcal"}</p>
            <p className="text-base font-extrabold text-[#6CE52B]">{preview.dailyCalorieGoal}</p>
          </div>
          <div>
            <p className="text-[10px] text-white/55">{isKu ? "پڕۆتین" : "Prot"}</p>
            <p className="text-base font-extrabold">{preview.dailyProteinGoalG}g</p>
          </div>
          <div>
            <p className="text-[10px] text-white/55">{isKu ? "چەوری" : "Fat"}</p>
            <p className="text-base font-extrabold">{preview.dailyFatGoalG}g</p>
          </div>
          <div>
            <p className="text-[10px] text-white/55">{isKu ? "کارب" : "Net"}</p>
            <p className="text-base font-extrabold text-amber-400">{preview.dailyNetCarbLimitG}g</p>
          </div>
        </div>

        <button
          type="submit"
          className="liquid-glass-lime inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold text-[#0B0D0C] cursor-pointer"
        >
          <Check className="h-4 w-4" />
          <span>{isKu ? "پاشەکەوتکردنی ئامانجەکان" : "Save Macro Targets"}</span>
        </button>
      </form>
    </div>
  );
}

export function AccessibilityModal({
  open,
  language,
  settings,
  onClose,
  onChange,
}: {
  open: boolean;
  language: AppLanguage;
  settings: AccessibilitySettings;
  onClose: () => void;
  onChange: (next: AccessibilitySettings) => void;
}) {
  const isKu = language === "ku";
  if (!open) return null;

  const scales: Array<{ id: FontScaleLevel; label: string }> = [
    { id: "normal", label: "100%" },
    { id: "large", label: "115%" },
    { id: "xlarge", label: "130%" },
    { id: "xxlarge", label: "145%" },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isKu ? "ڕێکخستنی دەستگەیشتن" : "Accessibility settings"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-md rounded-[2rem] bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#389E0D]" />
            <h2 className="font-display-kf text-lg font-extrabold text-[#0B0D0C]">
              {isKu ? "دەستگەیشتن و خوێندنەوە" : "Accessibility"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isKu ? "داخستن" : "Close"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F6F4] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-[#0B0D0C]/70">
            {isKu ? "قەبارەی نووسین" : "Font scale"}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {scales.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChange({ ...settings, fontScale: s.id })}
                className={`rounded-xl py-2.5 text-xs font-bold tabular-nums cursor-pointer ${
                  settings.fontScale === s.id
                    ? "bg-[#6CE52B] text-[#0B0D0C]"
                    : "bg-[#F4F6F4] text-[#0B0D0C]/75"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onChange({ ...settings, boldText: !settings.boldText })}
            className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold cursor-pointer ${
              settings.boldText ? "bg-[#0B0D0C] text-[#6CE52B]" : "bg-[#F4F6F4] text-[#0B0D0C]"
            }`}
          >
            <span>{isKu ? "نووسینی تۆختر" : "Bold Text"}</span>
            <span>{settings.boldText ? "ON" : "OFF"}</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...settings, highContrast: !settings.highContrast })}
            className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold cursor-pointer ${
              settings.highContrast ? "bg-[#0B0D0C] text-[#6CE52B]" : "bg-[#F4F6F4] text-[#0B0D0C]"
            }`}
          >
            <span>{isKu ? "کۆنتراستی بەرز" : "High Contrast"}</span>
            <span>{settings.highContrast ? "ON" : "OFF"}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full bg-[#6CE52B] py-3 text-sm font-bold text-[#0B0D0C] cursor-pointer"
        >
          {isKu ? "تەواو" : "Done"}
        </button>
      </div>
    </div>
  );
}
