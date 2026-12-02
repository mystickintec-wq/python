import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  CACHE_SIZE_UNLIMITED,
  doc,
  enableNetwork,
  getDoc,
  getDocFromCache,
  getDocFromServer,
  getDocs,
  getDocsFromCache,
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
  type Query,
  type QuerySnapshot,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export type OfflinePersistenceMode = 'indexeddb-multi-tab' | 'memory-fallback';

export interface OfflinePersistenceState {
  enabled: boolean;
  mode: OfflinePersistenceMode;
  reason?: string;
}

const app = initializeApp(firebaseConfig);
export const firebaseApp = app;

let persistenceState: OfflinePersistenceState = {
  enabled: false,
  mode: 'memory-fallback',
};

function createFirestoreWithOfflinePersistence(): Firestore {
  const databaseId = firebaseConfig.firestoreDatabaseId;
  const supportsIndexedDb =
    typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';

  if (supportsIndexedDb) {
    try {
      const instance = initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
            cacheSizeBytes: CACHE_SIZE_UNLIMITED,
          }),
        },
        databaseId
      );
      persistenceState = {
        enabled: true,
        mode: 'indexeddb-multi-tab',
      };
      return instance;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // If Firestore was already initialized (e.g., module reload), reuse the existing instance
      if (message.toLowerCase().includes('already been called')) {
        persistenceState = {
          enabled: true,
          mode: 'indexeddb-multi-tab',
          reason: 'Reused existing persistent Firestore instance',
        };
        return getFirestore(app, databaseId);
      }
      persistenceState = {
        enabled: false,
        mode: 'memory-fallback',
        reason: message,
      };
      console.warn(
        'Firestore IndexedDB offline persistence unavailable; falling back to memory cache:',
        message
      );
    }
  } else {
    persistenceState = {
      enabled: false,
      mode: 'memory-fallback',
      reason: 'IndexedDB unavailable in current runtime environment',
    };
  }

  try {
    return initializeFirestore(app, { localCache: memoryLocalCache() }, databaseId);
  } catch {
    return getFirestore(app, databaseId);
  }
}

export const db: Firestore = createFirestoreWithOfflinePersistence();

export function getFirestoreOfflinePersistenceState(): OfflinePersistenceState {
  return persistenceState;
}

export function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function isOfflineOrNetworkError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('network') ||
    msg.includes('failed to fetch')
  );
}

/**
 * Offline-aware Firestore document read:
 * - When offline, reads directly from the persistent IndexedDB cache without waiting on network timeouts.
 * - When online, reads normally and falls back to persistent cache if a transient network error occurs.
 */
export async function getDocOfflineAware<T = DocumentData>(
  ref: DocumentReference<T>
): Promise<DocumentSnapshot<T>> {
  if (!isNavigatorOnline()) {
    return getDocFromCache(ref);
  }
  try {
    return await getDoc(ref);
  } catch (error) {
    if (isOfflineOrNetworkError(error)) {
      return getDocFromCache(ref);
    }
    throw error;
  }
}

/**
 * Offline-aware Firestore collection/query read:
 * - When offline, reads directly from the persistent IndexedDB cache without waiting on network timeouts.
 * - When online, reads normally and falls back to persistent cache if a transient network error occurs.
 */
export async function getDocsOfflineAware<T = DocumentData>(
  q: Query<T>
): Promise<QuerySnapshot<T>> {
  if (!isNavigatorOnline()) {
    return getDocsFromCache(q);
  }
  try {
    return await getDocs(q);
  } catch (error) {
    if (isOfflineOrNetworkError(error)) {
      return getDocsFromCache(q);
    }
    throw error;
  }
}

export async function ensureFirestoreNetworkEnabled(): Promise<void> {
  if (!isNavigatorOnline()) return;
  try {
    await enableNetwork(db);
  } catch {
    // Ignore transient network re-enable errors
  }
}

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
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
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
      return false;
    }
    return true;
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(fullName: string, email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = fullName.trim().slice(0, 120);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  await sendEmailVerification(cred.user).catch(() => undefined);
  return cred;
}

export async function resetPasswordEmail(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) return;
  return sendEmailVerification(auth.currentUser);
}

export async function logoutUser() {
  return signOut(auth);
}

export async function deleteCurrentAuthUser() {
  if (!auth.currentUser) {
    throw new Error('No authenticated user session found.');
  }
  return deleteUser(auth.currentUser);
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mystickintec@gmail.com';
