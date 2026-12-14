(function (global) {
  "use strict";

  const SYSTEM_PAGES = [
    {
      href: "/ayarlar",
      label: "Ayarlar",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    },
    {
      href: "/kalibrasyon",
      label: "Kalibrasyon",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="20" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="4"/><line x1="12" y1="20" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="4"/><line x1="20" y1="20" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="4"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>',
    },
    {
      href: "/frekanslar",
      label: "Frekanslar",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h3l2.5-6.5L11 18.5l3-11 2.5 7.5 2-3H22"/></svg>',
    },
    {
      href: "/gelisim",
      label: "Gelişim",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="20" x2="20" y2="20"/><rect x="5.5" y="13" width="3" height="7" rx="0.8"/><rect x="10.5" y="9" width="3" height="11" rx="0.8"/><rect x="15.5" y="5" width="3" height="15" rx="0.8"/></svg>',
    },
  ];

  let lastSidePushKey = "";

  function isElActuallyVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = global.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  }

  function isDrawerPinned(el, side) {
    if (!el) return false;
    if (
      el.classList.contains("pinned") ||
      el.classList.contains("is-pinned") ||
      el.dataset.pinned === "1" ||
      el.dataset.pinned === "true" ||
      el.getAttribute("data-pin") === "1"
    ) {
      return true;
    }
    const bCls = `${document.documentElement.className || ""} ${document.body.className || ""}`.toLowerCase();
    if (side && (bCls.includes(`pin-${side}`) || bCls.includes(`pinned-${side}`))) {
      return true;
    }
    const pinBtn = el.querySelector(
      '.sud-dock-pin-u, .pin-btn, .nx-pin-btn, [data-pin], [data-action="pin"], button[title*="sabitle" i], button[title*="pin" i], button[aria-label*="sabitle" i], button[aria-label*="pin" i]'
    );
    if (pinBtn) {
      if (
        pinBtn.classList.contains("active") ||
        pinBtn.classList.contains("pinned") ||
        pinBtn.classList.contains("is-pinned") ||
        pinBtn.getAttribute("aria-pressed") === "true" ||
        pinBtn.dataset.pinned === "1"
      ) {
        return true;
      }
    }
    return false;
  }

  function measurePinnedDrawerEdges() {
    let pinnedLeftEdge = 0;
    let pinnedRightEdge = global.innerWidth;
    let pinnedTopEdge = 0;
    let pinnedBottomEdge = global.innerHeight;
    const vw = global.innerWidth;
    const vh = global.innerHeight;

    if (vw < 860) {
      return { pinnedLeftEdge, pinnedRightEdge, pinnedTopEdge, pinnedBottomEdge };
    }

    const cands = document.querySelectorAll(
      '.sud-edge-unified, .sud-v-drawer, .sud-formal-drawer, .nx-left-drawer, .nx-right-drawer, .nx-top-drawer, .nx-bottom-drawer, [data-drawer], aside[class*="drawer"], [class*="left-drawer"], [class*="right-drawer"], [class*="maestro-drawer"], [class*="maestro-panel"]'
    );
    cands.forEach((el) => {
      if (el.closest(".views") || el.closest('[role="dialog"]') || el.closest(".som-backdrop")) return;
      if (!isElActuallyVisible(el)) return;
      const cs = global.getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "absolute") return;
      const r = el.getBoundingClientRect();
      const comb = `${el.className || ""} ${el.id || ""}`.toLowerCase();

      const isTop = el.classList.contains("sud-edge-top") || el.classList.contains("top") || el.dataset.drawer === "top" || (r.top <= 16 && r.width > vw * 0.50 && r.height < vh * 0.35);
      const isBottom = el.classList.contains("sud-edge-bottom") || el.classList.contains("bottom") || el.dataset.drawer === "bottom" || (r.bottom >= vh - 16 && r.width > vw * 0.50 && r.height < vh * 0.35);
      const isLeft = !isTop && !isBottom && (el.classList.contains("sud-edge-left") || el.classList.contains("left") || el.dataset.drawer === "left" || /left|kullan|acct|formal-drawer/.test(comb) || (r.left <= 36 && r.height >= vh * 0.40));
      const isRight = !isTop && !isBottom && !isLeft && (el.classList.contains("sud-edge-right") || el.classList.contains("right") || el.dataset.drawer === "right" || /right|maestro/.test(comb) || (r.right >= vw - 36 && r.height >= vh * 0.40));

      if (isTop) {
        const pinned = isDrawerPinned(el, "top");
        el.classList.toggle("sud-drawer-pinned", pinned);
        if (pinned && r.bottom > 20) pinnedTopEdge = Math.max(pinnedTopEdge, Math.ceil(r.bottom));
      } else if (isBottom) {
        const pinned = isDrawerPinned(el, "bottom");
        el.classList.toggle("sud-drawer-pinned", pinned);
        if (pinned && r.top < vh - 20) pinnedBottomEdge = Math.min(pinnedBottomEdge, Math.floor(r.top));
      } else if (isLeft && r.width >= 150 && r.width <= vw * 0.50) {
        const pinned = isDrawerPinned(el, "left");
        const visibleOrOpen = pinned && (el.classList.contains("open") || r.right > 80);
        el.classList.toggle("sud-drawer-pinned", visibleOrOpen);
        if (visibleOrOpen) {
          const edge = r.right > 80 ? Math.ceil(r.right) : Math.ceil(r.width) + 12;
          pinnedLeftEdge = Math.max(pinnedLeftEdge, edge);
        }
      } else if (isRight && r.width >= 150 && r.width <= vw * 0.50) {
        const pinned = isDrawerPinned(el, "right");
        const visibleOrOpen = pinned && (el.classList.contains("open") || r.left < vw - 80);
        el.classList.toggle("sud-drawer-pinned", visibleOrOpen);
        if (visibleOrOpen) {
          const edge = r.left < vw - 80 ? Math.floor(r.left) : Math.max(0, vw - Math.ceil(r.width) - 12);
          pinnedRightEdge = Math.min(pinnedRightEdge, edge);
        }
      }
    });

    return { pinnedLeftEdge, pinnedRightEdge, pinnedTopEdge, pinnedBottomEdge };
  }

  function measureSafeInsets() {
    const vw = global.innerWidth;
    const vh = global.innerHeight;
    const edges = measurePinnedDrawerEdges();

    let tabTopEdge = 6;
    let tabBottomEdge = vh - 26;
    let tabLeftEdge = 18;
    let tabRightEdge = vw - 18;

    document.querySelectorAll("button, .edge-tab, .sud-edge-tab, [class*='tab']").forEach((el) => {
      if (!isElActuallyVisible(el)) return;
      const cs = global.getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "sticky") return;
      const txt = (el.textContent || "").trim();
      const r = el.getBoundingClientRect();
      if (r.top <= 8 && r.height <= 42 && r.width <= 220 && /üst\s*panel/i.test(txt)) {
        tabTopEdge = Math.max(tabTopEdge, Math.ceil(r.bottom) + 4);
      }
      if (r.bottom >= vh - 8 && r.height <= 44 && r.width <= 240 && /modüller/i.test(txt)) {
        tabBottomEdge = Math.min(tabBottomEdge, Math.floor(r.top) - 4);
      }
      if (r.left <= 6 && r.width <= 38 && r.height >= 50 && /kullanıc[ıi]|kullan[ıi]m/i.test(txt)) {
        tabLeftEdge = Math.max(tabLeftEdge, Math.ceil(r.right) + 4);
      }
      if (r.right >= vw - 6 && r.width <= 38 && r.height >= 50 && /maestro/i.test(txt)) {
        tabRightEdge = Math.min(tabRightEdge, Math.floor(r.left) - 4);
      }
    });

    const wantLeftEdge = edges.pinnedLeftEdge > 0 ? edges.pinnedLeftEdge + 8 : tabLeftEdge;
    const wantRightEdge = edges.pinnedRightEdge < vw ? edges.pinnedRightEdge - 8 : tabRightEdge;
    const wantTopEdge = edges.pinnedTopEdge > 0 ? edges.pinnedTopEdge + 4 : tabTopEdge;
    const wantBottomEdge = edges.pinnedBottomEdge < vh ? edges.pinnedBottomEdge - 4 : tabBottomEdge;

    // KRITIK: .views kutusunun GERCEK dis kenarlarina (vr.left / vr.right) gore yalnizca ORTUSME FARKINI hesapla (cift itme SIFIR)
    const views = document.querySelector(".views");
    const vr = views ? views.getBoundingClientRect() : { left: 0, right: vw, top: 0 };

    const leftPad = Math.max(10, Math.ceil(wantLeftEdge - vr.left));
    const rightPad = Math.max(10, Math.ceil(vr.right - wantRightEdge));
    const extraTopPad = Math.max(0, Math.ceil(wantTopEdge - vr.top));
    const bottomSafe = Math.max(24, Math.ceil(vh - wantBottomEdge));

    return {
      topSafe: wantTopEdge,
      bottomSafe,
      leftSafe: leftPad,
      rightSafe: rightPad,
      pinnedLeftEdge: edges.pinnedLeftEdge,
      pinnedRightEdge: edges.pinnedRightEdge,
      pinnedLeftWidth: edges.pinnedLeftEdge > 0 ? Math.max(0, Math.ceil(edges.pinnedLeftEdge)) : 0,
      pinnedRightWidth: edges.pinnedRightEdge < vw ? Math.max(0, Math.ceil(vw - edges.pinnedRightEdge)) : 0,
      sidePushKey: `${edges.pinnedLeftEdge}:${edges.pinnedRightEdge}:${edges.pinnedTopEdge}:${edges.pinnedBottomEdge}`,
      headerPinned: edges.pinnedTopEdge > 0,
      extraTopPad,
      isFullscreen: Boolean(document.fullscreenElement || document.webkitFullscreenElement),
    };
  }
  // V48: URL ?mod= ve ?dev= parametresi her zaman localStorage'dan ustundur (AC40 -> view-k2 kesin acilir)
  function applyUrlModOnce() {
    if (global.__sudUrlModUserCancelledV48) return;
    const params = new URLSearchParams(global.location.search || "");
    const mod = (params.get("mod") || params.get("view") || params.get("tab") || "").toLowerCase().trim();
    const dev = (params.get("dev") || "").toLowerCase().trim();
    if (!mod && !dev) return;

    const modMap = {
      oda:     { view: "setup",   rx: /oda\s*&\s*kurulum/i },
      setup:   { view: "setup",   rx: /oda\s*&\s*kurulum/i },
      k1:      { view: "control", rx: /k1\s*rehabilitasyon/i },
      control: { view: "control", rx: /k1\s*rehabilitasyon/i },
      aile:    { view: "media",   rx: /aile\s*sesi/i },
      media:   { view: "media",   rx: /aile\s*sesi/i },
      k2:      { view: "k2",      rx: /k2\s*cihazlar/i },
      ac40:    { view: "k2",      rx: /k2\s*cihazlar/i, subDev: "ac40" },
      ling6:   { view: "k2",      rx: /k2\s*cihazlar/i, subDev: "ling6" },
      vocoder: { view: "k2",      rx: /k2\s*cihazlar/i, subDev: "vocoder" },
      rt60:    { view: "k2",      rx: /k2\s*cihazlar/i, subDev: "rt60" },
      hood:    { view: "k2",      rx: /k2\s*cihazlar/i, subDev: "hood" },
      rgdt:    { view: "k2",      rx: /k2\s*cihazlar/i, subDev: "rgdt" },
      k3:      { view: "k3",      rx: /k3\s*gözlem/i },
      k4:      { view: "k4",      rx: /k4\s*mercek/i },
      k5:      { view: "report",  rx: /k5\s*akademik/i },
      report:  { view: "report",  rx: /k5\s*akademik/i },
      k6:      { view: "k6",      rx: /k6\s*kasa/i },
      admin:   { view: "admin",   rx: /^admin$/i },
    };

    const spec = modMap[mod] || modMap[dev];
    if (!spec) return;

    // SUD-19: vitrin_deeplink.js tekil koordinatoru aktifse veya deep-link tamamlandiysa cift tiklama yarisi yapma
    if (global.__sudVitrinDeepLinkActive) return;
    if (global.SudDeepLink && global.SudDeepLink.isDone()) return;

    if (!global.__sudUrlModBootStartV48) {
      global.__sudUrlModBootStartV48 = Date.now();
      // Kullanici manuel olarak baska bir sekmeye tikladiginda URL kilidini birak
      document.addEventListener("click", (e) => {
        if (!e.isTrusted) return;
        if (e.target?.closest?.(".sud-dock-btn-u, [data-view], .sud-fsb-link[data-tab]")) {
          global.__sudUrlModUserCancelledV48 = true;
        }
      }, true);
    }

    // Ilk 2.6 saniye icinde app.js / localStorage baska sekmeye donerse hedef sekmeyi geri zorla
    if (Date.now() - global.__sudUrlModBootStartV48 > 2600 && global.__sudUrlModDoneV48) {
      return;
    }

    const targetViewEl = document.getElementById(`view-${spec.view}`);
    const isTargetActive = Boolean(targetViewEl && targetViewEl.classList.contains("active"));

    if (!isTargetActive) {
      const allBtns = Array.from(document.querySelectorAll(
        `[data-view="${spec.view}"], .sud-dock-row-u button, .sud-edge-bottom button, nav button`
      ));
      const targetBtn =
        allBtns.find((b) => (b.dataset?.view || "").toLowerCase() === spec.view) ||
        allBtns.find((b) => spec.rx.test((b.textContent || "").trim()));

      if (targetBtn) {
        targetBtn.click();
      } else if (targetViewEl) {
        document.querySelectorAll(".views > section, .views > .view").forEach((v) => v.classList.toggle("active", v === targetViewEl));
      }
    }

    const wantDev = dev || spec.subDev || "";
    if (wantDev && targetViewEl && targetViewEl.classList.contains("active")) {
      const devRxMap = {
        ac40: /AC40\s*Odyometre/i,
        ling6: /Ling\s*6/i,
        vocoder: /CI\s*Vokoder/i,
        rt60: /RT60\s*Yankı/i,
        hood: /Hood\s*Maskeleme/i,
        rgdt: /RGDT\s*Boşluk/i,
      };
      const dRx = devRxMap[wantDev];
      if (dRx) {
        const dBtn = Array.from(targetViewEl.querySelectorAll("button")).find((b) => dRx.test((b.textContent || "").trim()));
        if (dBtn && !dBtn.classList.contains("active") && dBtn.getAttribute("aria-selected") !== "true") {
          dBtn.click();
        }
      }
    }

    if (targetViewEl && targetViewEl.classList.contains("active")) {
      global.__sudUrlModDoneV48 = true;
    } else if (!global.__sudUrlModTimerV48) {
      global.__sudUrlModTimerV48 = global.setTimeout(() => {
        global.__sudUrlModTimerV48 = 0;
        applyUrlModOnce();
      }, 140);
    }
  }

  function relocateK1BottomTabs() {
    const vc = document.getElementById("view-control");
    if (!vc) return;
    Array.from(vc.children).forEach((ch) => {
      if (ch.id === "childStudioMount" || ch.classList.contains("sim3d-chassis")) return;
      const btns = ch.querySelectorAll("button");
      if (btns.length === 2 && /Oyun\s*Stüdyosu|Akustik\s*DSP/i.test(ch.textContent || "")) {
        if (!ch.classList.contains("sud-k1-bottom-tabs")) ch.classList.add("sud-k1-bottom-tabs");
      }
    });
  }

  function compactK1DspCard() {
    const viewCtrl = document.getElementById("view-control");
    if (!viewCtrl) return;
    const cards = Array.from(viewCtrl.querySelectorAll(".card")).filter((c) => !c.closest("#childStudioMount"));
    cards.forEach((card) => {
      if (card.dataset.k1CompactedV34 === "1") return;
      const directFields = Array.from(card.children).filter((ch) => ch.classList && ch.classList.contains("field"));
      const selectFields = directFields.filter(
        (f) => !f.querySelector('input[type="range"]') && (f.querySelector("select") || f.querySelector(".sud-sel-btn-bar"))
      );
      const sliderFields = directFields.filter((f) => Boolean(f.querySelector('input[type="range"]')));

      if (selectFields.length >= 3 && !card.querySelector(".k1-dsp-field-pair")) {
        const pair = document.createElement("div");
        pair.className = "k1-dsp-field-pair";
        selectFields[1].parentNode.insertBefore(pair, selectFields[1]);
        pair.appendChild(selectFields[1]);
        pair.appendChild(selectFields[2]);
      }

      if (sliderFields.length >= 2 && !card.querySelector(".k1-dsp-slider-grid")) {
        const sGrid = document.createElement("div");
        sGrid.className = "k1-dsp-slider-grid";
        sliderFields[0].parentNode.insertBefore(sGrid, sliderFields[0]);
        sliderFields.forEach((sf) => sGrid.appendChild(sf));
      }

      if (selectFields.length >= 2 || sliderFields.length >= 2) {
        card.classList.add("k1-dsp-compact-card");
        card.dataset.k1CompactedV34 = "1";
      }
    });
  }
  function guardRotaryKnobs() {
    document.querySelectorAll('input[type="range"]').forEach((rng) => {
      const row = rng.parentElement;
      if (!row || row.classList.contains("sud-knob-row-safe")) return;
      const knobSibling = Array.from(row.children).find(
        (ch) => ch !== rng && (
          /knob|dial|rotary/i.test(ch.className || "") ||
          ch.querySelector?.('[class*="knob"], [class*="dial"], [class*="rotary"]')
        )
      );
      if (knobSibling) {
        row.classList.add("sud-knob-row-safe");
        knobSibling.classList.add("sud-knob-unit-safe");
      }
    });
  }

