import { useEffect, useState } from 'react';
import { update, useState$, resetAll } from '../store';
import { errorLog, clearErrorLog } from './ErrorBoundary';
import { useT, PageHead, Seg, Switch, DayPicker, Stepper, Sheet, toast, Disclaimer, Icon } from './kit';
import { cloudEnabled, getUser, onUser, signIn, signOut, onStatus, type SyncStatus } from '../sync';
import { FOODS, type Food, type Kosher, type Dept, DEPT_LABEL, DEPT_ORDER } from '../data/foods';
import { InstallGuide } from './Onboarding';
import { CalendarSheet } from './CalendarSheet';
import { RestrictionsEditor } from './RestrictionsEditor';
import { EventsEditor } from './EventsEditor';
import { exportCSV, Report } from './Report';
import { enablePush, pushSupported } from '../push';
import { addDays, today } from '../logic/dates';
import { safeGoalDate, allFoods, foodAllowed } from '../logic/plan';
import { ALLERGENS, type Allergen, type Animal } from '../data/restrictions';
import type { Slot } from '../data/meals';
import type { Env } from '../types';

export function Settings() {
  const t = useT();
  const s = useState$();
  const st = s.settings;
  const [user, setUser] = useState(getUser());
  const [sync, setSync] = useState<SyncStatus>('off');
  const [sheet, setSheet] = useState<null | 'dislikes' | 'install' | 'food' | 'meal' | 'profile' | 'report' | 'cal'>(null);
  useEffect(() => onUser(setUser), []);
  useEffect(() => onStatus(setSync), []);
  const set = <K extends keyof typeof st>(k: K, v: (typeof st)[K]) => update((d) => { d.settings[k] = v; });
  if (sheet === 'report') return <Report onClose={() => setSheet(null)} />;

  return (
    <div className="stack">
      <PageHead title={t('הגדרות', 'Settings')} />

      <Group title={t('כללי', 'General')}>
        <Row label={t('שפה', 'Language')}><Seg value={st.lang} onChange={(v) => set('lang', v)} options={[{ v: 'he', label: 'עברית' }, { v: 'en', label: 'English' }]} /></Row>
        <Row label={t('מגדר', 'Gender')} hint={t('משפיע על הניסוח ועל החישובים', 'Affects wording and calculations')}>
          <Seg value={s.profile!.gender} onChange={(v) => update((d) => { d.profile!.gender = v; })} options={[{ v: 'f', label: t('אישה', 'Female') }, { v: 'm', label: t('גבר', 'Male') }]} /></Row>
        <Row label={t('מצב תצוגה', 'Appearance')}><Seg value={st.theme} onChange={(v) => set('theme', v)} options={[{ v: 'auto', label: t('אוטומטי', 'Auto') }, { v: 'light', label: t('בהיר', 'Light') }, { v: 'dark', label: t('כהה', 'Dark') }]} /></Row>
      </Group>

      <Group title={t('היעד', 'Goal')}>
        <button className="row-btn" onClick={() => setSheet('profile')}>
          <div className="grow"><div className="lbl">{t(`יעד: ${s.profile!.goalWeight} ק״ג`, `Goal: ${s.profile!.goalWeight} kg`)}</div><div className="t-foot">{t('עריכת גיל, גובה, יעד ותאריך', 'Edit age, height, goal and date')}</div></div><Icon.chev />
        </button>
        <Row label={t('סוג התוכנית', 'Plan type')}><Seg value={s.profile!.planType} onChange={(v) => update((d) => { d.profile!.planType = v; })} options={[{ v: 'both', label: t('שניהם', 'Both') }, { v: 'food', label: t('תזונה', 'Food') }, { v: 'workout', label: t('אימונים', 'Workouts') }]} /></Row>
      </Group>

      <Group title={t('תכנון', 'Planning')}>
        <Row label={t('יום התכנון השבועי', 'Weekly planning day')}><DayPicker multi={false} value={[st.planningDay]} onChange={([v]) => set('planningDay', v)} /></Row>
        <Row label={t('ימי אימון קבועים', 'Default workout days')}><DayPicker value={st.workoutDays} onChange={(v) => set('workoutDays', v)} max={4} /></Row>
        <Row label={t('איפה מתאמנים בדרך כלל', 'Where you usually train')}><Seg value={st.defaultEnv} onChange={(v: Env) => set('defaultEnv', v)} options={[{ v: 'gym', label: t('חדר כושר', 'Gym') }, { v: 'home', label: t('בית', 'Home') }, { v: 'outside', label: t('בחוץ', 'Outside') }]} /></Row>
        <Row label={t('יום ארוחת הפינוק', 'Treat-meal day')}><DayPicker multi={false} value={[st.treatDay]} onChange={([v]) => set('treatDay', v)} /></Row>
        <Row label={t('ערב של אוכל בחוץ', 'Eating-out evening')}><DayPicker multi={false} value={[st.eatOutDay]} onChange={([v]) => set('eatOutDay', v)} /></Row>
        <Row label={t('ימי בישול (פעמיים בשבוע)', 'Cooking days (twice a week)')}><DayPicker value={st.cookDays} onChange={(v) => set('cookDays', v)} max={2} /></Row>
        <Row label={t('בישול בקופסאות', 'Meal-prep boxes')} hint={t('"חלקי ל-5 קופסאות" ואז "קופסה אחת"', '"Split into 5 boxes", then "one box"')} inline><Switch on={st.useBoxes} onChange={(v) => set('useBoxes', v)} label="boxes" /></Row>
        <Row label={t('שבועות קלים בכל שלב', 'Light weeks per phase')}><Seg value={String(st.lightWeeksPerPhase) as '1' | '2'} onChange={(v) => set('lightWeeksPerPhase', Number(v) as 1 | 2)} options={[{ v: '1', label: '1' }, { v: '2', label: '2' }]} /></Row>
        <Row label={t('חגים בלוח השנה', 'Jewish holidays')} inline><Switch on={st.holidaysOn} onChange={(v) => set('holidaysOn', v)} label="holidays" /></Row>
      </Group>
      <EventsEditor />

      <Group title={t('תזונה מיוחדת, אלרגיות והיריון', 'Special diet, allergies & pregnancy')}>
        <RestrictionsEditor />
      </Group>

      <Group title={t('אוכל', 'Food')}>
        <button className="row-btn" onClick={() => setSheet('dislikes')}><div className="grow"><div className="lbl">{t('מאכלים שאני לא אוכלת', 'Foods I don’t eat', 'מאכלים שאני לא אוכל')}</div><div className="t-foot">{st.dislikes.length ? st.dislikes.map((id) => allFoods(s)[id]?.[t.lang === 'he' ? 'he' : 'en']).join(', ') : t('אין', 'None')}</div></div><Icon.chev /></button>
        <Row label={t('הצגת קלוריות וערכים תזונתיים', 'Show calories & nutrients')} hint={t('מספרים קטנים ליד ארוחות ויעדים. אפשר לכבות ולהסתפק ב-✓', 'Small numbers next to meals and goals. Turn off to use ✓ only')} inline><Switch on={st.showKcal} onChange={(v) => set('showKcal', v)} label="kcal" /></Row>
        <Row label={t('חלבון (גרם לכל ק״ג ממשקל היעד)', 'Protein (g per kg goal weight)')} hint={t('מומלץ 1.6. טווח מקובל בזמן ירידה במשקל: 1.2–2.2', 'Recommended 1.6. Usual range while dieting: 1.2–2.2')}><Stepper value={st.proteinPerKg} onChange={(v) => set('proteinPerKg', v)} min={1.2} max={2.2} step={0.1} fmt={(v) => v.toFixed(1)} /></Row>
        <Row label={t('שומן (% מהקלוריות)', 'Fat (% of calories)')} hint={t('מומלץ 30%. טווח מקובל: 20–35%. הפחמימות מתעדכנות לבד', 'Recommended 30%. Usual range 20–35%. Carbs adjust automatically')}><Stepper value={st.fatPct} onChange={(v) => set('fatPct', v)} min={20} max={35} step={5} unit="%" /></Row>
        <Row label={t('כוסות קפה ביום', 'Coffees per day')}><Stepper value={st.coffeeCups} onChange={(v) => set('coffeeCups', v)} min={0} max={5} /></Row>
        <Row label={t('קפה עם חלב', 'Coffee with milk')} inline><Switch on={st.coffeeMilk} onChange={(v) => set('coffeeMilk', v)} label="milk" /></Row>
        <Row label={t('גודל הכוס הרגיל', 'Usual cup size')}><Seg value={st.coffeeSize} onChange={(v) => set('coffeeSize', v)} options={[{ v: 'small', label: t('מעט חלב', 'Splash') }, { v: 'regular', label: t('הפוך', 'Latte') }, { v: 'large', label: t('הפוך גדול', 'Large latte') }]} /></Row>
        <Row label={t('המתנה בין בשרי לחלבי', 'Wait between meat and dairy')}><Stepper value={st.meatDairyWaitH} onChange={(v) => set('meatDairyWaitH', v)} min={0} max={6} step={0.5} unit={t('שעות', 'h')} /></Row>
        <button className="row-btn" onClick={() => setSheet('food')}><div className="grow lbl">{t('הוספת מאכל משלי', 'Add my own food')}</div><Icon.plus /></button>
        <button className="row-btn" onClick={() => setSheet('meal')}><div className="grow lbl">{t('הוספת מתכון / ארוחה משלי', 'Add my own recipe / meal')}</div><Icon.plus /></button>
      </Group>

      <Group title={t('התראות', 'Notifications')}>
        <Row label={t('תדריך בוקר', 'Morning brief')} hint={t('התראה אחת ביום עם הארוחות והאימון', 'One daily notification with meals and workout')} inline>
          <Switch on={st.notifyOn} onChange={async (v) => {
            if (!v) { set('notifyOn', false); await enablePush(false); return; }
            const r = await enablePush(true);
            if (r === 'ok') { set('notifyOn', true); toast(t('תדריך הבוקר הופעל ✓', 'Morning brief on ✓')); }
            else toast(r === 'install' ? t('ב-iPhone צריך קודם להוסיף את האפליקציה למסך הבית ולפתוח משם.', 'On iPhone, first add the app to your home screen and open it from there.')
              : r === 'denied' ? t('ההתראות חסומות. אפשר לאשר בהגדרות ה-iPhone ← התראות ← בקטנה.', 'Notifications are blocked. Allow them in iPhone Settings → Notifications → Baktana.')
                : r === 'signin' ? t('צריך להתחבר כדי לקבל התראות.', 'Sign in to receive notifications.') : t('ההתראות עוד לא הוגדרו בשרת.', 'Notifications aren’t configured on the server yet.'));
          }} label="notify" />
        </Row>
        <Row label={t('שעת ההתראה', 'Notification time')}><input type="time" className="input" value={st.notifyTime} onChange={(e) => set('notifyTime', e.target.value || '08:00')} style={{ maxWidth: 160 }} /></Row>
        {!pushSupported() && <p className="t-foot">{t('ההתראות עובדות ב-iPhone רק כשהאפליקציה מותקנת במסך הבית.', 'On iPhone, notifications work only when installed on the home screen.')}</p>}
      </Group>

      <Group title={t('חשבון וסנכרון', 'Account & sync')}>
        {cloudEnabled ? (user ? (
          <>
            <Row label={user.displayName ?? user.email ?? ''} hint={{ off: t('לא מסונכרן', 'Not synced'), syncing: t('מסנכרן…', 'Syncing…'), synced: t('מסונכרן ✓', 'Synced ✓'), offline: t('בלי אינטרנט: הכל נשמר בטלפון ויסתנכרן אחר כך', 'Offline: saved on the phone, will sync later') }[sync]} inline>
              <button className="btn btn-secondary" onClick={() => signOut()}>{t('החלפת משתמש', 'Switch user')}</button></Row>
            <p className="t-foot">{t('החלפת משתמש שומרת את הנתונים שלך בטלפון. בפעם הבאה לוחצים על השם שלך במסך הכניסה, והכל חוזר מיד.', 'Switching keeps your data on this phone. Next time tap your name on the sign-in screen and everything is back instantly.')}</p>
            <button className="link-btn t-foot" onClick={() => { if (window.confirm(t('להתנתק ולהסיר את הנתונים מהטלפון הזה? הם נשארים שמורים בחשבון בענן.', 'Sign out and remove your data from this phone? It stays safe in your cloud account.'))) signOut({ forget: true }); }}>{t('התנתקות והסרה מהטלפון', 'Sign out and remove from this phone')}</button>
          </>
        ) : <button className="btn btn-primary btn-block" onClick={() => signIn().catch(() => toast(t('ההתחברות נכשלה', 'Sign-in failed')))}>{t('התחברות עם Google', 'Sign in with Google')}</button>)
          : <p className="t-foot">{t('הסנכרון לענן עוד לא הוגדר. הנתונים שמורים בטלפון.', 'Cloud sync not configured yet. Data is stored on this phone.')}</p>}
        <button className="row-btn" onClick={() => setSheet('install')}><div className="grow lbl">{t('איך מתקינים על iPhone', 'How to install on iPhone')}</div><Icon.chev /></button>
      </Group>

      <Group title={t('לוח שנה', 'Calendar')}>
        <button className="row-btn" onClick={() => setSheet('cal')}><div className="grow"><div className="lbl">📅 {t('הוספה ללוח השנה', 'Add to calendar')}</div><div className="t-foot">{t('אפל, Google, Outlook ועוד', 'Apple, Google, Outlook and more')}</div></div><Icon.chev /></button>
      </Group>

      <Group title={t('ייצוא נתונים', 'Export data')}>
        <div className="row wrap"><button className="btn btn-secondary grow" onClick={() => setSheet('report')}>📄 {t('דוח (PDF)', 'Report (PDF)')}</button><button className="btn btn-secondary grow" onClick={() => exportCSV(s)}>📊 CSV</button></div>
      </Group>

      <button className="btn btn-danger" onClick={() => { if (confirmReset(t)) { resetAll(); location.reload(); } }}>{t('איפוס כל הנתונים בטלפון', 'Reset all data on this phone')}</button>
      <ErrorReport />
      <Disclaimer />
      <p className="t-foot center">{t('תמונות התרגילים: free-exercise-db (נחלת הכלל). חגים: Hebcal.', 'Exercise images: free-exercise-db (public domain). Holidays: Hebcal.')}</p>

      <Sheet open={sheet === 'install'} onClose={() => setSheet(null)} title={t('התקנה על iPhone', 'Install on iPhone')}><InstallGuide inSettings /></Sheet>
      <DislikesSheet open={sheet === 'dislikes'} onClose={() => setSheet(null)} />
      <FoodSheet open={sheet === 'food'} onClose={() => setSheet(null)} />
      <MealSheetCustom open={sheet === 'meal'} onClose={() => setSheet(null)} />
      <ProfileSheet open={sheet === 'profile'} onClose={() => setSheet(null)} />
      <CalendarSheet open={sheet === 'cal'} onClose={() => setSheet(null)} />
    </div>
  );
}
function confirmReset(t: ReturnType<typeof useT>) {
  // native confirm is the most accessible, unambiguous choice for a destructive action
  return window.confirm(t('למחוק את כל הנתונים מהטלפון? נתונים שסונכרנו לענן יישארו בחשבון.', 'Delete all data from this phone? Data synced to the cloud stays in your account.'));
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><div className="section-title" style={{ marginBottom: 8 }}>{title}</div><div className="card">{children}</div></section>;
}
function Row({ label, hint, children, inline }: { label: string; hint?: string; children: React.ReactNode; inline?: boolean }) {
  return inline
    ? <div className="set-row"><div><div className="lbl">{label}</div>{hint && <div className="hint">{hint}</div>}</div>{children}</div>
    : <div className="set-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}><div><div className="lbl">{label}</div>{hint && <div className="hint">{hint}</div>}</div>{children}</div>;
}

function DislikesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const foods = [...FOODS, ...s.custom.foods].filter((f) => f.id !== 'coffee');
  return (
    <Sheet open={open} onClose={onClose} title={t('מאכלים שאני לא אוכלת', 'Foods I don’t eat', 'מאכלים שאני לא אוכל')}>
      <p className="t-foot">{t('התוכניות ידלגו על ארוחות שיש בהן את המאכלים האלה.', 'Plans will skip meals containing these.')}</p>
      <div className="chips mt2">{foods.map((f) => {
        const on = s.settings.dislikes.includes(f.id);
        return <button key={f.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => update((d) => { d.settings.dislikes = on ? d.settings.dislikes.filter((x) => x !== f.id) : [...d.settings.dislikes, f.id]; })}>{t.he ? f.he : f.en}</button>;
      })}</div>
    </Sheet>
  );
}

function FoodSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const [f, setF] = useState({ name: '', kosher: 'parve' as Kosher, dept: 'other' as Dept, kcal: '', p: '', c: '', fat: '', fib: '', fs: '' });
  const [al, setAl] = useState<Allergen[]>([]);
  const [an, setAn] = useState<Animal[]>([]);
  const ok = f.name.trim() && +f.kcal > 0;
  return (
    <Sheet open={open} onClose={onClose} title={t('מאכל חדש', 'New food')}>
      <div className="stack-s">
        <input className="input" placeholder={t('שם המאכל', 'Food name')} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <Seg value={f.kosher} onChange={(v) => setF({ ...f, kosher: v })} options={[{ v: 'meat', label: t('בשרי', 'Meat') }, { v: 'dairy', label: t('חלבי', 'Dairy') }, { v: 'parve', label: t('פרווה', 'Parve') }]} />
        <select className="input" value={f.dept} onChange={(e) => setF({ ...f, dept: e.target.value as Dept })}>{DEPT_ORDER.map((d) => <option key={d} value={d}>{DEPT_LABEL[d][t.lang]}</option>)}</select>
        <p className="t-foot">{t('ערכים ל-100 גרם (מופיעים על האריזה):', 'Values per 100 g (from the label):')}</p>
        <div className="row wrap">{([['kcal', t('קלוריות', 'kcal')], ['p', t('חלבון', 'Protein')], ['c', t('פחמימה', 'Carbs')], ['fat', t('שומן', 'Fat')], ['fib', t('סיבים', 'Fibre')], ['fs', t('סוכר מוסף', 'Added sugar')]] as const).map(([k, l]) => (
          <label key={k} className="field grow" style={{ minWidth: '30%' }}><span className="label">{l}</span><input className="input num" inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
        ))}</div>
        <div className="field"><span className="label">{t('מה יש בו? (חשוב לסינון אלרגיות ותזונה)', 'What’s in it? (needed for allergy & diet filters)')}</span>
          <div className="chips">{([['meat', t('בשר/עוף', 'Meat')], ['fish', t('דג', 'Fish')], ['egg', t('ביצים', 'Eggs')], ['dairy', t('חלב', 'Dairy')], ['honey', t('דבש', 'Honey')]] as [Animal, string][]).map(([k, l]) => {
            const on = an.includes(k); return <button key={k} className={`chip ${on ? 'on' : ''}`} onClick={() => setAn(on ? an.filter((x) => x !== k) : [...an, k])}>{l}</button>;
          })}</div>
          <div className="chips">{ALLERGENS.map((a) => { const on = al.includes(a.id); return <button key={a.id} className={`chip ${on ? 'on' : ''}`} onClick={() => setAl(on ? al.filter((x) => x !== a.id) : [...al, a.id])}>{(t.he ? a.he : a.en).split(' (')[0]}</button>; })}</div>
          <span className="t-foot">{t('סמני כל אלרגן שמופיע ברכיבים או ב"עלול להכיל" שעל התווית.', 'Mark every allergen in the ingredients or the "may contain" line on the label.', 'סמן כל אלרגן שמופיע ברכיבים או ב"עלול להכיל" שעל התווית.')}</span>
        </div>
        <button className="btn btn-primary btn-block" disabled={!ok} onClick={() => {
          const autoAn: Animal[] = [...an, ...(f.kosher === 'meat' && !an.includes('meat') ? ['meat' as Animal] : []), ...(f.kosher === 'dairy' && !an.includes('dairy') ? ['dairy' as Animal] : [])];
          const autoAl: Allergen[] = [...al, ...(autoAn.includes('dairy') && !al.includes('dairy') ? ['dairy' as Allergen] : []), ...(autoAn.includes('egg') && !al.includes('egg') ? ['egg' as Allergen] : []), ...(autoAn.includes('fish') && !al.includes('fish') ? ['fish' as Allergen] : [])];
          const food: Food = { id: 'u_' + Date.now().toString(36), he: f.name.trim(), en: f.name.trim(), kosher: f.kosher, dept: f.dept, role: 'other', kcal: +f.kcal, p: +f.p || 0, c: +f.c || 0, f: +f.fat || 0, fib: +f.fib || 0, fs: +f.fs || 0, custom: true, tags: { an: autoAn, al: autoAl } };
          update((d) => { d.custom.foods.push(food); }); toast(t('נוסף ✓', 'Added ✓')); onClose(); setF({ ...f, name: '', kcal: '', p: '', c: '', fat: '', fib: '', fs: '' });
        }}>{t('שמירה', 'Save')}</button>
      </div>
    </Sheet>
  );
}

