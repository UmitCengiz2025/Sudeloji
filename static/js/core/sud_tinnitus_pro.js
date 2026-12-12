(function (global) {
  "use strict";

  const STYLE_ID = "sud-tinnitus-pro-css";
  const QUICK_FREQS = [500, 1000, 2000, 4000, 6000, 8000, 10000, 12000];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      .sud-tin-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:12px; }
      .sud-tin-freq-row { display:flex; flex-wrap:wrap; gap:5px; margin:6px 0 8px; }
      .sud-tin-fbtn {
        padding:4px 8px; border-radius:7px; border:1px solid var(--border);
        background:rgba(148,163,184,0.08); color:var(--ink); font-size:11.5px; font-weight:600; cursor:pointer;
      }
      .sud-tin-fbtn.active { border-color:var(--accent); background:rgba(56,189,248,0.18); }
      .sud-tin-canvas {
        width:100%; height:190px; display:block; border-radius:9px;
        border:1px solid var(--border); background:rgba(10,16,26,0.75);
      }
      .sud-tin-note {
        width:100%; height:34px; padding:0 10px; border-radius:7px;
        border:1px solid var(--border); background:var(--panel); color:var(--ink); font-size:12.5px;
      }
    `;
    document.head.appendChild(st);
  }

  function classifyThi(score) {
    const s = Number(score);
    if (s <= 16) return "Derece 1 (Çok Hafif)";
    if (s <= 36) return "Derece 2 (Hafif)";
    if (s <= 56) return "Derece 3 (Orta)";
    if (s <= 76) return "Derece 4 (Şiddetli)";
    return "Derece 5 (Katastrofik)";
  }

  function notchBandwidthToQ(octaves) {
    // 1/2 oktav -> Q ≈ 2.871, 1 oktav -> Q ≈ 1.414 (tam filtre teorisi: Q = sqrt(2^N) / (2^N - 1))
    const bw = Math.max(0.25, Number(octaves || 1));
    const twoN = Math.pow(2, bw);
    return Math.sqrt(twoN) / (twoN - 1);
  }

  class SudTinnitusPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.analyser = null;
      this.specBins = null;
      this.rafId = 0;

      this.match = {
        running: false,
        freqHz: 4000,
        character: "pure_tone", // "pure_tone" | "nbn" | "hiss"
        ear: "R",               // "R" | "L" | "B"
        levelDb: 35,
        thiScore: 28,
        note: "",
        nodes: [],
        freqNode: null,
        gainNode: null,
      };

      this.notch = {
        running: false,
        baseType: "pink",  // "pink" | "white" | "brown"
        bwMode: "oct_1",   // "off" | "oct_half" | "oct_1"
        levelDb: 45,
        nodes: [],
        notchFilters: [],
        gainNode: null,
      };

      this._buffers = {};
    }

    _ensureCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AC();
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 4096;
        this.analyser.smoothingTimeConstant = 0.78;
        this.analyser.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    _getNoiseBuffer(kind) {
      const ctx = this._ensureCtx();
      if (this._buffers[kind] && this._buffers[kind].sampleRate === ctx.sampleRate) {
        return this._buffers[kind];
      }
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 5);
      const buf = ctx.createBuffer(1, len, sr);
      const out = buf.getChannelData(0);
      if (kind === "white") {
        for (let i = 0; i < len; i++) out[i] = (Math.random() * 2 - 1) * 0.55;
      } else if (kind === "brown") {
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.025 * w) / 1.025;
          out[i] = Math.max(-0.9, Math.min(0.9, last * 3.2));
        }
      } else {
        // Paul Kellet pembe gurultu filtresi
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        }
      }
      this._buffers[kind] = buf;
      return buf;
    }

    _dbToGain(db, freqHz, ear) {
      const cal = (global.SudCalibration && typeof global.SudCalibration.getOffsetDb === "function")
        ? Number(global.SudCalibration.getOffsetDb(freqHz || 1000, ear || "B") || 0)
        : 0;
      const adj = Math.max(0, Math.min(90, Number(db || 30) + cal));
      return Math.min(0.55, Math.max(0.001, 0.0018 * Math.pow(10, adj / 28)));
    }

    stopMatch() {
      this.match.running = false;
      this.match.nodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.match.nodes = [];
      this.match.freqNode = null;
      this.match.gainNode = null;
      this._checkSpecLoop();
      this._refreshUI();
    }

    startMatch() {
      this.stopMatch();
      const ctx = this._ensureCtx();
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      const targetG = this._dbToGain(this.match.levelDb, this.match.freqHz, this.match.ear);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetG, now + 0.04);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(this.match.ear === "L" ? -1 : (this.match.ear === "R" ? 1 : 0), now);

      if (this.match.character === "pure_tone") {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(this.match.freqHz, now);
        osc.connect(gain).connect(panner).connect(this.analyser);
        osc.start(now);
        this.match.freqNode = osc;
        this.match.nodes.push(osc, gain, panner);
      } else {
        const src = ctx.createBufferSource();
        src.buffer = this._getNoiseBuffer("white");
        src.loop = true;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(this.match.freqHz, now);
        bp.Q.setValueAtTime(this.match.character === "nbn" ? 6.0 : 2.0, now);
        const makeup = ctx.createGain();
        makeup.gain.value = this.match.character === "nbn" ? 2.4 : 1.5;
        src.connect(bp).connect(makeup).connect(gain).connect(panner).connect(this.analyser);
        src.start(now);
        this.match.freqNode = bp;
        this.match.nodes.push(src, bp, makeup, gain, panner);
      }
      this.match.gainNode = gain;
      this.match.running = true;
      this._checkSpecLoop();
      this._refreshUI();
    }

    stopNotch() {
      this.notch.running = false;
      this.notch.nodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.notch.nodes = [];
      this.notch.notchFilters = [];
      this.notch.gainNode = null;
      this._checkSpecLoop();
      this._refreshUI();
    }

    _updateNotchFiltersLive() {
      if (!this.ctx || !this.notch.notchFilters.length) return;
      const now = this.ctx.currentTime;
      const f0 = Math.max(250, Math.min(12000, Number(this.match.freqHz || 4000)));
      const qVal = this.notch.bwMode === "oct_half" ? notchBandwidthToQ(0.5) : notchBandwidthToQ(1.0);
      this.notch.notchFilters.forEach((nf) => {
        nf.type = this.notch.bwMode === "off" ? "allpass" : "notch";
        nf.frequency.setTargetAtTime(f0, now, 0.03);
        nf.Q.setTargetAtTime(qVal, now, 0.03);
      });
      if (this.notch.gainNode) {
        const g = this._dbToGain(this.notch.levelDb, f0, this.match.ear);
        this.notch.gainNode.gain.setTargetAtTime(g, now, 0.04);
      }
    }

    startNotch() {
      this.stopNotch();
      const ctx = this._ensureCtx();
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(this.notch.baseType);
      src.loop = true;

      // Kaskad 2x Biquad Notch (1/2 veya 1 oktavda belirgin, derin centik)
      const f0 = Math.max(250, Math.min(12000, Number(this.match.freqHz || 4000)));
      const qVal = this.notch.bwMode === "oct_half" ? notchBandwidthToQ(0.5) : notchBandwidthToQ(1.0);
      const nf1 = ctx.createBiquadFilter();
      const nf2 = ctx.createBiquadFilter();
      [nf1, nf2].forEach((nf) => {
        nf.type = this.notch.bwMode === "off" ? "allpass" : "notch";
        nf.frequency.setValueAtTime(f0, now);
        nf.Q.setValueAtTime(qVal, now);
      });

      const gain = ctx.createGain();
      const targetG = this._dbToGain(this.notch.levelDb, f0, this.match.ear);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetG, now + 0.08);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(this.match.ear === "L" ? -1 : (this.match.ear === "R" ? 1 : 0), now);

      src.connect(nf1).connect(nf2).connect(gain).connect(panner).connect(this.analyser);
      src.start(now);

      this.notch.notchFilters = [nf1, nf2];
      this.notch.gainNode = gain;
      this.notch.nodes.push(src, nf1, nf2, gain, panner);
      this.notch.running = true;
      this._checkSpecLoop();
      this._refreshUI();
    }

    stopAll() {
      this.stopMatch();
      this.stopNotch();
    }

    _updateLiveMatchParams() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (this.match.running && this.match.freqNode) {
        this.match.freqNode.frequency.setTargetAtTime(this.match.freqHz, now, 0.02);
      }
      if (this.match.running && this.match.gainNode) {
        this.match.gainNode.gain.setTargetAtTime(this._dbToGain(this.match.levelDb, this.match.freqHz, this.match.ear), now, 0.03);
      }
      this._updateNotchFiltersLive();
    }

    _checkSpecLoop() {
      const active = this.match.running || this.notch.running;
      if (!active) {
        if (this.rafId) { global.cancelAnimationFrame(this.rafId); this.rafId = 0; }
        this._drawSpectrumOnce(false);
        return;
      }
      if (this.rafId) return;
      const tick = () => {
        this.rafId = 0;
        if (!this.match.running && !this.notch.running) {
          this._drawSpectrumOnce(false);
          return;
        }
        this._drawSpectrumOnce(true);
        this.rafId = global.requestAnimationFrame(tick);
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    _drawSpectrumOnce(isLive) {
      const canvas = this.host?.querySelector("#tinSpecCanvas");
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

      const padL = 34, padR = 14, padT = 18, padB = 24;
      const pw = w - padL - padR, ph = h - padT - padB;
      const fMin = 200, fMax = 14000;
      const xOf = (f) => padL + ((Math.log2(Math.max(fMin, Math.min(fMax, f))) - Math.log2(fMin)) / (Math.log2(fMax) - Math.log2(fMin))) * pw;

      // Frekans izgarasi
      ctx.strokeStyle = "rgba(148,163,184,0.16)";
      ctx.font = "10px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#8aa0b8";
      [250, 500, 1000, 2000, 4000, 8000, 12000].forEach((f) => {
        const x = xOf(f);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.stroke();
        ctx.fillText(f >= 1000 ? `${f / 1000}k` : String(f), x - 8, h - 7);
      });

      // Aktif Notch centik bandini vurgula
      const f0 = this.match.freqHz;
      if (this.notch.bwMode !== "off") {
        const halfOct = this.notch.bwMode === "oct_half" ? 0.25 : 0.5;
        const x1 = xOf(f0 / Math.pow(2, halfOct));
        const x2 = xOf(f0 * Math.pow(2, halfOct));
        ctx.fillStyle = "rgba(244,63,94,0.18)";
        ctx.fillRect(x1, padT, Math.max(4, x2 - x1), ph);
      }

      // Hedef f0 dikey cizgisi
      const xf0 = xOf(f0);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(xf0, padT); ctx.lineTo(xf0, padT + ph); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fda4af";
      ctx.fillText(`f0=${f0} Hz`, Math.min(w - 78, Math.max(padL + 2, xf0 - 26)), 12);

      // Gercek FFT spektrum egrisi (yalnizca ses aktifken; tek Uint8Array tamponu)
      if (isLive && this.analyser && this.ctx) {
        if (!this.specBins || this.specBins.length !== this.analyser.frequencyBinCount) {
          this.specBins = new Uint8Array(this.analyser.frequencyBinCount);
        }
        this.analyser.getByteFrequencyData(this.specBins);
        const sr = this.ctx.sampleRate;
        const nyq = sr / 2;
        const binOf = (freq) => Math.max(1, Math.min(this.specBins.length - 1, Math.round((freq / nyq) * this.specBins.length)));

        ctx.strokeStyle = this.notch.running ? "#38bdf8" : "#34d399";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const freq = fMin * Math.pow(fMax / fMin, i / 140);
          const b = binOf(freq);
          const val = this.specBins[b] / 255;
          const x = padL + (i / 140) * pw;
          const y = padT + (1 - val) * ph;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Canli centik derinligi olcumu (komsu bant ortalamasi - f0 bin seviyesi)
        const depthEl = this.host?.querySelector("#tinKpiDepth");
        if (depthEl) {
          if (this.notch.running && this.notch.bwMode !== "off") {
            const bC = binOf(f0);
            const bLo = binOf(Math.max(250, f0 * 0.55));
            const bHi = binOf(Math.min(13000, f0 * 1.75));
            const centerVal = Math.max(1, this.specBins[bC]);
            const sideAvg = Math.max(1, (this.specBins[bLo] + this.specBins[bHi]) / 2);
            const dropDb = Math.max(0, Math.round((20 * Math.log10(sideAvg / centerVal)) * 10) / 10);
            depthEl.textContent = `−${dropDb} dB`;
          } else {
            depthEl.textContent = this.notch.running ? "0 dB (Bypass)" : "Eşleştirme";
          }
        }
      } else {
        ctx.fillStyle = "rgba(148,163,184,0.72)";
        ctx.font = "11.5px Segoe UI, sans-serif";
        ctx.fillText("Eşleştirme veya Notch sesi başlatıldığında canlı FFT spektrumu görünür.", padL + 8, padT + ph / 2, Math.max(120, w - padL - padR - 16));
      }
    }

    mount(hostEl, k2Instance) {
      if (!hostEl) return;
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Instance || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawSpectrumOnce(false);
      global.SudLcdCanvas?.observe(this.host?.querySelector("#tinSpecCanvas"), () => {
        if (!this.match.running && !this.notch.running) this._drawSpectrumOnce(false);
      });
    }

    _render() {
      const quickBtns = QUICK_FREQS.map((f) =>
        `<button type="button" class="sud-tin-fbtn${f === this.match.freqHz ? " active" : ""}" data-qfreq="${f}">${f >= 1000 ? (f / 1000) + " kHz" : f + " Hz"}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-tin-grid">
          <div class="card">
            <h3>1. Tinnitus Pitch (250–12000 Hz) &amp; Karakter Eşleştirme</h3>
            <div class="field">
              <label><span>Çınlama Frekansı (Pitch · 1/12 Oktav Hassas)</span><strong id="tinFreqLbl">4000 Hz</strong></label>
              <input id="tinFreqRange" type="range" min="250" max="12000" step="1" value="4000" />
              <div class="sud-tin-freq-row" id="tinQuickFreqs">${quickBtns}</div>
            </div>
            <div class="btn-row" style="margin-bottom:8px;flex-wrap:wrap;gap:5px;">
              <button type="button" class="btn" id="tinOctDownBtn" title="Oktav konfüzyon testi: yarı frekans">÷2</button>
              <button type="button" class="btn" id="tinSemiDownBtn" title="1/12 Oktav (yarım ton) düşür">−1/12 Okt</button>
              <button type="button" class="btn" id="tinSemiUpBtn" title="1/12 Oktav (yarım ton) yükselt">+1/12 Okt</button>
              <button type="button" class="btn" id="tinOctUpBtn" title="Oktav konfüzyon testi: iki kat frekans">×2</button>
              <button type="button" class="btn" id="tinOctVerifyBtn" title="Otomatik f/2 · f · 2f oktav karışıklığı doğrulama testi">🔁 f/2·f·2f Test</button>
              <div class="k2-seg" id="tinEarSeg" style="margin-left:auto;">
                <button type="button" data-val="R" class="active">Sağ</button>
                <button type="button" data-val="L">Sol</button>
                <button type="button" data-val="B">Binaural</button>
              </div>
            </div>

            <div class="field">
              <label>Çınlama Karakteri</label>
              <div class="k2-seg" id="tinCharSeg" style="width:100%;">
                <button type="button" data-val="pure_tone" class="active" style="flex:1;">Saf Ton (Çınlama)</button>
                <button type="button" data-val="nbn" style="flex:1;">Dar Bant (NBN)</button>
                <button type="button" data-val="hiss" style="flex:1;">Tıslama (Hiss)</button>
              </div>
            </div>

            <div class="field">
              <label><span>Ses Düzeyi Eşleştirme</span><strong id="tinLvlLbl">35 dB</strong></label>
              <input id="tinLvlRange" type="range" min="5" max="85" step="5" value="35" />
            </div>

            <div class="btn-row" style="margin-bottom:10px;">
              <button type="button" class="btn primary" id="tinMatchToggleBtn" style="flex:1;">▶ Eşleştirme Sesini Başlat</button>
              <button type="button" class="btn danger" id="tinStopAllBtn">■ Tümünü Durdur</button>
            </div>

            <div class="field">
              <label><span>THI Skoru (0–100)</span><strong id="tinThiLbl">28 · Derece 2 (Hafif)</strong></label>
              <input id="tinThiRange" type="range" min="0" max="100" step="2" value="28" />
            </div>
            <div class="field">
              <label>Klinik Tinnitus &amp; THI Notu</label>
              <input id="tinNoteInp" class="sud-tin-note" type="text" maxlength="160" placeholder="Örn: Bilateral yüksek frekanslı çınlama, gece artıyor..." />
            </div>
            <div class="btn-row">
              <button type="button" class="btn ok" id="tinSaveMatchBtn" style="flex:1;">Eşleştirme &amp; THI Kaydet (DB)</button>
            </div>
            <div id="tinSaveStatus" class="ai-note" style="margin-top:8px;">Eşleştirilen frekans, karakter ve THI notu oturum veritabanına kaydedilir.</div>
          </div>

          <div class="card">
            <h3>2. Notch (Çentik) Maskeleme &amp; Canlı FFT Spektrum</h3>
            <div class="kpi-grid" style="margin-bottom:8px;">
              <div class="kpi-box"><div class="kpi-label">Hedef f0</div><div class="kpi-val" id="tinKpiFreq">4000 Hz</div></div>
              <div class="kpi-box"><div class="kpi-label">Çentik Bandı</div><div class="kpi-val" id="tinKpiBw" style="font-size:13px;">1 Oktav</div></div>
              <div class="kpi-box"><div class="kpi-label">Çentik Derinliği</div><div class="kpi-val" id="tinKpiDepth">—</div></div>
            </div>

            <canvas id="tinSpecCanvas" class="sud-tin-canvas"></canvas>

            <div class="field" style="margin-top:8px;">
              <label>Notch (Çentik) Filtre Genişliği (2× Kaskad Biquad Notch)</label>
              <div class="k2-seg" id="tinBwSeg" style="width:100%;">
                <button type="button" data-val="off" style="flex:1;">Kapalı (Bypass)</button>
                <button type="button" data-val="oct_half" style="flex:1;">1/2 Oktav Çentik</button>
                <button type="button" data-val="oct_1" class="active" style="flex:1;">1 Oktav Çentik</button>
              </div>
            </div>

            <div class="field">
              <label>Rahatlama Taban Sesi</label>
              <div class="k2-seg" id="tinBaseSeg" style="width:100%;">
                <button type="button" data-val="pink" class="active" style="flex:1;">Pembe Gürültü</button>
                <button type="button" data-val="white" style="flex:1;">Beyaz Gürültü</button>
                <button type="button" data-val="brown" style="flex:1;">Yumuşak Okyanus</button>
              </div>
            </div>

            <div class="field">
              <label><span>Notch Rahatlama Seviyesi</span><strong id="tinNotchLvlLbl">45 dB</strong></label>
              <input id="tinNotchLvlRange" type="range" min="10" max="80" step="5" value="45" />
            </div>

            <div class="btn-row">
              <button type="button" class="btn primary" id="tinNotchToggleBtn" style="flex:1;">▶ Notch Rahatlama Sesini Başlat</button>
              <button type="button" class="btn" id="tinSaveNotchBtn">Notch Seansını Kaydet</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);

      const setFreq = (f) => {
        this.match.freqHz = Math.max(250, Math.min(12000, Math.round(Number(f))));
        this._updateLiveMatchParams();
        this._refreshUI();
        if (!this.match.running && !this.notch.running) this._drawSpectrumOnce(false);
      };

      const SEMI_RATIO = Math.pow(2, 1 / 12);
      q("#tinFreqRange")?.addEventListener("input", (e) => setFreq(e.target.value));
      q("#tinQuickFreqs")?.querySelectorAll("[data-qfreq]").forEach((b) => {
        b.addEventListener("click", () => setFreq(Number(b.dataset.qfreq)));
      });
      q("#tinOctDownBtn")?.addEventListener("click", () => setFreq(this.match.freqHz / 2));
      q("#tinOctUpBtn")?.addEventListener("click", () => setFreq(this.match.freqHz * 2));
      q("#tinSemiDownBtn")?.addEventListener("click", () => setFreq(this.match.freqHz / SEMI_RATIO));
      q("#tinSemiUpBtn")?.addEventListener("click", () => setFreq(this.match.freqHz * SEMI_RATIO));

      // Otomatik 3-adimli f/2 -> f -> 2f Oktav Karisikligi Dogrulama Testi
      q("#tinOctVerifyBtn")?.addEventListener("click", () => {
        const baseF = this.match.freqHz;
        const steps = [
          { lbl: "Alt Oktav (f/2)", hz: Math.max(250, Math.round(baseF / 2)) },
          { lbl: "Hedef Pitch (f)", hz: baseF },
          { lbl: "Üst Oktav (2f)", hz: Math.min(12000, Math.round(baseF * 2)) },
        ];
        const statusEl = q("#tinSaveStatus");
        const wasRunning = this.match.running;
        if (!wasRunning) this.startMatch();
        steps.forEach((st, idx) => {
          global.setTimeout(() => {
            setFreq(st.hz);
            if (statusEl) statusEl.textContent = `🔁 Oktav Doğrulama (${idx + 1}/3): ${st.lbl} = ${st.hz} Hz — Hangisi çınlamanıza en yakın?`;
          }, idx * 900);
        });
        global.setTimeout(() => {
          setFreq(baseF);
          if (!wasRunning) this.stopMatch();
          if (statusEl) statusEl.textContent = `✓ Oktav doğrulama tamamlandı (f/2=${steps[0].hz} · f=${baseF} · 2f=${steps[2].hz} Hz). Gerekirse ±1/12 Okt ile ince ayar yapın.`;
        }, steps.length * 900 + 120);
      });

      q("#tinEarSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.match.ear = b.dataset.val;
          q("#tinEarSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          if (this.match.running) this.startMatch();
          if (this.notch.running) this.startNotch();
        });
      });

      q("#tinCharSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.match.character = b.dataset.val;
          q("#tinCharSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          if (this.match.running) this.startMatch();
        });
      });

      q("#tinLvlRange")?.addEventListener("input", (e) => {
        this.match.levelDb = Number(e.target.value);
        this._updateLiveMatchParams();
        this._refreshUI();
      });

      q("#tinThiRange")?.addEventListener("input", (e) => {
        this.match.thiScore = Number(e.target.value);
        this._refreshUI();
      });
      q("#tinNoteInp")?.addEventListener("input", (e) => { this.match.note = e.target.value; });

      q("#tinMatchToggleBtn")?.addEventListener("click", () => {
        if (this.match.running) this.stopMatch();
        else this.startMatch();
      });
      q("#tinStopAllBtn")?.addEventListener("click", () => this.stopAll());

      q("#tinBwSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.notch.bwMode = b.dataset.val;
          q("#tinBwSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          this._updateNotchFiltersLive();
          this._refreshUI();
          if (!this.match.running && !this.notch.running) this._drawSpectrumOnce(false);
        });
      });
      q("#tinBaseSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.notch.baseType = b.dataset.val;
          q("#tinBaseSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          if (this.notch.running) this.startNotch();
        });
      });
      q("#tinNotchLvlRange")?.addEventListener("input", (e) => {
        this.notch.levelDb = Number(e.target.value);
        this._updateNotchFiltersLive();
        this._refreshUI();
      });
      q("#tinNotchToggleBtn")?.addEventListener("click", () => {
        if (this.notch.running) this.stopNotch();
        else this.startNotch();
      });

      const postTrial = async (payload) => {
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          return await this.k2.postClinicalTrial(payload);
        }
        return null;
      };

      q("#tinSaveMatchBtn")?.addEventListener("click", async () => {
        const cleanNote = (this.match.note || "").trim().slice(0, 120);
        const saved = await postTrial({
          task_type: "tinnitus_match",
          target_stimulus: `tinnitus_${this.match.ear}_${this.match.character}_${this.match.freqHz}Hz`,
          selected_stimulus: `THI_${this.match.thiScore}${cleanNote ? "|" + cleanNote : ""}`,
          is_correct: 1,
          duration_ms: this.match.freqHz,
          snr_db: this.match.levelDb,
          rt_ms: this.match.thiScore,
          hint_level: 1,
        });
        const st = q("#tinSaveStatus");
        if (st) {
          st.textContent = saved
            ? `✓ Tinnitus (${this.match.ear}, ${this.match.freqHz} Hz, ${this.match.levelDb} dB, THI ${this.match.thiScore}) SQLite'a kaydedildi.`
            : `ℹ Eşleştirme hazır (${this.match.freqHz} Hz · THI ${this.match.thiScore}) — kalıcı DB kaydı için aktif oturum başlatın.`;
        }
      });

      q("#tinSaveNotchBtn")?.addEventListener("click", async () => {
        const saved = await postTrial({
          task_type: "tinnitus_notch",
          target_stimulus: `notch_${this.notch.baseType}_${this.notch.bwMode}_${this.match.freqHz}Hz`,
          selected_stimulus: `${this.notch.levelDb}dB`,
          is_correct: 1,
          duration_ms: this.match.freqHz,
          snr_db: this.notch.levelDb,
          hint_level: 1,
        });
        const st = q("#tinSaveStatus");
        if (st) {
          st.textContent = saved
            ? `✓ Notch (${this.match.freqHz} Hz · ${this.notch.bwMode} · ${this.notch.baseType}) seansı kaydedildi.`
            : `ℹ Notch profili hazır (${this.match.freqHz} Hz · ${this.notch.bwMode}) — DB için aktif oturum başlatın.`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      if (q("#tinFreqLbl")) q("#tinFreqLbl").textContent = `${this.match.freqHz} Hz`;
      if (q("#tinFreqRange")) q("#tinFreqRange").value = String(this.match.freqHz);
      if (q("#tinKpiFreq")) q("#tinKpiFreq").textContent = `${this.match.freqHz} Hz`;
      if (q("#tinLvlLbl")) q("#tinLvlLbl").textContent = `${this.match.levelDb} dB`;
      if (q("#tinNotchLvlLbl")) q("#tinNotchLvlLbl").textContent = `${this.notch.levelDb} dB`;
      if (q("#tinThiLbl")) q("#tinThiLbl").textContent = `${this.match.thiScore} · ${classifyThi(this.match.thiScore)}`;
      if (q("#tinKpiBw")) {
        q("#tinKpiBw").textContent = this.notch.bwMode === "off" ? "Kapalı (Bypass)"
          : (this.notch.bwMode === "oct_half" ? "1/2 Oktav" : "1 Oktav");
      }
      if (q("#tinMatchToggleBtn")) {
        q("#tinMatchToggleBtn").textContent = this.match.running ? "■ Eşleştirme Sesini Durdur" : "▶ Eşleştirme Sesini Başlat";
        q("#tinMatchToggleBtn").classList.toggle("danger", this.match.running);
        q("#tinMatchToggleBtn").classList.toggle("primary", !this.match.running);
      }
      if (q("#tinNotchToggleBtn")) {
        q("#tinNotchToggleBtn").textContent = this.notch.running ? "■ Notch Sesini Durdur" : "▶ Notch Rahatlama Sesini Başlat";
        q("#tinNotchToggleBtn").classList.toggle("danger", this.notch.running);
        q("#tinNotchToggleBtn").classList.toggle("primary", !this.notch.running);
      }
      q("#tinQuickFreqs")?.querySelectorAll("[data-qfreq]").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.qfreq) === this.match.freqHz);
      });
    }
  }

  global.SudTinnitusPro = new SudTinnitusPro();
  global.SudTinnitusNotchQ = notchBandwidthToQ;
})(window);
