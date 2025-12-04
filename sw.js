const CACHE_NAME = 'exercise-monitor-cache-v1';
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/script.js',
  '/manifest.json',
  '/report.html',
  '/report.js',
  '/icon-192.png',  // Make sure these icons exist or remove these lines
  '/icon-512.png',
];

// Install event - cache all essential files
self.addEventListener('install', event => {
  console.log('[Service Worker] Install');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[Service Worker] Caching app shell');
      return cache.addAll(FILES_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('[Service Worker] Activate');
  event.waitUntil(
    caches.keys().then(keyList => {
      return Promise.all(
        keyList.map(key => {
          if (key !== CACHE_NAME) {
            console.log('[Service Worker] Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event - serve cached content when offline
self.addEventListener('fetch', event => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse; // Return cached file if found
      }
      // Otherwise fetch from network
      return fetch(event.request).then(networkResponse => {
        // Optionally cache new requests dynamically here if needed
        return networkResponse;
      });
    }).catch(() => {
      // Optionally fallback for failed requests (like offline page)
      // return caches.match('/offline.html');
    })
  );
});
