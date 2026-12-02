// FieldForce Pro Service Worker - Offline Tracking & Resilience Engine
const CACHE_NAME = 'fieldforce-pro-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/icon.svg',
  '/manifest.json'
];

// Install: Cache core shells and static layout elements
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Pre-caching Core Shell');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .then(() => {
        return self.skipWaiting();
      })
  );
});

// Activate: Prune outdated caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Clearing Outdated Cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Fetch: Smart Strategy – Network First, falling back to cached shell
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Bypass caching for any Firestore / API / WebSocket / Hot Module Replacement actions
  if (
    url.pathname.startsWith('/api') ||
    req.method !== 'GET' ||
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('firebase') ||
    url.port === '3000' && url.pathname.includes('/vite') || // handle dev socket bypass
    req.url.includes('hmr')
  ) {
    return; // Pass through to browser network directly
  }

  event.respondWith(
    fetch(req)
      .then((networkResponse) => {
        // Clone and save response if it's a valid successful request for our assets
        if (
          networkResponse && 
          networkResponse.status === 200 && 
          (req.destination === 'document' || req.destination === 'style' || req.destination === 'script' || req.destination === 'image')
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(req, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Network failed - probe the cache
        return caches.match(req).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Fallback root for single page navigation
          if (req.mode === 'navigate' || req.destination === 'document') {
            return caches.match('/');
          }
        });
      })
  );
});

// Listen for update skip warnings from client registration triggers
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
