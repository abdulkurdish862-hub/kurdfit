/**
 * Capacitor configuration for packaging Kurd Fit into a hardened Android APK/AAB.
 *
 * - Runs the built Vite web bundle (`dist/`) over HTTPS scheme (`https://localhost`)
 *   so root-relative assets (`/assets/aistudio/...`, `/src/assets/...`) and
 *   Service Workers / Firebase Auth work identically on physical Android devices.
 * - Cleartext HTTP traffic and mixed content are strictly disabled.
 * - Zero API keys are embedded here; point `VITE_API_BASE_URL` at your HTTPS
 *   backend / Firebase Functions domain per build flavor (staging vs. prod).
 */
const config = {
  appId: "com.kurdfit.app",
  appName: "Kurd Fit",
  webDir: "dist",
  bundledWebRuntime: false,
  server: {
    androidScheme: "https",
    hostname: "localhost",
    cleartext: false,
    allowNavigation: [
      "studied-network-2g33w.firebaseapp.com",
      "studied-network-2g33w.web.app",
      "accounts.google.com",
      "apis.google.com",
      "*.cloudfunctions.net",
      "*.run.app",
    ],
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: "#FFFFFF",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#0B0D0C",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#FFFFFF",
    },
  },
};

export default config;
