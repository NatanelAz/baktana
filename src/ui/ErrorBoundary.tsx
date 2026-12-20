// Safety net: an unexpected error never leaves a blank screen. The app recovers by itself, and the error is kept
// on the phone (last 10) so it can be copied from Settings and sent to the developer.
import { Component, type ReactNode } from 'react';

const LOG_KEY = 'baktana:errors';
export interface ErrorEntry { t: string; msg: string; stack?: string; where?: string; v?: string }
export function errorLog(): ErrorEntry[] { try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; } }
export function clearErrorLog() { try { localStorage.removeItem(LOG_KEY); } catch { /* ignore */ } }
export function logError(e: unknown, where?: string) {
  const err = e instanceof Error ? e : new Error(String((e as { message?: string })?.message ?? e));
  const entry: ErrorEntry = { t: new Date().toISOString(), msg: err.message.slice(0, 300), stack: err.stack?.split('\n').slice(0, 6).join('\n'), where, v: __APP_VERSION__ };
  try { localStorage.setItem(LOG_KEY, JSON.stringify([entry, ...errorLog()].slice(0, 10))); } catch { /* ignore */ }
}

export function installGlobalErrorLog() {
  window.addEventListener('error', (ev) => logError(ev.error ?? ev.message, 'window'));
  window.addEventListener('unhandledrejection', (ev) => logError(ev.reason, 'promise'));
}

interface Props { children: ReactNode; he: boolean; onReset?: () => void }
export class ErrorBoundary extends Component<Props, { failed: boolean; tries: number }> {
  state = { failed: false, tries: 0 };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown, info: { componentStack?: string | null }) {
    logError(error, info.componentStack?.split('\n').slice(0, 4).join(' ') ?? 'render');
    // First time: quietly try again (most errors come from a moment of half-loaded data).
    if (this.state.tries < 1) setTimeout(() => this.setState((s) => ({ failed: false, tries: s.tries + 1 })), 50);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    if (this.state.tries < 1) return null;
    const he = this.props.he;
    return (
      <div className="onb" style={{ justifyContent: 'center' }} dir={he ? 'rtl' : 'ltr'}>
        <div className="stack center">
          <div style={{ fontSize: 48 }}>🌿</div>
          <h1 className="t-title">{he ? 'משהו השתבש לרגע' : 'Something went wrong'}</h1>
          <p className="muted">{he ? 'הנתונים שלך שמורים. לחיצה כאן מחזירה למסך הבית.' : 'Your data is safe. Tap to go back to the home screen.'}</p>
          <button className="btn btn-primary btn-lg btn-block" onClick={() => { this.props.onReset?.(); this.setState({ failed: false, tries: 0 }); }}>
            {he ? 'חזרה למסך הבית' : 'Back to home'}
          </button>
          <button className="btn btn-secondary btn-block" onClick={() => location.reload()}>{he ? 'טעינה מחדש' : 'Reload'}</button>
        </div>
      </div>
    );
  }
}
