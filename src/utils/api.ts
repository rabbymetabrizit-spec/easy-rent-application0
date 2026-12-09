import {
  collection,
  deleteDoc,
  doc,
  type DocumentReference,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {User} from 'firebase/auth';
import {
  auth,
  clearSavedSignInUsername,
  db,
  getSavedSignInUsername,
  handleFirestoreError,
  internalEmailToUsername,
  isValidSixDigitPassword,
  isValidUsername,
  MAIN_ADMIN_USERNAME,
  normalizeUsername,
  OperationType,
  saveSignInUsername,
  signInUsernamePassword,
  signOutFirebase,
  signUpUsernamePassword,
  updateAccountSixDigitPassword,
  usernameToInternalEmail,
} from '../firebase';
import {bgNordicApartment} from '../themes/themes';
import type {
  AdminWorkspaceInfo,
  CopyAdminSummary,
  DailyActivityPoint,
  FormUrlPrefix,
  InquiryIntent,
  Language,
  MainOverviewStats,
  RentalFormConfig,
  RentalSubmission,
  SavedFormEntry,
  StoreData,
} from '../types/rental';
import {
  formatDateDDMMYYYY,
  getDateKeyYYYYMMDD,
  makeShortFormSlug,
  sanitizeFormSlug,
  shortenAddress,
} from './address';

export const MAIN_ADMIN_EMAIL = usernameToInternalEmail(MAIN_ADMIN_USERNAME);

export function isMainAdminEmail(email: string | null | undefined): boolean {
  const clean = (email || '').trim().toLowerCase();
  return clean === MAIN_ADMIN_EMAIL;
}

export {
  getSavedSignInUsername,
  internalEmailToUsername,
  isValidSixDigitPassword,
  isValidUsername,
  MAIN_ADMIN_USERNAME,
  normalizeUsername,
};
const RESERVED_ADMIN_SLUGS = new Set([
  'main',
  'jsdfjhwaf25jahsdf',
  'api',
  'f',
  'r',
  'p',
  'a',
  'admin',
]);

let activeWorkspaceSlug = 'main';
let activeWorkspaceId = 'main';

export function setActiveWorkspaceSlug(slug: string) {
  activeWorkspaceSlug = slug || 'main';
  if (activeWorkspaceSlug === 'main') {
    activeWorkspaceId = 'main';
  }
}

export function getActiveWorkspaceSlug(): string {
  return activeWorkspaceSlug;
}

export class DuplicateSubmissionError extends Error {
  duplicateField: 'phone' | 'name' | 'both';
  constructor(message: string, duplicateField: 'phone' | 'name' | 'both') {
    super(message);
    this.name = 'DuplicateSubmissionError';
    this.duplicateField = duplicateField;
  }
}

export class UnauthorizedAdminError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedAdminError';
  }
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) {
    return digits.slice(1);
  }
  return digits;
}

export function normalizeClientName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val) {
    return val;
  }
  return new Date().toISOString();
}

function isValidUrlPrefix(v: unknown): v is FormUrlPrefix {
  return v === 'f' || v === 'r' || v === 'p';
}

function isValidHttpUrl(v: string): boolean {
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

async function waitForAuthUser(): Promise<User | null> {
  if (auth.currentUser) return auth.currentUser;
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  return auth.currentUser;
}

export function clearAdminToken(_slug = activeWorkspaceSlug) {
  clearSavedSignInUsername();
}

export async function signOutAdminSession(): Promise<void> {
  clearSavedSignInUsername();
  await signOutFirebase();
}

export async function signInAdminWithUsername(
  params: {username: string; password: string},
  requestedSlug = activeWorkspaceSlug,
): Promise<AdminWorkspaceInfo> {
  await signInUsernamePassword(params.username, params.password);
  return resolveAuthenticatedWorkspaceSession(requestedSlug);
}

export async function signUpCopyAdminWithUsername(params: {
  fullName: string;
  username: string;
  password: string;
}): Promise<AdminWorkspaceInfo> {
  const cleanName = params.fullName.trim().slice(0, 80);
  const cleanUsername = normalizeUsername(params.username);

  if (cleanName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!isValidUsername(cleanUsername)) {
    throw new Error('Username must be 3–32 characters (letters, numbers, ., _, -).');
  }
  if (
    cleanUsername === MAIN_ADMIN_USERNAME ||
    RESERVED_ADMIN_SLUGS.has(cleanUsername)
  ) {
    throw new Error('This username is reserved. Please choose another username.');
  }

  await signUpUsernamePassword(cleanName, cleanUsername, params.password);
  saveSignInUsername(cleanUsername);
  return resolveAuthenticatedWorkspaceSession('main', cleanName);
}

export async function changeAdminSixDigitPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await updateAccountSixDigitPassword(currentPassword, newPassword);
}

async function resolveWorkspaceIdForSlug(slug: string): Promise<string | null> {
  if (!slug || slug === 'main') return 'main';
  try {
    const snap = await getDoc(doc(db, 'workspaceDirectory', slug));
    if (!snap.exists()) return null;
    const data = snap.data() as {workspaceId?: string; isActive?: boolean};
    if (!data.isActive || !data.workspaceId) return null;
    return data.workspaceId;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `workspaceDirectory/${slug}`);
  }
}

async function getActiveWorkspaceId(): Promise<string> {
  if (activeWorkspaceSlug === 'main') {
    activeWorkspaceId = 'main';
    return 'main';
  }
  const resolved = await resolveWorkspaceIdForSlug(activeWorkspaceSlug);
  if (!resolved) throw new UnauthorizedAdminError();
  activeWorkspaceId = resolved;
  return resolved;
}

