import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Crown, Mail, ShieldCheck, Skull, Sparkles, X } from "lucide-react";
import type { AppLanguage } from "../types/kurdFit";

export type CelebrationPlanId = "lite" | "pro" | "vip" | "goggins";

export interface SubscriptionCelebrationModalProps {
  open: boolean;
  plan: CelebrationPlanId;
  userName: string;
  durationLabel?: string;
  language: AppLanguage;
  onClose: () => void;
}

interface PlanCopy {
  titleKu: string;
  titleAr: string;
  titleEn: string;
  badge: string;
  accentHex: string;
  secondaryHex: string;
  palette: string[];
  changesKu: string[];
  changesAr: string[];
  changesEn: string[];
  rulesKu: string[];
  rulesAr: string[];
  rulesEn: string[];
}

const PLAN_COPY: Record<CelebrationPlanId, PlanCopy> = {
  lite: {
    titleKu: "پاکێجی لایت (Lite)",
    titleAr: "باقة لايت (Lite)",
    titleEn: "Lite Plan",
    badge: "LITE",
    accentHex: "#84CC16",
    secondaryHex: "#6CE52B",
    palette: ["#84CC16", "#6CE52B", "#34D399", "#F8FAFC", "#FDE047"],
    changesKu: [
      "تۆمارکردنی ژەم و ١١٤ خواردنی کوردی بە هەژماری وردی ماکرۆ چالاک کرا.",
      "دۆخی تاریک و تایمەری ڕۆژووی ١٦:٨ و ١٨:٦ بەردەستن.",
      "هەموو داتاکانی ڕۆژانەت بە شێوەی خۆکار دوای ٢٤ کاتژمێر لە خشتەی مێژوو پاشەکەوت دەبن.",
    ],
    changesAr: [
      "تفعيل تسجيل الوجبات و114 طبقاً كردياً مع حساب الماكرو بدقة.",
      "إتاحة الوضع الداكن ومؤقت الصيام المتقطع 16:8 و18:6.",
      "حفظ تلقائي لسجل الأيام كل 24 ساعة في جدول التاريخ.",
    ],
    changesEn: [
      "Full meal logging across 114 Kurdish dishes with precise macros.",
      "Dark mode plus 16:8 and 18:6 intermittent fasting timers unlocked.",
      "Automatic 24-hour daily rollover saves every day into your history table.",
    ],
    rulesKu: [
      "تاقیکردنەوەی بێبەرامبەری لایت تەنها یەک جار بۆ هەر هەژمارێک بەکاردەهێنرێت.",
      "تکایە هەژمارەکەت لەگەڵ کەسی تر هاوبەش مەکە بۆ پاراستنی زانیارییەکانت.",
    ],
    rulesAr: [
      "التجربة المجانية متاحة مرة واحدة فقط لكل حساب.",
      "يرجى عدم مشاركة حسابك للحفاظ على خصوصية بياناتك.",
    ],
    rulesEn: [
      "The 7-day Lite free trial is limited to one activation per account.",
      "Keep your account private to protect your personal health history.",
    ],
  },
  pro: {
    titleKu: "پاکێجی کیتۆ پڕۆ (Pro)",
    titleAr: "باقة كيتو برو (Pro)",
    titleEn: "Keto Pro Plan",
    badge: "PRO",
    accentHex: "#38BDF8",
    secondaryHex: "#6CE52B",
    palette: ["#38BDF8", "#6CE52B", "#A78BFA", "#E0F2FE", "#FDE047"],
    changesKu: [
      "سکانەری تێکەڵاوی خواردن (Hybrid) بەبێ سنوور بۆ تۆ چالاک کرا.",
      "دکتۆری زیرەک (Doctor AI) بە تەواوی دۆخەکان و مێژووی گفتوگۆکانەوە کرایەوە.",
      "ڕووکاری پرێمیۆمی PRO (شینی لیکوید گڵاس) و هەموو ٨٠ ئامرازەکە بەردەستن.",
    ],
    changesAr: [
      "تفعيل ماسح الطعام الهجين (Hybrid) بلا حدود.",
      "فتح الدكتور الذكي بكامل الحالات مع حفظ جميع المحادثات.",
      "تفعيل واجهة PRO الزجاجية الفاخرة وجميع الأدوات الـ80.",
    ],
    changesEn: [
      "Unlimited Hybrid Food Vision Plate Scanning is now unlocked.",
      "Doctor AI with all adaptive moods and permanent chat history enabled.",
      "Liquid Glass PRO theme switcher and all 80 fitness tools unlocked.",
    ],
    rulesKu: [
      "ئەگەر گۆڕانکاری لە ڕووکاری ئەپەکەدا دەکەیت، لە مێنووی لایەنە دەتوانیت STD / PRO هەڵبژێریت.",
      "ڕاوێژەکانی دکتۆر AI بۆ ڕێنمایی وەرزش و کیتۆن، و جێگرەوەی پزیشکی تایبەتمەند نین.",
    ],
    rulesAr: [
      "يمكنك التبديل بين واجهات STD وPRO من القائمة الجانبية في أي وقت.",
      "إرشادات الدكتور الذكي للتغذية والرياضة وليست بديلاً عن الطبيب المختص.",
    ],
    rulesEn: [
      "Switch freely between STD and PRO themes from your navigation menu.",
      "Doctor AI guidance supports nutrition habits and does not replace medical advice.",
    ],
  },
  vip: {
    titleKu: "کیتۆ VIP مانگانە",
    titleAr: "عضوية كيتو VIP",
    titleEn: "Keto VIP Membership",
    badge: "VIP",
    accentHex: "#F5C451",
    secondaryHex: "#6CE52B",
    palette: ["#F5C451", "#FDE68A", "#6CE52B", "#FB923C", "#FFFFFF"],
    changesKu: [
      "ڕووکاری زێڕینی VIP (Gold Liquid Glass) بە تەواوی بۆ تۆ چالاک کرا.",
      "سکانەری خواردن بێ سنوور، دکتۆر AI بە ئەولەویەت، و نەخشەی GPS بە ڕێنمایی زیندوو.",
      "دەستگەیشتنی خێرا بە هەموو تایبەتمەندییەکانی VIP و پشتگیریی ئەولەویەت.",
    ],
    changesAr: [
      "تفعيل واجهة VIP الذهبية الزجاجية الفاخرة بالكامل.",
      "مسح طعام غير محدود، أولوية في الدكتور الذكي، وخريطة GPS بالتوجيه المباشر.",
      "وصول شامل لجميع ميزات VIP ودعم ذو أولوية.",
    ],
    changesEn: [
      "Signature Gold Liquid Glass VIP theme unlocked across your workspace.",
      "Unlimited scanning, priority Doctor AI, and live GPS voice coaching.",
      "Full VIP access and priority support from the team.",
    ],
    rulesKu: [
      "بەردەوامیت بە VIP دەبێتە هۆی مانەوەی هەموو مێژوو، ستریک و ڕووکارە تایبەتەکانت.",
      "تکایە ئاگاداری خشتەی مێژووی ڕۆژانەت بە و ئامانجەکان بە پەیوەندی ڕاستەقینە جێبەجێ بکە.",
    ],
    rulesAr: [
      "يضمن استمرار عضويتك بقاء جميع السجلات والواجهات المخصصة مفعلة.",
      "تابع جدول السجل اليومي وحافظ على انضباطك لتحقيق أفضل نتيجة.",
    ],
    rulesEn: [
      "All your VIP themes, streaks, and archived daily logs stay synced across devices.",
      "Use the daily history table and live GPS tracker consistently for best results.",
    ],
  },
  goggins: {
    titleKu: "سیستەمی گۆگێنس (Goggins OS)",
    titleAr: "نظام غوغينز (Goggins OS)",
    titleEn: "Goggins OS Tactical Suite",
    badge: "GOGGINS OS",
    accentHex: "#EF4444",
    secondaryHex: "#F5C451",
    palette: ["#EF4444", "#DC2626", "#F5C451", "#F97316", "#FFFFFF"],
    changesKu: [
      "تەواوی ٥٠ ئامرازی عەقڵییەت، جەستە، دیسیپلین، گرووپ و شیکاریی AI کرانەوە.",
      "دۆخی OLEDی ڕەشی تەواو، گۆنگ، یاسای ٤٠٪ و چەڵێنجی 4x4x48 چالاکن.",
      "نەخشەی GPSی تایبەت بە گۆگێنس بۆ پێوانی کالۆری و ڕاکردن ئامادەیە.",
    ],
    changesAr: [
      "فتح جميع الأدوات الـ50 للعقلية والجسد والانضباط والفريق والتحليلات.",
      "تفعيل وضع OLED الأسود الكامل وقاعدة 40% وتحدي 4x4x48.",
      "خريطة GPS الخاصة بغوغينز جاهزة لتتبع الجري والسعرات.",
    ],
    changesEn: [
      "All 50 Mental, Physical, Discipline, Squad, and AI Analytics tools unlocked.",
      "OLED tactical black mode, 40% Rule tracker, Gong, and 4x4x48 ready.",
      "Dedicated Goggins GPS live map coaching ready to launch.",
    ],
    rulesKu: [
      "لە بەشی گۆگێنس هیچ بەهانەیەک وەرناگیرێت — بەڵێنەکانی ڕۆژانەت بەبێ دواخستن جێبەجێ بکە.",
      "تەنها ١ جار بۆ هەر هەژمارێک تاقیکردنەوەی ٧ ڕۆژی بێبەرامبەر چالاک دەکرێت.",
    ],
    rulesAr: [
      "في قسم غوغينز لا أعذار — نفذ مهامك اليومية بالتزام كامل.",
      "تتوفر تجربة الـ7 أيام المجانية مرة واحدة فقط لكل حساب.",
    ],
    rulesEn: [
      "Stay disciplined: complete your non-negotiables daily with zero excuses.",
      "The 7-day Goggins OS free trial is one-time per account.",
    ],
  },
};

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  isNameShell?: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  gravity: number;
  targetX?: number;
  targetY?: number;
  holdFrames?: number;
}

