# Kurd Fit — Android APK & Google Play AAB Build, Sign, and Verify Guide

> **Container Note:** Java, Gradle, Android SDK/NDK, and Capacitor CLI are **not** installed inside the cloud web workspace, so the final `.apk` / `.aab` binary cannot be compiled here. Run the commands below on your local machine (with Android Studio / JDK 17 / Android SDK 35) **or** trigger the ready-made GitHub Actions workflow at `.github/workflows/android-apk.yml`.

---

## 1. Architecture & Asset Guarantee

| Layer | Location | Packaged into APK? |
| --- | --- | --- |
| Web App (React + Vite + Tailwind) | `src/` -> `dist/` | Yes (`https://localhost`) |
| AI Studio Static Assets (`cloudee.avatar.json`, etc.) | `public/assets/aistudio/` -> `dist/assets/aistudio/` | Yes |
| Bundled Dish Images & Media | `src/assets/` -> `dist/src/assets/` | Yes (copied by `vite.config.ts`) |
| API Client (HTTPS-only, Auth, timeout, retry/backoff) | `src/utils/apiClient.ts` | Yes (zero API keys) |
| Gemini Backend Proxy (Firebase Functions v2) | `firebase-functions/src/index.ts` | **No** (stays server-side) |
| Native Android Gemini Client Reference | `android-integration/GeminiProxyClient.kt` | Optional native helper (zero keys) |
| Python Reference Script | `python/all_exercises_tracker.py` | **No** |

- **Zero secrets in the APK:** `GEMINI_API_KEY` lives exclusively in Firebase / Google Cloud Secret Manager. Neither `dist/`, `capacitor.config.ts`, nor `app.build.gradle.kts` contains any AI API key or hardcoded backend URL.
- **HTTPS-only WebView:** `capacitor.config.ts`, `network_security_config.xml`, and `AndroidManifest.permissions.xml` disable cleartext HTTP traffic and mixed content.

---

## 2. Prerequisites (Local Machine)

- Node.js 22+
- JDK 17 (Temurin or Android Studio JBR)
- Android SDK Platform 35, Build Tools 35.0.0, NDK `27.1.12297006`
- Firebase project `studied-network-2g33w` with:
  1. Android app registered for `com.kurdfit.app` (prod) and `com.kurdfit.app.staging` (staging).
  2. `google-services.json` downloaded from Firebase Console (kept **outside** Git; `.gitignore` blocks it).
  3. **App Check (Play Integrity)** enabled for both package names, plus debug token registered for local debug builds.
  4. **Firebase Functions v2** deployed with `GEMINI_API_KEY` in Secret Manager (see `android-integration/SECURITY_SETUP_AND_VERIFICATION.md`).
  5. **CORS allowlist** on your HTTPS backend (`ALLOWED_ORIGINS` env var) matching `https://localhost` and `capacitor://localhost` (already enabled in `server.ts`).

---

## 3. Generate a Release Keystore (Strictly Outside Git)

Run this **once** and store the keystore in a secure folder **outside** this repository (and back it up in a password manager):

```bash
keytool -genkeypair -v \
  -keystore "$HOME/secrets/kurdfit-release.jks" \
  -alias kurdfit-release \
  -keyalg RSA -keysize 4096 -validity 10000
```

Create `$HOME/secrets/kurdfit-keystore.properties` (never commit this file):

```properties
storeFile=/absolute/path/to/secrets/kurdfit-release.jks
storePassword=YOUR_STRONG_STORE_PASSWORD
keyAlias=kurdfit-release
keyPassword=YOUR_STRONG_KEY_PASSWORD
```

Point Gradle to it via environment variable:

```bash
export KURDFIT_KEYSTORE_PROPS="$HOME/secrets/kurdfit-keystore.properties"
```

---

## 4. Exact CLI Build Commands

### A. Build the Web Bundle for Your Flavor (Zero Secret Keys)

