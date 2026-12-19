import { useMemo, useState } from 'react';
import { update, useState$ } from '../store';
import { useT, PageHead, Seg, toast, Icon, FACES, Stepper, Kcal, NutriBars } from './kit';
import { addDays, fmtDate, today, weekStart, type ISO } from '../logic/dates';
import { weekSummary, weeklyWeights, trend } from '../logic/summary';
import { currentWeight, goalMeter, weekTargets, consumed, planDay } from '../logic/plan';
import { weekDays } from '../logic/dates';
import { ZERO, addM, mulM } from '../logic/nutrition';
import { MiniChart } from './Charts';
import { exportCSV, Report } from './Report';
import type { State } from '../types';

export function Progress() {
  const t = useT();
  const s = useState$();
  const cur = weekStart(today());
  const [ws, setWs] = useState<ISO>(addDays(cur, -7) >= s.profile!.startDate ? addDays(cur, -7) : cur);
  const [report, setReport] = useState(false);
  const sum = useMemo(() => weekSummary(s, ws), [s, ws]);
  const tr = trend(s);
  const review = s.reviews[ws];
  const meter = goalMeter(s);
  if (report) return <Report onClose={() => setReport(false)} />;

  const shareText = () => {
    const lines = [
      t('הסיכום השבועי שלי בבקטנה 🌱', 'My weekly Baktana summary 🌱'),
      sum.workoutsPlanned ? t(`אימונים: ${sum.workoutsDone}/${sum.workoutsPlanned}`, `Workouts: ${sum.workoutsDone}/${sum.workoutsPlanned}`) : '',
      s.profile?.planType !== 'workout' ? t(`ימים לפי התפריט: ${sum.daysOnPlan}/${sum.daysCounted}`, `Days on plan: ${sum.daysOnPlan}/${sum.daysCounted}`) : '',
      sum.weightDelta !== undefined ? t(`שינוי במשקל: ${sum.weightDelta > 0 ? '+' : ''}${sum.weightDelta} ק״ג`, `Weight change: ${sum.weightDelta > 0 ? '+' : ''}${sum.weightDelta} kg`) : '',
    ].filter(Boolean).join('\n');
    return lines;
  };
  const share = async () => {
    const text = shareText();
    update((x) => { x.reviews[ws] = { ...(x.reviews[ws] ?? {}), shareOffered: true }; });
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast(t('הועתק ✓', 'Copied ✓')); } } catch { /* cancelled */ }
  };
  const setFeedback = (f: 'easy' | 'ok' | 'hard') => update((x) => {
    const prev = x.reviews[ws]?.feedback;
    const delta = (v?: string) => (v === 'easy' ? 1 : v === 'hard' ? -1 : 0);
    x.level.strength += delta(f) - delta(prev); x.level.run += delta(f) - delta(prev);
    x.reviews[ws] = { ...(x.reviews[ws] ?? {}), feedback: f };
  });

  const weights = weeklyWeights(s, 16);
  const weeks8 = Array.from({ length: 8 }, (_, i) => addDays(cur, -7 * (7 - i))).filter((w) => w >= addDays(s.profile!.startDate, 0));
  const sums8 = weeks8.map((w) => weekSummary(s, w));
  const moodDelta = sum.moodAvg !== undefined && sum.moodPrevAvg !== undefined ? sum.moodAvg - sum.moodPrevAvg : 0;

  return (
    <div className="stack">
      <PageHead title={t('התקדמות', 'Progress')} sub={meter.kgLeft > 0 ? t(`עוד ${meter.kgLeft} ק״ג ליעד`, `${meter.kgLeft} kg to goal`) : t('ביעד 🎉', 'At goal 🎉')} />

      <div className="row-between">
        <button className="btn btn-secondary" onClick={() => setWs(addDays(ws, -7))} disabled={ws <= s.profile!.startDate}>{t('הקודם', 'Prev')}</button>
        <div className="t-head">{ws === cur ? t('השבוע', 'This week') : ws === addDays(cur, -7) ? t('שבוע שעבר', 'Last week') : `${fmtDate(ws, t.lang)} – ${fmtDate(addDays(ws, 6), t.lang)}`}</div>
        <button className="btn btn-secondary" onClick={() => setWs(addDays(ws, 7))} disabled={ws >= cur}>{t('הבא', 'Next')}</button>
      </div>

      {/* one simple summary */}
      <section className="card stack">
        <div className="t-title3">{t('הסיכום השבועי', 'Weekly summary')}</div>
        <div className="quick" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
          {sum.workoutsPlanned > 0 && <Stat big={`${sum.workoutsDone}/${sum.workoutsPlanned}`} label={t('אימונים', 'Workouts')} />}
          {s.profile?.planType !== 'workout' && <Stat big={`${sum.daysOnPlan}/${sum.daysCounted}`} label={t('ימים לפי התפריט', 'Days on plan')} />}
          <Stat big={sum.weightDelta !== undefined ? `${sum.weightDelta > 0 ? '+' : ''}${sum.weightDelta}` : '–'} label={t('שינוי במשקל (ק״ג)', 'Weight change (kg)')} />
          <Stat big={sum.moodAvg ? FACES[Math.round(sum.moodAvg) - 1] : '–'} label={moodDelta > 0.3 ? t('תחושה: משתפרת', 'Mood: improving') : t('תחושה', 'Mood')} />
        </div>
        {s.profile?.planType !== 'workout' && sum.daysLogged > 0 && (() => {
          const tg = weekTargets(s, ws); const avgT = Object.values(tg).reduce((a, b) => a + b, 0) / 7;
          const days = weekDays(ws).filter((d) => s.log[d]);
          const avg = mulM(days.reduce((acc, d) => addM(acc, consumed(s, d)), ZERO), 1 / days.length);
          const avgTg = mulM(days.reduce((acc, d) => { const T = planDay(s, d).targets; return addM(acc, { kcal: T.kcal, p: T.p, c: T.c, f: T.f, fib: T.fib, fs: T.fs }); }, ZERO), 1 / days.length);
          const r = { p: Math.round(avgTg.p), c: Math.round(avgTg.c), f: Math.round(avgTg.f), fib: Math.round(avgTg.fib), fs: Math.round(avgTg.fs) };
          return (<div className="stack-s">
            <div className="row"><span className="t-foot">{t('ממוצע יומי:', 'Daily average:')}</span><Kcal v={sum.kcal / sum.daysLogged} /><span className="t-foot">·</span><Kcal v={avgT} prefix={t('יעד: כ-', 'target ~')} /></div>
            {s.settings.showKcal && <NutriBars eaten={avg} T={r} />}
          </div>);
        })()}
        <WhatImproved s={s} sum={sum} />
      </section>

      <TrendMessage s={s} tr={tr} />

      {sum.workoutsPlanned > 0 && (
        <section className="card stack-s">
          <div className="t-head">{t('איך היו האימונים השבוע?', 'How were the workouts this week?')}</div>
          <Seg value={review?.feedback ?? ('' as never)} onChange={setFeedback} options={[{ v: 'easy', label: t('קל מדי', 'Too easy') }, { v: 'ok', label: t('בדיוק', 'Just right') }, { v: 'hard', label: t('קשה מדי', 'Too hard') }]} />
          {review?.feedback && <p className="t-foot">{review.feedback === 'easy' ? t('השבוע הבא יהיה מעט מאתגר יותר.', 'Next week will be a little more challenging.') : review.feedback === 'hard' ? t('השבוע הבא יהיה מעט קל יותר. זה בסדר גמור.', 'Next week will be a little easier. Totally fine.') : t('מעולה, ממשיכים באותו קצב.', 'Great, same pace forward.')}</p>}
        </section>
      )}

      {(ws === addDays(cur, -7) || ws === cur) && (
        <button className="card row-btn" style={{ padding: 16 }} onClick={share}>
          <span className="t-title3" aria-hidden>📤</span><div className="grow"><div className="t-head">{t('לשתף את הסיכום?', 'Share the summary?')}</div><div className="t-foot">{t('דרך תפריט השיתוף (וואטסאפ וכו׳). רק אם בא לך.', 'Via the share menu (WhatsApp etc.). Only if you want.')}</div></div><Icon.share />
        </button>
      )}

      <section className="card stack-s">
        <div className="t-head">{t('משקל לפי שבועות', 'Weight by week')}</div>
        {weights.length > 1 ? <MiniChart type="line" labels={weights.map((w) => fmtDate(w.ws, t.lang))} data={weights.map((w) => w.kg)} goal={s.profile!.goalWeight} label={t('משקל', 'Weight')} unit={t('ק״ג', 'kg')} min={s.profile!.goalWeight - 1} />
          : <p className="t-foot">{t('הגרף יופיע אחרי השקילה השבועית הבאה.', 'The chart appears after your next weekly weigh-in.')}</p>}
        <WeighIn s={s} />
      </section>

      {sums8.length > 1 && sums8.some((x) => x.workoutsPlanned) && (
        <section className="card stack-s">
          <div className="t-head">{t('אימונים בכל שבוע', 'Workouts per week')}</div>
          <MiniChart type="bar" labels={weeks8.map((w) => fmtDate(w, t.lang))} data={sums8.map((x) => x.workoutsDone)} label={t('אימונים', 'Workouts')} />
        </section>
      )}
      {sums8.length > 1 && sums8.some((x) => x.moodAvg) && (
        <section className="card stack-s">
          <div className="t-head">{t('מגמת תחושה', 'Mood trend')}</div>
          <MiniChart type="line" labels={weeks8.map((w) => fmtDate(w, t.lang))} data={sums8.map((x) => (x.moodAvg ? +x.moodAvg.toFixed(1) : null))} label={t('תחושה', 'Mood')} min={1} />
        </section>
      )}

      <section className="card">
        <div className="t-head">{t('ייצוא לדיאטנית או לרופא', 'Export for a dietitian or doctor')}</div>
        <div className="row wrap mt2">
          <button className="btn btn-secondary grow" onClick={() => setReport(true)}>📄 {t('דוח (PDF)', 'Report (PDF)')}</button>
          <button className="btn btn-secondary grow" onClick={() => exportCSV(s)}>📊 CSV</button>
        </div>
      </section>
    </div>
  );
}