// V28: Tum sekmelerde 2x donen dugme sahnesi + kesintisiz tutup-suruklenebilir kaydirma barlari
  function upgradeKnobsAndSliders() {
    function syncRangeFill(rng) {
      const min = rng.min !== "" && Number.isFinite(Number(rng.min)) ? Number(rng.min) : 0;
      const max = rng.max !== "" && Number.isFinite(Number(rng.max)) ? Number(rng.max) : 100;
      const val = Number.isFinite(Number(rng.value)) ? Number(rng.value) : min;
      const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
      rng.style.setProperty("--sud-rng-pct", `${pct.toFixed(2)}%`);
    }

    function bindDraggableRange(rng) {
      if (rng.dataset.sudDragV28 === "1") {
        syncRangeFill(rng);
        return;
      }
      rng.dataset.sudDragV28 = "1";
      rng.classList.add("sud-drag-slider");
      syncRangeFill(rng);

      let dragging = false;

      const setFromClientX = (clientX) => {
        if (rng.disabled) return;
        const r = rng.getBoundingClientRect();
        if (r.width <= 6) return;
        const pad = 11;
        const usable = Math.max(1, r.width - pad * 2);
        const ratio = Math.max(0, Math.min(1, (clientX - (r.left + pad)) / usable));
        const min = rng.min !== "" && Number.isFinite(Number(rng.min)) ? Number(rng.min) : 0;
        const max = rng.max !== "" && Number.isFinite(Number(rng.max)) ? Number(rng.max) : 100;
        const stepRaw = rng.step && rng.step !== "any" ? Number(rng.step) : 1;
        const step = stepRaw > 0 ? stepRaw : 0.01;
        const rawVal = min + ratio * (max - min);
        const snapped = Math.round((rawVal - min) / step) * step + min;
        const clamped = Math.max(min, Math.min(max, snapped));
        const dec = (String(step).split(".")[1] || "").length;
        const nextStr = String(Number(clamped.toFixed(dec)));

        if (String(rng.value) !== nextStr) {
          rng.value = nextStr;
          syncRangeFill(rng);
          rng.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          syncRangeFill(rng);
        }
      };

      rng.addEventListener("pointerdown", (e) => {
        if (rng.disabled) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        dragging = true;
        rng.classList.add("is-dragging");
        try { rng.setPointerCapture(e.pointerId); } catch {}
        setFromClientX(e.clientX);
      });

      rng.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        e.preventDefault();
        setFromClientX(e.clientX);
      });

      const endDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        rng.classList.remove("is-dragging");
        try { rng.releasePointerCapture(e.pointerId); } catch {}
        syncRangeFill(rng);
        rng.dispatchEvent(new Event("change", { bubbles: true }));
      };
      rng.addEventListener("pointerup", endDrag);
      rng.addEventListener("pointercancel", endDrag);
      rng.addEventListener("input", () => syncRangeFill(rng));
      rng.addEventListener("change", () => syncRangeFill(rng));
    }

    function scaleKnobUnit(unit) {
      if (!unit || unit.dataset.sudKnobScaledV28 === "1") return;
      if (!isElActuallyVisible(unit)) return;

      // Dairesel dugme govdesini bul (altindaki "45 dB" metnini disarida birak)
      const candidates = Array.from(
        unit.querySelectorAll('[class*="knob"], [class*="dial"], [class*="rotary"], canvas, svg')
      ).filter((el) => {
        if (el.closest(".sud-knob-stage")) return false;
        const cls = String(el.className?.baseVal ?? el.className ?? "").toLowerCase();
        if (/(val|lbl|label|text|txt|readout|unit|needle|ptr|dot|mark|tick)/.test(cls)) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 24 && r.width <= 68 && Math.abs(r.width - r.height) <= 12;
      });

      let dialEl = null;
      if (candidates.length) {
        // En buyuk dairesel dis kabugu sec (seviye halkasini da kapsar)
        candidates.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
        dialEl = candidates[0];
      } else {
        const ur = unit.getBoundingClientRect();
        if (ur.width >= 24 && ur.width <= 68 && Math.abs(ur.width - ur.height) <= 12) {
          dialEl = unit;
        }
      }

      if (!dialEl || !dialEl.parentNode) return;
      const dr = dialEl.getBoundingClientRect();
      const basePx = Math.round(Math.max(34, Math.min(46, Math.max(dr.width, dr.height))));

      const stage = document.createElement("span");
      stage.className = "sud-knob-stage";
      stage.style.setProperty("--k-base", `${basePx}px`);

      const scaler = document.createElement("span");
      scaler.className = "sud-knob-scaler";

      dialEl.parentNode.insertBefore(stage, dialEl);
      scaler.appendChild(dialEl);
      stage.appendChild(scaler);
      unit.dataset.sudKnobScaledV28 = "1";
    }

    document.querySelectorAll('input[type="range"]').forEach((rng) => {
      bindDraggableRange(rng);

      const row = rng.parentElement;
      if (row) {
        const knobSib = Array.from(row.children).find(
          (ch) => ch !== rng && (
            ch.classList.contains("sud-knob-unit-safe") ||
            /knob|dial|rotary/i.test(ch.className || "") ||
            ch.querySelector?.('[class*="knob"], [class*="dial"], [class*="rotary"]')
          )
        );
        if (knobSib) {
          row.classList.add("sud-knob-row-safe");
          knobSib.classList.add("sud-knob-unit-safe");
          scaleKnobUnit(knobSib);
        }
      }
    });

    // Tek basina (slider'siz) donen dugme varsa onu da 2x yap
    document.querySelectorAll(".sud-knob-unit-safe").forEach((u) => scaleKnobUnit(u));
  }

  // V41: Diff tabanli (sifir gereksiz DOM mutasyonu) esit cihaz alt kenari + kart ici kaydirma + K6 kompakt yerlesim
  function syncDeviceBottomEdges() {
    const views = document.querySelector(".views");
    if (!views || global.innerWidth < 781) return;

    const wantFlexCol = new Set();
    const wantGrow = new Set();
    const wantScrollCard = new Set();
    const wantK6Compact = new Set();

    const activeView = views.querySelector(":scope > section.active, :scope > div.active, :scope > .view.active");
    if (activeView) {
      const txtHead = (activeView.textContent || "").slice(0, 260);
      if (/FIN-06|YEREL\s*KASA|BYO-PayTR/i.test(txtHead) || activeView.id === "view-k6" || activeView.id === "view-kasa") {
        wantK6Compact.add(activeView);
      }

      const bars = Array.from(activeView.querySelectorAll(".sim3d-engrave-bar")).filter(isElActuallyVisible);
      bars.forEach((bar) => {
        let cur = bar.parentElement;
        while (cur && cur !== activeView && cur !== document.body) {
          if (isElActuallyVisible(cur)) wantFlexCol.add(cur);
          cur = cur.parentElement;
        }

        const parent = bar.parentElement;
        if (!parent) return;

        const siblings = Array.from(parent.children).filter((ch) => ch !== bar && isElActuallyVisible(ch));
        const mainContent = siblings.slice().reverse().find(
          (ch) => !ch.matches(".sim3d-top-bezel, .k2-tabs, .k2-subtabs, .sub-tabs, .subtabs, .k1-subnav, .subnav, .tab-bar, [role='tablist']")
        );
        if (!mainContent) return;

        wantGrow.add(mainContent);
        if (!mainContent.closest("#childStudioMount") && mainContent.id !== "childStudioMount") {
          const mcCs = global.getComputedStyle(mainContent);
          if (mcCs.display !== "grid") wantFlexCol.add(mainContent);

          // Aktif alt paneller ve tum ic grid kapsayicilari esnet (K6, K2, K3, K4, K5 dahil)
          const walkContainers = [mainContent];
          mainContent.querySelectorAll("div, section").forEach((node) => {
            if (node.closest("#childStudioMount") || node.closest(".card") || node.classList.contains("card")) return;
            if (!isElActuallyVisible(node)) return;
            if (!node.querySelector(".card")) return;
            walkContainers.push(node);
          });

          walkContainers.forEach((box) => {
            const cs = global.getComputedStyle(box);
            const visKids = Array.from(box.children).filter(isElActuallyVisible);
            const hasDirectCards = visKids.some((c) => c.classList && c.classList.contains("card"));
            const hasNonCardSibs = visKids.some((c) => !(c.classList && c.classList.contains("card")));
            // KRITIK V56 FIX: Hem .card hem de non-.card kardesi olan kapsayiciya .sud-grow-fill verme
            // (aksi halde .sud-grow-fill > .card { height: 100% !important } kardesini 0px'e ezer ve salinima yol acar)
            if (hasDirectCards && hasNonCardSibs && cs.display !== "grid") {
              wantFlexCol.add(box);
              return;
            }
            if (cs.display === "grid" || hasDirectCards || box.matches(".grid-2, .two-col, .dsp-grid, .k2-grid, .k6-grid, .tab-panel.active, .sub-panel.active, .k6-panel.active")) {
              wantGrow.add(box);
              if (cs.display !== "grid") wantFlexCol.add(box);
            }
          });

          mainContent.querySelectorAll(".card").forEach((card) => {
            if (card.closest("#childStudioMount") || !isElActuallyVisible(card)) return;
            wantScrollCard.add(card);
          });
        }
      });
    }

    const applySetClass = (cls, targetSet) => {
      views.querySelectorAll("." + cls).forEach((el) => {
        if (!targetSet.has(el)) el.classList.remove(cls);
      });
      targetSet.forEach((el) => {
        if (!el.classList.contains(cls)) el.classList.add(cls);
      });
    };

    applySetClass("sud-flex-col-fill", wantFlexCol);
    applySetClass("sud-grow-fill", wantGrow);
    applySetClass("sud-scroll-card", wantScrollCard);
    applySetClass("sud-k6-compact", wantK6Compact);
  }
  // Modallar dahil tum acilir secim listelerini LED'siz 3B AC40 dokulu butonlara cevir
  function upgradeAllSelectsToButtons() {
    function splitOptLabel(rawText, isRgdt) {
      const clean = String(rawText || "").replace(/\s+/g, " ").trim();
      if (!isRgdt) return { main: clean, sub: "" };
      const msMatch = clean.match(/(\d+(?:[.,]\d+)?\s*ms)\b/i);
      const sub = msMatch ? msMatch[1].replace(",", ".") : "";
      const main = clean
        .replace(/\(\s*\d+(?:[.,]\d+)?\s*ms\s*\)/ig, "")
        .replace(/[—–\-|·]\s*\d+(?:[.,]\d+)?\s*ms/ig, "")
        .replace(/\s+\d+(?:[.,]\d+)?\s*ms$/ig, "")
        .trim();
      let finalSub = sub;
      if (!finalSub) {
        const low = main.toLowerCase();
        if (/^(500|1000|2000|4000)\s*hz/.test(low)) finalSub = "17 ms";
        else if (/geni[sş]|t[iı]k|click/.test(low)) finalSub = "2.5 ms";
      }
      return { main: main || clean, sub: finalSub };
    }

    function hideCustomSiblings(sel, anchorParent) {
      const p = sel.parentElement;
      if (p && p !== anchorParent) {
        p.classList.add("sud-sel-hidden-orig");
        return;
      }
      if (!p) return;
      Array.from(p.children).forEach((ch) => {
        if (ch === sel || ch.classList.contains("sud-sel-btn-bar") || ch.tagName === "LABEL") return;
        const cls = String(ch.className || "").toLowerCase();
        const role = String(ch.getAttribute("role") || "").toLowerCase();
        if (/select|dropdown|dd-|listbox|combobox|custom-sel|picker/.test(cls) || role === "combobox" || role === "listbox" || ch.hasAttribute("aria-haspopup")) {
          ch.classList.add("sud-sel-hidden-orig");
        }
      });
    }

    // 1) Tum native <select> ogeleri (konsol + AC40 Ek Modul ve diger modallar dahil)
    document.querySelectorAll("select").forEach((sel) => {
      if (sel.closest("#childStudioMount") && sel.id === "csSourceSel") return;
      if (sel.hasAttribute("data-keep-select")) return;
      const opts = Array.from(sel.options || []);
      if (opts.length < 2 || opts.length > 24) return;

      const parent = sel.parentElement;
      const isWrapped = Boolean(
        parent && !parent.classList.contains("field") &&
        /select|dropdown|picker|combo|dd-/i.test(parent.className || "")
      );
      const insertAfterEl = isWrapped ? parent : sel;
      const hostParent = insertAfterEl.parentElement;
      if (!hostParent) return;

      const sig = opts.map((o) => `${o.value}=${(o.textContent || "").trim()}`).join("|");
      const uid = sel.dataset.sudSelUid || `sel_${Math.random().toString(36).slice(2, 9)}`;
      sel.dataset.sudSelUid = uid;

      const existingBar = hostParent.querySelector(`:scope > .sud-sel-btn-bar[data-for-sel="${uid}"]`);
      if (sel.dataset.sudBtnSig === sig && existingBar) {
        sel.classList.add("sud-sel-hidden-orig");
        hideCustomSiblings(sel, hostParent);
        const cur = sel.value;
        const isDis = Boolean(sel.disabled);
        existingBar.querySelectorAll(".sud-sel-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.val === cur);
          b.disabled = isDis;
        });
        return;
      }

      if (existingBar) existingBar.remove();
      sel.dataset.sudBtnSig = sig;
      sel.classList.add("sud-sel-hidden-orig");
      hideCustomSiblings(sel, hostParent);

      const joined = opts.map((o) => (o.textContent || "").trim()).join(" | ");
      const isRgdt = opts.length === 5 && /500\s*hz/i.test(joined) && /1000\s*hz/i.test(joined) && /geni[sş]\s*bant|t[iı]k/i.test(joined);

      const bar = document.createElement("div");
      bar.className = "sud-sel-btn-bar" + (isRgdt ? " is-rgdt-5" : "") + (opts.length > 8 ? " is-scroll" : "");
      bar.dataset.forSel = uid;
      bar.setAttribute("role", "group");

      const syncBtns = () => {
        const cur = sel.value;
        const isDis = Boolean(sel.disabled);
        bar.querySelectorAll(".sud-sel-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.val === cur);
          b.disabled = isDis;
        });
      };

      opts.forEach((opt) => {
        const { main, sub } = splitOptLabel(opt.textContent || opt.value, isRgdt);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sud-sel-btn";
        btn.dataset.val = opt.value;
        btn.title = (opt.textContent || opt.value).trim();
        btn.innerHTML =
          `<span class="sud-sel-lbl">${main}</span>` +
          (sub ? `<small class="sud-sel-sub">${sub}</small>` : "");
        btn.addEventListener("click", () => {
          if (sel.disabled) return;
          if (sel.value !== opt.value) {
            sel.value = opt.value;
            sel.dispatchEvent(new Event("input", { bubbles: true }));
            sel.dispatchEvent(new Event("change", { bubbles: true }));
          }
          syncBtns();
        });
        bar.appendChild(btn);
      });

      insertAfterEl.insertAdjacentElement("afterend", bar);
      if (sel.dataset.sudBoundChange !== "1") {
        sel.dataset.sudBoundChange = "1";
        sel.addEventListener("change", syncBtns);
      }
      syncBtns();
    });

    // 2) RGDT 1 Ses (Tek) & 2 Ses (Cift) derin 3B dokulu pedler (LED yok)
    document.querySelectorAll(".views button").forEach((btn) => {
      if (btn.closest(".sud-sel-btn-bar")) return;
      const txt = (btn.textContent || "").trim();
      if (/^1\s*ses\b/i.test(txt) || /^2\s*ses\b/i.test(txt)) {
        if (!btn.classList.contains("sud-rgdt-choice-btn")) btn.classList.add("sud-rgdt-choice-btn");
      }
      // Onceki v25'ten kalan LED sinifini kaldir
      if (btn.classList.contains("sud-freq-led-btn")) btn.classList.remove("sud-freq-led-btn");
    });
  }

  function injectConsoleSystemButtons() {
    if (!document.getElementById("sudKonsolTopSysLinks")) {
      const pasifLink = document.querySelector('a[href="/sunum/pasif-akustik"], a[href*="pasif-akustik"]');
      if (pasifLink && pasifLink.parentElement) {
        const wrap = document.createElement("span");
        wrap.id = "sudKonsolTopSysLinks";
        wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-left:4px;";
        wrap.innerHTML = SYSTEM_PAGES.map(
          (p) => `· <a href="${p.href}" style="color:inherit;text-decoration:none;font-weight:600;">${p.label}</a>`
        ).join(" ");
        pasifLink.insertAdjacentElement("afterend", wrap);
      }
    }

    // V41: Alttaki tum modul & sistem butonlari (sifir gereksiz insertBefore + kesin tiklama garantisi)
    const k6Btn = Array.from(document.querySelectorAll(".bottom-nav button, .bottom-nav a")).find(
      (el) => !el.closest("#sudCommandDeck") && /k6\s*kasa/i.test((el.textContent || "").trim())
    );
    if (k6Btn && k6Btn.parentElement && !k6Btn.closest("#sudCommandDeck")) {
      const dockRow = k6Btn.parentElement;
      if (!dockRow.classList.contains("sud-dock-row-u")) {
        dockRow.classList.add("sud-dock-row-u");
      }

      // V56 PARITY: Konsol alt cubuguna da en sola "Ana Sayfa" dugmesi ekle (tum sayfalarda birebir ayni alt bar)
      if (!document.getElementById("sudKonsolDockHomeBtn")) {
        const homeA = document.createElement("a");
        homeA.id = "sudKonsolDockHomeBtn";
        homeA.className = "sud-dock-sys-btn sud-dock-btn-u";
        homeA.href = "/";
        homeA.dataset.sudNav = "/";
        homeA.title = "Ana Sayfa (Vitrin)";
        homeA.innerHTML =
          '<span class="sud-dock-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg></span>' +
          '<span class="sud-dock-lbl">Ana Sayfa</span>';
        ["pointerdown", "mousedown"].forEach((evName) => {
          homeA.addEventListener(evName, (e) => e.stopPropagation(), true);
        });
        homeA.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (e.ctrlKey || e.metaKey || e.shiftKey) global.open("/", "_blank", "noopener");
          else global.location.assign("/");
        }, true);
        dockRow.insertBefore(homeA, dockRow.firstChild);
      }

      let sep = document.getElementById("sudKonsolDockSysGroup");
      if (!sep) {
        sep = document.createElement("div");
        sep.id = "sudKonsolDockSysGroup";
        sep.className = "sud-dock-sys-group";
        dockRow.appendChild(sep);
      }
      if (sep.dataset.sudIconsV32 !== "1") {
        sep.dataset.sudIconsV32 = "1";
        sep.innerHTML = SYSTEM_PAGES.map(
          (p) =>
            `<a class="sud-dock-sys-btn sud-dock-btn-u" href="${p.href}" data-sud-nav="${p.href}" title="${p.label} sayfasını aç">` +
            `<span class="sud-dock-ico" aria-hidden="true">${p.svg}</span>` +
            `<span class="sud-dock-lbl">${p.label}</span>` +
            `</a>`
        ).join("");
      }

      if (sep.dataset.sudClickBoundV41 !== "1") {
        sep.dataset.sudClickBoundV41 = "1";
        ["pointerdown", "mousedown"].forEach((evName) => {
          sep.addEventListener(evName, (e) => {
            if (e.target?.closest?.("a.sud-dock-sys-btn[href]")) e.stopPropagation();
          }, true);
        });
        sep.addEventListener("click", (e) => {
          const link = e.target?.closest?.("a.sud-dock-sys-btn[href]");
          if (!link) return;
          const href = link.getAttribute("href");
          if (!href) return;
          e.preventDefault();
          e.stopPropagation();
          if (e.ctrlKey || e.metaKey || e.shiftKey) {
            global.open(href, "_blank", "noopener");
          } else {
            global.location.assign(href);
          }
        }, true);
      }

      const allDockItems = Array.from(dockRow.querySelectorAll(":scope > button, :scope > a, #sudKonsolDockSysGroup > a"));
      allDockItems.forEach((btn) => {
        const txt = (btn.textContent || "").trim();
        const isPin = !txt || txt.length <= 2 || /sabitle|pin/i.test(btn.title || btn.getAttribute("aria-label") || "");
        if (isPin) {
          if (!btn.classList.contains("sud-dock-pin-u")) btn.classList.add("sud-dock-pin-u");
          // KRITIK FIX: Zaten pin'in hemen onundeyse DOM'dan sokup takma (aksi halde click iptal olur)
          if (btn.parentElement === dockRow && sep.parentElement === dockRow && sep.nextElementSibling !== btn) {
            dockRow.insertBefore(sep, btn);
          }
          return;
        }
        if (!btn.classList.contains("sud-dock-btn-u")) btn.classList.add("sud-dock-btn-u");
        const svg = btn.querySelector("svg");
        if (svg) {
          if (svg.hasAttribute("width")) svg.removeAttribute("width");
          if (svg.hasAttribute("height")) svg.removeAttribute("height");
        }
      });
    }

    // V31: Sol cekmeceyi 1._NexTR.html duzeninde resmi, dokulu akordiyon menuye donustur
    const leftDrawer = document.querySelector(
      ".nx-left-drawer, #leftDrawer, [data-drawer='left'], [id*='leftDrawer'], [class*='left-drawer']"
    );
    if (!leftDrawer || leftDrawer.dataset.sudFormalV31 === "1") return;
    leftDrawer.dataset.sudFormalV31 = "1";
    leftDrawer.classList.add("sud-formal-drawer");

    // Eski emojili 2 sutunlu kutu varsa kaldir
    const oldBox = leftDrawer.querySelector("#sudKonsolLeftSysMenu");
    if (oldBox) oldBox.remove();

    const bodyHost = leftDrawer.querySelector(".drawer-body, .nx-drawer-body") || leftDrawer;

    // Mevcut hesap / tema / tam ekran elemanlarini kaybetmeden topla
    const existingAccountEls = [];
    const existingScreenEls = [];
    const drawerChildren = Array.from(bodyHost.children);
    drawerChildren.forEach((ch, idx) => {
      if (idx === 0 && bodyHost === leftDrawer && /kullanıcı|hesap/i.test(ch.textContent || "") && ch.querySelector("button")) {
        return; // Ust baslik ve pin dugmesine dokunma
      }
      if (ch.classList.contains("sud-fsb-root")) return;
      const txt = (ch.textContent || "").toLowerCase();
      if (/metalik kabuk|tam ekran|f11|\bpanel\b.*\bkoyu\b/.test(txt)) {
        existingScreenEls.push(ch);
      } else {
        existingAccountEls.push(ch);
      }
    });

    const ownerName = (document.getElementById("audiologistName")?.value || document.getElementById("inpAudiologist")?.value || "Ody. Öğr. Sude CENĞİZ").trim();

    function clickConsoleTab(rx) {
      const target = Array.from(document.querySelectorAll("button, a")).find((el) => {
        if (leftDrawer.contains(el)) return false;
        return rx.test((el.textContent || "").trim());
      });
      if (target) target.click();
    }

    const root = document.createElement("div");
    root.className = "sud-fsb-root";
    root.innerHTML = `
      <div class="sud-fsb-header">
        <div class="sud-fsb-emblem-row">
          <div class="sud-fsb-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <rect x="4" y="4" width="16" height="16"></rect>
              <rect x="4" y="4" width="16" height="16" transform="rotate(45 12 12)"></rect>
              <circle cx="12" cy="12" r="2"></circle>
            </svg>
          </div>
          <div class="sud-fsb-meta">
            <div style="min-width:0;">
              <span class="sud-fsb-role">Sudeloji · Odyoloji Platformu</span>
              <span class="sud-fsb-name">${ownerName}</span>
            </div>
            <span class="sud-fsb-ver">v2.5</span>
          </div>
        </div>
        <input type="text" class="sud-fsb-search" placeholder="Menü ve modül ara..." aria-label="Menüde ara" />
        <div class="sud-fsb-filters">
          <button type="button" class="sud-fsb-fbtn active" data-fgrp="Tumu">Tümü</button>
          <button type="button" class="sud-fsb-fbtn" data-fgrp="Klinik">Klinik</button>
          <button type="button" class="sud-fsb-fbtn" data-fgrp="Sistem">Sistem</button>
        </div>
      </div>

      <div class="sud-fsb-list">
        <div class="sud-fsb-grp" data-tags="Tumu Klinik">
          <button type="button" class="sud-fsb-cat"><span>1. Klinik Modüller</span><span class="sud-fsb-pm">−</span></button>
          <ul class="sud-fsb-items open">
            <li><button type="button" class="sud-fsb-link" data-tab="oda"><span class="sud-fsb-num">01</span>Oda ve Vaka Kurulumu</button></li>
            <li><button type="button" class="sud-fsb-link" data-tab="k1"><span class="sud-fsb-num">02</span>K1 Pediatrik Rehabilitasyon</button></li>
            <li><button type="button" class="sud-fsb-link" data-tab="aile"><span class="sud-fsb-num">03</span>Aile Sesi ve Medya Arşivi</button></li>
            <li><button type="button" class="sud-fsb-link" data-tab="k2"><span class="sud-fsb-num">04</span>K2 AC40 Klinik Cihazlar</button></li>
            <li><button type="button" class="sud-fsb-link" data-tab="k3"><span class="sud-fsb-num">05</span>K3 Optik Gözlem ve VRA</button></li>
            <li><button type="button" class="sud-fsb-link" data-tab="k4"><span class="sud-fsb-num">06</span>K4 Pasif Akustik Mercek</button></li>
            <li><button type="button" class="sud-fsb-link" data-tab="k5"><span class="sud-fsb-num">07</span>K5 Akademik Analiz ve BEP</button></li>
            <li><button type="button" class="sud-fsb-link" data-tab="k6"><span class="sud-fsb-num">08</span>K6 Yerel Kasa ve Tahsilat</button></li>
          </ul>
        </div>

        <div class="sud-fsb-grp" data-tags="Tumu Sistem Klinik">
          <button type="button" class="sud-fsb-cat"><span>2. Kalibrasyon ve Ayarlar</span><span class="sud-fsb-pm">+</span></button>
          <ul class="sud-fsb-items">
            <li><a class="sud-fsb-link" href="/kalibrasyon"><span class="sud-fsb-num">09</span>Kalibrasyon Merkezi</a></li>
            <li><a class="sud-fsb-link" href="/frekanslar"><span class="sud-fsb-num">10</span>11 Frekans Ofset Matrisi</a></li>
            <li><a class="sud-fsb-link" href="/ayarlar"><span class="sud-fsb-num">11</span>Merkezi Site Ayarları</a></li>
          </ul>
        </div>

        <div class="sud-fsb-grp" data-tags="Tumu Klinik Sistem">
          <button type="button" class="sud-fsb-cat"><span>3. Akademik ve Raporlar</span><span class="sud-fsb-pm">+</span></button>
          <ul class="sud-fsb-items">
            <li><a class="sud-fsb-link" href="/"><span class="sud-fsb-num">12</span>Portal Ana Sayfası</a></li>
            <li><a class="sud-fsb-link" href="/gelisim"><span class="sud-fsb-num">13</span>Vaka Gelişim Raporu</a></li>
            <li><a class="sud-fsb-link" href="/profil"><span class="sud-fsb-num">14</span>Öğrenci ve Akademik Profil</a></li>
            <li><a class="sud-fsb-link" href="/sunum/pasif-akustik"><span class="sud-fsb-num">15</span>Pasif Akustik Mercek Sunumu</a></li>
          </ul>
        </div>

        <div class="sud-fsb-grp" data-tags="Tumu Sistem">
          <button type="button" class="sud-fsb-cat"><span>4. Hesap, Rol ve Lisans</span><span class="sud-fsb-pm">+</span></button>
          <div class="sud-fsb-items"><div class="sud-fsb-slot" id="sudFsbAccSlot"></div></div>
        </div>

        <div class="sud-fsb-grp" data-tags="Tumu Sistem">
          <button type="button" class="sud-fsb-cat"><span>5. Görünüm ve Ekran</span><span class="sud-fsb-pm">+</span></button>
          <div class="sud-fsb-items"><div class="sud-fsb-slot" id="sudFsbScrSlot"></div></div>
        </div>
      </div>
    `;

    const accSlot = root.querySelector("#sudFsbAccSlot");
    const scrSlot = root.querySelector("#sudFsbScrSlot");
    existingAccountEls.forEach((el) => accSlot.appendChild(el));
    existingScreenEls.forEach((el) => scrSlot.appendChild(el));

    bodyHost.appendChild(root);

    // Akordiyon ac/kapa (tek aktif kategori)
    root.querySelectorAll(".sud-fsb-cat").forEach((btn) => {
      btn.addEventListener("click", () => {
        const panel = btn.nextElementSibling;
        const isOpen = panel.classList.contains("open");
        root.querySelectorAll(".sud-fsb-items").forEach((p) => p.classList.remove("open"));
        root.querySelectorAll(".sud-fsb-cat .sud-fsb-pm").forEach((s) => { s.textContent = "+"; });
        if (!isOpen) {
          panel.classList.add("open");
          btn.querySelector(".sud-fsb-pm").textContent = "−";
        }
      });
    });

    // 3'lu filtre (Tumu / Klinik / Sistem)
    root.querySelectorAll(".sud-fsb-fbtn").forEach((fb) => {
      fb.addEventListener("click", () => {
        const key = fb.dataset.fgrp;
        root.querySelectorAll(".sud-fsb-fbtn").forEach((x) => x.classList.toggle("active", x === fb));
        root.querySelectorAll(".sud-fsb-grp").forEach((g) => {
          const tags = (g.dataset.tags || "").split(/\s+/);
          g.style.display = tags.includes(key) ? "block" : "none";
        });
      });
    });

    // Canli arama
    const srch = root.querySelector(".sud-fsb-search");
    srch.addEventListener("input", () => {
      const q = (srch.value || "").trim().toLocaleLowerCase("tr-TR");
      root.querySelectorAll(".sud-fsb-grp").forEach((g) => {
        const lis = g.querySelectorAll("li");
        if (!lis.length) return;
        let hit = 0;
        lis.forEach((li) => {
          const ok = !q || (li.textContent || "").toLocaleLowerCase("tr-TR").includes(q);
          li.style.display = ok ? "block" : "none";
          if (ok) hit += 1;
        });
        if (q) {
          g.style.display = hit > 0 ? "block" : "none";
          const ul = g.querySelector(".sud-fsb-items");
          const pm = g.querySelector(".sud-fsb-pm");
          if (ul) ul.classList.toggle("open", hit > 0);
          if (pm) pm.textContent = hit > 0 ? "−" : "+";
        } else {
          g.style.display = "block";
        }
      });
    });

    // Klinik modul gecisleri
    const tabMap = {
      oda: /oda\s*&\s*kurulum/i,
      k1: /k1\s*rehabilitasyon/i,
      aile: /aile\s*sesi/i,
      k2: /k2\s*cihazlar/i,
      k3: /k3\s*gözlem/i,
      k4: /k4\s*mercek/i,
      k5: /k5\s*akademik/i,
      k6: /k6\s*kasa/i,
    };
    root.querySelectorAll("[data-tab]").forEach((b) => {
      b.addEventListener("click", () => {
        const rx = tabMap[b.dataset.tab];
        if (rx) clickConsoleTab(rx);
        root.querySelectorAll(".sud-fsb-link").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
      });
    });
  }
  // V33: 4 kenar cekmecesini (Ust / Alt / Sol / Sag Maestro AI) ve kulakciklarini tek tip doku + 1px cizgiye esitle
  function unifyAllEdgePanels() {
    const vw = global.innerWidth;
    const vh = global.innerHeight;

    // 1) Ust Panel / Topbar
    document.querySelectorAll(
      "header, .topbar, .nx-topbar, .nx-top-bar, .nx-top-drawer, .nx-header, .nx-header-wrap, #topDrawer"
    ).forEach((el) => {
      if (el.id === "sudInstrumentLcd" || el.closest(".views") || el.closest(".baskent-portal-header")) return;
      el.classList.add("sud-edge-unified", "sud-edge-top");
    });

    // 2) Alt Cekmece (Moduller)
    const k6 = Array.from(document.querySelectorAll("button, a")).find((el) => /k6\s*kasa/i.test((el.textContent || "").trim()));
    if (k6) {
      let cur = k6.parentElement;
      for (let i = 0; i < 4 && cur && cur !== document.body; i++) {
        const cs = global.getComputedStyle(cur);
        if (cs.position === "fixed" || cs.position === "sticky" || /drawer|dock|bottom/i.test(cur.className || cur.id || "")) {
          cur.classList.add("sud-edge-unified", "sud-edge-bottom");
          break;
        }
        cur = cur.parentElement;
      }
    }
    document.querySelectorAll(".nx-bottom-drawer, .bottom-drawer, #bottomDrawer, [data-drawer='bottom']").forEach((el) => {
      el.classList.add("sud-edge-unified", "sud-edge-bottom");
    });

    // 3) Sol & Sag (Maestro AI) Cekmeceler
    const sideCands = document.querySelectorAll(
      ".sud-formal-drawer, .nx-left-drawer, .nx-right-drawer, #leftDrawer, #rightDrawer, #maestroDrawer, [data-drawer='left'], [data-drawer='right'], [class*='left-drawer'], [class*='right-drawer'], [class*='maestro-drawer'], [class*='maestro-panel'], aside[class*='drawer'], aside[id*='maestro'], aside[id*='Maestro']"
    );
    sideCands.forEach((el) => {
      if (el.closest(".views")) return;
      const clsId = `${el.className || ""} ${el.id || ""}`.toLowerCase();
      el.classList.add("sud-edge-unified");
      if (/left|kullan|acct|user|formal-drawer/.test(clsId)) {
        el.classList.add("sud-edge-left");
      } else if (/right|maestro/.test(clsId)) {
        el.classList.add("sud-edge-right");
      } else {
        const r = el.getBoundingClientRect();
        if (r.width > 120) {
          el.classList.add(r.left < vw / 2 ? "sud-edge-left" : "sud-edge-right");
        }
      }
    });

    // 4) 4 Kenar Kulakcigi (Ust Panel / Moduller / Kullanim / Maestro AI)
    document.querySelectorAll("button, .edge-tab, .sud-edge-tab, [class*='edge-tab'], [class*='drawer-tab']").forEach((el) => {
      if (el.closest(".views")) return;
      const cs = global.getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "sticky") return;
      const txt = (el.textContent || "").trim();
      const r = el.getBoundingClientRect();
      if (txt.length > 0 && txt.length <= 24 && /^(?:[⌄⌃^«»‹›<>v\s]*)(üst\s*panel|modüller|kullanıc[ıi]|kullan[ıi]m|maestro\s*ai)(?:[⌄⌃^«»‹›<>v\s]*)$/i.test(txt)) {
        if (r.width <= 240 && r.height <= 180) {
          el.classList.add("sud-edge-tab-unified");
        }
      }
    });
  }

  function syncAllViewsLayout() {
    const views = document.querySelector(".views");
    if (!views || global.innerWidth < 781) {
      document.documentElement.removeAttribute("data-fit-density");
      return;
    }

    const m = measureSafeInsets();
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--sud-top-safe", `${m.topSafe}px`);
    rootStyle.setProperty("--sud-bottom-safe", `${m.bottomSafe}px`);
    rootStyle.setProperty("--sud-left-safe", `${m.leftSafe}px`);
    rootStyle.setProperty("--sud-right-safe", `${m.rightSafe}px`);
    rootStyle.setProperty("--sud-extra-top", `${m.extraTopPad}px`);

    document.documentElement.dataset.headerPinned = m.headerPinned ? "1" : "0";
    document.documentElement.dataset.fullscreen = m.isFullscreen ? "1" : "0";

    unifyAllEdgePanels();
    if (document.documentElement.getAttribute("data-sud-lcd") === "1") {
      views.style.removeProperty("padding-top");
      views.style.removeProperty("padding-left");
      views.style.removeProperty("padding-right");
      const pinR = m.pinnedRightWidth || 0;
      const pinL = m.pinnedLeftWidth || 0;
      rootStyle.setProperty("--sud-pin-right", `${pinR}px`);
      rootStyle.setProperty("--sud-pin-left", `${pinL}px`);
      if (pinR > 0 || pinL > 0) document.documentElement.setAttribute("data-sud-pinned-active", "1");
      else document.documentElement.removeAttribute("data-sud-pinned-active");
    } else {
      if (m.extraTopPad > 0) views.style.setProperty("padding-top", `${m.extraTopPad}px`, "important");
      else views.style.removeProperty("padding-top");
      views.style.setProperty("padding-left", `${m.leftSafe}px`, "important");
      views.style.setProperty("padding-right", `${m.rightSafe}px`, "important");
    }

    // Ust ve alt cekmeceleri pinli sol/sag panellerle cift itme yapmadan tam hizala
    const vwNow = global.innerWidth;
    document.querySelectorAll(".sud-edge-top, .sud-edge-bottom").forEach((bar) => {
      if (bar.id === "sudInstrumentLcd") {
        bar.style.removeProperty("padding-left");
        bar.style.removeProperty("padding-right");
        return;
      }
      const br = bar.getBoundingClientRect();
      const ovL = m.pinnedLeftEdge > 0 ? Math.max(0, Math.ceil(m.pinnedLeftEdge - br.left)) : 0;
      const ovR = m.pinnedRightEdge < vwNow ? Math.max(0, Math.ceil(br.right - m.pinnedRightEdge)) : 0;
      if (ovL > 0) bar.style.setProperty("padding-left", `${ovL + 8}px`, "important");
      else bar.style.removeProperty("padding-left");
      if (ovR > 0) bar.style.setProperty("padding-right", `${ovR + 8}px`, "important");
      else bar.style.removeProperty("padding-right");
    });

    // Yan panel (Maestro AI / Kullanim) acilip kapandiginda grafikleri yeniden ciz
    if (m.sidePushKey !== lastSidePushKey) {
      lastSidePushKey = m.sidePushKey;
      try {
        global.dispatchEvent(new CustomEvent("sud:sideLayoutChanged", { detail: { left: m.leftSafe, right: m.rightSafe } }));
      } catch {}
    }

    const activeView = views.querySelector(":scope > section.active, :scope > div.active, :scope > .view.active");
    if (!activeView) return;

    const vRect = activeView.getBoundingClientRect();
    const availH = Math.max(400, Math.floor(global.innerHeight - Math.max(0, Math.round(vRect.top)) - m.bottomSafe));
    rootStyle.setProperty("--sud-avail-h", `${availH}px`);

    syncDeviceBottomEdges();

    const checkOverflow = () => activeView.scrollHeight > activeView.clientHeight + 4;
    document.documentElement.setAttribute("data-fit-density", "normal");
    void activeView.offsetHeight;
    if (checkOverflow()) {
      document.documentElement.setAttribute("data-fit-density", "compact");
      void activeView.offsetHeight;
      if (checkOverflow()) {
        document.documentElement.setAttribute("data-fit-density", "ultra");
      }
    }
  }

  function init() {
    let mo = null;

    const runSyncBody = () => {
      relocateK1BottomTabs();
      compactK1DspCard();
      guardRotaryKnobs();
      upgradeKnobsAndSliders();
      upgradeAllSelectsToButtons();
      injectConsoleSystemButtons();
      applyUrlModOnce();
      syncAllViewsLayout();
    };

    const runSyncPass = () => {
      try {
        if (global.SudDomScheduler) {
          global.SudDomScheduler.runSilently(runSyncBody);
        } else {
          runSyncBody();
        }
      } finally {
        if (mo) {
          try { mo.takeRecords(); } catch {}
        }
      }
    };

    runSyncPass();

    let bootRevealed = false;
    const revealBoot = () => {
      if (bootRevealed) return;
      bootRevealed = true;
      runSyncPass();
      global.requestAnimationFrame(() => {
        global.requestAnimationFrame(() => {
          document.documentElement.removeAttribute("data-sud-booting");
        });
      });
    };
    if (document.readyState === "complete") {
      global.setTimeout(revealBoot, 90);
    } else {
      global.addEventListener("load", () => global.setTimeout(revealBoot, 90), { once: true });
    }

    let rafId = 0;
    const schedule = () => {
      if (rafId) return;
      rafId = global.requestAnimationFrame(() => {
        rafId = 0;
        runSyncPass();
      });
    };

    global.addEventListener("resize", schedule, { passive: true });
    document.addEventListener("fullscreenchange", () => { schedule(); global.setTimeout(schedule, 150); });
    document.addEventListener("webkitfullscreenchange", () => { schedule(); global.setTimeout(schedule, 150); });
    document.addEventListener("transitionend", schedule, true);
    document.addEventListener("click", (e) => {
      if (e.target?.closest?.("#sudKonsolDockSysGroup")) return;
      schedule();
      global.setTimeout(schedule, 120);
      global.setTimeout(schedule, 320);
    }, true);

    if (typeof global.ResizeObserver === "function") {
      const ro = new ResizeObserver(schedule);
      const topbar = document.querySelector("header, .topbar, .nx-topbar, .nx-header");
      if (topbar) ro.observe(topbar);
      const views = document.querySelector(".views");
      if (views) ro.observe(views);
    }

    // SUD-19: 120 ms debounced tekil SudDomScheduler uzerinden dinle
    if (global.SudDomScheduler) {
      global.SudDomScheduler.register("viewport_fit", schedule);
    } else if (typeof global.MutationObserver === "function") {
      mo = new MutationObserver(schedule);
      mo.observe(document.body, { attributes: true, childList: true, subtree: true, attributeFilter: ["class", "style", "hidden"] });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  global.SudViewportFit = { sync: syncAllViewsLayout };
})(window);

