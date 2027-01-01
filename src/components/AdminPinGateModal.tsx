import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Lock, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { apiFetch, setAdminStepupToken } from "../utils/apiClient";
import type { AppLanguage } from "../types/kurdFit";

interface AdminPinGateModalProps {
  open: boolean;
  language: AppLanguage;
  userEmail?: string;
  onUnlocked: () => void;
  onCancel: () => void;
}

export function AdminPinGateModal({
  open,
  language,
  userEmail,
  onUnlocked,
  onCancel,
}: AdminPinGateModalProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);
  const [lockedSec, setLockedSec] = useState(0);

  useEffect(() => {
    if (!open) {
      setPin("");
      setErrorMsg("");
      return;
    }
    let active = true;
    apiFetch("/api/security/admin-pin/status", {
      method: "GET",
      language,
      maxRetries: 0,
      dedupe: false,
    })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.unlocked) {
          onUnlocked();
          return;
        }
        if (d.locked && typeof d.lockedRemainingMs === "number") {
          setLockedSec(Math.ceil(d.lockedRemainingMs / 1000));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, language, onUnlocked]);

  useEffect(() => {
    if (lockedSec <= 0) return;
    const t = window.setInterval(() => {
      setLockedSec((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [lockedSec]);

  const visualSlots = Array.from(pin.trim()).slice(0, 4);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!cleaned || submitting || lockedSec > 0) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await apiFetch("/api/security/admin-pin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        maxRetries: 0,
        dedupe: false,
        body: JSON.stringify({
          pin: cleaned,
          email: userEmail || "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.unlocked) {
        if (typeof data.stepupToken === "string") {
          setAdminStepupToken(data.stepupToken);
        }
        setPin("");
        setAttemptsRemaining(null);
        setLockedSec(0);
        onUnlocked();
        return;
      }

      if (res.status === 429 || data.locked) {
        const rem = typeof data.lockedRemainingMs === "number" ? Math.ceil(data.lockedRemainingMs / 1000) : 300;
        setLockedSec(rem);
        setErrorMsg(
          isAr
            ? `تم قفل الدخول مؤقتاً. انتظر ${rem} ثانية.`
            : isKu
              ? `دەرگای ئادمین بەهۆی هەوڵی هەڵە بۆ ماوەی ${rem} چرکە قوفڵ کرا.`
              : `Admin gate temporarily locked. Wait ${rem}s.`
        );
      } else {
        const left = typeof data.attemptsRemaining === "number" ? data.attemptsRemaining : null;
        setAttemptsRemaining(left);
        setErrorMsg(
          isAr
            ? `رمز الدخول غير صحيح.${left !== null ? ` المتبقي: ${left}` : ""}`
            : isKu
              ? `کۆدی چوونە ژوورەوە هەڵەیە.${left !== null ? ` هەوڵی ماوە: ${left}` : ""}`
              : `Incorrect step-up PIN.${left !== null ? ` Remaining: ${left}` : ""}`
        );
      }
      setPin("");
    } catch {
      setErrorMsg(
        isAr
          ? "تعذر التحقق من الخادم الآن."
          : isKu
            ? "پەیوەندی بە سێرڤەرەوە نەکرا بۆ پشتڕاستکردنەوەی کۆد."
            : "Could not reach server to verify PIN."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 backdrop-blur-xl p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-pin-title"
            className="relative w-full max-w-md rounded-[2rem] bg-[#070707] border border-white/15 p-7 text-white shadow-[0_30px_90px_rgba(0,0,0,0.85)] space-y-6"
          >
            <button
              type="button"
              onClick={onCancel}
              aria-label={isKu ? "داخستن" : "Cancel"}
              className="absolute top-5 end-5 rounded-full bg-white/10 p-2 text-white/70 hover:text-white hover:bg-white/20 transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5C451]/15 border border-[#F5C451]/35 text-[#F5C451]">
                <Lock className="h-7 w-7" />
              </div>
              <div>
                <p className="font-mono text-[10px] font-bold tracking-widest uppercase text-[#F5C451]">
                  ADMIN STEP-UP GATE
                </p>
                <h2 id="admin-pin-title" className="mt-1 font-display-kf text-2xl font-black">
                  {isAr
                    ? "قفل الأمان الإضافي للإدارة"
                    : isKu
                      ? "پاسۆردی دووەم بۆ پانێڵی ئادمین"
                      : "Admin Step-Up Verification"}
                </h2>
                <p className="mt-1.5 text-xs text-white/60 leading-relaxed">
                  {isAr
                    ? "أدخل رمز الأمان (4 خانات أو رمز تعبيري) لفتح لوحة الإدارة ومركز الأمان."
                    : isKu
                      ? "بۆ کردنەوەی پانێڵی ئادمین و سەنتەری سیکیوریتی، کۆدی ٤ خانەیی یان ئیمۆجیی تایبەت بنووسە."
                      : "Enter your server-verified step-up PIN (text or emoji) to unlock Admin & Security controls."}
                </p>
                {userEmail && (
                  <p className="mt-2 font-mono text-[11px] text-white/45" dir="ltr">
                    {userEmail}
                  </p>
                )}
              </div>
            </div>

            {/* 4-Slot visual indicator */}
            <div className="flex items-center justify-center gap-3" dir="ltr">
              {[0, 1, 2, 3].map((slotIdx) => {
                const ch = visualSlots[slotIdx];
                return (
                  <div
                    key={slotIdx}
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl border text-2xl font-black transition ${
                      ch
                        ? "border-[#F5C451] bg-[#F5C451]/15 text-white shadow-[0_0_20px_rgba(245,196,81,0.2)]"
                        : "border-white/15 bg-white/5 text-white/25"
                    }`}
                  >
                    {ch ? (showPin ? ch : "•") : "—"}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <input
                  type={showPin ? "text" : "password"}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  disabled={submitting || lockedSec > 0}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={
                    isAr
                      ? "أدخل الرمز هنا..."
                      : isKu
                        ? "کۆدی ئادمین لێرە بنووسە..."
                        : "Enter PIN or emoji..."
                  }
                  className="w-full rounded-2xl bg-white/8 border border-white/15 px-4 py-3.5 pe-12 text-center text-base font-bold text-white placeholder:text-white/35 focus:border-[#F5C451] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? "Hide PIN" : "Show PIN"}
                  className="absolute top-1/2 -translate-y-1/2 end-3 rounded-lg p-1.5 text-white/55 hover:text-white cursor-pointer"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-500/15 border border-rose-500/35 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {lockedSec > 0 && (
                <p className="text-center font-mono text-xs font-bold text-amber-300 tabular-nums">
                  {isKu ? `کاتی قوفڵی ماوە: ${lockedSec}s` : `Locked for ${lockedSec}s`}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onCancel}
                  className="rounded-2xl bg-white/10 py-3 text-xs font-bold text-white/85 hover:bg-white/15 transition cursor-pointer"
                >
                  {isAr ? "إلغاء" : isKu ? "پاشگەزبوونەوە" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={!pin.trim() || submitting || lockedSec > 0}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#F5C451] py-3 text-xs font-black text-[#1A0E04] hover:brightness-110 transition disabled:opacity-45 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {submitting
                      ? isKu
                        ? "پشکنین..."
                        : "Verifying..."
                      : isAr
                        ? "فتح اللوحة"
                        : isKu
                          ? "کردنەوەی ئادمین"
                          : "Unlock Admin"}
                  </span>
                </button>
              </div>

              {attemptsRemaining !== null && attemptsRemaining > 0 && (
                <p className="text-center text-[11px] text-white/45 tabular-nums">
                  {isKu
                    ? `پاش ${attemptsRemaining} هەوڵی هەڵەی تر بۆ ٥ خولەک قوفڵ دەبێت.`
                    : `Locks for 5 min after ${attemptsRemaining} more failed attempt(s).`}
                </p>
              )}
            </form>

            <p className="text-center text-[10px] text-white/40 leading-relaxed">
              {isKu
                ? "پشکنین بە هاشی scrypt لەسەر سێرڤەر دەکرێت (کوکیی HttpOnly + Secure + SameSite=None)."
                : isAr
                  ? "يتم التحقق عبر scrypt على الخادم (كوكيز HttpOnly + Secure + SameSite=None)."
                  : "Verified server-side with scrypt + timing-safe compare (HttpOnly; Secure; SameSite=None)."}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
