import { useState } from 'react';
import { dayLog, update, useState$ } from '../store';
import { useT, Sheet, Seg, KosherTag, ReadMore, toast, haptic, Kcal, MacroLine, NutriBars } from './kit';
import { allFoods, getWeek, mealById, selectableMeals, toggleFavMeal, SPECIAL_IDS, allowedPlate, allowedHungry, outAllowed, restrictions, unknownContents, type PlannedDay, type PlannedMeal } from '../logic/plan';
import { hasActiveRestrictions } from '../data/restrictions';
import { foodAmount, foodMacro, EXTRA_KCAL, plateMacro, plateRecommendation, itemsMacro, mealKosher } from '../logic/nutrition';
import { EAT_OUT, type Slot } from '../data/meals';
import { type ISO, weekStart } from '../logic/dates';
import type { PlateChoice, Size, State } from '../types';

export const SLOT_NAME = (t: ReturnType<typeof useT>, s: Slot) => ({ breakfast: t('בוקר', 'Breakfast'), lunch: t('צהריים', 'Lunch'), dinner: t('ערב', 'Dinner') }[s]);

export function mealDetail(s: State, pm: PlannedMeal, lang: 'he' | 'en', short = true): string {
  const foods = allFoods(s);
  if (pm.meal.id === 'plate') {
    const r = plateRecommendation(pm.target, pm.protein);
    const n = (x: number) => (x === 0.5 ? (lang === 'he' ? 'חצי' : 'half a') : x % 1 ? (lang === 'he' ? `${Math.floor(x)} וחצי` : `${x}`) : String(x));
    return lang === 'he' ? `${n(r.protein)} כף יד חלבון · ${n(r.carb)} אגרוף פחמימה · 2 אגרופים ירקות` : `${n(r.protein)} palm protein · ${n(r.carb)} fist carbs · 2 fists veggies`;
  }
  if (pm.meal.id === 'skip') return lang === 'he' ? 'האוכל עובר לארוחות הבאות' : 'Food moves to later meals';
  if (pm.meal.fixed) return lang === 'he' ? 'הערכה מוכנה, נכללת בתקציב השבועי. רק ✓' : 'Ready estimate, included in the weekly budget. Just ✓';
  const parts = pm.items.filter(([id]) => foods[id] && (!short || foods[id].id !== 'olive_oil'))
    .map(([id, g]) => foodAmount(foods[id], g, lang));
  return parts.join(' · ');
}

