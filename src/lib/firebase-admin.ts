import { getApps, initializeApp, cert, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const CONFIG_COLLECTION = "config";
const CONFIG_DOC_ID = "settings";
const DEFAULT_ADMIN_EMAILS = ["micah.mccollum@storesight.com"];

let adminApp: App | null = null;

function getAdminApp(): App {
  if (adminApp) return adminApp;
  const key = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!key) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_KEY is not set. Add your Firebase service account JSON string to env."
    );
  }
  let credentials: object;
  try {
    credentials = JSON.parse(key) as object;
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY is not valid JSON.");
  }
  if (getApps().length > 0) {
    adminApp = getApps()[0] as App;
    return adminApp;
  }
  adminApp = initializeApp({ credential: cert(credentials as Record<string, string>) });
  return adminApp;
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminFirestore() {
  return getFirestore(getAdminApp());
}

export async function getAdminEmailsFromConfig(): Promise<string[]> {
  const firestore = getAdminFirestore();
  const ref = firestore.collection(CONFIG_COLLECTION).doc(CONFIG_DOC_ID);
  const snap = await ref.get();
  const data = snap.data();
  const list = data?.adminEmails;
  if (Array.isArray(list) && list.length > 0) {
    return list as string[];
  }
  return [...DEFAULT_ADMIN_EMAILS];
}

/** Adds an email to adminEmails in config if not already present. */
export async function addAdminEmailToConfig(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;
  const firestore = getAdminFirestore();
  const ref = firestore.collection(CONFIG_COLLECTION).doc(CONFIG_DOC_ID);
  const current = await getAdminEmailsFromConfig();
  if (current.some((e) => e.trim().toLowerCase() === normalized)) return;
  await ref.set({ adminEmails: [...current, email.trim()] }, { merge: true });
}

export async function verifyIdTokenAndGetEmail(idToken: string): Promise<string | null> {
  try {
    const auth = getAdminAuth();
    const decoded = await auth.verifyIdToken(idToken);
    const email = decoded.email;
    return typeof email === "string" ? email : null;
  } catch {
    return null;
  }
}