interface FlashRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

function sampleNamePoints(name: string, width: number, height: number): Array<{ x: number; y: number }> {
  const safeName = (name || "Kurd Fit").trim().slice(0, 24) || "Kurd Fit";
  const off = document.createElement("canvas");
  const w = Math.max(320, Math.min(920, Math.floor(width * 0.88)));
  const h = 150;
  off.width = w;
  off.height = h;
  const ctx = off.getContext("2d");
  if (!ctx) return [];

  const fontSize = Math.max(34, Math.min(78, Math.floor(w / Math.max(5, safeName.length * 0.68))));
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = /[\u0600-\u06FF]/.test(safeName) ? "rtl" : "ltr";
  ctx.font = `900 ${fontSize}px "Noto Sans Arabic", "Vazirmatn", system-ui, sans-serif`;
  ctx.fillText(safeName, w / 2, h / 2);

  const img = ctx.getImageData(0, 0, w, h).data;
  const step = width < 520 ? 3 : 4;
  const pts: Array<{ x: number; y: number }> = [];
  const offsetX = (width - w) / 2;
  const offsetY = Math.max(58, height * 0.25 - h / 2);

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const idx = (y * w + x) * 4 + 3;
      if (img[idx] > 140) {
        // Subtle organic jitter eliminates blocky grid alignment
        pts.push({
          x: offsetX + x + (Math.random() - 0.5) * 1.6,
          y: offsetY + y + (Math.random() - 0.5) * 1.6,
        });
      }
    }
  }
  // Evenly subsample up to 520 points so long names stay evenly luminous
  if (pts.length > 520) {
    const ratio = pts.length / 520;
    return Array.from({ length: 520 }, (_, i) => pts[Math.floor(i * ratio)]);
  }
  return pts;
}

