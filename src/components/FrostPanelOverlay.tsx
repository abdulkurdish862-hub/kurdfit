import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";

interface FrostPanelOverlayProps {
  /** Kept for API compatibility; ALL snowball-fighting creatures have been completely removed. */
  creatures?: boolean;
  /** Whether the user can drag/wipe subtle frost off this panel */
  wipeable?: boolean;
  frostColor?: string;
  snowballColor?: string;
  wipeHint?: string;
}

/**
 * Clean glass/frost accent layer — ZERO snowball-fighting creatures, ZERO tractors, ZERO clutter.
 */
export function FrostPanelOverlay({
  wipeable = false,
  frostColor = "rgba(235, 248, 255, 0.45)",
  wipeHint,
}: FrostPanelOverlayProps) {
  const [frostOpacity, setFrostOpacity] = useState(wipeable ? 0.52 : 0);
  const isWipingRef = useRef(false);

  useEffect(() => {
    if (!wipeable) return;
    const id = window.setInterval(() => {
      setFrostOpacity((prev) => (prev < 0.52 ? Math.min(0.52, prev + 0.02) : prev));
    }, 2200);
    return () => window.clearInterval(id);
  }, [wipeable]);

  const handleWipeMove = () => {
    if (!wipeable || !isWipingRef.current) return;
    setFrostOpacity((prev) => Math.max(0, prev - 0.14));
  };

  return (
    <>
      {/* Subtle top glass snow shimmer only (NO creatures, NO projectiles) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6"
        style={{
          background: `linear-gradient(180deg, ${frostColor} 0%, rgba(255,255,255,0) 100%)`,
        }}
      />

      {wipeable && frostOpacity > 0.06 && (
        <div
          role="button"
          tabIndex={0}
          aria-label={wipeHint || "Swipe to wipe frost"}
          onPointerDown={() => {
            isWipingRef.current = true;
            setFrostOpacity((prev) => Math.max(0, prev - 0.2));
          }}
          onPointerMove={handleWipeMove}
          onPointerUp={() => {
            isWipingRef.current = false;
          }}
          onPointerLeave={() => {
            isWipingRef.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setFrostOpacity(0);
          }}
          className="absolute inset-x-0 bottom-0 h-14 z-20 flex items-end justify-center pb-1.5 cursor-grab active:cursor-grabbing transition-opacity duration-200 select-none"
          style={{
            opacity: frostOpacity,
            background:
              "linear-gradient(0deg, rgba(224,242,254,0.82) 0%, rgba(224,242,254,0.28) 60%, rgba(255,255,255,0) 100%)",
            backdropFilter: `blur(${Math.round(frostOpacity * 5)}px)`,
          }}
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-sky-900 shadow-sm">
            <Sparkles className="h-2.5 w-2.5" />
            {wipeHint || "Wipe"}
          </span>
        </div>
      )}
    </>
  );
}
