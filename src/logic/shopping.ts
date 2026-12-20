// Shopping list built automatically from the weekly menu.
import type { State } from '../types';
import { type ISO, weekDays, today } from './dates';
import { planDay, allFoods } from './plan';
import { DEPT_ORDER, type Dept, type Food } from '../data/foods';
import { COFFEE_MILK_ML } from './nutrition';

export interface DishLine { mealId: string; name: string; count: number; items: { food: Food; grams: number }[] }
export interface ShopLine { food: Food; grams: number }

export function dishesForWeek(s: State, ws: ISO, fromToday = true): DishLine[] {
  const foods = allFoods(s);
  const lang = s.settings.lang;
  const t = today();
  const map = new Map<string, DishLine>();
  const add = (key: string, name: string, items: [string, number][], scale: number) => {
    const line = map.get(key) ?? { mealId: key, name, count: 0, items: [] };
    line.count++;
    for (const [id, g] of items) {
      const f = foods[id]; if (!f) continue;
      const ex = line.items.find((x) => x.food.id === id);
      if (ex) ex.grams += g * scale; else line.items.push({ food: f, grams: g * scale });
    }
    map.set(key, line);
  };
  for (const d of weekDays(ws)) {
    if (fromToday && d < t) continue;
    const p = planDay(s, d);
    for (const m of p.meals) {
      if (!m.items.length) continue;
      add(m.meal.id, lang === 'he' ? m.meal.he : m.meal.en, m.items, 1);
    }
    const sn = p.snack;
    if (sn && sn.items.length) add('snacks', lang === 'he' ? 'חטיפים יומיים' : 'Daily snacks', sn.items, 1);
    if (p.coffee.milk && p.coffee.milkType && p.coffee.cups) {
      const milkId = p.coffee.milkType === 'cow' ? 'milk' : p.coffee.milkType === 'soy' ? 'soy_drink' : 'oat_drink';
      add('coffee', lang === 'he' ? 'קפה' : 'Coffee', [[milkId, COFFEE_MILK_ML[s.settings.coffeeSize] * p.coffee.cups * 1.03]], 1);
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, lang));
}

export function aggregate(dishes: DishLine[]): ShopLine[] {
  const m = new Map<string, ShopLine>();
  for (const d of dishes) for (const it of d.items) {
    const ex = m.get(it.food.id);
    if (ex) ex.grams += it.grams; else m.set(it.food.id, { food: it.food, grams: it.grams });
  }
  return [...m.values()].filter((l) => l.food.id !== 'coffee');
}

export function byDept(lines: ShopLine[]): [Dept, ShopLine[]][] {
  return DEPT_ORDER.map((d) => [d, lines.filter((l) => l.food.dept === d)] as [Dept, ShopLine[]]).filter(([, l]) => l.length);
}

/** Supermarket quantity: whole units rounded up, liters for milk, 100 g steps otherwise. */
export function buyText(l: ShopLine, lang: 'he' | 'en') {
  const f = l.food;
  if (f.dept === 'oils' && f.id === 'olive_oil') return '';
  if (f.id === 'milk' || f.id === 'milk_low' || f.id === 'soy_drink' || f.id === 'oat_drink') {
    const liters = Math.max(1, Math.ceil(l.grams / 1000));
    return lang === 'he' ? `${liters} ליטר` : `${liters} L`;
  }
  if (f.unit && f.unit.g >= 20) {
    const n = Math.max(1, Math.ceil(l.grams / f.unit.g - 0.15));
    return `${n} ${f.unit[lang][n === 1 ? 0 : 1]}`;
  }
  const g = Math.max(100, Math.ceil(l.grams / 100) * 100);
  return g >= 1000 ? (lang === 'he' ? `${(g / 1000).toFixed(1).replace('.0', '')} ק״ג` : `${(g / 1000).toFixed(1).replace('.0', '')} kg`) : lang === 'he' ? `${g} גרם` : `${g} g`;
}
