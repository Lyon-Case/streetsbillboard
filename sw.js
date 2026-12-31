/* Streets Billboard — Service Worker (offline app shell + runtime cache) */
const CACHE_NAME = 'streets-billboard-v11';

const APP_SHELL = [
  './',
  './index.html',
  './favicon.ico',
  './home.html',
  './category.html',
  './marketplace.html',
  './how-it-works.html',
  './contact.html',
  './all-categories.html',
  './StreetsAdmin/',
  './StreetsAdmin/index.html',
  './manifest.webmanifest',
  './assets/category.css',
  './assets/category.js',
  './assets/marketplace.css',
  './assets/marketplace.js',
  './assets/pwa.js',
  './assets/admin.css',
  './assets/admin.js',
  './assets/cms-store.js',
  './assets/cms-public.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.png',
  './assets/logo-icon.svg',
  './assets/logo-words.svg',
  './categories/transport-logistics.html',
  './categories/food-restaurants.html',
  './categories/car-dealerships.html',
  './categories/building-hardware.html',
  './categories/entertainment.html',
  './categories/tourism-hospitality.html',
  './categories/medical-pharmacies.html',
  './categories/professional-services.html',
  './categories/home-services.html',
  './categories/retail-shopping.html',
  './categories/education-training.html',
  './categories/health-beauty.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        APP_SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function cacheIfUseful(cache, request, response) {
  if (response && (response.ok || response.type === 'opaque')) {
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    cacheIfUseful(cache, request, response);
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const home = await cache.match('./index.html');
    if (home) return home;
    return new Response('You are offline. Please reconnect to load Streets Billboard.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => cacheIfUseful(cache, request, response))
    .catch(() => null);
  return cached || (await network) || new Response('', { status: 504 });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (request.mode === 'navigate') {
    if (url.origin === self.location.origin) {
      event.respondWith(networkFirst(request));
    }
    return;
  }

  // Never serve stale CMS configuration or seed data from the service worker
  // cache — edits to assets/cms-config.js must take effect on the next load.
  if (url.origin === self.location.origin && /\/assets\/cms-(config|seed)\.(js|json)$/.test(url.pathname)) {
    return;
  }

  // API calls and uploaded media always go straight to the network — never
  // cache live CMS content or user uploads in the app-shell cache.
  if (url.origin === self.location.origin && (url.pathname === '/api' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/'))) {
    return;
  }

  if (url.origin === self.location.origin || request.destination === 'image') {
    event.respondWith(staleWhileRevalidate(request));
  }
});
