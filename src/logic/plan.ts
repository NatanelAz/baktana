// The planning engine: phases of 12 weeks, light (maintenance) weeks, weekly calorie budget,
// default weekly menu and the concrete plan for any given day.

import type { State, WeekPlan, Env, DayLog, Profile } from '../types';
import type { ISO } from './dates';
import { addDays, diffDays, dow, today, weekDays, weekStart, inRange } from './dates';
import { FOOD_BY_ID, type Food, type Kosher } from '../data/foods';
import { MEALS, SNACKS, SPECIAL_MEALS, EAT_OUT, type Meal, type Slot } from '../data/meals';
import HOLIDAYS from '../data/holidays.json';
import {
  addM, coffeeMacro, maintenance, mealKosher, mealMacro, minIntake, mulM, plateMacro, plateKosher, safeWeeks,
  weeklyRate, workoutKcal, ZERO, SIZE_K, EXTRA_KCAL, KCAL_PER_KG, itemsMacro, type Macro,
} from './nutrition';
import { buildSession, sessionOrder, type Session } from './workouts';

export const PHASE_WEEKS = 12;
export const SLOTS: Slot[] = ['breakfast', 'lunch', 'dinner'];
export const SLOT_TIME: Record<Slot, number> = { breakfast: 8, lunch: 13, dinner: 19.5 };
export const SNACK_TIME = 16.5;
export const COFFEE_TIMES = [8.5, 16.5, 11];

// ───────────────────────── foods & meals with user customisations ─────────────────────────
export function allFoods(s: State): Record<string, Food> {
  return { ...FOOD_BY_ID, ...Object.fromEntries(s.custom.foods.map((f) => [f.id, f])) };
}
export function allMeals(s: State): Meal[] { return [...MEALS, ...s.custom.meals]; }
export function mealById(s: State, id: string): Meal | undefined { return allMeals(s).find((m) => m.id === id); }
export function isAllowed(m: Meal, s: State) { return !m.items.some(([f]) => s.settings.dislikes.includes(f)); }
export const selectableMeals = (s: State, slot: Slot) =>
  allMeals(s).filter((m) => !SPECIAL_MEALS.has(m.id) && m.slots.includes(slot) && isAllowed(m, s));

// ───────────────────────── weight, rate & goal ─────────────────────────
export function currentWeight(s: State): number {
  const w = [...s.weights].sort((a, b) => a.date.localeCompare(b.date));
  return w.length ? w[w.length - 1].kg : s.profile?.startWeight ?? 70;
}
export function weekIndex(s: State, d: ISO) { return s.profile ? Math.floor(diffDays(weekStart(d), s.profile.startDate) / 7) : 0; }
export function phaseOf(s: State, d: ISO) { return Math.max(0, Math.floor(weekIndex(s, d) / PHASE_WEEKS)); }

interface Span { start: ISO; end: ISO; label: string }
export function blockingSpans(s: State): Span[] {
  const spans: Span[] = s.events.map((e) => ({ start: e.start, end: e.end, label: e.label }));
  if (s.settings.holidaysOn) {
    for (const h of HOLIDAYS as { key: string; he: string; en: string; start: string; end: string }[]) {
      if (h.key === 'chanukah') continue; // a regular week; not a feasting holiday
      spans.push({ start: h.start, end: h.end, label: s.settings.lang === 'he' ? h.he : h.en });
    }
  }
  return spans;
}
export function holidayOn(s: State, d: ISO): string | undefined {
  return blockingSpans(s).find((x) => inRange(d, x.start, x.end))?.label;
}

/** Light weeks (diet breaks at maintenance) for a phase: default week 7 (and 12), moved onto long holidays/vacations. */
export function lightWeeksOfPhase(s: State, phase: number): number[] {
  if (!s.profile) return [];
  const first = phase * PHASE_WEEKS;
  const n = s.settings.lightWeeksPerPhase;
  const defaults = n === 2 ? [first + 5, first + 11] : [first + 6];
  const long: number[] = [];
  for (const sp of blockingSpans(s)) {
    const len = diffDays(sp.end, sp.start) + 1;
    if (len < 5) continue;
    const mid = addDays(sp.start, Math.floor(len / 2));
    const wi = Math.floor(diffDays(weekStart(mid), s.profile.startDate) / 7);
    if (wi >= first && wi < first + PHASE_WEEKS && !long.includes(wi)) long.push(wi);
  }
  const chosen = long.slice(0, n);
  for (const d of defaults) if (chosen.length < n && !chosen.some((c) => Math.abs(c - d) < 3)) chosen.push(d);
  while (chosen.length < n) chosen.push(defaults[chosen.length]);
  return chosen.sort((a, b) => a - b);
}
export function isLightWeek(s: State, d: ISO) { return lightWeeksOfPhase(s, phaseOf(s, d)).includes(weekIndex(s, d)); }
/** A short holiday/vacation day (not inside a light week) is a light day. */
export function isLightDay(s: State, d: ISO) {
  if (isLightWeek(s, d)) return true;
  return blockingSpans(s).some((x) => inRange(d, x.start, x.end) && diffDays(x.end, x.start) + 1 < 5);
}

