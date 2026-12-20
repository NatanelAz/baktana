import { useMemo, useState } from 'react';
import { dayLog, update, useState$ } from '../store';
import { useT, PageHead, Seg, Bar, Sheet, KosherTag, toast, DayPicker, Switch, Icon, Kcal, MacroLine } from './kit';
import { addDays, DAY_EN, DAY_EN_SHORT, DAY_HE, DAY_HE_SHORT, dow, fmtDate, monthKey, today, weekDays, weekStart, fromISO, toISO, type ISO } from '../logic/dates';
import {
  assignWeek, autoMenu, dayOnPlan, dayProgress, getWeek, isLightWeek, lightWeeksOfPhase, mealById, menuChosen, menuNeeded, phaseOf, planDay,
  selectableMeals, weekIndex, workoutDaysOf, PHASE_WEEKS, allFoods, holidayOn, isVeggie, toggleFavMeal,
} from '../logic/plan';
import { kashrutWarnings } from '../logic/kashrut';
import { mealKosher, mealMacro } from '../logic/nutrition';
import { SESSION_TITLE, ENV_LABEL } from '../logic/workouts';
import { SLOT_NAME, mealDetail } from './Sheets';
import { CalendarSheet } from './CalendarSheet';
import { go, useNav } from './nav';
import type { State, WeekPlan, Env } from '../types';
import type { Slot } from '../data/meals';

type View = 'day' | 'week' | 'month' | 'phase';

export function PlanScreen() {
  const t = useT();
  const s = useState$();
  const nav = useNav();
  const [view, setView] = useState<View>('week');
  const [day, setDay] = useState<ISO>(today());
  const [cal, setCal] = useState(false);
  const curWs = weekStart(today());
  const planningWs = dow(today()) >= s.settings.planningDay && s.weeks[curWs]?.planned ? addDays(curWs, 7) : curWs;

  if (nav.planning) return <WeekPlanner ws={nav.planning} onDone={() => go({ planning: undefined, tab: 'today' })} />;

  const nextPlanned = s.weeks[planningWs]?.planned;
  return (
    <div className="stack">
      <PageHead title={t('התוכנית', 'The plan')} sub={t(`שלב ${phaseOf(s, today()) + 1} · שבוע ${(weekIndex(s, today()) % PHASE_WEEKS) + 1} מתוך 12`, `Phase ${phaseOf(s, today()) + 1} · Week ${(weekIndex(s, today()) % PHASE_WEEKS) + 1} of 12`)} />
      <button className={`card row-btn ${nextPlanned ? '' : 'tint-mint'}`} style={{ padding: 16 }} onClick={() => go({ planning: planningWs })}>
        <span className="t-title3" aria-hidden>🗓️</span>
        <div className="grow"><div className="t-head">{nextPlanned ? t('עריכת התכנון השבועי', 'Edit weekly planning') : t('רגע התכנון השבועי', 'Weekly planning moment')}</div>
          <div className="t-foot">{planningWs === curWs ? t('השבוע הנוכחי', 'This week') : t('השבוע הבא', 'Next week')} · {t('ימי אימון, ארוחת פינוק ותפריט', 'Workout days, treat meal and menu')}</div></div>
        <Icon.chev />
      </button>
      <button className="btn btn-secondary btn-block" onClick={() => setCal(true)}>📅 {t('הוספה ללוח השנה (אפל, Google ועוד)', 'Add to calendar (Apple, Google…)')}</button>
      <CalendarSheet open={cal} onClose={() => setCal(false)} />
      <Seg value={view} onChange={setView} options={[{ v: 'day', label: t('יום', 'Day') }, { v: 'week', label: t('שבוע', 'Week') }, { v: 'month', label: t('חודש', 'Month') }, { v: 'phase', label: t('שלב', 'Phase') }]} />
      {view === 'day' && <DayView s={s} d={day} setD={setDay} />}
      {view === 'week' && <WeekView s={s} onDay={(d) => { setDay(d); setView('day'); }} />}
      {view === 'month' && <MonthView s={s} onDay={(d) => { setDay(d); setView('day'); }} />}
      {view === 'phase' && <PhaseView s={s} />}
    </div>
  );
}

