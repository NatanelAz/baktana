// Calendar export (.ics, RFC 5545) – works with Apple Calendar, Google Calendar, Outlook and most other apps.
// Stable UIDs per day/slot, so importing again after re-planning updates the same events in apps that honour UIDs (Apple, Outlook).
import type { State } from '../types';
import { addDays, dow, today, weekStart, type ISO } from './dates';
import { allFoods, planDay } from './plan';
import { foodAmount } from './nutrition';
import { SESSION_TITLE, ENV_LABEL } from './workouts';
import { EX } from '../data/exercises';
import type { Slot } from '../data/meals';

export interface CalOptions { food: boolean; workout: boolean; weeks: number; workoutTime: string }

const SLOT_AT: Record<Slot, [string, number]> = { breakfast: ['0800', 20], lunch: ['1300', 30], dinner: ['1930', 30] };
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line: string) {
  // fold at 73 bytes (UTF-8 safe) as required by RFC 5545
  const out: string[] = []; let cur = ''; let bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > 73) { out.push(cur); cur = ' ' + ch; bytes = 1 + b; } else { cur += ch; bytes += b; }
  }
  out.push(cur);
  return out.join('\r\n');
}
const dt = (d: ISO, hhmm: string) => `${d.replace(/-/g, '')}T${hhmm}00`;
function addMin(hhmm: string, min: number) {
  const t = +hhmm.slice(0, 2) * 60 + +hhmm.slice(2) + min;
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}${String(t % 60).padStart(2, '0')}`;
}

export function buildICS(s: State, o: CalOptions): { ics: string; count: number } {
  const he = s.settings.lang === 'he';
  const foods = allFoods(s);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev: string[] = [];
  const push = (uid: string, d: ISO, start: string, minutes: number, title: string, desc: string) => {
    ev.push('BEGIN:VEVENT', `UID:${uid}@baktana`, `DTSTAMP:${stamp}`, `DTSTART:${dt(d, start)}`, `DTEND:${dt(d, addMin(start, minutes))}`,
      fold(`SUMMARY:${esc(title)}`), fold(`DESCRIPTION:${esc(desc)}`), 'TRANSP:TRANSPARENT', 'END:VEVENT');
  };
  const from = today();
  const until = addDays(weekStart(from), o.weeks * 7 - 1);
  const wt = o.workoutTime.replace(':', '');
  for (let d = from; d <= until; d = addDays(d, 1)) {
    const p = planDay(s, d);
    if (o.food && s.profile?.planType !== 'workout') {
      for (const pm of p.meals) {
        if (pm.meal.id === 'skip') continue;
        const [at, len] = SLOT_AT[pm.slot];
        const slotName = he ? { breakfast: 'בוקר', lunch: 'צהריים', dinner: 'ערב' }[pm.slot] : { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' }[pm.slot];
        const lines = pm.items.filter(([id]) => foods[id]).map(([id, g]) => `• ${foodAmount(foods[id], g, he ? 'he' : 'en')}`);
        const nums = he ? `כ-${Math.round(pm.macro.kcal / 10) * 10} קק״ל · חלבון ${Math.round(pm.macro.p)} גרם` : `~${Math.round(pm.macro.kcal / 10) * 10} kcal · protein ${Math.round(pm.macro.p)} g`;
        push(`${d}-${pm.slot}`, d, at, len, `🍽️ ${slotName}: ${he ? pm.meal.he : pm.meal.en}`, [...lines, nums, he ? 'מבקטנה' : 'From Baktana'].join('\n'));
      }
    }
    if (o.workout && p.session) {
      const sess = p.session;
      const list = sess.blocks.filter((b) => b.kind === 'main' || b.kind === 'run').map((b) => `• ${EX[b.ex] ? (he ? EX[b.ex].he : EX[b.ex].en) : b.ex} ${b.sec ? `${b.sets}×${b.sec}s` : `${b.sets}×${b.reps}`}`);
      push(`${d}-workout`, d, wt, sess.minutes, `🏃 ${he ? 'אימון' : 'Workout'}: ${SESSION_TITLE[sess.key][he ? 'he' : 'en']} (${sess.minutes} ${he ? 'דק׳' : 'min'})`,
        [`${ENV_LABEL[sess.env].icon} ${ENV_LABEL[sess.env][he ? 'he' : 'en']}`, ...list, he ? 'פותחים את בקטנה ולוחצים "התחל אימון"' : 'Open Baktana and tap "Start workout"'].join('\n'));
    }
    if (o.food && s.settings.cookDays.includes(dow(d)) && s.profile?.planType !== 'workout') {
      push(`${d}-cook`, d, '1800', 45, he ? '🍳 יום בישול' : '🍳 Cooking day', he ? 'ההמלצה מה לבשל מחכה במסך "היום" בבקטנה.' : 'See what to cook on the Today screen in Baktana.');
    }
  }
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Baktana//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    fold(`X-WR-CALNAME:${he ? 'בקטנה' : 'Baktana'}`), ...ev, 'END:VCALENDAR'].join('\r\n');
  return { ics, count: ev.filter((l) => l === 'BEGIN:VEVENT').length };
}
