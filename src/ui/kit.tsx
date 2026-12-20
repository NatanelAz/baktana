import { useEffect, useState, type ReactNode } from 'react';
import { useStore } from '../store';
import { DAY_EN_SHORT, DAY_HE_SHORT } from '../logic/dates';
import type { Kosher } from '../data/foods';

/** Translation helper: t(hebrewFeminine, english, hebrewMasculine?) — Hebrew wording follows the gender in the profile. */
export function useT() {
  const lang = useStore((s) => s.settings.lang);
  const g = useStore((s) => s.profile?.gender ?? 'f');
  const t = (heF: string, en: string, heM?: string) => (lang === 'en' ? en : g === 'm' && heM !== undefined ? heM : heF);
  return Object.assign(t, { lang, g, he: lang === 'he' });
}

// ───────── icons (inline SVG, 24 grid) ─────────
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const Icon = {
  check: () => <svg viewBox="0 0 24 24" {...P} strokeWidth={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  today: () => <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>,
  plan: () => <svg viewBox="0 0 24 24" {...P}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  progress: () => <svg viewBox="0 0 24 24" {...P}><path d="M4 19V5M4 19h16M8 15l3.5-4 3 2.5L20 7" /></svg>,
  cart: () => <svg viewBox="0 0 24 24" {...P}><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20.5 8H6.2" /><circle cx="10" cy="20.5" r="1" /><circle cx="17" cy="20.5" r="1" /></svg>,
  more: () => <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>,
  chev: () => <svg className="chev" width="20" height="20" viewBox="0 0 24 24" {...P}><path d="M9 6l6 6-6 6" /></svg>,
  close: () => <svg width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  back: () => <svg className="chev" width="22" height="22" viewBox="0 0 24 24" {...P} style={{ transform: 'none' }}><path d="M15 6l-6 6 6 6" /></svg>,
  share: () => <svg width="20" height="20" viewBox="0 0 24 24" {...P}><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>,
  plus: () => <svg width="20" height="20" viewBox="0 0 24 24" {...P}><path d="M12 5v14M5 12h14" /></svg>,
  swap: () => <svg width="20" height="20" viewBox="0 0 24 24" {...P}><path d="M7 7h12l-3-3M17 17H5l3 3" /></svg>,
};

export function Check({ on, onClick, big, skip, label }: { on: boolean; onClick: () => void; big?: boolean; skip?: boolean; label: string }) {
  return (
    <button className={`check ${on ? 'on' : ''} ${big ? 'big' : ''} ${skip ? 'skip' : ''}`} onClick={() => { haptic(); onClick(); }} aria-pressed={on} aria-label={label}>
      {skip ? <span style={{ fontSize: 18 }}>–</span> : <Icon.check />}
    </button>
  );
}

export function haptic() { try { navigator.vibrate?.(12); } catch { /* iOS has no vibrate API */ } }

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true">
        <div className="grab" />
        {title && <div className="sheet-head"><div className="t-title3">{title}</div><button className="icon-btn" onClick={onClose} aria-label="close"><Icon.close /></button></div>}
        {children}
      </div>
    </>
  );
}

// ───────── toast ─────────
type ToastMsg = { id: number; text: string; kind?: 'celebrate'; action?: { label: string; run: () => void } };
let push: ((m: Omit<ToastMsg, 'id'>) => void) | null = null;
export const toast = (text: string, opts: Partial<Omit<ToastMsg, 'id' | 'text'>> = {}) => push?.({ text, ...opts });
export function ToastHost() {
  const [m, setM] = useState<ToastMsg | null>(null);
  useEffect(() => { push = (x) => setM({ ...x, id: Date.now() }); return () => { push = null; }; }, []);
  useEffect(() => { if (!m) return; const t = setTimeout(() => setM(null), m.kind === 'celebrate' ? 5200 : 3400); return () => clearTimeout(t); }, [m]);
  if (!m) return null;
  return (
    <div className={`toast ${m.kind ?? ''}`} role="status" aria-live="polite">
      <span>{m.text}</span>
      {m.action && <button onClick={() => { m.action!.run(); setM(null); }}>{m.action.label}</button>}
    </div>
  );
}

export function Ring({ value, size = 112, stroke = 12, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden>
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        <circle className="ring-fill" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))} />
      </svg>
      <div className="ring-label">{children}</div>
    </div>
  );
}

export const Bar = ({ value }: { value: number }) => <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} /></div>;

