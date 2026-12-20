// The planning engine: phases of 12 weeks, light (maintenance) weeks, weekly calorie budget,
// default weekly menu and the concrete plan for any given day.

import type { State, WeekPlan, Env, DayLog, Profile } from '../types';
import type { ISO } from './dates';
import { addDays, diffDays, dow, today, weekDays, weekStart, inRange } from './dates';
import { FOOD_BY_ID, type Food, type Kosher } from '../data/foods';
import { MEALS, SNACKS, SPECIAL_MEALS, EAT_OUT, type Meal, type Slot } from '../data/meals';
import HOLIDAYS from '../data/holidays.json';
import { FOOD_TAGS, OUT_TAGS, violation, type Restrictions } from '../data/restrictions';
import { PLATE_CARB, PLATE_PROTEIN, PLATE_VEG, HUNGRY, type Snack } from '../data/meals';
import {
  type MilkType, addM, subM, M, coffeeMacro, maintenance, mealKosher, mealMacro, minIntake, mulM, plateMacro, plateKosher, safeWeeks, foodMacro,
  weeklyRate, workoutKcal, ZERO, SIZE_K, EXTRA_KCAL, KCAL_PER_KG, itemsMacro, dayTargets, type Macro, type Targets,
} from './nutrition';
import { buildSession, sessionOrder, type Session } from './workouts';

export const PHASE_WEEKS = 12;
export const SLOTS: Slot[] = ['breakfast', 'lunch', 'dinner'];
export const SPECIAL_IDS = SPECIAL_MEALS;
export const SLOT_TIME: Record<Slot, number> = { breakfast: 8, lunch: 13, dinner: 19.5 };
export const SNACK_TIME = 16.5;
export const COFFEE_TIMES = [8.5, 16.5, 11];

