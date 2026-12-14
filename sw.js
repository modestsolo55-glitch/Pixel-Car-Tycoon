/* AutoTycoon – Offline-Speicher (Service Worker)
   Nach dem ersten Besuch mit Internet läuft das Spiel komplett offline. Die Spielseite wird immer zuerst frisch
   aus dem Netz geholt (damit Updates sofort ankommen); ohne Netz kommt die gespeicherte Version.
   Schriften und Three.js (3D-Ansicht) werden beim ersten Laden mitgespeichert. */
const CACHE = 'autotycoon-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const EXTRA = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;600;700&family=Press+Start+2P&display=swap'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    for (const u of EXTRA) { try { const r = await fetch(u, { mode: 'no-cors' }); await c.put(u, r); } catch (err) { /* ohne Netz egal */ } }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const page = req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname));
  if (page) {
    // Netz zuerst (max. 4 s), sonst gespeicherte Seite
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const net = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
        if (net && net.ok) { c.put('./index.html', net.clone()); return net; }
        throw new Error('bad');
      } catch (err) { return (await c.match('./index.html')) || (await c.match('./')) || Response.error(); }
    })());
    return;
  }
  // alles andere (Schriften, 3D-Bibliothek, Symbole): aus dem Speicher, sonst Netz und merken
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(req);
    if (hit) return hit;
    try { const r = await fetch(req); if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }
    catch (err) { return hit || Response.error(); }
  })());
});
