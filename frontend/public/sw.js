// SonAI service worker: telefon bildirimleri (Web Push). Uygulama kapalıyken de hatırlatma gösterir.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { body: e.data && e.data.text() } }
  e.waitUntil(self.registration.showNotification(d.title || 'SonAI', {
    body: d.body || '',
    tag: d.tag || 'sonai',
    data: { url: d.url || '/' },
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    lang: 'tr',
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/'
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) {
      if ('focus' in c) { await c.focus(); if ('navigate' in c) { try { await c.navigate(url) } catch { /* farklı köken */ } } return }
    }
    await self.clients.openWindow(url)
  })())
})
