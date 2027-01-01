import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Eye,
  FileCheck,
  Globe,
  KeyRound,
  Link2,
  Lock,
  Power,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Webhook,
} from "lucide-react";
import { apiFetch, setAdminStepupToken } from "../utils/apiClient";
import type { AppLanguage, SecurityAuditLog } from "../types/kurdFit";

interface SecurityCenterCardProps {
  language: AppLanguage;
  userEmail?: string;
  onLockAdminPin?: () => void;
}

interface SecurityControl {
  id: number;
  category: string;
  ku: string;
  en: string;
  mode: "LIVE" | "INFRA";
}

const ENTERPRISE_CONTROLS: SecurityControl[] = [
  // 1. Auth & Sessions
  { id: 1, category: "Auth & MFA", ku: "تاقیکردنەوەی دوو هەنگاوی (RFC 6238 TOTP)", en: "RFC 6238 TOTP 2FA / MFA", mode: "LIVE" },
  { id: 2, category: "Auth & MFA", ku: "هاشی وشەی نهێنی بە scrypt (بەدەر لە MD5/SHA1)", en: "scrypt Password Hashing (Timing-Safe)", mode: "LIVE" },
  { id: 3, category: "Auth & MFA", ku: "سیاسەتی وشەی نهێنی بەهێز و دژە دزەپێکراو", en: "Breached Password & Policy Check", mode: "LIVE" },
  { id: 4, category: "Auth & MFA", ku: "Rate Limiting و Lockout لەسەر هەوڵی هەڵە", en: "Brute-Force Rate Limit & Lockout", mode: "LIVE" },
  { id: 5, category: "Auth & MFA", ku: "کوکییەکانی HttpOnly, Secure, SameSite=None", en: "Hardened HttpOnly Secure Cookies", mode: "LIVE" },
  { id: 6, category: "Auth & MFA", ku: "تازەکردنەوەی Session ID + TTL + Idle Timeout", en: "Session Rotation, 24h TTL & Idle Timeout", mode: "LIVE" },
  { id: 7, category: "Auth & MFA", ku: "Refresh Token Rotation + Reuse Detection", en: "Refresh Rotation & Reuse Detection", mode: "LIVE" },
  { id: 8, category: "Auth & MFA", ku: "هەڵوەشاندنەوەی سەرجەم دانیشتنەکان (Revoke All)", en: "Instant Global Session Revocation", mode: "LIVE" },
  // 2. Headers & Input Defense
  { id: 9, category: "Web & API", ku: "سەرنووسەی CSP / HSTS / Referrer / Permissions", en: "CSP, HSTS Preload & Security Headers", mode: "LIVE" },
  { id: 10, category: "Web & API", ku: "پشکنینی CSRF Token و Origin Allowlist", en: "CSRF Token & CORS Origin Allowlist", mode: "LIVE" },
  { id: 11, category: "Web & API", ku: "سڕینەوەی کلیلە مەترسیدارەکان (Prototype / NoSQL)", en: "Prototype Pollution & Operator Strip", mode: "LIVE" },
  { id: 12, category: "Web & API", ku: "پاراستنی SSRF بۆ URLە دەرەکییەکان", en: "Outbound URL & SSRF Guard", mode: "LIVE" },
  { id: 13, category: "Web & API", ku: "پشکنینی Magic-Byte و ناونانەوەی UUID بۆ وێنە", en: "Magic-Byte Upload Guard & UUID Rename", mode: "LIVE" },
  { id: 14, category: "Web & API", ku: "ئیمزای HMAC-SHA256 و دژە دووبارەبوونەوەی Webhook", en: "Webhook HMAC-SHA256 + Replay Guard", mode: "LIVE" },
  { id: 15, category: "Web & API", ku: "چالنجی Adaptive Proof-of-Work دژە بۆت", en: "Adaptive SHA-256 Proof-of-Work", mode: "LIVE" },
  // 3. Crypto, Data & Governance
  { id: 16, category: "Data & Crypto", ku: "کۆدکردنی خانەی داتا بە AES-256-GCM", en: "AES-256-GCM Field Envelope Crypto", mode: "LIVE" },
  { id: 17, category: "Data & Crypto", ku: "شاردنەوەی کلیل و نهێنی لە تۆماری چاودێری", en: "Automatic Secret Redaction in Logs", mode: "LIVE" },
  { id: 18, category: "Data & Crypto", ku: "تۆماری Audit به Hash-Chain (نەگۆڕاو)", en: "Tamper-Evident Hash-Chained Audit Log", mode: "LIVE" },
  { id: 19, category: "Governance", ku: "Kill Switch بۆ داخستنی خێرای ترافیک", en: "Admin Fail-Closed Kill Switch", mode: "LIVE" },
  { id: 20, category: "Governance", ku: "پەسەندکردنی دوو کەسی (Maker-Checker)", en: "Maker-Checker Dual Approval Queue", mode: "LIVE" },
  { id: 21, category: "Deception", ku: "تەڵەی Canary Honeypot و ئاگاداری نائاسایی", en: "Canary Trap & Anomaly Spike Alerts", mode: "LIVE" },
  { id: 22, category: "AI & Privacy", ku: "قەڵغانی دژە فێڵی AI و کلیلەکان تەنها لە سێرڤەر", en: "Server-Only AI Keys & Prompt Shield", mode: "LIVE" },
  { id: 23, category: "Disclosure", ku: "پەڕەی فەرمی /.well-known/security.txt", en: "/.well-known/security.txt Published", mode: "LIVE" },
  // Infrastructure / Platform Layer (honest distinction)
  { id: 24, category: "Cloud Infra", ku: "Edge WAF و Anycast DDoS Scrubbing", en: "Edge WAF & Anycast DDoS Mitigation", mode: "INFRA" },
  { id: 25, category: "Cloud Infra", ku: "HSM / Cloud KMS بۆ کلیلی سەرەکی", en: "Hardware HSM / Cloud KMS Key Rotation", mode: "INFRA" },
  { id: 26, category: "Cloud Infra", ku: "mTLS نێوان سێرڤیسەکان و Isolated Sandbox", en: "Service Mesh mTLS & MicroVM Isolation", mode: "INFRA" },
  { id: 27, category: "Cloud Infra", ku: "باکئەپی نەگۆڕی 3-2-1 و EDR/XDR", en: "Immutable 3-2-1 Backups & EDR/XDR", mode: "INFRA" },
  { id: 28, category: "Cloud Infra", ku: "Bug Bounty و Red Teamingی دەرەکی", en: "External Red Teaming & Bug Bounty", mode: "INFRA" },
];

