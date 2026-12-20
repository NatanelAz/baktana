// Old, partial or damaged saved data must never break the app.
import { describe, it, expect, beforeAll } from 'vitest';
import { normalize, fromChunks, emptyState } from '../store';
import { planDay, getWeek, assignWeek } from './plan';
import { weekStart, today, addDays, weekDays } from './dates';
import { weekSummary, weeklyWeights, trend, nextCelebration, unmarkedDays, morningBrief } from './summary';
import { aggregate, dishesForWeek } from './shopping';
import { kashrutWarnings } from './kashrut';
import { buildICS } from './calendar';

beforeAll(() => { (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } as unknown as Storage; });
const profile = { gender: 'f', age: 33, heightCm: 165, startWeight: 76, goalWeight: 66, goalDate: addDays(today(), 210), startDate: addDays(weekStart(today()), -21), planType: 'both', joined: addDays(today(), -21) };

const SAMPLES: Record<string, unknown> = {
  'v1.0 settings (no new fields)': { v: 1, profile, settings: { lang: 'he', theme: 'auto', coffeeCups: 2 }, weights: [{ date: today(), kg: 75 }] },
  'nulls everywhere': { profile, settings: null, weights: null, events: null, weeks: null, log: null, custom: null, level: null, seen: null },
  'wrong types': { profile, settings: { allergies: 'gluten', favMeals: {}, exSwaps: [], proteinPerKg: 'x', diet: 'vegan' }, weights: [{ kg: '70' }, null], log: [] },
  'empty object': { profile },
};

describe.each(Object.entries(SAMPLES))('saved data: %s', (_n, raw) => {
  it('normalizes and every screen calculation works for 4 weeks', () => {
    const s = normalize(raw as never);
    expect(Array.isArray(s.settings.allergies)).toBe(true);
    for (let w = -3; w <= 0; w++) {
      const ws = addDays(weekStart(today()), 7 * w);
      s.weeks[ws] = assignWeek(s, ws, getWeek(s, ws));
      for (const d of weekDays(ws)) { const p = planDay(s, d); expect(p.meals.length).toBeGreaterThan(0); kashrutWarnings(s, d, p); }
      weekSummary(s, ws); weeklyWeights(s); trend(s); nextCelebration(s); unmarkedDays(s); morningBrief(s, today());
      aggregate(dishesForWeek(s, ws, false));
    }
    buildICS(s, { food: true, workout: true, weeks: 2, workoutTime: '18:30' });
  });
});

it('a cloud core piece from an older version keeps all new settings', () => {
  const s = fromChunks({ core: { profile, settings: { lang: 'en' } } }, emptyState());
  expect(s.settings.lang).toBe('en');
  expect(s.settings.exSwaps).toEqual({});
  expect(s.settings.diet).toBe('all');
});
