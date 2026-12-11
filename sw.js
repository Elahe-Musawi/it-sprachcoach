// Service worker: makes the app work fully offline after the first visit.
// Bump CACHE_VERSION whenever you change files, so phones get the update.
const CACHE_VERSION = 'v10';
const CACHE = `sprachcoach-${CACHE_VERSION}`;

const FILES = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './src/app.js',
  './src/coach.js',
  './src/queue.js',
  './src/srs.js',
  './src/stats.js',
  './src/store.js',
  './src/tts.js',
  './src/quiz.js',
  './src/session.js',
  './src/conversation.js',
  './src/correction.js',
  './src/ai.js',
  './src/aichat.js',
  './src/sync.js',
  './src/cloud.js',
  './src/data/schema.js',
  './src/data/vocab.js',
  './src/data/vocab-fields.js',
  './src/data/vocab-ad.js',
  './src/data/ai-scenarios.js',
  './src/data/sentences.js',
  './src/data/dialogues.js',
  './src/views/render.js',
  './src/views/home.js',
  './src/views/study.js',
  './src/views/flashcards.js',
  './src/views/sentences.js',
  './src/views/quiz.js',
  './src/views/session.js',
  './src/views/conversations.js',
  './src/views/ai.js',
  './src/views/aichat.js',
  './src/views/progress.js',
  './src/views/settings.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache first (fast + offline), then update the cache in the background.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
