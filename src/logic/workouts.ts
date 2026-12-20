// Training engine for a complete beginner.
// Principles: 3 sessions/week of 20–30 min; full-body split A (legs & glutes + core), B (upper body + core),
// C (walk-run intervals + running-specific strength). Each has 3 equivalent versions: gym / home / outside.
// Progression is automatic (no weights or numbers to enter): sets 2→3, reps +1 every 2 weeks, holds +5 s.
// Running: walk-run intervals, total running time grows ≈10%/week; hip & calf strength to reduce injury risk.

import type { Env } from '../types';

export type SessionKey = 'A' | 'B' | 'C' | 'W';
export interface Block { ex: string; sets: number; reps?: number; sec?: number; perSide?: boolean; rest: number; kind: 'warm' | 'main' | 'cool' | 'run' }
export interface RunPlan { runSec: number; walkSec: number; reps: number; ex: string; walkEx: string }
export interface Session { key: SessionKey; env: Env; blocks: Block[]; run?: RunPlan; minutes: number; short?: boolean; easy?: boolean }

export const SESSION_TITLE: Record<SessionKey, { he: string; en: string }> = {
  A: { he: 'רגליים, ישבן וליבה', en: 'Legs, glutes & core' },
  B: { he: 'גוף עליון וליבה', en: 'Upper body & core' },
  C: { he: 'הליכה-ריצה וחיזוק לריצה', en: 'Walk-run & running strength' },
  W: { he: 'הליכה נמרצת', en: 'Brisk walk' },
};
/** Why this session – shown on the intro screen. */
export const SESSION_GOAL: Record<SessionKey, { he: string; en: string }> = {
  A: { he: 'לחזק רגליים, ישבן ומרכז הגוף. ישבן וירכיים חזקים מגינים על הברכיים בריצה ומעלים את קצב שריפת הקלוריות גם במנוחה.', en: 'Strengthen legs, glutes and core. Strong hips and thighs protect your knees when running and raise calorie burn even at rest.' },
  B: { he: 'לחזק גב, חזה, כתפיים ומרכז הגוף: יציבה טובה יותר, פחות כאבי גב ותנועה קלה יותר ביום-יום.', en: 'Strengthen back, chest, shoulders and core: better posture, fewer back aches, easier everyday movement.' },
  C: { he: 'לבנות סיבולת בהדרגה עם הליכה וריצה לסירוגין, ולחזק את מה שמגן מפציעות ריצה: ישבן, שוקיים ומרכז הגוף.', en: 'Build endurance gradually with walk-run intervals, and strengthen what prevents running injuries: glutes, calves and core.' },
  W: { he: 'הליכה נמרצת: שורפת קלוריות, משפרת סיבולת ומצב רוח, בלי עומס על המפרקים.', en: 'A brisk walk: burns calories, builds stamina and lifts your mood, easy on the joints.' },
};
export function equipment(key: SessionKey, env: Env): { he: string; en: string } {
  if (env === 'gym') return { he: 'מכשירים בחדר הכושר ומזרן', en: 'Gym machines and a mat' };
  if (env === 'outside') return key === 'B' ? { he: 'נעליים נוחות ומתקן מקבילים או ספסל בפארק', en: 'Comfortable shoes and park bars or a bench' } : { he: 'נעליים נוחות, ספסל או מדרגה', en: 'Comfortable shoes, a bench or a step' };
  if (key === 'A') return { he: 'גומייה, משקולת קלה, מדרגה יציבה ומזרן', en: 'A band, a light dumbbell, a sturdy step and a mat' };
  if (key === 'B') return { he: 'גומייה, משקולת קלה, מקבילים או משטח גבוה, מזרן', en: 'A band, a light dumbbell, parallel bars or a high surface, a mat' };
  return { he: 'מדרגה יציבה, גומייה ומזרן', en: 'A sturdy step, a band and a mat' };
}

export const ENV_LABEL: Record<Env, { he: string; en: string; icon: string }> = {
  gym: { he: 'חדר כושר', en: 'Gym', icon: '🏋️' },
  home: { he: 'בית', en: 'Home', icon: '🏠' },
  outside: { he: 'בחוץ', en: 'Outside', icon: '🌳' },
};

