import { useState } from 'react';
import { update, useStore } from '../store';
import { cloudEnabled, signIn, knownAccounts, forgetAccount } from '../sync';
import { useT, Seg, Stepper, Switch, toast, Disclaimer, ReadMore } from './kit';
import { addDays, fmtDate, today, weekStart, diffDays } from '../logic/dates';
import { safeGoalDate } from '../logic/plan';
import { FOODS } from '../data/foods';
import type { Gender, PlanType } from '../types';
import { go } from './nav';
import { EventsEditor } from './EventsEditor';
import { RestrictionsEditor } from './RestrictionsEditor';
import { FOOD_TAGS, violation } from '../data/restrictions';

export function Welcome() {
  const t = useT();
  return (
    <div className="onb">
      <div className="stack" style={{ paddingTop: 32 }}>
        <Leaf />
        <h1 className="t-large center">{t('בקטנה', 'Baktana')}</h1>
        <p className="t-title3 center" style={{ fontWeight: 500 }}>{t('דיאטנית ומאמן אישי, בתוך הכיס', 'A dietitian and a personal coach, in your pocket')}</p>
        <div className="stack-s mt2">
          {[
            ['✓', t('האפליקציה מתכננת את הארוחות והאימונים. את רק מסמנת ✓.', 'The app plans meals and workouts. You just tap ✓.', 'האפליקציה מתכננת את הארוחות והאימונים. אתה רק מסמן ✓.')],
            ['🌱', t('בלי לספור קלוריות ובלי להזין משקלים באימון.', 'No calorie counting, no logging weights at the gym.')],
            ['💚', t('קצב בטוח ומבוסס מחקר, צעד קטן בכל שבוע.', 'A safe, evidence-based pace. One small step each week.')],
          ].map(([e, txt]) => (
            <div key={e} className="card row" style={{ gap: 16 }}><span className="t-title3" aria-hidden>{e}</span><span>{txt}</span></div>
          ))}
        </div>
      </div>
      <button className="btn btn-primary btn-lg btn-block" onClick={() => update((d) => { d.seen.welcome = true; })}>{t('בואי נתחיל', 'Let’s start', 'בוא נתחיל')}</button>
    </div>
  );
}

export function Login() {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState(knownAccounts);
  const go = async (hint?: string) => {
    setBusy(true);
    try { await signIn(hint); } catch { toast(t('ההתחברות לא הצליחה. נסי שוב.', 'Sign-in failed. Please try again.', 'ההתחברות לא הצליחה. נסה שוב.')); }
    setBusy(false);
  };
  return (
    <div className="onb">
      <div className="stack" style={{ paddingTop: 48 }}>
        <Leaf />
        <h1 className="t-title center">{t('התחברות חד-פעמית', 'One-time sign-in')}</h1>
        <p className="center muted">{t('מתחברים פעם אחת עם Google ונשארים מחוברים. כך הנתונים שמורים ומסונכרנים, גם אם מחליפים טלפון.', 'Sign in once with Google and stay signed in. Your data stays safe and synced, even if you change phones.')}</p>
      </div>
      <div className="stack">
        {cloudEnabled ? (
          <>
            {accounts.length > 0 && <div className="t-foot">{t('חשבונות בטלפון הזה (הנתונים שמורים ונטענים מיד):', 'Accounts on this phone (data is kept and loads instantly):')}</div>}
            {accounts.map((a) => (
              <div key={a.uid} className="account-row">
                <button className="google-btn account-btn" disabled={busy} onClick={() => go(a.email)}>
                  {a.photo ? <img src={a.photo} alt="" referrerPolicy="no-referrer" className="account-pic" /> : <span className="account-pic account-initial">{(a.name || a.email || '?').slice(0, 1)}</span>}
                  <span className="account-text"><span>{t(`המשך בתור ${a.name || a.email}`, `Continue as ${a.name || a.email}`)}</span><span className="t-foot">{a.email}</span></span>
                </button>
                <button className="link-btn t-foot" onClick={() => { if (window.confirm(t('להסיר את החשבון מהטלפון הזה? הנתונים נשארים שמורים בחשבון בענן.', 'Remove this account from this phone? Its data stays safe in the cloud.'))) { forgetAccount(a.uid); setAccounts(knownAccounts()); } }}>{t('הסרה מהטלפון', 'Remove from phone')}</button>
              </div>
            ))}
            <button className={accounts.length ? 'btn btn-secondary btn-block' : 'google-btn'} disabled={busy} onClick={() => go()}>
              <GoogleG /> {accounts.length ? t('חשבון Google אחר', 'Another Google account') : t('התחברות עם Google', 'Sign in with Google')}
            </button>
          </>
        ) : (
          <>
            <div className="banner warn"><span className="b-emoji">⚙️</span><span>{t('החיבור לענן עוד לא הוגדר. אפשר להמשיך, והנתונים יישמרו בטלפון בלבד עד שהחיבור יוגדר.', 'Cloud sync is not configured yet. You can continue; data stays on this phone until it is.')}</span></div>
            <button className="btn btn-primary btn-lg btn-block" onClick={() => update((d) => { d.seen.localOnly = true; })}>{t('המשך בלי חשבון בינתיים', 'Continue without an account for now')}</button>
          </>
        )}
      </div>
    </div>
  );
}