export function rateNow(s: State): number {
  const p = s.profile; if (!p) return 0;
  const kgLeft = currentWeight(s) - p.goalWeight;
  const weeksLeft = diffDays(p.goalDate, today()) / 7;
  return weeklyRate(kgLeft, weeksLeft * (11 / 12));
}
export function goalMeter(s: State) {
  const p = s.profile!;
  const kgLeft = Math.max(0, +(currentWeight(s) - p.goalWeight).toFixed(1));
  const rate = rateNow(s) || 0.4;
  const byDate = Math.max(0, Math.ceil(diffDays(p.goalDate, today()) / 7));
  const byRate = Math.ceil((kgLeft / rate) * (12 / 11));
  return { kgLeft, weeksLeft: kgLeft <= 0 ? 0 : Math.max(byDate, Math.min(byRate, 520)), lost: +(p.startWeight - currentWeight(s)).toFixed(1) };
}
export function safeGoalDate(p: Pick<Profile, 'startWeight' | 'goalWeight'>, from: ISO): ISO {
  return addDays(from, safeWeeks(p.startWeight - p.goalWeight) * 7);
}

// ───────────────────────── weekly plan ─────────────────────────
export function defaultEnv(s: State): Env { return s.settings.defaultEnv; }

export function emptyWeek(s: State): WeekPlan {
  return {
    treatDay: s.settings.treatDay, eatOutDay: s.settings.eatOutDay, workoutDays: [...s.settings.workoutDays],
    bigShabbat: true, menu: {}, assign: {}, env: {}, planned: false,
  };
}
/** Week plan for a given Sunday; generated with sensible defaults if she hasn't planned it yet. */
export function getWeek(s: State, ws: ISO): WeekPlan {
  const w = s.weeks[ws];
  if (w) return w;
  const prev = s.weeks[addDays(ws, -7)];
  const base = emptyWeek(s);
  if (prev) { base.menu = { ...prev.menu }; base.workoutDays = [...prev.workoutDays]; }
  if (!Object.keys(base.menu).length) base.menu = autoMenu(s, base);
  return assignWeek(s, ws, base);
}

/** Slots that need a home-meal choice this week (the "bar" fills toward this). */
export function menuSlots(w: WeekPlan): { breakfast: number; dinner: number; lunch: number } {
  let breakfast = 0, dinner = 0, lunch = 0;
  for (let d = 0; d < 7; d++) {
    if (d !== 6) breakfast++;
    if (d === 5) lunch++;
    if (d !== w.treatDay && d !== w.eatOutDay && d !== 5) dinner++;
  }
  return { breakfast, dinner, lunch };
}
export function menuNeeded(w: WeekPlan) { const m = menuSlots(w); return m.breakfast + m.dinner + m.lunch; }
export function menuChosen(s: State, w: WeekPlan) {
  return Object.entries(w.menu).reduce((t, [id, n]) => (mealById(s, id) ? t + n : t), 0);
}

function favScore(m: Meal, s: State) { return m.items.filter(([f]) => s.settings.favorites.includes(f)).length; }

/** Pick a varied menu that fills every open slot, preferring favourites and batch-cookable meals. */
export function autoMenu(s: State, w: WeekPlan): Record<string, number> {
  const need = menuSlots(w);
  const menu: Record<string, number> = {};
  const pick = (slot: Slot, n: number) => {
    const pool = selectableMeals(s, slot)
      .map((m, i) => ({ m, k: favScore(m, s) * 3 + (m.prep ? 1 : 0) + ((i * 7919) % 10) / 10 }))
      .sort((a, b) => b.k - a.k).map((x) => x.m);
    if (!pool.length) return;
    const distinct = Math.min(pool.length, slot === 'breakfast' ? 3 : 4);
    for (let i = 0; i < n; i++) { const m = pool[i % distinct]; menu[m.id] = (menu[m.id] ?? 0) + 1; }
  };
  pick('breakfast', need.breakfast);
  pick('dinner', need.dinner + need.lunch);
  return menu;
}

