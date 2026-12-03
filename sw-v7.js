/* Lion's Den — service worker v8
 * - Ficheiros versionados (?v=), fontes, imagens e emblemas: cache primeiro e
 *   atualização em segundo plano (abre instantaneamente).
 * - Páginas HTML: rede primeiro (até 2,5 s), cópia em cache como recurso.
 * - Dados JSON: sempre revalidados na rede (ETag/304); a app guarda a sua
 *   própria cópia para mostrar logo ao abrir. */
const CACHE_NAME = "lions-den-pwa-v8";
const STATIC = "lions-den-static-v8";

self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k => k.startsWith("lions-den-") && k !== CACHE_NAME && k !== STATIC)
    .map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const isStatic = url =>
  /\.(woff2?|ttf|otf|png|jpe?g|webp|svg|gif|ico|css|js)$/i.test(url.pathname) && !url.pathname.includes("/data/");

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw-v7.js")) return;
  // páginas e scripts internos do Firebase Auth (login com Google) passam sempre pela rede
  if (url.pathname.startsWith("/__/")) return;

  if (url.pathname.includes("/data/") && url.pathname.endsWith(".json")) {
    event.respondWith(fetch(req, { cache: "no-cache" }));
    return;
  }

  if (isStatic(url)) {
    event.respondWith(caches.open(STATIC).then(async cache => {
      const hit = await cache.match(req);
      const net = fetch(req).then(res => {
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      }).catch(() => hit);
      if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }));
    return;
  }

  // HTML / navegação
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const net = fetch(req, { cache: "no-cache" }).then(res => {
      if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    });
    const timeout = new Promise(r => setTimeout(r, 2500));
    const first = await Promise.race([net.catch(() => null), timeout]);
    if (first) return first;
    const hit = await cache.match(req) || await cache.match("/");
    return hit || net;
  })());
});
