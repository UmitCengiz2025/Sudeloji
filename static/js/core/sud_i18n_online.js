(function (global) {
  "use strict";

  if (global.__sudI18nOnlineV90) return;
  global.__sudI18nOnlineV90 = true;

  const LANG_KEY = "sudeloji_lang";
  const CACHE_KEY = "sudeloji_tr_cache_v1";
  const PACK_CACHE_NAME = "sudeloji-i18n-packs-v2";
  const MANIFEST_VER_KEY = "sudeloji_i18n_manifest_ver_v2";
  const ACTIVE_SNAPSHOT_KEY = "sudeloji_active_pack_strings_v2";
  const READY_VER_PREFIX = "sudeloji_pack_ready_v2_";
  const blobUrlCache = new Map();

  const LOCALE_BCP47 = {
    tr: "tr-TR", en: "en-US", de: "de-DE", fr: "fr-FR", es: "es-ES",
    ar: "ar-SA", ru: "ru-RU", "zh-CN": "zh-CN", ja: "ja-JP", ko: "ko-KR",
    it: "it-IT", pt: "pt-BR", nl: "nl-NL", pl: "pl-PL", az: "az-AZ",
    fa: "fa-IR", uk: "uk-UA", el: "el-GR", sv: "sv-SE", hi: "hi-IN",
    id: "id-ID", vi: "vi-VN", ro: "ro-RO", bg: "bg-BG",
  };

  function getBcp47(code) {
    const meta = resolveLangMeta(code || currentLang || "tr");
    return LOCALE_BCP47[meta.code] || (meta.code.includes("-") ? meta.code : `${meta.code}-${meta.code.toUpperCase()}`);
  }

  function pickBestVoice(bcp47) {
    if (!("speechSynthesis" in global) || typeof global.speechSynthesis.getVoices !== "function") return null;
    const voices = global.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const norm = String(bcp47 || "tr-TR").toLowerCase();
    const base = norm.split("-")[0];
    return (
      voices.find((v) => String(v.lang || "").toLowerCase() === norm && !v.localService) ||
      voices.find((v) => String(v.lang || "").toLowerCase() === norm) ||
      voices.find((v) => String(v.lang || "").toLowerCase().startsWith(base + "-") && !v.localService) ||
      voices.find((v) => String(v.lang || "").toLowerCase().startsWith(base)) ||
      null
    );
  }

  async function translateText(text, targetLang) {
    const clean = String(text || "").trim();
    const meta = resolveLangMeta(targetLang || currentLang || "tr");
    const lang = meta.code;
    if (!clean || lang === "tr") return clean;

    let cached = lookupTranslation(lang, clean);
    if (cached) return cached;
    try {
      const pk = await loadLanguagePack(lang);
      cached = (pk.strings && pk.strings[clean]) || lookupTranslation(lang, clean);
      if (cached) return cached;
    } catch {}

    if (Date.now() >= batchCooldownUntil) {
      try {
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const tid = ctrl ? global.setTimeout(() => ctrl.abort(), 3500) : 0;
        const r = await fetch("/api/translate/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target_lang: lang, source_lang: "tr", texts: [clean] }),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (tid) global.clearTimeout(tid);
        if (r.ok) {
          const d = await r.json().catch(() => null);
          const tr = d && d.translations && d.translations[clean];
          if (tr && tr !== clean) {
            localCache[`${lang}::${clean}`] = tr;
            saveLocalCache();
            return tr;
          }
        }
      } catch {}
    }

    if (isOnlineState) {
      try {
        const gUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=tr&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(clean.slice(0, 750))}`;
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const tid = ctrl ? global.setTimeout(() => ctrl.abort(), 4000) : 0;
        const gr = await fetch(gUrl, { signal: ctrl ? ctrl.signal : undefined });
        if (tid) global.clearTimeout(tid);
        if (gr.ok) {
          const gd = await gr.json();
          const tr = Array.isArray(gd && gd[0]) ? gd[0].map((seg) => (Array.isArray(seg) ? seg[0] || "" : "")).join("").trim() : "";
          if (tr && tr !== clean) {
            localCache[`${lang}::${clean}`] = tr;
            saveLocalCache();
            try {
              const pk = await loadLanguagePack(lang);
              pk.strings = pk.strings || {};
              pk.strings[clean] = tr;
              savePackToCacheStorage(lang, pk);
            } catch {}
            return tr;
          }
        }
      } catch {}
    }
    return clean;
  }

  const FLAG_SVG_MAP = {
    "tr": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#E30A17"/><circle cx="14.2" cy="12" r="5.6" fill="#fff"/><circle cx="15.7" cy="12" r="4.5" fill="#E30A17"/><polygon points="21.2,9.2 22.0,11.3 24.2,11.3 22.4,12.6 23.1,14.8 21.2,13.5 19.3,14.8 20.0,12.6 18.2,11.3 20.4,11.3" fill="#fff"/></svg>',
    "en": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#012169"/><path d="M0,0 36,24 M36,0 0,24" stroke="#fff" stroke-width="4.8"/><path d="M0,0 36,24 M36,0 0,24" stroke="#C8102E" stroke-width="2.4"/><path d="M18,0 V24 M0,12 H36" stroke="#fff" stroke-width="7.2"/><path d="M18,0 V24 M0,12 H36" stroke="#C8102E" stroke-width="4.2"/></svg>',
    "de": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="8" fill="#111"/><rect y="8" width="36" height="8" fill="#DD0000"/><rect y="16" width="36" height="8" fill="#FFCE00"/></svg>',
    "fr": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="12" height="24" fill="#002395"/><rect x="12" width="12" height="24" fill="#fff"/><rect x="24" width="12" height="24" fill="#ED2939"/></svg>',
    "es": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#AA151B"/><rect y="6" width="36" height="12" fill="#F1BF00"/><rect x="9" y="8.5" width="4" height="7" rx="1" fill="#AA151B"/></svg>',
    "ar": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#006C35"/><path d="M8,9 H28 M11,12 H25 M10,16.5 H26 M24,15 L27,16.5 L24,18" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>',
    "ru": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="8" fill="#fff"/><rect y="8" width="36" height="8" fill="#0039A6"/><rect y="16" width="36" height="8" fill="#D52B1E"/></svg>',
    "zh-CN": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#DE2910"/><polygon points="7.5,3.5 8.6,6.8 12,6.8 9.2,8.8 10.3,12 7.5,10 4.7,12 5.8,8.8 3,6.8 6.4,6.8" fill="#FFDE00"/><circle cx="14" cy="4.2" r="1.1" fill="#FFDE00"/><circle cx="16.2" cy="6.6" r="1.1" fill="#FFDE00"/><circle cx="16.2" cy="9.8" r="1.1" fill="#FFDE00"/><circle cx="14" cy="12.2" r="1.1" fill="#FFDE00"/></svg>',
    "ja": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#fff"/><circle cx="18" cy="12" r="6.5" fill="#BC002D"/></svg>',
    "ko": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#fff"/><path d="M18,6 A6,6 0 0,1 18,18 A3,3 0 0,1 18,12 A3,3 0 0,0 18,6 Z" fill="#CD2E3A"/><path d="M18,18 A6,6 0 0,1 18,6 A3,3 0 0,1 18,12 A3,3 0 0,0 18,18 Z" fill="#0047A0"/><path d="M5,6 L9,4 M6,8 L10,6 M26,4 L30,6 M26,6 L30,8 M5,18 L9,20 M6,16 L10,18 M26,20 L30,18 M26,18 L30,16" stroke="#111" stroke-width="1.3"/></svg>',
    "it": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="12" height="24" fill="#009246"/><rect x="12" width="12" height="24" fill="#fff"/><rect x="24" width="12" height="24" fill="#CE2B37"/></svg>',
    "pt": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#009C3B"/><polygon points="18,3 33,12 18,21 3,12" fill="#FFDF00"/><circle cx="18" cy="12" r="5" fill="#002776"/><path d="M13.5,11.5 Q18,10 22.5,12.8" stroke="#fff" stroke-width="1.2" fill="none"/></svg>',
    "nl": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="8" fill="#AE1C28"/><rect y="8" width="36" height="8" fill="#fff"/><rect y="16" width="36" height="8" fill="#21468B"/></svg>',
    "pl": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="12" fill="#fff"/><rect y="12" width="36" height="12" fill="#DC143C"/></svg>',
    "az": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="8" fill="#00B5E2"/><rect y="8" width="36" height="8" fill="#EF3340"/><rect y="16" width="36" height="8" fill="#509E2F"/><circle cx="17.2" cy="12" r="3.1" fill="#fff"/><circle cx="18.2" cy="12" r="2.4" fill="#EF3340"/><polygon points="21,10.5 21.5,11.5 22.5,12 21.5,12.5 21,13.5 20.5,12.5 19.5,12 20.5,11.5" fill="#fff"/></svg>',
    "fa": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="8" fill="#239F40"/><rect y="8" width="36" height="8" fill="#fff"/><rect y="16" width="36" height="8" fill="#DA0000"/><circle cx="18" cy="12" r="2.2" fill="none" stroke="#DA0000" stroke-width="1.3"/></svg>',
    "uk": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="12" fill="#005BBB"/><rect y="12" width="36" height="12" fill="#FFD500"/></svg>',
    "el": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#0D5EAF"/><rect y="2.7" width="36" height="2.7" fill="#fff"/><rect y="8.1" width="36" height="2.7" fill="#fff"/><rect y="13.5" width="36" height="2.7" fill="#fff"/><rect y="18.9" width="36" height="2.7" fill="#fff"/><rect width="13.5" height="13.5" fill="#0D5EAF"/><rect x="5.4" width="2.7" height="13.5" fill="#fff"/><rect y="5.4" width="13.5" height="2.7" fill="#fff"/></svg>',
    "sv": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#006AA7"/><rect x="10" width="4.5" height="24" fill="#FECC00"/><rect y="9.8" width="36" height="4.5" fill="#FECC00"/></svg>',
    "hi": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="8" fill="#FF9933"/><rect y="8" width="36" height="8" fill="#fff"/><rect y="16" width="36" height="8" fill="#138808"/><circle cx="18" cy="12" r="2.7" fill="none" stroke="#000080" stroke-width="1.2"/></svg>',
    "id": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="12" fill="#CE1126"/><rect y="12" width="36" height="12" fill="#fff"/></svg>',
    "vi": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="24" fill="#DA251D"/><polygon points="18,5.5 19.6,10.3 24.6,10.3 20.5,13.2 22.1,18 18,15.1 13.9,18 15.5,13.2 11.4,10.3 16.4,10.3" fill="#FF0"/></svg>',
    "ro": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="12" height="24" fill="#002B7F"/><rect x="12" width="12" height="24" fill="#FCD116"/><rect x="24" width="12" height="24" fill="#CE1126"/></svg>',
    "bg": '<svg viewBox="0 0 36 24" class="nx-flag-svg" aria-hidden="true"><rect width="36" height="8" fill="#fff"/><rect y="8" width="36" height="8" fill="#00966E"/><rect y="16" width="36" height="8" fill="#D62612"/></svg>',
  };

  function getFlagSvg(code) {
    const raw = String(code || "tr").trim();
    if (FLAG_SVG_MAP[raw]) return FLAG_SVG_MAP[raw];
    const low = raw.toLowerCase();
    for (const k of Object.keys(FLAG_SVG_MAP)) {
      if (k.toLowerCase() === low || k.toLowerCase().split("-")[0] === low.split("-")[0]) {
        return FLAG_SVG_MAP[k];
      }
    }
    return FLAG_SVG_MAP.tr;
  }

  const FALLBACK_LANGS = [
    { code: "tr",    name: "Türkçe",           flag: "🇹🇷", rtl: false },
    { code: "en",    name: "English",          flag: "🇬🇧", rtl: false },
    { code: "de",    name: "Deutsch",          flag: "🇩🇪", rtl: false },
    { code: "fr",    name: "Français",         flag: "🇫🇷", rtl: false },
    { code: "es",    name: "Español",          flag: "🇪🇸", rtl: false },
    { code: "ar",    name: "العربية",          flag: "🇸🇦", rtl: true  },
    { code: "ru",    name: "Русский",          flag: "🇷🇺", rtl: false },
    { code: "zh-CN", name: "中文 (简体)",       flag: "🇨🇳", rtl: false },
    { code: "ja",    name: "日本語",            flag: "🇯🇵", rtl: false },
    { code: "ko",    name: "한국어",            flag: "🇰🇷", rtl: false },
    { code: "it",    name: "Italiano",         flag: "🇮🇹", rtl: false },
    { code: "pt",    name: "Português",        flag: "🇧🇷", rtl: false },
    { code: "nl",    name: "Nederlands",       flag: "🇳🇱", rtl: false },
    { code: "pl",    name: "Polski",           flag: "🇵🇱", rtl: false },
    { code: "az",    name: "Azərbaycan",       flag: "🇦🇿", rtl: false },
    { code: "fa",    name: "فارسی",            flag: "🇮🇷", rtl: true  },
    { code: "uk",    name: "Українська",       flag: "🇺🇦", rtl: false },
    { code: "el",    name: "Ελληνικά",         flag: "🇬🇷", rtl: false },
    { code: "sv",    name: "Svenska",          flag: "🇸🇪", rtl: false },
    { code: "hi",    name: "हिन्दी",           flag: "🇮🇳", rtl: false },
    { code: "id",    name: "Bahasa Indonesia", flag: "🇮🇩", rtl: false },
    { code: "vi",    name: "Tiếng Việt",       flag: "🇻🇳", rtl: false },
    { code: "ro",    name: "Română",           flag: "🇷🇴", rtl: false },
    { code: "bg",    name: "Български",        flag: "🇧🇬", rtl: false },
  ];

  let languages = [...FALLBACK_LANGS];
  let currentLang = (localStorage.getItem(LANG_KEY) || "tr").trim() || "tr";
  let isOnlineState = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
  let localCache = {};
  try {
    localCache = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {};
  } catch {
    localCache = {};
  }

  const origTextMap = new WeakMap();
  const appliedTextMap = new WeakMap();
  const origAttrMap = new WeakMap();
  const loadedPacks = {};
  const packPromises = {};
  const attemptedKeys = new Set();
  let batchCooldownUntil = 0;
  let manifestMap = null;
  let manifestPromise = null;
  let translating = false;
  let pendingRetranslate = false;
  let mutTimer = 0;
  let activeAudio = null;
  let lastSpokenAudioUrl = "";
  let activeSpeechSeq = 0;
  let lastSpokenMode = "";
  const activePrefetchCtrls = new Set();
  const tempBlobUrls = new Set();

  function resolveLangMeta(code) {
    const raw = String(code || "tr").trim().toLowerCase();
    return languages.find((l) => l.code.toLowerCase() === raw) ||
      languages.find((l) => l.code.toLowerCase() === raw.split("-")[0]) ||
      FALLBACK_LANGS[0];
  }

  function makeEmptyPack(code) {
    const meta = resolveLangMeta(code);
    return { code: meta.code, name: meta.name, flag: meta.flag, rtl: !!meta.rtl, version: "1", strings: {}, tts: {} };
  }

  async function ensureManifest() {
    if (manifestMap) return manifestMap;
    if (manifestPromise) return manifestPromise;
    manifestPromise = (async () => {
      try {
        const cachedRaw = sessionStorage.getItem(MANIFEST_VER_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed && typeof parsed === "object" && Object.keys(parsed).length) {
            manifestMap = parsed;
            return manifestMap;
          }
        }
      } catch {}
      try {
        const r = await fetch("/static/i18n/manifest.json", { cache: "default" });
        if (r.ok) {
          const d = await r.json();
          const map = {};
          (d.languages || []).forEach((item) => {
            if (item && item.code) map[item.code] = item;
          });
          manifestMap = map;
          try { sessionStorage.setItem(MANIFEST_VER_KEY, JSON.stringify(map)); } catch {}
          return manifestMap;
        }
      } catch {}
      manifestMap = {};
      return manifestMap;
    })();
    return manifestPromise;
  }

  function saveActiveSnapshot(code, pack) {
    if (!code || !pack || typeof pack !== "object") return;
    try {
      const snap = {
        code,
        version: String(pack.version || "1"),
        strings: pack.strings || {},
        tts: pack.tts || {},
      };
      localStorage.setItem(ACTIVE_SNAPSHOT_KEY, JSON.stringify(snap));
    } catch {}
  }

  function restoreSyncSnapshot(code) {
    if (!code || code === "tr") return false;
    try {
      const raw = localStorage.getItem(ACTIVE_SNAPSHOT_KEY);
      if (!raw) return false;
      const snap = JSON.parse(raw);
      if (!snap || snap.code !== code || !snap.strings) return false;
      loadedPacks[code] = {
        ...makeEmptyPack(code),
        version: String(snap.version || "1"),
        strings: snap.strings || {},
        tts: snap.tts || {},
      };
      return true;
    } catch {
      return false;
    }
  }

  function isPackDownloaded(code) {
    const meta = resolveLangMeta(code);
    if (meta.code === "tr") {
      try { return Boolean(localStorage.getItem(READY_VER_PREFIX + "tr")); } catch { return true; }
    }
    try {
      return Boolean(localStorage.getItem(READY_VER_PREFIX + meta.code));
    } catch {
      return false;
    }
  }

  async function savePackToCacheStorage(code, pack) {
    if (!pack) return;
    if (code === currentLang) saveActiveSnapshot(code, pack);
    if (typeof caches === "undefined") return;
    try {
      const cache = await caches.open(PACK_CACHE_NAME);
      const url = `/static/i18n/${encodeURIComponent(code)}/pack.json`;
      await cache.put(url, new Response(JSON.stringify(pack), {
        headers: { "Content-Type": "application/json; charset=utf-8" },
      }));
    } catch {}
  }

  async function loadLanguagePack(code, forceNetwork = false) {
    const meta = resolveLangMeta(code);
    const c = meta.code;
    if (!forceNetwork && loadedPacks[c]) return loadedPacks[c];
    if (!forceNetwork && packPromises[c]) return packPromises[c];

    packPromises[c] = (async () => {
      const mMap = await ensureManifest();
      const expectedVer = mMap[c]?.version ? String(mMap[c].version) : null;
      const staticUrl = `/static/i18n/${encodeURIComponent(c)}/pack.json`;

      if (!forceNetwork && typeof caches !== "undefined") {
        try {
          const cache = await caches.open(PACK_CACHE_NAME);
          const match = await cache.match(staticUrl);
          if (match) {
            const pk = await match.json();
            if (pk && typeof pk === "object" && (!expectedVer || String(pk.version || "1") === expectedVer)) {
              pk.strings = pk.strings || {};
              pk.tts = pk.tts || {};
              loadedPacks[c] = pk;
              if (c === currentLang) saveActiveSnapshot(c, pk);
              return pk;
            }
          }
        } catch {}
      }

      for (const tryUrl of [staticUrl, `/api/i18n/pack/${encodeURIComponent(c)}`]) {
        try {
          const r = await fetch(tryUrl, { cache: forceNetwork ? "reload" : "default" });
          if (r.ok) {
            const pk = await r.json();
            if (pk && typeof pk === "object") {
              pk.strings = pk.strings || {};
              pk.tts = pk.tts || {};
              loadedPacks[c] = pk;
              await savePackToCacheStorage(c, pk);
              return pk;
            }
          }
        } catch {}
      }

      const empty = makeEmptyPack(c);
      loadedPacks[c] = empty;
      return empty;
    })().finally(() => {
      delete packPromises[c];
    });

    return packPromises[c];
  }

  async function downloadLanguagePack(langCode, opts = {}) {
    const meta = resolveLangMeta(langCode || currentLang || "tr");
    const c = meta.code;
    const force = Boolean(opts.force);
    const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : () => {};

    onProgress({ pct: 4, doneFiles: 0, totalFiles: 0, stringsCount: 0, phase: "manifest", label: `${meta.name} paketi kontrol ediliyor...` });
    if (force) {
      manifestMap = null;
      try { sessionStorage.removeItem(MANIFEST_VER_KEY); } catch {}
      delete loadedPacks[c];
    }
    const pk = await loadLanguagePack(c, force);
    const stringsCount = Object.keys(pk.strings || {}).length;
    const rawUrls = [];
    Object.values(pk.tts || {}).forEach((entry) => {
      const u = entry && entry.audio_url ? String(entry.audio_url).trim() : "";
      if (u && !rawUrls.includes(u)) rawUrls.push(u);
    });
    const total = rawUrls.length;
    onProgress({
      pct: total ? 15 : 92,
      doneFiles: 0,
      totalFiles: total,
      stringsCount,
      phase: "audio",
      label: `${stringsCount} metin yüklendi · ${total} ses dosyası indiriliyor...`,
    });

    let done = 0;
    let okAudio = 0;
    const cache = typeof caches !== "undefined" ? await caches.open(PACK_CACHE_NAME).catch(() => null) : null;

    if (total > 0) {
      const CONCURRENCY = 6;
      let cursor = 0;
      const worker = async () => {
        while (cursor < rawUrls.length) {
          const url = rawUrls[cursor++];
          try {
            let hit = (!force && cache) ? await cache.match(url) : null;
            if (!hit) {
              const resp = await fetch(url, { cache: force ? "reload" : "default" });
              if (resp && resp.ok) {
                if (cache) await cache.put(url, resp.clone());
                hit = resp;
              }
            }
            if (hit) okAudio += 1;
          } catch {}
          done += 1;
          const pct = Math.min(98, 15 + Math.round((done / total) * 83));
          onProgress({
            pct,
            doneFiles: done,
            totalFiles: total,
            stringsCount,
            phase: "audio",
            label: `Ses önbelleğe alınıyor: ${done} / ${total} (${stringsCount} yazı)`,
          });
        }
      };
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, rawUrls.length) }, () => worker()));
    }

    const ver = String(pk.version || "1");
    try { localStorage.setItem(READY_VER_PREFIX + c, ver); } catch {}
    saveActiveSnapshot(c, pk);
    await applyLanguage(c, true);
    onProgress({
      pct: 100,
      doneFiles: total,
      totalFiles: total,
      okAudio,
      stringsCount,
      phase: "done",
      label: `✓ ${meta.flag} ${meta.name} hazır (${stringsCount} yazı · ${okAudio}/${total} ses)`,
    });
    global.dispatchEvent(new CustomEvent("sudeloji:pack-downloaded", {
      detail: { code: c, version: ver, stringsCount, totalFiles: total, okAudio },
    }));
    return { ok: true, code: c, version: ver, stringsCount, totalFiles: total, okAudio };
  }

  function lookupTranslation(code, text) {
    const raw = String(text || "");
    const norm = raw.replace(/\s+/g, " ").trim();
    const pk = loadedPacks[code];
    if (pk && pk.strings) {
      if (pk.strings[raw]) return pk.strings[raw];
      if (norm && pk.strings[norm]) return pk.strings[norm];
    }
    return localCache[`${code}::${raw}`] || (norm ? localCache[`${code}::${norm}`] : "") || "";
  }

  function saveLocalCache() {
    try {
      const keys = Object.keys(localCache);
      if (keys.length > 1800) {
        const trimmed = {};
        keys.slice(-1400).forEach((k) => { trimmed[k] = localCache[k]; });
        localCache = trimmed;
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(localCache));
    } catch {}
  }

  function injectStyles() {
    if (document.getElementById("sud-i18n-style")) return;
    const st = document.createElement("style");
    st.id = "sud-i18n-style";
    st.textContent = `
      #sudOfflineLockOverlay {
        position: fixed; inset: 0; z-index: 999999;
        background: rgba(6, 10, 17, 0.96);
        backdrop-filter: blur(8px);
        display: none; align-items: center; justify-content: center; padding: 20px;
        color: #eef4fa; font-family: "Segoe UI", system-ui, sans-serif;
      }
      #sudOfflineLockOverlay.active { display: flex; }
      .sud-off-card {
        width: min(440px, 94vw); border-radius: 16px; padding: 24px 22px; text-align: center;
        background: linear-gradient(165deg, #1a2330 0%, #101620 100%);
        border: 1.5px solid rgba(239, 68, 68, 0.55);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
        display: flex; flex-direction: column; gap: 12px; align-items: center;
      }
      .sud-off-ico { font-size: 38px; line-height: 1; }
      .sud-off-title { font-size: 18px; font-weight: 800; margin: 0; color: #fecaca; }
      .sud-off-desc { font-size: 13px; color: #cbd5e1; line-height: 1.5; margin: 0; }
      .sud-off-btn {
        margin-top: 4px; padding: 9px 18px; border-radius: 10px;
        border: 1px solid #38bdf8; background: linear-gradient(180deg, #0284c7, #0369a1);
        color: #fff; font-size: 13px; font-weight: 700; cursor: pointer;
      }
      .sud-off-btn:hover { filter: brightness(1.08); }

      #sudLangModal {
        position: fixed; inset: 0; z-index: 999950;
        background: rgba(5, 9, 15, 0.74); backdrop-filter: blur(4px);
        display: none; align-items: center; justify-content: center; padding: 16px;
        font-family: "Segoe UI", system-ui, sans-serif;
      }
      #sudLangModal.open { display: flex; }
      .sud-lang-card {
        width: min(640px, 95vw); max-height: 82dvh;
        display: flex; flex-direction: column; gap: 10px;
        border-radius: 15px; padding: 16px;
        background: var(--surface, #141a23); color: var(--ink, #eef4fa);
        border: 1px solid var(--border, #263242);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
      }
      .sud-lang-hd {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
      }
      .sud-lang-hd h3 { margin: 0; font-size: 15px; font-weight: 800; }
      .sud-lang-close {
        border: 1px solid var(--border, #2c3848); background: var(--panel, #19212c);
        color: var(--ink, #eef4fa); border-radius: 8px; padding: 4px 10px; cursor: pointer; font-weight: 700;
      }
      .sud-lang-search {
        width: 100%; padding: 8px 12px; border-radius: 9px;
        border: 1px solid var(--border, #2c3848); background: var(--panel, #19212c);
        color: var(--ink, #eef4fa); font-size: 13px; outline: none;
      }
      .sud-lang-search:focus { border-color: #38bdf8; }
      .sud-lang-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
        gap: 8px; overflow-y: auto; padding-right: 4px;
      }
      .sud-lang-item {
        display: flex; align-items: center; gap: 8px; padding: 8px 10px;
        border-radius: 10px; border: 1px solid var(--border, #2c3848);
        background: var(--panel, #19212c); color: var(--ink, #eef4fa);
        cursor: pointer; text-align: left; font-size: 12.5px; font-weight: 700;
        transition: border-color 0.12s ease, transform 0.1s ease;
      }
      .sud-lang-item:hover { border-color: #38bdf8; transform: translateY(-1px); }
      .sud-lang-item.active {
        border-color: #22c55e; background: rgba(34, 197, 94, 0.16); color: #86efac;
      }
      [data-theme="light"] .sud-lang-item.active,
      [data-theme="pastel"] .sud-lang-item.active,
      [data-theme="metallic"] .sud-lang-item.active { color: #166534; }
      .sud-lang-flag { font-size: 17px; line-height: 1; }
      .sud-lang-code {
        margin-left: auto; font-family: ui-monospace, Consolas, monospace;
        font-size: 10px; opacity: 0.72; text-transform: uppercase;
      }
    `;
    document.head.appendChild(st);
  }

  function ensureOfflineOverlay() {
    let ov = document.getElementById("sudOfflineLockOverlay");
    if (ov) return ov;
    ov = document.createElement("div");
    ov.id = "sudOfflineLockOverlay";
    ov.setAttribute("data-no-translate", "1");
    ov.setAttribute("role", "alertdialog");
    ov.setAttribute("aria-modal", "true");
    ov.innerHTML = `
      <div class="sud-off-card">
        <div class="sud-off-ico">🌐</div>
        <h2 class="sud-off-title">İnternet Bağlantısı Gerekli</h2>
        <p class="sud-off-desc">
          Sudeloji çevrimiçi modda çalışır; çoklu dil çevirisi, nöral seslendirme ve cihaz doğrulaması için aktif internet bağlantısı gereklidir. Bağlantı sağlandığında ekran otomatik açılır.
        </p>
        <div id="sudOffStatusTxt" style="font-size:11px;color:#94a3b8;">Bağlantı denetleniyor...</div>
        <button type="button" class="sud-off-btn" id="sudOffRetryBtn">🔄 Bağlantıyı Yeniden Kontrol Et</button>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector("#sudOffRetryBtn").addEventListener("click", () => checkOnline(true));
    return ov;
  }

  function updateOfflineLock(online) {
    isOnlineState = Boolean(online);
    const ov = ensureOfflineOverlay();
    ov.classList.toggle("active", !isOnlineState);
    const st = ov.querySelector("#sudOffStatusTxt");
    if (st && !isOnlineState) {
      st.textContent = "Çevrimdışı tespit edildi · İnternet bekleniyor";
    }
    global.dispatchEvent(new CustomEvent("sudeloji:net-status", { detail: { online: isOnlineState } }));
  }

  async function checkOnline(force) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      updateOfflineLock(false);
      return false;
    }
    try {
      const r = await fetch(`/api/net/status${force ? "?force=1" : ""}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (typeof d.online === "boolean") {
          updateOfflineLock(d.online);
          return d.online;
        }
      }
    } catch {}
    // Fallback for static deployments without local Flask backend
    try {
      await fetch("https://clients3.google.com/generate_204", { mode: "no-cors", cache: "no-store" });
      updateOfflineLock(true);
      return true;
    } catch {
      updateOfflineLock(false);
      return false;
    }
  }

  function shouldSkipText(s) {
    if (!s || s.length < 2) return true;
    if (s.length > 420) return true;
    // Pure numbers, clock, Hz/dB/ms/% units, symbols, URLs
    if (/^[\d\s.,:;+\-–—/\\()%★☆•·|→←✕☰🔊🔇●○◎🌐📲⚡🎓🧪🏥🏛️🩺🔍🎯⚖️🧩🌧️🥁🌍🐾🏠🚂🎵☀️🚨]+$/.test(s)) return true;
    if (/^(?:\d+(?:[.,]\d+)?\s*(?:Hz|kHz|dB|dBA|dBFS|ms|sn|₺|\$|€|%)|https?:\/\/\S+|SUD-[A-Z0-9-]+|HES-[A-Z0-9-]+|VK-\d+-\d+)$/i.test(s)) return true;
    return false;
  }

  function isSkippedElement(el) {
    if (!el || el.nodeType !== 1) return true;
    const tag = el.tagName;
    if (["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE", "SVG"].includes(tag)) return true;
    if (el.closest("[data-no-translate], #sudLangModal, #sudOfflineLockOverlay")) return true;
    if (el.closest(".view:not(.active), .pane:not(.active), .set-pane-hidden, [hidden]")) return true;
    return false;
  }

  function collectTranslatables() {
    const items = [];
    if (!document.body) return items;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.parentElement || isSkippedElement(node.parentElement)) return NodeFilter.FILTER_REJECT;
        const val = (node.nodeValue || "").trim();
        if (shouldSkipText(val)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = walker.nextNode())) {
      if (!origTextMap.has(n)) {
        origTextMap.set(n, n.nodeValue);
      } else if (appliedTextMap.has(n) && n.nodeValue !== appliedTextMap.get(n)) {
        // Cihaz JS'si dugum metnini dinamik olarak guncellediyse kaynak metni tazele
        origTextMap.set(n, n.nodeValue);
        appliedTextMap.delete(n);
      }
      const origRaw = origTextMap.get(n);
      const origTrim = origRaw.trim();
      if (!shouldSkipText(origTrim)) {
        items.push({ kind: "text", node: n, raw: origRaw, trimmed: origTrim });
      }
    }

    document.body.querySelectorAll("[placeholder], [title]").forEach((el) => {
      if (isSkippedElement(el)) return;
      let rec = origAttrMap.get(el);
      if (!rec) {
        rec = {};
        if (el.hasAttribute("placeholder")) rec.placeholder = el.getAttribute("placeholder");
        if (el.hasAttribute("title")) rec.title = el.getAttribute("title");
        origAttrMap.set(el, rec);
      }
      ["placeholder", "title"].forEach((attr) => {
        const origVal = (rec[attr] || "").trim();
        if (origVal && !shouldSkipText(origVal)) {
          items.push({ kind: "attr", el, attr, trimmed: origVal });
        }
      });
    });

    return items;
  }

  function applyLanguageSync(langCode) {
    const meta = resolveLangMeta(langCode || currentLang || "tr");
    const c = meta.code;
    const items = collectTranslatables();
    if (!items.length) return { unique: [], missingItems: [], itemsCount: 0 };

    if (c === "tr") {
      items.forEach((it) => {
        if (it.kind === "text") {
          it.node.nodeValue = it.raw;
          appliedTextMap.delete(it.node);
        } else {
          it.el.setAttribute(it.attr, it.trimmed);
        }
      });
      return { unique: [], missingItems: [], itemsCount: items.length };
    }

    if (!loadedPacks[c]) restoreSyncSnapshot(c);
    const unique = [];
    const seen = new Set();
    const missingItems = [];
    items.forEach((it) => {
      const tr = lookupTranslation(c, it.trimmed);
      if (tr) {
        if (it.kind === "text") {
          const lead = (it.raw.match(/^\s*/) || [""])[0];
          const trail = (it.raw.match(/\s*$/) || [""])[0];
          const nextVal = `${lead}${tr}${trail}`;
          it.node.nodeValue = nextVal;
          appliedTextMap.set(it.node, nextVal);
        } else {
          it.el.setAttribute(it.attr, tr);
        }
      } else {
        missingItems.push(it);
        const ak = `${c}::${it.trimmed}`;
        if (!attemptedKeys.has(ak) && !seen.has(it.trimmed)) {
          seen.add(it.trimmed);
          unique.push(it.trimmed);
        }
      }
    });
    return { unique, missingItems, itemsCount: items.length };
  }

  async function applyLanguage(langCode, savePref = true) {
    const prevLang = currentLang;
    const meta = resolveLangMeta(langCode || "tr");
    currentLang = meta.code;
    const langActuallyChanged = (prevLang !== currentLang) || Boolean(savePref);
    if (savePref) {
      try { localStorage.setItem(LANG_KEY, currentLang); } catch {}
    }
    document.documentElement.lang = currentLang;
    document.documentElement.dir = meta.rtl ? "rtl" : "ltr";
    const homeCodeEl = document.getElementById("sudHomeLangCode");
    if (homeCodeEl) homeCodeEl.textContent = meta.code.toUpperCase();

    if (langActuallyChanged) {
      global.dispatchEvent(new CustomEvent("sudeloji:lang-changed", {
        detail: { lang: currentLang, prevLang, meta, userInitiated: Boolean(savePref) },
      }));
    }

    // 0 ms senkron gecis: hazir anlik paket / localCache varsa beklemeden ekrana bas
    const syncPre = applyLanguageSync(currentLang);
    if (!syncPre.itemsCount || currentLang === "tr") return;

    if (translating) {
      pendingRetranslate = true;
      return;
    }
    translating = true;
    try {
      const pack = await loadLanguagePack(currentLang);
      pack.strings = pack.strings || {};
      saveActiveSnapshot(currentLang, pack);

      // Paket CacheStorage'dan yeni yuklendiyse tekrar senkron tarama yap
      const pass = applyLanguageSync(currentLang);
      const unique = pass.unique;
      let packUpdated = false;
      if (unique.length && Date.now() >= batchCooldownUntil) {
        for (let i = 0; i < unique.length; i += 80) {
          if (Date.now() < batchCooldownUntil) break;
          const chunk = unique.slice(i, i + 80);
          chunk.forEach((s) => attemptedKeys.add(`${currentLang}::${s}`));
          const ctrl = typeof AbortController === "function" ? new AbortController() : null;
          const tid = ctrl ? global.setTimeout(() => ctrl.abort(), 4500) : 0;
          try {
            const r = await fetch("/api/translate/batch", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ target_lang: currentLang, source_lang: "tr", texts: chunk }),
              signal: ctrl ? ctrl.signal : undefined,
            });
            if (r.status === 503) {
              updateOfflineLock(false);
              break;
            }
            if (r.ok) {
              const d = await r.json();
              Object.entries(d.translations || {}).forEach(([k, v]) => {
                if (v && v !== k) {
                  pack.strings[k] = v;
                  localCache[`${currentLang}::${k}`] = v;
                  packUpdated = true;
                }
              });
              saveLocalCache();
              if (d.rate_limited) {
                batchCooldownUntil = Date.now() + 90000;
                break;
              }
            } else if (r.status === 429 || r.status >= 500) {
              batchCooldownUntil = Date.now() + 90000;
              break;
            }
          } catch {
            batchCooldownUntil = Date.now() + 90000;
            break;
          } finally {
            if (tid) global.clearTimeout(tid);
          }
        }
      }
      if (packUpdated) {
        saveActiveSnapshot(currentLang, pack);
        await savePackToCacheStorage(currentLang, pack);
        applyLanguageSync(currentLang);
      }
    } finally {
      translating = false;
      if (pendingRetranslate) {
        pendingRetranslate = false;
        global.setTimeout(() => applyLanguage(currentLang, false), 40);
      }
    }
  }

  function writeElText(el, val, rawSrc) {
    if (!el) return;
    if (el.firstChild && el.firstChild.nodeType === 3 && el.childNodes.length === 1) {
      if (el.firstChild.nodeValue !== val) el.firstChild.nodeValue = val;
      origTextMap.set(el.firstChild, rawSrc);
    } else {
      if (el.textContent !== val) el.textContent = val;
      if (el.firstChild && el.firstChild.nodeType === 3) {
        origTextMap.set(el.firstChild, rawSrc);
      }
    }
  }

  async function setSourceText(el, srcText) {
    if (!el) return;
    const raw = String(srcText || "");
    const clean = raw.trim();
    const prevSrc = el.dataset.sudSrcText || "";
    const prevLang = el.dataset.sudAppliedLang || "";
    if (prevSrc === clean && prevLang === currentLang && (currentLang === "tr" || el.textContent.trim())) {
      return;
    }
    el.dataset.sudSrcText = clean;
    if (el.firstChild && el.firstChild.nodeType === 3) {
      origTextMap.set(el.firstChild, raw);
    }
    if (!clean || currentLang === "tr" || shouldSkipText(clean)) {
      writeElText(el, raw, raw);
      el.dataset.sudAppliedLang = currentLang;
      return;
    }
    let trCached = lookupTranslation(currentLang, clean);
    if (!trCached) {
      await loadLanguagePack(currentLang);
      trCached = lookupTranslation(currentLang, clean);
    }
    if (trCached) {
      writeElText(el, trCached, raw);
      el.dataset.sudAppliedLang = currentLang;
      return;
    }
    if (prevSrc !== clean) writeElText(el, raw, raw);
    el.dataset.sudAppliedLang = "pending";
    const ak = `${currentLang}::${clean}`;
    if (!isOnlineState || Date.now() < batchCooldownUntil || attemptedKeys.has(ak)) return;
    attemptedKeys.add(ak);
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const tid = ctrl ? global.setTimeout(() => ctrl.abort(), 4500) : 0;
    try {
      const r = await fetch("/api/translate/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_lang: currentLang, source_lang: "tr", texts: [clean] }),
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (r.ok) {
        const d = await r.json();
        if (d.rate_limited) batchCooldownUntil = Date.now() + 90000;
        const tr = (d.translations || {})[clean];
        if (tr && tr !== clean) {
          const pk = await loadLanguagePack(currentLang);
          pk.strings[clean] = tr;
          savePackToCacheStorage(currentLang, pk);
          localCache[`${currentLang}::${clean}`] = tr;
          saveLocalCache();
          if (el.dataset.sudSrcText === clean) {
            writeElText(el, tr, raw);
            el.dataset.sudAppliedLang = currentLang;
          }
        }
      } else {
        batchCooldownUntil = Date.now() + 90000;
      }
    } catch {
      batchCooldownUntil = Date.now() + 90000;
    } finally {
      if (tid) global.clearTimeout(tid);
    }
  }

  function renderLangModalItems(filterStr) {
    const grid = document.getElementById("sudLangGrid");
    if (!grid) return;
    const q = String(filterStr || "").trim().toLowerCase();
    const list = languages.filter((l) => !q || `${l.name} ${l.code}`.toLowerCase().includes(q));
    grid.innerHTML = list.map((l) => `
      <button type="button" class="sud-lang-item${l.code === currentLang ? " active" : ""}" data-pick-lang="${l.code}">
        <span class="sud-lang-flag" style="display:inline-flex;width:24px;height:16px;border-radius:3px;overflow:hidden;border:1px solid rgba(15,23,42,.18);flex:0 0 auto;">${getFlagSvg(l.code)}</span>
        <span>${l.name}</span>
        <span class="sud-lang-code">${l.code}</span>
      </button>
    `).join("");

    grid.querySelectorAll("[data-pick-lang]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const code = btn.dataset.pickLang;
        document.getElementById("sudLangModal")?.classList.remove("open");
        if (global.location.pathname.startsWith("/ayarlar")) {
          const sel = document.getElementById("sudLangPackSelect");
          if (sel) { sel.value = code; sel.dispatchEvent(new Event("change")); }
          const dlBtn = document.getElementById("sudLangPackDownloadBtn");
          if (dlBtn) dlBtn.click();
          else await downloadLanguagePack(code, { force: false });
        } else {
          await downloadLanguagePack(code, { force: false });
        }
      });
    });
  }

  function mountSettingsLanguagePanel(hostEl, opts = {}) {
    if (!hostEl) return;
    const compact = Boolean(opts.compact || hostEl.dataset.compact === "1");
    hostEl.setAttribute("data-no-translate", "1");

    const curMeta = resolveLangMeta(currentLang);
    const readyNow = isPackDownloaded(curMeta.code);
    const optionsHtml = languages.map((l) => {
      const done = isPackDownloaded(l.code) ? " ✓" : "";
      return `<option value="${l.code}"${l.code === currentLang ? " selected" : ""}>${l.flag} ${l.name} (${l.code.toUpperCase()})${done}</option>`;
    }).join("");

    hostEl.innerHTML = `
      <div class="sud-lang-pack-box${compact ? " is-compact" : ""}" data-no-translate="1">
        <div class="sud-lang-pack-top">
          <div class="sud-lang-pack-title">
            <span class="sud-lang-pack-badge" style="display:inline-flex;align-items:center;gap:6px;"><span style="display:inline-flex;width:22px;height:15px;border-radius:3px;overflow:hidden;border:1px solid rgba(15,23,42,.18);">${getFlagSvg(curMeta.code)}</span> ${curMeta.name} (${curMeta.code.toUpperCase()})</span>
            <span class="status-pill ${readyNow ? "ok" : "warn"}" id="sudLangPackStatusPill">${readyNow ? "✓ Paket Önbellekte Hazır" : "İndirilmeye Hazır"}</span>
          </div>
          ${compact ? '<a class="sud-btn" href="/ayarlar/dil">Tam Görünüm →</a>' : ""}
        </div>

        <div class="sud-lang-pack-controls">
          <select id="sudLangPackSelect" class="f-select" data-keep-select="1" aria-label="Dil Seçimi">${optionsHtml}</select>
          <button type="button" class="sud-btn is-teal" id="sudLangPackDownloadBtn">🌐 Seçili Paketi İndir &amp; Uygula</button>
          <button type="button" class="sud-btn" id="sudLangPackReDlBtn" title="Yazı ve ses paketini sıfırdan indir">↻ Yeniden İndir</button>
          <button type="button" class="sud-btn" id="sudLangOpenAllModalBtn">Tüm Diller (24)</button>
        </div>

        <div id="sudLangDlBarWrap" class="sud-lang-dl-wrap" data-no-translate="1">
          <div class="sud-lang-dl-meta">
            <span id="sudLangDlStatus">${readyNow ? `✓ ${curMeta.name} yazı ve ses paketi yerel önbellekte hazır` : "Seçilen dile ait yazı ve nöral ses paketi tek sefer indirilir."}</span>
            <strong id="sudLangDlPct">${readyNow ? "%100" : "%0"}</strong>
          </div>
          <div id="sudLangDlTrack" class="sud-lang-dl-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${readyNow ? 100 : 0}">
            <div id="sudLangDlFill" class="sud-lang-dl-fill" style="width:${readyNow ? 100 : 0}%;"></div>
          </div>
        </div>
      </div>
    `;

    const sel = hostEl.querySelector("#sudLangPackSelect");
    const dlBtn = hostEl.querySelector("#sudLangPackDownloadBtn");
    const reDlBtn = hostEl.querySelector("#sudLangPackReDlBtn");
    const modalBtn = hostEl.querySelector("#sudLangOpenAllModalBtn");
    const statusPill = hostEl.querySelector("#sudLangPackStatusPill");
    const badgeEl = hostEl.querySelector(".sud-lang-pack-badge");
    const dlStatus = hostEl.querySelector("#sudLangDlStatus");
    const dlPct = hostEl.querySelector("#sudLangDlPct");
    const dlTrack = hostEl.querySelector("#sudLangDlTrack");
    const dlFill = hostEl.querySelector("#sudLangDlFill");

    const setBar = (pct, msg) => {
      const p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      if (dlFill) dlFill.style.width = `${p}%`;
      if (dlPct) dlPct.textContent = `%${p}`;
      if (dlTrack) dlTrack.setAttribute("aria-valuenow", String(p));
      if (dlStatus && msg) dlStatus.textContent = msg;
    };

    const runDownload = async (force) => {
      const code = sel ? sel.value : currentLang;
      const meta = resolveLangMeta(code);
      if (dlBtn) dlBtn.disabled = true;
      if (reDlBtn) reDlBtn.disabled = true;
      if (statusPill) {
        statusPill.className = "status-pill warn";
        statusPill.textContent = "İndiriliyor...";
      }
      setBar(4, `${meta.name} paketi indiriliyor...`);
      try {
        const res = await downloadLanguagePack(code, {
          force,
          onProgress: (info) => setBar(info.pct, info.label),
        });
        if (badgeEl) badgeEl.textContent = `${meta.flag} ${meta.name} (${meta.code.toUpperCase()})`;
        if (statusPill) {
          statusPill.className = "status-pill ok";
          statusPill.textContent = "✓ Paket Önbellekte Hazır";
        }
        if (sel) {
          const opt = Array.from(sel.options).find((o) => o.value === code);
          if (opt && !opt.textContent.includes("✓")) opt.textContent += " ✓";
        }
        setBar(100, `✓ ${meta.flag} ${meta.name} hazır (${res.stringsCount} yazı · ${res.okAudio}/${res.totalFiles} ses)`);
      } finally {
        if (dlBtn) dlBtn.disabled = false;
        if (reDlBtn) reDlBtn.disabled = false;
      }
    };

    sel?.addEventListener("change", () => {
      const code = sel.value;
      const meta = resolveLangMeta(code);
      const ok = isPackDownloaded(code);
      if (badgeEl) badgeEl.textContent = `${meta.flag} ${meta.name} (${meta.code.toUpperCase()})`;
      if (statusPill) {
        statusPill.className = `status-pill ${ok ? "ok" : "warn"}`;
        statusPill.textContent = ok ? "✓ Paket Önbellekte Hazır" : "İndirilmeye Hazır";
      }
      setBar(ok ? 100 : 0, ok ? `✓ ${meta.name} paketi önbellekte hazır — hemen uygulanabilir.` : `${meta.name} paketi indirilmek üzere seçildi.`);
    });
    dlBtn?.addEventListener("click", () => runDownload(false));
    reDlBtn?.addEventListener("click", () => runDownload(true));
    modalBtn?.addEventListener("click", () => openLanguageModal());
  }

  function openLanguageModal() {
    let modal = document.getElementById("sudLangModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sudLangModal";
      modal.setAttribute("data-no-translate", "1");
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.innerHTML = `
        <div class="sud-lang-card">
          <div class="sud-lang-hd">
            <h3>🌐 Dil Seçimi / Language &amp; Voice (Google Translate + TTS)</h3>
            <button type="button" class="sud-lang-close" id="sudLangCloseBtn">✕</button>
          </div>
          <input type="text" id="sudLangSearch" class="sud-lang-search" placeholder="Dil ara (Türkçe, English, Deutsch, العربية, Français...)" />
          <div id="sudLangGrid" class="sud-lang-grid"></div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("open"); });
      modal.querySelector("#sudLangCloseBtn").addEventListener("click", () => modal.classList.remove("open"));
      modal.querySelector("#sudLangSearch").addEventListener("input", (e) => renderLangModalItems(e.target.value));
    }
    const inp = modal.querySelector("#sudLangSearch");
    if (inp) inp.value = "";
    renderLangModalItems("");
    modal.classList.add("open");
  }

  function abortActiveAudio() {
    activePrefetchCtrls.forEach((ctrl) => {
      try { ctrl.abort(); } catch {}
    });
    activePrefetchCtrls.clear();
    if (activeAudio) {
      try {
        activeAudio.onended = null;
        activeAudio.onerror = null;
        activeAudio.pause();
        activeAudio.removeAttribute("src");
        activeAudio.load();
      } catch {}
      activeAudio = null;
    }
    tempBlobUrls.forEach((u) => {
      try { URL.revokeObjectURL(u); } catch {}
    });
    tempBlobUrls.clear();
  }

  function playRawAudioSrc(srcUrl, displayUrl, vol, seq, revokeAfter = false) {
    const src = String(srcUrl || "");
    if (!src || (seq !== undefined && seq !== activeSpeechSeq)) {
      if (revokeAfter && src) { try { URL.revokeObjectURL(src); } catch {} tempBlobUrls.delete(src); }
      return Promise.resolve(false);
    }
    lastSpokenAudioUrl = String(displayUrl || src);
    return new Promise((resolve) => {
      const a = new Audio();
      a.preload = "none";
      a.volume = Math.max(0.05, Math.min(1, vol));
      a.src = src;
      activeAudio = a;
      let done = false;
      const fin = (ok) => {
        if (done) return;
        done = true;
        a.onended = null;
        a.onerror = null;
        if (activeAudio === a) activeAudio = null;
        if (revokeAfter && src) {
          try { URL.revokeObjectURL(src); } catch {}
          tempBlobUrls.delete(src);
        }
        resolve(ok);
      };
      a.onended = () => fin(true);
      a.onerror = () => fin(false);
      if (seq !== undefined && seq !== activeSpeechSeq) {
        abortActiveAudio();
        fin(false);
        return;
      }
      a.play().catch(() => fin(false));
    });
  }

  function playStreamingAudio(streamUrl, vol, seq) {
    lastSpokenMode = "dynamic-stream";
    return playRawAudioSrc(streamUrl, streamUrl, vol, seq, false);
  }

  function splitIntoStreamChunks(text) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const rawParts = clean.split(/(?<=[.!?؛。！？])\s+/).map((s) => s.trim()).filter(Boolean);
    const expanded = [];
    rawParts.forEach((part) => {
      if (part.length <= 180) {
        expanded.push(part);
        return;
      }
      const subLimit = expanded.length === 0 ? 130 : 180;
      const words = part.split(/\s+/);
      let buf = "";
      words.forEach((w) => {
        const next = buf ? `${buf} ${w}` : w;
        if (buf && next.length > subLimit) {
          expanded.push(buf);
          buf = w;
        } else {
          buf = next;
        }
      });
      if (buf) expanded.push(buf);
    });
    const merged = [];
    expanded.forEach((seg) => {
      if (merged.length && seg.length < 24 && (merged[merged.length - 1].length + 1 + seg.length) <= 180) {
        merged[merged.length - 1] += " " + seg;
      } else {
        merged.push(seg);
      }
    });
    return merged.length ? merged : [clean];
  }

  async function prefetchStreamBlob(streamUrl, seq) {
    if (!streamUrl || (seq !== undefined && seq !== activeSpeechSeq)) return null;
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    if (ctrl) activePrefetchCtrls.add(ctrl);
    try {
      const resp = await fetch(streamUrl, { signal: ctrl ? ctrl.signal : undefined, cache: "no-store" });
      if (!resp.ok || (seq !== undefined && seq !== activeSpeechSeq)) return null;
      const blob = await resp.blob();
      if (!blob || blob.size < 64 || (seq !== undefined && seq !== activeSpeechSeq)) return null;
      const blobUrl = URL.createObjectURL(blob);
      tempBlobUrls.add(blobUrl);
      return { blobUrl, streamUrl };
    } catch {
      return null;
    } finally {
      if (ctrl) activePrefetchCtrls.delete(ctrl);
    }
  }

  async function speakDynamicPipelined(clean, lang, autoTranslate, vol, seq) {
    const chunks = splitIntoStreamChunks(clean.slice(0, 600));
    if (!chunks.length) return false;
    const urls = chunks.map((chunk) => {
      const q = new URLSearchParams({
        text: chunk,
        lang,
        auto_translate: autoTranslate ? "1" : "0",
      });
      return "/api/ai/tts/stream?" + q.toString();
    });
    if (urls.length === 1) {
      lastSpokenMode = "dynamic-stream";
      return await playRawAudioSrc(urls[0], urls[0], vol, seq, false);
    }

    lastSpokenMode = "dynamic-stream-pipelined";
    let nextPromise = prefetchStreamBlob(urls[1], seq);
    const firstOk = await playRawAudioSrc(urls[0], urls[0], vol, seq, false);
    if (!firstOk || seq !== activeSpeechSeq) return firstOk;

    for (let i = 1; i < urls.length; i += 1) {
      if (seq !== activeSpeechSeq) return false;
      const curPromise = nextPromise;
      nextPromise = (i + 1 < urls.length) ? prefetchStreamBlob(urls[i + 1], seq) : null;
      const prefetched = curPromise ? await curPromise : null;
      if (seq !== activeSpeechSeq) {
        if (prefetched && prefetched.blobUrl) {
          try { URL.revokeObjectURL(prefetched.blobUrl); } catch {}
          tempBlobUrls.delete(prefetched.blobUrl);
        }
        return false;
      }
      const playOk = (prefetched && prefetched.blobUrl)
        ? await playRawAudioSrc(prefetched.blobUrl, urls[i], vol, seq, true)
        : await playRawAudioSrc(urls[i], urls[i], vol, seq, false);
      if (!playOk || seq !== activeSpeechSeq) return playOk;
    }
    return true;
  }

  async function playAudioUrl(url, vol, seq) {
    const cleanUrl = String(url || "");
    if (!cleanUrl || (seq !== undefined && seq !== activeSpeechSeq)) return false;
    lastSpokenAudioUrl = cleanUrl;
    lastSpokenMode = "static-pack";
    let playSrc = blobUrlCache.get(cleanUrl) || "";
    if (!playSrc && typeof caches !== "undefined") {
      try {
        const cache = await caches.open(PACK_CACHE_NAME);
        const match = await cache.match(cleanUrl);
        if (match) {
          const blob = await match.blob();
          playSrc = URL.createObjectURL(blob);
          blobUrlCache.set(cleanUrl, playSrc);
        }
      } catch {}
    }
    if (seq !== undefined && seq !== activeSpeechSeq) return false;
    if (!playSrc) playSrc = cleanUrl;

    return new Promise((resolve) => {
      const a = new Audio(playSrc);
      a.volume = Math.max(0.05, Math.min(1, vol));
      activeAudio = a;
      let done = false;
      const fin = (ok) => {
        if (done) return;
        done = true;
        a.onended = null;
        a.onerror = null;
        if (activeAudio === a) activeAudio = null;
        resolve(ok);
      };
      a.onended = () => fin(true);
      a.onerror = () => fin(false);
      if (seq !== undefined && seq !== activeSpeechSeq) {
        abortActiveAudio();
        fin(false);
        return;
      }
      a.play().catch(() => fin(false));
    });
  }

  function findTtsEntry(pack, clean, packKey, allowPrefix) {
    const tts = pack && pack.tts;
    if (!tts || typeof tts !== "object") return null;
    if (tts[clean]) return tts[clean];
    const s320 = clean.slice(0, 320);
    if (tts[s320]) return tts[s320];
    if (packKey) {
      const pk = String(packKey).trim();
      if (tts[pk]) return tts[pk];
      if (tts[pk.slice(0, 320)]) return tts[pk.slice(0, 320)];
    }
    const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
    const nClean = norm(clean);
    for (const [k, v] of Object.entries(tts)) {
      const nk = norm(k);
      if (nk === nClean) return v;
      if (allowPrefix && nClean.length >= 24 && (nClean.startsWith(nk.slice(0, 28)) || nk.startsWith(nClean.slice(0, 28)))) {
        return v;
      }
    }
    return null;
  }

  async function speak(text, opts = {}) {
    const clean = String(text || "").trim();
    if (!clean) return false;
    if (!isOnlineState) {
      updateOfflineLock(false);
      return false;
    }
    const seq = ++activeSpeechSeq;
    const meta = resolveLangMeta(opts.lang || currentLang || "tr");
    const lang = meta.code;
    const vol = typeof opts.volume === "number" ? opts.volume : 0.9;
    const autoTranslate = opts.autoTranslate !== false;
    const mode = opts.mode || (opts.packKey ? "static" : "auto");

    abortActiveAudio();
    if ("speechSynthesis" in global) {
      try { global.speechSynthesis.cancel(); } catch {}
    }

    // Yol A — Sabit metinlerde hazir paket MP3 (CacheStorage / pack.json -> tts)
    if (mode !== "dynamic") {
      try {
        const pack = await loadLanguagePack(lang);
        if (seq !== activeSpeechSeq) return false;
        const hit = findTtsEntry(pack, clean, opts.packKey, Boolean(opts.packKey || mode === "static"));
        if (hit && hit.audio_url) {
          const ok = await playAudioUrl(hit.audio_url, vol, seq);
          if (ok || seq !== activeSpeechSeq) return ok;
        }
      } catch {}
    }

    // Yol B — Dinamik iceriklerde eszamanli cumle boru hatli dusuk gecikmeli akis (/api/ai/tts/stream + RAM LRU)
    if (!global.__sudStaticApiShimV75) {
      if (seq !== activeSpeechSeq) return false;
      const ok = await speakDynamicPipelined(clean, lang, autoTranslate, vol, seq);
      if (ok || seq !== activeSpeechSeq) return ok;
    }

    // Yol C — Tarayici Web Speech API yedegi (cevirili metin + tam BCP-47 dil & ses secimi)
    const bcp47 = getBcp47(lang);
    const spokenText = (autoTranslate && lang !== "tr") ? await translateText(clean, lang) : clean;
    if (seq !== activeSpeechSeq) return false;

    if ("speechSynthesis" in global) {
      try {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(spokenText);
        u.lang = bcp47;
        const v = pickBestVoice(bcp47);
        if (v) u.voice = v;
        u.volume = vol;
        lastSpokenMode = "browser-tts";
        global.speechSynthesis.speak(u);
        return true;
      } catch {}
    }
    return false;
  }

  function pauseSpeaking() {
    try { if (activeAudio && !activeAudio.paused) activeAudio.pause(); } catch {}
    if ("speechSynthesis" in global) {
      try { if (global.speechSynthesis.speaking) global.speechSynthesis.pause(); } catch {}
    }
  }

  function resumeSpeaking() {
    try { if (activeAudio && activeAudio.paused) activeAudio.play().catch(() => {}); } catch {}
    if ("speechSynthesis" in global) {
      try { if (global.speechSynthesis.paused) global.speechSynthesis.resume(); } catch {}
    }
  }

  function stopSpeaking() {
    activeSpeechSeq += 1;
    abortActiveAudio();
    if ("speechSynthesis" in global) {
      try { global.speechSynthesis.cancel(); } catch {}
    }
  }

  function boot() {
    injectStyles();
    ensureOfflineOverlay();
    checkOnline(false);

    // Aninda (0 ms) aktif dil paketini senkron geri yukle -> sayfa her acilista Turkce yanip yeniden yazmaz
    if (currentLang !== "tr") {
      restoreSyncSnapshot(currentLang);
      applyLanguage(currentLang, false);
    } else {
      document.documentElement.lang = "tr";
      document.documentElement.dir = "ltr";
      const hCode = document.getElementById("sudHomeLangCode");
      if (hCode) hCode.textContent = "TR";
    }

    const mountHost = document.getElementById("sudSettingsLangMount");
    if (mountHost) mountSettingsLanguagePanel(mountHost);

    fetch("/api/i18n/languages", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.languages) && d.languages.length) {
          languages = d.languages;
          const mHost = document.getElementById("sudSettingsLangMount");
          if (mHost) mountSettingsLanguagePanel(mHost);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (currentLang !== "tr" && !loadedPacks[currentLang]) {
          applyLanguage(currentLang, false);
        }
      });

    if (typeof MutationObserver === "function" && document.body) {
      let mutRaf = 0;
      const obs = new MutationObserver((mutations) => {
        if (currentLang === "tr") return;
        const hasRelevant = mutations.some((m) => {
          const t = m.target;
          if (!t || (t.closest && (t.closest("#sudTopWaveBar") || t.closest("#sudLangDlBarWrap") || t.closest(".osc-canvas")))) return false;
          return true;
        });
        if (!hasRelevant) return;
        if (!mutRaf) {
          const sched = typeof global.requestAnimationFrame === "function" ? global.requestAnimationFrame : (fn) => global.setTimeout(fn, 16);
          mutRaf = sched(() => {
            mutRaf = 0;
            const res = applyLanguageSync(currentLang);
            if (!translating && res.unique.length) {
              global.clearTimeout(mutTimer);
              mutTimer = global.setTimeout(() => applyLanguage(currentLang, false), 120);
            }
          });
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }

    const triggerImmediateSync = () => {
      if (currentLang === "tr") return;
      const res = applyLanguageSync(currentLang);
      if (res.unique.length) applyLanguage(currentLang, false);
    };

    global.addEventListener("offline", () => updateOfflineLock(false));
    global.addEventListener("online", () => checkOnline(true));
    global.addEventListener("sudeloji:view-changed", triggerImmediateSync);
    global.addEventListener("sudeloji:k2-tab", triggerImmediateSync);
    global.addEventListener("pageshow", triggerImmediateSync);
    global.addEventListener("load", triggerImmediateSync);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") checkOnline(false);
    });
    global.setInterval(() => checkOnline(false), 20000);
  }

  global.SudI18n = {
    getLang: () => currentLang,
    getFlagSvg,
    FLAG_SVG_MAP,
    getBcp47,
    pickBestVoice,
    translateText,
    getLanguages: () => languages,
    isPackDownloaded,
    downloadLanguagePack,
    mountSettingsLanguagePanel,
    isOnline: () => isOnlineState,
    checkOnline,
    applyLanguage,
    applyNow: () => {
      if (currentLang !== "tr") {
        const res = applyLanguageSync(currentLang);
        if (res.unique.length) applyLanguage(currentLang, false);
      }
    },
    setLang: (code) => downloadLanguagePack(code, { force: false }),
    setSourceText,
    openLanguageModal,
    speak,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
    getLastSpokenUrl: () => lastSpokenAudioUrl,
    getLastSpokenMode: () => lastSpokenMode,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
