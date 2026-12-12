/* ==========================================================================
   SUDELOJI — PWA UYGULAMA İNDİR & KUR MODÜLÜ (v75 · %100 OPAK SİTE SAYFASI)
   - Tarayıcı pop-up'ı yerine HER ZAMAN önce Sudeloji'nin %100 opak kendi ekranını açar
   - Gerçek Service Worker (/sw.js) + manifest.webmanifest
   - Masaüstü (.url) kısayol indirme + 3 platform rehberi + isteğe bağlı OS kurulum onayı
   ========================================================================== */
(function (global) {
  "use strict";

  if (global.__sudPwaInstallV75) return;
  global.__sudPwaInstallV75 = true;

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
      } else {
        btn.textContent = "📲 Uygulama İndir / Kur";
        btn.title = "Sudeloji uygulama indirme ve kurulum sayfasını aç";
      }
    });
  }

  function openInstallModal() {
    let ov = document.getElementById("sudPwaInstallOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "sudPwaInstallOverlay";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-modal", "true");
      ov.setAttribute("aria-label", "Sudeloji Uygulama İndir ve Kur");
      ov.style.cssText = [
        "position:fixed", "inset:0", "z-index:99997",
        "background:#070c14", "opacity:1",
        "display:flex", "align-items:center", "justify-content:center", "padding:18px"
      ].join(";");
      ov.innerHTML = `
        <div style="width:min(700px,96vw);background:var(--som-bg,#151c26);color:var(--som-ink,#eef4fa);border:1.5px solid var(--som-border,#334559);border-radius:14px;overflow:hidden;opacity:1;box-shadow:0 26px 70px rgba(0,0,0,0.85);font-family:'Segoe UI',system-ui,sans-serif;">
          <div style="background:var(--som-head,#1c2634);border-bottom:1px solid var(--som-border,#334559);padding:13px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div style="display:flex;align-items:center;gap:11px;">
              <img src="/static/img/logo_sudeloji.png?v=logo9" alt="Sudeloji" style="width:42px;height:42px;border-radius:10px;border:1px solid #38bdf8;background:#0b121c;" />
              <div>
                <div style="font-size:10px;font-weight:800;color:#38bdf8;letter-spacing:.09em;text-transform:uppercase;">SUDELOJİ UYGULAMA MERKEZİ · ÇEVRİMDIŞI · KVKK YEREL</div>
                <h3 style="margin:2px 0 0;font-size:16px;color:var(--som-ink,#eef4fa);">📲 Sudeloji Uygulamasını Cihazınıza İndirin &amp; Kurun</h3>
              </div>
            </div>
            <button type="button" id="pwaInstClose" style="width:30px;height:30px;border-radius:8px;border:1px solid var(--som-border,#334559);background:var(--som-bg,#151c26);color:var(--som-ink,#eef4fa);font-weight:800;cursor:pointer;">✕</button>
          </div>

          <div style="padding:16px 18px;display:flex;flex-direction:column;gap:12px;background:var(--som-bg,#151c26);">
            <div id="pwaNativeBanner" style="display:none;padding:11px 14px;border-radius:10px;border:1px solid #10b981;background:#0d2922;justify-content:space-between;align-items:center;gap:12px;">
              <div>
                <div style="font-size:12.5px;color:#6ee7b7;font-weight:800;">⚡ Tek Tıkla Doğrudan Kurulum Hazır</div>
                <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">Adres çubuksuz, tam ekran medikal cihaz konsolu olarak masaüstünüze eklenir.</div>
              </div>
              <button type="button" id="pwaNativePromptBtn" style="padding:8px 16px;border-radius:8px;border:1px solid #34d399;background:#059669;color:#ffffff;font-weight:800;font-size:12px;cursor:pointer;white-space:nowrap;">⚡ Şimdi Kur</button>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
              <div style="border:1px solid var(--som-border,#334559);border-radius:10px;padding:12px;background:var(--som-foot,#111720);">
                <div style="font-size:12.5px;font-weight:800;color:#7dd3fc;margin-bottom:5px;">💻 Windows / macOS</div>
                <p style="margin:0;font-size:11.2px;line-height:1.48;color:var(--som-muted,#9eb2c7);">Yukarıdaki <strong>Şimdi Kur</strong> düğmesiyle uygulama penceresi olarak ekleyin veya alttan masaüstü başlatıcı kısayolunu (<code>.url</code>) indirin.</p>
              </div>
              <div style="border:1px solid var(--som-border,#334559);border-radius:10px;padding:12px;background:var(--som-foot,#111720);">
                <div style="font-size:12.5px;font-weight:800;color:#6ee7b7;margin-bottom:5px;">🤖 Android Tablet / Tel</div>
                <p style="margin:0;font-size:11.2px;line-height:1.48;color:var(--som-muted,#9eb2c7);">Chrome sağ üst <strong>⋮ Menü → Uygulamayı Yükle</strong> seçerek K1 çocuk tabletinde tam ekran cihaz gibi kullanın.</p>
              </div>
              <div style="border:1px solid var(--som-border,#334559);border-radius:10px;padding:12px;background:var(--som-foot,#111720);">
                <div style="font-size:12.5px;font-weight:800;color:#fcd34d;margin-bottom:5px;">🍎 iPhone / iPad (iOS)</div>
                <p style="margin:0;font-size:11.2px;line-height:1.48;color:var(--som-muted,#9eb2c7);">Safari alt çubuktaki <strong>Paylaş (↑) → Ana Ekrana Ekle</strong> seçeneğine dokunun; tam ekran uygulama simgesi oluşur.</p>
              </div>
            </div>

            <div style="padding:9px 12px;border-radius:9px;border:1px solid var(--som-border,#334559);background:var(--som-foot,#111720);font-size:11px;color:var(--som-muted,#9eb2c7);line-height:1.45;">
              <strong style="color:var(--som-ink,#eef4fa);">KVKK &amp; Çevrimdışı Güvence:</strong> Kurulum sonrası tüm hasta/vaka verileriniz yalnızca kendi cihazınızda kalır; 20 klinik cihaz simülatörü ve K1 3B Hologram ses arşivi hızla açılır.
            </div>
          </div>

          <div style="background:var(--som-foot,#111720);border-top:1px solid var(--som-border,#334559);padding:11px 18px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
            <span id="pwaInstStatus" style="font-size:11.2px;color:#7dd3fc;font-weight:600;">Sudeloji · https://odyoloji.nextr.tr</span>
            <div style="display:flex;gap:8px;">
              <a id="pwaLauncherLink" href="data:text/plain;charset=utf-8,%5BInternetShortcut%5D%0D%0AURL%3Dhttps%3A%2F%2Fodyoloji.nextr.tr%2F%0D%0A" download="Sudeloji_Baslat.url" style="padding:7px 13px;border-radius:8px;border:1px solid #38bdf8;background:#0c2d48;color:#e0f2fe;font-weight:800;font-size:11.5px;text-decoration:none;">⬇ Masaüstü Kısayolu İndir (.url)</a>
              <button type="button" id="pwaDoneCloseBtn" style="padding:7px 14px;border-radius:8px;border:1px solid var(--som-border,#334559);background:var(--som-head,#1c2634);color:var(--som-ink,#eef4fa);font-weight:700;font-size:11.5px;cursor:pointer;">Kapat</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      const closeOv = () => { ov.style.display = "none"; };
      ov.querySelector("#pwaInstClose").addEventListener("click", closeOv);
      ov.querySelector("#pwaDoneCloseBtn").addEventListener("click", closeOv);
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ov.style.display === "flex") closeOv(); });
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

  // HER ZAMAN once Sudeloji'nin kendi %100 opak kurulum sayfasini ac (ani tarayici pop-up'i yok!)
  function triggerInstall() {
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
