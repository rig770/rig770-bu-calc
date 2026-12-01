// Rig 770 BU Calc service worker (build 90cd20161a)
// Pages: network-first so a new build shows on the next open; other files cache-first.
const VER = "90cd20161a";
const CACHE = "bu-calc-" + VER;
const ASSETS = ["./", "./index.html", "./feedback.js", "./offline-link.js", "./mud/", "./mud/index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => fetch(new Request(u, { cache: "reload" })).then((r) => (r.ok ? c.put(u, r) : null)).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  const done = (async () => {
    const keys = await caches.keys();
    const old = keys.filter((k) => k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    return old.length > 0;
  })();
  e.waitUntil(done);
  // upgrading from an older build: reload open pages once activation has finished
  // (not inside waitUntil, or the reload's fetch would wait on activation forever)
  done.then((upgraded) => {
    if (!upgraded) return;
    setTimeout(() => {
      self.clients.matchAll({ type: "window" }).then((wins) => wins.forEach((w) => { try { w.navigate(w.url).catch(() => {}); } catch (err) { /* ignore */ } }));
    }, 50);
  });
});
self.addEventListener("message", (e) => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/version.json") || url.pathname.endsWith("/sw.js")) return; // always network
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html").then((h2) => h2 || caches.match("./"))))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
