// SAFETY tests for dietary restrictions & allergies. These run on every deploy; a failure blocks publishing.
import { describe, it, expect, beforeAll } from 'vitest';
import { emptyState } from '../store';
import { FOODS } from '../data/foods';
import { MEALS, SNACKS, HUNGRY, EAT_OUT, PLATE_PROTEIN, PLATE_CARB, PLATE_VEG } from '../data/meals';
import { FOOD_TAGS, OUT_TAGS, ALLERGENS, violation, type Allergen, type Diet, type LifeStage } from '../data/restrictions';
import {
  planDay, getWeek, assignWeek, selectableMeals, allowedSnacks, allowedHungry, allowedPlate, outAllowed, foodViolation, milkType, SLOTS,
} from './plan';
import { dishesForWeek, aggregate } from './shopping';
import { kashrutWarnings } from './kashrut';
import { weekStart, today, addDays, weekDays } from './dates';
import { buildSession, PREG_UNSAFE } from './workouts';
import type { State } from '../types';

beforeAll(() => { (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: () => null, setItem: () => undefined } as unknown as Storage; });

const mk = (diet: Diet, allergies: Allergen[], lifeStage: LifeStage = 'none'): State => {
  const s = emptyState();
  s.profile = { gender: 'f', age: 32, heightCm: 165, startWeight: 75, goalWeight: 65, goalDate: addDays(today(), 7 * 30), startDate: weekStart(today()), planType: 'both', joined: today() };
  s.settings = { ...s.settings, diet, allergies, lifeStage, trimester: 2 };
  return s;
};

const ALL_ALLERGENS = ALLERGENS.map((a) => a.id);
const COMBOS: [Diet, Allergen[], LifeStage][] = [
  ...(['all', 'pescatarian', 'vegetarian', 'vegan'] as Diet[]).map((d) => [d, [], 'none'] as [Diet, Allergen[], LifeStage]),
  ...ALL_ALLERGENS.map((a) => ['all', [a], 'none'] as [Diet, Allergen[], LifeStage]),
  ...ALL_ALLERGENS.map((a) => ['vegan', [a], 'none'] as [Diet, Allergen[], LifeStage]),
  ['vegan', ['gluten', 'sesame', 'soy'], 'none'],
  ['vegetarian', ['dairy', 'egg'], 'none'],
  ['all', ['peanut', 'treenut', 'sesame'], 'none'],
  ['all', ['gluten', 'dairy'], 'none'],
  ['all', [], 'pregnant'],
  ['vegan', ['gluten'], 'pregnant'],
  ['vegetarian', ['fish', 'egg'], 'breastfeeding'],
  ['all', ALL_ALLERGENS, 'none'],
];

describe('data completeness', () => {
  it('every food has explicit restriction tags', () => {
    for (const f of FOODS) expect(FOOD_TAGS[f.id], `missing tags for ${f.id}`).toBeDefined();
  });
  it('tags agree with kashrut / department', () => {
    for (const f of FOODS) {
      const t = FOOD_TAGS[f.id];
      if (f.kosher === 'meat') expect(t.an, f.id).toContain('meat');
      if (f.kosher === 'dairy') { expect(t.an, f.id).toContain('dairy'); expect(t.al, f.id).toContain('dairy'); }
      if (f.dept === 'fish' || f.id === 'tuna_can') { expect(t.an, f.id).toContain('fish'); expect(t.al, f.id).toContain('fish'); }
      if (t.an?.includes('egg')) expect(t.al, f.id).toContain('egg');
      if (t.an?.includes('dairy')) expect(t.al, f.id).toContain('dairy');
    }
  });
  it('every eating-out preset has tags', () => { for (const o of EAT_OUT) expect(OUT_TAGS[o.id], o.id).toBeDefined(); });
  it('no meal mixes meat and dairy', () => {
    for (const m of MEALS) {
      const k = new Set(m.items.map(([id]) => FOODS.find((f) => f.id === id)?.kosher));
      expect(k.has('meat') && k.has('dairy'), m.id).toBe(false);
    }
  });
});

