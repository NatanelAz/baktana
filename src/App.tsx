import { useEffect, useState } from 'react';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { today } from './logic/dates';
import { update, useStore } from './store';
import { cloudEnabled, initCloud, joinSharedList, onUser, onStatus } from './sync';
import { startBriefSync } from './push';
import { useT, ToastHost, Icon, toast } from './ui/kit';
import { go, useNav, type Tab } from './ui/nav';
import { Welcome, Login, InstallGuide, Setup } from './ui/Onboarding';
import { Today } from './ui/Today';
import { PlanScreen } from './ui/PlanScreen';
import { Progress } from './ui/Progress';
import { Shop } from './ui/Shop';
import { Settings } from './ui/Settings';
import { WorkoutPlayer } from './ui/WorkoutPlayer';
import type { User } from 'firebase/auth';

initCloud();
startBriefSync();

function useThemeAndLang() {
  const theme = useStore((s) => s.settings.theme);
  const lang = useStore((s) => s.settings.lang);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'auto' && mq.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111315' : '#FBF8F4');
    };
    apply(); mq.addEventListener('change', apply); return () => mq.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr'; document.title = lang === 'he' ? 'בקטנה' : 'Baktana'; }, [lang]);
}

export function App() {
  const lang = useStore((s) => s.settings.lang);
  return (
    <ErrorBoundary he={lang !== 'en'} onReset={() => go({ tab: 'today', workout: undefined, planning: undefined, summary: undefined })}>
      <AppInner />
    </ErrorBoundary>
  );
}

function AppInner() {
  useThemeAndLang();
  const t = useT();
  const nav = useNav();
  const seen = useStore((s) => s.seen);
  const hasProfile = useStore((s) => !!s.profile);
  const [user, setUser] = useState<User | null | undefined>(cloudEnabled ? undefined : null);
  const [syncing, setSyncing] = useState(false);
  // The phone keeps the app open in the background for days. Whenever it comes back (or every minute while open),
  // check the date; after midnight every screen redraws for the new day.
  const [day, setDay] = useState(today);
  useEffect(() => {
    const check = () => setDay((d) => (d === today() ? d : today()));
    const id = window.setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check); window.addEventListener('focus', check); window.addEventListener('pageshow', check);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); window.removeEventListener('pageshow', check); };
  }, []);
  useEffect(() => (cloudEnabled ? onUser((u) => setUser(u)) : undefined), []);
  useEffect(() => onStatus((st) => setSyncing(st === 'syncing')), []);

  // invite link to a shared shopping list: ?join=<id>
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('join');
    if (!id || !user) return;
    joinSharedList(id).then(() => { update((d) => { d.sharedListId = id; }); toast(t('הצטרפת לרשימת הקניות המשותפת ✓', 'You joined the shared shopping list ✓')); go({ tab: 'shop' }); })
      .catch(() => toast(t('לא הצלחנו להצטרף לרשימה', 'Couldn’t join the list')))
      .finally(() => history.replaceState(null, '', location.pathname));
  }, [user, t]);

  const shell = (children: React.ReactNode, tabs = false) => <><main className={`app ${tabs ? '' : 'no-tabs'}`}>{children}</main><ToastHost /></>;

  if (user === undefined) return shell(<div className="onb" style={{ justifyContent: 'center' }}><p className="center muted">…</p></div>);
  if (!seen.welcome) return shell(<Welcome />);
  if ((cloudEnabled && !user) || (!cloudEnabled && !seen.localOnly && !hasProfile)) return shell(<Login />);
  if (!hasProfile && syncing) return shell(<div className="onb" style={{ justifyContent: 'center' }}><p className="center muted">{t('טוענים את הנתונים שלך…', 'Loading your data…')}</p></div>);
  if (!seen.install) return shell(<InstallGuide onDone={() => update((d) => { d.seen.install = true; })} />);
  if (!hasProfile) return shell(<Setup />);
  if (nav.workout) return shell(<WorkoutPlayer date={nav.workout.date} short={nav.workout.short} />);

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: t('היום', 'Today'), icon: <Icon.today /> },
    { id: 'plan', label: t('תוכנית', 'Plan'), icon: <Icon.plan /> },
    { id: 'progress', label: t('התקדמות', 'Progress'), icon: <Icon.progress /> },
    { id: 'shop', label: t('קניות', 'Shopping'), icon: <Icon.cart /> },
    { id: 'settings', label: t('הגדרות', 'Settings'), icon: <Icon.more /> },
  ];
  return (
    <>
      <main className="app" key={day}>
        <ErrorBoundary he={t.he} key={nav.tab} onReset={() => go({ tab: 'today' })}>
        {nav.tab === 'today' && <Today />}
        {nav.tab === 'plan' && <PlanScreen />}
        {nav.tab === 'progress' && <Progress />}
        {nav.tab === 'shop' && <Shop />}
        {nav.tab === 'settings' && <Settings />}
        </ErrorBoundary>
      </main>
      <div className="tabbar no-print"><nav aria-label={t('ניווט', 'Navigation')}>
        {tabs.map((x) => <button key={x.id} className={nav.tab === x.id ? 'on' : ''} aria-current={nav.tab === x.id ? 'page' : undefined} onClick={() => go({ tab: x.id, planning: undefined })}>{x.icon}<span>{x.label}</span></button>)}
      </nav></div>
      <ToastHost />
    </>
  );
}
