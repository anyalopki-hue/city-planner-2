// Keeps the app ready without a connection. The list is filled in by the build.
const CORE = ["./","./manifest.webmanifest","./icon-192.png","./assets/dist-Cy89JWsZ.js","./assets/dm-serif-text-latin-400-italic-Dx8Clk1R.woff2","./assets/dm-serif-text-latin-400-normal-CpXZzGXl.woff2","./assets/figtree-latin-wght-normal-BotCrtXF.woff2","./assets/index-6w8NsqJQ.css","./assets/index-DWZldDSt.js","./assets/onest-cyrillic-wght-normal-B1unPqxC.woff2","./assets/onest-latin-ext-wght-normal-DWBnN958.woff2","./assets/source-serif-4-cyrillic-opsz-italic-a0ush3zF.woff2","./assets/source-serif-4-cyrillic-opsz-normal-DBpPeJNo.woff2"], NAME = "planner2-1d591c8ac0";
// Some servers send "Vary: Origin", which would hide a stored file from the page that asks for it.
const ANY = { ignoreVary: true };
self.addEventListener("install", (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
// Another app can share this domain, so only caches with this app's own name are ever removed.
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith("planner2-") && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url); if (e.request.method !== "GET" || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  // The page itself comes from the network when there is one, so updates arrive. Named files never change.
  if (e.request.mode === "navigate") { e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(NAME).then((c) => c.put("./", copy))); } return r; }).catch(() => caches.open(NAME).then((c) => c.match("./", ANY)))); return; }
  e.respondWith(caches.open(NAME).then(async (c) => { const hit = await c.match(e.request, ANY); if (hit) return hit; const r = await fetch(e.request); if (r.ok && url.pathname.includes("/assets/")) e.waitUntil(c.put(e.request, r.clone())); return r; }));
});
self.addEventListener("notificationclick", (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window" }).then((l) => (l[0] ? l[0].focus() : self.clients.openWindow("./")))); });
