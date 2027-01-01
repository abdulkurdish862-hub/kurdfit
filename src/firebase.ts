import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, getToken, type AppCheck } from "firebase/app-check";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { doc, getDocFromServer, getFirestore, initializeFirestore, type Firestore } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  // CRITICAL: Always pass the explicit Enterprise firestoreDatabaseId from config.
  // Force HTTP long-polling so restrictive networks, mobile carriers, VPNs, proxies,
  // and sandboxed iframes never stall for 10s on WebChannel streaming.
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 20 },
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// Optional Web Firebase App Check (reCAPTCHA Enterprise).
// Fails open cleanly when no site key is configured so local/staging testing never breaks.
const rawRecaptchaKey = (
  (typeof import.meta !== "undefined" ? import.meta.env?.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY : "") ||
  (firebaseConfig as { recaptchaSiteKey?: string }).recaptchaSiteKey ||
  ""
).trim();

let webAppCheck: AppCheck | null = null;
let appCheckWarned = false;

export function isWebAppCheckConfigured(): boolean {
  return rawRecaptchaKey.length >= 10;
}

export function initializeWebAppCheck(): AppCheck | null {
  if (typeof window === "undefined") return null;
  if (webAppCheck) return webAppCheck;
  if (!isWebAppCheckConfigured()) {
    if (import.meta.env?.DEV && !appCheckWarned) {
      appCheckWarned = true;
      console.warn(
        "[KurdFit] Web App Check is not configured yet (missing VITE_RECAPTCHA_ENTERPRISE_SITE_KEY / recaptchaSiteKey). Requests will continue without X-Firebase-AppCheck header."
      );
    }
    return null;
  }
  try {
    webAppCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(rawRecaptchaKey),
      isTokenAutoRefreshEnabled: true,
    });
    return webAppCheck;
  } catch (err) {
    if (!appCheckWarned) {
      appCheckWarned = true;
      console.warn("[KurdFit] Could not initialize Web App Check:", err instanceof Error ? err.message : String(err));
    }
    return null;
  }
}

export async function getAppCheckToken(): Promise<string | null> {
  const instance = initializeWebAppCheck();
  if (!instance) return null;
  try {
    const result = await getToken(instance, false);
    return result?.token || null;
  } catch (err) {
    if (import.meta.env?.DEV) {
      console.warn("[KurdFit] App Check token fetch failed:", err instanceof Error ? err.message : String(err));
    }
    return null;
  }
}

// Kick off non-blocking initialization in browser environments
if (typeof window !== "undefined") {
  initializeWebAppCheck();
}

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export function isFirestoreOfflineError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes("the client is offline") ||
    msg.includes("could not reach cloud firestore") ||
    msg.includes("unavailable") ||
    msg.includes("deadline-exceeded") ||
    msg.includes("firestore_offline")
  );
}

async function probeFirestoreRestReachability(): Promise<boolean> {
  if (typeof fetch !== "function") return false;
  const projectId = (firebaseConfig.projectId || "").trim();
  const databaseId = (firebaseConfig.firestoreDatabaseId || "").trim();
  const apiKey = (firebaseConfig.apiKey || "").trim();
  if (!projectId || !databaseId || !apiKey) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/test/connection?key=${encodeURIComponent(apiKey)}`,
      { method: "GET", signal: controller.signal }
    );
    // 200, 403 (PERMISSION_DENIED), and 404 all confirm Firestore is live and reachable
    return res.status === 200 || res.status === 403 || res.status === 404;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function testConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;

  if (!firebaseConfig.projectId || !firebaseConfig.firestoreDatabaseId || firebaseConfig.projectId === "remixed-project-id") {
    console.error("Please check your Firebase configuration.");
    return false;
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    console.warn("[KurdFit] Browser appears offline; Firestore will sync automatically once reconnected.");
    return false;
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await getDocFromServer(doc(db, "test", "connection"));
      return true;
    } catch (error) {
      if (!isFirestoreOfflineError(error)) {
        // Permission denied / not-found proves the server responded online and enforced rules
        return true;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        continue;
      }
      // Check HTTPS REST directly before blaming Firebase config
      const restReachable = await probeFirestoreRestReachability();
      if (restReachable) {
        console.warn(
          "[KurdFit] Firestore streaming timed out on this network, but the Firestore database responded normally over HTTPS. Long-polling fallback is enabled."
        );
        return true;
      }
      if (typeof navigator === "undefined" || navigator.onLine !== false) {
        console.error("Please check your Firebase configuration.");
      }
      return false;
    }
  }
  return true;
}

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
