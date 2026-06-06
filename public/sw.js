/**
 * TVA Field Force Portal - Offline Service Worker
 * Implements Stale-While-Revalidate & Network-First strategies for seamless offline capabilities.
 */

const CACHE_NAME = 'tva-field-portal-v1';

// Dynamic assets to cache on install (App Shell)
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/favicon.ico'
];

// Install Event: Cache App Shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Pre-caching static app shell');
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event: Cleanup older caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[Service Worker] Deleting old cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Helper to determine if a request points to our local app assets
function isStaticAsset(url) {
  const localOrigin = self.location.origin;
  const isLocal = url.startsWith(localOrigin);
  const isApi = url.includes('/api/');
  const isSw = url.includes('/sw.js');
  
  // Cache CSS, JS, fonts, SVG/PNG images and document page from our own origin
  return isLocal && !isApi && !isSw;
}

// Fetch Event: Cache Interceptor
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = request.url;

  // Handle client-side routing and HTML files: Network-first falling back to cache
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Clone and cache the navigated page
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone);
          });
          return response;
        })
        .catch(() => {
          // If offline, return the cached index.html
          return caches.match('/') || caches.match('/index.html');
        })
    );
    return;
  }

  // Handle local build assets, images, icons: Stale-While-Revalidate
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        // Fetch a fresh version in the background to update the cache
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
            return networkResponse;
          })
          .catch((err) => {
            console.log('[Service Worker] Failed to update dynamic asset in background:', url, err);
          });

        // Return immediately from cache if we have it, otherwise wait for network fetch
        return cachedResponse || fetchPromise;
      })
    );
    return;
  }

  // For API calls or sync calls, bypass service worker directly to keep network-live
  event.respondWith(
    fetch(request).catch((err) => {
      console.warn('[Service Worker] Network request failed for live/API route:', url, err);
      // Let it fail naturally so client handlers can resolve locally
      throw err;
    })
  );
});
