// Sends the morning brief. Runs on GitHub Actions every 15 minutes (free for public repos).
// Each user's doc in Firestore `push/{uid}` holds: sub (push subscription JSON), time "HH:MM", tz, on, briefs {date: {title, body}}, lastSent.
// The brief is sent once per day, at the first run after the chosen time (GitHub may delay runs; a 4-hour window prevents late-night sends).
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as wp from 'web-push';
const webpush = wp.default ?? wp;

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
if (!sa.project_id || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) { console.log('Push not configured yet – skipping.'); process.exit(0); }

initializeApp({ credential: cert(sa) });
const db = getFirestore();
webpush.setVapidDetails('mailto:noreply@baktana.app', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const local = (tz) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: +parts.hour * 60 + +parts.minute };
};

const snap = await db.collection('push').where('on', '==', true).get();
let sent = 0;
for (const doc of snap.docs) {
  const d = doc.data();
  if (!d.sub) continue;
  const { date, minutes } = local(d.tz || 'Asia/Jerusalem');
  const [h, m] = String(d.time || '08:00').split(':').map(Number);
  const due = h * 60 + m;
  if (d.lastSent === date || minutes < due || minutes > due + 240) continue;
  const brief = d.briefs?.[date] ?? { title: 'בוקר טוב! 🌱', body: 'התוכנית של היום מחכה לך בבקטנה.' };
  try {
    await webpush.sendNotification(JSON.parse(d.sub), JSON.stringify(brief), { TTL: 3 * 3600 });
    await doc.ref.update({ lastSent: date });
    sent++;
  } catch (e) {
    console.log('send failed', doc.id, e.statusCode);
    if (e.statusCode === 404 || e.statusCode === 410) await doc.ref.update({ sub: null, on: false });
  }
}
console.log(`checked ${snap.size}, sent ${sent}`);
