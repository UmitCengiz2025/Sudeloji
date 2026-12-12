(function (global) {
  "use strict";

  const STYLE_ID = "sud-vest-pro-css";

  const VEST_PRESETS = {
    normal: {
      id: "normal",
      btnLabel: "Normal Vestibüler · VOR 0.98",
      vorGain: 0.98,
      saccade: "Yok",
      overtAmp: 0,
      covertAmp: 0,
      spv: 0.8,
      uwPct: 6,
      note: "Baş savurma sırasında göz hızı baş hızını tam telafi ediyor (VOR kazancı 0.98). Catch-up sakkad ve patolojik nistagmus izlenmedi.",
    },
    neuritis_r: {
      id: "neuritis_r",
      btnLabel: "Sağ Vestibüler Nörit · VOR 0.42 + Sakkad",
      vorGain: 0.42,
      saccade: "Covert + Overt",
      overtAmp: 120,
      covertAmp: 75,
      spv: 14.5,
      uwPct: 48,
      note: "Sağ lateral kanal VOR kazancı belirgin düşük (0.42) ve hem covert hem overt catch-up sakkadlar var. Kalorikte %48 sağ tek taraflı zayıflık.",
    },
    comp_l: {
      id: "comp_l",
      btnLabel: "Kompanse Sol Kayıp · Covert Sakkad",
      vorGain: 0.64,
      saccade: "Yalnız Covert",
      overtAmp: 0,
      covertAmp: 95,
      spv: 2.1,
      uwPct: 28,
      note: "Santral kompanzasyon gelişmiş kronik vestibülopati: Göz hareketi baş savurma bitmeden gizli (covert) sakkad ile hedefi yakalıyor.",
    },
    bilateral: {
      id: "bilateral",
      btnLabel: "Bilateral Vestibülopati · VOR 0.31",
      vorGain: 0.31,
      saccade: "Bilateral Overt",
      overtAmp: 135,
      covertAmp: 40,
      spv: 1.4,
      uwPct: 4,
      note: "Her iki kulakta VOR kazancı <0.6 (0.31) ve yoğun overt sakkad. Bilateral zayıflıkta kalorik asimetri düşük (%4) kalabilir (mutlak toplam SPV düşüktür).",
    },
    bppv_r: {
      id: "bppv_r",
      btnLabel: "Sağ Posterior BPPV · Dix-Hallpike",
      vorGain: 0.95,
      saccade: "Yok",
      overtAmp: 0,
      covertAmp: 0,
      spv: 24.0,
      uwPct: 10,
      note: "Dix-Hallpike manevrasında 2–5 sn latans sonrası yukarı vuran (upbeat) torsiyonel nistagmus (SPV 24 °/sn), 20–30 sn içinde yorulma gösterir.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2VestPanelHost, #k2VestPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-vest-grid { display: grid; grid-template-columns: minmax(320px, 415px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-vest-grid { grid-template-columns: 1fr; } }
      .sud-vest-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-vest-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600;
        cursor: pointer; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .sud-vest-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-vest-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 560px) { .sud-vest-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-vest-canvas {
        width: 100%; height: 270px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.9);
      }
      .sud-vest-ok { color: #22c55e; font-weight: 700; }
      .sud-vest-bad { color: #ef4444; font-weight: 700; }
    `;
    document.head.appendChild(st);
  }

  class SudVestibularPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.animRaf = 0;
      this.state = {
        mode: "vhit",     // "vhit" | "vng"
        canal: "RL",      // "RL" | "LL" | "RALP" | "LARP"
        presetId: "normal",
        running: false,
        phase: 0,
      };
    }

    _playCue(freq) {
      try {
        if (!this.ctx) {
          const AC = global.AudioContext || global.webkitAudioContext;
          this.ctx = new AC();
        }
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.frequency.setValueAtTime(freq || 660, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.04, now + 0.02);
        g.gain.linearRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + 0.16);
        this.activeNodes.push(osc, g);
      } catch (_) {}
    }

    stopAll() {
      if (this.animRaf) { global.cancelAnimationFrame(this.animRaf); this.animRaf = 0; }
      this.state.running = false;
      this.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
        try { n.disconnect(); } catch (_) {}
      });
      this.activeNodes = [];
      if (this.host) { this._refreshUI(); this._drawCanvas(); }
    }

    startSimulation() {
      this.stopAll();
      this.state.running = true;
      this.state.phase = 0;
      this._playCue(this.state.mode === "vhit" ? 720 : 540);
      const t0 = performance.now();
      const dur = this.state.mode === "vhit" ? 1600 : 2800;
      const tick = (ts) => {
        if (!this.state.running) return;
        const p = Math.min(1, (ts - t0) / dur);
        this.state.phase = p;
        this._drawCanvas();
        const stEl = this.host?.querySelector("#vestStatus");
        if (stEl) {
          stEl.textContent = this.state.mode === "vhit"
            ? `vHIT yüksek hızlı baş savurma (${this.state.canal}) ölçülüyor: %${Math.round(p * 100)}`
            : `VNG göz izleme & SPV kaydı sürüyor: ${(p * 6).toFixed(1)} sn`;
        }
        if (p < 1) {
          this.animRaf = global.requestAnimationFrame(tick);
        } else {
          this.state.running = false;
          this.animRaf = 0;
          this._refreshUI(); this._drawCanvas();
          const pr = VEST_PRESETS[this.state.presetId] || VEST_PRESETS.normal;
          if (stEl) stEl.textContent = `✓ Analiz tamamlandı: VOR=${pr.vorGain.toFixed(2)} · Sakkad: ${pr.saccade} · SPV=${pr.spv.toFixed(1)} °/sn.`;
        }
      };
      this._refreshUI();
      this.animRaf = global.requestAnimationFrame(tick);
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#vestCanvas"), () => this._drawCanvas());
    }

    _render() {
      const presetsHtml = Object.values(VEST_PRESETS).map((p) =>
        `<button type="button" class="sud-vest-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-vest-grid">
          <div class="card">
            <h3>1. Vestibüler Test Modu &amp; Semisirküler Kanal</h3>
            <div class="field">
              <label>Cihaz Modu</label>
              <div class="k2-seg" id="vestModeSeg" style="width:100%;flex-wrap:wrap;">
                <button type="button" data-val="vhit" class="active" style="flex:1 1 150px;">vHIT (Baş Savurma · VOR)</button>
                <button type="button" data-val="vng" style="flex:1 1 150px;">VNG / Nistagmus &amp; Kalorik</button>
              </div>
            </div>

            <div class="field">
              <label>Hedef Kanal</label>
              <div class="k2-seg" id="vestCanalSeg" style="width:100%;flex-wrap:wrap;">
                <button type="button" data-val="RL" class="active" style="flex:1 1 70px;">Sağ Lat.</button>
                <button type="button" data-val="LL" style="flex:1 1 70px;">Sol Lat.</button>
                <button type="button" data-val="RALP" style="flex:1 1 65px;">RALP</button>
                <button type="button" data-val="LARP" style="flex:1 1 65px;">LARP</button>
              </div>
            </div>

            <div class="field">
              <label>Klinik Vestibüler Vaka Şablonları</label>
              <div class="sud-vest-presets" id="vestPresetBtns">${presetsHtml}</div>
            </div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="vestRunBtn" style="flex:1;">▶ vHIT Savurma / Nistagmus Başlat</button>
              <button type="button" class="btn danger" id="vestStopBtn">■ Durdur</button>
            </div>
          </div>

          <div class="card">
            <h3>2. Baş-Göz Hız Eğrisi / Nistagmus SPV Analizi</h3>
            <div class="sud-vest-kpis">
              <div class="kpi-box"><div class="kpi-label">VOR Kazancı</div><div class="kpi-val sud-vest-ok" id="vestKpiGain">0.98</div></div>
              <div class="kpi-box"><div class="kpi-label">Sakkad</div><div class="kpi-val" id="vestKpiSaccade" style="font-size:13px;">Yok</div></div>
              <div class="kpi-box"><div class="kpi-label">SPV (°/sn)</div><div class="kpi-val" id="vestKpiSpv">0.8</div></div>
              <div class="kpi-box"><div class="kpi-label">Kalorik UW</div><div class="kpi-val" id="vestKpiUw">%6</div></div>
            </div>

            <canvas id="vestCanvas" class="sud-vest-canvas"></canvas>

            <div id="vestClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="vestStatus" class="ai-note" style="margin-top:6px;">vHIT veya VNG modu seçip vestibüler simülasyonu başlatabilirsiniz.</div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="vestSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="vestPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);
      q("#vestModeSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        this.state.mode = b.dataset.val;
        this.state.phase = 1;
        this._refreshUI(); this._drawCanvas();
      }));
      q("#vestCanalSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.canal = b.dataset.val;
        this._refreshUI(); this._drawCanvas();
      }));
      q("#vestPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        this.state.presetId = b.dataset.preset;
        this.state.phase = 1;
        this._refreshUI(); this._drawCanvas();
        const pr = VEST_PRESETS[this.state.presetId];
        if (q("#vestStatus") && pr) q("#vestStatus").textContent = `✓ Vaka yüklendi: ${pr.btnLabel}`;
      }));
      q("#vestRunBtn")?.addEventListener("click", () => this.startSimulation());
      q("#vestStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#vestPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch (_) {} });
      q("#vestSaveBtn")?.addEventListener("click", async () => {
        const pr = VEST_PRESETS[this.state.presetId] || VEST_PRESETS.normal;
        let saved = null;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          saved = await this.k2.postClinicalTrial({
            task_type: `vest_${this.state.mode}`,
            target_stimulus: `${this.state.mode.toUpperCase()}_${this.state.canal}_${pr.id}`,
            selected_stimulus: `VOR=${pr.vorGain.toFixed(2)}|SAC=${pr.saccade}|SPV=${pr.spv}|UW=${pr.uwPct}%`,
            is_correct: pr.vorGain >= 0.75 ? 1 : 0,
            duration_ms: 1600,
            snr_db: pr.spv,
            rt_ms: Math.round(pr.vorGain * 100),
            hint_level: 1,
          });
        }
        if (q("#vestStatus")) {
          q("#vestStatus").textContent = saved
            ? `✓ Vestibüler kayıt (${this.state.mode.toUpperCase()}, VOR ${pr.vorGain.toFixed(2)}) SQLite'a eklendi.`
            : `ℹ Vestibüler özet hazır (VOR ${pr.vorGain.toFixed(2)} · SPV ${pr.spv} °/sn · UW %${pr.uwPct}).`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      q("#vestModeSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.mode));
      q("#vestCanalSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.canal));
      q("#vestPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));

      const pr = VEST_PRESETS[this.state.presetId] || VEST_PRESETS.normal;
      const kGain = q("#vestKpiGain");
      if (kGain) {
        kGain.textContent = pr.vorGain.toFixed(2);
        kGain.className = `kpi-val ${pr.vorGain >= 0.78 ? "sud-vest-ok" : "sud-vest-bad"}`;
      }
      if (q("#vestKpiSaccade")) q("#vestKpiSaccade").textContent = pr.saccade;
      if (q("#vestKpiSpv")) q("#vestKpiSpv").textContent = `${pr.spv.toFixed(1)}`;
      if (q("#vestKpiUw")) q("#vestKpiUw").textContent = `%${pr.uwPct}`;
      if (q("#vestClinicalNote")) q("#vestClinicalNote").textContent = pr.note;
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#vestCanvas");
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

      const pr = VEST_PRESETS[this.state.presetId] || VEST_PRESETS.normal;
      const prog = this.state.running ? this.state.phase : 1;

      if (this.state.mode === "vhit") {
        const padL = 44, padR = 16, padT = 26, padB = 26;
        const pw = w - padL - padR, ph = h - padT - padB;
        const yZero = padT + ph * 0.80;
        const yOf = (degS) => yZero - (degS / 260) * (ph * 0.76);
        const xOf = (ms) => padL + (ms / 600) * pw;

        ctx.strokeStyle = "rgba(148,163,184,0.16)";
        ctx.lineWidth = 1;
        [0, 100, 200].forEach((d) => {
          const y = yOf(d);
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
          ctx.fillStyle = "rgba(203,213,225,0.72)";
          ctx.font = "10.5px system-ui, sans-serif";
          ctx.fillText(`${d}`, 10, y + 3.5);
        });
        [0, 150, 300, 450, 600].forEach((ms) => {
          const x = xOf(ms);
          ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
          ctx.fillStyle = "rgba(203,213,225,0.72)";
          ctx.fillText(`${ms} ms`, x - 14, h - 8);
        });

        const maxMs = Math.max(20, Math.round(prog * 600));
        // Bas hizi egrisi (Mavi)
        ctx.beginPath();
        for (let ms = 0; ms <= maxMs; ms += 4) {
          const headV = 210 * Math.exp(-Math.pow((ms - 145) / 52, 2));
          const x = xOf(ms), y = yOf(headV);
          if (ms === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.4; ctx.stroke();

        // Goz hizi + catch-up sakkad egrisi (Turuncu/Kirmizi)
        ctx.beginPath();
        for (let ms = 0; ms <= maxMs; ms += 4) {
          const headV = 210 * Math.exp(-Math.pow((ms - 145) / 52, 2));
          const covert = pr.covertAmp * Math.exp(-Math.pow((ms - 185) / 14, 2));
          const overt = pr.overtAmp * Math.exp(-Math.pow((ms - 310) / 16, 2));
          const eyeV = headV * pr.vorGain + covert + overt;
          const x = xOf(ms), y = yOf(eyeV);
          if (ms === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "#f97316"; ctx.lineWidth = 2.4; ctx.stroke();

        ctx.fillStyle = "#38bdf8"; ctx.font = "bold 11px system-ui, sans-serif";
        ctx.fillText(`— Baş Hızı (${this.state.canal})`, padL + 4, 16);
        ctx.fillStyle = "#f97316";
        ctx.fillText(`— Göz Hızı (VOR ${pr.vorGain.toFixed(2)})`, padL + 145, 16);
      } else {
        // VNG + Canli Goz Irisi & Nistagmus SPV Testere Egrisi
        const cxL = w * 0.36, cxR = w * 0.64, cy = 74, rEye = 28;
        const t = prog * 6; // saniye
        const beatFreq = Math.max(0.4, pr.spv / 7);
        const saw = (t * beatFreq) % 1;
        const offsetPx = pr.spv > 2 ? (saw - 0.5) * Math.min(18, pr.spv * 0.85) : 0;

        [cxL, cxR].forEach((cx) => {
          ctx.beginPath(); ctx.ellipse(cx, cy, rEye * 1.25, rEye * 0.86, 0, 0, Math.PI * 2);
          ctx.fillStyle = "#e2e8f0"; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = "#475569"; ctx.stroke();
          ctx.beginPath(); ctx.arc(cx + offsetPx, cy, 11, 0, Math.PI * 2);
          ctx.fillStyle = "#0ea5e9"; ctx.fill();
          ctx.beginPath(); ctx.arc(cx + offsetPx, cy, 5, 0, Math.PI * 2);
          ctx.fillStyle = "#020617"; ctx.fill();
        });

        // Alt kisimda Nistagmus SPV dalga formu
        const padL = 42, padR = 16, topY = 126, botY = h - 26;
        const pw = w - padL - padR, midY = (topY + botY) * 0.5;
        ctx.strokeStyle = "rgba(148,163,184,0.22)";
        ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(w - padR, midY); ctx.stroke();
        ctx.beginPath();
        const maxX = Math.max(10, pw * prog);
        for (let dx = 0; dx <= maxX; dx += 3) {
          const sec = (dx / pw) * 6;
          const cyc = (sec * beatFreq) % 1;
          const amp = pr.spv > 1.5 ? Math.min(44, pr.spv * 1.8) : 2.5;
          const val = (cyc - 0.5) * amp;
          const x = padL + dx, y = midY - val;
          if (dx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "#22c55e"; ctx.lineWidth = 2.1; ctx.stroke();

        ctx.fillStyle = "#38bdf8"; ctx.font = "bold 11.5px system-ui, sans-serif";
        ctx.fillText(`VNG Oküler İzleme · SPV ${pr.spv.toFixed(1)} °/sn`, 16, 18);
        ctx.fillStyle = "rgba(203,213,225,0.75)"; ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText("Yavaş Faz Eğimi (SPV) & Hızlı Düzeltme Fazı (0–6 sn)", padL, h - 8);
      }
    }
  }

  global.SudVestibularPro = new SudVestibularPro();
})(window);
