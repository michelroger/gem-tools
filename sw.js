/* GEM Tools - Service Worker com suporte 100% offline.
 *
 * Caches:
 *  - gem-app-v<versao>  : arquivos do app (HTML, JS, CSS, bibliotecas, fontes, icones, vozes MSA).
 *                         Recriado a cada versao nova.
 *  - gem-content-v1     : partituras (xml), soundfonts, PDFs e audios baixados sob demanda.
 *                         NAO e apagado nas atualizacoes (o aluno nao perde o que ja baixou).
 */
importScripts('./assets/js/version.js?v=2.11.19');
importScripts('./assets/js/precache-list.js?v=2.11.19');

const APP_VERSION = self.GEM_APP_VERSION || '0.0.0';
const APP_CACHE = 'gem-app-v' + APP_VERSION;
const CONTENT_CACHE = 'gem-content-v1';
const PRECACHE_URLS = self.GEM_PRECACHE_URLS || ['./', './index.html'];

/* Prefixos tratados como "conteudo" (cache-first, guardado no cache permanente). */
const CONTENT_PREFIXES = [
  '/xml/',
  '/assets/soundfonts/',
  '/assets/msa_pdf/',
  '/assets/infografias/',
  '/assets/audio/'
];

function scopePath() {
  return new URL(self.registration.scope).pathname; // ex.: /gem-tools/
}

function relPath(url) {
  const base = scopePath();
  const p = url.pathname;
  return p.indexOf(base) === 0 ? '/' + p.slice(base.length) : p;
}

function isContentRequest(url) {
  const rp = relPath(url);
  return CONTENT_PREFIXES.some(function (prefix) { return rp.indexOf(prefix) === 0; });
}

function stripSearch(request) {
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  return url.toString();
}

/* Busca em todos os caches ignorando ?v=... */
function matchAny(request) {
  return caches.match(request, { ignoreSearch: true, ignoreVary: true });
}

function putInCache(cacheName, request, response) {
  if (!response || !response.ok || response.status === 206 || response.type === 'opaque') return Promise.resolve();
  const copy = response.clone();
  return caches.open(cacheName).then(function (cache) {
    return cache.put(stripSearch(request), copy);
  }).catch(function () { });
}

/* ---------------- INSTALL: guarda o nucleo do app ---------------- */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(APP_CACHE).then(function (cache) {
      /* Baixa um a um: se algum falhar, os demais continuam. */
      return Promise.all(PRECACHE_URLS.map(function (u) {
        return fetch(new Request(u, { cache: 'reload' })).then(function (res) {
          if (res && res.ok) return cache.put(stripSearch(new Request(u)), res);
        }).catch(function () { });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

/* ---------------- ACTIVATE: limpa versoes antigas do app ---------------- */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key === APP_CACHE || key === CONTENT_CACHE) return null;
        if (key.indexOf('gem-app-v') === 0 || key.indexOf('gem-tools-') === 0) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

/* ---------------- MENSAGENS ---------------- */
self.addEventListener('message', function (event) {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  /* Baixa uma lista de URLs para o cache permanente, informando o progresso. */
  if (data.type === 'CACHE_URLS' && Array.isArray(data.urls)) {
    const port = event.ports && event.ports[0];
    const urls = data.urls.slice();
    const total = urls.length;
    let done = 0;
    let failed = 0;
    let cursor = 0;
    const CONCURRENCY = 6;

    function report(final) {
      if (port) port.postMessage({ type: final ? 'done' : 'progress', done: done, failed: failed, total: total });
    }

    function next() {
      if (cursor >= urls.length) return Promise.resolve();
      const u = urls[cursor++];
      const req = new Request(u);
      return matchAny(req).then(function (hit) {
        if (hit) return null;
        return fetch(req).then(function (res) {
          if (!res || !res.ok) throw new Error('HTTP ' + (res && res.status));
          return putInCache(CONTENT_CACHE, req, res);
        });
      }).catch(function () {
        failed++;
      }).then(function () {
        done++;
        if (done % 5 === 0 || done === total) report(false);
        return next();
      });
    }

    const workers = [];
    for (let i = 0; i < CONCURRENCY; i++) workers.push(next());
    event.waitUntil(Promise.all(workers).then(function () { report(true); }));
    return;
  }

  /* Informa quais URLs ja estao guardadas. */
  if (data.type === 'CHECK_CACHED' && Array.isArray(data.urls)) {
    const port2 = event.ports && event.ports[0];
    event.waitUntil(Promise.all(data.urls.map(function (u) {
      return matchAny(new Request(u)).then(function (r) { return !!r; });
    })).then(function (flags) {
      const count = flags.filter(Boolean).length;
      if (port2) port2.postMessage({ type: 'checked', cached: count, total: data.urls.length });
    }));
  }
});

/* ---------------- Respostas parciais (Range) a partir do cache ---------------- */
function rangeResponseFromCache(request, cached) {
  const range = request.headers.get('range');
  return cached.arrayBuffer().then(function (buf) {
    const m = /bytes=(\d*)-(\d*)/.exec(range || '');
    const size = buf.byteLength;
    let start = m && m[1] ? parseInt(m[1], 10) : 0;
    let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
    if (!isFinite(start) || start >= size) start = 0;
    if (!isFinite(end) || end >= size) end = size - 1;
    const slice = buf.slice(start, end + 1);
    return new Response(slice, {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': cached.headers.get('Content-Type') || 'application/octet-stream',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Length': String(slice.byteLength),
        'Accept-Ranges': 'bytes'
      }
    });
  });
}

/* ---------------- FETCH ---------------- */
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  /* Recursos externos (Dropbox, Google Drive, NotebookLM, Firebase): sempre rede. */
  if (url.origin !== self.location.origin) return;

  /* Navegacao (abrir o app): rede com fallback para o index.html guardado. */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        putInCache(APP_CACHE, new Request('./index.html'), res.clone());
        return res;
      }).catch(function () {
        return matchAny(new Request('./index.html')).then(function (hit) {
          return hit || matchAny(new Request('./'));
        });
      })
    );
    return;
  }

  /* Catalogos: rede primeiro (lista sempre atual), cache quando offline. */
  const rp = relPath(url);
  if (rp === '/xml/catalog.json' || rp === '/hinario5-curriculum.json' || rp === '/xml/colecoes/msa/catalogo-msa.json') {
    event.respondWith(
      fetch(req).then(function (res) {
        putInCache(APP_CACHE, req, res.clone());
        return res;
      }).catch(function () {
        return matchAny(req);
      })
    );
    return;
  }

  /* Pedidos com Range (audio/video): serve do cache se existir, senao rede. */
  if (req.headers.has('range')) {
    event.respondWith(
      matchAny(req).then(function (cached) {
        if (cached) return rangeResponseFromCache(req, cached);
        return fetch(req);
      })
    );
    return;
  }

  /* Conteudo (partituras, soundfonts, PDFs, audios): cache primeiro, guarda para sempre. */
  if (isContentRequest(url)) {
    event.respondWith(
      matchAny(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          putInCache(CONTENT_CACHE, req, res.clone());
          return res;
        });
      })
    );
    return;
  }

  /* Arquivos do app: cache primeiro e atualiza em segundo plano. */
  event.respondWith(
    matchAny(req).then(function (cached) {
      const network = fetch(req).then(function (res) {
        putInCache(APP_CACHE, req, res.clone());
        return res;
      });
      if (cached) {
        event.waitUntil(network.catch(function () { }));
        return cached;
      }
      return network;
    })
  );
});
