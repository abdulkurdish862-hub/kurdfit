import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, FileImage, X } from "lucide-react";
import type {
  AppLanguage,
  FearEntry,
  GogginsCookie,
  KurdishDialect,
  MealEntry,
  UserProfile,
} from "../types/kurdFit";
import { calculateLevelFromXp } from "../utils/ketoMath";
import { pickText } from "../utils/i18n";

interface DataExportCardModalProps {
  open: boolean;
  language: AppLanguage;
  dialect: KurdishDialect;
  profile: UserProfile;
  meals: MealEntry[];
  totalCalories: number;
  totalProteinG: number;
  totalFatG: number;
  totalNetCarbsG: number;
  waterMl: number;
  ketoneMmol: number;
  glucoseMgDl: number;
  cookies: GogginsCookie[];
  fears: FearEntry[];
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function DataExportCardModal({
  open,
  language,
  dialect,
  profile,
  meals,
  totalCalories,
  totalProteinG,
  totalFatG,
  totalNetCarbsG,
  waterMl,
  ketoneMmol,
  glucoseMgDl,
  cookies,
  fears,
  onClose,
}: DataExportCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const levelInfo = calculateLevelFromXp(profile.xp);

  const gki =
    ketoneMmol > 0 && glucoseMgDl > 0
      ? (glucoseMgDl / 18 / ketoneMmol).toFixed(2)
      : "—";

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 1200;
    const H = 1600;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Prevent <html dir="rtl"> from reversing mixed English/numeric runs on Canvas
    if ("direction" in ctx) {
      ctx.direction = "ltr";
    }

    // 1. Background royal dark gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#090D0A");
    bgGrad.addColorStop(0.55, "#0D1410");
    bgGrad.addColorStop(1, "#070907");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle top lime glow
    const topGlow = ctx.createRadialGradient(W * 0.8, 90, 20, W * 0.8, 90, 480);
    topGlow.addColorStop(0, "rgba(108, 229, 43, 0.22)");
    topGlow.addColorStop(1, "rgba(108, 229, 43, 0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 620);

    // Outer frame border
    drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 42);
    ctx.strokeStyle = "rgba(108, 229, 43, 0.35)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // 2. Header band
    ctx.fillStyle = "#6CE52B";
    drawRoundedRect(ctx, 76, 78, 88, 88, 24);
    ctx.fill();
    ctx.fillStyle = "#0B0D0C";
    ctx.font = "900 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("KF", 120, 124);

    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 48px sans-serif";
    ctx.fillText("KURD FIT  ·  کورد فیت", 190, 108);

    ctx.fillStyle = "#6CE52B";
    ctx.font = "700 22px sans-serif";
    ctx.fillText(
      `ATHLETE REPORT  ·  ${new Date().toLocaleDateString("en-CA")}  ·  stars lab's`,
      190,
      148
    );

    // 3. Athlete Profile Card
    drawRoundedRect(ctx, 76, 206, W - 152, 168, 28);
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#6CE52B";
    ctx.font = "700 20px sans-serif";
    ctx.fillText("ATHLETE PROFILE  ·  پڕۆفایلی وەرزشوان", 112, 248);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 40px sans-serif";
    ctx.fillText(profile.name || "Member", 112, 298);

    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = "600 22px sans-serif";
    ctx.fillText(
      `Level ${levelInfo.level}  ·  ${profile.xp} XP  ·  ${profile.streakDays}d Streak  ·  ${profile.weightKg}kg -> ${profile.targetWeightKg}kg`,
      112,
      340
    );

    // 4. Macro Summary 4-Box Grid
    const macroCards = [
      { label: "CALORIES · کالۆری", val: `${totalCalories}`, goal: `/ ${profile.dailyCalorieGoal} kcal`, color: "#6CE52B" },
      { label: "PROTEIN · پڕۆتین", val: `${totalProteinG}g`, goal: `/ ${profile.dailyProteinGoalG}g`, color: "#38BDF8" },
      { label: "FAT · چەوری", val: `${totalFatG}g`, goal: `/ ${profile.dailyFatGoalG}g`, color: "#F5C451" },
      { label: "NET CARBS · کارب", val: `${totalNetCarbsG}g`, goal: `/ ${profile.dailyNetCarbLimitG}g`, color: totalNetCarbsG <= profile.dailyNetCarbLimitG ? "#6CE52B" : "#FB7185" },
    ];
    const cardW = (W - 152 - 54) / 4;
    macroCards.forEach((c, idx) => {
      const cx = 76 + idx * (cardW + 18);
      drawRoundedRect(ctx, cx, 408, cardW, 156, 24);
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.font = "700 17px sans-serif";
      ctx.fillText(c.label, cx + 22, 444);

      ctx.fillStyle = c.color;
      ctx.font = "900 44px sans-serif";
      ctx.fillText(c.val, cx + 22, 496);

      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.font = "600 19px sans-serif";
      ctx.fillText(c.goal, cx + 22, 536);
    });

    // 5. Hydration, Biometrics & Goggins Strip
    const bioCards = [
      { label: "WATER · ئاو", val: `${waterMl} / ${profile.dailyWaterGoalMl} ml`, accent: "#22D3EE" },
      { label: "KETONES · کیتۆن", val: `${ketoneMmol.toFixed(1)} mmol/L`, accent: "#6CE52B" },
      { label: "GLUCOSE · شەکر", val: `${glucoseMgDl} mg/dL · GKI ${gki}`, accent: "#F5C451" },
      { label: "GOGGINS · گۆگینز", val: `${cookies.length} Cookies · ${fears.length} Fears`, accent: "#FB7185" },
    ];
    const bw = (W - 152 - 36) / 2;
    bioCards.forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 76 + col * (bw + 36);
      const by = 594 + row * 116;
      drawRoundedRect(ctx, bx, by, bw, 96, 20);
      ctx.fillStyle = "rgba(255,255,255,0.04)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.1)";
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = "700 17px sans-serif";
      ctx.fillText(b.label, bx + 26, by + 32);

      ctx.fillStyle = b.accent;
      ctx.font = "800 30px sans-serif";
      ctx.fillText(b.val, bx + 26, by + 68);
    });

    // 6. Meals Data Table
    const tableTop = 852;
    const tableH = 590;
    drawRoundedRect(ctx, 76, tableTop, W - 152, tableH, 28);
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
    ctx.fill();
    ctx.strokeStyle = "rgba(108, 229, 43, 0.28)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Table header bar
    drawRoundedRect(ctx, 76, tableTop, W - 152, 66, 24);
    ctx.fillStyle = "rgba(108, 229, 43, 0.14)";
    ctx.fill();

    ctx.fillStyle = "#6CE52B";
    ctx.font = "800 21px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("MEAL LOG  ·  خشتەی ژەمەکان", 108, tableTop + 34);
    ctx.textAlign = "right";
    ctx.fillText("KCAL   ·   PRO   ·   FAT   ·   NET", W - 108, tableTop + 34);

    // Table rows (up to 9 rows)
    const shownMeals = meals.slice(0, 9);
    if (shownMeals.length === 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.font = "700 28px sans-serif";
      ctx.fillText("No meals recorded today  ·  هیچ ژەمێک تۆمار نەکراوە", W / 2, tableTop + 260);
    } else {
      shownMeals.forEach((m, idx) => {
        const ry = tableTop + 98 + idx * 52;
        if (idx > 0) {
          ctx.beginPath();
          ctx.moveTo(104, ry - 18);
          ctx.lineTo(W - 104, ry - 18);
          ctx.strokeStyle = "rgba(255,255,255,0.08)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 22px sans-serif";
        const mealTitle = `${idx + 1}. ${m.nameEn || m.nameKu}`.slice(0, 38);
        ctx.fillText(mealTitle, 108, ry + 6);

        ctx.textAlign = "right";
        ctx.fillStyle = m.isKeto ? "#6CE52B" : "#FB7185";
        ctx.font = "700 21px monospace";
        ctx.fillText(
          `${m.calories} kcal  ·  ${m.proteinG}g P  ·  ${m.fatG}g F  ·  ${m.netCarbsG}g C`,
          W - 108,
          ry + 6
        );
      });
    }

    // 7. LARGE CENTERED WATERMARK ("کورد فیت" + "KURD FIT") squarely across the middle of the data table
    ctx.save();
    ctx.translate(W / 2, tableTop + tableH / 2 + 12);
    ctx.rotate(-0.28);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(108, 229, 43, 0.16)";
    ctx.font = "900 184px sans-serif";
    ctx.fillText("کورد فیت", 0, -44);
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.font = "900 94px sans-serif";
    ctx.fillText("KURD FIT", 0, 74);
    ctx.restore();

    // 8. Footer
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.52)";
    ctx.font = "600 20px sans-serif";
    ctx.fillText(
      "Generated by Kurd Fit (کورد فیت)  ·  Built by Abdulbari — stars lab's",
      W / 2,
      H - 86
    );

    setPreviewUrl(canvas.toDataURL("image/png"));
  }, [
    open,
    profile,
    meals,
    totalCalories,
    totalProteinG,
    totalFatG,
    totalNetCarbsG,
    waterMl,
    ketoneMmol,
    glucoseMgDl,
    gki,
    cookies.length,
    fears.length,
    levelInfo.level,
  ]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `kurd-fit-report-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xl p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[2rem] bg-[#0B0D0C] text-white border border-[#6CE52B]/35 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6CE52B]/15 text-[#6CE52B]">
                  <FileImage className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display-kf text-lg font-extrabold">
                    {pickText(language, dialect, {
                      sorani: "ڕاپۆرتی داتاکانت بە وێنە",
                      badini: "راپۆرتا داتایێن تە ب وێنە",
                      ar: "بطاقة تقرير بياناتك (صورة)",
                      en: "Export Data Report Card (PNG)",
                    })}
                  </h2>
                  <p className="text-[11px] text-white/60">
                    {pickText(language, dialect, {
                      sorani: "بە واتەرمارکی ناوەندی «کورد فیت» لەسەر خشتەی داتاکان",
                      badini: "ب واتەرمارکا ناڤەندی «کورد فیت» ل سەر خشتێ داتایان",
                      ar: "مع علامة مائية كبيرة في الوسط «كورد فيت»",
                      en: "Includes large centered «کورد فیت» watermark",
                    })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {previewUrl && (
              <div className="rounded-2xl overflow-hidden border border-white/12 bg-black">
                <img
                  src={previewUrl}
                  alt="Kurd Fit Data Report Preview"
                  className="w-full h-auto max-h-[58vh] object-contain mx-auto"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#6CE52B] py-3 text-sm font-black text-[#0B0D0C] hover:brightness-95 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>
                  {pickText(language, dialect, {
                    sorani: "داگرتنی وێنە (PNG)",
                    badini: "داگرتنا وێنەی (PNG)",
                    ar: "تحميل الصورة (PNG)",
                    en: "Download PNG",
                  })}
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-white/10 py-3 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
              >
                {pickText(language, dialect, {
                  sorani: "داخستن",
                  badini: "گرتن",
                  ar: "إغلاق",
                  en: "Close",
                })}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
