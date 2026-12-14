/* EXPLORE CATANDUANES — service worker (offline support)
   Works only when the site is served over https:// (or http://localhost).
   Bump VERSION whenever you upload new files so visitors get the update. */
const VERSION = 'ec-v3';
const TILES = 'ec-tiles';
const SHELL = ['./', 'index.html', 'style.css', 'script.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
const CDN = /(^|\.)(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|images\.unsplash\.com)$/;
const TILE_HOST = /(^|\.)tile\.openstreetmap\.org$/;
const MAX_TILES = 400;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== TILES).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const cacheable = res => res && (res.ok || res.type === 'opaque');

async function staleWhileRevalidate(req) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(req);
  const network = fetch(req).then(res => { if (cacheable(res)) cache.put(req, res.clone()); return res; }).catch(() => null);
  return cached || (await network) || Response.error();
}

async function tileStrategy(req) {
  const cache = await caches.open(TILES);
  const cached = await cache.match(req);
  if (cached) return cached;
  try {
    const res = await fetch(req);
    if (cacheable(res)) {
      cache.put(req, res.clone());
      cache.keys().then(keys => { if (keys.length > MAX_TILES) keys.slice(0, keys.length - MAX_TILES).forEach(k => cache.delete(k)); });
    }
    return res;
  } catch (err) { return Response.error(); }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('project-osrm.org')) return;                 // live routes are never cached
  if (url.pathname.includes('/api/') || url.pathname.endsWith('photos/manifest.json')) return;   // Java API + photo list: always fresh
  if (TILE_HOST.test(url.hostname)) return e.respondWith(tileStrategy(req));
  if (req.mode === 'navigate' && url.origin === location.origin) {       // page loads: network first, cached page when offline
    return e.respondWith(fetch(req).catch(() => caches.match('index.html')));
  }
  if (url.origin === location.origin || CDN.test(url.hostname)) return e.respondWith(staleWhileRevalidate(req));
});