/** How to add to the iPhone home screen & allow notifications, with drawn illustrations. */
export function InstallGuide({ onDone, inSettings }: { onDone?: () => void; inSettings?: boolean }) {
  const t = useT();
  const standalone = typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone);
  const steps = [
    { art: <PhoneArt v="share" />, title: t('1. לחצי על כפתור השיתוף', '1. Tap the Share button', '1. לחץ על כפתור השיתוף'), text: t('בספארי, הכפתור עם הריבוע והחץ למעלה. בתחתית המסך, או ליד שורת הכתובת.', 'In Safari, the square with an up arrow, at the bottom (or by the address bar).') },
    { art: <PhoneArt v="add" />, title: t('2. "הוספה למסך הבית"', '2. "Add to Home Screen"', '2. "הוספה למסך הבית"'), text: t('גללי מטה בתפריט ובחרי "הוספה למסך הבית", ואז "הוסף".', 'Scroll the menu, pick "Add to Home Screen", then "Add".', 'גלול מטה בתפריט ובחר "הוספה למסך הבית", ואז "הוסף".') },
    { art: <PhoneArt v="home" />, title: t('3. פותחים מהאייקון', '3. Open from the icon'), text: t('מעכשיו פותחים את בקטנה מהאייקון במסך הבית. היא עובדת גם בלי אינטרנט.', 'From now on, open Baktana from its home-screen icon. It works offline too.') },
    { art: <PhoneArt v="notif" />, title: t('4. מאשרים התראה של בוקר', '4. Allow the morning notification'), text: t('בהגדרות שבאפליקציה מפעילים "תדריך בוקר" ולוחצים "אישור". ב-iPhone זה עובד רק כשהאפליקציה פתוחה מהאייקון.', 'In the app’s settings turn on "Morning brief" and tap "Allow". On iPhone this works only when opened from the icon.') },
  ];
  return (
    <div className={inSettings ? 'stack' : 'onb'}>
      <div className="stack">
        {!inSettings && <h1 className="t-title">{t('להתקין על ה-iPhone', 'Install on your iPhone')}</h1>}
        {standalone && <div className="banner soft"><span className="b-emoji">✅</span><span>{t('מעולה! האפליקציה כבר פתוחה ממסך הבית.', 'Great! The app is already running from your home screen.')}</span></div>}
        {steps.map((s) => (
          <div key={s.title} className="card phone-step">
            {s.art}
            <div><div className="t-head">{s.title}</div><p className="t-callout muted mt1">{s.text}</p></div>
          </div>
        ))}
      </div>
      {onDone && <button className="btn btn-primary btn-lg btn-block" onClick={onDone}>{t('הבנתי, ממשיכים', 'Got it, continue')}</button>}
    </div>
  );
}