type Pick = string | ((g: number) => string);
interface Tpl { ex: Pick; type: 'reps' | 'hold'; perSide?: boolean; base?: number; minG?: number }
const harder = (easy: string, hard: string, at = 12) => (g: number) => (g >= at ? hard : easy);

const T: Record<'A' | 'B' | 'C', Record<Env, Tpl[]>> = {
  A: {
    gym: [
      { ex: 'Leg_Press', type: 'reps' }, { ex: 'Seated_Leg_Curl', type: 'reps' }, { ex: 'Thigh_Abductor', type: 'reps' },
      { ex: 'Seated_Calf_Raise', type: 'reps', base: 12 }, { ex: harder('Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge'), type: 'reps', perSide: false },
      { ex: 'Plank', type: 'hold' },
    ],
    home: [
      { ex: harder('Bodyweight_Squat', 'Goblet_Squat'), type: 'reps' }, { ex: harder('Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge'), type: 'reps' },
      { ex: 'Monster_Walk', type: 'reps', base: 10, perSide: true }, { ex: 'Step-up_with_Knee_Raise', type: 'reps', base: 8, perSide: true },
      { ex: 'Calf_Raises_-_With_Bands', type: 'reps', base: 12 }, { ex: 'Dead_Bug', type: 'reps', base: 6, perSide: true },
    ],
    outside: [
      { ex: 'Bodyweight_Squat', type: 'reps' }, { ex: harder('Step-up_with_Knee_Raise', 'Bodyweight_Walking_Lunge', 8), type: 'reps', base: 8, perSide: true },
      { ex: 'Calf_Raises_-_With_Bands', type: 'reps', base: 12 }, { ex: 'Butt_Lift_Bridge', type: 'reps' }, { ex: 'Plank', type: 'hold' },
    ],
  },
  B: {
    gym: [
      { ex: 'Wide-Grip_Lat_Pulldown', type: 'reps' }, { ex: 'Leverage_Chest_Press', type: 'reps' }, { ex: 'Seated_Cable_Rows', type: 'reps' },
      { ex: 'Leverage_Shoulder_Press', type: 'reps' }, { ex: 'Pallof_Press', type: 'reps', base: 8, perSide: true }, { ex: 'Side_Bridge', type: 'hold', perSide: true },
    ],
    home: [
      { ex: 'Incline_Push-Up', type: 'reps', base: 8 }, { ex: 'One-Arm_Dumbbell_Row', type: 'reps', perSide: true },
      { ex: 'Shoulder_Press_-_With_Bands', type: 'reps' }, { ex: 'Band_Pull_Apart', type: 'reps', base: 12 },
      { ex: 'Inverted_Row', type: 'reps', base: 6, minG: 6 }, { ex: harder('Dead_Bug', 'Knee_Hip_Raise_On_Parallel_Bars'), type: 'reps', base: 6, perSide: false },
      { ex: 'Side_Bridge', type: 'hold', perSide: true },
    ],
    outside: [
      { ex: 'Incline_Push-Up', type: 'reps', base: 8 }, { ex: 'Inverted_Row', type: 'reps', base: 6 }, { ex: 'Superman', type: 'reps', base: 8 },
      { ex: 'Plank', type: 'hold' }, { ex: 'Side_Bridge', type: 'hold', perSide: true },
    ],
  },
  C: {
    gym: [{ ex: 'Single_Leg_Glute_Bridge', type: 'reps', base: 8, perSide: true }, { ex: 'Seated_Calf_Raise', type: 'reps', base: 12 }, { ex: 'Side_Bridge', type: 'hold', perSide: true }],
    home: [{ ex: 'Single_Leg_Glute_Bridge', type: 'reps', base: 8, perSide: true }, { ex: 'Monster_Walk', type: 'reps', base: 10, perSide: true }, { ex: 'Calf_Raises_-_With_Bands', type: 'reps', base: 12 }, { ex: 'Side_Bridge', type: 'hold', perSide: true }],
    outside: [{ ex: 'Single_Leg_Glute_Bridge', type: 'reps', base: 8, perSide: true }, { ex: 'Calf_Raises_-_With_Bands', type: 'reps', base: 12 }, { ex: 'Side_Bridge', type: 'hold', perSide: true }],
  },
};

