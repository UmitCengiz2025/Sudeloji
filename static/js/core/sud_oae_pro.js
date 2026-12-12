(function (global) {
  "use strict";

  const STYLE_ID = "sud-oae-pro-css";
  const DP_FREQS = [1000, 1500, 2000, 3000, 4000, 6000];
  const TE_FREQS = [1000, 1500, 2000, 3000, 4000];

  const OAE_PRESETS = {
    normal_pass: {
      id: "normal_pass",
      btnLabel: "Normal · GEÇTİ (PASS)",
      dpSignals: { 1000: 11.2, 1500: 13.5, 2000: 14.8, 3000: 12.6, 4000: 10.4, 6000: 7.5 },
      teSignals: { 1000: 12.0, 1500: 14.2, 2000: 15.1, 3000: 11.8, 4000: 9.2 },
      ambientBase: 32,
      note: "Dış tüy hücreleri (OHC) tüm konuşma frekanslarında sağlam. SNR ≥ 6 dB kriteri sağlandı (GEÇTİ / PASS).",
    },
    hf_snhl: {
      id: "hf_snhl",
      btnLabel: "Yüksek Frekans SNİK · KALDI",
      dpSignals: { 1000: 10.8, 1500: 9.4, 2000: -8.2, 3000: -10.5, 4000: -12.0, 6000: -13.5 },
      teSignals: { 1000: 10.2, 1500: 8.6, 2000: -8.0, 3000: -10.2, 4000: -12.5 },
      ambientBase: 33,
      note: "2–6 kHz bandında OHC yanıtları kaybolmuş (>30–35 dB HL yüksek frekans koklear kayıp). İleri odyolojik değerlendirme gerekir (KALDI / REFER).",
    },
    eom_refer: {
      id: "eom_refer",
      btnLabel: "Orta Kulak Efüzyonu · KALDI",
      dpSignals: { 1000: -6.5, 1500: -7.2, 2000: -5.8, 3000: -4.9, 4000: -6.4, 6000: -8.8 },
      teSignals: { 1000: -7.0, 1500: -6.8, 2000: -5.5, 3000: -6.2, 4000: -7.5 },
      ambientBase: 34,
      note: "İletim patolojisi (efüzyon / negatif basınç) hem uyaran geçişini hem geri dönen emisyonu bloke eder. Timpanometri ile birlikte yorumlanmalıdır.",
    },
    ansd_pass: {
      id: "ansd_pass",
      btnLabel: "İşitsel Nöropati (ANSD) · GEÇTİ",
      dpSignals: { 1000: 14.0, 1500: 15.2, 2000: 16.4, 3000: 15.0, 4000: 13.8, 6000: 11.2 },
      teSignals: { 1000: 14.5, 1500: 15.8, 2000: 16.0, 3000: 14.6, 4000: 12.9 },
      ambientBase: 32,
      note: "Dış tüy hücreleri sağlam olduğu için OAE yanıtı GEÇTİ (PASS) alınır; ancak ABR'de dalga yoksa veya bozuksa ANSD açısından mutlaka ABR yapılmalıdır.",
    },
    noisy_probe: {
      id: "noisy_probe",
      btnLabel: "Yüksek Ortam Gürültüsü · KALDI",
      dpSignals: { 1000: 8.5, 1500: 10.2, 2000: 11.4, 3000: 10.0, 4000: 8.2, 6000: 6.4 },
      teSignals: { 1000: 9.0, 1500: 10.8, 2000: 11.5, 3000: 9.5, 4000: 7.4 },
      ambientBase: 54,
      note: "Yüksek ortam/prob gürültüsü gürültü tabanını yükselterek SNR < 6 dB sonucuna yol açtı. Prob sızdırmazlığı ve sessiz ortam sağlanıp tekrarlanmalıdır.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2OaePanelHost, #k2OaePanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-oae-grid { display: grid; grid-template-columns: minmax(320px, 415px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-oae-grid { grid-template-columns: 1fr; } }
      .sud-oae-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-oae-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600;
        cursor: pointer; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .sud-oae-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-oae-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 560px) { .sud-oae-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-oae-canvas {
        width: 100%; height: 250px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.88);
      }
      .sud-oae-badge-pass { color: #22c55e; font-weight: 700; }
      .sud-oae-badge-refer { color: #ef4444; font-weight: 700; }
      .sud-oae-table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 8px; }
      .sud-oae-table th, .sud-oae-table td { border: 1px solid var(--border); padding: 4px 5px; text-align: center; }
      .sud-oae-table th { background: rgba(148,163,184,0.08); color: var(--muted, #94a3b8); }
    `;
    document.head.appendChild(st);
  }

  class SudOaePro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.sweepRaf = 0;
      this.state = {
        ear: "R",
        mode: "dpoae", // "dpoae" | "teoae"
        f2f1Ratio: 1.22,
        l1Db: 65,
        l2Db: 55,
        presetId: "normal_pass",
        ambientDb: 32,
        sweeping: false,
        sweepProgress: 1,
      };
    }

    _ensureCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    _stopAudio() {
      this.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
        try { n.disconnect(); } catch (_) {}
      });
      this.activeNodes = [];
    }

    stopAll() {
      if (this.sweepRaf) { global.cancelAnimationFrame(this.sweepRaf); this.sweepRaf = 0; }
      this.state.sweeping = false;
      this._stopAudio();
      if (this.host) {
        this._refreshUI();
        this._drawCanvas();
      }
    }

    _computeBands() {
      const p = OAE_PRESETS[this.state.presetId] || OAE_PRESETS.normal_pass;
      const freqs = this.state.mode === "teoae" ? TE_FREQS : DP_FREQS;
      const sigMap = this.state.mode === "teoae" ? p.teSignals : p.dpSignals;
      const noiseDelta = (Number(this.state.ambientDb) - 32) * 0.65;
      const ratio = Number(this.state.f2f1Ratio || 1.22);
      const l1 = Number(this.state.l1Db || 65);
      const l2 = Number(this.state.l2Db || 55);
      const dpOptPenalty = this.state.mode === "dpoae"
        ? (Math.abs(ratio - 1.22) * 35 + Math.max(0, Math.abs((l1 - l2) - 10) * 0.25))
        : 0;
      const rows = freqs.map((f) => {
        const baseNoise = -11.5 + (f <= 1500 ? 2.5 : 0) + noiseDelta;
        const signalDb = Number(sigMap[f] ?? -8) - dpOptPenalty;
        const snr = Number((signalDb - baseNoise).toFixed(1));
        const f1 = Math.round(f / ratio);
        const fdp = Math.max(250, Math.round(2 * f1 - f));
        return { freq: f, f1, fdp, signalDb: Number(signalDb.toFixed(1)), noiseDb: Number(baseNoise.toFixed(1)), snr, pass: snr >= 6.0 };
      });
      const passCount = rows.filter((r) => r.pass).length;
      const reqCount = this.state.mode === "teoae" ? 3 : 4;
      const meanSnr = rows.reduce((a, r) => a + r.snr, 0) / Math.max(1, rows.length);
      return {
        rows,
        passCount,
        total: rows.length,
        reqCount,
        meanSnr: Number(meanSnr.toFixed(1)),
        passed: passCount >= reqCount,
        note: p.note,
      };
    }

    _playProbeSequence() {
      try {
        const ctx = this._ensureCtx();
        const now = ctx.currentTime;
        let dest = ctx.destination;
        if (typeof ctx.createStereoPanner === "function") {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(this.state.ear === "L" ? -0.85 : 0.85, now);
          pan.connect(ctx.destination);
          dest = pan;
          this.activeNodes.push(pan);
        }
        const freqs = this.state.mode === "teoae" ? TE_FREQS : DP_FREQS;
        const ratio = Number(this.state.f2f1Ratio || 1.22);
        const l1Gain = Math.min(0.12, Math.max(0.02, (Number(this.state.l1Db || 65) / 65) * 0.055));
        const l2Gain = Math.min(0.12, Math.max(0.015, (Number(this.state.l2Db || 55) / 65) * 0.055));
        freqs.forEach((f2, i) => {
          const t0 = now + i * 0.28;
          const dur = 0.24;
          const freqsToPlay = this.state.mode === "dpoae" ? [[f2 / ratio, l1Gain], [f2, l2Gain]] : [[f2, 0.05]];
          freqsToPlay.forEach(([f, fGain]) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = this.state.mode === "teoae" ? "triangle" : "sine";
            osc.frequency.setValueAtTime(f, t0);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(fGain, t0 + 0.02);
            g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
            osc.connect(g); g.connect(dest);
            osc.start(t0); osc.stop(t0 + dur + 0.02);
            this.activeNodes.push(osc, g);
          });
        });
      } catch (_) {}
    }

    startSweep() {
      this.stopAll();
      this.state.sweeping = true;
      this.state.sweepProgress = 0;
      this._playProbeSequence();
      const tStart = performance.now();
      const durMs = 1750;
      const frame = (ts) => {
        if (!this.state.sweeping) return;
        const p = Math.min(1, (ts - tStart) / durMs);
        this.state.sweepProgress = p;
        this._drawCanvas();
        const stEl = this.host?.querySelector("#oaeStatus");
        if (stEl) stEl.textContent = `OAE taraması sürüyor (${this.state.mode.toUpperCase()} · ${this.state.ear}): %${Math.round(p * 100)}`;
        if (p < 1) {
          this.sweepRaf = global.requestAnimationFrame(frame);
        } else {
          this.state.sweeping = false;
          this.sweepRaf = 0;
          this._refreshUI();
          this._drawCanvas();
          const res = this._computeBands();
          if (stEl) {
            stEl.textContent = `✓ ${this.state.mode.toUpperCase()} (${this.state.ear}) tamamlandı: ${res.passed ? "GEÇTİ (PASS)" : "KALDI (REFER)"} · ${res.passCount}/${res.total} bant · Ort. SNR ${res.meanSnr} dB.`;
          }
        }
      };
      this._refreshUI();
      this.sweepRaf = global.requestAnimationFrame(frame);
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#oaeCanvas"), () => this._drawCanvas());
    }

    _render() {
      const presetsHtml = Object.values(OAE_PRESETS).map((p) =>
        `<button type="button" class="sud-oae-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-oae-grid">
          <div class="card">
            <h3>1. OAE Prob &amp; Tarama Protokolü</h3>
            <div class="btn-row" style="gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <div class="k2-seg" id="oaeEarSeg" style="flex:1 1 140px;">
                <button type="button" id="oaeEarR" data-val="R" class="active" style="flex:1;">Sağ (R)</button>
                <button type="button" id="oaeEarL" data-val="L" style="flex:1;">Sol (L)</button>
              </div>
              <div class="k2-seg" id="oaeModeSeg" style="flex:1 1 180px;">
                <button type="button" data-val="dpoae" class="active" style="flex:1;">DPOAE (2f1−f2)</button>
                <button type="button" data-val="teoae" style="flex:1;">TEOAE (Klik)</button>
              </div>
            </div>

            <div class="field" id="oaeDpParams">
              <label>DPOAE Uyaran Oranı &amp; Seviyesi (f₂/f₁ &amp; L₁/L₂ dB SPL)</label>
              <div class="btn-row" style="gap:6px;flex-wrap:wrap;">
                <div class="k2-seg" id="oaeRatioSeg" style="flex:1 1 160px;">
                  <button type="button" data-ratio="1.20" style="flex:1;">f₂/f₁ 1.20</button>
                  <button type="button" data-ratio="1.22" class="active" style="flex:1;">1.22 Std</button>
                  <button type="button" data-ratio="1.25" style="flex:1;">1.25</button>
                </div>
                <div class="k2-seg" id="oaeLevelSeg" style="flex:1 1 180px;">
                  <button type="button" data-lvl="65/55" class="active" style="flex:1;">L₁/L₂ 65/55</button>
                  <button type="button" data-lvl="70/70" style="flex:1;">70/70</button>
                  <button type="button" data-lvl="55/40" style="flex:1;">55/40</button>
                </div>
              </div>
            </div>

            <div class="field">
              <label>Klinik Vaka Senaryoları</label>
              <div class="sud-oae-presets" id="oaePresetBtns">${presetsHtml}</div>
            </div>

            <div class="field">
              <label><span>Ortam &amp; Prob Gürültü Tabanı</span><strong id="oaeNoiseLbl">32 dB SPL</strong></label>
              <input id="oaeNoiseRange" type="range" min="25" max="65" step="1" value="32" />
            </div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="oaeSweepBtn" style="flex:1;">▶ OAE Taramasını Başlat</button>
              <button type="button" class="btn danger" id="oaeStopBtn">■ Durdur</button>
            </div>
          </div>

          <div class="card">
            <h3>2. DP-Gram / TEOAE Spektrum &amp; SNR Karar Matrisi</h3>
            <div class="sud-oae-kpis">
              <div class="kpi-box"><div class="kpi-label">Sonuç</div><div class="kpi-val sud-oae-badge-pass" id="oaeKpiResult">GEÇTİ</div></div>
              <div class="kpi-box"><div class="kpi-label">Geçen Bant</div><div class="kpi-val" id="oaeKpiBands">6 / 6</div></div>
              <div class="kpi-box"><div class="kpi-label">Ort. SNR</div><div class="kpi-val" id="oaeKpiSnr">21.5 dB</div></div>
              <div class="kpi-box"><div class="kpi-label">Ortam</div><div class="kpi-val" id="oaeKpiNoise">32 dB</div></div>
            </div>

            <canvas id="oaeCanvas" class="sud-oae-canvas"></canvas>

            <table class="sud-oae-table" aria-label="OAE Frekans Bantları">
              <thead><tr id="oaeBandHead"></tr></thead>
              <tbody id="oaeBandBody"></tbody>
            </table>

            <div id="oaeClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="oaeStatus" class="ai-note" style="margin-top:6px;">DPOAE veya TEOAE protokolünü seçip tarama başlatabilirsiniz.</div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="oaeSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="oaePrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);
      q("#oaeEarSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.state.ear = b.dataset.val;
          this._refreshUI(); this._drawCanvas();
        });
      });
      q("#oaeModeSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.state.mode = b.dataset.val;
          this._refreshUI(); this._drawCanvas();
        });
      });
      q("#oaeRatioSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.state.f2f1Ratio = Number(b.dataset.ratio || 1.22);
          this._refreshUI(); this._drawCanvas();
        });
      });
      q("#oaeLevelSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          const parts = String(b.dataset.lvl || "65/55").split("/");
          this.state.l1Db = Number(parts[0] || 65);
          this.state.l2Db = Number(parts[1] || 55);
          this._refreshUI(); this._drawCanvas();
        });
      });
      q("#oaePresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => {
        b.addEventListener("click", () => {
          this.stopAll();
          const p = OAE_PRESETS[b.dataset.preset];
          this.state.presetId = p.id;
          this.state.ambientDb = p.ambientBase;
          this.state.sweepProgress = 1;
          this._refreshUI(); this._drawCanvas();
          if (q("#oaeStatus")) q("#oaeStatus").textContent = `✓ Senaryo yüklendi: ${p.btnLabel}`;
        });
      });
      q("#oaeNoiseRange")?.addEventListener("input", (e) => {
        this.state.ambientDb = Number(e.target.value);
        this._refreshUI(); this._drawCanvas();
      });
      q("#oaeSweepBtn")?.addEventListener("click", () => this.startSweep());
      q("#oaeStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#oaePrintBtn")?.addEventListener("click", () => { try { global.print(); } catch (_) {} });
      q("#oaeSaveBtn")?.addEventListener("click", async () => {
        const res = this._computeBands();
        let saved = null;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          saved = await this.k2.postClinicalTrial({
            task_type: `oae_${this.state.mode}`,
            target_stimulus: `${this.state.mode.toUpperCase()}_${this.state.ear}_${res.passed ? "PASS" : "REFER"}`,
            selected_stimulus: `PASS_BANDS=${res.passCount}/${res.total}|SNR=${res.meanSnr}dB|NOISE=${this.state.ambientDb}dB`,
            is_correct: res.passed ? 1 : 0,
            duration_ms: 1750,
            snr_db: res.meanSnr,
            rt_ms: res.passCount,
            hint_level: 1,
          });
        }
        if (q("#oaeStatus")) {
          q("#oaeStatus").textContent = saved
            ? `✓ OAE (${this.state.mode.toUpperCase()}, ${this.state.ear}) SQLite veritabanına kaydedildi.`
            : `ℹ OAE özeti hazır (${res.passed ? "GEÇTİ" : "KALDI"} · ${res.passCount}/${res.total} bant · SNR ${res.meanSnr} dB).`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      const res = this._computeBands();

      q("#oaeEarSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.ear));
      q("#oaeModeSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.mode));
      const dpParams = q("#oaeDpParams");
      if (dpParams) dpParams.style.display = this.state.mode === "dpoae" ? "block" : "none";
      q("#oaeRatioSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", Math.abs(Number(b.dataset.ratio) - Number(this.state.f2f1Ratio)) < 0.005));
      q("#oaeLevelSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.lvl === `${this.state.l1Db}/${this.state.l2Db}`));
      q("#oaePresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      if (q("#oaeNoiseRange")) q("#oaeNoiseRange").value = String(this.state.ambientDb);
      if (q("#oaeNoiseLbl")) q("#oaeNoiseLbl").textContent = `${this.state.ambientDb} dB SPL`;

      const kRes = q("#oaeKpiResult");
      if (kRes) {
        kRes.textContent = res.passed ? "GEÇTİ" : "KALDI";
        kRes.className = `kpi-val ${res.passed ? "sud-oae-badge-pass" : "sud-oae-badge-refer"}`;
      }
      if (q("#oaeKpiBands")) q("#oaeKpiBands").textContent = `${res.passCount} / ${res.total}`;
      if (q("#oaeKpiSnr")) q("#oaeKpiSnr").textContent = `${res.meanSnr} dB`;
      if (q("#oaeKpiNoise")) q("#oaeKpiNoise").textContent = `${this.state.ambientDb} dB`;
      if (q("#oaeClinicalNote")) q("#oaeClinicalNote").textContent = res.note;

      const head = q("#oaeBandHead");
      const body = q("#oaeBandBody");
      if (head && body) {
        const dpExtra = this.state.mode === "dpoae"
          ? `<tr><td><strong>f₁ / 2f₁−f₂</strong></td>${res.rows.map((r) => `<td>${r.f1}/${r.fdp}</td>`).join("")}</tr>`
          : "";
        head.innerHTML = `<th>Parametre</th>${res.rows.map((r) => `<th>${r.freq >= 1000 ? (r.freq / 1000) + "k" : r.freq}</th>`).join("")}`;
        body.innerHTML = `
          ${dpExtra}
          <tr><td><strong>SNR (dB)</strong></td>${res.rows.map((r) => `<td>${r.snr > 0 ? "+" : ""}${r.snr}</td>`).join("")}</tr>
          <tr><td><strong>Kriter ≥6 dB</strong></td>${res.rows.map((r) => `<td class="${r.pass ? "sud-oae-badge-pass" : "sud-oae-badge-refer"}">${r.pass ? "GEÇTİ" : "KALDI"}</td>`).join("")}</tr>
        `;
      }
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#oaeCanvas");
      if (!canvas) return;
      let ctx, w, h;
      if (global.SudLcdCanvas) {
        const prep = global.SudLcdCanvas.prepare(canvas);
        if (!prep) return;
        ctx = prep.ctx; w = prep.w; h = prep.h;
      } else {
        const rect = canvas.getBoundingClientRect();
        w = rect.width || canvas.clientWidth || 0;
        h = rect.height || canvas.clientHeight || 0;
        if (w < 20 || h < 20) return;
        const dpr = Math.min(3, global.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
      }

      const padL = 42, padR = 16, padT = 26, padB = 28;
      const pw = w - padL - padR, ph = h - padT - padB;
      const yMin = -20, yMax = 25;
      const yOf = (db) => padT + (1 - (Math.max(yMin, Math.min(yMax, db)) - yMin) / (yMax - yMin)) * ph;

      ctx.strokeStyle = "rgba(148,163,184,0.16)";
      ctx.lineWidth = 1;
      [-20, -10, 0, 10, 20].forEach((db) => {
        const y = yOf(db);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = "rgba(203,213,225,0.72)";
        ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(String(db), 8, y + 3.5);
      });

      const res = this._computeBands();
      const rows = res.rows;
      const stepX = pw / rows.length;
      const revealed = Math.max(1, Math.ceil(this.state.sweepProgress * rows.length));

      // Gurultu tabani poligonu
      ctx.beginPath();
      rows.forEach((r, idx) => {
        const cx = padL + (idx + 0.5) * stepX;
        const ny = yOf(r.noiseDb);
        if (idx === 0) ctx.moveTo(padL, ny);
        ctx.lineTo(cx, ny);
      });
      ctx.lineTo(w - padR, yOf(rows[rows.length - 1].noiseDb));
      ctx.lineTo(w - padR, yOf(yMin));
      ctx.lineTo(padL, yOf(yMin));
      ctx.closePath();
      ctx.fillStyle = "rgba(148,163,184,0.22)";
      ctx.fill();

      // +6 dB SNR esik cizgisi
      ctx.beginPath();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "rgba(250,204,21,0.72)";
      rows.forEach((r, idx) => {
        const cx = padL + (idx + 0.5) * stepX;
        const ty = yOf(r.noiseDb + 6);
        if (idx === 0) ctx.moveTo(cx, ty);
        else ctx.lineTo(cx, ty);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Emisyon cubuklari ve DP egrisi
      const earCol = this.state.ear === "L" ? "#38bdf8" : "#ef4444";
      rows.forEach((r, idx) => {
        const cx = padL + (idx + 0.5) * stepX;
        ctx.fillStyle = "rgba(203,213,225,0.78)";
        ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(r.freq >= 1000 ? `${r.freq / 1000} kHz` : `${r.freq}`, cx - 16, h - 8);

        if (idx >= revealed) return;
        const barW = Math.min(34, stepX * 0.44);
        const topY = yOf(r.signalDb);
        const botY = yOf(yMin);
        ctx.fillStyle = r.pass ? "rgba(34,197,94,0.52)" : "rgba(239,68,68,0.45)";
        ctx.fillRect(cx - barW / 2, topY, barW, Math.max(2, botY - topY));
        ctx.strokeStyle = r.pass ? "#22c55e" : "#ef4444";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cx - barW / 2, topY, barW, Math.max(2, botY - topY));

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 10px system-ui, sans-serif";
        ctx.fillText(`${r.snr > 0 ? "+" : ""}${r.snr}`, cx - 12, Math.max(padT + 10, topY - 5));
      });

      ctx.fillStyle = earCol;
      ctx.font = "bold 11.5px system-ui, sans-serif";
      ctx.fillText(`${this.state.ear === "R" ? "SAĞ (R)" : "SOL (L)"} · ${this.state.mode.toUpperCase()} (dB SPL)`, padL + 4, 16);
      ctx.fillStyle = "rgba(250,204,21,0.88)";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText("--- SNR +6 dB Geçer Eşiği", w - 155, 16);
    }
  }

  global.SudOaePro = new SudOaePro();
})(window);
