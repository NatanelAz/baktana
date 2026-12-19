// Date helpers. All dates are local "YYYY-MM-DD" strings; weeks start on Sunday (Israeli week).

export type ISO = string;

const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date): ISO => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s: ISO): Date => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const today = (): ISO => toISO(new Date());
export const addDays = (s: ISO, n: number): ISO => { const d = fromISO(s); d.setDate(d.getDate() + n); return toISO(d); };
export const diffDays = (a: ISO, b: ISO): number => Math.round((fromISO(a).getTime() - fromISO(b).getTime()) / 864e5);
export const dow = (s: ISO): number => fromISO(s).getDay(); // 0 = Sunday
export const weekStart = (s: ISO): ISO => addDays(s, -dow(s));
export const weekDays = (ws: ISO): ISO[] => Array.from({ length: 7 }, (_, i) => addDays(ws, i));
export const monthKey = (s: ISO) => s.slice(0, 7);
export const inRange = (d: ISO, start: ISO, end: ISO) => d >= start && d <= end;

export const DAY_HE = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const DAY_HE_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
export const DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_EN_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function fmtDate(s: ISO, lang: 'he' | 'en', opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return fromISO(s).toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', opts);
}
