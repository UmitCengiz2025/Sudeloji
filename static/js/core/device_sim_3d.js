(function (global) {
  "use strict";

  const STORAGE_KEY = "sudeloji_device_sim";
  const ENGRAVE_LEFT = "Ody. Öğr. Sude CENĞİZ · 2026 · v2.5";
  const ENGRAVE_RIGHT = "Üretici: Ümit CENGİZ & Gemini NEON";

  const PLATE_DEFS = [
    { sel: "#view-setup", id: "plate-setup", title: "SUDELOJI SYS-01 · VAKA, VASİ & ÇİFT EKRAN ÜNİTESİ", meta: "KVKK YEREL · QR · SPL" },
    { sel: "#k1DspPanel", id: "plate-k1d", title: "SUDELOJI K1-DSP · PEDİATRİK UYARAN ÜRETECİ", meta: "2-DOWN/1-UP SNR · PCM" },
    { sel: "#view-media", id: "plate-media", title: "SUDELOJI VOX-02 · AİLE SESİ & MEDYA ÜNİTESİ", meta: "YEREL + ORTAK HAVUZ" },
    { sel: "#view-k2 .k2-root", id: "plate-k2", title: "SUDELOJI AC40-PRO · KLİNİK ODYOMETRE & DSP KONSOLU", meta: "CH1/CH2 · 125–8000 Hz", infoSel: ".k2-disclaimer" },
    { sel: "#view-k3 .k3-root", id: "plate-k3", title: "SUDELOJI VRA-CAM · OPTİK GÖZLEM & YÖNELİM ÜNİTESİ", meta: "KVKK BELLEK İÇİ · 0 KAYIT", infoSel: ".k3-disclaimer" },
    { sel: "#view-k4 .k4-root", id: "plate-k4", title: "SUDELOJI REM-41A/B · PASİF AKUSTİK MERCEK ANALİZÖRÜ", meta: "AR-GE PROTOTİP", infoSel: ".k4-disclaimer" },
    { sel: "#view-report", id: "plate-k5", title: "SUDELOJI LAB-05 · AKADEMİK ANALİZ & BEP ÜNİTESİ", meta: "KONFÜZYON · BOYUNA · SPSS" },
    { sel: "#view-k6 .k6-root", id: "plate-k6", title: "SUDELOJI FIN-06 · YEREL KASA & TAHSİLAT KONSOLU", meta: "TRY/USD/EUR · BYO-PAYTR" },
  ];

  const LED_BUTTON_SELECTORS = [
    "#startSessionBtn", "#toggleSplBtn", "#previewSoundBtn", "#sendStimBtn",
    "#recStartBtn", "#k2ToneHoldBtn", "#k2VocStartBtn", "#k2RtStartBtn",
    "#k2LingShuffleBtn", "#k2HoodPlotBtn", "#k2RgdtStartBtn",
    "#k3CamStartBtn", "#k3VraLeftBtn", "#k3VraRightBtn",
    "#k4RemPlayOnBtn", "#k4AbPlayXBtn", "#k4LatTrialBtn",
    "#csPlayBtn", ".bottom-nav .nav-btn", "#ac40AuxOpenBtn"
  ];

  let observer = null;
  let isScanning = false;
  let scanTimer = null;

  function ensureLed(el, initialState) {
    if (!el) return null;
    if (!el.classList.contains("nx-led-host")) el.classList.add("nx-led-host");
    let led = el.querySelector(":scope > .nx-btn-led");
    if (!led) {
      led = document.createElement("span");
      led.className = "nx-btn-led";
      led.dataset.led = initialState || "off";
      el.appendChild(led);
    }
    return led;
  }

  function setButtonLed(elOrId, state) {
    const el = typeof elOrId === "string" ? document.getElementById(elOrId) : elOrId;
    if (!el) return;
    const led = ensureLed(el, state || "off");
    if (led && led.dataset.led !== (state || "off")) led.dataset.led = state || "off";
  }

  function formatRangeVal(range) {
    const val = Number(range.value);
    const id = (range.id || "").toLowerCase();
    if (id.includes("pitch")) return `${val.toFixed(2)}x`;
    if (id.includes("dur")) return `${Math.round(val)} ms`;
    if (id.includes("snr") || id.includes("db") || id.includes("cal") || id.includes("mask") || id.includes("gain") || id.includes("horn") || id.includes("ild")) {
      return `${val > 0 && (id.includes("snr") || id.includes("cal") || id.includes("horn") || id.includes("ild")) ? "+" : ""}${val} dB`;
    }
    if (id.includes("itd")) return `${val > 0 ? "+" : ""}${val} µs`;
    if (id.includes("rt") && !id.includes("wet")) return `${val.toFixed(2)} sn`;
    if (id.includes("wet")) return `%${Math.round(val)}`;
    if (id.includes("env")) return `${Math.round(val)} Hz`;
    if (id.includes("vol")) return `${Math.round(val)} mm³`;
    if (id.includes("diam") || id.includes("len") || id.includes("vent")) return `${val.toFixed(1)} mm`;
    return String(range.value);
  }

  function enhanceRangeWithKnob(range) {
    if (!range || range.dataset.knobBound === "1") return;
    if (range.closest("#childStudioMount")) return;
    range.dataset.knobBound = "1";

    const min = Number(range.min || 0);
    const max = Number(range.max || 100);
    const step = Number(range.step || 1);
    const defVal = Number(range.value || min);
    const parent = range.parentNode;
    if (!parent) return;

    const wrap = document.createElement("div");
    wrap.className = "sim3d-ctrl-wrap";

    const knobBox = document.createElement("div");
    knobBox.className = "sim3d-knob-box";

    const rRadius = 19;
    const arcLen = Math.round(2 * Math.PI * rRadius * 0.75);

    const knob = document.createElement("div");
    knob.className = "sim3d-knob";
    knob.setAttribute("role", "slider");
    knob.setAttribute("tabindex", "0");
    knob.dataset.nxIpucu = "Döner ayar düğmesi: yukarı/aşağı sürükle, tekerlek çevir veya çift tıkla sıfırla";
    knob.innerHTML = `
      <svg class="sim3d-knob-arc" viewBox="0 0 46 46" aria-hidden="true">
        <circle cx="23" cy="23" r="${rRadius}" fill="none" stroke="rgba(148,163,184,0.24)" stroke-width="3"
          stroke-dasharray="${arcLen} 180" stroke-linecap="round" transform="rotate(135 23 23)"/>
        <circle class="sim3d-arc-fill" cx="23" cy="23" r="${rRadius}" fill="none" stroke="var(--accent)" stroke-width="3"
          stroke-dasharray="0 180" stroke-linecap="round" transform="rotate(135 23 23)"/>
      </svg>
      <div class="sim3d-knob-cap"><span class="sim3d-knob-dot"></span></div>
    `;

    const valPill = document.createElement("div");
    valPill.className = "sim3d-knob-val";
    knobBox.appendChild(knob);
    knobBox.appendChild(valPill);

    const faderCol = document.createElement("div");
    faderCol.className = "sim3d-fader-col";

    parent.insertBefore(wrap, range);
    faderCol.appendChild(range);
    wrap.appendChild(knobBox);
    wrap.appendChild(faderCol);

    const cap = knob.querySelector(".sim3d-knob-cap");
    const arcFill = knob.querySelector(".sim3d-arc-fill");

    function syncVisual() {
      const v = Number(range.value);
      const ratio = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
      const deg = -135 + ratio * 270;
      cap.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      arcFill.setAttribute("stroke-dasharray", `${(ratio * arcLen).toFixed(1)} 180`);
      valPill.textContent = formatRangeVal(range);
    }

    function applyValue(nextVal) {
      const snapped = Math.round((nextVal - min) / step) * step + min;
      const decimals = (String(step).split(".")[1] || "").length;
      const clamped = Number(Math.max(min, Math.min(max, snapped)).toFixed(decimals));
      if (Number(range.value) === clamped) return;
      range.value = String(clamped);
      range.dispatchEvent(new Event("input", { bubbles: true }));
      range.dispatchEvent(new Event("change", { bubbles: true }));
      syncVisual();
    }

    let dragging = false, startY = 0, startX = 0, startVal = defVal;
    knob.addEventListener("pointerdown", (e) => {
      dragging = true; startY = e.clientY; startX = e.clientX; startVal = Number(range.value);
      knob.setPointerCapture(e.pointerId); e.preventDefault();
    });
    knob.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const deltaPx = (startY - e.clientY) + (e.clientX - startX) * 0.55;
      applyValue(startVal + (deltaPx / 115) * (max - min));
    });
    const endDrag = () => { dragging = false; };
    knob.addEventListener("pointerup", endDrag);
    knob.addEventListener("pointercancel", endDrag);
    knob.addEventListener("wheel", (e) => { e.preventDefault(); applyValue(Number(range.value) + (e.deltaY < 0 ? 1 : -1) * step); }, { passive: false });
    knob.addEventListener("dblclick", () => applyValue(defVal));

    range.addEventListener("input", syncVisual);
    range.addEventListener("change", syncVisual);
    syncVisual();
  }

  function ensureAc40AuxModule() {
    const panel = document.querySelector('#view-k2 [data-k2-panel="ac40"]');
    if (!panel || document.getElementById("ac40AuxBackdrop")) return;
    const maskDd = panel.querySelector("#k2MaskDd");
    const maskRange = panel.querySelector("#k2MaskRange");
    const calRange = panel.querySelector("#k2CalRange");
    const actionRow = panel.querySelector("#k2SavePtBtn")?.closest(".btn-row");
    if (!maskDd || !maskRange || !calRange || !actionRow) return;

    const f1 = maskDd.closest(".field");
    const f2 = maskRange.closest(".field");
    const f3 = calRange.closest(".field");
    if (!f1 || !f2 || !f3) return;

    const backdrop = document.createElement("div");
    backdrop.id = "ac40AuxBackdrop";
    backdrop.className = "sim3d-aux-backdrop";
    backdrop.innerHTML = `
      <div class="sim3d-aux-modal" role="dialog" aria-modal="true" aria-label="AC40 Ek Modül">
        <div class="sim3d-aux-head">
          <div class="sim3d-aux-title"><span class="sim3d-plate-dot"></span><span>AC40 Ek Modül · Karşı Kulak Maskeleme &amp; Biyolojik Ofset</span></div>
          <button type="button" class="btn" id="ac40AuxCloseBtn">Kapat</button>
        </div>
        <div id="ac40AuxBody" style="display:grid; gap:8px;"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const body = backdrop.querySelector("#ac40AuxBody");
    body.appendChild(f1);
    body.appendChild(f2);
    body.appendChild(f3);

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.id = "ac40AuxOpenBtn";
    openBtn.className = "btn nx-led-host";
    openBtn.dataset.nxIpucu = "Karşı kulak maskeleme gürültüsü ve kulaklık biyolojik ofset ayar modülünü açar";
    openBtn.textContent = "Ek Modül: Maskeleme & Ofset";
    ensureLed(openBtn, "off");
    actionRow.appendChild(openBtn);

    const openModal = () => {
      backdrop.classList.add("open");
      body.querySelectorAll("input[type='range']").forEach(enhanceRangeWithKnob);
    };
    const closeModal = () => backdrop.classList.remove("open");
    openBtn.addEventListener("click", openModal);
    backdrop.querySelector("#ac40AuxCloseBtn").addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });

    const updateAuxLed = () => {
      const maskTxt = (maskDd.querySelector(".c-dd-text")?.textContent || "").toLowerCase();
      const maskActive = maskTxt && !maskTxt.includes("kapalı");
      const calActive = Number(calRange.value || 0) !== 0;
      setButtonLed(openBtn, (maskActive || calActive) ? "on" : "off");
    };
    calRange.addEventListener("input", updateAuxLed);
    maskDd.addEventListener("click", () => global.setTimeout(updateAuxLed, 60));
    updateAuxLed();
  }

  function ensureK4RemUnitTabs() {
    const panel = document.querySelector('#view-k4 [data-k4-panel="rem"]');
    if (!panel || panel.querySelector("#k4RemUnitTabs")) return;
    const card = panel.querySelector(".card");
    if (!card) return;
    const boxes = card.querySelectorAll(".k4-res-box");
    const hornGrid = card.querySelector("#k4HornRange")?.closest(".k4-slider-grid");
    if (boxes.length < 2 || !hornGrid) return;

    const tabs = document.createElement("div");
    tabs.id = "k4RemUnitTabs";
    tabs.className = "sim3d-unit-tabs";
    tabs.innerHTML = `
      <button type="button" class="sim3d-unit-tab active" data-unit="0">41A Rezonatör</button>
      <button type="button" class="sim3d-unit-tab" data-unit="1">41B Rezonatör</button>
      <button type="button" class="sim3d-unit-tab" data-unit="2">Horn &amp; Vent</button>
    `;
    card.insertBefore(tabs, boxes[0]);

    const units = [boxes[0], boxes[1], hornGrid];
    const activate = (idx) => {
      units.forEach((u, i) => u.classList.toggle("sim3d-unit-hidden", i !== idx));
      tabs.querySelectorAll("button").forEach((b, i) => b.classList.toggle("active", i === idx));
    };
    tabs.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => activate(Number(b.dataset.unit)));
    });
    activate(0);
  }

  function ensurePlatesAndEngraving() {
    PLATE_DEFS.forEach((p) => {
      const host = document.querySelector(p.sel);
      if (!host) return;
      if (!host.querySelector(`:scope > [data-plate-id="${p.id}"]`)) {
        const plate = document.createElement("div");
        plate.className = "sim3d-plate";
        plate.dataset.plateId = p.id;
        const infoEl = p.infoSel ? host.querySelector(p.infoSel) : null;
        const infoBtnHtml = infoEl ? `<button type="button" class="sim3d-plate-btn" data-plate-info="1" data-nx-ipucu="Klinik feragatname ve kalibrasyon bilgisini gösterir">ℹ Bilgi</button>` : "";
        plate.innerHTML = `
          <div class="sim3d-plate-left"><span class="sim3d-plate-dot"></span><span class="sim3d-plate-title-engrave">${p.title}</span></div>
          <div class="sim3d-plate-right"><span class="sim3d-plate-meta">${p.meta}</span>${infoBtnHtml}</div>
        `;
        if (infoEl) {
          plate.querySelector("[data-plate-info]")?.addEventListener("click", () => alert(infoEl.textContent.trim()));
        }
        host.prepend(plate);
      }

      if (!host.querySelector(`:scope > [data-engrave-id="${p.id}"]`)) {
        const eng = document.createElement("div");
        eng.className = "sim3d-engrave-bar";
        eng.dataset.engraveId = p.id;
        eng.innerHTML = `<span>${p.title.split("·")[0].trim()} · ${ENGRAVE_LEFT}</span><span>${ENGRAVE_RIGHT}</span>`;
        host.appendChild(eng);
      }
    });
  }

  function syncDynamicLeds() {
    LED_BUTTON_SELECTORS.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        const isActiveNav = el.classList.contains("active");
        const isLocked = el.classList.contains("locked");
        let st = "off";
        if (isLocked) st = "err";
        else if (isActiveNav) st = "on";
        else if (el.id === "k2ToneHoldBtn" && el.classList.contains("danger")) st = "on";
        else if (el.id === "toggleSplBtn" && /Durdur/i.test(el.textContent || "")) st = "on";
        else if (el.id === "k3CamStartBtn" && el.disabled) st = "on";
        else if (el.id === "recStartBtn" && el.disabled) st = "on";
        const led = ensureLed(el, st);
        if (led && (el.classList.contains("nav-btn") || el.id === "k2ToneHoldBtn" || el.id === "toggleSplBtn" || el.id === "k3CamStartBtn" || el.id === "recStartBtn")) {
          if (led.dataset.led !== st) led.dataset.led = st;
        }
      });
    });

    const splBadge = document.getElementById("splBadge");
    if (splBadge) {
      const m = (splBadge.textContent || "").match(/([\d.]+)\s*dBA/i);
      if (m && Number(m[1]) >= 45) setButtonLed("toggleSplBtn", "warn");
    }
  }

  function _observeViews() {
    if (!observer) return;
    const views = document.querySelector(".views");
    if (views) observer.observe(views, { childList: true, subtree: true });
  }

  function scanAndUpgrade() {
    if (isScanning) return;
    isScanning = true;
    const work = () => {
      ensurePlatesAndEngraving();
      ensureAc40AuxModule();
      ensureK4RemUnitTabs();
      document.querySelectorAll(".views input[type='range'], #ac40AuxBody input[type='range']").forEach(enhanceRangeWithKnob);
      syncDynamicLeds();
    };
    try {
      if (observer) observer.disconnect();
      if (global.SudDomScheduler) global.SudDomScheduler.runSilently(work);
      else work();
    } finally {
      isScanning = false;
      _observeViews();
    }
  }

  function scheduleScan() {
    if (isScanning) return;
    if (scanTimer) global.clearTimeout(scanTimer);
    scanTimer = global.setTimeout(() => { scanTimer = null; scanAndUpgrade(); }, 120);
  }

  function setMode(mode) {
    const clean = mode === "standard" ? "standard" : "3d";
    document.documentElement.setAttribute("data-device-sim", clean);
    localStorage.setItem(STORAGE_KEY, clean);
    const btn = document.getElementById("deviceSimToggleBtn");
    const led = document.getElementById("deviceSimLed");
    if (btn) {
      btn.classList.toggle("active", clean === "3d");
      btn.setAttribute("aria-pressed", clean === "3d" ? "true" : "false");
    }
    if (led) led.className = "led " + (clean === "3d" ? "ok" : "danger");
    scanAndUpgrade();
    global.dispatchEvent(new CustomEvent("sudeloji:sim-changed", { detail: { mode: clean } }));
  }

  function init() {
    const saved = localStorage.getItem(STORAGE_KEY) || "3d";
    setMode(saved);
    const btn = document.getElementById("deviceSimToggleBtn");
    if (btn && btn.dataset.bound !== "1") {
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-device-sim") || "3d";
        setMode(cur === "3d" ? "standard" : "3d");
      });
    }
    // SUD-19: 120 ms debounced tekil SudDomScheduler kullan
    if (global.SudDomScheduler) {
      global.SudDomScheduler.register("device_sim_3d", scanAndUpgrade);
    } else if (typeof global.MutationObserver === "function") {
      observer = new MutationObserver(() => scheduleScan());
    }
    scanAndUpgrade();
    document.addEventListener("click", (e) => {
      if (e.target && e.target.closest && e.target.closest("button")) global.setTimeout(syncDynamicLeds, 60);
    });
    global.addEventListener("sudeloji:view-changed", () => scheduleScan());
  }

  global.SudelojiDeviceSim3D = { init, setMode, scanAndUpgrade, setButtonLed, syncDynamicLeds };
})(window);
