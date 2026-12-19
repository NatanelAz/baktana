import { useState } from 'react';
import { update, useStore } from '../store';
import { useT, Icon } from './kit';
import { addDays, fmtDate, today, diffDays } from '../logic/dates';

/** Vacations / events she marks in advance; long ones attract the light week, short ones become light days. */
export function EventsEditor() {
  const t = useT();
  const events = useStore((s) => s.events);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [start, setStart] = useState(addDays(today(), 14));
  const [end, setEnd] = useState(addDays(today(), 18));
  return (
    <div className="card">
      <div className="card-title"><span className="t-head">{t('חופשות ואירועים', 'Vacations & events')}</span>
        {!open && <button className="btn btn-ghost" onClick={() => setOpen(true)}><Icon.plus /> {t('הוספה', 'Add')}</button>}</div>
      {!events.length && !open && <p className="t-foot">{t('אין עדיין. אפשר להוסיף גם אחר כך בהגדרות.', 'None yet. You can add them later in Settings.')}</p>}
      {events.map((e) => (
        <div key={e.id} className="set-row">
          <div><div className="lbl">{e.label}</div><div className="hint">{fmtDate(e.start, t.lang)} – {fmtDate(e.end, t.lang)} · {diffDays(e.end, e.start) + 1 >= 5 ? t('שבוע קל', 'Light week') : t('ימים קלים', 'Light days')}</div></div>
          <button className="btn btn-danger" onClick={() => update((d) => { d.events = d.events.filter((x) => x.id !== e.id); })}>{t('מחיקה', 'Delete')}</button>
        </div>
      ))}
      {open && (
        <div className="stack-s mt1">
          <input className="input" placeholder={t('למשל: חופשה באילת', 'e.g. Trip to Eilat')} value={label} onChange={(e) => setLabel(e.target.value)} />
          <div className="row">
            <label className="field grow"><span className="label">{t('מתאריך', 'From')}</span><input type="date" className="input" value={start} onChange={(e) => { setStart(e.target.value); if (e.target.value > end) setEnd(e.target.value); }} /></label>
            <label className="field grow"><span className="label">{t('עד', 'To')}</span><input type="date" className="input" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></label>
          </div>
          <div className="row">
            <button className="btn btn-secondary" onClick={() => setOpen(false)}>{t('ביטול', 'Cancel')}</button>
            <button className="btn btn-primary grow" onClick={() => {
              update((d) => { d.events.push({ id: Date.now().toString(36), label: label.trim() || t('חופשה', 'Vacation'), start, end }); });
              setOpen(false); setLabel('');
            }}>{t('שמירה', 'Save')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
