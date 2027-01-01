import crypto from "crypto";
import path from "path";

// ---------------------------------------------------------------------------
// 1. Secret-Safe Password / PIN Hashing (scrypt + constant-time comparison)
//    Never uses MD5 / SHA1 for passwords or PINs.
// ---------------------------------------------------------------------------
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keylen: 32 };

export interface HashedSecret {
  algo: "scrypt";
  salt: string;
  hash: string;
}

export function hashPasswordScrypt(plain: string): HashedSecret {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, SCRYPT_PARAMS.keylen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
  });
  return { algo: "scrypt", salt, hash: derived.toString("hex") };
}

export function verifyPasswordScrypt(plain: string, stored: HashedSecret): boolean {
  if (!plain || !stored?.salt || !stored?.hash) return false;
  try {
    const derived = crypto.scryptSync(plain, stored.salt, SCRYPT_PARAMS.keylen, {
      N: SCRYPT_PARAMS.N,
      r: SCRYPT_PARAMS.r,
      p: SCRYPT_PARAMS.p,
    });
    const expected = Buffer.from(stored.hash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 2. Password Strength Policy & Breached Password Blocklist Check
// ---------------------------------------------------------------------------
const COMMON_BREACHED_PASSWORDS = new Set([
  "123456", "12345678", "123456789", "1234567890", "password", "password1",
  "qwerty", "qwerty123", "abc123", "111111", "000000", "letmein", "welcome",
  "admin", "admin123", "iloveyou", "monkey", "dragon", "football", "baseball",
  "master", "shadow", "superman", "passw0rd", "trustno1", "sunshine", "princess",
  "kurdistan", "erbil123", "123123", "654321", "qwertyuiop", "starwars", "ninja",
]);

export function evaluatePasswordPolicy(password: string): {
  strong: boolean;
  breached: boolean;
  score: number;
  issues: string[];
} {
  const issues: string[] = [];
  const lower = password.trim().toLowerCase();
  const breached = COMMON_BREACHED_PASSWORDS.has(lower);
  if (breached) issues.push("breached_common_password");
  if (password.length < 10) issues.push("min_length_10");
  if (!/[a-z]/.test(password)) issues.push("missing_lowercase");
  if (!/[A-Z]/.test(password)) issues.push("missing_uppercase");
  if (!/[0-9]/.test(password)) issues.push("missing_digit");
  if (!/[^A-Za-z0-9]/.test(password)) issues.push("missing_symbol");

  let score = 0;
  if (password.length >= 10) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (breached) score = 0;

  return { strong: !breached && issues.length === 0, breached, score, issues };
}

// ---------------------------------------------------------------------------
// 3. Real RFC 6238 TOTP (2FA / MFA) using Base32 + HMAC-SHA1
//    (SHA-1 is mandated strictly by RFC 6238 HOTP/TOTP standard, not hashing.)
// ---------------------------------------------------------------------------
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateBase32Secret(byteLength = 20): string {
  const buf = crypto.randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function computeTotpCode(secretBase32: string, stepOffset = 0, periodSec = 30): string {
  const key = decodeBase32(secretBase32);
  const counter = Math.floor(Date.now() / 1000 / periodSec) + stepOffset;
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(Math.max(0, counter)));
  const digest = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binCode =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binCode % 1_000_000).padStart(6, "0");
}

export function verifyTotpCode(secretBase32: string, candidate: string, windowSteps = 1): boolean {
  const clean = candidate.replace(/\D/g, "");
  if (clean.length !== 6) return false;
  for (let step = -windowSteps; step <= windowSteps; step++) {
    const expected = computeTotpCode(secretBase32, step);
    const a = Buffer.from(clean);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// 4. Field-Level Envelope Encryption (AES-256-GCM)
// ---------------------------------------------------------------------------
export function encryptFieldAesGcm(plaintext: string, masterKey: Buffer): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", masterKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptFieldAesGcm(payload: string, masterKey: Buffer): string {
  const parts = payload.split(".");
  if (parts.length !== 3) throw new Error("INVALID_CIPHERTEXT");
  const iv = Buffer.from(parts[0], "base64url");
  const tag = Buffer.from(parts[1], "base64url");
  const data = Buffer.from(parts[2], "base64url");
  const decipher = crypto.createDecipheriv("aes-256-gcm", masterKey, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

// ---------------------------------------------------------------------------
// 5. Injection, SSRF, Path Traversal & Prototype Pollution Guards
// ---------------------------------------------------------------------------
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function stripDangerousKeys<T>(input: T, depth = 0): T {
  if (depth > 8 || input === null || typeof input !== "object") return input;
  if (Array.isArray(input)) {
    return input.map((v) => stripDangerousKeys(v, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (DANGEROUS_KEYS.has(k) || k.startsWith("$")) continue;
    clean[k] = stripDangerousKeys(v, depth + 1);
  }
  return clean as T;
}

export function escapeHtmlContext(raw: string): string {
  return String(raw)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function isPrivateIpv4(host: string): boolean {
  const parts = host.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function validateSafeOutboundUrl(raw: string, allowHosts?: string[]): { safe: boolean; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return { safe: false, reason: "invalid_url" };
  }
  if (parsed.protocol !== "https:") return { safe: false, reason: "https_required" };
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal" ||
    isPrivateIpv4(host)
  ) {
    return { safe: false, reason: "blocked_private_or_metadata_host" };
  }
  if (allowHosts && allowHosts.length > 0 && !allowHosts.includes(host)) {
    return { safe: false, reason: "host_not_in_allowlist" };
  }
  return { safe: true };
}

export function resolveSafeFilePath(baseDir: string, requestedName: string): string | null {
  const resolvedBase = path.resolve(baseDir);
  if (!requestedName || requestedName.includes("\0") || requestedName.includes("..")) return null;
  const resolved = path.resolve(resolvedBase, path.basename(requestedName));
  if (!resolved.startsWith(resolvedBase + path.sep)) return null;
  return resolved;
}

// ---------------------------------------------------------------------------
// 6. Magic Bytes File Upload Inspector (ignores spoofed extensions)
// ---------------------------------------------------------------------------
export function detectMagicByteImageType(buf: Buffer): "png" | "jpeg" | "gif" | "webp" | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return "png";
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  // GIF: 47 49 46 38
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return "gif";
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) return "webp";
  return null;
}

// ---------------------------------------------------------------------------
// 7. Log Redaction & Masking
// ---------------------------------------------------------------------------
export function redactSecretsInText(text: string): string {
  return String(text || "")
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/AQ\.[0-9A-Za-z._-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED_TOKEN]")
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, "[REDACTED_CARD]")
    .replace(/(password|pin|secret|token|authorization)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]");
}

// ---------------------------------------------------------------------------
// 8. Webhook HMAC-SHA256 + Timestamp / Nonce Replay Protection
// ---------------------------------------------------------------------------
export function verifyWebhookHmac(
  rawBody: string,
  signatureHex: string,
  timestampMs: number,
  nonce: string,
  secret: string,
  seenNonces: Map<string, number>,
  maxSkewMs = 5 * 60_000
): { ok: boolean; reason?: string } {
  const now = Date.now();
  if (!Number.isFinite(timestampMs) || Math.abs(now - timestampMs) > maxSkewMs) {
    return { ok: false, reason: "timestamp_expired" };
  }
  const cleanNonce = String(nonce || "").trim();
  if (cleanNonce.length < 8) return { ok: false, reason: "invalid_nonce" };
  // Prune expired nonces
  for (const [k, exp] of seenNonces.entries()) {
    if (now > exp) seenNonces.delete(k);
  }
  if (seenNonces.has(cleanNonce)) return { ok: false, reason: "replay_detected" };
  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(`${timestampMs}.${cleanNonce}.${rawBody}`)
    .digest("hex");
  const sigBuf = Buffer.from(String(signatureHex || "").trim(), "hex");
  const expBuf = Buffer.from(expectedHex, "hex");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, reason: "signature_mismatch" };
  }
  seenNonces.set(cleanNonce, now + maxSkewMs);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 9. Adaptive Proof-of-Work Challenge (SHA-256 leading zeros)
// ---------------------------------------------------------------------------
export function createPowChallenge(difficulty = 3): { challenge: string; difficulty: number; expiresAtMs: number } {
  return {
    challenge: crypto.randomBytes(16).toString("hex"),
    difficulty: Math.max(1, Math.min(5, difficulty)),
    expiresAtMs: Date.now() + 2 * 60_000,
  };
}

export function verifyPowSolution(challenge: string, nonce: string, difficulty: number): boolean {
  if (!challenge || !nonce) return false;
  const prefix = "0".repeat(Math.max(1, Math.min(5, difficulty)));
  const digest = crypto.createHash("sha256").update(`${challenge}:${nonce}`).digest("hex");
  return digest.startsWith(prefix);
}

// ---------------------------------------------------------------------------
// 10. Cookie Parsing Helper
// ---------------------------------------------------------------------------
export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}
