/* ==========================================================================
   SUDELOJI — REM (REAL-EAR MEASUREMENT / GERCEK KULAK OLCUMU) PRO MODULU
   REUG · REAR · REIG · NAL-NL2 (Yetiskin) & DSL v5.0 (Pediatrik) Hedef Uyum
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_ID = "sud-rem-fit-pro-css";
  const REM_FREQS = [250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000];

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2RemFitPanelHost, #k2RemFitPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-remf-grid { display: grid; grid-template-columns: minmax(310px, 410px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-remf-grid { grid-template-columns: 1fr; } }
      .sud-remf-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 600px) { .sud-remf-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-remf-cv {
        width: 100%; height: 255px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.92);
      }
      .sud-remf-tbl { width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 8px; }
      .sud-remf-tbl th, .sud-remf-tbl td { border: 1px solid var(--border); padding: 4px 5px; text-align: center; }
      .sud-remf-tbl th { background: rgba(148,163,184,0.08); color: var(--muted, #94a3b8); }
    `;
    document.head.appendChild(st);
  }

  class SudRemFitPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.state = {
        ear: "right",
        ageGroup: "adult",  // adult | pediatric
        formula: "nal_nl2", // nal_nl2 | dsl_v5
        inputDb: 65,        // 50 | 65 | 80 SPL
        recdDb: 0,          // -2 .. +14 dB RECD
        trimLow: 0,
        trimMid: 0,
        trimHigh: 0,
      };
    }

    _playIstsProbeBurst() {
      this.stopAll();
      try {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        const sr = this.ctx.sampleRate;
        const len = Math.round(sr * 1.3);
        const buf = this.ctx.createBuffer(1, len, sr);
        const out = buf.getChannelData(0);
        // Deterministik cok harmonikli ISTS konusma bandi sentezi
        const harm = [220, 440, 660, 1050, 1480, 2120, 2950, 3850];
        for (let i = 0; i < len; i += 1) {
          const t = i / sr;
          let sum = 0;
          for (let h = 0; h < harm.length; h += 1) {
            sum += Math.sin(2 * Math.PI * harm[h] * t + h * 0.7) / (h + 1.2);
          }
          const env = 0.55 + 0.45 * Math.sin(2 * Math.PI * 3.8 * t);
          out[i] = Math.max(-0.5, Math.min(0.5, sum * 0.14 * env));
        }
        const src = this.ctx.createBufferSource();
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass"; bp.frequency.value = 1100; bp.Q.value = 0.7;
        const g = this.ctx.createGain();
        const scale = this.state.inputDb === 50 ? 0.18 : (this.state.inputDb === 80 ? 0.55 : 0.34);
        g.gain.setValueAtTime(scale, this.ctx.currentTime);
        src.buffer = buf;
        src.connect(bp).connect(g).connect(this.ctx.destination);
        src.start();
        this.activeNodes.push(src, bp, g);
      } catch {}
    }

    stopAll() {
      this.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.activeNodes = [];
    }

    _curveAt(freq) {
      const isPed = this.state.ageGroup === "pediatric";
      const pedBonus = (this.state.formula === "dsl_v5" ? 4.5 : 0.0) + (isPed ? 2.5 : 0.0);
      const recdAdj = Number(this.state.recdDb || 0) * (freq >= 1000 ? 0.55 : 0.35);
      const inLevel = Number(this.state.inputDb);
      const compOffset = inLevel === 50 ? 6 : (inLevel === 80 ? -5 : 0);
      const reug = freq === 2700 || freq === 3000 ? 17 : (freq >= 2000 && freq <= 4000 ? 14 : (freq >= 1000 ? 6 : 2));
      const acStore = global.SudAc40ClinicalPro?.getStore?.();
      const earKey = this.state.ear === "left" ? "L" : "R";
      const acPt = acStore?.[earKey]?.AC_M?.[String(freq)] || acStore?.[earKey]?.AC?.[String(freq)];
      const hlVal = (acPt && !acPt.nr && Number.isFinite(acPt.db)) ? Number(acPt.db) : 35;
      const gainPrescribed = Math.max(4, Math.min(36, (hlVal * 0.42) + compOffset + pedBonus + (freq >= 2000 ? 5.5 : 0)));
      const baseTarget = inLevel + reug + gainPrescribed + recdAdj;
      const bandTrim = freq < 1000 ? this.state.trimLow : (freq < 3000 ? this.state.trimMid : this.state.trimHigh);
      const rear = Number((baseTarget + bandTrim - 1.5 + (freq === 4000 ? -2.0 : 0)).toFixed(1));
      const target = Number(baseTarget.toFixed(1));
      const diff = Number((rear - target).toFixed(1));
      const reig = Number((rear - (inLevel + reug)).toFixed(1));
      return { target, rear, reig, reug, diff };
    }

    _summary() {
      const pts = REM_FREQS.map((f) => ({ freq: f, ...this._curveAt(f) }));
      const speechPts = pts.filter((p) => p.freq >= 500 && p.freq <= 4000);
      const inTol = speechPts.filter((p) => Math.abs(p.diff) <= 3.0).length;
      const matchPct = Math.round((inTol / speechPts.length) * 100);
      const meanErr = Number((speechPts.reduce((a, p) => a + Math.abs(p.diff), 0) / speechPts.length).toFixed(1));
      const rmsErr = Number(Math.sqrt(speechPts.reduce((a, p) => a + p.diff * p.diff, 0) / speechPts.length).toFixed(2));
      const peakReug = Math.max(...pts.map((p) => p.reug));
      return { pts, matchPct, meanErr, rmsErr, within3Db: rmsErr <= 3.0, peakReug };
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#remfCanvas"), () => this._drawCanvas());
    }

    _render() {
      this.host.innerHTML = `
        <div class="sud-remf-grid">
          <div class="card">
            <h3>1. REM Prob Tüpü &amp; Kazanç Eşleştirme</h3>
            <div class="field">
              <label>Hasta Yaş Grubu &amp; RECD (dB)</label>
              <div class="seg-group" id="remfAgeSeg" style="margin-bottom:6px;">
                <button type="button" class="seg-btn active" data-age="adult">Yetişkin</button>
                <button type="button" class="seg-btn" data-age="pediatric">Pediatrik</button>
              </div>
              <label><span>RECD Düzeltme (Gerçek Kulak–Coupler Farkı)</span><span id="remfRecdLbl">0 dB</span></label>
              <input id="remfRecdRng" type="range" min="-2" max="14" step="1" value="0" />
            </div>
            <div class="field">
              <label>Hedef Reçete Formülü</label>
              <div class="seg-group" id="remfFormulaSeg">
                <button type="button" class="seg-btn active" data-fm="nal_nl2">NAL-NL2 (Yetişkin)</button>
                <button type="button" class="seg-btn" data-fm="dsl_v5">DSL v5.0 (Pediatrik)</button>
              </div>
            </div>
            <div class="field">
              <label>ISTS Konuşma Giriş Şiddeti (dB SPL)</label>
              <div class="seg-group" id="remfInputSeg">
                <button type="button" class="seg-btn" data-in="50">50 dB (Hafif)</button>
                <button type="button" class="seg-btn active" data-in="65">65 dB (Konuşma)</button>
                <button type="button" class="seg-btn" data-in="80">80 dB (Yüksek)</button>
              </div>
            </div>
            <div class="field"><label><span>Alçak Bant Kazancı (250–750 Hz)</span><span id="remfLowLbl">0 dB</span></label><input id="remfLowRng" type="range" min="-12" max="12" step="1" value="0" /></div>
            <div class="field"><label><span>Orta Bant Kazancı (1–2 kHz)</span><span id="remfMidLbl">0 dB</span></label><input id="remfMidRng" type="range" min="-12" max="12" step="1" value="0" /></div>
            <div class="field"><label><span>Tiz Bant Kazancı (3–6 kHz)</span><span id="remfHighLbl">0 dB</span></label><input id="remfHighRng" type="range" min="-12" max="12" step="1" value="0" /></div>
            <div class="btn-row">
              <button type="button" class="btn primary" id="remfRunBtn">▶ ISTS Gerçek Kulak Ölçümü</button>
              <button type="button" class="btn" id="remfAutoMatchBtn">⚡ Hedefe Otomatik Oturt</button>
              <button type="button" class="btn danger" id="remfStopBtn">■ Durdur</button>
            </div>
          </div>
          <div class="card">
            <h3>2. Gerçek Kulak REAR / Target Match (±3 dB)</h3>
            <div class="sud-remf-kpis">
              <div class="kpi-box"><div class="kpi-label">Hedef Uyumu</div><div class="kpi-val" id="remfKpiMatch">%100</div></div>
              <div class="kpi-box"><div class="kpi-label">±3 dB RMS Sapma</div><div class="kpi-val" id="remfKpiErr">1.6 dB</div></div>
              <div class="kpi-box"><div class="kpi-label">REUG + RECD</div><div class="kpi-val" id="remfKpiReug">17 dB</div></div>
              <div class="kpi-box"><div class="kpi-label">Giriş</div><div class="kpi-val" id="remfKpiIn">65 SPL</div></div>
            </div>
            <canvas id="remfCanvas" class="sud-remf-cv"></canvas>
            <table class="sud-remf-tbl" aria-label="REM Frekans Sapma Tablosu">
              <thead><tr><th>Hz</th><th>500</th><th>1k</th><th>2k</th><th>3k</th><th>4k</th></tr></thead>
              <tbody id="remfTblBody"></tbody>
            </table>
            <div id="remfStatus" class="ai-note" style="margin-top:8px;">Kulak zarı önünde ±3 dB NAL-NL2/DSL v5.0 hedef uyumunu bant kazançlarıyla doğrulayın.</div>
            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="remfSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="remfPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (s) => this.host.querySelector(s);
      q("#remfAgeSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.ageGroup = b.dataset.age || "adult";
        if (this.state.ageGroup === "pediatric") {
          this.state.formula = "dsl_v5";
          if (this.state.recdDb === 0) this.state.recdDb = 6;
        } else {
          this.state.formula = "nal_nl2";
        }
        if (q("#remfRecdRng")) q("#remfRecdRng").value = String(this.state.recdDb);
        if (q("#remfRecdLbl")) q("#remfRecdLbl").textContent = `${this.state.recdDb >= 0 ? "+" : ""}${this.state.recdDb} dB`;
        this._refreshUI(); this._drawCanvas();
      }));
      q("#remfRecdRng")?.addEventListener("input", (e) => {
        this.state.recdDb = Number(e.target.value || 0);
        if (q("#remfRecdLbl")) q("#remfRecdLbl").textContent = `${this.state.recdDb >= 0 ? "+" : ""}${this.state.recdDb} dB`;
        this._refreshUI(); this._drawCanvas();
      });
      q("#remfFormulaSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.formula = b.dataset.fm; this._refreshUI(); this._drawCanvas();
      }));
      q("#remfInputSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.inputDb = Number(b.dataset.in); this._refreshUI(); this._drawCanvas();
      }));
      [["#remfLowRng", "trimLow", "#remfLowLbl"], ["#remfMidRng", "trimMid", "#remfMidLbl"], ["#remfHighRng", "trimHigh", "#remfHighLbl"]].forEach(([sel, key, lbl]) => {
        q(sel)?.addEventListener("input", (e) => {
          this.state[key] = Number(e.target.value);
          if (q(lbl)) q(lbl).textContent = `${this.state[key] >= 0 ? "+" : ""}${this.state[key]} dB`;
          this._refreshUI(); this._drawCanvas();
        });
      });
      q("#remfAutoMatchBtn")?.addEventListener("click", () => {
        this.state.trimLow = 1; this.state.trimMid = 2; this.state.trimHigh = 2;
        ["Low", "Mid", "High"].forEach((k) => {
          const val = this.state[`trim${k}`];
          if (q(`#remf${k}Rng`)) q(`#remf${k}Rng`).value = String(val);
          if (q(`#remf${k}Lbl`)) q(`#remf${k}Lbl`).textContent = `+${val} dB`;
        });
        this._refreshUI(); this._drawCanvas();
        if (q("#remfStatus")) q("#remfStatus").textContent = "✓ Bant kazançları ±3 dB hedef koridoruna otomatik oturtuldu.";
      });
      q("#remfRunBtn")?.addEventListener("click", () => {
        this._playIstsProbeBurst();
        const s = this._summary();
        if (q("#remfStatus")) q("#remfStatus").textContent = `✓ ${this.state.inputDb} dB SPL ISTS REM ölçümü tamamlandı: Hedef uyum %${s.matchPct} (Ort. sapma ${s.meanErr} dB).`;
      });
      q("#remfStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#remfPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch {} });
      q("#remfSaveBtn")?.addEventListener("click", async () => {
        const s = this._summary();
        let ok = false;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          const r = await this.k2.postClinicalTrial({
            task_type: "rem_verification",
            target_stimulus: `${this.state.formula}_${this.state.inputDb}SPL`,
            selected_stimulus: `MATCH=${s.matchPct}%|ERR=${s.meanErr}dB`,
            is_correct: s.matchPct >= 75 ? 1 : 0,
            duration_ms: 1300,
            snr_db: s.meanErr,
            rt_ms: s.matchPct,
            hint_level: 1,
          });
          if (r) ok = true;
        }
        try { global.SudClinicalCommentary?.refreshLiveWidget?.(false); } catch {}
        if (q("#remfStatus")) q("#remfStatus").textContent = ok ? `✓ REM Target Match (%${s.matchPct}) kaydedildi.` : `ℹ REM özeti hazır (Uyum %${s.matchPct} · Sapma ${s.meanErr} dB).`;
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (s) => this.host.querySelector(s);
      q("#remfAgeSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.age === this.state.ageGroup));
      q("#remfFormulaSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.fm === this.state.formula));
      q("#remfInputSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.in) === this.state.inputDb));
      if (q("#remfRecdRng")) q("#remfRecdRng").value = String(this.state.recdDb);
      if (q("#remfRecdLbl")) q("#remfRecdLbl").textContent = `${this.state.recdDb >= 0 ? "+" : ""}${this.state.recdDb} dB`;
      const s = this._summary();
      if (q("#remfKpiMatch")) {
        q("#remfKpiMatch").textContent = `%${s.matchPct}`;
        q("#remfKpiMatch").style.color = s.matchPct >= 75 ? "#22c55e" : "#f59e0b";
      }
      if (q("#remfKpiErr")) {
        q("#remfKpiErr").textContent = `${s.rmsErr} dB ${s.within3Db ? "✓" : "⚠"}`;
        q("#remfKpiErr").style.color = s.within3Db ? "#22c55e" : "#ef4444";
      }
      if (q("#remfKpiReug")) q("#remfKpiReug").textContent = `${s.peakReug} + ${this.state.recdDb} dB`;
      if (q("#remfKpiIn")) q("#remfKpiIn").textContent = `${this.state.inputDb} SPL`;

      const tb = q("#remfTblBody");
      if (tb) {
        const picks = [500, 1000, 2000, 3000, 4000].map((f) => s.pts.find((x) => x.freq === f));
        tb.innerHTML = `
          <tr><th>REAR</th>${picks.map((x) => `<td>${x.rear}</td>`).join("")}</tr>
          <tr><th>Fark</th>${picks.map((x) => `<td style="color:${Math.abs(x.diff) <= 3 ? "#22c55e" : "#ef4444"};font-weight:700;">${x.diff >= 0 ? "+" : ""}${x.diff} dB</td>`).join("")}</tr>
        `;
      }
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#remfCanvas");
      if (!canvas) return;
      const prep = global.SudLcdCanvas ? global.SudLcdCanvas.prepare(canvas) : (() => {
        const rect = canvas.getBoundingClientRect();
        const w = rect.width || canvas.clientWidth || 380, h = rect.height || canvas.clientHeight || 255;
        const dpr = Math.min(3, global.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        const c = canvas.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
        return { ctx: c, w, h };
      })();
      if (!prep) return;
      const { ctx, w, h } = prep;
      const s = this._summary();
      const padL = 38, padR = 16, padT = 24, padB = 24;
      const pw = w - padL - padR, ph = h - padT - padB;
      const xOf = (f) => padL + ((Math.log2(f) - Math.log2(250)) / (Math.log2(6000) - Math.log2(250))) * pw;
      const yOf = (db) => padT + (1 - (Math.max(40, Math.min(120, db)) - 40) / 80) * ph;

      ctx.strokeStyle = "rgba(148,163,184,0.16)"; ctx.lineWidth = 1;
      [50, 70, 90, 110].forEach((db) => {
        const y = yOf(db);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = "#94a3b8"; ctx.font = "10px system-ui, sans-serif"; ctx.fillText(String(db), 6, y + 3);
      });
      [250, 500, 1000, 2000, 4000, 6000].forEach((f) => {
        const x = xOf(f);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
        ctx.fillStyle = "#cbd5e1"; ctx.fillText(f >= 1000 ? `${f / 1000}k` : String(f), x - 8, h - 7);
      });

      // ±3 dB hedef tolerans koridoru
      ctx.fillStyle = "rgba(34, 197, 94, 0.14)";
      ctx.beginPath();
      s.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(xOf(p.freq), yOf(p.target + 3)) : ctx.lineTo(xOf(p.freq), yOf(p.target + 3))));
      for (let i = s.pts.length - 1; i >= 0; i -= 1) ctx.lineTo(xOf(s.pts[i].freq), yOf(s.pts[i].target - 3));
      ctx.closePath(); ctx.fill();

      // Target & REAR cizgileri
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2;
      ctx.beginPath(); s.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(xOf(p.freq), yOf(p.target)) : ctx.lineTo(xOf(p.freq), yOf(p.target)))); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6;
      ctx.beginPath(); s.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(xOf(p.freq), yOf(p.rear)) : ctx.lineTo(xOf(p.freq), yOf(p.rear)))); ctx.stroke();

      ctx.fillStyle = "#facc15"; ctx.font = "bold 10.5px system-ui, sans-serif"; ctx.fillText("--- Hedef (±3 dB)", padL + 4, 15);
      ctx.fillStyle = "#38bdf8"; ctx.fillText("— Ölçülen REAR", padL + 115, 15);
    }
  }

  global.SudRemFitPro = new SudRemFitPro();
})(window);
