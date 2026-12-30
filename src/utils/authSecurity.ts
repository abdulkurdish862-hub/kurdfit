import { calculateMacroTargets } from "./ketoMath";
import type { AppLanguage, TenQuestionAnswers, UserProfile } from "../types/kurdFit";

export const ADMIN_EMAIL = "abdulkurdish862@gmail.com";

export function validateAuthName(val: string, lang: AppLanguage = "ku"): string {
  if (val.trim().length < 2) {
    return lang === "ar"
      ? "يرجى إدخال اسمك الكامل"
      : lang === "ku"
        ? "تکایە ناوی تەواوت بنووسە"
        : "Please enter your full name";
  }
  return "";
}

export function validateAuthEmail(val: string, lang: AppLanguage = "ku"): string {
  const trimmed = val.trim();
  if (!trimmed) {
    return lang === "ar"
      ? "يرجى إدخال بريدك الإلكتروني"
      : lang === "ku"
        ? "تکایە ئیمەیڵەکەت بنووسە"
        : "Please enter your email";
  }
  if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
    return lang === "ar"
      ? "صيغة البريد غير صحيحة، مثال: name@mail.com"
      : lang === "ku"
        ? "ئیمەیڵەکە دروست نییە، بۆ نموونە name@mail.com"
        : "Invalid email format, e.g. name@mail.com";
  }
  return "";
}

export function validateAuthPassword(
  val: string,
  mode: "login" | "signup",
  lang: AppLanguage = "ku"
): string {
  if (!val) {
    return lang === "ar"
      ? "يرجى إدخال كلمة المرور"
      : lang === "ku"
        ? "تکایە وشەی نهێنی بنووسە"
        : "Please enter your password";
  }
  if (mode === "signup" && val.length < 8) {
    return lang === "ar"
      ? "يجب أن تكون كلمة المرور 8 أحرف على الأقل"
      : lang === "ku"
        ? "وشەی نهێنی دەبێت لانیکەم ٨ پیت بێت"
        : "Password must be at least 8 characters";
  }
  return "";
}

export function computePasswordStrength(pw: string): {
  score: 0 | 1 | 2 | 3 | 4;
  labelKu: string;
  labelEn: string;
} {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) || /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1;
  const clamped = Math.min(4, score) as 0 | 1 | 2 | 3 | 4;
  const labelsKu = ["زۆر لاواز", "لاواز", "مامناوەند", "باش", "زۆر بەهێز"];
  const labelsEn = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];
  return { score: clamped, labelKu: labelsKu[clamped], labelEn: labelsEn[clamped] };
}

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export function computeTenQuestionTargets(answers: TenQuestionAnswers): Partial<UserProfile> {
  const base = calculateMacroTargets({
    weightKg: answers.weightKg,
    heightCm: answers.heightCm,
    age: answers.age,
    gender: answers.gender,
    activityLevel: answers.activityLevel,
    goal: answers.goal,
  });

  let carbLimit = base.dailyNetCarbLimitG;
  if (answers.dietStyle === "keto") carbLimit = 20;
  else if (answers.dietStyle === "low_carb") carbLimit = 50;
  else if (answers.dietStyle === "high_protein") carbLimit = 85;
  else carbLimit = 140;

  let proteinG = base.dailyProteinGoalG;
  if (answers.dietStyle === "high_protein" || answers.trainingDaysPerWeek >= 5) {
    proteinG = Math.round(proteinG * 1.1);
  }

  const remainingForFat = Math.max(400, base.dailyCalorieGoal - proteinG * 4 - carbLimit * 4);
  const fatG = Math.round(remainingForFat / 9);

  return {
    age: answers.age,
    gender: answers.gender,
    heightCm: answers.heightCm,
    weightKg: answers.weightKg,
    targetWeightKg: answers.targetWeightKg,
    goal: answers.goal,
    activityLevel: answers.activityLevel,
    fastingSchedule: answers.fastingSchedule,
    dietStyle: answers.dietStyle,
    trainingDaysPerWeek: answers.trainingDaysPerWeek,
    ramadanMode: answers.fastingSchedule === "ramadan",
    dailyCalorieGoal: base.dailyCalorieGoal,
    dailyProteinGoalG: proteinG,
    dailyFatGoalG: fatG,
    dailyNetCarbLimitG: carbLimit,
    dailyWaterGoalMl: base.dailyWaterGoalMl + (answers.trainingDaysPerWeek >= 4 ? 300 : 0),
    onboardingComplete: true,
  };
}