/* SUDELOJI V49 — KONSOL SOL MENU & MAESTRO AI BASLIGINA GERCEK SUDELOJI LOGOSU */
(function (global) {
  "use strict";

  if (global.__sudConsoleBrandLogosV49) return;
  global.__sudConsoleBrandLogosV49 = true;

  const RAW_LOGO_HTML = "<img src=\"/static/img/logo_sudeloji.png?v=logo9\" alt=\"Sudeloji\" style=\"width:100%;height:100%;object-fit:contain;display:block;\" />";

  function makeLogoMarkup(uid) {
    return RAW_LOGO_HTML
      .replace(/\bid=(["'])([^"']+)\1/g, (_, q, id) => `id=${q}${id}_${uid}${q}`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${id}_${uid})`)
      .replace(/xlink:href=(["'])#([^"']+)\1/g, (_, q, id) => `xlink:href=${q}#${id}_${uid}${q}`)
      .replace(/\bhref=(["'])#([^"']+)\1/g, (_, q, id) => `href=${q}#${id}_${uid}${q}`);
  }

  function applyConsoleLogos() {
    // 1) Konsol Sol Menu (Kullanici & Hesap) amblem kutusuna Sudeloji logosu
    const leftEmblem = document.querySelector(".sud-fsb-emblem");
    if (leftEmblem && leftEmblem.dataset.sudLogoV49 !== "1") {
      leftEmblem.dataset.sudLogoV49 = "1";
      leftEmblem.classList.add("has-brand-logo");
      leftEmblem.innerHTML = `<span class="sud-brand-logo-slot sud-logo-30" aria-hidden="true">${makeLogoMarkup("con_left")}</span>`;
    }

    // 2) Konsol AI Alani (Maestro Odyolog AI) sag cekmece basligina Sudeloji logosu
    const rightDrawer = document.querySelector(
      ".sud-edge-right, .nx-right-drawer, #rightDrawer, #maestroDrawer, [data-drawer='right'], aside[id*='maestro' i]"
    );
    if (rightDrawer && rightDrawer.dataset.sudLogoV49 !== "1") {
      const head = rightDrawer.querySelector(".drawer-head, .nx-drawer-head, .maestro-head") || rightDrawer.firstElementChild;
      if (head && /Maestro/i.test(head.textContent || "")) {
        rightDrawer.dataset.sudLogoV49 = "1";
        const titleEl = Array.from(head.children).find((ch) => /Maestro/i.test(ch.textContent || "") && ch.tagName !== "BUTTON");
        if (titleEl) {
          const oldSvg = titleEl.querySelector("svg");
          if (oldSvg) oldSvg.remove();
          titleEl.classList.add("sud-u49-head-brand");
          const slot = document.createElement("span");
          slot.className = "sud-brand-logo-slot sud-logo-24";
          slot.setAttribute("aria-hidden", "true");
          slot.innerHTML = makeLogoMarkup("con_ai");
          titleEl.insertBefore(slot, titleEl.firstChild);
        }
      }
    }
  }

  function bindViewportNaturalDragAndSwipe() {
    const attachDrag = (container) => {
      if (!container || container.dataset.sudNatDrag === "1") return;
      container.dataset.sudNatDrag = "1";
      let down = false, startX = 0, startScrollLeft = 0;

      container.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || e.target?.closest?.("input, textarea, select")) return;
        if (container.scrollWidth <= container.clientWidth + 4) return;
        down = true; startX = e.clientX; startScrollLeft = container.scrollLeft;
      });
      global.addEventListener("mousemove", (e) => {
        if (!down) return;
        container.scrollLeft = startScrollLeft - (e.clientX - startX);
      });
      global.addEventListener("mouseup", () => { down = false; });

      let tDown = false, tStartX = 0, tStartScroll = 0;
      container.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1 || container.scrollWidth <= container.clientWidth + 4) return;
        tDown = true; tStartX = e.touches[0].clientX; tStartScroll = container.scrollLeft;
      }, { passive: true });
      container.addEventListener("touchmove", (e) => {
        if (!tDown || !e.touches || e.touches.length !== 1) return;
        container.scrollLeft = tStartScroll - (e.touches[0].clientX - tStartX);
      }, { passive: true });
      container.addEventListener("touchend", () => { tDown = false; }, { passive: true });
    };

    document.querySelectorAll(".sud-dock-row-u, .k2-tabs, .sud-device-tabs, .sud-cat-strip, .sud-scroll-x").forEach(attachDrag);

    // 4-Yonlu Kart/Sekme Gecisi (Touch + Fare) — v74 Agac/Kok & Ters Yon:
    // Sola (deltaX < -50) -> Ileri (+1), Saga (deltaX > +50) -> Geri (-1)
    // Yukari (deltaY < -50) -> Dallara (Alt Detay), Asagi (deltaY > +50) -> Koke (Ust Menu)
    const tabBar = document.querySelector(".k2-tabs");
    const panelsHost = document.querySelector(".k2-panels, #k2Panels");
    if (tabBar && panelsHost && panelsHost.dataset.sudTabSwipe !== "1") {
      panelsHost.dataset.sudTabSwipe = "1";
      const NO_SWIPE = 'input, textarea, select, option, [type="range"], canvas, [data-no-swipe], .nx-vit-drag, .nx-vit-grp-drag, .nx-vit-star, [draggable="true"], #nxOsArgonVisHost, #nxTopArgonWaveHost, #sudArgonVisMainHost, #sudEdgeArgonVisHost, #nxMainArgonVisHost, .nx-vis-sahne, .nx-vis-kokpit';
      let sActive = false, sX = 0, sY = 0;
      const stepTab = (dir) => {
        const tabs = Array.from(tabBar.querySelectorAll("[data-k2-tab]")).filter((el) => el.offsetParent !== null);
        if (tabs.length < 2) return;
        const cur = tabs.findIndex((t) => t.classList.contains("active") || t.getAttribute("aria-selected") === "true");
        const nextIdx = ((cur >= 0 ? cur : 0) + dir + tabs.length) % tabs.length;
        tabs[nextIdx].click();
      };
      const done = (ex, ey, ev) => {
        if (!sActive) return;
        sActive = false;
        const deltaX = ex - sX;
        const deltaY = ey - sY;
        const absX = Math.abs(deltaX);
        const absY = Math.abs(deltaY);
        if (absX > 50 && absX > absY * 1.15) {
          if (ev) ev.__sudFourWayConsumed = true;
          global.__sudLastSwipeTs = Date.now();
          if (deltaX < -50) stepTab(1);       // Sola cekme = Ileri
          else if (deltaX > 50) stepTab(-1);  // Saga cekme = Geri
        } else if (absY > 50 && absY > absX * 1.15 && global.SudEdgeShell && typeof global.SudEdgeShell.handleVerticalMenuSwipe === "function") {
          if (ev) ev.__sudFourWayConsumed = true;
          global.__sudLastSwipeTs = Date.now();
          if (deltaY < -50) global.SudEdgeShell.handleVerticalMenuSwipe("branch"); // Yukari = Dallara (Alt)
          else if (deltaY > 50) global.SudEdgeShell.handleVerticalMenuSwipe("root"); // Asagi = Koke (Ust)
        }
      };
      panelsHost.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        if (e.target?.closest?.(NO_SWIPE)) return;
        sActive = true; sX = e.touches[0].clientX; sY = e.touches[0].clientY;
      }, { passive: true });
      panelsHost.addEventListener("touchend", (e) => {
        if (!e.changedTouches || !e.changedTouches.length) return;
        done(e.changedTouches[0].clientX, e.changedTouches[0].clientY, e);
      }, { passive: true });
      panelsHost.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || e.target?.closest?.(NO_SWIPE)) return;
        sActive = true; sX = e.clientX; sY = e.clientY;
      });
      global.addEventListener("mouseup", (e) => {
        if (!sActive) return;
        done(e.clientX, e.clientY, e);
      });
    }
  }

  function boot() {
    applyConsoleLogos();
    bindViewportNaturalDragAndSwipe();
    let n = 0;
    const iv = global.setInterval(() => {
      n += 1;
      applyConsoleLogos();
      bindViewportNaturalDragAndSwipe();
      if (n >= 12) global.clearInterval(iv);
    }, 300);
    document.addEventListener("click", () => global.setTimeout(applyConsoleLogos, 60), true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
