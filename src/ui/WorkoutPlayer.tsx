import { useEffect, useMemo, useRef, useState } from 'react';
import { dayLog, update, useState$ } from '../store';
import { useT, Check, Icon, beep, unlockAudio, Sheet, toast } from './kit';
import { planDay, getWeek } from '../logic/plan';
import { buildSession, SESSION_TITLE, SESSION_GOAL, ENV_LABEL, equipment, alternatives, type Block } from '../logic/workouts';
import { workoutKcal } from '../logic/nutrition';
import { currentWeight } from '../logic/plan';
import { EX } from '../data/exercises';
import { weekStart, type ISO } from '../logic/dates';
import { go } from './nav';

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;

/** Guided workout: one exercise at a time, ✓ per set, rest timer with a soft beep. No numbers to type. */
export function WorkoutPlayer({ date, short }: { date: ISO; short?: boolean }) {
  const t = useT();
  const s = useState$();
  const base = useMemo(() => planDay(s, date).session, [s, date]);
  const session = useMemo(() => (base && short ? buildSession(base.key, base.env, 0, 0, { short: true }) : base), [base, short]);
  const [i, setI] = useState(0);
  const [setsDone, setSetsDone] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'work' | 'rest'>('idle');
  const [left, setLeft] = useState(0);
  const [started, setStarted] = useState(false);
  const [painOpen, setPainOpen] = useState(false);
  const [finished, setFinished] = useState(false);
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [swapOpen, setSwapOpen] = useState(false);
  const total = useRef(0);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen').then((w) => (wake.current = w)).catch(() => undefined);
    return () => { wake.current?.release().catch(() => undefined); };
  }, []);

  const blocks = session?.blocks ?? [];
  const b0: Block | undefined = blocks[i];
  const b: Block | undefined = b0 && overrides[i] ? { ...b0, ex: overrides[i] } : b0;
  const alts = b && (b.kind === 'main' || b.kind === 'run') && session ? alternatives(b.ex, session.env, s.settings.lifeStage === 'pregnant') : [];
  const isTimed = !!b?.sec;

  // countdown
  useEffect(() => {
    if (phase === 'idle') return;
    if (left <= 0) {
      if (phase === 'work') { beep(2); completeSet(); }
      else { beep(1); setPhase(b && b.kind === 'run' && setsDone < b.sets ? 'work' : 'idle'); if (b?.kind === 'run' && setsDone < b.sets) setLeft(b.sec!); }
      return;
    }
    const id = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, left]);

  if (!session || !b) {
    return <div className="stack"><button className="btn btn-secondary" onClick={() => go({ workout: undefined })}>{t('חזרה', 'Back')}</button><p>{t('אין אימון מתוכנן היום.', 'No workout planned today.')}</p></div>;
  }

  function completeSet() {
    const n = setsDone + 1;
    total.current++;
    setSetsDone(n);
    if (n >= b!.sets) { setPhase('idle'); setTimeout(next, 500); return; }
    if (b!.rest > 0) { setPhase('rest'); setLeft(b!.rest); } else setPhase('idle');
  }
  function next() {
    if (i + 1 >= blocks.length) { finish(); return; }
    setI(i + 1); setSetsDone(0); setPhase('idle');
  }
  function finish() {
    update((x) => { dayLog(x, date).workout = { status: 'done', env: session!.env, short, sets: total.current, t: Date.now() }; });
    setFinished(true);
  }

  if (!started) {
    const warm = blocks.filter((x) => x.kind === 'warm');
    const main = blocks.filter((x) => x.kind === 'main');
    const cool = blocks.filter((x) => x.kind === 'cool');
    const run = session.run;
    const he2 = t.he;
    const rows: [string, string][] = [
      ['⏱️', t(`כ-${session.minutes} דקות`, `About ${session.minutes} minutes`)],
      ['📍', `${ENV_LABEL[session.env].icon} ${ENV_LABEL[session.env][t.lang]} · ${equipment(session.key, session.env)[t.lang]}`],
      ['🔥', t(`חימום ${warm.length ? Math.max(1, Math.round(warm.reduce((x, w) => x + (w.sec ?? 30), 0) / 60)) : 0} דק׳ · ${main.length} תרגילים · שחרור ${Math.max(1, Math.round(cool.reduce((x, w) => x + (w.sec ?? 30) * (w.perSide ? 2 : 1), 0) / 60))} דק׳`, `Warm-up ${Math.max(1, Math.round(warm.reduce((x, w) => x + (w.sec ?? 30), 0) / 60))} min · ${main.length} exercises · cool-down ${Math.max(1, Math.round(cool.reduce((x, w) => x + (w.sec ?? 30) * (w.perSide ? 2 : 1), 0) / 60))} min`)],
    ];
    if (run) rows.push(['🏃', t(`${run.reps} סבבים: ${fmt(run.runSec)} ${run.ex === 'Step-up_with_Knee_Raise' ? 'עליות מדרגה' : run.ex === 'Recumbent_Bike' ? 'רכיבה' : 'ריצה קלה'} ו-${fmt(run.walkSec)} הליכה`, `${run.reps} rounds: ${fmt(run.runSec)} ${run.ex === 'Step-up_with_Knee_Raise' ? 'step-ups' : run.ex === 'Recumbent_Bike' ? 'cycling' : 'easy jog'} + ${fmt(run.walkSec)} walk`)]);
    if (s.settings.showKcal) rows.push(['⚡', t(`שורף כ-${Math.round(workoutKcal(currentWeight(s), session.minutes) / 10) * 10} קק״ל`, `Burns ~${Math.round(workoutKcal(currentWeight(s), session.minutes) / 10) * 10} kcal`)]);
    return (
      <div className="player">
        <div className="row-between">
          <button className="icon-btn" onClick={() => go({ workout: undefined })} aria-label={t('סגירה', 'Close')}><Icon.close /></button>
          <span className="tag lav">{short ? t('גרסת 10 דקות', '10-minute version') : session.easy ? t('גרסה מוקלת', 'Eased version') : t('אימון של היום', 'Today’s workout')}</span>
          <span style={{ width: 44 }} />
        </div>
        <div className="stack-s">
          <h1 className="t-title">{SESSION_TITLE[session.key][t.lang]}</h1>
          <p className="t-callout muted">{SESSION_GOAL[session.key][t.lang]}</p>
        </div>
        <div className="card stack-s">
          {rows.map(([e, x]) => <div key={e} className="row" style={{ alignItems: 'flex-start', gap: 12 }}><span aria-hidden>{e}</span><span className="t-callout">{x}</span></div>)}
        </div>
        <div className="card stack-s">
          <div className="eyebrow">{t('התרגילים', 'Exercises')}</div>
          {main.map((x, k) => <div key={k} className="row-between t-callout"><span>{EX[x.ex] ? (he2 ? EX[x.ex].he : EX[x.ex].en) : x.ex}</span><span className="muted num">{x.sec ? t(`${x.sets} סטים · ${x.sec} שנ׳`, `${x.sets} sets · ${x.sec}s`) : t(`${x.sets} סטים · ${x.reps} חזרות`, `${x.sets} sets · ${x.reps} reps`)}</span></div>)}
        </div>
        <p className="t-foot">{t('מסמנים ✓ אחרי כל סט, וטיימר המנוחה מתחיל לבד. משקל קל שמרגיש נוח הוא בדיוק המשקל הנכון.', 'Tap ✓ after each set and the rest timer starts by itself. A light weight that feels comfortable is exactly right.', 'מסמנים ✓ אחרי כל סט, וטיימר המנוחה מתחיל לבד. משקל קל שמרגיש נוח הוא בדיוק המשקל הנכון.')}</p>
        <button className="btn btn-primary btn-lg btn-block" style={{ marginTop: 'auto' }} onClick={() => { unlockAudio(); setStarted(true); }}>▶ {t('יאללה, מתחילים', 'Let’s go')}</button>
      </div>
    );
  }

  const ex = EX[b.ex];
  const he = t.he;
  const kindLabel = { warm: t('חימום', 'Warm-up'), main: t('אימון', 'Workout'), cool: t('שחרור', 'Cool-down'), run: t('הליכה-ריצה', 'Walk-run') }[b.kind];
  const amount = b.kind === 'run'
    ? t(`${b.sets} סבבים: ${fmt(b.sec!)} ${b.ex === 'Recumbent_Bike' ? 'רכיבה' : b.ex === 'Step-up_with_Knee_Raise' ? 'עליות מדרגה' : 'ריצה קלה'} + ${fmt(b.rest)} הליכה`, `${b.sets} rounds: ${fmt(b.sec!)} ${b.ex === 'Recumbent_Bike' ? 'cycling' : b.ex === 'Step-up_with_Knee_Raise' ? 'step-ups' : 'easy jog'} + ${fmt(b.rest)} walk`)
    : b.sec ? `${b.sets > 1 ? t(`${b.sets} סטים · `, `${b.sets} sets · `) : ''}${b.sec >= 60 ? fmt(b.sec) : `${b.sec} ${t('שנ׳', 's')}`}${b.perSide ? t(' לכל צד', ' each side') : ''}`
      : t(`${b.sets} סטים · ${b.reps} חזרות`, `${b.sets} sets · ${b.reps} reps`) + (b.perSide ? t(' לכל צד', ' each side') : '');

  if (finished) {
    return (
      <div className="player center" style={{ justifyContent: 'center' }}>
        <div className="big-emoji">🎉</div>
        <h1 className="t-title">{t('סיימת! כל הכבוד', 'Done! Well done')}</h1>
        <p className="muted">{t('האימון נרשם. התוכנית תתקדם לבד בשבוע הבא.', 'Workout saved. The plan progresses by itself next week.')}</p>
        <button className="btn btn-primary btn-lg btn-block" onClick={() => go({ workout: undefined })}>{t('חזרה להיום', 'Back to today')}</button>
      </div>
    );
  }

  return (
    <div className="player">
      <div className="row-between">
        <button className="icon-btn" onClick={() => go({ workout: undefined })} aria-label={t('סגירה', 'Close')}><Icon.close /></button>
        <div className="t-foot">{SESSION_TITLE[session.key][t.lang]} · {ENV_LABEL[session.env].icon} {ENV_LABEL[session.env][t.lang]}{short ? ` · ${t('10 דק׳', '10 min')}` : ''}</div>
        <button className="link small" onClick={() => setPainOpen(true)}>{t('משהו כואב', 'Something hurts')}</button>
      </div>
      <div className="steps-dots">{blocks.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>

      <div className="stack-s">
        <span className="eyebrow">{kindLabel} · {i + 1}/{blocks.length}</span>
        <div className="row-between"><h1 className="t-title">{ex ? (he ? ex.he : ex.en) : b.ex}</h1>
          {alts.length > 0 && phase === 'idle' && setsDone === 0 && <button className="btn btn-secondary" style={{ minHeight: 36, padding: '0 12px', fontSize: 14 }} onClick={() => setSwapOpen(true)}><Icon.swap /> {t('החלפה', 'Swap')}</button>}</div>
        <div className="t-title3 num" style={{ color: 'var(--primary)' }}>{amount}</div>
      </div>

      {ex && (
        <div className="stack-s">
          <div className="row" style={{ gap: 8 }}>
            <img className="ex-img" src={`${import.meta.env.BASE_URL}ex/${ex.id}/0.jpg`} alt={he ? ex.he : ex.en} style={{ width: '50%' }} />
            <img className="ex-img" src={`${import.meta.env.BASE_URL}ex/${ex.id}/1.jpg`} alt="" style={{ width: '50%' }} />
          </div>
          <ol className="t-callout" style={{ margin: 0, paddingInlineStart: 20 }}>{(he ? ex.cueHe : ex.cueEn).map((c) => <li key={c}>{c}</li>)}</ol>
        </div>
      )}

      <div className="card center stack" style={{ marginTop: 'auto' }}>
        {phase === 'rest' && <><div className="eyebrow">{b.kind === 'run' ? t('הליכה', 'Walk') : t('מנוחה', 'Rest')}</div><div className="timer">{fmt(left)}</div>
          <button className="btn btn-secondary" onClick={() => { setPhase('idle'); setLeft(0); if (b.kind === 'run' && setsDone < b.sets) { setPhase('work'); setLeft(b.sec!); } }}>{t('דלגי על המנוחה', 'Skip rest', 'דלג על המנוחה')}</button></>}
        {phase === 'work' && <><div className="eyebrow">{b.kind === 'run' ? t('ריצה קלה', 'Easy jog') : t('עובדים', 'Go')}</div><div className="timer">{fmt(left)}</div>
          <button className="btn btn-secondary" onClick={() => { setLeft(0); }}>{t('סיימתי', 'Done', 'סיימתי')}</button></>}
        {phase === 'idle' && (
          <>
            <div className="eyebrow">{t(`סט ${Math.min(setsDone + 1, b.sets)} מתוך ${b.sets}`, `Set ${Math.min(setsDone + 1, b.sets)} of ${b.sets}`)}</div>
            <div className="sets">{Array.from({ length: b.sets }, (_, k) => (
              <Check key={k} on={k < setsDone} label={t(`סט ${k + 1}`, `Set ${k + 1}`)} onClick={() => {
                unlockAudio();
                if (k < setsDone) return;
                if (isTimed) { setPhase('work'); setLeft(b.sec!); } else completeSet();
              }} />
            ))}</div>
            {isTimed ? <button className="btn btn-primary btn-lg btn-block" onClick={() => { unlockAudio(); setPhase('work'); setLeft(b.sec!); }}>▶ {t('התחילי', 'Start', 'התחל')}</button>
              : <p className="t-foot">{t('סיימת סט? לחצי ✓ והטיימר של המנוחה יתחיל לבד.', 'Finished a set? Tap ✓ and the rest timer starts.', 'סיימת סט? לחץ ✓ והטיימר של המנוחה יתחיל לבד.')}</p>}
          </>
        )}
        <div className="row-between">
          <button className="link small" disabled={i === 0} onClick={() => { setI(Math.max(0, i - 1)); setSetsDone(0); setPhase('idle'); }}>{t('הקודם', 'Previous')}</button>
          <button className="link" onClick={next}>{i + 1 >= blocks.length ? t('סיום', 'Finish') : t('לתרגיל הבא', 'Next exercise')}</button>
        </div>
      </div>
      <PainSheet open={painOpen} onClose={() => setPainOpen(false)} date={date} />
      <SwapSheet open={swapOpen} onClose={() => setSwapOpen(false)} from={b.ex} options={alts}
        onPick={(to, always) => {
          setOverrides({ ...overrides, [i]: to });
          if (always) update((d) => {
            const sw = { ...(d.settings.exSwaps ?? {}) };
            for (const k of Object.keys(sw)) if (sw[k] === b.ex) sw[k] = to;
            sw[b0!.ex] = to; sw[b.ex] = to;
            d.settings.exSwaps = sw;
          });
          setSwapOpen(false);
          toast(always ? t('הוחלף, גם באימונים הבאים ✓', 'Swapped, also in future workouts ✓') : t('הוחלף להפעם ✓', 'Swapped for now ✓'));
        }} />
    </div>
  );
}