export function Stepper({ value, onChange, step = 1, min = 0, max = 999, unit, fmt }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; unit?: string; fmt?: (v: number) => string }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, +v.toFixed(2))));
  return (
    <div className="stepper">
      <button onClick={() => set(value - step)} aria-label="minus">−</button>
      <div><span className="val">{fmt ? fmt(value) : value}</span>{unit && <span className="unit">{unit}</span>}</div>
      <button onClick={() => set(value + step)} aria-label="plus">+</button>
    </div>
  );
}
export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) =>
  <button className={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => { haptic(); onChange(!on); }} />;

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return <div className="seg" role="tablist">{options.map((o) => <button key={o.v} role="tab" aria-selected={o.v === value} className={o.v === value ? 'on' : ''} onClick={() => onChange(o.v)}>{o.label}</button>)}</div>;
}

export function DayPicker({ value, onChange, multi = true, max }: { value: number[]; onChange: (v: number[]) => void; multi?: boolean; max?: number }) {
  const { he } = useT();
  const names = he ? DAY_HE_SHORT : DAY_EN_SHORT;
  return (
    <div className="days">
      {names.map((n, i) => {
        const on = value.includes(i);
        return <button key={i} className={on ? 'on' : ''} aria-pressed={on} onClick={() => {
          if (!multi) return onChange([i]);
          let v = on ? value.filter((x) => x !== i) : [...value, i].sort();
          if (max && v.length > max) v = v.slice(v.length - max);
          onChange(v);
        }}>{n}</button>;
      })}
    </div>
  );
}

/** Small calorie label (shown only if "Show calories" is on in Settings). */
export function Kcal({ v, prefix, className = '' }: { v: number; prefix?: string; className?: string }) {
  const show = useStore((s) => s.settings.showKcal);
  const t = useT();
  prefix ??= t('כ-', '~');
  if (!show || !isFinite(v)) return null;
  return <span className={`kcal ${className}`}>{prefix}{Math.round(v / 10) * 10} {t('קק״ל', 'kcal')}</span>;
}

/** "ח׳ 35 · פ׳ 40 · ש׳ 12 גרם" – protein / carbs / fat in grams. */
export function MacroLine({ m }: { m: { p: number; c: number; f: number } }) {
  const show = useStore((s) => s.settings.showKcal);
  const t = useT();
  if (!show) return null;
  const r = (x: number) => Math.round(x);
  return <span className="kcal">{t(`חלבון ${r(m.p)} · פחמ׳ ${r(m.c)} · שומן ${r(m.f)} גרם`, `P ${r(m.p)} · C ${r(m.c)} · F ${r(m.f)} g`)}</span>;
}

