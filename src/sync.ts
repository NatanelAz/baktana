// Cloud sync with Firebase (free Spark plan): Google sign-in + Firestore with offline cache.
// Data is chunked (core, one doc per month of logs, one per year of plans) and merged "last write wins" per chunk.
import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult,
  setPersistence, indexedDBLocalPersistence, browserLocalPersistence, signOut as fbSignOut, type Auth, type User,
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, onSnapshot, setDoc, updateDoc,
  arrayUnion, serverTimestamp, type Firestore, deleteField,
} from 'firebase/firestore';
import { firebaseConfig } from './firebase-config';
import { fromChunks, getState, onChange, setState, toChunks, emptyState } from './store';

export const cloudEnabled = !!firebaseConfig;
let app: FirebaseApp | undefined, auth: Auth | undefined, db: Firestore | undefined;
let user: User | null = null;
const userListeners = new Set<(u: User | null) => void>();
export const getUser = () => user;
export function onUser(cb: (u: User | null) => void) { userListeners.add(cb); cb(user); return () => { userListeners.delete(cb); }; }

const META_KEY = 'baktana:syncmeta';
const OWNER_KEY = 'baktana:owner';
type Meta = Record<string, { h: string; t: number }>;
const loadMeta = (): Meta => { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch { return {}; } };
let meta: Meta = loadMeta();
const saveMeta = () => { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* ignore */ } };
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h >>> 0) + ':' + s.length; };

export type SyncStatus = 'off' | 'syncing' | 'synced' | 'offline';
let status: SyncStatus = 'off';
const statusListeners = new Set<(s: SyncStatus) => void>();
const setStatus = (s: SyncStatus) => { status = s; statusListeners.forEach((l) => l(s)); };
export function onStatus(cb: (s: SyncStatus) => void) { statusListeners.add(cb); cb(status); return () => { statusListeners.delete(cb); }; }

export function initCloud() {
  if (!firebaseConfig || app) return;
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  setPersistence(auth, indexedDBLocalPersistence).catch(() => setPersistence(auth!, browserLocalPersistence));
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  getRedirectResult(auth).catch(() => undefined);
  let unsub: (() => void) | undefined;
  onAuthStateChanged(auth, (u) => {
    unsub?.(); unsub = undefined;
    // Each Google account owns its own data. If this phone holds another account's data, start clean
    // (that data is safe in the other account's cloud). Data made before any sign-in is adopted by the first account.
    if (u) {
      const owner = localStorage.getItem(OWNER_KEY);
      if (owner && owner !== u.uid) clearLocal();
      try { localStorage.setItem(OWNER_KEY, u.uid); } catch { /* ignore */ }
    }
    user = u; userListeners.forEach((l) => l(u));
    if (u) unsub = startSync(u.uid);
    else setStatus('off');
  });
  window.addEventListener('online', () => user && setStatus('synced'));
  window.addEventListener('offline', () => user && setStatus('offline'));
}

export async function signIn() {
  if (!auth) throw new Error('cloud-disabled');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    // Home-screen apps on iOS sometimes can't open popups: fall back to a full-page redirect.
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/web-storage-unsupported') {
      await signInWithRedirect(auth, provider);
    } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') throw e;
  }
}
/** Wipe this phone's copy (keeps the "already saw the welcome/install guide" flags). */
function clearLocal() {
  const seen = getState().seen;
  meta = {}; saveMeta();
  setState({ ...emptyState(), seen: { welcome: seen.welcome, install: seen.install } }, { silent: true });
}
/** Sign out and remove this account's data from the phone, so the next person starts fresh. Their data stays in the cloud. */
export async function signOut() {
  if (!auth) return;
  await fbSignOut(auth);
  clearLocal();
  try { localStorage.removeItem(OWNER_KEY); } catch { /* ignore */ }
}