/** Spread the chosen menu over the days. Keeps kashrut sensible (no dairy dinner right after a meat lunch where avoidable). */
export function assignWeek(s: State, ws: ISO, w: WeekPlan): WeekPlan {
  const days = weekDays(ws);
  const bQueue: string[] = [], dQueue: string[] = [];
  for (const [id, n] of Object.entries(w.menu)) {
    const m = mealById(s, id); if (!m) continue;
    for (let i = 0; i < n; i++) (m.slots.includes('breakfast') && !m.slots.includes('dinner') ? bQueue : dQueue).push(id);
  }
  // interleave so the same meal isn't on consecutive days
  const spread = (q: string[]) => { const out: string[] = []; const byId: Record<string, number> = {}; q.forEach((id) => (byId[id] = (byId[id] ?? 0) + 1));
    while (Object.values(byId).some((n) => n > 0)) for (const id of Object.keys(byId)) if (byId[id] > 0) { out.push(id); byId[id]--; } return out; };
  const bq = spread(bQueue), dq = spread(dQueue);
  let bi = 0, di = 0;
  const assign: WeekPlan['assign'] = {};
  for (const d of days) {
    const wd = dow(d);
    const a: Partial<Record<Slot, string>> = {};
    const keep = w.assign[d] ?? {};
    // breakfast
    a.breakfast = keep.breakfast ?? (wd === 6 ? 'sat_cake' : bq.length ? bq[bi++ % bq.length] : 'skip');
    // lunch
    if (wd <= 4) a.lunch = keep.lunch ?? 'plate';
    else if (wd === 5) a.lunch = keep.lunch ?? (dq.length ? dq[di++ % dq.length] : 'd_tuna_salad');
    else a.lunch = keep.lunch ?? (w.bigShabbat ? 'shabbat_lunch' : 'shabbat_light');
    // dinner
    if (wd === w.treatDay) a.dinner = wd === 5 ? 'family_friday' : 'treat_event';
    else if (wd === w.eatOutDay) a.dinner = 'eat_out';
    else if (wd === 5) a.dinner = 'family_light';
    else a.dinner = keep.dinner && !SPECIAL_MEALS.has(keep.dinner) ? keep.dinner : dq.length ? dq[di++ % dq.length] : 'd_omelet_salad';
    assign[d] = a;
  }
  return { ...w, assign };
}

// ───────────────────────── budget ─────────────────────────
const DAY_WEIGHT = (w: WeekPlan, wd: number) => (wd === w.treatDay ? 1.14 : wd === 6 ? (w.bigShabbat ? 1.08 : 1.0) : wd === 5 ? 1.0 : 0.95);

export function workoutDaysOf(w: WeekPlan, ws: ISO): ISO[] {
  const days = w.workoutDays.map((d) => addDays(ws, d));
  if (!w.moves) return days.sort();
  return days.map((d) => w.moves![d] ?? d).sort();
}

/** Base calorie target for each day of a week (weekly budget, distributed: lighter weekdays, room for Friday/Shabbat). */
export function weekTargets(s: State, ws: ISO): Record<ISO, number> {
  const p = s.profile!; const w = getWeek(s, ws);
  const kg = currentWeight(s);
  const maint = maintenance(p, kg);
  const rate = rateNow(s);
  const wdays = new Set(workoutDaysOf(w, ws));
  const sessMin = 28;
  const days = weekDays(ws);
  const raw: Record<ISO, number> = {};
  let budget = 0, wsum = 0;
  for (const d of days) {
    const deficit = isLightDay(s, d) ? 0 : (rate * KCAL_PER_KG) / 7;
    const dayNeed = maint + (wdays.has(d) && p.planType !== 'food' ? workoutKcal(kg, sessMin) : 0) - deficit;
    budget += dayNeed * (1 + (s.adjustPct || 0) / 100);
    wsum += DAY_WEIGHT(w, dow(d));
  }
  for (const d of days) raw[d] = Math.max(minIntake(p.gender), Math.round((budget * DAY_WEIGHT(w, dow(d))) / wsum / 10) * 10);
  return raw;
}

