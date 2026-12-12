(function (global) {
  "use strict";

  const STYLE_ID = "sud-hit-pro-css";
  const HIT_FREQS = [250, 500, 800, 1000, 1600, 2000, 3150, 4000, 6300];

  const HIT_PRESETS = {
    healthy_bte: {
      id: "healthy_bte",
      btnLabel: "Sağlıklı BTE/RIC · IEC 60118 GEÇTİ",
      fogOffset: 0,
      hfDropDb: 0,
      thd500: 0.8, thd800: 0.6, thd1600: 0.5,
      einDb: 18,
      currMa: 1.15,
      passed: true,
      note: "Tüm 2 cc coupler parametreleri (HFA-OSPL90, FOG, EIN ≤ 24 dB, THD <%3) IEC 60118-7 toleransları içinde (GEÇTİ).",
    },
    clogged_wax: {
      id: "clogged_wax",
      btnLabel: "Tıkalı Filtre / Nem · HF Düşüş",
      fogOffset: -6,
      hfDropDb: 22,
      thd500: 1.2, thd800: 1.4, thd1600: 2.1,
      einDb: 20,
      currMa: 1.18,
      passed: false,
      note: "2–6.3 kHz bandında belirgin kazanç düşüşü (-22 dB): Kulak kalıbı/tüp nemi veya tıkalı serumen filtresi kontrol edilmelidir.",
    },
    clipping_thd: {
      id: "clipping_thd",
      btnLabel: "Bozuk Amplifikatör · Yüksek THD (%8.5)",
      fogOffset: -4,
      hfDropDb: 4,
      thd500: 7.4, thd800: 8.5, thd1600: 6.2,
      einDb: 23,
      currMa: 2.40,
      passed: false,
      note: "500/800/1600 Hz toplam harmonik bozulma (THD) %3 sınırını aştı (%8.5) ve pil akımı yüksek: Teknik servis / hoparlör (receiver) değişimi gerekir.",
    },
    noisy_mic: {
      id: "noisy_mic",
      btnLabel: "Arızalı Mikrofon · Yüksek EIN (34 dB)",
      fogOffset: -2,
      hfDropDb: 3,
      thd500: 1.5, thd800: 1.4, thd1600: 1.6,
      einDb: 34,
      currMa: 1.25,
      passed: false,
      note: "Eşdeğer Giriş Gürültüsü (EIN = 34 dB > 26 dB sınırı): Hasta sessiz ortamda sürekli hışırtı duyar; mikrofon giriş portu veya kapsülü arızalıdır.",
    },
    sp_pediatric: {
      id: "sp_pediatric",
      btnLabel: "Süper Güçlü Pediatrik · OSPL90 132 dB",
      fogOffset: 16,
      hfDropDb: 2,
      thd500: 1.8, thd800: 1.5, thd1600: 1.1,
      einDb: 19,
      currMa: 1.65,
      passed: true,
      note: "İleri/çok ileri pediatrik kayıp için yüksek MPO profili. RECD dikkate alınarak pediatrik kulak kanalında UCL sınırı kontrol edilmelidir.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2HitPanelHost, #k2HitPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-hit-grid { display: grid; grid-template-columns: minmax(320px, 415px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-hit-grid { grid-template-columns: 1fr; } }
      .sud-hit-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-hit-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600;
        cursor: pointer; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .sud-hit-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-hit-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 560px) { .sud-hit-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-hit-canvas {
        width: 100%; height: 245px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.9);
      }
      .sud-hit-table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 8px; }
      .sud-hit-table th, .sud-hit-table td { border: 1px solid var(--border); padding: 4px 6px; text-align: center; }
      .sud-hit-table th { background: rgba(148,163,184,0.08); color: var(--muted, #94a3b8); }
      .sud-hit-ok { color: #22c55e; font-weight: 700; }
      .sud-hit-bad { color: #ef4444; font-weight: 700; }
    `;
    document.head.appendChild(st);
  }

  class SudHitPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.sweepRaf = 0;
      this.state = {
        presetId: "healthy_bte",
        inputMode: 90,   // 50 (FOG) | 60 (RTG) | 90 (OSPL90)
        compRatio: 1.8,
        mpoLimit: 118,
        sweeping: false,
        sweepProgress: 1,
      };
    }

    _playSweepAudio() {
      try {
        if (!this.ctx) {
          const AC = global.AudioContext || global.webkitAudioContext;
          this.ctx = new AC();
        }
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.exponentialRampToValueAtTime(6300, now + 1.65);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.045, now + 0.06);
        g.gain.setValueAtTime(0.045, now + 1.55);
        g.gain.linearRampToValueAtTime(0.0001, now + 1.7);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + 1.72);
        this.activeNodes.push(osc, g);
      } catch (_) {}
    }

    stopAll() {
      if (this.sweepRaf) { global.cancelAnimationFrame(this.sweepRaf); this.sweepRaf = 0; }
      this.state.sweeping = false;
      this.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
        try { n.disconnect(); } catch (_) {}
      });
      this.activeNodes = [];
      if (this.host) { this._refreshUI(); this._drawCanvas(); }
    }

    _curveValues(freq) {
      const pr = HIT_PRESETS[this.state.presetId] || HIT_PRESETS.healthy_bte;
      const hfAtten = freq >= 2000 ? pr.hfDropDb * Math.min(1, (freq - 1500) / 3500) : 0;
      const shape = freq < 500 ? -6 : (freq >= 1000 && freq <= 3150 ? 5 : 0);
      const ospl90 = Math.min(Number(this.state.mpoLimit) + (pr.id === "sp_pediatric" ? 14 : 0), Math.max(85, 114 + shape + pr.fogOffset * 0.4 - hfAtten * 0.65));
      const fog50 = Math.max(70, 95 + shape + pr.fogOffset - hfAtten);
      const rtg60 = Math.min(ospl90 - 4, fog50 + 10 / Number(this.state.compRatio));
      return { ospl90, fog50, rtg60 };
    }

    _summary() {
      const pr = HIT_PRESETS[this.state.presetId] || HIT_PRESETS.healthy_bte;
      const hfaFreqs = [1000, 1600, 2500];
      const avg = (fn) => Number((hfaFreqs.reduce((a, f) => a + fn(this._curveValues(f)), 0) / 3).toFixed(1));
      const hfaOspl = avg((v) => v.ospl90);
      const hfaFogOut = avg((v) => v.fog50);
      const hfaFog = Number((hfaFogOut - 50).toFixed(1));
      const maxThd = Math.max(pr.thd500, pr.thd800, pr.thd1600);
      const passAll = pr.passed && pr.einDb <= 26 && maxThd <= 3.0;
      return { pr, hfaOspl, hfaFog, maxThd, passAll };
    }

    startSweep() {
      this.stopAll();
      this.state.sweeping = true;
      this.state.sweepProgress = 0;
      this._playSweepAudio();
      const t0 = performance.now();
      const dur = 1700;
      const step = (ts) => {
        if (!this.state.sweeping) return;
        const p = Math.min(1, (ts - t0) / dur);
        this.state.sweepProgress = p;
        this._drawCanvas();
        const stEl = this.host?.querySelector("#hitStatus");
        if (stEl) stEl.textContent = `2 cc Coupler taraması (250–6300 Hz) sürüyor: %${Math.round(p * 100)}`;
        if (p < 1) {
          this.sweepRaf = global.requestAnimationFrame(step);
        } else {
          this.state.sweeping = false;
          this.sweepRaf = 0;
          this._refreshUI(); this._drawCanvas();
          const s = this._summary();
          if (stEl) stEl.textContent = `✓ IEC 60118-7 testi tamamlandı: ${s.passAll ? "GEÇTİ" : "KALDI"} · HFA-OSPL90=${s.hfaOspl} dB · FOG=${s.hfaFog} dB.`;
        }
      };
      this._refreshUI();
      this.sweepRaf = global.requestAnimationFrame(step);
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#hitCanvas"), () => this._drawCanvas());
    }

    _render() {
      const presetsHtml = Object.values(HIT_PRESETS).map((p) =>
        `<button type="button" class="sud-hit-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-hit-grid">
          <div class="card">
            <h3>1. 2 cc Coupler Test Kutusu (IEC 60118-7)</h3>
            <div class="field">
              <label>Vurgulanan Giriş Düzeyi</label>
              <div class="k2-seg" id="hitInputSeg" style="width:100%;flex-wrap:wrap;">
                <button type="button" data-val="50" style="flex:1 1 85px;">50 dB (FOG)</button>
                <button type="button" data-val="60" style="flex:1 1 85px;">60 dB (RTG)</button>
                <button type="button" data-val="90" class="active" style="flex:1 1 95px;">90 dB (OSPL90)</button>
              </div>
            </div>

            <div class="field">
              <label><span>Sıkıştırma Oranı (WDRC)</span><strong id="hitCrLbl">1.8 : 1</strong></label>
              <input id="hitCrRange" type="range" min="1.0" max="3.0" step="0.1" value="1.8" />
            </div>

            <div class="field">
              <label><span>MPO Çıkış Sınırlayıcı</span><strong id="hitMpoLbl">118 dB SPL</strong></label>
              <input id="hitMpoRange" type="range" min="105" max="135" step="1" value="118" />
            </div>

            <div class="field">
              <label>Cihaz Teknik Durum Senaryoları</label>
              <div class="sud-hit-presets" id="hitPresetBtns">${presetsHtml}</div>
            </div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="hitSweepBtn" style="flex:1;">▶ 2 cc Coupler Taraması (200–8000 Hz)</button>
              <button type="button" class="btn danger" id="hitStopBtn">■ Durdur</button>
            </div>
          </div>

          <div class="card">
            <h3>2. OSPL90 / FOG Frekans Yanıtı &amp; IEC Parametreleri</h3>
            <div class="sud-hit-kpis">
              <div class="kpi-box"><div class="kpi-label">IEC Durumu</div><div class="kpi-val sud-hit-ok" id="hitKpiStatus">GEÇTİ</div></div>
              <div class="kpi-box"><div class="kpi-label">HFA-OSPL90</div><div class="kpi-val" id="hitKpiOspl">115.7 dB</div></div>
              <div class="kpi-box"><div class="kpi-label">HFA-FOG</div><div class="kpi-val" id="hitKpiFog">46.7 dB</div></div>
              <div class="kpi-box"><div class="kpi-label">EIN Gürültü</div><div class="kpi-val" id="hitKpiEin">18 dB</div></div>
            </div>

            <canvas id="hitCanvas" class="sud-hit-canvas"></canvas>

            <table class="sud-hit-table" aria-label="IEC 60118-7 Parametre Tablosu">
              <thead><tr><th>Parametre</th><th>Ölçülen</th><th>IEC Sınır</th><th>Sonuç</th></tr></thead>
              <tbody id="hitMetricsBody"></tbody>
            </table>

            <div id="hitClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="hitStatus" class="ai-note" style="margin-top:6px;">2 cc coupler taramasıyla OSPL90, FOG, THD ve EIN değerlerini inceleyebilirsiniz.</div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="hitSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="hitPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);
      q("#hitInputSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.inputMode = Number(b.dataset.val); this._refreshUI(); this._drawCanvas();
      }));
      q("#hitCrRange")?.addEventListener("input", (e) => {
        this.state.compRatio = Number(e.target.value); this._refreshUI(); this._drawCanvas();
      });
      q("#hitMpoRange")?.addEventListener("input", (e) => {
        this.state.mpoLimit = Number(e.target.value); this._refreshUI(); this._drawCanvas();
      });
      q("#hitPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        this.state.presetId = b.dataset.preset;
        this.state.sweepProgress = 1;
        this._refreshUI(); this._drawCanvas();
        const pr = HIT_PRESETS[this.state.presetId];
        if (q("#hitStatus") && pr) q("#hitStatus").textContent = `✓ Senaryo yüklendi: ${pr.btnLabel}`;
      }));
      q("#hitSweepBtn")?.addEventListener("click", () => this.startSweep());
      q("#hitStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#hitPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch (_) {} });
      q("#hitSaveBtn")?.addEventListener("click", async () => {
        const s = this._summary();
        let saved = null;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          saved = await this.k2.postClinicalTrial({
            task_type: "hit_coupler",
            target_stimulus: `HIT_${s.pr.id}_${s.passAll ? "PASS" : "FAIL"}`,
            selected_stimulus: `OSPL90=${s.hfaOspl}|FOG=${s.hfaFog}|EIN=${s.pr.einDb}|THD=${s.maxThd}%`,
            is_correct: s.passAll ? 1 : 0,
            duration_ms: 1700,
            snr_db: s.hfaFog,
            rt_ms: Math.round(s.hfaOspl),
            hint_level: 1,
          });
        }
        if (q("#hitStatus")) {
          q("#hitStatus").textContent = saved
            ? `✓ HIT Coupler raporu (${s.passAll ? "GEÇTİ" : "KALDI"}, OSPL90 ${s.hfaOspl} dB) SQLite'a kaydedildi.`
            : `ℹ HIT özeti hazır (${s.passAll ? "GEÇTİ" : "KALDI"} · HFA-OSPL90 ${s.hfaOspl} dB · EIN ${s.pr.einDb} dB).`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      q("#hitInputSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.val) === this.state.inputMode));
      q("#hitPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      if (q("#hitCrLbl")) q("#hitCrLbl").textContent = `${this.state.compRatio.toFixed(1)} : 1`;
      if (q("#hitMpoLbl")) q("#hitMpoLbl").textContent = `${this.state.mpoLimit} dB SPL`;

      const s = this._summary();
      const kSt = q("#hitKpiStatus");
      if (kSt) {
        kSt.textContent = s.passAll ? "GEÇTİ" : "KALDI";
        kSt.className = `kpi-val ${s.passAll ? "sud-hit-ok" : "sud-hit-bad"}`;
      }
      if (q("#hitKpiOspl")) q("#hitKpiOspl").textContent = `${s.hfaOspl} dB`;
      if (q("#hitKpiFog")) q("#hitKpiFog").textContent = `${s.hfaFog} dB`;
      if (q("#hitKpiEin")) q("#hitKpiEin").textContent = `${s.pr.einDb} dB`;
      if (q("#hitClinicalNote")) q("#hitClinicalNote").textContent = s.pr.note;

      const tb = q("#hitMetricsBody");
      if (tb) {
        const einOk = s.pr.einDb <= 26;
        const thdOk = s.maxThd <= 3.0;
        const fogOk = s.pr.hfDropDb < 12;
        tb.innerHTML = `
          <tr><td><strong>HFA-FOG (50 dB)</strong></td><td>${s.hfaFog} dB</td><td>≥35 dB</td><td class="${fogOk ? "sud-hit-ok" : "sud-hit-bad"}">${fogOk ? "GEÇTİ" : "DÜŞÜK"}</td></tr>
          <tr><td><strong>EIN (Gürültü)</strong></td><td>${s.pr.einDb} dB SPL</td><td>≤26 dB</td><td class="${einOk ? "sud-hit-ok" : "sud-hit-bad"}">${einOk ? "GEÇTİ" : "YÜKSEK"}</td></tr>
          <tr><td><strong>Maks. THD (500–1.6k)</strong></td><td>%${s.maxThd}</td><td>≤%3.0</td><td class="${thdOk ? "sud-hit-ok" : "sud-hit-bad"}">${thdOk ? "GEÇTİ" : "KALDI"}</td></tr>
          <tr><td><strong>Pil Akımı</strong></td><td>${s.pr.currMa.toFixed(2)} mA</td><td>≤2.0 mA</td><td class="${s.pr.currMa <= 2.0 ? "sud-hit-ok" : "sud-hit-bad"}">${s.pr.currMa <= 2.0 ? "NORMAL" : "YÜKSEK"}</td></tr>
        `;
      }
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#hitCanvas");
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

      const padL = 42, padR = 16, padT = 26, padB = 26;
      const pw = w - padL - padR, ph = h - padT - padB;
      const fMin = 200, fMax = 8000;
      const xOf = (f) => padL + ((Math.log2(f) - Math.log2(fMin)) / (Math.log2(fMax) - Math.log2(fMin))) * pw;
      const yOf = (db) => padT + (1 - (Math.max(50, Math.min(140, db)) - 50) / 90) * ph;

      ctx.strokeStyle = "rgba(148,163,184,0.16)";
      ctx.lineWidth = 1;
      [60, 80, 100, 120, 140].forEach((db) => {
        const y = yOf(db);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = "rgba(203,213,225,0.72)"; ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(String(db), 6, y + 3.5);
      });
      [250, 500, 1000, 2000, 4000, 6300].forEach((f) => {
        const x = xOf(f);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
        ctx.fillStyle = "rgba(203,213,225,0.72)";
        ctx.fillText(f >= 1000 ? `${f / 1000}k` : String(f), x - 8, h - 8);
      });

      const revealed = Math.max(1, Math.ceil(this.state.sweepProgress * HIT_FREQS.length));
      const drawCurve = (key, col, lw) => {
        ctx.beginPath();
        for (let i = 0; i < revealed; i++) {
          const f = HIT_FREQS[i];
          const x = xOf(f), y = yOf(this._curveValues(f)[key]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
      };

      drawCurve("ospl90", "#ef4444", this.state.inputMode === 90 ? 3 : 1.7);
      drawCurve("rtg60", "#facc15", this.state.inputMode === 60 ? 3 : 1.7);
      drawCurve("fog50", "#38bdf8", this.state.inputMode === 50 ? 3 : 1.7);

      ctx.fillStyle = "#ef4444"; ctx.font = "bold 10.5px system-ui, sans-serif"; ctx.fillText("— OSPL90", padL + 4, 16);
      ctx.fillStyle = "#facc15"; ctx.fillText("— RTG (60)", padL + 74, 16);
      ctx.fillStyle = "#38bdf8"; ctx.fillText("— FOG (50)", padL + 144, 16);
    }
  }

  global.SudHitPro = new SudHitPro();
})(window);
