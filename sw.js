const CACHE_NAME = "sudeloji-pwa-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./js/local_api_bridge.js",
  "./js/dsp_bus.js",
  "./js/qr_svg.js",
  "./js/k1_child_studio.js",
  "./js/k2_clinical.js",
  "./js/k3_biometrics.js",
  "./js/k4_acoustic_pwa.js",
  "./js/k5_academic.js",
  "./js/k7_hub_and_cal.js",
  "./js/onboarding_pwa.js",
  "./js/app_pwa.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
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
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