export function SubscriptionCelebrationModal({
  open,
  plan,
  userName,
  durationLabel,
  language,
  onClose,
}: SubscriptionCelebrationModalProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const copy = PLAN_COPY[plan];
  const displayName = useMemo(() => (userName || (isKu ? "هاوڕێی ئازیز" : "Champion")).trim(), [userName, isKu]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<"curtain" | "fireworks" | "envelope" | "letter">("curtain");
  const [envelopeOpening, setEnvelopeOpening] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStage("curtain");
    setEnvelopeOpening(false);
    setExiting(false);

    const t1 = window.setTimeout(() => setStage("fireworks"), 140);
    const t2 = window.setTimeout(() => setStage("envelope"), 4100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, plan, displayName]);

  // Real Canvas 2D Fireworks Engine + Pixel-Sampled Name Explosion
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const rings: FlashRing[] = [];
    const palette = copy.palette;
    let nameLaunched = false;
    let nameBurstDone = false;
    let startTime = performance.now();
    let nextLaunchAt = startTime + 350;

    const launchRocket = (isNameShell = false) => {
      const startX = isNameShell ? width * 0.5 : width * (0.14 + Math.random() * 0.72);
      const targetY = isNameShell ? height * 0.24 : height * (0.15 + Math.random() * 0.32);
      rockets.push({
        x: startX,
        y: height + 10,
        vx: isNameShell ? 0 : (Math.random() - 0.5) * 2.2,
        vy: isNameShell ? -Math.max(10.5, height * 0.017) : -(9 + Math.random() * 4.2),
        targetY,
        color: isNameShell ? copy.accentHex : palette[Math.floor(Math.random() * palette.length)],
        isNameShell,
        trail: [],
      });
    };

    const burstNormal = (x: number, y: number, color: string) => {
      rings.push({ x, y, radius: 4, maxRadius: Math.min(260, width * 0.36), color, alpha: 0.45 });
      const count = 48 + Math.floor(Math.random() * 28);
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = 1.8 + Math.random() * 5.4;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: Math.random() > 0.2 ? color : "#FFFFFF",
          alpha: 1,
          decay: 0.011 + Math.random() * 0.008,
          size: 1.8 + Math.random() * 2.2,
          gravity: 0.065,
        });
      }
    };

    const burstName = (cx: number, cy: number) => {
      nameBurstDone = true;
      rings.push({
        x: cx,
        y: cy,
        radius: 10,
        maxRadius: Math.min(480, width * 0.65),
        color: copy.accentHex,
        alpha: 0.6,
      });
      const pts = sampleNamePoints(displayName, width, height);
      pts.forEach((pt, idx) => {
        sparks.push({
          x: cx,
          y: cy,
          vx: (Math.random() - 0.5) * 3,
          vy: (Math.random() - 0.5) * 3,
          targetX: pt.x,
          targetY: pt.y,
          holdFrames: 185,
          color: idx % 3 === 0 ? "#FFFFFF" : idx % 2 === 0 ? copy.accentHex : copy.secondaryHex,
          alpha: 1,
          decay: 0.007,
          size: (width < 520 ? 1.55 : 1.9) + Math.random() * 0.9,
          gravity: 0.032,
        });
      });
    };

    // Launch initial festive salvo
    launchRocket(false);
    window.setTimeout(() => launchRocket(false), 320);

    const frame = (now: number) => {
      const elapsed = now - startTime;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      // Schedule celebratory rockets
      if (now >= nextLaunchAt && elapsed < 16000) {
        launchRocket(false);
        nextLaunchAt = now + (elapsed < 4500 ? 620 : 1850);
      }

      if (!nameLaunched && elapsed > 1250) {
        nameLaunched = true;
        launchRocket(true);
      }

      // Glow rings lighting up the sky
      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const r = rings[i];
        r.radius += (r.maxRadius - r.radius) * 0.08;
        r.alpha *= 0.92;
        const grad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.radius);
        grad.addColorStop(0, `${r.color}${Math.round(r.alpha * 110).toString(16).padStart(2, "0")}`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.fill();
        if (r.alpha < 0.015) rings.splice(i, 1);
      }

      // Rising rockets
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const rk = rockets[i];
        rk.trail.push({ x: rk.x, y: rk.y });
        if (rk.trail.length > 9) rk.trail.shift();
        rk.x += rk.vx;
        rk.y += rk.vy;
        rk.vy += rk.isNameShell ? 0.12 : 0.11;

        ctx.beginPath();
        rk.trail.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.strokeStyle = rk.color;
        ctx.lineWidth = rk.isNameShell ? 3.2 : 2;
        ctx.stroke();

        if (rk.y <= rk.targetY || rk.vy >= -0.6) {
          if (rk.isNameShell && !nameBurstDone) burstName(rk.x, rk.y);
          else burstNormal(rk.x, rk.y, rk.color);
          rockets.splice(i, 1);
        }
      }

      // Sparks & Name-engraving particles
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const sp = sparks[i];
        if (sp.targetX !== undefined && sp.targetY !== undefined && (sp.holdFrames ?? 0) > 0) {
          sp.x += (sp.targetX - sp.x) * 0.11;
          sp.y += (sp.targetY - sp.y) * 0.11;
          sp.holdFrames = (sp.holdFrames ?? 0) - 1;
          // Soft bloom halo + bright hot core
          const twinkle = 0.72 + Math.sin(now * 0.012 + i) * 0.28;
          ctx.globalAlpha = twinkle * 0.34;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = twinkle;
          ctx.fillStyle = i % 3 === 0 ? "#FFFFFF" : sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * 0.95, 0, Math.PI * 2);
          ctx.fill();
        } else {
          sp.vx *= 0.98;
          sp.vy *= 0.98;
          sp.vy += sp.gravity;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.alpha -= sp.decay;
          if (sp.alpha <= 0.02) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = Math.max(0, sp.alpha);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [open, copy, displayName]);

  const handleOpenEnvelope = () => {
    if (envelopeOpening) return;
    setEnvelopeOpening(true);
    window.setTimeout(() => {
      setStage("letter");
    }, 620);
  };

  const handleSmoothExit = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onClose();
    }, 520);
  };

  const title = isKu ? copy.titleKu : isAr ? copy.titleAr : copy.titleEn;
  const changes = isKu ? copy.changesKu : isAr ? copy.changesAr : copy.changesEn;
  const rules = isKu ? copy.rulesKu : isAr ? copy.rulesAr : copy.rulesEn;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="subscription-celebration-root"
          initial={{ opacity: 0 }}
          animate={{ opacity: exiting ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: exiting ? 0.52 : 0.45, ease: "easeInOut" }}
          role="dialog"
          aria-modal="true"
          aria-label="Subscription celebration"
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden p-4"
        >
          {/* Smooth Opacity Curtain: starts 100% pitch black, fades to dramatic twilight sky so fireworks blaze vividly, then 0% when entering app */}
          <motion.div
            initial={{ opacity: 1 }}
            animate={{
              opacity: exiting
                ? 0
                : stage === "curtain"
                  ? 1
                  : stage === "fireworks"
                    ? 0.84
                    : stage === "envelope"
                      ? 0.78
                      : 0.68,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: exiting ? 0.5 : 2.1, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 bg-[#04060A] backdrop-blur-[2px]"
          />

          {/* Soft Luminous Sky Tint Matched to Plan */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: exiting || stage === "curtain" ? 0 : 0.95 }}
            exit={{ opacity: 0 }}
            transition={{ duration: exiting ? 0.4 : 1.8 }}
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 25%, ${copy.accentHex}34 0%, rgba(4,6,10,0.42) 50%, rgba(4,6,10,0.88) 100%)`,
            }}
          />

          {/* Full-Screen Live Fireworks + Engraved Name Canvas */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Quick Skip / Close Control */}
          <button
            type="button"
            onClick={handleSmoothExit}
            aria-label={isKu ? "داخستن" : "Close celebration"}
            className="absolute top-4 end-4 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/85 backdrop-blur-md border border-white/25 hover:bg-white/20 hover:text-white transition cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>

          {/* Centered glowing subtitle below the fireworks name burst */}
          <AnimatePresence>
            {stage === "fireworks" && (
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.7 }}
                className="pointer-events-none absolute inset-x-0 top-[44%] z-20 flex flex-col items-center justify-center px-4 text-center"
              >
                <p
                  className="text-xs sm:text-sm font-black tracking-[0.22em] uppercase drop-shadow"
                  style={{ color: copy.accentHex }}
                >
                  {isKu ? "بەخێربێیت" : isAr ? "أهلاً بك" : "WELCOME"} · {copy.badge}
                </p>
                <p className="mt-2 font-display-kf text-3xl sm:text-5xl font-black text-white drop-shadow-[0_0_28px_rgba(255,255,255,0.65)]">
                  {displayName}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* STAGE 3: Luxurious Obsidian & Gold Wax-Sealed Welcome Envelope */}
          <AnimatePresence>
            {stage === "envelope" && (
              <motion.div
                initial={{ opacity: 0, y: 42, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                transition={{ type: "spring", stiffness: 210, damping: 24 }}
                className="relative z-20 flex flex-col items-center gap-5 mt-28 sm:mt-32 w-full max-w-[350px]"
              >
                <button
                  type="button"
                  onClick={handleOpenEnvelope}
                  aria-label={isKu ? `نامەیەک بۆ ${displayName}` : `Welcome letter for ${displayName}`}
                  className="group relative w-full aspect-[16/10] rounded-2xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white transition-transform duration-300 hover:scale-[1.025] active:scale-[0.99]"
                  style={{
                    perspective: "950px",
                    boxShadow: `0 28px 80px -16px ${copy.accentHex}75, 0 0 0 1px ${copy.accentHex}44`,
                  }}
                >
                  {/* Envelope Obsidian Body */}
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#161B26] via-[#0D1018] to-[#07090E] overflow-hidden border border-white/15">
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        background: `radial-gradient(circle at 50% 0%, ${copy.accentHex} 0%, transparent 65%)`,
                      }}
                    />
                    {/* Crisp SVG diagonal fold seams */}
                    <svg
                      viewBox="0 0 320 200"
                      preserveAspectRatio="none"
                      className="absolute inset-0 h-full w-full pointer-events-none"
                      aria-hidden="true"
                    >
                      <polygon points="0,200 160,96 320,200" fill="#101520" opacity="0.95" />
                      <line x1="0" y1="200" x2="160" y2="96" stroke={copy.accentHex} strokeOpacity="0.32" strokeWidth="1.2" />
                      <line x1="320" y1="200" x2="160" y2="96" stroke={copy.accentHex} strokeOpacity="0.32" strokeWidth="1.2" />
                    </svg>
                    {/* Crisp gold-stamped recipient name on the front lower face */}
                    <div className="absolute inset-x-4 bottom-3.5 z-10 text-center pointer-events-none">
                      <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-white/50">
                        {copy.badge}
                      </p>
                      <p
                        className="mt-0.5 text-sm font-black tracking-wide drop-shadow"
                        style={{ color: copy.accentHex }}
                      >
                        {isKu ? `نامەیەک بۆ ${displayName}` : isAr ? `رسالة إلى ${displayName}` : `A letter for ${displayName}`}
                      </p>
                    </div>
                  </div>

                  {/* Rising Letter Preview inside envelope */}
                  <motion.div
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: envelopeOpening ? -42 : 10, opacity: envelopeOpening ? 1 : 0 }}
                    transition={{ duration: 0.55, ease: "easeOut" }}
                    className="absolute inset-x-4 top-2 bottom-5 rounded-xl bg-gradient-to-b from-[#171B24] to-[#0D1014] border border-white/30 shadow-2xl flex items-center justify-center p-3 text-center pointer-events-none"
                  >
                    <p className="text-xs font-extrabold" style={{ color: copy.accentHex }}>
                      {isKu ? `پیرۆزە ${displayName}!` : isAr ? `مبروك ${displayName}!` : `Welcome, ${displayName}!`}
                    </p>
                  </motion.div>

                  {/* Envelope Top Triangular Flap (flips open in 3D) */}
                  <motion.div
                    animate={{ rotateX: envelopeOpening ? 168 : 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformOrigin: "top center",
                      backfaceVisibility: "hidden",
                      clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                    }}
                    className="absolute inset-x-0 top-0 h-[57%] bg-gradient-to-b from-[#232A3B] via-[#171C28] to-[#111520] shadow-xl pointer-events-none"
                  >
                    <svg
                      viewBox="0 0 320 114"
                      preserveAspectRatio="none"
                      className="h-full w-full"
                      aria-hidden="true"
                    >
                      <polyline
                        points="0,0 160,113 320,0"
                        fill="none"
                        stroke={copy.accentHex}
                        strokeOpacity="0.58"
                        strokeWidth="2"
                      />
                    </svg>
                  </motion.div>

                  {/* Glowing Wax Seal sitting right on the flap apex */}
                  <motion.div
                    animate={{ scale: envelopeOpening ? 0 : 1, opacity: envelopeOpening ? 0 : 1 }}
                    transition={{ duration: 0.25 }}
                    className="absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/75 shadow-[0_10px_30px_rgba(0,0,0,0.65)] pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at 32% 28%, #FFFFFF66, ${copy.accentHex} 58%, #221706 135%)`,
                    }}
                  >
                    {plan === "goggins" ? (
                      <Skull className="h-6 w-6 text-white drop-shadow" />
                    ) : plan === "vip" ? (
                      <Crown className="h-6 w-6 text-[#1A0E04]" />
                    ) : (
                      <Mail className="h-6 w-6 text-[#0B0D0C]" />
                    )}
                  </motion.div>
                </button>

                <button
                  type="button"
                  onClick={handleOpenEnvelope}
                  className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/30 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-white/25 transition cursor-pointer shadow-lg"
                >
                  <Sparkles className="h-4 w-4" style={{ color: copy.accentHex }} />
                  <span>
                    {isAr
                      ? "اضغط لفتح رسالة الترحيب"
                      : isKu
                        ? "دایبگرە بۆ کردنەوەی نامەی پێشوازیت"
                        : "Tap to open your welcome letter"}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* STAGE 4: Unfolded Welcome Letter with Changes & Rules */}
          <AnimatePresence>
            {stage === "letter" && (
              <motion.div
                initial={{ opacity: 0, y: 36, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.96 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-20 w-full max-w-lg max-h-[86vh] overflow-y-auto rounded-[2rem] border border-white/25 bg-[#0D1014]/92 backdrop-blur-2xl p-5 sm:p-7 text-white shadow-2xl"
                style={{ boxShadow: `0 30px 90px -20px ${copy.accentHex}55` }}
              >
                <div className="text-center space-y-2 pb-4 border-b border-white/12">
                  <div
                    className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/25"
                    style={{ backgroundColor: `${copy.accentHex}24`, color: copy.accentHex }}
                  >
                    {plan === "goggins" ? (
                      <Skull className="h-6 w-6" />
                    ) : (
                      <Crown className="h-6 w-6" />
                    )}
                  </div>
                  <p className="text-[11px] font-bold tracking-[0.18em] uppercase" style={{ color: copy.accentHex }}>
                    {copy.badge} {durationLabel ? `· ${durationLabel}` : ""}
                  </p>
                  <h2 className="font-display-kf text-2xl sm:text-3xl font-black leading-tight">
                    {isAr
                      ? `مبروك يا ${displayName}!`
                      : isKu
                        ? `پیرۆزە ${displayName}!`
                        : `Welcome, ${displayName}!`}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/75">
                    {isAr
                      ? `تم تفعيل ${title} بنجاح. أهلاً بك في المستوى الأعلى!`
                      : isKu
                        ? `${title} بە سەرکەوتوویی بۆ تۆ چالاک کرا. بەخێربێیت بۆ ئاستی نوێ!`
                        : `${title} is now active on your account. Enjoy the full experience!`}
                  </p>
                </div>

                {/* Unlocked Changes */}
                <div className="py-4 space-y-2.5 border-b border-white/12">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-white/90 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" style={{ color: copy.accentHex }} />
                    <span>
                      {isAr
                        ? "ما الذي تغيّر في التطبيق؟"
                        : isKu
                          ? "ئەم گۆڕانکارییانە لە ئەپەکەدا کرانەوە:"
                          : "What just unlocked in your app:"}
                    </span>
                  </h3>
                  <ul className="space-y-2">
                    {changes.map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-white/85 leading-relaxed">
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 mt-0.5"
                          style={{ color: copy.secondaryHex }}
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Rules & Tips */}
                <div className="py-4 space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-white/90 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" style={{ color: copy.accentHex }} />
                    <span>
                      {isAr
                        ? "القوانين والنصائح"
                        : isKu
                          ? "یاسا و ڕێنماییەکان:"
                          : "Plan rules & notes:"}
                    </span>
                  </h3>
                  <ul className="space-y-1.5">
                    {rules.map((line, i) => (
                      <li key={i} className="text-xs text-white/70 leading-relaxed flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: copy.accentHex }} />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={handleSmoothExit}
                  className="mt-2 w-full rounded-2xl py-3.5 text-sm font-black transition hover:brightness-110 active:scale-[0.99] cursor-pointer shadow-xl"
                  style={{
                    backgroundColor: copy.accentHex,
                    color: plan === "goggins" ? "#FFFFFF" : "#0B0D0C",
                  }}
                >
                  {isAr
                    ? "الدخول إلى التطبيق"
                    : isKu
                      ? "بچۆ ناو ئەپەکە"
                      : "Enter Your Upgraded App"}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
