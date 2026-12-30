import test from "node:test";
import assert from "node:assert/strict";
import {
  computeBackoffDelayMs,
  getConfiguredApiBase,
  getLocalizedApiError,
  resolveApiUrl,
  sanitizeApiBase,
} from "./apiClient";

test("sanitizeApiBase enforces HTTPS-only and strips trailing slashes", () => {
  assert.equal(sanitizeApiBase("https://api.kurdfit.app/"), "https://api.kurdfit.app");
  assert.equal(sanitizeApiBase("https://europe-west3-studied-network-2g33w.cloudfunctions.net///"), "https://europe-west3-studied-network-2g33w.cloudfunctions.net");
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

test("getLocalizedApiError returns non-empty messages in ku, ar, and en", () => {
  assert.ok(getLocalizedApiError("ku", "offline").length > 5);
  assert.ok(getLocalizedApiError("ar", "timeout").length > 5);
  assert.ok(getLocalizedApiError("en", "rate_limit").length > 5);
});
