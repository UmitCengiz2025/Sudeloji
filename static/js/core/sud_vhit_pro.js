/* ==========================================================================
   SUDELOJI — vHIT (Video Head Impulse Test · Otometrics ICS Impulse)
   6 Yarım Daire Kanalı · VOR Kazancı (0.00-1.20) · Covert/Overt Sakkad
   %100 Deterministik Matematiksel İmpuls Modeli (Sıfır Math.random)
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_ID = "sud-vhit-pro-css";

  const CANALS = [
    { id: "LAT_L", label: "Sol Lateral", short: "LL", side: "L", plane: "Lateral" },
    { id: "LAT_R", label: "Sağ Lateral", short: "RL", side: "R", plane: "Lateral" },
    { id: "RALP_RA", label: "Sağ Anterior (RALP)", short: "RA", side: "R", plane: "RALP" },
    { id: "RALP_LP", label: "Sol Posterior (RALP)", short: "LP", side: "L", plane: "RALP" },
    { id: "LARP_LA", label: "Sol Anterior (LARP)", short: "LA", side: "L", plane: "LARP" },
    { id: "LARP_RP", label: "Sağ Posterior (LARP)", short: "RP", side: "R", plane: "LARP" },
  ];

  const PRESETS = {
    normal: {
      id: "normal",
      btnLabel: "Normal · VOR 0.98 (Sakkad Yok)",
      canal: "LAT_R",
      vorGain: 0.98,
      peakHead: 210,
      saccadeMode: "auto",
      note: "Fizyolojik vestibülo-oküler refleks: Göz hızı baş savurma hızını simetrik olarak telafi ediyor (VOR 0.80–1.20). Patolojik covert/overt sakkad saptanmadı.",
    },
    neuritis_r: {
      id: "neuritis_r",
      btnLabel: "Sağ Vestibüler Nörit · VOR 0.42 + Covert/Overt",
      canal: "LAT_R",
      vorGain: 0.42,
      peakHead: 220,
      saccadeMode: "both",
      note: "Sağ lateral kanalda belirgin VOR kazanç düşüklüğü (0.42 < 0.70). Baş hareketi sırasında covert (105 ms) ve baş durduktan sonra overt (215 ms) catch-up sakkadlar izleniyor.",
    },
    comp_covert: {
      id: "comp_covert",
      btnLabel: "Kompanse Kayıp · VOR 0.64 + Covert Sakkad",
      canal: "LAT_L",
      vorGain: 0.64,
      peakHead: 205,
      saccadeMode: "covert",
      note: "Santral kompanzasyon paternli sol vestibülopati: Göz hedefi impulse penceresi kapanmadan gizli (covert, 102 ms) sakkad ile yakalıyor; overt sakkad baskılanmış.",
    },
    bilateral: {
      id: "bilateral",
      btnLabel: "Bilateral Vestibülopati · VOR 0.30 + Overt",
      canal: "RALP_LP",
      vorGain: 0.30,
      peakHead: 195,
      saccadeMode: "overt",
      note: "İleri VOR hipofonksiyonu (0.30 < 0.60). Baş durduktan sonra 210–255 ms aralığında yüksek amplitüdlü açık (overt) telafi sakkadları gözlenir.",
    },
  };

  function resolveSaccadeProfile(vorGain, saccadeMode) {
    const g = Math.max(0, Math.min(1.2, Number(vorGain) || 0));
    const deficit = Math.max(0, 1.0 - g);
    let hasCovert = false;
    let hasOvert = false;

    if (saccadeMode === "covert") hasCovert = deficit > 0.08;
    else if (saccadeMode === "overt") hasOvert = deficit > 0.08;
    else if (saccadeMode === "both") { hasCovert = deficit > 0.06; hasOvert = deficit > 0.06; }
    else if (saccadeMode === "none") { hasCovert = false; hasOvert = false; }
    else {
      // auto modu: kazanç eşiklerine göre deterministik karar
      hasCovert = g < 0.78;
      hasOvert = g < 0.68;
    }

    const covertAmp = hasCovert ? Math.round(65 + deficit * 145) : 0;
    const overtAmp = hasOvert ? Math.round(75 + deficit * 165) : 0;
    const covertLatencyMs = hasCovert ? Math.round(108 - deficit * 12) : 0;
    const overtLatencyMs = hasOvert ? Math.round(218 - deficit * 18) : 0;
    const etiket = hasCovert && hasOvert
      ? "Covert + Overt Sakkad"
      : hasCovert
      ? "Covert (Gizli) Sakkad"
      : hasOvert
      ? "Overt (Açık) Sakkad"
      : "Patolojik Sakkad Yok";

    return { hasCovert, hasOvert, covertAmp, overtAmp, covertLatencyMs, overtLatencyMs, etiket };
  }

  function buildVhitSeries(opts) {
    const cfg = opts || {};
    const peakHead = Math.max(120, Math.min(320, Number(cfg.peakHead) || 210));
    const gain = Math.max(0, Math.min(1.2, Number(cfg.vorGain) ?? 0.96));
    const sac = resolveSaccadeProfile(gain, cfg.saccadeMode || "auto");
    const points = [];

    // 0..700 ms arasi 5 ms cozunurlukle deterministik fiziksel impuls egrisi
    for (let t = 0; t <= 700; t += 5) {
      // Baş hızı: t0=95 ms merkezli, sigma=24 ms asimetrik impulse (yavaslama kuyruklu)
      const sigmaH = t < 95 ? 20 : 28;
      const zH = (t - 95) / sigmaH;
      const rebound = -0.09 * Math.exp(-Math.pow((t - 165) / 26, 2));
      const headVel = peakHead * (Math.exp(-0.5 * zH * zH) + rebound);

      // Fizyolojik VOR göz cevabı (ters faz gösterimi yerine karşılaştırmalı mutlak büyüklük °/sn)
      let eyeVel = gain * Math.max(-25, headVel);

      // Covert sakkad (60–145 ms, baş hareketi sürerken telafi sıçraması)
      if (sac.hasCovert) {
        const zC = (t - sac.covertLatencyMs) / 11;
        eyeVel += sac.covertAmp * Math.exp(-0.5 * zC * zC);
      }
      // Overt sakkad (165–310 ms, baş hareketi bittikten sonra düzeltici sakkad)
      if (sac.hasOvert) {
        const zO = (t - sac.overtLatencyMs) / 13;
        eyeVel += sac.overtAmp * Math.exp(-0.5 * zO * zO);
      }

      points.push({
        t,
        head: Number(headVel.toFixed(1)),
        eye: Number(eyeVel.toFixed(1)),
      });
    }

    const asymmetryPct = Number((Math.abs(1.0 - gain) * 48).toFixed(1));
    const statusKod = gain >= 0.78 && !sac.hasOvert
      ? (sac.hasCovert ? "Kompanse Sınırda" : "Normal VOR")
      : gain < 0.60
      ? "İleri VOR Hipofonksiyonu"
      : "Patolojik VOR Düşüşü";

    return { points, sac, gain, peakHead, asymmetryPct, statusKod };
  }

  function renderVhitSvg(seriesData, canalObj, opt) {
    const o = opt || {};
    const w = o.width || 620;
    const h = o.height || 260;
    const padL = 44, padR = 16, padT = 26, padB = 30;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const maxY = 340;
    const minY = -40;

    const xOf = (t) => padL + (Math.max(0, Math.min(700, t)) / 700) * pw;
    const yOf = (v) => padT + ((maxY - Math.max(minY, Math.min(maxY, v))) / (maxY - minY)) * ph;

    let grid = "";
    [0, 100, 200, 300].forEach((val) => {
      const y = yOf(val).toFixed(1);
      grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(148,163,184,0.22)" stroke-width="1"/>`;
      grid += `<text x="6" y="${Number(y) + 3}" fill="#94a3b8" font-size="10">${val}</text>`;
    });
    [0, 100, 200, 300, 400, 500, 600, 700].forEach((t) => {
      const x = xOf(t).toFixed(1);
      grid += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${h - padB}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`;
      grid += `<text x="${Number(x) - 9}" y="${h - 9}" fill="#94a3b8" font-size="10">${t}</text>`;
    });

    // Covert ve Overt pencere bantları
    const covX1 = xOf(60).toFixed(1), covW = (xOf(145) - xOf(60)).toFixed(1);
    const ovX1 = xOf(165).toFixed(1), ovW = (xOf(310) - xOf(165)).toFixed(1);
    const zones =
      `<rect x="${covX1}" y="${padT}" width="${covW}" height="${ph}" fill="rgba(245,158,11,0.08)"/>` +
      `<rect x="${ovX1}" y="${padT}" width="${ovW}" height="${ph}" fill="rgba(239,68,68,0.07)"/>` +
      `<text x="${Number(covX1) + 4}" y="${padT + 12}" fill="#d97706" font-size="9.5">Covert Penceresi</text>` +
      `<text x="${Number(ovX1) + 4}" y="${padT + 12}" fill="#ef4444" font-size="9.5">Overt Penceresi</text>`;

    const headPts = seriesData.points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.head).toFixed(1)}`).join(" ");
    const eyePts = seriesData.points.map((p) => `${xOf(p.t).toFixed(1)},${yOf(p.eye).toFixed(1)}`).join(" ");

    const cSide = canalObj?.side === "R" ? "#ef4444" : "#2563eb";
    const headCol = "#64748b";

    let sacMarks = "";
    if (seriesData.sac.hasCovert) {
      const cx = xOf(seriesData.sac.covertLatencyMs).toFixed(1);
      const ptC = seriesData.points.find((p) => Math.abs(p.t - seriesData.sac.covertLatencyMs) <= 3);
      const cy = yOf(ptC ? ptC.eye : seriesData.sac.covertAmp).toFixed(1);
      sacMarks += `<circle cx="${cx}" cy="${cy}" r="5" fill="#f59e0b" stroke="#ffffff" stroke-width="1.5"/>`;
      sacMarks += `<text x="${Number(cx) + 7}" y="${Number(cy) - 4}" fill="#d97706" font-size="10" font-weight="700">Covert ${seriesData.sac.covertLatencyMs}ms</text>`;
    }
    if (seriesData.sac.hasOvert) {
      const ox = xOf(seriesData.sac.overtLatencyMs).toFixed(1);
      const ptO = seriesData.points.find((p) => Math.abs(p.t - seriesData.sac.overtLatencyMs) <= 3);
      const oy = yOf(ptO ? ptO.eye : seriesData.sac.overtAmp).toFixed(1);
      sacMarks += `<circle cx="${ox}" cy="${oy}" r="5" fill="#ef4444" stroke="#ffffff" stroke-width="1.5"/>`;
      sacMarks += `<text x="${Number(ox) + 7}" y="${Number(oy) - 4}" fill="#ef4444" font-size="10" font-weight="700">Overt ${seriesData.sac.overtLatencyMs}ms</text>`;
    }

    const headLbl = `${canalObj?.label || "Lateral"} · VOR Kazancı ${seriesData.gain.toFixed(2)}`;
    return (
      `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" role="img" aria-label="vHIT baş ve göz hızı grafiği">` +
      zones + grid +
      `<polyline fill="none" stroke="${headCol}" stroke-width="2" stroke-dasharray="4 3" points="${headPts}"/>` +
      `<polyline fill="none" stroke="${cSide}" stroke-width="2.6" points="${eyePts}"/>` +
      sacMarks +
      `<text x="${padL + 6}" y="16" fill="${cSide}" font-size="11" font-weight="700">${headLbl}</text>` +
      `<text x="${w - 172}" y="16" fill="#64748b" font-size="10.5">- - Baş Hızı (°/sn)  — Göz Hızı</text>` +
      `<text x="${w - 42}" y="${h - 9}" fill="#94a3b8" font-size="10">ms</text>` +
      `</svg>`
    );
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2VhitPanelHost, #k2VhitPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-vhit-grid { display: grid; grid-template-columns: minmax(300px, 400px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-vhit-grid { grid-template-columns: 1fr; } }
      .sud-vhit-canals { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-bottom: 10px; }
      .sud-vhit-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 8px 0; }
      .sud-vhit-btn { padding: 7px 9px; border-radius: 7px; border: 1px solid var(--border); background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600; cursor: pointer; text-align: left; }
      .sud-vhit-btn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-vhit-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      .sud-vhit-svgbox { width: 100%; height: 265px; border-radius: 9px; border: 1px solid var(--border); background: rgba(8,14,24,0.92); overflow: hidden; }
    `;
    document.head.appendChild(st);
  }

  class SudVhitPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.state = {
        presetId: "normal",
        canal: "LAT_R",
        vorGain: 0.98,
        peakHead: 210,
        saccadeMode: "auto",
      };
    }

    stopAll() {}

    compute(override) {
      const cfg = Object.assign({}, this.state, override || {});
      const canalObj = CANALS.find((c) => c.id === cfg.canal) || CANALS[0];
      const series = buildVhitSeries(cfg);
      return { canalObj, series };
    }

    renderSvg(override, opt) {
      const { canalObj, series } = this.compute(override);
      return renderVhitSvg(series, canalObj, opt);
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
      const cBtns = CANALS.map((c) =>
        `<button type="button" class="seg-btn${c.id === this.state.canal ? " active" : ""}" data-canal="${c.id}">${c.label}</button>`
      ).join("");
      const pBtns = Object.values(PRESETS).map((p) =>
        `<button type="button" class="sud-vhit-btn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");
      const sBtns = [
        ["auto", "Otomatik"], ["none", "Yok"], ["covert", "Covert"], ["overt", "Overt"], ["both", "Covert+Overt"],
      ].map(([id, lbl]) =>
        `<button type="button" class="seg-btn${id === this.state.saccadeMode ? " active" : ""}" data-sac="${id}">${lbl}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-vhit-grid">
          <div class="card">
            <h3>vHIT · Otometrics ICS Impulse (6 Kanal)</h3>
            <div class="field"><label>Yarım Daire Kanalı Seçimi</label><div class="sud-vhit-canals" id="vhitCanalGroup">${cBtns}</div></div>
            <div class="field">
              <label><span>VOR Kazancı (Gain)</span><span id="vhitGainLbl">${this.state.vorGain.toFixed(2)}</span></label>
              <input id="vhitGainRange" type="range" min="0.00" max="1.20" step="0.02" value="${this.state.vorGain.toFixed(2)}" />
            </div>
            <div class="field">
              <label><span>Baş Savurma Pik Hızı</span><span id="vhitHeadLbl">${this.state.peakHead} °/sn</span></label>
              <input id="vhitHeadRange" type="range" min="130" max="300" step="5" value="${this.state.peakHead}" />
            </div>
            <div class="field"><label>Catch-up Sakkad Profili</label><div class="seg-group" id="vhitSacGroup">${sBtns}</div></div>
            <div class="field"><label>Klinik Vaka Şablonları</label><div class="sud-vhit-presets" id="vhitPresetGroup">${pBtns}</div></div>
          </div>
          <div class="card">
            <h3>Baş Hızı vs. Göz Hızı Zaman Serisi (0–700 ms)</h3>
            <div class="sud-vhit-kpis">
              <div class="kpi-box"><div class="kpi-label">VOR Kazancı</div><div class="kpi-val" id="vhitKpiGain">${this.state.vorGain.toFixed(2)}</div></div>
              <div class="kpi-box"><div class="kpi-label">Sakkad Durumu</div><div class="kpi-val" id="vhitKpiSac">—</div></div>
              <div class="kpi-box"><div class="kpi-label">Klinik Yorum</div><div class="kpi-val" id="vhitKpiStat">—</div></div>
            </div>
            <div class="sud-vhit-svgbox" id="vhitSvgBox"></div>
            <div class="ai-note" id="vhitClinicalNote" style="margin-top:8px;">${PRESETS.normal.note}</div>
          </div>
        </div>
      `;
    }

    _bind() {
      const h = this.host;
      if (!h) return;
      h.querySelectorAll("#vhitCanalGroup [data-canal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.state.canal = btn.dataset.canal;
          this._refreshUI();
        });
      });
      h.querySelectorAll("#vhitSacGroup [data-sac]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.state.saccadeMode = btn.dataset.sac;
          this._refreshUI();
        });
      });
      h.querySelectorAll("#vhitPresetGroup [data-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = PRESETS[btn.dataset.preset];
          if (!p) return;
          this.state.presetId = p.id;
          this.state.canal = p.canal;
          this.state.vorGain = p.vorGain;
          this.state.peakHead = p.peakHead;
          this.state.saccadeMode = p.saccadeMode;
          const gr = h.querySelector("#vhitGainRange"); if (gr) gr.value = String(p.vorGain);
          const hr = h.querySelector("#vhitHeadRange"); if (hr) hr.value = String(p.peakHead);
          const nt = h.querySelector("#vhitClinicalNote"); if (nt) nt.textContent = p.note;
          this._refreshUI();
        });
      });
      h.querySelector("#vhitGainRange")?.addEventListener("input", (e) => {
        this.state.vorGain = Number(e.target.value);
        this._refreshUI();
      });
      h.querySelector("#vhitHeadRange")?.addEventListener("input", (e) => {
        this.state.peakHead = Number(e.target.value);
        this._refreshUI();
      });
    }

    _refreshUI() {
      const h = this.host;
      if (!h) return;
      const { canalObj, series } = this.compute();
      h.querySelectorAll("#vhitCanalGroup [data-canal]").forEach((b) => b.classList.toggle("active", b.dataset.canal === this.state.canal));
      h.querySelectorAll("#vhitSacGroup [data-sac]").forEach((b) => b.classList.toggle("active", b.dataset.sac === this.state.saccadeMode));
      h.querySelectorAll("#vhitPresetGroup [data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      const gLbl = h.querySelector("#vhitGainLbl"); if (gLbl) gLbl.textContent = series.gain.toFixed(2);
      const hLbl = h.querySelector("#vhitHeadLbl"); if (hLbl) hLbl.textContent = `${series.peakHead} °/sn`;
      const kG = h.querySelector("#vhitKpiGain"); if (kG) kG.textContent = series.gain.toFixed(2);
      const kS = h.querySelector("#vhitKpiSac"); if (kS) kS.textContent = series.sac.etiket;
      const kSt = h.querySelector("#vhitKpiStat"); if (kSt) kSt.textContent = `${canalObj.short} · ${series.statusKod}`;
      const svgBox = h.querySelector("#vhitSvgBox");
      if (svgBox) svgBox.innerHTML = renderVhitSvg(series, canalObj);
    }
  }

  global.SudVhitPro = new SudVhitPro();
  global.SudVhitEngine = { CANALS, PRESETS, resolveSaccadeProfile, buildVhitSeries, renderVhitSvg };
})(window);
