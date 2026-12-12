(function (global) {
  "use strict";

  const CFG_KEY = "sudeloji_tactile_cfg_v1";
  const DEV_KEY = "sudeloji_media_devices_v1";

  const DEFAULT_CFG = {
    clickSound: true,
    haptic: true,
    speechHaptic: true,
    clickVol: 0.45,
  };

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG_KEY) || "{}");
      return {
        clickSound: raw.clickSound !== undefined ? Boolean(raw.clickSound) : DEFAULT_CFG.clickSound,
        haptic: raw.haptic !== undefined ? Boolean(raw.haptic) : DEFAULT_CFG.haptic,
        speechHaptic: raw.speechHaptic !== undefined ? Boolean(raw.speechHaptic) : DEFAULT_CFG.speechHaptic,
        clickVol: Math.max(0.05, Math.min(1.0, Number(raw.clickVol ?? DEFAULT_CFG.clickVol))),
      };
    } catch {
      return { ...DEFAULT_CFG };
    }
  }

  function saveCfg(next) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(next)); } catch {}
  }

  function loadDevicesCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(DEV_KEY) || "{}");
      return {
        cameraId: String(raw.cameraId || ""),
        cameraLabel: String(raw.cameraLabel || ""),
        micId: String(raw.micId || ""),
        micLabel: String(raw.micLabel || ""),
      };
    } catch {
      return { cameraId: "", cameraLabel: "", micId: "", micLabel: "" };
    }
  }

  function saveDevicesCfg(next) {
    try { localStorage.setItem(DEV_KEY, JSON.stringify(next)); } catch {}
  }

  let cfg = loadCfg();
  let devCfg = loadDevicesCfg();
  let clickCtx = null;
  let lastTriggerMs = 0;

  function supportsVibration() {
    return Boolean(typeof navigator !== "undefined" && typeof navigator.vibrate === "function");
  }

  function ensureClickCtx() {
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    if (!clickCtx) clickCtx = new AC();
    if (clickCtx.state === "suspended") {
      clickCtx.resume().catch(() => {});
    }
    return clickCtx;
  }

  // Kisa (~18 ms), net, rahatsiz etmeyen metalik medikal cihaz micro-switch tik sesi
  function playMedicalClick(force = false) {
    if (!force && !cfg.clickSound) return;
    const ctx = ensureClickCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const vol = Math.max(0.02, Math.min(1.0, cfg.clickVol)) * 0.24;

      // 1) 4 ms yuksek geciren mekanik tik darbesi
      const len = Math.max(64, Math.floor(ctx.sampleRate * 0.006));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.exp((-i / len) * 6.5);
        ch[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = 4600;
      hp.Q.value = 2.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * 1.15, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      noise.connect(hp).connect(ng).connect(ctx.destination);
      noise.start(now);

      // 2) Metalik govde tik + mikro switch tinisi (1250 Hz govde + 2850 Hz + 5300 Hz kisa sonum)
      [
        [1250, vol * 0.36, 0.018],
        [2850, vol * 0.58, 0.016],
        [5300, vol * 0.30, 0.011],
      ].forEach(([freq, g0, dur]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now);
        o.frequency.exponentialRampToValueAtTime(freq * 0.78, now + dur);
        g.gain.setValueAtTime(Math.max(0.0002, g0), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g).connect(ctx.destination);
        o.start(now);
        o.stop(now + dur + 0.003);
      });
    } catch {}
  }

  function triggerHaptic(ms = 14, force = false) {
    if (!force && !cfg.haptic) return false;
    if (!supportsVibration()) return false;
    try {
      return Boolean(navigator.vibrate(ms));
    } catch {
      return false;
    }
  }

  // Saf ses odyometri uyaranini maskelememek icin yalnizca "Ton Ver / Cal" uyaran tuslarinda tik sesini sustur
  function isPureToneStimulusTrigger(el) {
    if (!el) return false;
    if (el.hasAttribute("data-no-click-fx")) return true;
    const id = String(el.id || "").toLowerCase();
    if (/toneplay|btnplaytone|ling|stimplay/.test(id)) return true;
    const txt = (el.textContent || "").trim();
    if (/^(ton\s*ver|çal|r\s*▶|l\s*▶)$/i.test(txt)) return true;
    return false;
  }

  function bindGlobalTactileEvents() {
    if (global.__sudTactileBound) return;
    global.__sudTactileBound = true;

    const SELECTOR = [
      "button",
      "a.sud-btn",
      "a.vitrin-act-btn",
      "a.red-nav-btn",
      "a.sud-dock-btn-u",
      "a.sud-dock-sys-btn",
      "a.sud-fsb-link",
      ".cs-card",
      ".sud-holo-card",
      ".cs-pill",
      ".sud-sel-btn",
      ".sud-lcd-btn",
      ".dev-btn",
      ".sud-edge-tab",
      ".edge-tab",
    ].join(",");

    document.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const btn = e.target?.closest?.(SELECTOR);
      if (!btn) return;
      if (btn.disabled || btn.getAttribute("aria-disabled") === "true") return;

      const now = performance.now();
      if (now - lastTriggerMs < 45) return;
      lastTriggerMs = now;

      btn.classList.add("is-pressed");
      const clearPress = () => btn.classList.remove("is-pressed");
      btn.addEventListener("pointerup", clearPress, { once: true });
      btn.addEventListener("pointercancel", clearPress, { once: true });
      btn.addEventListener("pointerleave", clearPress, { once: true });
      global.setTimeout(clearPress, 190);

      const isPrimary = btn.classList.contains("primary") || btn.classList.contains("ok") || btn.classList.contains("cs-card") || btn.classList.contains("sud-holo-card") || btn.classList.contains("vitrin-act-btn") || btn.classList.contains("dev-btn");
      triggerHaptic(isPrimary ? 22 : 14);
      if (!isPureToneStimulusTrigger(btn)) {
        playMedicalClick();
      }
    }, true);
  }

  // Secilen calisma kamerasi ve mikrofonunu tum getUserMedia cagrilarina otomatik aktar
  function installMediaDeviceBridge() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") return;
    if (navigator.mediaDevices.__sudDeviceBridgeInstalled) return;
    navigator.mediaDevices.__sudDeviceBridgeInstalled = true;

    const origGUM = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = function (constraints) {
      try {
        devCfg = loadDevicesCfg();
        if (constraints && typeof constraints === "object") {
          const next = { ...constraints };
          if (next.video && devCfg.cameraId) {
            if (next.video === true) {
              next.video = { deviceId: { ideal: devCfg.cameraId } };
            } else if (typeof next.video === "object" && !next.video.deviceId) {
              next.video = { ...next.video, deviceId: { ideal: devCfg.cameraId } };
            }
          }
          if (next.audio && devCfg.micId) {
            if (next.audio === true) {
              next.audio = { deviceId: { ideal: devCfg.micId } };
            } else if (typeof next.audio === "object" && !next.audio.deviceId) {
              next.audio = { ...next.audio, deviceId: { ideal: devCfg.micId } };
            }
          }
          return origGUM(next);
        }
      } catch {}
      return origGUM(constraints);
    };
  }

  async function queryPermState(name) {
    try {
      if (!navigator.permissions || typeof navigator.permissions.query !== "function") return "unknown";
      const res = await navigator.permissions.query({ name });
      return res.state || "unknown";
    } catch {
      return "unknown";
    }
  }

  function permBadgeText(st) {
    if (st === "granted") return { text: "İzin Verildi", cls: "ok" };
    if (st === "denied") return { text: "Engellendi", cls: "warn" };
    if (st === "prompt") return { text: "İzin Bekliyor", cls: "" };
    return { text: "Tarayıcı Kontrollü", cls: "" };
  }

  // /ayarlar sayfasindaki Dokunsal Geri Bildirim & Kamera/Mikrofon Izin kartini canli bagla
  function mountSettingsControls() {
    const card = document.getElementById("sudTactileSettingsCard");
    if (!card || card.dataset.bound === "1") return;
    card.dataset.bound = "1";

    const chkClick = document.getElementById("setClickSoundChk");
    const rngClickVol = document.getElementById("setClickVol");
    const lblClickVol = document.getElementById("setClickVolLbl");
    const btnTestClick = document.getElementById("btnTestClickSound");

    const chkHaptic = document.getElementById("setHapticChk");
    const btnTestHaptic = document.getElementById("btnTestHaptic");
    const pillHaptic = document.getElementById("setHapticSupportPill");

    const pillCam = document.getElementById("setCamPermPill");
    const pillMic = document.getElementById("setMicPermPill");
    const selCam = document.getElementById("setCamSel");
    const selMic = document.getElementById("setMicSel");
    const btnReqCam = document.getElementById("btnReqCamPerm");
    const btnReqMic = document.getElementById("btnReqMicPerm");
    const btnCamPrev = document.getElementById("btnCamPreviewToggle");
    const camVideo = document.getElementById("setCamPreviewVideo");
    const btnSaveDevs = document.getElementById("btnSaveDevices");

    let previewStream = null;

    function syncTactileUI() {
      if (chkClick) chkClick.checked = Boolean(cfg.clickSound);
      if (rngClickVol) rngClickVol.value = String(Math.round(cfg.clickVol * 100));
      if (lblClickVol) lblClickVol.textContent = `%${Math.round(cfg.clickVol * 100)}`;
      if (chkHaptic) chkHaptic.checked = Boolean(cfg.haptic);
      if (pillHaptic) {
        const ok = supportsVibration();
        pillHaptic.textContent = ok ? "Titreşim Destekli" : "Bu Cihazda Motor Yok";
        pillHaptic.className = "status-pill " + (ok ? "ok" : "warn");
      }
    }

    async function refreshPermissionsAndDevices() {
      const [camSt, micSt] = await Promise.all([queryPermState("camera"), queryPermState("microphone")]);
      if (pillCam) {
        const b = permBadgeText(camSt);
        pillCam.textContent = `Kamera: ${b.text}`;
        pillCam.className = `status-pill ${b.cls}`;
      }
      if (pillMic) {
        const b = permBadgeText(micSt);
        pillMic.textContent = `Mikrofon: ${b.text}`;
        pillMic.className = `status-pill ${b.cls}`;
      }

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== "function") return;
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        const cams = list.filter((d) => d.kind === "videoinput");
        const mics = list.filter((d) => d.kind === "audioinput");

        if (selCam) {
          selCam.innerHTML =
            `<option value="">Sistem Varsayılan Kamerası (${cams.length} algılandı)</option>` +
            cams.map((d, i) => `<option value="${d.deviceId}">${d.label || `Kamera ${i + 1}`}</option>`).join("");
          selCam.value = devCfg.cameraId || "";
        }
        if (selMic) {
          selMic.innerHTML =
            `<option value="">Sistem Varsayılan Mikrofonu (${mics.length} algılandı)</option>` +
            mics.map((d, i) => `<option value="${d.deviceId}">${d.label || `Mikrofon ${i + 1}`}</option>`).join("");
          selMic.value = devCfg.micId || "";
        }
      } catch {}
    }

    function stopPreview() {
      if (previewStream) {
        previewStream.getTracks().forEach((t) => t.stop());
        previewStream = null;
      }
      if (camVideo) {
        camVideo.srcObject = null;
        camVideo.style.display = "none";
      }
      if (btnCamPrev) btnCamPrev.textContent = "Kamerayı Önizle";
    }

    chkClick?.addEventListener("change", () => {
      cfg.clickSound = Boolean(chkClick.checked);
      saveCfg(cfg);
      if (cfg.clickSound) playMedicalClick(true);
    });
    rngClickVol?.addEventListener("input", () => {
      cfg.clickVol = Math.max(0.05, Math.min(1.0, Number(rngClickVol.value) / 100));
      saveCfg(cfg);
      syncTactileUI();
    });
    btnTestClick?.addEventListener("click", () => playMedicalClick(true));

    chkHaptic?.addEventListener("change", () => {
      cfg.haptic = Boolean(chkHaptic.checked);
      saveCfg(cfg);
      if (cfg.haptic) triggerHaptic(22, true);
    });
    btnTestHaptic?.addEventListener("click", () => {
      const ok = triggerHaptic([18, 40, 26], true);
      if (!ok) {
        global.SudOpakModal?.alert("Bu tarayıcı veya masaüstü cihazda Web Titreşim Motoru bulunmuyor. Android tablet/telefon tarayıcısında otomatik çalışır.", {
          title: "Titreşim Bilgisi",
          tone: "warn",
        });
      }
    });

    btnReqCam?.addEventListener("click", async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true });
        s.getTracks().forEach((t) => t.stop());
        await refreshPermissionsAndDevices();
        global.SudOpakModal?.alert("Kamera izni onaylandı ve bağlı kameralar listelendi.", { title: "Kamera Hazır", tone: "ok" });
      } catch {
        await refreshPermissionsAndDevices();
        global.SudOpakModal?.alert("Kamera izni alınamadı. Tarayıcı adres çubuğundaki kilit/kamera simgesinden izin verin (canlı yayında HTTPS gerekir).", { title: "Kamera İzni", tone: "err" });
      }
    });

    btnReqMic?.addEventListener("click", async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        s.getTracks().forEach((t) => t.stop());
        await refreshPermissionsAndDevices();
        global.SudOpakModal?.alert("Mikrofon izni onaylandı ve ses giriş cihazları listelendi.", { title: "Mikrofon Hazır", tone: "ok" });
      } catch {
        await refreshPermissionsAndDevices();
        global.SudOpakModal?.alert("Mikrofon izni alınamadı. Tarayıcı adres çubuğundan mikrofon iznini açın.", { title: "Mikrofon İzni", tone: "err" });
      }
    });

    btnCamPrev?.addEventListener("click", async () => {
      if (previewStream) {
        stopPreview();
        return;
      }
      try {
        const camId = selCam?.value || devCfg.cameraId || "";
        const vc = camId ? { deviceId: { ideal: camId }, width: { ideal: 640 } } : { width: { ideal: 640 } };
        previewStream = await navigator.mediaDevices.getUserMedia({ video: vc, audio: false });
        if (camVideo) {
          camVideo.srcObject = previewStream;
          camVideo.style.display = "block";
          await camVideo.play().catch(() => {});
        }
        btnCamPrev.textContent = "Önizlemeyi Kapat";
        await refreshPermissionsAndDevices();
      } catch {
        stopPreview();
        global.SudOpakModal?.alert("Seçili kamera başlatılamadı. Kamera başka bir uygulama tarafından kullanılıyor olabilir.", { title: "Kamera Önizleme", tone: "err" });
      }
    });

    btnSaveDevs?.addEventListener("click", () => {
      devCfg = {
        cameraId: selCam?.value || "",
        cameraLabel: selCam?.options?.[selCam.selectedIndex]?.text || "",
        micId: selMic?.value || "",
        micLabel: selMic?.options?.[selMic.selectedIndex]?.text || "",
      };
      saveDevicesCfg(devCfg);
      saveCfg(cfg);
      global.SudOpakModal?.alert("Dokunsal tik sesi, titreşim tercihi ve çalışma kamera/mikrofon cihazları kaydedildi.", {
        title: "Cihaz ve İzin Ayarları Kaydedildi",
        tone: "ok",
      });
    });

    global.addEventListener("pagehide", stopPreview);
    syncTactileUI();
    refreshPermissionsAndDevices();
  }

  global.addEventListener("storage", (e) => {
    if (e.key === CFG_KEY) cfg = loadCfg();
    if (e.key === DEV_KEY) devCfg = loadDevicesCfg();
  });

  installMediaDeviceBridge();
  bindGlobalTactileEvents();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSettingsControls);
  } else {
    mountSettingsControls();
  }

  // ── Konusma / Ses Cikisina Senkron Titresim Motoru Yansitma (Isitme Destekli Haptik) ──
  let speechHapticTimer = 0;
  let lastSpeechPulseMs = 0;

  function pulseSpeechLevel(rms) {
    if (!cfg.haptic || !cfg.speechHaptic || !supportsVibration()) return false;
    const lvl = Math.max(0, Math.min(1, Number(rms) || 0));
    if (lvl < 0.045) return false;
    const now = performance.now();
    if (now - lastSpeechPulseMs < 135) return false;
    lastSpeechPulseMs = now;
    const dur = Math.round(12 + lvl * 28);
    return triggerHaptic(dur);
  }

  function stopSpeechHaptic() {
    if (speechHapticTimer) {
      global.clearInterval(speechHapticTimer);
      speechHapticTimer = 0;
    }
    if (supportsVibration()) {
      try { navigator.vibrate(0); } catch {}
    }
  }

  function startSpeechHaptic(estDurationMs = 2600) {
    stopSpeechHaptic();
    if (!cfg.haptic || !cfg.speechHaptic || !supportsVibration()) return false;
    const startedAt = Date.now();
    const maxDur = Math.max(800, Math.min(25000, Number(estDurationMs) || 2600));
    triggerHaptic([18, 45, 22]);
    speechHapticTimer = global.setInterval(() => {
      if (Date.now() - startedAt > maxDur) {
        stopSpeechHaptic();
        return;
      }
      if (!cfg.haptic || !cfg.speechHaptic) {
        stopSpeechHaptic();
        return;
      }
      // Hece ritminde yumusak titresim darbeleri
      const dur = 14 + Math.round(Math.random() * 14);
      triggerHaptic(dur);
    }, 185);
    return true;
  }

  // ── Mobil Donanim & Sensor Izin Merkezi (Pusula, Jiroskop, Titresim, Mikrofon, Kamera) ──
  let liveCompassHandler = null;
  let liveGyroHandler = null;

  function openPermissionHub() {
    let ov = document.getElementById("sudSensorPermOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "sudSensorPermOverlay";
      ov.style.cssText = "position:fixed;inset:0;z-index:99997;background:#070c14;opacity:1;display:flex;align-items:center;justify-content:center;padding:12px;";
      ov.innerHTML = `
        <div style="width:min(560px,95vw);max-height:90dvh;overflow-y:auto;background:var(--som-bg,#121923);border:1.5px solid var(--som-border,#334559);border-radius:14px;padding:16px;color:var(--som-ink,#f1f5f9);opacity:1;box-shadow:0 24px 64px rgba(0,0,0,0.88);font-family:'Segoe UI',system-ui,sans-serif;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;border-bottom:1px solid rgba(148,163,184,0.22);padding-bottom:8px;">
            <div>
              <div style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#38bdf8;">📡 Mobil Sensör, Haptik &amp; Donanım İzinleri</div>
              <div style="font-size:15px;font-weight:800;margin-top:2px;">Pusula · Jiroskop · Titreşim · Mikrofon · Kamera</div>
            </div>
            <button type="button" id="sudPermCloseBtn" style="background:#1e293b;border:1px solid rgba(148,163,184,0.38);color:#f8fafc;border-radius:8px;padding:5px 10px;font-weight:800;cursor:pointer;">✕</button>
          </div>
          <p style="margin:0 0 12px;font-size:12.5px;line-height:1.52;color:#cbd5e1;">
            K1 3B hologram kart hareketleri, canlı SPL mikrofon ölçümü, kamera taraması ve konuşma sırasındaki dokunsal titreşim motoru için mobil cihaz yetkilerini buradan etkinleştirebilirsiniz.
          </p>
          <div style="display:grid;gap:8px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;background:#0b121c;border:1px solid rgba(56,189,248,0.28);">
              <div>
                <div style="font-size:13px;font-weight:800;">🧭 Pusula (Manyetik Sensör)</div>
                <div id="sudPermCompassSt" style="font-size:11.5px;color:#94a3b8;">Durum kontrol ediliyor…</div>
              </div>
              <button type="button" id="sudPermCompassBtn" style="padding:6px 11px;border-radius:8px;border:1px solid #38bdf8;background:#0e3a5c;color:#e0f2fe;font-weight:800;font-size:11.8px;cursor:pointer;white-space:nowrap;">Etkinleştir</button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;background:#0b121c;border:1px solid rgba(167,139,250,0.32);">
              <div>
                <div style="font-size:13px;font-weight:800;">📐 Jiroskop &amp; Sallama Sensörü</div>
                <div id="sudPermGyroSt" style="font-size:11.5px;color:#94a3b8;">Durum kontrol ediliyor…</div>
              </div>
              <button type="button" id="sudPermGyroBtn" style="padding:6px 11px;border-radius:8px;border:1px solid #a78bfa;background:#2e1d54;color:#ede9fe;font-weight:800;font-size:11.8px;cursor:pointer;white-space:nowrap;">İzin İste</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:7px;padding:9px 11px;border-radius:10px;background:#0b121c;border:1px solid rgba(34,197,94,0.32);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div>
                  <div style="font-size:13px;font-weight:800;">📳 Titreşim Motoru &amp; Konuşma Titreşimi</div>
                  <div id="sudPermVibSt" style="font-size:11.5px;color:#94a3b8;">Motor durumu kontrol ediliyor…</div>
                </div>
                <button type="button" id="sudPermVibTestBtn" style="padding:6px 11px;border-radius:8px;border:1px solid #22c55e;background:#123c26;color:#dcfce7;font-weight:800;font-size:11.8px;cursor:pointer;white-space:nowrap;">Test Et</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:#e2e8f0;">
                <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="sudPermHapticChk"/> Kart/Buton Titreşimi</label>
                <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="sudPermSpeechVibChk"/> Konuşma Sesini Titreşime Yansıt</label>
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;background:#0b121c;border:1px solid rgba(251,191,36,0.32);">
              <div>
                <div style="font-size:13px;font-weight:800;">🎙️ Mikrofon (Canlı SPL &amp; Ses Kaydı)</div>
                <div id="sudPermMicSt" style="font-size:11.5px;color:#94a3b8;">Durum kontrol ediliyor…</div>
              </div>
              <button type="button" id="sudPermMicBtn" style="padding:6px 11px;border-radius:8px;border:1px solid #f59e0b;background:#452c09;color:#fef3c7;font-weight:800;font-size:11.8px;cursor:pointer;white-space:nowrap;">İzin İste</button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;background:#0b121c;border:1px solid rgba(244,114,182,0.32);">
              <div>
                <div style="font-size:13px;font-weight:800;">📷 Kamera (K3 Gözlem &amp; QR Tarama)</div>
                <div id="sudPermCamSt" style="font-size:11.5px;color:#94a3b8;">Durum kontrol ediliyor…</div>
              </div>
              <button type="button" id="sudPermCamBtn" style="padding:6px 11px;border-radius:8px;border:1px solid #ec4899;background:#4c1330;color:#fce7f3;font-weight:800;font-size:11.8px;cursor:pointer;white-space:nowrap;">İzin İste</button>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
            <button type="button" id="sudPermAllBtn" style="padding:8px 14px;border-radius:8px;border:1px solid #38bdf8;background:#0c4a6e;color:#f0f9ff;font-weight:800;font-size:12.2px;cursor:pointer;">Tüm İzinleri Sırayla Etkinleştir</button>
            <button type="button" id="sudPermDoneBtn" style="padding:8px 14px;border-radius:8px;border:1px solid rgba(148,163,184,0.38);background:#1e293b;color:#f8fafc;font-weight:800;font-size:12.2px;cursor:pointer;">Kapat</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);

      const closeModal = () => {
        ov.style.display = "none";
        if (liveCompassHandler) {
          global.removeEventListener("deviceorientationabsolute", liveCompassHandler);
          liveCompassHandler = null;
        }
        if (liveGyroHandler) {
          global.removeEventListener("deviceorientation", liveGyroHandler);
          liveGyroHandler = null;
        }
      };
      ov.querySelector("#sudPermCloseBtn").addEventListener("click", closeModal);
      ov.querySelector("#sudPermDoneBtn").addEventListener("click", closeModal);
      ov.addEventListener("click", (e) => { if (e.target === ov) closeModal(); });

      const setSt = (id, txt, color) => {
        const el = ov.querySelector(id);
        if (el) { el.textContent = txt; if (color) el.style.color = color; }
      };

      const reqCompass = async () => {
        try {
          if (typeof global.DeviceOrientationEvent?.requestPermission === "function") {
            const p = await global.DeviceOrientationEvent.requestPermission();
            if (p !== "granted") {
              setSt("#sudPermCompassSt", "İzin reddedildi (Ayarlardan açılabilir)", "#fca5a5");
              return;
            }
          }
          if (typeof global.Magnetometer === "function") {
            try {
              const mag = new global.Magnetometer({ frequency: 10 });
              mag.addEventListener("reading", () => {
                const deg = Math.round(((Math.atan2(mag.y || 0, mag.x || 0) * 180 / Math.PI) + 360) % 360);
                setSt("#sudPermCompassSt", `Aktif · Manyetik yön: ${deg}°`, "#86efac");
                try { mag.stop(); } catch {}
              });
              mag.start();
            } catch {}
          }
          if ("ondeviceorientationabsolute" in global) {
            liveCompassHandler = (e) => {
              if (e.alpha != null) setSt("#sudPermCompassSt", `Aktif · Pusula açısı: ${Math.round(e.alpha)}°`, "#86efac");
            };
            global.addEventListener("deviceorientationabsolute", liveCompassHandler, { passive: true });
            setSt("#sudPermCompassSt", "Pusula sensörü etkinleştirildi · Kart hareketi hazır", "#86efac");
          } else {
            setSt("#sudPermCompassSt", "Bu cihazda donanımsal pusula yok (Dokunma/Fare aktif)", "#fcd34d");
          }
          try { global.SudK1Games?.setSensorMode?.("magnetic"); } catch {}
        } catch (err) {
          setSt("#sudPermCompassSt", "Pusula erişimi tarayıcı tarafından kısıtlandı", "#fcd34d");
        }
      };

      const reqGyro = async () => {
        try {
          if (typeof global.DeviceOrientationEvent?.requestPermission === "function") {
            const p = await global.DeviceOrientationEvent.requestPermission();
            if (p !== "granted") {
              setSt("#sudPermGyroSt", "Jiroskop izni reddedildi", "#fca5a5");
              return;
            }
          }
          if (typeof global.DeviceMotionEvent?.requestPermission === "function") {
            await global.DeviceMotionEvent.requestPermission().catch(() => {});
          }
          if ("DeviceOrientationEvent" in global) {
            liveGyroHandler = (e) => {
              if (e.beta != null || e.gamma != null) {
                setSt("#sudPermGyroSt", `Aktif · Eğim β:${Math.round(e.beta || 0)}° γ:${Math.round(e.gamma || 0)}°`, "#86efac");
              }
            };
            global.addEventListener("deviceorientation", liveGyroHandler, { passive: true });
            setSt("#sudPermGyroSt", "Jiroskop & sallama etkinleştirildi", "#86efac");
            try { global.SudK1Games?.setSensorMode?.("gyro"); } catch {}
          } else {
            setSt("#sudPermGyroSt", "Bu cihazda jiroskop sensörü algılanmadı", "#fcd34d");
          }
        } catch {
          setSt("#sudPermGyroSt", "Jiroskop izni alınamadı", "#fcd34d");
        }
      };

      const reqMic = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
          setSt("#sudPermMicSt", "Mikrofon API bu bağlamda desteklenmiyor", "#fcd34d");
          return;
        }
        try {
          const st = await navigator.mediaDevices.getUserMedia({ audio: true });
          st.getTracks().forEach((t) => t.stop());
          setSt("#sudPermMicSt", "İzin Verildi · Canlı SPL & ses kaydı hazır", "#86efac");
        } catch {
          setSt("#sudPermMicSt", "Mikrofon izni verilmedi veya cihazda yok", "#fca5a5");
        }
      };

      const reqCam = async () => {
        if (!navigator.mediaDevices?.getUserMedia) {
          setSt("#sudPermCamSt", "Kamera API bu bağlamda desteklenmiyor", "#fcd34d");
          return;
        }
        try {
          const st = await navigator.mediaDevices.getUserMedia({ video: true });
          st.getTracks().forEach((t) => t.stop());
          setSt("#sudPermCamSt", "İzin Verildi · K3 gözlem & QR kamera hazır", "#86efac");
        } catch {
          setSt("#sudPermCamSt", "Kamera izni verilmedi veya cihazda yok", "#fca5a5");
        }
      };

      ov.querySelector("#sudPermCompassBtn").addEventListener("click", reqCompass);
      ov.querySelector("#sudPermGyroBtn").addEventListener("click", reqGyro);
      ov.querySelector("#sudPermMicBtn").addEventListener("click", reqMic);
      ov.querySelector("#sudPermCamBtn").addEventListener("click", reqCam);
      ov.querySelector("#sudPermVibTestBtn").addEventListener("click", () => {
        const ok = triggerHaptic([24, 45, 36, 45, 24], true);
        playMedicalClick(true);
        setSt("#sudPermVibSt", ok ? "Titreşim motoru aktif · Test darbesi gönderildi!" : "Masaüstü/tarayıcıda titreşim motoru yok (Mobilde otomatik çalışır)", ok ? "#86efac" : "#fcd34d");
      });
      ov.querySelector("#sudPermHapticChk").addEventListener("change", (e) => {
        cfg.haptic = Boolean(e.target.checked);
        saveCfg(cfg);
        if (cfg.haptic) triggerHaptic(22, true);
      });
      ov.querySelector("#sudPermSpeechVibChk").addEventListener("change", (e) => {
        cfg.speechHaptic = Boolean(e.target.checked);
        saveCfg(cfg);
        if (cfg.speechHaptic) startSpeechHaptic(900);
      });
      ov.querySelector("#sudPermAllBtn").addEventListener("click", async () => {
        await reqGyro();
        await reqCompass();
        await reqMic();
        await reqCam();
        triggerHaptic([22, 35, 32], true);
      });
    }

    // Guncel durumlari yenile
    const hapChk = ov.querySelector("#sudPermHapticChk");
    const spChk = ov.querySelector("#sudPermSpeechVibChk");
    if (hapChk) hapChk.checked = Boolean(cfg.haptic);
    if (spChk) spChk.checked = Boolean(cfg.speechHaptic);

    const vibSt = ov.querySelector("#sudPermVibSt");
    if (vibSt) {
      vibSt.textContent = supportsVibration()
        ? "Titreşim motoru hazır · Kart & konuşma titreşimi etkin"
        : "Bu tarayıcıda titreşim motoru API'si yok (Android/Mobil cihazda etkinleşir)";
      vibSt.style.color = supportsVibration() ? "#86efac" : "#fcd34d";
    }
    const compSt = ov.querySelector("#sudPermCompassSt");
    if (compSt) {
      compSt.textContent = (typeof global.Magnetometer === "function" || "ondeviceorientationabsolute" in global)
        ? "Donanım uyumlu · Etkinleştirmek için dokunun"
        : "Masaüstü tarayıcı (Mobilde pusula aktif olur)";
    }
    const gyroSt = ov.querySelector("#sudPermGyroSt");
    if (gyroSt) {
      gyroSt.textContent = ("DeviceOrientationEvent" in global)
        ? "Jiroskop API hazır · İzin için dokunun"
        : "Jiroskop API desteklenmiyor";
    }
    Promise.all([queryPermState("microphone"), queryPermState("camera")]).then(([m, c]) => {
      const mb = permBadgeText(m);
      const cb = permBadgeText(c);
      const ms = ov.querySelector("#sudPermMicSt");
      const cs = ov.querySelector("#sudPermCamSt");
      if (ms) { ms.textContent = `Mikrofon: ${mb.text}`; ms.style.color = m === "granted" ? "#86efac" : (m === "denied" ? "#fca5a5" : "#cbd5e1"); }
      if (cs) { cs.textContent = `Kamera: ${cb.text}`; cs.style.color = c === "granted" ? "#86efac" : (c === "denied" ? "#fca5a5" : "#cbd5e1"); }
    });

    ov.style.display = "flex";
  }

  global.SudTactileFX = {
    getConfig: () => ({ ...cfg }),
    setConfig: (patch) => { cfg = { ...cfg, ...(patch || {}) }; saveCfg(cfg); },
    getPreferredDevices: () => ({ ...devCfg }),
    setPreferredDevices: (patch) => { devCfg = { ...devCfg, ...(patch || {}) }; saveDevicesCfg(devCfg); },
    testClick: () => playMedicalClick(true),
    testHaptic: () => triggerHaptic([18, 40, 26], true),
    triggerHaptic,
    pulseSpeechLevel,
    startSpeechHaptic,
    stopSpeechHaptic,
    openPermissionHub,
    supportsVibration,
  };
  global.SudTactileFx = global.SudTactileFX;
})(window);

/* SUDELOJI SUD-07 — ORTAK VAKA / DANISAN / ODYOLOG BAGLAMI (SudCaseContext) */
(function (global) {
  "use strict";

  if (global.SudCaseContext) return;

  const CTX_KEY = "sudeloji_case_context_v1";
  const LEGACY_PATIENT_KEY = "sudeloji_patient_v1";
  const DEFAULTS = {
    caseCode: "VK-2026-001",
    patient: "Deniz",
    audiologist: "Ody. Öğr. Sude CENĞİZ",
  };

  function getElements() {
    return {
      caseCodeEl: document.getElementById("caseCode") || document.getElementById("inpCaseCode") || null,
      patientEl: document.getElementById("patientLabel") || document.getElementById("inpPatientName") || null,
      audiologistEl: document.getElementById("audiologistName") || document.getElementById("inpAudiologist") || null,
    };
  }

  function loadStoredContext() {
    let stored = {};
    try {
      stored = JSON.parse(localStorage.getItem(CTX_KEY) || "{}") || {};
    } catch {
      stored = {};
    }
    let legacyPatient = "";
    try {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_PATIENT_KEY) || "{}") || {};
      if (legacy && legacy.name) legacyPatient = String(legacy.name).trim();
    } catch {}
    return {
      caseCode: String(stored.caseCode || "").trim(),
      patient: String(stored.patient || legacyPatient || "").trim(),
      audiologist: String(stored.audiologist || "").trim(),
    };
  }

  function saveStoredContext(next) {
    try {
      localStorage.setItem(CTX_KEY, JSON.stringify({
        caseCode: String(next.caseCode || "").trim(),
        patient: String(next.patient || "").trim(),
        audiologist: String(next.audiologist || "").trim(),
      }));
      if (next.patient) {
        localStorage.setItem(LEGACY_PATIENT_KEY, JSON.stringify({ name: String(next.patient).trim() }));
      }
    } catch {}
  }

  function getCaseCode(fallback = DEFAULTS.caseCode) {
    const { caseCodeEl } = getElements();
    const domVal = (caseCodeEl?.value || "").trim();
    if (domVal) return domVal;
    const stored = loadStoredContext().caseCode;
    return stored || String(fallback || DEFAULTS.caseCode).trim();
  }

  function getPatientName(fallback = DEFAULTS.patient) {
    const { patientEl } = getElements();
    const domVal = (patientEl?.value || "").trim();
    if (domVal) return domVal;
    const stored = loadStoredContext().patient;
    return stored || String(fallback || DEFAULTS.patient).trim();
  }

  function getAudiologistName(fallback = DEFAULTS.audiologist) {
    const { audiologistEl } = getElements();
    const domVal = (audiologistEl?.value || "").trim();
    if (domVal) return domVal;
    const stored = loadStoredContext().audiologist;
    return stored || String(fallback || DEFAULTS.audiologist).trim();
  }

  function getAll(defaults = {}) {
    const caseCode = getCaseCode(defaults.caseCode ?? DEFAULTS.caseCode);
    const patient = getPatientName(defaults.patient ?? DEFAULTS.patient);
    const audiologist = getAudiologistName(defaults.audiologist ?? DEFAULTS.audiologist);
    return {
      caseCode,
      patient,
      patientLabel: patient,
      audiologist,
      audiologistName: audiologist,
    };
  }

  function syncFromDom() {
    const { caseCodeEl, patientEl, audiologistEl } = getElements();
    if (!caseCodeEl && !patientEl && !audiologistEl) return getAll();
    const cur = loadStoredContext();
    const next = {
      caseCode: (caseCodeEl?.value || "").trim() || cur.caseCode || DEFAULTS.caseCode,
      patient: (patientEl?.value || "").trim() || cur.patient || DEFAULTS.patient,
      audiologist: (audiologistEl?.value || "").trim() || cur.audiologist || DEFAULTS.audiologist,
    };
    saveStoredContext(next);
    try {
      global.dispatchEvent(new CustomEvent("sud:caseContextChanged", { detail: { ...next } }));
    } catch {}
    return getAll();
  }

  const WATCHED_IDS = new Set([
    "caseCode", "inpCaseCode",
    "patientLabel", "inpPatientName",
    "audiologistName", "inpAudiologist",
  ]);

  function bindContextListeners() {
    if (global.__sudCaseCtxBound) return;
    global.__sudCaseCtxBound = true;
    const onFieldEdit = (e) => {
      const id = e?.target?.id;
      if (id && WATCHED_IDS.has(id)) syncFromDom();
    };
    document.addEventListener("input", onFieldEdit, true);
    document.addEventListener("change", onFieldEdit, true);
    syncFromDom();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindContextListeners);
  } else {
    bindContextListeners();
  }

  global.SudCaseContext = {
    getElements,
    getCaseCode,
    getPatientName,
    getPatientLabel: getPatientName,
    getAudiologistName,
    getAll,
    read: getAll,
    syncFromDom,
  };
})(window);

/* SUDELOJI V37 — COCUGA ISIMLE HITAP ET (ACIK/KAPALI + ODA & KURULUM TICK + /AYARLAR SENKRON) */
(function (global) {
  "use strict";

  if (global.SudChildAddress) return;

  const HITAP_KEY = "sudeloji_child_address_v1";
  const DEFAULT_HITAP = { enabled: false, interval: 3 };

  let turnCounter = 0;
  let lastDecisionAt = 0;
  let lastDecisionAllowName = false;

  function loadHitap() {
    try {
      const raw = JSON.parse(localStorage.getItem(HITAP_KEY) || "{}");
      return {
        enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_HITAP.enabled,
        interval: Math.max(1, Math.min(6, Number(raw.interval || DEFAULT_HITAP.interval))),
      };
    } catch {
      return { ...DEFAULT_HITAP };
    }
  }

  function saveHitap(next) {
    try { localStorage.setItem(HITAP_KEY, JSON.stringify(next)); } catch {}
  }

  let hitapCfg = loadHitap();

  function getActiveChildName() {
    if (global.SudCaseContext && typeof global.SudCaseContext.getPatientName === "function") {
      return global.SudCaseContext.getPatientName("Deniz");
    }
    const inp = document.getElementById("patientLabel") || document.getElementById("inpPatientName");
    const v = (inp?.value || "").trim();
    if (v) return v;
    try {
      const saved = JSON.parse(localStorage.getItem("sudeloji_patient_v1") || "{}");
      if (saved && saved.name) return String(saved.name).trim();
    } catch {}
    return "Deniz";
  }

  function escapeReg(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // Turkce noktalama ve buyuk harf kurallarini bozmadan cocuk ismini hitaptan cikar
  function stripChildName(text, customName) {
    let out = String(text || "");
    const rawName = (customName || getActiveChildName() || "Deniz").trim();
    const candidates = Array.from(new Set([rawName, "Deniz"].filter((n) => n && n.length >= 2)));

    candidates.forEach((nm) => {
      const esc = escapeReg(nm);
      // 1) Cumle basinda: "Deniz, bu hangi ses?" -> "Bu hangi ses?"
      out = out.replace(new RegExp(`^\\s*${esc}\\s*[,!:.\\-–]?\\s+`, "iu"), "");
      // 2) Virgul ile ayrilmis: "Alkışlar sana, Deniz!" -> "Alkışlar sana!"
      out = out.replace(new RegExp(`\\s*,\\s*${esc}(?=\\s*[,!?.:;])`, "giu"), "");
      // 3) Noktalama oncesinde: "Alkış sana Deniz!" -> "Alkış sana!"
      out = out.replace(new RegExp(`\\s+${esc}(?=[,!?.:;])`, "giu"), "");
      // 4) Iki kelime arasinda: "Hadi Deniz dinle" -> "Hadi dinle"
      out = out.replace(new RegExp(`\\s+${esc}(?=\\s)`, "giu"), "");
      // 5) Cumle sonunda: "Aferin Deniz" -> "Aferin"
      out = out.replace(new RegExp(`\\s+${esc}\\s*$`, "giu"), "");
    });

    out = out
      .replace(/\s{2,}/g, " ")
      .replace(/\s+([,!?.:;])/g, "$1")
      .replace(/^[,.:;\s]+/, "")
      .trim();

    if (out.length > 0 && /^[a-zçğıöşü]/.test(out)) {
      out = out.charAt(0).toLocaleUpperCase("tr-TR") + out.slice(1);
    }
    return out;
  }

  function shouldIncludeName(advanceTurn) {
    hitapCfg = loadHitap();
    if (!hitapCfg.enabled) return false;
    const now = Date.now();
    // Ayni tur icinde (800ms) hem TTS hem ekran geri bildirimi ayni karari paylassin
    if (now - lastDecisionAt < 800) {
      return lastDecisionAllowName;
    }
    if (advanceTurn) {
      turnCounter += 1;
      lastDecisionAllowName = (turnCounter === 1) || ((turnCounter - 1) % hitapCfg.interval === 0);
      lastDecisionAt = now;
    }
    return lastDecisionAllowName;
  }

  function processPhrase(text, advanceTurn) {
    const raw = String(text || "");
    if (!raw) return raw;
    const nm = getActiveChildName();
    const hasName = new RegExp(`\\b(?:${escapeReg(nm)}|Deniz)\\b`, "iu").test(raw);
    if (!hasName) return raw;
    if (shouldIncludeName(advanceTurn)) return raw;
    return stripChildName(raw, nm);
  }

  function syncHitapCheckboxes() {
    hitapCfg = loadHitap();
    const inlineChk = document.getElementById("chkPatientHitapInline");
    if (inlineChk) inlineChk.checked = Boolean(hitapCfg.enabled);

    const setChk = document.getElementById("setChildHitapChk");
    if (setChk) setChk.checked = Boolean(hitapCfg.enabled);

    const setPill = document.getElementById("setChildHitapPill");
    if (setPill) {
      setPill.textContent = hitapCfg.enabled ? "Açık (Doğal Aralık)" : "Kapalı";
      setPill.className = "status-pill " + (hitapCfg.enabled ? "ok" : "");
    }
  }

  function setHitapEnabled(on) {
    hitapCfg = { ...loadHitap(), enabled: Boolean(on) };
    turnCounter = 0;
    lastDecisionAt = 0;
    saveHitap(hitapCfg);
    syncHitapCheckboxes();
    try {
      global.dispatchEvent(new CustomEvent("sud:childAddressChanged", { detail: { ...hitapCfg } }));
    } catch {}
  }

  // 1) Oda & Kurulum "Danışan Adı" (Deniz) kutusunun hemen yanina tick onay koy
  function mountInlineHitapTick() {
    const inp = global.SudCaseContext?.getElements?.().patientEl || document.getElementById("patientLabel") || document.getElementById("inpPatientName");
    if (!inp || document.getElementById("chkPatientHitapInline")) return;

    const row = document.createElement("div");
    row.className = "sud-patient-hitap-row";

    const lbl = document.createElement("label");
    lbl.className = "sud-hitap-tick-pill";
    lbl.title = "Oyun stüdyosu sesli konuşma ve geri bildirimlerde çocuğa ismiyle hitap et (Açıkken 3 turda bir doğal aralıkla)";
    lbl.innerHTML = `<input type="checkbox" id="chkPatientHitapInline" /><span>İsimle hitap et</span>`;

    inp.parentNode.insertBefore(row, inp);
    row.appendChild(inp);
    row.appendChild(lbl);

    const chk = lbl.querySelector("#chkPatientHitapInline");
    chk.addEventListener("change", () => setHitapEnabled(chk.checked));
    syncHitapCheckboxes();
  }

  // 2) /ayarlar sayfasindaki Hitap anahtarini bagla
  function mountSettingsHitapControl() {
    const chk = document.getElementById("setChildHitapChk");
    if (!chk || chk.dataset.boundV37 === "1") return;
    chk.dataset.boundV37 = "1";
    chk.addEventListener("change", () => setHitapEnabled(chk.checked));
    syncHitapCheckboxes();
  }

  // 3) TTS API (/api/ai/tts) ve tarayici speechSynthesis cagrilarinda hitap politikasini uygula
  function installTtsHitapHooks() {
    if (typeof global.fetch === "function" && !global.fetch.__sudHitapHooked) {
      const origFetch = global.fetch.bind(global);
      const wrappedFetch = function (input, init) {
        try {
          const url = typeof input === "string" ? input : (input?.url || "");
          if (/\/api\/ai\/tts\b/i.test(url) && init && typeof init.body === "string") {
            const payload = JSON.parse(init.body);
            if (payload && typeof payload.text === "string") {
              const nextText = processPhrase(payload.text, true);
              if (nextText !== payload.text) {
                const nextInit = { ...init, body: JSON.stringify({ ...payload, text: nextText }) };
                return origFetch(input, nextInit);
              }
            }
          }
        } catch {}
        return origFetch(input, init);
      };
      wrappedFetch.__sudHitapHooked = true;
      global.fetch = wrappedFetch;
    }

    if (global.speechSynthesis && typeof global.speechSynthesis.speak === "function" && !global.speechSynthesis.__sudHitapHooked) {
      const origSpeak = global.speechSynthesis.speak.bind(global.speechSynthesis);
      global.speechSynthesis.speak = function (utt) {
        try {
          if (utt && typeof utt.text === "string") {
            utt.text = processPhrase(utt.text, true);
          }
        } catch {}
        return origSpeak(utt);
      };
      global.speechSynthesis.__sudHitapHooked = true;
    }
  }

  // 4) K1 Oyun Studyosu geri bildirim cubugundaki (#csPrompt / #csFeedbackLine) hitap metnini canli senkronla
  function watchK1FeedbackLine() {
    let cleaning = false;
    const cleanEl = (el) => {
      if (!el || cleaning) return;
      if (el.children.length === 0) {
        const cur = el.textContent || "";
        const next = processPhrase(cur, false);
        if (next && next !== cur) {
          cleaning = true;
          el.textContent = next;
          global.setTimeout(() => { cleaning = false; }, 20);
        }
        return;
      }
      // Alt ogeler (<video>, <button>, <a> vb.) korunarak yalnizca dogrudan metin dugumleri temizlenir
      let changed = false;
      Array.from(el.childNodes).forEach((node) => {
        if (node.nodeType !== 3) return;
        const cur = node.nodeValue || "";
        if (!cur.trim()) return;
        const next = processPhrase(cur, false);
        if (next && next !== cur) {
          if (!changed) cleaning = true;
          changed = true;
          node.nodeValue = next;
        }
      });
      if (changed) {
        global.setTimeout(() => { cleaning = false; }, 20);
      }
    };

    const syncFeedbackNodes = () => {
      const fbLine = document.getElementById("csFeedbackLine");
      const promptEl = fbLine?.querySelector("#csPrompt") || document.getElementById("csPrompt");
      if (promptEl) cleanEl(promptEl);
      if (fbLine) cleanEl(fbLine);
    };

    syncFeedbackNodes();
    global.addEventListener("sud:childAddressChanged", syncFeedbackNodes);

    // SUD-19: 120 ms debounced tekil SudDomScheduler uzerinden dinle
    if (global.SudDomScheduler) {
      global.SudDomScheduler.register("tactile_hitap", () => {
        mountInlineHitapTick();
        syncFeedbackNodes();
      });
      return;
    }
    if (typeof global.MutationObserver !== "function") return;
    const obs = new MutationObserver(() => {
      mountInlineHitapTick();
      syncFeedbackNodes();
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function bootHitap() {
    installTtsHitapHooks();
    mountInlineHitapTick();
    mountSettingsHitapControl();
    watchK1FeedbackLine();
    syncHitapCheckboxes();
  }

  global.addEventListener("storage", (e) => {
    if (e.key === HITAP_KEY) syncHitapCheckboxes();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootHitap);
  else bootHitap();

  global.SudChildAddress = {
    isEnabled: () => loadHitap().enabled,
    setEnabled: setHitapEnabled,
    stripChildName,
    processPhrase,
  };
})(window);