export function PainSheet({ open, onClose, date }: { open: boolean; onClose: () => void; date: ISO }) {
  const t = useT();
  const s = useState$();
  const areas = [['knee', t('ברך', 'Knee')], ['shin', t('שוק', 'Shin')], ['ankle', t('קרסול / כף רגל', 'Ankle / foot')], ['hip', t('ירך / אגן', 'Hip')], ['back', t('גב', 'Back')], ['other', t('אחר', 'Other')]];
  return (
    <Sheet open={open} onClose={onClose} title={t('משהו כואב?', 'Something hurts?')}>
      <div className="stack">
        <p className="muted">{t('עוצרים את התרגיל שכואב. התוכנית תוקל לשבועיים הקרובים: פחות סטים, בלי קפיצות, וריצה מוחלפת בהליכה או אופניים.', 'Stop the painful exercise. The plan will be eased for two weeks: fewer sets, no impact, and running replaced by walking or cycling.')}</p>
        <div className="chips">{areas.map(([k, l]) => (
          <button key={k} className="chip" onClick={() => {
            update((x) => { x.pain = { date, area: k }; x.level.run = Math.max(-2, x.level.run - 2); const ws = weekStart(date); x.weeks[ws] = x.weeks[ws] ?? getWeek(s, ws); });
            toast(t('התוכנית הוקלה. מומלץ לפנות לפיזיותרפיסט/ית אם הכאב לא חולף.', 'Plan eased. Please see a physiotherapist if the pain persists.'));
            onClose();
          }}>{l}</button>
        ))}</div>
        <div className="banner rose"><span className="b-emoji">🩺</span><span>{t('כאב חד, נפיחות או כאב שלא עובר תוך כמה ימים: פנו לרופא/ה או לפיזיותרפיסט/ית.', 'Sharp pain, swelling, or pain that doesn’t ease within a few days: see a doctor or physiotherapist.')}</span></div>
        {s.pain && <button className="btn btn-secondary" onClick={() => { update((x) => { x.pain = null; }); onClose(); }}>{t('כבר לא כואב, אפשר לחזור לתוכנית', 'It doesn’t hurt anymore, back to the plan')}</button>}
      </div>
    </Sheet>
  );
}

