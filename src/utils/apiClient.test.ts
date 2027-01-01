import test from "node:test";
import assert from "node:assert/strict";
import {
  apiFetch,
  classifyApiFailure,
  computeBackoffDelayMs,
  getConfiguredApiBase,
  getLocalizedApiError,
  resolveApiUrl,
  sanitizeApiBase,
} from "./apiClient";

test("sanitizeApiBase enforces HTTPS-only and strips trailing slashes", () => {
  assert.equal(sanitizeApiBase("https://api.kurdfit.app/"), "https://api.kurdfit.app");
  assert.equal(
    sanitizeApiBase("https://europe-west3-studied-network-2g33w.cloudfunctions.net///"),
    "https://europe-west3-studied-network-2g33w.cloudfunctions.net"
  );
  assert.equal(sanitizeApiBase("http://insecure.example.com"), "");
  assert.equal(sanitizeApiBase("javascript:alert(1)"), "");
  assert.equal(sanitizeApiBase(""), "");
});

test("resolveApiUrl prefers valid HTTPS stored override, then envBase, else relative path", () => {
  assert.equal(
    resolveApiUrl("/api/health", {
      envBase: "https://staging.kurdfit.app",
      storedBase: "https://prod.kurdfit.app/",
    }),
    "https://prod.kurdfit.app/api/health"
  );
  assert.equal(
    resolveApiUrl("api/ai/chat", {
      envBase: "https://staging.kurdfit.app/",
      storedBase: "http://blocked-cleartext.local",
    }),
    "https://staging.kurdfit.app/api/ai/chat"
  );
  assert.equal(resolveApiUrl("/api/health", { envBase: "", storedBase: null }), "/api/health");
  assert.equal(getConfiguredApiBase({ envBase: "http://bad", storedBase: null }), "");
});

test("computeBackoffDelayMs stays bounded and deterministic with custom RNG", () => {
  assert.equal(computeBackoffDelayMs(1, () => 0.5), 175);
  assert.equal(computeBackoffDelayMs(2, () => 0.5), 350);
  assert.equal(computeBackoffDelayMs(10, () => 0.99), 3960);
});

test("classifyApiFailure distinguishes auth, 404, 429, 5xx, timeout, offline, missing key, and CORS/network", () => {
  assert.equal(classifyApiFailure(0, undefined, true, false), "offline");
  assert.equal(classifyApiFailure(0, undefined, false, true), "timeout");
  assert.equal(classifyApiFailure(504, "AI_TIMEOUT"), "timeout");
  assert.equal(classifyApiFailure(503, "API_KEY_MISSING"), "api_key_missing");
  assert.equal(classifyApiFailure(401), "auth_appcheck");
  assert.equal(classifyApiFailure(403), "auth_appcheck");
  assert.equal(classifyApiFailure(404), "not_found");
  assert.equal(classifyApiFailure(429), "rate_limit");
  assert.equal(classifyApiFailure(502), "server_error");
  assert.equal(classifyApiFailure(0), "cors_or_network");
});

test("getLocalizedApiError returns non-empty messages in ku, ar, and en for every error kind", () => {
  const kinds = [
    "offline",
    "cors_or_network",
    "auth_appcheck",
    "not_found",
    "rate_limit",
    "timeout",
    "api_key_missing",
    "server_error",
  ] as const;
  for (const kind of kinds) {
    assert.ok(getLocalizedApiError("ku", kind).length > 5);
    assert.ok(getLocalizedApiError("ar", kind).length > 5);
    assert.ok(getLocalizedApiError("en", kind).length > 5);
  }
});

test("apiFetch deduplicates concurrent identical in-flight requests and clones responses", async () => {
  let callCount = 0;
  const mockFetch = (async () => {
    callCount += 1;
    await new Promise((r) => setTimeout(r, 25));
    return new Response(JSON.stringify({ ok: true, count: callCount }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  const [r1, r2] = await Promise.all([
    apiFetch("/api/health", { fetchImpl: mockFetch, skipAuth: true, skipAppCheck: true, maxRetries: 0 }),
    apiFetch("/api/health", { fetchImpl: mockFetch, skipAuth: true, skipAppCheck: true, maxRetries: 0 }),
  ]);

  assert.equal(callCount, 1);
  assert.deepEqual(await r1.json(), { ok: true, count: 1 });
  assert.deepEqual(await r2.json(), { ok: true, count: 1 });
});