function Stat({ big, label }: { big: string; label: string }) {
  return <div style={{ background: 'var(--surface-2)', borderRadius: 16, padding: 12, textAlign: 'center' }}><div className="t-title num">{big}</div><div className="t-foot">{label}</div></div>;
}

function WhatImproved({ s, sum }: { s: State; sum: ReturnType<typeof weekSummary> }) {
  const t = useT();
  const good: string[] = []; const todo: string[] = [];
  const missed = Math.max(0, sum.workoutsDue - sum.workoutsDone);
  if (sum.workoutsDone) good.push(sum.workoutsDone >= sum.workoutsPlanned ? t('כל האימונים בוצעו', 'All workouts done') : t(`בוצעו ${sum.workoutsDone} אימונים`, `Workouts done: ${sum.workoutsDone}`));
  if (missed) todo.push(t(`אימונים שלא בוצעו: ${missed}`, `Workouts missed: ${missed}`));
  const off = sum.daysCounted - sum.daysOnPlan;
  if (s.profile?.planType !== 'workout' && sum.daysOnPlan) good.push(t(`ימים לפי התפריט: ${sum.daysOnPlan}`, `Days on plan: ${sum.daysOnPlan}`));
  if (s.profile?.planType !== 'workout' && off > 0) todo.push(t(`ימים לא לפי התפריט או שלא סומנו: ${off}`, `Days off plan or unmarked: ${off}`));
  if (sum.weightDelta !== undefined && sum.weightDelta < 0) good.push(t(`ירידה של ${Math.abs(sum.weightDelta)} ק״ג`, `${Math.abs(sum.weightDelta)} kg down`));
  return (
    <div className="stack-s">
      {good.map((g) => <div key={g} className="row t-callout"><span aria-hidden>✅</span>{g}</div>)}
      {todo.map((g) => <div key={g} className="row t-callout muted"><span aria-hidden>◻️</span>{g}</div>)}
      {todo.length > 0 && <p className="t-foot">{t('שבוע לא מושלם הוא עדיין שבוע טוב. אפשר לתקן את התוכנית בכל רגע.', 'An imperfect week is still a good week. You can adjust the plan anytime.')}</p>}
    </div>
  );
}

