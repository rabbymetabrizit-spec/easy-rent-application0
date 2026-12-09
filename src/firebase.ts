import {initializeApp} from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {doc, getDocFromServer, getFirestore} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const USERNAME_SIGNIN_STORAGE_KEY = 'leaseflow_username_for_signin';
export const MAIN_ADMIN_USERNAME = 'rabbyhasan9868';
export const MAIN_ADMIN_DEFAULT_PASSWORD = '986801';
export const AUTH_EMAIL_DOMAIN = 'auth.leaseflow.app';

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
  path: string | null,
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_.-]/g, '');
}

export function isValidUsername(username: string): boolean {
  const clean = normalizeUsername(username);
  return /^[a-z0-9][a-z0-9_.-]{2,31}$/.test(clean);
}

export function isValidSixDigitPassword(password: string): boolean {
  return /^\d{6}$/.test(password.trim());
}

export function usernameToInternalEmail(username: string): string {
  const clean = normalizeUsername(username);
  if (!clean) return '';
  if (clean.includes('@')) return clean;
  return `${clean}@${AUTH_EMAIL_DOMAIN}`;
}

export function internalEmailToUsername(email: string | null | undefined): string {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return '';
  const suffix = `@${AUTH_EMAIL_DOMAIN}`;
  if (clean.endsWith(suffix)) {
    return clean.slice(0, -suffix.length);
  }
  return clean;
}

export function getSavedSignInUsername(): string {
  try {
    return localStorage.getItem(USERNAME_SIGNIN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveSignInUsername(username: string): void {
  try {
    localStorage.setItem(USERNAME_SIGNIN_STORAGE_KEY, normalizeUsername(username));
  } catch {
    // ignore storage errors
  }
}

export function clearSavedSignInUsername(): void {
  try {
    localStorage.removeItem(USERNAME_SIGNIN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function signInUsernamePassword(
  username: string,
  password: string,
): Promise<User> {
  const cleanUsername = normalizeUsername(username);
  const cleanPassword = password.trim();

  if (!isValidUsername(cleanUsername)) {
    throw new Error('Username must be 3–32 characters (letters, numbers, ., _, -).');
  }
  if (!isValidSixDigitPassword(cleanPassword)) {
    throw new Error('Password must be exactly 6 digits.');
  }

  const internalEmail = usernameToInternalEmail(cleanUsername);
  try {
    const cred = await signInWithEmailAndPassword(auth, internalEmail, cleanPassword);
    saveSignInUsername(cleanUsername);
    return cred.user;
  } catch (err) {
    const code = (err as {code?: string})?.code || '';
    const canBootstrapMain =
      cleanUsername === MAIN_ADMIN_USERNAME &&
      cleanPassword === MAIN_ADMIN_DEFAULT_PASSWORD &&
      (code === 'auth/user-not-found' || code === 'auth/invalid-credential');

    if (canBootstrapMain) {
      try {
        const created = await createUserWithEmailAndPassword(
          auth,
          internalEmail,
          MAIN_ADMIN_DEFAULT_PASSWORD,
        );
        await updateProfile(created.user, {displayName: 'Main Admin'}).catch(() => {});
        saveSignInUsername(cleanUsername);
        return created.user;
      } catch (createErr) {
        const createCode = (createErr as {code?: string})?.code || '';
        if (createCode === 'auth/email-already-in-use') {
          throw new Error('Invalid username or 6-digit password.');
        }
        throw createErr;
      }
    }

    if (
      code === 'auth/user-not-found' ||
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential'
    ) {
      throw new Error('Invalid username or 6-digit password.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Too many login attempts. Please wait a minute and try again.');
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is disabled in Firebase Console. Enable Email/Password in Authentication -> Sign-in method.',
      );
    }
    throw err;
  }
}

export async function signUpUsernamePassword(
  fullName: string,
  username: string,
  password: string,
): Promise<User> {
  const cleanName = fullName.trim().slice(0, 80);
  const cleanUsername = normalizeUsername(username);
  const cleanPassword = password.trim();

  if (cleanName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (!isValidUsername(cleanUsername)) {
    throw new Error('Username must be 3–32 characters (letters, numbers, ., _, -).');
  }
  if (!isValidSixDigitPassword(cleanPassword)) {
    throw new Error('Password must be exactly 6 digits.');
  }

  const internalEmail = usernameToInternalEmail(cleanUsername);
  try {
    const cred = await createUserWithEmailAndPassword(auth, internalEmail, cleanPassword);
    await updateProfile(cred.user, {displayName: cleanName}).catch(() => {});
    saveSignInUsername(cleanUsername);
    return cred.user;
  } catch (err) {
    const code = (err as {code?: string})?.code || '';
    if (code === 'auth/email-already-in-use') {
      throw new Error('This username is already taken. Please sign in or choose another.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Too many attempts. Please wait a minute and try again.');
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is disabled in Firebase Console. Enable Email/Password in Authentication -> Sign-in method.',
      );
    }
    throw err;
  }
}

export async function updateAccountSixDigitPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Please sign in again before changing your password.');
  }
  const cleanCurrent = currentPassword.trim();
  const cleanNext = newPassword.trim();

  if (!isValidSixDigitPassword(cleanCurrent) || !isValidSixDigitPassword(cleanNext)) {
    throw new Error('Both current and new passwords must be exactly 6 digits.');
  }
  if (cleanCurrent === cleanNext) {
    throw new Error('New 6-digit password must be different from your current password.');
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, cleanCurrent);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, cleanNext);
  } catch (err) {
    const code = (err as {code?: string})?.code || '';
    if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
      throw new Error('Current 6-digit password is incorrect.');
    }
    if (code === 'auth/too-many-requests') {
      throw new Error('Too many attempts. Please wait a minute and try again.');
    }
    throw err;
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}
