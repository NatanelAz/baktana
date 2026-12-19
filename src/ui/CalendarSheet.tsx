import { useState } from 'react';
import { update, useState$ } from '../store';
import { useT, Sheet, Seg, Switch, toast } from './kit';
import { buildICS } from '../logic/calendar';
import { today } from '../logic/dates';

/** One tap: put the meal plan and/or workouts into Apple / Google / Outlook calendar via a standard .ics file. */
export function CalendarSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const pt = s.profile?.planType ?? 'both';
  const [food, setFood] = useState(pt !== 'workout');
  const [workout, setWorkout] = useState(pt !== 'food');
  const [weeks, setWeeks] = useState<'1' | '2' | '4'>('2');
  const [app, setApp] = useState<'apple' | 'google' | 'other'>(/Android/.test(navigator.userAgent) ? 'google' : 'apple');
  const make = () => {
    const { ics, count } = buildICS(s, { food, workout, weeks: +weeks, workoutTime: s.settings.workoutTime });
    return { file: new File([ics], `baktana-${today()}.ics`, { type: 'text/calendar' }), count };
  };
  const openInCalendar = () => {
    const { file, count } = make();
    if (!count) { toast(t('אין אירועים לייצא בטווח הזה', 'Nothing to export in this range')); return; }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = url; a.download = file.name; a.rel = 'noopener';
    // iPhone/iPad: opening the .ics shows "Add all to Calendar". Elsewhere it downloads; open the file to import.
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) window.location.href = url; else a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    toast(t(`${count} אירועים מוכנים ללוח השנה ✓`, `${count} events ready for your calendar ✓`));
  };
  const share = async () => {
    const { file, count } = make();
    if (!count) { toast(t('אין אירועים לייצא בטווח הזה', 'Nothing to export in this range')); return; }
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] })) { try { await nav.share({ files: [file], title: t('בקטנה – לוח שנה', 'Baktana calendar') }); } catch { /* cancelled */ } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('הוספה ללוח השנה', 'Add to calendar')}>
      <div className="stack">
        <p className="muted">{t('הארוחות והאימונים יופיעו כאירועים בלוח השנה, עם הכמויות והתרגילים בפירוט.', 'Meals and workouts appear as calendar events, with amounts and exercises in the notes.')}</p>
        <div className="card" style={{ boxShadow: 'none', background: 'var(--surface-2)' }}>
          {pt !== 'workout' && <div className="set-row"><span className="lbl">🍽️ {t('תוכנית התזונה', 'Meal plan')}</span><Switch on={food} onChange={setFood} label="food" /></div>}
          {pt !== 'food' && <div className="set-row"><span className="lbl">🏃 {t('האימונים', 'Workouts')}</span><Switch on={workout} onChange={setWorkout} label="workouts" /></div>}
          {workout && pt !== 'food' && <div className="set-row"><span className="lbl">{t('שעת האימון', 'Workout time')}</span>
            <input type="time" className="input" style={{ maxWidth: 140 }} value={s.settings.workoutTime} onChange={(e) => update((d) => { d.settings.workoutTime = e.target.value || '18:30'; })} /></div>}
        </div>
        <div className="field"><span className="label">{t('לכמה זמן?', 'For how long?')}</span>
          <Seg value={weeks} onChange={setWeeks} options={[{ v: '1', label: t('השבוע', 'This week') }, { v: '2', label: t('שבועיים', '2 weeks') }, { v: '4', label: t('4 שבועות', '4 weeks') }]} /></div>
        <button className="btn btn-primary btn-lg btn-block" disabled={!food && !workout} onClick={openInCalendar}>📅 {t('הוספה ללוח השנה', 'Add to calendar')}</button>
        <button className="btn btn-secondary btn-block" disabled={!food && !workout} onClick={share}>{t('שיתוף הקובץ (Google, Outlook ועוד)', 'Share the file (Google, Outlook…)')}</button>
        <div className="card stack-s" style={{ boxShadow: 'none', background: 'var(--surface-2)' }}>
          <div className="t-head">{t('מדריך מהיר', 'Quick guide')}</div>
          <Seg value={app} onChange={setApp} options={[{ v: 'apple', label: 'iPhone' }, { v: 'google', label: 'Google' }, { v: 'other', label: t('אחר', 'Other') }]} />
          <ol className="t-callout" style={{ margin: 0, paddingInlineStart: 20, display: 'grid', gap: 6 }}>
            {app === 'apple' && <>
              <li>{t('לוחצים למעלה "הוספה ללוח השנה".', 'Tap "Add to calendar" above.')}</li>
              <li>{t('נפתח חלון עם רשימת האירועים. לוחצים "הוסף הכל" (Add All).', 'A list of events opens. Tap "Add All".')}</li>
              <li>{t('בוחרים לאיזה לוח שנה להוסיף, וזהו.', 'Pick which calendar, and you’re done.')}</li>
              <li className="muted">{t('אם לא נפתח חלון: לוחצים "שיתוף הקובץ", ואז "יומן" או "שמירה בקבצים", ופותחים את הקובץ מאפליקציית "קבצים".', 'If nothing opens: tap "Share the file" → Calendar or "Save to Files", then open it from the Files app.')}</li>
            </>}
            {app === 'google' && <>
              <li>{t('לוחצים "שיתוף הקובץ" ושולחים אותו לעצמך במייל, או שומרים אותו.', 'Tap "Share the file" and email it to yourself, or save it.')}</li>
              <li>{t('במחשב נכנסים ל-calendar.google.com.', 'On a computer, go to calendar.google.com.')}</li>
              <li>{t('גלגל השיניים ⚙️ ← הגדרות ← ייבוא וייצוא.', 'Gear ⚙️ → Settings → Import & export.')}</li>
              <li>{t('בוחרים את הקובץ ולוחצים "ייבוא". האירועים יופיעו גם בטלפון.', 'Choose the file and tap "Import". The events show on your phone too.')}</li>
              <li className="muted">{t('באנדרואיד אפשר גם פשוט לפתוח את הקובץ עם Google Calendar.', 'On Android you can simply open the file with Google Calendar.')}</li>
            </>}
            {app === 'other' && <>
              <li>{t('לוחצים "שיתוף הקובץ" ושומרים או שולחים אותו לעצמך.', 'Tap "Share the file" and save or send it to yourself.')}</li>
              <li>{t('פותחים את הקובץ (Outlook, Samsung Calendar ורוב האפליקציות מזהות אותו לבד).', 'Open the file (Outlook, Samsung Calendar and most apps recognise it).')}</li>
              <li>{t('מאשרים את הוספת האירועים.', 'Confirm adding the events.')}</li>
            </>}
          </ol>
          <p className="t-foot">{t('שינית את התוכנית? מייצאים שוב. באפל וב-Outlook האירועים מתעדכנים; בגוגל עדיף למחוק קודם את הישנים.', 'Changed the plan? Export again. Apple and Outlook update the events; in Google, delete the old ones first.')}</p>
        </div>
      </div>
    </Sheet>
  );
}
