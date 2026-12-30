import type { AppLanguage, BrandingConfig } from "../types/kurdFit";

interface KurdistanFlagProps {
  className?: string;
  width?: number;
  height?: number;
}

/** Crisp dignified Kurdistan Flag SVG — always visible in Kurd Fit branding. */
export function KurdistanFlag({ className = "", width = 26, height = 18 }: KurdistanFlagProps) {
  const rays = 21;
  const cx = 30;
  const cy = 20;
  const innerR = 4.6;
  const outerR = 9.2;
  const points: string[] = [];
  for (let i = 0; i < rays * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / rays - Math.PI / 2;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 60 40"
      className={`shrink-0 rounded-[3px] shadow-xs ring-1 ring-black/15 ${className}`}
      role="img"
      aria-label="ئاڵای کوردستان · Kurdistan Flag"
    >
      <rect width="60" height="13.34" y="0" fill="#ED2024" />
      <rect width="60" height="13.34" y="13.33" fill="#FFFFFF" />
      <rect width="60" height="13.34" y="26.66" fill="#278E43" />
      <polygon points={points.join(" ")} fill="#FEBD11" />
    </svg>
  );
}

export const DEFAULT_BRANDING: BrandingConfig = {
  logoTextKu: "کورد فیت",
  logoTextEn: "Kurd Fit",
  logoTextAr: "كورد فيت",
  fontStyle: "display",
};

interface BrandWordmarkProps {
  branding: BrandingConfig;
  language: AppLanguage;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/** Text-only refined brand logo editable by Admin, paired cleanly with Kurdistan Flag. */
export function BrandWordmark({ branding, language, size = "md", className = "" }: BrandWordmarkProps) {
  const text =
    language === "en"
      ? branding.logoTextEn || "Kurd Fit"
      : language === "ar"
        ? branding.logoTextAr || "كورد فيت"
        : branding.logoTextKu || "کورد فیت";

  const fontClass =
    branding.fontStyle === "mono"
      ? "font-mono tracking-wider"
      : branding.fontStyle === "classic"
        ? "font-serif tracking-wide"
        : branding.fontStyle === "editorial"
          ? "font-display-kf tracking-[-0.04em] italic"
          : "font-display-kf tracking-tight";

  const sizeClass =
    size === "lg" ? "text-xl sm:text-2xl" : size === "sm" ? "text-base" : "text-lg";
  const flagW = size === "lg" ? 28 : size === "sm" ? 20 : 24;
  const flagH = size === "lg" ? 19 : size === "sm" ? 14 : 16;

  return (
    <span className={`inline-flex items-center gap-2 shrink-0 whitespace-nowrap ${sizeClass} ${className}`}>
      <KurdistanFlag width={flagW} height={flagH} />
      <span className={`font-black leading-none ${fontClass}`}>{text}</span>
    </span>
  );
}
