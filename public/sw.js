/* ready2Run · 准备开润 — PWA service worker
 * - App shell: stale-while-revalidate
 * - Dictionary / cloze data API (GET): stale-while-revalidate with offline fallback
 * - /api/progress: network only (never cached)
 */
const VERSION = 'v77';
const SHELL_CACHE = `ready2run-shell-${VERSION}`;
const DATA_CACHE = `ready2run-data-${VERSION}`;
const AUDIO_CACHE = 'ready2run-audio-v1';

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/js/app.js',
  '/favicon.png',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/assets/logo-mark.png',
  '/assets/logo-wordmark-light.png',
  '/assets/logo-wordmark-dark.png',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/icons/icon-maskable-512.png',
  '/assets/icons/apple-touch-icon.png',
  '/assets/donate/wechat.png',
  '/assets/donate/alipay.png',
  '/sounds/key-sound/Default.wav',
  '/sounds/beep.wav',
  '/sounds/correct.wav',
];

const DATA_API_RE = /^\/api\/(dicts|dicts\/[a-z0-9_-]+|sentences|sentences\/[a-z0-9_-]+|examples|examples\/[a-z0-9_-]+|pos)$/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== DATA_CACHE && key !== AUDIO_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok && response.type === 'basic') {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);
  if (cached) {
    // Update in the background; if offline, keep the cached copy.
    return cached;
  }
  const fresh = await network;
  if (fresh) return fresh;
  if (request.mode === 'navigate') {
    const fallback = await caches.match('/index.html');
    if (fallback) return fallback;
  }
  return new Response(JSON.stringify({ error: 'Offline' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok && response.type === 'basic') {
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    return new Response(JSON.stringify({ error: 'Offline' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/progress')) return; // always live

  if (url.pathname === '/api/tts') {
    event.respondWith(cacheFirst(request, AUDIO_CACHE));
    return;
  }

  if (DATA_API_RE.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, DATA_CACHE));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, '/index.html'));
    return;
  }

  event.respondWith(networkFirst(request, SHELL_CACHE));
});
