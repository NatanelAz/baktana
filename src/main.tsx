import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import { App } from './App';
import { installGlobalErrorLog } from './ui/ErrorBoundary';

installGlobalErrorLog();

// Updates download quietly and are applied only when the app goes to the background (or on the next launch),
// so the screen never reloads while she is using it.
let pending = false;
const updateSW = registerSW({ immediate: true, onNeedRefresh() { pending = true; if (document.visibilityState === 'hidden') updateSW(true); } });
document.addEventListener('visibilitychange', () => { if (pending && document.visibilityState === 'hidden') updateSW(true); });

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
