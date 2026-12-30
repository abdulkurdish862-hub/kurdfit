import { useState } from "react";
import { Pause, Play } from "lucide-react";
import type { AppLanguage, KurdishDialect } from "../types/kurdFit";
import { pickText, t } from "../utils/i18n";

interface ExercisePreviewCanvasProps {
  exerciseId: string;
  language: AppLanguage;
  dialect: KurdishDialect;
}

interface PhaseMeta {
  sorani: string;
  badini: string;
  ar: string;
  en: string;
}

const EXERCISE_CUES: Record<string, { start: PhaseMeta; peak: PhaseMeta; focus: PhaseMeta }> = {
  "ex-squat": {
    start: { sorani: "ڕێک بوەستە و باربێڵ لەسەر شان", badini: "راست براوەستە و باربێل ل سەر ملى", ar: "وقفة مستقيمة والبار على الكتفين", en: "Stand tall, bar across traps" },
    peak: { sorani: "ڕان هاوتەریبی زەوی، ئەژنۆ بەرەو دەرەوە", badini: "ران دگەل عەردی ئاستەک، چۆک بەرەڤ دەرڤە", ar: "الفخذان بمستوى الأرض والركبتان للخارج", en: "Hips parallel, knees tracking out" },
    focus: { sorani: "پێشەوە، پاژنە جێگیر، پشت ڕێک", badini: "پشت راست، پاژنە جێگیر", ar: "صدر مرفوع وظهر مستقيم", en: "Chest up · Neutral spine · Full depth" },
  },
  "ex-deadlift": {
    start: { sorani: "پێ لەژێر باربێڵ، پشت ڕێک", badini: "پێ ل بن باربێلی، پشت راست", ar: "القدم أسفل البار مع ظهر مستقيم", en: "Mid-foot under bar, flat back" },
    peak: { sorani: "ڕاکێشانی بار نزیک بە لاق تا سەرەوە", badini: "راکێشانا بارێ نێزیکی پێیان تا سەرڤە", ar: "اسحب البار بمحاذاة الساق حتى القمة", en: "Drive hips forward, lock out tall" },
    focus: { sorani: "بێ چەماندنەوەی کەمەر، کێشان بە سمت", badini: "بێ چەمانا پشتێ", ar: "لا تحنِ أسفل الظهر", en: "Bar stays close · Hinge, don't round" },
  },
  "ex-bench": {
    start: { sorani: "قۆڵەکان ڕێک لەسەر سینگ", badini: "دەست راست ل سەر سینگی", ar: "الذراعان مستقيمتان فوق الصدر", en: "Lock arms above mid-chest" },
    peak: { sorani: "داگرتنی باربێڵ بۆ خوارەوەی سینگ", badini: "داگرتنا باربێلی بۆ سەر سینگی", ar: "اخفض البار بتحكم نحو منتصف الصدر", en: "Controlled touch on sternum" },
    focus: { sorani: "شانەکان بۆ دواوە، ئەنیشک ٤٥ پلە", badini: "مل بۆ پاشڤە، ئەنیشک ٤٥ پلە", ar: "ثبّت الكتفين وزاوية المرفق 45°", en: "Elbows ~45° · Shoulder blades tucked" },
  },
  "ex-pullup": {
    start: { sorani: "هەڵواسینی تەواو بە شینە", badini: "خۆ هەلاویستنەکا تەمام", ar: "تعلّق كامل مع فرد الذراعين", en: "Full dead hang, core braced" },
    peak: { sorani: "چەناگە لەسەر بارەکە بە هێزی پشت", badini: "چەناک ل سەر بارێ", ar: "الذقن فوق العقلة بقوة الظهر", en: "Chin clears bar, drive elbows down" },
    focus: { sorani: "بێ جوڵاندنی قاچ و کەمەر", badini: "بێ لڤینا پێیان", ar: "بدون أرجحة أو زخم", en: "Zero kipping · Full range of motion" },
  },
  "ex-pushup": {
    start: { sorani: "جەستە ڕێک وەک تەختە", badini: "جەستە راست وەکی تەختەی", ar: "الجسم بخط مستقيم واحد", en: "Rigid plank from head to heel" },
    peak: { sorani: "سینگ نزیک بە زەوی، ئەنیشک ٤٥ پلە", badini: "سینگ نێزیکی عەردی", ar: "الصدر قريب من الأرض", en: "Chest hovers near floor" },
    focus: { sorani: "سمت شۆڕ نەکەیتەوە", badini: "سمت نەھێتە خوار", ar: "حافظ على شد البطن والأرداف", en: "Squeeze glutes · Tight core" },
  },
  "ex-ohp": {
    start: { sorani: "باربێڵ لەسەر پێشەوەی شان", badini: "باربێل ل سەر پێشیا ملى", ar: "البار أمام الكتفين والبطن مشدود", en: "Bar on front delts, wrists straight" },
    peak: { sorani: "پاڵنان ڕێک بۆ سەرەوەی سەر", badini: "پالدان راست بۆ سەر سەری", ar: "ادفع عمودياً فوق الرأس", en: "Lock out overhead, biceps by ears" },
    focus: { sorani: "کەمەر مەچەمێنەرەوە بۆ دواوە", badini: "کەمەر نەچەمینە پاشڤە", ar: "لا تقوّس أسفل الظهر", en: "Ribs down · Vertical bar path" },
  },
};

