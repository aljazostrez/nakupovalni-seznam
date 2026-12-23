// Service worker: najprej splet (da so posodobitve takoj vidne), brez povezave iz predpomnilnika.
// Ob spremembi datotek povečaj VERSION. Bralnik besedila (/ocr/, ~5 MB) se shrani šele ob prvi uporabi
// in ima svoj predpomnilnik, da ga nova različica aplikacije ne prenaša znova; ob zamenjavi datotek v /ocr/ povečaj OCR.
const VERSION = 'v3';
const CACHE = 'nakupovalni-seznam-' + VERSION;
const OCR = 'nakupovalni-seznam-ocr-v1';
const SHELL = ['/', '/index.html', '/style.css', '/app.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('nakupovalni-seznam-') && k !== CACHE && k !== OCR).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const ocr = url.pathname.startsWith('/ocr/');
  const net = () => fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(ocr ? OCR : CACHE).then(c => c.put(e.request, copy))); }
    return r;
  });
  e.respondWith(ocr
    ? caches.open(OCR).then(c => c.match(e.request)).then(hit => hit || net())
    : net().catch(() => caches.match(e.request, {ignoreSearch: true}).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('/index.html') : Response.error()))));
});
