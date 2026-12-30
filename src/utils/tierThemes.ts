import type { TierMode } from "../types/kurdFit";

export interface TierThemeSpec {
  id: TierMode;
  labelKu: string;
  labelEn: string;
  taglineKu: string;
  taglineEn: string;
  pageBg: string;
  headerBg: string;
  sidebarBg: string;
  cardClass: string;
  cardRadius: string;
  accentHex: string;
  accentSecondaryHex: string;
  textPrimary: string;
  textMuted: string;
  activeNavClass: string;
  inactiveNavClass: string;
  heroCardClass: string;
  buttonPrimaryClass: string;
  badgeClass: string;
  borderSubtle: string;
  isDark: boolean;
  frostTint: string;
  snowballColor: string;
}

export const TIER_THEMES: Record<TierMode, TierThemeSpec> = {
  standard: {
    id: "standard",
    labelKu: "ستاندارد",
    labelEn: "STANDARD",
    taglineKu: "دیزاینی پاک و سپی + لیمۆیی Liquid Glass",
    taglineEn: "Crisp white utility grid & lime Liquid Glass",
    pageBg: "bg-[#F4F6F4] text-[#0B0D0C]",
    headerBg: "bg-white/85 border-black/[0.07] text-[#0B0D0C]",
    sidebarBg: "bg-white border-black/[0.07] text-[#0B0D0C]",
    cardClass: "bg-white border border-black/[0.08] shadow-[0_14px_38px_-22px_rgba(11,13,12,0.16)]",
    cardRadius: "rounded-[1.75rem]",
    accentHex: "#6CE52B",
    accentSecondaryHex: "#389E0D",
    textPrimary: "text-[#0B0D0C]",
    textMuted: "text-[#0B0D0C]/60",
    activeNavClass: "bg-[#0B0D0C] text-[#6CE52B] shadow-md",
    inactiveNavClass: "text-[#0B0D0C]/70 hover:bg-[#F4F6F4] hover:text-[#0B0D0C]",
    heroCardClass: "liquid-glass-dark text-white border border-white/10",
    buttonPrimaryClass: "liquid-glass-lime text-[#0B0D0C]",
    badgeClass: "bg-[#6CE52B]/20 text-[#2E7D0B] border border-[#6CE52B]/40",
    borderSubtle: "border-black/[0.08]",
    isDark: false,
    frostTint: "rgba(225, 245, 255, 0.78)",
    snowballColor: "#FFFFFF",
  },
  pro: {
    id: "pro",
    labelKu: "پڕۆ سایبەر",
    labelEn: "PRO",
    taglineKu: "سایبەر گڵاسی قووڵ + سیان و ئیمێراڵد",
    taglineEn: "Deep cyber-glass with holographic cyan & emerald",
    pageBg: "bg-[#070D18] text-[#E6F7FF] kf-tier-pro-bg",
    headerBg: "bg-[#091426]/85 border-cyan-400/20 text-[#E6F7FF]",
    sidebarBg: "bg-[#0B1729]/95 border-cyan-400/15 text-[#E6F7FF]",
    cardClass:
      "bg-[#0E1C2E]/88 backdrop-blur-xl border border-cyan-400/20 shadow-[0_20px_50px_-24px_rgba(34,211,238,0.32)] text-[#E6F7FF]",
    cardRadius: "rounded-2xl",
    accentHex: "#22D3EE",
    accentSecondaryHex: "#10B981",
    textPrimary: "text-[#E6F7FF]",
    textMuted: "text-[#94C9E0]/75",
    activeNavClass:
      "bg-gradient-to-l from-cyan-400/25 to-emerald-400/20 text-cyan-300 border border-cyan-400/40 shadow-[0_0_22px_-6px_rgba(34,211,238,0.65)]",
    inactiveNavClass: "text-[#94C9E0]/70 hover:bg-cyan-400/10 hover:text-white",
    heroCardClass:
      "bg-gradient-to-br from-[#0B2038] via-[#0E1C2E] to-[#081523] text-white border border-cyan-400/35 shadow-[0_0_50px_-14px_rgba(34,211,238,0.45)]",
    buttonPrimaryClass:
      "bg-gradient-to-r from-[#22D3EE] to-[#10B981] text-[#051019] shadow-[0_14px_30px_-10px_rgba(34,211,238,0.6)]",
    badgeClass: "bg-cyan-400/15 text-cyan-300 border border-cyan-400/35",
    borderSubtle: "border-cyan-400/20",
    isDark: true,
    frostTint: "rgba(186, 238, 255, 0.34)",
    snowballColor: "#CFFAFE",
  },
  vip: {
    id: "vip",
    labelKu: "شاهانەی VIP",
    labelEn: "VIP",
    taglineKu: "ئۆبسیدییانی شاهانە + زێڕی ئیمپڕاتۆری",
    taglineEn: "Royal obsidian-espresso with imperial gold filigree",
    pageBg: "bg-[#0E0812] text-[#FDF6E3] kf-tier-vip-bg",
    headerBg: "bg-[#150C18]/88 border-[#F5C451]/25 text-[#FDF6E3]",
    sidebarBg: "bg-[#130A15]/95 border-[#F5C451]/20 text-[#FDF6E3]",
    cardClass:
      "bg-gradient-to-br from-[#1C1018]/92 to-[#24120C]/88 backdrop-blur-xl border border-[#F5C451]/35 ring-1 ring-inset ring-[#FFD773]/15 shadow-[0_24px_60px_-24px_rgba(245,196,81,0.38)] text-[#FDF6E3]",
    cardRadius: "rounded-[2.25rem]",
    accentHex: "#F5C451",
    accentSecondaryHex: "#FFD773",
    textPrimary: "text-[#FDF6E3]",
    textMuted: "text-[#E8D2A0]/70",
    activeNavClass:
      "bg-gradient-to-l from-[#F5C451] to-[#D99B26] text-[#1A0E04] font-extrabold shadow-[0_0_26px_-6px_rgba(245,196,81,0.75)]",
    inactiveNavClass: "text-[#E8D2A0]/70 hover:bg-[#F5C451]/10 hover:text-[#FFD773]",
    heroCardClass:
      "bg-gradient-to-br from-[#2A170D] via-[#1B0F1A] to-[#0E0812] text-[#FDF6E3] border border-[#F5C451]/45 ring-1 ring-inset ring-[#FFD773]/25 kf-vip-shimmer shadow-[0_0_65px_-16px_rgba(245,196,81,0.45)]",
    buttonPrimaryClass:
      "bg-gradient-to-r from-[#F5C451] via-[#FFD773] to-[#D99B26] text-[#1A0E04] shadow-[0_14px_34px_-10px_rgba(245,196,81,0.65)]",
    badgeClass: "bg-[#F5C451]/15 text-[#FFD773] border border-[#F5C451]/40",
    borderSubtle: "border-[#F5C451]/25",
    isDark: true,
    frostTint: "rgba(255, 241, 200, 0.25)",
    snowballColor: "#FEF3C7",
  },
};
