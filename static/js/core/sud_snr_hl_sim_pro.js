(function (global) {
  "use strict";

  const SIM_FREQS = [250, 500, 1000, 2000, 4000, 8000];
  const STYLE_ID = "sud-snr-hl-sim-pro-css";

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      .sud-snr-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:12px; }
      .sud-snr-sent-box {
        padding:12px 14px; border-radius:10px; border:1px solid var(--border);
        background:rgba(15,23,35,0.42); margin:8px 0 10px;
      }
      .sud-snr-sent-txt { font-size:17px; font-weight:700; line-height:1.35; margin-top:4px; }
      .sud-snr-bands {
        display:grid; grid-template-columns:repeat(6, minmax(0, 1fr)); gap:6px; margin:8px 0;
      }
      .sud-snr-band-cell {
        padding:6px 4px; border-radius:8px; border:1px solid var(--border);
        background:rgba(148,163,184,0.07); text-align:center; font-size:11px;
      }
      .sud-snr-band-cell strong { display:block; font-size:13px; margin-top:2px; }
      .sud-snr-band-cell small { display:block; font-size:10px; color:var(--muted); margin-top:2px; }
      .sud-snr-log {
        max-height:110px; overflow:auto; font-size:11.5px; color:var(--muted);
        border:1px solid var(--border); border-radius:8px; padding:6px 8px; margin-top:8px;
        display:grid; gap:3px;
      }
    `;
    document.head.appendChild(st);
  }

  class SudSnrHlSimPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.sentences = [];
      this.ctx = null;
      this.bufferCache = new Map();
      this.ssnBuffer = null;

      // Adaptif SNR-50 durumu (+15 .. -5 dB)
      this.snr = {
        curDb: 10,
        idx: 0,
        history: [], // { sent, snrDb, ok }
        activeNodes: [],
      };

      // Aile Danismanlik Cok Bantli Isitme Kaybi Simulatoru
      this.sim = {
        running: false,
        mode: "loss", // "normal" | "loss"
        ear: "R",     // "R" | "L" | "B"
        source: "sentences", // "sentences" | "mic"
        crowdDb: -18, // opsiyonel ortam gurultusu (-40 = kapali)
        thresholds: { 250: 15, 500: 20, 1000: 30, 2000: 45, 4000: 60, 8000: 65 },
        syncedFromAc40: false,
        nodes: [],
        filters: [],
        dryGain: null,
        wetGain: null,
        noiseGain: null,
        micStream: null,
        loopTimer: null,
        sentIdx: 0,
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

    _getSsnBuffer() {
      const ctx = this._ensureCtx();
      if (this.ssnBuffer && this.ssnBuffer.sampleRate === ctx.sampleRate) return this.ssnBuffer;
      // Gercek LTASS (Long-Term Average Speech Spectrum) yaklasimi: pembe/konusma zarfli gurultu
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 6);
      const buf = ctx.createBuffer(1, len, sr);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, lp = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + w * 0.065;
        b1 = 0.980 * b1 + w * 0.115;
        b2 = 0.900 * b2 + w * 0.195;
        const pink = (b0 + b1 + b2 + w * 0.14) * 0.55;
        // 3.5 kHz ustu yavas yuvarlama (LTASS speech-shaped)
        lp = lp + 0.36 * (pink - lp);
        out[i] = Math.max(-0.95, Math.min(0.95, lp));
      }
      this.ssnBuffer = buf;
      return buf;
    }

    async _fetchSentenceBuffer(text) {
      const clean = String(text || "").trim();
      if (!clean) return null;
      if (this.bufferCache.has(clean)) return this.bufferCache.get(clean);
      const ctx = this._ensureCtx();
      try {
        const r = await fetch("/api/ai/tts/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: clean,
            voice_profile: "emel_klinik",
            stage_id: "speech_snr",
            emotion: "neutral",
          }),
        });
        if (r.ok) {
          const d = await r.json();
          if (d && d.ready && d.audio_url) {
            const ab = await (await fetch(d.audio_url)).arrayBuffer();
            const dec = await ctx.decodeAudioData(ab.slice(0));
            this.bufferCache.set(clean, dec);
            return dec;
          }
        }
      } catch {}
      return null;
    }

    _stopSnrNodes() {
      this.snr.activeNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.snr.activeNodes = [];
    }

    async playSnrTrial() {
      this._stopSnrNodes();
      const item = this.sentences[this.snr.idx % Math.max(1, this.sentences.length)];
      if (!item) return;
      const ctx = this._ensureCtx();
      const speechBuf = await this._fetchSentenceBuffer(item.text);
      const dur = speechBuf ? speechBuf.duration : 2.6;
      const now = ctx.currentTime;

      const speechGainVal = 0.45;
      // Gercek SNR (dB): SNR = 20*log10(S/N) -> N = S * 10^(-SNR/20)
      const noiseGainVal = Math.min(0.95, Math.max(0.02, speechGainVal * Math.pow(10, -this.snr.curDb / 20)));

      // Konusma spektrumlu gurultu (SSN): cumleden 0.35 sn once baslar, 0.35 sn sonra biter
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this._getSsnBuffer();
      noiseSrc.loop = true;

      const ssnBp = ctx.createBiquadFilter();
      ssnBp.type = "peaking";
      ssnBp.frequency.value = 500;
      ssnBp.Q.value = 0.7;
      ssnBp.gain.value = 4.0;

      const ssnHs = ctx.createBiquadFilter();
      ssnHs.type = "highshelf";
      ssnHs.frequency.value = 2200;
      ssnHs.gain.value = -6.0;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.linearRampToValueAtTime(noiseGainVal, now + 0.18);
      noiseGain.gain.setValueAtTime(noiseGainVal, now + 0.35 + dur);
      noiseGain.gain.linearRampToValueAtTime(0.0001, now + 0.7 + dur);

      noiseSrc.connect(ssnBp).connect(ssnHs).connect(noiseGain).connect(ctx.destination);
      noiseSrc.start(now);
      noiseSrc.stop(now + 0.75 + dur);
      this.snr.activeNodes.push(noiseSrc, ssnBp, ssnHs, noiseGain);

      if (speechBuf) {
        const spSrc = ctx.createBufferSource();
        spSrc.buffer = speechBuf;
        const spGain = ctx.createGain();
        spGain.gain.setValueAtTime(speechGainVal, now + 0.35);
        spSrc.connect(spGain).connect(ctx.destination);
        spSrc.start(now + 0.35);
        this.snr.activeNodes.push(spSrc, spGain);
      } else if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
        const u = new global.SpeechSynthesisUtterance(item.text);
        u.lang = "tr-TR";
        global.setTimeout(() => global.speechSynthesis.speak(u), 300);
      }
    }

    _computeSnr50() {
      const hist = this.snr.history;
      if (!hist.length) return null;
      // Donus (reversal) noktalarinin ortalamasi; donus yoksa son 4 denemenin ortalamasi
      const reversals = [];
      for (let i = 1; i < hist.length; i++) {
        if (hist[i].ok !== hist[i - 1].ok) {
          reversals.push((hist[i].snrDb + hist[i - 1].snrDb) / 2);
        }
      }
      const arr = reversals.length >= 2 ? reversals : hist.slice(-Math.min(4, hist.length)).map((h) => h.snrDb);
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      return Math.round(mean * 10) / 10;
    }

    syncFromAc40Points(pointsInput) {
      const pts = Array.isArray(pointsInput)
        ? pointsInput
        : (this.k2?.ac40?.points || global.SudelojiK2Active?.ac40?.points || []);
      const acOnly = pts.filter((p) => String(p.conduction || "AC").toUpperCase() === "AC" && String(p.lens_state || "off") === "off");
      if (!acOnly.length) {
        this.sim.syncedFromAc40 = false;
        this._refreshSimUI();
        return;
      }

      let foundAny = false;
      const next = { ...this.sim.thresholds };
      SIM_FREQS.forEach((f) => {
        const matches = acOnly.filter((p) => {
          if (Number(p.freq_hz) !== f) return false;
          if (this.sim.ear === "B") return true;
          return String(p.ear || "R").toUpperCase() === this.sim.ear;
        });
        if (matches.length) {
          foundAny = true;
          const avg = matches.reduce((s, x) => s + Number(x.threshold_db || 0), 0) / matches.length;
          next[f] = Math.round(Math.max(-10, Math.min(100, avg)));
        }
      });

      if (foundAny) {
        this.sim.thresholds = next;
        this.sim.syncedFromAc40 = true;
        this._applyFilterGainsLive();
      } else {
        this.sim.syncedFromAc40 = false;
      }
      this._refreshSimUI();
    }

    _thresholdToFilterGainDb(thDb) {
      // Normal esik (<= 15 dB HL) -> 0 dB zayiflatma; her ek kayip Biquad zayiflatmasina cevrilir
      const lossAboveNorm = Math.max(0, Number(thDb || 0) - 15);
      return -Math.min(40, Math.round(lossAboveNorm * 0.72 * 10) / 10);
    }

    _applyFilterGainsLive() {
      if (!this.ctx || !this.sim.filters.length) return;
      const now = this.ctx.currentTime;
      this.sim.filters.forEach((flt, idx) => {
        const freq = SIM_FREQS[idx];
        const gainDb = this._thresholdToFilterGainDb(this.sim.thresholds[freq]);
        flt.gain.setTargetAtTime(gainDb, now, 0.04);
      });
      if (this.sim.dryGain && this.sim.wetGain) {
        const isLoss = this.sim.mode === "loss";
        this.sim.dryGain.gain.setTargetAtTime(isLoss ? 0.0001 : 0.92, now, 0.04);
        this.sim.wetGain.gain.setTargetAtTime(isLoss ? 1.0 : 0.0001, now, 0.04);
      }
      if (this.sim.noiseGain) {
        const nVal = this.sim.crowdDb <= -38 ? 0.0001 : Math.min(0.45, 0.35 * Math.pow(10, this.sim.crowdDb / 20));
        this.sim.noiseGain.gain.setTargetAtTime(nVal, now, 0.05);
      }
    }

    stopSim() {
      this.sim.running = false;
      if (this.sim.loopTimer) { global.clearTimeout(this.sim.loopTimer); this.sim.loopTimer = null; }
      this.sim.nodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); } catch {}
        try { n.disconnect(); } catch {}
      });
      this.sim.nodes = [];
      this.sim.filters = [];
      this.sim.dryGain = null;
      this.sim.wetGain = null;
      this.sim.noiseGain = null;
      if (this.sim.micStream) {
        this.sim.micStream.getTracks().forEach((t) => t.stop());
        this.sim.micStream = null;
      }
      this._refreshSimUI();
    }

    stopAll() {
      this._stopSnrNodes();
      this.stopSim();
    }

    async startSim() {
      this.stopSim();
      const ctx = this._ensureCtx();
      this.sim.running = true;

      // Giris otobusu -> A (Normal Dry) & B (6 Bantli Biquad Kayip Zinciri) -> Cikis
      const inBus = ctx.createGain();
      inBus.gain.value = 1.0;

      const dryGain = ctx.createGain();
      const wetGain = ctx.createGain();
      const outLim = ctx.createDynamicsCompressor();
      outLim.threshold.value = -6;
      outLim.ratio.value = 10;

      const filters = SIM_FREQS.map((freq, idx) => {
        const flt = ctx.createBiquadFilter();
        flt.type = idx === SIM_FREQS.length - 1 ? "highshelf" : "peaking";
        flt.frequency.value = freq;
        flt.Q.value = 1.1;
        flt.gain.value = this._thresholdToFilterGainDb(this.sim.thresholds[freq]);
        return flt;
      });

      inBus.connect(dryGain).connect(outLim);
      let head = inBus;
      filters.forEach((f) => { head.connect(f); head = f; });
      head.connect(wetGain).connect(outLim);
      outLim.connect(ctx.destination);

      // Opsiyonel kalabalik SSN gurultusu (inBus'a girer, boylece kayip filtresi gurultuyu de gercekci etkiler)
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this._getSsnBuffer();
      noiseSrc.loop = true;
      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.0001;
      noiseSrc.connect(noiseGain).connect(inBus);
      noiseSrc.start();

      this.sim.filters = filters;
      this.sim.dryGain = dryGain;
      this.sim.wetGain = wetGain;
      this.sim.noiseGain = noiseGain;
      this.sim.nodes.push(inBus, dryGain, wetGain, outLim, noiseSrc, noiseGain, ...filters);
      this._applyFilterGainsLive();

      if (this.sim.source === "mic") {
        try {
          this.sim.micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false }, video: false });
          const micNode = ctx.createMediaStreamSource(this.sim.micStream);
          micNode.connect(inBus);
          this.sim.nodes.push(micNode);
        } catch {
          this.stopSim();
          return;
        }
      } else {
        const playNextLoop = async () => {
          if (!this.sim.running) return;
          const item = this.sentences[this.sim.sentIdx % Math.max(1, this.sentences.length)];
          this.sim.sentIdx += 1;
          const buf = item ? await this._fetchSentenceBuffer(item.text) : null;
          if (!this.sim.running) return;
          if (buf) {
            const s = ctx.createBufferSource();
            s.buffer = buf;
            s.connect(inBus);
            s.start();
            this.sim.nodes.push(s);
            this.sim.loopTimer = global.setTimeout(playNextLoop, Math.round((buf.duration + 0.55) * 1000));
          } else {
            this.sim.loopTimer = global.setTimeout(playNextLoop, 2200);
          }
        };
        playNextLoop();
      }
      this._refreshSimUI();
    }

    async mount(hostEl, k2Instance) {
      if (!hostEl) return;
      injectStyles();
      this.host = hostEl;
      this.k2 = k2Instance || global.SudelojiK2Active || null;

      try {
        const resp = await fetch("/api/speech/lists", { cache: "no-store" });
        if (resp.ok) {
          const d = await resp.json();
          if (d && Array.isArray(d.snr_sentences)) this.sentences = d.snr_sentences;
        }
      } catch {}

      this._render();
      this._bind();
      this.syncFromAc40Points();
      this._refreshSnrUI();

      if (!this._ac40Bound) {
        this._ac40Bound = true;
        global.addEventListener("sudeloji:k2-ac40-updated", (e) => {
          this.syncFromAc40Points(e.detail?.points);
        });
      }
    }

    _render() {
      this.host.innerHTML = `
        <div class="sud-snr-grid">
          <div class="card">
            <h3>1. Gürültüde Konuşma — Adaptif SNR-50 (+15 .. −5 dB)</h3>
            <div class="field">
              <label><span>Aktif Sinyal / Gürültü Oranı (SSN)</span><strong id="snrCurDbLbl">+10 dB SNR</strong></label>
              <input id="snrDbRange" type="range" min="-5" max="15" step="1" value="10" />
            </div>

            <div class="sud-snr-sent-box">
              <div style="font-size:11px;color:var(--muted);" id="snrSentMeta">Cümle 1 / 20 · Konuşma Spektrumlu Gürültü (LTASS SSN)</div>
              <div class="sud-snr-sent-txt" id="snrSentTxt">—</div>
              <div style="font-size:11px;color:var(--muted);margin-top:4px;" id="snrSentKw">Anahtar kelimeler: —</div>
            </div>

            <div class="btn-row" style="margin-bottom:8px;">
              <button type="button" class="btn primary" id="snrPlayBtn" style="flex:1;">▶ Gürültülü Cümleyi Çal</button>
              <button type="button" class="btn danger" id="snrStopBtn">■ Dur</button>
            </div>

            <div class="btn-row" style="margin-bottom:10px;">
              <button type="button" class="btn ok" id="snrOkBtn" style="flex:1;">✓ Anladı (−2 dB Zorlaştır)</button>
              <button type="button" class="btn danger" id="snrBadBtn" style="flex:1;">✕ Anlamadı (+2 dB Kolaylaştır)</button>
            </div>

            <div class="kpi-grid" style="margin-bottom:8px;">
              <div class="kpi-box"><div class="kpi-label">SNR-50 Eşiği</div><div class="kpi-val" id="snrKpi50">—</div></div>
              <div class="kpi-box"><div class="kpi-label">Deneme</div><div class="kpi-val" id="snrKpiCnt">0</div></div>
              <div class="kpi-box"><div class="kpi-label">Klinik Yorum</div><div class="kpi-val" id="snrKpiVerdict" style="font-size:12px;">Bekliyor</div></div>
            </div>

            <div class="btn-row">
              <button type="button" class="btn primary" id="snrSaveBtn">SNR-50 Sonucunu Kaydet (DB)</button>
              <button type="button" class="btn" id="snrResetBtn">Sıfırla</button>
            </div>
            <div class="sud-snr-log" id="snrLog">Gürültüde konuşma testi +10 dB SNR ile başlamaya hazır.</div>
          </div>

          <div class="card">
            <h3>2. Çok Bantlı İşitme Kaybı Aile Danışmanlık Simülatörü</h3>
            <div class="ai-note" id="hlSimSyncNote" style="margin-bottom:8px;">
              AC40 sekmesinde işaretlediğiniz odyogram eşikleri bu 6 bantlı BiquadFilter zincirine otomatik ve canlı aktarılır.
            </div>

            <div class="btn-row" style="margin-bottom:8px;">
              <div class="k2-seg" id="hlSimEarSeg">
                <button type="button" data-val="R" class="active">Sağ AC40</button>
                <button type="button" data-val="L">Sol AC40</button>
                <button type="button" data-val="B">İki Kulak Ort.</button>
              </div>
              <div class="k2-seg" id="hlSimSrcSeg">
                <button type="button" data-val="sentences" class="active">Türkçe Konuşma</button>
                <button type="button" data-val="mic">Canlı Mikrofon</button>
              </div>
            </div>

            <div class="sud-snr-bands" id="hlSimBands"></div>

            <div class="field">
              <label><span>Anlık A / B Karşılaştırma (Aileye Dinletim)</span><strong id="hlSimModeLbl">B: Kayıplı Kulak (AC40)</strong></label>
              <div class="k2-seg" id="hlSimModeSeg" style="width:100%;">
                <button type="button" data-val="normal" style="flex:1;">A: Normal İşitme</button>
                <button type="button" data-val="loss" class="active" style="flex:1;">B: Kayıplı Kulak (AC40 Filtresi)</button>
              </div>
            </div>

            <div class="field">
              <label><span>Ortam Kalabalık Gürültüsü (SSN)</span><strong id="hlSimCrowdLbl">Hafif (−18 dB)</strong></label>
              <input id="hlSimCrowdRange" type="range" min="-40" max="0" step="2" value="-18" />
            </div>

            <div class="btn-row">
              <button type="button" class="btn primary" id="hlSimStartBtn" style="flex:1;">▶ Aile Simülatörünü Başlat</button>
              <button type="button" class="btn danger" id="hlSimStopBtn">■ Durdur</button>
              <button type="button" class="btn" id="hlSimResyncBtn">AC40'tan Çek</button>
            </div>
          </div>
        </div>
      `;
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);

      // SNR-50
      q("#snrDbRange")?.addEventListener("input", (e) => {
        this.snr.curDb = Number(e.target.value);
        this._refreshSnrUI();
      });
      q("#snrPlayBtn")?.addEventListener("click", () => this.playSnrTrial());
      q("#snrStopBtn")?.addEventListener("click", () => this._stopSnrNodes());

      const recordSnr = (ok) => {
        const item = this.sentences[this.snr.idx % Math.max(1, this.sentences.length)];
        if (!item) return;
        this.snr.history.push({ sent: item.text, snrDb: this.snr.curDb, ok: Boolean(ok) });
        this.snr.idx = (this.snr.idx + 1) % this.sentences.length;
        this.snr.curDb = Math.max(-5, Math.min(15, this.snr.curDb + (ok ? -2 : 2)));
        this._refreshSnrUI();
      };
      q("#snrOkBtn")?.addEventListener("click", () => recordSnr(true));
      q("#snrBadBtn")?.addEventListener("click", () => recordSnr(false));
      q("#snrResetBtn")?.addEventListener("click", () => {
        this._stopSnrNodes();
        this.snr.history = [];
        this.snr.curDb = 10;
        this.snr.idx = 0;
        this._refreshSnrUI();
      });
      q("#snrSaveBtn")?.addEventListener("click", async () => {
        const snr50 = this._computeSnr50();
        const val = snr50 !== null ? snr50 : this.snr.curDb;
        let saved = null;
        if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
          saved = await this.k2.postClinicalTrial({
            task_type: "speech_snr50",
            target_stimulus: `snr50_${this.snr.history.length}trials`,
            selected_stimulus: `${val}dB_SNR50`,
            is_correct: val <= 3 ? 1 : 0,
            snr_db: val,
            hint_level: 0,
          });
        }
        const log = q("#snrLog");
        if (log) {
          const msg = saved
            ? `✓ SNR-50 = ${val > 0 ? "+" : ""}${val} dB oturum veritabanına kaydedildi.`
            : `ℹ SNR-50 = ${val > 0 ? "+" : ""}${val} dB hesaplandı (DB kaydı için aktif oturum başlatın).`;
          log.innerHTML = `<div style="color:var(--ok);font-weight:600;">${msg}</div>` + log.innerHTML;
        }
      });

      // HL Simulator
      q("#hlSimEarSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.sim.ear = b.dataset.val;
          q("#hlSimEarSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          this.syncFromAc40Points();
        });
      });
      q("#hlSimSrcSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.sim.source = b.dataset.val;
          q("#hlSimSrcSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          if (this.sim.running) this.startSim();
        });
      });
      q("#hlSimModeSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.sim.mode = b.dataset.val;
          q("#hlSimModeSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          this._applyFilterGainsLive();
          this._refreshSimUI();
        });
      });
      q("#hlSimCrowdRange")?.addEventListener("input", (e) => {
        this.sim.crowdDb = Number(e.target.value);
        this._applyFilterGainsLive();
        this._refreshSimUI();
      });
      q("#hlSimStartBtn")?.addEventListener("click", () => this.startSim());
      q("#hlSimStopBtn")?.addEventListener("click", () => this.stopSim());
      q("#hlSimResyncBtn")?.addEventListener("click", () => this.syncFromAc40Points());
    }

    _refreshSnrUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      const item = this.sentences[this.snr.idx % Math.max(1, this.sentences.length)];
      if (q("#snrCurDbLbl")) q("#snrCurDbLbl").textContent = `${this.snr.curDb > 0 ? "+" : ""}${this.snr.curDb} dB SNR`;
      if (q("#snrDbRange")) q("#snrDbRange").value = String(this.snr.curDb);
      if (q("#snrSentMeta")) q("#snrSentMeta").textContent = `Cümle ${(this.snr.idx % Math.max(1, this.sentences.length)) + 1} / ${this.sentences.length} · LTASS SSN`;
      if (q("#snrSentTxt")) q("#snrSentTxt").textContent = item ? item.text : "Cümle listesi yükleniyor...";
      if (q("#snrSentKw")) q("#snrSentKw").textContent = item ? `Anahtar kelimeler: ${(item.keywords || []).join(" · ")}` : "";

      const snr50 = this._computeSnr50();
      if (q("#snrKpi50")) q("#snrKpi50").textContent = snr50 !== null ? `${snr50 > 0 ? "+" : ""}${snr50} dB` : "—";
      if (q("#snrKpiCnt")) q("#snrKpiCnt").textContent = String(this.snr.history.length);
      if (q("#snrKpiVerdict")) {
        q("#snrKpiVerdict").textContent = snr50 === null ? "Bekliyor"
          : snr50 <= 2 ? "Normal (≤ +2 dB)"
          : snr50 <= 7 ? "Hafif Zorluk"
          : "Belirgin Zorluk";
      }
      const log = q("#snrLog");
      if (log && this.snr.history.length) {
        log.innerHTML = this.snr.history.slice().reverse().map((h, i) =>
          `<div>#${this.snr.history.length - i} (${h.snrDb > 0 ? "+" : ""}${h.snrDb} dB) ${h.ok ? "✓" : "✕"} — ${h.sent}</div>`
        ).join("");
      }
    }

    _refreshSimUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);
      if (q("#hlSimModeLbl")) q("#hlSimModeLbl").textContent = this.sim.mode === "normal" ? "A: Normal İşitme" : "B: Kayıplı Kulak (AC40)";
      if (q("#hlSimCrowdLbl")) q("#hlSimCrowdLbl").textContent = this.sim.crowdDb <= -38 ? "Kapalı" : `${this.sim.crowdDb} dB`;
      if (q("#hlSimStartBtn")) q("#hlSimStartBtn").textContent = this.sim.running ? "● Simülatör Aktif (Yenile)" : "▶ Aile Simülatörünü Başlat";
      if (q("#hlSimSyncNote")) {
        q("#hlSimSyncNote").textContent = this.sim.syncedFromAc40
          ? `✓ Canlı AC40 (${this.sim.ear}) odyogram eşikleri 6 bantlı BiquadFilter zincirine bağlı. Odyogram değiştikçe filtre anında güncellenir.`
          : "AC40 odyogramında henüz eşik yok; varsayılan yüksek frekanslı presbiakuzi eğrisi yüklü. AC40'ta eşik işaretlediğinizde otomatik güncellenir.";
      }

      const bandsHost = q("#hlSimBands");
      if (bandsHost) {
        bandsHost.innerHTML = SIM_FREQS.map((f) => {
          const th = this.sim.thresholds[f] ?? 20;
          const g = this._thresholdToFilterGainDb(th);
          return `<div class="sud-snr-band-cell"><span>${f >= 1000 ? (f / 1000) + "k" : f} Hz</span><strong>${th} dB</strong><small>Filtre: ${g} dB</small></div>`;
        }).join("");
      }
    }
  }

  global.SudSnrHlSimPro = new SudSnrHlSimPro();
})(window);