/** "The machine is taken" / "I don't like it": same movement, other equipment. Just now, or always. */
function SwapSheet({ open, onClose, from, options, onPick }: { open: boolean; onClose: () => void; from: string; options: string[]; onPick: (to: string, always: boolean) => void }) {
  const t = useT();
  const [pick, setPick] = useState<string | null>(null);
  const close = () => { setPick(null); onClose(); };
  return (
    <Sheet open={open} onClose={close} title={t('החלפת תרגיל', 'Swap exercise')}>
      {!pick ? (
        <div className="stack-s">
          <p className="t-foot">{t(`תרגילים שעובדים על אותם שרירים כמו "${EX[from]?.he ?? from}":`, `Exercises for the same muscles as "${EX[from]?.en ?? from}":`)}</p>
          {options.map((x) => (
            <button key={x} className="row-btn" onClick={() => setPick(x)}>
              <img src={`${import.meta.env.BASE_URL}ex/${x}/0.jpg`} alt="" style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 10 }} />
              <div className="grow t-head">{t.he ? EX[x]?.he : EX[x]?.en}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="stack">
          <div className="t-head">{t.he ? EX[pick]?.he : EX[pick]?.en}</div>
          <button className="btn btn-primary btn-block" onClick={() => { onPick(pick, false); setPick(null); }}>{t('רק הפעם', 'Just this time')}</button>
          <button className="btn btn-secondary btn-block" onClick={() => { onPick(pick, true); setPick(null); }}>{t('תמיד במקום התרגיל הקודם', 'Always instead of the old one')}</button>
        </div>
      )}
    </Sheet>
  );
}
