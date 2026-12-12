/* ==========================================================================
   SUDELOJI — ASSR (AUDITORY STEADY-STATE RESPONSE) KLINIK PRO MODULU
   Coklu Frekans (500-4000 Hz) · Faz Tutarliligi Polar Grafik & eHL Odyogram
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_ID = "sud-assr-pro-css";
  const ASSR_FREQS = [500, 1000, 2000, 4000];
  const MOD_HZ = { right: { 500: 82, 1000: 85, 2000: 89, 4000: 93 }, left: { 500: 84, 1000: 87, 2000: 91, 4000: 97 } };

  const ASSR_PRESETS = {
    normal: {
      id: "normal",
      btnLabel: "Normal İşitme · 15–20 dB eHL",
      ehl: { right: { 500: 15, 1000: 15, 2000: 20, 4000: 20 }, left: { 500: 15, 1000: 20, 2000: 20, 4000: 20 } },
      coh: { 500: 0.88, 1000: 0.91, 2000: 0.90, 4000: 0.86 },
      note: "Dört taşıyıcı frekansta da faz kilitlenmesi anlamlı (PC ≥ 0.85, p < 0.01); tahminî davranışsal eşikler normal sınırlardadır (≤20 dB eHL).",
    },
    hf_snik: {
      id: "hf_snik",
      btnLabel: "Yüksek Frekans SNİK · 2k–4k Düşüş",
      ehl: { right: { 500: 20, 1000: 30, 2000: 55, 4000: 70 }, left: { 500: 20, 1000: 25, 2000: 50, 4000: 65 } },
      coh: { 500: 0.86, 1000: 0.84, 2000: 0.72, 4000: 0.64 },
      note: "Alçak frekanslarda korunmuş eşik, 2–4 kHz bandında belirgin eşik yükselmesi (55–70 dB eHL). Yüksek frekans odaklı cihaz kazancı önerilir.",
    },
    bil_mod: {
      id: "bil_mod",
      btnLabel: "Bilateral Orta SNİK · 45–55 dB eHL",
      ehl: { right: { 500: 45, 1000: 50, 2000: 55, 4000: 55 }, left: { 500: 45, 1000: 45, 2000: 50, 4000: 55 } },
      coh: { 500: 0.78, 1000: 0.80, 2000: 0.76, 4000: 0.75 },
      note: "Tüm bantlarda orta derecede sensörinöral eşik yükselmesi (~50 dB eHL). Pediatrik veya kooperasyon kurulamayan olguda binaural amplifikasyon adayıdır.",
    },
    sev_ped: {
      id: "sev_ped",
      btnLabel: "İleri Pediatrik Kayıp · 75–90 dB eHL",
      ehl: { right: { 500: 75, 1000: 80, 2000: 85, 4000: 90 }, left: { 500: 70, 1000: 80, 2000: 85, 4000: 90 } },
      coh: { 500: 0.62, 1000: 0.66, 2000: 0.61, 4000: 0.56 },
      note: "İleri/çok ileri eşik tahmini (≥75 dB eHL). Yüksek çıkışlı pediatrik cihaz denemesi, DSL v5.0 doğrulaması ve koklear implant konsey değerlendirmesi önerilir.",
    },
    ansd: {
      id: "ansd",
      btnLabel: "ANSD Şüphesi · Düşük Faz Tutarlılığı",
      ehl: { right: { 500: 85, 1000: 90, 2000: 95, 4000: 100 }, left: { 500: 85, 1000: 90, 2000: 95, 4000: 95 } },
      coh: { 500: 0.22, 1000: 0.19, 2000: 0.16, 4000: 0.14 },
      note: "Faz tutarlılığı (PC < 0.30) çok zayıf; yüksek şiddetlerde dahi senkronize ASSR yanıtı alınamıyor. OAE + koklear mikrofonik ile ANSD yönünden yorumlanmalıdır.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2AssrPanelHost, #k2AssrPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-assr-grid { display: grid; grid-template-columns: minmax(310px, 410px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-assr-grid { grid-template-columns: 1fr; } }
      .sud-assr-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-assr-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600;
        cursor: pointer; text-align: left;
      }
      .sud-assr-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-assr-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      .sud-assr-canvases { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); gap: 8px; }
      @media (max-width: 680px) { .sud-assr-canvases { grid-template-columns: 1fr; } }
      .sud-assr-cv {
        width: 100%; height: 220px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.92);
      }
      .sud-assr-tbl { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 8px; }
      .sud-assr-tbl th, .sud-assr-tbl td { border: 1px solid var(--border); padding: 4px 6px; text-align: center; }
      .sud-assr-tbl th { background: rgba(148,163,184,0.08); color: var(--muted, #94a3b8); }
    `;
    document.head.appendChild(st);
  }

  class SudAssrPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.rafId = 0;
      this.state = {
        ear: "right",
        presetId: "normal",
        modSpeed: 88,
        sweeping: false,
        progress: 1,
      };
    }

    _playAmCue() {
      try {
        if (!this.ctx) {
          const AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
        }
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        const now = this.ctx.currentTime;
        const carrier = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        const master = this.ctx.createGain();
        carrier.frequency.setValueAtTime(1000, now);
        lfo.frequency.setValueAtTime(Math.min(40, Math.max(12, this.state.modSpeed * 0.25)), now);
        lfoGain.gain.setValueAtTime(0.018, now);
        master.gain.setValueAtTime(0.0001, now);
        master.gain.linearRampToValueAtTime(0.038, now + 0.08);
        master.gain.setValueAtTime(0.038, now + 1.45);
        master.gain.linearRampToValueAtTime(0.0001, now + 1.65);
        lfo.connect(lfoGain).connect(master.gain);
        carrier.connect(master).connect(this.ctx.destination);
        carrier.start(now); lfo.start(now);
        carrier.stop(now + 1.7); lfo.stop(now + 1.7);
        this.activeNodes.push(carrier, lfo, lfoGain, master);
      } catch {}
    }

    stopAll() {
      if (this.rafId) { global.cancelAnimationFrame(this.rafId); this.rafId = 0; }
      this.state.sweeping = false;
      this.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.activeNodes = [];
      if (this.host) { this._refreshUI(); this._drawAll(); }
    }

    _summary() {
      const pr = ASSR_PRESETS[this.state.presetId] || ASSR_PRESETS.normal;
      const earKey = this.state.ear === "left" ? "left" : "right";
      const vals = ASSR_FREQS.map((f) => pr.ehl[earKey][f]);
      const avgEhl = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
      const avgCoh = Number((ASSR_FREQS.reduce((a, f) => a + pr.coh[f], 0) / 4).toFixed(2));
      const sigOk = avgCoh >= 0.50;
      const mods = MOD_HZ[earKey];
      return { pr, earKey, avgEhl, avgCoh, sigOk, mods };
    }

    startSweep() {
      this.stopAll();
      this.state.sweeping = true;
      this.state.progress = 0;
      this._playAmCue();
      const t0 = performance.now();
      const dur = 1650;
      const tick = (now) => {
        if (!this.state.sweeping) return;
        const p = Math.min(1, (now - t0) / dur);
        this.state.progress = p;
        this._drawAll();
        const stEl = this.host?.querySelector("#assrStatus");
        if (stEl) stEl.textContent = `Çoklu-frekans ASSR faz analizi sürüyor: %${Math.round(p * 100)}`;
        if (p < 1) {
          this.rafId = global.requestAnimationFrame(tick);
        } else {
          this.state.sweeping = false;
          this.rafId = 0;
          const s = this._summary();
          this._refreshUI(); this._drawAll();
          if (stEl) stEl.textContent = `✓ ASSR tamamlandı: Ortalama ${s.avgEhl} dB eHL · Faz PC=${s.avgCoh} (${s.sigOk ? "Anlamlı" : "Yanıt Zayıf"}).`;
        }
      };
      this._refreshUI();
      this.rafId = global.requestAnimationFrame(tick);
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawAll();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#assrPolarCv"), () => this._drawAll());
      global.SudLcdCanvas?.observe(this.host?.querySelector("#assrAudiogramCv"), () => this._drawAll());
    }

    _render() {
      const pHtml = Object.values(ASSR_PRESETS).map((p) =>
        `<button type="button" class="sud-assr-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");
      this.host.innerHTML = `
        <div class="sud-assr-grid">
          <div class="card">
            <h3>1. Çoklu Frekans ASSR Uyaran Kontrolü</h3>
            <div class="field">
              <label>Kulak Seçimi</label>
              <div class="seg-group" id="assrEarSeg">
                <button type="button" class="seg-btn active" data-ear="right">Sağ (O)</button>
                <button type="button" class="seg-btn" data-ear="left">Sol (X)</button>
                <button type="button" class="seg-btn" data-ear="binaural">Binaural</button>
              </div>
            </div>
            <div class="field">
              <label><span>Taşıyıcı Modülasyon Oranı (EEG Uyku Bandı)</span><span id="assrModLbl">88 Hz</span></label>
              <input id="assrModRange" type="range" min="40" max="100" step="2" value="88" />
            </div>
            <div class="field"><label>Klinik Olgu Profili</label><div class="sud-assr-presets" id="assrPresetBtns">${pHtml}</div></div>
            <div class="btn-row">
              <button type="button" class="btn primary" id="assrRunBtn">▶ Çoklu ASSR Taraması</button>
              <button type="button" class="btn danger" id="assrStopBtn">■ Durdur</button>
            </div>
          </div>
          <div class="card">
            <h3>2. Faz Kilitli Polar Grafik &amp; Tahminî dB eHL Odyogram</h3>
            <div class="sud-assr-kpis">
              <div class="kpi-box"><div class="kpi-label">Ort. eHL (0.5–4k)</div><div class="kpi-val" id="assrKpiEhl">17.5 dB</div></div>
              <div class="kpi-box"><div class="kpi-label">Faz Tutarlılığı</div><div class="kpi-val" id="assrKpiCoh">0.89</div></div>
              <div class="kpi-box"><div class="kpi-label">Klinik Durum</div><div class="kpi-val" id="assrKpiStatus">ANLAMLI</div></div>
            </div>
            <div class="sud-assr-canvases">
              <canvas id="assrPolarCv" class="sud-assr-cv"></canvas>
              <canvas id="assrAudiogramCv" class="sud-assr-cv"></canvas>
            </div>
            <table class="sud-assr-tbl" aria-label="ASSR Eşik Tablosu">
              <thead><tr><th>Frekans</th><th>Modülasyon</th><th>Sağ eHL</th><th>Sol eHL</th><th>Faz PC</th></tr></thead>
              <tbody id="assrTableBody"></tbody>
            </table>
            <div id="assrClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="assrStatus" class="ai-note" style="margin-top:6px;">500–4000 Hz eşzamanlı ASSR taramasıyla tahmini davranışsal eşikleri hesaplayabilirsiniz.</div>
            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="assrSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="assrPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (s) => this.host.querySelector(s);
      q("#assrEarSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.ear = b.dataset.ear;
        this._refreshUI(); this._drawAll();
      }));
      q("#assrModRange")?.addEventListener("input", (e) => {
        this.state.modSpeed = Number(e.target.value);
        if (q("#assrModLbl")) q("#assrModLbl").textContent = `${this.state.modSpeed} Hz`;
      });
      q("#assrPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        this.state.presetId = b.dataset.preset;
        this.state.progress = 1;
        this._refreshUI(); this._drawAll();
        const pr = ASSR_PRESETS[this.state.presetId];
        if (q("#assrStatus") && pr) q("#assrStatus").textContent = `✓ Senaryo yüklendi: ${pr.btnLabel}`;
      }));
      q("#assrRunBtn")?.addEventListener("click", () => this.startSweep());
      q("#assrStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#assrPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch {} });
      q("#assrSaveBtn")?.addEventListener("click", async () => {
        const s = this._summary();
        let saved = false;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          const r = await this.k2.postClinicalTrial({
            task_type: "assr_ehl",
            target_stimulus: `ASSR_${s.pr.id}_${this.state.ear}`,
            selected_stimulus: `eHL=${s.avgEhl}|PC=${s.avgCoh}`,
            is_correct: s.sigOk ? 1 : 0,
            duration_ms: 1650,
            snr_db: s.avgEhl,
            rt_ms: Math.round(s.avgCoh * 1000),
            hint_level: 1,
          });
          if (r) saved = true;
        }
        try { global.SudClinicalCommentary?.refreshLiveWidget?.(false); } catch {}
        if (q("#assrStatus")) {
          q("#assrStatus").textContent = saved
            ? `✓ ASSR sonucu (${s.avgEhl} dB eHL, PC ${s.avgCoh}) vaka dosyasına kaydedildi.`
            : `ℹ ASSR özeti hazır (Ort. ${s.avgEhl} dB eHL · Faz PC ${s.avgCoh}).`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (s) => this.host.querySelector(s);
      q("#assrEarSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.ear === this.state.ear));
      q("#assrPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      const s = this._summary();
      if (q("#assrKpiEhl")) q("#assrKpiEhl").textContent = `${s.avgEhl} dB`;
      if (q("#assrKpiCoh")) q("#assrKpiCoh").textContent = String(s.avgCoh);
      if (q("#assrKpiStatus")) {
        q("#assrKpiStatus").textContent = s.sigOk ? "ANLAMLI" : "ZAYIF (ANSD)";
        q("#assrKpiStatus").style.color = s.sigOk ? "#22c55e" : "#f59e0b";
      }
      if (q("#assrClinicalNote")) q("#assrClinicalNote").textContent = s.pr.note;
      const tb = q("#assrTableBody");
      if (tb) {
        tb.innerHTML = ASSR_FREQS.map((f) => {
          const coh = s.pr.coh[f];
          return `<tr><td><strong>${f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`}</strong></td><td>${s.mods[f]} Hz</td><td>${s.pr.ehl.right[f]} dB</td><td>${s.pr.ehl.left[f]} dB</td><td style="color:${coh >= 0.5 ? "#22c55e" : "#f59e0b"};font-weight:700;">${coh.toFixed(2)}</td></tr>`;
        }).join("");
      }
    }

    _prepCv(canvas) {
      if (!canvas) return null;
      if (global.SudLcdCanvas) return global.SudLcdCanvas.prepare(canvas);
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || canvas.clientWidth || 300;
      const h = rect.height || canvas.clientHeight || 220;
      const dpr = Math.min(3, global.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      return { ctx, w, h };
    }

    _drawAll() {
      this._drawPolar();
      this._drawAudiogram();
    }

    _drawPolar() {
      const p = this._prepCv(this.host?.querySelector("#assrPolarCv"));
      if (!p) return;
      const { ctx, w, h } = p;
      const cx = w / 2, cy = h / 2 + 6, r = Math.min(w, h) * 0.34;
      const s = this._summary();
      ctx.strokeStyle = "rgba(148,163,184,0.22)";
      ctx.lineWidth = 1;
      [0.35, 0.7, 1.0].forEach((k) => { ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, Math.PI * 2); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
      ctx.fillStyle = "#94a3b8"; ctx.font = "bold 10.5px system-ui, sans-serif";
      ctx.fillText("Faz Vektörü (PC)", 10, 16);

      const cols = ["#38bdf8", "#22c55e", "#f59e0b", "#f472b6"];
      const angles = [0.42, 0.68, 0.95, 1.18];
      ASSR_FREQS.forEach((f, idx) => {
        const coh = s.pr.coh[f] * this.state.progress;
        const ang = angles[idx] + (s.sigOk ? 0 : idx * 1.1);
        const vx = cx + Math.cos(ang) * r * coh;
        const vy = cy - Math.sin(ang) * r * coh;
        ctx.strokeStyle = cols[idx]; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(vx, vy); ctx.stroke();
        ctx.fillStyle = cols[idx]; ctx.beginPath(); ctx.arc(vx, vy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(`${f >= 1000 ? `${f / 1000}k` : f}`, vx + 5, vy - 2);
      });
    }

    _drawAudiogram() {
      const p = this._prepCv(this.host?.querySelector("#assrAudiogramCv"));
      if (!p) return;
      const { ctx, w, h } = p;
      const s = this._summary();
      const padL = 36, padR = 16, padT = 22, padB = 24;
      const pw = w - padL - padR, ph = h - padT - padB;
      const xOf = (idx) => padL + (idx / (ASSR_FREQS.length - 1)) * pw;
      const yOf = (db) => padT + ((Math.max(-10, Math.min(120, db)) + 10) / 130) * ph;

      ctx.strokeStyle = "rgba(148,163,184,0.16)"; ctx.lineWidth = 1;
      [0, 20, 40, 60, 80, 100, 120].forEach((db) => {
        const y = yOf(db);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = "#94a3b8"; ctx.font = "10px system-ui, sans-serif"; ctx.fillText(String(db), 6, y + 3);
      });
      ASSR_FREQS.forEach((f, idx) => {
        const x = xOf(idx);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
        ctx.fillStyle = "#cbd5e1"; ctx.fillText(f >= 1000 ? `${f / 1000}k` : String(f), x - 8, h - 7);
      });
      ctx.fillStyle = "#7dd3fc"; ctx.font = "bold 10.5px system-ui, sans-serif";
      ctx.fillText("Tahminî dB eHL (O=Sağ · X=Sol)", padL, 14);

      const drawEar = (earKey, color, sym) => {
        if (this.state.ear !== "binaural" && this.state.ear !== earKey) return;
        const pts = ASSR_FREQS.map((f, i) => ({ x: xOf(i), y: yOf(s.pr.ehl[earKey][f]) }));
        ctx.strokeStyle = color; ctx.lineWidth = 2;
        ctx.beginPath(); pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y))); ctx.stroke();
        ctx.fillStyle = color; ctx.font = "bold 12px system-ui, sans-serif";
        pts.forEach((pt) => { ctx.fillText(sym, pt.x - 4, pt.y + 4); });
      };
      drawEar("right", "#ef4444", "O");
      drawEar("left", "#38bdf8", "X");
    }
  }

  global.SudAssrPro = new SudAssrPro();
})(window);
