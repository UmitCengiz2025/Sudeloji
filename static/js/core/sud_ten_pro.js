/* ==========================================================================
   SUDELOJI — TEN (HL) TESTI: KOKLEAR OLU BOLGE (DEAD REGION) ANALIZORU
   Moore Protokolu · Sessiz Esik vs TEN Maskeli Esik (>= +10 dB Kriteri)
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_ID = "sud-ten-pro-css";
  const TEN_FREQS = [500, 750, 1000, 1500, 2000, 3000, 4000];

  const TEN_PRESETS = {
    no_dr: {
      id: "no_dr",
      btnLabel: "Ölü Bölge Yok · Pozitif TEN (60 dB)",
      tenDb: 60,
      quiet:  { 500: 35, 750: 40, 1000: 45, 1500: 50, 2000: 55, 3000: 55, 4000: 60 },
      masked: { 500: 60, 750: 62, 1000: 62, 1500: 62, 2000: 64, 3000: 64, 4000: 66 },
      note: "Tüm bantlarda TEN maskeli eşik normal sınırda (TEN + 10 dB altında): Koklear ölü bölge saptanmadı, tam bant işitme cihazı amplifikasyonu uygundur.",
    },
    hf_dr: {
      id: "hf_dr",
      btnLabel: "Yüksek Frekans Ölü Bölge (2–4 kHz)",
      tenDb: 60,
      quiet:  { 500: 30, 750: 35, 1000: 45, 1500: 55, 2000: 65, 3000: 75, 4000: 80 },
      masked: { 500: 60, 750: 62, 1000: 64, 1500: 66, 2000: 82, 3000: 94, 4000: 98 },
      note: "2–4 kHz aralığında Moore ölü bölge kriterleri sağlandı (Maskeli ≥ TEN+10 dB ve Sessiz+10 dB). 2–4 kHz bantta aşırı kazanç distorsiyon yaratır; frekans düşürme (frequency lowering) düşünülmelidir.",
    },
    lf_dr: {
      id: "lf_dr",
      btnLabel: "Alçak Frekans Ölü Bölge (500–750 Hz)",
      tenDb: 60,
      quiet:  { 500: 70, 750: 65, 1000: 45, 1500: 35, 2000: 30, 3000: 30, 4000: 35 },
      masked: { 500: 88, 750: 82, 1000: 62, 1500: 60, 2000: 60, 3000: 60, 4000: 62 },
      note: "500–750 Hz alçak frekans bandında koklear ölü bölge (+18 dB sıçrama). Alçak frekans aşırı kazancından kaçınılıp 1 kHz üzeri netlik hedeflenmelidir.",
    },
    severe_cochlear: {
      id: "severe_cochlear",
      btnLabel: "Yaygın İleri Kayıp · Sınırda TEN (70 dB)",
      tenDb: 70,
      quiet:  { 500: 55, 750: 60, 1000: 65, 1500: 65, 2000: 70, 3000: 75, 4000: 75 },
      masked: { 500: 72, 750: 72, 1000: 74, 1500: 76, 2000: 76, 3000: 88, 4000: 90 },
      note: "3–4 kHz bandında kısmi dead region şüphesi (88–90 dB); 500–2000 Hz arası canlı iç tüy hücresi fonksiyonu korunmuştur.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2TenPanelHost, #k2TenPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-ten-grid { display: grid; grid-template-columns: minmax(310px, 410px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-ten-grid { grid-template-columns: 1fr; } }
      .sud-ten-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-ten-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600; cursor: pointer; text-align: left;
      }
      .sud-ten-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-ten-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      .sud-ten-cv {
        width: 100%; height: 245px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.92);
      }
      .sud-ten-fstrip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
    `;
    document.head.appendChild(st);
  }

  class SudTenPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.state = {
        presetId: "no_dr",
        freq: 2000,
        tenDb: 60,
        probeDb: 72,
        quiet: { ...TEN_PRESETS.no_dr.quiet },
        masked: { ...TEN_PRESETS.no_dr.masked },
      };
    }

    stopAll() {
      this.activeNodes.forEach((n) => { try { if (n.stop) n.stop(); } catch {} try { n.disconnect(); } catch {} });
      this.activeNodes = [];
    }

    playTenStimulus() {
      this.stopAll();
      try {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, sr * 2, sr);
        const out = buf.getChannelData(0);
        for (let i = 0; i < out.length; i += 1) out[i] = (Math.random() * 2 - 1) * 0.08;
        const nSrc = this.ctx.createBufferSource(); nSrc.buffer = buf;
        const osc = this.ctx.createOscillator(); osc.frequency.value = this.state.freq;
        const og = this.ctx.createGain();
        og.gain.value = Math.min(0.16, Math.max(0.01, (this.state.probeDb - 20) * 0.002));
        nSrc.connect(this.ctx.destination);
        osc.connect(og).connect(this.ctx.destination);
        nSrc.start(); osc.start();
        nSrc.stop(this.ctx.currentTime + 1.4); osc.stop(this.ctx.currentTime + 1.4);
        this.activeNodes.push(nSrc, osc, og);
      } catch {}
    }

    _deadRegions() {
      const dead = [];
      TEN_FREQS.forEach((f) => {
        const q = Number(this.state.quiet[f] || 0);
        const m = Number(this.state.masked[f] || 0);
        if (m >= this.state.tenDb + 10 && m >= q + 10) dead.push(f);
      });
      return dead;
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#tenCanvas"), () => this._drawCanvas());
    }

    _render() {
      const fBtns = TEN_FREQS.map((f) => `<button type="button" class="seg-btn${f === this.state.freq ? " active" : ""}" data-f="${f}">${f >= 1000 ? `${f / 1000}k` : f}</button>`).join("");
      const pBtns = Object.values(TEN_PRESETS).map((p) =>
        `<button type="button" class="sud-ten-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");
      this.host.innerHTML = `
        <div class="sud-ten-grid">
          <div class="card">
            <h3>1. TEN (HL) Maskeleme &amp; Uyaran Kontrolü</h3>
            <div class="field"><label>Test Frekansı (Hz)</label><div class="sud-ten-fstrip" id="tenFreqStrip">${fBtns}</div></div>
            <div class="field"><label><span>TEN Gürültü Seviyesi (dB HL/ERB)</span><span id="tenNoiseLbl">60 dB</span></label><input id="tenNoiseRng" type="range" min="40" max="80" step="2" value="60" /></div>
            <div class="field"><label><span>Saf Ses Prob Seviyesi (dB HL)</span><span id="tenProbeLbl">72 dB</span></label><input id="tenProbeRng" type="range" min="20" max="100" step="2" value="72" /></div>
            <div class="btn-row">
              <button type="button" class="btn primary" id="tenPlayBtn">▶ TEN + Ton Sun</button>
              <button type="button" class="btn" id="tenMarkQuietBtn">Sessiz İşaretle</button>
              <button type="button" class="btn" id="tenMarkMaskBtn">TEN Eşik İşaretle</button>
              <button type="button" class="btn danger" id="tenStopBtn">■ Durdur</button>
            </div>
            <div class="field" style="margin-top:8px;"><label>Klinik Olgu Profili</label><div class="sud-ten-presets" id="tenPresetBtns">${pBtns}</div></div>
          </div>
          <div class="card">
            <h3>2. TEN Maskeli Eşik Profili &amp; Moore Kriteri</h3>
            <div class="sud-ten-kpis">
              <div class="kpi-box"><div class="kpi-label">TEN Seviyesi</div><div class="kpi-val" id="tenKpiLvl">60 dB</div></div>
              <div class="kpi-box"><div class="kpi-label">Ölü Bölge Sayısı</div><div class="kpi-val" id="tenKpiDead">0 Bant</div></div>
              <div class="kpi-box"><div class="kpi-label">Sonuç</div><div class="kpi-val" id="tenKpiRes">NEGATİF</div></div>
            </div>
            <canvas id="tenCanvas" class="sud-ten-cv"></canvas>
            <div id="tenClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="tenStatus" class="ai-note" style="margin-top:6px;">Moore kriteri: TEN maskeli eşik ≥ TEN + 10 dB ve ≥ Sessiz + 10 dB ise ölü bölge pozitiftir.</div>
            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="tenSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="tenPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (s) => this.host.querySelector(s);
      q("#tenFreqStrip")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.freq = Number(b.dataset.f); this._refreshUI();
      }));
      q("#tenNoiseRng")?.addEventListener("input", (e) => {
        this.state.tenDb = Number(e.target.value);
        if (q("#tenNoiseLbl")) q("#tenNoiseLbl").textContent = `${this.state.tenDb} dB`;
        this._refreshUI(); this._drawCanvas();
      });
      q("#tenProbeRng")?.addEventListener("input", (e) => {
        this.state.probeDb = Number(e.target.value);
        if (q("#tenProbeLbl")) q("#tenProbeLbl").textContent = `${this.state.probeDb} dB`;
      });
      q("#tenPlayBtn")?.addEventListener("click", () => this.playTenStimulus());
      q("#tenStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#tenMarkQuietBtn")?.addEventListener("click", () => {
        this.state.quiet[this.state.freq] = this.state.probeDb; this._refreshUI(); this._drawCanvas();
      });
      q("#tenMarkMaskBtn")?.addEventListener("click", () => {
        this.state.masked[this.state.freq] = this.state.probeDb; this._refreshUI(); this._drawCanvas();
      });
      q("#tenPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        const pr = TEN_PRESETS[b.dataset.preset];
        this.state.presetId = pr.id;
        this.state.tenDb = pr.tenDb;
        this.state.quiet = { ...pr.quiet };
        this.state.masked = { ...pr.masked };
        if (q("#tenNoiseRng")) q("#tenNoiseRng").value = String(pr.tenDb);
        if (q("#tenNoiseLbl")) q("#tenNoiseLbl").textContent = `${pr.tenDb} dB`;
        this._refreshUI(); this._drawCanvas();
        if (q("#tenStatus")) q("#tenStatus").textContent = `✓ Senaryo yüklendi: ${pr.btnLabel}`;
      }));
      q("#tenPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch {} });
      q("#tenSaveBtn")?.addEventListener("click", async () => {
        const dead = this._deadRegions();
        let ok = false;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          const r = await this.k2.postClinicalTrial({
            task_type: "ten_dead_region",
            target_stimulus: `TEN_${this.state.tenDb}dB_${dead.length ? "POS" : "NEG"}`,
            selected_stimulus: `DEAD_BANDS=${dead.join(",") || "YOK"}`,
            is_correct: dead.length === 0 ? 1 : 0,
            duration_ms: 1400,
            snr_db: dead.length,
            rt_ms: this.state.tenDb,
            hint_level: 1,
          });
          if (r) ok = true;
        }
        try { global.SudClinicalCommentary?.refreshLiveWidget?.(false); } catch {}
        if (q("#tenStatus")) q("#tenStatus").textContent = ok ? `✓ TEN (HL) ölü bölge sonucu kaydedildi.` : `ℹ TEN özeti hazır (${dead.length ? dead.join(" / ") + " Hz pozitif" : "ölü bölge yok"}).`;
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (s) => this.host.querySelector(s);
      q("#tenFreqStrip")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.f) === this.state.freq));
      q("#tenPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      const dead = this._deadRegions();
      const pr = TEN_PRESETS[this.state.presetId] || TEN_PRESETS.no_dr;
      if (q("#tenKpiLvl")) q("#tenKpiLvl").textContent = `${this.state.tenDb} dB`;
      if (q("#tenKpiDead")) q("#tenKpiDead").textContent = `${dead.length} Bant`;
      if (q("#tenKpiRes")) {
        q("#tenKpiRes").textContent = dead.length ? `POZİTİF (${dead.map((f) => (f >= 1000 ? `${f / 1000}k` : f)).join(",")})` : "NEGATİF";
        q("#tenKpiRes").style.color = dead.length ? "#ef4444" : "#22c55e";
      }
      if (q("#tenClinicalNote")) q("#tenClinicalNote").textContent = pr.note;
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#tenCanvas");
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
      const padL = 38, padR = 16, padT = 24, padB = 24;
      const pw = w - padL - padR, ph = h - padT - padB;
      const xOf = (idx) => padL + (idx / (TEN_FREQS.length - 1)) * pw;
      const yOf = (db) => padT + (Math.max(0, Math.min(110, db)) / 110) * ph;

      ctx.strokeStyle = "rgba(148,163,184,0.16)"; ctx.lineWidth = 1;
      [0, 20, 40, 60, 80, 100].forEach((db) => {
        const y = yOf(db);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = "#94a3b8"; ctx.font = "10px system-ui, sans-serif"; ctx.fillText(String(db), 6, y + 3);
      });
      TEN_FREQS.forEach((f, idx) => {
        const x = xOf(idx);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
        ctx.fillStyle = "#cbd5e1"; ctx.fillText(f >= 1000 ? `${f / 1000}k` : String(f), x - 8, h - 7);
      });

      // TEN + 10 dB Esik Cizgisi
      const yCrit = yOf(this.state.tenDb + 10);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(padL, yCrit); ctx.lineTo(w - padR, yCrit); ctx.stroke();
      ctx.setLineDash([]);

      // Sessiz Esik (mavi) & TEN Maskeli Esik (yesil / olu bolgede kirmizi)
      ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
      ctx.beginPath();
      TEN_FREQS.forEach((f, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(this.state.quiet[f])) : ctx.lineTo(xOf(i), yOf(this.state.quiet[f]))));
      ctx.stroke();

      ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2.2;
      ctx.beginPath();
      TEN_FREQS.forEach((f, i) => (i === 0 ? ctx.moveTo(xOf(i), yOf(this.state.masked[f])) : ctx.lineTo(xOf(i), yOf(this.state.masked[f]))));
      ctx.stroke();

      const deadSet = new Set(this._deadRegions());
      TEN_FREQS.forEach((f, i) => {
        const x = xOf(i), y = yOf(this.state.masked[f]);
        ctx.fillStyle = deadSet.has(f) ? "#ef4444" : "#22c55e";
        ctx.beginPath(); ctx.arc(x, y, deadSet.has(f) ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "#38bdf8"; ctx.font = "bold 10.5px system-ui, sans-serif"; ctx.fillText("— Sessiz Eşik", padL + 4, 15);
      ctx.fillStyle = "#22c55e"; ctx.fillText("● TEN Maskeli", padL + 95, 15);
      ctx.fillStyle = "#ef4444"; ctx.fillText("● Ölü Bölge (+10 dB)", padL + 190, 15);
    }
  }

  global.SudTenPro = new SudTenPro();
})(window);
