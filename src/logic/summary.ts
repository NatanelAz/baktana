// Weekly summary, trend analysis (calm, never blaming), celebrations and the morning brief text.
import type { State } from '../types';
import { addDays, type ISO, weekDays, weekStart, today, diffDays } from './dates';
import { dayOnPlan, planDay, workoutDaysOf, getWeek, consumed, weekIndex, PHASE_WEEKS, currentWeight } from './plan';
import { SESSION_TITLE } from './workouts';

export interface WeekSummary {
  ws: ISO; workoutsPlanned: number; workoutsDue: number; workoutsDone: number; daysOnPlan: number; daysLogged: number; daysCounted: number;
  weightStart?: number; weightEnd?: number; weightDelta?: number; moodAvg?: number; moodPrevAvg?: number; extras: number; kcal: number;
}

export function weightAt(s: State, d: ISO): number | undefined {
  const w = s.weights.filter((x) => x.date <= d).sort((a, b) => a.date.localeCompare(b.date));
  return w.length ? w[w.length - 1].kg : undefined;
}
const moodAvg = (s: State, ws: ISO) => {
  const v = weekDays(ws).map((d) => s.log[d]?.mood).filter((x): x is number => !!x);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined;
};

export function weekSummary(s: State, ws: ISO): WeekSummary {
  const w = getWeek(s, ws);
  const wdays = workoutDaysOf(w, ws);
  const joined = s.profile?.joined ?? s.profile?.startDate ?? ws;
  const days = weekDays(ws).filter((d) => d >= joined && d <= today());
  const plannedDays = wdays.filter((d) => d >= joined);
  const workoutsDone = days.filter((d) => s.log[d]?.workout).length;
  const daysLogged = days.filter((d) => s.log[d]).length;
  const daysOnPlan = days.filter((d) => dayOnPlan(s, d)).length;
  const inWeek = s.weights.filter((x) => x.date >= ws && x.date <= addDays(ws, 6)).sort((a, b) => a.date.localeCompare(b.date));
  const weightEnd = inWeek.length ? inWeek[inWeek.length - 1].kg : undefined;
  const weightStart = weightAt(s, addDays(ws, -1)) ?? s.profile?.startWeight;
  const extras = days.reduce((t, d) => t + (s.log[d]?.extras?.length ?? 0), 0);
  const kcal = days.reduce((t, d) => t + (s.log[d] ? consumed(s, d).kcal : 0), 0);
  return {
    ws, workoutsPlanned: s.profile?.planType === 'food' ? 0 : plannedDays.length, workoutsDue: s.profile?.planType === 'food' ? 0 : plannedDays.filter((d) => d <= today()).length, workoutsDone, daysOnPlan, daysLogged, daysCounted: days.length,
    weightStart, weightEnd, weightDelta: weightEnd !== undefined && weightStart !== undefined ? +(weightEnd - weightStart).toFixed(1) : undefined,
    moodAvg: moodAvg(s, ws), moodPrevAvg: moodAvg(s, addDays(ws, -7)), extras, kcal,
  };
}

/** Weekly weights (last reading of each week), oldest → newest. */
export function weeklyWeights(s: State, weeks = 26): { ws: ISO; kg: number }[] {
  if (!s.profile) return [];
  const out: { ws: ISO; kg: number }[] = [{ ws: addDays(s.profile.startDate, -7), kg: s.profile.startWeight }];
  const end = weekStart(today());
  for (let ws = s.profile.startDate; ws <= end; ws = addDays(ws, 7)) {
    const inWeek = s.weights.filter((x) => x.date >= ws && x.date <= addDays(ws, 6));
    if (inWeek.length) out.push({ ws, kg: inWeek.sort((a, b) => a.date.localeCompare(b.date))[inWeek.length - 1].kg });
  }
  return out.slice(-weeks);
}

/** 'blip' = a single-week rise (natural fluctuation). 'plateau' = trend flat/rising for 2–3 weeks → suggest ONE small change. */
export function trend(s: State): 'down' | 'blip' | 'plateau' | 'none' {
  const w = weeklyWeights(s, 5);
  if (w.length < 2) return 'none';
  const last = w[w.length - 1].kg, prev = w[w.length - 2].kg;
  if (w.length >= 4) {
    const threeAgo = w[w.length - 4].kg;
    if (last - threeAgo >= -0.2 && (s.profile ? currentWeight(s) - s.profile.goalWeight > 0.5 : true)) return 'plateau';
  }
  if (last > prev + 0.1) return 'blip';
  return last < prev ? 'down' : 'none';
}