**Staging:**
```bash
npm ci
npx tsx --test src/utils/*.test.ts
VITE_API_BASE_URL="https://YOUR-STAGING-HTTPS-ENDPOINT" npm run build
```

**Production:**
```bash
npm ci
npx tsx --test src/utils/*.test.ts
VITE_API_BASE_URL="https://YOUR-PROD-HTTPS-ENDPOINT" npm run build
```

Verify static assets exist in `dist/`:
```bash
ls -la dist/assets/aistudio
```

### B. Generate & Sync the Capacitor Android Shell

```bash
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
```

### C. Copy Hardened Security & Gradle Configs

```bash
mkdir -p android/app/src/main/res/xml
cp android-packaging/network_security_config.xml android/app/src/main/res/xml/network_security_config.xml
cp android-packaging/app.build.gradle.kts android/app/build.gradle.kts
cp android-packaging/proguard-rules.pro android/app/proguard-rules.pro
cp "$HOME/secrets/google-services.json" android/app/google-services.json
```

Merge the minimal permissions and `<application>` attributes from `android-packaging/AndroidManifest.permissions.xml` into `android/app/src/main/AndroidManifest.xml`:
- `INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA`, `RECORD_AUDIO`, `POST_NOTIFICATIONS`
- `android:allowBackup="false"`
- `android:fullBackupContent="false"`
- `android:usesCleartextTraffic="false"`
- `android:networkSecurityConfig="@xml/network_security_config"`

### D. Compile Debug APK, Signed Release APK, and Google Play AAB

```bash
cd android
chmod +x gradlew

# 1. Staging Debug APK
./gradlew assembleStagingDebug \
  -PSTAGING_API_BASE_URL="https://YOUR-STAGING-HTTPS-ENDPOINT"

# 2. Production Signed Release APK
./gradlew assembleProdRelease \
  -PPROD_API_BASE_URL="https://YOUR-PROD-HTTPS-ENDPOINT"

# 3. Production Signed Google Play App Bundle (AAB)
./gradlew bundleProdRelease \
  -PPROD_API_BASE_URL="https://YOUR-PROD-HTTPS-ENDPOINT"
```

Outputs:
- Debug APK: `android/app/build/outputs/apk/staging/debug/app-staging-debug.apk`
- Signed Release APK: `android/app/build/outputs/apk/prod/release/app-prod-release.apk`
- Signed Google Play AAB: `android/app/build/outputs/bundle/prodRelease/app-prod-release.aab`

---

## 5. GitHub Actions CI Build (Alternative to Local Android Studio)

Configure these in **GitHub Repo Settings → Secrets and variables → Actions**:
- **Variables:** `STAGING_API_BASE_URL`, `PROD_API_BASE_URL` (HTTPS URLs only)
- **Secrets:**
  - `ANDROID_GOOGLE_SERVICES_JSON_BASE64` (`base64 -w0 google-services.json`)
  - For signed release builds:
    - `KURDFIT_KEYSTORE_BASE64` (`base64 -w0 kurdfit-release.jks`)
    - `KURDFIT_KEYSTORE_PASSWORD`
    - `KURDFIT_KEY_ALIAS`
    - `KURDFIT_KEY_PASSWORD`

Then run **Actions → Build Android APK & AAB → Run workflow** and choose flavor (`staging` / `prod`) and output (`debug` / `release-apk` / `play-aab`).

---

## 6. Verification Checklist (Before Distributing)

