(function (global) {
  "use strict";

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const PIN_KEY = "sudeloji_drawer_pins_v1";
  const PREF_KEY = "sudeloji_maestro_prefs_v1";
  const TIP_KEY = "sudeloji_tips_enabled_v1";
  const PIN_SVG = '<svg viewBox="0 0 24 24"><path d="M12 17v5"/><path d="M9 4h6l1 6 3 3H5l3-3 1-6z"/></svg>';
  const GOLD_STAR_SVG = '<svg class="nx-hdr-logo" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="nxStarG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fff4c2"/><stop offset="50%" stop-color="#d8ae48"/><stop offset="100%" stop-color="#8b6518"/></linearGradient></defs><rect x="13" y="13" width="38" height="38" fill="none" stroke="url(#nxStarG)" stroke-width="4.2"/><rect x="13" y="13" width="38" height="38" fill="none" stroke="url(#nxStarG)" stroke-width="4.2" transform="rotate(45 32 32)"/></svg>';

  function loadJson(key, fallback) {
    try { return Object.assign({}, fallback, JSON.parse(localStorage.getItem(key) || "{}")); }
    catch { return Object.assign({}, fallback); }
  }

  function sendUsageMetric(cartridgeId, featureKey) {
    try {
      const theme = document.documentElement.getAttribute("data-theme") || "panel";
      const safeTheme = ["pastel", "light", "dark", "panel", "metallic"].includes(theme) ? theme : "panel";
      const deviceForm = window.innerWidth <= 640 ? "mobile" : (window.innerWidth <= 1024 ? "tablet" : "desktop");
      fetch("/api/telemetry/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartridge_id: cartridgeId || "general",
          feature_key: String(featureKey || "ui_action").toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 48),
          app_mode: document.body.dataset.appMode || "commercial",
          theme: safeTheme,
          device_form: deviceForm,
          event_count: 1,
        }),
      }).catch(() => {});
    } catch {}
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  class SudelojiShellMaestro {
    constructor(opts = {}) {
      this.dsp = opts.dsp || null;
      this.switchView = opts.switchView || (() => {});
      this.getActiveView = opts.getActiveView || (() => "setup");
      this.getRole = opts.getRole || (() => "expert");
      this.setTheme = opts.setTheme || (() => {});

      this.pins = loadJson(PIN_KEY, { top: false, bottom: false, left: false, right: false });
      this.prefs = loadJson(PREF_KEY, { voiceOn: true, lineOn: true });
      this.tipsEnabled = localStorage.getItem(TIP_KEY) !== "0";

      this.drawers = {};
      this.handles = {};
      this.hideTimers = {};
      this.guides = {};

      this.speaking = false;
      this.listening = false;
      this.activeAudio = null;
      this.outSource = null;
      this.audioCtx = null;
      this.outAnalyser = null;
      this.micStream = null;
      this.micSource = null;
      this.micAnalyser = null;
      this.recognition = null;
      this.rafId = null;
      this.deviceHes = "—";
    }

    init() {
      global.sudelojiShellMaestro = this;
      this._wrapTopAndBottom();
      this._buildLeftUserDrawer();
      this._buildRightMaestroDrawer();
      this._buildGlobalModals();
      this._buildGlobalTooltip();
      this._buildEdgeZonesAndHandles();
      this._bindTouchSwipes();
      this._applyPinLayout();
      this._watchPinnedHeights();
      this._loadGuides();
      this._loadDeviceHes();
      this._startTalkingLineLoop();
      this._syncUserCardLoop();
      this._bindCaseDossierButtons();

      global.addEventListener("sudeloji:view-changed", (e) => {
        const v = (e.detail && e.detail.view) || this.getActiveView();
        this._renderStageGuide(v);
        const cartMap = { setup: "general", control: "K1", media: "K1", k2: "K2", k3: "K3", k4: "K4", report: "K5", k6: "K6", admin: "general" };
        sendUsageMetric(cartMap[v] || "general", `view_${v}`);
      });
      global.addEventListener("sudeloji:theme-changed", (e) => sendUsageMetric("general", `theme_${(e.detail && e.detail.theme) || "custom"}`));
      global.addEventListener("sudeloji:sim-changed", (e) => sendUsageMetric("general", `sim_${(e.detail && e.detail.mode) || "3d"}`));
      global.addEventListener("sudeloji:spl-reading", (e) => this._updateSplVu(e.detail || {}));
      document.addEventListener("fullscreenchange", () => {
        const led = document.getElementById("topFsLed");
        if (led) led.dataset.led = document.fullscreenElement ? "on" : "off";
      });
    }

    _savePins() {
      localStorage.setItem(PIN_KEY, JSON.stringify(this.pins));
      this._applyPinLayout();
    }

    _savePrefs() {
      localStorage.setItem(PREF_KEY, JSON.stringify(this.prefs));
      this._syncMaestroControls();
    }

    _openRoleTab(tab) {
      if (global.sudelojiRoleGate && typeof global.sudelojiRoleGate.open === "function") global.sudelojiRoleGate.open(tab);
      else document.getElementById("roleGateTriggerBtn")?.click();
    }

    async _loadDeviceHes() {
      try {
        const r = await fetch("/api/health");
        if (!r.ok) return;
        const d = await r.json();
        this.deviceHes = d.device_hes || "—";
        const pill = document.getElementById("nxHdrHesPill");
        if (pill) {
          const shortHes = String(this.deviceHes || "—").replace(/^HES-SUD-/i, "");
          pill.textContent = `HES ${shortHes}`;
          pill.dataset.nxIpucu = `Cihaz HES Kimliği: ${this.deviceHes} (Lisans & QR ekranını açar)`;
        }
      } catch {}
    }

    _wrapTopAndBottom() {
      const shell = document.querySelector(".app-shell");
      const topbar = document.querySelector(".topbar");
      const proto = document.querySelector(".proto-strip");
      const bnav = document.querySelector(".bottom-nav");

      // Sudeloji 3B Akustik Lazer Hologram S Muhru (NexTR hologram motoru)
      const brand = topbar.querySelector(".brand");
      if (brand) {
        const brandSpan = brand.querySelector("span:first-child");
        if (brandSpan) brandSpan.textContent = "Sudeloji";
        if (global.SudelojiHoloSeal) {
          const seal = global.SudelojiHoloSeal.createElement({
            size: 34,
            id: "sudTopHoloSeal",
            tooltip: "Sudeloji — Akademik Vitrini yeni sekmede aç",
          });
          seal.addEventListener("click", () => window.open("/", "_blank", "noopener"));
          brand.prepend(seal);
        }
      }

      const lblMap = { pastel: "Pastel", light: "Aydınlık", dark: "Koyu", panel: "Panel", metallic: "Metalik" };
      topbar.querySelectorAll("#themeSeg button").forEach((b) => {
        if (lblMap[b.dataset.th]) b.textContent = lblMap[b.dataset.th];
      });

      const topDrawer = document.createElement("div");
      topDrawer.className = "nx-top-drawer";
      topDrawer.id = "nxTopDrawer";
      shell.insertBefore(topDrawer, topbar);
      topDrawer.appendChild(topbar);
      if (proto) topDrawer.appendChild(proto);

      const tools = topbar.querySelector(".top-tools");
      if (tools) {
        // 1) Eski statik SPL rozetini gizle -> yerine solda Konusan Cizgi + Hoparlor + tiklanabilir SPL VU Metre
        const oldSpl = document.getElementById("splBadge");
        if (oldSpl) oldSpl.style.display = "none";

        const ttsGrp = document.createElement("div");
        ttsGrp.className = "nx-top-tts-group";
        ttsGrp.dataset.nxIpucu = "Maestro TTS canlı konuşan ses çizgisi ve seslendirme aç/kapa düğmesi";
        ttsGrp.innerHTML = `
          <canvas id="nxTopVoiceLine" class="nx-top-voice-canvas" width="156" height="44"></canvas>
          <button type="button" id="nxTopSpeakerBtn" class="nx-top-icon-btn nx-speaker-btn" style="height:24px;min-width:24px;padding:0 5px;border:none;background:transparent;" data-nx-ipucu="TTS Seslendirmeyi Aç / Sustur" aria-label="TTS Seslendirme">
            <svg id="nxTopSpeakerSvg" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>
          </button>
        `;
        tools.prepend(ttsGrp);

        // 2) Tiklanabilir SPL + Canli 8-Segment VU Metre + Sayisal dBA
        const splBtn = document.createElement("button");
        splBtn.type = "button";
        splBtn.id = "nxTopSplBtn";
        splBtn.className = "nx-spl-meter-btn nx-led-host";
        splBtn.dataset.nxIpucu = "SPL (Sound Pressure Level — Ortam Ses Basınç Düzeyi): Mikrofonla oda gürültüsünü açmak/kapatmak için tıklayın";
        const segHeights = [4, 6, 7, 9, 10, 11, 13, 14];
        const segHtml = segHeights.map((h, i) => `<span class="nx-vu-seg" data-vu="${i}" style="height:${h}px;"></span>`).join("");
        splBtn.innerHTML = `<span>SPL</span><span class="nx-vu-bars" id="nxSplVuBars">${segHtml}</span><span class="nx-spl-num" id="nxSplNum">Kapalı</span><span class="nx-btn-led" id="nxSplLed" data-led="off"></span>`;
        splBtn.addEventListener("click", () => document.getElementById("toggleSplBtn")?.click());
        ttsGrp.after(splBtn);

        // 3) HES + Sozlesme + Iletisim Zarfi + Ipuclari + ? + F11 + Maestro AI + Cikis + Pin
        const hesBtn = document.createElement("button");
        hesBtn.type = "button";
        hesBtn.id = "nxHdrHesPill";
        hesBtn.className = "nx-top-icon-btn";
        hesBtn.style.fontFamily = "ui-monospace, Consolas, monospace";
        hesBtn.style.fontSize = "11px";
        hesBtn.textContent = "HES: —";
        hesBtn.dataset.nxIpucu = "Bu cihaza tanımlı donanım HES kimliği (Lisans & QR ekranını açar)";
        hesBtn.addEventListener("click", () => document.querySelector("#topModalTriggers .lic-badge-btn:nth-child(1)")?.click());
        tools.appendChild(hesBtn);

        const contBtn = document.createElement("button");
        contBtn.type = "button";
        contBtn.id = "nxHdrContractBtn";
        contBtn.className = "nx-top-icon-btn";
        contBtn.dataset.nxIpucu = "KVKK, Kullanım Sözleşmesi ve Tıbbi Tanı Feragatnamesini açar";
        contBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 16h5"/></svg>';
        contBtn.addEventListener("click", () => this.openInfoModal("contract"));
        tools.appendChild(contBtn);

        const mailBtn = document.createElement("button");
        mailBtn.type = "button";
        mailBtn.id = "nxHdrContactBtn";
        mailBtn.className = "nx-top-icon-btn";
        mailBtn.dataset.nxIpucu = "İletişim kanalları (WhatsApp, Web Sitesi, E-posta)";
        mailBtn.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>';
        mailBtn.addEventListener("click", () => this.openInfoModal("contact"));
        tools.appendChild(mailBtn);

        const tipBtn = document.createElement("button");
        tipBtn.type = "button";
        tipBtn.id = "nxHdrTipsBtn";
        tipBtn.className = "nx-top-icon-btn" + (this.tipsEnabled ? " active" : "");
        tipBtn.dataset.nxIpucu = "Açıklayıcı tooltip ipuçlarını açıp kapatır";
        tipBtn.textContent = "İpucu";
        tipBtn.addEventListener("click", () => {
          this.tipsEnabled = !this.tipsEnabled;
          localStorage.setItem(TIP_KEY, this.tipsEnabled ? "1" : "0");
          tipBtn.classList.toggle("active", this.tipsEnabled);
          if (!this.tipsEnabled) document.getElementById("nx-global-tip")?.classList.remove("show");
        });
        tools.appendChild(tipBtn);

        const helpBtn = document.createElement("a");
        helpBtn.href = "/";
        helpBtn.target = "_blank";
        helpBtn.rel = "noopener";
        helpBtn.className = "nx-top-icon-btn";
        helpBtn.dataset.nxIpucu = "Akademik Giriş Vitrini, Sude CENĞİZ künye, ODY372 & Pasif Akustik bağlantılarını yeni sekmede açar";
        helpBtn.textContent = "?";
        tools.appendChild(helpBtn);

        const fsBtn = document.createElement("button");
        fsBtn.type = "button";
        fsBtn.id = "topFsBtn";
        fsBtn.className = "nx-top-icon-btn nx-led-host";
        fsBtn.dataset.nxIpucu = "Tam Ekran (F11) modunu aç / kapat";
        fsBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span class="nx-btn-led" id="topFsLed" data-led="off"></span>';
        fsBtn.addEventListener("click", toggleFullscreen);
        tools.appendChild(fsBtn);

        const mBtn = document.createElement("button");
        mBtn.type = "button";
        mBtn.id = "topMaestroBtn";
        mBtn.className = "nx-top-icon-btn nx-led-host";
        mBtn.dataset.nxIpucu = "Maestro Odyolog AI sesli rehber panelini aç";
        mBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3a4 4 0 0 1 4 4v5a4 4 0 1 1-8 0V7a4 4 0 0 1 4-4z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg><span class="nx-btn-led" id="topMaestroLed" data-led="off"></span>';
        mBtn.addEventListener("click", () => this.toggleDrawer("right"));
        tools.appendChild(mBtn);

        const outBtn = document.createElement("button");
        outBtn.type = "button";
        outBtn.id = "nxHdrLogoutBtn";
        outBtn.className = "nx-top-icon-btn";
        outBtn.dataset.nxIpucu = "Aktif rol ve yönetici oturumundan güvenli çıkış yap";
        outBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>';
        outBtn.addEventListener("click", () => {
          sessionStorage.removeItem("sudeloji_active_role");
          sessionStorage.removeItem("sudeloji_admin_pin");
          this.stopSpeech();
          this._openRoleTab("recognize");
        });
        tools.appendChild(outBtn);

        const pinTop = document.createElement("button");
        pinTop.type = "button";
        pinTop.className = "nx-pin-btn";
        pinTop.id = "pinBtnTop";
        pinTop.dataset.nxIpucu = "Üst çubuğu sabitle / gizlenebilir yap";
        pinTop.innerHTML = PIN_SVG;
        pinTop.addEventListener("click", () => { this.pins.top = !this.pins.top; this._savePins(); });
        tools.appendChild(pinTop);

        // Hoparlor dugmesi olayi
        document.getElementById("nxTopSpeakerBtn")?.addEventListener("click", () => {
          this.prefs.voiceOn = !this.prefs.voiceOn;
          if (!this.prefs.voiceOn) this.stopSpeech();
          this._savePrefs();
        });
      }

      let botDrawer = null;
      if (bnav) {
        botDrawer = document.createElement("div");
        botDrawer.className = "nx-bot-drawer";
        botDrawer.id = "nxBotDrawer";
        shell.appendChild(botDrawer);
        botDrawer.appendChild(bnav);

        const pinBot = document.createElement("button");
        pinBot.type = "button";
        pinBot.className = "nx-pin-btn";
        pinBot.id = "pinBtnBottom";
        pinBot.dataset.nxIpucu = "Alt modül çubuğunu sabitle / gizlenebilir yap";
        pinBot.innerHTML = PIN_SVG;
        pinBot.addEventListener("click", () => { this.pins.bottom = !this.pins.bottom; this._savePins(); });
        bnav.appendChild(pinBot);
      }

      this.drawers.top = topDrawer;
      this.drawers.bottom = botDrawer;
      this._attachAutoHide("top", topDrawer);
      if (botDrawer) this._attachAutoHide("bottom", botDrawer);
    }

    _updateSplVu(detail) {
      const numEl = document.getElementById("nxSplNum");
      const ledEl = document.getElementById("nxSplLed");
      const bars = document.querySelectorAll("#nxSplVuBars .nx-vu-seg");
      if (!detail || !detail.active || detail.db === null || detail.db === undefined) {
        if (numEl) numEl.textContent = "Kapalı";
        if (ledEl) ledEl.dataset.led = "off";
        bars.forEach((b) => { b.className = "nx-vu-seg"; });
        return;
      }
      const db = Number(detail.db);
      if (numEl) numEl.textContent = `${db.toFixed(0)} dBA`;
      if (ledEl) ledEl.dataset.led = db >= 45 ? "warn" : "on";
      const litCount = Math.max(1, Math.min(8, Math.round(((db - 25) / 60) * 8)));
      bars.forEach((b, idx) => {
        if (idx < litCount) {
          b.className = "nx-vu-seg " + (idx >= 6 ? "lit-hi" : (idx >= 4 ? "lit-warn" : "lit-ok"));
        } else {
          b.className = "nx-vu-seg";
        }
      });
    }

    _watchPinnedHeights() {
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(() => this._applyPinLayout());
      if (this.drawers.top) ro.observe(this.drawers.top);
      if (this.drawers.bottom) ro.observe(this.drawers.bottom);
    }

    _buildGlobalTooltip() {
      // Yuzen siyah tooltip balonu devre disi (mobilde yazilari ortmemesi ve sade medikal arayuz icin)
      this.tipsEnabled = false;
      try { localStorage.setItem(TIP_KEY, "0"); } catch {}
      document.getElementById("nx-global-tip")?.remove();
    }

    _buildGlobalModals() {
      const bd = document.createElement("div");
      bd.id = "nxInfoModalBg";
      bd.className = "sim3d-aux-backdrop";
      bd.innerHTML = `
        <div class="sim3d-aux-modal" role="dialog" aria-modal="true" style="width:min(600px, 95vw);">
          <div class="sim3d-aux-head">
            <div class="sim3d-aux-title"><span class="sim3d-plate-dot"></span><span id="nxInfoModalTitle">Bilgi</span></div>
            <button type="button" class="btn" id="nxInfoModalClose">Kapat</button>
          </div>
          <div id="nxInfoModalBody" style="display:grid; gap:10px; font-size:13px; line-height:1.5; max-height:74dvh; overflow-y:auto;"></div>
        </div>
      `;
      document.body.appendChild(bd);
      bd.querySelector("#nxInfoModalClose").addEventListener("click", () => bd.classList.remove("open"));
      bd.addEventListener("click", (e) => { if (e.target === bd) bd.classList.remove("open"); });
    }

    openInfoModal(kind) {
      const bd = document.getElementById("nxInfoModalBg");
      const tEl = document.getElementById("nxInfoModalTitle");
      const bEl = document.getElementById("nxInfoModalBody");
      if (!bd || !tEl || !bEl) return;

      if (kind === "contract") {
        tEl.textContent = "KVKK, Kullanım Sözleşmesi ve Tıbbi Feragatname";
        bEl.innerHTML = `
          <div class="ai-note"><strong>1. Tıbbi Tanı &amp; Kalibrasyon Feragatnamesi:</strong> Sudeloji araçları eğitim, akademik sunum ve rehabilitasyon destek amaçlıdır; tıbbi cihaz (CE/MDR) sertifikalı değildir ve ANSI S3.6 kalibrasyonlu klinik tanı yerine geçmez.</div>
          <div class="ai-note"><strong>2. KVKK Yerel Veri Politikası:</strong> Vaka adı soyadı, vasi/veli bilgileri ve oturum kayıtları yalnızca bu cihazdaki SQLite veritabanında tutulur. Dışarı aktarılan CSV, istatistik ve Drive özetlerine hasta kimliği aktarılmaz.</div>
          <div class="ai-note"><strong>3. Akademik Künye &amp; Üretici:</strong> Ody. Öğr. Sude CENĞİZ (22395057) · Başkent Üniversitesi Odyoloji · Üretici: Ümit CENGİZ &amp; Gemini NEON · Cihaz HES: <code>${escHtml(this.deviceHes)}</code>.</div>
        `;
      } else if (kind === "contact") {
        tEl.textContent = "Sudeloji & NexTR İletişim ve Akademik Bağlantılar";
        bEl.innerHTML = `
          <div class="ai-note"><strong>Üretici &amp; Geliştirme:</strong> Ümit CENGİZ &amp; Gemini NEON · <strong>Akademik Uygulayıcı:</strong> Ody. Öğr. Sude CENĞİZ (Başkent Üniversitesi Odyoloji)</div>
          <div class="btn-row">
            <a class="btn ok" href="https://wa.me/?text=Merhaba%20Sudeloji%20NexTR" target="_blank" rel="noopener">WhatsApp İletişim</a>
            <a class="btn primary" href="https://odyoloji.nextr.tr" target="_blank" rel="noopener">https://odyoloji.nextr.tr</a>
            <a class="btn" href="https://nextr.tr" target="_blank" rel="noopener">https://nextr.tr</a>
            <a class="btn" href="mailto:destek@nextr.tr">destek@nextr.tr</a>
          </div>
          <div class="btn-row">
            <a class="btn" href="/" target="_blank" rel="noopener">Ana Sayfa / Vitrin (/)</a>
            <a class="btn" href="/sunum/ody372" target="_blank" rel="noopener">ODY372 Ders Sunumu</a>
            <a class="btn" href="/sunum/pasif-akustik" target="_blank" rel="noopener">Pasif Akustik Portalı</a>
          </div>
        `;
      }
      bd.classList.add("open");
    }

    _bindCaseDossierButtons() {
      document.querySelectorAll("#caseDossierBar [data-dossier-open]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const section = btn.dataset.dossierOpen;
          if (section === "rapor") {
            this.switchView("report");
            return;
          }
          this.openCaseDossierModal(section);
        });
      });
    }

    async openCaseDossierModal(section) {
      const bd = document.getElementById("nxInfoModalBg");
      const tEl = document.getElementById("nxInfoModalTitle");
      const bEl = document.getElementById("nxInfoModalBody");
      const caseCode = (document.getElementById("caseCode")?.value || "VK-2026-001").trim().toUpperCase();
      let dossier = { case: null, sessions: [] };
      try {
        const r = await fetch(`/api/cases/${encodeURIComponent(caseCode)}/dossier`);
        if (r.ok) dossier = await r.json();
      } catch {}
      const c = dossier.case || {};

      if (section === "islemler") {
        tEl.textContent = `İşlem ve Oturum Geçmişi — ${caseCode}`;
        const rows = (dossier.sessions || []).map((s) =>
          `<div class="log-item"><span>${escHtml(s.session_id)} · ${escHtml(s.cartridge_id)} (${escHtml(s.role)})</span><span>${s.total_trials || 0} deneme · ${s.correct_trials || 0} doğru</span></div>`
        ).join("") || '<div class="ai-note">Bu vaka kodu için henüz kayıtlı oturum yok.</div>';
        bEl.innerHTML = `<div class="log-list" style="max-height:300px;">${rows}</div>`;
        bd.classList.add("open");
        return;
      }

      const titles = {
        vaka: `Vaka & Vasi Kimlik Eşleşmesi — ${caseCode} (Yerel KVKK)`,
        onay: `2. Üst Onay / Danışman Merci — ${caseCode}`,
        iletisim: `Vaka / Vasi İletişim Bilgileri — ${caseCode}`,
      };
      tEl.textContent = titles[section] || `Vaka Dosyası — ${caseCode}`;

      const showVaka = section === "vaka";
      const showOnay = section === "onay";
      const showIl = section === "iletisim";

      bEl.innerHTML = `
        <div class="ai-note">Vaka Kodu: <strong>${escHtml(caseCode)}</strong> · Bu bilgiler yalnızca yerel cihazda saklanır, dışarıya aktarılmaz.</div>
        <div style="display:${showVaka ? "grid" : "none"}; gap:8px;">
          <div class="field"><label>Vaka Adı Soyadı</label><input id="dosPatName" class="text-input" value="${escHtml(c.patient_full_name || "")}" placeholder="Örn: Deniz Yılmaz" /></div>
          <div class="field"><label>Vasi / Veli Adı Soyadı</label><input id="dosGuardName" class="text-input" value="${escHtml(c.guardian_name || "")}" placeholder="Örn: Ayşe Yılmaz" /></div>
          <div class="field"><label>Yakınlık Derecesi</label><input id="dosGuardRel" class="text-input" value="${escHtml(c.guardian_relation || "")}" placeholder="Anne / Baba / Vasi" /></div>
        </div>
        <div style="display:${showOnay ? "grid" : "none"}; gap:8px;">
          <div class="field"><label>2. Üst Onay / Danışman Adı ve Unvanı</label><input id="dosSupName" class="text-input" value="${escHtml(c.supervisor_name || "Dr. Öğr. Üyesi Eda Çakmak Aktan")}" placeholder="Uzman Odyolog / Öğretim Üyesi" /></div>
          <div class="field"><label>Kurum / Üniversite</label><input id="dosSupOrg" class="text-input" value="${escHtml(c.supervisor_org || "Başkent Üniversitesi Odyoloji Bölümü")}" placeholder="Üniversite / Klinik" /></div>
          <label class="rg-check-row"><input id="dosSupOk" type="checkbox" ${c.supervisor_approved ? "checked" : ""} /><span>2. Üst Onay / Danışman kontrolü tamamlandı</span></label>
        </div>
        <div style="display:${showIl ? "grid" : "none"}; gap:8px;">
          <div class="field"><label>Vaka / Vasi Telefon</label><input id="dosPhone" class="text-input" value="${escHtml(c.guardian_phone || "")}" placeholder="05XX XXX XX XX" /></div>
          <div class="field"><label>Vaka / Vasi E-posta</label><input id="dosEmail" class="text-input" type="email" value="${escHtml(c.guardian_email || "")}" placeholder="veli@ornek.com" /></div>
        </div>
        <div class="btn-row" style="justify-content:space-between; align-items:center;">
          <span id="dosSaveMsg" style="font-size:12px; color:var(--muted);"></span>
          <button type="button" class="btn ok" id="dosSaveBtn">Vaka Dosyasına Kaydet</button>
        </div>
      `;

      bEl.querySelector("#dosSaveBtn").addEventListener("click", async () => {
        const payload = { case_code: caseCode };
        if (showVaka) {
          payload.patient_full_name = bEl.querySelector("#dosPatName").value.trim();
          payload.guardian_name = bEl.querySelector("#dosGuardName").value.trim();
          payload.guardian_relation = bEl.querySelector("#dosGuardRel").value.trim();
        } else if (showOnay) {
          payload.supervisor_name = bEl.querySelector("#dosSupName").value.trim();
          payload.supervisor_org = bEl.querySelector("#dosSupOrg").value.trim();
          payload.supervisor_approved = bEl.querySelector("#dosSupOk").checked;
        } else if (showIl) {
          payload.guardian_phone = bEl.querySelector("#dosPhone").value.trim();
          payload.guardian_email = bEl.querySelector("#dosEmail").value.trim();
        }
        const r = await fetch("/api/cases", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const msg = bEl.querySelector("#dosSaveMsg");
        if (r.ok) {
          msg.textContent = "Yerel vaka dosyasına kaydedildi.";
          if (showVaka && payload.patient_full_name) {
            const pIn = document.getElementById("patientLabel");
            if (pIn) { pIn.value = payload.patient_full_name; pIn.dispatchEvent(new Event("input")); }
          }
        } else {
          msg.textContent = "Kaydedilemedi.";
        }
      });
      bd.classList.add("open");
    }

    _buildLeftUserDrawer() {
      const el = document.createElement("aside");
      el.className = "nx-left-drawer";
      el.id = "nxLeftDrawer";
      el.innerHTML = `
        <div class="nx-drawer-head">
          <div class="nx-drawer-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>
            <span>Kullanıcı &amp; Hesap</span>
          </div>
          <button type="button" class="nx-pin-btn" id="pinBtnLeft" data-nx-ipucu="Kullanıcı menüsünü sabitle">${PIN_SVG}</button>
        </div>

        <div class="nx-user-card">
          <div class="nx-user-name" id="nxUserCardName">Ody. Öğr. Sude CENĞİZ</div>
          <div class="nx-user-meta" id="nxUserCardMeta">Rol: — · Lisans: Yükleniyor...</div>
        </div>

        <div class="nx-left-list" id="nxLeftUserList">
          <button type="button" class="nx-left-item" data-uact="recognize">
            <svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4z"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M17 5l2 2 3-3"/></svg>
            <span>Beni Tanı (Cihaz HES)<span class="nx-left-item-sub">Otomatik profil &amp; cihaz eşleştirme</span></span>
            <span class="nx-btn-led" data-led="on"></span>
          </button>

          <button type="button" class="nx-left-item" data-uact="roles">
            <svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 19h5a4 4 0 0 0-3-3.8"/></svg>
            <span>Rol &amp; Ekran Modu Seç<span class="nx-left-item-sub">Çocuk · Ebeveyn · Öğrenci · Odyolog</span></span>
            <span class="nx-btn-led" data-led="off"></span>
          </button>

          <button type="button" class="nx-left-item" data-uact="register">
            <svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="3.5"/><path d="M3 20a7 7 0 0 1 14 0"/><path d="M19 8v6M16 11h6"/></svg>
            <span>Üye Ol / Bilgi Güncelle<span class="nx-left-item-sub">30 gün deneme · KVKK kaydı</span></span>
            <span class="nx-btn-led" data-led="off"></span>
          </button>

          <button type="button" class="nx-left-item" data-uact="license">
            <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h6M7 14h4"/><circle cx="17" cy="12" r="2"/></svg>
            <span>HES Lisans &amp; QR Aktarım<span class="nx-left-item-sub" id="nxLeftLicSub">Durum kontrol ediliyor...</span></span>
            <span class="nx-btn-led" id="nxLeftLicLed" data-led="off"></span>
          </button>

          <button type="button" class="nx-left-item" data-uact="backup">
            <svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 19h16"/></svg>
            <span>Yedekleme, LAN QR &amp; Yorum<span class="nx-left-item-sub">.sudbak şifreli yedek &amp; istatistik</span></span>
            <span class="nx-btn-led" data-led="off"></span>
          </button>

          <button type="button" class="nx-left-item" data-uact="vitrin">
            <svg viewBox="0 0 24 24"><path d="M3 10.5L12 4l9 6.5"/><path d="M5 9.5V20h14V9.5"/></svg>
            <span>Akademik Giriş &amp; Sunumlar<span class="nx-left-item-sub">Vitrin · ODY372 · Pasif Akustik</span></span>
            <span class="nx-btn-led" data-led="on"></span>
          </button>

          <button type="button" class="nx-left-item" data-uact="admin">
            <svg viewBox="0 0 24 24"><path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/><path d="M9.5 12.2l1.8 1.8 3.5-3.8"/></svg>
            <span>Yönetici / Admin Konsolu<span class="nx-left-item-sub">Üyeler, HES QR üretimi, Drive</span></span>
            <span class="nx-btn-led" data-led="off"></span>
          </button>
        </div>

        <div class="nx-left-foot">
          <div style="font-size:11px; color:var(--hdr-muted);">Metalik Kabuk &amp; Ekran</div>
          <div class="btn-row">
            <button type="button" class="btn" data-qth="panel" style="flex:1;">Panel</button>
            <button type="button" class="btn" data-qth="dark" style="flex:1;">Koyu</button>
            <button type="button" class="btn" data-qth="metallic" style="flex:1;">Metalik</button>
          </div>
          <button type="button" class="btn primary" id="nxLeftFsBtn" style="width:100%; justify-content:center;">Tam Ekran Modu (F11)</button>
        </div>
      `;
      document.body.appendChild(el);

      el.querySelectorAll("[data-uact]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.dataset.uact;
          if (!this.pins.left) this.closeDrawer("left");
          if (act === "recognize" || act === "roles" || act === "register") this._openRoleTab(act);
          else if (act === "vitrin") window.open("/", "_blank", "noopener");
          else if (act === "admin") {
            if (sessionStorage.getItem("sudeloji_admin_pin") && document.body.dataset.appMode !== "academic") global.sudelojiRoleGate?.applyRole("admin", true);
            else this._openRoleTab("login");
          } else if (act === "license") document.querySelector("#topModalTriggers .lic-badge-btn:nth-child(1)")?.click();
          else if (act === "backup") document.querySelector("#topModalTriggers .lic-badge-btn:nth-child(2)")?.click();
        });
      });

      el.querySelectorAll("[data-qth]").forEach((b) => b.addEventListener("click", () => this.setTheme(b.dataset.qth)));
      el.querySelector("#nxLeftFsBtn").addEventListener("click", toggleFullscreen);
      el.querySelector("#pinBtnLeft").addEventListener("click", () => { this.pins.left = !this.pins.left; this._savePins(); });

      this.drawers.left = el;
      this._attachAutoHide("left", el);
    }

    _syncUserCardLoop() {
      const update = () => {
        const aud = (document.getElementById("hdrAudiologist")?.textContent || "Ody. Öğr. Sude CENĞİZ").trim();
        const roleTxt = (document.getElementById("activeRoleBadgeText")?.textContent || "Rol: —").trim();
        const licTxt = (document.getElementById("licBtnTxt")?.textContent || "Deneme").trim();
        const licLed = document.getElementById("licLed");
        const nameEl = document.getElementById("nxUserCardName");
        const metaEl = document.getElementById("nxUserCardMeta");
        const subEl = document.getElementById("nxLeftLicSub");
        const leftLed = document.getElementById("nxLeftLicLed");
        if (nameEl && nameEl.textContent !== aud) nameEl.textContent = aud;
        const metaStr = `${roleTxt} · ${licTxt}`;
        if (metaEl && metaEl.textContent !== metaStr) metaEl.textContent = metaStr;
        if (subEl && subEl.textContent !== licTxt) subEl.textContent = licTxt;
        if (leftLed && licLed) {
          const nextLed = licLed.classList.contains("ok") ? "on" : (licLed.classList.contains("warn") ? "warn" : "off");
          if (leftLed.dataset.led !== nextLed) leftLed.dataset.led = nextLed;
        }
      };
      update();
      global.setInterval(update, 1800);
    }

    _buildRightMaestroDrawer() {
      const el = document.createElement("aside");
      el.className = "nx-right-drawer";
      el.id = "nxRightDrawer";
      el.innerHTML = `
        <div class="nx-drawer-head">
          <div class="nx-drawer-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2a4 4 0 0 1 4 4v5a4 4 0 1 1-8 0V6a4 4 0 0 1 4-4z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/></svg>
            <span>Maestro Odyolog AI</span>
          </div>
        </div>

        <div class="sud-ai-media-bar" id="sudAiMediaBar" role="toolbar" aria-label="AI Seslendirme Kontrolleri">
          <button type="button" class="sud-ai-mbtn" data-ai-act="prev" aria-label="Önceki Adım"><svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="6" y2="18"/><polygon points="18 6 9 12 18 18"/></svg></button>
          <button type="button" class="sud-ai-mbtn" data-ai-act="play" aria-label="Oynat"><svg viewBox="0 0 24 24"><polygon points="7 5 19 12 7 19"/></svg></button>
          <button type="button" class="sud-ai-mbtn" data-ai-act="pause" aria-label="Duraklat"><svg viewBox="0 0 24 24"><line x1="9" y1="6" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="18"/></svg></button>
          <button type="button" class="sud-ai-mbtn" data-ai-act="stop" aria-label="Durdur"><svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="1"/></svg></button>
          <button type="button" class="sud-ai-mbtn" data-ai-act="replay" aria-label="Tekrar Oynat"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><polyline points="4 4 4 8.5 8.5 8.5"/></svg></button>
          <button type="button" class="sud-ai-mbtn" data-ai-act="next" aria-label="Sonraki Adım"><svg viewBox="0 0 24 24"><polygon points="6 6 15 12 6 18"/><line x1="18" y1="6" x2="18" y2="18"/></svg></button>
        </div>

        <div id="sudNxCoachHolder"></div>

        <div id="maestroChat" class="maestro-chat">
          <div class="maestro-msg ai">Bu sayfadaki klinik adımlar ve ölçümler hakkında soru sorabilirsiniz.</div>
        </div>

        <div class="maestro-input-row">
          <input id="maestroInput" class="text-input" placeholder="Bu ekran hakkında yazın..." />
          <button type="button" id="maestroMicBtn" class="sud-ai-mic-inline" aria-label="Mikrofon"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="10" rx="3"/><path d="M6 11a6 6 0 0 0 12 0"/><line x1="12" y1="17" x2="12" y2="21"/></svg></button>
          <button id="maestroSendBtn" class="btn primary" type="button">Gönder</button>
        </div>
      `;
      document.body.appendChild(el);

      const getSpeakSummary = () => {
        const commTxt = global.SudClinicalCommentary?.getSpokenSummary?.();
        if (commTxt) return commTxt;
        const coachTxt = global.SudMaestroCoach?.composeStepSpeech?.("detail");
        if (coachTxt) return coachTxt;
        return document.getElementById("sudLcdV3Title")?.textContent || "Sudeloji";
      };

      el.querySelector("#sudAiMediaBar")?.addEventListener("click", (e) => {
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
          this.stopSpeech();
          lcd?.stopSpeech?.();
        } else if (act === "replay") {
          if (lcd?.replaySpeech && lcd.replaySpeech()) return;
          lcd?.speakForced?.(getSpeakSummary());
        }
      });

      el.querySelector("#maestroMicBtn")?.addEventListener("click", () => this._toggleMicCommand());
      el.querySelector("#maestroSendBtn")?.addEventListener("click", () => this._submitPrompt());
      el.querySelector("#maestroInput")?.addEventListener("keydown", (e) => { if (e.key === "Enter") this._submitPrompt(); });

      this.drawers.right = el;
      this._syncMaestroControls();
    }

    _buildEdgeZonesAndHandles() {
      const specs = [
        { side: "top", text: "Üst Panel", icon: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>' },
        { side: "bottom", text: "Modüller", icon: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>' },
        { side: "left", text: "Kullanıcı", icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>' },
        { side: "right", text: "Maestro AI", icon: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>' },
      ];
      specs.forEach(({ side, text, icon }) => {
        const handle = document.createElement("button");
        handle.type = "button";
        handle.className = `nx-handle ${side}`;
        handle.innerHTML = `${icon}<span>${text}</span>`;
        handle.addEventListener("click", () => this.openDrawer(side));
        document.body.appendChild(handle);
        this.handles[side] = handle;
      });
    }

    _attachAutoHide() {
      // SUD-18: Tıklama-tabanlı çekmece aç/kapa (SudEdgeGuard dış-tıklama/ESC ile yönetir).
    }

    _bindTouchSwipes() {
      let sx = 0, sy = 0, edge = null;
      document.addEventListener("touchstart", (e) => {
        if (document.documentElement.getAttribute("data-sud-lcd") === "1") { edge = null; return; }
        if (!e.touches || !e.touches.length) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        const w = window.innerWidth, h = window.innerHeight;
        edge = sy < 24 ? "top" : sy > h - 24 ? "bottom" : sx < 24 ? "left" : sx > w - 24 ? "right" : null;
      }, { passive: true });
      document.addEventListener("touchend", (e) => {
        if (document.documentElement.getAttribute("data-sud-lcd") === "1") { edge = null; return; }
        if (!edge || !e.changedTouches || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (edge === "top" && dy > 26) this.openDrawer("top");
        else if (edge === "bottom" && dy < -26) this.openDrawer("bottom");
        else if (edge === "left" && dx > 26) this.openDrawer("left");
        else if (edge === "right" && dx < -26) this.openDrawer("right");
        edge = null;
      }, { passive: true });
    }

    openDrawer(side) {
      if (this.hideTimers[side]) { clearTimeout(this.hideTimers[side]); this.hideTimers[side] = null; }
      const d = this.drawers[side];
      if (!d) return;
      d.classList.add("open");
      if (this.handles[side]) this.handles[side].classList.add("hidden-by-open");
      if (side === "right") {
        const led = document.getElementById("topMaestroLed");
        if (led) led.dataset.led = "on";
      }
    }

    closeDrawer(side) {
      if (this.pins[side]) return;
      const d = this.drawers[side];
      if (!d) return;
      d.classList.remove("open");
      if (this.handles[side]) this.handles[side].classList.remove("hidden-by-open");
      if (side === "right" && !this.speaking && !this.listening) {
        const led = document.getElementById("topMaestroLed");
        if (led) led.dataset.led = "off";
      }
    }

    toggleDrawer(side) {
      const d = this.drawers[side];
      if (!d) return;
      if (d.classList.contains("open") && !this.pins[side]) this.closeDrawer(side);
      else this.openDrawer(side);
    }

    _applyPinLayout() {
      const root = document.documentElement;
      ["top", "bottom", "left", "right"].forEach((s) => {
        const d = this.drawers[s];
        const pinned = Boolean(this.pins[s]);
        if (d) {
          d.classList.toggle("pinned", pinned);
          if (pinned) d.classList.add("open");
          else d.classList.remove("open");
        }
        if (this.handles[s]) this.handles[s].classList.toggle("hidden-by-open", pinned);
        const pb = document.getElementById("pinBtn" + s.charAt(0).toUpperCase() + s.slice(1));
        if (pb) pb.classList.toggle("pinned", pinned);
      });

      const topH = this.pins.top && this.drawers.top ? Math.ceil(this.drawers.top.getBoundingClientRect().height) : 0;
      const botH = this.pins.bottom && this.drawers.bottom ? Math.ceil(this.drawers.bottom.getBoundingClientRect().height) : 0;
      const leftW = this.pins.left ? 280 : 0;
      const rightW = this.pins.right ? Math.min(370, Math.round(window.innerWidth * 0.92)) + 12 : 0;
      root.style.setProperty("--top-pinned-h", `${topH}px`);
      root.style.setProperty("--bot-pinned-h", `${botH}px`);
      root.style.setProperty("--left-pinned-w", `${leftW}px`);
      root.style.setProperty("--right-pinned-w", `${rightW}px`);
      root.style.setProperty("--sud-pin-left", `${leftW}px`);
      root.style.setProperty("--sud-pin-right", `${rightW}px`);
      if (this.pins.left || this.pins.right || this.pins.top || this.pins.bottom) {
        root.setAttribute("data-sud-pinned-active", "1");
      } else {
        root.removeAttribute("data-sud-pinned-active");
      }
    }

    _syncMaestroControls() {
      const vLed = document.getElementById("maestroVoiceLed");
      const lLed = document.getElementById("maestroLineLed");
      const mLed = document.getElementById("maestroMicLed");
      const mBtn = document.getElementById("maestroMicBtn");
      const lBox = document.getElementById("maestroLineBox");
      if (vLed) vLed.dataset.led = this.prefs.voiceOn ? "on" : "off";
      if (lLed) lLed.dataset.led = this.prefs.lineOn ? "on" : "off";
      if (mLed) mLed.dataset.led = this.listening ? "on" : "off";
      if (mBtn) mBtn.classList.toggle("is-listening", Boolean(this.listening));
      if (lBox) lBox.classList.toggle("hidden", !this.prefs.lineOn);

      const spkBtn = document.getElementById("nxTopSpeakerBtn");
      const spkSvg = document.getElementById("nxTopSpeakerSvg");
      if (spkBtn) spkBtn.classList.toggle("muted", !this.prefs.voiceOn);
      if (spkSvg) {
        spkSvg.innerHTML = this.prefs.voiceOn
          ? '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/>'
          : '<path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>';
      }
    }

    async _loadGuides() {
      try {
        const r = await fetch("/api/ai/guides");
        if (!r.ok) return;
        const d = await r.json();
        this.guides = d.stages || {};
        this._renderStageGuide(this.getActiveView());
      } catch {}
    }

    _renderStageGuide(viewName) {
      const titleEl = document.getElementById("maestroStageTitle");
      const box = document.getElementById("maestroStageSteps");
      if (!box) return;
      const g = this.guides[viewName] || this.guides.setup;
      if (!g) return;
      if (titleEl) titleEl.textContent = g.title;
      box.innerHTML = "";
      (g.steps || []).forEach((st) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "maestro-step-btn nx-led-host";
        b.innerHTML = `<span><strong>${escHtml(st.label)}</strong></span><span class="maestro-step-meta">${escHtml(st.text)}</span><span class="nx-btn-led" data-led="${st.cached ? "on" : "off"}"></span>`;
        b.addEventListener("click", () => {
          this._appendChat("ai", `${st.label}: ${st.text}`);
          this.speakText(st.text, st.id, st.audio_url);
        });
        box.appendChild(b);
      });
    }

    _appendChat(sender, text) {
      const chat = document.getElementById("maestroChat");
      if (!chat) return;
      const div = document.createElement("div");
      div.className = `maestro-msg ${sender}`;
      div.textContent = text;
      chat.appendChild(div);
      chat.scrollTop = chat.scrollHeight;
    }

    _ensureAudioCtx() {
      if (this.dsp && typeof this.dsp.ensureContext === "function") {
        this.audioCtx = this.dsp.ensureContext();
      } else if (!this.audioCtx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.audioCtx = new AC();
      }
      if (this.audioCtx.state === "suspended") this.audioCtx.resume().catch(() => {});
      return this.audioCtx;
    }

    stopSpeech() {
      this.speaking = false;
      if (this.outSource) {
        try { this.outSource.onended = null; this.outSource.stop(); this.outSource.disconnect(); } catch {}
        this.outSource = null;
      }
      if (global.SudelojiAudioTap) global.SudelojiAudioTap.unregister("output", "maestro_tts");
      if (this.activeAudio) {
        try { this.activeAudio.pause(); this.activeAudio.currentTime = 0; } catch {}
        this.activeAudio = null;
      }
      if ("speechSynthesis" in global) {
        try { global.speechSynthesis.cancel(); } catch {}
      }
    }

    async speakText(text, stageId, cachedUrl) {
      if (!this.prefs.voiceOn || !text) return;
      this.stopSpeech();
      if (!cachedUrl && global.SudI18n && typeof global.SudI18n.speak === "function") {
        try {
          this.speaking = true;
          const mode = (stageId === "ask" || stageId === "maestro_live") ? "dynamic" : "auto";
          const ok = await global.SudI18n.speak(text, { autoTranslate: true, mode });
          this.speaking = false;
          if (ok) return;
        } catch {
          this.speaking = false;
        }
      }
      let audioUrl = cachedUrl || null;
      if (!audioUrl) {
        try {
          const r = await fetch("/api/ai/tts", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, stage_id: stageId || "guide", allow_generate: true }),
          });
          if (r.ok) {
            const d = await r.json();
            if (d.ready && d.audio_url) audioUrl = d.audio_url;
          }
        } catch {}
      }
      if (audioUrl) {
        try {
          const resp = await fetch(audioUrl, { cache: "force-cache" });
          if (!resp.ok) throw new Error("TTS audio fetch failed");
          const ab = await resp.arrayBuffer();
          const ctx = this._ensureAudioCtx();
          const decoded = await ctx.decodeAudioData(ab.slice(0));
          if (!this.outAnalyser) {
            this.outAnalyser = ctx.createAnalyser();
            this.outAnalyser.fftSize = 512;
            this.outAnalyser.smoothingTimeConstant = 0.65;
            this.outAnalyser.connect(ctx.destination);
          }
          const src = ctx.createBufferSource();
          src.buffer = decoded;
          src.connect(this.outAnalyser);
          this.outSource = src;
          this.speaking = true;
          if (global.SudelojiAudioTap) global.SudelojiAudioTap.register("output", "maestro_tts", this.outAnalyser);
          src.onended = () => {
            if (this.outSource === src) {
              this.outSource = null;
              this.speaking = false;
              if (global.SudelojiAudioTap) global.SudelojiAudioTap.unregister("output", "maestro_tts");
            }
          };
          src.start(0);
          return;
        } catch {
          try {
            const audio = new Audio(audioUrl);
            this.activeAudio = audio;
            this.speaking = true;
            audio.onended = () => { this.speaking = false; this.activeAudio = null; };
            audio.onerror = () => { this.speaking = false; this._speakBrowserFallback(text); };
            await audio.play();
            return;
          } catch {}
        }
      }
      this._speakBrowserFallback(text);
    }

    async _speakBrowserFallback(text) {
      if (!("speechSynthesis" in global)) return;
      try {
        const lang = (global.SudI18n && typeof global.SudI18n.getLang === "function") ? global.SudI18n.getLang() : "tr";
        const bcp47 = (global.SudI18n && typeof global.SudI18n.getBcp47 === "function") ? global.SudI18n.getBcp47(lang) : "tr-TR";
        const spoken = (lang !== "tr" && global.SudI18n && typeof global.SudI18n.translateText === "function")
          ? await global.SudI18n.translateText(text, lang)
          : text;
        const u = new SpeechSynthesisUtterance(spoken);
        u.lang = bcp47;
        const v = global.SudI18n?.pickBestVoice?.(bcp47);
        if (v) u.voice = v;
        u.rate = 1.02;
        u.onstart = () => { this.speaking = true; };
        u.onend = () => { this.speaking = false; };
        u.onerror = () => { this.speaking = false; };
        global.speechSynthesis.speak(u);
      } catch {}
    }

    async _prewarmServerTts() {
      const btn = document.getElementById("maestroPrewarmBtn");
      if (btn) { btn.disabled = true; btn.textContent = "Hazırlanıyor..."; }
      try {
        const r = await fetch("/api/ai/tts/prewarm", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
        const d = await r.json();
        this._appendChat("ai", `Ortak sunucu ses önbelleği: ${d.ready_files} hazır ses (yeni: ${d.newly_generated}, çevrimdışı yedek: ${d.offline_fallback}).`);
        await this._loadGuides();
      } catch {
        this._appendChat("ai", "Sunucu ses önbelleği güncellenemedi; yerel tarayıcı sesi hazır.");
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "Sunucu Ses Önbelleği"; }
      }
    }

    async _submitPrompt(overrideText, opts = {}) {
      const fromVoice = Boolean(opts.fromVoice);
      const inp = document.getElementById("maestroInput");
      const q = (overrideText !== undefined ? overrideText : (inp ? inp.value : "")).trim();
      if (!q) return;
      if (inp) inp.value = "";
      this._appendChat("user", q);
      const activeLang = (global.SudI18n?.getLang?.() || "tr").trim() || "tr";
      try {
        const payload = {
          message: q,
          context: "/konsol#" + this.getActiveView(),
          role: this.getRole(),
          allow_tts: false,
          lang: activeLang,
          speech_style: global.SudMaestroCoach ? global.SudMaestroCoach.loadSpeechStyle() : undefined,
          screen_context: global.SudMaestroCoach ? global.SudMaestroCoach.detectScreenKey() : "",
        };
        let res;
        if (global.SudMaestroAPI && typeof global.SudMaestroAPI.ask === "function") {
          res = await global.SudMaestroAPI.ask(payload);
        } else {
          const r = await fetch("/api/ai/maestro", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const d = await r.json().catch(() => null);
          res = r.ok && d && d.ok
            ? { ok: true, data: d }
            : { ok: false, status: r.status, data: d, error: (d && d.error) || ("HTTP " + r.status) };
        }
        if (res && res.ok && res.data) {
          const d = res.data;
          let ans = d.reply || d.answer || "Klinik rehber şu anda hazır; mevcut ekran üzerinden ölçüm parametrelerini ayarlayabilirsiniz.";
          const needsTr = activeLang !== "tr" && Boolean(d.fallback || d.provider === "maestro_local_guide" || d.provider === "maestro_command");
          if (needsTr && global.SudI18n && typeof global.SudI18n.translateText === "function") {
            ans = await global.SudI18n.translateText(ans, activeLang);
          }
          this._appendChat("ai", ans);
          if (d.action && d.action.type) {
            this._executeAction(d.action);
          }
          if ((this.prefs.voiceOn || fromVoice) && ans && (!d.action || d.action.type !== "stop_speech")) {
            if (global.SudI18n && typeof global.SudI18n.speak === "function") {
              global.SudI18n.speak(ans, { autoTranslate: false, mode: "dynamic", lang: activeLang });
            } else {
              this.speakText(ans, "ask", d.tts && d.tts.ready ? d.tts.audio_url : null);
            }
          }
          return;
        }
        const errMsg = (res && res.error) || "Maestro AI yanıtına şu an ulaşılamadı.";
        this._appendChat("ai", errMsg);
      } catch {
        this._appendChat("ai", "Maestro AI yanıtına şu an ulaşılamadı.");
      }
    }

    _executeAction(action) {
      if (!action || !action.type) return;
      if (action.type === "stop_speech") this.stopSpeech();
      else if (action.type === "switch_view") this.switchView(action.value);
      else if (action.type === "set_theme") this.setTheme(action.value);
      else if (action.type === "set_3d" && global.SudelojiDeviceSim3D) global.SudelojiDeviceSim3D.setMode(action.value);
      else if (action.type === "child_play_round") {
        this.switchView("control");
        setTimeout(() => document.getElementById("csPlayBtn")?.click(), 180);
      } else if (action.type === "open_role_gate") this._openRoleTab(action.value || "roles");
    }

    async _startMicTap() {
      this._stopMicTap();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false,
        });
        const ctx = this._ensureAudioCtx();
        this.micSource = ctx.createMediaStreamSource(this.micStream);
        this.micAnalyser = ctx.createAnalyser();
        this.micAnalyser.fftSize = 512;
        this.micAnalyser.smoothingTimeConstant = 0.65;
        this.micSource.connect(this.micAnalyser);
        if (global.SudelojiAudioTap) global.SudelojiAudioTap.register("input", "maestro_mic", this.micAnalyser);
      } catch {
        this._stopMicTap();
      }
    }

    _stopMicTap() {
      if (global.SudelojiAudioTap) global.SudelojiAudioTap.unregister("input", "maestro_mic");
      if (this.micSource) { try { this.micSource.disconnect(); } catch {} this.micSource = null; }
      this.micAnalyser = null;
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
    }

    async _toggleMicCommand() {
      const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) { this._appendChat("ai", "Bu tarayıcıda sesli komut tanıma desteklenmiyor."); return; }
      if (this.listening && this.recognition) {
        this.recognition.stop();
        this._stopMicTap();
        return;
      }
      this.stopSpeech();
      try { global.SudI18n?.stopSpeaking?.(); } catch {}
      await this._startMicTap();
      const inp = document.getElementById("maestroInput");
      const defaultPh = inp?.getAttribute("placeholder") || "Maestro'ya sor...";
      const rec = new SR();
      rec.lang = global.SudI18n?.getBcp47?.() || "tr-TR";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      this.recognition = rec;
      let submitted = false;
      let latest = "";
      rec.onstart = () => {
        this.listening = true;
        if (inp) inp.placeholder = "🎤 Dinleniyor...";
        this._syncMaestroControls();
      };
      rec.onend = () => {
        this.listening = false;
        this._stopMicTap();
        if (inp) inp.placeholder = defaultPh;
        this._syncMaestroControls();
        if (!submitted && latest.trim()) {
          submitted = true;
          this._submitPrompt(latest.trim(), { fromVoice: true });
        }
      };
      rec.onerror = (ev) => {
        this.listening = false;
        this._stopMicTap();
        if (inp) inp.placeholder = defaultPh;
        this._syncMaestroControls();
        const code = String(ev?.error || "");
        if (code && code !== "aborted") {
          const map = {
            "not-allowed": "Mikrofon izni reddedildi. Tarayıcı adres çubuğundan izin verin.",
            "no-speech": "Ses algılanamadı; lütfen mikrofona yakın konuşun.",
            "audio-capture": "Mikrofon bulunamadı veya meşgul.",
            network: "Ses tanıma ağına bağlanılamadı.",
          };
          this._appendChat("ai", map[code] || `Mikrofon hatası (${code}).`);
        }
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
        latest = fullText;
        if (inp && fullText) inp.value = fullText;
        if (hasFinal && fullText && !submitted) {
          submitted = true;
          try { rec.stop(); } catch {}
          this._submitPrompt(fullText, { fromVoice: true });
        }
      };
      try {
        rec.start();
      } catch {
        this.listening = false;
        this._stopMicTap();
        if (inp) inp.placeholder = defaultPh;
        this._syncMaestroControls();
        this._appendChat("ai", "Mikrofon başlatılamadı.");
      }
    }

    _drawWaveOn(canvas, defaultW, defaultH, snap) {
      const dpr = global.devicePixelRatio || 1;
      const w = canvas.clientWidth || defaultW, h = canvas.clientHeight || defaultH;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const isOut = snap && snap.kind === "output" && snap.buf;
      const isIn = snap && snap.kind === "input" && snap.buf;
      const isInQuiet = snap && snap.kind === "input_quiet";

      ctx.strokeStyle = isIn
        ? "#22c55e"
        : (isOut ? "#8cd4ec" : (isInQuiet ? "rgba(34,197,94,0.45)" : "rgba(140,212,236,0.34)"));
      ctx.lineWidth = (isIn || isOut) ? 1.8 : 1.1;
      ctx.beginPath();

      if (isOut || isIn) {
        const buf = snap.buf;
        const n = buf.length;
        const gain = Math.min(4.2, Math.max(1.0, 0.28 / Math.max(0.025, snap.rms)));
        const step = w / Math.max(1, n - 1);
        for (let i = 0; i < n; i++) {
          const v = Math.max(-1, Math.min(1, buf[i] * gain));
          const y = h / 2 - v * (h * 0.44);
          if (i === 0) ctx.moveTo(0, y); else ctx.lineTo(i * step, y);
        }
      } else {
        ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      }
      ctx.stroke();
    }

    _startTalkingLineLoop() {
      const draw = () => {
        if (document.visibilityState !== "hidden" && this.prefs.lineOn) {
          const rDrawer = this.drawers.right;
          const rVis = rDrawer && (rDrawer.classList.contains("open") || rDrawer.classList.contains("pinned"));
          const tDrawer = this.drawers.top;
          const tVis = tDrawer && (tDrawer.classList.contains("open") || tDrawer.classList.contains("pinned"));
          if (rVis || tVis) {
            const snap = global.SudelojiAudioTap ? global.SudelojiAudioTap.sample() : { kind: "idle", buf: null, rms: 0 };
            const cRight = document.getElementById("maestroLineCanvas");
            if (cRight && rVis) this._drawWaveOn(cRight, 320, 42, snap);
            const cTop = document.getElementById("nxTopVoiceLine");
            if (cTop && tVis) this._drawWaveOn(cTop, 78, 22, snap);
          }
        }
        this.rafId = global.requestAnimationFrame(draw);
      };
      draw();
    }
  }

  global.SudelojiShellMaestro = SudelojiShellMaestro;
})(window);