function startSync(uid: string) {
  if (!db) return;
  setStatus(navigator.onLine ? 'syncing' : 'offline');
  const col = collection(db, 'users', uid, 'chunks');
  const push = (s = getState()) => {
    const chunks = toChunks(s);
    for (const [k, v] of Object.entries(chunks)) {
      const json = JSON.stringify(v);
      const h = hash(json);
      if (meta[k]?.h === h) continue;
      const t = Date.now();
      meta[k] = { h, t };
      setDoc(doc(col, k), { json, t, at: serverTimestamp() }).catch(() => setStatus('offline'));
    }
    saveMeta();
  };
  let first = true;
  const unsubSnap = onSnapshot(col, { includeMetadataChanges: false }, (snap) => {
    const incoming: Record<string, unknown> = {};
    snap.docChanges().forEach((ch) => {
      if (ch.type === 'removed') return;
      const data = ch.doc.data() as { json: string; t: number };
      const k = ch.doc.id; const h = hash(data.json);
      if (meta[k]?.h === h) return;
      const local = getState();
      const localEmpty = !local.profile;
      if (localEmpty || !meta[k] || data.t > meta[k].t) { incoming[k] = JSON.parse(data.json); meta[k] = { h, t: data.t }; }
    });
    if (Object.keys(incoming).length) { setState(fromChunks(incoming, getState()), { silent: true }); saveMeta(); }
    if (first) { first = false; push(); }
    setStatus(snap.metadata.hasPendingWrites ? 'syncing' : navigator.onLine ? 'synced' : 'offline');
  }, () => setStatus('offline'));
  let timer: number | undefined;
  const off = onChange((s) => { window.clearTimeout(timer); timer = window.setTimeout(() => push(s), 600); });
  return () => { unsubSnap(); off(); };
}

// ───────── Shared shopping list (real-time between two people) ─────────
export interface SharedItem { text: string; qty: string; dept: string; done: boolean; manual?: boolean; by?: string }
export interface SharedList { owner: string; members: string[]; names?: Record<string, string>; items: Record<string, SharedItem>; updatedAt?: unknown }

export async function createSharedList(): Promise<string> {
  if (!db || !user) throw new Error('signin');
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  await setDoc(doc(db, 'lists', id), { owner: user.uid, members: [user.uid], names: { [user.uid]: user.displayName ?? '' }, items: {}, updatedAt: serverTimestamp() });
  return id;
}
export async function joinSharedList(id: string) {
  if (!db || !user) throw new Error('signin');
  await updateDoc(doc(db, 'lists', id), { members: arrayUnion(user.uid) });
}
export function watchSharedList(id: string, cb: (l: SharedList | null) => void) {
  if (!db) return () => undefined;
  return onSnapshot(doc(db, 'lists', id), (d) => cb(d.exists() ? (d.data() as SharedList) : null), () => cb(null));
}
export async function setSharedItems(id: string, items: Record<string, Omit<SharedItem, 'done'>>, existing: Record<string, SharedItem>, removeKeys: string[]) {
  if (!db) return;
  const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  for (const [k, v] of Object.entries(items)) {
    if (existing[k]) { patch[`items.${k}.qty`] = v.qty; patch[`items.${k}.text`] = v.text; }
    else patch[`items.${k}`] = { ...v, done: false };
  }
  for (const k of removeKeys) patch[`items.${k}`] = deleteField();
  await updateDoc(doc(db, 'lists', id), patch);
}
export async function toggleSharedItem(id: string, key: string, done: boolean) {
  if (!db) return;
  await updateDoc(doc(db, 'lists', id), { [`items.${key}.done`]: done, updatedAt: serverTimestamp() });
}
export async function addSharedManual(id: string, text: string) {
  if (!db || !user) return;
  const key = 'm' + Date.now().toString(36);
  await updateDoc(doc(db, 'lists', id), { [`items.${key}`]: { text, qty: '', dept: 'other', done: false, manual: true, by: user.uid }, updatedAt: serverTimestamp() });
}
export async function removeSharedItem(id: string, key: string) {
  if (!db) return;
  await updateDoc(doc(db, 'lists', id), { [`items.${key}`]: deleteField() });
}

// ───────── Push subscription + morning briefs (sent by GitHub Actions) ─────────
export async function savePush(data: { sub?: PushSubscriptionJSON | null; time: string; on: boolean; briefs: Record<string, { title: string; body: string }> }) {
  if (!db || !user) return;
  const payload: Record<string, unknown> = { time: data.time, on: data.on, tz: 'Asia/Jerusalem', briefs: data.briefs, updatedAt: serverTimestamp() };
  if (data.sub !== undefined) payload.sub = data.sub ? JSON.stringify(data.sub) : null;
  await setDoc(doc(db, 'push', user.uid), payload, { merge: true });
}