function TrendMessage({ s, tr }: { s: State; tr: ReturnType<typeof trend> }) {
  const t = useT();
  if (tr === 'blip') return <div className="banner info"><span className="b-emoji">🌊</span><span>{t('עלייה קטנה השבוע? זו תנודה טבעית (מים, מלח, ארוחה גדולה). בואי נסתכל על המגמה.', 'A small rise this week? That’s natural fluctuation (water, salt, a big meal). Let’s look at the trend.', 'עלייה קטנה השבוע? זו תנודה טבעית (מים, מלח, ארוחה גדולה). בוא נסתכל על המגמה.')}</span></div>;
  if (tr === 'down') return <div className="banner soft"><span className="b-emoji">📉</span><span>{t('המגמה יורדת. בדיוק ככה, בקטנה.', 'The trend is going down. Exactly like that, step by step.')}</span></div>;
  if (tr !== 'plateau' || (s.adjustPct < 0 && s.extraWalk)) return null;
  return (
    <div className="card tint-butter stack-s" style={{ color: 'var(--butter-ink)' }}>
      <div className="t-head">{t('המשקל עומד כבר כמה שבועות. זה קורה לכולם.', 'Your weight has held steady for a few weeks. It happens to everyone.')}</div>
      <p className="t-callout">{t('הצעה לשינוי אחד קטן (רק אם מתאים לך):', 'One small change, only if it suits you:')}</p>
      <div className="row wrap">
        {s.adjustPct >= 0 && <button className="btn btn-secondary" onClick={() => { update((x) => { x.adjustPct = -5; }); toast(t('המנות יהיו קצת קטנות יותר ✓', 'Portions will be a little smaller ✓')); }}>{t('מנות קצת קטנות יותר', 'Slightly smaller portions')}</button>}
        {!s.extraWalk && s.profile?.planType !== 'food' && <button className="btn btn-secondary" onClick={() => { update((x) => { x.extraWalk = true; }); toast(t('נוספה הליכה שבועית ✓', 'A weekly walk was added ✓')); }}>{t('הליכה נוספת בשבוע', 'One extra walk a week')}</button>}
      </div>
    </div>
  );
}

function WeighIn({ s }: { s: State }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [kg, setKg] = useState(currentWeight(s));
  if (!open) return <button className="link" onClick={() => setOpen(true)}>{t('עדכון משקל', 'Update weight')}</button>;
  return (
    <div className="stack-s">
      <Stepper value={kg} onChange={setKg} step={0.1} min={30} max={250} unit={t('ק״ג', 'kg')} fmt={(v) => v.toFixed(1)} />
      <button className="btn btn-primary" onClick={() => { update((x) => { x.weights = x.weights.filter((w) => w.date !== today()); x.weights.push({ date: today(), kg }); }); setOpen(false); toast(t('נשמר ✓', 'Saved ✓')); }}>{t('שמירה', 'Save')}</button>
    </div>
  );
}