const WARM: Record<Env, Block[]> = {
  gym: [{ ex: 'Recumbent_Bike', sets: 1, sec: 180, rest: 0, kind: 'warm' }, { ex: 'Arm_Circles', sets: 1, sec: 30, rest: 0, kind: 'warm' }, { ex: 'Standing_Hip_Circles', sets: 1, sec: 40, rest: 0, kind: 'warm' }],
  home: [{ ex: 'Arm_Circles', sets: 1, sec: 40, rest: 0, kind: 'warm' }, { ex: 'Standing_Hip_Circles', sets: 1, sec: 60, rest: 0, kind: 'warm' }, { ex: 'Cat_Stretch', sets: 1, sec: 40, rest: 0, kind: 'warm' }, { ex: 'Bodyweight_Squat', sets: 1, reps: 8, rest: 0, kind: 'warm' }],
  outside: [{ ex: 'Trail_Running_Walking', sets: 1, sec: 180, rest: 0, kind: 'warm' }, { ex: 'Arm_Circles', sets: 1, sec: 30, rest: 0, kind: 'warm' }, { ex: 'Standing_Hip_Circles', sets: 1, sec: 40, rest: 0, kind: 'warm' }],
};
const COOL: Block[] = [
  { ex: 'Calf_Stretch_Hands_Against_Wall', sets: 1, sec: 30, perSide: true, rest: 0, kind: 'cool' },
  { ex: 'Seated_Floor_Hamstring_Stretch', sets: 1, sec: 30, perSide: true, rest: 0, kind: 'cool' },
  { ex: 'Standing_Hip_Flexors', sets: 1, sec: 30, perSide: true, rest: 0, kind: 'cool' },
  { ex: 'Childs_Pose', sets: 1, sec: 40, rest: 0, kind: 'cool' },
];
const COOL_UPPER: Block[] = [
  { ex: 'Chest_And_Front_Of_Shoulder_Stretch', sets: 1, sec: 30, rest: 0, kind: 'cool' },
  { ex: 'Cat_Stretch', sets: 1, sec: 40, rest: 0, kind: 'cool' },
  { ex: 'Hug_Knees_To_Chest', sets: 1, sec: 30, rest: 0, kind: 'cool' },
  { ex: 'Childs_Pose', sets: 1, sec: 40, rest: 0, kind: 'cool' },
];

// ───────── alternatives: same movement pattern, by equipment ─────────
export const PATTERNS: Record<string, string[]> = {
  knee: ['Leg_Press', 'Goblet_Squat', 'Bodyweight_Squat', 'Step-up_with_Knee_Raise', 'Dumbbell_Lunges', 'Bodyweight_Walking_Lunge', 'Leg_Extensions'],
  hinge: ['Seated_Leg_Curl', 'Stiff-Legged_Dumbbell_Deadlift', 'Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge', 'Glute_Kickback', 'Band_Good_Morning'],
  abductor: ['Thigh_Abductor', 'Monster_Walk', 'Glute_Kickback'],
  calf: ['Seated_Calf_Raise', 'Calf_Raises_-_With_Bands'],
  pull: ['Wide-Grip_Lat_Pulldown', 'Seated_Cable_Rows', 'One-Arm_Dumbbell_Row', 'Inverted_Row', 'Band_Pull_Apart'],
  push: ['Leverage_Chest_Press', 'Incline_Push-Up'],
  shoulder: ['Leverage_Shoulder_Press', 'Shoulder_Press_-_With_Bands', 'Side_Lateral_Raise', 'Lateral_Raise_-_With_Bands'],
  core: ['Pallof_Press', 'Side_Bridge', 'Plank', 'Dead_Bug', 'Bent-Knee_Hip_Raise', 'Knee_Hip_Raise_On_Parallel_Bars', 'Superman'],
  cardio: ['Jogging_Treadmill', 'Walking_Treadmill', 'Recumbent_Bike', 'Trail_Running_Walking', 'Step-up_with_Knee_Raise'],
};
const HOME_OK = new Set(['Goblet_Squat', 'Bodyweight_Squat', 'Step-up_with_Knee_Raise', 'Dumbbell_Lunges', 'Bodyweight_Walking_Lunge', 'Stiff-Legged_Dumbbell_Deadlift',
  'Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge', 'Glute_Kickback', 'Band_Good_Morning', 'Monster_Walk', 'Calf_Raises_-_With_Bands', 'One-Arm_Dumbbell_Row', 'Inverted_Row',
  'Band_Pull_Apart', 'Incline_Push-Up', 'Shoulder_Press_-_With_Bands', 'Side_Lateral_Raise', 'Lateral_Raise_-_With_Bands', 'Side_Bridge', 'Plank', 'Dead_Bug',
  'Bent-Knee_Hip_Raise', 'Knee_Hip_Raise_On_Parallel_Bars', 'Superman', 'Standing_Hip_Circles']);
