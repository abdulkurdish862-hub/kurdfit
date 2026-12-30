import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { DoctorMood } from "../types/kurdFit";

// Exact flat 2D geometry & colors from /public/assets/aistudio/cloudee.avatar_dc413792.json
// Strictly flat 2D vector style (no 3D gradients, no gloss) with 20+ automatic states + headset music mode.
const FLAT_AVATAR_SPEC = {
  bodyColor: "#c9cbcf",
  eyeColor: "#111316",
  primary: { rx: 79.8935546875, ry: 79.8935546875 },
  nodes: [
    { cx: -54.211163573292225, cy: -19.983270576375716, rx: 40.8, ry: 40.8 },
    { cx: -64.06931629506641, cy: 18.35102511266605, rx: 54.320703125, ry: 43.55000295245746 },
    { cx: 61.23234219342984, cy: 18.962019686907013, rx: 48.8955078125, ry: 48.41906902394645 },
    { cx: 41.48876642638391, cy: -37.63883372407813, rx: 47.17446265501134, ry: 47.17259810391595 },
  ],
  eyeShiftY: -0.01338206353668821 * 159.787109375,
};

export const DOCTOR_MOOD_LABELS_KU: Record<DoctorMood, string> = {
  idle: "ئامادەیە",
  happy: "خۆشحاڵ",
  laugh: "پێکەنین",
  proud: "شانازی",
  solo: "تاک",
  listening: "گوێگرتن",
  thinking: "بیرکردنەوە",
  streaming: "ستریمینگ",
  searching: "گەڕان",
  reading: "خوێندنەوە",
  working: "کارکردن",
  coding: "کۆدکردن",
  running: "ڕاکردن",
  computer: "کۆمپیوتەر",
  controlling: "کۆنترۆڵکردن",
  waiting: "چاوەڕوان کردن",
  blocked: "بلۆک کراوە",
  completed: "تەواو کرد",
  failed: "شکستی هێنا",
  sleeping: "خەوتن",
  waking: "بەئاگابوونەوە",
  music: "گوێگرتن لە میوزیک",
  alert: "ئاگاداری",
  workout: "وەرزش",
  keto_ok: "کیتۆی باش",
  keto_warn: "ئاگاداریی کیتۆ",
};

interface CloudeeAvatarProps {
  mood?: DoctorMood;
  size?: number;
  label?: string;
  className?: string;
  interactive?: boolean;
  showMoodBadge?: boolean;
  isAudioPlaying?: boolean;
  onClick?: () => void;
}

