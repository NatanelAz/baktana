import { useState$ } from '../store';
import { useT, Icon, Disclaimer } from './kit';
import { addDays, fmtDate, today, weekStart, diffDays } from '../logic/dates';
import { consumed, currentWeight, planDay } from '../logic/plan';
import { weekSummary } from '../logic/summary';
import { proteinTarget } from '../logic/nutrition';
import type { State } from '../types';

/** CSV with one row per day – easy to open in Excel / Google Sheets. */
export function exportCSV(s: State) {
  const start = s.profile!.startDate; const end = today();
  const rows = [['date', 'planned_kcal', 'eaten_kcal', 'protein_g', 'carbs_g', 'fat_g', 'fibre_g', 'added_sugar_g', 'workout', 'mood_1_5', 'weight_kg']];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const p = planDay(s, d); const c = s.log[d] ? consumed(s, d, p) : null;
    rows.push([d, String(p.target), c ? String(Math.round(c.kcal)) : '', c ? String(Math.round(c.p)) : '', c ? String(Math.round(c.c)) : '', c ? String(Math.round(c.f)) : '', c ? String(Math.round(c.fib)) : '', c ? String(Math.round(c.fs)) : '',
      s.log[d]?.workout ? `${s.log[d]!.workout!.env}${s.log[d]!.workout!.short ? '-10min' : ''}` : '', String(s.log[d]?.mood ?? ''), String(s.weights.find((w) => w.date === d)?.kg ?? '')]);
  }
  const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
  const file = new File([csv], `baktana-${end}.csv`, { type: 'text/csv' });
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.canShare?.({ files: [file] })) { nav.share({ files: [file] }).catch(() => undefined); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Printable summary (Print → Save as PDF from the iPhone share menu). */
export function Report({ onClose }: { onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const p = s.profile!;
  const cw = currentWeight(s);
  const weeks = Math.max(1, Math.ceil((diffDays(today(), p.startDate) + 1) / 7));
  const list = Array.from({ length: Math.min(weeks, 12) }, (_, i) => addDays(weekStart(today()), -7 * i)).filter((w) => w >= p.startDate).reverse();
  const sums = list.map((w) => weekSummary(s, w));
  return (
    <div className="stack">
      <div className="row-between no-print">
        <button className="icon-btn" onClick={onClose} aria-label={t('סגירה', 'Close')}><Icon.close /></button>
        <button className="btn btn-primary" onClick={() => window.print()}>{t('הדפסה / שמירה כ-PDF', 'Print / Save as PDF')}</button>
      </div>
      <p className="t-foot no-print">{t('ב-iPhone: בחלון ההדפסה לוחצים על כפתור השיתוף ובוחרים "שמירה בקבצים" כדי לקבל PDF.', 'On iPhone: in the print preview tap Share and choose "Save to Files" to get a PDF.')}</p>
      <div className="card stack">
        <h1 className="t-title">{t('סיכום התקדמות: בקטנה', 'Progress summary: Baktana')}</h1>
        <div className="t-foot">{fmtDate(p.startDate, t.lang, { day: 'numeric', month: 'long', year: 'numeric' })} – {fmtDate(today(), t.lang, { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }} className="t-callout">
          <tbody>
            {[[t('משקל התחלתי', 'Start weight'), `${p.startWeight} ${t('ק״ג', 'kg')}`], [t('משקל נוכחי', 'Current weight'), `${cw} ${t('ק״ג', 'kg')}`], [t('יעד', 'Goal'), `${p.goalWeight} ${t('ק״ג', 'kg')} · ${fmtDate(p.goalDate, t.lang, { day: 'numeric', month: 'short', year: 'numeric' })}`],
              [t('גובה / גיל', 'Height / age'), `${p.heightCm} ${t('ס״מ', 'cm')} · ${p.age}`], [t('יעד חלבון יומי', 'Daily protein target'), `${proteinTarget(p.goalWeight)} ${t('גרם', 'g')}`]].map(([a, b]) => (
              <tr key={a}><td style={{ padding: '6px 0', color: 'var(--text-2)' }}>{a}</td><td style={{ padding: '6px 0', fontWeight: 600 }}>{b}</td></tr>
            ))}
          </tbody>
        </table>
        <h2 className="t-head">{t('לפי שבועות', 'By week')}</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }} className="t-foot">
          <thead><tr>{[t('שבוע', 'Week'), t('אימונים', 'Workouts'), t('ימים לפי תפריט', 'Days on plan'), t('ממוצע קק״ל', 'Avg kcal'), t('משקל', 'Weight')].map((h) => <th key={h} style={{ textAlign: 'start', padding: 4, borderBottom: '1px solid var(--border)' }}>{h}</th>)}</tr></thead>
          <tbody>{sums.map((x) => (
            <tr key={x.ws}><td style={{ padding: 4 }}>{fmtDate(x.ws, t.lang)}</td><td>{x.workoutsDone}/{x.workoutsPlanned}</td><td>{x.daysOnPlan}/{x.daysCounted}</td>
              <td>{x.daysLogged ? Math.round(x.kcal / x.daysLogged) : '–'}</td><td>{x.weightEnd ?? '–'}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <Disclaimer />
    </div>
  );
}
