(function (global) {
  "use strict";

  if (global.__sudUnifiedEdgeShellV53) return;
  global.__sudUnifiedEdgeShellV53 = true;

  const THEME_KEY = "sudeloji_theme";
  const THEMES = ["pastel", "light", "dark", "pediatric", "academy", "panel", "metallic"];
  const PROFILE_BADGE_KEY = "sudeloji_show_profile_badge";
  const UI_ROLE_KEY = "sudeloji_ui_role_mode";
  const UI_ROLE_PRESETS = {
    klasik:    { id: "klasik",    label: "Klasik",      theme: "panel",     view: "kartlar",  focus: "0", k1Mode: "card",      openCat: "klinik" },
    klinisyen: { id: "klinisyen", label: "Klinisyen",   theme: "light",     view: "fihrist",  focus: "1", k1Mode: "clinician", openCat: "klinik" },
    pediatri:  { id: "pediatri",  label: "Pediatri",    theme: "pediatric", view: "fihrist",  focus: "1", k1Mode: "card",      openCat: "pediatrik" },
    muhendis:  { id: "muhendis",  label: "Mühendis 3D", theme: "dark",      view: "split3d",  focus: "0", k1Mode: "clinician", openCat: "akustik" },
    ogrenci:   { id: "ogrenci",   label: "Öğrenci",     theme: "academy",   view: "akademi",  focus: "1", k1Mode: "card",      openCat: "egitim" },
  };
  const PIN_STORE_KEY = "sudeloji_drawer_pins_v1";
  const TTS_PREF_KEY = "sudeloji_sub_maestro_tts_v1";

  const SUD_LOGO_IMG =
    '<img src="/static/img/logo_sudeloji.png?v=logo9" alt="Sudeloji" ' +
    'onerror="if(!this.dataset.fb){this.dataset.fb=\'1\';this.src=\'/static/img/sudeloji_koklea.svg?v=logo9\';}" ' +
    'style="width:100%;height:100%;object-fit:contain;display:block;" />';

  const CLEAN_PIN_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 17v5"/>' +
      '<path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>' +
    '</svg>';

  const CLEAN_MIC_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>' +
      '<path d="M19 10v2a7 7 0 0 1-14 0v-2"/>' +
      '<line x1="12" y1="19" x2="12" y2="22"/>' +
    '</svg>';

  const MOD_LINKS = [
    { href: "/",                         label: "Ana Sayfa",         svg: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>' },
    { href: "/konsol?mod=oda",           label: "Oda & Kurulum",     svg: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8"/></svg>' },
    { href: "/konsol?mod=k1",            label: "K1 Rehabilitasyon", svg: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg>' },
    { href: "/konsol?mod=aile",          label: "Aile Sesi",         svg: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/></svg>' },
    { href: "/konsol?mod=ac40&dev=ac40", label: "K2 Cihazlar",       svg: '<svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l4-5 4 3 4-6"/></svg>' },
    { href: "/konsol?mod=k3",            label: "K3 Gözlem",         svg: '<svg viewBox="0 0 24 24"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/></svg>' },
    { href: "/konsol?mod=k4",            label: "K4 Mercek",         svg: '<svg viewBox="0 0 24 24"><path d="M12 4L4 19h16L12 4z"/></svg>' },
    { href: "/konsol?mod=k5",            label: "K5 Akademik",       svg: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="1.5"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="16" y2="13"/></svg>' },
    { href: "/konsol?mod=k6",            label: "K6 Kasa",           svg: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' },
    { href: "/konsol?mod=admin",         label: "Admin",             svg: '<svg viewBox="0 0 24 24"><path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/><path d="M9.5 12.2l1.8 1.8 3.5-3.8"/></svg>' },
  ];

  const SYS_LINKS = [
    { href: "/ayarlar",     label: "Ayarlar",     svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>' },
    { href: "/kalibrasyon", label: "Kalibrasyon", svg: '<svg viewBox="0 0 24 24"><line x1="4" y1="20" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="4"/><line x1="12" y1="20" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="4"/><line x1="20" y1="20" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="4"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>' },
    { href: "/frekanslar",  label: "Frekanslar",  svg: '<svg viewBox="0 0 24 24"><path d="M2 12h3l2.5-6.5L11 18.5l3-11 2.5 7.5 2-3H22"/></svg>' },
    { href: "/gelisim",     label: "Gelişim",     svg: '<svg viewBox="0 0 24 24"><line x1="4" y1="20" x2="20" y2="20"/><rect x="5.5" y="13" width="3" height="7" rx="0.8"/><rect x="10.5" y="9" width="3" height="11" rx="0.8"/><rect x="15.5" y="5" width="3" height="15" rx="0.8"/></svg>' },
  ];

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isProfileBadgeVisible() {
    try {
      const v = localStorage.getItem(PROFILE_BADGE_KEY);
      if (v === "1" || v === "true") return true;
      if (v === "0" || v === "false") return false;
    } catch {}
    return document.body?.dataset?.showProfileBadge === "1";
  }

  function setProfileBadgeVisible(show) {
    const on = Boolean(show);
    document.documentElement.setAttribute("data-show-profile-badge", on ? "1" : "0");
    try {
      localStorage.setItem(PROFILE_BADGE_KEY, on ? "1" : "0");
    } catch {}
    global.dispatchEvent(new CustomEvent("sudeloji:profile-badge-changed", { detail: { visible: on } }));
    return on;
  }

  function getUiRoleMode() {
    try {
      const r = localStorage.getItem(UI_ROLE_KEY);
      if (r && UI_ROLE_PRESETS[r]) return r;
    } catch {}
    return "klinisyen";
  }

  function applyUiRoleMode(modeId, opts = {}) {
    const preset = UI_ROLE_PRESETS[modeId] || UI_ROLE_PRESETS.klinisyen;
    document.documentElement.setAttribute("data-ui-role", preset.id);
    try {
      localStorage.setItem(UI_ROLE_KEY, preset.id);
      if (opts.applyPreset !== false) {
        localStorage.setItem("sudeloji_view_mode", preset.view);
        localStorage.setItem("sudeloji_focus_mode", preset.focus);
        localStorage.setItem("sudeloji_k1_view_mode_v1", preset.k1Mode);
        if (preset.openCat) localStorage.setItem("sudeloji_open_cat_v1", preset.openCat);
      }
    } catch {}
    if (opts.applyPreset !== false) {
      applyTheme(preset.theme);
    }
    try {
      global.dispatchEvent(new CustomEvent("sudeloji:role-mode-changed", {
        detail: { mode: preset.id, preset, applyPreset: opts.applyPreset !== false },
      }));
    } catch {}
    return preset;
  }

  function applyTheme(t) {
    const valid = THEMES.includes(t) ? t : "panel";
    document.documentElement.setAttribute("data-theme", valid);
    try {
      localStorage.setItem(THEME_KEY, valid);
      localStorage.setItem("sud_theme", valid);
    } catch {}
    document.querySelectorAll("[data-v47-theme]").forEach((b) => {
      b.classList.toggle("active", b.dataset.v47Theme === valid);
    });
    document.querySelectorAll(".sud-v3-theme-btn[data-lcd-th]").forEach((b) => {
      const curMatch = b.dataset.lcdTh === valid || (b.dataset.lcdTh === "dark" && (valid === "dark" || valid === "panel")) || (b.dataset.lcdTh === "light" && (valid === "light" || valid === "academy" || valid === "pastel" || valid === "metallic"));
      b.classList.toggle("active", curMatch);
    });
    try {
      global.dispatchEvent(new CustomEvent("sudeloji:theme-changed", { detail: { theme: valid } }));
    } catch {}
  }

  function cycleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "panel";
    applyTheme(THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length]);
  }

  function toggleNextrFihrist() {
    if (global.SudNextrFihrist && typeof global.SudNextrFihrist.toggle === "function") {
      global.SudNextrFihrist.toggle();
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function bindPressFeedback(root) {
    (root || document).querySelectorAll(".dev-btn, .sud-btn").forEach((el) => {
      if (el.dataset.pressBound === "1") return;
      el.dataset.pressBound = "1";
      el.addEventListener("pointerdown", () => el.classList.add("is-pressed"));
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
        el.addEventListener(ev, () => el.classList.remove("is-pressed"));
      });
    });
  }

  function loadPins() {
    try {
      const p = JSON.parse(localStorage.getItem(PIN_STORE_KEY) || "{}");
      return { top: !!p.top, bottom: !!p.bottom, left: !!p.left, right: !!p.right };
    } catch {
      return { top: false, bottom: false, left: false, right: false };
    }
  }

  function savePins(pins) {
    try { localStorage.setItem(PIN_STORE_KEY, JSON.stringify(pins)); } catch {}
  }

  function syncPinnedInsetsAndViewportFit() {
    const drL = document.querySelector(".sud-v-drawer.left.pinned, .nx-left-drawer.pinned");
    const drR = document.querySelector(".sud-v-drawer.right.pinned, .nx-right-drawer.pinned");
    const drT = document.querySelector(".sud-v-drawer.top.pinned");
    const drB = document.querySelector(".sud-v-drawer.bottom.pinned");

    const anyPinned = !!(drL || drR || drT || drB);
    const lW = drL ? Math.ceil(drL.getBoundingClientRect().width) + 12 : 0;
    const rW = drR ? Math.ceil(drR.getBoundingClientRect().width) + 12 : 0;
    const tH = drT ? Math.ceil(drT.getBoundingClientRect().height) : 0;
    const bH = drB ? Math.ceil(drB.getBoundingClientRect().height) : 0;

    const root = document.documentElement;
    root.style.setProperty("--sud-pin-left", lW + "px");
    root.style.setProperty("--sud-pin-right", rW + "px");
    root.style.setProperty("--sud-pin-top", tH + "px");
    root.style.setProperty("--sud-pin-bottom", bH + "px");
    if (anyPinned) root.setAttribute("data-sud-pinned-active", "1");
    else root.removeAttribute("data-sud-pinned-active");

    if (global.innerWidth <= 860) {
      const lcdBar = document.getElementById("sudInstrumentLcd");
      const waveBar = document.getElementById("sudSpeechWaveBar");
      const lcdBottom = lcdBar ? Math.ceil(lcdBar.getBoundingClientRect().bottom) : 0;
      const waveBottom = waveBar ? Math.ceil(waveBar.getBoundingClientRect().bottom) : 0;
      const measuredTop = Math.max(lcdBottom, waveBottom, 112);
      root.style.setProperty("--sud-mob-total-h", measuredTop + "px");
    } else {
      root.style.removeProperty("--sud-mob-total-h");
    }

    const chassis = document.getElementById("sudDevChassisV42") || document.querySelector(".sud-dev-chassis");
    if (chassis) {
      const lcdOn = root.getAttribute("data-sud-lcd") === "1";
      chassis.style.setProperty("left", (lW > 0 ? lW + 8 : (lcdOn ? 14 : 26)) + "px", "important");
      chassis.style.setProperty("right", (rW > 0 ? rW + 8 : (lcdOn ? 14 : 26)) + "px", "important");
      chassis.style.setProperty("top", (lcdOn ? 62 : (tH > 0 ? tH + 6 : 26)) + "px", "important");
      chassis.style.setProperty("bottom", (lcdOn ? 8 : (bH > 0 ? bH + 6 : 28)) + "px", "important");
    }

    document.querySelectorAll(".sud-v-drawer.top, .sud-v-drawer.bottom").forEach((bar) => {
      if (bar.id === "sudInstrumentLcd") {
        bar.style.removeProperty("padding-left");
        bar.style.removeProperty("padding-right");
        return;
      }
      if (lW > 0) bar.style.setProperty("padding-left", (lW + 8) + "px", "important");
      else bar.style.removeProperty("padding-left");
      if (rW > 0) bar.style.setProperty("padding-right", (rW + 8) + "px", "important");
      else bar.style.removeProperty("padding-right");
    });

    ["top", "bottom", "left", "right"].forEach((side) => {
      const dr = document.querySelector(`.sud-v-drawer.${side}`);
      const tab = document.querySelector(`.sud-edge-tab[data-sud-dr="${side}"]`);
      if (tab && dr) {
        tab.classList.toggle("is-drawer-active", dr.classList.contains("pinned") || dr.classList.contains("open"));
      }
    });

    if (global.innerWidth >= 960) {
      const shell = document.querySelector(".vitrin-shell, .shell, .dev-shell");
      if (shell) {
        root.setAttribute("data-fit-density", "normal");
        void shell.offsetHeight;
        if (shell.scrollHeight > global.innerHeight + 4) {
          root.setAttribute("data-fit-density", "compact");
          void shell.offsetHeight;
          if (shell.scrollHeight > global.innerHeight + 4) {
            root.setAttribute("data-fit-density", "ultra");
          }
        }
      }
    } else {
      root.removeAttribute("data-fit-density");
    }
  }

  // SUD-18: Yalnizca ses aktifken ve sag cekmece gorunurken calisan PCM dalga cizici
  let waveCtx = null;
  let waveAnalyser = null;
  let waveBuf = null;
  let waveRafId = 0;

  function drawIdleWaveLine(canvas) {
    if (!canvas || !canvas.isConnected) return;
    const dpr = global.devicePixelRatio || 1;
    const w = canvas.clientWidth || 260;
    const h = canvas.clientHeight || 30;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(140,212,236,0.34)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
  }

  function stopWaveLoop(canvas) {
    if (waveRafId) {
      global.cancelAnimationFrame(waveRafId);
      waveRafId = 0;
    }
    drawIdleWaveLine(canvas || document.getElementById("sudU50AiWave"));
  }

  function startWaveLoop(canvas) {
    if (!canvas || !canvas.isConnected || !waveAnalyser) {
      stopWaveLoop(canvas);
      return;
    }
    const rightDr = document.getElementById("sudDrRight");
    if (rightDr && !rightDr.classList.contains("open") && !rightDr.classList.contains("pinned")) {
      stopWaveLoop(canvas);
      return;
    }
    if (waveRafId) return;

    const tick = () => {
      waveRafId = 0;
      if (!canvas.isConnected || !waveAnalyser) {
        drawIdleWaveLine(canvas);
        return;
      }
      if (rightDr && !rightDr.classList.contains("open") && !rightDr.classList.contains("pinned")) {
        drawIdleWaveLine(canvas);
        return;
      }
      const dpr = global.devicePixelRatio || 1;
      const w = canvas.clientWidth || 260;
      const h = canvas.clientHeight || 30;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        if (!waveBuf || waveBuf.length !== waveAnalyser.fftSize) {
          waveBuf = new Float32Array(waveAnalyser.fftSize);
        }
        waveAnalyser.getFloatTimeDomainData(waveBuf);
        const step = w / Math.max(1, waveBuf.length - 1);
        for (let i = 0; i < waveBuf.length; i++) {
          const y = h / 2 - Math.max(-1, Math.min(1, waveBuf[i] * 2.6)) * (h * 0.42);
          if (i === 0) ctx.moveTo(0, y);
          else ctx.lineTo(i * step, y);
        }
        ctx.stroke();
      }
      waveRafId = global.requestAnimationFrame(tick);
    };
    waveRafId = global.requestAnimationFrame(tick);
  }

  function applyDomParityAndBranding() {
    const run = () => {
      document.querySelectorAll(".sud-brand-logo-slot, .sud-u47-emblem, .sud-fsb-emblem").forEach((el) => {
        if (el.dataset.sudLogoV53 === "1") return;
        el.dataset.sudLogoV53 = "1";
        el.classList.add("has-brand-logo");
        el.innerHTML = SUD_LOGO_IMG;
      });

      document.querySelectorAll(".sud-v-drawer.left, .sud-fixed-sidebar, aside.sud-fsb").forEach((dr) => {
        const titles = dr.querySelectorAll(".sud-u47-brand-title, .sud-u47-name, .sud-fsb-name, .sud-u47-brand strong, .sud-fsb-brand strong");
        const roles = dr.querySelectorAll(".sud-u47-role, .sud-fsb-role");
        if (titles.length) {
          titles.forEach((t, idx) => {
            if (idx === 0) {
              t.textContent = "Odyoloji Platformu";
              t.style.fontSize = "13px";
              t.style.fontWeight = "600";
            } else {
              t.style.display = "none";
            }
          });
          roles.forEach((r) => { r.style.display = "none"; });
        } else {
          roles.forEach((r) => {
            r.textContent = "Odyoloji Platformu";
            r.style.display = "";
          });
        }
      });

      document.querySelectorAll(".subbar, .sub-bar, .hdr-subbar, .topbar-sub, .meta-strip").forEach((el) => {
        if (el.innerHTML && el.innerHTML.includes("Başkent Üniversitesi Odyoloji Bölümü")) {
          el.innerHTML = el.innerHTML
            .replace(/Başkent Üniversitesi Odyoloji Bölümü\s*·\s*Akademik Ödev Prototipi/g, "Sudeloji · Odyoloji Platformu")
            .replace(/Başkent Üniversitesi Odyoloji Bölümü/g, "Odyoloji Platformu");
        }
      });

      const topbar = document.querySelector(".topbar, header.topbar, .sud-v-drawer.top");
      if (topbar) {
        topbar.querySelectorAll("button").forEach((btn) => {
          const meta = ((btn.id || "") + " " + (btn.title || "") + " " + (btn.getAttribute("aria-label") || "") + " " + (btn.className || "")).toLowerCase();
          const txt = (btn.textContent || "").trim();
          if (btn.querySelector("svg") && !txt) btn.setAttribute("data-sud-icon", "1");
          if ((meta.includes("mic") || meta.includes("mikrofon") || meta.includes("voice") || meta.includes("sesli")) && !txt) {
            btn.setAttribute("data-sud-mic-norm", "1");
            btn.setAttribute("data-sud-icon", "1");
            if (btn.dataset.sudMicSvg !== "1") {
              btn.dataset.sudMicSvg = "1";
              btn.innerHTML = CLEAN_MIC_SVG;
            }
          }
        });
      }

      document.querySelectorAll("button[data-pin], .sud-u47-pin, .sud-pin-btn, .pin-btn").forEach((btn) => {
        if (btn.dataset.sudPinSvgV53 !== "1") {
          btn.dataset.sudPinSvgV53 = "1";
          btn.innerHTML = CLEAN_PIN_SVG;
        }
        const isPressed = btn.classList.contains("active") || btn.classList.contains("is-pinned") || btn.getAttribute("aria-pressed") === "true";
        btn.classList.toggle("active", isPressed);
        btn.setAttribute("aria-pressed", isPressed ? "true" : "false");
      });
    };

    if (global.SudDomScheduler) global.SudDomScheduler.runSilently(run);
    else run();
  }

  function mountEdgeShell() {
    if (document.getElementById("sudEdgeShellRoot")) return;

    const curPath = (global.location.pathname || "/").replace(/\/+$/, "") || "/";
    const isAct = (href) => href.split("?")[0] === curPath ? " active" : "";
    let curTheme = "panel";
    try { curTheme = localStorage.getItem(THEME_KEY) || "panel"; } catch {}
    if (!THEMES.includes(curTheme)) curTheme = "panel";

    let ttsOn = true;
    try {
      const savedTts = localStorage.getItem(TTS_PREF_KEY);
      ttsOn = savedTts === null ? true : savedTts === "1";
    } catch { ttsOn = true; }

    const renderDockItem = (it) => {
      const pOnly = it.href.split("?")[0];
      const act = pOnly === curPath;
      return (
        `<a class="sud-v43-dock-link${act ? " active" : ""}" href="${it.href}"${act ? ' aria-current="page"' : ""}>` +
        `<span class="sud-v43-ico" aria-hidden="true">${it.svg}</span>` +
        `<span>${it.label}</span>` +
        `</a>`
      );
    };

    const root = document.createElement("div");
    root.id = "sudEdgeShellRoot";
    root.innerHTML = `
      <aside class="sud-v-drawer top" id="sudDrTop" data-drawer="top">
        <div class="sud-u47-topbar">
          <div class="sud-u47-top-l">
            <a class="sud-u49-brand-link" href="/" title="Sudeloji Ana Sayfa">
              <span class="sud-brand-logo-slot sud-logo-24" aria-hidden="true">${SUD_LOGO_IMG}</span>
              <strong>Sudeloji</strong>
            </a>
            <span class="sud-u47-top-sub">${escHtml(document.body.dataset.pageBrief || "Odyoloji Platformu")}</span>
          </div>
          <div class="sud-u47-top-r">
            <button type="button" class="sud-u47-tbtn" id="sudU47TopTtsBtn" title="Maestro TTS Seslendirmeyi Aç / Kapat">${ttsOn ? "Ses: Açık" : "Ses: Kapalı"}</button>
            <button type="button" class="sud-u47-tbtn${curTheme === "pastel" ? " active" : ""}" data-v47-theme="pastel">Pastel</button>
            <button type="button" class="sud-u47-tbtn${curTheme === "light" ? " active" : ""}" data-v47-theme="light">Aydınlık</button>
            <button type="button" class="sud-u47-tbtn${curTheme === "dark" ? " active" : ""}" data-v47-theme="dark">Koyu</button>
            <button type="button" class="sud-u47-tbtn${curTheme === "panel" ? " active" : ""}" data-v47-theme="panel">Panel</button>
            <button type="button" class="sud-u47-tbtn${curTheme === "metallic" ? " active" : ""}" data-v47-theme="metallic">Metalik</button>
            <button type="button" class="sud-u47-tbtn" data-sud-reading-toggle="1" aria-expanded="false" title="NexTR Proje Fihristi / Rehberi">Fihrist</button>
            <button type="button" class="sud-u47-tbtn" id="sudU47TopHesBtn" style="font-family:ui-monospace,Consolas,monospace;font-size:11px;" title="Cihaz Donanım HES Kimliği">HES: —</button>
            <button type="button" class="sud-u47-ibtn" id="sudU47TopContractBtn" title="KVKK ve Tıbbi Feragatname"><svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 16h5"/></svg></button>
            <button type="button" class="sud-u47-ibtn" id="sudU47TopContactBtn" title="İletişim Kanalları"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg></button>
            <a class="sud-u47-ibtn" href="/" title="Ana Sayfa / Akademik Vitrin">?</a>
            <button type="button" class="sud-u47-ibtn" id="sudU47TopPhysRefBtn" title="Fiziksel Cihazı Gör" aria-label="Fiziksel Cihazı Gör"><svg viewBox="0 0 24 24"><path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><circle cx="12" cy="13.5" r="3.5"/></svg></button>
            <button type="button" class="sud-u47-ibtn" id="sudU47TopFs" title="Tam Ekran (F11)"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
            <button type="button" class="sud-u47-ibtn" id="sudU47TopAiBtn" title="Maestro Odyolog AI Panelini Aç"><svg viewBox="0 0 24 24"><path d="M12 3a4 4 0 0 1 4 4v5a4 4 0 1 1-8 0V7a4 4 0 0 1 4-4z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg></button>
            <button type="button" class="sud-u47-pin" data-pin="top" title="Üst paneli sabitle">${CLEAN_PIN_SVG}</button>
          </div>
        </div>
      </aside>

      <aside class="sud-v-drawer left" id="sudDrLeft" data-drawer="left">
        <div class="sud-u47-head">
          <span>Kullanıcı &amp; Hesap</span>
          <button type="button" class="sud-u47-pin" data-pin="left" title="Sol menüyü sabitle">${CLEAN_PIN_SVG}</button>
        </div>
        <div class="sud-u47-body">
          <div class="sud-u47-idcard">
            <div class="sud-u47-emblem has-brand-logo" aria-hidden="true">${SUD_LOGO_IMG}</div>
            <div style="min-width:0; flex:1;">
              <div class="sud-u47-name" style="font-size:13px;font-weight:600;">Odyoloji Platformu</div>
            </div>
            <span class="sud-u47-ver">v2.5</span>
          </div>

          <input type="text" class="sud-u47-search" placeholder="Menü ve modül ara..." aria-label="Menüde ara" />

          <div class="sud-u47-filters">
            <button type="button" class="sud-u47-fbtn active" data-fgrp="Tumu">Tümü</button>
            <button type="button" class="sud-u47-fbtn" data-fgrp="Klinik">Klinik</button>
            <button type="button" class="sud-u47-fbtn" data-fgrp="Sistem">Sistem</button>
          </div>

          <div class="sud-u47-grp" data-tags="Tumu Klinik">
            <button type="button" class="sud-u47-cat"><span>1. Klinik Modüller</span><span class="pm">−</span></button>
            <ul class="sud-u47-items open">
              <li><a class="sud-u47-link" href="/konsol?mod=oda"><span>01</span>Oda ve Vaka Kurulumu</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=k1"><span>02</span>K1 Pediatrik Rehabilitasyon</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=aile"><span>03</span>Aile Sesi ve Medya Arşivi</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=ac40&dev=ac40"><span>04</span>K2 AC40 Klinik Cihazlar</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=k3"><span>05</span>K3 Optik Gözlem ve VRA</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=k4"><span>06</span>K4 Pasif Akustik Mercek</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=k5"><span>07</span>K5 Akademik Analiz ve BEP</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=k6"><span>08</span>K6 Yerel Kasa ve Tahsilat</a></li>
            </ul>
          </div>

          <div class="sud-u47-grp" data-tags="Tumu Sistem Klinik">
            <button type="button" class="sud-u47-cat"><span>2. Kalibrasyon ve Ayarlar</span><span class="pm">+</span></button>
            <ul class="sud-u47-items">
              <li><a class="sud-u47-link${isAct("/kalibrasyon")}" href="/kalibrasyon"><span>09</span>Kalibrasyon Merkezi</a></li>
              <li><a class="sud-u47-link${isAct("/frekanslar")}" href="/frekanslar"><span>10</span>11 Frekans Ofset Matrisi</a></li>
              <li><a class="sud-u47-link${isAct("/ayarlar")}" href="/ayarlar"><span>11</span>Merkezi Site Ayarları</a></li>
            </ul>
          </div>

          <div class="sud-u47-grp" data-tags="Tumu Klinik Sistem">
            <button type="button" class="sud-u47-cat"><span>3. Akademik ve Raporlar</span><span class="pm">+</span></button>
            <ul class="sud-u47-items">
              <li><a class="sud-u47-link${isAct("/")}" href="/"><span>12</span>Portal Ana Sayfası</a></li>
              <li><a class="sud-u47-link${isAct("/gelisim")}" href="/gelisim"><span>13</span>Vaka Gelişim Raporu</a></li>
              <li><a class="sud-u47-link${isAct("/profil")}" href="/profil"><span>14</span>Öğrenci ve Akademik Profil</a></li>
              <li><a class="sud-u47-link" href="/sunum/pasif-akustik"><span>15</span>Pasif Akustik Mercek Sunumu</a></li>
              <li><a class="sud-u47-link" href="/sunum/ody372"><span>16</span>ODY372 Araştırma Sunumu</a></li>
            </ul>
          </div>

          <div class="sud-u47-grp" data-tags="Tumu Sistem">
            <button type="button" class="sud-u47-cat"><span>4. Hesap, Rol ve Lisans</span><span class="pm">+</span></button>
            <ul class="sud-u47-items">
              <li><a class="sud-u47-link" href="/profil"><span>17</span>Öğrenci &amp; Odyolog Profili</a></li>
              <li><a class="sud-u47-link" href="/konsol?mod=admin"><span>18</span>Merkezi Admin &amp; HES Lisans</a></li>
              <li><a class="sud-u47-link" href="/ayarlar"><span>19</span>KVKK &amp; Yerel Yedekleme</a></li>
            </ul>
          </div>

          <div class="sud-u47-grp" data-tags="Tumu Sistem">
            <button type="button" class="sud-u47-cat"><span>5. Görünüm ve Ekran</span><span class="pm">+</span></button>
            <div class="sud-u47-items">
              <div class="sud-u47-theme-row">
                <button type="button" class="sud-u47-tbtn" data-v47-theme="panel">Panel</button>
                <button type="button" class="sud-u47-tbtn" data-v47-theme="dark">Koyu</button>
                <button type="button" class="sud-u47-tbtn" data-v47-theme="metallic">Metalik</button>
                <button type="button" class="sud-u47-tbtn" data-v47-theme="light">Aydınlık</button>
              </div>
              <div style="padding:4px 12px 8px;">
                <button type="button" class="sud-u47-fsbtn" id="sudU47FsBtn">Tam Ekran Modu (F11)</button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <aside class="sud-v-drawer right" id="sudDrRight" data-drawer="right">
        <div class="sud-u47-head">
          <span class="sud-ai-hdr-brand" style="display:inline-flex;align-items:center;gap:7px;">
            <span class="sud-brand-logo-slot sud-logo-24" aria-hidden="true">${SUD_LOGO_IMG}</span>
            <span>Maestro Odyolog AI</span>
          </span>
        </div>
        <div class="sud-u47-ai-body">
          <div class="sud-ai-media-bar" id="sudAiMediaBar" role="toolbar" aria-label="AI Seslendirme Kontrolleri">
            <button type="button" class="sud-ai-mbtn" data-ai-act="prev" aria-label="Önceki Adım"><svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="6" y2="18"/><polygon points="18 6 9 12 18 18"/></svg></button>
            <button type="button" class="sud-ai-mbtn" data-ai-act="play" aria-label="Oynat"><svg viewBox="0 0 24 24"><polygon points="7 5 19 12 7 19"/></svg></button>
            <button type="button" class="sud-ai-mbtn" data-ai-act="pause" aria-label="Duraklat"><svg viewBox="0 0 24 24"><line x1="9" y1="6" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="18"/></svg></button>
            <button type="button" class="sud-ai-mbtn" data-ai-act="stop" aria-label="Durdur"><svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="1"/></svg></button>
            <button type="button" class="sud-ai-mbtn" data-ai-act="replay" aria-label="Tekrar Oynat"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><polyline points="4 4 4 8.5 8.5 8.5"/></svg></button>
            <button type="button" class="sud-ai-mbtn" data-ai-act="next" aria-label="Sonraki Adım"><svg viewBox="0 0 24 24"><polygon points="6 6 15 12 6 18"/><line x1="18" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div id="sudEdgeArgonVisHost" style="width:100%;display:flex;justify-content:center;padding:2px 4px;"></div>
          <div class="sud-u47-ai-log" id="sudU47AiLog">
            <div class="sud-u47-ai-msg">Bu sayfadaki klinik adımlar veya ölçümler hakkında soru sorabilirsiniz.</div>
          </div>
          <form class="sud-u47-ai-form" id="sudU47AiForm">
            <input type="text" id="sudU47AiInp" maxlength="2000" placeholder="Bu ekran hakkında yazın..." autocomplete="off" />
            <button type="button" id="sudU47AiMicBtn" class="sud-ai-mic-inline" aria-label="Mikrofon"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0 0 12 0"/><line x1="12" y1="17" x2="12" y2="21"/></svg></button>
            <button type="submit" id="sudU47AiSendBtn">Gönder</button>
          </form>
        </div>
      </aside>

      <aside class="sud-v-drawer bottom" id="sudDrBottom" data-drawer="bottom">
        <div class="sud-v43-dock-row">
          ${MOD_LINKS.map(renderDockItem).join("")}
          <span class="sud-v43-dock-sep" aria-hidden="true"></span>
          ${SYS_LINKS.map(renderDockItem).join("")}
          <button type="button" class="sud-v43-dock-pin" data-pin="bottom" title="Alt modül barını sabitle">${CLEAN_PIN_SVG}</button>
        </div>
      </aside>

      <div class="sud-copy-toast" id="sudCopyToast">İçerik ve kaynak kod korumalıdır · © Sudeloji · FSEK &amp; Patent Süreci</div>
    `;
    document.body.appendChild(root);
    bindPressFeedback(document);

    applyTheme(curTheme);
    document.querySelectorAll("[data-sud-cycle-theme]").forEach((btn) => btn.addEventListener("click", cycleTheme));
    document.querySelectorAll("[data-sud-f11]").forEach((btn) => btn.addEventListener("click", toggleFullscreen));
    root.querySelectorAll("[data-v47-theme]").forEach((b) => b.addEventListener("click", () => applyTheme(b.dataset.v47Theme)));
    try { document.documentElement.removeAttribute("data-reading-mode"); } catch {}
    root.querySelectorAll("[data-sud-reading-toggle]").forEach((b) => b.addEventListener("click", toggleNextrFihrist));
    root.querySelector("#sudU47FsBtn")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#sudU47TopFs")?.addEventListener("click", toggleFullscreen);
    root.querySelector("#sudU47TopPhysRefBtn")?.addEventListener("click", () => {
      if (global.SudPhysicalDeviceRef && typeof global.SudPhysicalDeviceRef.open === "function") {
        global.SudPhysicalDeviceRef.open();
        return;
      }
      if (!document.getElementById("sudPhysRefScript")) {
        const s = document.createElement("script");
        s.id = "sudPhysRefScript";
        s.src = "/static/js/core/sud_physical_device_ref.js?v=1";
        s.onload = () => { try { global.SudPhysicalDeviceRef?.open?.(); } catch {} };
        document.head.appendChild(s);
      }
    });
    root.querySelector("#sudU47TopAiBtn")?.addEventListener("click", () => toggleDrawer("right"));
    root.querySelector("#sudU47TopTtsBtn")?.addEventListener("click", () => {
      root.querySelector("#sudU47AiTtsBtn")?.click();
      const topTts = root.querySelector("#sudU47TopTtsBtn");
      const aiTts = root.querySelector("#sudU47AiTtsBtn");
      if (topTts && aiTts) topTts.textContent = aiTts.textContent;
    });
    root.querySelector("#sudU47TopContractBtn")?.addEventListener("click", () => {
      const msg = "Sudeloji bir akademik eğitim ve işitsel rehabilitasyon destek prototipidir; MDR/CE tıbbi cihaz veya ANSI S3.6 / IEC 60645 klinik kalibrasyon sertifikasına sahip değildir ve tek başına tanı veya cihaz programlama amacıyla kullanılamaz. Tüm vaka kayıtları KVKK gereği yalnızca bu yerel cihazda saklanır.";
      if (global.SudOpakModal) global.SudOpakModal.alert(msg, { title: "KVKK & Resmi Medikal & Tıbbi Feragatname" });
      else alert(msg);
    });
    root.querySelector("#sudU47TopContactBtn")?.addEventListener("click", () => {
      const msg = "Sudeloji Odyoloji Platformu · Başkent Üniversitesi Sağlık Bilimleri Fakültesi Odyoloji Bölümü · Web: https://odyoloji.nextr.tr · Üretici: Ümit CENGİZ & Gemini NEON";
      if (global.SudOpakModal) global.SudOpakModal.alert(msg, { title: "İletişim & Künye" });
      else alert(msg);
    });
    fetch("/api/health").then((r) => r.ok ? r.json() : null).then((d) => {
      const btn = root.querySelector("#sudU47TopHesBtn");
      if (btn && d && d.device_hes) {
        const shortHes = String(d.device_hes).replace(/^HES-SUD-/i, "");
        btn.textContent = `HES ${shortHes}`;
        btn.title = `Cihaz HES Kimliği: ${d.device_hes}`;
        btn.addEventListener("click", () => {
          if (global.SudOpakModal) global.SudOpakModal.alert(`Cihaz Donanım HES Kimliği: ${d.device_hes}\nSunucu Durumu: Aktif`, { title: "Cihaz HES & Lisans" });
        });
      }
    }).catch(() => {});

    const drawers = {
      top: document.getElementById("sudDrTop"),
      left: document.getElementById("sudDrLeft"),
      right: document.getElementById("sudDrRight"),
      bottom: document.getElementById("sudDrBottom"),
    };
    shellDrawers = drawers;

    function toggleDrawer(name, forceState) {
      Object.entries(drawers).forEach(([k, el]) => {
        if (!el) return;
        if (k === name) {
          const next = typeof forceState === "boolean" ? forceState : !el.classList.contains("open");
          el.classList.toggle("open", next);
        } else if (!el.classList.contains("pinned")) {
          el.classList.remove("open");
        }
      });
      const waveCv = document.getElementById("sudU50AiWave");
      if (drawers.right && (drawers.right.classList.contains("open") || drawers.right.classList.contains("pinned"))) {
        if (waveAnalyser) startWaveLoop(waveCv);
        else drawIdleWaveLine(waveCv);
        const visHost = document.getElementById("sudEdgeArgonVisHost");
        if (visHost) {
          const baglaVis = () => {
            if (typeof global.nxArgonGorsellestiriciBagla === "function") {
              const v = global.nxArgonGorsellestiriciBagla({
                container: visHost,
                height: 110,
                autoBindRouter: true
              });
              if (v && typeof v.resize === "function") {
                setTimeout(() => v.resize(), 180);
              }
            }
          };
          if (typeof global.nxArgonGorsellestiriciBagla === "function") {
            baglaVis();
          } else if (!document.getElementById("sudNxSesVisScript")) {
            const sc = document.createElement("script");
            sc.id = "sudNxSesVisScript";
            sc.src = "/static/js/nx_ses_gorsellestirici.js?v=20261212v72";
            sc.onload = baglaVis;
            document.head.appendChild(sc);
          }
        }
      } else {
        stopWaveLoop(waveCv);
      }
      syncPinnedInsetsAndViewportFit();
    }
    shellToggleDrawerFn = toggleDrawer;

    // Ana yuzey #sudArgonVisMainHost varsa dogrudan gorunur baslat
    const mainVisHost = document.getElementById("sudArgonVisMainHost");
    if (mainVisHost && typeof global.nxArgonGorsellestiriciBagla === "function") {
      global.nxArgonGorsellestiriciBagla({ container: mainVisHost, mode: "waveform", ignoreStoredMode: true, height: 40, showControls: false, showStatus: false, autoBindRouter: true });
    }

    root.querySelectorAll("[data-sud-dr]").forEach((btn) => {
      btn.addEventListener("click", () => toggleDrawer(btn.dataset.sudDr));
    });

    // Sabitlenmemis acik cekmeceleri disa tiklama veya ESC ile kapat
    document.addEventListener("click", (e) => {
      if (global.__sudLastSwipeTs && Date.now() - global.__sudLastSwipeTs < 320) return;
      if (e.target?.closest?.(".sud-v-drawer, .sud-edge-tab, #sudLcdAiOpenBtn, #sudLcdSpeakBtn, #sudLcdDeckBtn, #sudLcdHelpBtn, #sudLcdAuthBtn, #sudLcdPrevDeviceBtn, #sudLcdNextDeviceBtn")) return;
      let changed = false;
      Object.values(drawers).forEach((el) => {
        if (el && el.classList.contains("open") && !el.classList.contains("pinned")) {
          el.classList.remove("open");
          changed = true;
        }
      });
      if (changed) syncPinnedInsetsAndViewportFit();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      let changed = false;
      Object.values(drawers).forEach((el) => {
        if (el && el.classList.contains("open") && !el.classList.contains("pinned")) {
          el.classList.remove("open");
          changed = true;
        }
      });
      if (changed) syncPinnedInsetsAndViewportFit();
    });

    // Pin kaliciligi ve toggle
    const savedPins = loadPins();
    ["left", "right", "top", "bottom"].forEach((side) => {
      const dr = drawers[side];
      if (!dr) return;
      const pinBtn = dr.querySelector(`[data-pin="${side}"]`);
      if (savedPins[side]) {
        dr.classList.add("pinned", "open");
        if (pinBtn) {
          pinBtn.classList.add("active");
          pinBtn.setAttribute("aria-pressed", "true");
        }
      }
      pinBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        const next = !dr.classList.contains("pinned");
        dr.classList.toggle("pinned", next);
        dr.classList.toggle("open", next);
        pinBtn.classList.toggle("active", next);
        pinBtn.setAttribute("aria-pressed", next ? "true" : "false");
        const cur = loadPins();
        cur[side] = next;
        savePins(cur);
        syncPinnedInsetsAndViewportFit();
      });
    });

    // Sol cekmece akordeon, filtre ve arama
    const drLeft = drawers.left;
    drLeft?.querySelectorAll(".sud-u47-cat").forEach((btn) => {
      btn.addEventListener("click", () => {
        const panel = btn.nextElementSibling;
        const wasOpen = panel.classList.contains("open");
        drLeft.querySelectorAll(".sud-u47-items").forEach((p) => p.classList.remove("open"));
        drLeft.querySelectorAll(".sud-u47-cat .pm").forEach((s) => { s.textContent = "+"; });
        if (!wasOpen) {
          panel.classList.add("open");
          const pm = btn.querySelector(".pm");
          if (pm) pm.textContent = "−";
        }
      });
    });
    drLeft?.querySelectorAll(".sud-u47-fbtn").forEach((fb) => {
      fb.addEventListener("click", () => {
        const k = fb.dataset.fgrp;
        drLeft.querySelectorAll(".sud-u47-fbtn").forEach((x) => x.classList.toggle("active", x === fb));
        drLeft.querySelectorAll(".sud-u47-grp").forEach((g) => {
          g.style.display = (g.dataset.tags || "").split(/\s+/).includes(k) ? "block" : "none";
        });
      });
    });
    const srch = drLeft?.querySelector(".sud-u47-search");
    srch?.addEventListener("input", () => {
      const q = (srch.value || "").trim().toLocaleLowerCase("tr-TR");
      drLeft.querySelectorAll(".sud-u47-grp").forEach((g) => {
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
          g.querySelector(".sud-u47-items")?.classList.toggle("open", hit > 0);
          const pm = g.querySelector(".pm");
          if (pm) pm.textContent = hit > 0 ? "−" : "+";
        } else {
          g.style.display = "block";
        }
      });
    });

    // Alt dock linkleri
    const dockRow = drawers.bottom?.querySelector(".sud-v43-dock-row");
    if (dockRow) {
      ["pointerdown", "mousedown"].forEach((ev) => {
        dockRow.addEventListener(ev, (e) => {
          if (e.target?.closest?.("a.sud-v43-dock-link")) e.stopPropagation();
        }, true);
      });
      dockRow.addEventListener("click", (e) => {
        const a = e.target?.closest?.("a.sud-v43-dock-link[href]");
        if (!a) return;
        const href = a.getAttribute("href");
        if (!href) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.ctrlKey || e.metaKey || e.shiftKey) global.open(href, "_blank", "noopener");
        else global.location.assign(href);
      }, true);
    }

    // Sag cekmece Maestro AI (SUD-22 birlesik SudMaestroAPI)
    const statusEl = root.querySelector("#sudU47AiStatus");
    const ttsBtn = root.querySelector("#sudU47AiTtsBtn");
    const stopBtn = root.querySelector("#sudU47AiStopBtn");
    const form = root.querySelector("#sudU47AiForm");
    const inp = root.querySelector("#sudU47AiInp");
    const micBtn = root.querySelector("#sudU47AiMicBtn");
    const sendBtn = root.querySelector("#sudU47AiSendBtn");
    const log = root.querySelector("#sudU47AiLog");
    const waveCv = root.querySelector("#sudU50AiWave");
    if (waveCv) drawIdleWaveLine(waveCv);

    let activeAudio = null;
    let busy = false;
    let edgeRec = null;
    let edgeListening = false;

    const getSpeakSummary = () => {
      const commTxt = global.SudClinicalCommentary?.getSpokenSummary?.();
      if (commTxt) return commTxt;
      const coachTxt = global.SudMaestroCoach?.composeStepSpeech?.("detail");
      if (coachTxt) return coachTxt;
      return document.getElementById("sudLcdV3Title")?.textContent || "Sudeloji";
    };

    root.querySelector("#sudAiMediaBar")?.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("[data-ai-act]");
      if (!btn) return;
      e.stopPropagation();
      const act = btn.dataset.aiAct;
      const coach = global.SudMaestroCoach;
      const lcd = global.SudCommandLcd;
      if (act === "prev") {
        coach?.prevStep?.(true);
      } else if (act === "next") {
        coach?.nextStep?.(true);
      } else if (act === "play") {
        if (lcd?.isPaused?.()) lcd.resumeSpeech?.();
        else lcd?.speakForced?.(getSpeakSummary());
      } else if (act === "pause") {
        lcd?.togglePauseSpeech?.();
      } else if (act === "stop") {
        stopAudio();
        lcd?.stopSpeech?.();
      } else if (act === "replay") {
        if (lcd?.replaySpeech && lcd.replaySpeech()) return;
        lcd?.speakForced?.(getSpeakSummary());
      }
    });

    const defaultPlaceholder = inp?.getAttribute("placeholder") || "Bu ekran hakkında yazın...";
    let edgeSubmitted = false;
    let edgeLatestTranscript = "";

    micBtn?.addEventListener("click", () => {
      const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) {
        appendMsg("Bu tarayıcıda sesli komut tanıma desteklenmiyor (Chrome / Edge önerilir).", { isErr: true });
        return;
      }
      if (edgeListening && edgeRec) {
        try { edgeRec.stop(); } catch {}
        return;
      }
      global.SudCommandLcd?.stopSpeech?.();
      try { global.SudI18n?.stopSpeaking?.(); } catch {}
      stopAudio();

      const rec = new SR();
      rec.lang = global.SudI18n?.getBcp47?.() || "tr-TR";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      edgeRec = rec;
      edgeSubmitted = false;
      edgeLatestTranscript = "";

      rec.onstart = () => {
        edgeListening = true;
        micBtn.classList.add("is-listening");
        if (inp) inp.placeholder = "🎤 Dinleniyor...";
        setStatus(`Dinleniyor (${rec.lang})...`, "muted");
      };
      rec.onresult = (ev) => {
        let fullText = "";
        let hasFinal = false;
        for (let i = 0; i < (ev.results?.length || 0); i += 1) {
          const item = ev.results[i];
          if (item && item[0] && item[0].transcript) {
            fullText += (fullText ? " " : "") + item[0].transcript.trim();
          }
          if (item && item.isFinal) hasFinal = true;
        }
        fullText = fullText.replace(/\s+/g, " ").trim();
        edgeLatestTranscript = fullText;
        if (inp && fullText) inp.value = fullText;
        if (hasFinal && fullText && !edgeSubmitted) {
          edgeSubmitted = true;
          try { rec.stop(); } catch {}
          submitAiQuery(fullText, { fromVoice: true });
        }
      };
      rec.onerror = (ev) => {
        edgeListening = false;
        micBtn.classList.remove("is-listening");
        if (inp) inp.placeholder = defaultPlaceholder;
        const code = String(ev?.error || "unknown");
        if (code === "aborted") return;
        const errMap = {
          "not-allowed": "Mikrofon izni reddedildi. Tarayıcı adres çubuğundan izin verin.",
          "service-not-allowed": "Mikrofon ses tanıma servisi engellendi.",
          "no-speech": "Ses algılanamadı; lütfen mikrofona yakın konuşun.",
          "audio-capture": "Mikrofon donanımı bulunamadı veya başka bir uygulama tarafından kullanılıyor.",
          network: "Ses tanıma ağına bağlanılamadı.",
        };
        const msg = errMap[code] || `Mikrofon hatası (${code}).`;
        appendMsg(msg, { isErr: true });
        setStatus("Mikrofon hatası", "err");
      };
      rec.onend = () => {
        edgeListening = false;
        micBtn.classList.remove("is-listening");
        if (inp) inp.placeholder = defaultPlaceholder;
        if (!edgeSubmitted && edgeLatestTranscript.trim()) {
          edgeSubmitted = true;
          submitAiQuery(edgeLatestTranscript.trim(), { fromVoice: true });
        }
      };
      try {
        rec.start();
      } catch {
        edgeListening = false;
        micBtn.classList.remove("is-listening");
        if (inp) inp.placeholder = defaultPlaceholder;
        appendMsg("Mikrofon başlatılamadı.", { isErr: true });
      }
    });

    const stopAudio = () => {
      if (activeAudio) {
        try { activeAudio.pause(); activeAudio.currentTime = 0; } catch {}
        activeAudio = null;
      }
      waveAnalyser = null;
      if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.notifyActive === "function") {
        global.NexTRAudioRouter.notifyActive("sud_edge_maestro", false);
      }
      stopWaveLoop(waveCv);
    };

    const setStatus = (text, tone) => {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.style.color = tone === "err" ? "#f87171" : (tone === "ok" ? "#4ade80" : "");
    };

    const appendMsg = (text, opts = {}) => {
      if (!log) return;
      const div = document.createElement("div");
      div.className = "sud-u47-ai-msg" + (opts.isUser ? " is-user" : "");
      if (opts.isErr) div.style.borderColor = "rgba(248,113,113,0.45)";
      div.innerHTML = escHtml(text).replace(/\r?\n/g, "<br>");
      if (opts.meta) {
        const m = document.createElement("div");
        m.style.cssText = "margin-top:4px;font-size:10.5px;opacity:0.68;font-variant-numeric:tabular-nums;";
        m.textContent = opts.meta;
        div.appendChild(m);
      }
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    };

    const playAudioWithWave = (url) => {
      stopAudio();
      try {
        const audioEl = new Audio(url);
        audioEl.__sudTapWired = true;
        activeAudio = audioEl;
        audioEl.addEventListener("play", () => {
          try {
            const AC = global.AudioContext || global.webkitAudioContext;
            if (AC) {
              if (!waveCtx) waveCtx = new AC();
              if (waveCtx.state === "suspended") waveCtx.resume().catch(() => {});
              const an = waveCtx.createAnalyser();
              an.fftSize = 512;
              an.smoothingTimeConstant = 0.6;
              an.__sudIsTapAnalyser = true;
              const node = waveCtx.createMediaElementSource(audioEl);
              node.connect(an);
              an.connect(waveCtx.destination);
              waveAnalyser = an;
              if (global.SudelojiAudioTap) global.SudelojiAudioTap.register("output", "edge_maestro", an);
              if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.registerAnalyser === "function") {
                global.NexTRAudioRouter.registerAnalyser("sud_edge_maestro", an, waveCtx, "argon");
                global.NexTRAudioRouter.notifyActive("sud_edge_maestro", true);
              }
              startWaveLoop(waveCv);
            }
          } catch {}
        }, { once: true });
        const clear = () => {
          if (activeAudio === audioEl) activeAudio = null;
          waveAnalyser = null;
          if (global.SudelojiAudioTap) global.SudelojiAudioTap.unregister("output", "edge_maestro");
          if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.notifyActive === "function") {
            global.NexTRAudioRouter.notifyActive("sud_edge_maestro", false);
          }
          stopWaveLoop(waveCv);
        };
        audioEl.addEventListener("ended", clear);
        audioEl.addEventListener("pause", clear);
        audioEl.addEventListener("error", clear);
        audioEl.play().catch(clear);
      } catch {
        stopAudio();
      }
    };

    const handleSubpageAction = (action) => {
      if (!action || !action.type) return;
      if (action.type === "stop_speech") {
        stopAudio();
      } else if (action.type === "set_theme" && action.value) {
        applyTheme(action.value);
      } else if (action.type === "switch_view" && action.value) {
        const map = {
          setup: "/konsol?mod=oda",
          control: "/konsol?mod=k1",
          media: "/konsol?mod=aile",
          k2: "/konsol?mod=ac40&dev=ac40",
          k3: "/konsol?mod=k3",
          k4: "/konsol?mod=k4",
          report: "/konsol?mod=k5",
          k6: "/konsol?mod=k6",
        };
        if (map[action.value]) global.location.assign(map[action.value]);
      }
    };

    ttsBtn?.addEventListener("click", () => {
      ttsOn = !ttsOn;
      try { localStorage.setItem(TTS_PREF_KEY, ttsOn ? "1" : "0"); } catch {}
      ttsBtn.textContent = ttsOn ? "Ses: Açık" : "Ses: Kapalı";
      if (!ttsOn) stopAudio();
    });
    stopBtn?.addEventListener("click", stopAudio);

    async function submitAiQuery(rawText, { fromVoice = false } = {}) {
      if (busy) return;
      const q = String(rawText || "").trim();
      if (!q) return;
      if (q.length > 2000) {
        setStatus("Mesaj en fazla 2000 karakter olabilir", "err");
        return;
      }

      const activeLang = (global.SudI18n?.getLang?.() || "tr").trim() || "tr";
      if (inp) inp.value = "";
      appendMsg(q, { isUser: true });
      stopAudio();
      try { global.SudI18n?.stopSpeaking?.(); } catch {}
      busy = true;
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = "..."; }
      setStatus("Maestro AI yanıtlıyor...", "muted");

      try {
        const res = global.SudMaestroAPI
          ? await global.SudMaestroAPI.ask({
              message: q,
              context: global.location.pathname || "/",
              allow_tts: false,
              lang: activeLang,
              speech_style: global.SudMaestroCoach ? global.SudMaestroCoach.loadSpeechStyle() : undefined,
              screen_context: global.SudMaestroCoach ? global.SudMaestroCoach.detectScreenKey() : "",
            })
          : { ok: false, error: "SudMaestroAPI yüklü değil.", code: "NO_API_HELPER" };

        if (res.ok && res.data) {
          const d = res.data;
          let ans = d.reply || d.answer || "Klinik rehber şu anda hazır; ölçüm değerleriniz ve ekran adımları hakkında soru sorabilirsiniz.";
          const needsTr = activeLang !== "tr" && Boolean(d.fallback || d.provider === "maestro_local_guide" || d.provider === "maestro_command");
          if (needsTr && global.SudI18n && typeof global.SudI18n.translateText === "function") {
            ans = await global.SudI18n.translateText(ans, activeLang);
          }
          const prov = d.provider === "gemini" ? "Gemini"
            : d.provider === "groq" ? "Groq"
            : d.provider === "maestro_command" ? "Komut"
            : d.provider === "maestro_local_guide" ? "Klinik Rehber"
            : String(d.provider || "AI");
          const metaParts = [prov];
          if (d.model) metaParts.push(String(d.model));
          if (typeof d.latency_ms === "number") metaParts.push(String(d.latency_ms) + " ms");
          const metaText = metaParts.join(" · ");

          appendMsg(ans, { meta: metaText });
          setStatus(metaText, "ok");

          if (d.action && d.action.type) handleSubpageAction(d.action);
          const shouldSpeak = fromVoice || Boolean(global.SudCommandLcd?.isSpeakerEnabled?.()) || ttsOn;
          if (shouldSpeak && (!d.action || d.action.type !== "stop_speech")) {
            if (d.tts && d.tts.ready && d.tts.audio_url) {
              playAudioWithWave(d.tts.audio_url);
            } else if (global.SudI18n && typeof global.SudI18n.speak === "function") {
              global.SudI18n.speak(ans, { autoTranslate: false, mode: "dynamic", lang: activeLang });
            } else if (global.SudCommandLcd && typeof global.SudCommandLcd.speakForced === "function") {
              global.SudCommandLcd.speakForced(ans, { mode: "dynamic", autoTranslate: false });
            }
          }
        } else {
          appendMsg(res.error || "İstek başarısız oldu.", { isErr: true, meta: "Kod: " + (res.code || "ERR") });
          setStatus("Hata · " + (res.code || "ERR"), "err");
        }
      } finally {
        busy = false;
        if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = "Gönder"; }
      }
    }

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await submitAiQuery(inp?.value || "", { fromVoice: false });
    });

    // SUD-18: Kopya caydirici (Ctrl+P yazdirma engeli rapor sayfalarinda ve genel olarak kaldirildi)
    const toast = document.getElementById("sudCopyToast");
    let toastTimer = null;
    function showCopyGuard() {
      if (!toast) return;
      toast.classList.add("show");
      global.clearTimeout(toastTimer);
      toastTimer = global.setTimeout(() => toast.classList.remove("show"), 1800);
    }
    document.addEventListener("contextmenu", (e) => { e.preventDefault(); showCopyGuard(); });
    document.addEventListener("copy", (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      showCopyGuard();
    });
    document.addEventListener("keydown", (e) => {
      const k = (e.key || "").toLowerCase();
      const devToolCombo = e.key === "F12" || ((e.ctrlKey || e.metaKey) && e.shiftKey && ["i", "j", "c"].includes(k));
      if (devToolCombo || ((e.ctrlKey || e.metaKey) && ["s", "u"].includes(k))) {
        e.preventDefault();
        showCopyGuard();
      }
    });

    applyDomParityAndBranding();
    syncPinnedInsetsAndViewportFit();
    setProfileBadgeVisible(isProfileBadgeVisible());
    document.documentElement.setAttribute("data-ui-role", getUiRoleMode());

    if (global.SudDomScheduler) {
      global.SudDomScheduler.register("edge_shell_parity", applyDomParityAndBranding);
    }
    global.addEventListener("resize", syncPinnedInsetsAndViewportFit, { passive: true });
    document.addEventListener("fullscreenchange", () => global.setTimeout(syncPinnedInsetsAndViewportFit, 120));
  }

  function bindNaturalHorizontalScroll(root) {
    const scope = root || document;
    const selectors = ".sud-v43-dock-row, .sud-v-drawer.top, .sud-v-drawer.bottom, .sud-bar-scroll, .sud-holo-row, .sud-cat-strip";
    scope.querySelectorAll(selectors).forEach((container) => {
      if (!container || container.dataset.sudNatDrag === "1") return;
      container.dataset.sudNatDrag = "1";
      let isMouseDown = false, startX = 0, startScrollLeft = 0;

      container.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || e.target?.closest?.("input, textarea, select, [data-no-drag]")) return;
        if (container.scrollWidth <= container.clientWidth + 4) return;
        isMouseDown = true; startX = e.clientX; startScrollLeft = container.scrollLeft;
      });
      global.addEventListener("mousemove", (e) => {
        if (!isMouseDown) return;
        container.scrollLeft = startScrollLeft - (e.clientX - startX);
      });
      global.addEventListener("mouseup", () => { isMouseDown = false; });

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
    });
  }

  let shellDrawers = null;
  let shellToggleDrawerFn = null;

  function toggleDrawerBridge(name, forceState) {
    if (typeof shellToggleDrawerFn === "function") {
      shellToggleDrawerFn(name, forceState);
      return true;
    }
    const el = document.getElementById(
      name === "top" ? "sudDrTop" : name === "bottom" ? "sudDrBottom" : name === "left" ? "sudDrLeft" : "sudDrRight"
    );
    if (!el) return false;
    const next = typeof forceState === "boolean" ? forceState : !el.classList.contains("open");
    el.classList.toggle("open", next);
    return true;
  }

  function handleVerticalMenuSwipe(direction) {
    const drTop = (shellDrawers && shellDrawers.top) || document.getElementById("sudDrTop");
    const drBot = (shellDrawers && shellDrawers.bottom) || document.getElementById("sudDrBottom");
    if (direction === "branch" || direction === "up") {
      // Yukari cekme -> Dallara (alt detay/dal menusu); ust kok aciksa once kapat
      if (drTop && drTop.classList.contains("open")) {
        toggleDrawerBridge("top", false);
        return "close_root_menu";
      }
      toggleDrawerBridge("bottom", true);
      return "open_branch_menu";
    }
    if (direction === "root" || direction === "down") {
      // Asagi cekme -> Koke (ust seviye/ana kok menusu); alt dal aciksa once kapat
      if (drBot && drBot.classList.contains("open")) {
        toggleDrawerBridge("bottom", false);
        return "close_branch_menu";
      }
      toggleDrawerBridge("top", true);
      return "open_root_menu";
    }
    return null;
  }

  function stepCardOrTab(dir) {
    const delta = dir >= 0 ? 1 : -1;
    const gruplar = [
      { sel: ".k2-tabs [data-k2-tab]", activeRx: /active/ },
      { sel: "#sudViewToggle [data-view-mode]", activeRx: /is-active|active/ },
      { sel: "#hubGroupFilterBar [data-hub-filter]", activeRx: /is-active|active/ },
      { sel: ".sud-dock-row-u [data-view], .sud-dock-row-u button[data-view]", activeRx: /active/ }
    ];
    for (let g = 0; g < gruplar.length; g++) {
      const items = Array.from(document.querySelectorAll(gruplar[g].sel)).filter((el) => el.offsetParent !== null);
      if (items.length >= 2) {
        let cur = items.findIndex((x) => gruplar[g].activeRx.test(x.className || "") || x.getAttribute("aria-selected") === "true" || x.getAttribute("aria-pressed") === "true");
        if (cur < 0) cur = 0;
        const nextIdx = (cur + delta + items.length) % items.length;
        items[nextIdx].click();
        return delta > 0 ? "next_tab" : "prev_tab";
      }
    }
    if (delta > 0) {
      const nxt = document.getElementById("sudLcdNextDeviceBtn");
      if (nxt) { nxt.click(); return "next_device"; }
      if (global.history && typeof global.history.forward === "function") {
        global.history.forward();
        return "history_forward";
      }
    } else {
      const prv = document.getElementById("sudLcdPrevDeviceBtn");
      if (prv) { prv.click(); return "prev_device"; }
      if (global.history && typeof global.history.back === "function") {
        global.history.back();
        return "history_back";
      }
    }
    return null;
  }

  function bindFourWaySwipe(scope) {
    const target = scope || document;
    if (!target || target.__sudFourWayBound) return;
    target.__sudFourWayBound = true;

    const NO_SWIPE_SEL = 'input, textarea, select, option, [type="range"], canvas, [data-no-swipe], .nx-vit-drag, .nx-vit-grp-drag, .nx-vit-star, [draggable="true"], #nxOsArgonVisHost, #nxTopArgonWaveHost, #sudArgonVisMainHost, #sudEdgeArgonVisHost, #nxMainArgonVisHost';
    let sActive = false, sX = 0, sY = 0, sSource = null;

    const finish = (ex, ey, ev) => {
      if (!sActive) return;
      sActive = false;
      if (sSource && sSource.closest && sSource.closest(NO_SWIPE_SEL)) return;
      if (ev && ev.__sudFourWayConsumed) return;
      const now = Date.now();
      if (global.__sudLastSwipeTs && now - global.__sudLastSwipeTs < 80) return;

      const deltaX = ex - sX;
      const deltaY = ey - sY;
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);
      let action = null;
      let dir = null;
      let hDir = null;
      let hTree = null;

      if (absX > 50 && absX > absY * 1.15) {
        if (deltaX < -50) {
          dir = "left";
          hDir = "forward";
          action = stepCardOrTab(1); // Sola cekme -> Ileri
        } else {
          dir = "right";
          hDir = "back";
          action = stepCardOrTab(-1); // Saga cekme -> Geri
        }
      } else if (absY > 50 && absY > absX * 1.15) {
        if (deltaY < -50) {
          dir = "up";
          hTree = "branch";
          action = handleVerticalMenuSwipe("branch"); // Yukari cekme -> Agacin dallari (Alt)
        } else {
          dir = "down";
          hTree = "root";
          action = handleVerticalMenuSwipe("root"); // Asagi cekme -> Kok (Ust)
        }
      }

      if (dir) {
        global.__sudLastSwipeTs = now;
        global.__sudSwipeShieldUntil = now + 420;
        try {
          global.dispatchEvent(new CustomEvent("sudeloji:fourway-swipe", { detail: { dir, deltaX, deltaY, action, direction: hDir, hierarchy: hTree } }));
        } catch {}
      }
    };

    target.addEventListener("click", (e) => {
      if (global.__sudLastSwipeTs && Date.now() - global.__sudLastSwipeTs < 280) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      }
    }, true);

    target.addEventListener("touchstart", (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      if (e.target && e.target.closest && e.target.closest(NO_SWIPE_SEL)) { sActive = false; return; }
      sActive = true;
      sX = e.touches[0].clientX;
      sY = e.touches[0].clientY;
      sSource = e.target;
    }, { passive: true });

    target.addEventListener("touchend", (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      finish(e.changedTouches[0].clientX, e.changedTouches[0].clientY, e);
    }, { passive: true });

    target.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest(NO_SWIPE_SEL)) { sActive = false; return; }
      sActive = true;
      sX = e.clientX;
      sY = e.clientY;
      sSource = e.target;
    });

    target.addEventListener("dragstart", (e) => {
      if (!sActive) return;
      if (sSource && sSource.closest && sSource.closest(NO_SWIPE_SEL)) return;
      e.preventDefault();
    });

    global.addEventListener("mouseup", (e) => {
      if (!sActive) return;
      finish(e.clientX, e.clientY, e);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      mountEdgeShell();
      bindNaturalHorizontalScroll(document);
      bindFourWaySwipe(document);
    });
  } else {
    mountEdgeShell();
    bindNaturalHorizontalScroll(document);
    bindFourWaySwipe(document);
  }

  global.SudEdgeShell = {
    applyTheme,
    cycleTheme,
    getUiRoleMode,
    applyUiRoleMode,
    UI_ROLE_PRESETS,
    isProfileBadgeVisible,
    setProfileBadgeVisible,
    toggleFullscreen,
    toggleDrawer: toggleDrawerBridge,
    handleVerticalMenuSwipe,
    stepCardOrTab,
    bindFourWaySwipe,
    bindPressFeedback,
    syncPinnedInsetsAndViewportFit,
    bindNaturalHorizontalScroll,
  };
  global.SudSyncHeaderLogoV52 = applyDomParityAndBranding;
})(window);
