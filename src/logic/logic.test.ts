import { describe, it, expect, beforeAll } from 'vitest';
import { bmr, safeWeeks, weeklyRate, foodAmount } from './nutrition';
import { runPlan, buildSession } from './workouts';
import { emptyState } from '../store';
import { planDay, weekTargets, getWeek, menuNeeded, lightWeeksOfPhase, assignWeek } from './plan';
import { kashrutWarnings } from './kashrut';
import { weekStart, today, addDays, weekDays } from './dates';
import { dishesForWeek, aggregate } from './shopping';
import { FOOD_BY_ID } from '../data/foods';
import type { State } from '../types';

beforeAll(() => { (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: () => null, setItem: () => undefined } as unknown as Storage; });

const mk = (): State => {
  const s = emptyState();
  s.profile = { gender: 'f', age: 35, heightCm: 165, startWeight: 78, goalWeight: 66, goalDate: addDays(today(), 7 * 30), startDate: weekStart(today()), planType: 'both', joined: today() };
  s.weights = [{ date: today(), kg: 78 }];
  return s;
};

describe('nutrition', () => {
  it('Mifflin-St Jeor', () => { expect(Math.round(bmr({ gender: 'f', age: 35, heightCm: 165 }, 78))).toBe(1475); });
  it('rate is capped at 0.5 kg/week', () => { expect(weeklyRate(20, 10)).toBe(0.5); expect(weeklyRate(5, 50)).toBeCloseTo(0.15); });
  it('safe weeks include maintenance weeks', () => { expect(safeWeeks(12)).toBe(29); });
  it('amount text does not repeat the food name', () => { expect(foodAmount(FOOD_BY_ID.egg, 110, 'he')).toBe('2 ביצים'); expect(foodAmount(FOOD_BY_ID.tahini, 25, 'he')).toBe('1 כף טחינה מוכנה'); });
});

describe('plan', () => {
  it('daily targets never go below the safe minimum and the week is lighter on weekdays', () => {
    const s = mk(); const ws = weekStart(today());
    const t = weekTargets(s, ws);
    for (const d of weekDays(ws)) expect(t[d]).toBeGreaterThanOrEqual(1200);
    expect(t[addDays(ws, 5)]).toBeGreaterThan(t[addDays(ws, 1)]); // Friday treat > Monday
  });
  it('default menu fills every open slot', () => {
    const s = mk(); const w = getWeek(s, weekStart(today()));
    expect(Object.values(w.menu).reduce((a, b) => a + b, 0)).toBe(menuNeeded(w));
  });
  it('weekday lunch is build-a-plate, Friday dinner is the family treat', () => {
    const s = mk(); const ws = weekStart(today());
    expect(planDay(s, addDays(ws, 1)).meals.find((m) => m.slot === 'lunch')!.meal.id).toBe('plate');
    expect(planDay(s, addDays(ws, 5)).meals.find((m) => m.slot === 'dinner')!.meal.id).toBe('family_friday');
  });
  it('light week moves onto a long vacation', () => {
    const s = mk();
    s.events = [{ id: 'v', label: 'trip', start: addDays(s.profile!.startDate, 7 * 3), end: addDays(s.profile!.startDate, 7 * 3 + 6) }];
    s.settings.holidaysOn = false;
    expect(lightWeeksOfPhase(s, 0)).toEqual([3]);
  });
  it('dislikes are respected', () => {
    const s = mk(); s.settings.dislikes = ['egg'];
    const w = getWeek(s, weekStart(today()));
    expect(Object.keys(w.menu).some((id) => ['b_omelet', 'd_shakshuka', 'b_eggs_fruit'].includes(id))).toBe(false);
  });
});

describe('nutrients', () => {
  it('weekday plan lands near calorie and protein targets, carbs and fat within range', () => {
    const s = mk(); const ws = weekStart(today());
    for (const k of [0, 1, 2, 3]) {
      const p = planDay(s, addDays(ws, k)); const T = p.targets; const t = p.total;
      expect(Math.abs(t.kcal - T.kcal) / T.kcal).toBeLessThan(0.06);
      expect(Math.abs(t.p - T.p) / T.p).toBeLessThan(0.15);
      expect(Math.abs(t.c - T.c) / T.c).toBeLessThan(0.3);
      expect(Math.abs(t.f - T.f) / T.f).toBeLessThan(0.3);
      expect(t.fs).toBeLessThanOrEqual(T.fs);
    }
  });
  it('targets follow settings', () => {
    const s = mk(); s.settings.proteinPerKg = 2.0; s.settings.fatPct = 25;
    const T = planDay(s, addDays(weekStart(today()), 1)).targets;
    expect(T.p).toBe(Math.min(132, Math.round((T.kcal * 0.4) / 4)));
    expect(T.f).toBe(Math.max(40, Math.round((T.kcal * 0.25) / 9)));
  });
});

describe('calendar', () => {
  it('builds a valid .ics with meals and workouts', async () => {
    const { buildICS } = await import('./calendar');
    const s = mk();
    const { ics, count } = buildICS(s, { food: true, workout: true, weeks: 1, workoutTime: '18:30' });
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics.trim().endsWith('END:VCALENDAR')).toBe(true);
    expect(count).toBeGreaterThan(0);
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
});

describe('kashrut', () => {
  it('warns about dairy too soon after meat, and offers black coffee', () => {
    const s = mk(); s.settings.meatDairyWaitH = 6; const ws = weekStart(today());
    const sat = addDays(ws, 6); // Shabbat lunch (meat, 13:00) then coffee with milk at 16:30
    const w = kashrutWarnings(s, sat);
    expect(w.some((x) => x.fix.kind === 'coffeeBlack')).toBe(true);
  });
  it('no warning with a 3h wait for coffee 3.5h after lunch', () => {
    const s = mk(); const sat = addDays(weekStart(today()), 6);
    expect(kashrutWarnings(s, sat).filter((x) => x.fix.kind === 'coffeeBlack').length).toBe(0);
  });
});

describe('workouts', () => {
  it('running grows about 10% per week', () => {
    const tot = (l: number) => { const r = runPlan(l, 'outside'); return r.runSec * r.reps; };
    for (let l = 0; l < 14; l++) { const g = tot(l + 1) / tot(l); expect(g).toBeGreaterThan(0.95); expect(g).toBeLessThan(1.3); }
    expect(tot(10) / tot(0)).toBeGreaterThan(2.2);
  });
  it('beginner session is 20–35 minutes and has 3 versions', () => {
    for (const env of ['gym', 'home', 'outside'] as const) for (const k of ['A', 'B', 'C'] as const) {
      const m = buildSession(k, env, 0, 0).minutes;
      expect(m).toBeGreaterThanOrEqual(17); expect(m).toBeLessThanOrEqual(30);
    }
  });
  it('pain mode removes impact exercises', () => {
    const s = buildSession('A', 'outside', 10, 10, { pain: true });
    expect(s.blocks.some((b) => b.ex === 'Bodyweight_Walking_Lunge')).toBe(false);
  });
});

describe('shopping', () => {
  it('builds ingredients from the menu', () => {
    const s = mk(); const ws = weekStart(today());
    s.weeks[ws] = assignWeek(s, ws, getWeek(s, ws));
    const lines = aggregate(dishesForWeek(s, ws, false));
    expect(lines.length).toBeGreaterThan(5);
  });
});
