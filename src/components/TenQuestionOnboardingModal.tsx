import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react";
import { CloudeeAvatar } from "./CloudeeAvatar";
import { computeTenQuestionTargets } from "../utils/authSecurity";
import type {
  ActivityLevel,
  AppLanguage,
  GenderType,
  GoalType,
  TenQuestionAnswers,
  UserProfile,
} from "../types/kurdFit";

interface TenQuestionOnboardingModalProps {
  open: boolean;
  language: AppLanguage;
  profile: UserProfile;
  onClose: () => void;
  onComplete: (patch: Partial<UserProfile>, focusTrack?: "keto_gym" | "goggins" | "both") => void;
}

export function TenQuestionOnboardingModal({
  open,
  language,
  profile,
  onClose,
  onComplete,
}: TenQuestionOnboardingModalProps) {
  const isKu = language === "ku";
  const NextIcon = isKu ? ArrowLeft : ArrowRight;
  const PrevIcon = isKu ? ArrowRight : ArrowLeft;

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<TenQuestionAnswers>({
    age: profile.age || 26,
    gender: profile.gender || "male",
    heightCm: profile.heightCm || 178,
    weightKg: profile.weightKg || 80,
    targetWeightKg: profile.targetWeightKg || 74,
    goal: profile.goal || "keto_cut",
    activityLevel: profile.activityLevel || "moderate",
    fastingSchedule: profile.fastingSchedule || "16_8",
    dietStyle: profile.dietStyle || "keto",
    trainingDaysPerWeek: profile.trainingDaysPerWeek || 4,
    focusTrack: "both",
  });

  if (!open) return null;

  const totalSteps = 10;
  const progressPct = Math.round(((step + 1) / totalSteps) * 100);
  const preview = computeTenQuestionTargets(answers);

  const questions = [
    {
      titleKu: "١. تەمەنت چەندە؟",
      titleEn: "1. How old are you?",
      body: (
        <input
          type="number"
          min={14}
          max={90}
          value={answers.age}
          onChange={(e) => setAnswers((a) => ({ ...a, age: Number(e.target.value) || 20 }))}
          className="w-full rounded-2xl bg-[#F4F6F4] p-4 text-center font-display-kf text-3xl font-extrabold text-[#0B0D0C] tabular-nums"
        />
      ),
    },
    {
      titleKu: "٢. ڕەگەزت هەڵبژێرە",
      titleEn: "2. Select your gender",
      body: (
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              { id: "male", ku: "نێر", en: "Male" },
              { id: "female", ku: "مێ", en: "Female" },
            ] as Array<{ id: GenderType; ku: string; en: string }>
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setAnswers((a) => ({ ...a, gender: g.id }))}
              className={`rounded-2xl p-5 text-base font-extrabold border-2 transition cursor-pointer ${
                answers.gender === g.id
                  ? "bg-[#0B0D0C] text-[#6CE52B] border-[#6CE52B]"
                  : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent"
              }`}
            >
              {isKu ? g.ku : g.en}
            </button>
          ))}
        </div>
      ),
    },
    {
      titleKu: "٣. باڵات چەند سانتیمەترە؟",
      titleEn: "3. What is your height (cm)?",
      body: (
        <input
          type="number"
          min={120}
          max={230}
          value={answers.heightCm}
          onChange={(e) => setAnswers((a) => ({ ...a, heightCm: Number(e.target.value) || 170 }))}
          className="w-full rounded-2xl bg-[#F4F6F4] p-4 text-center font-display-kf text-3xl font-extrabold text-[#0B0D0C] tabular-nums"
        />
      ),
    },
    {
      titleKu: "٤. کێشی ئێستات (kg) چەندە؟",
      titleEn: "4. Current weight (kg)?",
      body: (
        <input
          type="number"
          min={35}
          max={260}
          value={answers.weightKg}
          onChange={(e) => setAnswers((a) => ({ ...a, weightKg: Number(e.target.value) || 75 }))}
          className="w-full rounded-2xl bg-[#F4F6F4] p-4 text-center font-display-kf text-3xl font-extrabold text-[#0B0D0C] tabular-nums"
        />
      ),
    },
    {
      titleKu: "٥. کێشی ئامانجت (kg) چەندە؟",
      titleEn: "5. Target weight (kg)?",
      body: (
        <input
          type="number"
          min={35}
          max={220}
          value={answers.targetWeightKg}
          onChange={(e) =>
            setAnswers((a) => ({ ...a, targetWeightKg: Number(e.target.value) || 70 }))
          }
          className="w-full rounded-2xl bg-[#F4F6F4] p-4 text-center font-display-kf text-3xl font-extrabold text-[#0B0D0C] tabular-nums"
        />
      ),
    },
    {
      titleKu: "٦. ئامانجی سەرەکیت چییە؟",
      titleEn: "6. What is your primary goal?",
      body: (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(
            [
              { id: "keto_cut", ku: "دابەزاندنی چەوری (کیتۆ)", en: "Keto Fat Loss" },
              { id: "muscle_gain", ku: "گەشەی ماسولکە", en: "Lean Muscle Gain" },
              { id: "fasting", ku: "ڕۆژوو + چەوری سووتێن", en: "Fasting Recomp" },
              { id: "maintain", ku: "پاراستنی کێش", en: "Maintain & Energy" },
            ] as Array<{ id: GoalType; ku: string; en: string }>
          ).map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setAnswers((a) => ({ ...a, goal: g.id }))}
              className={`rounded-2xl p-4 text-sm font-bold text-start border-2 transition cursor-pointer ${
                answers.goal === g.id
                  ? "bg-[#0B0D0C] text-[#6CE52B] border-[#6CE52B]"
                  : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent"
              }`}
            >
              {isKu ? g.ku : g.en}
            </button>
          ))}
        </div>
      ),
    },
    {
      titleKu: "٧. ئاستی جووڵە و چالاکیت؟",
      titleEn: "7. Your daily activity level?",
      body: (
        <div className="space-y-2">
          {(
            [
              { id: "sedentary", ku: "کەم چالاک (زۆربەی دانیشتن)", en: "Sedentary" },
              { id: "light", ku: "سووک (١–٢ ڕۆژ)", en: "Light (1–2x/wk)" },
              { id: "moderate", ku: "مامناوەند (٣–٤ ڕۆژ)", en: "Moderate (3–4x/wk)" },
              { id: "active", ku: "چالاک (٥–٦ ڕۆژ)", en: "Active (5–6x/wk)" },
              { id: "athlete", ku: "وەرزشوانی قورس", en: "Athlete" },
            ] as Array<{ id: ActivityLevel; ku: string; en: string }>
          ).map((lv) => (
            <button
              key={lv.id}
              type="button"
              onClick={() => setAnswers((a) => ({ ...a, activityLevel: lv.id }))}
              className={`w-full rounded-2xl px-4 py-3 text-sm font-bold text-start border-2 transition cursor-pointer ${
                answers.activityLevel === lv.id
                  ? "bg-[#0B0D0C] text-[#6CE52B] border-[#6CE52B]"
                  : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent"
              }`}
            >
              {isKu ? lv.ku : lv.en}
            </button>
          ))}
        </div>
      ),
    },
    {
      titleKu: "٨. خشتەی ڕۆژووت چۆنە؟",
      titleEn: "8. Preferred fasting schedule?",
      body: (
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              { id: "none", ku: "بێ ڕۆژوو", en: "No Fasting" },
              { id: "16_8", ku: "١٦:٨ کلاسیک", en: "16:8 Classic" },
              { id: "18_6", ku: "١٨:٦ چڕ", en: "18:6 Lean" },
              { id: "ramadan", ku: "ڕۆژووی ڕەمەزان", en: "Ramadan Mode" },
            ] as Array<{ id: TenQuestionAnswers["fastingSchedule"]; ku: string; en: string }>
          ).map((fs) => (
            <button
              key={fs.id}
              type="button"
              onClick={() => setAnswers((a) => ({ ...a, fastingSchedule: fs.id }))}
              className={`rounded-2xl p-4 text-sm font-bold border-2 transition cursor-pointer ${
                answers.fastingSchedule === fs.id
                  ? "bg-[#0B0D0C] text-[#6CE52B] border-[#6CE52B]"
                  : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent"
              }`}
            >
              {isKu ? fs.ku : fs.en}
            </button>
          ))}
        </div>
      ),
    },
    {
      titleKu: "٩. شێوازی خۆراکت؟",
      titleEn: "9. Dietary style?",
      body: (
        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              { id: "keto", ku: "کیتۆی پاک (٢٠g کارب)", en: "Strict Keto (20g)" },
              { id: "low_carb", ku: "کاربی کەم (٥٠g)", en: "Low Carb (50g)" },
              { id: "high_protein", ku: "پڕۆتینی بەرز", en: "High Protein" },
              { id: "balanced", ku: "هاوسەنگ", en: "Balanced" },
            ] as Array<{ id: TenQuestionAnswers["dietStyle"]; ku: string; en: string }>
          ).map((ds) => (
            <button
              key={ds.id}
              type="button"
              onClick={() => setAnswers((a) => ({ ...a, dietStyle: ds.id }))}
              className={`rounded-2xl p-4 text-sm font-bold border-2 transition cursor-pointer ${
                answers.dietStyle === ds.id
                  ? "bg-[#0B0D0C] text-[#6CE52B] border-[#6CE52B]"
                  : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent"
              }`}
            >
              {isKu ? ds.ku : ds.en}
            </button>
          ))}
        </div>
      ),
    },
    {
      titleKu: "١٠. چەند ڕۆژ ڕاهێنان دەکەیت و کام بەشەت دەوێت؟",
      titleEn: "10. Weekly days & choose your track",
      body: (
        <div className="space-y-4">
          <div className="grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setAnswers((a) => ({ ...a, trainingDaysPerWeek: d }))}
                className={`h-11 rounded-xl text-sm font-extrabold tabular-nums cursor-pointer ${
                  answers.trainingDaysPerWeek === d
                    ? answers.focusTrack === "goggins"
                      ? "bg-red-600 text-white"
                      : "bg-[#6CE52B] text-[#0B0D0C]"
                    : "bg-[#F4F6F4] text-[#0B0D0C]"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-[#0B0D0C]/70">
              {isKu ? "کام ئەزموونەت دەوێت؟ (لە هەردووکیان ٧ ڕۆژ بێبەرامبەر هەیە)" : "Pick your primary track (7-day free trial in each)"}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: "keto_gym",
                    ku: "کیتۆ و جیم",
                    en: "Keto & Gym",
                    activeClass: "bg-[#0B0D0C] text-[#6CE52B] border-[#6CE52B]",
                  },
                  {
                    id: "goggins",
                    ku: "گۆگێنس (ڕەش)",
                    en: "Goggins OS",
                    activeClass: "bg-[#000000] text-red-400 border-red-500",
                  },
                  {
                    id: "both",
                    ku: "هەردووکیان",
                    en: "Both Tracks",
                    activeClass: "bg-[#0B0D0C] text-white border-[#6CE52B]",
                  },
                ] as const
              ).map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setAnswers((a) => ({ ...a, focusTrack: tr.id }))}
                  className={`rounded-xl border-2 px-2 py-3 text-xs font-black transition cursor-pointer ${
                    answers.focusTrack === tr.id
                      ? tr.activeClass
                      : "bg-[#F4F6F4] text-[#0B0D0C] border-transparent hover:border-black/20"
                  }`}
                >
                  {isKu ? tr.ku : tr.en}
                </button>
              ))}
            </div>
          </div>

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
        </div>
      ),
    },
  ];

  const current = questions[step];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isKu ? "١٠ پرسیاری ڕێکخستنی پلان" : "10-Question Plan Setup"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-lg rounded-[2rem] bg-white p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CloudeeAvatar mood={step === 9 ? "happy" : "idle"} size={50} interactive={false} />
            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-bold text-[#389E0D]">
                <Sparkles className="h-3.5 w-3.5" />
                {isKu ? `پرسیاری ${step + 1} لە ١٠` : `Question ${step + 1} of 10`}
              </p>
              <p className="text-xs text-[#0B0D0C]/55">
                {isKu ? "پلانە تایبەتەکەت ئامادە دەبێت" : "Personalizing your targets"}
              </p>
            </div>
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

        {/* Progress Bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F6F4]">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.3 }}
            className="h-full rounded-full bg-[#6CE52B]"
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: isKu ? -14 : 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isKu ? 14 : -14 }}
            transition={{ duration: 0.2 }}
            className="space-y-4 min-h-[150px]"
          >
            <h2 className="font-display-kf text-xl font-extrabold text-[#0B0D0C]">
              {isKu ? current.titleKu : current.titleEn}
            </h2>
            {current.body}
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6F4] px-5 py-3 text-xs font-bold text-[#0B0D0C] disabled:opacity-40 cursor-pointer"
          >
            <PrevIcon className="h-4 w-4" />
            <span>{isKu ? "پێشوو" : "Back"}</span>
          </button>

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))}
              className="liquid-glass-lime inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-xs font-extrabold text-[#0B0D0C] cursor-pointer"
            >
              <span>{isKu ? "دواتر" : "Next"}</span>
              <NextIcon className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onComplete(preview, answers.focusTrack);
                onClose();
              }}
              className="liquid-glass-lime inline-flex items-center gap-1.5 rounded-full px-6 py-3 text-xs font-extrabold text-[#0B0D0C] cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{isKu ? "پاشەکەوتکردنی پلانەکەم" : "Save My Plan"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
