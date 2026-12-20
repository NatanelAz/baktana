/// <reference lib="webworker" />
// Service worker: caches the whole app for offline use and shows the morning push notification.
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: (string | { url: string; revision: string | null })[] };

// A new version waits until the app is in the background (the app sends SKIP_WAITING), so it never reloads mid-use.
self.addEventListener('message', (e) => { if (e.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener('push', (event) => {
  let data = { title: 'בקטנה', body: '' };
  try { data = { ...data, ...(event.data?.json() ?? {}) }; } catch { data.body = event.data?.text() ?? ''; }
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body, icon: 'icon-192.png', badge: 'icon-192.png', lang: 'he', dir: 'rtl', tag: 'morning',
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (all[0]) return (all[0] as WindowClient).focus();
    return self.clients.openWindow(self.registration.scope);
  })());
});
