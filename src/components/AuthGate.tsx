import { useState, useRef, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, Globe, Loader2, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { CloudeeAvatar } from "./CloudeeAvatar";
import { BrandWordmark, DEFAULT_BRANDING } from "./KurdistanFlag";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import {
  isAdminEmail,
  validateAuthEmail,
  validateAuthName,
  validateAuthPassword,
  computePasswordStrength,
} from "../utils/authSecurity";
import type { AppLanguage, AuthUser, BrandingConfig } from "../types/kurdFit";

interface AuthGateProps {
  language: AppLanguage;
  branding?: BrandingConfig;
  onToggleLanguage: () => void;
  onOpenAccessibility: () => void;
  onAuthenticate: (user: AuthUser, isNewAccount: boolean) => void;
  onBackToLanding?: () => void;
}

const GOAL_CHIPS = [
  { id: "keto", ku: "کیتۆ", en: "Keto" },
  { id: "muscle", ku: "زیادکردنی ماسولکە", en: "Muscle Gain" },
  { id: "fatloss", ku: "دابەزاندنی چەوری", en: "Fat Loss" },
];

export function AuthGate({
  language,
  branding = DEFAULT_BRANDING,
  onToggleLanguage,
  onOpenAccessibility,
  onAuthenticate,
  onBackToLanding,
}: AuthGateProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const cardRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(["keto"]);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const nameErr = touched.name ? validateAuthName(name, language) : "";
  const emailErr = touched.email ? validateAuthEmail(email, language) : "";
  const pwErr = touched.password ? validateAuthPassword(password, mode, language) : "";
  const pwStrength = computePasswordStrength(password);

  const cloudeeMood = busy
    ? "thinking"
    : nameErr || emailErr || pwErr
      ? "alert"
      : password.length >= 8 && !emailErr && email
        ? "happy"
        : "idle";

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (cardRef.current) {
      const r = cardRef.current.getBoundingClientRect();
      cardRef.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
      cardRef.current.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
    if (ctaRef.current) {
      const r = ctaRef.current.getBoundingClientRect();
      ctaRef.current.style.setProperty("--bx", `${e.clientX - r.left}px`);
      ctaRef.current.style.setProperty("--by", `${e.clientY - r.top}px`);
    }
  };

  const toggleGoal = (id: string) => {
    setSelectedGoals((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((g) => g !== id) : prev) : [...prev, id]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTouched({ name: true, email: true, password: true });
    const badName = mode === "signup" && validateAuthName(name, language);
    const badEmail = validateAuthEmail(email, language);
    const badPw = validateAuthPassword(password, mode, language);
    if (badName || badEmail || badPw) {
      setNote(
        isKu ? "تکایە هەڵەکان چاک بکەرەوە پێش چوونە ژوورەوە." : "Please fix the highlighted fields."
      );
      return;
    }

    setBusy(true);
    setNote("");
    // Note: ProvisionFirebase enables Google Sign-In by default.
    // Give clear guidance without creating a fake Firebase session.
    window.setTimeout(() => {
      setBusy(false);
      setNote(
        isKu
          ? "چوونە ژوورەوەی ڕاستەوخۆی Firebase لە ڕێگەی دوگمەی «گوگڵ» چالاکە. بۆ چالاککردنی ئیمەیڵ و وشەی نهێنی دەتوانیت لە Firebase Console (Authentication → Sign-in method) چالاکی بکەیت."
          : "Live Firebase Auth is active via Google Sign-In below. To enable Email/Password login, turn it on in Firebase Console → Authentication → Sign-in method."
      );
    }, 250);
  };

  const handleSocialLogin = async (provider: "google" | "apple" | "passkey") => {
    if (busy) return;
    if (provider !== "google") {
      setNote(
        isKu
          ? "ئەم ڕێگایە پێویستی بە چالاککردن لە Firebase Console هەیە؛ ئێستا دەتوانیت بە «گوگڵ» یان وەک «میوان» بچیتە ژوورەوە."
          : "This provider requires enabling in Firebase Console. Use Google Sign-In for live cloud sync or Preview as Guest."
      );
      return;
    }

    setBusy(true);
    setNote(isKu ? "پەیوەندیکردن بە Google و Firebase..." : "Connecting with Google & Firebase...");
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      const cleanEmail = (fbUser.email || "").trim().toLowerCase();
      const user: AuthUser = {
        id: fbUser.uid,
        name: fbUser.displayName || cleanEmail.split("@")[0] || (isKu ? "ئارام" : "Athlete"),
        email: cleanEmail,
        role: isAdminEmail(cleanEmail) && fbUser.emailVerified ? "admin" : "user",
        provider: "google",
        goals: selectedGoals,
        rememberMe,
        createdAt: fbUser.metadata.creationTime || new Date().toISOString(),
      };
      const isNew = Boolean(
        fbUser.metadata.creationTime &&
          fbUser.metadata.lastSignInTime &&
          fbUser.metadata.creationTime === fbUser.metadata.lastSignInTime
      );
      setBusy(false);
      setNote("");
      onAuthenticate(user, isNew || mode === "signup");
    } catch (err) {
      setBusy(false);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("popup-closed-by-user")) {
        setNote(isKu ? "پەنجەرەی Google داخرا پێش تەواوبوون." : "Google sign-in popup was closed.");
      } else if (msg.includes("unauthorized-domain")) {
        setNote(
          isKu
            ? "ئەم دۆمەینە لە Firebase Auth ڕێگەپێنەدراوە؛ دۆمەینی ئەپەکە زیاد بکە لە Firebase Console."
            : "This domain is not yet allowlisted in Firebase Auth Console."
        );
      } else {
        setNote(
          isKu
            ? "نەتوانرا بە Google بچیتە ژوورەوە؛ تکایە دووبارە هەوڵبدەرەوە یان وەک میوان بەردەوام بە."
            : "Google Sign-In failed. Please try again or continue as Guest."
        );
      }
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative min-h-screen overflow-hidden bg-[#f6fbf8] text-[#063b2b] flex flex-col items-center justify-center px-4 py-10 sm:px-6"
    >
      {/* Floating Emerald/Lime Organic Liquid Blobs */}
      <div
        aria-hidden="true"
        className="kf-auth-blob pointer-events-none fixed -top-[20vmax] -right-[10vmax] h-[55vmax] w-[55vmax] rounded-full bg-[#6ee7b7] opacity-55 blur-[70px]"
      />
      <div
        aria-hidden="true"
        className="kf-auth-blob pointer-events-none fixed -bottom-[25vmax] -left-[10vmax] h-[55vmax] w-[55vmax] rounded-full bg-[#d9f99d] opacity-55 blur-[70px]"
        style={{ animationDelay: "-8s" }}
      />
      <div
        aria-hidden="true"
        className="kf-auth-blob pointer-events-none fixed top-[30%] left-[30%] h-[35vmax] w-[35vmax] rounded-full bg-[#b7d3c0] opacity-50 blur-[70px]"
        style={{ animationDelay: "-15s" }}
      />

      {/* Top minimal utility bar */}
      <div className="relative z-20 mb-6 flex w-full max-w-[1040px] items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 rounded-full bg-white/85 backdrop-blur-xl border border-white px-4 py-2 shadow-[0_12px_30px_-14px_rgba(5,150,105,0.35)] hover:bg-white cursor-pointer"
          >
            <BrandWordmark branding={branding} language={language} size="sm" />
          </button>
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-xl border border-white px-3.5 py-2 text-xs font-bold text-[#063b2b] shadow-sm hover:bg-white cursor-pointer"
            >
              <span>
                {isKu
                  ? "← گەڕانەوە بۆ پەڕەی سەرەکی"
                  : isAr
                    ? "← العودة للرئيسية"
                    : "← Back to Home"}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAccessibility}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-xl border border-white px-3.5 py-2 text-xs font-bold text-[#063b2b] shadow-sm hover:bg-white cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-[#059669]" />
            <span>{isKu ? "قەبارەی نووسین" : "Text Size"}</span>
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-xl border border-white px-3.5 py-2 text-xs font-bold text-[#063b2b] shadow-sm hover:bg-white cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-[#059669]" />
            <span>{isKu ? "EN" : "کوردی"}</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage */}
      <main className="relative z-10 grid w-full max-w-[1040px] grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_minmax(0,440px)] lg:gap-14">
        {/* Brand & Cloudee Hero */}
        <section className="space-y-6 text-center lg:text-start">
          <div className="flex flex-col items-center lg:items-start gap-4">
            <CloudeeAvatar
              mood={cloudeeMood}
              size={140}
              label={isKu ? "دکتۆر — یارمەتیدەری کورد فیت" : "Doctor — Kurd Fit AI"}
            />
            <h1 className="font-display-kf text-[clamp(2rem,4.3vw,3.3rem)] font-black leading-[1.35] text-[#063b2b]">
              {isKu ? (
                <>
                  خۆراکت بزانە،
                  <br />
                  هێزت ببینە
                </>
              ) : (
                <>
                  Know your fuel,
                  <br />
                  build your strength
                </>
              )}
            </h1>
            <p className="max-w-[42ch] text-sm sm:text-base leading-relaxed text-[#4d6f62]">
              {isKu
                ? "ژەمەکانت تۆمار بکە، ماکرۆکانت بپێوە و ڕاهێنانەکانت لە یەک شوێندا بەدواداچوون بۆ بکە."
                : "Log your meals, dial in your macros, and track every gym rep with Doctor inside one Liquid Glass workspace."}
            </p>
          </div>

          {/* Macro Ring Preview */}
          <div className="hidden lg:flex items-center gap-6">
            <div
              role="img"
              aria-label={isKu ? "نموونەی ماکرۆ: چەوری ٧٠٪، پرۆتین ٢٥٪، کاربۆهیدرات ٥٪" : "Macro split: 70% fat, 25% protein, 5% carbs"}
              className="flex h-[180px] w-[180px] items-center justify-center rounded-full shadow-[0_24px_50px_-18px_rgba(5,150,105,0.5)]"
              style={{
                background: "conic-gradient(#059669 0 70%, #84cc16 0 95%, #bbf7d0 0)",
              }}
            >
              <div className="flex h-[138px] w-[138px] flex-col items-center justify-center rounded-full bg-white/85 backdrop-blur-xl text-center text-xs font-semibold text-[#063b2b]">
                <b className="font-display-kf text-3xl font-black text-[#059669]">
                  {isKu ? "٧٠٪" : "70%"}
                </b>
                <span>{isKu ? "چەوری" : "Fat"}</span>
                <span className="text-[11px] text-[#4d6f62]">
                  {isKu ? "٢٥٪ پرۆتین • ٥٪ کارب" : "25% P • 5% C"}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {(isKu
                ? ["چاودێری ماکرۆکان", "دۆخی کیتۆسیس", "تۆماری ڕاهێنان"]
                : ["Live Macro Tracking", "Deep Ketosis Guard", "AI Rep Counter"]
              ).map((pill, i) => (
                <motion.span
                  key={pill}
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 4.5, repeat: Infinity, delay: i * 0.7 }}
                  className="inline-flex items-center gap-2 rounded-full bg-white/75 backdrop-blur-xl border border-white px-4 py-2 text-xs font-bold text-[#063b2b] shadow-[0_14px_30px_-16px_rgba(5,150,105,0.35)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#059669]" />
                  {pill}
                </motion.span>
              ))}
            </div>
          </div>
        </section>

        {/* Liquid Glass Auth Card */}
        <motion.div
          ref={cardRef}
          initial={{ opacity: 0, y: 22, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1.2, 0.36, 1] }}
          className="relative rounded-[32px] p-6 sm:p-7 border border-white shadow-[inset_0_1px_0_#fff,inset_0_-12px_30px_rgba(16,185,129,0.08),0_24px_60px_-20px_rgba(5,150,105,0.28)]"
          style={{
            background: "linear-gradient(150deg, rgba(255,255,255,0.82), rgba(236,253,245,0.62))",
            backdropFilter: "blur(24px) saturate(180%)",
          }}
        >
          {/* Pointer-tracking radiant border */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[1px] rounded-[32px] opacity-80"
            style={{
              padding: "2px",
              background: "radial-gradient(240px at var(--mx, 80%) var(--my, 0%), #10b981, transparent 70%)",
              WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
              WebkitMaskComposite: "xor",
              maskComposite: "exclude",
            }}
          />

          {/* Sliding Tabs */}
          <div className="relative mb-5 grid grid-cols-2 rounded-full bg-[#059669]/10 p-1.5">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] rounded-full bg-white shadow-md transition-transform duration-500"
              style={{
                insetInlineStart: "6px",
                transform:
                  mode === "signup"
                    ? isKu
                      ? "translateX(-100%)"
                      : "translateX(100%)"
                    : "translateX(0)",
              }}
            />
            <button
              type="button"
              aria-pressed={mode === "login"}
              onClick={() => {
                setMode("login");
                setNote("");
              }}
              className={`relative z-10 py-2.5 text-sm font-bold cursor-pointer ${
                mode === "login" ? "text-[#063b2b]" : "text-[#4d6f62]"
              }`}
            >
              {isKu ? "چوونە ژوورەوە" : "Sign In"}
            </button>
            <button
              type="button"
              aria-pressed={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setNote("");
              }}
              className={`relative z-10 py-2.5 text-sm font-bold cursor-pointer ${
                mode === "signup" ? "text-[#063b2b]" : "text-[#4d6f62]"
              }`}
            >
              {isKu ? "دروستکردنی هەژمار" : "Create Account"}
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-bold text-[#063b2b] mb-1">
                  {isKu ? "ناوی تەواو" : "Full Name"}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                  placeholder={isKu ? "نموونە: ئارام کەریم" : "e.g. Aram Karim"}
                  autoComplete="name"
                  className={`h-12 w-full rounded-2xl border-[1.5px] bg-white/80 px-4 text-sm font-medium outline-none transition ${
                    nameErr
                      ? "border-[#b42318]"
                      : touched.name && !nameErr
                        ? "border-[#10b981]"
                        : "border-[#059669]/25 focus:border-[#059669] focus:ring-4 focus:ring-[#10b981]/20"
                  }`}
                />
                {nameErr && <p className="mt-1 text-xs font-medium text-[#b42318]">{nameErr}</p>}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#063b2b] mb-1">
                {isKu ? "ئیمەیڵ" : "Email"}
              </label>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                placeholder="name@mail.com"
                autoComplete="email"
                className={`h-12 w-full rounded-2xl border-[1.5px] bg-white/80 px-4 text-sm font-medium outline-none transition ${
                  emailErr
                    ? "border-[#b42318]"
                    : touched.email && !emailErr
                      ? "border-[#10b981]"
                      : "border-[#059669]/25 focus:border-[#059669] focus:ring-4 focus:ring-[#10b981]/20"
                }`}
              />
              {emailErr && <p className="mt-1 text-xs font-medium text-[#b42318]">{emailErr}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#063b2b] mb-1">
                {isKu ? "وشەی نهێنی" : "Password"}
              </label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  placeholder="••••••••"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className={`h-12 w-full rounded-2xl border-[1.5px] bg-white/80 pl-4 pr-12 text-sm font-medium outline-none transition ${
                    pwErr
                      ? "border-[#b42318]"
                      : touched.password && !pwErr
                        ? "border-[#10b981]"
                        : "border-[#059669]/25 focus:border-[#059669] focus:ring-4 focus:ring-[#10b981]/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? (isKu ? "شاردنەوە" : "Hide password") : isKu ? "پیشاندان" : "Show password"}
                  className="absolute top-1/2 -translate-y-1/2 right-2.5 inline-flex items-center gap-1 rounded-xl px-2 py-1 text-xs font-bold text-[#059669] hover:bg-[#059669]/10 cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {pwErr && <p className="mt-1 text-xs font-medium text-[#b42318]">{pwErr}</p>}
              {mode === "signup" && password.length > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex flex-1 gap-1">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          pwStrength.score >= step
                            ? pwStrength.score >= 3
                              ? "bg-[#10b981]"
                              : "bg-amber-400"
                            : "bg-black/10"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-[#4d6f62]">
                    {isKu ? pwStrength.labelKu : pwStrength.labelEn}
                  </span>
                </div>
              )}
            </div>

            {mode === "signup" && (
              <div className="pt-1">
                <p className="mb-2 text-xs font-bold text-[#063b2b]">
                  {isKu ? "ئامانجەکانت هەڵبژێرە" : "Select your goals"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {GOAL_CHIPS.map((g) => {
                    const active = selectedGoals.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleGoal(g.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer ${
                          active
                            ? "bg-[#059669] text-white border-[#059669] shadow-md"
                            : "bg-white/70 text-[#063b2b] border-[#059669]/30 hover:border-[#059669]"
                        }`}
                      >
                        {isKu ? g.ku : g.en}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#063b2b]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-[#059669] rounded"
                />
                <span>{isKu ? "لەبیرم بێت" : "Remember me"}</span>
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() =>
                    setNote(
                      isKu
                        ? "بۆ گێڕانەوەی وشەی نهێنی تکایە لە ڕێگەی Google یان فایەربەیس بچۆرە ژوورەوە."
                        : "Use Google Sign-In or Firebase Auth reset once connected."
                    )
                  }
                  className="font-bold text-[#059669] hover:underline cursor-pointer"
                >
                  {isKu ? "وشەی نهێنیت لەبیر کردووە؟" : "Forgot password?"}
                </button>
              )}
            </div>

            <button
              ref={ctaRef}
              type="submit"
              disabled={busy}
              className="mt-2 flex h-13 w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_14px_28px_-12px_#059669] transition active:scale-[0.97] disabled:opacity-70 cursor-pointer"
              style={{
                background:
                  "radial-gradient(150px at var(--bx,50%) var(--by,50%), rgba(52,211,153,0.65), transparent), linear-gradient(135deg,#047857,#059669)",
              }}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>
                {busy
                  ? isKu ? "چاوەڕێ بە…" : "Please wait…"
                  : mode === "login"
                    ? isKu ? "چوونە ژوورەوە" : "Sign In"
                    : isKu ? "دروستکردنی هەژمار" : "Create Account"}
              </span>
            </button>
          </form>

          <p className="my-4 text-center text-xs font-medium text-[#4d6f62]">
            {isKu ? "یان بەم ڕێگایانە" : "Or continue with"}
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleSocialLogin("google")}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white/85 border border-white px-3 py-2.5 text-xs font-bold text-[#063b2b] shadow-sm hover:-translate-y-0.5 transition cursor-pointer"
            >
              <span className="font-black text-[#059669]">G</span>
              <span>{isKu ? "گوگڵ" : "Google"}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSocialLogin("apple")}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white/85 border border-white px-3 py-2.5 text-xs font-bold text-[#063b2b] shadow-sm hover:-translate-y-0.5 transition cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-[#063b2b]" />
              <span>{isKu ? "ئەپڵ" : "Apple"}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSocialLogin("passkey")}
              className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-white/85 border border-white px-3 py-2.5 text-xs font-bold text-[#063b2b] shadow-sm hover:-translate-y-0.5 transition cursor-pointer"
            >
              <Smartphone className="h-4 w-4 text-[#059669]" />
              <span>
                {isKu ? "چوونە ژوورەوە بە ژمارەی مۆبایل / پاسکی" : "Sign in with Phone / Passkey"}
              </span>
            </button>
          </div>

          <p className="mt-3 text-center text-[11px] font-semibold text-[#4d6f62]">
            {isKu
              ? "بۆ پاراستنی داتاکانت، پێویستە بە هەژمارەکەت بچیتە ژوورەوە."
              : isAr
                ? "لحماية بياناتك، يرجى تسجيل الدخول أولاً."
                : "Sign in required to access your personal Kurd Fit workspace."}
          </p>

          {note && (
            <p role="status" className="mt-2 text-center text-xs font-bold text-[#047857]">
              {note}
            </p>
          )}
        </motion.div>
      </main>
    </div>
  );
}
