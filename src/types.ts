import type { ISO } from './logic/dates';
import type { Slot } from './data/meals';
import type { Food } from './data/foods';
import type { Meal } from './data/meals';

export type Lang = 'he' | 'en';
export type Gender = 'f' | 'm';
export type Theme = 'auto' | 'light' | 'dark';
export type Env = 'gym' | 'home' | 'outside';
export type Size = 'small' | 'regular' | 'large';
export type PlanType = 'both' | 'food' | 'workout';

export interface Profile {
  gender: Gender; age: number; heightCm: number;
  startWeight: number; goalWeight: number; goalDate: ISO; startDate: ISO; // startDate = Sunday of the first week
  planType: PlanType;
  joined?: ISO;     // first day she used the app
}

export interface Settings {
  lang: Lang; theme: Theme;
  meatDairyWaitH: number;
  planningDay: number;     // 0..6
  cookDays: number[];      // two days
  treatDay: number;        // default treat-meal day (5 = Friday)
  eatOutDay: number;
  workoutDays: number[];   // default training days
  dislikes: string[];      // food ids
  favorites: string[];     // food ids
  coffeeCups: number;      // cups with milk planned per day
  coffeeMilk: boolean;
  coffeeSize: 'small' | 'regular' | 'large';
  notifyTime: string;      // "08:00"
  notifyOn: boolean;
  useBoxes: boolean;
  lightWeeksPerPhase: 1 | 2;
  holidaysOn: boolean;
  defaultEnv: Env;
  showKcal: boolean;
  proteinPerKg: number;   // g protein per kg goal weight (default 1.6)
  fatPct: number;
  workoutTime: string;
  favMeals: string[];
  diet: import('./data/restrictions').Diet;
  allergies: import('./data/restrictions').Allergen[];
  kosher: boolean;
  lifeStage: import('./data/restrictions').LifeStage;
  trimester: 1 | 2 | 3;
  exSwaps: Record<string, string>; // "always swap X for Y"     // ❤️ meals – appear more often in the auto menu    // "18:30" – used for calendar export         // % of calories from fat (default 30)      // small calorie labels next to meals and goals
}

export interface CalEvent { id: string; start: ISO; end: ISO; label: string }

export interface WeekPlan {
  treatDay: number;
  eatOutDay: number;
  workoutDays: number[];
  bigShabbat: boolean;
  menu: Record<string, number>;               // meal id -> how many times this week
  assign: Record<ISO, Partial<Record<Slot, string>>>;
  env: Record<ISO, Env>;
  eatOutPreset?: string;
  planned: boolean;                           // she went through the weekly planning moment
  moves?: Record<ISO, ISO>;                   // workout moved from -> to
}

export interface PlateChoice { protein: string; carb: string; veg: string; size: Size }
export interface MealLog { status: 'done' | 'skipped' | 'planned'; size?: Size; swap?: string; boxes?: number; plate?: PlateChoice; outPreset?: string }
export interface Extra { size: Size | 'snack'; kcal: number; label?: string; t: number }
export interface WorkoutLog { status: 'done' | 'partial'; env: Env; short?: boolean; sets?: number; total?: number; t?: number }

export interface DayLog {
  meals: Partial<Record<Slot, MealLog>>;
  snack?: { id: string; done: boolean };
  coffee?: { cups: number; black?: boolean };       // cups actually had (default = planned)
  extras?: Extra[];
  workout?: WorkoutLog;
  mood?: number;            // 1..5
  catchUp?: boolean;        // marked "ate per plan" in bulk
}

export interface WeekReview { feedback?: 'easy' | 'ok' | 'hard'; shareOffered?: boolean; adjustment?: 'smaller' | 'walk' | null; seen?: boolean }
export interface PhaseCheck { done: boolean; feeling?: number; feedback?: 'easy' | 'ok' | 'hard' }

export interface ShopState { have: string[]; cart: string[]; extra: { id: string; text: string; done: boolean }[] }

export interface State {
  v: 1;
  updatedAt: number;
  profile?: Profile;
  settings: Settings;
  weights: { date: ISO; kg: number }[];
  events: CalEvent[];
  weeks: Record<ISO, WeekPlan>;
  log: Record<ISO, DayLog>;
  reviews: Record<ISO, WeekReview>;
  phases: Record<number, PhaseCheck>;
  level: { strength: number; run: number };    // progression offsets from feedback / pain
  pain?: { date: ISO; area: string } | null;
  custom: { foods: Food[]; meals: Meal[] };
  shop: Record<ISO, ShopState>;
  sharedListId?: string;
  celebrated: string[];
  seen: { welcome?: boolean; install?: boolean; localOnly?: boolean };
  adjustPct: number;      // portion adjustment accepted after a plateau (e.g. -5)
  extraWalk: boolean;     // accepted suggestion: one extra walk per week
}