const OUTSIDE_OK = new Set(['Bodyweight_Squat', 'Step-up_with_Knee_Raise', 'Bodyweight_Walking_Lunge', 'Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge', 'Glute_Kickback',
  'Calf_Raises_-_With_Bands', 'Inverted_Row', 'Incline_Push-Up', 'Plank', 'Side_Bridge', 'Dead_Bug', 'Bent-Knee_Hip_Raise', 'Knee_Hip_Raise_On_Parallel_Bars', 'Superman', 'Trail_Running_Walking']);
export const envOk = (ex: string, env: Env) => (env === 'gym' ? ex !== 'Trail_Running_Walking' : env === 'home' ? HOME_OK.has(ex) : OUTSIDE_OK.has(ex));
/** Not recommended in pregnancy: lying on the back/belly, hanging, running impact (conservative; ACOG). */
export const PREG_UNSAFE = new Set(['Dead_Bug', 'Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge', 'Bent-Knee_Hip_Raise', 'Superman', 'Plank', 'Knee_Hip_Raise_On_Parallel_Bars', 'Jogging_Treadmill', 'Hug_Knees_To_Chest', 'Bodyweight_Walking_Lunge']);
export function alternatives(ex: string, env: Env, pregnant = false): string[] {
  const pat = Object.values(PATTERNS).find((p) => p.includes(ex));
  if (!pat) return [];
  return pat.filter((x) => x !== ex && envOk(x, env) && !(pregnant && PREG_UNSAFE.has(x)));
}

const LOAD_HEAVY = new Set(['Bodyweight_Walking_Lunge', 'Step-up_with_Knee_Raise', 'Dumbbell_Lunges', 'Jogging_Treadmill', 'Goblet_Squat']);

/** Run/walk intervals for progression level r (0 = first week). Total running time grows ≈10% per level. */
export function runPlan(r: number, env: Env, easy = false): RunPlan {
  const lvl = Math.max(0, easy ? r - 2 : r);
  const total = Math.min(30 * 60, 6 * 60 * Math.pow(1.1, lvl));          // total running time: +10% a week
  const reps = lvl < 4 ? 6 : lvl < 8 ? 5 : lvl < 12 ? 4 : lvl < 16 ? 3 : lvl < 20 ? 2 : 1;
  const runSec = Math.min(20 * 60, Math.round(total / reps / 5) * 5);
  const walkSec = Math.max(60, 90 - lvl * 3);
  const ex = env === 'gym' ? 'Jogging_Treadmill' : env === 'home' ? 'Step-up_with_Knee_Raise' : 'Trail_Running_Walking';
  const walkEx = env === 'gym' ? 'Walking_Treadmill' : env === 'home' ? 'Standing_Hip_Circles' : 'Trail_Running_Walking';
  return { runSec, walkSec, reps, ex, walkEx };
}

