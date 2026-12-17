/* Sudeloji / NexTR Hibrit Cloudflare Tunnel & Yerel Python API Bağlantı Yapılandırması */
(function (global) {
  "use strict";

  var LS_API = "nx_odyoloji_api_url";
  var TUNNEL_CANDIDATES = [
    "https://odyoloji-api.nextr.tr",
    "http://127.0.0.1:5055"
  ];

  function normalizeOrigin(raw, allowEphemeral) {
    try {
      var u = new URL(String(raw || "").trim());
      var h = u.hostname.toLowerCase();
      if (u.protocol === "https:" && (h === "nextr.tr" || h.endsWith(".nextr.tr") || (allowEphemeral && h.endsWith(".trycloudflare.com")))) {
        return u.origin;
      }
      if (u.protocol === "http:" && (h === "127.0.0.1" || h === "localhost") && u.port === "5055") {
        return u.origin;
      }
    } catch (_) {}
    return "";
  }

  function readSavedBase() {
    try {
      var sp = new URLSearchParams((global.location && global.location.search) || "");
      if (sp.has("api")) {
        var q = String(sp.get("api") || "").trim();
        if (q === "off" || q === "clear" || q === "0" || q === "local") {
          global.localStorage.removeItem(LS_API);
        } else {
          var cleanQ = normalizeOrigin(q, true);
          if (cleanQ) {
            global.localStorage.setItem(LS_API, cleanQ);
            return cleanQ;
          }
        }
      }
      var storedRaw = global.localStorage.getItem(LS_API);
      var stored = normalizeOrigin(storedRaw, false);
      if (storedRaw && !stored) {
        global.localStorage.removeItem(LS_API);
      }
      if (stored) return stored;
    } catch (_) {}
    return "";
  }

  var initialBase = "";
  try {
    var curHost = String((global.location && global.location.hostname) || "").toLowerCase();
    var curPort = String((global.location && global.location.port) || "");
    if ((curHost === "127.0.0.1" || curHost === "localhost") && curPort === "5055") {
      initialBase = global.location.origin;
    } else {
      initialBase = readSavedBase() || "https://odyoloji-api.nextr.tr";
    }
  } catch (_) {
    initialBase = "https://odyoloji-api.nextr.tr";
  }

  var cfg = Object.assign(
    {
      API_BASE_URL: initialBase,
      TUNNEL_CANDIDATES: TUNNEL_CANDIDATES,
      SITE_DOMAIN: (global.location && global.location.hostname) || "odyoloji.nextr.tr",
      AUTO_DETECT: true,
      HEALTH_PATH: "/api/health",
      TIMEOUT_MS: 2200,
      CONNECTED: false,
      ACTIVE_URL: initialBase,
      LAST_CHECK_UTC: "",
      VERSION: "v2026.12.33"
    },
    global.NEXTR_CONFIG || {}
  );
  cfg.API_BASE_URL = cfg.API_BASE_URL || initialBase;
  cfg.TUNNEL_CANDIDATES = Array.isArray(cfg.TUNNEL_CANDIDATES) && cfg.TUNNEL_CANDIDATES.length
    ? cfg.TUNNEL_CANDIDATES
    : TUNNEL_CANDIDATES;

  global.NEXTR_CONFIG = cfg;
  if (!global.SUDELOJI_API_BASE && cfg.API_BASE_URL) {
    global.SUDELOJI_API_BASE = cfg.API_BASE_URL;
  }

  function probeHealth(baseUrl, timeoutMs) {
    if (typeof global.fetch !== "function" || !baseUrl) return Promise.resolve(false);
    var ctrl = typeof global.AbortController === "function" ? new global.AbortController() : null;
    var tid = ctrl ? global.setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, timeoutMs || 2200) : null;
    return global.fetch(baseUrl.replace(/\/+$/, "") + cfg.HEALTH_PATH, {
      method: "GET",
      mode: "cors",
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (tid) global.clearTimeout(tid);
      return Boolean(r && r.ok);
    }).catch(function () {
      if (tid) global.clearTimeout(tid);
      return false;
    });
  }

  function dispatchStatus(connected, activeUrl) {
    cfg.CONNECTED = Boolean(connected);
    cfg.ACTIVE_URL = activeUrl || cfg.API_BASE_URL || "";
    cfg.LAST_CHECK_UTC = new Date().toISOString();
    try {
      global.dispatchEvent(new CustomEvent("nx-api-durum", {
        detail: {
          connected: cfg.CONNECTED,
          url: cfg.ACTIVE_URL,
          lastCheckUtc: cfg.LAST_CHECK_UTC
        }
      }));
    } catch (_) {}
  }

  function detectActiveTunnel(forceProbe) {
    var list = [];
    var seen = {};
    function add(u) {
      var n = normalizeOrigin(u, false);
      if (n && !seen[n]) {
        seen[n] = true;
        list.push(n);
      }
    }
    try {
      var host = String((global.location && global.location.hostname) || "").toLowerCase();
      var port = String((global.location && global.location.port) || "");
      if ((host === "127.0.0.1" || host === "localhost") && port === "5055") {
        add(global.location.origin);
      }
    } catch (_) {}
    add(readSavedBase());
    add(cfg.API_BASE_URL);
    for (var i = 0; i < cfg.TUNNEL_CANDIDATES.length; i++) {
      // HTTPS sayfadan HTTP localhost karmasik icerik olabilir; yine de sadece yerel acilista veya izinli durumda dene
      add(cfg.TUNNEL_CANDIDATES[i]);
    }

    function tryNext(idx) {
      if (idx >= list.length) {
        dispatchStatus(false, "");
        return Promise.resolve({ connected: false, url: "" });
      }
      var cand = list[idx];
      if (!forceProbe && typeof navigator !== "undefined" && navigator.onLine === false && cand.indexOf("https://") === 0) {
        return tryNext(idx + 1);
      }
      return probeHealth(cand, cfg.TIMEOUT_MS).then(function (ok) {
        if (ok) {
          cfg.API_BASE_URL = cand;
          global.SUDELOJI_API_BASE = cand;
          try {
            if (cand !== (global.location && global.location.origin)) {
              global.localStorage.setItem(LS_API, cand);
            }
            global.sessionStorage.removeItem("nx_odyoloji_api_offline_ts");
          } catch (_) {}
          dispatchStatus(true, cand);
          return { connected: true, url: cand };
        }
        return tryNext(idx + 1);
      });
    }

    return tryNext(0);
  }

  cfg.detectActiveTunnel = detectActiveTunnel;

  // [v135] İzole Odyoloji API (odyoloji-api.nextr.tr <-> 127.0.0.1:5055)
  function _isLocalHost() {
    try {
      var h = String((global.location && global.location.hostname) || "").toLowerCase();
      return h === "127.0.0.1" || h === "localhost" || h === "::1";
    } catch (_) {
      return false;
    }
  }
  function portalApiCandidates() {
    return _isLocalHost()
      ? ["http://127.0.0.1:5055", "https://odyoloji-api.nextr.tr"]
      : ["https://odyoloji-api.nextr.tr", "http://127.0.0.1:5055"];
  }
  cfg.PORTAL_API_CANDIDATES = portalApiCandidates();
  cfg.PORTAL_API_BASE = cfg.PORTAL_API_CANDIDATES[0];
  cfg.API_BASE = cfg.PORTAL_API_BASE;
  cfg.getPortalApiCandidates = portalApiCandidates;
  global.NexTRApiRouter = {
    isLocal: _isLocalHost,
    getCandidates: portalApiCandidates,
    getBase: function () { return cfg.PORTAL_API_BASE || portalApiCandidates()[0]; }
  };

  if (cfg.AUTO_DETECT) {
    global.setTimeout(function () { detectActiveTunnel(false); }, 80);
  }
})(window);
