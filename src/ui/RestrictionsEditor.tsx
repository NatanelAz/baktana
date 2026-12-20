import { update, useStore } from '../store';
import { useT, Seg, Switch } from './kit';
import { ALLERGENS, type Diet, type LifeStage } from '../data/restrictions';

/** Diet, kashrut, allergies and pregnancy/breastfeeding. Used in onboarding and Settings. */
export function RestrictionsEditor({ gender: g }: { gender?: 'f' | 'm' } = {}) {
  const t = useT();
  const st = useStore((s) => s.settings);
  const pg = useStore((s) => s.profile?.gender);
  const gender = g ?? pg;
  const diet = st.diet ?? 'all';
  const allergies = st.allergies ?? [];
  const life = st.lifeStage ?? 'none';
  return (
    <div className="stack">
      <div className="field"><span className="label">{t('סגנון תזונה', 'Diet')}</span>
        <Seg value={diet} onChange={(v: Diet) => update((d) => { d.settings.diet = v; })} options={[
          { v: 'all', label: t('הכל', 'Everything') }, { v: 'pescatarian', label: t('בלי בשר', 'No meat') },
          { v: 'vegetarian', label: t('צמחוני', 'Vegetarian') }, { v: 'vegan', label: t('טבעוני', 'Vegan') }]} />
        <span className="t-foot">{{ all: t('כל המאכלים.', 'All foods.'), pescatarian: t('בלי בשר ועוף. דגים, ביצים וחלב כן.', 'No meat or poultry. Fish, eggs and dairy are fine.'),
          vegetarian: t('בלי בשר, עוף ודגים. ביצים וחלב כן.', 'No meat, poultry or fish. Eggs and dairy are fine.'),
          vegan: t('בלי שום מוצר מן החי: בלי בשר, דגים, ביצים, חלב ודבש.', 'No animal products at all: no meat, fish, eggs, dairy or honey.') }[diet]}</span>
      </div>

      <div className="card set-row" style={{ boxShadow: 'none' }}>
        <div><div className="lbl">{t('שומרים כשרות', 'Keep kosher')}</div><div className="hint">{t('תיוג בשרי/חלבי/פרווה ואזהרת המתנה בין בשרי לחלבי', 'Meat/dairy/parve tags and a wait warning between meat and dairy')}</div></div>
        <Switch on={st.kosher !== false} onChange={(v) => update((d) => { d.settings.kosher = v; })} label="kosher" />
      </div>

      <div className="field"><span className="label">{t('אלרגיות ורגישויות', 'Allergies & intolerances')}</span>
        <div className="chips">{ALLERGENS.map((a) => {
          const on = allergies.includes(a.id);
          return <button key={a.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => update((d) => { const cur = d.settings.allergies ?? []; d.settings.allergies = on ? cur.filter((x) => x !== a.id) : [...cur, a.id]; })}>{on ? '✓ ' : ''}{t.he ? a.he : a.en}</button>;
        })}</div>
        {allergies.length > 0 && (
          <div className="banner rose"><span className="b-emoji">🛡️</span>
            <span>{t('כל ארוחה, חטיף והצעה שמכילים את הרכיבים האלה, או שעלולים להכיל אותם, לא יופיעו. במוצרים קנויים חובה לבדוק בכל פעם את התווית, כולל "עלול להכיל". ארוחה משפחתית ואוכל בחוץ האפליקציה לא מכירה, אז שם הבדיקה עלייך.', 'Every meal, snack and suggestion that contains, or may contain, these will not appear. Always check labels on bought products, including "may contain". The app can’t know family meals or restaurant food, so check those yourself.', 'כל ארוחה, חטיף והצעה שמכילים את הרכיבים האלה, או שעלולים להכיל אותם, לא יופיעו. במוצרים קנויים חובה לבדוק בכל פעם את התווית, כולל "עלול להכיל". ארוחה משפחתית ואוכל בחוץ האפליקציה לא מכירה, אז שם הבדיקה עליך.')}</span>
          </div>
        )}
      </div>

      {gender !== 'm' && (
        <div className="field"><span className="label">{t('היריון והנקה', 'Pregnancy & breastfeeding')}</span>
          <Seg value={life} onChange={(v: LifeStage) => update((d) => { d.settings.lifeStage = v; })} options={[
            { v: 'none', label: t('לא', 'No') }, { v: 'pregnant', label: t('בהיריון', 'Pregnant') }, { v: 'breastfeeding', label: t('מניקה', 'Breastfeeding') }]} />
          {life === 'pregnant' && (
            <>
              <Seg value={String(st.trimester ?? 1) as '1' | '2' | '3'} onChange={(v) => update((d) => { d.settings.trimester = Number(v) as 1 | 2 | 3; })} options={[
                { v: '1', label: t('שליש 1', 'Trimester 1') }, { v: '2', label: t('שליש 2', 'Trimester 2') }, { v: '3', label: t('שליש 3', 'Trimester 3') }]} />
              <div className="banner rose"><span className="b-emoji">🤰</span>
                <span>{t('בהיריון התוכנית לא מכוונת לירידה במשקל, ומוסיפה אנרגיה לפי השליש. היא לא כוללת נקניקים, גבינות רכות ודגים נאים, ומגבילה את הקפה ל-2 כוסות. האימונים מוקלים, בלי שכיבה על הגב או הבטן ובלי ריצה. חובה להתייעץ עם רופא/ה לפני פעילות ולפני כל שינוי בתזונה.', 'In pregnancy the plan does not aim for weight loss and adds energy by trimester. It leaves out deli meats, soft cheeses and raw fish, and limits coffee to 2 cups. Workouts are eased: no lying on the back or belly and no running. Always consult your doctor before exercise and any diet change.')}</span>
              </div>
            </>
          )}
          {life === 'breastfeeding' && (
            <div className="banner info"><span className="b-emoji">🍼</span>
              <span>{t('בהנקה התוכנית מוסיפה כ-330 קק״ל ביום, לא יורדת מ-1,800 קק״ל, ומאטה את הירידה לרבע ק״ג בשבוע לכל היותר, כדי לשמור על החלב. כדאי להתייעץ עם רופא/ה או יועצת הנקה.', 'While breastfeeding the plan adds ~330 kcal/day, never goes below 1,800 kcal, and slows loss to at most 0.25 kg/week to protect milk supply. Consult your doctor or a lactation consultant.')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
