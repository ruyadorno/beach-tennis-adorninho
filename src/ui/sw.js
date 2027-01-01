/*
 * Keeps the whole game on the device, so that the installed app opens with no network. The build
 * fills in the two names below (`vite.config.ts`): the list of files, and a name that changes with them.
 *
 * The page itself is asked of the network first, so that a new version is seen at the next visit.
 * Everything else comes from what is kept: a file never changes under the same version.
 */
const VERSION = '__VERSION__';
const FILES = __FILES__;
const PREFIX = 'beach-tennis-';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(PREFIX + VERSION)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  // Other games live on the same address: only this one's old versions go.
  e.waitUntil(
    caches
      .keys()
      .then((all) => Promise.all(all.filter((k) => k.startsWith(PREFIX) && k !== PREFIX + VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const kept = () => caches.open(PREFIX + VERSION).then((c) => (request.mode === 'navigate' ? c.match('./') : c.match(request, { ignoreSearch: true })));
  if (request.mode === 'navigate') e.respondWith(fetch(request).catch(() => kept().then((r) => r ?? Response.error())));
  else e.respondWith(kept().then((r) => r ?? fetch(request)));
});