async function solvePowClient(challenge: string, difficulty: number): Promise<string> {
  const prefix = "0".repeat(difficulty);
  const enc = new TextEncoder();
  for (let nonce = 0; nonce < 200_000; nonce++) {
    const data = enc.encode(`${challenge}:${nonce}`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (hex.startsWith(prefix)) return String(nonce);
  }
  return "0";
}

export function SecurityCenterCard({ language, userEmail, onLockAdminPin }: SecurityCenterCardProps) {
  const isKu = language === "ku";
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaHint, setMfaHint] = useState("");
  const [mfaPreview, setMfaPreview] = useState("");
  const [mfaUri, setMfaUri] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentRefresh, setCurrentRefresh] = useState<string | null>(null);
  const [oldRefresh, setOldRefresh] = useState<string | null>(null);

  const [auditLogs, setAuditLogs] = useState<SecurityAuditLog[]>([]);
  const [auditChainValid, setAuditChainValid] = useState<boolean>(true);
  const [anomalyAlerts, setAnomalyAlerts] = useState<Array<{ id: string; message: string; severity: string; timestamp: string }>>([]);
  const [killSwitchEngaged, setKillSwitchEngaged] = useState(false);
  const [killSwitchReason, setKillSwitchReason] = useState("");
  const [pendingApprovals, setPendingApprovals] = useState<Array<{ id: string; action: string; requestedBy: string; status: string }>>([]);
  const [mcActionDraft, setMcActionDraft] = useState("");
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const [canaryHitsCount, setCanaryHitsCount] = useState(0);

  // Rotate Step-Up PIN
  const [newPinDraft, setNewPinDraft] = useState("");

  // Interactive Live Tester states
  const [pwInput, setPwInput] = useState("");
  const [pwResult, setPwResult] = useState<string>("");
  const [urlInput, setUrlInput] = useState("http://169.254.169.254/latest/meta-data");
  const [urlResult, setUrlResult] = useState<string>("");
  const [aesInput, setAesInput] = useState("KurdFit-Secret-Note");
  const [aesResult, setAesResult] = useState<string>("");
  const [webhookResult, setWebhookResult] = useState<string>("");
  const [powResult, setPowResult] = useState<string>("");
  const [magicResult, setMagicResult] = useState<string>("");
  const [showAllControls, setShowAllControls] = useState(false);
  const [msg, setMsg] = useState("");

  const loadStatus = async () => {
    try {
      const [mfaRes, audRes, secRes] = await Promise.all([
        apiFetch("/api/security/mfa/status", { language, maxRetries: 0, dedupe: false }),
        apiFetch("/api/security/audit-logs", { language, maxRetries: 0, dedupe: false }),
        apiFetch("/api/security/status", { language, maxRetries: 0, dedupe: false }),
      ]);
      if (mfaRes.ok) {
        const d = await mfaRes.json();
        setMfaEnabled(Boolean(d.enabled));
        setMfaHint(d.secretHint || "");
      }
      if (audRes.ok) {
        const d = await audRes.json();
        setAuditLogs(Array.isArray(d.logs) ? d.logs : []);
        if (Array.isArray(d.anomalyAlerts)) setAnomalyAlerts(d.anomalyAlerts);
      }
      if (secRes.ok) {
        const d = await secRes.json();
        setAuditChainValid(Boolean(d.auditChainValid ?? true));
        setKillSwitchEngaged(Boolean(d.killSwitchEngaged));
        setKillSwitchReason(String(d.killSwitchReason || ""));
        setPendingApprovals(Array.isArray(d.pendingApprovals) ? d.pendingApprovals : []);
        setActiveSessionsCount(Number(d.activeSessionsCount || 0));
        setCanaryHitsCount(Number(d.canaryHitsCount || 0));
      }
    } catch {
      // Ignore offline check
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const flash = (text: string) => setMsg(text);

  // Admin Step-Up PIN Lock & Rotate
  const handleLockPin = async () => {
    await apiFetch("/api/security/admin-pin/lock", { method: "POST", language, maxRetries: 0 }).catch(() => {});
    setAdminStepupToken(null);
    onLockAdminPin?.();
  };

  const handleRotatePin = async () => {
    const clean = newPinDraft.trim();
    if (!clean) return;
    const res = await apiFetch("/api/security/admin-pin/rotate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ newPin: clean }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setNewPinDraft("");
      flash(isKu ? "کۆدی ئادمین بە هاشی scrypt نوێکرایەوە!" : "Admin PIN rotated and re-hashed with scrypt!");
      loadStatus();
    } else {
      flash(d.error || (isKu ? "پێویستە سەرەتا دەرگای ئادمین بکەیتەوە." : "Unlock step-up PIN first."));
    }
  };

  // Kill Switch
  const handleToggleKillSwitch = async () => {
    const nextEngaged = !killSwitchEngaged;
    const res = await apiFetch("/api/security/kill-switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({
        engaged: nextEngaged,
        reason: nextEngaged ? "Admin emergency lockdown" : "",
      }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setKillSwitchEngaged(Boolean(d.killSwitchEngaged));
      flash(
        d.killSwitchEngaged
          ? isKu
            ? "Kill Switch چالاک کرا — هەموو APIـەکانی تر ڕاگیران (503)!"
            : "Emergency Kill Switch ENGAGED (non-admin APIs return 503)."
          : isKu
            ? "Kill Switch کوژایەوە — سیستەم گەڕایەوە سەر دۆخی ئاسایی."
            : "Kill Switch released — traffic restored."
      );
      loadStatus();
    } else {
      flash(d.error || "Step-up PIN required.");
    }
  };

  // Maker-Checker
  const handleRequestApproval = async () => {
    if (!mcActionDraft.trim()) return;
    const res = await apiFetch("/api/security/maker-checker/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ action: mcActionDraft.trim() }),
    });
    if (res.ok) {
      setMcActionDraft("");
      flash(isKu ? "داواکاریی پەسەندکردنی دوو کەسی زیاد کرا." : "Maker-Checker request queued.");
      loadStatus();
    }
  };

  const handleDecideApproval = async (id: string, decision: "approved" | "rejected") => {
    const res = await apiFetch("/api/security/maker-checker/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ id, decision }),
    });
    if (res.ok) {
      flash(`Maker-Checker: ${decision}`);
      loadStatus();
    }
  };

  // Sessions + Refresh Rotation + Reuse Detection + Revoke All
  const issueSession = async () => {
    const res = await apiFetch("/api/security/session/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({
        deviceId: navigator.userAgent.slice(0, 40),
        userEmail: userEmail || "admin@kurdfit.app",
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setSessionId(d.sessionId);
      setCurrentRefresh(d.refreshToken);
      setOldRefresh(null);
      flash(
        `${isKu ? "سێشنی نوێ:" : "Issued:"} ${d.sessionId} (TTL ${d.ttlHours}h / Idle ${d.idleTimeoutMinutes}m${d.newDeviceAlert ? " · NEW DEVICE ALERT" : ""})`
      );
      loadStatus();
    }
  };

  const rotateSession = async () => {
    if (!sessionId || !currentRefresh) return;
    const prev = currentRefresh;
    const res = await apiFetch("/api/security/session/rotate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ sessionId, refreshToken: prev }),
    });
    const d = await res.json();
    if (res.ok) {
      setOldRefresh(prev);
      setCurrentRefresh(d.refreshToken);
      flash(isKu ? "Refresh Token نوێکرایەوە — کۆنەکە ئێستا لە ژێر چاودێریدایە." : "Rotated refresh token cleanly.");
      loadStatus();
    } else {
      flash(d.error || "Rotate failed");
    }
  };

  const testReuseAttack = async () => {
    if (!sessionId || !oldRefresh) return;
    const res = await apiFetch("/api/security/session/rotate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ sessionId, refreshToken: oldRefresh }),
    });
    const d = await res.json();
    if (res.status === 403) {
      setSessionId(null);
      setCurrentRefresh(null);
      setOldRefresh(null);
      flash(isKu ? "بەرپەرچدراوە! دووبارە بەکارهێنانەوەی کۆن ناسرایەوە و هەموو سێشنەکە سڕایەوە." : `BLOCKED (403): ${d.error}`);
      loadStatus();
    }
  };

  const revokeSession = async () => {
    if (!sessionId) return;
    await apiFetch("/api/security/session/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ sessionId }),
    });
    setSessionId(null);
    setCurrentRefresh(null);
    setOldRefresh(null);
    flash(isKu ? "سێشن هەڵوەشێنرایەوە." : "Session revoked.");
    loadStatus();
  };

  const revokeAllSessions = async () => {
    const res = await apiFetch("/api/security/session/revoke-all", { method: "POST", language, maxRetries: 0 });
    const d = await res.json();
    if (res.ok) {
      setSessionId(null);
      setCurrentRefresh(null);
      setOldRefresh(null);
      setAdminStepupToken(null);
      flash(isKu ? `سەرجەم دانیشتنەکان (${d.revokedCount}) هەڵوەشێنرانەوە.` : `Revoked ALL (${d.revokedCount}) sessions.`);
      loadStatus();
    }
  };

  // Real RFC 6238 TOTP MFA
  const enrollMfa = async () => {
    const res = await apiFetch("/api/security/mfa/enroll", { method: "POST", language, maxRetries: 0 });
    const d = await res.json();
    if (res.ok) {
      setMfaHint(d.secretHint);
      setMfaPreview(d.currentPreviewCode || "");
      setMfaUri(d.otpauthUri || "");
      flash(isKu ? "کلیلی Base32 TOTP دروستکرا — کۆدە ٦ ژمارەییەکە بنووسە." : "RFC 6238 Base32 secret enrolled.");
    }
  };

  const verifyMfa = async () => {
    const res = await apiFetch("/api/security/mfa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ code: mfaCode }),
    });
    const d = await res.json();
    if (res.ok) {
      setMfaEnabled(true);
      setMfaCode("");
      flash(isKu ? "MFAی ڕاستەقینەی TOTP چالاک کرا!" : "RFC 6238 TOTP MFA verified & enabled!");
      loadStatus();
    } else {
      flash(d.error || "Invalid TOTP code.");
    }
  };

  const disableMfa = async () => {
    await apiFetch("/api/security/mfa/disable", { method: "POST", language, maxRetries: 0 });
    setMfaEnabled(false);
    setMfaHint("");
    setMfaPreview("");
    setMfaUri("");
    flash(isKu ? "MFA ناچالاک کرا." : "MFA disabled.");
    loadStatus();
  };

  // Interactive Security Verifiers
  const runPasswordCheck = async () => {
    const res = await apiFetch("/api/security/password-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ password: pwInput }),
    });
    const d = await res.json();
    setPwResult(
      `score=${d.score}/4 · strong=${d.strong} · breached=${d.breached} · ${d.hashedWith || "no hash"}`
    );
  };

  const runUrlCheck = async () => {
    const res = await apiFetch("/api/security/validate-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ url: urlInput }),
    });
    const d = await res.json();
    setUrlResult(d.safe ? `SAFE HTTPS (${d.hostname})` : `BLOCKED: ${d.reason}`);
  };

  const runAesTest = async () => {
    const res = await apiFetch("/api/security/encrypt-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ text: aesInput }),
    });
    const d = await res.json();
    setAesResult(`${d.algorithm} · roundtrip=${d.roundtripVerified} · ${d.ciphertextPreview}`);
  };

  const runWebhookTest = async () => {
    const res = await apiFetch("/api/security/webhook-verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ payload: { event: "payment.verified", amount: 15000 } }),
    });
    const d = await res.json();
    setWebhookResult(`ok=${d.ok} · nonce=${String(d.nonce).slice(0, 10)}...`);
  };

  const runPowTest = async () => {
    const chRes = await apiFetch("/api/security/pow/challenge", { method: "GET", language, maxRetries: 0, dedupe: false });
    const ch = await chRes.json();
    const nonce = await solvePowClient(ch.challenge, ch.difficulty);
    const vRes = await apiFetch("/api/security/pow/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ challenge: ch.challenge, nonce }),
    });
    const v = await vRes.json();
    setPowResult(`solved nonce=${nonce} (diff=${ch.difficulty}) · verified=${v.ok}`);
  };

  const runMagicByteSpoofTest = async () => {
    // Fake text disguised as .jpg to prove binary magic-byte inspection rejects it
    const fakeJpg = "data:image/jpeg;base64," + btoa("<script>alert('xss')</script>");
    const res = await apiFetch("/api/security/inspect-upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      language,
      maxRetries: 0,
      body: JSON.stringify({ dataUrl: fakeJpg, claimedName: "evil.jpg" }),
    });
    const d = await res.json();
    setMagicResult(`safe=${d.safe} · ${d.error || d.renamedUuid}`);
    loadStatus();
  };

  const triggerCanaryTrap = async () => {
    await apiFetch("/api/security/canary-trap", { method: "GET", language, maxRetries: 0, dedupe: false }).catch(() => {});
    flash(isKu ? "تەڵەی Canary چالاک کرا و ئاگاداریی فریاگوزاری تۆمار کرا!" : "Canary trap triggered — critical alert logged!");
    loadStatus();
  };

  const displayedControls = showAllControls ? ENTERPRISE_CONTROLS : ENTERPRISE_CONTROLS.slice(0, 12);
  const liveCount = ENTERPRISE_CONTROLS.filter((c) => c.mode === "LIVE").length;

  return (
    <div className="rounded-[2rem] bg-[#070707] text-white border border-white/12 p-5 sm:p-6 space-y-6">
      {/* Header + Lock Admin Gate */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-[#6CE52B]" />
          <div>
            <h3 className="font-display-kf text-lg font-black">
              {isKu ? "سەنتەری سیکیوریتیی ئادمین (Zero Trust)" : "Admin Enterprise Security Center"}
            </h3>
            <p className="text-xs text-white/55">
              {isKu
                ? `${liveCount} پاراستنی چالاک لە Runtime · ${ENTERPRISE_CONTROLS.length - liveCount} چینی ژێرخانی Cloud`
                : `${liveCount} Live Runtime Controls · ${ENTERPRISE_CONTROLS.length - liveCount} Cloud Infra Layer`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold border ${
              auditChainValid
                ? "bg-[#6CE52B]/15 border-[#6CE52B]/40 text-[#6CE52B]"
                : "bg-rose-500/20 border-rose-500/40 text-rose-300"
            }`}
          >
            {auditChainValid ? "AUDIT CHAIN VALID" : "CHAIN TAMPERED"}
          </span>
          {onLockAdminPin && (
            <button
              type="button"
              onClick={handleLockPin}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C451] px-3.5 py-1.5 text-xs font-black text-[#1A0E04] cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{isKu ? "قوفڵکردنەوەی ئادمین" : "Lock Admin Gate"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Controls Matrix (LIVE vs INFRA) */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {displayedControls.map((ctrl) => (
            <div
              key={ctrl.id}
              className="flex items-start justify-between gap-2 rounded-2xl bg-white/5 border border-white/10 p-3 text-xs"
            >
              <div className="flex items-start gap-2 min-w-0">
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                    ctrl.mode === "LIVE" ? "text-[#6CE52B]" : "text-sky-400"
                  }`}
                />
                <div className="min-w-0">
                  <p className="font-bold text-white/90 leading-snug">{isKu ? ctrl.ku : ctrl.en}</p>
                  <p className="mt-0.5 font-mono text-[9px] uppercase text-white/40">{ctrl.category}</p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-black ${
                  ctrl.mode === "LIVE"
                    ? "bg-[#6CE52B]/15 text-[#6CE52B]"
                    : "bg-sky-500/15 text-sky-300"
                }`}
              >
                {ctrl.mode}
              </span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowAllControls((v) => !v)}
          className="text-xs font-bold text-[#6CE52B] hover:underline cursor-pointer"
        >
          {showAllControls
            ? isKu
              ? "کەمکردنەوەی لیست"
              : "Show fewer"
            : isKu
              ? `بینینی هەموو ${ENTERPRISE_CONTROLS.length} خاڵەکەی ئاسایش +`
              : `View all ${ENTERPRISE_CONTROLS.length} security layers +`}
        </button>
      </div>

      {/* ROW 1: Admin PIN Rotation + Emergency Kill Switch + Maker-Checker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Rotate Step-Up PIN */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-black text-[#F5C451]">
            <Lock className="h-3.5 w-3.5" />
            {isKu ? "گۆڕینی کۆدی ئادمین (scrypt)" : "Rotate Admin Step-Up PIN"}
          </p>
          <p className="text-[11px] text-white/55">
            {isKu
              ? "دەتوانیت کۆدی ٤ خانەیی یان ئیمۆجی دابنێیت — بە scrypt هاش دەکرێت."
              : "Accepts text or emoji; hashed immediately with scrypt on server."}
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={newPinDraft}
              onChange={(e) => setNewPinDraft(e.target.value)}
              placeholder={isKu ? "کۆدی نوێ..." : "New PIN..."}
              className="flex-1 min-w-0 rounded-xl bg-black border border-white/15 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={handleRotatePin}
              className="rounded-xl bg-[#F5C451] px-3.5 py-2 text-xs font-black text-[#1A0E04] cursor-pointer"
            >
              {isKu ? "نوێکردنەوە" : "Rotate"}
            </button>
          </div>
        </div>

        {/* Kill Switch */}
        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            killSwitchEngaged
              ? "bg-rose-950/50 border-rose-500/60"
              : "bg-white/5 border-white/10"
          }`}
        >
          <p className="flex items-center gap-1.5 text-xs font-black text-rose-400">
            <Power className="h-3.5 w-3.5" />
            {isKu ? "سویچی کوژاندنەوەی فریاگوزاری (Kill Switch)" : "Emergency Kill Switch"}
          </p>
          <p className="text-[11px] text-white/60">
            {killSwitchEngaged
              ? killSwitchReason || "ENGAGED — Non-admin APIs return HTTP 503."
              : isKu
                ? "لە کاتی هێرشدا هەموو APIـەکان (جگە لە ئادمین) ڕادەگرێت."
                : "Fail-closed lockdown returning HTTP 503 to non-admin traffic."}
          </p>
          <button
            type="button"
            onClick={handleToggleKillSwitch}
            className={`w-full rounded-xl py-2.5 text-xs font-black cursor-pointer ${
              killSwitchEngaged
                ? "bg-[#6CE52B] text-[#0B0D0C]"
                : "bg-rose-600 text-white hover:bg-rose-500"
            }`}
          >
            {killSwitchEngaged
              ? isKu
                ? "گەڕاندنەوەی سیستەم (OFF)"
                : "Restore Traffic (OFF)"
              : isKu
                ? "چالاککردنی قوفڵی گشتی (ENGAGE)"
                : "Engage Emergency Lockdown"}
          </button>
        </div>

        {/* Maker-Checker */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
            <FileCheck className="h-3.5 w-3.5" />
            {isKu ? "پەسەندکردنی دوو کەسی (Maker-Checker)" : "Maker-Checker Queue"}
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={mcActionDraft}
              onChange={(e) => setMcActionDraft(e.target.value)}
              placeholder={isKu ? "کرداری هەستیار..." : "Sensitive action..."}
              className="flex-1 min-w-0 rounded-xl bg-black border border-white/15 px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={handleRequestApproval}
              className="rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-black text-[#051019] cursor-pointer"
            >
              +
            </button>
          </div>
          <div className="max-h-24 overflow-y-auto space-y-1.5">
            {pendingApprovals.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-black px-2.5 py-1.5 text-[10px]">
                <span className="truncate">{item.action} ({item.status})</span>
                {item.status === "pending" && (
                  <div className="flex gap-1 shrink-0">
                    <button type="button" onClick={() => handleDecideApproval(item.id, "approved")} className="text-[#6CE52B] font-bold cursor-pointer">✓</button>
                    <button type="button" onClick={() => handleDecideApproval(item.id, "rejected")} className="text-rose-400 font-bold cursor-pointer">✕</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ROW 2: Sessions (Rotation + Reuse Detection + Revoke All) & Real RFC 6238 TOTP MFA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-black text-[#6CE52B]">
              <KeyRound className="h-3.5 w-3.5" />
              {isKu ? "سێشن و Refresh Token Rotation" : "Sessions & Reuse Detection"}
            </p>
            <span className="font-mono text-[10px] text-white/50">Active: {activeSessionsCount}</span>
          </div>
          <p className="font-mono text-[11px] text-white/75 break-all">
            {sessionId ? `${sessionId} (TTL 24h / Idle 30m)` : isKu ? "هێشتا سێشن دەرنەچووە" : "No active demo session"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={issueSession} className="rounded-full bg-[#6CE52B] px-3 py-1.5 text-[11px] font-black text-[#0B0D0C] cursor-pointer">
              {isKu ? "دەرکردن" : "Issue"}
            </button>
            <button type="button" disabled={!sessionId} onClick={rotateSession} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-40 cursor-pointer">
              <RefreshCw className="h-3 w-3" /> {isKu ? "نوێکردنەوە" : "Rotate"}
            </button>
            <button type="button" disabled={!oldRefresh} onClick={testReuseAttack} className="rounded-full bg-amber-500/20 px-3 py-1.5 text-[11px] font-bold text-amber-300 disabled:opacity-40 cursor-pointer">
              {isKu ? "تاقیکردنەوەی Reuse" : "Test Reuse Guard"}
            </button>
            <button type="button" disabled={!sessionId} onClick={revokeSession} className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-3 py-1.5 text-[11px] font-bold text-rose-300 disabled:opacity-40 cursor-pointer">
              <Trash2 className="h-3 w-3" /> {isKu ? "هەڵوەشاندن" : "Revoke"}
            </button>
            <button type="button" onClick={revokeAllSessions} className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-black text-white cursor-pointer">
              {isKu ? "سڕینەوەی هەمووان" : "Revoke All"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
            <Lock className="h-3.5 w-3.5" />
            {isKu ? "پشتڕاستکردنەوەی دوو هەنگاوی (RFC 6238 TOTP)" : "Real RFC 6238 TOTP 2FA"}
          </p>
          {mfaEnabled ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#6CE52B]">✓ {isKu ? "TOTP MFA چالاکە" : "TOTP MFA Enabled"}</span>
              <button type="button" onClick={disableMfa} className="rounded-full bg-rose-500/20 px-3.5 py-1.5 text-xs font-bold text-rose-300 cursor-pointer">
                {isKu ? "ناچالاککردن" : "Disable"}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {!mfaHint ? (
                <button type="button" onClick={enrollMfa} className="rounded-full bg-cyan-400 px-4 py-1.5 text-xs font-black text-[#051019] cursor-pointer">
                  {isKu ? "دروستکردنی کلیلی TOTP" : "Enroll Base32 TOTP"}
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={6}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      placeholder={mfaPreview || "000000"}
                      className="w-28 rounded-xl bg-black border border-white/15 px-3 py-1.5 text-xs font-mono text-white"
                    />
                    <button type="button" onClick={verifyMfa} className="rounded-full bg-[#6CE52B] px-3.5 py-1.5 text-xs font-black text-[#0B0D0C] cursor-pointer">
                      {isKu ? "پشتڕاستکردن" : "Verify"}
                    </button>
                  </div>
                  <p className="font-mono text-[10px] text-white/55 break-all">
                    Secret: {mfaHint} {mfaPreview ? `· Live Code: ${mfaPreview}` : ""}
                  </p>
                  {mfaUri && (
                    <p className="font-mono text-[9px] text-white/35 truncate" dir="ltr">{mfaUri}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ROW 3: Live Cryptographic & Defense Verifiers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        <div className="rounded-2xl bg-black border border-white/10 p-3.5 space-y-2">
          <p className="font-bold flex items-center gap-1.5"><Eye className="h-3.5 w-3.5 text-[#6CE52B]" /> Password + Breached Check</p>
          <div className="flex gap-1.5">
            <input value={pwInput} onChange={(e) => setPwInput(e.target.value)} placeholder="123456..." className="flex-1 min-w-0 rounded-lg bg-white/8 px-2.5 py-1.5 text-[11px]" />
            <button type="button" onClick={runPasswordCheck} className="rounded-lg bg-white/15 px-2.5 py-1.5 font-bold cursor-pointer">Check</button>
          </div>
          {pwResult && <p className="font-mono text-[10px] text-white/65 break-all">{pwResult}</p>}
        </div>

        <div className="rounded-2xl bg-black border border-white/10 p-3.5 space-y-2">
          <p className="font-bold flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-sky-400" /> SSRF URL Validator</p>
          <div className="flex gap-1.5">
            <input dir="ltr" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} className="flex-1 min-w-0 rounded-lg bg-white/8 px-2.5 py-1.5 text-[11px] font-mono" />
            <button type="button" onClick={runUrlCheck} className="rounded-lg bg-white/15 px-2.5 py-1.5 font-bold cursor-pointer">Test</button>
          </div>
          {urlResult && <p className="font-mono text-[10px] text-amber-300 break-all">{urlResult}</p>}
        </div>

        <div className="rounded-2xl bg-black border border-white/10 p-3.5 space-y-2">
          <p className="font-bold flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-emerald-400" /> AES-256-GCM Field Test</p>
          <div className="flex gap-1.5">
            <input value={aesInput} onChange={(e) => setAesInput(e.target.value)} className="flex-1 min-w-0 rounded-lg bg-white/8 px-2.5 py-1.5 text-[11px]" />
            <button type="button" onClick={runAesTest} className="rounded-lg bg-white/15 px-2.5 py-1.5 font-bold cursor-pointer">Seal</button>
          </div>
          {aesResult && <p className="font-mono text-[10px] text-[#6CE52B] break-all">{aesResult}</p>}
        </div>

        <div className="rounded-2xl bg-black border border-white/10 p-3.5 space-y-2">
          <p className="font-bold flex items-center gap-1.5"><Webhook className="h-3.5 w-3.5 text-purple-400" /> Webhook HMAC + Replay</p>
          <button type="button" onClick={runWebhookTest} className="rounded-lg bg-white/15 px-3 py-1.5 font-bold cursor-pointer">Verify Signed Payload</button>
          {webhookResult && <p className="font-mono text-[10px] text-purple-300">{webhookResult}</p>}
        </div>

        <div className="rounded-2xl bg-black border border-white/10 p-3.5 space-y-2">
          <p className="font-bold flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5 text-amber-400" /> Adaptive PoW Anti-Bot</p>
          <button type="button" onClick={runPowTest} className="rounded-lg bg-white/15 px-3 py-1.5 font-bold cursor-pointer">Solve SHA-256 Challenge</button>
          {powResult && <p className="font-mono text-[10px] text-amber-300">{powResult}</p>}
        </div>

        <div className="rounded-2xl bg-black border border-white/10 p-3.5 space-y-2">
          <p className="font-bold flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 text-rose-400" /> Upload Spoof & Canary ({canaryHitsCount})</p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={runMagicByteSpoofTest} className="rounded-lg bg-white/15 px-2.5 py-1.5 font-bold cursor-pointer">Test Fake JPG</button>
            <button type="button" onClick={triggerCanaryTrap} className="rounded-lg bg-rose-600/30 border border-rose-500/40 px-2.5 py-1.5 font-bold text-rose-200 cursor-pointer">Ping Canary</button>
          </div>
          {magicResult && <p className="font-mono text-[10px] text-rose-300">{magicResult}</p>}
        </div>
      </div>

      {msg && (
        <p className="rounded-xl bg-[#6CE52B]/10 border border-[#6CE52B]/30 px-3.5 py-2 text-xs font-bold text-[#6CE52B]" role="status">
          {msg}
        </p>
      )}

      {/* Honest Cloud Infrastructure Boundary */}
      <div className="flex items-start gap-2.5 rounded-2xl bg-sky-500/10 border border-sky-400/25 p-3.5 text-xs text-sky-100 leading-relaxed">
        <ShieldAlert className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
        <span>
          {isKu
            ? "ئەو خاڵانەی نیشانەی LIVEیان لەسەرە ڕاستەوخۆ لە سێرڤەر و ئەپەکەدا چالاکن. خاڵەکانی INFRA (وەک Edge WAF، Anycast DDoS، HSM، mTLS، EDR/XDR، باکئەپی 3-2-1، و Bug Bounty) تایبەتن بە چینی ژێرخانی Cloud و لە کۆنسۆڵی Cloud Run / Cloudflare / GCP چالاک دەکرێن."
            : "Controls badged LIVE run directly inside this Express/React/Firestore runtime. Controls badged INFRA (Edge WAF, Anycast DDoS, HSM, mTLS, EDR/XDR, immutable 3-2-1 backups, Bug Bounty) belong to the cloud platform/network layer."}
        </span>
      </div>

      {/* Anomaly Alerts */}
      {anomalyAlerts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-amber-300">
            {isKu ? "ئاگادارییە نائاساییەکان (Anomaly Alerts)" : "Anomaly Alerts"}
          </p>
          <div className="max-h-32 overflow-y-auto space-y-1">
            {anomalyAlerts.slice(0, 6).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-1.5 text-[11px] font-mono">
                <span className={a.severity === "critical" ? "text-rose-300 font-bold" : "text-amber-200"}>{a.message}</span>
                <span className="text-white/40 shrink-0">{new Date(a.timestamp).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hash-Chained Audit Log */}
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-xs font-bold text-white/75">
          <Link2 className="h-3.5 w-3.5 text-[#6CE52B]" />
          {isKu ? "تۆماری چاودێریی نەگۆڕاو (Hash-Chained Audit Log)" : "Hash-Chained Audit Log"}
        </p>
        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
          {auditLogs.slice(0, 10).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-[11px] font-mono"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={
                    log.severity === "critical"
                      ? "text-rose-400 font-bold"
                      : log.severity === "warn"
                        ? "text-amber-300"
                        : "text-[#6CE52B]"
                  }
                >
                  {log.event}
                </span>
                <span className="text-white/60 truncate max-w-[260px]">{log.detail}</span>
              </div>
              {log.entryHash && (
                <span className="text-[9px] text-white/35 shrink-0" dir="ltr">
                  #{log.entryHash.slice(0, 8)} ← {log.prevHash?.slice(0, 6)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
