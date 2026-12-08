/* Sudeloji Network-Only Service Worker (Önbellek Kapalı / Anında Güncelleme) */
"use strict";

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (!req || req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(fetch(req, { cache: "no-store" }));
  } else {
    event.respondWith(fetch(req));
  }
});
