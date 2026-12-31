// Offline support: built files are cached for good (their names change on every release); plan pages are
// fetched fresh and fall back to the last saved copy. Payments and server calls are never cached.
const CACHE = "myrichskin-v2";
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/offline.html", "/icon-192.png"])).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => {
  if (e.data?.type !== "save") return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(e.data.urls.map(async (u) => {
    const r = await fetch(u); if (r.ok) await c.put(u, r);
  }))).catch(() => {}));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(e.request, { ignoreVary: true }).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
      return r;
    })));
  } else if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok && url.pathname.startsWith("/p/")) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(url.origin + url.pathname, copy))); }
      return r;
    }).catch(async () => (await caches.match(url.origin + url.pathname, { ignoreVary: true })) || caches.match("/offline.html")));
  }
});
