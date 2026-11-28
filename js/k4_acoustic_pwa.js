(function (global) {
  "use strict";

  class SudelojiK4AcousticPWA {
    constructor() {
      this.host = null;
      this.state = {
        aVol: 180, aDiam: 1.8, aLen: 4.0, aGain: 6.5,
        bVol: 75,  bDiam: 1.7, bLen: 3.5, bGain: 5.5,
        horn: 5.0, vent: 1.2, spiral: 3.5,
      };
    }

    mount(el) {
      if (!el) return;
      this.host = el;
      this.host.innerHTML = `
        <div class="grid-2" style="align-items:start;">
          <div class="card">
            <h3>K4 — Pasif Akustik Mercek (TÜRKPATENT 2026/018596)</h3>
            <div class="ai-note" style="margin-bottom:7px;">
              Buluş Sahipleri: <strong>Ümit Cengiz &amp; Sude Cengiz</strong> · Monolitik kanal mimarisi: 40/40R Horn, 41A/41B Helmholtz rezonatörleri, 50 Spiral Bas Labirenti, 51 Vent, 60 Orta Kanal ve 70 Çıkış.
            </div>
            <div style="display:grid; gap:7px;">
              <div class="mini-box">
                <strong>41A Birincil Helmholtz Rezonatörü (<span id="k4pFreqA">—</span> Hz)</strong>
                <div class="k4p-sliders">
                  <div class="field" style="margin:0;"><label><span>Hacim V</span><span id="k4pAVolL">180 mm³</span></label><input id="k4pAVol" type="range" min="30" max="420" step="5" value="180" /></div>
                  <div class="field" style="margin:0;"><label><span>Boyun d</span><span id="k4pADiamL">1.8 mm</span></label><input id="k4pADiam" type="range" min="0.8" max="3.4" step="0.1" value="1.8" /></div>
                  <div class="field" style="margin:0;"><label><span>Uzunluk L</span><span id="k4pALenL">4.0 mm</span></label><input id="k4pALen" type="range" min="1.5" max="9.0" step="0.5" value="4.0" /></div>
                  <div class="field" style="margin:0;"><label><span>Kazanç</span><span id="k4pAGainL">6.5 dB</span></label><input id="k4pAGain" type="range" min="0" max="14" step="0.5" value="6.5" /></div>
                </div>
              </div>
              <div class="mini-box">
                <strong>41B İkincil Helmholtz Rezonatörü (<span id="k4pFreqB">—</span> Hz)</strong>
                <div class="k4p-sliders">
                  <div class="field" style="margin:0;"><label><span>Hacim V</span><span id="k4pBVolL">75 mm³</span></label><input id="k4pBVol" type="range" min="25" max="320" step="5" value="75" /></div>
                  <div class="field" style="margin:0;"><label><span>Boyun d</span><span id="k4pBDiamL">1.7 mm</span></label><input id="k4pBDiam" type="range" min="0.8" max="3.4" step="0.1" value="1.7" /></div>
                  <div class="field" style="margin:0;"><label><span>Uzunluk L</span><span id="k4pBLenL">3.5 mm</span></label><input id="k4pBLen" type="range" min="1.5" max="9.0" step="0.5" value="3.5" /></div>
                  <div class="field" style="margin:0;"><label><span>Kazanç</span><span id="k4pBGainL">5.5 dB</span></label><input id="k4pBGain" type="range" min="0" max="14" step="0.5" value="5.5" /></div>
                </div>
              </div>
              <div class="mini-box">
                <strong>40/40R Horn · 50 Spiral Labirent · 51 Vent</strong>
                <div class="slider-trio">
                  <div class="field" style="margin:0;"><label><span>40 Horn</span><span id="k4pHornL">+5.0 dB</span></label><input id="k4pHorn" type="range" min="0" max="12" step="0.5" value="5.0" /></div>
                  <div class="field" style="margin:0;"><label><span>50 Spiral</span><span id="k4pSpiralL">+3.5 dB</span></label><input id="k4pSpiral" type="range" min="0" max="8" step="0.5" value="3.5" /></div>
                  <div class="field" style="margin:0;"><label><span>51 Vent</span><span id="k4pVentL">1.2 mm</span></label><input id="k4pVent" type="range" min="0" max="3.0" step="0.2" value="1.2" /></div>
                </div>
              </div>
            </div>
          </div>

          <div class="card">
            <h3>Canlı REM / REIG Frekans Tepkisi (250 Hz – 8 kHz)</h3>
            <canvas id="k4pCanvas" width="540" height="230" style="width:100%; height:220px; border-radius:10px; background:var(--panel); border:1px solid var(--border); display:block;"></canvas>
            <div class="kpi-grid" style="margin-top:8px;">
              <div class="kpi-box"><div class="kpi-label">41A Rezonans</div><div id="k4pKpiA" class="kpi-val">—</div></div>
              <div class="kpi-box"><div class="kpi-label">41B Rezonans</div><div id="k4pKpiB" class="kpi-val">—</div></div>
              <div class="kpi-box"><div class="kpi-label">2–4 kHz Konuşma</div><div id="k4pKpiSp" class="kpi-val">—</div></div>
              <div class="kpi-box"><div class="kpi-label">Oklüzyon (51 Vent)</div><div id="k4pKpiOc" class="kpi-val">—</div></div>
            </div>
            <div class="btn-row" style="margin-top:8px;">
              <button id="k4pPresetSpeech" class="btn primary" type="button">Konuşma Netliği (2–4 kHz)</button>
              <button id="k4pPresetPresby" class="btn ok" type="button">Presbiakuzi (Tiz Destek)</button>
              <button id="k4pPresetOpen" class="btn" type="button">Açık Vent (Doğal Ses)</button>
            </div>
          </div>
        </div>
      `;

      const bind = (id, key, lblId, suffix) => {
        const inp = this.host.querySelector("#" + id);
        const lbl = this.host.querySelector("#" + lblId);
        inp.addEventListener("input", () => {
          this.state[key] = parseFloat(inp.value);
          lbl.textContent = (suffix.startsWith("+") ? "+" : "") + this.state[key].toFixed(suffix.includes("mm³") ? 0 : 1) + suffix.replace("+", "");
          this._render();
        });
      };

      bind("k4pAVol", "aVol", "k4pAVolL", " mm³");
      bind("k4pADiam", "aDiam", "k4pADiamL", " mm");
      bind("k4pALen", "aLen", "k4pALenL", " mm");
      bind("k4pAGain", "aGain", "k4pAGainL", " dB");
      bind("k4pBVol", "bVol", "k4pBVolL", " mm³");
      bind("k4pBDiam", "bDiam", "k4pBDiamL", " mm");
      bind("k4pBLen", "bLen", "k4pBLenL", " mm");
      bind("k4pBGain", "bGain", "k4pBGainL", " dB");
      bind("k4pHorn", "horn", "k4pHornL", "+ dB");
      bind("k4pSpiral", "spiral", "k4pSpiralL", "+ dB");
      bind("k4pVent", "vent", "k4pVentL", " mm");

      const applyPreset = (p) => {
        Object.assign(this.state, p);
        const map = {
          k4pAVol: ["aVol", "k4pAVolL", " mm³", 0], k4pADiam: ["aDiam", "k4pADiamL", " mm", 1],
          k4pALen: ["aLen", "k4pALenL", " mm", 1], k4pAGain: ["aGain", "k4pAGainL", " dB", 1],
          k4pBVol: ["bVol", "k4pBVolL", " mm³", 0], k4pBDiam: ["bDiam", "k4pBDiamL", " mm", 1],
          k4pBLen: ["bLen", "k4pBLenL", " mm", 1], k4pBGain: ["bGain", "k4pBGainL", " dB", 1],
          k4pHorn: ["horn", "k4pHornL", "+ dB", 1], k4pSpiral: ["spiral", "k4pSpiralL", "+ dB", 1],
          k4pVent: ["vent", "k4pVentL", " mm", 1],
        };
        Object.entries(map).forEach(([id, [k, lid, suf, dec]]) => {
          this.host.querySelector("#" + id).value = this.state[k];
          this.host.querySelector("#" + lid).textContent = (suf.startsWith("+") ? "+" : "") + this.state[k].toFixed(dec) + suf.replace("+", "");
        });
        this._render();
      };

      this.host.querySelector("#k4pPresetSpeech").addEventListener("click", () => applyPreset({ aVol: 165, aDiam: 1.9, aLen: 3.8, aGain: 7.5, bVol: 70, bDiam: 1.8, bLen: 3.2, bGain: 6.5, horn: 6.0, spiral: 3.0, vent: 1.2 }));
      this.host.querySelector("#k4pPresetPresby").addEventListener("click", () => applyPreset({ aVol: 110, aDiam: 2.1, aLen: 3.0, aGain: 7.0, bVol: 45, bDiam: 2.0, bLen: 2.5, bGain: 9.0, horn: 9.5, spiral: 2.0, vent: 1.8 }));
      this.host.querySelector("#k4pPresetOpen").addEventListener("click", () => applyPreset({ aVol: 190, aDiam: 1.8, aLen: 4.0, aGain: 5.5, bVol: 80, bDiam: 1.7, bLen: 3.5, bGain: 5.0, horn: 4.5, spiral: 2.5, vent: 2.4 }));

      this._render();
    }

    _helmholtzHz(volMm3, diamMm, lenMm) {
      const c = 343000;
      const area = Math.PI * Math.pow(diamMm / 2, 2);
      const leff = lenMm + 0.85 * diamMm;
      return Math.round((c / (2 * Math.PI)) * Math.sqrt(area / (volMm3 * leff)));
    }

    _gainAt(freq, fA, fB) {
      const s = this.state;
      const gA = s.aGain * Math.exp(-0.5 * Math.pow(Math.log2(freq / fA) / 0.36, 2));
      const gB = s.bGain * Math.exp(-0.5 * Math.pow(Math.log2(freq / fB) / 0.34, 2));
      const gHorn = freq > 1500 ? s.horn * Math.min(1, Math.log2(freq / 1500) / 2.2) : 0;
      const gSpiral = s.spiral * Math.exp(-0.5 * Math.pow(Math.log2(freq / 520) / 0.65, 2));
      const ventCut = freq < 750 ? -s.vent * 2.8 * Math.max(0, (750 - freq) / 500) : 0;
      return gA + gB + gHorn + gSpiral + ventCut;
    }

    _render() {
      const s = this.state;
      const fA = this._helmholtzHz(s.aVol, s.aDiam, s.aLen);
      const fB = this._helmholtzHz(s.bVol, s.bDiam, s.bLen);
      this.host.querySelector("#k4pFreqA").textContent = fA;
      this.host.querySelector("#k4pFreqB").textContent = fB;
      this.host.querySelector("#k4pKpiA").textContent = `${fA} Hz`;
      this.host.querySelector("#k4pKpiB").textContent = `${fB} Hz`;
      const spAvg = ((this._gainAt(2000, fA, fB) + this._gainAt(3000, fA, fB) + this._gainAt(4000, fA, fB)) / 3).toFixed(1);
      this.host.querySelector("#k4pKpiSp").textContent = `${Number(spAvg) >= 0 ? "+" : ""}${spAvg} dB`;
      this.host.querySelector("#k4pKpiOc").textContent = s.vent >= 1.8 ? "Düşük (Açık)" : s.vent >= 1.0 ? "Dengeli" : "Kapalı";

      const cv = this.host.querySelector("#k4pCanvas");
      const ctx = cv.getContext("2d");
      const W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);

      const padL = 38, padR = 14, padT = 16, padB = 26;
      const freqs = [250, 500, 1000, 2000, 4000, 8000];
      const fx = (f) => padL + ((Math.log2(f) - Math.log2(200)) / (Math.log2(8500) - Math.log2(200))) * (W - padL - padR);
      const gy = (db) => padT + ((24 - db) / 34) * (H - padT - padB);

      ctx.strokeStyle = "rgba(130,130,140,0.22)";
      ctx.lineWidth = 1;
      [-5, 0, 5, 10, 15, 20].forEach((db) => {
        const y = gy(db);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
        ctx.fillStyle = "#7a7078"; ctx.font = "10px Segoe UI";
        ctx.fillText(`${db > 0 ? "+" : ""}${db}`, 6, y + 3);
      });
      freqs.forEach((f) => {
        const x = fx(f);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke();
        ctx.fillStyle = "#7a7078"; ctx.font = "10px Segoe UI";
        ctx.fillText(f >= 1000 ? `${f / 1000}k` : String(f), x - 8, H - 8);
      });

      // NAL-NL2 Referans Hedef Egrisi (kesikli)
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#2d6f82";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const targetPts = [[250, 1], [500, 4], [1000, 8], [2000, 12], [4000, 14], [8000, 11]];
      targetPts.forEach(([f, db], i) => {
        const x = fx(f), y = gy(db);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Pasif Akustik Mercek Kazanc Egrisi
      ctx.strokeStyle = "#8c2d3e";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const f = 200 * Math.pow(8500 / 200, i / 90);
        const db = Math.max(-9, Math.min(23, this._gainAt(f, fA, fB)));
        const x = fx(f), y = gy(db);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = "#8c2d3e"; ctx.font = "11px Segoe UI";
      ctx.fillText("— Mercek Tepkisi", padL + 8, padT + 11);
      ctx.fillStyle = "#2d6f82";
      ctx.fillText("- - REM Konuşma Hedefi", padL + 118, padT + 11);
    }
  }

  global.SudelojiK4AcousticPWA = SudelojiK4AcousticPWA;
})(window);
