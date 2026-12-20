import { useEffect, useMemo, useState } from 'react';
import { dayLog, update, useState$ } from '../store';
import { useT, Check, Ring, PageHead, Faces, KosherTag, toast, Stepper, haptic, Kcal, MacroLine, NutriBars, MacroRings } from './kit';
import { addDays, dow, fmtDate, today, weekDays, weekStart, type ISO } from '../logic/dates';
import { allowedSnacks, milkType, restrictions, PHASE_WEEKS, weekIndex, allFoods, consumed, currentWeight, dayProgress, getWeek, goalMeter, painActive, planDay, workoutDaysOf, mealById, type PlannedMeal } from '../logic/plan';
import { kashrutWarnings, fmtH } from '../logic/kashrut';
import { nextCelebration, unmarkedDays } from '../logic/summary';
import { ENV_LABEL, SESSION_TITLE } from '../logic/workouts';
import { foodAmount, itemsMacro, coffeeKcal, workoutKcal } from '../logic/nutrition';
import { ALLERGENS } from '../data/restrictions';
import { MealSheet, ExtraSheet, HungrySheet, NumbersSheet, SLOT_NAME, mealDetail } from './Sheets';
import { go } from './nav';
import type { Env, State } from '../types';

export function Today() {
  const t = useT();
  const s = useState$();
  const d = today();
  const plan = useMemo(() => planDay(s, d), [s, d]);
  const eaten = useMemo(() => consumed(s, d, plan), [s, d, plan]);
  const log = s.log[d];
  const prog = dayProgress(s, d, plan);
  const meter = goalMeter(s);
  const [sheet, setSheet] = useState<null | { kind: 'meal'; pm: PlannedMeal } | { kind: 'extra' | 'hungry' | 'numbers' }>(null);
  const warnings = useMemo(() => kashrutWarnings(s, d, plan), [s, d, plan]);
  const unmarked = unmarkedDays(s);
  const foodOn = s.profile!.planType !== 'workout';
  const workoutOn = s.profile!.planType !== 'food';

  // small celebration message (no badges)
  useEffect(() => {
    const c = nextCelebration(s);
    if (c) { const id = c.id; setTimeout(() => toast(t.he ? (t.g === 'm' ? c.he.m : c.he.f) : c.en, { kind: 'celebrate' }), 600); update((x) => { x.celebrated.push(id); }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleMeals = plan.meals.filter((m) => !(m.meal.id === 'skip' && !log?.meals[m.slot]));
  const nextSlot = visibleMeals.find((m) => !log?.meals[m.slot] || log.meals[m.slot]?.status === 'planned')?.slot;

  const toggleMeal = (pm: PlannedMeal) => {
    const cur = log?.meals[pm.slot];
    if (cur?.status === 'done') update((x) => { const l = dayLog(x, d); if (cur.swap) l.meals[pm.slot] = { status: 'planned', swap: cur.swap }; else delete l.meals[pm.slot]; });
    else if (pm.meal.id === 'plate' || pm.meal.id === 'eat_out') setSheet({ kind: 'meal', pm });
    else update((x) => { const l = dayLog(x, d); l.meals[pm.slot] = { ...(l.meals[pm.slot] ?? {}), status: 'done' }; });
  };
  const isCookDay = s.settings.cookDays.includes(dow(d)) && foodOn;
  const needWeight = !s.weights.some((w) => w.date > addDays(d, -7));

  return (
    <div className="stack">
      <PageHead title={t('היום', 'Today')} sub={<span className="row wrap">{fmtDate(d, t.lang, { weekday: 'long', day: 'numeric', month: 'long' })}{plan.holiday && <span className="tag light">{plan.holiday}</span>}{plan.light && <span className="tag light">{t('יום קל', 'Light day')}</span>}</span>} />

      <RestrictionBadge />

      {/* hero: ring + goal meter */}
      <div className="card hero">
        <button onClick={() => setSheet({ kind: 'numbers' })} aria-label={t('הצג מספרים', 'Show numbers')}>
          <Ring value={prog}><div className="t-title num">{Math.round(prog * 100)}%</div><div className="t-foot">{t('מהיום', 'of today')}</div></Ring>
        </button>
        <div className="stack-s">
          <div className="t-head">{prog >= 1 ? t('סיימת את היום. כל הכבוד!', 'Day complete. Well done!') : prog > 0 ? t('ממשיכים בקטנה 💚', 'Keep going, step by step 💚', 'ממשיכים בקטנה 💚') : t('בוקר טוב! הכל מתוכנן.', 'Good morning! It’s all planned.')}</div>
          {s.settings.lifeStage === 'pregnant' ? <span className="goal-pill">🤰 {t('בהיריון: תזונה מאוזנת, בלי ירידה במשקל', 'Pregnancy: balanced eating, no weight loss')}</span> : meter.kgLeft > 0 ? (
            <span className="goal-pill">🎯 {t(`עוד ${meter.kgLeft} ק״ג · עוד ${meter.weeksLeft} שבועות`, `${meter.kgLeft} kg to go · ${meter.weeksLeft} weeks`)}</span>
          ) : <span className="goal-pill">🎉 {t('ביעד! עכשיו שומרים', 'At goal! Now we maintain')}</span>}
          {s.settings.showKcal && foodOn && <span className="kcal" style={{ fontSize: 13 }}>{t(`${Math.round(eaten.kcal / 10) * 10} מתוך ${plan.target} קק״ל היום`, `${Math.round(eaten.kcal / 10) * 10} of ${plan.target} kcal today`)}</span>}
          {meter.lost > 0 && <span className="t-foot">{t(`ירדו כבר ${meter.lost} ק״ג`, `${meter.lost} kg down so far`)}</span>}
        </div>
      </div>

      {foodOn && s.settings.showKcal && (
        <button className="card" style={{ textAlign: 'start', width: '100%' }} onClick={() => setSheet({ kind: 'numbers' })} aria-label={t('ערכים תזונתיים', 'Nutrition')}>
          <div className="row-between" style={{ marginBottom: 10 }}><span className="t-head">{t('ערכים תזונתיים היום', 'Today’s nutrition')}</span><span className="t-foot">{t('מה שסומן מול היעד', 'Checked vs target')}</span></div>
          <MacroRings eaten={eaten} T={plan.targets} />
          <div className="mt2"><NutriBars eaten={eaten} T={plan.targets} only={[3, 4]} /></div>
        </button>
      )}

      {unmarked.length > 0 && foodOn && (
        <div className="banner info"><span className="b-emoji">🗓️</span>
          <div className="stack-s grow"><span>{t(`יש ${unmarked.length} ימים שלא סומנו. אכלת לפי התוכנית?`, `${unmarked.length} days weren’t marked. Did you eat per plan?`)}</span>
            <div className="row wrap">
              <button className="btn btn-primary" onClick={() => { update((x) => { for (const u of unmarked) { const l = dayLog(x, u); l.catchUp = true; } }); toast(t('כל הימים סומנו ✓', 'All days marked ✓')); }}>✓ {t('לסמן הכל', 'Mark them all')}</button>
              <button className="btn btn-ghost" onClick={() => go({ tab: 'plan' })}>{t('לבחור ימים', 'Choose days')}</button>
            </div></div>
        </div>
      )}

      {workoutOn && <MissedWorkout s={s} d={d} />}
      {weekIndex(s, d) >= PHASE_WEEKS && !s.phases[Math.floor(weekIndex(s, d) / PHASE_WEEKS) - 1]?.done && (
        <button className="banner info" style={{ textAlign: 'start', width: '100%' }} onClick={() => go({ tab: 'plan' })}>
          <span className="b-emoji">🧭</span><span>{t('סיימת שלב של 12 שבועות! בדיקת מצב קצרה תתאים את השלב הבא. (במסך "תוכנית" ← "שלב")', 'You finished a 12-week phase! A quick check-in will tune the next one. (Plan → Phase)')}</span>
        </button>
      )}

      {painActive(s) && workoutOn && (
        <div className="banner rose"><span className="b-emoji">🩹</span><span>{t('התוכנית הוקלה בגלל כאב. אם הכאב נמשך יותר מכמה ימים, כדאי לפנות לפיזיותרפיסט/ית.', 'The plan is eased because of pain. If it lasts more than a few days, see a physiotherapist.')}</span></div>
      )}

      {warnings.map((w, i) => (
        <div key={i} className="banner warn"><span className="b-emoji">⏱️</span>
          <div className="stack-s grow"><span>{t(`${w.dairyLabel} (${fmtH(w.dairyAt)}) מתוכנן פחות מ-${s.settings.meatDairyWaitH} שעות אחרי ${w.meatLabel} (${fmtH(w.meatAt)}).`, `${w.dairyLabel} (${fmtH(w.dairyAt)}) is less than ${s.settings.meatDairyWaitH}h after ${w.meatLabel} (${fmtH(w.meatAt)}).`)}</span>
            <button className="btn btn-secondary" onClick={() => {
              if (w.fix.kind === 'coffeeBlack') update((x) => { const l = dayLog(x, d); l.coffee = { cups: l.coffee?.cups ?? 0, black: true }; });
              else { const f = w.fix; update((x) => { const l = dayLog(x, d); l.meals[f.slot] = { ...(l.meals[f.slot] ?? {}), status: l.meals[f.slot]?.status ?? 'planned', swap: f.to }; }); }
              toast(t('הוחלף ✓', 'Swapped ✓'));
            }}>{w.fix.kind === 'coffeeBlack' ? t('הפעם קפה בלי חלב', 'Black coffee this time') : t(`להחליף ל${mealById(s, w.fix.to)?.he ?? ''}`, `Swap to ${mealById(s, w.fix.to)?.en ?? ''}`)}</button></div>
        </div>
      ))}

      {/* meals */}
      {foodOn && (
        <section className="card" aria-label={t('הארוחות של היום', 'Today’s meals')}>
          <div className="card-title"><span className="t-title3">{t('הארוחות של היום', 'Today’s meals')}</span></div>
          {visibleMeals.map((pm) => {
            const st = log?.meals[pm.slot]?.status;
            const done = st === 'done' || (log?.catchUp && !st);
            const isNext = pm.slot === nextSlot && !done;
            return (
              <div key={pm.slot} className={`meal ${isNext ? 'next' : ''} ${done ? 'done' : ''}`}>
                <button className="grow" style={{ textAlign: 'start' }} onClick={() => setSheet({ kind: 'meal', pm })}>
                  <div className="when">{SLOT_NAME(t, pm.slot)}{isNext ? ` · ${t('הבאה', 'Next')}` : ''}</div>
                  <div className="name row">{st === 'skipped' ? t('דילגת. האוכל עבר לארוחות הבאות', 'Skipped. Food moved to later meals', 'דילגת. האוכל עבר לארוחות הבאות') : t.he ? pm.meal.he : pm.meal.en}</div>
                  {st !== 'skipped' && <div className="detail">{mealDetail(s, pm, t.lang)}</div>}
                  {st !== 'skipped' && pm.meal.id !== 'skip' && <div className="row wrap" style={{ gap: 8 }}><Kcal v={pm.macro.kcal} /><MacroLine m={pm.macro} /></div>}
                </button>
                {st === 'skipped' ? <Check on={false} skip onClick={() => update((x) => { delete dayLog(x, d).meals[pm.slot]; })} label={t('ביטול דילוג', 'Undo skip')} />
                  : <Check on={!!done} big={isNext} onClick={() => toggleMeal(pm)} label={t('סימון ארוחה', 'Mark meal')} />}
              </div>
            );
          })}
          <SnackRow s={s} d={d} />
          <CoffeeRow s={s} d={d} />
        </section>
      )}

      {/* workout */}
      {workoutOn && <WorkoutCard s={s} d={d} />}

      {/* quick actions */}
      {foodOn && (
        <div className="quick">
          <button onClick={() => { update((x) => { const l = dayLog(x, d); l.coffee = { cups: (l.coffee?.cups ?? 0) + 1, black: l.coffee?.black }; }); haptic(); toast(t('☕ נרשם', '☕ Logged')); }}>
            <span className="emoji">☕</span>{s.settings.coffeeMilk && milkType(s) === 'cow' ? t('קפה עם חלב', 'Coffee with milk') : t('קפה', 'Coffee')}</button>
          <button onClick={() => setSheet({ kind: 'extra' })}><span className="emoji">🍪</span>{t('אכלתי משהו נוסף', 'Ate something extra')}</button>
          <button onClick={() => setSheet({ kind: 'hungry' })}><span className="emoji">🍎</span>{t('אני רעבה', 'I’m hungry', 'אני רעב')}</button>
          <button onClick={() => { update((x) => { const l = dayLog(x, d); l.meals.dinner = { status: 'done', swap: 'family_light' }; }); toast(t('ארוחה משפחתית נרשמה ✓', 'Family meal logged ✓')); }}>
            <span className="emoji">👨‍👩‍👧</span>{t('ארוחה משפחתית', 'Family meal')}</button>
          {plan.meals.some((m) => m.meal.id === 'plate') && <button onClick={() => setSheet({ kind: 'meal', pm: plan.meals.find((m) => m.meal.id === 'plate')! })}><span className="emoji">🍽️</span>{t('בנה צלחת', 'Build a plate')}</button>}
          <button onClick={() => go({ tab: 'plan' })}><span className="emoji">🔁</span>{t('שינוי בתוכנית', 'Change the plan')}</button>
        </div>
      )}

      {isCookDay && <CookCard s={s} d={d} />}

      <div className="card">
        <div className="t-head" style={{ marginBottom: 12 }}>{t('איך ההרגשה היום?', 'How do you feel today?')}</div>
        <Faces value={log?.mood} onChange={(v) => update((x) => { dayLog(x, d).mood = v; })} />
      </div>

      {needWeight && <WeightCard s={s} />}

      {sheet?.kind === 'meal' && <MealSheet key={sheet.pm.slot} date={d} pm={sheet.pm} open onClose={() => setSheet(null)} />}
      <ExtraSheet date={d} open={sheet?.kind === 'extra'} onClose={() => setSheet(null)} />
      <HungrySheet date={d} open={sheet?.kind === 'hungry'} onClose={() => setSheet(null)} />
      <NumbersSheet plan={plan} eaten={eaten} open={sheet?.kind === 'numbers'} onClose={() => setSheet(null)} />
    </div>
  );
}

function SnackRow({ s, d }: { s: State; d: ISO }) {
  const t = useT();
  const plan = planDay(s, d);
  const snack = plan.snack;
  if (snack.id === 'none') return <div className="meal"><div className="grow"><div className="when">{t('חטיף יומי', 'Daily treat')}</div><div className="detail">{t('אין חטיף מהרשימה שמתאים להגדרות שלך. אפשר להוסיף מאכל משלך בהגדרות.', 'No listed snack fits your settings. You can add your own food in Settings.')}</div></div></div>;
  const done = !!s.log[d]?.snack?.done || !!s.log[d]?.catchUp;
  const [pick, setPick] = useState(false);
  return (
    <>
      <div className="meal">
        <button className="grow" style={{ textAlign: 'start' }} onClick={() => setPick(!pick)}>
          <div className="when">{t('חטיף יומי (חלק מהתוכנית)', 'Daily treat (part of the plan)')}</div>
          <div className="name">{t.he ? snack.he : snack.en}</div>
          <Kcal v={plan.snackMacro.kcal} />
          <div className="detail">{t('לחצי להחלפה', 'Tap to change', 'לחץ להחלפה')}</div>
        </button>
        <Check on={done} onClick={() => update((x) => { const l = dayLog(x, d); l.snack = { id: snack.id, done: !done }; })} label={t('סימון חטיף', 'Mark snack')} />
      </div>
      {pick && <div className="chips" style={{ paddingBottom: 8 }}>{allowedSnacks(s).map((x) => (
        <button key={x.id} className={`chip ${x.id === snack.id ? 'on' : ''}`} onClick={() => { update((st) => { dayLog(st, d).snack = { id: x.id, done: true }; }); setPick(false); toast('✓'); }}>{t.he ? x.he : x.en}<Kcal v={itemsMacro(x.items, allFoods(s)).kcal} className="kcal-inline" /></button>
      ))}</div>}
    </>
  );
}

function CoffeeRow({ s, d }: { s: State; d: ISO }) {
  const t = useT();
  const planned = s.settings.coffeeCups;
  const had = s.log[d]?.coffee?.cups ?? (s.log[d]?.catchUp ? planned : 0);
  const mt = milkType(s);
  const black = !mt || (s.log[d]?.coffee?.black ?? !s.settings.coffeeMilk);
  const n = Math.max(planned, had);
  const milkName = mt === 'soy' ? t('קפה עם משקה סויה', 'Coffee with soy drink') : mt === 'oat' ? t('קפה עם משקה שיבולת שועל', 'Coffee with oat drink') : t('קפה עם חלב', 'Coffee with milk');
  return (
    <div className="meal">
      <div className="grow">
        <div className="when">{t('קפה', 'Coffee')}</div>
        <div className="name">{black ? t('קפה בלי חלב', 'Black coffee') : milkName} <KosherTag k={black || mt !== 'cow' ? 'parve' : 'dairy'} /></div>
        <div><Kcal v={coffeeKcal(s.settings.coffeeSize, !black, mt ?? 'cow')} prefix={t('לכוס: כ-', '~')} /></div>
        {mt && <button className="link small" onClick={() => update((x) => { const l = dayLog(x, d); l.coffee = { cups: l.coffee?.cups ?? 0, black: !black }; })}>{black ? t('לעבור לקפה עם חלב', 'Switch to milk') : t('לעבור לקפה בלי חלב', 'Switch to black')}</button>}
      </div>
      <div className="row">
        {Array.from({ length: n }, (_, i) => (
          <button key={i} className={`check ${i < had ? 'on' : ''}`} style={{ width: 40, height: 40 }} aria-label={t(`כוס ${i + 1}`, `Cup ${i + 1}`)}
            onClick={() => { haptic(); update((x) => { const l = dayLog(x, d); l.coffee = { cups: i < had ? i : i + 1, black }; }); }}>
            <span style={{ fontSize: 18, color: i < had ? 'var(--on-primary)' : 'var(--text-3)' }}>☕</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function WorkoutCard({ s, d }: { s: State; d: ISO }) {
  const t = useT();
  const plan = planDay(s, d);
  const sess = plan.session;
  const done = s.log[d]?.workout;
  const ws = weekStart(d);
  if (!sess) {
    const next = [ws, addDays(ws, 7)].flatMap((x) => workoutDaysOf(getWeek(s, x), x)).find((x) => x > d);
    return (
      <section className="card tint-lav" style={{ color: 'var(--lav-ink)' }}>
        <div className="t-title3">{t('יום מנוחה 🌿', 'Rest day 🌿')}</div>
        <p className="t-callout mt1">{next ? t(`האימון הבא: ${fmtDate(next, 'he', { weekday: 'long' })}`, `Next workout: ${fmtDate(next, 'en', { weekday: 'long' })}`) : t('נחי ותיהני.', 'Rest and enjoy.', 'נוח ותיהנה.')}</p>
      </section>
    );
  }
  const setEnv = (env: Env) => update((x) => { const w = x.weeks[ws] ?? getWeek(x, ws); w.env[d] = env; x.weeks[ws] = w; });
  const moveWorkout = () => {
    const w = getWeek(s, ws);
    const taken = new Set(workoutDaysOf(w, ws));
    const free = weekDays(ws).find((x) => x > d && !taken.has(x));
    if (!free) { toast(t('אין יום פנוי השבוע. מוותרים הפעם, בלי אשמה 💚', 'No free day left this week. Skip it this time, no guilt 💚')); return; }
    update((x) => {
      const wk = x.weeks[ws] ?? structuredClone(w);
      const orig = Object.entries(wk.moves ?? {}).find(([, to]) => to === d)?.[0] ?? d;
      wk.moves = { ...(wk.moves ?? {}), [orig]: free };
      x.weeks[ws] = wk;
    });
    toast(t(`האימון עבר ל${fmtDate(free, 'he', { weekday: 'long' })} ✓`, `Workout moved to ${fmtDate(free, 'en', { weekday: 'long' })} ✓`));
  };
  return (
    <section className="card" aria-label={t('האימון של היום', 'Today’s workout')}>
      <div className="card-title"><span className="t-title3">{t('האימון של היום', 'Today’s workout')}</span><span className="row"><Kcal v={workoutKcal(currentWeight(s), sess.minutes)} prefix={t('שורף כ-', 'burns ~')} /><span className="tag lav">{sess.minutes} {t('דק׳', 'min')}</span></span></div>
      <div className="t-head">{SESSION_TITLE[sess.key][t.lang]}</div>
      {sess.easy && <div className="t-foot">{t('גרסה מוקלת', 'Eased version')}</div>}
      <div className="seg mt2" role="tablist" aria-label={t('איפה מתאמנים', 'Where')}>
        {(['gym', 'home', 'outside'] as Env[]).map((e) => (
          <button key={e} className={sess.env === e ? 'on' : ''} aria-selected={sess.env === e} onClick={() => setEnv(e)}>{ENV_LABEL[e].icon} {ENV_LABEL[e][t.lang]}</button>
        ))}
      </div>
      {done ? (
        <div className="banner soft mt2"><span className="b-emoji">✅</span><span>{t('האימון בוצע. כל הכבוד!', 'Workout done. Well done!')}</span></div>
      ) : (
        <>
          <button className="btn btn-primary btn-lg btn-block mt2" onClick={() => go({ workout: { date: d } })}>▶ {t('התחל אימון', 'Start workout')}</button>
          <div className="row-between mt1">
            <button className="link" onClick={moveWorkout}>{t('הזז אימון', 'Move workout')}</button>
            <button className="link small" onClick={() => go({ workout: { date: d, short: true } })}>{t('אין לך זמן? גרסת 10 דקות', 'No time? 10-minute version')}</button>
          </div>
        </>
      )}
    </section>
  );
}

function CookCard({ s, d }: { s: State; d: ISO }) {
  const t = useT();
  const foods = allFoods(s);
  const next = [...s.settings.cookDays].sort().map((x) => addDays(weekStart(d), x)).find((x) => x > d) ?? addDays(weekStart(d), 7 + Math.min(...s.settings.cookDays));
  const need: Record<string, { grams: number; meals: number }> = {};
  for (let x = d; x < next; x = addDays(x, 1)) {
    for (const pm of planDay(s, x).meals) {
      for (const id of pm.meal.prep ?? []) {
        const g = pm.items.find(([f]) => f === id)?.[1] ?? 0;
        need[id] = { grams: (need[id]?.grams ?? 0) + g, meals: (need[id]?.meals ?? 0) + 1 };
      }
    }
  }
  const list = Object.entries(need).filter(([id]) => foods[id]);
  if (!list.length) return null;
  return (
    <section className="card tint-butter" style={{ color: 'var(--butter-ink)' }}>
      <div className="t-title3">{t('יום בישול 🍳', 'Cooking day 🍳')}</div>
      <p className="t-callout mt1">{t(`מה לבשל כדי לכסות את הארוחות עד ${fmtDate(next, 'he', { weekday: 'long' })}:`, `Cook this to cover meals until ${fmtDate(next, 'en', { weekday: 'long' })}:`)}</p>
      <ul className="stack-s" style={{ margin: '8px 0 0', paddingInlineStart: 18 }}>
        {list.map(([id, v]) => (
          <li key={id}><b>{foodAmount(foods[id], v.grams, t.lang)}</b>
            {s.settings.useBoxes && v.meals > 1 && <> · {t(`חלקי ל-${v.meals} קופסאות`, `split into ${v.meals} boxes`, `חלק ל-${v.meals} קופסאות`)}</>}</li>
        ))}
      </ul>
      {!s.settings.useBoxes && <p className="t-foot mt1" style={{ color: 'inherit' }}>{t('בלי קופסאות? בכל ארוחה בוחרים "צלחת קטנה, רגילה או גדולה", והאפליקציה מחשבת.', 'No boxes? At each meal just pick small, regular or large plate.')}</p>}
    </section>
  );
}

function WeightCard({ s }: { s: State }) {
  const t = useT();
  const [kg, setKg] = useState(currentWeight(s));
  return (
    <section className="card">
      <div className="t-head">{t('שקילה שבועית', 'Weekly weigh-in')}</div>
      <p className="t-foot mt1">{t('פעם בשבוע, בבוקר, אחרי השירותים ולפני האוכל.', 'Once a week, in the morning, before eating.')}</p>
      <div className="mt2"><Stepper value={kg} onChange={setKg} step={0.1} min={30} max={250} unit={t('ק״ג', 'kg')} fmt={(v) => v.toFixed(1)} /></div>
      <button className="btn btn-primary btn-block mt2" onClick={() => { update((x) => { x.weights = x.weights.filter((w) => w.date !== today()); x.weights.push({ date: today(), kg }); }); toast(t('נשמר ✓', 'Saved ✓')); }}>{t('שמירה', 'Save')}</button>
    </section>
  );
}

/** A missed workout yesterday: kind words + one tap to move it to today. */
function MissedWorkout({ s, d }: { s: State; d: ISO }) {
  const t = useT();
  const y = addDays(d, -1);
  const ws = weekStart(d);
  if (weekStart(y) !== ws || y < (s.profile!.joined ?? s.profile!.startDate)) return null;
  const w = getWeek(s, ws);
  const days = workoutDaysOf(w, ws);
  if (!days.includes(y) || s.log[y]?.workout || days.includes(d)) return null;
  return (
    <div className="banner soft"><span className="b-emoji">🌱</span>
      <div className="stack-s grow"><span>{t('אתמול האימון לא יצא. זה קורה, וזה בסדר גמור. להעביר אותו להיום?', 'Yesterday’s workout didn’t happen. That’s okay. Move it to today?')}</span>
        <button className="btn btn-primary" onClick={() => update((x) => {
          const wk = x.weeks[ws] ?? structuredClone(w);
          const orig = Object.entries(wk.moves ?? {}).find(([, to]) => to === y)?.[0] ?? y;
          wk.moves = { ...(wk.moves ?? {}), [orig]: d }; x.weeks[ws] = wk;
        })}>{t('כן, להיום', 'Yes, today')}</button></div>
    </div>
  );
}

/** Shows which filters are active – so it is always clear the plan respects them. */
function RestrictionBadge() {
  const t = useT();
  const s = useState$();
  const r = restrictions(s);
  const parts: string[] = [];
  if (r.diet !== 'all') parts.push({ vegan: t('🌱 טבעוני', '🌱 Vegan'), vegetarian: t('🥚 צמחוני', '🥚 Vegetarian'), pescatarian: t('🐟 פסקטריאני', '🐟 Pescatarian'), all: '' }[r.diet]);
  if (r.allergies.length) parts.push(t(`⚠️ ללא: ${r.allergies.map((a) => ALLERGENS.find((x) => x.id === a)!.he.split(' (')[0]).join(', ')}`, `⚠️ Free of: ${r.allergies.map((a) => ALLERGENS.find((x) => x.id === a)!.en.split(' (')[0]).join(', ')}`));
  if (r.lifeStage === 'pregnant') parts.push(t(`🤰 היריון · שליש ${r.trimester}`, `🤰 Pregnancy · trimester ${r.trimester}`));
  if (r.lifeStage === 'breastfeeding') parts.push(t('🍼 הנקה', '🍼 Breastfeeding'));
  if (!parts.length) return null;
  return (
    <button className="banner soft" style={{ textAlign: 'start', width: '100%' }} onClick={() => go({ tab: 'settings' })}>
      <span className="b-emoji">🛡️</span>
      <span className="stack-s"><span className="t-callout" style={{ fontWeight: 600 }}>{t('התוכנית מסוננת לפי:', 'Plan filtered for:')} {parts.join(' · ')}</span>
        <span className="t-foot" style={{ color: 'inherit' }}>{t('במוצרים קנויים בדקי תמיד את התווית, כולל "עלול להכיל".', 'For bought products always check the label, including "may contain".', 'במוצרים קנויים בדוק תמיד את התווית, כולל "עלול להכיל".')}</span></span>
    </button>
  );
}