// ───────────────────────── foods & meals with user customisations ─────────────────────────
export function allFoods(s: State): Record<string, Food> {
  return { ...FOOD_BY_ID, ...Object.fromEntries(s.custom.foods.map((f) => [f.id, f])) };
}
export function allMeals(s: State): Meal[] { return [...MEALS, ...s.custom.meals]; }
export function mealById(s: State, id: string): Meal | undefined { return allMeals(s).find((m) => m.id === id); }
// ───────────────────────── restrictions (SAFETY-CRITICAL) ─────────────────────────
// Layer 1: every list the user can pick from is filtered here. Layer 2: assignWeek only uses allowed meals.
// Layer 3: planDay re-checks every planned ingredient and replaces anything not allowed. Layer 4: unit tests over many combinations.
export function restrictions(s: State): Restrictions {
  const st = s.settings;
  return { diet: st.diet ?? 'all', allergies: st.allergies ?? [], kosher: st.kosher ?? true, lifeStage: st.lifeStage ?? 'none', trimester: st.trimester ?? 1 };
}
export function foodTags(s: State, id: string) { return FOOD_TAGS[id] ?? allFoods(s)[id]?.tags; }
export function foodViolation(s: State, id: string): string | null {
  if (s.settings.dislikes.includes(id)) return 'dislike';
  if (!allFoods(s)[id]) return 'missing';
  return violation(foodTags(s, id), restrictions(s));
}
export const foodAllowed = (s: State, id: string) => !foodViolation(s, id);
export const itemsAllowed = (s: State, items: [string, number][]) => items.every(([id]) => foodAllowed(s, id));
/** Meals with an ingredient list must be fully allowed. Fixed estimates (family meal, eating out) have no list: allowed, but flagged as "check yourself". */
export function isAllowed(m: Meal, s: State) { return m.fixed || m.id === 'skip' || m.id === 'plate' ? true : itemsAllowed(s, m.items); }
export const outAllowed = (s: State, presetId: string) => !violation(OUT_TAGS[presetId], restrictions(s));
export const unknownContents = (m: Meal) => !!m.fixed;
/** Milk for coffee: cow's milk if allowed, else soy, else oat, else none (black coffee). */
export function milkType(s: State): MilkType | null {
  if (foodAllowed(s, 'milk')) return 'cow';
  if (foodAllowed(s, 'soy_drink')) return 'soy';
  if (foodAllowed(s, 'oat_drink')) return 'oat';
  return null;
}
export const allowedSnacks = (s: State) => SNACKS.filter((x) => itemsAllowed(s, x.items));
export const allowedHungry = (s: State) => HUNGRY.filter((x) => itemsAllowed(s, x.items));
export const allowedPlate = (s: State) => ({
  protein: PLATE_PROTEIN.filter((o) => foodAllowed(s, o.food)),
  carb: PLATE_CARB.filter((o) => !o.food || foodAllowed(s, o.food)),
  veg: PLATE_VEG.filter((o) => foodAllowed(s, o.food)),
});
export function safeFallback(s: State, slot: Slot): string { return selectableMeals(s, slot)[0]?.id ?? 'skip'; }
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
  if (s.settings.lifeStage === 'pregnant') return 0; // no weight loss during pregnancy
  const kgLeft = currentWeight(s) - p.goalWeight;
  const weeksLeft = diffDays(p.goalDate, today()) / 7;
  const r = weeklyRate(kgLeft, weeksLeft * (11 / 12));
  return s.settings.lifeStage === 'breastfeeding' ? Math.min(r, 0.25) : r;
}
/** Extra energy: pregnancy 2nd/3rd trimester (+340/+450, IOM), breastfeeding (+330). */
export function lifeStageExtra(s: State) {
  const st = s.settings;
  if (st.lifeStage === 'pregnant') return st.trimester === 3 ? 450 : st.trimester === 2 ? 340 : 0;
  if (st.lifeStage === 'breastfeeding') return 330;
  return 0;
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

function favScore(m: Meal, s: State) { return m.items.filter(([f]) => s.settings.favorites.includes(f)).length + (s.settings.favMeals?.includes(m.id) ? 5 : 0); }
/** Vegetarian = no meat and no fish (eggs and dairy are fine). */
export function isVeggie(m: Meal, foods: Record<string, Food>) { return !m.fixed && m.items.every(([id]) => foods[id] && foods[id].kosher !== 'meat' && foods[id].dept !== 'fish' && foods[id].id !== 'tuna_can'); }
export function toggleFavMeal(d: State, id: string) {
  const f = d.settings.favMeals ?? [];
  d.settings.favMeals = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
}

/** Pick a varied menu that fills every open slot, preferring favourites and batch-cookable meals. */
export function autoMenu(s: State, w: WeekPlan): Record<string, number> {
  const need = menuSlots(w);
  const menu: Record<string, number> = {};
  const pick = (slot: Slot, n: number) => {
    const pool = selectableMeals(s, slot)
      .map((m, i) => { const mm = mealMacro(m, allFoods(s)); const protShare = (mm.p * 4) / Math.max(mm.kcal, 1);
        return { m, k: favScore(m, s) * 3 + (m.prep ? 1 : 0) + (protShare >= 0.25 ? 1.5 : protShare < 0.18 ? -1 : 0) + ((i * 7919) % 10) / 10 }; })
      .sort((a, b) => b.k - a.k).map((x) => x.m);
    if (!pool.length) return;
    const distinct = Math.min(pool.length, slot === 'breakfast' ? 3 : 5);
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
    const m = mealById(s, id); if (!m || !isAllowed(m, s)) continue;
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
    const keep: Partial<Record<Slot, string>> = {};
    for (const [sl, id] of Object.entries(w.assign[d] ?? {})) { const m = mealById(s, id as string); if (m && isAllowed(m, s)) keep[sl as Slot] = id as string; }
    const satCake = mealById(s, 'sat_cake');
    // breakfast
    a.breakfast = keep.breakfast ?? (wd === 6 && satCake && isAllowed(satCake, s) ? 'sat_cake' : bq.length ? bq[bi++ % bq.length] : 'skip');
    // lunch
    if (wd <= 4) a.lunch = keep.lunch ?? 'plate';
    else if (wd === 5) a.lunch = keep.lunch ?? (dq.length ? dq[di++ % dq.length] : safeFallback(s, 'lunch'));
    else a.lunch = keep.lunch ?? (w.bigShabbat ? 'shabbat_lunch' : 'shabbat_light');
    // dinner
    if (wd === w.treatDay) a.dinner = wd === 5 ? 'family_friday' : 'treat_event';
    else if (wd === w.eatOutDay) a.dinner = 'eat_out';
    else if (wd === 5) a.dinner = 'family_light';
    else a.dinner = keep.dinner && !SPECIAL_MEALS.has(keep.dinner) ? keep.dinner : dq.length ? dq[di++ % dq.length] : safeFallback(s, 'dinner');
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
    const dayNeed = maint + lifeStageExtra(s) + (wdays.has(d) && p.planType !== 'food' ? workoutKcal(kg, sessMin) : 0) - deficit;
    budget += dayNeed * (1 + (s.adjustPct || 0) / 100);
    wsum += DAY_WEIGHT(w, dow(d));
  }
  const floor = s.settings.lifeStage === 'breastfeeding' ? 1800 : s.settings.lifeStage === 'pregnant' ? Math.max(1800, minIntake(p.gender)) : minIntake(p.gender);
  for (const d of days) raw[d] = Math.max(floor, Math.round((budget * DAY_WEIGHT(w, dow(d))) / wsum / 10) * 10);
  return raw;
}

// ───────────────────────── a planned day ─────────────────────────
export interface PlannedMeal {
  slot: Slot; meal: Meal; scale: number; macro: Macro; kosher: Kosher; time: number; target: number;
  items: [string, number][];      // planned grams per ingredient (already adjusted to the day's targets)
  protein?: number;               // protein target for this slot (used by build-a-plate)
}
export interface PlannedDay {
  date: ISO; target: number; targets: Targets; light: boolean; holiday?: string;
  meals: PlannedMeal[]; snackId: string; snack: Snack; snackMacro: Macro;
  coffee: { cups: number; each: Macro; milk: boolean; milkType: MilkType | null };
  session?: Session; sessionIndex?: number;
  total: Macro;
}


export const NO_SNACK: Snack = { id: 'none', he: 'אין חטיף מתאים להגדרות', en: 'No suitable snack', items: [] };
export function snackFor(s: State, d: ISO): Snack {
  const chosen = s.log[d]?.snack?.id;
  const allowed = allowedSnacks(s);
  if (chosen) { const c = allowed.find((x) => x.id === chosen); if (c) return c; }
  if (!allowed.length) return NO_SNACK;
  return allowed[Math.abs(diffDays(d, '2024-01-07')) % allowed.length];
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
  return { session: buildSession(key, env, g, r, { pain: painActive(s, d), pregnant: s.settings.lifeStage === 'pregnant', swaps: s.settings.exSwaps }), index: i };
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

/** Ingredient groups the planner may resize separately: protein foods, carbs, fats, and vegetables (veg only grow, for fibre & volume). */
const groupOf = (f: Food | undefined) => (!f ? -1 : f.role === 'protein' ? 0 : f.role === 'carb' ? 1 : f.role === 'fat' ? 2 : f.role === 'veg' ? 3 : -1);
const BOUNDS: [number, number][] = [[0.75, 1.8], [0.4, 1.5], [0.4, 2.0], [1, 2]];

/** One scale per group so the day's home meals land on kcal, protein, carbs, fat – and reach the fibre minimum.
 *  Weighted least squares (kcal units), coordinate descent with bounds; fibre counts only when below target. */
export function solveGroups(items: { food: Food; g: number }[], R: { kcal: number; p: number; c: number; f: number; fib: number }): number[] {
  const NG = 4;
  const G = Array.from({ length: NG }, (_, gi) => items.filter((x) => groupOf(x.food) === gi).reduce((acc, x) => addM(acc, foodMacro(x.food, x.g)), ZERO));
  const V = items.filter((x) => groupOf(x.food) < 0).reduce((acc, x) => addM(acc, foodMacro(x.food, x.g)), ZERO);
  const rows = [(m: Macro) => m.kcal, (m: Macro) => m.p * 4, (m: Macro) => m.c * 4, (m: Macro) => m.f * 9, (m: Macro) => m.fib * 25];
  const tgt = [R.kcal, R.p * 4, R.c * 4, R.f * 9, R.fib * 25];
  const w = [3, 2, 1, 1, 1];
  const oneSided = [false, false, false, false, true]; // fibre: only a shortfall is penalised
  const sc = Array(NG).fill(1);
  const val = (k: number) => rows[k](V) + G.reduce((t, gm, h) => t + rows[k](gm) * sc[h], 0);
  for (let it = 0; it < 50; it++) {
    for (let g = 0; g < NG; g++) {
      let num = 0, den = 0;
      for (let k = 0; k < rows.length; k++) {
        if (oneSided[k] && val(k) >= tgt[k]) continue;
        const bk = rows[k](G[g]);
        const ak = val(k) - rows[k](G[g]) * sc[g] - tgt[k];
        num += w[k] * ak * bk; den += w[k] * bk * bk;
      }
      if (den > 0) sc[g] = Math.min(BOUNDS[g][1], Math.max(BOUNDS[g][0], -num / den));
    }
  }
  return sc.map((x) => Math.round(x * 20) / 20);
}

export function planDay(s: State, d: ISO): PlannedDay {
  const foods = allFoods(s);
  const ws = weekStart(d); const w = getWeek(s, ws);
  const weekT = weekTargets(s, ws);
  const target = Math.round(weekT[d] * balanceFactor(s, ws, d));
  const st = s.settings;
  const p = s.profile;
  const T = dayTargets(target, p?.gender ?? 'f', p?.goalWeight ?? 65, st.proteinPerKg, st.fatPct);
  const mt = milkType(s);
  const coffeeEach = coffeeMacro(st.coffeeSize, st.coffeeMilk && !!mt, mt ?? 'cow');
  const cups = st.lifeStage === 'pregnant' ? Math.min(st.coffeeCups, 2) : st.coffeeCups; // caffeine ≤ 200 mg/day in pregnancy
  const snack = snackFor(s, d);
  const snackMacro = itemsMacro(snack.items, foods);
  const assign = w.assign[d] ?? assignWeek(s, ws, w).assign[d] ?? {};
  const log = s.log[d];
  const share: Record<Slot, number> = { breakfast: 0.22, lunch: 0.39, dinner: 0.39 };

  const metas = SLOTS.map((slot) => {
    const l = log?.meals[slot];
    let id = l?.status === 'skipped' ? 'skip' : l?.swap ?? assign[slot] ?? 'skip';
    let meal = mealById(s, id);
    // guard: anything not allowed by the current restrictions is replaced by a safe meal
    if (!meal || !isAllowed(meal, s)) { id = safeFallback(s, slot); meal = mealById(s, id); }
    return { slot, meal: meal ?? MEALS.find((m) => m.id === 'skip')! };
  });
  const isFixed = (m: Meal) => !!m.fixed || m.id === 'skip' || m.kind === 'shabbat';
  const out: Record<string, PlannedMeal> = {};
  const mk = (slot: Slot, meal: Meal, macro: Macro, kosher: Kosher, items: [string, number][], tgt: number, protein?: number): PlannedMeal =>
    ({ slot, meal, scale: 1, macro, kosher, time: SLOT_TIME[slot], target: Math.round(tgt), items, protein });

  // 1) fixed parts: coffee, snack, family / Shabbat / eating-out estimates
  let R: Macro = subM(subM(M(T.kcal, T.p, T.c, T.f, T.fib), mulM(coffeeEach, cups)), snackMacro);
  for (const { slot, meal } of metas.filter((x) => isFixed(x.meal) || x.meal.id === 'eat_out')) {
    let macro: Macro; let kosher: Kosher = meal.fixed?.kosher ?? 'parve';
    const pr = meal.id === 'eat_out' ? EAT_OUT.find((x) => x.id === log?.meals[slot]?.outPreset && outAllowed(s, x.id)) : undefined;
    if (pr) { macro = M(pr.kcal, pr.p, pr.c, pr.f, pr.fib ?? 5, pr.fs ?? 8); kosher = pr.kosher; }
    else if (meal.fixed) macro = M(meal.fixed.kcal, meal.fixed.p, meal.fixed.c, meal.fixed.f, meal.fixed.fib, meal.fixed.fs);
    else if (meal.id === 'skip') macro = ZERO;
    else { macro = mealMacro(meal, foods); kosher = mealKosher(meal, foods); }
    out[slot] = mk(slot, meal, macro, kosher, meal.fixed ? [] : meal.items, macro.kcal);
    R = subM(R, macro);
  }
  const flex = metas.filter((x) => !out[x.slot]);
  const shareSum = flex.reduce((t, x) => t + share[x.slot], 0) || 1;
  const floorKcal = Math.max(300, R.kcal);
  R = { ...R, kcal: floorKcal, p: Math.max(R.p, 15), c: Math.max(R.c, 30), f: Math.max(R.f, 8), fib: Math.max(R.fib, 0) };

  // 2) build-a-plate (buffet): hand portions sized to its share of calories and protein
  for (const { slot, meal } of flex.filter((x) => x.meal.id === 'plate')) {
    const k = share[slot] / shareSum;
    const ap = allowedPlate(s);
    const raw = log?.meals[slot]?.plate;
    const ch = {
      protein: ap.protein.find((o) => o.id === raw?.protein)?.id ?? ap.protein[0]?.id ?? 'legumes',
      carb: ap.carb.find((o) => o.id === raw?.carb)?.id ?? ap.carb[0]?.id ?? 'none',
      veg: ap.veg.find((o) => o.id === raw?.veg)?.id ?? ap.veg[0]?.id ?? 'salad',
      size: raw?.size ?? ('regular' as const),
    };
    const macro = plateMacro(ch, R.kcal * k, foods, R.p * k);
    out[slot] = mk(slot, meal, macro, plateKosher(ch), [], R.kcal * k, R.p * k);
  }
  const used = flex.filter((x) => x.meal.id === 'plate').reduce((acc, x) => addM(acc, out[x.slot].macro), ZERO);
  R = subM(R, used);
  const home = flex.filter((x) => x.meal.id !== 'plate');
  const homeShare = home.reduce((t, x) => t + share[x.slot], 0) || 1;

  // 3) home meals: size each to its slot's calories, then resize protein / carbs / fat together to hit the day's targets
  const sized = home.map(({ slot, meal }) => {
    const slotK = (Math.max(R.kcal, 250) * share[slot]) / homeShare;
    const k = Math.min(1.5, Math.max(0.7, slotK / (mealMacro(meal, foods).kcal || 1)));
    return { slot, meal, slotK, items: meal.items.map(([id, g]) => [id, g * k] as [string, number]) };
  });
  const sc = sized.length ? solveGroups(sized.flatMap((x) => x.items.filter(([id]) => foods[id]).map(([id, g]) => ({ food: foods[id], g }))), R) : [1, 1, 1, 1];
  for (const x of sized) {
    const items = x.items.map(([id, g]) => { const gi = groupOf(foods[id]); return [id, Math.round(g * (gi >= 0 ? sc[gi] : 1))] as [string, number]; });
    out[x.slot] = mk(x.slot, x.meal, itemsMacro(items, foods), mealKosher(x.meal, foods), items, x.slotK);
  }

  // final safety check: no planned ingredient may violate a restriction
  const meals = SLOTS.map((slot) => {
    const pm = out[slot];
    if (pm.items.some(([id]) => !foodAllowed(s, id))) return mk(slot, MEALS.find((m) => m.id === 'skip')!, ZERO, 'parve', [], 0);
    return pm;
  });
  const sess = sessionFor(s, d);
  const total = meals.reduce((t, m) => addM(t, m.macro), addM(mulM(coffeeEach, cups), snackMacro));
  return {
    date: d, target, targets: T, light: isLightDay(s, d), holiday: holidayOn(s, d),
    meals, snackId: snack.id, snack, snackMacro, coffee: { cups, each: coffeeEach, milk: st.coffeeMilk && !!mt, milkType: mt },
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
  for (const e of log.extras ?? []) m = addM(m, M(e.kcal, e.kcal * 0.03, e.kcal * 0.12, e.kcal * 0.04, e.kcal * 0.003, e.size === 'snack' ? 0 : e.kcal * 0.03));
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
