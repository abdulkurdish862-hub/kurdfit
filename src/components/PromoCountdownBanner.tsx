import { useEffect, useState } from "react";
import { Check, Copy, Sparkles, Clock } from "lucide-react";
import type { AppLanguage, PromoBannerConfig } from "../types/kurdFit";

interface PromoCountdownBannerProps {
  config: PromoBannerConfig;
  language: AppLanguage;
  onCtaClick?: () => void;
}

function formatRemaining(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PromoCountdownBanner({ config, language, onCtaClick }: PromoCountdownBannerProps) {
  const isKu = language === "ku";
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, Date.parse(config.expiresAtIso) - Date.now())
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const tick = () => {
      setRemainingMs(Math.max(0, Date.parse(config.expiresAtIso) - Date.now()));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [config.expiresAtIso]);

  if (!config.active || remainingMs <= 0) return null;
  const remainingUses = Math.max(0, config.maxUses - config.usedCount);

  const handleCopy = () => {
    try {
      navigator.clipboard?.writeText(config.code);
    } catch {
      // Ignore clipboard failures
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="region"
      aria-label={isKu ? "شریتی داشکاندنی کاتیی" : "Active discount banner"}
      className="relative z-50 w-full bg-gradient-to-r from-[#0B0D0C] via-[#102514] to-[#0B0D0C] text-white border-b border-[#6CE52B]/35 px-3 py-2 text-xs"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5 font-extrabold text-[#6CE52B]">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>
            {config.discountType === "percent"
              ? isKu
                ? `داشکاندنی ${config.discountValue}٪ بۆ هەموو پاکێجەکان`
                : `${config.discountValue}% OFF All Packages`
              : isKu
                ? `داشکاندنی ${config.discountValue.toLocaleString()} دینار بۆ هەموو پاکێجەکان`
                : `${config.discountValue.toLocaleString()} IQD OFF All Packages`}
          </span>
        </span>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#6CE52B]/15 border border-[#6CE52B]/45 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#6CE52B] hover:bg-[#6CE52B]/25 cursor-pointer"
          dir="ltr"
        >
          <span>{config.code}</span>
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        </button>

        <span className="inline-flex items-center gap-1 font-mono font-bold tabular-nums text-white/90" dir="ltr">
          <Clock className="h-3.5 w-3.5 text-[#F5C451]" />
          <span>{formatRemaining(remainingMs)}</span>
        </span>

        <span className="text-[11px] text-white/70 tabular-nums">
          {isKu
            ? `${remainingUses} سوودمەند ماوە · ${config.maxUsesPerUser} جار/کەس`
            : `${remainingUses} left · ${config.maxUsesPerUser}x/user`}
        </span>

        {onCtaClick && (
          <button
            type="button"
            onClick={onCtaClick}
            className="rounded-full bg-[#6CE52B] px-3 py-0.5 text-[11px] font-black text-[#0B0D0C] hover:opacity-90 cursor-pointer"
          >
            {isKu ? "سوود لێ وەربگرە" : "Claim"}
          </button>
        )}
      </div>
    </div>
  );
}
