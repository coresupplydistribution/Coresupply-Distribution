// Opens pages from a copy saved in the browser, then checks the server in the background.
// This keeps clicks fast and the site readable when the connection drops.
const CACHE = "site-1";
const PAGES = ["/", "/products", "/about", "/contact", "/privacy", "/terms", "/order", "/review"];
const SHARED = ["/css/style.css", "/js/main.js", "/js/theme.js"];
const FILES = ["/fonts/marcellus-400.woff2", "/fonts/figtree-400.woff2", "/fonts/figtree-600.woff2",
  "/img/logo-light.webp", "/img/logo-dark.webp", "/img/logo-ink.webp"];

// Fetches a fresh copy. Returns true when it differs from the saved one.
async function refresh(cache, path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (res.status === 404) return cache.delete(path);
  if (!res.ok || res.redirected) return false;
  const old = await cache.match(path);
  const [now, before] = await Promise.all([res.clone().text(), old ? old.text() : null]);
  if (now === before) return false;
  await cache.put(path, res);
  return before !== null;
}

async function saveProducts(cache) {
  const list = await cache.match("/products");
  if (!list) return;
  const paths = new Set((await list.text()).match(/\/products\/[\w%-]+/g) || []);
  await Promise.allSettled([...paths].map((p) => refresh(cache, p)));
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled([...PAGES, ...SHARED, ...FILES].map((p) => refresh(cache, p)));
    await saveProducts(cache);
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const path = url.pathname;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(path);
      if (!saved) {
        const res = await fetch(request);
        if (res.ok && !res.redirected && res.type === "basic") event.waitUntil(cache.put(path, res.clone()));
        return res;
      }
      event.waitUntil((async () => {
        const results = await Promise.allSettled([path, ...SHARED].map((p) => refresh(cache, p)));
        if (results.some((r) => r.value)) {
          const client = await self.clients.get(event.resultingClientId);
          if (client) client.postMessage("updated");
        }
      })());
      return saved;
    })());
  } else if (SHARED.includes(path) || FILES.includes(path)) {
    event.respondWith(caches.match(path).then((saved) => saved || fetch(request)));
  }
});
