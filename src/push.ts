// Morning brief via Web Push. The phone subscribes; the app keeps 14 days of ready-made brief texts in Firestore;
// a free GitHub Actions job (every 15 min) sends the brief once a day at the chosen time.
import { VAPID_PUBLIC_KEY } from './firebase-config';
import { cloudEnabled, getUser, savePush } from './sync';
import { getState, onChange } from './store';
import { addDays, today } from './logic/dates';
import { morningBrief } from './logic/summary';

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function b64ToUint8(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function briefs() {
  const s = getState();
  if (!s.profile) return {};
  const out: Record<string, { title: string; body: string }> = {};
  for (let i = 0; i < 14; i++) { const d = addDays(today(), i); out[d] = morningBrief(s, d); }
  return out;
}

export async function enablePush(on: boolean): Promise<'ok' | 'install' | 'denied' | 'signin' | 'noconfig'> {
  const s = getState();
  if (!on) { await savePush({ time: s.settings.notifyTime, on: false, briefs: {} }).catch(() => undefined); return 'ok'; }
  if (!cloudEnabled || !VAPID_PUBLIC_KEY) return 'noconfig';
  if (!getUser()) return 'signin';
  if (isIOS() && !standalone()) return 'install';
  if (!pushSupported()) return 'install';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'denied';
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(VAPID_PUBLIC_KEY) }));
  await savePush({ sub: sub.toJSON(), time: s.settings.notifyTime, on: true, briefs: briefs() });
  return 'ok';
}

/** Keep the briefs fresh whenever the plan changes (debounced, only if notifications are on). */
export function startBriefSync() {
  let timer: number | undefined;
  let last = '';
  const run = () => {
    const s = getState();
    if (!s.settings.notifyOn || !getUser()) return;
    const b = briefs();
    const key = JSON.stringify([b, s.settings.notifyTime]);
    if (key === last) return;
    last = key;
    savePush({ time: s.settings.notifyTime, on: true, briefs: b }).catch(() => undefined);
  };
  onChange(() => { window.clearTimeout(timer); timer = window.setTimeout(run, 4000); });
  setTimeout(run, 6000);
}
