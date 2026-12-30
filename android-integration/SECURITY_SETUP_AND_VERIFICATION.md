# Kurd Fit — Hardened Android + Firebase Functions v2 + Gemini Proxy Guide

This architecture keeps `GEMINI_API_KEY` exclusively in Google Cloud Secret Manager and rejects unauthorized, unauthenticated, or repackaged APK callers via Firebase App Check (Play Integrity) and atomic Firestore rate limiting.

---

## 1. Secret Manager & Firebase Functions v2 Setup

```bash
# 1. Authenticate and target the Kurd Fit Firebase project
firebase login
firebase use studied-network-2g33w

# 2. Store GEMINI_API_KEY exclusively in Secret Manager (never in code or gradle.properties)
firebase functions:secrets:set GEMINI_API_KEY

# 3. Verify the secret exists (value is never printed)
firebase functions:secrets:access GEMINI_API_KEY --version=latest > /dev/null && echo "Secret ready"

# 4. Install & build Functions v2 TypeScript proxy
cd firebase-functions
npm install
npm run build

# 5. Deploy only the hardened proxy functions
firebase deploy --only functions:doctorChatProxy,functions:analyzeMealProxy
```

### Required Firestore Rules for Internal Rate-Limit & Idempotency Collections
Add these deny-all client rules inside `firestore.rules` (Admin SDK inside Functions bypasses client rules safely):

```javascript
match /serverRateLimits/{docId} {
  allow read, write: if false;
}
match /serverIdempotency/{docId} {
  allow read, write: if false;
}
```

---

## 2. Firebase App Check (Play Integrity) on Android

1. In Firebase Console -> **App Check** -> **Apps** -> select the Android package (`com.kurdfit.app`).
2. Register **Play Integrity** and paste the SHA-256 fingerprint from **Google Play Console -> App signing**.
3. Set token TTL to **1 hour** (default recommended balance).
4. In **App Check -> APIs**, enable **Enforcement** for **Cloud Functions**.
5. Call `GeminiProxyClient.initAppCheck()` once inside `Application.onCreate()`.
   - For local emulator/debug builds only, use `DebugAppCheckProviderFactory` inside a `BuildConfig.DEBUG`-gated source set (never ship debug providers in release AABs).

### Gradle Dependencies (`app/build.gradle.kts`)
```kotlin
dependencies {
    implementation(platform("com.google.firebase:firebase-bom:33.x.x"))
    implementation("com.google.firebase:firebase-auth")
    implementation("com.google.firebase:firebase-functions")
    implementation("com.google.firebase:firebase-appcheck-playintegrity")
    // NO Gemini SDK dependency in the Android client!
}
```

---

## 3. Cold-Start, Concurrency & Anomaly Alerting

- `doctorChatProxy`: `minInstances: 1`, `maxInstances: 20`, `memory: "512MiB"`, `concurrency: 40`, `timeoutSeconds: 60`
- `analyzeMealProxy`: `minInstances: 0`, `maxInstances: 10`, `memory: "512MiB"`, `concurrency: 20`, `timeoutSeconds: 60`, `consumeAppCheckToken: true`
- Cloud Monitoring alert policy: filter structured logs with `jsonPayload.anomaly=true` (fires on missing App Check, burst rate limits, daily quota hits, or upstream failures — without ever logging prompts, images, or PII).

---

## 4. Verification Checklist

### A. APK / AAB Zero-Key Inspection
Run against your release `.apk` or unzipped `.aab`:
```bash
# Must return ZERO matches in DEX, resources, and assets
unzip -p app-release.apk classes*.dex resources.arsc 'assets/*' \
  | strings \
  | grep -E 'AIza[0-9A-Za-z_-]{35}|GEMINI_API_KEY|generativelanguage\.googleapis\.com' \
  && echo "FAIL: Key/endpoint found!" \
  || echo "PASS: Zero Gemini keys or direct endpoints in APK."
```

### B. Unauthenticated & Missing App Check Rejection (`curl`)
```bash
curl -i -X POST \
  "https://europe-west3-studied-network-2g33w.cloudfunctions.net/doctorChatProxy" \
  -H "Content-Type: application/json" \
  -d '{"data":{"prompt":"test","language":"en","dialect":"sorani","deviceId":"testdevice1","idempotencyKey":"test-idem-0001"}}'
# Expected: HTTP 401/403 (App Check token missing / unauthenticated)
```

### C. Rate-Limit & Daily Quota Atomic Test
1. Send **13 rapid calls** with the same authenticated user + valid App Check token and unique `idempotencyKey` values within 60 seconds.
2. Confirm calls 1–12 succeed and call 13 returns `RESOURCE_EXHAUSTED` with the localized Kurdish/Arabic/English cooldown message.
3. Replay call 1 with the exact same `idempotencyKey` -> confirm `replayed: true` is returned without calling Gemini or double-charging quota.

### D. Offline / Timeout / Backoff UX Test
1. Toggle Airplane Mode on Android and send a message -> confirm `ProxyResult.Failure("offline", ...)` displays the localized Kurdish/English banner with zero crash.
2. Simulate a transient `503` / `DEADLINE_EXCEEDED` in the emulator -> confirm exponential backoff with jitter retries up to 3 attempts and falls back cleanly if upstream remains down.
