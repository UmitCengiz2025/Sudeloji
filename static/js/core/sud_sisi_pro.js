(function (global) {
  "use strict";

  const STYLE_ID = "sud-sisi-pro-css";

  const SISI_PROFILES = {
    cochlear: {
      id: "cochlear",
      btnLabel: "Koklear Kayıp (Rekrütman +)",
      sisiPct: 90,
      decayDb: 10,
      siteLabel: "Koklear (OHC)",
      ablbRight: [10, 25, 40, 55, 70, 85],
      ablbLeft: [50, 55, 62, 70, 78, 86], // Rekrutman: hizla esitleniyor
      note: "SISI skoru %90 (≥%70 koklear), Tone Decay yalnızca 10 dB ve ABLB merdiveni yüksek şiddetlerde eşitleşiyor (Tam Rekrütman): Koklear patoloji.",
    },
    normal: {
      id: "normal",
      btnLabel: "Normal İşitme",
      sisiPct: 10,
      decayDb: 5,
      siteLabel: "Normal",
      ablbRight: [10, 25, 40, 55, 70, 85],
      ablbLeft: [10, 25, 40, 55, 70, 85],
      note: "SISI %10 (≤%20), Tone Decay 5 dB ve ABLB basamakları simetrik/paralel: Normal işitsel sistem bulgusu.",
    },
    retrocochlear: {
      id: "retrocochlear",
      btnLabel: "Retrokoklear (VIII. Sinir · Yorgunluk)",
      sisiPct: 5,
      decayDb: 35,
      siteLabel: "Retrokoklear",
      ablbRight: [10, 25, 40, 55, 70, 85],
      ablbLeft: [50, 68, 84, 96, 105, 110], // Tersine ayrisma (decruitment)
      note: "Tone Decay ≥30 dB (35 dB hızlı adaptasyon/yorgunluk), SISI %5 ve ABLB'de dekruitment: Retrokoklear (VIII. sinir) lezyonu şüphesi.",
    },
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #k2SisiPanelHost, #k2SisiPanelHost * { box-sizing: border-box; min-width: 0; max-width: 100%; }
      .sud-sisi-grid { display: grid; grid-template-columns: minmax(320px, 415px) 1fr; gap: 12px; align-items: start; }
      @media (max-width: 920px) { .sud-sisi-grid { grid-template-columns: 1fr; } }
      .sud-sisi-presets { display: grid; grid-template-columns: 1fr; gap: 6px; margin: 6px 0 8px; }
      .sud-sisi-pbtn {
        padding: 7px 10px; border-radius: 7px; border: 1px solid var(--border);
        background: rgba(148,163,184,0.08); color: var(--ink); font-size: 12px; font-weight: 600;
        cursor: pointer; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .sud-sisi-pbtn.active { border-color: var(--accent); background: rgba(56,189,248,0.18); }
      .sud-sisi-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
      @media (max-width: 560px) { .sud-sisi-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      .sud-sisi-canvas {
        width: 100%; height: 265px; display: block; border-radius: 9px;
        border: 1px solid var(--border); background: rgba(8,14,24,0.9);
      }
    `;
    document.head.appendChild(st);
  }

  class SudSisiPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.ctx = null;
      this.osc = null;
      this.gain = null;
      this.pulseTimer = 0;
      this.decayTimer = 0;
      this.state = {
        mode: "sisi",       // "sisi" | "decay" | "ablb"
        ear: "R",
        freqHz: 2000,
        profileId: "cochlear",
        running: false,
        sisiCount: 20,
        sisiHits: 18,
        decaySec: 60,
        decayDbAdded: 10,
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

    stopAll() {
      if (this.pulseTimer) { global.clearInterval(this.pulseTimer); this.pulseTimer = 0; }
      if (this.decayTimer) { global.clearInterval(this.decayTimer); this.decayTimer = 0; }
      this.state.running = false;
      try { if (this.osc) this.osc.stop(); } catch (_) {}
      try { if (this.osc) this.osc.disconnect(); } catch (_) {}
      try { if (this.gain) this.gain.disconnect(); } catch (_) {}
      this.osc = null; this.gain = null;
      if (this.host) { this._refreshUI(); this._drawCanvas(); }
    }

    startLiveTest() {
      this.stopAll();
      const ctx = this._ensureCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(this.state.freqHz, now);
      gain.gain.setValueAtTime(0.06, now);

      if (typeof ctx.createStereoPanner === "function") {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(this.state.ear === "L" ? -0.9 : 0.9, now);
        gain.connect(pan); pan.connect(ctx.destination);
      } else {
        gain.connect(ctx.destination);
      }
      osc.connect(gain);
      osc.start(now);
      this.osc = osc; this.gain = gain;
      this.state.running = true;

      if (this.state.mode === "sisi") {
        this.state.sisiCount = 0;
        this.state.sisiHits = 0;
        this.pulseTimer = global.setInterval(() => {
          if (!this.state.running || !this.gain || !this.ctx) return;
          const t = this.ctx.currentTime;
          this.state.sisiCount += 1;
          this.gain.gain.cancelScheduledValues(t);
          this.gain.gain.setValueAtTime(0.06, t);
          this.gain.gain.linearRampToValueAtTime(0.095, t + 0.02); // +1..4 dB artis darbesi
          this.gain.gain.setValueAtTime(0.095, t + 0.22);
          this.gain.gain.linearRampToValueAtTime(0.06, t + 0.26);
          if (this.state.sisiCount >= 20) this.stopAll();
          else { this._refreshUI(); this._drawCanvas(); }
        }, 1200);
      } else if (this.state.mode === "decay") {
        this.state.decaySec = 60;
        this.state.decayDbAdded = 0;
        this.decayTimer = global.setInterval(() => {
          if (!this.state.running) return;
          this.state.decaySec = Math.max(0, this.state.decaySec - 1);
          if (this.state.decaySec === 0) this.stopAll();
          else { this._refreshUI(); this._drawCanvas(); }
        }, 250); // Hizlandirilmis egitim zamanlayicisi
      } else {
        // ABLB: sol/sag degisimi yerine ses ciktisini 2.2 sn calip durdur
        global.setTimeout(() => this.stopAll(), 2200);
      }
      this._refreshUI(); this._drawCanvas();
    }

    runFastSim() {
      this.stopAll();
      const pr = SISI_PROFILES[this.state.profileId] || SISI_PROFILES.cochlear;
      this.state.sisiCount = 20;
      this.state.sisiHits = Math.round((pr.sisiPct / 100) * 20);
      this.state.decayDbAdded = pr.decayDb;
      this.state.decaySec = 0;
      this._refreshUI(); this._drawCanvas();
      const st = this.host?.querySelector("#sisiStatus");
      if (st) st.textContent = `✓ Hızlı batarya simülasyonu tamamlandı: ${pr.btnLabel}`;
    }

    mount(hostEl, k2Ref) {
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Ref || global.SudelojiK2Active || null;
      this._render();
      this._bind();
      this._refreshUI();
      this._drawCanvas();
      global.SudLcdCanvas?.observe(this.host?.querySelector("#sisiCanvas"), () => this._drawCanvas());
    }

    _render() {
      const profilesHtml = Object.values(SISI_PROFILES).map((p) =>
        `<button type="button" class="sud-sisi-pbtn${p.id === this.state.profileId ? " active" : ""}" data-prof="${p.id}">${p.btnLabel}</button>`
      ).join("");

      this.host.innerHTML = `
        <div class="sud-sisi-grid">
          <div class="card">
            <h3>1. Koklear / Retrokoklear Ayırıcı Batarya</h3>
            <div class="field">
              <label>Test Modu</label>
              <div class="k2-seg" id="sisiModeSeg" style="width:100%;flex-wrap:wrap;">
                <button type="button" data-val="sisi" class="active" style="flex:1 1 95px;">SISI (%)</button>
                <button type="button" data-val="decay" style="flex:1 1 95px;">Tone Decay</button>
                <button type="button" data-val="ablb" style="flex:1 1 110px;">ABLB (Fowler)</button>
              </div>
            </div>

            <div class="btn-row" style="gap:8px;margin-bottom:8px;flex-wrap:wrap;">
              <div class="k2-seg" id="sisiEarSeg" style="flex:1 1 140px;">
                <button type="button" id="sisiEarR" data-val="R" class="active" style="flex:1;">Sağ (R)</button>
                <button type="button" id="sisiEarL" data-val="L" style="flex:1;">Sol (L)</button>
              </div>
              <div class="k2-seg" id="sisiFreqSeg" style="flex:1 1 180px;">
                <button type="button" data-val="500" style="flex:1;">500</button>
                <button type="button" data-val="1000" style="flex:1;">1k</button>
                <button type="button" data-val="2000" class="active" style="flex:1;">2k</button>
                <button type="button" data-val="4000" style="flex:1;">4k</button>
              </div>
            </div>

            <div class="field">
              <label>Klinik Lezyon Bölgesi Şablonu</label>
              <div class="sud-sisi-presets" id="sisiProfBtns">${profilesHtml}</div>
            </div>

            <div class="btn-row" style="margin-bottom:8px;flex-wrap:wrap;gap:6px;">
              <button type="button" class="btn primary" id="sisiStartBtn" style="flex:1 1 150px;">▶ Canlı Testi Başlat</button>
              <button type="button" class="btn ok" id="sisiActionBtn" style="flex:1 1 140px;">✓ Artışı Duydum!</button>
              <button type="button" class="btn danger" id="sisiStopBtn">■ Durdur</button>
            </div>
            <div class="btn-row">
              <button type="button" class="btn" id="sisiFastSimBtn" style="flex:1;">⚡ Hızlı 20-Deneme Simülasyonu</button>
            </div>
          </div>

          <div class="card">
            <h3>2. Ayırıcı Tanı Grafiği (SISI / Decay / Fowler Merdiven)</h3>
            <div class="sud-sisi-kpis">
              <div class="kpi-box"><div class="kpi-label">Aktif Test</div><div class="kpi-val" id="sisiKpiMode" style="font-size:13px;">SISI</div></div>
              <div class="kpi-box"><div class="kpi-label">Skor / Kayma</div><div class="kpi-val" id="sisiKpiScore">%90</div></div>
              <div class="kpi-box"><div class="kpi-label">Lokalizasyon</div><div class="kpi-val" id="sisiKpiSite" style="font-size:13px;">Koklear</div></div>
              <div class="kpi-box"><div class="kpi-label">Frekans</div><div class="kpi-val" id="sisiKpiFreq">2000 Hz</div></div>
            </div>

            <canvas id="sisiCanvas" class="sud-sisi-canvas"></canvas>

            <div id="sisiClinicalNote" class="ai-note" style="margin-top:8px;"></div>
            <div id="sisiStatus" class="ai-note" style="margin-top:6px;">SISI, Tone Decay ve ABLB sekmeleri arasında geçiş yapabilirsiniz.</div>

            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn primary" id="sisiSaveBtn">💾 Ölçümü Kaydet</button>
              <button type="button" class="btn" id="sisiPrintBtn">🖨 Yazdır / PDF</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);
      q("#sisiModeSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        this.state.mode = b.dataset.val;
        this._refreshUI(); this._drawCanvas();
      }));
      q("#sisiEarSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.ear = b.dataset.val; this._refreshUI(); this._drawCanvas();
      }));
      q("#sisiFreqSeg")?.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        this.state.freqHz = Number(b.dataset.val); this._refreshUI(); this._drawCanvas();
      }));
      q("#sisiProfBtns")?.querySelectorAll("[data-prof]").forEach((b) => b.addEventListener("click", () => {
        this.stopAll();
        const pr = SISI_PROFILES[b.dataset.prof];
        this.state.profileId = pr.id;
        this.state.sisiCount = 20;
        this.state.sisiHits = Math.round((pr.sisiPct / 100) * 20);
        this.state.decayDbAdded = pr.decayDb;
        this._refreshUI(); this._drawCanvas();
      }));
      q("#sisiStartBtn")?.addEventListener("click", () => this.startLiveTest());
      q("#sisiStopBtn")?.addEventListener("click", () => this.stopAll());
      q("#sisiFastSimBtn")?.addEventListener("click", () => this.runFastSim());
      q("#sisiActionBtn")?.addEventListener("click", () => {
        if (this.state.mode === "sisi") {
          this.state.sisiHits = Math.min(20, this.state.sisiHits + 1);
          if (this.state.sisiCount < this.state.sisiHits) this.state.sisiCount = this.state.sisiHits;
        } else if (this.state.mode === "decay") {
          this.state.decayDbAdded = Math.min(45, this.state.decayDbAdded + 5);
          this.state.decaySec = 60;
        }
        this._refreshUI(); this._drawCanvas();
      });
      q("#sisiPrintBtn")?.addEventListener("click", () => { try { global.print(); } catch (_) {} });
      q("#sisiSaveBtn")?.addEventListener("click", async () => {
        const pr = SISI_PROFILES[this.state.profileId] || SISI_PROFILES.cochlear;
        const pct = Math.round((this.state.sisiHits / Math.max(1, this.state.sisiCount)) * 100);
        let saved = null;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          saved = await this.k2.postClinicalTrial({
            task_type: `diff_${this.state.mode}`,
            target_stimulus: `${this.state.mode.toUpperCase()}_${this.state.ear}_${this.state.freqHz}Hz_${pr.id}`,
            selected_stimulus: `SISI=${pct}%|DECAY=${this.state.decayDbAdded}dB|SITE=${pr.siteLabel}`,
            is_correct: 1,
            duration_ms: 1200,
            snr_db: pct,
            rt_ms: this.state.decayDbAdded,
            hint_level: 1,
          });
        }
        if (q("#sisiStatus")) {
          q("#sisiStatus").textContent = saved
            ? `✓ Ayırıcı batarya (${this.state.mode.toUpperCase()} · ${pr.siteLabel}) SQLite'a kaydedildi.`
            : `ℹ Kayıt özeti hazır (SISI %${pct} · Tone Decay ${this.state.decayDbAdded} dB · ${pr.siteLabel}).`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      q("#sisiModeSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.mode));
      q("#sisiEarSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.val === this.state.ear));
      q("#sisiFreqSeg")?.querySelectorAll("button").forEach((b) => b.classList.toggle("active", Number(b.dataset.val) === this.state.freqHz));
      q("#sisiProfBtns")?.querySelectorAll("[data-prof]").forEach((b) => b.classList.toggle("active", b.dataset.prof === this.state.profileId));

      const pr = SISI_PROFILES[this.state.profileId] || SISI_PROFILES.cochlear;
      const pct = Math.round((this.state.sisiHits / Math.max(1, this.state.sisiCount)) * 100);
      if (q("#sisiKpiMode")) {
        q("#sisiKpiMode").textContent = this.state.mode === "sisi" ? "SISI" : (this.state.mode === "decay" ? "Tone Decay" : "ABLB");
      }
      if (q("#sisiKpiScore")) {
        q("#sisiKpiScore").textContent = this.state.mode === "sisi" ? `%${pct}` : (this.state.mode === "decay" ? `${this.state.decayDbAdded} dB` : (pr.id === "cochlear" ? "Rekrütman +" : (pr.id === "retrocochlear" ? "Dekruitment" : "Simetrik")));
      }
      if (q("#sisiKpiSite")) q("#sisiKpiSite").textContent = pr.siteLabel;
      if (q("#sisiKpiFreq")) q("#sisiKpiFreq").textContent = `${this.state.freqHz} Hz`;
      if (q("#sisiClinicalNote")) q("#sisiClinicalNote").textContent = pr.note;

      const actBtn = q("#sisiActionBtn");
      if (actBtn) {
        actBtn.textContent = this.state.mode === "decay" ? "Duyulmaz Oldu (+5 dB)" : "✓ Artışı Duydum!";
      }
    }

    _drawCanvas() {
      const canvas = this.host?.querySelector("#sisiCanvas");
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

      const pr = SISI_PROFILES[this.state.profileId] || SISI_PROFILES.cochlear;

      if (this.state.mode === "sisi") {
        // 20 denemelik SISI matrisi + yuzde bari
        const pct = Math.round((this.state.sisiHits / Math.max(1, this.state.sisiCount)) * 100);
        ctx.fillStyle = "#38bdf8"; ctx.font = "bold 12px system-ui, sans-serif";
        ctx.fillText(`SISI 1 dB Artış Algı Matrisi (${this.state.freqHz} Hz · ${this.state.ear}) — Skor: %${pct}`, 16, 22);

        const cols = 10, rows = 2;
        const padX = 24, padY = 48, cellW = (w - padX * 2) / cols, cellH = 44;
        for (let i = 0; i < 20; i++) {
          const r = Math.floor(i / cols), c = i % cols;
          const x = padX + c * cellW + 4, y = padY + r * (cellH + 10);
          const hit = i < this.state.sisiHits;
          const seen = i < this.state.sisiCount;
          ctx.fillStyle = !seen ? "rgba(148,163,184,0.12)" : (hit ? "rgba(34,197,94,0.38)" : "rgba(239,68,68,0.22)");
          ctx.fillRect(x, y, cellW - 8, cellH);
          ctx.strokeStyle = !seen ? "rgba(148,163,184,0.28)" : (hit ? "#22c55e" : "#ef4444");
          ctx.strokeRect(x, y, cellW - 8, cellH);
          ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 11px system-ui, sans-serif";
          ctx.fillText(`${i + 1}`, x + (cellW - 8) / 2 - 5, y + cellH / 2 + 4);
        }

        // Alt kisimda Koklear (%70-100) vs Normal (%0-20) skalasi
        const barX = 24, barY = 182, barW = w - 48, barH = 22;
        ctx.fillStyle = "rgba(148,163,184,0.16)"; ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = "rgba(34,197,94,0.25)"; ctx.fillRect(barX + barW * 0.70, barY, barW * 0.30, barH);
        ctx.fillStyle = pct >= 70 ? "#22c55e" : "#38bdf8";
        ctx.fillRect(barX, barY, (barW * pct) / 100, barH);
        ctx.fillStyle = "#cbd5e1"; ctx.font = "10.5px system-ui, sans-serif";
        ctx.fillText("0–20%: Normal / Retrokoklear", barX, barY + 38);
        ctx.fillText("70–100%: Koklear (Rekrütman)", barX + barW - 175, barY + 38);
      } else if (this.state.mode === "decay") {
        // Tone Decay basamak grafigi
        const padL = 46, padR = 18, padT = 28, padB = 28;
        const pw = w - padL - padR, ph = h - padT - padB;
        const yOf = (db) => padT + (db / 45) * ph;
        ctx.strokeStyle = "rgba(148,163,184,0.16)";
        [0, 10, 20, 30, 40].forEach((db) => {
          const y = yOf(db);
          ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
          ctx.fillStyle = "rgba(203,213,225,0.72)"; ctx.font = "10.5px system-ui, sans-serif";
          ctx.fillText(`+${db}`, 10, y + 3.5);
        });
        ctx.strokeStyle = "rgba(239,68,68,0.55)"; ctx.setLineDash([5, 3]);
        ctx.beginPath(); ctx.moveTo(padL, yOf(30)); ctx.lineTo(w - padR, yOf(30)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#fca5a5"; ctx.fillText("≥30 dB Retrokoklear Eşiği", w - 165, yOf(30) - 5);

        const steps = Math.max(1, Math.round(this.state.decayDbAdded / 5));
        ctx.beginPath();
        const segW = pw / (steps + 1);
        for (let s = 0; s <= steps; s++) {
          const x1 = padL + s * segW;
          const x2 = padL + (s + 1) * segW;
          const y = yOf(s * 5);
          if (s === 0) ctx.moveTo(x1, y); else ctx.lineTo(x1, y);
          ctx.lineTo(x2, y);
        }
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.fillStyle = "#38bdf8"; ctx.font = "bold 11.5px system-ui, sans-serif";
        ctx.fillText(`Olsen & Noffsinger Tone Decay (${this.state.freqHz} Hz) — Kayma: +${this.state.decayDbAdded} dB`, padL, 17);
      } else {
        // ABLB Fowler Laddergram (Sag vs Sol)
        const xL = w * 0.28, xR = w * 0.72, padT = 36, padB = 22;
        const ph = h - padT - padB;
        const yOf = (db) => padT + (db / 115) * ph;
        ctx.strokeStyle = "rgba(148,163,184,0.45)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(xL, padT); ctx.lineTo(xL, h - padB); ctx.moveTo(xR, padT); ctx.lineTo(xR, h - padB); ctx.stroke();
        ctx.fillStyle = "#ef4444"; ctx.font = "bold 11.5px system-ui, sans-serif"; ctx.fillText("Sağ (Referans)", xL - 42, 22);
        ctx.fillStyle = "#38bdf8"; ctx.fillText("Sol (Test Kulağı)", xR - 46, 22);

        pr.ablbRight.forEach((dbR, i) => {
          const dbL = pr.ablbLeft[i];
          const y1 = yOf(dbR), y2 = yOf(dbL);
          ctx.beginPath(); ctx.moveTo(xL, y1); ctx.lineTo(xR, y2);
          ctx.strokeStyle = "rgba(250,204,21,0.75)"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(xL, y1, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(xR, y2, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#cbd5e1"; ctx.font = "10px system-ui, sans-serif";
          ctx.fillText(`${dbR}`, xL - 24, y1 + 3);
          ctx.fillText(`${dbL}`, xR + 10, y2 + 3);
        });
      }
    }
  }

  global.SudSisiPro = new SudSisiPro();
})(window);
