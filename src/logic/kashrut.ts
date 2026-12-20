// Kashrut checks: no meat + dairy in one meal (guaranteed by the data/planner),
// and a configurable wait (default 3 h) from a meat meal until anything dairy, including coffee with milk.

import type { State } from '../types';
import type { ISO } from './dates';
import { COFFEE_TIMES, planDay, SNACK_TIME, allFoods, selectableMeals, type PlannedDay } from './plan';
import { mealKosher } from './nutrition';
import { SNACKS } from '../data/meals';
import type { Slot } from '../data/meals';

export interface KWarning {
  date: ISO; meatAt: number; dairyAt: number; meatLabel: string; dairyLabel: string;
  fix: { kind: 'coffeeBlack' } | { kind: 'swap'; slot: Slot; to: string };
}

const fmtH = (h: number) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;
export { fmtH };

export function kashrutWarnings(s: State, d: ISO, plan: PlannedDay = planDay(s, d)): KWarning[] {
  if (s.settings.kosher === false) return []; // kashrut off
  const wait = s.settings.meatDairyWaitH;
  const foods = allFoods(s);
  const lang = s.settings.lang;
  const ev: { t: number; k: 'meat' | 'dairy'; label: string; slot?: Slot; coffee?: boolean }[] = [];
  for (const m of plan.meals) {
    if (m.meal.id === 'skip') continue;
    if (m.kosher !== 'parve') ev.push({ t: m.time, k: m.kosher, label: lang === 'he' ? m.meal.he : m.meal.en, slot: m.slot });
  }
  const snack = plan.snack ?? SNACKS.find((x) => x.id === plan.snackId);
  if (snack && snack.items.some(([f]) => foods[f]?.kosher === 'dairy')) ev.push({ t: SNACK_TIME, k: 'dairy', label: lang === 'he' ? snack.he : snack.en });
  if (plan.coffee.milk && plan.coffee.milkType === 'cow') for (let i = 0; i < plan.coffee.cups; i++) ev.push({ t: COFFEE_TIMES[i] ?? 20, k: 'dairy', label: lang === 'he' ? 'קפה עם חלב' : 'Coffee with milk', coffee: true });

  const out: KWarning[] = [];
  for (const dairy of ev.filter((e) => e.k === 'dairy')) {
    const meat = ev.filter((e) => e.k === 'meat' && e.t < dairy.t && dairy.t - e.t < wait).sort((a, b) => b.t - a.t)[0];
    if (!meat) continue;
    let fix: KWarning['fix'];
    if (dairy.coffee) fix = { kind: 'coffeeBlack' };
    else {
      const slot = dairy.slot ?? 'dinner';
      const alt = plan.meals.find((m) => m.slot === slot);
      // a non-dairy replacement that also respects every dietary restriction
      const cand = selectableMeals(s, slot).find((m) => m.id !== alt?.meal.id && mealKosher(m, foods) !== 'dairy');
      if (!cand) continue;
      fix = { kind: 'swap', slot, to: cand.id };
    }
    out.push({ date: d, meatAt: meat.t, dairyAt: dairy.t, meatLabel: meat.label, dairyLabel: dairy.label, fix });
  }
  return out;
}
