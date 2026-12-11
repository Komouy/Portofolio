import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, Firestore } from 'firebase/firestore';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  Auth,
  User
} from 'firebase/auth';
import { Project } from '../types';
import { estimateProjectsStorageBytes } from './projectValidation';

const FIRESTORE_COLLECTION = 'portfolio';
const FIRESTORE_DOC_ID = 'projects';
const FIRESTORE_SAFE_DOC_BYTES = 950 * 1024; // Firestore max doc size is 1 MiB

function getFirebaseConfig() {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || ''
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.projectId);
}

let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;

function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  const cfg = getFirebaseConfig();
  return getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
}

function getDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedDb) {
    cachedDb = getFirestore(app);
  }
  return cachedDb;
}

function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedAuth) {
    cachedAuth = getAuth(app);
  }
  return cachedAuth;
}

export function getCurrentFirebaseUser(): User | null {
  return getFirebaseAuth()?.currentUser ?? null;
}

export function subscribeFirebaseAuth(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInAdminWithGoogle(): Promise<{
  ok: boolean;
  email?: string | null;
  error?: string;
}> {
  const auth = getFirebaseAuth();
  if (!auth) {
    return { ok: false, error: 'Firebase belum dikonfigurasi.' };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, email: cred.user.email };
  } catch (err: any) {
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      return { ok: false, error: 'Login Google dibatalkan.' };
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        ok: false,
        error: 'Domain ini belum diizinkan di Firebase Console → Authentication → Settings → Authorized domains.'
      };
    }
    return { ok: false, error: err?.message || 'Gagal login dengan Google.' };
  }
}

export async function signOutFirebaseAdmin(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export async function fetchProjectsFromFirebase(): Promise<Project[] | null> {
  const db = getDb();
  if (!db) return null;

  const snap = await getDoc(doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID));
  if (!snap.exists()) return null;

  const data = snap.data();
  if (data && Array.isArray(data.items)) {
    return data.items as Project[];
  }
  return null;
}

export async function saveProjectsToFirebase(
  projects: Project[]
): Promise<{ ok: boolean; error?: string }> {
  const db = getDb();
  if (!db) {
    return { ok: false, error: 'Firebase belum dikonfigurasi.' };
  }

  const byteSize = estimateProjectsStorageBytes(projects);
  if (byteSize > FIRESTORE_SAFE_DOC_BYTES) {
    return {
      ok: false,
      error: 'Total data melebihi batas dokumen Firestore (~950 KB). Gunakan link gambar URL eksternal.'
    };
  }

  try {
    await setDoc(doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID), {
      items: projects,
      updatedAt: Date.now()
    });
    return { ok: true };
  } catch (err: any) {
    if (err?.code === 'permission-denied') {
      return {
        ok: false,
        error: 'Izin ditolak Firestore. Login Google dengan akun admin terlebih dahulu.'
      };
    }
    return {
      ok: false,
      error: err?.message || 'Gagal menyimpan ke Firebase Firestore.'
    };
  }
}
