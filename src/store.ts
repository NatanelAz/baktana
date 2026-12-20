// App state: one object, saved instantly on the device (localStorage) and synced to the cloud in chunks.
import { useSyncExternalStore } from 'react';
import type { State, Settings, DayLog } from './types';
import type { ISO } from './logic/dates';

const KEY = 'baktana:v1';

export const DEFAULT_SETTINGS: Settings = {
  lang: 'he', theme: 'auto', meatDairyWaitH: 3, planningDay: 4, cookDays: [0, 3], treatDay: 5, eatOutDay: 4,
  workoutDays: [0, 2, 3], dislikes: [], favorites: [], coffeeCups: 2, coffeeMilk: true, coffeeSize: 'regular',
  notifyTime: '08:00', notifyOn: false, useBoxes: false, lightWeeksPerPhase: 1, holidaysOn: true, defaultEnv: 'gym', showKcal: true, proteinPerKg: 1.6, fatPct: 30, workoutTime: '18:30', favMeals: [], diet: 'all', allergies: [], kosher: true, lifeStage: 'none', trimester: 1, exSwaps: {},
};

export const emptyState = (): State => ({
  v: 1, updatedAt: 0, settings: { ...DEFAULT_SETTINGS }, weights: [], events: [], weeks: {}, log: {}, reviews: {}, phases: {},
  level: { strength: 0, run: 0 }, pain: null, custom: { foods: [], meals: [] }, shop: {}, celebrated: [], seen: {}, adjustPct: 0, extraWalk: false,
});

/** Make any saved copy (older app version, cloud, half-written) safe to use: every field exists with the right shape. */
export function normalize(raw: Partial<State> | null | undefined): State {
  const e = emptyState();
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<State>;
  const obj = <T,>(v: unknown, d: T): T => (v && typeof v === 'object' && !Array.isArray(v) ? (v as T) : d);
  const arr = <T,>(v: unknown, d: T[]): T[] => (Array.isArray(v) ? (v as T[]) : d);
  const settings = { ...DEFAULT_SETTINGS, ...obj(r.settings, {}) } as Settings;
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    const d = DEFAULT_SETTINGS[k];
    if (Array.isArray(d) && !Array.isArray(settings[k])) (settings as unknown as Record<string, unknown>)[k] = d;
    else if (d !== null && typeof d === 'object' && !Array.isArray(d) && (typeof settings[k] !== 'object' || settings[k] === null)) (settings as unknown as Record<string, unknown>)[k] = d;
    else if (typeof d === 'number' && !Number.isFinite(settings[k] as number)) (settings as unknown as Record<string, unknown>)[k] = d;
  }
  return {
    ...e, ...r, settings,
    weights: arr<State['weights'][number]>(r.weights, []).filter((w) => w && typeof w.kg === 'number' && typeof w.date === 'string'),
    events: arr(r.events, []), weeks: obj(r.weeks, {}), log: obj(r.log, {}), reviews: obj(r.reviews, {}), phases: obj(r.phases, {}),
    level: { ...e.level, ...obj(r.level, {}) }, custom: { foods: arr(r.custom?.foods, []), meals: arr(r.custom?.meals, []) },
    shop: obj(r.shop, {}), celebrated: arr(r.celebrated, []), seen: obj(r.seen, {}),
    adjustPct: typeof r.adjustPct === 'number' ? r.adjustPct : 0,
  } as State;
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch { /* storage unavailable – start fresh */ }
  return emptyState();
}

let state: State = load();
const listeners = new Set<() => void>();
const changeHooks = new Set<(s: State) => void>();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota or private mode */ }
}

export const getState = () => state;
export function setState(next: State, opts: { silent?: boolean } = {}) {
  state = next; persist();
  listeners.forEach((l) => l());
  if (!opts.silent) changeHooks.forEach((h) => h(state));
}
/** Mutate a copy of the state and save it. */
export function update(fn: (d: State) => void) {
  const d = structuredClone(state);
  fn(d);
  d.updatedAt = Date.now();
  setState(d);
}
export function onChange(h: (s: State) => void) { changeHooks.add(h); return () => { changeHooks.delete(h); }; }
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => sel(state));
}
export const useState$ = () => useStore((s) => s);

export function dayLog(d: State, date: ISO): DayLog {
  if (!d.log[date]) d.log[date] = { meals: {} };
  return d.log[date];
}
export function resetAll() { setState(emptyState()); }

// ── chunking for sync: core / log:YYYY-MM / plan:YYYY ──
export type Chunks = Record<string, unknown>;
export function toChunks(s: State): Chunks {
  const { log, weeks, reviews, shop, ...core } = s;
  const out: Chunks = { core };
  for (const [d, v] of Object.entries(log)) { const k = `log_${d.slice(0, 7)}`; ((out[k] ??= {}) as Record<string, unknown>)[d] = v; }
  const plan = (y: string) => (out[`plan_${y}`] ??= { weeks: {}, reviews: {}, shop: {} }) as { weeks: Record<string, unknown>; reviews: Record<string, unknown>; shop: Record<string, unknown> };
  for (const [d, v] of Object.entries(weeks)) plan(d.slice(0, 4)).weeks[d] = v;
  for (const [d, v] of Object.entries(reviews)) plan(d.slice(0, 4)).reviews[d] = v;
  for (const [d, v] of Object.entries(shop)) plan(d.slice(0, 4)).shop[d] = v;
  return out;
}
export function fromChunks(chunks: Chunks, base: State): State {
  const s: State = { ...base, log: { ...base.log }, weeks: { ...base.weeks }, reviews: { ...base.reviews }, shop: { ...base.shop } };
  for (const [k, v] of Object.entries(chunks)) {
    if (k === 'core') Object.assign(s, v as object, { settings: { ...DEFAULT_SETTINGS, ...(v as State).settings } });
    else if (k.startsWith('log_')) {
      const month = k.slice(4);
      for (const d of Object.keys(s.log)) if (d.startsWith(month)) delete s.log[d];
      Object.assign(s.log, v);
    } else if (k.startsWith('plan_')) {
      const y = k.slice(5); const p = v as { weeks: object; reviews: object; shop: object };
      for (const key of ['weeks', 'reviews', 'shop'] as const) {
        for (const d of Object.keys(s[key])) if (d.startsWith(y)) delete (s[key] as Record<string, unknown>)[d];
        Object.assign(s[key], p[key] ?? {});
      }
    }
  }
  return normalize(s);
}
