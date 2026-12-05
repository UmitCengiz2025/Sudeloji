(function (global) {
"use strict";
if (global.__sudI18nOnlineV90) return;
global.__sudI18nOnlineV90 = true;
const LANG_KEY = "sudeloji_lang";
const CACHE_KEY = "sudeloji_tr_cache_v1";
const PACK_CACHE_NAME = "sudeloji-i18n-packs-v1";
const MANIFEST_VER_KEY = "sudeloji_i18n_manifest_ver_v1";
const LOCALE_BCP47 = {
tr: "tr-TR", en: "en-US", de: "de-DE", fr: "fr-FR", es: "es-ES",
ar: "ar-SA", ru: "ru-RU", "zh-CN": "zh-CN", ja: "ja-JP", ko: "ko-KR",
it: "it-IT", pt: "pt-BR", nl: "nl-NL", pl: "pl-PL", az: "az-AZ",
fa: "fa-IR", uk: "uk-UA", el: "el-GR", sv: "sv-SE", hi: "hi-IN",
id: "id-ID", vi: "vi-VN", ro: "ro-RO", bg: "bg-BG", he: "he-IL",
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
{ code: "he",    name: "עברית",            flag: "🇮🇱", rtl: true  },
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
async function savePackToCacheStorage(code, pack) {
if (typeof caches === "undefined" || !pack) return;
try {
const cache = await caches.open(PACK_CACHE_NAME);
const url = `/static/i18n/${encodeURIComponent(code)}/pack.json`;
await cache.put(url, new Response(JSON.stringify(pack), {
headers: { "Content-Type": "application/json; charset=utf-8" },
}));
} catch {}
}
async function loadLanguagePack(code) {
const meta = resolveLangMeta(code);
const c = meta.code;
if (loadedPacks[c]) return loadedPacks[c];
if (packPromises[c]) return packPromises[c];
packPromises[c] = (async () => {
const mMap = await ensureManifest();
const expectedVer = mMap[c]?.version ? String(mMap[c].version) : null;
const staticUrl = `/static/i18n/${encodeURIComponent(c)}/pack.json`;
if (typeof caches !== "undefined") {
try {
const cache = await caches.open(PACK_CACHE_NAME);
const match = await cache.match(staticUrl);
if (match) {
const pk = await match.json();
if (pk && typeof pk === "object" && (!expectedVer || String(pk.version || "1") === expectedVer)) {
pk.strings = pk.strings || {};
pk.tts = pk.tts || {};
loadedPacks[c] = pk;
return pk;
}
}
} catch {}
}
for (const tryUrl of [staticUrl, `/api/i18n/pack/${encodeURIComponent(c)}`]) {
try {
const r = await fetch(tryUrl, { cache: "default" });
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
function lookupTranslation(code, text) {
const pk = loadedPacks[code];
if (pk && pk.strings && pk.strings[text]) return pk.strings[text];
return localCache[`${code}::${text}`] || "";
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
if (!origTextMap.has(n)) origTextMap.set(n, n.nodeValue);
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
async function applyLanguage(langCode, savePref = true) {
const meta = languages.find((l) => l.code.toLowerCase() === String(langCode || "tr").toLowerCase()) || FALLBACK_LANGS[0];
currentLang = meta.code;
if (savePref) {
try { localStorage.setItem(LANG_KEY, currentLang); } catch {}
}
document.documentElement.lang = currentLang;
document.documentElement.dir = meta.rtl ? "rtl" : "ltr";
global.dispatchEvent(new CustomEvent("sudeloji:lang-changed", { detail: { lang: currentLang, meta } }));
const items = collectTranslatables();
if (!items.length) return;
if (currentLang === "tr") {
items.forEach((it) => {
if (it.kind === "text") it.node.nodeValue = it.raw;
else it.el.setAttribute(it.attr, it.trimmed);
});
return;
}
if (translating) {
pendingRetranslate = true;
return;
}
translating = true;
try {
const pack = await loadLanguagePack(currentLang);
pack.strings = pack.strings || {};
const unique = [];
const seen = new Set();
const missingItems = [];
items.forEach((it) => {
const tr = lookupTranslation(currentLang, it.trimmed);
if (tr) {
if (it.kind === "text") {
const lead = (it.raw.match(/^\s*/) || [""])[0];
const trail = (it.raw.match(/\s*$/) || [""])[0];
it.node.nodeValue = `${lead}${tr}${trail}`;
} else {
it.el.setAttribute(it.attr, tr);
}
} else {
missingItems.push(it);
const ak = `${currentLang}::${it.trimmed}`;
if (!attemptedKeys.has(ak) && !seen.has(it.trimmed)) {
seen.add(it.trimmed);
unique.push(it.trimmed);
}
}
});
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
savePackToCacheStorage(currentLang, pack);
missingItems.forEach((it) => {
const tr = lookupTranslation(currentLang, it.trimmed);
if (!tr) return;
if (it.kind === "text") {
const lead = (it.raw.match(/^\s*/) || [""])[0];
const trail = (it.raw.match(/\s*$/) || [""])[0];
it.node.nodeValue = `${lead}${tr}${trail}`;
} else {
it.el.setAttribute(it.attr, tr);
}
});
}
} finally {
translating = false;
if (pendingRetranslate) {
pendingRetranslate = false;
global.setTimeout(() => applyLanguage(currentLang, false), 60);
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
<span class="sud-lang-flag">${l.flag}</span>
<span>${l.name}</span>
<span class="sud-lang-code">${l.code}</span>
</button>
`).join("");
grid.querySelectorAll("[data-pick-lang]").forEach((btn) => {
btn.addEventListener("click", async () => {
const code = btn.dataset.pickLang;
document.getElementById("sudLangModal")?.classList.remove("open");
await applyLanguage(code, true);
});
});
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
function playAudioUrl(url, vol) {
lastSpokenAudioUrl = String(url || "");
return new Promise((resolve) => {
const a = new Audio(url);
a.volume = Math.max(0.05, Math.min(1, vol));
activeAudio = a;
let done = false;
const fin = (ok) => {
if (done) return;
done = true;
if (activeAudio === a) activeAudio = null;
resolve(ok);
};
a.onended = () => fin(true);
a.onerror = () => fin(false);
a.play().catch(() => fin(false));
});
}
async function speak(text, opts = {}) {
const clean = String(text || "").trim();
if (!clean) return false;
if (!isOnlineState) {
updateOfflineLock(false);
return false;
}
const meta = resolveLangMeta(opts.lang || currentLang || "tr");
const lang = meta.code;
const vol = typeof opts.volume === "number" ? opts.volume : 0.9;
const autoTranslate = opts.autoTranslate !== false;
if (activeAudio) {
try { activeAudio.pause(); } catch {}
activeAudio = null;
}
try {
const pack = await loadLanguagePack(lang);
const hit = (pack.tts && (pack.tts[clean] || pack.tts[clean.slice(0, 320)])) || null;
if (hit && hit.audio_url) {
const ok = await playAudioUrl(hit.audio_url, vol);
if (ok) return true;
}
} catch {}
try {
const r = await fetch("/api/ai/tts/speak-lang", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ text: clean, lang, auto_translate: autoTranslate }),
});
if (r.status === 503) {
updateOfflineLock(false);
return false;
}
if (r.ok) {
const d = await r.json();
if (d.ready && d.audio_url) {
try {
const pk = await loadLanguagePack(lang);
pk.tts = pk.tts || {};
pk.tts[clean] = { text: d.text || clean, audio_url: d.audio_url };
savePackToCacheStorage(lang, pk);
} catch {}
return await playAudioUrl(d.audio_url, vol);
}
}
} catch {}
const bcp47 = getBcp47(lang);
const spokenText = (autoTranslate && lang !== "tr") ? await translateText(clean, lang) : clean;
if ("speechSynthesis" in global) {
try {
global.speechSynthesis.cancel();
const u = new SpeechSynthesisUtterance(spokenText);
u.lang = bcp47;
const v = pickBestVoice(bcp47);
if (v) u.voice = v;
u.volume = vol;
global.speechSynthesis.speak(u);
return true;
} catch {}
}
return false;
}
function stopSpeaking() {
if (activeAudio) {
try { activeAudio.pause(); } catch {}
activeAudio = null;
}
if ("speechSynthesis" in global) {
try { global.speechSynthesis.cancel(); } catch {}
}
}
function boot() {
injectStyles();
ensureOfflineOverlay();
checkOnline(false);
fetch("/api/i18n/languages", { cache: "no-store" })
.then((r) => (r.ok ? r.json() : null))
.then((d) => {
if (d && Array.isArray(d.languages) && d.languages.length) {
languages = d.languages;
}
})
.catch(() => {})
.finally(() => {
if (currentLang !== "tr") {
global.setTimeout(() => applyLanguage(currentLang, false), 180);
} else {
document.documentElement.lang = "tr";
document.documentElement.dir = "ltr";
}
});
if (typeof MutationObserver === "function" && document.body) {
const obs = new MutationObserver(() => {
if (currentLang === "tr" || translating) return;
global.clearTimeout(mutTimer);
mutTimer = global.setTimeout(() => applyLanguage(currentLang, false), 220);
});
obs.observe(document.body, { childList: true, subtree: true });
}
global.addEventListener("offline", () => updateOfflineLock(false));
global.addEventListener("online", () => checkOnline(true));
global.addEventListener("sudeloji:view-changed", () => {
if (currentLang !== "tr") global.setTimeout(() => applyLanguage(currentLang, false), 120);
});
document.addEventListener("visibilitychange", () => {
if (document.visibilityState === "visible") checkOnline(false);
});
global.setInterval(() => checkOnline(false), 20000);
}
global.SudI18n = {
getLang: () => currentLang,
getBcp47,
pickBestVoice,
translateText,
getLanguages: () => languages,
isOnline: () => isOnlineState,
checkOnline,
applyLanguage,
setLang: (code) => applyLanguage(code, true),
setSourceText,
openLanguageModal,
speak,
stopSpeaking,
getLastSpokenUrl: () => lastSpokenAudioUrl,
};
if (document.readyState === "loading") {
document.addEventListener("DOMContentLoaded", boot);
} else {
boot();
}
})(window);
