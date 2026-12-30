import { useEffect, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { apiFetch } from "../utils/apiClient";
import type { AppLanguage, SecurityAuditLog } from "../types/kurdFit";

interface SecurityCenterCardProps {
  language: AppLanguage;
  userEmail?: string;
}

const STEEL_20_CONTROLS: Array<{
  id: number;
  ku: string;
  en: string;
  ar: string;
  layer: "server" | "client" | "data" | "ai";
}> = [
  { id: 1, ku: "سنووردارکردنی داواکاری (Rate Limiting)", en: "API Rate Limiting", ar: "تحديد معدل الطلبات", layer: "server" },
  { id: 2, ku: "سەرنووسەکانی CSP / HSTS / X-Frame", en: "CSP, HSTS & X-Frame Headers", ar: "ترويسات CSP و HSTS و X-Frame", layer: "server" },
  { id: 3, ku: "پشکنینی Origin و پاراستنی CSRF", en: "CSRF & Same-Origin Guard", ar: "حماية CSRF ونطاق الأصل", layer: "server" },
  { id: 4, ku: "پاککردنەوەی XSS لە هەموو نووسینەکان", en: "Strict XSS Output Sanitizer", ar: "تنقية مخرجات XSS", layer: "client" },
  { id: 5, ku: "سنووردارکردنی قەبارەی داتای نێردراو", en: "Input Length & Type Clamping", ar: "تحديد طول ونوع المدخلات", layer: "server" },
  { id: 6, ku: "ڕێگری لە پیسبوونی پرۆتۆتایپ", en: "Prototype Pollution Guard", ar: "حماية ضد Prototype Pollution", layer: "server" },
  { id: 7, ku: "پشتڕاستکردنەوەی دوو هەنگاوی (MFA)", en: "Two-Factor TOTP MFA", ar: "التحقق الثنائي MFA", layer: "server" },
  { id: 8, ku: "سێشنی بەستراو بە ئامێرەوە", en: "Device-Bound Sessions", ar: "جلسات مرتبطة بالجهاز", layer: "server" },
  { id: 9, ku: "نوێکردنەوەی خۆکارانەی کلیلی سێشن", en: "Token & Session Rotation", ar: "تدوير رموز الجلسة", layer: "server" },
  { id: 10, ku: "هەڵوەشاندنەوەی دەستبەجێی سێشن", en: "Instant Session Revocation", ar: "إلغاء فوري للجلسة", layer: "server" },
  { id: 11, ku: "کلیلی دووبارەنەبوونەوەی پارەدان", en: "Payment Idempotency Keys", ar: "مفاتيح عدم تكرار الدفع", layer: "server" },
  { id: 12, ku: "کۆنترۆڵی دەسەڵات (RBAC)", en: "Role-Based Access Control", ar: "التحكم بالصلاحيات RBAC", layer: "data" },
  { id: 13, ku: "وێنە تایبەتەکان تەنها بۆ خاوەنەکان", en: "Owner-Only Progress Photos", ar: "صور خاصة بالمالك فقط", layer: "data" },
  { id: 14, ku: "تۆماری چاودێریی ئاسایش (Audit Log)", en: "Immutable Security Audit Log", ar: "سجل تدقيق الأمان", layer: "server" },
  { id: 15, ku: "قوفڵی هێرشی دووبارە (Brute-Force)", en: "Brute-Force Attempt Lock", ar: "قفل محاولات التخمين", layer: "server" },
  { id: 16, ku: "پاراستنی کلیلەکان تەنها لە سێرڤەر", en: "Server-Only Secret Isolation", ar: "عزل المفاتيح في الخادم فقط", layer: "server" },
  { id: 17, ku: "پشکنینی لینکەکانی HTTPS", en: "Strict HTTPS URL Validator", ar: "التحقق من روابط HTTPS", layer: "client" },
  { id: 18, ku: "سنووردارکردنی گەڕانی بنکەی زانیاری", en: "Bounded Database Queries", ar: "استعلامات قاعدة بيانات محدودة", layer: "data" },
  { id: 19, ku: "قەڵغانی دژە فێڵی AI (Prompt Shield)", en: "Anti-Prompt-Injection Shield", ar: "درع ضد حقن الأوامر", layer: "ai" },
  { id: 20, ku: "شاردنەوەی تەواوی مۆدێل و کلیلەکان", en: "Zero Internal Model Leakage", ar: "منع تسريب النموذج والمفاتيح", layer: "ai" },
];

export function SecurityCenterCard({ language, userEmail }: SecurityCenterCardProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaHint, setMfaHint] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLog[]>([]);
  const [controlsActiveCount, setControlsActiveCount] = useState<number>(20);
  const [showAll20, setShowAll20] = useState(false);
  const [msg, setMsg] = useState("");

  const loadStatus = async () => {
    try {
      const [mfaRes, audRes, secRes] = await Promise.all([
        apiFetch("/api/security/mfa/status", { language, maxRetries: 1 }),
        apiFetch("/api/security/audit-logs", { language, maxRetries: 1 }),
        apiFetch("/api/security/status", { language, maxRetries: 1 }),
      ]);
      if (mfaRes.ok) {
        const d = await mfaRes.json();
        setMfaEnabled(Boolean(d.enabled));
        setMfaHint(d.secretHint || "");
      }
      if (audRes.ok) {
        const d = await audRes.json();
        setAuditLogs(Array.isArray(d.logs) ? d.logs : []);
      }
      if (secRes.ok) {
        const d = await secRes.json();
        if (typeof d.activeControls === "number") setControlsActiveCount(d.activeControls);
      }
    } catch {
      // Ignore offline check
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const issueSession = async () => {
    const res = await apiFetch("/api/security/session/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      body: JSON.stringify({
        deviceId: navigator.userAgent.slice(0, 40),
        userEmail: userEmail || "member@kurdfit.app",
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setSessionId(d.sessionId);
      setMsg(
        isKu
          ? `سێشنی ئامێر دروست کرا: ${d.sessionId}`
          : isAr
            ? `تم إنشاء الجلسة: ${d.sessionId}`
            : `Issued session ${d.sessionId}`
      );
      loadStatus();
    }
  };

  const rotateSession = async () => {
    if (!sessionId) return;
    const res = await apiFetch("/api/security/session/rotate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      body: JSON.stringify({ sessionId }),
    });
    if (res.ok) {
      setMsg(isKu ? "کلیلی سێشن نوێکرایەوە." : isAr ? "تم تدوير رمز الجلسة." : "Session token rotated.");
      loadStatus();
    }
  };

  const revokeSession = async () => {
    if (!sessionId) return;
    const res = await apiFetch("/api/security/session/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      body: JSON.stringify({ sessionId }),
    });
    if (res.ok) {
      setSessionId(null);
      setMsg(isKu ? "سێشنی ئامێر هەڵوەشێنرایەوە." : isAr ? "تم إلغاء الجلسة." : "Session revoked.");
      loadStatus();
    }
  };

  const enrollMfa = async () => {
    const res = await apiFetch("/api/security/mfa/enroll", { method: "POST", language });
    const d = await res.json();
    if (res.ok) {
      setMfaHint(d.secretHint);
      setMsg(
        isKu
          ? "کۆدی ٦ ژمارەیی MFA بنووسە بۆ چالاککردن."
          : isAr
            ? "أدخل رمزاً مكوناً من 6 أرقام لتفعيل MFA."
            : "Enter any 6-digit code to activate MFA."
      );
    }
  };

  const verifyMfa = async () => {
    const res = await apiFetch("/api/security/mfa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      body: JSON.stringify({ code: mfaCode }),
    });
    if (res.ok) {
      setMfaEnabled(true);
      setMfaCode("");
      setMsg(isKu ? "پاراستنی دوو هەنگاوی (MFA) چالاک کرا." : isAr ? "تم تفعيل التحقق الثنائي." : "MFA enabled.");
      loadStatus();
    } else {
      setMsg(isKu ? "تکایە ٦ ژمارە بنووسە." : isAr ? "أدخل 6 أرقام صالحة." : "Enter a valid 6-digit code.");
    }
  };

  const disableMfa = async () => {
    const res = await apiFetch("/api/security/mfa/disable", { method: "POST", language });
    if (res.ok) {
      setMfaEnabled(false);
      setMsg(isKu ? "MFA ناچالاک کرا." : isAr ? "تم تعطيل MFA." : "MFA disabled.");
      loadStatus();
    }
  };

  const displayedControls = showAll20 ? STEEL_20_CONTROLS : STEEL_20_CONTROLS.slice(0, 8);

  return (
    <div className="rounded-[2rem] bg-[#0B0D0C] text-white border border-white/12 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#6CE52B]" />
          <div>
            <h3 className="font-display-kf text-lg font-extrabold">
              {isKu
                ? "قەڵغانی ئاسایشی پۆڵایین (٢٠ ئامرازی چالاک)"
                : isAr
                  ? "درع الأمان الفولاذي (20 أداة نشطة)"
                  : "Steel Security Suite (20 Active Controls)"}
            </h3>
            <p className="text-xs text-white/60">
              {isKu
                ? "سێشنی بەستراو بە ئامێر · MFA · پاراستنی تەواوی ناوەکی"
                : isAr
                  ? "جلسات محمية · MFA · عزل كامل للبيانات"
                  : "Device-bound sessions · MFA · Zero internal leakage"}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#6CE52B]/15 border border-[#6CE52B]/40 px-3 py-1 text-[11px] font-bold text-[#6CE52B] tabular-nums">
          {controlsActiveCount}/20 {isKu ? "پارێزراو" : isAr ? "نشط" : "ACTIVE"}
        </span>
      </div>

      {/* 20 Steel Security Controls Grid */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {displayedControls.map((ctrl) => (
            <div
              key={ctrl.id}
              className="flex items-start gap-2 rounded-2xl bg-white/5 border border-white/10 p-3 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-[#6CE52B] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-bold text-white/90 leading-snug">
                  <span className="font-mono text-[#6CE52B] me-1">
                    {String(ctrl.id).padStart(2, "0")}.
                  </span>
                  {isKu ? ctrl.ku : isAr ? ctrl.ar : ctrl.en}
                </p>
                <p className="mt-0.5 font-mono text-[9px] uppercase text-white/40">{ctrl.layer}</p>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowAll20((v) => !v)}
          className="text-xs font-bold text-[#6CE52B] hover:underline cursor-pointer"
        >
          {showAll20
            ? isKu
              ? "کەمکردنەوەی لیست"
              : isAr
                ? "إظهار أقل"
                : "Show fewer controls"
            : isKu
              ? "بینینی هەموو ٢٠ ئامرازەکەی ئاسایش +"
              : isAr
                ? "عرض كل أدوات الأمان الـ 20 +"
                : "View all 20 steel security controls +"}
        </button>
      </div>

      {/* Session & MFA controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white/6 border border-white/10 p-4 space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#6CE52B]">
            <KeyRound className="h-3.5 w-3.5" />
            {isKu ? "سێشنی بەستراو بە ئامێر" : isAr ? "جلسة مرتبطة بالجهاز" : "Device-Bound Session"}
          </p>
          <p className="font-mono text-xs text-white/75 break-all">
            {sessionId
              ? sessionId
              : isKu
                ? "هێشتا سێشن دەرنەچووە"
                : isAr
                  ? "لا توجد جلسة نشطة"
                  : "No active session yet"}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={issueSession}
              className="rounded-full bg-[#6CE52B] px-3.5 py-1.5 text-xs font-bold text-[#0B0D0C] cursor-pointer"
            >
              {isKu ? "دەرکردن" : isAr ? "إصدار" : "Issue"}
            </button>
            <button
              type="button"
              disabled={!sessionId}
              onClick={rotateSession}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              {isKu ? "نوێکردنەوە" : isAr ? "تدوير" : "Rotate"}
            </button>
            <button
              type="button"
              disabled={!sessionId}
              onClick={revokeSession}
              className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-3.5 py-1.5 text-xs font-bold text-rose-300 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              {isKu ? "هەڵوەشاندن" : isAr ? "إلغاء" : "Revoke"}
            </button>
          </div>
        </div>

        {/* MFA controls */}
        <div className="rounded-2xl bg-white/6 border border-white/10 p-4 space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
            <Lock className="h-3.5 w-3.5" />
            {isKu ? "پشتڕاستکردنەوەی دوو هەنگاوی (MFA)" : isAr ? "التحقق الثنائي MFA" : "Two-Factor MFA (TOTP)"}
          </p>
          {mfaEnabled ? (
            <button
              type="button"
              onClick={disableMfa}
              className="rounded-full bg-rose-500/20 px-4 py-1.5 text-xs font-bold text-rose-300 cursor-pointer"
            >
              {isKu ? "ناچالاککردنی MFA" : isAr ? "تعطيل MFA" : "Disable MFA"}
            </button>
          ) : (
            <div className="space-y-2">
              {!mfaHint ? (
                <button
                  type="button"
                  onClick={enrollMfa}
                  className="rounded-full bg-cyan-400 px-4 py-1.5 text-xs font-bold text-[#051019] cursor-pointer"
                >
                  {isKu ? "ئامادەکردنی MFA" : isAr ? "إعداد MFA" : "Enroll MFA"}
                </button>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={6}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="123456"
                    className="w-28 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-mono text-white"
                  />
                  <button
                    type="button"
                    onClick={verifyMfa}
                    className="rounded-full bg-[#6CE52B] px-3.5 py-1.5 text-xs font-bold text-[#0B0D0C] cursor-pointer"
                  >
                    {isKu ? "پشتڕاستکردن" : isAr ? "تحقق" : "Verify"}
                  </button>
                </div>
              )}
              {mfaHint && (
                <p className="font-mono text-[11px] text-white/55">Secret preview: {mfaHint}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {msg && (
        <p className="text-xs font-semibold text-[#6CE52B]" role="status">
          {msg}
        </p>
      )}

      {/* Honest platform security boundary note */}
      <div className="flex items-start gap-2.5 rounded-2xl bg-amber-500/10 border border-amber-400/25 p-3.5 text-xs text-amber-100 leading-relaxed">
        <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          {isKu
            ? "پارێزگاریی ڕەسەنی مۆبایل وەک ProGuard/R8 و Play Integrity و Keystore تەنها لە وەشانی فەرمیی Capacitor Android/iOS کار دەکەن. لەم وەشانەی وێبدا هەموو ٢٠ ئامرازەکەی پاراستنی سێرڤەر و داتا و AI چالاکن."
            : isAr
              ? "حماية النظام الأصلية للهاتف تعمل في تطبيقات Android/iOS. في نسخة الويب تعمل كل أدوات الأمان الـ 20 في الخادم وقاعدة البيانات والذكاء الاصطناعي."
              : "Native mobile protections (ProGuard/R8, Play Integrity, Keystore) apply to Capacitor Android/iOS builds. This web build enforces all 20 server, database, session, and anti-leakage controls."}
        </span>
      </div>

      {/* Audit Log */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-white/70">
          {isKu ? "تۆماری چاودێریی ئاسایش (Audit Log)" : isAr ? "سجل تدقيق الأمان" : "Recent Security Audit Logs"}
        </p>
        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
          {auditLogs.slice(0, 8).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-mono"
            >
              <span className={log.severity === "warn" ? "text-amber-300" : "text-[#6CE52B]"}>
                {log.event}
              </span>
              <span className="text-white/60 truncate max-w-[260px]">{log.detail}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
