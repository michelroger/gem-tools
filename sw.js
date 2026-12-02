/* PWA service worker (simples) */
const CACHE_VERSION = 'v2.9.10';
const CACHE_NAME = 'gem-tools-' + CACHE_VERSION;

// Arquivos que fazem sentido precachear (single-file app).
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './hinario5-curriculum.json',
  './xml/catalog.json',
  './assets/css/app.css',
  './assets/js/app-main.js',
  './assets/js/modules/player-hinario-adapter.js',
  './assets/js/modules/msa-data.js',
  './assets/js/modules/msa-leitura.js',
  './assets/js/modules/firebase-config.js',
  './assets/js/modules/congregacoes-data.js',
  './assets/js/modules/firebase-sync.js',
  './xml/colecoes/hinario5-ccb/do/violino/441_s.musicxml',
  './assets/audio/musikvereinsaal.wav',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_URLS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', function (event) {
  // Só trata GET.
  if (event.request.method !== 'GET') return;

  const req = event.request;
  const url = new URL(req.url);

  // Ignora requisições de vídeo e áudio ou com cabeçalho Range (essencial para seek/busca de mídia)
  if (req.headers.has('range') ||
      url.pathname.endsWith('.mp4') ||
      url.pathname.endsWith('.mp3') ||
      url.pathname.endsWith('.m4a') ||
      url.pathname.endsWith('.aac') ||
      url.pathname.endsWith('.webm') ||
      url.pathname.endsWith('.wav')) {
    return;
  }

  // Não cacheia requisições cross-origin (ex.: soundfonts/CDN).
  if (url.origin !== self.location.origin) return;

  // Catálogo precisa refletir mudanças imediatamente (evita lista de hinos defasada).
  if (url.pathname.endsWith('/xml/catalog.json')) {
    event.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copy);
        });
        return res;
      }).catch(function () {
        return caches.match(req);
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) {
        // Responde do cache; atualiza em background.
        event.waitUntil(
          fetch(req).then(function (res) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(req, copy);
            });
          }).catch(function () {})
        );
        return cached;
      }

      return fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(req, copy);
        });
        return res;
      });
    })
  );
});