// ───────── day ─────────
function DayView({ s, d, setD }: { s: State; d: ISO; setD: (d: ISO) => void }) {
  const t = useT();
  const plan = planDay(s, d);
  const [slot, setSlot] = useState<Slot | null>(null);
  const ws = weekStart(d);
  const foods = allFoods(s);
  const past = d < today();
  const setMeal = (sl: Slot, id: string) => update((x) => {
    const w = x.weeks[ws] ?? getWeek(x, ws);
    w.assign[d] = { ...(w.assign[d] ?? {}), [sl]: id };
    x.weeks[ws] = w;
    const l = x.log[d]?.meals[sl]; if (l?.swap) delete l.swap;
  });
  return (
    <div className="stack">
      <div className="row-between">
        <button className="icon-btn" onClick={() => setD(addDays(d, -1))} aria-label={t('יום קודם', 'Previous day')}><span style={{ transform: t.he ? 'none' : 'scaleX(-1)', display: 'inline-flex' }}><Icon.chev /></span></button>
        <div className="center"><div className="t-head">{fmtDate(d, t.lang, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <div className="row" style={{ justifyContent: 'center' }}><Kcal v={plan.target} prefix={t('יעד: ', 'Target ')} />{plan.light && <span className="tag light">{t('יום קל', 'Light day')}</span>}{plan.holiday && <span className="tag light">{plan.holiday}</span>}</div></div>
        <button className="icon-btn" onClick={() => setD(addDays(d, 1))} aria-label={t('יום הבא', 'Next day')}><span style={{ transform: t.he ? 'scaleX(-1)' : 'none', display: 'inline-flex' }}><Icon.chev /></span></button>
      </div>
      {s.profile?.planType !== 'workout' && (
        <div className="card">
          {plan.meals.map((pm) => (
            <button key={pm.slot} className="row-btn" onClick={() => setSlot(pm.slot)}>
              <div className="grow"><div className="eyebrow">{SLOT_NAME(t, pm.slot)}</div><div className="t-head">{t.he ? pm.meal.he : pm.meal.en}</div><div className="t-foot">{mealDetail(s, pm, t.lang)}</div>{pm.meal.id !== 'skip' && <div className="row wrap" style={{ gap: 8 }}><Kcal v={pm.macro.kcal} /><MacroLine m={pm.macro} /></div>}</div>
              <KosherTag k={pm.kosher} /><Icon.swap />
            </button>
          ))}
        </div>
      )}
      {plan.session && <div className="card"><div className="eyebrow">{t('אימון', 'Workout')}</div><div className="t-head">{SESSION_TITLE[plan.session.key][t.lang]} · {plan.session.minutes} {t('דק׳', 'min')}</div>
        <div className="t-foot">{ENV_LABEL[plan.session.env].icon} {ENV_LABEL[plan.session.env][t.lang]}</div></div>}
      {past && s.profile?.planType !== 'workout' && !dayOnPlan(s, d) && (
        <button className="btn btn-primary btn-block" onClick={() => { update((x) => { dayLog(x, d).catchUp = true; }); toast('✓'); }}>✓ {t('אכלתי לפי התוכנית ביום הזה', 'I ate per plan that day')}</button>
      )}
      <Sheet open={!!slot} onClose={() => setSlot(null)} title={slot ? t(`ארוחת ${SLOT_NAME(t, slot)}`, `${SLOT_NAME(t, slot)}`) : ''}>
        {slot && <div className="stack-s">
          {selectableMeals(s, slot).map((m) => (
            <button key={m.id} className="row-btn" onClick={() => { setMeal(slot, m.id); setSlot(null); toast(t('עודכן ✓', 'Updated ✓')); }}>
              <div className="grow"><div className="t-head">{t.he ? m.he : m.en}</div><Kcal v={mealMacro(m, foods).kcal} /></div><KosherTag k={mealKosher(m, foods)} />
            </button>
          ))}
          {slot === 'breakfast' && <button className="row-btn" onClick={() => { setMeal('breakfast', 'skip'); setSlot(null); }}><div className="grow t-head">{t('בלי ארוחת בוקר', 'No breakfast')}</div></button>}
          {slot !== 'breakfast' && ['eat_out', 'treat_event', 'family_light'].map((id) => (
            <button key={id} className="row-btn" onClick={() => { setMeal(slot, id); setSlot(null); }}><div className="grow t-head">{t.he ? mealById(s, id)!.he : mealById(s, id)!.en}</div></button>
          ))}
        </div>}
      </Sheet>
    </div>
  );
}

// ───────── week ─────────
function WeekView({ s, onDay }: { s: State; onDay: (d: ISO) => void }) {
  const t = useT();
  const [ws, setWs] = useState(weekStart(today()));
  const w = getWeek(s, ws);
  const wdays = new Set(workoutDaysOf(w, ws));
  const light = isLightWeek(s, ws);
  return (
    <div className="stack">
      <div className="row-between">
        <button className="btn btn-secondary" onClick={() => setWs(addDays(ws, -7))}>{t('הקודם', 'Prev')}</button>
        <div className="center"><div className="t-head">{fmtDate(ws, t.lang)} – {fmtDate(addDays(ws, 6), t.lang)}</div>{light && <span className="tag light">{t('שבוע קל (תחזוקה)', 'Light week (maintenance)')}</span>}</div>
        <button className="btn btn-secondary" onClick={() => setWs(addDays(ws, 7))}>{t('הבא', 'Next')}</button>
      </div>
      <div className="card">
        {weekDays(ws).map((d) => {
          const p = planDay(s, d);
          const prog = d <= today() ? dayProgress(s, d, p) : 0;
          return (
            <button key={d} className="row-btn" onClick={() => onDay(d)}>
              <div style={{ width: 44 }} className="center"><div className="eyebrow">{(t.he ? DAY_HE_SHORT : DAY_EN_SHORT)[dow(d)]}</div><div className="t-head num">{fromISO(d).getDate()}</div></div>
              <div className="grow">
                {s.profile?.planType !== 'workout' && <div className="t-callout" style={{ lineHeight: 1.3 }}>{p.meals.filter((m) => m.meal.id !== 'skip').map((m) => (t.he ? m.meal.he : m.meal.en)).join(' · ')}</div>}
                <div className="row wrap mt1">
                  {s.profile?.planType !== 'workout' && <Kcal v={p.target} prefix={t('יעד: ', 'Target ')} />}
                  {wdays.has(d) && p.session && <span className="tag lav">🏃 {SESSION_TITLE[p.session.key][t.lang]}</span>}
                  {dow(d) === w.treatDay && <span className="tag light">🍰 {t('פינוק', 'Treat')}</span>}
                  {p.holiday && <span className="tag light">{p.holiday}</span>}
                </div>
              </div>
              {d <= today() && d >= (s.profile!.joined ?? s.profile!.startDate) && <span aria-label={`${Math.round(prog * 100)}%`} style={{ fontSize: 18 }}>{prog >= 1 ? '✅' : prog > 0 ? '🟡' : d < today() ? '⚪' : ''}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ───────── month ─────────
function MonthView({ s, onDay }: { s: State; onDay: (d: ISO) => void }) {
  const t = useT();
  const [m, setM] = useState(monthKey(today()));
  const first = `${m}-01`;
  const start = weekStart(first);
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const shift = (k: number) => { const d = fromISO(first); d.setMonth(d.getMonth() + k); setM(monthKey(toISO(d))); };
  const startDate = s.profile!.startDate;
  return (
    <div className="stack">
      <div className="row-between">
        <button className="btn btn-secondary" onClick={() => shift(-1)}>{t('הקודם', 'Prev')}</button>
        <div className="t-head">{fromISO(first).toLocaleDateString(t.he ? 'he-IL' : 'en-GB', { month: 'long', year: 'numeric' })}</div>
        <button className="btn btn-secondary" onClick={() => shift(1)}>{t('הבא', 'Next')}</button>
      </div>
      <div className="card">
        <div className="cal">
          {(t.he ? DAY_HE_SHORT : DAY_EN_SHORT).map((n) => <div key={n} className="hd">{n}</div>)}
          {days.map((d) => {
            const inM = monthKey(d) === m;
            const active = d >= startDate;
            const p = active ? planDay(s, d) : null;
            const prog = active && d <= today() && d >= (s.profile!.joined ?? startDate) ? dayProgress(s, d, p!) : -1;
            const cls = ['d', inM ? '' : 'out', d === today() ? 'today' : '', prog >= 1 ? 'ok' : prog > 0 ? 'part' : '', p?.light ? 'light' : ''].join(' ');
            return <button key={d} className={cls} onClick={() => active && onDay(d)} aria-label={d}>{fromISO(d).getDate()}{p?.session && <span className="dot" />}</button>;
          })}
        </div>
        <div className="row wrap mt2 t-foot">
          <span className="row"><span className="tag parve">&nbsp;</span>{t('לפי התוכנית', 'On plan')}</span>
          <span className="row"><span className="tag light">&nbsp;</span>{t('חלקי / יום קל', 'Partial / light')}</span>
          <span className="row"><span className="dot" style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--lav-ink)', display: 'inline-block' }} />{t('אימון', 'Workout')}</span>
        </div>
      </div>
    </div>
  );
}

// ───────── phase (12 weeks) ─────────
function PhaseView({ s }: { s: State }) {
  const t = useT();
  const ph = phaseOf(s, today());
  const wi = weekIndex(s, today());
  const lights = lightWeeksOfPhase(s, ph);
  const first = ph * PHASE_WEEKS;
  const checkDue = wi % PHASE_WEEKS === PHASE_WEEKS - 1 || (wi >= PHASE_WEEKS && !s.phases[ph - 1]?.done);
  return (
    <div className="stack">
      <div className="card">
        <div className="t-head">{t(`שלב ${ph + 1}: שבוע ${wi - first + 1} מתוך 12`, `Phase ${ph + 1}: week ${wi - first + 1} of 12`)}</div>
        <div className="weeks-strip mt2">{Array.from({ length: 12 }, (_, k) => {
          const w = first + k;
          return <i key={k} title={`${k + 1}`} className={[w < wi ? 'past' : '', w === wi ? 'now' : '', lights.includes(w) && w !== wi ? 'light' : ''].join(' ')} />;
        })}</div>
        <div className="row wrap mt2 t-foot">
          <span className="row"><span className="tag parve">&nbsp;</span>{t('הושלם', 'Done')}</span>
          <span className="row"><span className="tag light">&nbsp;</span>{t('שבוע קל', 'Light week')}</span>
        </div>
        <p className="t-callout muted mt2">{t('האימונים מתקדמים בהדרגה משבוע לשבוע. בשבוע הקל אוכלים ברמת תחזוקה, וזה עוזר לגוף ולראש להמשיך לאורך זמן.', 'Workouts progress gradually each week. In the light week you eat at maintenance, which helps body and mind keep going long-term.')}</p>
        <ul className="t-callout muted" style={{ paddingInlineStart: 18 }}>
          {lights.map((l) => <li key={l}>{t(`שבוע קל: שבוע ${l - first + 1} (${fmtDate(addDays(s.profile!.startDate, l * 7), 'he')})`, `Light week: week ${l - first + 1} (${fmtDate(addDays(s.profile!.startDate, l * 7), 'en')})`)}{holidayOn(s, addDays(s.profile!.startDate, l * 7 + 3)) ? ` · ${holidayOn(s, addDays(s.profile!.startDate, l * 7 + 3))}` : ''}</li>)}
        </ul>
      </div>
      {checkDue && <PhaseCheck s={s} phase={wi % PHASE_WEEKS === PHASE_WEEKS - 1 ? ph : ph - 1} />}
    </div>
  );
}

function PhaseCheck({ s, phase }: { s: State; phase: number }) {
  const t = useT();
  const done = s.phases[phase]?.done;
  const [fb, setFb] = useState<'easy' | 'ok' | 'hard'>('ok');
  if (done) return <div className="banner soft"><span className="b-emoji">✅</span><span>{t('בדיקת המצב של השלב הושלמה. השלב הבא כבר מותאם.', 'Phase check-in done. The next phase is already adjusted.')}</span></div>;
  return (
    <div className="card tint-lav stack">
      <div className="t-title3">{t('בדיקת מצב קצרה לסוף השלב', 'Quick end-of-phase check-in')}</div>
      <p className="t-callout">{t('איך היו האימונים בשלב הזה?', 'How did the workouts feel this phase?')}</p>
      <Seg value={fb} onChange={setFb} options={[{ v: 'easy', label: t('קל מדי', 'Too easy') }, { v: 'ok', label: t('בדיוק', 'Just right') }, { v: 'hard', label: t('קשה מדי', 'Too hard') }]} />
      <button className="btn btn-primary" onClick={() => {
        update((x) => { x.phases[phase] = { done: true, feedback: fb }; if (fb === 'easy') { x.level.strength += 2; x.level.run += 1; } if (fb === 'hard') { x.level.strength -= 2; x.level.run -= 1; } });
        toast(t('השלב הבא הותאם ✓', 'Next phase adjusted ✓'));
      }}>{t('שמירה והתאמת השלב הבא', 'Save & adjust the next phase')}</button>
    </div>
  );
}

// ───────── the weekly planning moment ─────────
export function WeekPlanner({ ws, onDone }: { ws: ISO; onDone: () => void }) {
  const t = useT();
  const s = useState$();
  const [step, setStep] = useState(0);
  const [w, setW] = useState<WeekPlan>(() => structuredClone(getWeek(s, ws)));
  const foods = allFoods(s);
  const need = menuNeeded(w);
  const chosen = menuChosen(s, w);
  const prev = s.weeks[addDays(ws, -7)];
  const foodOn = s.profile?.planType !== 'workout';
  const workoutOn = s.profile?.planType !== 'food';
  const dayNames = t.he ? DAY_HE : DAY_EN;
  const [filter, setFilter] = useState<'all' | 'fav' | 'quick' | 'veg'>('all');
  const favs = s.settings.favMeals ?? [];
  const preview = useMemo(() => {
    const st = { ...s, weeks: { ...s.weeks, [ws]: assignWeek(s, ws, { ...w, assign: {} }) } };
    return weekDays(ws).flatMap((d) => kashrutWarnings(st, d));
  }, [s, ws, w]);
  const add = (id: string, k: number) => setW((x) => { const menu = { ...x.menu, [id]: Math.max(0, (x.menu[id] ?? 0) + k) }; if (!menu[id]) delete menu[id]; return { ...x, menu }; });
  const save = () => {
    update((d) => { d.weeks[ws] = assignWeek(d, ws, { ...w, assign: {}, planned: true }); });
    toast(t('השבוע מתוכנן ✓', 'Your week is planned ✓'));
    onDone();
  };
  const steps = [
    workoutOn && (
      <div className="stack" key="w">
        <h2 className="t-title">{t('באילו ימים נוח להתאמן?', 'Which days suit you for workouts?')}</h2>
        <p className="muted">{t('3 אימונים של 20–30 דקות. ימי מנוחה חופשיים לגמרי.', '3 sessions of 20–30 minutes. Rest days are completely free.')}</p>
        <DayPicker value={w.workoutDays} onChange={(v) => setW({ ...w, workoutDays: v, moves: {} })} max={phaseOf(s, ws) >= 2 || s.extraWalk ? 4 : 3} />
        <div className="field"><span className="label">{t('איפה בדרך כלל?', 'Usually where?')}</span>
          <Seg value={s.settings.defaultEnv} onChange={(v: Env) => update((d) => { d.settings.defaultEnv = v; })} options={(['gym', 'home', 'outside'] as Env[]).map((e) => ({ v: e, label: `${ENV_LABEL[e].icon} ${ENV_LABEL[e][t.lang]}` }))} /></div>
        <p className="t-foot">{t('בכל יום אפשר להחליף בלחיצה בין חדר כושר, בית ובחוץ.', 'You can switch gym / home / outside with one tap on any day.')}</p>
      </div>
    ),
    foodOn && (
      <div className="stack" key="t">
        <h2 className="t-title">{t('ארוחת הפינוק ואוכל בחוץ', 'Treat meal & eating out')}</h2>
        <div className="field"><span className="label">{t('ארוחת הפינוק השבוע (ברירת מחדל: שישי בערב)', 'This week’s treat meal (default: Friday dinner)')}</span>
          <DayPicker multi={false} value={[w.treatDay]} onChange={([v]) => setW(autoFix({ ...w, treatDay: v }))} /></div>
        <div className="field"><span className="label">{t('ערב של אוכל בחוץ', 'Eating-out evening')}</span>
          <DayPicker multi={false} value={[w.eatOutDay]} onChange={([v]) => setW(autoFix({ ...w, eatOutDay: v }))} /></div>
        <div className="card set-row"><div><div className="lbl">{t('ארוחת צהריים גדולה בשבת', 'Big Shabbat lunch')}</div><div className="hint">{t('השבת הזו: כן או לא', 'This Shabbat: yes or no')}</div></div>
          <Switch on={w.bigShabbat} onChange={(v) => setW({ ...w, bigShabbat: v })} label="shabbat" /></div>
        <p className="t-foot">{t('הכל נכלל בתקציב השבועי. ימי החול קצת קלים יותר כדי להשאיר מקום, בלי רגשות אשם.', 'It’s all in the weekly budget. Weekdays are a bit lighter to make room, guilt-free.')}</p>
      </div>
    ),
    foodOn && (
      <div className="stack" key="m">
        <h2 className="t-title">{t('התפריט של השבוע', 'This week’s menu')}</h2>
        <div className="card" style={{ position: 'sticky', top: 8, zIndex: 5 }}>
          <div className="row-between"><span className="t-head">{chosen >= need ? t('התפריט מלא ✓', 'Menu complete ✓') : t(`נבחרו ${chosen} מתוך ${need} ארוחות`, `${chosen} of ${need} meals chosen`)}</span></div>
          <div className="mt1"><Bar value={chosen / need} /></div>
          <div className="row wrap mt1">
            {prev && <button className="btn btn-tint" onClick={() => setW({ ...w, menu: { ...prev.menu } })}>{t('כמו בשבוע שעבר', 'Same as last week')}</button>}
            <button className="btn btn-secondary" onClick={() => setW({ ...w, menu: autoMenu(s, w) })}>{t('בחרי בשבילי', 'Pick for me', 'בחר בשבילי')}</button>
            {chosen > 0 && <button className="btn btn-ghost" onClick={() => setW({ ...w, menu: {} })}>{t('ניקוי', 'Clear')}</button>}
          </div>
        </div>
        <div className="chips" role="tablist">
          {([['all', t('הכל', 'All')], ['fav', t('❤️ אהובות', '❤️ Favourites')], ['quick', t('⚡ מהירות', '⚡ Quick')], ['veg', t('🌱 צמחוניות', '🌱 Vegetarian')]] as const).map(([v, l]) => (
            <button key={v} className={`chip ${filter === v ? 'on' : ''}`} aria-pressed={filter === v} onClick={() => setFilter(v)}>{l}</button>
          ))}
        </div>
        {(['breakfast', 'dinner'] as Slot[]).map((slot) => (
          <div key={slot} className="stack-s">
            <div className="section-title">{slot === 'breakfast' ? t('בוקר (קטן ומהיר)', 'Breakfast (small & quick)') : t('ערב וארוחות בבית', 'Dinner & home meals')}</div>
            <div className="card">
              {selectableMeals(s, slot).filter((m) => slot === 'dinner' || !m.slots.includes('dinner'))
                .filter((m) => filter === 'all' || (filter === 'fav' && favs.includes(m.id)) || (filter === 'quick' && m.quick) || (filter === 'veg' && isVeggie(m, foods)))
                .sort((a, b) => Number(favs.includes(b.id)) - Number(favs.includes(a.id)))
                .map((m) => {
                const n = w.menu[m.id] ?? 0;
                const fav = favs.includes(m.id);
                return (
                  <div key={m.id} className="set-row">
                    <button className="grow" style={{ textAlign: 'start' }} onClick={() => add(m.id, 1)}>
                      <div className="lbl">{t.he ? m.he : m.en}</div>
                      <div className="row hint"><KosherTag k={mealKosher(m, foods)} />{m.quick && <span>⚡ {t('מהיר', 'Quick')}</span>}{m.prep && <span>🍳 {t('מתאים לבישול מראש', 'Meal-prep friendly')}</span>}{isVeggie(m, foods) && <span>🌱</span>}<Kcal v={mealMacro(m, foods).kcal} /></div>
                    </button>
                    <button className="icon-btn" aria-pressed={fav} aria-label={t('אהובה', 'Favourite')} onClick={() => update((d) => toggleFavMeal(d, m.id))} style={{ fontSize: 18 }}>{fav ? '❤️' : '🤍'}</button>
                    {n > 0 ? <div className="row"><button className="icon-btn" onClick={() => add(m.id, -1)} aria-label="−">−</button><span className="chip on" style={{ minHeight: 32 }}>×{n}</span></div>
                      : <button className="icon-btn" onClick={() => add(m.id, 1)} aria-label="+"><Icon.plus /></button>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {filter === 'fav' && !favs.length && <p className="t-foot center">{t('עוד אין ארוחות אהובות. לחיצה על 🤍 ליד ארוחה מסמנת אותה, והיא תופיע יותר בתפריט האוטומטי.', 'No favourites yet. Tap 🤍 next to a meal; favourites appear more often in the automatic menu.')}</p>}
      </div>
    ),
    <div className="stack" key="s">
      <h2 className="t-title">{t('השבוע מוכן', 'Your week is ready')}</h2>
      <div className="card">
        {workoutOn && <div className="set-row"><span className="lbl">{t('אימונים', 'Workouts')}</span><span className="t-head">{w.workoutDays.map((d) => dayNames[d]).join(', ')}</span></div>}
        {foodOn && <>
          <div className="set-row"><span className="lbl">{t('ארוחת פינוק', 'Treat meal')}</span><span className="t-head">{dayNames[w.treatDay]}</span></div>
          <div className="set-row"><span className="lbl">{t('אוכל בחוץ', 'Eating out')}</span><span className="t-head">{dayNames[w.eatOutDay]}</span></div>
          <div className="set-row"><span className="lbl">{t('ארוחות שנבחרו', 'Meals chosen')}</span><span className="t-head">{chosen}/{need}</span></div>
        </>}
        {isLightWeek(s, ws) && <div className="banner warn mt1"><span className="b-emoji">🌤️</span><span>{t('זה שבוע קל: אוכלים ברמת תחזוקה.', 'This is a light week: eating at maintenance.')}</span></div>}
      </div>
      {foodOn && chosen < need && <div className="banner info"><span className="b-emoji">💡</span><span>{t('לא נבחרו מספיק ארוחות, אז השאר יחזרו על מה שבחרת.', 'Not enough meals chosen; the rest will repeat your picks.')}</span></div>}
      <p className="t-foot">{t('אחרי השמירה אפשר להוסיף את השבוע ללוח השנה ממסך "תוכנית".', 'After saving you can add the week to your calendar from the Plan screen.')}</p>
      {preview.length > 0 && <div className="banner warn"><span className="b-emoji">⏱️</span><span>{t(`יש ${preview.length} מקרים של חלבי מוקדם מדי אחרי בשרי. במסך "היום" תופיע הצעה להחלפה בלחיצה.`, `${preview.length} dairy-too-soon-after-meat cases. Today’s screen will offer a one-tap swap.`)}</span></div>}
    </div>,
  ].filter(Boolean);

  const last = step >= steps.length - 1;
  return (
    <div className="stack">
      <div className="row-between">
        <button className="icon-btn" onClick={onDone} aria-label={t('סגירה', 'Close')}><Icon.close /></button>
        <span className="t-foot">{t('תכנון שבועי', 'Weekly planning')} · {fmtDate(ws, t.lang)}–{fmtDate(addDays(ws, 6), t.lang)}</span>
        <span style={{ width: 44 }} />
      </div>
      <div className="steps-dots">{steps.map((_, k) => <i key={k} className={k <= step ? 'on' : ''} />)}</div>
      {steps[step]}
      <div style={{ height: 8 }} />
      <div className="row no-print" style={{ position: 'sticky', bottom: 'calc(84px + env(safe-area-inset-bottom))' }}>
        {step > 0 && <button className="btn btn-secondary btn-lg" onClick={() => setStep(step - 1)}>{t('חזרה', 'Back')}</button>}
        <button className="btn btn-primary btn-lg grow" onClick={() => (last ? save() : setStep(step + 1))}>{last ? t('שמירה', 'Save') : t('המשך', 'Continue')}</button>
      </div>
    </div>
  );
}
function autoFix(w: WeekPlan): WeekPlan {
  if (w.eatOutDay === w.treatDay) w.eatOutDay = (w.treatDay + 6) % 7;
  return w;
}
export { dayOnPlan };