/** Build a session. g = strength progression step (weeks since start + feedback offset), r = run level. */
export function buildSession(key: SessionKey, env: Env, g: number, r: number, opts: { pain?: boolean; short?: boolean; pregnant?: boolean; swaps?: Record<string, string> } = {}): Session {
  const easy = !!opts.pain || !!opts.pregnant;
  if (key === 'W') {
    const mins = Math.min(45, 25 + Math.floor(g / 4) * 5);
    const blocks: Block[] = [{ ex: env === 'gym' ? 'Walking_Treadmill' : 'Trail_Running_Walking', sets: 1, sec: mins * 60, rest: 0, kind: 'main' }, ...COOL.slice(0, 2)];
    return { key, env, blocks, minutes: mins + 3, easy };
  }
  const sets = easy ? 2 : g < 3 ? 2 : 3;
  const reps = (base = 10) => Math.min(base + 5, base + Math.floor(g / 2));
  const hold = Math.min(60, 20 + Math.floor(g / 2) * 5);
  let main: Block[] = T[key === 'C' ? 'C' : key][env]
    .filter((t) => (t.minG ?? 0) <= g)
    .map((t) => {
      let ex = typeof t.ex === 'function' ? t.ex(g) : t.ex;
      if (easy && LOAD_HEAVY.has(ex)) ex = ex === 'Goblet_Squat' ? 'Bodyweight_Squat' : 'Butt_Lift_Bridge';
      return t.type === 'hold'
        ? { ex, sets, sec: easy ? 20 : hold, perSide: t.perSide, rest: 45, kind: 'main' as const }
        : { ex, sets, reps: easy ? Math.min(10, reps(t.base)) : reps(t.base), perSide: t.perSide, rest: 45, kind: 'main' as const };
    }).slice(0, 6);
  // personal swaps ("always"), more variety from phase 2 on, and pregnancy-safe substitutes
  const phase = Math.floor(g / 12);
  const used = new Set<string>();
  main = main.map((b) => {
    let ex = b.ex;
    const sw = opts.swaps?.[ex];
    if (sw && envOk(sw, env)) ex = sw;
    else if (phase >= 1) { const pool = [ex, ...alternatives(ex, env, opts.pregnant)]; ex = pool[phase % pool.length]; }
    if (opts.pregnant && PREG_UNSAFE.has(ex)) ex = alternatives(ex, env, true)[0] ?? 'Side_Bridge';
    if (used.has(ex)) ex = [b.ex, ...alternatives(b.ex, env, opts.pregnant)].find((x) => !used.has(x) && !(opts.pregnant && PREG_UNSAFE.has(x))) ?? ex;
    used.add(ex);
    return ex === b.ex ? b : { ...b, ex };
  });

  if (opts.short) {
    // 10-minute version: 2 rounds of 4 moves, 40 s work / 20 s rest, no warm-up beyond a minute.
    const picks = main.slice(0, 4).map((b) => ({ ...b, sets: 2, reps: undefined, sec: 40, rest: 20 }));
    return { key, env, blocks: [WARM[env][0] && { ...WARM[env][0], sec: 60 }, ...picks].filter(Boolean) as Block[], minutes: 10, short: true, easy };
  }

  let run: RunPlan | undefined;
  const blocks: Block[] = [...WARM[env]];
  if (key === 'C') {
    run = runPlan(r, env, easy);
    if (easy && env !== 'gym') { run.ex = env === 'home' ? 'Step-up_with_Knee_Raise' : 'Trail_Running_Walking'; }
    if (easy && env === 'gym') { run.ex = opts.pregnant ? 'Walking_Treadmill' : 'Recumbent_Bike'; }
    blocks.push({ ex: run.ex, sets: run.reps, sec: run.runSec, rest: run.walkSec, kind: 'run' });
    main = main.map((b) => ({ ...b, sets: g < 6 ? 1 : 2 }));
  }
  const cool = (key === 'B' ? COOL_UPPER : COOL).map((b) => (opts.pregnant && PREG_UNSAFE.has(b.ex) ? { ...b, ex: 'Cat_Stretch' } : b));
  blocks.push(...main, ...cool);

  const secs = blocks.reduce((t, b) => {
    const work = b.sec ?? (b.reps ?? 10) * 3.5;
    return t + b.sets * work * (b.perSide ? 2 : 1) + Math.max(0, b.sets - (b.kind === 'run' ? 0 : 1)) * b.rest + 15;
  }, 0);
  return { key, env, blocks, run, minutes: Math.round(secs / 60), easy };
}

/** Which session falls on each training day this week (in order A, B, C, then extras). */
export function sessionOrder(count: number, phase: number, extraWalk: boolean): SessionKey[] {
  const base: SessionKey[] = ['A', 'B', 'C'];
  if (phase >= 2) base.push('W');
  if (extraWalk) base.push('W');
  return base.slice(0, Math.max(count, 0));
}
