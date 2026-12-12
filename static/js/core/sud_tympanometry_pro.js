(function (global) {
  "use strict";

  const STYLE_ID = "sud-tymp-pro-css";
  const REFLEX_FREQS = [500, 1000, 2000, 4000];

  const JERGER_PRESETS = {
    A: {
      id: "A",
      btnLabel: "Tip A · Normal",
      ecv: 1.10,
      peakMl: 0.85,
      tpp: -10,
      tw: 80,
      reflexIpsi: { 500: 85, 1000: 85, 2000: 85, 4000: 90 },
      reflexContra: { 500: 90, 1000: 90, 2000: 90, 4000: 95 },
      note: "Normal orta kulak basıncı (-100..+50 daPa) ve normal statik kompliyans (0.30–1.60 ml). İpsi/kontra akustik refleksler fizyolojik sınırlarda alınır.",
    },
    As: {
      id: "As",
      btnLabel: "Tip As · Otoskleroz",
      ecv: 1.10,
      peakMl: 0.18,
      tpp: -5,
      tw: 115,
      reflexIpsi: { 500: null, 1000: null, 2000: null, 4000: null },
      reflexContra: { 500: null, 1000: null, 2000: null, 4000: null },
      note: "Düşük statik kompliyans (<0.30 ml), normal tepe basıncı: stapes tabanı fiksasyonu (otoskleroz) veya timpanoskleroz ile uyumludur. İpsilateral/kontralateral refleksler genellikle alınamaz (NR).",
    },
    Ad: {
      id: "Ad",
      btnLabel: "Tip Ad · Kopukluk",
      ecv: 1.20,
      peakMl: 2.10,
      tpp: 5,
      tw: 55,
      reflexIpsi: { 500: null, 1000: null, 2000: null, 4000: null },
      reflexContra: { 500: null, 1000: null, 2000: null, 4000: null },
      note: "Hipermobil zar veya kemikçik zincir devamsızlığı (Ytm >1.60 ml). İletim zinciri kopukluğunda akustik refleksler alınmaz (NR).",
    },
    B_eff: {
      id: "B_eff",
      btnLabel: "Tip B · Efüzyon",
      ecv: 0.95,
      peakMl: 0.05,
      tpp: -180,
      tw: 240,
      reflexIpsi: { 500: null, 1000: null, 2000: null, 4000: null },
      reflexContra: { 500: null, 1000: null, 2000: null, 4000: null },
      note: "Düz timpanogram (Ytm <0.12 ml) ve normal dış kulak yolu hacmi (0.95 ml): Efüzyonlu Otitis Media (EOM) ile uyumlu sıvı birikimi. Akustik refleks alınmaz.",
    },
    B_perf: {
      id: "B_perf",
      btnLabel: "Tip B · Perforasyon/Tüp",
      ecv: 3.20,
      peakMl: 0.02,
      tpp: 0,
      tw: 300,
      reflexIpsi: { 500: null, 1000: null, 2000: null, 4000: null },
      reflexContra: { 500: null, 1000: null, 2000: null, 4000: null },
      note: "Düz timpanogram ile birlikte yüksek ECV (≥2.0 ml): Timpanik membran perforasyonu veya açık ventilasyon tüpü (VT). Basınç tutulamaz, refleks ölçülemez.",
    },
    C: {
      id: "C",
      btnLabel: "Tip C · Östaki",
      ecv: 1.05,
      peakMl: 0.72,
      tpp: -215,
      tw: 95,
      reflexIpsi: { 500: 95, 1000: 95, 2000: 100, 4000: null },
      reflexContra: { 500: 100, 1000: 100, 2000: null, 4000: null },
      note: "Negatif orta kulak basıncı (TPP < -100 daPa): Östaki tüpü disfonksiyonu veya erken/rezolüsyon fazında otitis media. Refleks eşikleri yükselebilir.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2TympPanelHost, #k2TympPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-tymp-grid {
        display: grid;
        grid-template-columns: minmax(320px, 415px) 1fr;
        gap: 12px;
        align-items: start;
      }
      @media (max-width: 920px) {
        .sud-tymp-grid { grid-template-columns: 1fr; }
      }
      .sud-tymp-presets {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
        margin: 6px 0 8px;
      }
      .sud-tymp-pbtn {
        padding: 6px 8px;
        border-radius: 7px;
        border: 1px solid var(--border);
        background: rgba(148,163,184,0.08);
        color: var(--ink);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        text-align: left;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sud-tymp-pbtn.active {
        border-color: var(--accent);
        background: rgba(56,189,248,0.18);
      }
      .sud-tymp-kpis {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 8px;
      }
      @media (max-width: 560px) {
        .sud-tymp-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .sud-tymp-canvas {
        width: 100%;
        height: 245px;
        display: block;
        border-radius: 9px;
        border: 1px solid var(--border);
        background: rgba(8,14,24,0.88);
      }
      .sud-tymp-deflect-wrap {
        margin-top: 8px;
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: rgba(148,163,184,0.06);
      }
      .sud-tymp-deflect-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11.5px;
        margin-bottom: 5px;
        gap: 8px;
      }
      .sud-tymp-deflect-track {
        height: 8px;
        border-radius: 999px;
        background: rgba(148,163,184,0.16);
        overflow: hidden;
      }
      .sud-tymp-deflect-bar {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #38bdf8, #22c55e);
        transition: width 0.14s ease-out;
      }
      .sud-tymp-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
        margin-top: 8px;
      }
      .sud-tymp-table th, .sud-tymp-table td {
        border: 1px solid var(--border);
        padding: 5px 6px;
        text-align: center;
      }
      .sud-tymp-table th {
        background: rgba(148,163,184,0.08);
        font-size: 11px;
        color: var(--muted, #94a3b8);
      }
      .sud-tymp-badge-ok { color: #22c55e; font-weight: 700; }
      .sud-tymp-badge-warn { color: #f59e0b; font-weight: 700; }
      .sud-tymp-badge-crit { color: #ef4444; font-weight: 700; }
    `;
    document.head.appendChild(st);
  }

  function classifyTympanogram(st) {
    const peak = Number(st.peakMl || 0);
    const ecv = Number(st.ecv || 0);
    const tpp = Number(st.tpp || 0);
    const probe = Number(st.probeHz || 226);
    const probeNote = probe === 1000
      ? " [1000 Hz Pediatrik/Yenidoğan prob modu (<6 ay kıkırdak duvar artefaktını azaltır).]"
      : "";

    if (peak < 0.12) {
      if (ecv >= 2.0) {
        return {
          code: "Tip B",
          badgeClass: "sud-tymp-badge-crit",
          title: "Tip B (Perforasyon / Tüp)",
          summary: `Düz eğri (Ytm ${peak.toFixed(2)} ml) + yüksek ECV (${ecv.toFixed(2)} ml ≥ 2.0): Timpanik membran perforasyonu veya açık ventilasyon tüpü bulgusu.${probeNote}`,
        };
      }
      return {
        code: "Tip B",
        badgeClass: "sud-tymp-badge-crit",
        title: "Tip B (Efüzyon / Düz Eğri)",
        summary: `Düz eğri (Ytm ${peak.toFixed(2)} ml) + normal ECV (${ecv.toFixed(2)} ml): Orta kulak efüzyonu (EOM) veya yoğun adeziv patoloji ile uyumlu.${probeNote}`,
      };
    }
    if (tpp < -100) {
      return {
        code: "Tip C",
        badgeClass: "sud-tymp-badge-warn",
        title: "Tip C (Negatif Basınç · Östaki)",
        summary: `Belirgin negatif tepe basıncı (${tpp} daPa < -100 daPa, Ytm ${peak.toFixed(2)} ml): Östaki tüpü disfonksiyonu.${probeNote}`,
      };
    }
    if (peak < 0.30) {
      return {
        code: "Tip As",
        badgeClass: "sud-tymp-badge-warn",
        title: "Tip As (Düşük Kompliyans · Fiksasyon)",
        summary: `Sığ tepe (Ytm ${peak.toFixed(2)} ml < 0.30 ml) + normal basınç (${tpp} daPa): Kemikçik fiksasyonu / otoskleroz şüphesi.${probeNote}`,
      };
    }
    if (peak > 1.60) {
      return {
        code: "Tip Ad",
        badgeClass: "sud-tymp-badge-warn",
        title: "Tip Ad (Hipermobil · Flaksid / Kopukluk)",
        summary: `Çok yüksek tepe (Ytm ${peak.toFixed(2)} ml > 1.60 ml) + normal basınç (${tpp} daPa): Kemikçik zincir devamsızlığı veya atrofik/flaksid zar.${probeNote}`,
      };
    }
    return {
      code: "Tip A",
      badgeClass: "sud-tymp-badge-ok",
      title: "Tip A (Normal Orta Kulak)",
      summary: `Normal statik kompliyans (${peak.toFixed(2)} ml) ve normal orta kulak basıncı (${tpp} daPa). ECV=${ecv.toFixed(2)} ml ile orta kulak havalanması fizyolojik.${probeNote}`,
    };
  }

  class SudTympanometryPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.sweepRaf = 0;
      this.sweepTimer = 0;
      this.reflexTimer = 0;

      this.state = {
        ear: "R",
        probeHz: 226,
        presetId: "A",
        ecv: 1.10,
        peakMl: 0.85,
        tpp: -10,
        tw: 80,
        sweeping: false,
        sweepProgress: 1, // 0..1 (+200 -> -400 daPa)
        sweepPressure: 200,
        reflexMode: "ipsi",
        reflexFreq: 1000,
        reflexLevel: 85,
        reflexActive: false,
        deflectionMl: 0.0,
        measuredIpsi: { 500: null, 1000: null, 2000: null, 4000: null },
        measuredContra: { 500: null, 1000: null, 2000: null, 4000: null },
        testedIpsi: {},
        testedContra: {},
      };
      this._loadPresetData("A", false);
    }

    _loadPresetData(presetId, resetTested = true) {
      const p = JERGER_PRESETS[presetId] || JERGER_PRESETS.A;
      this.state.presetId = p.id;
      this.state.ecv = p.ecv;
      this.state.peakMl = p.peakMl;
      this.state.tpp = p.tpp;
      this.state.tw = p.tw;
      if (resetTested) {
        this.state.measuredIpsi = { 500: null, 1000: null, 2000: null, 4000: null };
        this.state.measuredContra = { 500: null, 1000: null, 2000: null, 4000: null };
        this.state.testedIpsi = {};
        this.state.testedContra = {};
        this.state.deflectionMl = 0;
      }
    }

    _ensureCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    _stopAudioNodes() {
      this.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
        try { n.disconnect(); } catch (_) {}
      });
      this.activeNodes = [];
    }

    stopAll() {
      if (this.sweepRaf) { global.cancelAnimationFrame(this.sweepRaf); this.sweepRaf = 0; }
      if (this.sweepTimer) { global.clearTimeout(this.sweepTimer); this.sweepTimer = 0; }
      if (this.reflexTimer) { global.clearTimeout(this.reflexTimer); this.reflexTimer = 0; }
      this.state.sweeping = false;
      this.state.reflexActive = false;
      this._stopAudioNodes();
      if (this.host) {
        this._refreshUI();
        this._drawTympCanvas();
      }
    }

    _playTone(freqHz, durationSec, gainLevel, panEar) {
      try {
        const ctx = this._ensureCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(Number(freqHz || 226), now);

        const calDb = (global.SudCalibration && typeof global.SudCalibration.getOffsetDb === "function")
          ? Number(global.SudCalibration.getOffsetDb(freqHz || 1000, panEar || "R") || 0)
          : 0;
        const amp = Math.max(0.015, Math.min(0.45, gainLevel * Math.pow(10, calDb / 40)));
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(amp, now + 0.03);
        gain.gain.setValueAtTime(amp, Math.max(now + 0.05, now + durationSec - 0.06));
        gain.gain.linearRampToValueAtTime(0.0001, now + durationSec);

        let dest = ctx.destination;
        if (typeof ctx.createStereoPanner === "function") {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(panEar === "L" ? -0.9 : 0.9, now);
          pan.connect(ctx.destination);
          dest = pan;
          this.activeNodes.push(pan);
        }
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + durationSec + 0.02);
        this.activeNodes.push(osc, gain);
      } catch (_) {}
    }

    _complianceAtPressure(pDaPa) {
      const peak = Number(this.state.peakMl || 0);
      const tpp = Number(this.state.tpp || 0);
      const tw = Math.max(40, Number(this.state.tw || 80));
      if (peak < 0.08) {
        return Math.max(0.01, peak * (0.65 + 0.35 * Math.exp(-Math.pow((pDaPa - tpp) / 220, 2))));
      }
      // Asimetrik Lorentzian benzeri klinik timpanogram zarfi
      const halfW = tw * 0.52;
      const dist = pDaPa - tpp;
      const lorentz = 1 / (1 + Math.pow(dist / halfW, 2));
      const base = 0.02 + peak * lorentz;
      return Math.max(0.0, Math.min(2.5, base));
    }

    _effectiveReflexThreshold(mode, freqHz) {
      // Manuel olarak duz egrili (Ytm < 0.15) veya perforasyonlu (ECV >= 2.0) ise refleks olculemez
      if (this.state.peakMl < 0.15 || this.state.ecv >= 2.0) return null;
      const p = JERGER_PRESETS[this.state.presetId] || JERGER_PRESETS.A;
      const tbl = mode === "contra" ? p.reflexContra : p.reflexIpsi;
      return tbl ? tbl[freqHz] : null;
    }

    startPressureSweep() {
      this.stopAll();
      this.state.sweeping = true;
      this.state.sweepProgress = 0;
      this.state.sweepPressure = 200;
      this._playTone(this.state.probeHz, 2.05, 0.075, this.state.ear);

      const startTime = performance.now();
      const durationMs = 2000;
      const stepFrame = (ts) => {
        if (!this.state.sweeping) return;
        const prog = Math.min(1, (ts - startTime) / durationMs);
        this.state.sweepProgress = prog;
        this.state.sweepPressure = Math.round(200 - prog * 600);
        this._drawTympCanvas();
        const stEl = this.host?.querySelector("#tympSweepStatus");
        if (stEl) {
          stEl.textContent = `Tarama sürüyor: ${this.state.sweepPressure} daPa · Prob: ${this.state.probeHz} Hz (${this.state.ear === "R" ? "Sağ" : "Sol"})`;
        }
        if (prog < 1) {
          this.sweepRaf = global.requestAnimationFrame(stepFrame);
        } else {
          this.state.sweeping = false;
          this.sweepRaf = 0;
          this._refreshUI();
          this._drawTympCanvas();
          if (stEl) {
            const cls = classifyTympanogram(this.state);
            stEl.textContent = `✓ Tarama tamamlandı (+200 → -400 daPa): ${cls.title} · TPP ${this.state.tpp} daPa · Ytm ${this.state.peakMl.toFixed(2)} ml.`;
          }
        }
      };
      this._refreshUI();
      this.sweepRaf = global.requestAnimationFrame(stepFrame);
    }

    triggerAcousticReflex() {
      if (this.reflexTimer) { global.clearTimeout(this.reflexTimer); this.reflexTimer = 0; }
      const mode = this.state.reflexMode;
      const freq = Number(this.state.reflexFreq);
      const lvl = Number(this.state.reflexLevel);
      const stimEar = mode === "ipsi" ? this.state.ear : (this.state.ear === "R" ? "L" : "R");

      const relGain = Math.max(0.05, Math.min(0.42, ((lvl - 60) / 55) * 0.36));
      this._playTone(freq, 0.95, relGain, stimEar);

      const trueThr = this._effectiveReflexThreshold(mode, freq);
      const present = trueThr !== null && lvl >= trueThr;
      const deltaMl = present ? Number((0.03 + Math.min(0.09, (lvl - trueThr + 5) * 0.004)).toFixed(3)) : 0.0;

      this.state.reflexActive = true;
      this.state.deflectionMl = deltaMl;

      if (mode === "ipsi") {
        this.state.testedIpsi[freq] = true;
        if (present) {
          const prev = this.state.measuredIpsi[freq];
          this.state.measuredIpsi[freq] = (prev === null || lvl < prev) ? lvl : prev;
        } else if (this.state.measuredIpsi[freq] === undefined) {
          this.state.measuredIpsi[freq] = null;
        }
      } else {
        this.state.testedContra[freq] = true;
        if (present) {
          const prev = this.state.measuredContra[freq];
          this.state.measuredContra[freq] = (prev === null || lvl < prev) ? lvl : prev;
        } else if (this.state.measuredContra[freq] === undefined) {
          this.state.measuredContra[freq] = null;
        }
      }

      this._refreshUI();
      const statusEl = this.host?.querySelector("#tympSweepStatus");
      if (statusEl) {
        statusEl.textContent = present
          ? `🔊 ${mode === "ipsi" ? "İpsilateral" : "Kontralateral"} ${freq} Hz @ ${lvl} dB HL → Refleks VAR (Δ = -${deltaMl.toFixed(3)} ml)`
          : `🔊 ${mode === "ipsi" ? "İpsilateral" : "Kontralateral"} ${freq} Hz @ ${lvl} dB HL → Refleks YOK (NR / Δ < 0.02 ml)`;
      }

      this.reflexTimer = global.setTimeout(() => {
        this.state.reflexActive = false;
        this.state.deflectionMl = 0.0;
        this._refreshUI();
      }, 1050);
    }

    mount(hostEl, k2Instance) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Instance || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawTympCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#tympCanvas"), () => this._drawTympCanvas());
    }

    _render() {
      const presetBtns = Object.values(JERGER_PRESETS).map((p) =>
        `<button type="button" class="sud-tymp-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");

      const reflexFreqBtns = REFLEX_FREQS.map((f) =>
        `<button type="button" data-val="${f}" class="${f === this.state.reflexFreq ? "active" : ""}" style="flex:1;">${f >= 1000 ? (f / 1000) + "k" : f}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-tymp-grid">
          <div class="card">
            <h3>1. Prob, Basınç Taraması &amp; Akustik Refleks</h3>

            <div class="btn-row" style="gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <div class="k2-seg" id="tympEarSeg" style="flex:1 1 140px;">
                <button type="button" id="tympEarR" class="sud-tymp-ear-btn active" data-val="R" style="flex:1;">Sağ (R)</button>
                <button type="button" id="tympEarL" class="sud-tymp-ear-btn" data-val="L" style="flex:1;">Sol (L)</button>
              </div>
              <div class="k2-seg" id="tympProbeSeg" style="flex:1 1 180px;">
                <button type="button" data-val="226" class="active" style="flex:1;">226 Hz Yetişkin</button>
                <button type="button" data-val="1000" style="flex:1;">1000 Hz Bebek</button>
              </div>
            </div>

            <div class="field">
              <label>Klinik Jerger Vaka Şablonları (AT235 Sim.)</label>
              <div class="sud-tymp-presets" id="tympPresetBtns">${presetBtns}</div>
            </div>

            <div class="field">
              <label><span>Dış Kulak Yolu Hacmi (ECV)</span><strong id="tympEcvLbl">1.10 ml</strong></label>
              <input id="tympEcvRange" type="range" min="0.2" max="4.5" step="0.05" value="1.10" />
            </div>

            <div class="field">
              <label><span>Tepe Statik Kompliyansı (Ytm)</span><strong id="tympPeakLbl">0.85 ml</strong></label>
              <input id="tympPeakRange" type="range" min="0.00" max="2.45" step="0.01" value="0.85" />
            </div>

            <div class="field">
              <label><span>Tepe Basıncı (TPP)</span><strong id="tympTppLbl">-10 daPa</strong></label>
              <input id="tympTppRange" type="range" min="-350" max="100" step="5" value="-10" />
            </div>

            <div class="btn-row" style="margin-bottom:10px;">
              <button type="button" class="btn primary" id="tympSweepBtn" style="flex:1;">▶ Basınç Taramasını Başlat</button>
              <button type="button" class="btn danger" id="tympStopBtn">■ Durdur</button>
            </div>

            <hr style="border:none;border-top:1px solid var(--border);margin:8px 0;" />

            <div class="field">
              <label>Akustik Refleks Modu &amp; Frekans (500–4000 Hz)</label>
              <div class="btn-row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                <div class="k2-seg" id="tympReflexModeSeg" style="flex:1 1 175px;">
                  <button type="button" data-val="ipsi" class="active" style="flex:1;">İpsilateral</button>
                  <button type="button" data-val="contra" style="flex:1;">Kontralateral</button>
                </div>
                <div class="k2-seg" id="tympReflexFreqSeg" style="flex:1 1 140px;">${reflexFreqBtns}</div>
              </div>
            </div>

            <div class="field">
              <label><span>Refleks Uyaran Şiddeti</span><strong id="tympReflexLvlLbl">85 dB HL</strong></label>
              <input id="tympReflexLvlRange" type="range" min="70" max="110" step="5" value="85" />
            </div>

            <div class="btn-row">
              <button type="button" class="btn ok" id="tympReflexPlayBtn" style="flex:1;">🔊 Refleks Uyaranı Ver (1 sn)</button>
            </div>
          </div>

          <div class="card">
            <h3>2. Canlı Timpanogram (+200 → −400 daPa) &amp; Refleks Matrisi <span id="tympJergerBadge" class="sud-tymp-badge-ok" style="font-size:11.5px;margin-left:6px;padding:2px 8px;border:1px solid var(--border);border-radius:999px;">Jerger Tip A · 226 Hz</span></h3>

            <div class="sud-tymp-kpis">
              <div class="kpi-box"><div class="kpi-label">Jerger Tipi</div><div class="kpi-val" id="tympKpiType">Tip A</div></div>
              <div class="kpi-box"><div class="kpi-label">ECV (Hacim)</div><div class="kpi-val" id="tympKpiEcv">1.10 ml</div></div>
              <div class="kpi-box"><div class="kpi-label">Kompliyans</div><div class="kpi-val" id="tympKpiComp">0.85 ml</div></div>
              <div class="kpi-box"><div class="kpi-label">Tepe Basıncı</div><div class="kpi-val" id="tympKpiTpp">-10 daPa</div></div>
            </div>

            <canvas id="tympCanvas" class="sud-tymp-canvas"></canvas>

            <div class="sud-tymp-deflect-wrap">
              <div class="sud-tymp-deflect-head">
                <span>Canlı Stapes Refleks Sapması (Δ ml)</span>
                <strong id="tympDeflectLbl">Beklemede · 0.000 ml</strong>
              </div>
              <div class="sud-tymp-deflect-track">
                <div class="sud-tymp-deflect-bar" id="tympDeflectBar"></div>
              </div>
            </div>

            <table class="sud-tymp-table" aria-label="Akustik Refleks Eşik Matrisi">
              <thead>
                <tr>
                  <th>Yol</th>
                  <th>500 Hz</th>
                  <th>1000 Hz</th>
                  <th>2000 Hz</th>
                  <th>4000 Hz</th>
                </tr>
              </thead>
              <tbody id="tympReflexBody"></tbody>
            </table>

            <div id="tympClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="tympSweepStatus" class="ai-note" style="margin-top:6px;">+200 → -400 daPa basınç taraması veya akustik refleks uyaranı başlatabilirsiniz.</div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="tympSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="tympPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);

      q("#tympEarSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.state.ear = b.dataset.val;
          this._refreshUI();
          this._drawTympCanvas();
        });
      });

      q("#tympProbeSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.state.probeHz = Number(b.dataset.val);
          if (this.state.probeHz === 1000 && this.state.ecv > 0.90) {
            this.state.ecv = 0.45;
          } else if (this.state.probeHz === 226 && Math.abs(this.state.ecv - 0.45) < 0.02) {
            this.state.ecv = (JERGER_PRESETS[this.state.presetId] || JERGER_PRESETS.A).ecv;
          }
          this._refreshUI();
          this._drawTympCanvas();
        });
      });

      q("#tympPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => {
        b.addEventListener("click", () => {
          this.stopAll();
          this._loadPresetData(b.dataset.preset, true);
          this.state.sweepProgress = 1;
          this._refreshUI();
          this._drawTympCanvas();
          const p = JERGER_PRESETS[this.state.presetId];
          const stEl = q("#tympSweepStatus");
          if (stEl && p) stEl.textContent = `✓ Vaka şablonu yüklendi: ${p.btnLabel}`;
        });
      });

      q("#tympEcvRange")?.addEventListener("input", (e) => {
        this.state.ecv = Number(e.target.value);
        this._refreshUI();
        this._drawTympCanvas();
      });

      q("#tympPeakRange")?.addEventListener("input", (e) => {
        this.state.peakMl = Number(e.target.value);
        this._refreshUI();
        this._drawTympCanvas();
      });

      q("#tympTppRange")?.addEventListener("input", (e) => {
        this.state.tpp = Number(e.target.value);
        this._refreshUI();
        this._drawTympCanvas();
      });

      q("#tympSweepBtn")?.addEventListener("click", () => this.startPressureSweep());
      q("#tympStopBtn")?.addEventListener("click", () => this.stopAll());

      q("#tympReflexModeSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.state.reflexMode = b.dataset.val;
          this._refreshUI();
        });
      });

      q("#tympReflexFreqSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.state.reflexFreq = Number(b.dataset.val);
          this._refreshUI();
        });
      });

      q("#tympReflexLvlRange")?.addEventListener("input", (e) => {
        this.state.reflexLevel = Number(e.target.value);
        this._refreshUI();
      });

      q("#tympReflexPlayBtn")?.addEventListener("click", () => this.triggerAcousticReflex());

      q("#tympPrintBtn")?.addEventListener("click", () => {
        try { global.print(); } catch (_) {}
      });

      q("#tympSaveBtn")?.addEventListener("click", async () => {
        const cls = classifyTympanogram(this.state);
        const ipsiStr = REFLEX_FREQS.map((f) => this.state.measuredIpsi[f] ? `${this.state.measuredIpsi[f]}` : (this.state.testedIpsi[f] ? "NR" : "-")).join("/");
        const contraStr = REFLEX_FREQS.map((f) => this.state.measuredContra[f] ? `${this.state.measuredContra[f]}` : (this.state.testedContra[f] ? "NR" : "-")).join("/");
        let saved = null;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          saved = await this.k2.postClinicalTrial({
            task_type: "tympanometry",
            target_stimulus: `tymp_${this.state.ear}_${this.state.probeHz}Hz_${cls.code}`,
            selected_stimulus: `ECV=${this.state.ecv.toFixed(2)}|Ytm=${this.state.peakMl.toFixed(2)}|TPP=${this.state.tpp}|I:${ipsiStr}|C:${contraStr}`,
            is_correct: cls.code === "Tip A" ? 1 : 0,
            duration_ms: this.state.probeHz,
            snr_db: this.state.tpp,
            rt_ms: Math.round(this.state.peakMl * 100),
            hint_level: 1,
          });
        }
        const stEl = q("#tympSweepStatus");
        if (stEl) {
          stEl.textContent = saved
            ? `✓ Timpanometri kaydı (${this.state.ear}, ${cls.code}, ECV ${this.state.ecv.toFixed(2)} ml) SQLite veritabanına eklendi.`
            : `ℹ Timpanometri özeti hazır (${this.state.ear} · ${cls.code} · TPP ${this.state.tpp} daPa · Ytm ${this.state.peakMl.toFixed(2)} ml). Kalıcı kayıt için aktif oturum başlatın.`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      const cls = classifyTympanogram(this.state);

      q("#tympEarSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.ear));
      q("#tympProbeSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.val) === this.state.probeHz));
      q("#tympPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      q("#tympReflexModeSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.reflexMode));
      q("#tympReflexFreqSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.val) === this.state.reflexFreq));

      if (q("#tympEcvRange")) q("#tympEcvRange").value = String(this.state.ecv.toFixed(2));
      if (q("#tympPeakRange")) q("#tympPeakRange").value = String(this.state.peakMl.toFixed(2));
      if (q("#tympTppRange")) q("#tympTppRange").value = String(this.state.tpp);
      if (q("#tympReflexLvlRange")) q("#tympReflexLvlRange").value = String(this.state.reflexLevel);

      if (q("#tympEcvLbl")) q("#tympEcvLbl").textContent = `${this.state.ecv.toFixed(2)} ml`;
      if (q("#tympPeakLbl")) q("#tympPeakLbl").textContent = `${this.state.peakMl.toFixed(2)} ml`;
      if (q("#tympTppLbl")) q("#tympTppLbl").textContent = `${this.state.tpp} daPa`;
      if (q("#tympReflexLvlLbl")) q("#tympReflexLvlLbl").textContent = `${this.state.reflexLevel} dB HL`;

      const kpiType = q("#tympKpiType");
      if (kpiType) {
        kpiType.textContent = cls.code;
        kpiType.className = `kpi-val ${cls.badgeClass}`;
      }
      const jBadge = q("#tympJergerBadge");
      if (jBadge) {
        jBadge.textContent = `Jerger ${cls.code} · ${this.state.probeHz} Hz ${this.state.probeHz === 1000 ? "(Pediatrik)" : "(Yetişkin)"}`;
        jBadge.className = cls.badgeClass;
      }
      if (q("#tympKpiEcv")) q("#tympKpiEcv").textContent = `${this.state.ecv.toFixed(2)} ml`;
      if (q("#tympKpiComp")) q("#tympKpiComp").textContent = `${this.state.peakMl.toFixed(2)} ml`;
      if (q("#tympKpiTpp")) q("#tympKpiTpp").textContent = `${this.state.tpp} daPa`;

      const noteEl = q("#tympClinicalNote");
      if (noteEl) {
        const presetNote = JERGER_PRESETS[this.state.presetId]?.note || "";
        noteEl.textContent = `${cls.title}: ${cls.summary}`;
        noteEl.title = presetNote;
      }

      const dBar = q("#tympDeflectBar");
      const dLbl = q("#tympDeflectLbl");
      if (dBar && dLbl) {
        const pct = this.state.reflexActive
          ? Math.min(100, Math.round((this.state.deflectionMl / 0.10) * 100))
          : 0;
        dBar.style.width = `${pct}%`;
        if (this.state.reflexActive) {
          dLbl.textContent = this.state.deflectionMl > 0
            ? `Refleks VAR · -${this.state.deflectionMl.toFixed(3)} ml`
            : "Refleks YOK (NR) · 0.000 ml";
        } else {
          dLbl.textContent = "Beklemede · 0.000 ml";
        }
      }

      const tbody = q("#tympReflexBody");
      if (tbody) {
        const fmtCell = (val, tested) => {
          if (val !== null && val !== undefined) return `<span class="sud-tymp-badge-ok">${val} dB</span>`;
          if (tested) return `<span class="sud-tymp-badge-crit">NR</span>`;
          return `<span style="opacity:0.55;">—</span>`;
        };
        const ipsiCells = REFLEX_FREQS.map((f) => `<td>${fmtCell(this.state.measuredIpsi[f], this.state.testedIpsi[f])}</td>`).join("");
        const contraCells = REFLEX_FREQS.map((f) => `<td>${fmtCell(this.state.measuredContra[f], this.state.testedContra[f])}</td>`).join("");
        tbody.innerHTML = `
          <tr><td><strong>İpsi (${this.state.ear})</strong></td>${ipsiCells}</tr>
          <tr><td><strong>Kontra</strong></td>${contraCells}</tr>
        `;
      }
    }

    _drawTympCanvas() {
      const canvas = this.host?.querySelector("#tympCanvas");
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

      const padL = 42, padR = 16, padT = 24, padB = 28;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      const pMin = -400, pMax = 200;
      const yMax = 2.5;

      const xOf = (p) => padL + ((p - pMin) / (pMax - pMin)) * pw;
      const yOf = (ml) => padT + (1 - Math.max(0, Math.min(yMax, ml)) / yMax) * ph;

      // Arka plan izgara
      ctx.strokeStyle = "rgba(148,163,184,0.16)";
      ctx.lineWidth = 1;
      [0.0, 0.5, 1.0, 1.5, 2.0, 2.5].forEach((ml) => {
        const y = yOf(ml);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = "rgba(203,213,225,0.72)";
        ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(ml.toFixed(1), 6, y + 3.5);
      });

      [-400, -300, -200, -100, 0, 100, 200].forEach((p) => {
        const x = xOf(p);
        ctx.beginPath();
        ctx.strokeStyle = p === 0 ? "rgba(203,213,225,0.38)" : "rgba(148,163,184,0.14)";
        if (p === 0) ctx.setLineDash([4, 4]); else ctx.setLineDash([]);
        ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(203,213,225,0.72)";
        ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(String(p), x - 11, h - 9);
      });

      // Normatif Jerger Tip A kutusu (-100..+50 daPa, 0.30..1.60 ml)
      const nx1 = xOf(-100), nx2 = xOf(50), ny1 = yOf(1.60), ny2 = yOf(0.30);
      ctx.fillStyle = "rgba(34,197,94,0.10)";
      ctx.fillRect(nx1, ny1, nx2 - nx1, ny2 - ny1);
      ctx.strokeStyle = "rgba(34,197,94,0.42)";
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(nx1, ny1, nx2 - nx1, ny2 - ny1);
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(134,239,172,0.85)";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText("Normatif Tip A Bölgesi", nx1 + 6, ny1 + 12);

      // Eksen basliklari
      ctx.fillStyle = "rgba(226,232,240,0.82)";
      ctx.font = "10.5px system-ui, sans-serif";
      ctx.fillText("ml", 8, padT - 9);
      ctx.fillText("daPa (+200 → -400)", w - 122, padT - 9);

      // Kulak rengi (Sag Kirmizi / Sol Mavi)
      const isRight = this.state.ear === "R";
      const lineCol = isRight ? "#ef4444" : "#38bdf8";
      const fillCol = isRight ? "rgba(239,68,68,0.15)" : "rgba(56,189,248,0.15)";

      const endPressure = this.state.sweeping ? this.state.sweepPressure : pMin;
      ctx.beginPath();
      let first = true;
      for (let p = pMax; p >= endPressure; p -= 4) {
        const x = xOf(p);
        const y = yOf(this._complianceAtPressure(p));
        if (first) { ctx.moveTo(x, y); first = false; }
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      if (!first) {
        ctx.lineTo(xOf(endPressure), yOf(0));
        ctx.lineTo(xOf(pMax), yOf(0));
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();
      }

      // Tepe noktasi isareti (tarama o noktaya ulastiysa goster)
      if (!this.state.sweeping || this.state.sweepPressure <= this.state.tpp) {
        const px = xOf(this.state.tpp);
        const py = yOf(this._complianceAtPressure(this.state.tpp));
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = lineCol;
        ctx.stroke();
      }

      // Tarama sirasinda canli basinc imleci
      if (this.state.sweeping) {
        const cx = xOf(this.state.sweepPressure);
        const cy = yOf(this._complianceAtPressure(this.state.sweepPressure));
        ctx.beginPath();
        ctx.strokeStyle = "rgba(250,204,21,0.75)";
        ctx.lineWidth = 1.4;
        ctx.moveTo(cx, padT); ctx.lineTo(cx, h - padB); ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "#facc15";
        ctx.fill();
      }

      // Sol ust kulak ve prob ton rozeti
      ctx.fillStyle = lineCol;
      ctx.font = "bold 11.5px system-ui, sans-serif";
      ctx.fillText(`${isRight ? "SAĞ (R)" : "SOL (L)"} · ${this.state.probeHz} Hz Prob`, padL + 6, padT - 9);
    }
  }

  global.SudTympanometryPro = new SudTympanometryPro();
  global.SudClassifyTympanogram = classifyTympanogram;
})(window);
