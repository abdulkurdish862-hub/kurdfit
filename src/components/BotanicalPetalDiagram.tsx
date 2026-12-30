import { useState } from "react";
import { motion } from "framer-motion";
import type { ComputedFoodBreakdown } from "../utils/hybridFoodScanner";
import type { AppLanguage } from "../types/kurdFit";

interface BotanicalPetalDiagramProps {
  items: ComputedFoodBreakdown[];
  language: AppLanguage;
  totalCalories: number;
  selectedId?: string | null;
  onSelect?: (itemId: string) => void;
}

/**
 * Interactive organic radial petal diagram for meal composition.
 * Dynamically places 2–8+ petals around a crisp center calorie medal.
 */
export function BotanicalPetalDiagram({
  items,
  language,
  totalCalories,
  selectedId,
  onSelect,
}: BotanicalPetalDiagramProps) {
  const isKu = language === "ku";
  const [hoverId, setHoverId] = useState<string | null>(null);
  const activeId = hoverId ?? selectedId ?? null;
  const safeItems = items.slice(0, 8);
  const count = Math.max(1, safeItems.length);

  return (
    <div className="relative flex flex-col items-center justify-center rounded-[2rem] bg-[#F5F5F0] p-4 sm:p-5 border border-black/[0.06] text-[#0B0D0C]">
      <svg
        viewBox="-150 -150 300 300"
        className="w-full max-w-[290px] h-auto overflow-visible"
        role="img"
        aria-label={isKu ? "شیکاریی پێکهاتەکانی قاپ" : "Scanned plate ingredient petals"}
      >
        <defs>
          {safeItems.map((it) => (
            <radialGradient key={`g-${it.item_id}`} id={`petal-${it.item_id}`} cx="50%" cy="80%" r="75%">
              <stop offset="0%" stopColor={it.color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={it.color} stopOpacity="0.72" />
            </radialGradient>
          ))}
        </defs>

        {/* Subtle botanical ring guide */}
        <circle cx={0} cy={0} r={116} fill="none" stroke="rgba(11,13,12,0.06)" strokeDasharray="4 6" />

        {safeItems.map((it, idx) => {
          const angleDeg = (idx / count) * 360 - 90;
          const angleRad = (angleDeg * Math.PI) / 180;
          const isSelected = activeId === it.item_id;
          const dimmed = activeId !== null && !isSelected;
          const scale = isSelected ? 1.07 : 1;
          const labelR = 88;
          const lx = Math.cos(angleRad) * labelR;
          const ly = Math.sin(angleRad) * labelR;

          return (
            <g
              key={it.item_id}
              tabIndex={0}
              role="button"
              aria-label={`${isKu ? it.nameKu : it.nameEn} ${it.sharePct}%`}
              onMouseEnter={() => setHoverId(it.item_id)}
              onMouseLeave={() => setHoverId(null)}
              onFocus={() => setHoverId(it.item_id)}
              onBlur={() => setHoverId(null)}
              onClick={() => onSelect?.(it.item_id)}
              className="cursor-pointer outline-none"
              style={{
                opacity: dimmed ? 0.45 : 1,
                transition: "opacity 180ms ease",
              }}
            >
              <g transform={`rotate(${angleDeg + 90}) scale(${scale})`}>
                <motion.path
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 24, delay: idx * 0.05 }}
                  d="M 0 -28 C -36 -54 -44 -116 0 -134 C 44 -116 36 -54 0 -28 Z"
                  fill={`url(#petal-${it.item_id})`}
                  stroke={isSelected ? "#0B0D0C" : "rgba(255,255,255,0.85)"}
                  strokeWidth={isSelected ? 2 : 1.4}
                />
              </g>
              <text
                x={lx}
                y={ly - 4}
                textAnchor="middle"
                className="font-mono text-[12px] font-extrabold fill-[#0B0D0C] tabular-nums pointer-events-none"
              >
                {it.sharePct}%
              </text>
              <text
                x={lx}
                y={ly + 11}
                textAnchor="middle"
                className="text-[8.5px] font-bold fill-[#0B0D0C]/85 pointer-events-none"
              >
                {(() => {
                  const raw = (isKu ? it.nameKu : it.nameEn).trim();
                  if (raw.length <= 10) return raw;
                  const firstWord = raw.split(/\s+/)[0];
                  return firstWord.length >= 3 && firstWord.length <= 12
                    ? firstWord
                    : raw.slice(0, 9);
                })()}
              </text>
            </g>
          );
        })}

        {/* Central dish calorie medal */}
        <circle cx={0} cy={0} r={42} fill="#FFFFFF" stroke="#0B0D0C" strokeOpacity={0.12} strokeWidth={2} />
        <text
          x={0}
          y={-3}
          textAnchor="middle"
          className="font-display-kf text-[20px] font-black fill-[#0B0D0C] tabular-nums"
        >
          {totalCalories}
        </text>
        <text
          x={0}
          y={14}
          textAnchor="middle"
          className="font-mono text-[10px] font-bold fill-[#389E0D]"
        >
          kcal
        </text>
      </svg>
    </div>
  );
}
