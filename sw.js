// Offline support: cache the app's own files. No data is ever sent anywhere.
// The cache name follows APP_VERSION in js/version.js, so bumping it there updates devices.
importScripts('js/version.js');
const PREFIX = 'mahjong-';
const VERSION = `${PREFIX}${self.APP_VERSION}`;
const FILES = [
  './',
  'index.html',
  'js/version.js',
  'js/theme.js',
  'css/style.css',
  'js/app.js',
  'js/rules.js',
  'js/i18n.js',
  'js/store.js',
  'manifest.webmanifest',
  'assets/icon.svg',
  'assets/icon-180.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/dragon_left.png',
  'assets/dragon_right.png',
];

// Download every file up front so the app works offline straight away.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// Remove older versions of our cache. Only ours: other sites on the same
// github.io address share this storage.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first (so updates arrive when online), falling back to the cache offline.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))),
  );
});
