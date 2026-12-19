const CACHE = 'mi-refugio-v8';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached || caches.match('./index.html'));
      return cached || network;
    })
  );
});

/* ---------- NOTIFICACIONES EN PWA ---------- */

// El SW recibe el aviso y muestra la notificación real del sistema
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'MOSTRAR_AVISO') {
    const titulo = data.titulo || 'Mi Refugio';
    const cuerpo = data.cuerpo || '';
    const tag = data.tag || 'mi-refugio';
    event.waitUntil(
      self.registration.showNotification(titulo, {
        body: cuerpo,
        icon: './icon-192.png',
        badge: './icon-192.png',
        tag: tag,
        renotify: true,
        vibrate: [200, 80, 200],
        data: { url: './index.html' }
      })
    );
  }
});

// Al pulsar la notificación, abre/enfoca la app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./index.html');
    })
  );
});
