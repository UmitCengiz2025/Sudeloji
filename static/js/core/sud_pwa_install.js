(function (global) {
"use strict";
if (global.__sudPwaInstallV74) return;
global.__sudPwaInstallV74 = true;
let deferredPrompt = null;
let installed = false;
function isStandalone() {
return (
global.matchMedia?.("(display-mode: standalone)")?.matches ||
global.navigator?.standalone === true
);
}
function ensureManifestLink() {
if (!document.querySelector('link[rel="manifest"]')) {
const l = document.createElement("link");
l.rel = "manifest";
l.href = "/manifest.webmanifest";
document.head.appendChild(l);
}
if (!document.querySelector('meta[name="theme-color"]')) {
const m = document.createElement("meta");
m.name = "theme-color";
m.content = "#09131e";
document.head.appendChild(m);
}
}
function registerSw() {
if ("serviceWorker" in navigator) {
navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
}
}
function syncInstallButtons() {
const isInst = installed || isStandalone();
document.querySelectorAll("[data-sud-install-btn]").forEach((btn) => {
if (isInst) {
btn.textContent = "✓ Uygulama Kurulu";
btn.title = "Sudeloji cihazınıza uygulama olarak kuruludur";
} else if (deferredPrompt) {
btn.textContent = "📲 Uygulamayı Kur";
btn.title = "Tek tıkla masaüstü / mobil uygulama olarak kur";
} else {
btn.textContent = "📲 Uygulama İndir / Kur";
btn.title = "Masaüstü, Android ve iOS kurulum penceresini aç";
}
});
}
function openInstallModal() {
let ov = document.getElementById("sudPwaInstallOverlay");
if (!ov) {
ov = document.createElement("div");
ov.id = "sudPwaInstallOverlay";
ov.style.cssText = [
"position:fixed", "inset:0", "z-index:99997", "background:rgba(2,6,23,0.82)",
"backdrop-filter:blur(6px)", "display:flex", "align-items:center", "justify-content:center", "padding:16px"
].join(";");
ov.innerHTML = `
<div style="width:min(620px,95vw);background:#0f172a;border:1px solid rgba(56,189,248,0.5);border-radius:14px;padding:18px;color:#f1f5f9;box-shadow:0 24px 64px rgba(0,0,0,0.68);">
<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(148,163,184,0.22);padding-bottom:10px;margin-bottom:12px;">
<div style="display:flex;align-items:center;gap:10px;">
<img src="/static/img/logo_sudeloji.png?v=logo9" alt="Sudeloji" style="width:40px;height:40px;border-radius:10px;border:1px solid rgba(56,189,248,0.4);" />
<div>
<div style="font-size:10px;font-weight:800;color:#38bdf8;letter-spacing:.08em;text-transform:uppercase;">PWA · Çevrimdışı Hazır · KVKK Yerel</div>
<h3 style="margin:2px 0 0;font-size:15.5px;">📲 Sudeloji Uygulamasını İndir &amp; Kur</h3>
</div>
</div>
<button type="button" id="pwaInstClose" style="background:none;border:1px solid rgba(148,163,184,0.35);color:#f1f5f9;border-radius:7px;padding:3px 9px;cursor:pointer;">✕</button>
</div>
<div id="pwaNativeBanner" style="display:none;margin-bottom:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(16,185,129,0.5);background:rgba(16,185,129,0.12);justify-content:space-between;align-items:center;gap:10px;">
<span style="font-size:12px;color:#a7f3d0;font-weight:700;">✓ Tarayıcınız tek tıkla doğrudan uygulama kurulumunu destekliyor!</span>
<button type="button" id="pwaNativePromptBtn" style="padding:7px 14px;border-radius:8px;border:1px solid #34d399;background:#059669;color:#fff;font-weight:800;font-size:12px;cursor:pointer;white-space:nowrap;">⚡ Şimdi Kur</button>
</div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-bottom:12px;">
<div style="border:1px solid rgba(148,163,184,0.22);border-radius:10px;padding:10px;background:rgba(30,41,59,0.65);">
<div style="font-size:12px;font-weight:800;color:#7dd3fc;margin-bottom:5px;">💻 Windows / macOS</div>
<p style="margin:0;font-size:11px;line-height:1.45;color:#cbd5e1;">Chrome veya Edge adres çubuğundaki <strong>Yükle (⊕)</strong> simgesine tıklayın veya alttan masaüstü kısayolunu indirin.</p>
</div>
<div style="border:1px solid rgba(148,163,184,0.22);border-radius:10px;padding:10px;background:rgba(30,41,59,0.65);">
<div style="font-size:12px;font-weight:800;color:#6ee7b7;margin-bottom:5px;">🤖 Android Tablet / Tel</div>
<p style="margin:0;font-size:11px;line-height:1.45;color:#cbd5e1;">Chrome sağ üst <strong>⋮ Menü → Uygulamayı Yükle / Ana Ekrana Ekle</strong> ile tam ekran uygulama olarak kurun.</p>
</div>
<div style="border:1px solid rgba(148,163,184,0.22);border-radius:10px;padding:10px;background:rgba(30,41,59,0.65);">
<div style="font-size:12px;font-weight:800;color:#fcd34d;margin-bottom:5px;">🍎 iPhone / iPad (iOS)</div>
<p style="margin:0;font-size:11px;line-height:1.45;color:#cbd5e1;">Safari'de alttaki <strong>Paylaş (↑) → Ana Ekrana Ekle</strong> seçeneğine dokunun; tam ekran cihaz gibi açılır.</p>
</div>
</div>
<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid rgba(148,163,184,0.18);padding-top:10px;">
<span id="pwaInstStatus" style="font-size:11px;color:#94a3b8;">Kurulum sonrası Sudeloji adres çubuğu olmadan tam ekran medikal cihaz konsolu gibi çalışır.</span>
<div style="display:flex;gap:7px;">
<a href="/api/app/download-launcher" download="Sudeloji_Baslat.url" style="padding:7px 12px;border-radius:8px;border:1px solid #38bdf8;background:rgba(14,165,233,0.18);color:#e0f2fe;font-weight:800;font-size:11.5px;text-decoration:none;">⬇ Masaüstü Kısayolu İndir (.url)</a>
</div>
</div>
</div>
`;
document.body.appendChild(ov);
ov.querySelector("#pwaInstClose").addEventListener("click", () => { ov.style.display = "none"; });
ov.addEventListener("click", (e) => { if (e.target === ov) ov.style.display = "none"; });
ov.querySelector("#pwaNativePromptBtn").addEventListener("click", async () => {
if (!deferredPrompt) return;
deferredPrompt.prompt();
const res = await deferredPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
if (res && res.outcome === "accepted") {
installed = true;
deferredPrompt = null;
ov.querySelector("#pwaInstStatus").textContent = "✓ Sudeloji cihazınıza başarıyla kuruldu!";
ov.querySelector("#pwaNativeBanner").style.display = "none";
syncInstallButtons();
}
});
}
const nb = ov.querySelector("#pwaNativeBanner");
if (nb) nb.style.display = deferredPrompt ? "flex" : "none";
ov.style.display = "flex";
}
async function triggerInstall() {
if (deferredPrompt) {
try {
deferredPrompt.prompt();
const choice = await deferredPrompt.userChoice;
if (choice && choice.outcome === "accepted") {
installed = true;
deferredPrompt = null;
syncInstallButtons();
return;
}
} catch {}
}
openInstallModal();
}
global.addEventListener("beforeinstallprompt", (e) => {
e.preventDefault();
deferredPrompt = e;
syncInstallButtons();
});
global.addEventListener("appinstalled", () => {
installed = true;
deferredPrompt = null;
syncInstallButtons();
});
function init() {
ensureManifestLink();
registerSw();
syncInstallButtons();
document.addEventListener("click", (e) => {
const btn = e.target?.closest?.("[data-sud-install-btn]");
if (btn) {
e.preventDefault();
triggerInstall();
}
});
}
global.SudPwaInstall = { triggerInstall, openInstallModal, isStandalone };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})(window);
