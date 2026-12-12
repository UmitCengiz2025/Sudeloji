/* ==========================================================================
   SUDELOJI — VEMP (cVEMP / oVEMP) & ECochG ELEKTROFIZYOLOJI PRO MODULU
   Sakkul (P13-N23) · Utrikul (N10-P15) · Meniere Hidrops (SP/AP Orani)
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_ID = "sud-vemp-ecochg-css";

  const VEMP_PRESETS = {
    normal: {
      id: "normal",
      btnLabel: "Normal · P13/N23 Simetrik & SP/AP 0.24",
      p13Ms: 13.4, n23Ms: 22.8, ampUv: 145, iarPct: 12, spAp: 0.24, threshDb: 85,
      note: "Servikal/oküler VEMP latans ve amplitüd asimetrisi normal (IAR ≤%35); ECochG SP/AP=0.24 ile hidrops bulgusu saptanmamıştır.",
    },
    meniere: {
      id: "meniere",
      btnLabel: "Menière Hidrops · ECochG SP/AP = 0.58",
      p13Ms: 14.2, n23Ms: 24.1, ampUv: 82, iarPct: 38, spAp: 0.58, threshDb: 95,
      note: "Yüksek SP/AP oranı (0.58 ≥ 0.45 sınırı) koklear/endolenfatik hidropsu desteklemektedir; cVEMP amplitüdü baskılanmıştır.",
    },
    scds: {
      id: "scds",
      btnLabel: "SCDS (Üst Kanal Dehisansı) · Düşük Eşik 65 dB",
      p13Ms: 12.1, n23Ms: 20.6, ampUv: 295, iarPct: 44, spAp: 0.36, threshDb: 65,
      note: "Anormal derecede yüksek VEMP amplitüdü (295 µV) ve 65 dB nHL düşük uyaran eşiği: Superior Semisirküler Kanal Dehisansı açısından yüksek çözünürlüklü BT önerilir.",
    },
    unilat_loss: {
      id: "unilat_loss",
      btnLabel: "Unilateral Sakküler Kayıp · IAR %52",
      p13Ms: 16.5, n23Ms: 26.2, ampUv: 36, iarPct: 52, spAp: 0.26, threshDb: 100,
      note: "İnteraural Amplitüd Asimetri Oranı (IAR = %52 > %35 sınır) etkilenen kulakta inferior vestibüler sinir / sakkül hipofonksiyonunu gösterir.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2VempPanelHost, #k2VempPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-vemp-grid { display: grid; grid-template-columns: minmax(310px, 410px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-vemp-grid { grid-template-columns: 1fr; } }
      .sud-vemp-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-vemp-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600; cursor: pointer; text-align: left;
      }
      .sud-vemp-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-vemp-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 580px) { .sud-vemp-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-vemp-cv {
        width: 100%; height: 245px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.92);
      }
      .sud-emg-bar { height: 10px; border-radius: 999px; background: rgba(148,163,184,0.2); overflow: hidden; margin-top: 4px; }
      .sud-emg-fill { height: 100%; background: linear-gradient(90deg, #22c55e, #38bdf8); transition: width 0.15s ease; }
    `;
    document.head.appendChild(st);
  }

  class SudVempEcochgPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.rafId = 0;
      this.state = {
        mode: "cvemp", // cvemp | ovemp | ecochg
        ear: "right",
        presetId: "normal",
        stimDb: 95,
        emgUv: 90,
        sweeping: false,
        progress: 1,
      };
    }

    _playBurstCue() {
      this.stopAll();
      try {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        const now = this.ctx.currentTime;
        for (let i = 0; i < 4; i += 1) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.frequency.setValueAtTime(this.state.mode === "ecochg" ? 2000 : 500, now + i * 0.22);
          g.gain.setValueAtTime(0.0001, now + i * 0.22);
          g.gain.linearRampToValueAtTime(0.045, now + i * 0.22 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.09);
          osc.connect(g).connect(this.ctx.destination);
          osc.start(now + i * 0.22);
          osc.stop(now + i * 0.22 + 0.10);
          this.activeNodes.push(osc, g);
        }
      } catch {}
    }

    stopAll() {
      if (this.rafId) { global.cancelAnimationFrame(this.rafId); this.rafId = 0; }
      this.state.sweeping = false;
      this.activeNodes.forEach((n) => { try { if (n.stop) n.stop(); } catch {} try { n.disconnect(); } catch {} });
      this.activeNodes = [];
      if (this.host) { this._refreshUI(); this._drawCanvas(); }
    }

    startAcquisition() {
      this._playBurstCue();
      this.state.sweeping = true;
      this.state.progress = 0;
      const t0 = performance.now();
      const dur = 1200;
      const tick = (now) => {
        if (!this.state.sweeping) return;
        const p = Math.min(1, (now - t0) / dur);
        this.state.progress = p;
        this._drawCanvas();
        if (p < 1) {
          this.rafId = global.requestAnimationFrame(tick);
        } else {
          this.state.sweeping = false;
          this.rafId = 0;
          const pr = VEMP_PRESETS[this.state.presetId] || VEMP_PRESETS.normal;
          const st = this.host?.querySelector("#vempStatus");
          if (st) st.textContent = `✓ ${this.state.mode.toUpperCase()} çekimi tamamlandı (P13 ${pr.p13Ms} ms · IAR %${pr.iarPct} · SP/AP ${pr.spAp}).`;
        }
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#vempCanvas"), () => this._drawCanvas());
    }

    _render() {
      const pHtml = Object.values(VEMP_PRESETS).map((p) =>
        `<button type="button" class="sud-vemp-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");
      this.host.innerHTML = `
        <div class="sud-vemp-grid">
          <div class="card">
            <h3>1. VEMP / ECochG Protokolü &amp; EMG Kası</h3>
            <div class="field">
              <label>Test Modülü</label>
              <div class="seg-group" id="vempModeSeg">
                <button type="button" class="seg-btn active" data-mode="cvemp">cVEMP (Sakkül)</button>
                <button type="button" class="seg-btn" data-mode="ovemp">oVEMP (Utrikül)</button>
                <button type="button" class="seg-btn" data-mode="ecochg">ECochG (SP/AP)</button>
              </div>
            </div>
            <div class="field">
              <label><span>Uyaran Şiddeti (500 Hz Tone Burst / Klik)</span><span id="vempDbLbl">95 dB nHL</span></label>
              <input id="vempDbRng" type="range" min="65" max="100" step="5" value="95" />
            </div>
            <div class="field">
              <label><span>SCM Kas Tonusu (Hedef 50–150 µV)</span><span id="vempEmgLbl">90 µV</span></label>
              <input id="vempEmgRng" type="range" min="20" max="160" step="5" value="90" />
              <div class="sud-emg-bar"><div class="sud-emg-fill" id="vempEmgFill" style="width:56%;"></div></div>
            </div>
            <div class="field"><label>Klinik Olgu Profili</label><div class="sud-vemp-presets" id="vempPresetBtns">${pHtml}</div></div>
            <div class="btn-row">
              <button type="button" class="btn primary" id="vempRunBtn">▶ Kaydı Başlat (200 Sweep)</button>
              <button type="button" class="btn danger" id="vempStopBtn">■ Durdur</button>
            </div>
          </div>
          <div class="card">
            <h3>2. Ortalama Potansiyel Trasesi &amp; Tanı Parametreleri</h3>
            <div class="sud-vemp-kpis">
              <div class="kpi-box"><div class="kpi-label">P13 / N23 Latans</div><div class="kpi-val" id="vempKpiLat">13.4 / 22.8</div></div>
              <div class="kpi-box"><div class="kpi-label">IAR Asimetri</div><div class="kpi-val" id="vempKpiIar">%12</div></div>
              <div class="kpi-box"><div class="kpi-label">ECochG SP/AP</div><div class="kpi-val" id="vempKpiSpAp">0.24</div></div>
              <div class="kpi-box"><div class="kpi-label">VEMP Eşiği</div><div class="kpi-val" id="vempKpiThr">85 dB</div></div>
            </div>
            <canvas id="vempCanvas" class="sud-vemp-cv"></canvas>
            <div id="vempClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="vempStatus" class="ai-note" style="margin-top:6px;">SCM kasılmasını 50–150 µV yeşil aralıkta tutarak 500 Hz tone-burst VEMP/ECochG kaydı alabilirsiniz.</div>
            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="vempSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="vempPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (s) => this.host.querySelector(s);
      q("#vempModeSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.mode = b.dataset.mode; this._refreshUI(); this._drawCanvas();
      }));
      q("#vempDbRng")?.addEventListener("input", (e) => {
        this.state.stimDb = Number(e.target.value);
        if (q("#vempDbLbl")) q("#vempDbLbl").textContent = `${this.state.stimDb} dB nHL`;
        this._drawCanvas();
      });
      q("#vempEmgRng")?.addEventListener("input", (e) => {
        this.state.emgUv = Number(e.target.value);
        if (q("#vempEmgLbl")) q("#vempEmgLbl").textContent = `${this.state.emgUv} µV`;
        if (q("#vempEmgFill")) q("#vempEmgFill").style.width = `${Math.round(((this.state.emgUv - 20) / 140) * 100)}%`;
        this._drawCanvas();
      });
      q("#vempPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
        this.stopAll(); this.state.presetId = b.dataset.preset; this.state.progress = 1;
        this._refreshUI(); this._drawCanvas();
        const pr = VEMP_PRESETS[this.state.presetId];
        if (q("#vempStatus") && pr) q("#vempStatus").textContent = `✓ Senaryo yüklendi: ${pr.btnLabel}`;
      }));
      q("#vempRunBtn")?.addEventListener("click", () => this.startAcquisition());
      q("#vempStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#vempPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch {} });
      q("#vempSaveBtn")?.addEventListener("click", async () => {
        const pr = VEMP_PRESETS[this.state.presetId] || VEMP_PRESETS.normal;
        let ok = false;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          const r = await this.k2.postClinicalTrial({
            task_type: "vemp_ecochg",
            target_stimulus: `${this.state.mode.toUpperCase()}_${pr.id}`,
            selected_stimulus: `P13=${pr.p13Ms}|IAR=${pr.iarPct}%|SPAP=${pr.spAp}`,
            is_correct: pr.id === "normal" ? 1 : 0,
            duration_ms: 1200,
            snr_db: pr.spAp,
            rt_ms: pr.iarPct,
            hint_level: 1,
          });
          if (r) ok = true;
        }
        try { global.SudClinicalCommentary?.refreshLiveWidget?.(false); } catch {}
        if (q("#vempStatus")) q("#vempStatus").textContent = ok ? `✓ VEMP/ECochG bulguları kaydedildi.` : `ℹ VEMP özeti hazır (IAR %${pr.iarPct} · SP/AP ${pr.spAp}).`;
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (s) => this.host.querySelector(s);
      q("#vempModeSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.mode === this.state.mode));
      q("#vempPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      const pr = VEMP_PRESETS[this.state.presetId] || VEMP_PRESETS.normal;
      if (q("#vempKpiLat")) q("#vempKpiLat").textContent = this.state.mode === "ovemp" ? "10.2 / 15.1" : `${pr.p13Ms} / ${pr.n23Ms}`;
      if (q("#vempKpiIar")) {
        q("#vempKpiIar").textContent = `%${pr.iarPct}`;
        q("#vempKpiIar").style.color = pr.iarPct > 35 ? "#ef4444" : "#22c55e";
      }
      if (q("#vempKpiSpAp")) {
        q("#vempKpiSpAp").textContent = pr.spAp.toFixed(2);
        q("#vempKpiSpAp").style.color = pr.spAp >= 0.45 ? "#ef4444" : "#22c55e";
      }
      if (q("#vempKpiThr")) q("#vempKpiThr").textContent = `${pr.threshDb} dB`;
      if (q("#vempClinicalNote")) q("#vempClinicalNote").textContent = pr.note;
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#vempCanvas");
      if (!canvas) return;
      const prep = global.SudLcdCanvas ? global.SudLcdCanvas.prepare(canvas) : (() => {
        const rect = canvas.getBoundingClientRect();
        const w = rect.width || canvas.clientWidth || 380, h = rect.height || canvas.clientHeight || 245;
        const dpr = Math.min(3, global.devicePixelRatio || 1);
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        const c = canvas.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
        return { ctx: c, w, h };
      })();
      if (!prep) return;
      const { ctx, w, h } = prep;
      const pr = VEMP_PRESETS[this.state.presetId] || VEMP_PRESETS.normal;
      const padL = 36, padR = 16, padT = 24, padB = 22;
      const pw = w - padL - padR, ph = h - padT - padB;
      const midY = padT + ph * 0.5;
      const maxMs = this.state.mode === "ecochg" ? 10 : 40;
      const xOf = (ms) => padL + (ms / maxMs) * pw;

      ctx.strokeStyle = "rgba(148,163,184,0.16)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(w - padR, midY); ctx.stroke();
      for (let t = 0; t <= maxMs; t += (maxMs === 10 ? 2 : 10)) {
        const x = xOf(t);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
        ctx.fillStyle = "#94a3b8"; ctx.font = "10px system-ui, sans-serif"; ctx.fillText(`${t} ms`, x - 10, h - 6);
      }

      const ampScale = (this.state.stimDb >= pr.threshDb ? 1 : 0.2) * (Math.min(1.2, this.state.emgUv / 90)) * (pr.ampUv / 180);
      const pts = [];
      const steps = Math.max(10, Math.round(120 * this.state.progress));
      for (let i = 0; i <= steps; i += 1) {
        const ms = (i / 120) * maxMs;
        let yVal = 0;
        if (this.state.mode === "ecochg") {
          yVal += pr.spAp * 0.7 * Math.exp(-Math.pow((ms - 2.2) / 0.65, 2));
          yVal += 1.0 * Math.exp(-Math.pow((ms - 3.6) / 0.55, 2));
          yVal -= 0.45 * Math.exp(-Math.pow((ms - 5.1) / 0.65, 2));
        } else {
          const pLat = this.state.mode === "ovemp" ? 10.2 : pr.p13Ms;
          const nLat = this.state.mode === "ovemp" ? 15.1 : pr.n23Ms;
          yVal += ampScale * Math.exp(-Math.pow((ms - pLat) / 2.2, 2));
          yVal -= ampScale * 0.95 * Math.exp(-Math.pow((ms - nLat) / 2.6, 2));
        }
        pts.push({ x: xOf(ms), y: midY - yVal * (ph * 0.34), ms });
      }
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.4;
      ctx.beginPath(); pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y))); ctx.stroke();

      ctx.fillStyle = "#7dd3fc"; ctx.font = "bold 11px system-ui, sans-serif";
      if (this.state.mode === "ecochg") {
        ctx.fillText(`SP/AP = ${pr.spAp.toFixed(2)}`, padL + 6, 15);
        ctx.fillStyle = "#facc15"; ctx.fillText("SP", xOf(2.1), midY - ph * 0.24);
        ctx.fillStyle = "#22c55e"; ctx.fillText("AP", xOf(3.5), midY - ph * 0.38);
      } else {
        const lbl1 = this.state.mode === "ovemp" ? "N10" : "P13";
        const lbl2 = this.state.mode === "ovemp" ? "P15" : "N23";
        const pLat = this.state.mode === "ovemp" ? 10.2 : pr.p13Ms;
        const nLat = this.state.mode === "ovemp" ? 15.1 : pr.n23Ms;
        ctx.fillText(`${this.state.mode.toUpperCase()} (${this.state.stimDb} dB nHL)`, padL + 6, 15);
        ctx.fillStyle = "#22c55e"; ctx.fillText(lbl1, xOf(pLat) - 8, midY - ph * 0.34 * Math.min(1, ampScale) - 6);
        ctx.fillStyle = "#f59e0b"; ctx.fillText(lbl2, xOf(nLat) - 8, midY + ph * 0.34 * Math.min(1, ampScale) + 14);
      }
    }
  }

  global.SudVempEcochgPro = new SudVempEcochgPro();
})(window);
