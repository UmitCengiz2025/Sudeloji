(function (global) {
  "use strict";

  const PAGE_META = {
    "/ayarlar":     { code: "SUDELOJI SYS-SET", title: "MERKEZİ SİTE, DOKUNSAL & CİHAZ AYARLARI", tag: "KVKK YEREL · TIK · HAPTIC · KAMERA" },
    "/vakalar":     { code: "SUDELOJI SYS-VK",  title: "VAKA LİSTESİ, İZİNLİ FOTOĞRAF & SES ARŞİVİ", tag: "KVKK YEREL · VAKA · EBEVEYN SESİ" },
    "/kalibrasyon": { code: "SUDELOJI SYS-CAL", title: "KABLOSUZ KALİBRASYON & REFERANS MERKEZİ", tag: "SPL · SLM · AC40 · 11 FREKANS" },
    "/frekanslar":  { code: "SUDELOJI SYS-FRQ", title: "11 FREKANS SAĞ / SOL OFSET MATRİSİ",      tag: "125–8000 HZ · R/L EĞRİSİ" },
    "/gelisim":     { code: "SUDELOJI SYS-DEV", title: "VAKA GELİŞİM TAKİP & SONUÇ RAPORU",       tag: "BOYLAMSAL · SPSS · KONFÜZYON" },
    "/profil":      { code: "SUDELOJI SYS-PRO", title: "ÖĞRENCİ & AKADEMİK PROFİL SAYFASI",       tag: "BAŞKENT ÜNİV. · ODYOLOJİ" },
  };

  const RED_HEADER_SELS = [".baskent-portal-header", ".baskent-red-navbar", ".flat-footer", ".portal-red-bar", ".red-bar", ".red-nav-bar"];

  function isRedBannerElement(el) {
    if (!el || el.nodeType !== 1) return false;
    const cs = global.getComputedStyle(el);
    const bg = (cs.backgroundColor || "") + " " + (cs.backgroundImage || "");
    const r = el.getBoundingClientRect();
    if (r.height > 18 && r.height < 90 && r.width > global.innerWidth * 0.45) {
      // Kirmizi ton (#b91c1c, #dc2626, #c8102e, #991b1b, rgb(185,28,28) vb.) + ust gezinme metni
      const isRedRgb = /rgb\(\s*(?:1[3-9]\d|2[0-5]\d)\s*,\s*(?:[0-4]\d)\s*,\s*(?:[0-5]\d)\s*\)/i.test(bg) || /#(?:b91c1c|c8102e|dc2626|991b1b|a31621|b81d24)/i.test(bg);
      const hasNavWords = /Ana\s*Sayfa|Tema|Tam\s*Ekran|Profil/i.test(el.textContent || "");
      if (isRedRgb && hasNavWords) return true;
    }
    return false;
  }

  function hideAllRedBannersAndDupButtons(scope) {
    // 1) Bilinen ust baslik ve kirmizi nav siniflari
    RED_HEADER_SELS.forEach((sel) => {
      try {
        document.querySelectorAll(sel).forEach((el) => {
          if (!el.closest(".sud-v-drawer")) el.style.setProperty("display", "none", "important");
        });
      } catch {}
    });

    // 2) Renk + icerik analizinden kirmizi serit tespiti (sinif adi ne olursa olsun kesin yakalar)
    (scope || document.body).querySelectorAll("nav, header, div").forEach((el) => {
      if (el.closest(".sud-v-drawer") || el.id === "sudDevChassisV42") return;
      if (isRedBannerElement(el)) {
        el.style.setProperty("display", "none", "important");
      }
    });

    // 3) Footer'da zaten bulunan mukerrer gezinme link/butonlarini gizle (profil/vitrin kartlarini koru)
    const FOOTER_HREFS = new Set(["/", "/ayarlar", "/kalibrasyon", "/frekanslar", "/gelisim", "/konsol"]);
    (scope || document.body).querySelectorAll("a[href]").forEach((a) => {
      if (a.closest(".sud-v-drawer, .prof-actions, .vitrin-quick-actions")) return;
      const href = (a.getAttribute("href") || "").split("?")[0];
      const txt = (a.textContent || "").trim();
      if (FOOTER_HREFS.has(href) && /(k1\s*(?:oyun\s*)?stüdyo|konsol|ayarlar|kalibrasyon|frekanslar|gelişim\s*raporu|11\s*frekans\s*matrisi)/i.test(txt)) {
        a.style.setProperty("display", "none", "important");
      }
    });
  }

  function buildDeviceChassis() {
    const path = (global.location.pathname || "").replace(/\/+$/, "") || "/";
    const metaKey = PAGE_META[path] ? path : Object.keys(PAGE_META).find((k) => path.startsWith(k + "/"));
    const meta = metaKey ? PAGE_META[metaKey] : null;
    if (!meta || document.getElementById("sudDevChassisV42")) return;

    document.documentElement.setAttribute("data-sud-device-page", "1");
    hideAllRedBannersAndDupButtons(document.body);

    const skipCheck = (el) => {
      if (!el || el.nodeType !== 1) return true;
      const tag = el.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK") return true;
      const cls = String(el.className || "").toLowerCase();
      const id = String(el.id || "").toLowerCase();
      if (/(sud-v-drawer|sud-edge-tab|edge-tab|som-backdrop|modal|toast|baskent-portal-header|red-nav-bar|flat-footer)/.test(cls + " " + id)) {
        return true;
      }
      if (el.getAttribute("role") === "dialog") return true;
      return false;
    };

    const contentNodes = Array.from(document.body.children).filter((ch) => !skipCheck(ch));
    if (!contentNodes.length) return;

    const shell = document.createElement("div");
    shell.id = "sudDevChassisV42";
    shell.className = "sud-dev-chassis";
    shell.innerHTML = `
      <div class="sud-dev-bezel">
        <div class="sud-dev-bezel-l"><span class="sud-dev-title-code">${meta.code}</span> · ${meta.title}</div>
        <div class="sud-dev-bezel-r">${meta.tag}</div>
      </div>
      <div class="sud-dev-body" id="sudDevBodyV42"></div>
      <div class="sud-dev-engrave">
        <span>SUDELOJI AC40-PRO · Ody. Öğr. Sude CENĞİZ · 2026 · v2.5</span>
        <span>Üretici: Ümit CENGİZ &amp; Gemini NEON</span>
      </div>
    `;

    const bodySlot = shell.querySelector("#sudDevBodyV42");
    contentNodes[0].parentNode.insertBefore(shell, contentNodes[0]);
    contentNodes.forEach((node) => bodySlot.appendChild(node));

    hideAllRedBannersAndDupButtons(bodySlot);
    global.setTimeout(() => hideAllRedBannersAndDupButtons(bodySlot), 150);

    if (path === "/gelisim" || path.startsWith("/gelisim/")) {
      const syncGelisimEmptyBox = () => {
        const txtAll = bodySlot.textContent || "";
        const mOturum = txtAll.match(/(\d+)\s*Oturum/i);
        const mDeneme = txtAll.match(/(\d+)\s*doğru\s*\/\s*(\d+)\s*toplam\s*deneme/i);
        const hasData = (mOturum && Number(mOturum[1]) > 0) || (mDeneme && Number(mDeneme[2]) > 0);
        if (!hasData) return;
        bodySlot.querySelectorAll("div, section, article").forEach((box) => {
          const t = (box.textContent || "").trim();
          if (t.length < 360 && /Henüz\s*kaydedilmiş\s*K1\s*oyun\s*denemesi\s*bulunmuyor/i.test(t) && !box.querySelector("canvas")) {
            box.style.display = "none";
          }
        });
      };
      syncGelisimEmptyBox();
      global.setTimeout(syncGelisimEmptyBox, 200);
      global.setTimeout(syncGelisimEmptyBox, 700);
      if (global.SudDomScheduler) {
        global.SudDomScheduler.register("subpage_gelisim", syncGelisimEmptyBox);
      } else if (typeof global.MutationObserver === "function") {
        new MutationObserver(syncGelisimEmptyBox).observe(bodySlot, { childList: true, subtree: true, characterData: true });
      }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", buildDeviceChassis);
  else buildDeviceChassis();
})(window);