function MealSheetCustom({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const foods = allFoods(s);
  const [name, setName] = useState('');
  const [slot, setSlot] = useState<Slot>('dinner');
  const [items, setItems] = useState<[string, number][]>([]);
  const [pick, setPick] = useState('');
  const ks = new Set(items.map(([id]) => foods[id]?.kosher));
  const mixed = ks.has('meat') && ks.has('dairy');
  return (
    <Sheet open={open} onClose={onClose} title={t('מתכון חדש', 'New recipe')}>
      <div className="stack-s">
        <input className="input" placeholder={t('שם הארוחה', 'Meal name')} value={name} onChange={(e) => setName(e.target.value)} />
        <Seg value={slot} onChange={setSlot} options={[{ v: 'breakfast', label: t('בוקר', 'Breakfast') }, { v: 'dinner', label: t('צהריים/ערב', 'Lunch/dinner') }]} />
        {items.map(([id, g], i) => (
          <div key={id} className="row"><span className="grow">{t.he ? foods[id].he : foods[id].en}</span>
            <input className="input num" style={{ width: 96 }} inputMode="numeric" value={g} onChange={(e) => setItems(items.map((x, k) => (k === i ? [x[0], +e.target.value || 0] : x)))} /><span className="t-foot">{t('גרם', 'g')}</span>
            <button className="icon-btn" onClick={() => setItems(items.filter((_, k) => k !== i))} aria-label="x"><Icon.close /></button></div>
        ))}
        <div className="row">
          <select className="input grow" value={pick} onChange={(e) => setPick(e.target.value)}><option value="">{t('הוספת רכיב…', 'Add ingredient…')}</option>
            {Object.values(foods).filter((f) => f.id !== 'coffee' && foodAllowed(s, f.id)).sort((a, b) => (t.he ? a.he : a.en).localeCompare(t.he ? b.he : b.en)).map((f) => <option key={f.id} value={f.id}>{t.he ? f.he : f.en}</option>)}</select>
          <button className="btn btn-secondary" disabled={!pick} onClick={() => { setItems([...items, [pick, foods[pick].unit?.g ?? 100]]); setPick(''); }}>{t('הוספה', 'Add')}</button>
        </div>
        {mixed && <div className="banner warn"><span className="b-emoji">⚠️</span><span>{t('אי אפשר לשלב בשרי וחלבי באותה ארוחה.', 'Meat and dairy can’t be in the same meal.')}</span></div>}
        <button className="btn btn-primary btn-block" disabled={!name.trim() || !items.length || mixed} onClick={() => {
          update((d) => { d.custom.meals.push({ id: 'um_' + Date.now().toString(36), he: name.trim(), en: name.trim(), slots: slot === 'breakfast' ? ['breakfast'] : ['dinner', 'lunch'], items, custom: true }); });
          toast(t('המתכון נוסף לרשימת הארוחות ✓', 'Recipe added to the meal list ✓')); setName(''); setItems([]); onClose();
        }}>{t('שמירה', 'Save')}</button>
      </div>
    </Sheet>
  );
}

function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const s = useState$();
  const p = s.profile!;
  const [age, setAge] = useState(p.age);
  const [h, setH] = useState(p.heightCm);
  const [goal, setGoal] = useState(p.goalWeight);
  const [date, setDate] = useState(p.goalDate);
  const safe = safeGoalDate({ startWeight: s.weights.length ? s.weights[s.weights.length - 1].kg : p.startWeight, goalWeight: goal }, today());
  return (
    <Sheet open={open} onClose={onClose} title={t('הפרופיל והיעד', 'Profile & goal')}>
      <div className="stack-s">
        <div className="field"><span className="label">{t('גיל', 'Age')}</span><Stepper value={age} onChange={setAge} min={16} max={90} /></div>
        <div className="field"><span className="label">{t('גובה', 'Height')}</span><Stepper value={h} onChange={setH} min={130} max={210} unit={t('ס״מ', 'cm')} /></div>
        <div className="field"><span className="label">{t('משקל יעד', 'Goal weight')}</span><Stepper value={goal} onChange={setGoal} min={35} max={200} step={0.5} unit={t('ק״ג', 'kg')} /></div>
        <div className="field"><span className="label">{t('תאריך יעד', 'Goal date')}</span><input type="date" className="input" value={date} min={addDays(today(), 7)} onChange={(e) => setDate(e.target.value)} /></div>
        {date < safe && <div className="banner warn"><span className="b-emoji">🐢</span><div className="stack-s"><span>{t('התאריך מהיר מהקצב הבטוח (חצי ק״ג בשבוע).', 'That date is faster than the safe pace (0.5 kg/week).')}</span><button className="btn btn-secondary" onClick={() => setDate(safe)}>{t('לבחור בתאריך הבטוח', 'Use the safe date')}</button></div></div>}
        <button className="btn btn-primary btn-block" onClick={() => { update((d) => { Object.assign(d.profile!, { age, heightCm: h, goalWeight: goal, goalDate: date < safe ? safe : date }); }); toast(t('עודכן ✓', 'Updated ✓')); onClose(); }}>{t('שמירה', 'Save')}</button>
      </div>
    </Sheet>
  );
}

/** If something went wrong, the last errors are kept on the phone. One tap copies them to send to the developer. */
function ErrorReport() {
  const t = useT();
  const [n, setN] = useState(() => errorLog().length);
  return (
    <p className="t-foot center" style={{ marginTop: 16 }}>
      {t(`גרסה ${__APP_VERSION__.replace('T', ' ')}`, `Version ${__APP_VERSION__.replace('T', ' ')}`)}
      {n > 0 && <>{' · '}
        <button className="link-btn t-foot" onClick={async () => {
          const text = JSON.stringify({ v: __APP_VERSION__, ua: navigator.userAgent, errors: errorLog() }, null, 1);
          try { await navigator.clipboard.writeText(text); toast(t('הועתק. אפשר להדביק ולשלוח 👍', 'Copied. Paste it in a message 👍')); }
          catch { if (navigator.share) navigator.share({ text }).catch(() => undefined); }
        }}>{t(`העתקת דיווח תקלה (${n})`, `Copy error report (${n})`)}</button>{' · '}
        <button className="link-btn t-foot" onClick={() => { clearErrorLog(); setN(0); }}>{t('ניקוי', 'Clear')}</button></>}
    </p>
  );
}