// ───────────────────────── a planned day ─────────────────────────
export interface PlannedMeal { slot: Slot; meal: Meal; scale: number; macro: Macro; kosher: Kosher; time: number; target: number }
export interface PlannedDay {
  date: ISO; target: number; light: boolean; holiday?: string;
  meals: PlannedMeal[]; snackId: string; snackMacro: Macro;
  coffee: { cups: number; each: Macro; milk: boolean };
  session?: Session; sessionIndex?: number;
  total: Macro;
}

const ROUND = (x: number) => Math.round(x * 20) / 20;

export function snackFor(s: State, d: ISO) {
  const allowed = SNACKS.filter((x) => !x.items.some(([f]) => s.settings.dislikes.includes(f)));
  const i = Math.abs(diffDays(d, '2024-01-07')) % allowed.length;
  return allowed[i] ?? SNACKS[0];
}

export function painActive(s: State, d: ISO = today()) { return !!s.pain && diffDays(d, s.pain.date) <= 14; }

export function sessionFor(s: State, d: ISO): { session: Session; index: number } | undefined {
  if (!s.profile || s.profile.planType === 'food') return;
  const ws = weekStart(d); const w = getWeek(s, ws);
  const days = workoutDaysOf(w, ws);
  const i = days.indexOf(d);
  if (i < 0) return;
  const order = sessionOrder(days.length, phaseOf(s, d), s.extraWalk);
  const key = order[i] ?? 'W';
  const env = w.env[d] ?? defaultEnv(s);
  const wi = Math.max(0, weekIndex(s, d));
  const g = Math.max(0, wi + s.level.strength);
  const r = Math.max(0, wi + s.level.run);
  return { session: buildSession(key, env, g, r, { pain: painActive(s, d) }), index: i };
}

/** Portion balancing: extras / bigger days earlier in the week gently shrink portions on the remaining days (max −15%). */
export function balanceFactor(s: State, ws: ISO, d: ISO): number {
  const t = today();
  if (d <= t) return 1;
  const targets = weekTargets(s, ws);
  let over = 0;
  for (const day of weekDays(ws)) {
    if (day > t) break;
    const log = s.log[day];
    if (!log) continue;
    over += consumed(s, day).kcal - targets[day];
  }
  if (over <= 50) return 1;
  const remaining = weekDays(ws).filter((x) => x > t).reduce((sum, x) => sum + targets[x], 0);
  return Math.max(0.85, 1 - over / Math.max(remaining, 1));
}

export function planDay(s: State, d: ISO): PlannedDay {
  const foods = allFoods(s);
  const ws = weekStart(d); const w = getWeek(s, ws);
  const targets = weekTargets(s, ws);
  const target = Math.round(targets[d] * balanceFactor(s, ws, d));
  const st = s.settings;
  const coffeeEach = coffeeMacro(st.coffeeSize, st.coffeeMilk);
  const cups = st.coffeeCups;
  const snack = snackFor(s, d);
  const snackMacro = itemsMacro(snack.items, foods);
  const assign = w.assign[d] ?? assignWeek(s, ws, w).assign[d] ?? {};
  const log = s.log[d];

  // fixed parts first
  const fixedKcal = cups * coffeeEach.kcal + snackMacro.kcal;
  const metas = SLOTS.map((slot) => {
    const l = log?.meals[slot];
    const id = l?.status === 'skipped' ? 'skip' : l?.swap ?? assign[slot] ?? 'skip';
    return { slot, meal: mealById(s, id) ?? MEALS.find((m) => m.id === 'skip')! };
  });
  const fixedMeals = metas.filter((x) => x.meal.fixed || x.meal.id === 'skip');
  const fixedMealsKcal = fixedMeals.reduce((t, x) => t + (x.meal.fixed?.kcal ?? 0), 0);
  let rest = Math.max(300, target - fixedKcal - fixedMealsKcal);
  const flex = metas.filter((x) => !x.meal.fixed && x.meal.id !== 'skip');
  const share: Record<Slot, number> = { breakfast: 0.22, lunch: 0.39, dinner: 0.39 };
  const shareSum = flex.reduce((t, x) => t + share[x.slot], 0) || 1;
  if (dow(d) === 6) rest = Math.max(rest, 350);

  const meals: PlannedMeal[] = metas.map(({ slot, meal }) => {
    const slotTarget = meal.fixed ? meal.fixed.kcal : (rest * share[slot]) / shareSum;
    let macro: Macro; let scale = 1; let kosher: Kosher;
    if (meal.id === 'plate') {
      const ch = log?.meals[slot]?.plate ?? { protein: 'chicken', carb: 'rice', veg: 'salad', size: 'regular' as const };
      macro = plateMacro(ch, slotTarget, foods); kosher = plateKosher(ch);
    } else if (meal.id === 'eat_out' && log?.meals[slot]?.outPreset) {
      const pr = EAT_OUT.find((x) => x.id === log.meals[slot]!.outPreset)!;
      macro = { kcal: pr.kcal, p: pr.p, c: pr.c, f: pr.f }; kosher = pr.kosher;
    } else if (meal.fixed || meal.id === 'skip') {
      macro = meal.fixed ? mealMacro(meal, foods) : ZERO; kosher = meal.fixed?.kosher ?? 'parve';
    } else {
      const base = mealMacro(meal, foods).kcal || 1;
      scale = meal.kind === 'shabbat' ? 1 : ROUND(Math.min(1.5, Math.max(0.7, slotTarget / base)));
      macro = mealMacro(meal, foods, scale); kosher = mealKosher(meal, foods);
    }
    return { slot, meal, scale, macro, kosher, time: SLOT_TIME[slot], target: Math.round(slotTarget) };
  });
  const sess = sessionFor(s, d);
  const total = meals.reduce((t, m) => addM(t, m.macro), addM(mulM(coffeeEach, cups), snackMacro));
  return {
    date: d, target, light: isLightDay(s, d), holiday: holidayOn(s, d),
    meals, snackId: snack.id, snackMacro, coffee: { cups, each: coffeeEach, milk: st.coffeeMilk },
    session: sess?.session, sessionIndex: sess?.index, total,
  };
}

