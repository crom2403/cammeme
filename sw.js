const CACHE = 'cammeme-v3';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './film-engine.js', './assets/main-meme.png', './assets/icon-192.png', './assets/icon-512.png'];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('cammeme-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
    event.respondWith(fetch(request).then(async response => {
        if (response.ok) {
            try {
                const cache = await caches.open(CACHE);
                await cache.put(request, response.clone());
            } catch (_) { /* A cache failure must not block a successful response. */ }
        }
        return response;
    }).catch(() => caches.match(request)));
});
