import type { AppLanguage } from "../types/kurdFit";

interface MacroDonutChartProps {
  proteinG: number;
  fatG: number;
  netCarbsG: number;
  language: AppLanguage;
  dark?: boolean;
  centerCalories?: number;
}

export function MacroDonutChart({
  proteinG,
  fatG,
  netCarbsG,
  language,
  dark = false,
  centerCalories,
}: MacroDonutChartProps) {
  const isKu = language === "ku";
  const pCal = Math.max(0, proteinG * 4);
  const fCal = Math.max(0, fatG * 9);
  const cCal = Math.max(0, netCarbsG * 4);
  const rawTotal = pCal + fCal + cCal;
  const isEmpty = rawTotal <= 0;
  const total = Math.max(1, rawTotal);

  const pPct = isEmpty ? 0 : Math.round((pCal / total) * 100);
  const fPct = isEmpty ? 0 : Math.round((fCal / total) * 100);
  const cPct = isEmpty ? 0 : Math.max(0, 100 - pPct - fPct);

  const r = 40;
  const circ = 2 * Math.PI * r;
  const seg = (pct: number) => (pct / 100) * circ;

  const pLen = seg(pPct);
  const fLen = seg(fPct);
  const cLen = seg(cPct);

  const segments = [
    { key: "fat", labelKu: "چەوری", labelEn: "Fat", pct: fPct, grams: fatG, color: "#6CE52B", len: fLen, offset: 0 },
    { key: "protein", labelKu: "پڕۆتین", labelEn: "Protein", pct: pPct, grams: proteinG, color: "#22D3EE", len: pLen, offset: -fLen },
    { key: "carbs", labelKu: "کارب", labelEn: "Net Carb", pct: cPct, grams: netCarbsG, color: "#F59E0B", len: cLen, offset: -(fLen + pLen) },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90" aria-hidden="true">
          <circle
            cx={50}
            cy={50}
            r={r}
            fill="none"
            stroke={dark ? "rgba(255,255,255,0.1)" : "#E5E7EB"}
            strokeWidth={11}
          />
          {!isEmpty &&
            segments.map((s) => (
              <circle
                key={s.key}
                cx={50}
                cy={50}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={11}
                strokeDasharray={`${Math.max(0, s.len - 2)} ${circ}`}
                strokeDashoffset={s.offset}
                strokeLinecap="butt"
                className="transition-all duration-500"
              />
            ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
          <span className={`font-display-kf text-lg font-black ${dark ? "text-white" : "text-[#0B0D0C]"}`}>
            {Math.round(centerCalories ?? rawTotal)}
          </span>
          <span className={`text-[10px] font-bold ${dark ? "text-white/55" : "text-[#0B0D0C]/55"}`}>
            kcal
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2 min-w-[130px] tabular-nums">
        {segments.map((s) => (
          <div key={s.key} className="flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 font-bold">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              <span className={dark ? "text-white/85" : "text-[#0B0D0C]"}>
                {isKu ? s.labelKu : s.labelEn}
              </span>
            </span>
            <bdi dir="ltr" className={dark ? "text-white/70 font-semibold" : "text-[#0B0D0C]/65 font-semibold"}>
              {s.grams}g · {s.pct}%
            </bdi>
          </div>
        ))}
      </div>
    </div>
  );
}
