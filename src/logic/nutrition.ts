// Energy & nutrition math. Formulas:
//  • BMR: Mifflin-St Jeor (1990) – the most accurate simple equation for adults.
//      men: 10·kg + 6.25·cm − 5·age + 5 ; women: 10·kg + 6.25·cm − 5·age − 161
//  • Maintenance: BMR × 1.2 (mostly-sitting day). Workouts are added on top (net MET method).
//  • Safe loss: ≤ 0.5 kg/week; 1 kg fat ≈ 7,700 kcal. Minimum intake 1,200 (women) / 1,500 (men).
//  • Protein: 1.6 g per kg of goal weight (high-satiety, protects muscle while losing weight).

import type { Gender, Profile, Size } from '../types';
import { FOOD_BY_ID, type Food, type Kosher } from '../data/foods';
import type { Meal } from '../data/meals';
import { PLATE_CARB, PLATE_PROTEIN, PLATE_VEG } from '../data/meals';
import type { PlateChoice } from '../types';

export interface Macro { kcal: number; p: number; c: number; f: number; fib: number; fs: number } // fs = free (added) sugar
export const ZERO: Macro = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, fs: 0 };
export const addM = (a: Macro, b: Macro): Macro => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f, fib: a.fib + b.fib, fs: a.fs + b.fs });
export const subM = (a: Macro, b: Macro): Macro => addM(a, mulM(b, -1));
export const mulM = (a: Macro, k: number): Macro => ({ kcal: a.kcal * k, p: a.p * k, c: a.c * k, f: a.f * k, fib: a.fib * k, fs: a.fs * k });
export const M = (kcal: number, p: number, c: number, f: number, fib = 0, fs = 0): Macro => ({ kcal, p, c, f, fib, fs });

export const KCAL_PER_KG = 7700;
export const MAX_RATE = 0.5;
export const minIntake = (g: Gender) => (g === 'f' ? 1200 : 1500);

export function bmr(p: Pick<Profile, 'gender' | 'age' | 'heightCm'>, kg: number) {
  return 10 * kg + 6.25 * p.heightCm - 5 * p.age + (p.gender === 'm' ? 5 : -161);
}
export const maintenance = (p: Pick<Profile, 'gender' | 'age' | 'heightCm'>, kg: number) => bmr(p, kg) * 1.2;
// Net extra energy of a workout: (MET − 1) × kg × hours. Beginner mixed strength/cardio ≈ 5 MET.
export const workoutKcal = (kg: number, minutes: number, met = 5) => (met - 1) * kg * (minutes / 60);
export const proteinTarget = (goalKg: number, perKg = 1.6) => Math.round(goalKg * perKg);

/** Daily nutrient targets for a calorie budget.
 *  Protein: g/kg of goal weight (default 1.6; ISSN & meta-analyses: 1.2–2.2 while dieting preserves muscle and satiety).
 *  Fat: % of calories (default 30%; AMDR 20–35%), never below 0.6 g/kg.  Carbs: the rest.
 *  Fibre: ≥25 g women / ≥30 g men (EFSA / WHO).  Free sugar: ≤10% of calories (WHO). */
export interface Targets { kcal: number; p: number; c: number; f: number; fib: number; fs: number }
export function dayTargets(kcal: number, gender: Gender, goalKg: number, perKg = 1.6, fatPct = 30): Targets {
  const p = Math.min(proteinTarget(goalKg, perKg), Math.round((kcal * 0.4) / 4));
  const f = Math.max(Math.round(goalKg * 0.6), Math.round((kcal * fatPct) / 100 / 9));
  const c = Math.max(50, Math.round((kcal - p * 4 - f * 9) / 4));
  return { kcal, p, c, f, fib: gender === 'm' ? 30 : 25, fs: Math.round((kcal * 0.1) / 4) };
}

/** Weekly loss rate needed to hit the goal date, capped to the safe maximum. */
export function weeklyRate(kgLeft: number, weeksLeft: number) {
  if (kgLeft <= 0.2) return 0;
  if (weeksLeft <= 0) return MAX_RATE;
  return Math.min(MAX_RATE, Math.max(0.15, kgLeft / weeksLeft));
}
/** Safe number of weeks for a goal: 0.45 kg/week average + one maintenance week per 12. */
export function safeWeeks(kgLeft: number) {
  if (kgLeft <= 0) return 0;
  const active = Math.ceil(kgLeft / 0.45);
  return active + Math.floor(active / 11);
}

export function foodMacro(f: Food, grams: number): Macro {
  const k = grams / 100;
  return { kcal: f.kcal * k, p: f.p * k, c: f.c * k, f: f.f * k, fib: (f.fib ?? 0) * k, fs: (f.fs ?? 0) * k };
}
export function itemsMacro(items: [string, number][], foods: Record<string, Food>, scale = 1): Macro {
  return items.reduce((acc, [id, g]) => (foods[id] ? addM(acc, foodMacro(foods[id], g * scale)) : acc), ZERO);
}
export function mealMacro(m: Meal, foods: Record<string, Food>, scale = 1): Macro {
  if (m.fixed) return mulM(m.fixed, scale);
  return itemsMacro(m.items, foods, scale);
}
export function mealKosher(m: Meal, foods: Record<string, Food> = FOOD_BY_ID): Kosher {
  if (m.fixed) return m.fixed.kosher;
  const ks = new Set(m.items.map(([id]) => foods[id]?.kosher));
  if (ks.has('meat')) return 'meat';
  if (ks.has('dairy')) return 'dairy';
  return 'parve';
}