// ───────────────────────── what was actually eaten ─────────────────────────
export function consumed(s: State, d: ISO, plan?: PlannedDay): Macro {
  const log: DayLog | undefined = s.log[d];
  if (!log) return ZERO;
  const p = plan ?? planDay(s, d);
  let m = ZERO;
  for (const pm of p.meals) {
    const l = log.meals[pm.slot];
    if (log.catchUp && !l) { m = addM(m, pm.macro); continue; }
    if (!l || l.status !== 'done') continue;
    if (l.boxes && pm.meal.prep) m = addM(m, mulM(pm.macro, l.boxes));
    else m = addM(m, mulM(pm.macro, l.size && pm.meal.id !== 'plate' ? SIZE_K[l.size] : 1));
  }
  if (log.snack?.done || log.catchUp) m = addM(m, p.snackMacro);
  const cups = log.coffee ? log.coffee.cups : log.catchUp ? p.coffee.cups : 0;
  if (cups) m = addM(m, mulM(log.coffee?.black ? coffeeMacro('small', false) : p.coffee.each, cups));
  for (const e of log.extras ?? []) m = addM(m, { kcal: e.kcal, p: e.kcal * 0.03, c: e.kcal * 0.12, f: e.kcal * 0.04 });
  return m;
}
export const extraKcal = (size: keyof typeof EXTRA_KCAL) => EXTRA_KCAL[size];

/** Fraction of today's plan that's checked (meals + snack + workout) – drives the progress ring. */
export function dayProgress(s: State, d: ISO, p = planDay(s, d)) {
  const log = s.log[d];
  const items = p.meals.filter((m) => m.meal.id !== 'skip');
  let total = items.length + 1 + (p.session ? 1 : 0);
  let done = 0;
  if (log) {
    if (log.catchUp) return 1;
    done += items.filter((m) => { const st = log.meals[m.slot]?.status; return st === 'done' || st === 'skipped'; }).length;
    if (log.snack?.done) done++;
    if (p.session && log.workout) done++;
  }
  if (s.profile?.planType === 'workout') { total = p.session ? 1 : 0; done = log?.workout ? 1 : 0; }
  return total ? done / total : 0;
}
export function dayOnPlan(s: State, d: ISO) {
  const l = s.log[d];
  if (!l) return false;
  if (l.catchUp) return true;
  const vals = Object.values(l.meals).filter((m) => m?.status !== 'planned');
  return vals.length > 0 && vals.every((m) => m?.status === 'done' && (!m.size || m.size !== 'large')) && !(l.extras ?? []).some((e) => e.size === 'large');
}