export function ExercisePreviewCanvas({
  exerciseId,
  language,
  dialect,
}: ExercisePreviewCanvasProps) {
  const [playing, setPlaying] = useState(true);
  const meta = EXERCISE_CUES[exerciseId] || EXERCISE_CUES["ex-squat"];

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] bg-[#0B0D0C] text-white border border-[#6CE52B]/30 p-4 sm:p-5">
      <style>{`
        @keyframes kf-squat-body {
          0%, 100% { transform: translateY(0px); }
          48%, 55% { transform: translateY(52px); }
        }
        @keyframes kf-squat-knees {
          0%, 100% { d: path("M150 165 L132 212 L134 252 M170 165 L188 212 L186 252"); }
          48%, 55% { d: path("M150 212 L114 218 L134 252 M170 212 L206 218 L186 252"); }
        }
        @keyframes kf-deadlift-bar {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-76px); }
        }
        @keyframes kf-deadlift-torso {
          0%, 100% { transform: rotate(42deg); }
          50% { transform: rotate(0deg); }
        }
        @keyframes kf-bench-bar {
          0%, 100% { transform: translateY(-38px); }
          50% { transform: translateY(0px); }
        }
        @keyframes kf-pullup-body {
          0%, 100% { transform: translateY(48px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes kf-pushup-body {
          0%, 100% { transform: rotate(-22deg); }
          50% { transform: rotate(-5deg); }
        }
        @keyframes kf-ohp-bar {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-68px); }
        }
        @keyframes kf-cycle-bar {
          0%, 100% { transform: scaleX(0.08); }
          50% { transform: scaleX(1); }
        }
      `}</style>

      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <p
            className={`text-[11px] font-black text-[#6CE52B] ${
              language === "en" ? "font-mono uppercase tracking-widest" : ""
            }`}
          >
            {t(language, dialect, "gym_preview_label")}
          </p>
          <p className="text-xs text-white/75 mt-0.5">{pickText(language, dialect, meta.focus)}</p>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? t(language, dialect, "gym_pause") : t(language, dialect, "gym_play")}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer shrink-0"
        >
          {playing ? <Pause className="h-3.5 w-3.5 text-[#6CE52B]" /> : <Play className="h-3.5 w-3.5 text-[#6CE52B]" />}
          <span>{playing ? t(language, dialect, "gym_pause") : t(language, dialect, "gym_play")}</span>
        </button>
      </div>

      {/* Animated Biomechanical SVG Stage */}
      <div className="relative rounded-2xl bg-gradient-to-b from-[#131814] to-[#0B0D0C] border border-white/8 overflow-hidden">
        <svg viewBox="0 0 320 270" className="w-full h-56 sm:h-64 block" role="img" aria-label={exerciseId}>
          {/* Subtle gym grid */}
          <defs>
            <pattern id={`grid-${exerciseId}`} width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0 H0 V24" fill="none" stroke="rgba(108,229,43,0.06)" strokeWidth="1" />
            </pattern>
            <radialGradient id="kf-glow" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="rgba(108,229,43,0.16)" />
              <stop offset="100%" stopColor="rgba(108,229,43,0)" />
            </radialGradient>
          </defs>
          <rect width="320" height="270" fill={`url(#grid-${exerciseId})`} />
          <rect width="320" height="270" fill="url(#kf-glow)" />
          {/* Floor line */}
          <line x1="24" y1="252" x2="296" y2="252" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />

          {exerciseId === "ex-squat" && (
            <g>
              {/* Rack uprights */}
              <line x1="94" y1="68" x2="94" y2="252" stroke="rgba(255,255,255,0.14)" strokeWidth="3" />
              <line x1="226" y1="68" x2="226" y2="252" stroke="rgba(255,255,255,0.14)" strokeWidth="3" />
              {/* Fixed shoes */}
              <ellipse cx="134" cy="252" rx="10" ry="4" fill="#6CE52B" />
              <ellipse cx="186" cy="252" rx="10" ry="4" fill="#6CE52B" />
              {/* Legs */}
              <path
                d="M150 165 L132 212 L134 252 M170 165 L188 212 L186 252"
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  animation: playing ? "kf-squat-knees 2.8s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              />
              {/* Upper body + Barbell moving smoothly down & up */}
              <g
                style={{
                  animation: playing ? "kf-squat-body 2.8s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              >
                {/* Torso */}
                <line x1="160" y1="108" x2="160" y2="165" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
                {/* Shoulders */}
                <line x1="132" y1="112" x2="188" y2="112" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
                {/* Head */}
                <circle cx="160" cy="86" r="14" fill="#FFFFFF" />
                {/* Barbell shaft across traps */}
                <line x1="68" y1="104" x2="252" y2="104" stroke="#6CE52B" strokeWidth="5" strokeLinecap="round" />
                {/* Plates */}
                <rect x="74" y="80" width="12" height="48" rx="4" fill="#6CE52B" />
                <rect x="90" y="86" width="8" height="36" rx="3" fill="#4BAE1A" />
                <rect x="234" y="80" width="12" height="48" rx="4" fill="#6CE52B" />
                <rect x="222" y="86" width="8" height="36" rx="3" fill="#4BAE1A" />
                {/* Arms gripping bar */}
                <path d="M132 112 L116 124 L116 104 M188 112 L204 124 L204 104" fill="none" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              {/* Depth guide */}
              <line x1="48" y1="212" x2="272" y2="212" stroke="#6CE52B" strokeWidth="1" strokeDasharray="5 5" opacity="0.45" />
            </g>
          )}

          {exerciseId === "ex-deadlift" && (
            <g>
              {/* Feet */}
              <ellipse cx="160" cy="252" rx="18" ry="4" fill="#6CE52B" />
              {/* Vertical legs anchor */}
              <line x1="158" y1="175" x2="158" y2="250" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
              {/* Hinged torso */}
              <g
                style={{
                  transformOrigin: "158px 175px",
                  animation: playing ? "kf-deadlift-torso 3s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              >
                <line x1="158" y1="175" x2="158" y2="105" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
                <circle cx="158" cy="84" r="13" fill="#FFFFFF" />
                <line x1="158" y1="112" x2="195" y2="152" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
              </g>
              {/* Barbell moving vertically close to body */}
              <g
                style={{
                  animation: playing ? "kf-deadlift-bar 3s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              >
                <line x1="120" y1="224" x2="235" y2="224" stroke="#6CE52B" strokeWidth="4" strokeLinecap="round" />
                <circle cx="188" cy="224" r="24" fill="none" stroke="#6CE52B" strokeWidth="7" />
                <circle cx="188" cy="224" r="8" fill="#6CE52B" />
              </g>
            </g>
          )}

          {exerciseId === "ex-bench" && (
            <g>
              {/* Bench frame */}
              <rect x="64" y="182" width="192" height="12" rx="4" fill="#334155" />
              <line x1="86" y1="194" x2="86" y2="252" stroke="#334155" strokeWidth="8" />
              <line x1="234" y1="194" x2="234" y2="252" stroke="#334155" strokeWidth="8" />
              {/* Athlete lying flat */}
              <line x1="100" y1="172" x2="205" y2="172" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
              <circle cx="88" cy="166" r="12" fill="#FFFFFF" />
              <path d="M205 172 L245 196 L245 250" fill="none" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              {/* Vertical moving barbell */}
              <g
                style={{
                  animation: playing ? "kf-bench-bar 2.5s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              >
                <line x1="124" y1="164" x2="124" y2="108" stroke="rgba(255,255,255,0.22)" strokeWidth="2" strokeDasharray="3 3" />
                <line x1="78" y1="158" x2="176" y2="158" stroke="#6CE52B" strokeWidth="5" strokeLinecap="round" />
                <circle cx="127" cy="158" r="21" fill="none" stroke="#6CE52B" strokeWidth="6" />
                <circle cx="127" cy="158" r="7" fill="#FFFFFF" />
              </g>
            </g>
          )}

          {exerciseId === "ex-pullup" && (
            <g>
              {/* Overhead pull-up bar */}
              <line x1="60" y1="48" x2="260" y2="48" stroke="#6CE52B" strokeWidth="6" strokeLinecap="round" />
              <line x1="64" y1="48" x2="64" y2="252" stroke="rgba(255,255,255,0.14)" strokeWidth="4" />
              <line x1="256" y1="48" x2="256" y2="252" stroke="rgba(255,255,255,0.14)" strokeWidth="4" />
              {/* Hands fixed on bar */}
              <circle cx="130" cy="48" r="5" fill="#FFFFFF" />
              <circle cx="190" cy="48" r="5" fill="#FFFFFF" />
              {/* Moving body */}
              <g
                style={{
                  animation: playing ? "kf-pullup-body 2.8s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              >
                <line x1="130" y1="54" x2="145" y2="96" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
                <line x1="190" y1="54" x2="175" y2="96" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
                <circle cx="160" cy="72" r="13" fill="#FFFFFF" />
                <line x1="160" y1="88" x2="160" y2="152" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
                <line x1="152" y1="152" x2="148" y2="200" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
                <line x1="168" y1="152" x2="172" y2="200" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
              </g>
            </g>
          )}

          {exerciseId === "ex-pushup" && (
            <g>
              {/* Fixed toes */}
              <circle cx="242" cy="244" r="5" fill="#6CE52B" />
              {/* Body pivoting around toes */}
              <g
                style={{
                  transformOrigin: "242px 244px",
                  animation: playing ? "kf-pushup-body 2.4s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              >
                <line x1="242" y1="244" x2="94" y2="220" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
                <circle cx="78" cy="214" r="12" fill="#FFFFFF" />
              </g>
              {/* Fixed hands on floor */}
              <line x1="104" y1="212" x2="104" y2="250" stroke="#6CE52B" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx="104" cy="251" rx="10" ry="4" fill="#6CE52B" />
            </g>
          )}

          {exerciseId === "ex-ohp" && (
            <g>
              {/* Standing legs */}
              <ellipse cx="146" cy="252" rx="9" ry="4" fill="#6CE52B" />
              <ellipse cx="174" cy="252" rx="9" ry="4" fill="#6CE52B" />
              <line x1="150" y1="172" x2="146" y2="250" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
              <line x1="170" y1="172" x2="174" y2="250" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
              {/* Torso & head */}
              <line x1="160" y1="112" x2="160" y2="172" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" />
              <circle cx="160" cy="92" r="13" fill="#FFFFFF" />
              {/* Overhead barbell travel */}
              <g
                style={{
                  animation: playing ? "kf-ohp-bar 2.8s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
                }}
              >
                <line x1="76" y1="118" x2="244" y2="118" stroke="#6CE52B" strokeWidth="5" strokeLinecap="round" />
                <rect x="82" y="96" width="11" height="44" rx="4" fill="#6CE52B" />
                <rect x="227" y="96" width="11" height="44" rx="4" fill="#6CE52B" />
                <circle cx="122" cy="118" r="4" fill="#FFFFFF" />
                <circle cx="198" cy="118" r="4" fill="#FFFFFF" />
              </g>
            </g>
          )}
        </svg>

        {/* Bottom tempo progress bar */}
        <div className="px-4 pb-3 pt-1">
          <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full w-full bg-[#6CE52B] origin-left rounded-full"
              style={{
                animation: playing ? "kf-cycle-bar 2.8s cubic-bezier(0.45,0,0.55,1) infinite" : "none",
              }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70">
            <span>{pickText(language, dialect, meta.start)}</span>
            <span className="text-[#6CE52B] font-bold">{pickText(language, dialect, meta.peak)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