describe.each(COMBOS)('restrictions diet=%s allergies=%j life=%s', (diet, allergies, life) => {
  const s = mk(diet, allergies, life);
  const bad = (id: string) => foodViolation(s, id);
  const r = { diet, allergies, kosher: true, lifeStage: life, trimester: 2 as const };

  it('pick lists contain only allowed foods', () => {
    for (const slot of SLOTS) for (const m of selectableMeals(s, slot)) for (const [id] of m.items) expect(bad(id), `${m.id}/${id}`).toBeNull();
    for (const x of allowedSnacks(s)) for (const [id] of x.items) expect(bad(id), `${x.id}/${id}`).toBeNull();
    for (const x of allowedHungry(s)) for (const [id] of x.items) expect(bad(id), `${x.id}/${id}`).toBeNull();
    const ap = allowedPlate(s);
    for (const o of [...ap.protein, ...ap.carb, ...ap.veg]) if (o.food) expect(bad(o.food), o.id).toBeNull();
    for (const o of EAT_OUT.filter((x) => outAllowed(s, x.id))) expect(violation(OUT_TAGS[o.id], r), o.id).toBeNull();
    const mt = milkType(s);
    if (mt) expect(bad(mt === 'cow' ? 'milk' : mt === 'soy' ? 'soy_drink' : 'oat_drink')).toBeNull();
  });

  it('8 planned weeks never include a forbidden ingredient (meals, snack, plate, shopping)', () => {
    for (let w = 0; w < 8; w++) {
      const ws = addDays(weekStart(today()), 7 * w);
      s.weeks[ws] = assignWeek(s, ws, getWeek(s, ws));
      for (const d of weekDays(ws)) {
        const p = planDay(s, d);
        for (const pm of p.meals) for (const [id] of pm.items) expect(bad(id), `${d} ${pm.meal.id}/${id}`).toBeNull();
        for (const [id] of p.snack.items) expect(bad(id), `${d} snack ${p.snack.id}/${id}`).toBeNull();
        for (const k of kashrutWarnings(s, d, p)) if (k.fix.kind === 'swap') for (const [id] of MEALS.find((m) => m.id === (k.fix as { to: string }).to)!.items) expect(bad(id)).toBeNull();
        if (life === 'pregnant') expect(p.coffee.cups).toBeLessThanOrEqual(2);
      }
      for (const line of aggregate(dishesForWeek(s, ws, false))) expect(bad(line.food.id), `shopping ${line.food.id}`).toBeNull();
    }
  });

  it('a forbidden meal chosen earlier is replaced, never shown', () => {
    const d = addDays(weekStart(today()), 1);
    const forbidden = MEALS.find((m) => m.items.length && m.items.some(([id]) => bad(id)));
    if (!forbidden) return;
    s.log[d] = { meals: { dinner: { status: 'planned', swap: forbidden.id } } };
    const p = planDay(s, d);
    for (const pm of p.meals) for (const [id] of pm.items) expect(bad(id)).toBeNull();
    delete s.log[d];
  });

  it('there is always something to eat', () => {
    expect(selectableMeals(s, 'dinner').length).toBeGreaterThan(0);
  });
});

describe('pregnancy workouts', () => {
  it('no supine/prone/impact exercises, in every environment and phase', () => {
    for (const env of ['gym', 'home', 'outside'] as const) for (const k of ['A', 'B', 'C', 'W'] as const) for (const g of [0, 6, 12, 24, 36]) {
      const sess = buildSession(k, env, g, g, { pregnant: true });
      for (const b of sess.blocks) expect(PREG_UNSAFE.has(b.ex), `${env}/${k}/${g}: ${b.ex}`).toBe(false);
    }
  });
});

describe('snack and hungry lists are never empty for common diets', () => {
  it('vegan + gluten-free still gets snacks', () => {
    const s = mk('vegan', ['gluten']);
    expect(allowedSnacks(s).length).toBeGreaterThan(2);
    expect(PLATE_PROTEIN.length + PLATE_CARB.length + PLATE_VEG.length).toBeGreaterThan(0);
    expect(SNACKS.length + HUNGRY.length).toBeGreaterThan(0);
  });
});
