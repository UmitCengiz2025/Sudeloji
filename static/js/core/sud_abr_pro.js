(function (global) {
  "use strict";

  const STYLE_ID = "sud-abr-pro-css";

  const ABR_PRESETS = {
    normal: {
      id: "normal",
      btnLabel: "Normal · Eşik ≤20 dB nHL",
      thresholdDb: 20,
      w1Base: 1.55,
      ivInterval: 3.95,
      ampScale: 1.0,
      cmOnly: false,
      note: "80 dB nHL'de Dalga I (~1.55 ms), III (~3.70 ms), V (~5.50 ms) ve I–V interpeak latansı (3.95 ms) normal. Dalga V eşiği ≤20 dB nHL.",
    },
    conductive: {
      id: "conductive",
      btnLabel: "İletim Kaybı · Tüm Dalgalar Gecikmiş",
      thresholdDb: 50,
      w1Base: 2.15,
      ivInterval: 3.95,
      ampScale: 0.92,
      cmOnly: false,
      note: "Dış/orta kulak iletim kaybı nedeniyle tüm dalgalar (I, III, V) paralel sağa kaymış (+0.6 ms); ancak I–V santral iletim aralığı normal (≤4.1 ms).",
    },
    cochlear: {
      id: "cochlear",
      btnLabel: "Koklear SNİK · Eşik 60 dB nHL",
      thresholdDb: 60,
      w1Base: 1.62,
      ivInterval: 4.02,
      ampScale: 0.78,
      cmOnly: false,
      note: "Yüksek şiddette dalga latansları normale yakın, ancak şiddet düştükçe Dalga V 50 dB altında kayboluyor (60 dB nHL koklear eşik).",
    },
    retrocochlear: {
      id: "retrocochlear",
      btnLabel: "Retrokoklear (Schwannoma) · I–V >4.4 ms",
      thresholdDb: 50,
      w1Base: 1.58,
      ivInterval: 4.95,
      ampScale: 0.55,
      cmOnly: false,
      note: "Kritik bulgu: Dalga I normal (~1.58 ms), ancak Dalga V belirgin gecikmiş ve I–V interpeak aralığı >4.4 ms (4.95 ms). Kontrastlı İAK MR değerlendirmesi önerilir.",
    },
    ansd: {
      id: "ansd",
      btnLabel: "İşitsel Nöropati (ANSD) · CM + Dalga Yok",
      thresholdDb: 999,
      w1Base: 1.60,
      ivInterval: 4.00,
      ampScale: 0.0,
      cmOnly: true,
      note: "Koklear Mikrofonik (CM) polarite değişiminde tersine dönüyor (OAE sağlam), ancak senkronize nöral ABR dalgaları (I–V) izlenmiyor: ANSD paterni.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2AbrPanelHost, #k2AbrPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-abr-grid { display: grid; grid-template-columns: minmax(320px, 415px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-abr-grid { grid-template-columns: 1fr; } }
      .sud-abr-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-abr-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600;
        cursor: pointer; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .sud-abr-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-abr-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 560px) { .sud-abr-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-abr-canvas {
        width: 100%; height: 295px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.9);
      }
      .sud-abr-ok { color: #22c55e; font-weight: 700; }
      .sud-abr-warn { color: #ef4444; font-weight: 700; }
    `;
    document.head.appendChild(st);
  }

  class SudAbrPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.activeNodes = [];
      this.avgRaf = 0;
      this.state = {
        ear: "R",
        stim: "click",      // "click" | "tb500" | "tb2000" | "tb4000"
        polarity: "alt",    // "alt" | "rare" | "cond"
        levelDb: 80,
        presetId: "normal",
        averaging: false,
        sweepNum: 2000,
        traces: [80, 60, 40, 20],
      };
    }

    _ensureCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    _stopAudio() {
      this.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
        try { n.disconnect(); } catch (_) {}
      });
      this.activeNodes = [];
    }

    stopAll() {
      if (this.avgRaf) { global.cancelAnimationFrame(this.avgRaf); this.avgRaf = 0; }
      this.state.averaging = false;
      this._stopAudio();
      if (this.host) { this._refreshUI(); this._drawCanvas(); }
    }

    _latenciesAt(dbLevel) {
      const p = ABR_PRESETS[this.state.presetId] || ABR_PRESETS.normal;
      if (p.cmOnly || dbLevel < p.thresholdDb) {
        return { present: false, w1: null, w3: null, w5: null, ipl13: null, ipl35: null, iv: null };
      }
      const stimOffset = this.state.stim === "ce_chirp"
        ? -0.15
        : (this.state.stim === "tb500" ? 2.4 : (this.state.stim === "tb2000" ? 0.6 : (this.state.stim === "tb4000" ? 0.25 : 0)));
      const lvlShift = Math.max(0, (80 - dbLevel) * 0.032);
      const w1 = Number((p.w1Base + stimOffset + lvlShift).toFixed(2));
      const w5 = Number((w1 + p.ivInterval).toFixed(2));
      const w3 = Number((w1 + p.ivInterval * 0.51).toFixed(2));
      const ipl13 = Number((w3 - w1).toFixed(2));
      const ipl35 = Number((w5 - w3).toFixed(2));
      return {
        present: true,
        w1: dbLevel >= 50 ? w1 : null,
        w3: dbLevel >= 40 ? w3 : null,
        w5,
        ipl13: dbLevel >= 50 ? ipl13 : null,
        ipl35: dbLevel >= 40 ? ipl35 : null,
        iv: dbLevel >= 50 ? Number((w5 - w1).toFixed(2)) : null,
      };
    }

    _playClickTrain() {
      try {
        const ctx = this._ensureCtx();
        const now = ctx.currentTime;
        let dest = ctx.destination;
        if (typeof ctx.createStereoPanner === "function") {
          const pan = ctx.createStereoPanner();
          pan.pan.setValueAtTime(this.state.ear === "L" ? -0.9 : 0.9, now);
          pan.connect(ctx.destination);
          dest = pan;
          this.activeNodes.push(pan);
        }
        const fHz = this.state.stim === "tb500" ? 500 : (this.state.stim === "tb2000" ? 2000 : (this.state.stim === "tb4000" ? 4000 : 1800));
        const amp = Math.max(0.01, Math.min(0.24, (this.state.levelDb / 100) * 0.20));
        for (let i = 0; i < 16; i++) {
          const t0 = now + i * 0.095;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = this.state.stim === "click" ? "square" : "sine";
          osc.frequency.setValueAtTime(fHz, t0);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(amp, t0 + 0.003);
          g.gain.linearRampToValueAtTime(0.0001, t0 + 0.022);
          osc.connect(g); g.connect(dest);
          osc.start(t0); osc.stop(t0 + 0.03);
          this.activeNodes.push(osc, g);
        }
      } catch (_) {}
    }

    runAverage() {
      this.stopAll();
      if (!this.state.traces.includes(this.state.levelDb)) {
        this.state.traces = [...this.state.traces, this.state.levelDb].sort((a, b) => b - a);
      }
      this.state.averaging = true;
      this.state.sweepNum = 0;
      this._playClickTrain();
      const t0 = performance.now();
      const dur = 1550;
      const step = (ts) => {
        if (!this.state.averaging) return;
        const p = Math.min(1, (ts - t0) / dur);
        this.state.sweepNum = Math.max(10, Math.round(p * 2000));
        this._drawCanvas();
        const stEl = this.host?.querySelector("#abrStatus");
        if (stEl) stEl.textContent = `EEG ortalama alınıyor (${this.state.levelDb} dB nHL): ${this.state.sweepNum} / 2000 sweep...`;
        if (p < 1) {
          this.avgRaf = global.requestAnimationFrame(step);
        } else {
          this.state.averaging = false;
          this.avgRaf = 0;
          this._refreshUI(); this._drawCanvas();
          const lat = this._latenciesAt(this.state.levelDb);
          if (stEl) {
            stEl.textContent = lat.present
              ? `✓ ${this.state.levelDb} dB nHL izi eklendi: Dalga V = ${lat.w5} ms${lat.iv ? ` · I–V = ${lat.iv} ms` : ""}.`
              : `✓ ${this.state.levelDb} dB nHL izi eklendi: Senkronize ABR dalgası izlenmedi.`;
          }
        }
      };
      this._refreshUI();
      this.avgRaf = global.requestAnimationFrame(step);
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#abrCanvas"), () => this._drawCanvas());
    }

    _render() {
      const presetsHtml = Object.values(ABR_PRESETS).map((p) =>
        `<button type="button" class="sud-abr-pbtn${p.id === this.state.presetId ? " active" : ""}" data-preset="${p.id}">${p.btnLabel}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-abr-grid">
          <div class="card">
            <h3>1. ABR / BERA Uyaran &amp; Kayıt Konsolu</h3>
            <div class="btn-row" style="gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <div class="k2-seg" id="abrEarSeg" style="flex:1 1 140px;">
                <button type="button" id="abrEarR" data-val="R" class="active" style="flex:1;">Sağ (R)</button>
                <button type="button" id="abrEarL" data-val="L" style="flex:1;">Sol (L)</button>
              </div>
              <div class="k2-seg" id="abrPolSeg" style="flex:1 1 210px;">
                <button type="button" data-val="alt" class="active" style="flex:1;">Alternating</button>
                <button type="button" data-val="rare" style="flex:1;">Rarefaction</button>
                <button type="button" data-val="cond" style="flex:1;">Condensation</button>
              </div>
            </div>

            <div class="field">
              <label>Uyaran Türü</label>
              <div class="k2-seg" id="abrStimSeg" style="width:100%;flex-wrap:wrap;">
                <button type="button" data-val="click" class="active" style="flex:1 1 65px;">Click</button>
                <button type="button" data-val="ce_chirp" style="flex:1 1 75px;">CE-Chirp</button>
                <button type="button" data-val="tb500" style="flex:1 1 65px;">TB 500</button>
                <button type="button" data-val="tb2000" style="flex:1 1 60px;">TB 2k</button>
                <button type="button" data-val="tb4000" style="flex:1 1 60px;">TB 4k</button>
              </div>
            </div>

            <div class="field">
              <label><span>Uyaran Şiddeti</span><strong id="abrLvlLbl">80 dB nHL</strong></label>
              <input id="abrLvlRange" type="range" min="10" max="90" step="10" value="80" />
            </div>

            <div class="field">
              <label>Klinik ABR Patern Şablonları</label>
              <div class="sud-abr-presets" id="abrPresetBtns">${presetsHtml}</div>
            </div>

            <div class="btn-row" style="margin-top:8px;flex-wrap:wrap;gap:6px;">
              <button type="button" class="btn primary" id="abrAvgBtn" style="flex:1 1 150px;">▶ Ortalama Al (2000)</button>
              <button type="button" class="btn" id="abrClearBtn">↺ İzleri Temizle</button>
              <button type="button" class="btn danger" id="abrStopBtn">■ Durdur</button>
            </div>
          </div>

          <div class="card">
            <h3>2. ABR Dalga I–III–V Şelale İzi (0–12 ms)</h3>
            <div class="sud-abr-kpis">
              <div class="kpi-box"><div class="kpi-label">Dalga I</div><div class="kpi-val" id="abrKpiW1">1.55 ms</div></div>
              <div class="kpi-box"><div class="kpi-label">Dalga III</div><div class="kpi-val" id="abrKpiW3">3.53 ms</div></div>
              <div class="kpi-box"><div class="kpi-label">Dalga V</div><div class="kpi-val" id="abrKpiW5">5.50 ms</div></div>
              <div class="kpi-box"><div class="kpi-label">I–V İnterpeak</div><div class="kpi-val sud-abr-ok" id="abrKpiIv">3.95 ms</div></div>
            </div>
            <div id="abrIplRow" style="font-size:11.5px;padding:5px 8px;margin-bottom:8px;border:1px solid var(--border);border-radius:7px;background:rgba(148,163,184,0.06);">I: 1.55 ms · III: 3.56 ms · V: 5.50 ms · I–III IPL: 2.01 ms · III–V IPL: 1.94 ms · I–V IPL: 3.95 ms</div>

            <canvas id="abrCanvas" class="sud-abr-canvas"></canvas>

            <div id="abrClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="abrStatus" class="ai-note" style="margin-top:6px;">80→10 dB nHL arası şiddet seçip ortalama alabilirsiniz (I, III, V işaretlidir).</div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="abrSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="abrPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);
      q("#abrEarSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.ear = b.dataset.val; this._refreshUI(); this._drawCanvas();
      }));
      q("#abrPolSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.polarity = b.dataset.val; this._refreshUI(); this._drawCanvas();
      }));
      q("#abrStimSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.stim = b.dataset.val; this._refreshUI(); this._drawCanvas();
      }));
      q("#abrLvlRange")?.addEventListener("input", (e) => {
        this.state.levelDb = Number(e.target.value); this._refreshUI();
      });
      q("#abrPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        this.state.presetId = b.dataset.preset;
        this.state.traces = [80, 60, 40, 20];
        this._refreshUI(); this._drawCanvas();
        const p = ABR_PRESETS[this.state.presetId];
        if (q("#abrStatus") && p) q("#abrStatus").textContent = `✓ Patern yüklendi: ${p.btnLabel}`;
      }));
      q("#abrAvgBtn")?.addEventListener("click", () => this.runAverage());
      q("#abrClearBtn")?.addEventListener("click", () => {
        this.stopAll();
        this.state.traces = [this.state.levelDb];
        this._drawCanvas();
        if (q("#abrStatus")) q("#abrStatus").textContent = `İzler sıfırlandı (${this.state.levelDb} dB nHL aktif).`;
      });
      q("#abrStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#abrPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch (_) {} });
      q("#abrSaveBtn")?.addEventListener("click", async () => {
        const lat = this._latenciesAt(80);
        const p = ABR_PRESETS[this.state.presetId] || ABR_PRESETS.normal;
        let saved = null;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          saved = await this.k2.postClinicalTrial({
            task_type: "abr_bera",
            target_stimulus: `ABR_${this.state.ear}_${this.state.stim}_${p.id}`,
            selected_stimulus: `V=${lat.w5 ?? "NR"}ms|IV=${lat.iv ?? "NR"}ms|THR=${p.thresholdDb}dB`,
            is_correct: p.id === "normal" ? 1 : 0,
            duration_ms: 1550,
            snr_db: p.thresholdDb <= 90 ? p.thresholdDb : 95,
            rt_ms: lat.w5 ? Math.round(lat.w5 * 100) : 0,
            hint_level: 1,
          });
        }
        if (q("#abrStatus")) {
          q("#abrStatus").textContent = saved
            ? `✓ ABR/BERA kaydı (${this.state.ear}, I–V ${lat.iv ?? "NR"} ms) SQLite'a eklendi.`
            : `ℹ ABR özeti hazır (${this.state.ear} · Dalga V ${lat.w5 ?? "NR"} ms · Eşik ${p.thresholdDb <= 90 ? p.thresholdDb + " dB nHL" : "NR"}).`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      q("#abrEarSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.ear));
      q("#abrPolSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.polarity));
      q("#abrStimSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.stim));
      q("#abrPresetBtns")?.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b.dataset.preset === this.state.presetId));
      if (q("#abrLvlRange")) q("#abrLvlRange").value = String(this.state.levelDb);
      if (q("#abrLvlLbl")) q("#abrLvlLbl").textContent = `${this.state.levelDb} dB nHL`;

      const lat = this._latenciesAt(Math.max(80, this.state.levelDb));
      if (q("#abrKpiW1")) q("#abrKpiW1").textContent = lat.w1 ? `${lat.w1} ms` : "Yok";
      if (q("#abrKpiW3")) q("#abrKpiW3").textContent = lat.w3 ? `${lat.w3} ms` : "Yok";
      if (q("#abrKpiW5")) q("#abrKpiW5").textContent = lat.w5 ? `${lat.w5} ms` : "Yok";
      const kIv = q("#abrKpiIv");
      if (kIv) {
        kIv.textContent = lat.iv ? `${lat.iv} ms` : "Yok";
        kIv.className = `kpi-val ${(lat.iv && lat.iv <= 4.4) ? "sud-abr-ok" : "sud-abr-warn"}`;
      }
      const iplRow = q("#abrIplRow");
      if (iplRow) {
        if (!lat.present) {
          iplRow.innerHTML = `<span class="sud-abr-warn">Senkronize nöral dalga yok (CM/ANSD değerlendirmesi)</span>`;
        } else {
          const iplDurum = lat.iv ? (lat.iv <= 4.4 ? "Normal ≤ 4.4 ms" : "Uzamış > 4.4 ms") : "Kısmi";
          iplRow.innerHTML =
            `<strong>Latans &amp; IPL:</strong> I = ${lat.w1 ?? "—"} ms · III = ${lat.w3 ?? "—"} ms · V = ${lat.w5 ?? "—"} ms ` +
            `· I–III: ${lat.ipl13 ?? "—"} ms · III–V: ${lat.ipl35 ?? "—"} ms · <strong>I–V IPL: ${lat.iv ?? "—"} ms (${iplDurum})</strong>`;
        }
      }
      const p = ABR_PRESETS[this.state.presetId] || ABR_PRESETS.normal;
      if (q("#abrClinicalNote")) q("#abrClinicalNote").textContent = p.note;
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#abrCanvas");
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

      const padL = 56, padR = 16, padT = 26, padB = 26;
      const pw = w - padL - padR, ph = h - padT - padB;
      const xOf = (ms) => padL + (ms / 12) * pw;

      ctx.strokeStyle = "rgba(148,163,184,0.16)";
      ctx.lineWidth = 1;
      for (let ms = 0; ms <= 12; ms += 2) {
        const x = xOf(ms);
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h - padB); ctx.stroke();
        ctx.fillStyle = "rgba(203,213,225,0.72)";
        ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(`${ms} ms`, x - 11, h - 8);
      }

      const preset = ABR_PRESETS[this.state.presetId] || ABR_PRESETS.normal;
      const traces = this.state.traces.length ? this.state.traces : [80];
      const rowH = ph / Math.max(1, traces.length);
      const earCol = this.state.ear === "L" ? "#38bdf8" : "#ef4444";

      traces.forEach((db, idx) => {
        const baseY = padT + (idx + 0.55) * rowH;
        const isActive = this.state.averaging && db === this.state.levelDb;
        const noiseScale = isActive ? Math.max(0.06, 1 - this.state.sweepNum / 2000) * 14 : 1.3;
        const lat = this._latenciesAt(db);
        const chirpGain = this.state.stim === "ce_chirp" ? 1.32 : 1.0;
        const amp = Math.min(rowH * 0.42, 22) * preset.ampScale * chirpGain * Math.max(0.35, db / 90);

        ctx.fillStyle = "rgba(226,232,240,0.85)";
        ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText(`${db} dB`, 6, baseY + 3);

        ctx.beginPath();
        for (let t = 0; t <= 12; t += 0.08) {
          let v = 0;
          if (preset.cmOnly && t >= 0.4 && t <= 2.6) {
            const sign = this.state.polarity === "cond" ? -1 : 1;
            v += sign * (this.state.polarity === "alt" ? 1.5 : 8.5) * Math.sin(t * 14) * Math.exp(-Math.pow((t - 1.3) / 0.65, 2));
          }
          if (lat.present) {
            if (lat.w1) v += amp * 0.65 * Math.exp(-Math.pow((t - lat.w1) / 0.28, 2));
            if (lat.w3) v += amp * 0.75 * Math.exp(-Math.pow((t - lat.w3) / 0.30, 2));
            if (lat.w5) {
              v += amp * 1.10 * Math.exp(-Math.pow((t - lat.w5) / 0.34, 2));
              v -= amp * 0.70 * Math.exp(-Math.pow((t - (lat.w5 + 0.72)) / 0.42, 2)); // SN10 çukuru
            }
          }
          const pseudoNoise = Math.sin(t * 37 + idx * 5 + this.state.sweepNum * 0.05) * noiseScale * 0.35;
          const x = xOf(t);
          const y = baseY - v + pseudoNoise;
          if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = earCol;
        ctx.lineWidth = db === this.state.levelDb ? 2.2 : 1.5;
        ctx.stroke();

        if (lat.present && !isActive) {
          const marks = [[lat.w1, "I"], [lat.w3, "III"], [lat.w5, "V"]];
          marks.forEach(([mLat, mLbl]) => {
            if (!mLat || mLat > 11.7) return;
            const mx = xOf(mLat);
            const my = baseY - amp * (mLbl === "V" ? 1.15 : 0.8);
            ctx.fillStyle = "#facc15";
            ctx.beginPath(); ctx.arc(mx, my, 2.7, 0, Math.PI * 2); ctx.fill();
            ctx.font = "bold 10px system-ui, sans-serif";
            ctx.fillText(mLbl, mx - 4, my - 5);
          });
        }
      });

      ctx.fillStyle = earCol;
      ctx.font = "bold 11.5px system-ui, sans-serif";
      ctx.fillText(`${this.state.ear === "R" ? "SAĞ (R)" : "SOL (L)"} · ${this.state.stim.toUpperCase()} (${this.state.polarity.toUpperCase()})`, padL + 4, 16);
    }
  }

  global.SudAbrPro = new SudAbrPro();
})(window);
