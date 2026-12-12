/* ==========================================================================
   SUDELOJI — GENİŞ BANT TİMPANOMETRİ (Interacoustics Titan WBT)
   226–8000 Hz Absorbans Eğrisi · 2B/3B Basınç-Frekans Analizi · RF (Hz)
   %100 Deterministik Akustik Empedans/Absorbans Modeli (Sıfır Math.random)
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_ID = "sud-wbt-pro-css";
  const WBT_FREQS = [226, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000];
  const PRESSURE_AXIS = [-300, -250, -200, -150, -100, -50, 0, 50, 100, 150, 200];

  const WBT_PRESETS = {
    normal: {
      id: "normal",
      btnLabel: "Normal Orta Kulak · RF ~960 Hz",
      tppDaPa: -10,
      rfHz: 960,
      peakAbs: 0.72,
      centerHz: 1850,
      widthOct: 1.55,
      lfBase: 0.14,
      hfSlope: 0.34,
      note: "Fizyolojik geniş bant absorbans: Rezonans frekansı 960 Hz (800–1200 Hz normal aralık), pik absorbans 1–4 kHz bandında ~0.72 ve Tepe/Ortam basınç farkı minimal.",
    },
    otosclerosis: {
      id: "otosclerosis",
      btnLabel: "Otoskleroz (Sertlik) · RF ~1480 Hz",
      tppDaPa: 0,
      rfHz: 1480,
      peakAbs: 0.46,
      centerHz: 2450,
      widthOct: 1.25,
      lfBase: 0.05,
      hfSlope: 0.28,
      note: "Stapes fiksasyonu nedeniyle alçak-orta frekans (226–1250 Hz) absorbansı belirgin düşmüş ve Rezonans Frekansı >1250 Hz bandına (1480 Hz) kaymıştır.",
    },
    dislocation: {
      id: "dislocation",
      btnLabel: "Kemikçik Dislokasyonu · RF ~520 Hz",
      tppDaPa: 5,
      rfHz: 520,
      peakAbs: 0.88,
      centerHz: 780,
      widthOct: 1.05,
      lfBase: 0.28,
      hfSlope: 0.18,
      note: "Kütle baskın gevşek kemikçik zinciri: 500–1000 Hz arasında keskin dar bantlı aşırı absorbans piki (0.88) ve Rezonans Frekansında sola kayma (520 Hz < 650 Hz).",
    },
    effusion: {
      id: "effusion",
      btnLabel: "Efüzyonlu Otitis Media · Düz Düşük Eğri",
      tppDaPa: -220,
      rfHz: 1850,
      peakAbs: 0.19,
      centerHz: 2800,
      widthOct: 1.90,
      lfBase: 0.04,
      hfSlope: 0.14,
      note: "Orta kulak sıvı birikimi nedeniyle tüm 226–8000 Hz spektrumunda düzleşmiş çok düşük absorbans (<0.20) ve basınçla belirgin açılma olmaması izlenir.",
    },
    etd: {
      id: "etd",
      btnLabel: "Östaki Disfonksiyonu · TPP -185 daPa",
      tppDaPa: -185,
      rfHz: 1120,
      peakAbs: 0.68,
      centerHz: 1950,
      widthOct: 1.45,
      lfBase: 0.11,
      hfSlope: 0.30,
      note: "Ortam basıncında (0 daPa) absorbans düşük iken tepe basıncına (-185 daPa) getirildiğinde eğri normale yaklaşır (basınçlı vs ortam farkı tan koydurucudur).",
    },
  };

  function normBoundsAt(f) {
    const lf = Math.log2(f / 1800);
    const med = 0.12 + 0.58 * Math.exp(-0.5 * Math.pow(lf / 1.5, 2));
    return { low: Math.max(0.05, med - 0.18), high: Math.min(0.95, med + 0.18) };
  }

  function absorbAt(freqHz, pressureDaPa, preset) {
    const p = preset || WBT_PRESETS.normal;
    const lf = Math.log2(freqHz / p.centerHz);
    const bell = Math.exp(-0.5 * Math.pow(lf / p.widthOct, 2));
    const hfBoost = freqHz >= 3150 ? p.hfSlope * Math.exp(-0.5 * Math.pow(Math.log2(freqHz / 4000) / 1.1, 2)) : 0;
    const peakCurve = Math.min(0.96, p.lfBase + (p.peakAbs - p.lfBase) * bell + hfBoost);

    // Basınç gradyan sönümlemesi: |P - TPP| arttıkça özellikle 226–2000 Hz absorbansı düşer
    const dp = Math.abs(Number(pressureDaPa) - Number(p.tppDaPa));
    const lowFreqSensitivity = Math.max(0.22, 1.0 - Math.max(0, Math.log2(freqHz / 226)) * 0.14);
    const pressureFactor = Math.exp(-dp / 260 * lowFreqSensitivity);
    return Number(Math.max(0.02, Math.min(0.98, peakCurve * pressureFactor)).toFixed(3));
  }

  function computeWbtProfile(opts) {
    const cfg = opts || {};
    const p = WBT_PRESETS[cfg.presetId] ? Object.assign({}, WBT_PRESETS[cfg.presetId]) : Object.assign({}, WBT_PRESETS.normal);
    if (typeof cfg.tppDaPa === "number" && isFinite(cfg.tppDaPa)) p.tppDaPa = cfg.tppDaPa;
    if (typeof cfg.rfHz === "number" && isFinite(cfg.rfHz)) p.rfHz = cfg.rfHz;
    const activePressure = typeof cfg.pressureDaPa === "number" ? cfg.pressureDaPa : p.tppDaPa;

    const peakCurve = WBT_FREQS.map((f) => ({ f, a: absorbAt(f, p.tppDaPa, p) }));
    const ambientCurve = WBT_FREQS.map((f) => ({ f, a: absorbAt(f, 0, p) }));
    const activeCurve = WBT_FREQS.map((f) => ({ f, a: absorbAt(f, activePressure, p) }));
    const surface3D = PRESSURE_AXIS.map((pr) => ({
      pressure: pr,
      values: WBT_FREQS.map((f) => absorbAt(f, pr, p)),
    }));

    const maxPeak = Math.max(...peakCurve.map((x) => x.a));
    let klinikTip = "Normal Geniş Bant Absorbans";
    if (maxPeak < 0.25) klinikTip = "Orta Kulak Sıvısı / Yüksek İmpedans";
    else if (p.rfHz > 1250) klinikTip = "Sertlik Baskın Patern (Otoskleroz Şüphesi)";
    else if (p.rfHz < 650) klinikTip = "Kütle Baskın Patern (Zincir Ayrılması)";
    else if (p.tppDaPa < -100) klinikTip = "Negatif Tepe Basıncı (ETD)";

    return { preset: p, peakCurve, ambientCurve, activeCurve, surface3D, maxPeak, klinikTip, activePressure };
  }

  function renderWbtSvg(profile, opts) {
    const o = opts || {};
    const mode = o.viewMode === "3d" ? "3d" : "2d";
    const ear = o.ear === "L" ? "L" : "R";
    const w = o.width || 620;
    const h = o.height || 265;
    const earCol = ear === "R" ? "#ef4444" : "#38bdf8";

    if (mode === "3d") {
      // 3B Basınç × Frekans × Absorbans şelalesi (izometrik izdüşüm)
      const padL = 44, padT = 32, baseBottom = h - 26;
      const freqSpan = w - padL - 105;
      const depthDx = 6.5, depthDy = -8.5;
      let layers = "";

      profile.surface3D.forEach((slice, sIdx) => {
        const offX = sIdx * depthDx;
        const offY = (profile.surface3D.length - 1 - sIdx) * (-depthDy);
        const yZero = baseBottom - offY * 0.55;
        const isTpp = Math.abs(slice.pressure - profile.preset.tppDaPa) <= 25;
        const pts = slice.values.map((v, fIdx) => {
          const x = padL + offX + (fIdx / (WBT_FREQS.length - 1)) * freqSpan;
          const y = yZero - v * 125;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(" ");
        const strokeCol = isTpp ? earCol : "rgba(148,163,184,0.62)";
        const sw = isTpp ? "2.4" : "1.2";
        const polyFill = `${padL + offX},${yZero.toFixed(1)} ${pts} ${(padL + offX + freqSpan).toFixed(1)},${yZero.toFixed(1)}`;
        layers += `<polygon points="${polyFill}" fill="rgba(15,23,42,0.72)"/>`;
        layers += `<polyline fill="none" stroke="${strokeCol}" stroke-width="${sw}" points="${pts}"/>`;
        if (sIdx % 2 === 0 || isTpp) {
          layers += `<text x="${(padL + offX + freqSpan + 6).toFixed(1)}" y="${(yZero + 2).toFixed(1)}" fill="${isTpp ? earCol : "#94a3b8"}" font-size="9">${slice.pressure} daPa</text>`;
        }
      });

      const freqLbls = [226, 500, 1000, 2000, 4000, 8000].map((f) => {
        const fIdx = WBT_FREQS.indexOf(f);
        const x = padL + (fIdx / (WBT_FREQS.length - 1)) * freqSpan;
        return `<text x="${(x - 10).toFixed(1)}" y="${h - 8}" fill="#94a3b8" font-size="9.5">${f >= 1000 ? `${f / 1000}k` : f}</text>`;
      }).join("");

      return (
        `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" role="img" aria-label="3B WBT Basınç Frekans Absorbans">` +
        `<text x="14" y="18" fill="${earCol}" font-size="11" font-weight="700">${ear === "R" ? "SAĞ (R)" : "SOL (L)"} · 3B WBT Yüzeyi · RF ${profile.preset.rfHz} Hz</text>` +
        layers + freqLbls +
        `</svg>`
      );
    }

    // 2B Geniş Bant Absorbans Eğrisi (Tepe Basıncı + Ortam Basıncı + Normatif Aralık)
    const padL = 42, padR = 18, padT = 26, padB = 28;
    const pw = w - padL - padR, ph = h - padT - padB;
    const logMin = Math.log10(226), logMax = Math.log10(8000);
    const xOf = (f) => padL + ((Math.log10(f) - logMin) / (logMax - logMin)) * pw;
    const yOf = (a) => padT + (1.0 - Math.max(0, Math.min(1, a))) * ph;

    let grid = "";
    [0, 0.25, 0.5, 0.75, 1.0].forEach((a) => {
      const y = yOf(a).toFixed(1);
      grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(148,163,184,0.20)" stroke-width="1"/>`;
      grid += `<text x="6" y="${Number(y) + 3}" fill="#94a3b8" font-size="10">${Math.round(a * 100)}%</text>`;
    });
    [226, 500, 1000, 2000, 4000, 8000].forEach((f) => {
      const x = xOf(f).toFixed(1);
      grid += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${h - padB}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`;
      grid += `<text x="${Number(x) - 10}" y="${h - 8}" fill="#94a3b8" font-size="10">${f >= 1000 ? `${f / 1000}k` : f}</text>`;
    });

    // Normatif %5–%95 şerit
    const highPts = WBT_FREQS.map((f) => `${xOf(f).toFixed(1)},${yOf(normBoundsAt(f).high).toFixed(1)}`);
    const lowPts = WBT_FREQS.slice().reverse().map((f) => `${xOf(f).toFixed(1)},${yOf(normBoundsAt(f).low).toFixed(1)}`);
    const normBand = `<polygon points="${highPts.concat(lowPts).join(" ")}" fill="rgba(34,197,94,0.12)" stroke="rgba(34,197,94,0.35)" stroke-dasharray="4 3"/>`;

    const ambPts = profile.ambientCurve.map((pt) => `${xOf(pt.f).toFixed(1)},${yOf(pt.a).toFixed(1)}`).join(" ");
    const peakPts = profile.peakCurve.map((pt) => `${xOf(pt.f).toFixed(1)},${yOf(pt.a).toFixed(1)}`).join(" ");
    const rfX = xOf(Math.max(226, Math.min(8000, profile.preset.rfHz))).toFixed(1);

    return (
      `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" role="img" aria-label="2B Geniş Bant Absorbans Eğrisi">` +
      normBand + grid +
      `<line x1="${rfX}" y1="${padT}" x2="${rfX}" y2="${h - padB}" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="5 3"/>` +
      `<text x="${Number(rfX) + 5}" y="${padT + 13}" fill="#f59e0b" font-size="10" font-weight="700">RF ${profile.preset.rfHz} Hz</text>` +
      `<polyline fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4" points="${ambPts}"/>` +
      `<polyline fill="none" stroke="${earCol}" stroke-width="2.8" points="${peakPts}"/>` +
      `<text x="${padL + 4}" y="16" fill="${earCol}" font-size="11" font-weight="700">${ear === "R" ? "SAĞ (R)" : "SOL (L)"} · Tepe (${profile.preset.tppDaPa} daPa) —  Ortam (0 daPa) - -</text>` +
      `</svg>`
    );
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2WbtPanelHost, #k2WbtPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-wbt-grid { display: grid; grid-template-columns: minmax(300px, 400px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-wbt-grid { grid-template-columns: 1fr; } }
      .sud-wbt-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 8px 0; }
      .sud-wbt-btn { padding: 7px 9px; border-radius: 7px; border: 1px solid var(--border); background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600; cursor: pointer; text-align: left; }
      .sud-wbt-btn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-wbt-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      .sud-wbt-svgbox { width: 100%; height: 265px; border-radius: 9px; border: 1px solid var(--border); background: rgba(8,14,24,0.92); overflow: hidden; }
    `;
    document.head.appendChild(st);
  }

  class SudWbtPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.state = {
        presetId: "normal",
        ear: "R",
        viewMode: "2d",
        tppDaPa: -10,
        rfHz: 960,
      };
    }

    stopAll() {}

    compute(override) {
      return computeWbtProfile(Object.assign({}, this.state, override || {}));
    }

    renderSvg(override, opt) {
      const prof = this.compute(override);
      return renderWbtSvg(prof, Object.assign({ viewMode: this.state.viewMode, ear: this.state.ear }, opt || {}));
    }

    mount(hostEl, k2Ref) {
      if (!hostEl) return;
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
    }

    _render() {
      const pBtns = Object.values(WBT_PRESETS).map((p) =>
        `<button type="button" class="sud-wbt-btn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");
      this.host.innerHTML = `
        <div class="sud-wbt-grid">
          <div class="card">
            <h3>Geniş Bant Timpanometri · Interacoustics Titan WBT</h3>
            <div class="field"><label>Kulak &amp; Görünüm Modu</label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <div class="seg-group" id="wbtEarGroup">
                  <button type="button" class="seg-btn${this.state.ear === "R" ? " active" : ""}" data-ear="R">Sağ (R)</button>
                  <button type="button" class="seg-btn${this.state.ear === "L" ? " active" : ""}" data-ear="L">Sol (L)</button>
                </div>
                <div class="seg-group" id="wbtModeGroup">
                  <button type="button" class="seg-btn${this.state.viewMode === "2d" ? " active" : ""}" data-mode="2d">2B Absorbans</button>
                  <button type="button" class="seg-btn${this.state.viewMode === "3d" ? " active" : ""}" data-mode="3d">3B Basınç-Frekans</button>
                </div>
              </div>
            </div>
            <div class="field">
              <label><span>Tepe Basıncı (TPP)</span><span id="wbtTppLbl">${this.state.tppDaPa} daPa</span></label>
              <input id="wbtTppRange" type="range" min="-300" max="150" step="5" value="${this.state.tppDaPa}" />
            </div>
            <div class="field">
              <label><span>Rezonans Frekansı (RF)</span><span id="wbtRfLbl">${this.state.rfHz} Hz</span></label>
              <input id="wbtRfRange" type="range" min="400" max="2000" step="20" value="${this.state.rfHz}" />
            </div>
            <div class="field"><label>Klinik WBT Paternleri</label><div class="sud-wbt-presets" id="wbtPresetGroup">${pBtns}</div></div>
          </div>
          <div class="card">
            <h3>226–8000 Hz Geniş Bant Absorbans &amp; Rezonans Analizi</h3>
            <div class="sud-wbt-kpis">
              <div class="kpi-box"><div class="kpi-label">Rezonans (RF)</div><div class="kpi-val" id="wbtKpiRf">${this.state.rfHz} Hz</div></div>
              <div class="kpi-box"><div class="kpi-label">Maks Absorbans</div><div class="kpi-val" id="wbtKpiPeak">—</div></div>
              <div class="kpi-box"><div class="kpi-label">Klinik Sınıflama</div><div class="kpi-val" id="wbtKpiStat">—</div></div>
            </div>
            <div class="sud-wbt-svgbox" id="wbtSvgBox"></div>
            <div class="ai-note" id="wbtClinicalNote" style="margin-top:8px;">${WBT_PRESETS.normal.note}</div>
          </div>
        </div>
      `;
    }

    _bind() {
      const h = this.host;
      if (!h) return;
      h.querySelectorAll("#wbtEarGroup [data-ear]").forEach((b) => b.addEventListener("click", () => {
        this.state.ear = b.dataset.ear;
        this._refreshUI();
      }));
      h.querySelectorAll("#wbtModeGroup [data-mode]").forEach((b) => b.addEventListener("click", () => {
        this.state.viewMode = b.dataset.mode;
        this._refreshUI();
      }));
      h.querySelectorAll("#wbtPresetGroup [data-preset]").forEach((b) => b.addEventListener("click", () => {
        const p = WBT_PRESETS[b.dataset.preset];
        if (!p) return;
        this.state.presetId = p.id;
        this.state.tppDaPa = p.tppDaPa;
        this.state.rfHz = p.rfHz;
        const tr = h.querySelector("#wbtTppRange"); if (tr) tr.value = String(p.tppDaPa);
        const rr = h.querySelector("#wbtRfRange"); if (rr) rr.value = String(p.rfHz);
        const nt = h.querySelector("#wbtClinicalNote"); if (nt) nt.textContent = p.note;
        this._refreshUI();
      }));
      h.querySelector("#wbtTppRange")?.addEventListener("input", (e) => {
        this.state.tppDaPa = Number(e.target.value);
        this._refreshUI();
      });
      h.querySelector("#wbtRfRange")?.addEventListener("input", (e) => {
        this.state.rfHz = Number(e.target.value);
        this._refreshUI();
      });
    }

    _refreshUI() {
      const h = this.host;
      if (!h) return;
      const prof = this.compute();
      h.querySelectorAll("#wbtEarGroup [data-ear]").forEach((b) => b.classList.toggle("active", b.dataset.ear === this.state.ear));
      h.querySelectorAll("#wbtModeGroup [data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === this.state.viewMode));
      h.querySelectorAll("#wbtPresetGroup [data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      const tLbl = h.querySelector("#wbtTppLbl"); if (tLbl) tLbl.textContent = `${this.state.tppDaPa} daPa`;
      const rLbl = h.querySelector("#wbtRfLbl"); if (rLbl) rLbl.textContent = `${this.state.rfHz} Hz`;
      const kR = h.querySelector("#wbtKpiRf"); if (kR) kR.textContent = `${prof.preset.rfHz} Hz`;
      const kP = h.querySelector("#wbtKpiPeak"); if (kP) kP.textContent = `${Math.round(prof.maxPeak * 100)}% (${prof.maxPeak.toFixed(2)})`;
      const kS = h.querySelector("#wbtKpiStat"); if (kS) kS.textContent = prof.klinikTip;
      const svgBox = h.querySelector("#wbtSvgBox");
      if (svgBox) svgBox.innerHTML = renderWbtSvg(prof, { viewMode: this.state.viewMode, ear: this.state.ear });
    }
  }

  global.SudWbtPro = new SudWbtPro();
  global.SudWbtEngine = { WBT_FREQS, PRESSURE_AXIS, WBT_PRESETS, computeWbtProfile, renderWbtSvg };
})(window);
