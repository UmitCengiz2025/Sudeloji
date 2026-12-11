/* Sudeloji Offline Service Worker (PWA + 24 Dil Paketi + K1/Ling6 Ses Onbellegi) */
"use strict";

var CACHE_PREFIX = "sudeloji-offline-";
var STATIC_CACHE = "sudeloji-offline-static-v3";
var MEDIA_CACHE = "sudeloji-offline-media-v3";

var PRECACHE_URLS = [
  "/",
  "/cihaz",
  "/studyo/oyun",
  "/vakalar",
  "/ayarlar",
  "/akademi",
  "/profil",
  "/manifest.webmanifest",
  "/static/css/vitrin_device_sync.css",
  "/static/css/sud_medical_v3.css",
  "/static/css/sud_command_lcd.css",
  "/static/css/sud_mobile_responsive.css",
  "/static/css/sud_card_engrave.css",
  "/static/css/sudeloji_enhanced.css",
  "/static/js/core/sud_edge_guard.js",
  "/static/js/core/sud_edge_shell.js",
  "/static/js/core/sud_command_lcd.js",
  "/static/js/core/sud_i18n_online.js",
  "/static/js/core/sud_pwa_install.js",
  "/static/js/core/dsp_bus.js",
  "/static/js/core/sud_ling6_rgdt_pro.js",
  "/static/js/cartridges/k1_child_studio.js",
  "/static/js/cartridges/k2_clinical.js",
  "/static/i18n/manifest.json"
];

function guvenliOnbellekEkle(cache, url) {
  return fetch(url, { cache: "no-cache" })
    .then(function (resp) {
      if (resp && resp.ok && resp.type !== "opaque") {
        return cache.put(url, resp.clone());
      }
      return null;
    })
    .catch(function () { return null; });
}

function dilPaketleriniOnbellegeAl() {
  return caches.open(MEDIA_CACHE).then(function (mediaCache) {
    return fetch("/static/i18n/manifest.json", { cache: "no-cache" })
      .then(function (resp) {
        if (!resp || !resp.ok) return null;
        return resp.json().then(function (manifest) {
          var langs = Array.isArray(manifest && manifest.languages) ? manifest.languages : [];
          var istekler = langs
            .map(function (l) { return l && l.pack_url ? String(l.pack_url) : ""; })
            .filter(Boolean)
            .map(function (u) { return guvenliOnbellekEkle(mediaCache, u); });
          return Promise.allSettled(istekler);
        });
      })
      .catch(function () { return null; });
  });
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(function (cache) {
        return Promise.allSettled(
          PRECACHE_URLS.map(function (url) { return guvenliOnbellekEkle(cache, url); })
        );
      })
      .then(function () { return dilPaketleriniOnbellegeAl(); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (k) {
            if (k.indexOf(CACHE_PREFIX) === 0 && k !== STATIC_CACHE && k !== MEDIA_CACHE) {
              return caches.delete(k);
            }
            return null;
          })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

function medyaVeyaDilIstegiMi(pathname) {
  if (
    pathname.indexOf("/static/i18n/") === 0 ||
    pathname.indexOf("/static/audio/") === 0 ||
    pathname.indexOf("/media/") === 0 ||
    pathname.indexOf("/api/audio/") === 0 ||
    pathname.indexOf("/api/k1/") === 0
  ) {
    return true;
  }
  return /\.(mp3|wav|ogg|m4a)$/i.test(pathname);
}

function statikVarlikMi(pathname) {
  if (pathname.indexOf("/static/") === 0) return true;
  return /\.(js|css|svg|png|webp|jpg|jpeg|json|webmanifest|woff2?)$/i.test(pathname);
}

function networkFirstHtml(request) {
  return fetch(request)
    .then(function (resp) {
      if (resp && resp.ok) {
        var copy = resp.clone();
        caches.open(STATIC_CACHE).then(function (c) { c.put(request, copy); });
      }
      return resp;
    })
    .catch(function () {
      return caches.match(request).then(function (cached) {
        return cached || caches.match("/");
      });
    });
}

function cacheFirst(request, cacheName, arkaPlanGuncelle) {
  return caches.open(cacheName).then(function (cache) {
    return cache.match(request).then(function (cached) {
      var agIstegi = fetch(request)
        .then(function (resp) {
          if (resp && resp.ok) {
            cache.put(request, resp.clone());
          }
          return resp;
        })
        .catch(function () { return null; });
      if (cached) {
        if (arkaPlanGuncelle) agIstegi.catch(function () {});
        return cached;
      }
      return agIstegi.then(function (resp) {
        return resp || new Response("", { status: 503, statusText: "Offline" });
      });
    });
  });
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (!req || req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var pathname = url.pathname || "/";
  if (medyaVeyaDilIstegiMi(pathname)) {
    event.respondWith(cacheFirst(req, MEDIA_CACHE, false));
    return;
  }

  if (pathname.indexOf("/api/") === 0) {
    return;
  }

  var accept = (req.headers && req.headers.get("accept")) || "";
  if (req.mode === "navigate" || accept.indexOf("text/html") !== -1) {
    event.respondWith(networkFirstHtml(req));
    return;
  }

  if (statikVarlikMi(pathname)) {
    event.respondWith(cacheFirst(req, STATIC_CACHE, true));
  }
});