function sanitizeWorkspaceSlug(raw: string, fallback = 'admin'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  if (!cleaned || cleaned.length < 2) {
    return `${fallback}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return cleaned;
}

function formatOwnerNameFromUsername(usernameOrEmail: string): string {
  const raw = internalEmailToUsername(usernameOrEmail);
  const local = raw.replace(/[._-]+/g, ' ').trim();
  if (!local) return 'Partner Admin';
  return local
    .split(/\s+/)
    .slice(0, 4)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
    .slice(0, 80);
}

async function bootstrapMainWorkspaceIfNeeded(user: User): Promise<void> {
  const email = (user.email || '').trim().toLowerCase();
  if (!isMainAdminEmail(email)) return;

  const mainRef = doc(db, 'workspaces', 'main');
  const existing = await getDoc(mainRef);
  if (!existing.exists()) {
    const batch1 = writeBatch(db);
    batch1.set(mainRef, {
      id: 'main',
      role: 'main',
      ownerName: 'Main Admin',
      ownerUid: user.uid,
      ownerEmail: email,
      slug: 'main',
      defaultUrlPrefix: 'f',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'workspaceDirectory', 'main'), {
      workspaceId: 'main',
      slug: 'main',
      ownerName: 'Main Admin',
      role: 'main',
      isActive: true,
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'admins', user.uid), {
      uid: user.uid,
      email,
      role: 'main',
      createdAt: serverTimestamp(),
    });

    try {
      await batch1.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'workspaces/main');
    }
  }

  // Ensure a single starter listing exists on first setup without risking atomic exists() failure
  const starterId = 'form-wilmington-w3rd';
  const starterSlug = 'w3rd';
  const starterPrivRef = doc(db, 'workspaces', 'main', 'privateForms', starterId);
  const existingFormsCount = await getCountFromServer(
    collection(db, 'workspaces', 'main', 'privateForms'),
  ).catch(() => null);

  if (existingFormsCount && existingFormsCount.data().count === 0) {
    const batch2 = writeBatch(db);
    batch2.set(starterPrivRef, {
      id: starterId,
      slug: starterSlug,
      urlPrefix: 'f',
      workspaceId: 'main',
      fullAddress: '1900 W 3rd St, APT C, Wilmington, DE 19805',
      shortAddress: 'W 3rd St, Wilmington, DE',
      listingLink: 'https://www.zillow.com/homedetails/1900-w-3rd-st-wilmington-de',
      subadminName: 'Elena Vance',
      rentPrice: '$1,450',
      beds: '2',
      baths: '2',
      rentalType: 'Apartment',
      propertyTitle: '2 Beds 2 Baths Apartment',
      themeId: 'nordic-daylight',
      backgroundImage: bgNordicApartment,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch2.set(doc(db, 'publicForms', starterSlug), {
      id: starterId,
      slug: starterSlug,
      urlPrefix: 'f',
      workspaceId: 'main',
      shortAddress: 'W 3rd St, Wilmington, DE',
      listingLink: 'https://www.zillow.com/homedetails/1900-w-3rd-st-wilmington-de',
      subadminName: 'Elena Vance',
      rentPrice: '$1,450',
      beds: '2',
      baths: '2',
      rentalType: 'Apartment',
      propertyTitle: '2 Beds 2 Baths Apartment',
      themeId: 'nordic-daylight',
      backgroundImage: bgNordicApartment,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch2.set(doc(db, 'publicMeta', 'defaultForm'), {
      slug: starterSlug,
      urlPrefix: 'f',
      updatedAt: serverTimestamp(),
    });
    try {
      await batch2.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workspaces/main/privateForms/${starterId}`);
    }
  }
}

