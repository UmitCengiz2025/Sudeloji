(function (global) {
  "use strict";

  const VRA_FREQS = [
    { value: 500, label: "500 Hz Warble", meta: "Alçak" },
    { value: 1000, label: "1000 Hz Warble", meta: "Orta" },
    { value: 2000, label: "2000 Hz Warble", meta: "Konuşma" },
    { value: 4000, label: "4000 Hz Warble", meta: "Tiz" },
  ];

  const DIR_LABELS = { left: "Sola Yönelim", center: "Merkez", right: "Sağa Yönelim", away: "Bakış Koptu" };

  function injectStyles() {
    if (document.getElementById("sudeloji-k3-style")) return;
    const style = document.createElement("style");
    style.id = "sudeloji-k3-style";
    style.textContent = `
      .k3-root { display: grid; gap: 12px; }
      .k3-disclaimer { font-size: 12px; color: var(--muted); padding: 8px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--panel); }
      .k3-subnav { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 6px; }
      @media (max-width: 600px) { .k3-subnav { grid-template-columns: 1fr; } }
      .k3-tab { border: 1px solid transparent; background: transparent; color: var(--muted); border-radius: 9px; padding: 9px 10px; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 7px; }
      .k3-tab.active { background: var(--panel); color: var(--ink); border-color: var(--border); }
      .k3-tab svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 1.5; }
      .k3-panel { display: none; gap: 14px; }
      .k3-panel.active { display: grid; }
      .k3-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 14px; }
      .k3-cam-stage { position: relative; width: 100%; aspect-ratio: 4 / 3; max-height: 280px; border-radius: 12px; overflow: hidden; background: var(--panel); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; }
      .k3-cam-stage canvas { width: 100%; height: 100%; display: block; object-fit: cover; }
      .k3-cam-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 16px; text-align: center; font-size: 13px; color: var(--muted); }
      .k3-wave-canvas { width: 100%; height: 148px; display: block; border-radius: 10px; background: var(--panel); border: 1px solid var(--border); }
      .k3-vra-stage { display: grid; grid-template-columns: 92px 1fr 92px; gap: 10px; min-height: 154px; }
      .k3-vra-wing { border: 1px solid var(--border); border-radius: 12px; background: var(--panel); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; font-size: 12px; color: var(--muted); }
      .k3-vra-wing.reward { border-color: var(--ok); background: rgba(70,168,124,0.16); color: var(--ok); }
      .k3-vra-center { border: 1px solid var(--border); border-radius: 12px; background: var(--panel); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 12px; text-align: center; gap: 8px; }
      .k3-dir-bar { width: 100%; height: 8px; border-radius: 999px; background: var(--border); position: relative; overflow: hidden; }
      .k3-dir-marker { position: absolute; top: 0; bottom: 0; width: 22%; left: 39%; border-radius: 999px; background: var(--accent); transition: left .14s ease; }
      .k3-fatigue-banner { padding: 12px 14px; border-radius: 10px; border: 1px solid var(--border); background: var(--panel); font-size: 13px; line-height: 1.5; }
      .k3-fatigue-banner.alert { border-color: var(--warn); background: rgba(214,148,62,0.12); }
    `;
    document.head.appendChild(style);
  }

  function flashValue(el, text) {
    if (!el || el.textContent === text) return;
    el.textContent = text;
    el.classList.remove("val-flash");
    void el.offsetWidth;
    el.classList.add("val-flash");
    global.setTimeout(() => el.classList.remove("val-flash"), 500);
  }

  function mountCustomDropdown(host, items, initialVal, onChange) {
    if (!host) return;
    let current = items.find((i) => i.value === initialVal) || items[0];
    host.className = "c-dropdown";
    host.innerHTML = `<button type="button" class="c-dd-trigger"><span class="c-dd-text">${current.label}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9l6 6 6-6"/></svg></button><div class="c-dd-menu"></div>`;
    const trig = host.querySelector(".c-dd-trigger"), textEl = host.querySelector(".c-dd-text"), menu = host.querySelector(".c-dd-menu");
    function render() {
      menu.innerHTML = "";
      items.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "c-dd-item" + (it.value === current.value ? " selected" : "");
        b.innerHTML = `<span>${it.label}</span><span style="color:var(--muted);font-size:11px;">${it.meta || ""}</span>`;
        b.addEventListener("click", (e) => { e.stopPropagation(); current = it; textEl.textContent = it.label; host.classList.remove("open"); render(); onChange(it.value); });
        menu.appendChild(b);
      });
    }
    trig.addEventListener("click", (e) => { e.stopPropagation(); document.querySelectorAll(".c-dropdown.open").forEach((d) => { if (d !== host) d.classList.remove("open"); }); host.classList.toggle("open"); });
    render();
  }

  class LocalCameraAnalyzer {
    constructor() {
      this.stream = null;
      this.video = document.createElement("video");
      this.video.playsInline = true; this.video.muted = true;
      this.workW = 160; this.workH = 120;
      this.workCanvas = document.createElement("canvas");
      this.workCanvas.width = this.workW; this.workCanvas.height = this.workH;
      this.workCtx = this.workCanvas.getContext("2d", { willReadFrequently: true });
      this.prevEyeLuma = null; this.prevFaceLuma = null;
      this.baselineCentroidX = 0.5;
      this.greenRawBuffer = []; this.greenTrendSeries = [];
      this.awaySinceMs = null;
      this.metrics = { active: false, gazeStability: null, headTurnDir: "center", headOffset: 0, greenTrend: null, awaySeconds: 0 };
    }

    async start() {
      if (this.stream) return true;
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15, max: 20 } }, audio: false });
      this.video.srcObject = this.stream;
      await this.video.play();
      this.prevEyeLuma = null; this.prevFaceLuma = null; this.greenRawBuffer = []; this.greenTrendSeries = []; this.awaySinceMs = null;
      this.metrics.active = true;
      return true;
    }

    stop() {
      if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
      this.video.srcObject = null; this.prevEyeLuma = null; this.prevFaceLuma = null; this.awaySinceMs = null;
      this.metrics = { active: false, gazeStability: null, headTurnDir: "center", headOffset: 0, greenTrend: null, awaySeconds: 0 };
    }

    calibrateCenter() {
      if (!this.metrics.active) return;
      this.baselineCentroidX = Math.max(0.32, Math.min(0.68, this.baselineCentroidX + this.metrics.headOffset));
      this.metrics.headOffset = 0;
    }

    processFrame(previewCanvas, hidePreview) {
      if (!this.metrics.active || this.video.readyState < 2) return null;
      const W = this.workW, H = this.workH;
      this.workCtx.save(); this.workCtx.scale(-1, 1); this.workCtx.drawImage(this.video, -W, 0, W, H); this.workCtx.restore();
      const d = this.workCtx.getImageData(0, 0, W, H).data;

      const fx1 = Math.floor(W * 0.35), fx2 = Math.floor(W * 0.65), fy1 = Math.floor(H * 0.16), fy2 = Math.floor(H * 0.34);
      let rS = 0, gS = 0, bS = 0, fC = 0;
      for (let y = fy1; y < fy2; y++) for (let x = fx1; x < fx2; x++) { const i = (y * W + x) * 4; rS += d[i]; gS += d[i + 1]; bS += d[i + 2]; fC++; }
      const greenSig = (gS - 0.5 * (rS + bS)) / Math.max(1, fC);
      this.greenRawBuffer.push(greenSig);
      if (this.greenRawBuffer.length > 90) this.greenRawBuffer.shift();
      let greenTrend = 0;
      if (this.greenRawBuffer.length >= 12) {
        const mean = this.greenRawBuffer.reduce((a, b) => a + b, 0) / this.greenRawBuffer.length;
        this.greenTrendSeries.push(greenSig - mean);
        if (this.greenTrendSeries.length > 100) this.greenTrendSeries.shift();
        const rec = this.greenTrendSeries.slice(-20);
        greenTrend = Math.round(Math.sqrt(rec.reduce((a, v) => a + v * v, 0) / rec.length) * 100) / 100;
      }

      const ex1 = Math.floor(W * 0.24), ex2 = Math.floor(W * 0.76), ey1 = Math.floor(H * 0.28), ey2 = Math.floor(H * 0.52);
      const curEye = new Float32Array((ex2 - ex1) * (ey2 - ey1));
      let lSum = 0, lSq = 0, idx = 0;
      for (let y = ey1; y < ey2; y++) for (let x = ex1; x < ex2; x++) {
        const i = (y * W + x) * 4, l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        curEye[idx++] = l; lSum += l; lSq += l * l;
      }
      const eyeMean = lSum / Math.max(1, curEye.length);
      const eyeStd = Math.sqrt(Math.max(0, lSq / Math.max(1, curEye.length) - eyeMean * eyeMean));
      let eyeDiff = 0;
      if (this.prevEyeLuma && this.prevEyeLuma.length === curEye.length) {
        let ds = 0; for (let k = 0; k < curEye.length; k++) ds += Math.abs(curEye[k] - this.prevEyeLuma[k]);
        eyeDiff = ds / curEye.length;
      }
      this.prevEyeLuma = curEye;

      const hx1 = Math.floor(W * 0.12), hx2 = Math.floor(W * 0.88), hy1 = Math.floor(H * 0.20), hy2 = Math.floor(H * 0.78);
      const faceW = hx2 - hx1, curFace = new Float32Array(faceW * (hy2 - hy1)), midX = Math.floor(faceW / 2);
      let wX = 0, wS = 0, lMot = 0, rMot = 0, fIdx = 0;
      for (let y = hy1; y < hy2; y++) for (let x = hx1; x < hx2; x++) {
        const i = (y * W + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2], l = 0.299 * r + 0.587 * g + 0.114 * b;
        curFace[fIdx] = l;
        const sc = (r > 60 && r > g * 0.92 && r > b * 1.08 && l > 35 && l < 235) ? 1.0 : 0.12;
        wX += ((x - hx1) / faceW) * sc; wS += sc;
        if (this.prevFaceLuma && this.prevFaceLuma.length === curFace.length) {
          const df = Math.abs(l - this.prevFaceLuma[fIdx]);
          if (x - hx1 < midX) lMot += df; else rMot += df;
        }
        fIdx++;
      }
      this.prevFaceLuma = curFace;

      const offset = ((wS > 0 ? wX / wS : 0.5) - this.baselineCentroidX) + ((rMot - lMot) / Math.max(1, rMot + lMot + 400)) * 0.08;
      const dark = eyeMean < 24 || eyeStd < 8;
      const stability = Math.round((dark ? 0.12 : Math.max(0, Math.min(1, 1 - eyeDiff / 24))) * 100) / 100;
      let dir = "center";
      if (dark || Math.abs(offset) > 0.26) dir = "away";
      else if (offset < -0.055) dir = "left";
      else if (offset > 0.055) dir = "right";

      const nowMs = Date.now();
      if (dir === "away" || stability < 0.42) { if (!this.awaySinceMs) this.awaySinceMs = nowMs; }
      else this.awaySinceMs = null;

      this.metrics = {
        active: true,
        gazeStability: stability,
        headTurnDir: dir,
        headOffset: Math.max(-0.35, Math.min(0.35, offset)),
        greenTrend,
        awaySeconds: this.awaySinceMs ? Math.round(((nowMs - this.awaySinceMs) / 1000) * 10) / 10 : 0,
      };

      if (previewCanvas) {
        const ctx = previewCanvas.getContext("2d"), w = previewCanvas.width, h = previewCanvas.height;
        ctx.clearRect(0, 0, w, h);
        if (hidePreview) {
          ctx.fillStyle = "#1b222c"; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = "#9aa5b1"; ctx.font = "13px Segoe UI, sans-serif"; ctx.textAlign = "center";
          ctx.fillText("Gizlilik Modu Aktif — Yalnız sayısal metrik hesaplanır", w / 2, h / 2);
        } else {
          ctx.drawImage(this.workCanvas, 0, 0, w, h);
          const sx = w / W, sy = h / H;
          ctx.strokeStyle = "#46a87c"; ctx.lineWidth = 1.5; ctx.strokeRect(fx1 * sx, fy1 * sy, (fx2 - fx1) * sx, (fy2 - fy1) * sy);
          ctx.strokeStyle = "#5aa3c2"; ctx.setLineDash([4, 3]); ctx.strokeRect(ex1 * sx, ey1 * sy, (ex2 - ex1) * sx, (ey2 - ey1) * sy); ctx.setLineDash([]);
        }
      }
      return this.metrics;
    }
  }

  class SudelojiK3Biometrics {
    constructor(opts = {}) {
      this.dsp = opts.dsp || null;
      this.getSessionId = opts.getSessionId || (() => null);
      this.getLastTrialId = opts.getLastTrialId || (() => null);
      this.getWsClient = opts.getWsClient || (() => null);
      this.host = null; this.activeSub = "observe";
      this._fallbackCtx = null;
      this.analyzer = new LocalCameraAnalyzer();
      this.timerId = null; this.hidePreview = false;
      this.vra = {
        freqHz: 1000,
        targetSide: null,
        windowEndMs: 0,
        startedAtMs: 0,
        active: false,
        isCatchTrial: false,
        trials: 0,
        hits: 0,
        catchTrials: 0,
        falseAlarms: 0,
        lastObs1: null,
        pairedTrials: [], // [{o1: boolean, o2: boolean}]
      };
      this.effort = { rtHistory: [], errorStreak: 0, lastSplDb: null, score: 0, fatigueFlag: 0, reasons: [] };
    }

    mount(el) {
      injectStyles();
      this.host = el;
      this.host.innerHTML = this._template();
      this._bindSubNav(); this._bindCameraControls(); this._bindVRA(); this._bindEffort();
      this._renderGreenWave(); this._recomputeEffort();
    }

    unmount() {
      this._stopLoop();
      this.analyzer.stop();
      if (this._fallbackCtx && this._fallbackCtx.state !== "closed") {
        try { this._fallbackCtx.close().catch(() => {}); } catch {}
        this._fallbackCtx = null;
      }
      if (this.host) this.host.innerHTML = "";
    }

    async ingestTrialResult(msg) {
      if (!msg) return;
      if (typeof msg.rt_ms === "number" && msg.rt_ms > 0) { this.effort.rtHistory.push(msg.rt_ms); if (this.effort.rtHistory.length > 20) this.effort.rtHistory.shift(); }
      if (msg.is_correct === false) this.effort.errorStreak += 1;
      else if (msg.is_correct === true) this.effort.errorStreak = 0;
      if (typeof msg.room_spl_db === "number") this.effort.lastSplDb = msg.room_spl_db;
      this._recomputeEffort();
      if (this.analyzer.metrics.active && msg.trial_id) await this.postTelemetrySnapshot(msg.trial_id);
    }

    async postTelemetrySnapshot(trialId) {
      const tid = trialId || this.getLastTrialId();
      if (!tid || !this.analyzer.metrics.active) return false;
      try {
        const resp = await fetch("/api/telemetry", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trial_id: Number(tid),
            gaze_stability: this.analyzer.metrics.gazeStability,
            head_turn_dir: this.analyzer.metrics.headTurnDir,
            green_channel_trend: this.analyzer.metrics.greenTrend,
            fatigue_flag: this.effort.fatigueFlag,
          }),
        });
        return resp.ok;
      } catch { return false; }
    }

    _template() {
      return `
      <div class="k3-root">
        <div class="k3-disclaimer">KVKK Korumalı Yerel Gözlem: Kamera kareleri yalnızca tarayıcı belleğinde işlenip anında silinir; fotoğraf veya video kaydedilmez.</div>
        <div class="k3-subnav" role="tablist">
          <button class="k3-tab active" data-k3-tab="observe" type="button"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.8"/></svg><span>Göz &amp; Yeşil Kanal</span></button>
          <button class="k3-tab" data-k3-tab="vra" type="button"><svg viewBox="0 0 24 24"><path d="M5 12h14"/><path d="M9 8l-4 4 4 4"/><path d="M15 8l4 4-4 4"/></svg><span>VRA Baş Yönelimi</span></button>
          <button class="k3-tab" data-k3-tab="effort" type="button"><svg viewBox="0 0 24 24"><path d="M4 16l4-5 4 3 4-7 4 4"/><path d="M4 20h16"/></svg><span>Dinleme Eforu</span></button>
        </div>

        <section class="k3-panel active" data-k3-panel="observe">
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Göz Sabitliği</div><div id="k3KpiGaze" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Baş Yönelimi</div><div id="k3KpiDir" class="kpi-val" style="font-size:15px;">Kamera Kapalı</div></div>
            <div class="kpi-box"><div class="kpi-label">Yeşil Kanal Trendi</div><div id="k3KpiGreen" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Yorgunluk</div><div id="k3KpiFatigue" class="kpi-val" style="font-size:15px;">Normal</div></div>
          </div>
          <div class="k3-grid">
            <div class="card">
              <h3>Yerel Kamera Gözlem Penceresi</h3>
              <div class="k3-cam-stage">
                <canvas id="k3PreviewCanvas" width="320" height="240"></canvas>
                <div id="k3CamEmpty" class="k3-cam-empty">Kamera kapalı. Yerel gözlemi başlatmak için aşağıdan açın.</div>
              </div>
              <div class="btn-row" style="margin-top:12px;">
                <button id="k3CamStartBtn" class="btn primary" type="button">Kamerayı Başlat</button>
                <button id="k3CamStopBtn" class="btn danger" type="button" disabled>Durdur</button>
                <button id="k3CalCenterBtn" class="btn" type="button" disabled>Merkezi Sıfırla</button>
                <button id="k3PrivacyBtn" class="btn" type="button">Görüntüyü Gizle</button>
              </div>
            </div>
            <div class="card">
              <h3>Deneysel Yeşil Kanal Optik Trendi</h3>
              <canvas id="k3GreenCanvas" class="k3-wave-canvas"></canvas>
              <div id="k3ObsNote" class="ai-note" style="margin-top:10px;">Yeşil kutu alın/yanak optik bölgesini, kesikli mavi kutu göz bandını gösterir.</div>
              <div class="btn-row" style="margin-top:10px;"><button id="k3SaveSnapBtn" class="btn ok" type="button">Son Denemeye Telemetri Ekle</button></div>
            </div>
          </div>
        </section>

        <section class="k3-panel" data-k3-panel="vra">
          <div class="k3-grid">
            <div class="card">
              <h3>VRA Yönlü Uyaran Kontrolü</h3>
              <div class="field"><label>Warble Uyaran Frekansı</label><div id="k3VraFreqDd"></div></div>
              <div class="btn-row" style="margin-bottom:8px;flex-wrap:wrap;">
                <button id="k3VraLeftBtn" class="btn primary" type="button">Sol Tarafa Uyaran Ver</button>
                <button id="k3VraRightBtn" class="btn primary" type="button">Sağ Tarafa Uyaran Ver</button>
                <button id="k3VraCatchBtn" class="btn" type="button" title="Sessiz kontrol denemesi (yanlış pozitif / false alarm ölçümü)">🔇 Catch-Trial (Sessiz)</button>
              </div>
              <div class="btn-row" style="margin-bottom:8px;">
                <button id="k3VraManualOkBtn" class="btn ok" type="button" disabled>Gözlemci-1: Yönelim Var</button>
                <button id="k3VraManualNoBtn" class="btn danger" type="button" disabled>Gözlemci-1: Tepki Yok</button>
              </div>
              <div class="btn-row" style="margin-bottom:8px;align-items:center;">
                <span style="font-size:11px;font-weight:700;color:var(--muted);">Çift Gözlemci (Gözlemci-2):</span>
                <button id="k3VraObs2OkBtn" class="btn" type="button" disabled style="font-size:11px;padding:4px 8px;">✓ G2: Yönelim Var</button>
                <button id="k3VraObs2NoBtn" class="btn" type="button" disabled style="font-size:11px;padding:4px 8px;">✕ G2: Tepki Yok</button>
              </div>
              <div id="k3VraStatus" class="ai-note" style="margin-top:6px;">Kamera açıksa 3,5 sn içinde hedef yöne baş dönüşü otomatik yakalanır.</div>
              <div id="k3VraReliabilityNote" class="ai-note" style="margin-top:6px;border-color:rgba(56,189,248,0.35);">Güvenilirlik · Catch-Trial Yanlış Pozitif: %0 (0/0) · Çift Gözlemci Uyumu: — (κ=—)</div>
            </div>
            <div class="card">
              <h3>VRA Görsel Pekiştireç Sahnesi</h3>
              <div class="k3-vra-stage">
                <div id="k3WingL" class="k3-vra-wing"><span>Sol Ödül</span></div>
                <div class="k3-vra-center">
                  <div style="font-size:12px;color:var(--muted);">Canlı Baş Yönelimi</div>
                  <div id="k3VraDirRead" style="font-size:18px;">Merkez</div>
                  <div class="k3-dir-bar"><div id="k3DirMarker" class="k3-dir-marker"></div></div>
                  <div id="k3VraScore" style="font-size:12px;color:var(--muted);">VRA İsabet: 0 / 0</div>
                </div>
                <div id="k3WingR" class="k3-vra-wing"><span>Sağ Ödül</span></div>
              </div>
            </div>
          </div>
        </section>

        <section class="k3-panel" data-k3-panel="effort">
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Dinleme Eforu</div><div id="k3EffScore" class="kpi-val">0 / 100</div></div>
            <div class="kpi-box"><div class="kpi-label">RT Sapması</div><div id="k3EffRtDrift" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Ardışık Hata</div><div id="k3EffErr" class="kpi-val">0</div></div>
            <div class="kpi-box"><div class="kpi-label">Bakış Kopma</div><div id="k3EffAway" class="kpi-val">0 sn</div></div>
          </div>
          <div class="card">
            <h3>Klinik Yorgunluk Değerlendirmesi</h3>
            <div id="k3FatigueBanner" class="k3-fatigue-banner">Dinleme eforu dengeli.</div>
            <div class="btn-row" style="margin-top:10px;"><button id="k3ResetEffortBtn" class="btn" type="button">Sayaçları Sıfırla</button></div>
          </div>
        </section>
      </div>`;
    }

    _bindSubNav() {
      this.host.querySelectorAll("[data-k3-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeSub = btn.dataset.k3Tab;
          this.host.querySelectorAll("[data-k3-tab]").forEach((b) => b.classList.toggle("active", b === btn));
          this.host.querySelectorAll("[data-k3-panel]").forEach((p) => p.classList.toggle("active", p.dataset.k3Panel === this.activeSub));
        });
      });
    }

    _bindCameraControls() {
      const startBtn = this.host.querySelector("#k3CamStartBtn"), stopBtn = this.host.querySelector("#k3CamStopBtn"), calBtn = this.host.querySelector("#k3CalCenterBtn"), privBtn = this.host.querySelector("#k3PrivacyBtn"), emptyEl = this.host.querySelector("#k3CamEmpty");
      startBtn.addEventListener("click", async () => {
        try { await this.analyzer.start(); startBtn.disabled = true; stopBtn.disabled = false; calBtn.disabled = false; emptyEl.style.display = "none"; this._startLoop(); }
        catch { this.host.querySelector("#k3ObsNote").textContent = "Kamera izni alınamadı."; }
      });
      stopBtn.addEventListener("click", () => {
        this._stopLoop(); this.analyzer.stop(); startBtn.disabled = false; stopBtn.disabled = true; calBtn.disabled = true; emptyEl.style.display = "flex";
        this.host.querySelector("#k3KpiGaze").textContent = "—"; this.host.querySelector("#k3KpiDir").textContent = "Kamera Kapalı"; this.host.querySelector("#k3KpiGreen").textContent = "—";
        this._renderGreenWave();
      });
      calBtn.addEventListener("click", () => { this.analyzer.calibrateCenter(); this.host.querySelector("#k3ObsNote").textContent = "Merkez bakış referansı sıfırlandı."; });
      privBtn.addEventListener("click", () => { this.hidePreview = !this.hidePreview; privBtn.textContent = this.hidePreview ? "Görüntüyü Göster" : "Görüntüyü Gizle"; });
      this.host.querySelector("#k3SaveSnapBtn").addEventListener("click", async () => {
        const ok = await this.postTelemetrySnapshot();
        this.host.querySelector("#k3ObsNote").textContent = ok ? "Sayısal telemetri son denemeye kaydedildi." : "Kamera açık olmalı ve oturumda en az bir deneme bulunmalıdır.";
      });
    }

    _startLoop() {
      this._stopLoop();
      const canvas = this.host.querySelector("#k3PreviewCanvas");
      this.timerId = global.setInterval(() => {
        const m = this.analyzer.processFrame(canvas, this.hidePreview);
        if (!m) return;
        flashValue(this.host.querySelector("#k3KpiGaze"), `%${Math.round(m.gazeStability * 100)}`);
        flashValue(this.host.querySelector("#k3KpiDir"), DIR_LABELS[m.headTurnDir] || m.headTurnDir);
        flashValue(this.host.querySelector("#k3KpiGreen"), m.greenTrend !== null ? String(m.greenTrend) : "—");
        this.host.querySelector("#k3DirMarker").style.left = `${Math.max(0, Math.min(78, 39 + m.headOffset * 150)).toFixed(1)}%`;
        this.host.querySelector("#k3VraDirRead").textContent = DIR_LABELS[m.headTurnDir] || "Merkez";
        this._renderGreenWave();
        this._checkVraAutoDetect(m);
        this._recomputeEffort();
      }, 90);
    }

    _stopLoop() { if (this.timerId) { global.clearInterval(this.timerId); this.timerId = null; } }

    _renderGreenWave() {
      const canvas = this.host.querySelector("#k3GreenCanvas");
      if (!canvas) return;
      const dpr = global.devicePixelRatio || 1, w = canvas.clientWidth || 340, h = canvas.clientHeight || 148;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const s = this.analyzer.greenTrendSeries;
      if (!s.length) { ctx.fillStyle = "rgba(150,160,175,0.8)"; ctx.font = "12px Segoe UI, sans-serif"; ctx.fillText("Kamera başlatıldığında yerel optik trend burada akar.", 12, h / 2); return; }
      const maxAbs = Math.max(1.5, ...s.map((v) => Math.abs(v)));
      ctx.strokeStyle = "#46a87c"; ctx.lineWidth = 1.8; ctx.beginPath();
      s.forEach((v, i) => { const x = (i / Math.max(1, s.length - 1)) * w, y = h / 2 - (v / maxAbs) * (h * 0.38); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
    }

    _ensureAudioContext() {
      if (this.dsp && typeof this.dsp.ensureContext === "function") {
        const ctx = this.dsp.ensureContext();
        if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!this._fallbackCtx || this._fallbackCtx.state === "closed") {
        this._fallbackCtx = new AC();
      }
      if (this._fallbackCtx.state === "suspended") {
        this._fallbackCtx.resume().catch(() => {});
      }
      return this._fallbackCtx;
    }

    _playDirectionalWarble(side, freqHz) {
      const ctx = this._ensureAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime + 0.02, dur = 1.1;
      const osc = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), g = ctx.createGain(), pan = ctx.createStereoPanner();
      osc.frequency.setValueAtTime(freqHz, now); lfo.frequency.value = 5.0; lfoG.gain.value = freqHz * 0.05;
      lfo.connect(lfoG).connect(osc.frequency);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.28, now + 0.04); g.gain.setValueAtTime(0.28, now + dur - 0.08); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      pan.pan.setValueAtTime(side === "left" ? -1 : 1, now);
      osc.connect(g).connect(pan).connect(ctx.destination);
      osc.onended = () => {
        try { osc.disconnect(); lfo.disconnect(); lfoG.disconnect(); g.disconnect(); pan.disconnect(); } catch {}
      };
      osc.start(now); lfo.start(now); osc.stop(now + dur); lfo.stop(now + dur);
    }

    _bindVRA() {
      mountCustomDropdown(this.host.querySelector("#k3VraFreqDd"), VRA_FREQS, this.vra.freqHz, (v) => { this.vra.freqHz = Number(v); });
      const okBtn = this.host.querySelector("#k3VraManualOkBtn"), noBtn = this.host.querySelector("#k3VraManualNoBtn");
      const o2Ok = this.host.querySelector("#k3VraObs2OkBtn"), o2No = this.host.querySelector("#k3VraObs2NoBtn");
      const trig = (side, isCatch = false) => {
        this.vra.targetSide = side;
        this.vra.isCatchTrial = Boolean(isCatch);
        this.vra.startedAtMs = performance.now();
        this.vra.windowEndMs = Date.now() + 3500;
        this.vra.active = true;
        okBtn.disabled = false; noBtn.disabled = false;
        if (o2Ok) o2Ok.disabled = true;
        if (o2No) o2No.disabled = true;
        if (!isCatch) {
          this._playDirectionalWarble(side, this.vra.freqHz);
          this.host.querySelector("#k3VraStatus").textContent = `${side === "left" ? "Sol" : "Sağ"} uyaran verildi (${this.vra.freqHz} Hz).`;
        } else {
          this.host.querySelector("#k3VraStatus").textContent = "🔇 Catch-Trial (Sessiz Kontrol) aktif — ses verilmedi; sahte yönelim varsa 'Yönelim Var' işaretleyin.";
        }
      };
      this.host.querySelector("#k3VraLeftBtn").addEventListener("click", () => trig("left", false));
      this.host.querySelector("#k3VraRightBtn").addEventListener("click", () => trig("right", false));
      this.host.querySelector("#k3VraCatchBtn")?.addEventListener("click", () => trig("catch", true));
      okBtn.addEventListener("click", () => this._finishVraTrial(true, this.vra.isCatchTrial ? "catch_false_alarm" : "terapist_onayi"));
      noBtn.addEventListener("click", () => this._finishVraTrial(false, this.vra.isCatchTrial ? "catch_correct_reject" : "tepki_yok"));

      const recordObs2 = (o2Resp) => {
        if (this.vra.lastObs1 === null) return;
        this.vra.pairedTrials.push({ o1: Boolean(this.vra.lastObs1), o2: Boolean(o2Resp) });
        this.vra.lastObs1 = null;
        if (o2Ok) o2Ok.disabled = true;
        if (o2No) o2No.disabled = true;
        this._updateVraReliabilityNote();
      };
      o2Ok?.addEventListener("click", () => recordObs2(true));
      o2No?.addEventListener("click", () => recordObs2(false));
    }

    _updateVraReliabilityNote() {
      const el = this.host.querySelector("#k3VraReliabilityNote");
      if (!el) return;
      const faPct = this.vra.catchTrials ? Math.round((this.vra.falseAlarms / this.vra.catchTrials) * 100) : 0;
      const pairs = this.vra.pairedTrials || [];
      let kappaTxt = "— (κ=—)";
      if (pairs.length) {
        const n = pairs.length;
        let a = 0, b = 0, c = 0, d = 0;
        pairs.forEach((p) => {
          if (p.o1 && p.o2) a += 1;
          else if (p.o1 && !p.o2) b += 1;
          else if (!p.o1 && p.o2) c += 1;
          else d += 1;
        });
        const po = (a + d) / n;
        const pe = (((a + b) * (a + c)) + ((c + d) * (b + d))) / (n * n);
        const kappa = Math.abs(1 - pe) < 1e-6 ? 1.0 : (po - pe) / (1 - pe);
        kappaTxt = `%${Math.round(po * 100)} (${n} çift · κ=${kappa.toFixed(2)})`;
      }
      el.textContent = `Güvenilirlik · Catch-Trial Yanlış Pozitif: %${faPct} (${this.vra.falseAlarms}/${this.vra.catchTrials}) · Çift Gözlemci Uyumu: ${kappaTxt}`;
    }

    _checkVraAutoDetect(m) {
      if (!this.vra.active) return;
      if (this.vra.isCatchTrial) {
        if (m.headTurnDir === "left" || m.headTurnDir === "right") this._finishVraTrial(true, `catch_auto_${m.headTurnDir}`);
        else if (Date.now() > this.vra.windowEndMs) this._finishVraTrial(false, "catch_auto_none");
        return;
      }
      if (m.headTurnDir === this.vra.targetSide) this._finishVraTrial(true, m.headTurnDir);
      else if (Date.now() > this.vra.windowEndMs) this._finishVraTrial(false, m.headTurnDir);
    }

    async _finishVraTrial(isCorrect, observedDir) {
      if (!this.vra.active) return;
      const side = this.vra.targetSide, isCatch = this.vra.isCatchTrial;
      const rtMs = Math.max(120, Math.round(performance.now() - this.vra.startedAtMs));
      this.vra.active = false; this.vra.isCatchTrial = false;
      this.host.querySelector("#k3VraManualOkBtn").disabled = true; this.host.querySelector("#k3VraManualNoBtn").disabled = true;
      this.vra.lastObs1 = Boolean(isCorrect);
      const o2Ok = this.host.querySelector("#k3VraObs2OkBtn"), o2No = this.host.querySelector("#k3VraObs2NoBtn");
      if (o2Ok) o2Ok.disabled = false;
      if (o2No) o2No.disabled = false;

      if (isCatch) {
        this.vra.catchTrials += 1;
        if (isCorrect) this.vra.falseAlarms += 1;
        this.host.querySelector("#k3VraStatus").textContent = isCorrect
          ? `⚠️ Catch-Trial Yanlış Pozitif! Ses yokken baş dönüşü gözlendi (${rtMs} ms). Gözlemci-2 oy verebilir.`
          : `✓ Catch-Trial Başarılı (Sessiz denemede tepki yok). Gözlemci-2 oy verebilir.`;
        this._updateVraReliabilityNote();
        return;
      }

      this.vra.trials += 1; if (isCorrect) this.vra.hits += 1;
      this.host.querySelector("#k3VraScore").textContent = `VRA İsabet: ${this.vra.hits} / ${this.vra.trials}`;
      if (isCorrect) {
        const wing = this.host.querySelector(side === "left" ? "#k3WingL" : "#k3WingR");
        wing.classList.add("reward"); global.setTimeout(() => wing.classList.remove("reward"), 1800);
        const ws = this.getWsClient(); if (ws) ws.send({ type: "reward_trigger", label: "Harika Döndün", vibrate: true });
      }
      this.host.querySelector("#k3VraStatus").textContent = (isCorrect ? `Doğru yönelim (${rtMs} ms).` : "Hedef yöne dönüş algılanmadı.") + " Gözlemci-2 bağımsız kararını işaretleyebilir.";
      this._updateVraReliabilityNote();
      const sid = this.getSessionId();
      let trialId = null;
      if (sid) {
        try {
          const r = await fetch("/api/trials", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session_id: sid, task_type: "vra_head_turn", target_stimulus: `vra_${side}_${this.vra.freqHz}hz`, selected_stimulus: String(observedDir), is_correct: isCorrect, rt_ms: rtMs, hint_level: 1 }),
          });
          if (r.ok) trialId = (await r.json()).trial_id;
        } catch {}
      }
      await this.ingestTrialResult({ trial_id: trialId, is_correct: isCorrect, rt_ms: rtMs });
    }

    _bindEffort() {
      this.host.querySelector("#k3ResetEffortBtn").addEventListener("click", () => {
        this.effort.rtHistory = []; this.effort.errorStreak = 0; this.effort.score = 0; this.effort.fatigueFlag = 0; this._recomputeEffort();
      });
    }

    _recomputeEffort() {
      if (!this.host) return;
      const rts = this.effort.rtHistory;
      let drift = 0;
      if (rts.length >= 4) {
        const base = rts.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
        const rec = rts.slice(-3).reduce((a, b) => a + b, 0) / 3;
        drift = Math.round(((rec - base) / Math.max(200, base)) * 100);
      }
      const awaySec = this.analyzer.metrics.awaySeconds || 0, gaze = this.analyzer.metrics.gazeStability;
      const reasons = []; let score = 0;
      if (drift >= 35) { score += 35; reasons.push(`RT %${drift} uzadı.`); } else if (drift >= 20) score += 18;
      if (this.effort.errorStreak >= 2) { score += 35; reasons.push(`${this.effort.errorStreak} ardışık hata.`); } else if (this.effort.errorStreak === 1) score += 12;
      if (awaySec >= 4.0) { score += 30; reasons.push(`Bakış ${awaySec} sn koptu.`); } else if (gaze !== null && gaze < 0.45) score += 18;
      if (this.effort.lastSplDb !== null && this.effort.lastSplDb > 45) { score += 15; reasons.push("Ortam gürültüsü yüksek."); }

      score = Math.min(100, score);
      this.effort.score = score; this.effort.fatigueFlag = score >= 55 ? 1 : 0;
      flashValue(this.host.querySelector("#k3EffScore"), `${score} / 100`);
      flashValue(this.host.querySelector("#k3EffRtDrift"), rts.length >= 4 ? `${drift >= 0 ? "+" : ""}${drift}%` : "—");
      flashValue(this.host.querySelector("#k3EffErr"), String(this.effort.errorStreak));
      flashValue(this.host.querySelector("#k3EffAway"), `${awaySec} sn`);
      flashValue(this.host.querySelector("#k3KpiFatigue"), this.effort.fatigueFlag ? "Uyarı" : "Normal");
      const banner = this.host.querySelector("#k3FatigueBanner");
      banner.classList.toggle("alert", this.effort.fatigueFlag === 1);
      banner.textContent = this.effort.fatigueFlag
        ? `Yorgunluk Uyarısı: ${reasons.join(" ")} Öneri: 2 dk mola veya +3 dB SNR.`
        : (reasons.length ? `İzleme: ${reasons.join(" ")}` : "Dinleme eforu dengeli.");
    }
  }

  global.SudelojiK3Biometrics = SudelojiK3Biometrics;
})(window);
