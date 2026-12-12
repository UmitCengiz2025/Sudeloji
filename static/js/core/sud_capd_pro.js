/* ==========================================================================
   SUDELOJI — CAPD (MERKEZI ISITSEL ISLEMLEME BOZUKLUGU) TANI BATARYASI
   GIN (Gaps-in-Noise) · FPT/DPT (Frekans/Sure Patern) · DDT (Dikotik Rakam)
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_ID = "sud-capd-pro-css";
  const GIN_GAPS = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
  const PATTERN_DEFS = [
    { label: "Yüksek-Alçak-Yüksek (Y-A-Y)", freqs: [1122, 880, 1122] },
    { label: "Alçak-Yüksek-Alçak (A-Y-A)", freqs: [880, 1122, 880] },
    { label: "Yüksek-Yüksek-Alçak (Y-Y-A)", freqs: [1122, 1122, 880] },
    { label: "Alçak-Alçak-Yüksek (A-A-Y)", freqs: [880, 880, 1122] },
  ];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2CapdPanelHost, #k2CapdPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-capd-grid { display: grid; grid-template-columns: minmax(310px, 410px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-capd-grid { grid-template-columns: 1fr; } }
      .sud-capd-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 580px) { .sud-capd-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-capd-cv {
        width: 100%; height: 220px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.92);
      }
      .sud-capd-ans-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 6px; }
    `;
    document.head.appendChild(st);
  }

  class SudCapdPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.state = {
        subTest: "gin", // gin | fpt | ddt
        ginGapMs: 6,
        ginTrials: 6,
        ginHits: 5,
        fptTargetIdx: 0,
        fptTrials: 5,
        fptHits: 4,
        ddtRightPct: 92,
        ddtLeftPct: 86,
      };
    }

    _ensureCtx() {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    stopAll() {
      this.activeNodes.forEach((n) => { try { if (n.stop) n.stop(); } catch {} try { n.disconnect(); } catch {} });
      this.activeNodes = [];
    }

    playGinTrial() {
      this.stopAll();
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const sr = ctx.sampleRate;
      const dur = 1.6;
      const buf = ctx.createBuffer(1, Math.round(sr * dur), sr);
      const ch = buf.getChannelData(0);
      const gapStart = Math.round(sr * 0.72);
      const gapLen = Math.round(sr * (this.state.ginGapMs / 1000));
      for (let i = 0; i < ch.length; i += 1) {
        ch[i] = (i >= gapStart && i < gapStart + gapLen) ? 0 : (Math.random() * 2 - 1) * 0.14;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start();
      this.activeNodes.push(src);
    }

    playFptTrial() {
      this.stopAll();
      const ctx = this._ensureCtx();
      if (!ctx) return;
      this.state.fptTargetIdx = Math.floor(Math.random() * PATTERN_DEFS.length);
      const pat = PATTERN_DEFS[this.state.fptTargetIdx];
      const now = ctx.currentTime;
      pat.freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const t = now + idx * 0.34;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.06, t + 0.02);
        g.gain.setValueAtTime(0.06, t + 0.17);
        g.gain.linearRampToValueAtTime(0.0001, t + 0.21);
        osc.connect(g).connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.23);
        this.activeNodes.push(osc, g);
      });
    }

    playDdtStereoCue() {
      this.stopAll();
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [[-1, 520], [1, 780]].forEach(([panVal, freq]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
        if (typeof ctx.createStereoPanner === "function") {
          const pan = ctx.createStereoPanner();
          pan.pan.value = panVal;
          osc.connect(g).connect(pan).connect(ctx.destination);
        } else {
          osc.connect(g).connect(ctx.destination);
        }
        osc.start(now); osc.stop(now + 0.46);
        this.activeNodes.push(osc, g);
      });
    }

    _summary() {
      const ginAcc = Math.round((this.state.ginHits / Math.max(1, this.state.ginTrials)) * 100);
      const fptScore = Math.round((this.state.fptHits / Math.max(1, this.state.fptTrials)) * 100);
      const reaPct = this.state.ddtRightPct - this.state.ddtLeftPct;
      const passAll = this.state.ginGapMs <= 6 && fptScore >= 80 && this.state.ddtRightPct >= 85 && this.state.ddtLeftPct >= 80;
      return { ginAcc, fptScore, reaPct, passAll };
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#capdCanvas"), () => this._drawCanvas());
    }

    _render() {
      const patBtns = PATTERN_DEFS.map((p, i) => `<button type="button" class="btn" data-fpt-ans="${i}">${p.label}</button>`).join("");
      this.host.innerHTML = `
        <div class="sud-capd-grid">
          <div class="card">
            <h3>1. Merkezi İşitsel İşlemleme Bataryası</h3>
            <div class="field">
              <label>Alt Test Seçimi</label>
              <div class="seg-group" id="capdSubSeg">
                <button type="button" class="seg-btn active" data-sub="gin">GIN (Boşluk)</button>
                <button type="button" class="seg-btn" data-sub="fpt">FPT (Patern)</button>
                <button type="button" class="seg-btn" data-sub="ddt">DDT (Dikotik)</button>
              </div>
            </div>
            <div id="capdBoxGin">
              <div class="field"><label><span>GIN Sessiz Boşluk Süresi</span><span id="capdGinLbl">6 ms</span></label><input id="capdGinRng" type="range" min="2" max="20" step="1" value="6" /></div>
              <div class="btn-row">
                <button type="button" class="btn primary" id="capdGinPlayBtn">▶ GIN Gürültü Sun</button>
                <button type="button" class="btn" id="capdGinHitBtn">✓ Boşluk Duydum</button>
                <button type="button" class="btn" id="capdGinMissBtn">✕ Duyulmadı</button>
              </div>
            </div>
            <div id="capdBoxFpt" style="display:none;">
              <div class="btn-row"><button type="button" class="btn primary" id="capdFptPlayBtn">▶ 3-Ton Patern Çal</button></div>
              <div class="sud-capd-ans-grid" id="capdFptAns">${patBtns}</div>
            </div>
            <div id="capdBoxDdt" style="display:none;">
              <div class="field"><label><span>Sağ Kulak Skor (%)</span><span id="capdDdtRLbl">%92</span></label><input id="capdDdtRRng" type="range" min="40" max="100" step="2" value="92" /></div>
              <div class="field"><label><span>Sol Kulak Skor (%)</span><span id="capdDdtLLbl">%86</span></label><input id="capdDdtLRng" type="range" min="40" max="100" step="2" value="86" /></div>
              <div class="btn-row"><button type="button" class="btn primary" id="capdDdtPlayBtn">▶ Dikotik Stereo Sun</button></div>
            </div>
            <div class="btn-row" style="margin-top:8px;"><button type="button" class="btn danger" id="capdStopBtn">■ Durdur</button></div>
          </div>
          <div class="card">
            <h3>2. CAPD Klinik Profili &amp; Normatif Kıyaslama</h3>
            <div class="sud-capd-kpis">
              <div class="kpi-box"><div class="kpi-label">GIN Eşiği</div><div class="kpi-val" id="capdKpiGin">6 ms</div></div>
              <div class="kpi-box"><div class="kpi-label">FPT Patern</div><div class="kpi-val" id="capdKpiFpt">%80</div></div>
              <div class="kpi-box"><div class="kpi-label">DDT Sağ / Sol</div><div class="kpi-val" id="capdKpiDdt">92 / 86</div></div>
              <div class="kpi-box"><div class="kpi-label">Sağ Avantaj (REA)</div><div class="kpi-val" id="capdKpiRea">+%6</div></div>
            </div>
            <canvas id="capdCanvas" class="sud-capd-cv"></canvas>
            <div id="capdStatus" class="ai-note" style="margin-top:8px;">Yetişkin/çocuk CAPD taraması (GIN ≤6 ms, FPT ≥%80, DDT ≥%85) için aktif alt testi sunun.</div>
            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="capdSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="capdPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (s) => this.host.querySelector(s);
      q("#capdSubSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        this.state.subTest = b.dataset.sub;
        this._refreshUI(); this._drawCanvas();
      }));
      q("#capdGinRng")?.addEventListener("input", (e) => {
        this.state.ginGapMs = Number(e.target.value);
        if (q("#capdGinLbl")) q("#capdGinLbl").textContent = `${this.state.ginGapMs} ms`;
        this._refreshUI(); this._drawCanvas();
      });
      q("#capdGinPlayBtn")?.addEventListener("click", () => {
        this.playGinTrial();
        if (q("#capdStatus")) q("#capdStatus").textContent = `GIN gürültü demeti (${this.state.ginGapMs} ms boşluk) sunuldu.`;
      });
      q("#capdGinHitBtn")?.addEventListener("click", () => {
        this.state.ginTrials += 1; this.state.ginHits += 1; this._refreshUI(); this._drawCanvas();
      });
      q("#capdGinMissBtn")?.addEventListener("click", () => {
        this.state.ginTrials += 1; this._refreshUI(); this._drawCanvas();
      });
      q("#capdFptPlayBtn")?.addEventListener("click", () => {
        this.playFptTrial();
        if (q("#capdStatus")) q("#capdStatus").textContent = "3-ton frekans patern uyaranı çalındı; hastadan yanıt seçin.";
      });
      q("#capdFptAns")?.querySelectorAll("[data-fpt-ans]").forEach((b) => b.addEventListener("click", () => {
        const idx = Number(b.dataset.fptAns);
        this.state.fptTrials += 1;
        if (idx === this.state.fptTargetIdx) this.state.fptHits += 1;
        this._refreshUI(); this._drawCanvas();
        if (q("#capdStatus")) q("#capdStatus").textContent = idx === this.state.fptTargetIdx ? "✓ Doğru frekans paterni seçildi." : `✕ Beklenen: ${PATTERN_DEFS[this.state.fptTargetIdx].label}`;
      }));
      q("#capdDdtRRng")?.addEventListener("input", (e) => {
        this.state.ddtRightPct = Number(e.target.value);
        if (q("#capdDdtRLbl")) q("#capdDdtRLbl").textContent = `%${this.state.ddtRightPct}`;
        this._refreshUI(); this._drawCanvas();
      });
      q("#capdDdtLRng")?.addEventListener("input", (e) => {
        this.state.ddtLeftPct = Number(e.target.value);
        if (q("#capdDdtLLbl")) q("#capdDdtLLbl").textContent = `%${this.state.ddtLeftPct}`;
        this._refreshUI(); this._drawCanvas();
      });
      q("#capdDdtPlayBtn")?.addEventListener("click", () => this.playDdtStereoCue());
      q("#capdStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#capdPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch {} });
      q("#capdSaveBtn")?.addEventListener("click", async () => {
        const s = this._summary();
        let ok = false;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          const r = await this.k2.postClinicalTrial({
            task_type: "capd_battery",
            target_stimulus: `CAPD_GIN${this.state.ginGapMs}_FPT${s.fptScore}`,
            selected_stimulus: `DDT=${this.state.ddtRightPct}/${this.state.ddtLeftPct}|REA=${s.reaPct}`,
            is_correct: s.passAll ? 1 : 0,
            duration_ms: 1600,
            snr_db: s.fptScore,
            rt_ms: this.state.ginGapMs,
            hint_level: 1,
          });
          if (r) ok = true;
        }
        try { global.SudClinicalCommentary?.refreshLiveWidget?.(false); } catch {}
        if (q("#capdStatus")) q("#capdStatus").textContent = ok ? `✓ CAPD batarya sonucu kaydedildi.` : `ℹ CAPD özeti hazır (GIN ${this.state.ginGapMs} ms · FPT %${s.fptScore}).`;
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (s) => this.host.querySelector(s);
      q("#capdSubSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.sub === this.state.subTest));
      if (q("#capdBoxGin")) q("#capdBoxGin").style.display = this.state.subTest === "gin" ? "" : "none";
      if (q("#capdBoxFpt")) q("#capdBoxFpt").style.display = this.state.subTest === "fpt" ? "" : "none";
      if (q("#capdBoxDdt")) q("#capdBoxDdt").style.display = this.state.subTest === "ddt" ? "" : "none";
      const s = this._summary();
      if (q("#capdKpiGin")) q("#capdKpiGin").textContent = `${this.state.ginGapMs} ms`;
      if (q("#capdKpiFpt")) q("#capdKpiFpt").textContent = `%${s.fptScore}`;
      if (q("#capdKpiDdt")) q("#capdKpiDdt").textContent = `${this.state.ddtRightPct} / ${this.state.ddtLeftPct}`;
      if (q("#capdKpiRea")) q("#capdKpiRea").textContent = `${s.reaPct >= 0 ? "+" : ""}%${s.reaPct}`;
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#capdCanvas");
      if (!canvas) return;
      const prep = global.SudLcdCanvas ? global.SudLcdCanvas.prepare(canvas) : (() => {
        const rect = canvas.getBoundingClientRect();
        const w = rect.width || canvas.clientWidth || 380, h = rect.height || canvas.clientHeight || 220;
        const dpr = Math.min(3, global.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        const c = canvas.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
        return { ctx: c, w, h };
      })();
      if (!prep) return;
      const { ctx, w, h } = prep;
      const s = this._summary();
      const ginScore = Math.max(20, Math.min(100, Math.round(115 - this.state.ginGapMs * 5)));
      const bars = [
        { label: `GIN (${this.state.ginGapMs}ms)`, val: ginScore, norm: 85 },
        { label: "FPT Patern", val: s.fptScore, norm: 80 },
        { label: "DDT Sağ", val: this.state.ddtRightPct, norm: 85 },
        { label: "DDT Sol", val: this.state.ddtLeftPct, norm: 80 },
      ];
      const padL = 40, padR = 16, padT = 26, padB = 30;
      const bw = (w - padL - padR) / bars.length;
      const ph = h - padT - padB;
      ctx.strokeStyle = "rgba(34,197,94,0.45)"; ctx.setLineDash([4, 4]);
      const yNorm = padT + ph * 0.2;
      ctx.beginPath(); ctx.moveTo(padL, yNorm); ctx.lineTo(w - padR, yNorm); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#22c55e"; ctx.font = "10px system-ui, sans-serif"; ctx.fillText("Norm (%80)", 6, yNorm + 3);

      bars.forEach((b, i) => {
        const x = padL + i * bw + 14;
        const barW = Math.max(20, bw - 28);
        const barH = (b.val / 100) * ph;
        const y = padT + ph - barH;
        ctx.fillStyle = b.val >= b.norm ? "#38bdf8" : "#f59e0b";
        ctx.fillRect(x, y, barW, barH);
        ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText(`%${b.val}`, x + 4, y - 5);
        ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(b.label, x - 4, h - 10);
      });
    }
  }

  global.SudCapdPro = new SudCapdPro();
})(window);