/** Five slim bars: protein, carbs, fat vs target; fibre (at least) and free sugar (at most). */
export function NutriBars({ eaten, T, compact, only }: { eaten: { p: number; c: number; f: number; fib: number; fs: number }; T: { p: number; c: number; f: number; fib: number; fs: number }; compact?: boolean; only?: number[] }) {
  const t = useT();
  const rows: [string, number, number, 'target' | 'min' | 'max'][] = [
    [t('חלבון', 'Protein'), eaten.p, T.p, 'target'], [t('פחמימות', 'Carbs'), eaten.c, T.c, 'target'], [t('שומן', 'Fat'), eaten.f, T.f, 'target'],
    [t('סיבים', 'Fibre'), eaten.fib, T.fib, 'min'], [t('סוכר מוסף', 'Added sugar'), eaten.fs, T.fs, 'max'],
  ];
  return (
    <div className="nutri">
      {rows.filter((_, i) => !only || only.includes(i)).map(([label, v, tg, kind]) => {
        const over = kind === 'max' ? v > tg : kind === 'target' ? v > tg * 1.15 : false;
        const met = kind === 'min' && v >= tg;
        return (
          <div key={label} className="nutri-row">
            <span className="nutri-label">{label}</span>
            <div className={`bar thin ${over ? 'warn' : met ? 'ok' : ''}`}><i style={{ width: `${Math.min(100, (v / Math.max(tg, 1)) * 100)}%` }} /></div>
            <span className="nutri-val num">{compact ? t(`${Math.round(v)} ג׳`, `${Math.round(v)} g`) : kind === 'min' ? t(`${Math.round(v)} (יעד ${tg}+)`, `${Math.round(v)} (goal ${tg}+)`) : kind === 'max' ? t(`${Math.round(v)} (עד ${tg})`, `${Math.round(v)} (max ${tg})`) : t(`${Math.round(v)} מתוך ${tg}`, `${Math.round(v)} of ${tg}`)}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Three small macro rings (protein, carbs, fat). The ring spans 0–130% of the target; a soft band marks the
 *  "on target" zone (90–110%). Inside the zone a ✓ appears; above 115% the ring turns peach and shows ↑. */
export function MacroRings({ eaten, T }: { eaten: { p: number; c: number; f: number }; T: { p: number; c: number; f: number } }) {
  const t = useT();
  const items: [string, number, number, string][] = [
    [t('חלבון', 'Protein'), eaten.p, T.p, 'var(--lav-ink)'], [t('פחמימות', 'Carbs'), eaten.c, T.c, 'var(--butter-ink)'], [t('שומן', 'Fat'), eaten.f, T.f, 'var(--sky-ink)'],
  ];
  const size = 76, stroke = 8, r = (size - stroke) / 2, c = 2 * Math.PI * r, MAX = 1.3;
  return (
    <div className="macro-rings">
      {items.map(([label, v, tg, color]) => {
        const ratio = v / Math.max(tg, 1);
        const over = ratio > 1.15, inZone = ratio >= 0.9 && ratio <= 1.1;
        const fill = Math.min(ratio, MAX) / MAX;
        const zoneStart = 0.9 / MAX, zoneLen = 0.2 / MAX;
        return (
          <div key={label} className="macro-ring" aria-label={`${label}: ${Math.round(v)} / ${tg}`}>
            <div style={{ position: 'relative', width: size, height: size }}>
              <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={stroke + 4}
                  strokeDasharray={`${c * zoneLen} ${c}`} strokeDashoffset={-c * zoneStart} />
                <circle className="ring-fill" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={over ? 'var(--peach-ink)' : color} strokeWidth={stroke} strokeLinecap="round"
                  strokeDasharray={c} strokeDashoffset={c * (1 - fill)} />
              </svg>
              <div className="macro-center"><span className="num">{Math.round(v)}</span><span className="macro-unit">{over ? '↑' : inZone ? '✓' : t('ג׳', 'g')}</span></div>
            </div>
            <div className="macro-label">{label}</div>
            <div className="macro-target num">{t(`יעד ${tg}`, `goal ${tg}`)}</div>
          </div>
        );
      })}
    </div>
  );
}

export function ReadMore({ children, label }: { children: ReactNode; label?: string }) {
  const t = useT();
  return <details className="more"><summary>{label ?? t('קרא עוד…', 'Read more…')}</summary>{children}</details>;
}

export function KosherTag({ k }: { k: Kosher }) {
  const t = useT();
  const kosher = useStore((s) => s.settings.kosher !== false);
  if (!kosher) return null;
  const l = { meat: t('בשרי', 'Meat'), dairy: t('חלבי', 'Dairy'), parve: t('פרווה', 'Parve') }[k];
  return <span className={`tag ${k}`}>{l}</span>;
}

export const FACES = ['😣', '🙁', '😐', '🙂', '😄'];
export function Faces({ value, onChange }: { value?: number; onChange: (v: number) => void }) {
  const t = useT();
  const labels = [t('קשה', 'Rough'), t('לא משהו', 'Meh'), t('בסדר', 'Okay'), t('טוב', 'Good'), t('מעולה', 'Great')];
  return <div className="faces">{FACES.map((f, i) => <button key={i} className={value === i + 1 ? 'on' : ''} aria-label={labels[i]} aria-pressed={value === i + 1} onClick={() => { haptic(); onChange(i + 1); }}>{f}</button>)}</div>;
}

export function PageHead({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return <header className="page-head"><div><h1 className="t-large">{title}</h1>{sub && <div className="sub">{sub}</div>}</div>{right}</header>;
}

export const Disclaimer = () => {
  const t = useT();
  return <p className="t-foot center mt2" style={{ padding: '0 8px' }}>{t('בקטנה אינה מחליפה ייעוץ רפואי או דיאטני. לפני שינוי משמעותי בתזונה או בפעילות, כדאי להתייעץ עם רופא/ה.', 'Baktana does not replace medical or dietary advice. Please consult a doctor before any significant change in diet or activity.')}</p>;
};

/** Beep for the rest timer (Web Audio – works on iPhone without vibration). */
let actx: AudioContext | null = null;
export function beep(times = 1) {
  try {
    actx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator(); const g = actx.createGain();
      o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.0001;
      o.connect(g); g.connect(actx.destination);
      const t0 = actx.currentTime + i * 0.28;
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.start(t0); o.stop(t0 + 0.24);
    }
  } catch { /* audio not available */ }
  haptic();
}
export function unlockAudio() { try { actx ??= new AudioContext(); actx.resume(); } catch { /* ignore */ } }
