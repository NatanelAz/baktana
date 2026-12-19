import { useSyncExternalStore } from 'react';
import type { ISO } from '../logic/dates';

export type Tab = 'today' | 'plan' | 'progress' | 'shop' | 'settings';
export interface Nav { tab: Tab; workout?: { date: ISO; short?: boolean }; planning?: ISO; summary?: ISO }
let nav: Nav = { tab: 'today' };
const ls = new Set<() => void>();
export const go = (patch: Partial<Nav>) => { nav = { ...nav, ...patch }; ls.forEach((l) => l()); window.scrollTo({ top: 0 }); };
export const useNav = () => useSyncExternalStore((l) => { ls.add(l); return () => ls.delete(l); }, () => nav);