1. **Secret Leak Scan (Required):**
   ```bash
   FIREBASE_PUBLIC_KEY=$(node -e 'const c=require("./firebase-applet-config.json"); console.log(c.apiKey || "");')

   # Confirm zero GEMINI_API_KEY references or unexpected AIza keys inside the APK JS bundle
   unzip -p android/app/build/outputs/apk/prod/release/app-prod-release.apk "assets/public/assets/*.js" \
     | grep -oE 'AIza[0-9A-Za-z_-]{30,}|GEMINI_API_KEY' | sort -u | grep -vxF "$FIREBASE_PUBLIC_KEY" \
     && echo "FAIL: Secret key leaked!" || echo "PASS: Zero secret keys in APK JS bundle"

   # Scan binary strings (optional extra check)
   strings android/app/build/outputs/apk/prod/release/app-prod-release.apk | grep -E 'GEMINI_API_KEY' \
     && echo "FAIL: Key reference leaked!" || echo "PASS: Clean"
   ```
   *(Note: The single Firebase Web `apiKey` from `firebase-applet-config.json` and Android `google-services.json` is an intentionally public project identifier—restrict it by Android package + SHA-256 fingerprint and HTTP referrer in Google Cloud Console. `GEMINI_API_KEY` must never appear anywhere.)*

2. **Install & Test on a Physical Android Device:**
   ```bash
   adb install -r android/app/build/outputs/apk/prod/release/app-prod-release.apk
   ```
   - Verify Google Sign-In works with your release SHA-1 & SHA-256 fingerprints registered in Firebase Console.
   - Verify `cloudee.avatar.json` and Kurdish dish images load from `https://localhost/assets/aistudio/...` and `https://localhost/src/assets/...`.
   - Test an AI call (Doctor / Gym / Food Analysis) and confirm HTTP 200 over HTTPS with `Authorization: Bearer <token>` and App Check Play Integrity enabled (no CORS errors in `adb logcat`).
   - Enable **Airplane Mode** and trigger an API call — confirm the app shows a clear localized Kurdish / Arabic / English error banner instead of crashing.
   - Confirm retry/backoff handles temporary `429` / `503` responses smoothly.
   - Verify camera permission prompt works only when opening the food scanner or pose tracker.

3. **Upload to Google Play Console:**
   - Upload `app-prod-release.aab` to the **Internal Testing** track first to verify Play Integrity App Check on a Play-signed install.

---

## 7. Lockfile Strategy & Reproducible Builds

- This repository ships `.npmrc` (`legacy-peer-deps=true`, `audit=false`, `fund=false`) alongside `bun.lock` so `npm install` and GitHub Actions resolve cleanly without `ERESOLVE` errors between `@firebase/eslint-plugin-security-rules` / `@typescript-eslint/*` and `typescript@7.x`.
- To switch to fully locked npm CI installs, run `npm install --package-lock-only` once locally and commit the generated `package-lock.json` — `.github/workflows/android-apk.yml` automatically detects it and uses `npm ci --legacy-peer-deps`.
- `vite.config.ts` uses `import.meta.dirname` and Rolldown `codeSplitting` groups (`vendor-react`, `vendor-firebase`, `vendor-charts`, `vendor-motion`, `vendor-mediapipe`, `vendor-icons`) for fast, warning-free WebView bundles.

---

## 8. Firebase Billing Budget Alerts & Abuse Protection

1. Open **Google Cloud Console → Billing → Budgets & alerts** for project `studied-network-2g33w`.
2. Create a monthly budget alert (e.g., `$10` / `$25` / `$50`) with email notifications at **50%**, **90%**, and **100%** actual and forecasted spend.
3. In **Firebase Console → App Check**, enforce **Play Integrity** for **Cloud Functions** (`doctorChatProxy`, `analyzeMealProxy`) and keep `GEMINI_API_KEY` exclusively in Secret Manager (`firebase functions:secrets:set GEMINI_API_KEY`).
4. Review and harden `firestore.rules` before broad public release (especially migrating client-managed `tier`, `isPro`, and `freeProUntilIso` upgrades to verified server webhooks/functions).
5. Create a **Cloud Monitoring** log alert filtering `jsonPayload.anomaly=true` to catch burst rate-limit hits, daily quota spikes, or missing App Check tokens without logging any prompts or PII.