export interface Celebration { id: string; he: { f: string; m: string }; en: string }
export function nextCelebration(s: State): Celebration | undefined {
  if (!s.profile) return;
  const out: Celebration[] = [];
  const lost = s.profile.startWeight - currentWeight(s);
  if (lost >= 1) out.push({ id: 'kg1', he: { f: 'הקילו הראשון ירד! צעד קטן, שינוי גדול 🌱', m: 'הקילו הראשון ירד! צעד קטן, שינוי גדול 🌱' }, en: 'Your first kilo is gone! Small step, big change 🌱' });
  for (let k = 3; k <= Math.floor(lost); k += 2) out.push({ id: `kg${k}`, he: { f: `ירדת ${k} ק״ג. ההתמדה שלך עובדת 💚`, m: `ירדת ${k} ק״ג. ההתמדה שלך עובדת 💚` }, en: `${k} kg down. Your consistency is working 💚` });
  const lastWs = addDays(weekStart(today()), -7);
  for (let ws = s.profile.startDate; ws <= lastWs; ws = addDays(ws, 7)) {
    const sum = weekSummary(s, ws);
    if (sum.workoutsPlanned && sum.workoutsDone >= sum.workoutsPlanned) {
      out.push({ id: 'fullweek', he: { f: 'שבוע מלא של אימונים! כל הכבוד לך ✨', m: 'שבוע מלא של אימונים! כל הכבוד לך ✨' }, en: 'A full week of workouts! Well done ✨' });
      break;
    }
  }
  const wi = weekIndex(s, today());
  if (wi >= PHASE_WEEKS) out.push({ id: `phase${Math.floor(wi / PHASE_WEEKS)}`, he: { f: 'סיימת שלב שלם של 12 שבועות 🎉', m: 'סיימת שלב שלם של 12 שבועות 🎉' }, en: 'You finished a full 12-week phase 🎉' });
  if (currentWeight(s) <= s.profile.goalWeight) out.push({ id: 'goal', he: { f: 'הגעת ליעד! איזו דרך עברת 💐', m: 'הגעת ליעד! איזו דרך עברת 💐' }, en: 'You reached your goal! What a journey 💐' });
  return out.find((c) => !s.celebrated.includes(c.id));
}

/** Days in the last 7 that have a plan but nothing marked – offered for one-tap "I ate per plan". */
export function unmarkedDays(s: State): ISO[] {
  if (!s.profile || s.profile.planType === 'workout') return [];
  const t = today();
  const out: ISO[] = [];
  for (let i = 1; i <= 7; i++) {
    const d = addDays(t, -i);
    if (d < (s.profile.joined ?? s.profile.startDate)) break;
    if (!s.log[d] || (!Object.values(s.log[d].meals).some((m) => m?.status === 'done' || m?.status === 'skipped') && !s.log[d].catchUp)) out.push(d);
  }
  return out;
}

/** Morning notification text for a day. */
export function morningBrief(s: State, d: ISO) {
  const p = planDay(s, d);
  const he = s.settings.lang === 'he';
  const meals = p.meals.filter((m) => m.meal.id !== 'skip' && m.meal.id !== 'sat_cake').map((m) => (he ? m.meal.he : m.meal.en)).join(' · ');
  const w = p.session ? `${he ? 'אימון' : 'Workout'}: ${SESSION_TITLE[p.session.key][he ? 'he' : 'en']} (${p.session.minutes} ${he ? 'דק׳' : 'min'})` : he ? 'יום מנוחה' : 'Rest day';
  const gf = s.profile?.gender === 'm';
  return {
    title: he ? (gf ? 'בוקר טוב! זה התכנון להיום' : 'בוקר טוב! זה התכנון להיום') : 'Good morning! Here’s today’s plan',
    body: `${s.profile?.planType === 'workout' ? '' : meals + '\n'}${s.profile?.planType === 'food' ? '' : w}`.trim(),
  };
}

export const daysSince = (d: ISO) => diffDays(today(), d);
