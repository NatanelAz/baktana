import { useEffect, useMemo, useState } from 'react';
import { update, useState$ } from '../store';
import { useT, PageHead, Seg, Check, Sheet, toast, Icon } from './kit';
import { addDays, today, weekStart, type ISO } from '../logic/dates';
import { aggregate, buyText, byDept, dishesForWeek } from '../logic/shopping';
import { DEPT_LABEL, DEPT_ORDER, type Dept } from '../data/foods';
import { cloudEnabled, createSharedList, getUser, onUser, setSharedItems, toggleSharedItem, watchSharedList, addSharedManual, removeSharedItem, type SharedList } from '../sync';
import type { ShopState } from '../types';

export function Shop() {
  const t = useT();
  const s = useState$();
  const cur = weekStart(today());
  const [ws, setWs] = useState<ISO>(s.weeks[addDays(cur, 7)]?.planned ? addDays(cur, 7) : cur);
  const [view, setView] = useState<'dish' | 'market'>('market');
  const [dishOpen, setDishOpen] = useState<string | null>(null);
  const [user, setUser] = useState(getUser());
  const [shared, setShared] = useState<SharedList | null>(null);
  const [manual, setManual] = useState('');
  useEffect(() => onUser(setUser), []);
  useEffect(() => (s.sharedListId && user ? watchSharedList(s.sharedListId, setShared) : undefined), [s.sharedListId, user]);

  const dishes = useMemo(() => dishesForWeek(s, ws, ws === cur), [s, ws, cur]);
  const lines = useMemo(() => aggregate(dishes), [dishes]);
  const shop: ShopState = s.shop[ws] ?? { have: [], cart: [], extra: [] };
  const missing = lines.filter((l) => !shop.have.includes(l.food.id));
  const setShop = (fn: (x: ShopState) => void) => update((d) => { const x = d.shop[ws] ?? { have: [], cart: [], extra: [] }; fn(x); d.shop[ws] = x; });
  const lang = t.lang;

  // keep the shared list in step with what's missing
  useEffect(() => {
    if (!s.sharedListId || !shared) return;
    const items: Record<string, { text: string; qty: string; dept: string }> = {};
    for (const l of missing) items[l.food.id] = { text: lang === 'he' ? l.food.he : l.food.en, qty: buyText(l, lang), dept: l.food.dept };
    const stale = Object.entries(shared.items).filter(([k, v]) => !v.manual && !items[k]).map(([k]) => k);
    const changed = Object.entries(items).some(([k, v]) => shared.items[k]?.qty !== v.qty) || stale.length;
    if (changed) setSharedItems(s.sharedListId, items, shared.items, stale).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared && Object.keys(shared.items).length, missing.length, ws]);

  const shareText = () => {
    const groups = byDept(missing);
    return [t('רשימת קניות 🛒', 'Shopping list 🛒'), ...groups.map(([d, ls]) => `\n${DEPT_LABEL[d][lang]}:\n${ls.map((l) => `• ${lang === 'he' ? l.food.he : l.food.en} (${buyText(l, lang)})`).join('\n')}`),
      ...shop.extra.filter((e) => !e.done).map((e) => `• ${e.text}`)].join('\n');
  };
  const share = async () => { try { if (navigator.share) await navigator.share({ text: shareText() }); else { await navigator.clipboard.writeText(shareText()); toast(t('הועתק ✓', 'Copied ✓')); } } catch { /* cancelled */ } };
  const invite = async () => {
    try {
      const id = s.sharedListId ?? (await createSharedList());
      update((d) => { d.sharedListId = id; });
      const url = `${location.origin}${import.meta.env.BASE_URL}?join=${id}`;
      const text = t('בואו נקנה יחד! הרשימה המשותפת שלי בבקטנה:', 'Let’s shop together! My shared Baktana list:');
      if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); toast(t('הקישור הועתק ✓', 'Link copied ✓')); }
    } catch { toast(t('צריך חיבור לאינטרנט כדי ליצור רשימה משותפת', 'You need a connection to create a shared list')); }
  };

  const dish = dishes.find((d) => d.mealId === dishOpen);
  const sharedGroups: [string, [string, SharedList['items'][string]][]][] = shared
    ? [...DEPT_ORDER, 'other'].filter((v, i, a) => a.indexOf(v) === i).map((d) => [d, Object.entries(shared.items).filter(([, v]) => v.dept === d).sort((a, b) => a[1].text.localeCompare(b[1].text, lang))] as [string, [string, SharedList['items'][string]][]]).filter(([, l]) => l.length)
    : [];

  return (
    <div className="stack">
      <PageHead title={t('רשימת קניות', 'Shopping list')} right={<button className="icon-btn" onClick={share} aria-label={t('שיתוף', 'Share')}><Icon.share /></button>} />
      <Seg value={ws} onChange={setWs} options={[{ v: cur, label: t('השבוע', 'This week') }, { v: addDays(cur, 7), label: t('השבוע הבא', 'Next week') }]} />
      <Seg value={view} onChange={setView} options={[{ v: 'dish', label: t('לפי מנה', 'By dish') }, { v: 'market', label: t('תצוגת סופר', 'Supermarket') }]} />

      {s.profile?.planType === 'workout' && <div className="banner info"><span className="b-emoji">ℹ️</span><span>{t('הרשימה נבנית מהתפריט. בתוכנית "רק אימונים" אפשר להוסיף פריטים ידנית.', 'The list is built from the menu. With "workouts only" you can add items manually.')}</span></div>}

      {view === 'dish' ? (
        <div className="card">
          <p className="t-foot" style={{ marginBottom: 8 }}>{t('לוחצים על מנה ומסמנים מה כבר יש בבית.', 'Tap a dish and mark what you already have.')}</p>
          {dishes.map((d) => {
            const haveN = d.items.filter((i) => shop.have.includes(i.food.id)).length;
            return (
              <button key={d.mealId} className="row-btn" onClick={() => setDishOpen(d.mealId)}>
                <div className="grow"><div className="t-head">{d.name}{d.count > 1 ? ` ×${d.count}` : ''}</div><div className="t-foot">{t(`${haveN} מתוך ${d.items.length} רכיבים בבית`, `${haveN} of ${d.items.length} ingredients at home`)}</div></div>
                <Icon.chev />
              </button>
            );
          })}
          {!dishes.length && <p className="muted">{t('אין מנות לבשל בתקופה הזו.', 'No dishes to cook in this period.')}</p>}
        </div>
      ) : shared ? (
        <>
          <div className="banner soft"><span className="b-emoji">👥</span><span>{t('רשימה משותפת: מסתנכרנת בזמן אמת', 'Shared list: syncing live')} · {shared.members.length} {t('משתמשים', 'people')}</span></div>
          {sharedGroups.map(([dept, items]) => (
            <section key={dept} className="card">
              <div className="eyebrow" style={{ marginBottom: 4 }}>{DEPT_LABEL[dept as Dept]?.[lang] ?? dept}</div>
              {items.map(([k, v]) => (
                <div key={k} className="meal" style={{ minHeight: 52 }}>
                  <div className="grow" style={{ opacity: v.done ? 0.5 : 1, textDecoration: v.done ? 'line-through' : 'none' }}><div className="t-head">{v.text}</div>{v.qty && <div className="detail">{v.qty}</div>}</div>
                  {v.manual && <button className="icon-btn" onClick={() => removeSharedItem(s.sharedListId!, k)} aria-label={t('מחיקה', 'Delete')}><Icon.close /></button>}
                  <Check on={v.done} onClick={() => toggleSharedItem(s.sharedListId!, k, !v.done)} label={t('בעגלה', 'In cart')} />
                </div>
              ))}
            </section>
          ))}
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { addSharedManual(s.sharedListId!, manual.trim()); setManual(''); } }}>
            <input className="input grow" placeholder={t('להוסיף פריט…', 'Add an item…')} value={manual} onChange={(e) => setManual(e.target.value)} />
            <button className="btn btn-primary" type="submit">{t('הוספה', 'Add')}</button>
          </form>
        </>
      ) : (
        <>
          {byDept(missing).map(([dept, ls]) => (
            <section key={dept} className="card">
              <div className="eyebrow" style={{ marginBottom: 4 }}>{DEPT_LABEL[dept][lang]}</div>
              {ls.map((l) => {
                const inCart = shop.cart.includes(l.food.id);
                return (
                  <div key={l.food.id} className="meal" style={{ minHeight: 52 }}>
                    <div className="grow" style={{ opacity: inCart ? 0.5 : 1, textDecoration: inCart ? 'line-through' : 'none' }}><div className="t-head">{lang === 'he' ? l.food.he : l.food.en}</div><div className="detail">{buyText(l, lang)}</div></div>
                    <Check on={inCart} onClick={() => setShop((x) => { x.cart = inCart ? x.cart.filter((c) => c !== l.food.id) : [...x.cart, l.food.id]; })} label={t('בעגלה', 'In cart')} />
                  </div>
                );
              })}
            </section>
          ))}
          {shop.extra.length > 0 && <section className="card">{shop.extra.map((e) => (
            <div key={e.id} className="meal" style={{ minHeight: 52 }}>
              <div className="grow t-head" style={{ opacity: e.done ? 0.5 : 1 }}>{e.text}</div>
              <button className="icon-btn" onClick={() => setShop((x) => { x.extra = x.extra.filter((y) => y.id !== e.id); })} aria-label={t('מחיקה', 'Delete')}><Icon.close /></button>
              <Check on={e.done} onClick={() => setShop((x) => { const y = x.extra.find((z) => z.id === e.id)!; y.done = !y.done; })} label="✓" />
            </div>
          ))}</section>}
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { setShop((x) => { x.extra.push({ id: Date.now().toString(36), text: manual.trim(), done: false }); }); setManual(''); } }}>
            <input className="input grow" placeholder={t('להוסיף פריט…', 'Add an item…')} value={manual} onChange={(e) => setManual(e.target.value)} />
            <button className="btn btn-primary" type="submit">{t('הוספה', 'Add')}</button>
          </form>
          {!missing.length && !shop.extra.length && <p className="muted center">{t('הכל כבר בבית 🎉', 'Everything’s already at home 🎉')}</p>}
          {shop.cart.length > 0 && <button className="btn btn-ghost" onClick={() => setShop((x) => { x.cart = []; })}>{t('ניקוי העגלה', 'Clear cart')}</button>}
        </>
      )}

      {cloudEnabled && (
        <section className="card">
          <div className="t-head">{t('קונים יחד', 'Shop together')}</div>
          <p className="t-foot mt1">{t('רשימה משותפת שמסתנכרנת בזמן אמת בין שני טלפונים. השותף/ה מתחבר/ת עם Google ורואה רק את רשימת הקניות.', 'A list that syncs live between two phones. Your partner signs in with Google and sees only the shopping list.')}</p>
          {user ? (
            <div className="row wrap mt2">
              <button className="btn btn-tint grow" onClick={invite}>{s.sharedListId ? t('שליחת הזמנה שוב', 'Send invite again') : t('יצירת רשימה משותפת והזמנה', 'Create a shared list & invite')}</button>
              {s.sharedListId && <button className="btn btn-ghost" onClick={() => update((d) => { d.sharedListId = undefined; })}>{t('הפסקת שיתוף', 'Stop sharing')}</button>}
            </div>
          ) : <p className="t-foot mt1">{t('דורש התחברות.', 'Requires sign-in.')}</p>}
        </section>
      )}

      <Sheet open={!!dish} onClose={() => setDishOpen(null)} title={dish?.name}>
        {dish && <div className="stack-s">
          <p className="t-foot">{t('סמני מה כבר יש בבית. זה לא יופיע בתצוגת הסופר.', 'Mark what you already have; it won’t show in the supermarket view.', 'סמן מה כבר יש בבית. זה לא יופיע בתצוגת הסופר.')}</p>
          {dish.items.map((i) => {
            const have = shop.have.includes(i.food.id);
            return (
              <div key={i.food.id} className="meal" style={{ minHeight: 52 }}>
                <div className="grow"><div className="t-head">{lang === 'he' ? i.food.he : i.food.en}</div><div className="detail">{buyText({ food: i.food, grams: i.grams }, lang)}</div></div>
                <button className={`chip ${have ? 'on' : ''}`} onClick={() => setShop((x) => { x.have = have ? x.have.filter((h) => h !== i.food.id) : [...x.have, i.food.id]; })}>{have ? `✓ ${t('יש בבית', 'Have it')}` : t('יש בבית?', 'Have it?')}</button>
              </div>
            );
          })}
        </div>}
      </Sheet>
    </div>
  );
}
