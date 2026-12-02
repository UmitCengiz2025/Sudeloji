/* Sudeloji PWA Service Worker — Network-First Shell Cache (KVKK Yerel) */
const CACHE_NAME = "sudeloji-shell-v77";
const CORE_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/static/img/logo_sudeloji.png?v=logo9",
  "/static/img/sudeloji_koklea.svg?v=logo9",
  "/static/css/vitrin_device_sync.css?v=v56",
  "/static/css/sud_command_lcd.css?v=v69",
  "/static/css/sud_mobile_responsive.css?v=v77"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && (url.pathname.startsWith("/static/") || url.pathname === "/manifest.webmanifest")) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