export const SIZE_K: Record<Size, number> = { small: 0.75, regular: 1, large: 1.3 };
export const EXTRA_KCAL: Record<Size, number> = { small: 150, regular: 350, large: 600 };

// Coffee: milk per cup by size (ml). Milk 3% ≈ 0.6 kcal/ml.
export const COFFEE_MILK_ML = { small: 40, regular: 120, large: 220 } as const;
export type MilkType = 'cow' | 'soy' | 'oat';
const MILK_PER_ML: Record<MilkType, [number, number, number, number]> = { cow: [0.6, 0.033, 0.047, 0.03], soy: [0.33, 0.033, 0.006, 0.018], oat: [0.45, 0.003, 0.07, 0.015] };
export function coffeeKcal(size: keyof typeof COFFEE_MILK_ML, withMilk: boolean, milk: MilkType = 'cow') {
  return withMilk ? Math.round(COFFEE_MILK_ML[size] * MILK_PER_ML[milk][0]) + 2 : 2;
}
export function coffeeMacro(size: keyof typeof COFFEE_MILK_ML, withMilk: boolean, milk: MilkType = 'cow'): Macro {
  if (!withMilk) return M(2, 0, 0, 0);
  const ml = COFFEE_MILK_ML[size]; const [k, p, c, f] = MILK_PER_ML[milk];
  return M(ml * k + 2, ml * p, ml * c, ml * f);
}

/** Hand-portion recommendation for "build a plate" given a calorie target for the lunch. */
export function plateRecommendation(target: number, protein?: number) {
  // Reference: 1 palm chicken ≈ 180 kcal / 34 g protein, 1 fist rice ≈ 195 kcal, veg ≈ 40, thumb of oil/tahini ≈ 45.
  const round = (x: number) => Math.max(0.5, Math.round(x * 2) / 2);
  const palms = protein ? round(Math.min(2.5, Math.max(1, protein / 34))) : round(Math.min(2, Math.max(1, target / 460)));
  const fists = round(Math.min(2, Math.max(0.5, (target - palms * 180 - 85) / 195)));
  return { protein: palms, carb: fists, veg: 2, fat: 1 };
}
export function plateMacro(ch: PlateChoice, target: number, foods: Record<string, Food>, protein?: number): Macro {
  const rec = plateRecommendation(target, protein);
  const pr = PLATE_PROTEIN.find((x) => x.id === ch.protein) ?? PLATE_PROTEIN[0];
  const cb = PLATE_CARB.find((x) => x.id === ch.carb) ?? PLATE_CARB[0];
  const vg = PLATE_VEG.find((x) => x.id === ch.veg) ?? PLATE_VEG[0];
  let m = foodMacro(foods[pr.food], pr.grams * rec.protein);
  if (cb.food) m = addM(m, foodMacro(foods[cb.food], cb.grams * rec.carb));
  m = addM(m, foodMacro(foods[vg.food], vg.grams));
  m = addM(m, foodMacro(foods.olive_oil, 5));
  return mulM(m, SIZE_K[ch.size]);
}
export function plateKosher(ch: PlateChoice): Kosher {
  const pr = PLATE_PROTEIN.find((x) => x.id === ch.protein);
  return pr && FOOD_BY_ID[pr.food]?.kosher === 'meat' ? 'meat' : 'parve';
}

/** "2 ביצים" / "1 כף טחינה": amount with the food name, without repeating it when the unit already is the food. */
export function foodAmount(food: Food, grams: number, lang: 'he' | 'en') {
  const amt = amountText(food, grams, lang);
  const name = lang === 'he' ? food.he : food.en.toLowerCase();
  const unitNames = food.unit ? food.unit[lang].map((x) => x.toLowerCase()) : [];
  if (unitNames.some((u) => name === u || name.startsWith(u + ' '))) return amt;
  return `${amt} ${name}`;
}

/** Human amount for an ingredient: units rounded to ½, grams rounded to 10. */
export function amountText(food: Food, grams: number, lang: 'he' | 'en') {
  if (food.unit) {
    const raw = grams / food.unit.g;
    // halves only for big units (pita, potato, a can…); spoons, eggs and crackers are whole numbers
    const step = food.unit.g >= 80 && food.id !== 'egg' ? 0.5 : 1;
    const n = Math.max(step, Math.round(raw / step) * step);
    const [one, many] = food.unit[lang];
    const whole = Math.floor(n), half = n % 1 !== 0;
    if (lang === 'he') {
      if (n === 0.5) return `חצי ${one}`;
      if (n === 1) return `1 ${one}`;
      return half ? `${whole} וחצי ${many}` : `${n} ${many}`;
    }
    if (n === 0.5) return `half a ${one}`;
    return `${half ? `${whole}.5` : n} ${n === 1 ? one : many}`;
  }
  const g = Math.max(10, Math.round(grams / 10) * 10);
  return lang === 'he' ? `${g} גרם` : `${g} g`;
}