/** Tap on a meal: confirm, change portion, swap, build plate, pick eat-out place, or skip. */
export function MealSheet({ date, pm, open, onClose }: { date: ISO; pm?: PlannedMeal; open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const [swapOpen, setSwapOpen] = useState(false);
  const log = pm ? s.log[date]?.meals[pm.slot] : undefined;
  const [size, setSize] = useState<Size>(log?.size ?? 'regular');
  const ap = allowedPlate(s);
  const [plate, setPlate] = useState<PlateChoice>(() => {
    const r = log?.plate;
    return {
      protein: ap.protein.find((o) => o.id === r?.protein)?.id ?? ap.protein[0]?.id ?? '',
      carb: ap.carb.find((o) => o.id === r?.carb)?.id ?? ap.carb[0]?.id ?? 'none',
      veg: ap.veg.find((o) => o.id === r?.veg)?.id ?? ap.veg[0]?.id ?? '',
      size: r?.size ?? 'regular',
    };
  });
  if (!pm) return null;
  const foods = allFoods(s);
  const isPlate = pm.meal.id === 'plate';
  const isOut = pm.meal.id === 'eat_out';
  const assigned = getWeek(s, weekStart(date)).assign[date]?.[pm.slot];
  const close = () => { setSwapOpen(false); onClose(); };
  const save = (patch: Partial<NonNullable<typeof log>>, msg?: string) => {
    update((d) => { const l = dayLog(d, date); l.meals[pm.slot] = { status: 'done', ...patch }; });
    haptic(); if (msg) toast(msg); close();
  };
  const rec = plateRecommendation(pm.target, pm.protein);
  const name = t.he ? pm.meal.he : pm.meal.en;

  if (swapOpen) {
    const opts = selectableMeals(s, pm.slot);
    return (
      <Sheet open={open} onClose={close} title={t('החלפת ארוחה', 'Swap meal')}>
        <div className="stack-s">
          {opts.map((m) => (
            <button key={m.id} className="row-btn" onClick={() => { update((d) => { const l = dayLog(d, date); const prev = l.meals[pm.slot]; l.meals[pm.slot] = { ...(prev ?? {}), status: prev?.status === 'skipped' || !prev ? 'planned' : prev.status, swap: m.id }; }); setSwapOpen(false); }}>
              <div className="grow"><div className="t-head">{t.he ? m.he : m.en}</div></div><KosherTag k={mealKosher(m, foods)} />
            </button>
          ))}
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={close} title={<span className="row">{name} <KosherTag k={pm.kosher} />{!SPECIAL_IDS.has(pm.meal.id) && <button className="icon-btn" style={{ fontSize: 18 }} aria-label={t('אהובה', 'Favourite')} onClick={() => update((d) => toggleFavMeal(d, pm.meal.id))}>{s.settings.favMeals?.includes(pm.meal.id) ? '❤️' : '🤍'}</button>}</span>}>
      <div className="stack">
        {isPlate ? (
          <>
            <div className="banner soft"><span className="b-emoji">🍽️</span><span>{t(`ההמלצה לצלחת: ${mealDetail(s, pm, 'he')}. בוחרים במזנון ומסמנים ✓.`, `Your plate: ${mealDetail(s, pm, 'en')}. Pick at the buffet and tap ✓.`)}</span></div>
            <PlatePick title={t('חלבון', 'Protein')} hint={t(`${rec.protein} כף יד`, `${rec.protein} palm`)} opts={ap.protein} value={plate.protein} onChange={(v) => setPlate({ ...plate, protein: v })} />
            <PlatePick title={t('פחמימה', 'Carbs')} hint={t(`${rec.carb} אגרוף`, `${rec.carb} fist`)} opts={ap.carb} value={plate.carb} onChange={(v) => setPlate({ ...plate, carb: v })} />
            <PlatePick title={t('ירקות', 'Veggies')} hint={t('2 אגרופים, אפשר יותר', '2 fists, more is fine')} opts={ap.veg} value={plate.veg} onChange={(v) => setPlate({ ...plate, veg: v })} />
            <div className="field"><span className="label">{t('גודל הצלחת', 'Plate size')}</span><SizeSeg value={plate.size} onChange={(v) => setPlate({ ...plate, size: v })} /></div>
            <Kcal v={plateMacro(plate, pm.target, foods, pm.protein).kcal} prefix={t('הערכה: כ-', 'Estimate ~')} />
            <ReadMore label={t('איך מודדים עם היד?', 'How do hand portions work?')}>
              <ul><li>{t('כף יד (בלי אצבעות) = מנת חלבון, בעובי כף היד.', 'Palm (no fingers) = a protein portion, as thick as your palm.')}</li>
                <li>{t('אגרוף = מנת פחמימה (אורז, פסטה, תפו״א).', 'Fist = a carb portion (rice, pasta, potatoes).')}</li>
                <li>{t('ירקות: חצי צלחת, כמה שרוצים.', 'Veggies: half the plate, as much as you like.')}</li></ul>
            </ReadMore>
            <button className="btn btn-primary btn-lg btn-block" onClick={() => save({ plate }, t('צלחת נרשמה ✓', 'Plate logged ✓'))}>✓ {t('אכלתי את זה', 'I ate this')}</button>
          </>
        ) : isOut ? (
          <>
            <p className="muted">{t('איפה אוכלים? הערכה מוכנה בלחיצה אחת, והיא כבר בתוך התקציב השבועי.', 'Where are you eating? One tap, the estimate is already in the weekly budget.')}</p>
            {hasActiveRestrictions(restrictions(s)) && <div className="banner rose"><span className="b-emoji">⚠️</span><span>{t('הרשימה מסוננת לפי ההגדרות שלך, אבל במסעדה חובה לשאול על הרכיבים ועל אלרגנים.', 'Filtered by your settings, but at a restaurant always ask about ingredients and allergens.')}</span></div>}
            <div className="stack-s">{EAT_OUT.filter((o) => outAllowed(s, o.id)).map((o) => (
              <button key={o.id} className="row-btn" onClick={() => save({ outPreset: o.id }, t('בתיאבון! נרשם ✓', 'Enjoy! Logged ✓'))}>
                <div className="grow"><div className="t-head">{t.he ? o.he : o.en}</div><Kcal v={o.kcal} /></div><KosherTag k={o.kosher} />
              </button>
            ))}</div>
          </>
        ) : (
          <>
            {!pm.meal.fixed && pm.meal.id !== 'skip' && (
              <div className="card" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
                <ul className="stack-s" style={{ margin: 0, paddingInlineStart: 18 }}>
                  {pm.items.map(([id, g]) => foods[id] && <li key={id}>{foodAmount(foods[id], g, t.lang)} <Kcal v={foodMacro(foods[id], g).kcal} className="kcal-inline" /></li>)}
                </ul>
              </div>
            )}
            {pm.meal.id !== 'skip' && <div className="row wrap" style={{ gap: 8 }}><Kcal v={pm.macro.kcal} prefix={t('סה״כ כ-', 'Total ~')} /><MacroLine m={pm.macro} /></div>}
            {pm.meal.fixed && <p className="muted">{mealDetail(s, pm, t.lang)}</p>}
            {unknownContents(pm.meal) && hasActiveRestrictions(restrictions(s)) && <div className="banner rose"><span className="b-emoji">⚠️</span><span>{t('את הארוחה הזו לא האפליקציה מתכננת, ולכן הרכיבים לא ידועים. חשוב לבדוק בעצמך שהיא מתאימה להגבלות ולאלרגיות.', 'The app doesn’t plan this meal, so its ingredients are unknown. Please check it fits your restrictions and allergies.')}</span></div>}
            {pm.meal.prep && s.settings.useBoxes ? (
              <div className="field"><span className="label">{t('מהבישול: כמה קופסאות?', 'From meal prep: how many boxes?')}</span>
                <div className="row">{[1, 2].map((n) => <button key={n} className="btn btn-tint grow" onClick={() => save({ boxes: n }, '✓')}>{n === 1 ? t('קופסה אחת', 'One box') : t('שתי קופסאות', 'Two boxes')}</button>)}</div></div>
            ) : pm.meal.id !== 'skip' && (
              <div className="field"><span className="label">{pm.meal.prep ? t('מהבישול הגדול: איזו צלחת?', 'From the batch: which plate?') : t('כמה אכלת?', 'How much did you eat?', 'כמה אכלת?')}</span><SizeSeg value={size} onChange={setSize} /></div>
            )}
            {pm.meal.id !== 'skip' && <button className="btn btn-primary btn-lg btn-block" onClick={() => save(size === 'regular' ? {} : { size }, '✓')}>✓ {t('אכלתי', 'I ate it')}</button>}
          </>
        )}
        <div className="row wrap">
          {!isPlate && !isOut && pm.meal.id !== 'skip' && !pm.meal.fixed && <button className="btn btn-secondary grow" onClick={() => setSwapOpen(true)}>{t('החלפת מאכל', 'Swap meal')}</button>}
          {pm.meal.id !== 'skip' && <button className="btn btn-secondary grow" onClick={() => { update((d) => { dayLog(d, date).meals[pm.slot] = { status: 'skipped' }; }); toast(pm.slot === 'breakfast' ? t('בסדר גמור. האוכל עובר לארוחות הבאות.', 'All good. The food moves to later meals.') : t('בסדר. השבוע יתאזן בשקט 💚', 'Okay. The week will balance itself 💚')); close(); }}>{pm.slot === 'breakfast' ? t('דילגתי', 'Skipped it') : t('לא אכלתי', 'Didn’t eat it')}</button>}
          {log && <button className="btn btn-ghost grow" onClick={() => { update((d) => { delete dayLog(d, date).meals[pm.slot]; }); close(); }}>{t('ביטול סימון', 'Undo')}</button>}
          {log?.swap && assigned && <button className="btn btn-ghost grow" onClick={() => { update((d) => { const m = dayLog(d, date).meals[pm.slot]; if (m) delete m.swap; }); close(); }}>{t('חזרה לתוכנית', 'Back to plan')}</button>}
        </div>
      </div>
    </Sheet>
  );
}

function PlatePick({ title, hint, opts, value, onChange }: { title: string; hint: string; opts: { id: string; he: string; en: string }[]; value: string; onChange: (v: string) => void }) {
  const t = useT();
  return (
    <div className="field"><span className="label">{title} · <span style={{ fontWeight: 400 }}>{hint}</span></span>
      <div className="chips">{opts.map((o) => <button key={o.id} className={`chip ${value === o.id ? 'on' : ''}`} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{t.he ? o.he : o.en}</button>)}</div>
    </div>
  );
}
export function SizeSeg({ value, onChange }: { value: Size; onChange: (v: Size) => void }) {
  const t = useT();
  return <Seg value={value} onChange={onChange} options={[{ v: 'small', label: t('קטנה', 'Small') }, { v: 'regular', label: t('רגילה', 'Regular') }, { v: 'large', label: t('גדולה', 'Large') }]} />;
}

/** "I ate something extra": two taps, no judgement. */
export function ExtraSheet({ date, open, onClose }: { date: ISO; open: boolean; onClose: () => void }) {
  const t = useT();
  const opts: { v: Size; label: string; ex: string }[] = [
    { v: 'small', label: t('קטן', 'Small'), ex: t('ביסקוויט, כמה ביסים, פרי נוסף', 'A cookie, a few bites, extra fruit') },
    { v: 'regular', label: t('בינוני', 'Medium'), ex: t('כריך, מאפה, פרוסת עוגה', 'A sandwich, a pastry, a slice of cake') },
    { v: 'large', label: t('גדול', 'Large'), ex: t('ארוחה נוספת, קינוח גדול', 'An extra meal, a big dessert') },
  ];
  return (
    <Sheet open={open} onClose={onClose} title={t('אכלתי משהו נוסף', 'I ate something extra')}>
      <div className="stack-s">
        {opts.map((o) => (
          <button key={o.v} className="row-btn" onClick={() => {
            update((d) => { const l = dayLog(d, date); (l.extras ??= []).push({ size: o.v, kcal: EXTRA_KCAL[o.v], t: Date.now() }); });
            haptic(); toast(t('נרשם. השבוע יתאזן בשקט 💚', 'Noted. The week will quietly balance 💚')); onClose();
          }}>
            <div className="grow"><div className="t-head">{o.label}</div><div className="t-foot">{o.ex}</div><Kcal v={EXTRA_KCAL[o.v]} /></div>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** "I'm hungry": filling, low-calorie suggestions. */
export function HungrySheet({ date, open, onClose }: { date: ISO; open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const foods = allFoods(s);
  const items = allowedHungry(s);
  return (
    <Sheet open={open} onClose={onClose} title={t('רעבה? יש פתרון משביע', 'Hungry? Here’s something filling', 'רעב? יש פתרון משביע')}>
      <p className="muted">{t('נפח גדול ומעט קלוריות. לבחירתך:', 'High volume, few calories. Pick one:', 'נפח גדול ומעט קלוריות. לבחירתך:')}</p>
      <div className="stack-s mt1">
        {items.map((h) => (
          <button key={h.id} className="row-btn" onClick={() => {
            const kcal = Math.round(itemsMacro(h.items, foods).kcal);
            update((d) => { (dayLog(d, date).extras ??= []).push({ size: 'snack', kcal, label: h.id, t: Date.now() }); });
            toast(t('בתיאבון! נרשם ✓', 'Enjoy! Logged ✓')); onClose();
          }}>
            <div className="grow"><div className="t-head">{t.he ? h.he : h.en}</div><Kcal v={itemsMacro(h.items, foods).kcal} /></div><span className="t-foot">{t('אכלתי', 'Ate it')}</span>
          </button>
        ))}
      </div>
      <ReadMore label={t('למה דווקא אלה?', 'Why these?')}>
        <p>{t('מזון עם הרבה מים וסיבים (ירקות, מרק) וחלבון (יוגורט, קוטג׳, ביצה) ממלא את הבטן ומשביע לאורך זמן, בפחות קלוריות.', 'Foods rich in water and fibre (veggies, soup) or protein (yogurt, cottage, eggs) fill you up and keep you full for longer, for fewer calories.')}</p>
      </ReadMore>
    </Sheet>
  );
}

/** Exact numbers – only on request (tap on the ring). */
export function NumbersSheet({ plan, eaten, open, onClose }: { plan: PlannedDay; eaten: { kcal: number; p: number; c: number; f: number; fib: number; fs: number }; open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const T = plan.targets;
  return (
    <Sheet open={open} onClose={onClose} title={t('המספרים של היום', 'Today’s numbers')}>
      <div className="set-row"><span className="lbl">{t('אנרגיה', 'Energy')}</span><span className="t-head num">{t(`${Math.round(eaten.kcal)} מתוך ${T.kcal}`, `${Math.round(eaten.kcal)} of ${T.kcal}`)} <span className="t-foot">{t('קק״ל', 'kcal')}</span></span></div>
      <div className="mt2"><NutriBars eaten={eaten} T={T} /></div>
      <p className="t-foot mt2">{t('אין צורך לספור. האפליקציה מחשבת לבד ממה שסימנת, ומתכננת את המנות כך שהיום יגיע ליעדים.', 'No need to count. The app works it out from your checks and sizes the portions so the day hits the targets.')}</p>
      <ReadMore label={t('איך נקבעים היעדים?', 'How are the targets set?')}>
        <ul>
          <li>{t(`חלבון: ${s.settings.proteinPerKg} גרם לכל ק״ג ממשקל היעד. החלבון משביע ביותר ושומר על השרירים בזמן ירידה במשקל.`, `Protein: ${s.settings.proteinPerKg} g per kg of goal weight. It is the most filling nutrient and protects muscle while losing weight.`)}</li>
          <li>{t(`שומן: ${s.settings.fatPct}% מהקלוריות (הטווח המומלץ 20–35%), חשוב להורמונים ולספיגת ויטמינים.`, `Fat: ${s.settings.fatPct}% of calories (recommended 20–35%), needed for hormones and vitamin absorption.`)}</li>
          <li>{t('פחמימות: היתרה, אנרגיה לאימונים ולמוח.', 'Carbs: the rest, fuel for workouts and the brain.')}</li>
          <li>{t('סיבים: לפחות 25 גרם (נשים) או 30 (גברים). משביעים ותורמים לעיכול. ירקות, קטניות ודגנים מלאים.', 'Fibre: at least 25 g (women) or 30 g (men). Filling and good for digestion. Veg, legumes and whole grains.')}</li>
          <li>{t('סוכר מוסף: עד 10% מהקלוריות, לפי ארגון הבריאות העולמי. סוכר מפרי שלם ומחלב לא נספר.', 'Added sugar: up to 10% of calories (WHO). Sugar in whole fruit and milk doesn’t count.')}</li>
        </ul>
        <p>{t('אנרגיה: חילוף חומרים בסיסי (Mifflin-St Jeor) כפול 1.2 ליום בישיבה, ועוד האימונים, פחות גירעון מתון של עד חצי ק״ג בשבוע.', 'Energy: resting metabolism (Mifflin-St Jeor) × 1.2 for a seated day, plus workouts, minus a gentle deficit of up to 0.5 kg/week.')}</p>
      </ReadMore>
    </Sheet>
  );
}

export function mealLabel(s: State, id: string, lang: 'he' | 'en') { const m = mealById(s, id); return m ? (lang === 'he' ? m.he : m.en) : id; }