const FAV_IDS = ['chicken_breast', 'chicken_thigh', 'ground_beef', 'salmon', 'white_fish', 'tuna_can', 'egg', 'cottage', 'white_cheese', 'greek_yogurt', 'tofu', 'lentils', 'chickpeas', 'hummus',
  'rice', 'pasta', 'ptitim', 'potato', 'sweet_potato', 'quinoa', 'bread_whole', 'pita', 'broccoli', 'cauliflower', 'zucchini', 'pepper', 'tomato_sauce', 'avocado', 'strawberries', 'apple', 'banana', 'dark_choc'];

export function Setup() {
  const t = useT();
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState<Gender>('f');
  const [age, setAge] = useState(35);
  const [height, setHeight] = useState(165);
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState('');
  const [goalDate, setGoalDate] = useState(addDays(today(), 7 * 24));
  const [favs, setFavs] = useState<string[]>([]);
  const [planType, setPlanType] = useState<PlanType>('both');
  const holidaysOn = useStore((s) => s.settings.holidaysOn);
  const st = useStore((s) => s.settings);
  const r = { diet: st.diet ?? 'all', allergies: st.allergies ?? [], kosher: st.kosher !== false, lifeStage: st.lifeStage ?? 'none', trimester: st.trimester ?? 1 } as const;
  const w = parseFloat(weight), g = parseFloat(goal);
  const valid = w >= 35 && w <= 250 && g >= 35 && g <= 250;
  const minHealthy = Math.round(18.5 * (height / 100) ** 2);
  const safe = valid ? safeGoalDate({ startWeight: w, goalWeight: g }, today()) : today();
  const tooFast = valid && goalDate < safe;
  const tooLow = valid && g < minHealthy;
  const lt = (x: string) => t(x, x); // numbers are language-neutral

  const finish = () => {
    update((d) => {
      d.profile = { gender, age, heightCm: height, startWeight: w, goalWeight: g, goalDate: tooFast ? safe : goalDate, startDate: weekStart(today()), planType, joined: today() };
      d.settings.favorites = favs.filter((id) => !violation(FOOD_TAGS[id], r));
      if (gender === 'm') d.settings.lifeStage = 'none';
      d.weights = [{ date: today(), kg: w }];
    });
    go({ tab: 'plan', planning: weekStart(today()) });
  };

  const pages = [
    // 0 – about you
    <div className="stack" key="0">
      <h1 className="t-title">{t('קצת עלייך', 'A little about you', 'קצת עליך')}</h1>
      <p className="muted">{t('פחות משתי דקות. הפרטים נשמרים רק אצלך ובחשבון שלך.', 'Under two minutes. Your details stay only on your device and account.')}</p>
      <div className="field"><span className="label">{t('מגדר (משפיע על החישובים ועל הניסוח)', 'Gender (affects calculations and wording)')}</span>
        <Seg value={gender} onChange={setGender} options={[{ v: 'f', label: t('אישה', 'Female') }, { v: 'm', label: t('גבר', 'Male') }]} /></div>
      <div className="field"><span className="label">{t('גיל', 'Age')}</span><Stepper value={age} onChange={setAge} min={16} max={90} /></div>
      <div className="field"><span className="label">{t('גובה', 'Height')}</span><Stepper value={height} onChange={setHeight} min={130} max={210} unit={t('ס״מ', 'cm')} /></div>
    </div>,
    // 1 – weight & goal
    <div className="stack" key="1">
      <h1 className="t-title">{t('המטרה', 'Your goal')}</h1>
      <div className="field"><label htmlFor="w">{t('משקל נוכחי (ק״ג)', 'Current weight (kg)')}</label>
        <input id="w" className="input num" inputMode="decimal" placeholder="75" value={weight} onChange={(e) => setWeight(e.target.value.replace(',', '.'))} /></div>
      <div className="field"><label htmlFor="g">{t('משקל יעד (ק״ג)', 'Goal weight (kg)')}</label>
        <input id="g" className="input num" inputMode="decimal" placeholder="65" value={goal} onChange={(e) => setGoal(e.target.value.replace(',', '.'))} /></div>
      <div className="field"><label htmlFor="gd">{t('תאריך יעד', 'Goal date')}</label>
        <input id="gd" type="date" className="input" value={goalDate} min={addDays(today(), 28)} onChange={(e) => setGoalDate(e.target.value)} /></div>
      {tooLow && <div className="banner rose"><span className="b-emoji">💗</span><span>{t(`המשקל הזה נמוך מהטווח הבריא לגובה שלך. הצעה: ${minHealthy} ק״ג ומעלה. כדאי להתייעץ עם רופא/ה.`, `That is below the healthy range for your height. Suggestion: ${minHealthy} kg or more. Please talk to a doctor.`)}</span></div>}
      {tooFast && !tooLow && (
        <div className="banner warn"><span className="b-emoji">🐢</span>
          <div className="stack-s"><span>{t(`התאריך הזה דורש ירידה מהירה מחצי ק״ג בשבוע. ירידה איטית שומרת על השרירים ועל המשקל לאורך זמן. תאריך בטוח: ${fmtDate(safe, t.lang, { day: 'numeric', month: 'long', year: 'numeric' })}.`, `That date needs more than 0.5 kg/week. Slower loss protects muscle and lasts. Safe date: ${fmtDate(safe, 'en', { day: 'numeric', month: 'long', year: 'numeric' })}.`)}</span>
            <button className="btn btn-secondary" onClick={() => setGoalDate(safe)}>{t('לבחור בתאריך הבטוח', 'Use the safe date')}</button></div>
        </div>
      )}
      {valid && !tooFast && !tooLow && <div className="banner soft"><span className="b-emoji">✓</span><span>{t(`קצב של כ-${((w - g) / Math.max(1, diffDays(goalDate, today()) / 7)).toFixed(2)} ק״ג בשבוע. בטוח ובר-קיימא.`, `About ${((w - g) / Math.max(1, diffDays(goalDate, today()) / 7)).toFixed(2)} kg per week. Safe and sustainable.`)}</span></div>}
    </div>,
    // 2 – special diet, allergies, pregnancy
    <div className="stack" key="r">
      <h1 className="t-title">{t('תזונה מיוחדת ורגישויות', 'Special diet & allergies')}</h1>
      <p className="muted">{t('חשוב מאוד. כל הארוחות, החטיפים ורשימת הקניות יסוננו לפי מה שתסמני כאן. אפשר לשנות בכל זמן בהגדרות.', 'Very important. All meals, snacks and the shopping list are filtered by what you mark here. You can change it anytime in Settings.', 'חשוב מאוד. כל הארוחות, החטיפים ורשימת הקניות יסוננו לפי מה שתסמן כאן. אפשר לשנות בכל זמן בהגדרות.')}</p>
      <RestrictionsEditor gender={gender} />
    </div>,
    // 3 – favourites (optional)
    <div className="stack" key="2">
      <h1 className="t-title">{t('מה את אוהבת לאכול?', 'What do you like to eat?', 'מה אתה אוהב לאכול?')}</h1>
      <p className="muted">{t('לא חובה. נבחר בשבילך ארוחות שמשלבות אותם.', 'Optional. We’ll favour meals that include them.')}</p>
      <div className="chips">{FOODS.filter((f) => FAV_IDS.includes(f.id) && !violation(FOOD_TAGS[f.id], r)).map((f) => {
        const on = favs.includes(f.id);
        return <button key={f.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setFavs(on ? favs.filter((x) => x !== f.id) : [...favs, f.id])}>{t.he ? f.he : f.en}</button>;
      })}</div>
    </div>,
    // 4 – which plan
    <div className="stack" key="3">
      <h1 className="t-title">{t('איזו תוכנית לבנות?', 'Which plan should we build?')}</h1>
      {([['both', '🥗🏃', t('תזונה ואימונים', 'Nutrition & workouts'), t('הכי מומלץ. השילוב שמביא תוצאות ושומר על השרירים.', 'Recommended. The combination that works and protects muscle.')],
        ['food', '🥗', t('רק תזונה', 'Nutrition only'), t('תפריט שבועי, בלי תוכנית אימונים.', 'A weekly menu without a workout plan.')],
        ['workout', '🏃', t('רק אימונים', 'Workouts only'), t('תוכנית אימונים הדרגתית, בלי תפריט.', 'A gradual workout plan without a menu.')]] as const).map(([v, e, title, sub]) => (
        <button key={v} className={`card row-btn ${planType === v ? 'tint-mint' : ''}`} style={{ padding: 16, borderRadius: 22 }} aria-pressed={planType === v} onClick={() => setPlanType(v)}>
          <span className="t-title3" aria-hidden>{e}</span><div className="grow"><div className="t-head">{title}</div><div className="t-foot">{sub}</div></div>
        </button>
      ))}
    </div>,
    // 5 – holidays & vacations
    <div className="stack" key="4">
      <h1 className="t-title">{t('חגים וחופשות', 'Holidays & vacations')}</h1>
      <p className="muted">{t('לא חובה, אבל זה עושה הבדל גדול. דקה עכשיו חוסכת "נפילות" בהמשך.', 'Optional, but it makes a big difference. A minute now saves "slips" later.')}</p>
      <div className="card stack-s">
        <div className="t-head">{t('למה זה חשוב?', 'Why does it matter?')}</div>
        {[
          ['🌤️', t('בכל שלב של 12 שבועות יש שבוע קל: אוכלים ברמת תחזוקה, בלי גירעון. זה נותן לגוף ולראש הפסקה, ועוזר להתמיד לאורך זמן.', 'Each 12-week phase has a light week at maintenance calories, with no deficit. Body and mind get a break, which helps you stick with it.')],
          ['🗓️', t('כשהאפליקציה יודעת מראש על חג או חופשה, היא מזיזה את השבוע הקל בדיוק לשם. אוכלים בחג בלי רגשות אשם, וזה חלק מהתוכנית, לא "חריגה".', 'If the app knows about a holiday or trip in advance, it moves the light week right onto it. You enjoy the holiday guilt-free, as part of the plan, not a "slip".')],
          ['🧳', t('חופשה קצרה (עד 4 ימים) מקבלת כמה ימים קלים, והשבוע הקל נשאר במקומו.', 'A short trip (up to 4 days) gets a few light days, and the light week stays where it is.')],
          ['🏃', t('האימונים ממשיכים להתקדם כרגיל גם בשבוע הקל, ואפשר להחליף ל"בחוץ" או "בית" כשאין חדר כושר.', 'Workouts keep progressing during the light week too. Switch to "outside" or "home" when there’s no gym.')],
        ].map(([e, x]) => <div key={e} className="row" style={{ alignItems: 'flex-start', gap: 12 }}><span aria-hidden>{e}</span><span className="t-callout">{x}</span></div>)}
        <ReadMore label={t('ומה ההשפעה על תאריך היעד?', 'And the effect on the goal date?')}>
          <p>{t('השבוע הקל כבר מחושב בתאריך היעד הבטוח, כך שהוא לא "מאחר" אותך. בלי לסמן מראש, השבוע הקל ייפול בשבוע 7 של כל שלב, והחג עלול לבוא דווקא בשבוע של גירעון. אפשר להוסיף ולשנות חופשות בכל זמן בהגדרות.', 'The light week is already built into the safe goal date, so it doesn’t delay you. If you don’t mark anything, it falls in week 7 of each phase, and a holiday might land in a deficit week instead. You can add or change trips anytime in Settings.')}</p>
        </ReadMore>
      </div>
      <div className="card set-row"><div><div className="lbl">{t('להוסיף חגים אוטומטית', 'Add Jewish holidays automatically')}</div><div className="hint">{t('פסח, סוכות, ראש השנה, שבועות ופורים', 'Passover, Sukkot, Rosh Hashana, Shavuot, Purim')}</div></div>
        <Switch on={holidaysOn} onChange={(v) => update((d) => { d.settings.holidaysOn = v; })} label="holidays" /></div>
      <EventsEditor rangeEnd={tooFast ? safe : goalDate} />
      <Disclaimer />
    </div>,
  ];
  const canNext = step === 1 ? valid && !tooLow : true;
  return (
    <div className="onb">
      <div className="stack">
        <div className="steps-dots" aria-label={lt(`${step + 1}/${pages.length}`)}>{pages.map((_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
        {pages[step]}
      </div>
      <div className="row">
        {step > 0 && <button className="btn btn-secondary btn-lg" onClick={() => setStep(step - 1)}>{t('חזרה', 'Back')}</button>}
        <button className="btn btn-primary btn-lg grow" disabled={!canNext} onClick={() => (step < pages.length - 1 ? setStep(step + 1) : finish())}>
          {step === 3 && !favs.length ? t('דלגי', 'Skip', 'דלג') : step < pages.length - 1 ? t('המשך', 'Continue') : t('בונים את התוכנית', 'Build my plan')}
        </button>
      </div>
    </div>
  );
}

// ───────── illustrations ─────────
function Leaf() {
  return (
    <svg className="onb-art" viewBox="0 0 200 120" style={{ maxWidth: 160 }} aria-hidden>
      <circle cx="100" cy="60" r="52" fill="var(--mint)" />
      <path d="M100 98c0-30 8-52 34-66-4 30-14 52-34 66z" fill="var(--primary)" opacity=".85" />
      <path d="M100 98c0-22-6-40-26-50 3 22 11 40 26 50z" fill="var(--primary)" opacity=".55" />
      <path d="M86 62l10 10 20-22" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function GoogleG() {
  return <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.5 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>;
}
export function PhoneArt({ v }: { v: 'share' | 'add' | 'home' | 'notif' }) {
  return (
    <svg viewBox="0 0 96 160" width="96" height="160" aria-hidden>
      <rect x="4" y="2" width="88" height="156" rx="16" fill="var(--surface-2)" stroke="var(--border)" strokeWidth="2" />
      <rect x="36" y="8" width="24" height="6" rx="3" fill="var(--surface-3)" />
      {v === 'share' && (<>
        <rect x="12" y="24" width="72" height="10" rx="5" fill="var(--surface-3)" />
        {[44, 58, 72].map((y) => <rect key={y} x="12" y={y} width="72" height="8" rx="4" fill="var(--surface-3)" opacity=".7" />)}
        <rect x="4" y="130" width="88" height="28" rx="0" fill="var(--surface)" />
        <circle cx="48" cy="142" r="11" fill="var(--primary)" opacity=".18" />
        <path d="M48 135v10M44 139l4-4 4 4M42 142v5h12v-5" stroke="var(--primary)" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="20" cy="142" r="3" fill="var(--text-3)" /><circle cx="76" cy="142" r="3" fill="var(--text-3)" />
      </>)}
      {v === 'add' && (<>
        <rect x="8" y="56" width="80" height="100" rx="12" fill="var(--surface)" />
        {[66, 86, 106, 126].map((y, i) => (
          <g key={y}><rect x="14" y={y} width="68" height="16" rx="6" fill={i === 2 ? 'var(--primary-soft)' : 'var(--surface-2)'} />
            {i === 2 && <><rect x="66" y={y + 3} width="10" height="10" rx="2" fill="none" stroke="var(--primary)" strokeWidth="1.5" /><path d={`M71 ${y + 5}v6M68 ${y + 8}h6`} stroke="var(--primary)" strokeWidth="1.5" /></>}</g>
        ))}
      </>)}
      {v === 'home' && (<>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={14 + (i % 3) * 24} y={26 + Math.floor(i / 3) * 26} width="18" height="18" rx="5" fill="var(--surface-3)" />)}
        <rect x="62" y="78" width="18" height="18" rx="5" fill="var(--primary)" />
        <path d="M66 87l3 3 7-7" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      </>)}
      {v === 'notif' && (<>
        <rect x="10" y="30" width="76" height="30" rx="9" fill="var(--surface)" />
        <rect x="16" y="36" width="10" height="10" rx="3" fill="var(--primary)" />
        <rect x="30" y="37" width="44" height="5" rx="2.5" fill="var(--text-3)" /><rect x="30" y="46" width="34" height="4" rx="2" fill="var(--surface-3)" />
        <rect x="14" y="88" width="68" height="44" rx="10" fill="var(--surface)" />
        <rect x="20" y="94" width="56" height="5" rx="2.5" fill="var(--surface-3)" />
        <rect x="20" y="112" width="26" height="12" rx="6" fill="var(--surface-2)" /><rect x="50" y="112" width="26" height="12" rx="6" fill="var(--primary)" />
      </>)}
    </svg>
  );
}
