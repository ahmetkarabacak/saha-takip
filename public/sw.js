/**
 * Saha Takip - Service Worker
 *
 * Amaç: teknisyen bodrum katta, asansör kuyusunda veya fabrika içinde
 * internetsiz kaldığında uygulamanın açılmaya devam etmesi.
 *
 * Strateji:
 *  - Uygulama kabuğu ve statik dosyalar: cache-first
 *  - Sayfa gezinmeleri: network-first, düşerse cache, o da yoksa /offline
 *  - Supabase API çağrıları: hiç önbelleğe alınmaz (veri tazeliği kritik,
 *    çevrimdışı yazma işi zaten IndexedDB kuyruğunda)
 */

const VERSION = 'v2';
const SHELL_CACHE = 'saha-shell-' + VERSION;
const RUNTIME_CACHE = 'saha-runtime-' + VERSION;

const SHELL_ASSETS = ['/t', '/offline', '/manifest.json', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => undefined))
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
            .filter((key) => key !== SHELL_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Supabase ve diğer dış servisler: doğrudan ağa gitsin
  if (url.origin !== self.location.origin) return;

  // Sunucu aksiyonları ve API yolları önbelleklenmez
  if (url.pathname.startsWith('/api/')) return;

  // Sayfa gezinmeleri
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || (await caches.match('/offline')) || Response.error();
        })
    );
    return;
  }

  // Statik varlıklar: önce cache
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
            return response;
          })
      )
    );
  }
});

// Uygulama açıkken senkronu tetiklemek için mesaj kanalı
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

// PUSH BİLDİRİMİ: telefon kilitliyken de "yeni iş atandı" bildirimi görünsün
self.addEventListener('push', (event) => {
  let payload = { title: 'Saha Takip', body: 'Yeni bir bildiriminiz var.', url: '/t' };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch {
    /* JSON değilse varsayılan metin kullanılır */
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: payload.url,
      data: { url: payload.url },
      vibrate: [120, 60, 120],
    })
  );
});

// Bildirime tıklanınca ilgili iş ekranını aç (zaten açık bir sekme varsa ona odaklan)
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/t';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(targetUrl) && 'focus' in client) return client.focus();
      }
      for (const client of clients) {
        if ('navigate' in client && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
