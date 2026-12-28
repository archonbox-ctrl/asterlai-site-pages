/**
 * Service worker Asterlai: офлайн-режим и кэш статики (PWA).
 * Лежит в корне сайта или подпапки GitHub Pages; все пути считаются от
 * scope регистрации, поэтому файл не зависит от префикса публикации.
 *
 * Стратегии:
 *  - навигация: сеть приоритетна, при обрыве — кэш страницы или офлайн-заглушка;
 *  - статика (css/js/img/fonts): cache-first с фоновым обновлением.
 */
const VERSION = 'v1';
const CACHE = 'asterlai-pwa-' + VERSION;
const SCOPE = new URL('./', self.location.href).href;
// Путь scope без хоста: по нему определяем язык офлайн-заглушки и в корне,
// и в подпапке GitHub Pages (/asterlai-site-pages/).
const SCOPE_PATH = new URL(SCOPE).pathname;

// Предкэш офлайн-страниц обоих языков и базовых ассетов интерфейса.
// Пути проверяются verify() в src/main.rs: каждый обязан существовать в dist.
const PRECACHE = [
  'offline/index.html',
  'en/offline/index.html',
  'css/style.css',
  'css/fonts.css',
  'js/main.js',
  'js/motion.js',
  'favicon.svg',
  'manifest.webmanifest',
  'img/icon-192.png',
  'img/mascot-idle.avif',
  'img/mascot-idle.webp',
];

function absolute(path) {
  return new URL(path, SCOPE).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => Promise.all(
      // Отдельные add() с перехватом ошибки: один отсутствующий файл не валит установку.
      PRECACHE.map((path) => cache.add(new Request(absolute(path), { cache: 'reload' })).catch(() => null))
    )).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key.indexOf('asterlai-pwa-') === 0 && key !== CACHE).map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

// Офлайн-фолбэк: для /en/... отдаём английскую страницу, для остальных — русскую.
function offlinePage(pathname) {
  const relative = pathname.indexOf(SCOPE_PATH) === 0 ? pathname.slice(SCOPE_PATH.length) : pathname.replace(/^\//, '');
  const file = relative.indexOf('en/') === 0 ? 'en/offline/index.html' : 'offline/index.html';
  return caches.match(absolute(file));
}

function networkFirst(event) {
  const request = event.request;
  const network = fetch(request).then((response) => {
    // Кэшируем только успешные ответы без редиректа: редиректную навигацию
    // браузер не отдаст повторно как сохранённый документ.
    if (response && response.ok && response.type === 'basic' && !response.redirected) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => null));
    }
    return response;
  }).catch(() => null);

  return network.then((response) => {
    if (response) return response;
    return caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return offlinePage(new URL(request.url).pathname).then((fallback) => {
        if (fallback) return fallback;
        return new Response('<!doctype html><meta charset="utf-8"><title>Offline</title><p>Offline</p>', {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      });
    });
  });
}

function staleWhileRevalidate(event) {
  const request = event.request;
  const update = caches.open(CACHE).then((cache) => fetch(request).then((response) => {
    if (response && response.ok && response.type === 'basic') {
      const copy = response.clone();
      return cache.put(request, copy).then(() => response);
    }
    return response;
  })).catch(() => null);

  // Фоновое обновление не должно теряться после ответа из кэша.
  event.waitUntil(update);

  return caches.match(request, { ignoreSearch: true }).then((cached) => {
    if (cached) return cached;
    return update.then((response) => response || new Response('', { status: 504, statusText: 'Offline' }));
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const target = new URL(request.url);
  // Только свой origin; range-запросы (видео/аудио) не кэшируем.
  if (target.origin !== self.location.origin) return;
  if (request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(event));
    return;
  }
  event.respondWith(staleWhileRevalidate(event));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