export function CloudeeAvatar({
  mood = "idle",
  size = 128,
  label = "دکتۆر AI",
  className = "",
  interactive = true,
  showMoodBadge = false,
  isAudioPlaying = false,
  onClick,
}: CloudeeAvatarProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blinking, setBlinking] = useState(false);

  // If audio is playing globally, Doctor automatically wears headphones and gets happy!
  const effectiveMood: DoctorMood = isAudioPlaying ? "music" : mood;

  useEffect(() => {
    let blinkTimer: number | undefined;
    const schedule = () => {
      const delay = 2600 + Math.random() * 3200;
      blinkTimer = window.setTimeout(() => {
        setBlinking(true);
        window.setTimeout(() => setBlinking(false), 125);
        schedule();
      }, delay);
    };
    schedule();
    return () => {
      if (blinkTimer) window.clearTimeout(blinkTimer);
    };
  }, []);

  useEffect(() => {
    if (!interactive || effectiveMood === "sleeping") return;
    const onMove = (e: PointerEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxShift = 9;
      const ratio = Math.min(1, dist / 260);
      setLook({
        x: (dx / dist) * maxShift * ratio,
        y: (dy / dist) * maxShift * ratio,
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [interactive, effectiveMood]);

  // Eye shape modulation per state (flat 2D geometry only!)
  const ey = FLAT_AVATAR_SPEC.eyeShiftY;
  const isClosed = blinking || effectiveMood === "sleeping";
  const isHappyArc = effectiveMood === "happy" || effectiveMood === "laugh" || effectiveMood === "proud" || effectiveMood === "music" || effectiveMood === "completed" || effectiveMood === "keto_ok";
  const isWinking = effectiveMood === "solo";
  const isFailed = effectiveMood === "failed" || effectiveMood === "blocked";
  const eyeScaleY = isClosed ? 0.14 : effectiveMood === "thinking" || effectiveMood === "reading" ? 0.72 : effectiveMood === "waking" ? 1.25 : 1;

  // Gentle gaze override for reading/searching/computer/coding/thinking
  const autoLook =
    effectiveMood === "searching"
      ? { x: Math.sin(Date.now() / 400) * 6, y: -2 }
      : effectiveMood === "reading" || effectiveMood === "coding" || effectiveMood === "computer"
        ? { x: 0, y: 5 }
        : effectiveMood === "thinking"
          ? { x: 5, y: -5 }
          : effectiveMood === "waiting"
            ? { x: -4, y: -3 }
            : effectiveMood === "sleeping"
              ? { x: 0, y: 2 }
              : look;

  const bodyAnimate =
    effectiveMood === "running" || effectiveMood === "workout"
      ? { x: [-3, 3, -3], y: [0, -7, 0] }
      : effectiveMood === "laugh"
        ? { y: [0, -5, 0, -4, 0], rotate: [-2, 2, -2] }
        : effectiveMood === "music"
          ? { y: [0, -4, 0], rotate: [-3, 3, -3] }
          : effectiveMood === "failed" || effectiveMood === "blocked"
            ? { x: [-2, 2, -2, 0] }
            : effectiveMood === "sleeping"
              ? { scale: [1, 1.03, 1], y: [0, 1, 0] }
              : effectiveMood === "waking"
                ? { scale: [0.95, 1.06, 1], y: [4, -4, 0] }
                : effectiveMood === "proud"
                  ? { scale: [1, 1.05, 1], y: [0, -4, 0] }
                  : effectiveMood === "streaming" || effectiveMood === "controlling"
                    ? { y: [0, -3, 0], scale: [1, 1.02, 1] }
                    : { y: [0, -3, 0] };

  const bodyDuration =
    effectiveMood === "running" || effectiveMood === "workout"
      ? 0.65
      : effectiveMood === "laugh"
        ? 0.55
        : effectiveMood === "music"
          ? 1.1
          : effectiveMood === "sleeping"
            ? 3.8
            : effectiveMood === "waking"
              ? 0.8
              : 3.2;

  const flatAccentBorder =
    effectiveMood === "alert" || effectiveMood === "failed" || effectiveMood === "blocked"
      ? "#ef4444"
      : effectiveMood === "keto_warn"
        ? "#f59e0b"
        : effectiveMood === "music" || effectiveMood === "completed" || effectiveMood === "workout" || effectiveMood === "keto_ok" || effectiveMood === "controlling"
          ? "#6ce52b"
          : effectiveMood === "streaming" || effectiveMood === "searching" || effectiveMood === "coding"
            ? "#22d3ee"
            : null;

  return (
    <div className={`relative inline-flex flex-col items-center gap-1 ${className}`}>
      <motion.div
        ref={wrapRef}
        role={onClick ? "button" : "img"}
        tabIndex={onClick ? 0 : undefined}
        aria-label={label}
        onClick={onClick}
        onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
        animate={bodyAnimate}
        transition={{
          duration: bodyDuration,
          repeat: effectiveMood === "waking" ? 0 : Infinity,
          ease: "easeInOut",
        }}
        className={`relative inline-flex items-center justify-center select-none ${
          onClick ? "cursor-pointer" : ""
        }`}
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="-145 -118 290 230"
          width={size}
          height={size}
          className="overflow-visible"
          aria-hidden="true"
        >
          {/* Accent outline for active state */}
          {flatAccentBorder && (
            <g fill="none" stroke={flatAccentBorder} strokeWidth="5.5" strokeLinejoin="round">
              {FLAT_AVATAR_SPEC.nodes.map((n, idx) => (
                <ellipse key={`b-${idx}`} cx={n.cx} cy={n.cy} rx={n.rx} ry={n.ry} />
              ))}
              <ellipse cx={0} cy={0} rx={FLAT_AVATAR_SPEC.primary.rx} ry={FLAT_AVATAR_SPEC.primary.ry} />
            </g>
          )}

          {/* Strictly flat 2D cloud body (#c9cbcf) */}
          <g fill={FLAT_AVATAR_SPEC.bodyColor}>
            {FLAT_AVATAR_SPEC.nodes.map((n, idx) => (
              <ellipse key={idx} cx={n.cx} cy={n.cy} rx={n.rx} ry={n.ry} />
            ))}
            <ellipse cx={0} cy={0} rx={FLAT_AVATAR_SPEC.primary.rx} ry={FLAT_AVATAR_SPEC.primary.ry} />
          </g>

          {/* Headphones (هێدسێت) when playing music / Quran / Goggins audio! */}
          {effectiveMood === "music" && (
            <g>
              <path
                d="M -92 -10 A 92 92 0 0 1 92 -10"
                fill="none"
                stroke="#111316"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <rect x="-112" y="-22" width="26" height="52" rx="12" fill="#111316" />
              <rect x="86" y="-22" width="26" height="52" rx="12" fill="#111316" />
              <rect x="-105" y="-12" width="12" height="32" rx="6" fill="#6ce52b" />
              <rect x="93" y="-12" width="12" height="32" rx="6" fill="#6ce52b" />
              {/* Musical notes */}
              <text x="86" y="-76" fontSize="22" fontWeight="900" fill="#389E0D">♪</text>
              <text x="-106" y="-68" fontSize="18" fontWeight="900" fill="#389E0D">♫</text>
            </g>
          )}

          {/* Eyes (flat #111316, adaptive expressions for all 20 states!) */}
          <g transform={`translate(${autoLook.x.toFixed(1)} ${autoLook.y.toFixed(1)})`}>
            {isFailed ? (
              <>
                <path d={`M -30 ${ey - 8} L -14 ${ey + 8} M -14 ${ey - 8} L -30 ${ey + 8}`} stroke="#111316" strokeWidth="6" strokeLinecap="round" />
                <path d={`M 14 ${ey - 8} L 30 ${ey + 8} M 30 ${ey - 8} L 14 ${ey + 8}`} stroke="#111316" strokeWidth="6" strokeLinecap="round" />
              </>
            ) : isHappyArc ? (
              <>
                <path d={`M -33 ${ey + 3} Q -22 ${ey - 13} -11 ${ey + 3}`} fill="none" stroke="#111316" strokeWidth="6.5" strokeLinecap="round" />
                <path d={`M 11 ${ey + 3} Q 22 ${ey - 13} 33 ${ey + 3}`} fill="none" stroke="#111316" strokeWidth="6.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse
                  cx={-22}
                  cy={ey}
                  rx={9.5}
                  ry={9.5 * eyeScaleY}
                  fill={FLAT_AVATAR_SPEC.eyeColor}
                  className="transition-all duration-100"
                />
                {isWinking ? (
                  <path d={`M 12 ${ey + 1} Q 22 ${ey - 9} 32 ${ey + 1}`} fill="none" stroke="#111316" strokeWidth="5.5" strokeLinecap="round" />
                ) : (
                  <ellipse
                    cx={22}
                    cy={ey}
                    rx={9.5}
                    ry={9.5 * eyeScaleY}
                    fill={FLAT_AVATAR_SPEC.eyeColor}
                    className="transition-all duration-100"
                  />
                )}
              </>
            )}

            {/* Flat tiny smile cue ONLY on laugh/music/proud/completed/happy */}
            {(effectiveMood === "laugh" || effectiveMood === "music" || effectiveMood === "proud") && (
              <path
                d={`M -16 ${ey + 22} Q 0 ${ey + (effectiveMood === "laugh" ? 42 : 34)} 16 ${ey + 22}`}
                fill={effectiveMood === "laugh" ? "#111316" : "none"}
                stroke="#111316"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            )}
          </g>

          {/* Flat minimal state cues (100% flat 2D vector props) */}
          {effectiveMood === "thinking" && (
            <g fill="#111316">
              <circle cx="72" cy="-76" r="5" />
              <circle cx="88" cy="-90" r="8" />
              <circle cx="108" cy="-102" r="11" fill="#c9cbcf" stroke="#111316" strokeWidth="3" />
            </g>
          )}

          {effectiveMood === "listening" && (
            <g stroke="#22d3ee" strokeWidth="5" fill="none" strokeLinecap="round">
              <path d="M -112 -18 Q -124 0 -112 18" />
              <path d="M 112 -18 Q 124 0 112 18" />
            </g>
          )}

          {effectiveMood === "streaming" && (
            <g fill="#22d3ee">
              <circle cx="-18" cy="48" r="5" />
              <circle cx="0" cy="48" r="5" opacity="0.7" />
              <circle cx="18" cy="48" r="5" opacity="0.4" />
            </g>
          )}

          {effectiveMood === "searching" && (
            <g transform="translate(68 30)">
              <circle cx="0" cy="0" r="18" fill="#ffffff" stroke="#111316" strokeWidth="5" />
              <line x1="13" y1="13" x2="28" y2="28" stroke="#111316" strokeWidth="6" strokeLinecap="round" />
            </g>
          )}

          {(effectiveMood === "coding" || effectiveMood === "computer" || effectiveMood === "working") && (
            <g transform="translate(-44 46)">
              <rect x="0" y="0" width="88" height="44" rx="7" fill="#111316" />
              <rect x="8" y="8" width="72" height="24" rx="3" fill="#22d3ee" opacity="0.22" />
              <line x1="16" y1="16" x2="46" y2="16" stroke="#6ce52b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="16" y1="24" x2="62" y2="24" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
              <rect x="-10" y="44" width="108" height="6" rx="3" fill="#374151" />
            </g>
          )}

          {effectiveMood === "reading" && (
            <g transform="translate(-38 48)">
              <rect x="0" y="0" width="38" height="30" rx="4" fill="#ffffff" stroke="#111316" strokeWidth="4" />
              <rect x="38" y="0" width="38" height="30" rx="4" fill="#f3f4f6" stroke="#111316" strokeWidth="4" />
            </g>
          )}

          {effectiveMood === "controlling" && (
            <g transform="translate(76 -66)">
              <circle cx="0" cy="0" r="16" fill="#6ce52b" stroke="#111316" strokeWidth="3" />
              <path d="M -6 0 L 6 0 M 0 -6 L 0 6" stroke="#111316" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          )}

          {effectiveMood === "waiting" && (
            <g transform="translate(78 -72)">
              <circle cx="0" cy="0" r="15" fill="#ffffff" stroke="#111316" strokeWidth="4" />
              <path d="M 0 -7 L 0 0 L 6 4" fill="none" stroke="#111316" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          )}

          {effectiveMood === "blocked" && (
            <g transform="translate(78 -70)">
              <circle cx="0" cy="0" r="16" fill="#ef4444" stroke="#111316" strokeWidth="3" />
              <line x1="-8" y1="0" x2="8" y2="0" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
            </g>
          )}

          {effectiveMood === "completed" && (
            <g transform="translate(78 -70)">
              <circle cx="0" cy="0" r="17" fill="#6ce52b" stroke="#111316" strokeWidth="3" />
              <path d="M -7 0 L -2 6 L 8 -6" fill="none" stroke="#111316" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}

          {effectiveMood === "proud" && (
            <g transform="translate(0 -92)">
              <path d="M -22 10 L -14 -12 L 0 0 L 14 -12 L 22 10 Z" fill="#f5c451" stroke="#111316" strokeWidth="3.5" strokeLinejoin="round" />
            </g>
          )}

          {effectiveMood === "sleeping" && (
            <g fill="#64748b" fontWeight="900">
              <text x="64" y="-62" fontSize="22">Z</text>
              <text x="86" y="-82" fontSize="16">z</text>
              <text x="102" y="-96" fontSize="12">z</text>
            </g>
          )}

          {effectiveMood === "waking" && (
            <g stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round">
              <line x1="0" y1="-98" x2="0" y2="-112" />
              <line x1="-26" y1="-90" x2="-36" y2="-102" />
              <line x1="26" y1="-90" x2="36" y2="-102" />
            </g>
          )}

          {effectiveMood === "running" && (
            <g stroke="#6ce52b" strokeWidth="4" strokeLinecap="round">
              <line x1="-126" y1="-10" x2="-102" y2="-10" />
              <line x1="-134" y1="8" x2="-106" y2="8" />
              <line x1="-122" y1="26" x2="-98" y2="26" />
            </g>
          )}

          {effectiveMood === "solo" && (
            <g fill="#111316">
              <polygon points="86,-76 90,-64 102,-64 92,-56 96,-44 86,-52 76,-44 80,-56 70,-64 82,-64" fill="#f5c451" />
            </g>
          )}
        </svg>
      </motion.div>

      <AnimatePresence mode="wait">
        {showMoodBadge && (
          <motion.span
            key={effectiveMood}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="rounded-full bg-black/8 px-2.5 py-0.5 text-[10px] font-bold text-[#0B0D0C]/75"
          >
            {DOCTOR_MOOD_LABELS_KU[effectiveMood]}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
