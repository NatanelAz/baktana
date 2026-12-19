import { useState } from 'react';
import { update, useStore } from '../store';
import { useT, Icon } from './kit';
import { addDays, fmtDate, today, diffDays, type ISO } from '../logic/dates';
import HOLIDAYS from '../data/holidays.json';

type Hol = { key: string; he: string; en: string; start: string; end: string };
const LONG = 5; // 5+ days attract the light week; shorter spans become light days

/** Holidays inside the plan + quick entry of vacations and exceptional days. Only dates within the plan are offered. */
export function EventsEditor({ rangeEnd }: { rangeEnd?: ISO }) {
  const t = useT();
  const events = useStore((s) => s.events);
  const holidaysOn = useStore((s) => s.settings.holidaysOn);
  const goalDate = useStore((s) => s.profile?.goalDate);
  const start = today();
  const end = rangeEnd ?? goalDate ?? addDays(start, 7 * 52);
  const [open, setOpen] = useState<null | 1 | 3 | 7 | 0>(null); // days preset; 0 = custom
  const [label, setLabel] = useState('');
  const [from, setFrom] = useState(addDays(start, 7));
  const [to, setTo] = useState(addDays(start, 7));
  const kind = (a: ISO, b: ISO) => (diffDays(b, a) + 1 >= LONG ? t('שבוע קל', 'Light week') : t('ימים קלים', 'Light days'));
  const range = (a: ISO, b: ISO) => (a === b ? fmtDate(a, t.lang, { weekday: 'short', day: 'numeric', month: 'short' }) : `${fmtDate(a, t.lang)} – ${fmtDate(b, t.lang)}`);

  const hols = holidaysOn ? (HOLIDAYS as Hol[]).filter((h) => h.key !== 'chanukah' && h.end >= start && h.start <= end) : [];
  const mine = events.filter((e) => e.end >= start && e.start <= end).sort((a, b) => a.start.localeCompare(b.start));
  const pick = (n: 1 | 3 | 7 | 0) => {
    setOpen(n);
    const f = from < start ? addDays(start, 1) : from;
    setFrom(f); setTo(n ? addDays(f, n - 1) : f);
    setLabel('');
  };
  const presets: [1 | 3 | 7 | 0, string, string][] = [
    [1, '🎉', t('יום אחד (חתונה, אירוע)', 'One day (wedding, event)')],
    [3, '🏕️', t('סוף שבוע / 3 ימים', 'Weekend / 3 days')],
    [7, '✈️', t('שבוע חופשה', 'A week away')],
    [0, '🗓️', t('טווח אחר', 'Other dates')],
  ];

  return (
    <div className="card stack-s">
      <div className="row-between">
        <span className="t-head">{t('ימים חריגים בתוך התוכנית', 'Exceptional days in your plan')}</span>
        <span className="t-foot">{t(`עד ${fmtDate(end, 'he', { day: 'numeric', month: 'short', year: 'numeric' })}`, `until ${fmtDate(end, 'en', { day: 'numeric', month: 'short', year: 'numeric' })}`)}</span>
      </div>

      {hols.length > 0 && (
        <div className="stack-s">
          <div className="eyebrow">{t('חגים בתקופה (נוספו לבד)', 'Holidays in this period (added for you)')}</div>
          {hols.map((h) => (
            <div key={h.key + h.start} className="row-between t-callout">
              <span>{t.he ? h.he : h.en} · <span className="muted">{range(h.start, h.end)}</span></span>
              <span className="tag light">{kind(h.start, h.end)}</span>
            </div>
          ))}
        </div>
      )}

      {mine.length > 0 && (
        <div className="stack-s">
          <div className="eyebrow">{t('שלי', 'Mine')}</div>
          {mine.map((e) => (
            <div key={e.id} className="row-between">
              <span className="t-callout">{e.label} · <span className="muted">{range(e.start, e.end)}</span> <span className="tag light">{kind(e.start, e.end)}</span></span>
              <button className="icon-btn" aria-label={t('מחיקה', 'Delete')} onClick={() => update((d) => { d.events = d.events.filter((x) => x.id !== e.id); })}><Icon.close /></button>
            </div>
          ))}
        </div>
      )}

      {open === null ? (
        <>
          <div className="eyebrow mt1">{t('להוסיף בלחיצה:', 'Quick add:')}</div>
          <div className="chips">{presets.map(([n, e, l]) => <button key={n} className="chip" onClick={() => pick(n)}><span aria-hidden>{e}</span>{l}</button>)}</div>
        </>
      ) : (
        <div className="stack-s mt1">
          <label className="field"><span className="label">{open === 1 ? t('באיזה תאריך?', 'Which date?') : t('מתי מתחיל?', 'Starts when?')}</span>
            <input type="date" className="input" value={from} min={start} max={end} onChange={(e) => { const v = e.target.value || from; setFrom(v); setTo(open ? addDays(v, open - 1) : to < v ? v : to); }} /></label>
          {open === 0 && <label className="field"><span className="label">{t('עד', 'Until')}</span>
            <input type="date" className="input" value={to} min={from} max={end} onChange={(e) => setTo(e.target.value || to)} /></label>}
          <input className="input" placeholder={t('שם (לא חובה), למשל: חתונה של דנה', 'Name (optional), e.g. Dana’s wedding')} value={label} onChange={(e) => setLabel(e.target.value)} />
          <p className="t-foot">{range(from, to)} · {kind(from, to)}</p>
          <div className="row">
            <button className="btn btn-secondary" onClick={() => setOpen(null)}>{t('ביטול', 'Cancel')}</button>
            <button className="btn btn-primary grow" onClick={() => {
              const name = label.trim() || (open === 1 ? t('אירוע', 'Event') : t('חופשה', 'Vacation'));
              update((d) => { d.events.push({ id: Date.now().toString(36), label: name, start: from, end: to > end ? end : to }); });
              setOpen(null);
            }}>{t('הוספה', 'Add')}</button>
          </div>
        </div>
      )}
      {!hols.length && !mine.length && open === null && <p className="t-foot">{t('אפשר להוסיף גם אחר כך, בהגדרות.', 'You can also add these later in Settings.')}</p>}
    </div>
  );
}