async function provisionCopyWorkspaceForAccount(
  user: User,
  email: string,
  preferredFullName?: string,
): Promise<AdminWorkspaceInfo> {
  const username = internalEmailToUsername(email);
  const ownerName =
    (preferredFullName || user.displayName || '').trim().slice(0, 80) ||
    formatOwnerNameFromUsername(username);
  let candidateSlug = sanitizeWorkspaceSlug(username || ownerName || 'partner', 'admin');
  if (RESERVED_ADMIN_SLUGS.has(candidateSlug)) {
    candidateSlug = `${candidateSlug}-${Math.random().toString(36).slice(2, 5)}`;
  }

  const existingDir = await getDoc(doc(db, 'workspaceDirectory', candidateSlug)).catch(() => null);
  if (existingDir?.exists()) {
    candidateSlug = `${candidateSlug.slice(0, 32)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const wsId = `ca-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'workspaces', wsId), {
    id: wsId,
    role: 'copy',
    ownerName,
    ownerUid: user.uid,
    ownerEmail: email,
    slug: candidateSlug,
    defaultUrlPrefix: 'f',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'workspaceDirectory', candidateSlug), {
    workspaceId: wsId,
    slug: candidateSlug,
    ownerName,
    role: 'copy',
    isActive: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${wsId}`);
  }

  activeWorkspaceSlug = candidateSlug;
  activeWorkspaceId = wsId;

  return {
    role: 'copy',
    workspaceId: wsId,
    slug: candidateSlug,
    ownerName,
    ownerEmail: email,
    defaultUrlPrefix: 'f',
  };
}

export async function resolveAuthenticatedWorkspaceSession(
  requestedSlug = activeWorkspaceSlug,
  preferredFullName?: string,
): Promise<AdminWorkspaceInfo> {
  const user = await waitForAuthUser();
  if (!user || !user.email) {
    throw new UnauthorizedAdminError();
  }

  const email = user.email.trim().toLowerCase();

  // Only rabbyhasan9868 unlocks Main Admin
  if (isMainAdminEmail(email)) {
    await bootstrapMainWorkspaceIfNeeded(user);

    let targetWsId = 'main';
    let targetSlug = 'main';
    if (requestedSlug && requestedSlug !== 'main') {
      const resolved = await resolveWorkspaceIdForSlug(requestedSlug);
      if (resolved) {
        targetWsId = resolved;
        targetSlug = requestedSlug;
      }
    }

    const wsSnap = await getDoc(doc(db, 'workspaces', targetWsId));
    if (!wsSnap.exists()) {
      throw new UnauthorizedAdminError();
    }
    const data = wsSnap.data() as {
      role: 'main' | 'copy';
      ownerName: string;
      ownerEmail?: string;
      slug: string;
      defaultUrlPrefix?: FormUrlPrefix;
    };

    activeWorkspaceSlug = targetSlug;
    activeWorkspaceId = targetWsId;

    return {
      role: targetWsId === 'main' ? 'main' : 'copy',
      workspaceId: targetWsId,
      slug: data.slug,
      ownerName: data.ownerName,
      ownerEmail: data.ownerEmail || email,
      defaultUrlPrefix: isValidUrlPrefix(data.defaultUrlPrefix) ? data.defaultUrlPrefix : 'f',
    };
  }

  // Every other verified email maps strictly to an isolated Copy Admin workspace
  if (requestedSlug && requestedSlug !== 'main') {
    const requestedWsId = await resolveWorkspaceIdForSlug(requestedSlug).catch(() => null);
    if (requestedWsId && requestedWsId !== 'main') {
      try {
        const wsSnap = await getDoc(doc(db, 'workspaces', requestedWsId));
        if (wsSnap.exists()) {
          const data = wsSnap.data() as {
            role: 'main' | 'copy';
            ownerName: string;
            ownerUid?: string;
            ownerEmail?: string;
            slug: string;
            defaultUrlPrefix?: FormUrlPrefix;
          };
          if (data.role === 'copy') {
            if (!data.ownerUid) {
              await updateDoc(doc(db, 'workspaces', requestedWsId), {
                ownerUid: user.uid,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            }
            activeWorkspaceSlug = data.slug;
            activeWorkspaceId = requestedWsId;
            return {
              role: 'copy',
              workspaceId: requestedWsId,
              slug: data.slug,
              ownerName: data.ownerName,
              ownerEmail: data.ownerEmail || email,
              defaultUrlPrefix: isValidUrlPrefix(data.defaultUrlPrefix)
                ? data.defaultUrlPrefix
                : 'f',
            };
          }
        }
      } catch {
        // Requested copy slug belongs to another user; fall through to own copy workspace lookup
      }
    }
  }

  const assignedSnap = await getDocs(
    query(
      collection(db, 'workspaces'),
      where('role', '==', 'copy'),
      where('ownerEmail', '==', email),
      limit(1),
    ),
  );

  if (!assignedSnap.empty) {
    const docSnap = assignedSnap.docs[0];
    const data = docSnap.data() as {
      id: string;
      ownerName: string;
      ownerUid?: string;
      ownerEmail?: string;
      slug: string;
      defaultUrlPrefix?: FormUrlPrefix;
    };
    if (!data.ownerUid) {
      await updateDoc(docSnap.ref, {
        ownerUid: user.uid,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    activeWorkspaceSlug = data.slug;
    activeWorkspaceId = docSnap.id;
    return {
      role: 'copy',
      workspaceId: docSnap.id,
      slug: data.slug,
      ownerName: data.ownerName,
      ownerEmail: data.ownerEmail || email,
      defaultUrlPrefix: isValidUrlPrefix(data.defaultUrlPrefix) ? data.defaultUrlPrefix : 'f',
    };
  }

  return provisionCopyWorkspaceForAccount(user, email, preferredFullName);
}

export async function checkWorkspaceExists(
  slug: string,
): Promise<{exists: boolean; role: 'main' | 'copy'; ownerName: string}> {
  const clean = (slug || 'main').trim().toLowerCase();
  if (clean === 'main') {
    return {exists: true, role: 'main', ownerName: 'Main Admin'};
  }
  try {
    const snap = await getDoc(doc(db, 'workspaceDirectory', clean));
    if (!snap.exists()) {
      return {exists: false, role: 'copy', ownerName: ''};
    }
    const data = snap.data() as {
      ownerName?: string;
      role?: 'main' | 'copy';
      isActive?: boolean;
    };
    if (!data.isActive) {
      return {exists: false, role: 'copy', ownerName: ''};
    }
    return {
      exists: true,
      role: data.role === 'main' ? 'main' : 'copy',
      ownerName: data.ownerName || 'Workspace Admin',
    };
  } catch {
    return {exists: false, role: 'copy', ownerName: ''};
  }
}

export async function verifyAdminSession(
  workspaceSlug = activeWorkspaceSlug,
): Promise<AdminWorkspaceInfo | null> {
  const user = await waitForAuthUser();
  if (!user || !user.email) return null;
  try {
    return await resolveAuthenticatedWorkspaceSession(workspaceSlug);
  } catch {
    return null;
  }
}

export async function getWorkspaceUrlSettings(): Promise<{
  defaultUrlPrefix: FormUrlPrefix;
  workspaceSlug: string;
}> {
  const wsId = await getActiveWorkspaceId();
  try {
    const snap = await getDoc(doc(db, 'workspaces', wsId));
    if (!snap.exists()) {
      return {defaultUrlPrefix: 'f', workspaceSlug: activeWorkspaceSlug};
    }
    const data = snap.data() as {defaultUrlPrefix?: FormUrlPrefix; slug?: string};
    return {
      defaultUrlPrefix: isValidUrlPrefix(data.defaultUrlPrefix)
        ? data.defaultUrlPrefix
        : 'f',
      workspaceSlug: data.slug || activeWorkspaceSlug,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `workspaces/${wsId}`);
  }
}

export async function saveDefaultUrlPrefix(prefix: FormUrlPrefix): Promise<FormUrlPrefix> {
  const wsId = await getActiveWorkspaceId();
  if (!isValidUrlPrefix(prefix)) {
    throw new Error('Invalid URL prefix.');
  }
  try {
    await updateDoc(doc(db, 'workspaces', wsId), {
      defaultUrlPrefix: prefix,
      updatedAt: serverTimestamp(),
    });
    return prefix;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `workspaces/${wsId}`);
  }
}

// ---------------------------------------------------------------------------
// Main Admin Only: Overview & Copy Admin Management
// ---------------------------------------------------------------------------
function assertCurrentUserIsMainAdmin() {
  const email = (auth.currentUser?.email || '').trim().toLowerCase();
  if (!auth.currentUser || !isMainAdminEmail(email) || activeWorkspaceId !== 'main') {
    throw new UnauthorizedAdminError();
  }
}

export async function fetchMainOverview(): Promise<MainOverviewStats> {
  assertCurrentUserIsMainAdmin();

  try {
    const wsSnap = await getDocs(query(collection(db, 'workspaces'), limit(80)));
    const allWorkspaces = wsSnap.docs.map((d) => ({
      ...(d.data() as {
        id: string;
        role: 'main' | 'copy';
        ownerName: string;
        ownerEmail?: string;
        slug: string;
        defaultUrlPrefix?: FormUrlPrefix;
        createdAt?: unknown;
        updatedAt?: unknown;
      }),
    }));

    const copyDocs = allWorkspaces.filter((w) => w.role === 'copy');

    const [mainFormsCountSnap, mainSubsCountSnap, mainSubsSnap] = await Promise.all([
      getCountFromServer(collection(db, 'workspaces', 'main', 'privateForms')),
      getCountFromServer(collection(db, 'workspaces', 'main', 'inquiries')),
      getDocs(
        query(
          collection(db, 'workspaces', 'main', 'inquiries'),
          orderBy('createdAt', 'desc'),
          limit(300),
        ),
      ),
    ]);

    const copyStatsList = await Promise.all(
      copyDocs.map(async (ca) => {
        const [fcSnap, scSnap, recentSubsSnap] = await Promise.all([
          getCountFromServer(collection(db, 'workspaces', ca.id, 'privateForms')),
          getCountFromServer(collection(db, 'workspaces', ca.id, 'inquiries')),
          getDocs(
            query(
              collection(db, 'workspaces', ca.id, 'inquiries'),
              orderBy('createdAt', 'desc'),
              limit(80),
            ),
          ),
        ]);
        const summary: CopyAdminSummary = {
          id: ca.id,
          ownerName: ca.ownerName,
          ownerEmail: ca.ownerEmail || '',
          slug: ca.slug,
          formsCount: fcSnap.data().count,
          submissionsCount: scSnap.data().count,
          defaultUrlPrefix: isValidUrlPrefix(ca.defaultUrlPrefix)
            ? ca.defaultUrlPrefix
            : 'f',
          createdAt: toIsoString(ca.createdAt),
          updatedAt: toIsoString(ca.updatedAt),
        };
        const dateKeys = recentSubsSnap.docs.map(
          (docItem) => (docItem.data() as {dateKey?: string}).dateKey || '',
        );
        return {summary, dateKeys};
      }),
    );

    const copyAdmins = copyStatsList
      .map((item) => item.summary)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const days: DailyActivityPoint[] = [];
    const dayIndex = new Map<string, DailyActivityPoint>();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date();
      d.setDate(d.getDate() - offset);
      const dk = getDateKeyYYYYMMDD(d);
      const label = d.toLocaleDateString('en-US', {weekday: 'short'});
      const pt: DailyActivityPoint = {dateKey: dk, label, mainCount: 0, copyCount: 0};
      days.push(pt);
      dayIndex.set(dk, pt);
    }

    for (const d of mainSubsSnap.docs) {
      const dk = (d.data() as {dateKey?: string}).dateKey || '';
      const pt = dayIndex.get(dk);
      if (pt) pt.mainCount += 1;
    }

    for (const item of copyStatsList) {
      for (const dk of item.dateKeys) {
        const pt = dayIndex.get(dk);
        if (pt) pt.copyCount += 1;
      }
    }

    const copyAdminsSubmissionsCount = copyAdmins.reduce(
      (sum, ca) => sum + ca.submissionsCount,
      0,
    );
    const copyAdminsFormsCount = copyAdmins.reduce((sum, ca) => sum + ca.formsCount, 0);

    return {
      mainSubmissionsCount: mainSubsCountSnap.data().count,
      mainFormsCount: mainFormsCountSnap.data().count,
      copyAdminsCount: copyAdmins.length,
      copyAdminsFormsCount,
      copyAdminsSubmissionsCount,
      copyAdmins,
      dailyActivity: days,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'workspaces');
  }
}

export async function createCopyAdmin(payload: {
  ownerName: string;
  ownerEmail?: string;
  slug?: string;
}): Promise<{copyAdmin: CopyAdminSummary}> {
  assertCurrentUserIsMainAdmin();

  const ownerName = payload.ownerName.trim().slice(0, 80);
  if (!ownerName) throw new Error('Owner Name is required.');

  const rawAssigned = (payload.ownerEmail || '').trim().toLowerCase().slice(0, 160);
  let ownerEmail = '';
  if (rawAssigned) {
    const cleanUsername = normalizeUsername(internalEmailToUsername(rawAssigned));
    if (!isValidUsername(cleanUsername)) {
      throw new Error('Partner username must be 3–32 characters (letters, numbers, ., _, -).');
    }
    if (cleanUsername === MAIN_ADMIN_USERNAME) {
      throw new Error('Main Admin username cannot be assigned to a Copy Admin workspace.');
    }
    ownerEmail = usernameToInternalEmail(cleanUsername);
  }

  let candidateSlug = payload.slug
    ? sanitizeWorkspaceSlug(payload.slug, 'admin')
    : sanitizeWorkspaceSlug(`${ownerName}-${Math.random().toString(36).slice(2, 6)}`);
  if (RESERVED_ADMIN_SLUGS.has(candidateSlug)) {
    candidateSlug = `${candidateSlug}-${Math.random().toString(36).slice(2, 5)}`;
  }

  const dirRef = doc(db, 'workspaceDirectory', candidateSlug);
  const existingSlug = await getDoc(dirRef);
  if (existingSlug.exists()) {
    candidateSlug = `${candidateSlug}-${Math.random().toString(36).slice(2, 5)}`;
  }

  const wsId = `ca-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();

  const batch = writeBatch(db);
  batch.set(doc(db, 'workspaces', wsId), {
    id: wsId,
    role: 'copy',
    ownerName,
    ownerUid: '',
    ownerEmail,
    slug: candidateSlug,
    defaultUrlPrefix: 'f',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'workspaceDirectory', candidateSlug), {
    workspaceId: wsId,
    slug: candidateSlug,
    ownerName,
    role: 'copy',
    isActive: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${wsId}`);
  }

  return {
    copyAdmin: {
      id: wsId,
      ownerName,
      ownerEmail,
      slug: candidateSlug,
      formsCount: 0,
      submissionsCount: 0,
      defaultUrlPrefix: 'f',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  };
}

export async function updateCopyAdmin(
  id: string,
  payload: {
    ownerName?: string;
    ownerEmail?: string;
    slug?: string;
  },
): Promise<{copyAdmin: CopyAdminSummary}> {
  assertCurrentUserIsMainAdmin();

  const wsRef = doc(db, 'workspaces', id);
  const existingSnap = await getDoc(wsRef);
  if (!existingSnap.exists()) {
    throw new Error('Copy Admin not found.');
  }

  const current = existingSnap.data() as {
    id: string;
    role: 'main' | 'copy';
    ownerName: string;
    ownerUid: string;
    ownerEmail: string;
    slug: string;
    defaultUrlPrefix?: FormUrlPrefix;
    createdAt: unknown;
  };

  const ownerName =
    typeof payload.ownerName === 'string'
      ? payload.ownerName.trim().slice(0, 80)
      : current.ownerName;
  if (!ownerName) throw new Error('Owner Name cannot be empty.');

  let ownerEmail = current.ownerEmail || '';
  if (typeof payload.ownerEmail === 'string') {
    const rawAssigned = payload.ownerEmail.trim().toLowerCase().slice(0, 160);
    if (!rawAssigned) {
      ownerEmail = '';
    } else {
      const cleanUsername = normalizeUsername(internalEmailToUsername(rawAssigned));
      if (!isValidUsername(cleanUsername)) {
        throw new Error('Partner username must be 3–32 characters (letters, numbers, ., _, -).');
      }
      if (cleanUsername === MAIN_ADMIN_USERNAME) {
        throw new Error('Main Admin username cannot be assigned to a Copy Admin workspace.');
      }
      ownerEmail = usernameToInternalEmail(cleanUsername);
    }
  }

  let nextSlug = current.slug;
  if (typeof payload.slug === 'string') {
    const cleaned = sanitizeWorkspaceSlug(payload.slug, '');
    if (cleaned.length < 2) {
      throw new Error('URL slug must be at least 2 characters.');
    }
    if (RESERVED_ADMIN_SLUGS.has(cleaned)) {
      throw new Error('This URL slug is reserved. Choose another.');
    }
    if (cleaned !== current.slug) {
      const collision = await getDoc(doc(db, 'workspaceDirectory', cleaned));
      if (collision.exists()) {
        throw new Error('Another Copy Admin already uses this URL slug.');
      }
    }
    nextSlug = cleaned;
  }

  const batch = writeBatch(db);
  batch.update(wsRef, {
    ownerName,
    ownerEmail,
    slug: nextSlug,
    updatedAt: serverTimestamp(),
  });

  if (nextSlug !== current.slug) {
    batch.delete(doc(db, 'workspaceDirectory', current.slug));
    batch.set(doc(db, 'workspaceDirectory', nextSlug), {
      workspaceId: id,
      slug: nextSlug,
      ownerName,
      role: 'copy',
      isActive: true,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'workspaceDirectory', nextSlug), {
      ownerName,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${id}`);
  }

  const [fcSnap, scSnap] = await Promise.all([
    getCountFromServer(collection(db, 'workspaces', id, 'privateForms')),
    getCountFromServer(collection(db, 'workspaces', id, 'inquiries')),
  ]);

  return {
    copyAdmin: {
      id,
      ownerName,
      ownerEmail,
      slug: nextSlug,
      formsCount: fcSnap.data().count,
      submissionsCount: scSnap.data().count,
      defaultUrlPrefix: isValidUrlPrefix(current.defaultUrlPrefix)
        ? current.defaultUrlPrefix
        : 'f',
      createdAt: toIsoString(current.createdAt),
      updatedAt: new Date().toISOString(),
    },
  };
}

export async function deleteCopyAdmin(id: string): Promise<void> {
  assertCurrentUserIsMainAdmin();
  if (id === 'main') {
    throw new UnauthorizedAdminError();
  }

  const wsRef = doc(db, 'workspaces', id);
  const wsSnap = await getDoc(wsRef);
  const slug = wsSnap.exists() ? (wsSnap.data() as {slug: string}).slug : '';

  try {
    const [formsSnap, subsSnap, savedSnap] = await Promise.all([
      getDocs(collection(db, 'workspaces', id, 'privateForms')),
      getDocs(collection(db, 'workspaces', id, 'inquiries')),
      getDocs(collection(db, 'workspaces', id, 'savedForms')),
    ]);

    const refsToDelete: DocumentReference[] = [];
    for (const fDoc of formsSnap.docs) {
      const fSlug = (fDoc.data() as {slug?: string}).slug;
      refsToDelete.push(fDoc.ref);
      if (fSlug) {
        refsToDelete.push(doc(db, 'publicForms', fSlug));
      }
    }
    for (const sfDoc of savedSnap.docs) {
      refsToDelete.push(sfDoc.ref);
    }
    for (const sDoc of subsSnap.docs) {
      const sData = sDoc.data() as {phoneLockId?: string; nameLockId?: string};
      refsToDelete.push(sDoc.ref);
      if (sData.phoneLockId) {
        refsToDelete.push(doc(db, 'inquiryLocks', sData.phoneLockId));
      }
      if (sData.nameLockId) {
        refsToDelete.push(doc(db, 'inquiryLocks', sData.nameLockId));
      }
    }
    if (slug) {
      refsToDelete.push(doc(db, 'workspaceDirectory', slug));
    }
    refsToDelete.push(wsRef);

    // Chunk deletes cleanly under Firestore's 500 write-per-batch limit
    const CHUNK_SIZE = 400;
    for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
      const chunk = refsToDelete.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `workspaces/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Public Form Resolution (Short URLs /f/:slug, /r/:slug, /p/:slug)
// ---------------------------------------------------------------------------
function mapDocToFormConfig(data: Record<string, unknown>, isPublic = false): RentalFormConfig {
  return {
    id: String(data.id || ''),
    slug: String(data.slug || ''),
    urlPrefix: isValidUrlPrefix(data.urlPrefix) ? data.urlPrefix : 'f',
    workspaceId: String(data.workspaceId || 'main'),
    fullAddress: isPublic ? '' : String(data.fullAddress || ''),
    shortAddress: String(data.shortAddress || ''),
    listingLink: String(data.listingLink || ''),
    subadminName: String(data.subadminName || ''),
    rentPrice: String(data.rentPrice || ''),
    beds: String(data.beds || ''),
    baths: String(data.baths || ''),
    rentalType: String(data.rentalType || 'Apartment'),
    propertyTitle: String(data.propertyTitle || ''),
    themeId: (data.themeId as RentalFormConfig['themeId']) || 'nordic-daylight',
    backgroundImage: String(data.backgroundImage || ''),
    isActive: data.isActive !== false,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export async function fetchFormBySlug(slug: string): Promise<RentalFormConfig | null> {
  const clean = sanitizeFormSlug(slug);
  if (!clean || clean.length < 2) return null;
  try {
    const snap = await getDoc(doc(db, 'publicForms', clean));
    if (!snap.exists()) return null;
    return mapDocToFormConfig(snap.data() as Record<string, unknown>, true);
  } catch {
    return null;
  }
}

export async function fetchDefaultPublicForm(): Promise<RentalFormConfig | null> {
  try {
    const metaSnap = await getDoc(doc(db, 'publicMeta', 'defaultForm'));
    if (!metaSnap.exists()) return null;
    const slug = (metaSnap.data() as {slug?: string}).slug;
    if (!slug) return null;
    return fetchFormBySlug(slug);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Admin Forms CRUD + Custom Short URL Management
// ---------------------------------------------------------------------------
export async function fetchForms(): Promise<RentalFormConfig[]> {
  const wsId = await getActiveWorkspaceId();
  const path = `workspaces/${wsId}/privateForms`;
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(150)),
    );
    return snap.docs.map((d) =>
      mapDocToFormConfig(d.data() as Record<string, unknown>, false),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

async function resolveUniqueFormSlug(
  requestedSlug: string,
  ignoreFormId?: string,
): Promise<string> {
  let candidate = sanitizeFormSlug(requestedSlug);
  if (!candidate || candidate.length < 2) {
    candidate = makeShortFormSlug();
  }

  const pubSnap = await getDoc(doc(db, 'publicForms', candidate));
  if (!pubSnap.exists()) {
    return candidate;
  }
  const existingId = (pubSnap.data() as {id?: string}).id;
  if (ignoreFormId && existingId === ignoreFormId) {
    return candidate;
  }
  return `${candidate.slice(0, 38)}-${Math.random().toString(36).slice(2, 5)}`;
}

export async function createForm(
  payload: Omit<RentalFormConfig, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<RentalFormConfig> {
  const wsId = await getActiveWorkspaceId();
  const fullAddress = payload.fullAddress.trim().slice(0, 300);
  const subadminName = payload.subadminName.trim().slice(0, 80);
  const rentPrice = payload.rentPrice.trim().slice(0, 40);

  if (!fullAddress || !subadminName || !rentPrice) {
    throw new Error('Full Address, Subadmin Name, and Rent Price are required.');
  }

  const listingLink = payload.listingLink.trim().slice(0, 500);
  if (listingLink && !isValidHttpUrl(listingLink)) {
    throw new Error('Listing link must start with https:// or http://');
  }

  const shortAddress = (
    payload.shortAddress.trim() || shortenAddress(fullAddress)
  ).slice(0, 180);
  const propertyTitle = (payload.propertyTitle.trim() || 'Residential Rental').slice(
    0,
    120,
  );
  const backgroundImage = (payload.backgroundImage || '').slice(0, 400000);
  const formId = `form-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const slug = await resolveUniqueFormSlug(
    payload.slug || makeShortFormSlug(shortAddress),
  );
  const urlPrefix: FormUrlPrefix = isValidUrlPrefix(payload.urlPrefix)
    ? payload.urlPrefix
    : 'f';

  const basePublicFields = {
    id: formId,
    slug,
    urlPrefix,
    workspaceId: wsId,
    shortAddress,
    listingLink,
    subadminName,
    rentPrice,
    beds: (payload.beds || '').slice(0, 24),
    baths: (payload.baths || '').slice(0, 24),
    rentalType: (payload.rentalType || 'Apartment').slice(0, 40),
    propertyTitle,
    themeId: (payload.themeId || 'nordic-daylight').slice(0, 40),
    backgroundImage,
    isActive: payload.isActive !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'workspaces', wsId, 'privateForms', formId), {
    ...basePublicFields,
    fullAddress,
  });
  batch.set(doc(db, 'publicForms', slug), basePublicFields);

  if (wsId === 'main') {
    batch.set(doc(db, 'publicMeta', 'defaultForm'), {
      slug,
      urlPrefix,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${wsId}/privateForms/${formId}`);
  }

  const nowIso = new Date().toISOString();
  return {
    ...basePublicFields,
    fullAddress,
    themeId: payload.themeId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function updateForm(
  id: string,
  payload: Partial<RentalFormConfig>,
): Promise<RentalFormConfig> {
  const wsId = await getActiveWorkspaceId();
  const privRef = doc(db, 'workspaces', wsId, 'privateForms', id);
  const existingSnap = await getDoc(privRef);
  if (!existingSnap.exists()) {
    throw new Error('Form not found.');
  }

  const existing = existingSnap.data() as Record<string, unknown>;
  const oldSlug = String(existing.slug || '');
  const fullAddress = String(
    payload.fullAddress !== undefined ? payload.fullAddress : existing.fullAddress || '',
  )
    .trim()
    .slice(0, 300);
  const subadminName = String(
    payload.subadminName !== undefined ? payload.subadminName : existing.subadminName || '',
  )
    .trim()
    .slice(0, 80);
  const rentPrice = String(
    payload.rentPrice !== undefined ? payload.rentPrice : existing.rentPrice || '',
  )
    .trim()
    .slice(0, 40);

  if (!fullAddress || !subadminName || !rentPrice) {
    throw new Error('Full Address, Subadmin Name, and Rent Price are required.');
  }

  const listingLink = String(
    payload.listingLink !== undefined ? payload.listingLink : existing.listingLink || '',
  )
    .trim()
    .slice(0, 500);
  if (listingLink && !isValidHttpUrl(listingLink)) {
    throw new Error('Listing link must start with https:// or http://');
  }

  const nextSlug = await resolveUniqueFormSlug(
    payload.slug !== undefined ? payload.slug : oldSlug,
    id,
  );
  const urlPrefix: FormUrlPrefix = isValidUrlPrefix(payload.urlPrefix)
    ? payload.urlPrefix
    : isValidUrlPrefix(existing.urlPrefix)
      ? existing.urlPrefix
      : 'f';

  const shortAddress = String(
    payload.shortAddress !== undefined
      ? payload.shortAddress
      : existing.shortAddress || shortenAddress(fullAddress),
  )
    .trim()
    .slice(0, 180);

  const propertyTitle = String(
    payload.propertyTitle !== undefined
      ? payload.propertyTitle
      : existing.propertyTitle || 'Residential Rental',
  )
    .trim()
    .slice(0, 120);

  const backgroundImage = String(
    payload.backgroundImage !== undefined
      ? payload.backgroundImage
      : existing.backgroundImage || '',
  ).slice(0, 400000);

  const isActive =
    payload.isActive !== undefined ? Boolean(payload.isActive) : existing.isActive !== false;

  const publicFields = {
    id,
    slug: nextSlug,
    urlPrefix,
    workspaceId: wsId,
    shortAddress,
    listingLink,
    subadminName,
    rentPrice,
    beds: String(payload.beds !== undefined ? payload.beds : existing.beds || '').slice(
      0,
      24,
    ),
    baths: String(payload.baths !== undefined ? payload.baths : existing.baths || '').slice(
      0,
      24,
    ),
    rentalType: String(
      payload.rentalType !== undefined
        ? payload.rentalType
        : existing.rentalType || 'Apartment',
    ).slice(0, 40),
    propertyTitle,
    themeId: String(
      payload.themeId !== undefined
        ? payload.themeId
        : existing.themeId || 'nordic-daylight',
    ).slice(0, 40),
    backgroundImage,
    isActive,
    createdAt: existing.createdAt,
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(privRef, {
    ...publicFields,
    fullAddress,
  });

  if (nextSlug !== oldSlug) {
    if (oldSlug) {
      batch.delete(doc(db, 'publicForms', oldSlug));
    }
    batch.set(doc(db, 'publicForms', nextSlug), {
      ...publicFields,
      createdAt: serverTimestamp(),
    });
  } else {
    const oldPubSnap = await getDoc(doc(db, 'publicForms', nextSlug));
    if (oldPubSnap.exists()) {
      batch.set(doc(db, 'publicForms', nextSlug), {
        ...publicFields,
        createdAt: oldPubSnap.data().createdAt || serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'publicForms', nextSlug), {
        ...publicFields,
        createdAt: serverTimestamp(),
      });
    }
  }

  if (wsId === 'main') {
    batch.set(doc(db, 'publicMeta', 'defaultForm'), {
      slug: nextSlug,
      urlPrefix,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `workspaces/${wsId}/privateForms/${id}`);
  }

  return {
    ...publicFields,
    fullAddress,
    themeId: publicFields.themeId as RentalFormConfig['themeId'],
    createdAt: toIsoString(existing.createdAt),
    updatedAt: new Date().toISOString(),
  };
}

export async function updateFormCustomUrl(
  formId: string,
  requestedSlug: string,
  urlPrefix: FormUrlPrefix,
): Promise<RentalFormConfig> {
  const cleanSlug = sanitizeFormSlug(requestedSlug);
  if (cleanSlug.length < 2) {
    throw new Error('Custom short slug must be at least 2 characters (letters/numbers).');
  }
  const existing = await getDoc(doc(db, 'publicForms', cleanSlug));
  if (existing.exists() && (existing.data() as {id?: string}).id !== formId) {
    throw new Error(`The short link "/${urlPrefix}/${cleanSlug}" is already in use.`);
  }
  return updateForm(formId, {slug: cleanSlug, urlPrefix});
}

export async function deleteForm(id: string): Promise<void> {
  const wsId = await getActiveWorkspaceId();
  const privRef = doc(db, 'workspaces', wsId, 'privateForms', id);
  try {
    const snap = await getDoc(privRef);
    const slug = snap.exists() ? (snap.data() as {slug?: string}).slug : '';
    const batch = writeBatch(db);
    batch.delete(privRef);
    if (slug) {
      batch.delete(doc(db, 'publicForms', slug));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `workspaces/${wsId}/privateForms/${id}`);
  }
}

// ---------------------------------------------------------------------------
// Client Submissions + Atomic Duplicate Phone & Name Lock
// ---------------------------------------------------------------------------
export async function submitRentalInquiry(
  payload: Partial<RentalSubmission>,
): Promise<RentalSubmission> {
  const clientName = String(payload.clientName ?? '').trim().slice(0, 100);
  const clientPhone = String(payload.clientPhone ?? '').trim().slice(0, 32);
  const phoneDigits = normalizePhoneDigits(clientPhone);
  const normalizedName = normalizeClientName(clientName);

  if (!clientName) {
    throw new Error('Client name is required.');
  }
  if (!clientPhone || phoneDigits.length < 7) {
    throw new Error('A valid client phone number is required.');
  }

  const formSlug = sanitizeFormSlug(String(payload.formSlug || ''));
  if (!formSlug) {
    throw new Error('Invalid form link.');
  }

  const pubSnap = await getDoc(doc(db, 'publicForms', formSlug));
  if (!pubSnap.exists()) {
    throw new Error('This rental form is no longer active.');
  }
  const pubForm = pubSnap.data() as {
    id: string;
    slug: string;
    workspaceId: string;
    subadminName: string;
    shortAddress: string;
    rentPrice: string;
    propertyTitle: string;
    listingLink: string;
  };

  const wsId = pubForm.workspaceId || 'main';
  const safeWs = wsId.replace(/[^a-zA-Z0-9_-]/g, '');

  const [phoneDigest, nameDigest] = await Promise.all([
    sha256Hex(`phone:${wsId}:${phoneDigits}`),
    sha256Hex(`name:${wsId}:${normalizedName}`),
  ]);
  const phoneLockId = `p_${safeWs}_${phoneDigest.slice(0, 28)}`;
  const nameLockId = `n_${safeWs}_${nameDigest.slice(0, 28)}`;

  const [phoneLockSnap, nameLockSnap] = await Promise.all([
    getDoc(doc(db, 'inquiryLocks', phoneLockId)),
    getDoc(doc(db, 'inquiryLocks', nameLockId)),
  ]);

  const dupPhone = phoneLockSnap.exists();
  const dupName = nameLockSnap.exists();
  if (dupPhone || dupName) {
    const duplicateField = dupPhone && dupName ? 'both' : dupPhone ? 'phone' : 'name';
    throw new DuplicateSubmissionError(
      duplicateField === 'phone'
        ? 'This phone number is already in processing. Please use a different phone number.'
        : duplicateField === 'name'
          ? 'This name is already in processing. Please use a different name.'
          : 'This name and phone number are already in processing.',
      duplicateField,
    );
  }

  const now = new Date();
  const inquiryId = `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const submittedAt = now.toISOString();
  const dateKey = getDateKeyYYYYMMDD(now);
  const formattedDate = formatDateDDMMYYYY(now);

  const hasPets: 'yes' | 'no' = payload.hasPets === 'yes' ? 'yes' : 'no';
  const inquiryIntent: InquiryIntent =
    payload.inquiryIntent === 'tour_only' ? 'tour_only' : 'full_details';
  const preferredLanguage: Language = payload.preferredLanguage === 'es' ? 'es' : 'en';

  const record = {
    id: inquiryId,
    formId: pubForm.id,
    formSlug: pubForm.slug,
    workspaceId: wsId,
    submittedAt,
    dateKey,
    formattedDate,
    clientName,
    clientPhone,
    occupants: String(payload.occupants || '1').trim().slice(0, 60) || '1',
    hasPets,
    petDetails:
      hasPets === 'yes' ? String(payload.petDetails || '').trim().slice(0, 160) : '',
    moveInDate: String(payload.moveInDate || '').trim().slice(0, 32),
    inquiryIntent,
    preferredLanguage,
    subadminName: pubForm.subadminName.slice(0, 80),
    shortAddress: pubForm.shortAddress.slice(0, 180),
    rentPrice: pubForm.rentPrice.slice(0, 40),
    propertyTitle: pubForm.propertyTitle.slice(0, 120),
    listingLink: pubForm.listingLink.slice(0, 500),
    phoneLockId,
    nameLockId,
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'workspaces', wsId, 'inquiries', inquiryId), record);
  batch.set(doc(db, 'inquiryLocks', phoneLockId), {
    workspaceId: wsId,
    lockType: 'phone',
    inquiryId,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'inquiryLocks', nameLockId), {
    workspaceId: wsId,
    lockType: 'name',
    inquiryId,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    const [p2, n2] = await Promise.all([
      getDoc(doc(db, 'inquiryLocks', phoneLockId)).catch(() => null),
      getDoc(doc(db, 'inquiryLocks', nameLockId)).catch(() => null),
    ]);
    if (p2?.exists() || n2?.exists()) {
      const df = p2?.exists() && n2?.exists() ? 'both' : p2?.exists() ? 'phone' : 'name';
      throw new DuplicateSubmissionError('Already in processing.', df);
    }
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `workspaces/${wsId}/inquiries/${inquiryId}`,
    );
  }

  return {
    ...record,
    fullAddress: '',
  };
}

export async function fetchSubmissions(): Promise<RentalSubmission[]> {
  const wsId = await getActiveWorkspaceId();
  const path = `workspaces/${wsId}/inquiries`;
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('createdAt', 'desc'), limit(300)),
    );
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        formId: String(data.formId || ''),
        formSlug: String(data.formSlug || ''),
        workspaceId: String(data.workspaceId || wsId),
        submittedAt: String(data.submittedAt || toIsoString(data.createdAt)),
        dateKey: String(data.dateKey || ''),
        formattedDate: String(data.formattedDate || ''),
        clientName: String(data.clientName || ''),
        clientPhone: String(data.clientPhone || ''),
        occupants: String(data.occupants || '1'),
        hasPets: data.hasPets === 'yes' ? 'yes' : 'no',
        petDetails: String(data.petDetails || ''),
        moveInDate: String(data.moveInDate || ''),
        inquiryIntent: data.inquiryIntent === 'tour_only' ? 'tour_only' : 'full_details',
        preferredLanguage: data.preferredLanguage === 'es' ? 'es' : 'en',
        subadminName: String(data.subadminName || ''),
        shortAddress: String(data.shortAddress || ''),
        rentPrice: String(data.rentPrice || ''),
        propertyTitle: String(data.propertyTitle || ''),
        fullAddress: '',
        listingLink: String(data.listingLink || ''),
        phoneLockId: String(data.phoneLockId || ''),
        nameLockId: String(data.nameLockId || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteSubmission(
  submission: RentalSubmission | string,
): Promise<void> {
  const wsId = await getActiveWorkspaceId();
  const id = typeof submission === 'string' ? submission : submission.id;
  const subRef = doc(db, 'workspaces', wsId, 'inquiries', id);
  try {
    let phoneLockId = typeof submission === 'string' ? '' : submission.phoneLockId || '';
    let nameLockId = typeof submission === 'string' ? '' : submission.nameLockId || '';
    if (!phoneLockId || !nameLockId) {
      const snap = await getDoc(subRef);
      if (snap.exists()) {
        const d = snap.data() as {phoneLockId?: string; nameLockId?: string};
        phoneLockId = d.phoneLockId || '';
        nameLockId = d.nameLockId || '';
      }
    }
    const batch = writeBatch(db);
    batch.delete(subRef);
    if (phoneLockId) {
      batch.delete(doc(db, 'inquiryLocks', phoneLockId));
    }
    if (nameLockId) {
      batch.delete(doc(db, 'inquiryLocks', nameLockId));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `workspaces/${wsId}/inquiries/${id}`);
  }
}

export async function exportStoreBackup(): Promise<StoreData> {
  const [forms, submissions] = await Promise.all([fetchForms(), fetchSubmissions()]);
  return {forms, submissions};
}

export async function importStoreBackup(data: StoreData): Promise<void> {
  if (!Array.isArray(data.forms)) {
    throw new Error('Invalid backup format.');
  }
  for (const form of data.forms.slice(0, 50)) {
    await createForm({
      slug: form.slug,
      urlPrefix: form.urlPrefix || 'f',
      fullAddress: form.fullAddress || form.shortAddress || 'Address',
      shortAddress: form.shortAddress || 'Short Address',
      listingLink: form.listingLink || '',
      subadminName: form.subadminName || 'Coordinator',
      rentPrice: form.rentPrice || '$1,000',
      beds: form.beds || '1',
      baths: form.baths || '1',
      rentalType: form.rentalType || 'Apartment',
      propertyTitle: form.propertyTitle || 'Rental Property',
      themeId: form.themeId || 'nordic-daylight',
      backgroundImage: form.backgroundImage?.startsWith('data:')
        ? ''
        : form.backgroundImage || '',
      isActive: form.isActive !== false,
    });
  }
}

// ---------------------------------------------------------------------------
// Saved Forms Library (Custom Title + Folding Folder per Workspace)
// ---------------------------------------------------------------------------
function mapSavedFormDoc(id: string, wsId: string, d: Record<string, unknown>): SavedFormEntry {
  return {
    id: String(d.id || id),
    workspaceId: String(d.workspaceId || wsId),
    savedTitle: String(d.savedTitle || d.propertyTitle || 'Saved Form'),
    folderName: String(d.folderName || 'General'),
    sourceFormId: String(d.sourceFormId || ''),
    slug: String(d.slug || ''),
    urlPrefix: isValidUrlPrefix(d.urlPrefix) ? d.urlPrefix : 'f',
    fullAddress: String(d.fullAddress || ''),
    shortAddress: String(d.shortAddress || ''),
    listingLink: String(d.listingLink || ''),
    subadminName: String(d.subadminName || ''),
    rentPrice: String(d.rentPrice || ''),
    beds: String(d.beds || ''),
    baths: String(d.baths || ''),
    rentalType: String(d.rentalType || 'Apartment'),
    propertyTitle: String(d.propertyTitle || ''),
    themeId: (d.themeId as SavedFormEntry['themeId']) || 'nordic-daylight',
    backgroundImage: String(d.backgroundImage || ''),
    createdAt: toIsoString(d.createdAt),
    updatedAt: toIsoString(d.updatedAt),
  };
}

export async function fetchSavedForms(): Promise<SavedFormEntry[]> {
  const wsId = await getActiveWorkspaceId();
  const path = `workspaces/${wsId}/savedForms`;
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('updatedAt', 'desc'), limit(200)),
    );
    return snap.docs.map((d) =>
      mapSavedFormDoc(d.id, wsId, d.data() as Record<string, unknown>),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createSavedForm(
  payload: Partial<SavedFormEntry> & {savedTitle: string},
): Promise<SavedFormEntry> {
  const wsId = await getActiveWorkspaceId();
  const savedTitle = String(payload.savedTitle || '').trim().slice(0, 120);
  if (!savedTitle) {
    throw new Error('Please enter a title to save this form.');
  }

  const folderName = String(payload.folderName || 'General').trim().slice(0, 60) || 'General';
  const fullAddress = String(payload.fullAddress || payload.shortAddress || '').trim().slice(0, 300);
  if (!fullAddress) {
    throw new Error('Form address is required.');
  }
  const shortAddress = String(payload.shortAddress || shortenAddress(fullAddress)).trim().slice(0, 180);
  const subadminName = String(payload.subadminName || 'Coordinator').trim().slice(0, 80);
  const rentPrice = String(payload.rentPrice || '$0').trim().slice(0, 40);
  const listingLink = String(payload.listingLink || '').trim().slice(0, 500);
  if (listingLink && !isValidHttpUrl(listingLink)) {
    throw new Error('Listing link must start with https:// or http://');
  }

  const savedId = `sf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const rawSlug = sanitizeFormSlug(String(payload.slug || makeShortFormSlug(shortAddress)));
  const slug = rawSlug.length >= 2 ? rawSlug : makeShortFormSlug(shortAddress || savedTitle);
  const urlPrefix: FormUrlPrefix = isValidUrlPrefix(payload.urlPrefix) ? payload.urlPrefix : 'f';
  const propertyTitle = String(payload.propertyTitle || savedTitle).trim().slice(0, 120);
  const backgroundImage = String(payload.backgroundImage || '').slice(0, 400000);

  const docData = {
    id: savedId,
    workspaceId: wsId,
    savedTitle,
    folderName,
    sourceFormId: String(payload.sourceFormId || '').trim().slice(0, 80),
    slug,
    urlPrefix,
    fullAddress,
    shortAddress: shortAddress || fullAddress.slice(0, 120),
    listingLink,
    subadminName: subadminName || 'Coordinator',
    rentPrice: rentPrice || '$0',
    beds: String(payload.beds || '').slice(0, 24),
    baths: String(payload.baths || '').slice(0, 24),
    rentalType: String(payload.rentalType || 'Apartment').slice(0, 40),
    propertyTitle,
    themeId: String(payload.themeId || 'nordic-daylight').slice(0, 40),
    backgroundImage,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, 'workspaces', wsId, 'savedForms', savedId);
  try {
    const batch = writeBatch(db);
    batch.set(ref, docData);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `workspaces/${wsId}/savedForms/${savedId}`);
  }

  const nowIso = new Date().toISOString();
  return {
    ...docData,
    themeId: docData.themeId as SavedFormEntry['themeId'],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function updateSavedForm(
  id: string,
  payload: {savedTitle?: string; folderName?: string},
): Promise<SavedFormEntry> {
  const wsId = await getActiveWorkspaceId();
  const ref = doc(db, 'workspaces', wsId, 'savedForms', id);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    throw new Error('Saved form not found.');
  }

  const current = snap.data() as Record<string, unknown>;
  const savedTitle =
    typeof payload.savedTitle === 'string'
      ? payload.savedTitle.trim().slice(0, 120)
      : String(current.savedTitle || '');
  if (!savedTitle) {
    throw new Error('Title cannot be empty.');
  }
  const folderName =
    typeof payload.folderName === 'string'
      ? payload.folderName.trim().slice(0, 60) || 'General'
      : String(current.folderName || 'General');

  try {
    await updateDoc(ref, {
      savedTitle,
      folderName,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `workspaces/${wsId}/savedForms/${id}`);
  }

  return mapSavedFormDoc(id, wsId, {
    ...current,
    savedTitle,
    folderName,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteSavedForm(id: string): Promise<void> {
  const wsId = await getActiveWorkspaceId();
  const ref = doc(db, 'workspaces', wsId, 'savedForms', id);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `workspaces/${wsId}/savedForms/${id}`);
  }
}

export {deleteDoc};
