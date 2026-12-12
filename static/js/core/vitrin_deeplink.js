(function (global) {
  "use strict";
  // SUD-19: Tekil Deep-Link (?mod=...&dev=...) Koordinatoru (vitrin_deeplink + sud_viewport_fit yarisini onler)
  const K2_DEVICES = new Set(["ac40", "ling6", "vocoder", "rt60", "hood", "rgdt", "speech", "snr", "tinnitus", "k2"]);
  const VIEW_ALIASES = {
    ac40: "k2",
    ling6: "k2",
    vocoder: "k2",
    rt60: "k2",
    hood: "k2",
    rgdt: "k2",
    speech: "k2",
    snr: "k2",
    tinnitus: "k2",
    k2: "k2",
    k1: "control",
    control: "control",
    studio: "control",
    setup: "setup",
    oda: "setup",
    aile: "media",
    media: "media",
    k3: "k3",
    k4: "k4",
    k5: "report",
    report: "report",
    k6: "k6",
    admin: "admin",
  };

  let userCancelled = false;

  function getParams() {
    const sp = new URLSearchParams(global.location.search || "");
    const mod = (sp.get("mod") || sp.get("view") || sp.get("tab") || "").trim().toLowerCase();
    const dev = (sp.get("dev") || (K2_DEVICES.has(mod) && mod !== "k2" ? mod : "")).trim().toLowerCase();
    return { mod, dev };
  }

  function clickK2Device(dev) {
    if (!dev) return true;
    const selectors = [
      `[data-k2-tab="${dev}"]`,
      `[data-k2-dev="${dev}"]`,
      `[data-device="${dev}"]`,
      `[data-subtab="${dev}"]`,
      `[data-tab="${dev}"]`,
      `#k2Tab_${dev}`,
      `#btn_${dev}`,
    ];
    for (const sel of selectors) {
      const btn = document.querySelector(sel);
      if (btn) {
        if (!btn.classList.contains("active") && btn.getAttribute("aria-selected") !== "true") {
          btn.click();
        }
        return true;
      }
    }
    const labelMap = {
      ac40: "ac40",
      ling6: "ling",
      vocoder: "vokoder",
      rt60: "rt60",
      hood: "hood",
      rgdt: "rgdt",
    };
    const needle = labelMap[dev] || dev;
    const k2Root = document.querySelector('#view-k2, [data-view-panel="k2"], [data-panel="k2"], main') || document;
    const btns = Array.from(k2Root.querySelectorAll("button"));
    const match = btns.find((b) => (b.textContent || "").toLowerCase().includes(needle));
    if (match) {
      if (!match.classList.contains("active") && match.getAttribute("aria-selected") !== "true") {
        match.click();
      }
      return true;
    }
    return false;
  }

  function finishDeepLink() {
    if (global.SudDeepLink) global.SudDeepLink.markDone();
    global.__sudUrlModDoneV48 = true;
    if (global.SudViewportFit && typeof global.SudViewportFit.sync === "function") {
      global.setTimeout(() => global.SudViewportFit.sync(), 140);
    }
  }

  function activateTarget(attempt) {
    if (userCancelled) {
      finishDeepLink();
      return;
    }
    const { mod, dev } = getParams();
    if (!mod && !dev) {
      finishDeepLink();
      return;
    }

    const targetView = VIEW_ALIASES[mod] || VIEW_ALIASES[dev] || "";
    if (!targetView) {
      finishDeepLink();
      return;
    }

    const navBtn =
      document.querySelector(`.bottom-nav .nav-btn[data-view="${targetView}"]`) ||
      document.querySelector(`.nav-btn[data-view="${targetView}"]`) ||
      document.querySelector(`[data-nav-view="${targetView}"]`);

    if (!navBtn) {
      if (attempt < 15) global.setTimeout(() => activateTarget(attempt + 1), 120);
      else finishDeepLink();
      return;
    }

    if (!navBtn.classList.contains("active")) {
      navBtn.click();
    }

    if (targetView === "k2" && dev) {
      global.setTimeout(() => {
        if (userCancelled) {
          finishDeepLink();
          return;
        }
        if (!clickK2Device(dev) && attempt < 15) {
          global.setTimeout(() => activateTarget(attempt + 1), 140);
        } else {
          finishDeepLink();
        }
      }, 90);
      return;
    }

    finishDeepLink();
  }

  function boot() {
    global.__sudVitrinDeepLinkActive = true;
    const { mod, dev } = getParams();
    if (!mod && !dev) {
      if (global.SudDeepLink) global.SudDeepLink.markDone();
      return;
    }
    if (global.SudDeepLink && !global.SudDeepLink.claim()) return;

    document.addEventListener("click", (e) => {
      if (!e.isTrusted) return;
      if (e.target?.closest?.(".sud-dock-btn-u, [data-view], .sud-fsb-link[data-tab]")) {
        userCancelled = true;
      }
    }, true);

    global.setTimeout(() => activateTarget(0), 120);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
