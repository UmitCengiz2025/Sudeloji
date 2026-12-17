(function (global) {
  "use strict";

  const _canvasObservers = new WeakMap();
  global.SudLcdCanvas = {
    prepare(canvas) {
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      const w = rect && rect.width ? rect.width : (canvas.clientWidth || 0);
      const h = rect && rect.height ? rect.height : (canvas.clientHeight || 0);
      if (w < 20 || h < 20) return null;
      const dpr = Math.min(3, global.devicePixelRatio || 1);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      return { ctx, w, h, dpr };
    },
    observe(canvas, drawFn) {
      if (!canvas || typeof drawFn !== "function") return;
      if (_canvasObservers.has(canvas)) return;
      let raf = 0;
      const trigger = () => {
        if (raf) return;
        raf = global.requestAnimationFrame(() => {
          raf = 0;
          drawFn();
        });
      };
      let ro = null;
      if (typeof global.ResizeObserver === "function") {
        ro = new global.ResizeObserver(trigger);
        ro.observe(canvas);
      }
      global.addEventListener("resize", trigger);
      global.addEventListener("sudeloji:k2-tab", trigger);
      global.addEventListener("sud:sideLayoutChanged", () => {
        trigger();
        global.setTimeout(trigger, 230);
      });
      _canvasObservers.set(canvas, ro || true);
    },
  };

  const AC40_FREQS = [125, 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000];
  const PTA_FREQS = [500, 1000, 2000, 4000];

  const LING6_PHONEMES = [
    { id: "m", symbol: "/m/", band: "250–350 Hz" },
    { id: "u", symbol: "/u/", band: "300–800 Hz" },
    { id: "a", symbol: "/a/", band: "750–1200 Hz" },
    { id: "i", symbol: "/i/", band: "300 & 2400 Hz" },
    { id: "sh", symbol: "/ş/", band: "2000–4000 Hz" },
    { id: "s", symbol: "/s/", band: "4500–8000 Hz" },
  ];

  const RT60_PRESETS = [
    { id: "kabin", label: "Sessiz Kabin", rt60: 0.15, wet: 15, note: "Yalıtımlı odyometri kabini" },
    { id: "sinif", label: "Okul Sınıfı", rt60: 0.65, wet: 38, note: "Standart sınıf akustiği" },
    { id: "koridor", label: "Koridor", rt60: 1.35, wet: 54, note: "Sert yüzeyli yankılı koridor" },
    { id: "salon", label: "Spor Salonu", rt60: 2.40, wet: 68, note: "Yüksek yankılı geniş hacim" },
  ];

  const HOOD_CASES = [
    {
      id: "snik_unilateral",
      label: "Vaka 1: Tek Taraflı İleri SNİK (Hava Yolu)",
      meta: "Geniş Plato",
      mode: "AC",
      freqHz: 1000,
      trueAcTe: 75,
      trueBcTe: 75,
      acNte: 10,
      bcNte: 10,
      oeDb: 0,
      note: "Sağ kulakta 75 dB SNİK, sol kulak 10 dB normal. Maskesiz ölçümlerde 50 dB gölge eşik oluşur.",
    },
    {
      id: "conductive_narrow",
      label: "Vaka 2: İletim Tipi Kayıp (Dar Plato)",
      meta: "Aşırı Maskeleme Riski",
      mode: "AC",
      freqHz: 1000,
      trueAcTe: 55,
      trueBcTe: 10,
      acNte: 15,
      bcNte: 10,
      oeDb: 0,
      note: "Test kulağındaki 45 dB hava-kemik aralığı nedeniyle 50 dB üstü maskelemede aşırı maskeleme başlar.",
    },
    {
      id: "masking_dilemma",
      label: "Vaka 3: Çift Taraflı İletim (Maskeleme İkilemi)",
      meta: "ER-3A Çözümü",
      mode: "AC",
      freqHz: 500,
      trueAcTe: 75,
      trueBcTe: 15,
      acNte: 55,
      bcNte: 10,
      oeDb: 0,
      note: "TDH-39 (IA 40 dB) ile plato oluşmadan aşırı maskeleme başlar; ER-3A Insert (IA 60 dB) seçildiğinde temiz plato açılır.",
    },
    {
      id: "bc_occlusion",
      label: "Vaka 4: Kemik Yolu + Oklüzyon Etkisi (500 Hz)",
      meta: "IA = 0 dB",
      mode: "BC",
      freqHz: 500,
      trueAcTe: 60,
      trueBcTe: 45,
      acNte: 15,
      bcNte: 10,
      oeDb: 10,
      note: "Kemik yolunda IA 0 dB'dir; maskeleme başlangıcına 500 Hz oklüzyon etkisi (TDH-39: +10 dB) eklenmelidir.",
    },
  ];

  const RGDT_FREQS = [
    { id: "500", label: "500 Hz", freqHz: 500, isClick: false },
    { id: "1000", label: "1000 Hz", freqHz: 1000, isClick: false },
    { id: "2000", label: "2000 Hz", freqHz: 2000, isClick: false },
    { id: "4000", label: "4000 Hz", freqHz: 4000, isClick: false },
    { id: "click", label: "Geniş Bant Tık", freqHz: 0, isClick: true },
  ];

  const RGDT_GAPS = [0, 2, 5, 10, 15, 20, 25, 30, 40];

  function injectStyles() {
    if (document.getElementById("sudeloji-k2-style")) return;
    const style = document.createElement("style");
    style.id = "sudeloji-k2-style";
    style.textContent = `
      .k2-root { display: grid; gap: 12px; }
      body[data-focused-device]:not([data-focused-device=""]) .k2-subnav { display: none !important; }
      .k2-subnav {
        display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px;
        background: var(--surface); border: 1px solid var(--border);
        border-radius: 12px; padding: 6px;
      }
      @media (max-width: 960px) { .k2-subnav { grid-template-columns: repeat(3, 1fr); } }
      @media (max-width: 560px) { .k2-subnav { grid-template-columns: repeat(2, 1fr); } }
      .k2-tab {
        border: 1px solid transparent; background: transparent; color: var(--muted);
        border-radius: 9px; padding: 9px 8px; font-size: 12px; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 6px;
      }
      .k2-tab.active { background: var(--panel); color: var(--ink); border-color: var(--border); }
      .k2-tab svg { width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 1.5; }
      .k2-panel { display: none; gap: 14px; }
      .k2-panel.active { display: grid; }
      .k2-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 14px; }
      .k2-disclaimer {
        font-size: 12px; color: var(--muted); padding: 8px 12px;
        border: 1px solid var(--border); border-radius: 10px; background: var(--panel);
      }
      .k2-seg {
        display: inline-flex; flex-wrap: wrap; gap: 4px; background: var(--panel);
        border: 1px solid var(--border); border-radius: 9px; padding: 3px;
      }
      .k2-seg button {
        border: none; background: transparent; color: var(--muted);
        padding: 6px 10px; border-radius: 7px; font-size: 12px; cursor: pointer;
      }
      .k2-seg button.active { background: var(--accent); color: #ffffff; }
      .k2-freq-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(52px, 1fr)); gap: 6px; }
      .k2-freq-btn {
        border: 1px solid var(--border); background: var(--panel); color: var(--ink);
        border-radius: 8px; padding: 7px 4px; font-size: 12px; cursor: pointer; font-variant-numeric: tabular-nums;
      }
      .k2-freq-btn.active { border-color: var(--accent); background: var(--accent); color: #ffffff; }
      .k2-readout {
        display: flex; align-items: baseline; justify-content: space-between;
        padding: 10px 14px; border-radius: 10px; background: var(--panel);
        border: 1px solid var(--border); margin-bottom: 12px;
      }
      .k2-big-num { font-size: 26px; font-weight: 400; font-variant-numeric: tabular-nums; }
      .k2-big-num.val-flash { font-weight: 700; color: var(--accent); }
      .k2-svg-box {
        width: 100%; background: var(--panel); border: 1px solid var(--border);
        border-radius: 12px; padding: 8px; overflow: hidden;
      }
      .k2-svg-box svg { width: 100%; height: auto; display: block; }
      .k2-canvas {
        width: 100%; height: 156px; display: block; border-radius: 10px;
        background: var(--panel); border: 1px solid var(--border);
      }
      .k2-ling-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 10px; box-sizing: border-box; width: 100%; }
      .k2-ling-card {
        background: var(--panel); border: 1px solid var(--border); border-radius: 12px;
        padding: 12px; display: flex; flex-direction: column; gap: 8px; text-align: center;
      }
      .k2-ling-card.current { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
      .k2-ling-card.pass { border-color: var(--ok); }
      .k2-ling-card.fail { border-color: var(--danger); }
      .k2-ling-sym { font-size: 24px; font-weight: 400; color: var(--ink); }
      .k2-mini-row { display: flex; gap: 6px; justify-content: center; }
      .k2-mini-btn {
        flex: 1; border: 1px solid var(--border); background: var(--surface); color: var(--ink);
        border-radius: 8px; padding: 6px; font-size: 11px; cursor: pointer;
      }
      .k2-mini-btn.ok { border-color: var(--ok); color: var(--ok); }
      .k2-mini-btn.bad { border-color: var(--danger); color: var(--danger); }
      .k2-gap-pills { display: flex; flex-wrap: wrap; gap: 6px; }
      .k2-gap-pill {
        border: 1px solid var(--border); background: var(--panel); color: var(--muted);
        border-radius: 8px; padding: 5px 9px; font-size: 12px; font-variant-numeric: tabular-nums;
      }
      .k2-gap-pill.one { border-color: var(--warn); color: var(--warn); }
      .k2-gap-pill.two { border-color: var(--ok); color: var(--ok); }
      .k2-gap-pill.alarm { border-color: var(--danger); color: var(--danger); }
      .k2-choice-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 10px; }
      .k2-choice-btn {
        border: 1px solid var(--border); background: var(--panel); color: var(--ink);
        border-radius: 12px; padding: 18px 12px; font-size: 16px; cursor: pointer;
      }
      .k2-choice-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .k2-rgdt-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
      .k2-rgdt-table th, .k2-rgdt-table td {
        padding: 7px 8px; border-bottom: 1px solid var(--border); text-align: left; font-variant-numeric: tabular-nums;
      }
      .k2-rgdt-table th { color: var(--muted); font-weight: 500; }
    `;
    document.head.appendChild(style);
  }

  function flashValue(el, text) {
    if (!el || el.textContent === text) return;
    el.textContent = text;
    el.classList.remove("val-flash");
    void el.offsetWidth;
    el.classList.add("val-flash");
    global.setTimeout(() => el.classList.remove("val-flash"), 500);
  }

  function mountCustomDropdown(host, items, initialValue, onChange) {
    if (!host) return;
    let current = items.find((i) => i.value === initialValue) || items[0];
    host.className = "c-dropdown";
    host.innerHTML = `
      <button type="button" class="c-dd-trigger">
        <span class="c-dd-text">${current ? current.label : "Seçiniz"}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div class="c-dd-menu"></div>
    `;
    const trigger = host.querySelector(".c-dd-trigger");
    const textEl = host.querySelector(".c-dd-text");
    const menu = host.querySelector(".c-dd-menu");

    function renderItems() {
      menu.innerHTML = "";
      items.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "c-dd-item" + (current && item.value === current.value ? " selected" : "");
        btn.innerHTML = `<span>${item.label}</span><span style="color:var(--muted);font-size:11px;">${item.meta || ""}</span>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          current = item;
          textEl.textContent = item.label;
          host.classList.remove("open");
          renderItems();
          onChange(item.value, item);
        });
        menu.appendChild(btn);
      });
    }

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".c-dropdown.open").forEach((d) => { if (d !== host) d.classList.remove("open"); });
      host.classList.toggle("open");
    });
    renderItems();
  }

  class ClinicalAudioEngine {
    constructor(externalDsp) {
      this.externalDsp = externalDsp || null;
      this.ctx = null;
      this.limiter = null;
      this.analyser = null;
      this.toneNodes = [];
      this.pulseTimer = null;
      this.maskNodes = [];
      this.procNodes = [];
      this.micStream = null;
      this.noiseBuffer = null;
    }

    ensureContext() {
      if (this.externalDsp && typeof this.externalDsp.ensureContext === "function") {
        this.ctx = this.externalDsp.ensureContext();
      } else if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();

      if (!this.limiter) {
        this.limiter = this.ctx.createDynamicsCompressor();
        this.limiter.threshold.value = -8;
        this.limiter.knee.value = 6;
        this.limiter.ratio.value = 12;
        this.limiter.attack.value = 0.003;
        this.limiter.release.value = 0.12;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = 0.78;
        this.limiter.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
        if (global.SudelojiAudioTap) global.SudelojiAudioTap.register("output", "k2_clinical", this.analyser);
      }
      return this.ctx;
    }

    getWhiteNoiseBuffer(seconds) {
      const ctx = this.ensureContext();
      if (this.noiseBuffer && this.noiseBuffer.duration >= seconds) return this.noiseBuffer;
      const len = Math.floor(ctx.sampleRate * Math.max(4, seconds));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
      return buf;
    }

    getPinkNoiseBuffer(seconds) {
      const ctx = this.ensureContext();
      const len = Math.floor(ctx.sampleRate * Math.max(4, seconds));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
      return buf;
    }

    hlToGain(dbHl, calOffsetDb, freqHz, ear) {
      const extOff = (global.SudCalibration && typeof global.SudCalibration.getOffsetDb === "function")
        ? Number(global.SudCalibration.getOffsetDb(freqHz || 1000, ear || "B") || 0)
        : 0;
      const adj = Math.max(-10, Math.min(105, Number(dbHl) + Number(calOffsetDb || 0) + extOff));
      const linear = 0.00018 * Math.pow(10, adj / 26);
      return Math.min(0.65, Math.max(0.00005, linear));
    }

    startTone({ freqHz, dbHl, calOffsetDb, ear, mode }) {
      this.stopTone();
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const gainVal = this.hlToGain(dbHl, calOffsetDb, freqHz, ear);

      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqHz, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(ear === "L" ? -1 : 1, now);

      osc.connect(gain).connect(panner).connect(this.limiter);
      this.toneNodes.push(osc, gain, panner);

      if (mode === "warble") {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 5.0;
        lfoGain.gain.value = freqHz * 0.05;
        lfo.connect(lfoGain).connect(osc.frequency);
        lfo.start(now);
        this.toneNodes.push(lfo, lfoGain);
      }

      osc.start(now);
      if (mode === "pulsed") {
        let on = true;
        const togglePulse = () => {
          const t = ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(on ? gainVal : 0.0001, t, 0.015);
          on = !on;
        };
        togglePulse();
        this.pulseTimer = global.setInterval(togglePulse, 220);
      } else {
        gain.gain.linearRampToValueAtTime(gainVal, now + 0.025);
      }
    }

    stopTone() {
      if (this.pulseTimer) { global.clearInterval(this.pulseTimer); this.pulseTimer = null; }
      this.toneNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); if (typeof n.disconnect === "function") n.disconnect(); } catch {}
      });
      this.toneNodes = [];
    }

    startMasking({ type, freqHz, maskDb, calOffsetDb, testEar }) {
      this.stopMasking();
      if (!type || type === "off") return;
      const ctx = this.ensureContext();
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = type === "pink" ? this.getPinkNoiseBuffer(4) : this.getWhiteNoiseBuffer(4);
      src.loop = true;

      let last = src;
      if (type === "nbn") {
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(freqHz, now);
        bp.Q.setValueAtTime(4.2, now);
        src.connect(bp);
        last = bp;
        this.maskNodes.push(bp);
      }

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(this.hlToGain(maskDb, calOffsetDb, freqHz, testEar === "L" ? "R" : "L") * 0.7, now + 0.04);

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(testEar === "L" ? 1 : -1, now);

      last.connect(g).connect(panner).connect(this.limiter);
      src.start(now);
      this.maskNodes.push(src, g, panner);
    }

    stopMasking() {
      this.maskNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); if (typeof n.disconnect === "function") n.disconnect(); } catch {}
      });
      this.maskNodes = [];
    }

    playLing6(phonemeId, durationSec) {
      const ctx = this.ensureContext();
      const dur = durationSec || 1.1;
      const now = ctx.currentTime + 0.02;
      const end = now + dur;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.45, now + 0.08);
      env.gain.setValueAtTime(0.45, end - 0.12);
      env.gain.exponentialRampToValueAtTime(0.0001, end);
      env.connect(this.limiter);

      const voiced = {
        m: { f0: 145, formants: [[260, 5.0, 1.0], [1050, 7.0, 0.22]] },
        u: { f0: 160, formants: [[330, 5.5, 1.0], [760, 6.5, 0.55], [2300, 9.0, 0.12]] },
        a: { f0: 165, formants: [[750, 5.0, 1.0], [1220, 6.5, 0.72], [2550, 9.0, 0.25]] },
        i: { f0: 175, formants: [[290, 5.5, 0.9], [2350, 8.0, 0.75], [3100, 10.0, 0.35]] },
      };

      if (voiced[phonemeId]) {
        const cfg = voiced[phonemeId];
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(cfg.f0, now);
        const vib = ctx.createOscillator();
        const vibG = ctx.createGain();
        vib.frequency.value = 4.5;
        vibG.gain.value = 1.8;
        vib.connect(vibG).connect(osc.frequency);

        cfg.formants.forEach(([f, q, gs]) => {
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.setValueAtTime(f, now);
          bp.Q.setValueAtTime(q, now);
          const fg = ctx.createGain();
          fg.gain.value = gs;
          osc.connect(bp).connect(fg).connect(env);
        });
        osc.start(now); vib.start(now); osc.stop(end); vib.stop(end);
        return dur;
      }

      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.getWhiteNoiseBuffer(dur + 0.2);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(phonemeId === "sh" ? 2800 : 6200, now);
      bp.Q.setValueAtTime(phonemeId === "sh" ? 1.8 : 2.2, now);
      nSrc.connect(bp).connect(env);
      nSrc.start(now); nSrc.stop(end);
      return dur;
    }

    stopProcessing() {
      this.procNodes.forEach((n) => {
        try { if (typeof n.stop === "function") n.stop(); if (typeof n.disconnect === "function") n.disconnect(); } catch {}
      });
      this.procNodes = [];
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
    }

    buildDemoSpeechBuffer() {
      const ctx = this.ensureContext();
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * 2.6);
      const buf = ctx.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      const syllables = [
        { start: 0.08, end: 0.56, f0: 155, f1: 720, f2: 1200 },
        { start: 0.66, end: 1.18, f0: 185, f1: 320, f2: 2250 },
        { start: 1.28, end: 1.78, f0: 145, f1: 350, f2: 800 },
        { start: 1.88, end: 2.42, f0: 170, f1: 550, f2: 1850 },
      ];
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        let sample = 0;
        for (const s of syllables) {
          if (t >= s.start && t <= s.end) {
            const p = (t - s.start) / (s.end - s.start);
            const env = Math.sin(Math.PI * p);
            const gl = 0.50 * Math.sin(2 * Math.PI * s.f0 * t) + 0.35 * Math.sin(2 * Math.PI * s.f1 * t) + 0.25 * Math.sin(2 * Math.PI * s.f2 * t);
            const cons = p < 0.14 ? (Math.random() * 2 - 1) * 0.25 : 0;
            sample = (gl + cons) * env * 0.55;
            break;
          }
        }
        ch[i] = sample;
      }
      return buf;
    }

    async createInputSource(sourceSpec) {
      const ctx = this.ensureContext();
      if (sourceSpec.type === "mic") {
        this.micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false }, video: false });
        const src = ctx.createMediaStreamSource(this.micStream);
        this.procNodes.push(src);
        return { node: src, isStream: true };
      }
      if (sourceSpec.type === "media" && sourceSpec.audioUrl) {
        const buffer = this.externalDsp && typeof this.externalDsp.loadAudioBuffer === "function"
          ? await this.externalDsp.loadAudioBuffer(sourceSpec.audioUrl)
          : await ctx.decodeAudioData(await (await fetch(sourceSpec.audioUrl, { cache: "no-store" })).arrayBuffer());
        const src = ctx.createBufferSource();
        src.buffer = buffer; src.loop = Boolean(sourceSpec.loop);
        this.procNodes.push(src);
        return { node: src, isStream: false, duration: buffer.duration };
      }
      const demoBuf = this.buildDemoSpeechBuffer();
      const src = ctx.createBufferSource();
      src.buffer = demoBuf; src.loop = Boolean(sourceSpec.loop);
      this.procNodes.push(src);
      return { node: src, isStream: false, duration: demoBuf.duration };
    }

    createRectifierCurve() {
      const n = 2048, curve = new Float32Array(n);
      for (let i = 0; i < n; i++) curve[i] = Math.abs((i * 2) / (n - 1) - 1);
      return curve;
    }

    async startVocoder({ channels, envCutoffHz, sourceSpec }) {
      this.stopProcessing();
      const ctx = this.ensureContext();
      const input = await this.createInputSource(sourceSpec);
      const outGain = ctx.createGain();
      outGain.gain.value = 0.9;
      outGain.connect(this.limiter);
      this.procNodes.push(outGain);

      if (channels === 0) {
        input.node.connect(outGain);
      } else {
        const fMin = 200, fMax = 7000, ratio = Math.pow(fMax / fMin, 1 / channels);
        const rectCurve = this.createRectifierCurve();
        const carrierSrc = ctx.createBufferSource();
        carrierSrc.buffer = this.getWhiteNoiseBuffer(5);
        carrierSrc.loop = true;
        this.procNodes.push(carrierSrc);
        const scale = 2.8 / Math.sqrt(channels);

        for (let k = 0; k < channels; k++) {
          const f1 = fMin * Math.pow(ratio, k), f2 = fMin * Math.pow(ratio, k + 1);
          const fc = Math.sqrt(f1 * f2), q = Math.max(1.2, fc / Math.max(40, f2 - f1));
          const anaBp = ctx.createBiquadFilter(); anaBp.type = "bandpass"; anaBp.frequency.value = fc; anaBp.Q.value = q;
          const rect = ctx.createWaveShaper(); rect.curve = rectCurve;
          const envLp = ctx.createBiquadFilter(); envLp.type = "lowpass"; envLp.frequency.value = Math.max(40, Math.min(400, Number(envCutoffHz || 160)));
          const envScale = ctx.createGain(); envScale.gain.value = scale;
          const synBp = ctx.createBiquadFilter(); synBp.type = "bandpass"; synBp.frequency.value = fc; synBp.Q.value = q;
          const modGain = ctx.createGain(); modGain.gain.value = 0;

          input.node.connect(anaBp).connect(rect).connect(envLp).connect(envScale);
          envScale.connect(modGain.gain);
          carrierSrc.connect(synBp).connect(modGain).connect(outGain);
          this.procNodes.push(anaBp, rect, envLp, envScale, synBp, modGain);
        }
        carrierSrc.start();
      }
      if (!input.isStream) input.node.start();
      return input;
    }

    buildImpulseResponse(rt60Sec) {
      const ctx = this.ensureContext();
      const sr = ctx.sampleRate;
      const rt = Math.max(0.1, Math.min(3.0, Number(rt60Sec || 0.65)));
      const len = Math.floor(sr * Math.min(3.5, rt * 1.15));
      const ir = ctx.createBuffer(2, len, sr);
      const decayConst = 6.907755 / rt;
      for (let chIdx = 0; chIdx < 2; chIdx++) {
        const data = ir.getChannelData(chIdx);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const raw = (Math.random() * 2 - 1) * Math.exp(-decayConst * t);
          const alpha = Math.max(0.18, 0.85 - (t / (rt * 1.2)) * 0.6);
          lp = lp + alpha * (raw - lp);
          data[i] = lp * 0.85;
        }
      }
      return ir;
    }

    async startReverb({ rt60Sec, wetPct, sourceSpec }) {
      this.stopProcessing();
      const ctx = this.ensureContext();
      const input = await this.createInputSource(sourceSpec);
      const wetRatio = Math.max(0, Math.min(1, Number(wetPct || 40) / 100));
      const dryGain = ctx.createGain(), wetGain = ctx.createGain();
      dryGain.gain.value = Math.cos(wetRatio * Math.PI * 0.5);
      wetGain.gain.value = Math.sin(wetRatio * Math.PI * 0.5) * 1.15;
      const conv = ctx.createConvolver();
      conv.buffer = this.buildImpulseResponse(rt60Sec);

      input.node.connect(dryGain).connect(this.limiter);
      input.node.connect(conv).connect(wetGain).connect(this.limiter);
      this.procNodes.push(dryGain, wetGain, conv);
      if (!input.isStream) input.node.start();
      return input;
    }

    playHoodPreview({ freqHz, toneDb, maskDb }) {
      this.stopTone();
      this.stopMasking();
      this.startTone({ freqHz, dbHl: toneDb, calOffsetDb: 0, ear: "R", mode: "pulsed" });
      if (maskDb > 0) this.startMasking({ type: "nbn", freqHz, maskDb, calOffsetDb: 0, testEar: "R" });
      global.setTimeout(() => { this.stopTone(); this.stopMasking(); }, 1100);
    }

    buildRgdtBuffer({ freqHz, gapMs, toneDurMs = 17, isClick = false }) {
      const ctx = this.ensureContext();
      const sr = ctx.sampleRate;
      const padS = Math.round(0.02 * sr);
      const gapS = Math.round((Math.max(0, Number(gapMs)) / 1000) * sr);
      const burstMs = isClick ? 2.5 : Math.max(10, Number(toneDurMs));
      const burstS = Math.round((burstMs / 1000) * sr);
      const rampS = Math.max(1, Math.min(Math.floor(burstS / 3), Math.round((isClick ? 0.0004 : 0.0015) * sr)));

      const fillBurst = (arr, offset, length) => {
        for (let i = 0; i < length; i++) {
          let env = 1.0;
          if (i < rampS) env = 0.5 * (1 - Math.cos((Math.PI * i) / rampS));
          else if (i >= length - rampS) env = 0.5 * (1 - Math.cos((Math.PI * (length - 1 - i)) / rampS));
          const raw = isClick ? Math.random() * 2 - 1 : Math.sin((2 * Math.PI * freqHz * i) / sr);
          arr[offset + i] = raw * env * 0.65;
        }
      };

      const total = gapS === 0 ? padS * 2 + (isClick ? burstS : burstS * 2) : padS * 2 + burstS * 2 + gapS;
      const buffer = ctx.createBuffer(1, total, sr);
      const ch = buffer.getChannelData(0);
      if (gapS === 0) fillBurst(ch, padS, isClick ? burstS : burstS * 2);
      else { fillBurst(ch, padS, burstS); fillBurst(ch, padS + burstS + gapS, burstS); }
      return { buffer, sampleRate: sr };
    }

    playRgdtPair({ freqHz, gapMs, ear = "B", isClick = false }) {
      const ctx = this.ensureContext();
      const { buffer, sampleRate } = this.buildRgdtBuffer({ freqHz, gapMs, isClick });
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const panner = ctx.createStereoPanner();
      panner.pan.value = ear === "L" ? -1 : ear === "R" ? 1 : 0;
      src.connect(panner).connect(this.limiter);
      src.start();
      return { buffer, sampleRate, durationMs: Math.round((buffer.length / sampleRate) * 1000) };
    }

    stopAll() { this.stopTone(); this.stopMasking(); this.stopProcessing(); }
  }

  class SudelojiK2Clinical {
    constructor(opts = {}) {
      this.getSessionId = opts.getSessionId || (() => null);
      this.getCustomMedia = opts.getCustomMedia || (() => []);
      this.engine = new ClinicalAudioEngine(opts.dsp);
      this.host = null;
      const forcedDev = (document.body?.dataset?.focusedDevice || "").trim().toLowerCase();
      const validDevs = new Set(["ac40", "ling6", "vocoder", "rt60", "hood", "rgdt", "speech", "snr", "tinnitus", "tymp", "oae", "abr", "vestibular", "sisi", "hit", "assr", "rem_fit", "vemp", "capd", "ten", "vhit", "wbt"]);
      this.activeSub = validDevs.has(forcedDev) ? forcedDev : "ac40";
      this.rafId = null;

      this.ac40 = { ear: "R", freqHz: 1000, dbHl: 25, calOffsetDb: 0, mode: "continuous", maskType: "off", maskDb: 30, lensState: "off", conduction: "AC", maskedMode: false, noResponse: false, toneActive: false, points: [] };
      this.ling = { order: LING6_PHONEMES.map((p) => p.id), stepIdx: 0, results: {} };
      this.vocoder = { channels: 8, envCutoffHz: 160, sourceId: "demo_speech", running: false };
      this.rt60 = { seconds: 0.65, wetPct: 38, sourceId: "demo_speech", running: false };
      this.hood = { caseId: HOOD_CASES[0].id, iaDb: 40, maskDb: 0, showZones: false, plotted: [] };
      this.rgdt = {
        freqId: "1000", ear: "B", showWave: true, queue: [], qIndex: -1,
        currentGap: null, presentedAt: 0, awaitingAnswer: false,
        responses: { "500": {}, "1000": {}, "2000": {}, "4000": {}, click: {} },
        lastBuffer: null,
      };
    }

    mount(containerEl) {
      injectStyles();
      this.host = containerEl;
      global.SudelojiK2Active = this;
      global.SudelojiK2HoodAPI = {
        getCases: () => HOOD_CASES.map((c) => ({ ...c })),
        getActive: () => ({ caseData: { ...this._getHoodCase() }, iaDb: this.hood.iaDb, maskDb: this.hood.maskDb }),
      };
      this.host.innerHTML = this._template();
      this._bindSubNav();
      this._bindAC40();
      this._bindLing6();
      this._bindVocoder();
      this._bindRT60();
      this._bindHood();
      this._bindRGDT();
      this._renderAudiogramSVG();
      this._drawRT60Curve();
      this._renderHoodSVG();
      this._startSpectrumLoop();
      this.syncAudiogramsFromServer();
      const spHost = this.host.querySelector("#k2SpeechPanelHost");
      if (spHost && global.SudSpeechAudioPro) global.SudSpeechAudioPro.mount(spHost, this);
      const snrHost = this.host.querySelector("#k2SnrPanelHost");
      if (snrHost && global.SudSnrHlSimPro) global.SudSnrHlSimPro.mount(snrHost, this);
      const tinHost = this.host.querySelector("#k2TinnitusPanelHost");
      if (tinHost && global.SudTinnitusPro) global.SudTinnitusPro.mount(tinHost, this);
      const tympHost = this.host.querySelector("#k2TympPanelHost");
      if (tympHost && global.SudTympanometryPro) global.SudTympanometryPro.mount(tympHost, this);
      const oaeHost = this.host.querySelector("#k2OaePanelHost");
      if (oaeHost && global.SudOaePro) global.SudOaePro.mount(oaeHost, this);
      const abrHost = this.host.querySelector("#k2AbrPanelHost");
      if (abrHost && global.SudAbrPro) global.SudAbrPro.mount(abrHost, this);
      const vestHost = this.host.querySelector("#k2VestPanelHost");
      if (vestHost && global.SudVestibularPro) global.SudVestibularPro.mount(vestHost, this);
      const sisiHost = this.host.querySelector("#k2SisiPanelHost");
      if (sisiHost && global.SudSisiPro) global.SudSisiPro.mount(sisiHost, this);
      const hitHost = this.host.querySelector("#k2HitPanelHost");
      if (hitHost && global.SudHitPro) global.SudHitPro.mount(hitHost, this);
      const assrHost = this.host.querySelector("#k2AssrPanelHost");
      if (assrHost && global.SudAssrPro) global.SudAssrPro.mount(assrHost, this);
      const remFitHost = this.host.querySelector("#k2RemFitPanelHost");
      if (remFitHost && global.SudRemFitPro) global.SudRemFitPro.mount(remFitHost, this);
      const vempHost = this.host.querySelector("#k2VempPanelHost");
      if (vempHost && global.SudVempEcochgPro) global.SudVempEcochgPro.mount(vempHost, this);
      const capdHost = this.host.querySelector("#k2CapdPanelHost");
      if (capdHost && global.SudCapdPro) global.SudCapdPro.mount(capdHost, this);
      const tenHost = this.host.querySelector("#k2TenPanelHost");
      if (tenHost && global.SudTenPro) global.SudTenPro.mount(tenHost, this);
      const vhitHost = this.host.querySelector("#k2VhitPanelHost");
      if (vhitHost && global.SudVhitPro) global.SudVhitPro.mount(vhitHost, this);
      const wbtHost = this.host.querySelector("#k2WbtPanelHost");
      if (wbtHost && global.SudWbtPro) global.SudWbtPro.mount(wbtHost, this);
      this.host.querySelectorAll("[data-k2-tab]").forEach((b) => b.classList.toggle("active", b.dataset.k2Tab === this.activeSub));
      this.host.querySelectorAll("[data-k2-panel]").forEach((p) => p.classList.toggle("active", p.dataset.k2Panel === this.activeSub));
      if (this.activeSub === "rt60") this._drawRT60Curve();
      if (this.activeSub === "hood") this._renderHoodSVG();
      if (this.activeSub === "snr" && global.SudSnrHlSimPro) global.SudSnrHlSimPro.syncFromAc40Points();
      global.SudLcdCanvas.observe(this.host.querySelector("#k2RtCanvas"), () => this._drawRT60Curve());
      global.SudLcdCanvas.observe(this.host.querySelector("#k2RgdtCanvas"), () => this._drawRgdtWave());
      global.SudLcdCanvas.observe(this.host.querySelector("#k2VocCanvas"), () => { if (!this.vocoder?.running) { const c = this.host.querySelector("#k2VocCanvas"); if (c) this._clearBars(c); } });
      global.SudLcdCanvas.observe(this.host.querySelector("#k2LingSpectrum"), () => { const c = this.host.querySelector("#k2LingSpectrum"); if (c) this._clearBars(c); });
      global.dispatchEvent(new CustomEvent("sudeloji:k2-tab", { detail: { tab: this.activeSub } }));
    }

    unmount() {
      this.engine.stopAll();
      if (global.SudSpeechAudioPro) global.SudSpeechAudioPro.stopAudio();
      if (global.SudSnrHlSimPro) global.SudSnrHlSimPro.stopAll();
      if (global.SudTinnitusPro) global.SudTinnitusPro.stopAll();
      if (global.SudTympanometryPro) global.SudTympanometryPro.stopAll();
      if (global.SudOaePro) global.SudOaePro.stopAll();
      if (global.SudAbrPro) global.SudAbrPro.stopAll();
      if (global.SudVestibularPro) global.SudVestibularPro.stopAll();
      if (global.SudSisiPro) global.SudSisiPro.stopAll();
      if (global.SudHitPro) global.SudHitPro.stopAll();
      if (global.SudAssrPro) global.SudAssrPro.stopAll();
      if (global.SudRemFitPro) global.SudRemFitPro.stopAll();
      if (global.SudVempEcochgPro) global.SudVempEcochgPro.stopAll();
      if (global.SudCapdPro) global.SudCapdPro.stopAll();
      if (global.SudTenPro) global.SudTenPro.stopAll();
      if (global.SudVhitPro) global.SudVhitPro.stopAll();
      if (global.SudWbtPro) global.SudWbtPro.stopAll();
      if (this.rafId) { global.cancelAnimationFrame(this.rafId); this.rafId = null; }
      if (global.SudelojiK2Active === this) global.SudelojiK2Active = null;
      if (this.host) this.host.innerHTML = "";
    }

    setAc40ClinicalMode({ conduction, masked, noResponse } = {}) {
      if (conduction !== undefined) {
        this.ac40.conduction = String(conduction || "AC").toUpperCase() === "BC" ? "BC" : "AC";
      }
      if (masked !== undefined) {
        this.ac40.maskedMode = Boolean(masked);
      }
      if (noResponse !== undefined) {
        this.ac40.noResponse = Boolean(noResponse);
      }
    }

    _emitAc40Updated() {
      try {
        global.dispatchEvent(new CustomEvent("sudeloji:k2-ac40-updated", {
          detail: { points: this.ac40.points.map((p) => ({ ...p })) },
        }));
      } catch {}
    }

    async postClinicalTrial(payload) {
      const sid = this.getSessionId();
      if (!sid) return null;
      try {
        const resp = await fetch("/api/trials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sid, ...payload }),
        });
        if (!resp.ok) return null;
        return await resp.json();
      } catch {
        return null;
      }
    }

    markLingIdentifiedUI(phonemeId) {
      if (!phonemeId) return;
      this.ling.results[phonemeId] = true;
      this.ling.stepIdx = (this.ling.stepIdx + 1) % this.ling.order.length;
      this._renderLingGrid();
    }

    refreshMediaSources() {
      if (!this.host) return;
      const custom = (this.getCustomMedia() || []).map((m) => ({ value: `media:${m.audio_url}`, label: m.label, meta: m.group || "Kayıt" }));
      const items = [
        { value: "demo_speech", label: "Yerleşik 4 Heceli Konuşma Örneği", meta: "Çevrimdışı" },
        { value: "mic", label: "Canlı Mikrofon Girişi", meta: "Gerçek Zamanlı" },
        ...custom,
      ];
      mountCustomDropdown(this.host.querySelector("#k2VocSource"), items, this.vocoder.sourceId, (v) => { this.vocoder.sourceId = v; });
      mountCustomDropdown(this.host.querySelector("#k2RtSource"), items, this.rt60.sourceId, (v) => { this.rt60.sourceId = v; });
    }

    async syncAudiogramsFromServer() {
      const sid = this.getSessionId();
      if (!sid) return;
      try {
        const resp = await fetch(`/api/sessions/${encodeURIComponent(sid)}/audiograms`);
        if (!resp.ok) return;
        const rawPts = (await resp.json()).points || [];
        const dedup = new Map();
        rawPts.forEach((p) => {
          const norm = {
            ...p,
            ear: String(p.ear || "R").toUpperCase(),
            freq_hz: Number(p.freq_hz),
            threshold_db: Number(p.threshold_db),
            conduction: String(p.conduction || "AC").toUpperCase() === "BC" ? "BC" : "AC",
            masked: p.masked ? 1 : 0,
            no_response: p.no_response ? 1 : 0,
            lens_state: String(p.lens_state || "off").toLowerCase(),
          };
          const key = `${norm.ear}|${norm.freq_hz}|${norm.lens_state}|${norm.conduction}|${norm.masked}`;
          dedup.set(key, norm);
        });
        this.ac40.points = Array.from(dedup.values());
        this._renderAudiogramSVG();
        this._updatePtaMetrics();
        this._emitAc40Updated();
      } catch {}
    }

    _resolveSourceSpec(sourceId, loop) {
      if (sourceId === "mic") return { type: "mic", loop: false };
      if (String(sourceId).startsWith("media:")) return { type: "media", audioUrl: sourceId.slice(6), loop };
      return { type: "demo", loop };
    }

    _template() {
      return `
      <div class="k2-root">
        <div class="k2-disclaimer">
          Eğitim, simülasyon ve rehabilitasyon destek konsoludur. Standart kulaklıklar ANSI S3.6 klinik kalibrasyonlu değildir; mutlak tıbbi tanı koymaz.
        </div>

        <div class="k2-subnav" role="tablist">
          <button class="k2-tab active" data-k2-tab="ac40" type="button"><svg viewBox="0 0 24 24"><path d="M4 18V6m0 12h16M7 13l4-4 4 3 4-5"/></svg><span>AC40 Odyometre</span></button>
          <button class="k2-tab" data-k2-tab="ling6" type="button"><svg viewBox="0 0 24 24"><path d="M4 12h3l2-5 3 10 3-8 2 3h3"/></svg><span>Ling 6</span></button>
          <button class="k2-tab" data-k2-tab="vocoder" type="button"><svg viewBox="0 0 24 24"><path d="M5 16V8m4 10V6m4 11V7m4 8V9m3 5v-4"/></svg><span>CI Vokoder</span></button>
          <button class="k2-tab" data-k2-tab="rt60" type="button"><svg viewBox="0 0 24 24"><path d="M4 19c4 0 5-13 8-13s4 13 8 13"/></svg><span>RT60 Yankı</span></button>
          <button class="k2-tab" data-k2-tab="hood" type="button"><svg viewBox="0 0 24 24"><path d="M4 18l5-4h6l5-6"/><path d="M4 20h16"/></svg><span>Hood Maskeleme</span></button>
          <button class="k2-tab" data-k2-tab="rgdt" type="button"><svg viewBox="0 0 24 24"><path d="M4 12h4v-5h2v10h2v-5"/><path d="M15 12h1v-5h2v10h2v-5"/></svg><span>RGDT Boşluk</span></button>
          <button class="k2-tab" data-k2-tab="speech" type="button"><svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg><span>Konuşma (SRT/WRS)</span></button>
          <button class="k2-tab" data-k2-tab="snr" type="button"><svg viewBox="0 0 24 24"><path d="M3 12h3l2-6 3 12 3-9 2 5 2-2h3"/></svg><span>SNR-50 &amp; Kayıp Sim.</span></button>
          <button class="k2-tab" data-k2-tab="tinnitus" type="button"><svg viewBox="0 0 24 24"><path d="M3 12h5l2 6 2-12 2 6h7"/></svg><span>Tinnitus &amp; Notch</span></button>
          <button class="k2-tab" data-k2-tab="tymp" type="button"><svg viewBox="0 0 24 24"><path d="M3 18h4l3-12 4 12h7"/></svg><span>Timpanometri</span></button>
          <button class="k2-tab" data-k2-tab="oae" type="button"><svg viewBox="0 0 24 24"><path d="M4 16V8m4 10V6m4 12V4m4 10V8m4 6v-4"/></svg><span>OAE</span></button>
          <button class="k2-tab" data-k2-tab="abr" type="button"><svg viewBox="0 0 24 24"><path d="M2 15h4l2-8 3 11 3-9 2 6h6"/></svg><span>ABR / BERA</span></button>
          <button class="k2-tab" data-k2-tab="vestibular" type="button"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/></svg><span>Vestibüler</span></button>
          <button class="k2-tab" data-k2-tab="sisi" type="button"><svg viewBox="0 0 24 24"><path d="M5 18h4v-4h4v-4h4V6h3"/></svg><span>SISI · Decay</span></button>
          <button class="k2-tab" data-k2-tab="hit" type="button"><svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="2"/><path d="M7 14l4-4 3 3 3-4"/></svg><span>HIT Kutusu</span></button>
          <button class="k2-tab" data-k2-tab="assr" type="button"><svg viewBox="0 0 24 24"><path d="M3 16l3-8 3 10 3-12 3 11 3-7 3 6"/></svg><span>ASSR Çoklu</span></button>
          <button class="k2-tab" data-k2-tab="rem_fit" type="button"><svg viewBox="0 0 24 24"><path d="M4 17c3-7 7-11 11-11 3 0 5 2 5 5"/><path d="M4 13h16"/></svg><span>REM-FIT</span></button>
          <button class="k2-tab" data-k2-tab="vemp" type="button"><svg viewBox="0 0 24 24"><path d="M2 14h4l3-7 4 11 3-6 2 4h4"/></svg><span>VEMP · ECochG</span></button>
          <button class="k2-tab" data-k2-tab="capd" type="button"><svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="4"/><circle cx="16" cy="12" r="4"/><path d="M12 5v14"/></svg><span>CAPD</span></button>
          <button class="k2-tab" data-k2-tab="ten" type="button"><svg viewBox="0 0 24 24"><path d="M4 17h16"/><path d="M6 17v-5h3v5m3 0V9h3v8m3 0v-7h2v7"/></svg><span>TEN (HL)</span></button>
          <button class="k2-tab" data-k2-tab="vhit" type="button"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M8 12h8"/><path d="M12 8v8"/></svg><span>vHIT</span></button>
          <button class="k2-tab" data-k2-tab="wbt" type="button"><svg viewBox="0 0 24 24"><path d="M3 16c3-7 7-10 11-10 3 0 5 2 7 6"/><path d="M3 19h18"/></svg><span>Titan WBT</span></button>
        </div>

        <section class="k2-panel active" data-k2-panel="ac40">
          <div class="k2-grid">
            <div class="card">
              <h3>AC40 Kontrol Paneli</h3>
              <div class="k2-readout">
                <div><div style="font-size:11px;color:var(--muted);">Frekans · Kulak</div><div id="k2AcFreqRead" class="k2-big-num">1000 Hz · Sağ</div></div>
                <div style="text-align:right;"><div style="font-size:11px;color:var(--muted);">Göreceli Seviye</div><div id="k2AcDbRead" class="k2-big-num">25 dB</div></div>
              </div>
              <div class="field"><label>Frekans Seçimi (Hz)</label><div id="k2FreqStrip" class="k2-freq-strip"></div></div>
              <div class="k2-intensity-tone-row">
                <div class="k2-intensity-col">
                  <div class="field" style="margin-bottom:0;"><label><span>Şiddet (-10 .. 100 dB)</span><span id="k2DbStepLbl">25 dB</span></label><input id="k2DbRange" type="range" min="-10" max="100" step="5" value="25" /></div>
                </div>
                <button id="k2ToneHoldBtn" class="k2-tone-circle-btn" type="button" aria-label="Ton Ver veya Durdur"><span class="k2-tone-ico"><svg viewBox="0 0 24 24"><path d="M2 12c2.2-5 4.4-5 6.6 0s4.4 5 6.6 0 4.4-5 6.8 0"/></svg></span><span>TON</span></button>
              </div>
              <div class="field">
                <label>Kulak · Mod · Pasif Mercek (2026/018596)</label>
                <div class="btn-row">
                  <div class="k2-seg" id="k2EarSeg"><button type="button" data-val="R" class="active">Sağ (O)</button><button type="button" data-val="L">Sol (X)</button></div>
                  <div class="k2-seg" id="k2ModeSeg"><button type="button" data-val="continuous" class="active">Sürekli</button><button type="button" data-val="pulsed">Kesikli</button><button type="button" data-val="warble">Warble</button></div>
                  <div class="k2-seg" id="k2LensSeg"><button type="button" data-val="off" class="active">Mercek: Yok</button><button type="button" data-val="on">Mercek: Takılı</button></div>
                </div>
              </div>
              <div class="field"><label>Karşı Kulak Maskeleme</label><div id="k2MaskDd"></div></div>
              <div class="field"><label><span>Maskeleme Seviyesi</span><span id="k2MaskDbLbl">30 dB</span></label><input id="k2MaskRange" type="range" min="0" max="80" step="5" value="30" /></div>
              <div class="field"><label><span>Biyolojik Ofset</span><span id="k2CalLbl">0 dB</span></label><input id="k2CalRange" type="range" min="-20" max="20" step="1" value="0" /></div>
              <div class="btn-row">
                <button id="k2SavePtBtn" class="btn ok" type="button">Eşiği İşaretle</button>
                <button id="k2ClearAgBtn" class="btn danger" type="button">Grafiği Temizle</button>
              </div>
            </div>
            <div class="card">
              <h3>Canlı Odyogram ve SSO (500–4000 Hz)</h3>
              <div class="kpi-grid" style="margin-bottom:12px;">
                <div class="kpi-box"><div class="kpi-label">Sağ SSO (O)</div><div id="k2PtaR" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Sol SSO (X)</div><div id="k2PtaL" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Mercek Kazancı</div><div id="k2LensGain" class="kpi-val">—</div></div>
              </div>
              <div id="k2AudiogramHost" class="k2-svg-box"></div>
            </div>
          </div>
        </section>

        <section class="k2-panel" data-k2-panel="ling6">
          <div class="k2-grid">
            <div class="card">
              <h3>Ling 6 Seans Başı Cihaz Doğrulama Protokolü</h3>
              <div class="btn-row" style="margin-bottom:8px;">
                <button id="k2LingShuffleBtn" class="btn primary" type="button">Rastgele Sıra Başlat</button>
                <button id="k2LingPlayNextBtn" class="btn" type="button">Sıradaki Sesi Çal</button>
                <button id="k2LingResetBtn" class="btn" type="button">Kartı Sıfırla</button>
                <span id="k2LingScore" style="margin-left:auto;font-size:12.5px;color:var(--muted);align-self:center;">Doğrulama: 0 / 6</span>
              </div>
              <div id="k2LingGrid" class="k2-ling-grid"></div>
            </div>
            <div class="card">
              <h3>Canlı Frekans Bandı Spektrumu (250–8000 Hz)</h3>
              <canvas id="k2LingSpectrum" class="k2-canvas"></canvas>
              <div class="ai-note" style="margin-top:8px;">/m/, /u/, /a/, /i/, /ş/, /s/ sesleri 250–8000 Hz konuşma bandında çalındığında canlı enerji dağılımı LCD ekranda izlenir.</div>
            </div>
          </div>
        </section>

        <section class="k2-panel" data-k2-panel="vocoder">
          <div class="k2-grid">
            <div class="card">
              <h3>Koklear İmplant Gürültü-Bantlı Vokoder</h3>
              <div class="field"><label>Ses Kaynağı</label><div id="k2VocSource"></div></div>
              <div class="field">
                <label>Elektrot / Kanal Sayısı (Anlık A/B Geçiş)</label>
                <div class="k2-seg" id="k2VocChSeg">
                  <button type="button" data-val="0">Orijinal</button>
                  <button type="button" data-val="4">4 Kanal</button>
                  <button type="button" data-val="8" class="active">8 Kanal</button>
                  <button type="button" data-val="16">16 Kanal</button>
                </div>
              </div>
              <div class="field"><label><span>Zarf Kesim Frekansı</span><span id="k2VocEnvLbl">160 Hz</span></label><input id="k2VocEnvRange" type="range" min="50" max="360" step="10" value="160" /></div>
              <div class="btn-row">
                <button id="k2VocStartBtn" class="btn primary" type="button">Vokoderi Başlat</button>
                <button id="k2VocStopBtn" class="btn danger" type="button">Durdur</button>
              </div>
            </div>
            <div class="card">
              <h3>Aktif Kanal Enerji Çubukları (200–7000 Hz)</h3>
              <canvas id="k2VocCanvas" class="k2-canvas"></canvas>
              <div id="k2VocStatus" class="ai-note" style="margin-top:10px;">Orijinal, 8 kanal ve 4 kanal arasında geçiş yaparak spektral çözünürlük farkını dinletebilirsiniz.</div>
            </div>
          </div>
        </section>

        <section class="k2-panel" data-k2-panel="rt60">
          <div class="k2-grid">
            <div class="card">
              <h3>RT60 Oda Akustiği ve Yankılanma Simülatörü</h3>
              <div class="field"><label>Ses Kaynağı</label><div id="k2RtSource"></div></div>
              <div class="field"><label>Hızlı Oda Önayarları</label><div class="btn-row" id="k2RtPresets"></div></div>
              <div class="field"><label><span>Yankılanma Süresi (RT60)</span><span id="k2RtValLbl">0.65 sn</span></label><input id="k2RtRange" type="range" min="0.10" max="2.80" step="0.05" value="0.65" /></div>
              <div class="field"><label><span>Yankı Karışımı (Wet / Dry)</span><span id="k2RtWetLbl">%38</span></label><input id="k2RtWetRange" type="range" min="0" max="100" step="2" value="38" /></div>
              <div class="btn-row">
                <button id="k2RtStartBtn" class="btn primary" type="button">Yankılı Dinlet</button>
                <button id="k2RtStopBtn" class="btn danger" type="button">Durdur</button>
              </div>
            </div>
            <div class="card">
              <h3>Üstel Sönüm Eğrisi (-60 dB Eşiği)</h3>
              <canvas id="k2RtCanvas" class="k2-canvas"></canvas>
              <div id="k2RtInfo" class="ai-note" style="margin-top:10px;">Okul sınıfları için önerilen RT60 değeri 0,60 sn altındadır.</div>
            </div>
          </div>
        </section>

        <section class="k2-panel" data-k2-panel="hood">
          <div class="k2-grid">
            <div class="card">
              <h3>Hood Maskeleme Platosu Eğitim Konsolu</h3>
              <div class="field"><label>Klinik Eğitim Vakası</label><div id="k2HoodCaseDd"></div></div>
              <div id="k2HoodCaseNote" class="ai-note" style="margin-bottom:12px;"></div>
              <div class="field">
                <label>Dönüştürücü ve Kulaklar Arası Atenuasyon (IA)</label>
                <div class="k2-seg" id="k2HoodIaSeg">
                  <button type="button" data-val="40" class="active">TDH-39 (IA 40 dB)</button>
                  <button type="button" data-val="60">ER-3A Insert (IA 60 dB)</button>
                </div>
              </div>
              <div class="field"><label><span>Maskeleme Seviyesi (NTE — dB EM)</span><span id="k2HoodMaskLbl">0 dB</span></label><input id="k2HoodMaskRange" type="range" min="0" max="115" step="5" value="0" /></div>
              <div class="btn-row" style="margin-bottom:10px;">
                <button id="k2HoodPlotBtn" class="btn primary" type="button">Eşiği Ölç ve İşaretle</button>
                <button id="k2HoodStep5Btn" class="btn" type="button">+5 dB</button>
                <button id="k2HoodStep10Btn" class="btn" type="button">+10 dB</button>
                <button id="k2HoodListenBtn" class="btn" type="button">Dinle</button>
              </div>
              <div class="btn-row">
                <button id="k2HoodZonesBtn" class="btn" type="button">Eğitmen Çözüm Bölgeleri: Kapalı</button>
                <button id="k2HoodResetBtn" class="btn danger" type="button">Sıfırla</button>
              </div>
            </div>
            <div class="card">
              <h3>Canlı Hood Plato Grafiği</h3>
              <div class="kpi-grid" style="margin-bottom:12px;">
                <div class="kpi-box"><div class="kpi-label">Maske (NTE)</div><div id="k2HoodKpiMask" class="kpi-val">0 dB</div></div>
                <div class="kpi-box"><div class="kpi-label">Ölçülen Eşik</div><div id="k2HoodKpiApp" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Durum</div><div id="k2HoodKpiZone" class="kpi-val" style="font-size:14px;">Bekliyor</div></div>
              </div>
              <div id="k2HoodSvgHost" class="k2-svg-box"></div>
              <div id="k2HoodVerdict" class="ai-note" style="margin-top:10px;">Önce 0 dB ölçümü işaretleyin, ardından +5/+10 dB adımlarla plato arayın.</div>
            </div>
          </div>
        </section>

        <section class="k2-panel" data-k2-panel="rgdt">
          <div class="k2-grid">
            <div class="card">
              <h3>RGDT Zamansal Boşluk Algılama (0–40 ms)</h3>
              <div class="field"><label>Test Frekansı / Uyaran Tipi</label><div id="k2RgdtFreqDd"></div></div>
              <div class="field">
                <label>Kulak Yönlendirme</label>
                <div class="k2-seg" id="k2RgdtEarSeg">
                  <button type="button" data-val="B" class="active">Binaural</button>
                  <button type="button" data-val="R">Sağ</button>
                  <button type="button" data-val="L">Sol</button>
                </div>
              </div>
              <div class="btn-row" style="margin-bottom:10px;">
                <button id="k2RgdtStartBtn" class="btn primary" type="button">Rastgele 9 Deneme Başlat</button>
                <button id="k2RgdtReplayBtn" class="btn" type="button" disabled>Tekrar Çal</button>
                <button id="k2RgdtWaveToggle" class="btn" type="button">Dalga Formu: Açık</button>
                <button id="k2RgdtResetBtn" class="btn danger" type="button">Sıfırla</button>
              </div>
              <div id="k2RgdtPrompt" class="ai-note">0, 2, 5, 10, 15, 20, 25, 30 ve 40 ms boşluklar rastgele sırada sunulur.</div>
              <div class="k2-choice-row">
                <button id="k2RgdtBtn1" class="k2-choice-btn" type="button" disabled>1 Ses (Tek)</button>
                <button id="k2RgdtBtn2" class="k2-choice-btn" type="button" disabled>2 Ses (Çift)</button>
              </div>
              <div style="margin-top:12px;"><div id="k2RgdtPills" class="k2-gap-pills"></div></div>
            </div>
            <div class="card">
              <h3>Bileşik RGDT Eşiği ve Dalga Formu</h3>
              <div class="kpi-grid" style="margin-bottom:10px;">
                <div class="kpi-box"><div class="kpi-label">Aktif Frekans</div><div id="k2RgdtKpiFreq" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Bileşik RGDT</div><div id="k2RgdtKpiComp" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Norm</div><div id="k2RgdtKpiNorm" class="kpi-val" style="font-size:14px;">20 ms altı</div></div>
              </div>
              <canvas id="k2RgdtCanvas" class="k2-canvas"></canvas>
              <table class="k2-rgdt-table">
                <thead><tr><th>Uyaran</th><th>İlerleme</th><th>Eşik (ms)</th><th>0 ms Kontrol</th></tr></thead>
                <tbody id="k2RgdtSummaryBody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <section class="k2-panel" data-k2-panel="speech" id="k2SpeechPanelHost"></section>
        <section class="k2-panel" data-k2-panel="snr" id="k2SnrPanelHost"></section>
        <section class="k2-panel" data-k2-panel="tinnitus" id="k2TinnitusPanelHost"></section>
        <section class="k2-panel" data-k2-panel="tymp" id="k2TympPanelHost"></section>
        <section class="k2-panel" data-k2-panel="oae" id="k2OaePanelHost"></section>
        <section class="k2-panel" data-k2-panel="abr" id="k2AbrPanelHost"></section>
        <section class="k2-panel" data-k2-panel="vestibular" id="k2VestPanelHost"></section>
        <section class="k2-panel" data-k2-panel="sisi" id="k2SisiPanelHost"></section>
        <section class="k2-panel" data-k2-panel="hit" id="k2HitPanelHost"></section>
        <section class="k2-panel" data-k2-panel="assr" id="k2AssrPanelHost"></section>
        <section class="k2-panel" data-k2-panel="rem_fit" id="k2RemFitPanelHost"></section>
        <section class="k2-panel" data-k2-panel="vemp" id="k2VempPanelHost"></section>
        <section class="k2-panel" data-k2-panel="capd" id="k2CapdPanelHost"></section>
        <section class="k2-panel" data-k2-panel="ten" id="k2TenPanelHost"></section>
        <section class="k2-panel" data-k2-panel="vhit" id="k2VhitPanelHost"></section>
        <section class="k2-panel" data-k2-panel="wbt" id="k2WbtPanelHost"></section>
      </div>`;
    }

    _bindSubNav() {
      this.host.querySelectorAll("[data-k2-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.engine.stopAll();
          if (global.SudSpeechAudioPro) global.SudSpeechAudioPro.stopAudio();
          if (global.SudSnrHlSimPro) global.SudSnrHlSimPro.stopAll();
          if (global.SudTinnitusPro) global.SudTinnitusPro.stopAll();
      if (global.SudTympanometryPro) global.SudTympanometryPro.stopAll();
      if (global.SudOaePro) global.SudOaePro.stopAll();
      if (global.SudAbrPro) global.SudAbrPro.stopAll();
      if (global.SudVestibularPro) global.SudVestibularPro.stopAll();
      if (global.SudSisiPro) global.SudSisiPro.stopAll();
      if (global.SudHitPro) global.SudHitPro.stopAll();
      if (global.SudAssrPro) global.SudAssrPro.stopAll();
      if (global.SudRemFitPro) global.SudRemFitPro.stopAll();
      if (global.SudVempEcochgPro) global.SudVempEcochgPro.stopAll();
      if (global.SudCapdPro) global.SudCapdPro.stopAll();
      if (global.SudTenPro) global.SudTenPro.stopAll();
      if (global.SudVhitPro) global.SudVhitPro.stopAll();
      if (global.SudWbtPro) global.SudWbtPro.stopAll();
          this.ac40.toneActive = false; this.vocoder.running = false; this.rt60.running = false;
          this.activeSub = btn.dataset.k2Tab;
          this.host.querySelectorAll("[data-k2-tab]").forEach((b) => b.classList.toggle("active", b === btn));
          this.host.querySelectorAll("[data-k2-panel]").forEach((p) => p.classList.toggle("active", p.dataset.k2Panel === this.activeSub));
          if (this.activeSub === "rt60") this._drawRT60Curve();
          if (this.activeSub === "hood") this._renderHoodSVG();
          if (this.activeSub === "rgdt") this._drawRgdtWave();
          if (this.activeSub === "snr" && global.SudSnrHlSimPro) global.SudSnrHlSimPro.syncFromAc40Points();
          global.dispatchEvent(new CustomEvent("sudeloji:k2-tab", { detail: { tab: this.activeSub } }));
        });
      });
    }

    _bindAC40() {
      const strip = this.host.querySelector("#k2FreqStrip");
      AC40_FREQS.forEach((f) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "k2-freq-btn" + (f === this.ac40.freqHz ? " active" : "");
        b.textContent = f >= 1000 ? `${f / 1000}k` : String(f);
        b.addEventListener("click", () => {
          this.ac40.freqHz = f;
          strip.querySelectorAll(".k2-freq-btn").forEach((x) => x.classList.toggle("active", x === b));
          this._updateAcReadout();
          if (this.ac40.toneActive) this._restartAcTone();
          if (this.ac40.maskType !== "off") this._restartMasking();
        });
        strip.appendChild(b);
      });

      const dbRange = this.host.querySelector("#k2DbRange");
      dbRange.addEventListener("input", () => {
        this.ac40.dbHl = Number(dbRange.value);
        this.host.querySelector("#k2DbStepLbl").textContent = `${this.ac40.dbHl} dB`;
        this._updateAcReadout();
        if (this.ac40.toneActive) this._restartAcTone();
      });

      const bindSeg = (sel, prop, cb) => {
        const seg = this.host.querySelector(sel);
        seg.querySelectorAll("button").forEach((b) => {
          b.addEventListener("click", () => {
            this.ac40[prop] = b.dataset.val;
            seg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
            if (cb) cb();
          });
        });
      };
      bindSeg("#k2EarSeg", "ear", () => { this._updateAcReadout(); if (this.ac40.toneActive) this._restartAcTone(); if (this.ac40.maskType !== "off") this._restartMasking(); });
      bindSeg("#k2ModeSeg", "mode", () => { if (this.ac40.toneActive) this._restartAcTone(); });
      bindSeg("#k2LensSeg", "lensState");

      mountCustomDropdown(this.host.querySelector("#k2MaskDd"), [
        { value: "off", label: "Maskeleme Kapalı" },
        { value: "nbn", label: "Dar Bant Gürültü (NBN)", meta: "Frekansa kilitli" },
        { value: "white", label: "Geniş Bant Beyaz Gürültü" },
        { value: "pink", label: "Pembe Gürültü" },
      ], "off", (val) => { this.ac40.maskType = val; this._restartMasking(); });

      this.host.querySelector("#k2MaskRange").addEventListener("input", (e) => {
        this.ac40.maskDb = Number(e.target.value);
        this.host.querySelector("#k2MaskDbLbl").textContent = `${this.ac40.maskDb} dB`;
        if (this.ac40.maskType !== "off") this._restartMasking();
      });
      this.host.querySelector("#k2CalRange").addEventListener("input", (e) => {
        this.ac40.calOffsetDb = Number(e.target.value);
        this.host.querySelector("#k2CalLbl").textContent = `${this.ac40.calOffsetDb >= 0 ? "+" : ""}${this.ac40.calOffsetDb} dB`;
        if (this.ac40.toneActive) this._restartAcTone();
      });

      const toneBtn = this.host.querySelector("#k2ToneHoldBtn");
      toneBtn.addEventListener("click", () => {
        this.ac40.toneActive = !this.ac40.toneActive;
        if (this.ac40.toneActive) {
          this._restartAcTone();
          toneBtn.innerHTML = '<span class="k2-tone-ico"><svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="1"/></svg></span><span>DUR</span>';
          toneBtn.className = "k2-tone-circle-btn is-active danger";
        } else {
          this.engine.stopTone();
          toneBtn.innerHTML = '<span class="k2-tone-ico"><svg viewBox="0 0 24 24"><path d="M2 12c2.2-5 4.4-5 6.6 0s4.4 5 6.6 0 4.4-5 6.8 0"/></svg></span><span>TON</span>';
          toneBtn.className = "k2-tone-circle-btn";
        }
      });

      this.host.querySelector("#k2SavePtBtn").addEventListener("click", () => this._recordThresholdPoint());
      this.host.querySelector("#k2ClearAgBtn").addEventListener("click", () => {
        this.ac40.points = [];
        this._renderAudiogramSVG();
        this._updatePtaMetrics();
        this._emitAc40Updated();
      });
    }

    _updateAcReadout() {
      flashValue(this.host.querySelector("#k2AcFreqRead"), `${this.ac40.freqHz} Hz · ${this.ac40.ear === "R" ? "Sağ" : "Sol"}`);
      flashValue(this.host.querySelector("#k2AcDbRead"), `${this.ac40.dbHl} dB`);
    }
    _restartAcTone() { this.engine.startTone({ freqHz: this.ac40.freqHz, dbHl: this.ac40.dbHl, calOffsetDb: this.ac40.calOffsetDb, ear: this.ac40.ear, mode: this.ac40.mode }); }
    _restartMasking() { this.engine.startMasking({ type: this.ac40.maskType, freqHz: this.ac40.freqHz, maskDb: this.ac40.maskDb, calOffsetDb: this.ac40.calOffsetDb, testEar: this.ac40.ear }); }

    async _recordThresholdPoint() {
      const conduction = String(this.ac40.conduction || "AC").toUpperCase() === "BC" ? "BC" : "AC";
      const masked = (this.ac40.maskedMode || this.ac40.maskType !== "off") ? 1 : 0;
      const no_response = this.ac40.noResponse ? 1 : 0;
      const pt = {
        ear: this.ac40.ear,
        freq_hz: this.ac40.freqHz,
        threshold_db: this.ac40.dbHl,
        conduction,
        masked,
        no_response,
        lens_state: this.ac40.lensState,
      };
      this.ac40.points = this.ac40.points.filter((p) => !(
        p.ear === pt.ear &&
        Number(p.freq_hz) === Number(pt.freq_hz) &&
        (p.lens_state || "off") === pt.lens_state &&
        String(p.conduction || "AC").toUpperCase() === pt.conduction &&
        (p.masked ? 1 : 0) === pt.masked
      ));
      this.ac40.points.push(pt);
      this._renderAudiogramSVG();
      this._updatePtaMetrics();
      this._emitAc40Updated();
      const sid = this.getSessionId();
      if (sid) {
        try {
          await fetch("/api/audiograms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ session_id: sid, ...pt }),
          });
        } catch {}
      }
    }

    _updatePtaMetrics() {
      const calcPta = (ear, ls) => {
        const vals = PTA_FREQS.map((f) => {
          const airPts = this.ac40.points.filter(
            (p) => p.ear === ear && Number(p.freq_hz) === f && (p.lens_state || "off") === ls && String(p.conduction || "AC").toUpperCase() !== "BC" && !p.no_response
          );
          const best = airPts.find((p) => p.masked) || airPts[0];
          return best ? Number(best.threshold_db) : null;
        }).filter((v) => v !== null);
        return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
      };
      const rOff = calcPta("R", "off"), lOff = calcPta("L", "off"), rOn = calcPta("R", "on"), lOn = calcPta("L", "on");
      flashValue(this.host.querySelector("#k2PtaR"), rOff !== null ? `${rOff} dB` : "—");
      flashValue(this.host.querySelector("#k2PtaL"), lOff !== null ? `${lOff} dB` : "—");
      const gains = [];
      if (rOff !== null && rOn !== null) gains.push(rOff - rOn);
      if (lOff !== null && lOn !== null) gains.push(lOff - lOn);
      flashValue(this.host.querySelector("#k2LensGain"), gains.length ? `${(gains.reduce((a, b) => a + b, 0) / gains.length).toFixed(1)} dB` : "—");
    }

    _renderAudiogramSVG() {
      const host = this.host.querySelector("#k2AudiogramHost");
      if (!host) return;
      const W = 520, H = 300, padL = 44, padR = 16, padT = 24, padB = 26, pw = W - padL - padR, ph = H - padT - padB;
      const xOf = (f) => padL + ((Math.log2(f) - Math.log2(125)) / (Math.log2(8000) - Math.log2(125))) * pw;
      const yOf = (db) => padT + ((Math.max(-10, Math.min(120, Number(db) || 0)) + 10) / 130) * ph;

      let out = `<rect x="${padL}" y="${yOf(-10)}" width="${pw}" height="${yOf(20) - yOf(-10)}" fill="#10b981" opacity="0.08"/>`;
      for (let db = -10; db <= 120; db += 10) {
        const y = yOf(db).toFixed(1);
        out += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" opacity="${db === 20 ? 0.30 : 0.12}" ${db === 20 ? 'stroke-dasharray="4 3"' : ""}/>`;
        if (db % 20 === 0 || db === -10) out += `<text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.65">${db}</text>`;
      }
      [125, 250, 500, 1000, 2000, 4000, 8000].forEach((f) => {
        const x = xOf(f).toFixed(1);
        out += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${H - padB}" stroke="currentColor" opacity="0.14"/>`;
        out += `<text x="${x}" y="${padT - 8}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7">${f >= 1000 ? f / 1000 + "k" : f}</text>`;
      });

      const drawNrArrow = (sx, cy, ear, col) => {
        const ax = ear === "R" ? sx - 9 : sx + 9;
        const ay = cy + 12;
        return `<line x1="${sx}" y1="${cy + 4}" x2="${ax}" y2="${ay}" stroke="${col}" stroke-width="1.5"/>` +
          `<polygon points="${ax},${ay} ${ax + (ear === "R" ? 4 : -4)},${ay - 2} ${ax + (ear === "R" ? 1 : -1)},${ay - 5}" fill="${col}"/>`;
      };

      const drawEar = (ear, ls) => {
        const allEar = this.ac40.points.filter((p) => p.ear === ear && (p.lens_state || "off") === ls);
        if (!allEar.length) return "";
        const col = ear === "R" ? "#dc2626" : "#2563eb";
        let s = "";

        // Hava yolu birlestirme cizgisi (maskeli varsa maskeli, yoksa maskesiz; NR haric)
        const airByFreq = new Map();
        allEar.forEach((p) => {
          const cond = String(p.conduction || "AC").toUpperCase();
          if (cond === "BC" || p.no_response) return;
          const f = Number(p.freq_hz);
          if (!airByFreq.has(f) || p.masked) airByFreq.set(f, p);
        });
        const linePts = Array.from(airByFreq.values()).sort((a, b) => Number(a.freq_hz) - Number(b.freq_hz));
        if (linePts.length >= 2) {
          const poly = linePts.map((p) => `${xOf(p.freq_hz).toFixed(1)},${yOf(p.threshold_db).toFixed(1)}`).join(" ");
          s += `<polyline points="${poly}" fill="none" stroke="${col}" stroke-width="1.7" ${ls === "on" ? 'stroke-dasharray="4 3"' : ""}/>`;
        }

        // ISO 8253-1 / ASHA klinik sembolleri: O, X, △, □, <, >, [, ], ↓ NR
        allEar.forEach((p) => {
          const cond = String(p.conduction || "AC").toUpperCase();
          const masked = Boolean(p.masked);
          const nr = Boolean(p.no_response);
          const cx = Number(xOf(p.freq_hz).toFixed(1));
          const cy = Number(yOf(p.threshold_db).toFixed(1));
          const sx = cond === "BC" ? cx + (ear === "R" ? -7 : 7) : cx;

          if (ls === "on") {
            s += `<polygon points="${sx},${cy - 6} ${sx + 6},${cy} ${sx},${cy + 6} ${sx - 6},${cy}" fill="none" stroke="${col}" stroke-width="1.6"/>`;
          } else if (cond === "BC" && !masked) {
            if (ear === "R") s += `<path d="M${sx + 4},${cy - 5.5} L${sx - 3},${cy} L${sx + 4},${cy + 5.5}" fill="none" stroke="${col}" stroke-width="2"/>`;
            else s += `<path d="M${sx - 4},${cy - 5.5} L${sx + 3},${cy} L${sx - 4},${cy + 5.5}" fill="none" stroke="${col}" stroke-width="2"/>`;
          } else if (cond === "BC" && masked) {
            if (ear === "R") s += `<path d="M${sx + 3},${cy - 6} L${sx - 2},${cy - 6} L${sx - 2},${cy + 6} L${sx + 3},${cy + 6}" fill="none" stroke="${col}" stroke-width="2"/>`;
            else s += `<path d="M${sx - 3},${cy - 6} L${sx + 2},${cy - 6} L${sx + 2},${cy + 6} L${sx - 3},${cy + 6}" fill="none" stroke="${col}" stroke-width="2"/>`;
          } else if (masked) {
            if (ear === "R") s += `<polygon points="${sx},${cy - 6} ${sx - 6},${cy + 5} ${sx + 6},${cy + 5}" fill="none" stroke="${col}" stroke-width="1.9"/>`;
            else s += `<rect x="${sx - 5.5}" y="${cy - 5.5}" width="11" height="11" fill="none" stroke="${col}" stroke-width="1.9"/>`;
          } else {
            if (ear === "R") s += `<circle cx="${sx}" cy="${cy}" r="5.2" fill="none" stroke="${col}" stroke-width="1.9"/>`;
            else s += `<path d="M${sx - 4.8},${cy - 4.8} L${sx + 4.8},${cy + 4.8} M${sx + 4.8},${cy - 4.8} L${sx - 4.8},${cy + 4.8}" stroke="${col}" stroke-width="1.9"/>`;
          }

          if (nr) s += drawNrArrow(sx, cy, ear, col);
        });
        return s;
      };

      out += drawEar("R", "off") + drawEar("L", "off") + drawEar("R", "on") + drawEar("L", "on");
      out += `<text x="${padL}" y="${H - 6}" font-size="9.5" fill="currentColor" opacity="0.68">Sağ: O / △ / &lt; / [ · Sol: X / □ / &gt; / ] · ↓: NR · ◇: Mercek Takılı</text>`;
      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${out}</svg>`;
    }

    _bindLing6() {
      this._renderLingGrid();
      const triggerLing = (id) => {
        this._lastLingPlayAt = Date.now();
        this.engine.playLing6(id);
      };
      this._triggerLing6 = triggerLing;
      this.host.querySelector("#k2LingShuffleBtn").addEventListener("click", () => {
        this.ling.order = LING6_PHONEMES.map((p) => p.id).sort(() => Math.random() - 0.5);
        this.ling.stepIdx = 0; this.ling.results = {}; this._renderLingGrid();
        triggerLing(this.ling.order[0]);
      });
      this.host.querySelector("#k2LingPlayNextBtn").addEventListener("click", () => triggerLing(this.ling.order[this.ling.stepIdx % this.ling.order.length]));
      this.host.querySelector("#k2LingResetBtn").addEventListener("click", () => { this.ling.stepIdx = 0; this.ling.results = {}; this._renderLingGrid(); });
    }

    _renderLingGrid() {
      const grid = this.host.querySelector("#k2LingGrid");
      if (!grid) return;
      grid.innerHTML = "";
      const activeId = this.ling.order[this.ling.stepIdx % this.ling.order.length];
      let passed = 0;
      LING6_PHONEMES.forEach((p) => {
        const st = this.ling.results[p.id];
        if (st === true) passed += 1;
        const card = document.createElement("div");
        card.className = "k2-ling-card" + (p.id === activeId ? " current" : "") + (st === true ? " pass" : st === false ? " fail" : "");
        card.innerHTML = `
          <div class="k2-ling-sym">${p.symbol}</div>
          <div style="font-size:11px;color:var(--muted);">${p.band}</div>
          <button type="button" class="btn" data-act="play" style="justify-content:center;">Çal</button>
          <div class="k2-mini-row">
            <button type="button" class="k2-mini-btn ok" data-act="pass">Algıladı</button>
            <button type="button" class="k2-mini-btn bad" data-act="fail">Yok</button>
          </div>
        `;
        card.querySelector('[data-act="play"]').addEventListener("click", () => {
          this._lastLingPlayAt = Date.now();
          this.engine.playLing6(p.id);
        });
        card.querySelector('[data-act="pass"]').addEventListener("click", () => this._recordLing(p.id, true));
        card.querySelector('[data-act="fail"]').addEventListener("click", () => this._recordLing(p.id, false));
        grid.appendChild(card);
      });
      this.host.querySelector("#k2LingScore").textContent = `Doğrulama: ${passed} / 6`;
    }

    async _recordLing(phonemeId, ok) {
      this.ling.results[phonemeId] = ok;
      this.ling.stepIdx = (this.ling.stepIdx + 1) % this.ling.order.length;
      this._renderLingGrid();
      const l6Pro = global.SudLing6RgdtPro?.getLing6State?.();
      const distTag = `dist_${l6Pro?.distanceM || 1}m`;
      const earTag = `ear_${l6Pro?.earMode || "Binaural"}`;
      const sid = this.getSessionId();
      if (sid) {
        try {
          await fetch("/api/trials", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: sid,
              task_type: "ling6_check",
              target_stimulus: `ling_${phonemeId}`,
              distractors: [distTag, earTag],
              selected_stimulus: ok ? `ling_${phonemeId}` : "algilanmadi",
              is_correct: ok,
              hint_level: 3,
            }),
          });
        } catch {}
      }
    }

    _bindVocoder() {
      this.refreshMediaSources();
      const seg = this.host.querySelector("#k2VocChSeg");
      seg.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", async () => {
          this.vocoder.channels = Number(b.dataset.val);
          seg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          if (this.vocoder.running) await this._runVocoder();
        });
      });
      this.host.querySelector("#k2VocEnvRange").addEventListener("input", (e) => {
        this.vocoder.envCutoffHz = Number(e.target.value);
        this.host.querySelector("#k2VocEnvLbl").textContent = `${this.vocoder.envCutoffHz} Hz`;
      });
      this.host.querySelector("#k2VocStartBtn").addEventListener("click", () => this._runVocoder());
      this.host.querySelector("#k2VocStopBtn").addEventListener("click", () => { this.engine.stopProcessing(); this.vocoder.running = false; this.host.querySelector("#k2VocStatus").textContent = "Vokoder durduruldu."; });
    }

    async _runVocoder() {
      try {
        this.vocoder.running = true;
        await this.engine.startVocoder({ channels: this.vocoder.channels, envCutoffHz: this.vocoder.envCutoffHz, sourceSpec: this._resolveSourceSpec(this.vocoder.sourceId, true) });
        const lbl = this.vocoder.channels === 0 ? "Orijinal (Bypass)" : `${this.vocoder.channels} Kanallı Vokoder`;
        this.host.querySelector("#k2VocStatus").textContent = `Aktif: ${lbl} · Zarf ${this.vocoder.envCutoffHz} Hz`;
      } catch (err) { this.vocoder.running = false; this.host.querySelector("#k2VocStatus").textContent = `Başlatılamadı: ${err.message}`; }
    }

    _bindRT60() {
      const presetHost = this.host.querySelector("#k2RtPresets");
      const rtRange = this.host.querySelector("#k2RtRange");
      const wetRange = this.host.querySelector("#k2RtWetRange");
      RT60_PRESETS.forEach((p) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "btn"; b.textContent = `${p.label} (${p.rt60}s)`;
        b.addEventListener("click", () => {
          this.rt60.seconds = p.rt60; this.rt60.wetPct = p.wet;
          rtRange.value = String(p.rt60); wetRange.value = String(p.wet);
          this.host.querySelector("#k2RtValLbl").textContent = `${p.rt60.toFixed(2)} sn`;
          this.host.querySelector("#k2RtWetLbl").textContent = `%${p.wet}`;
          this.host.querySelector("#k2RtInfo").textContent = `${p.label}: ${p.note}.`;
          this._drawRT60Curve();
          if (this.rt60.running) this._runRT60();
        });
        presetHost.appendChild(b);
      });
      rtRange.addEventListener("input", () => { this.rt60.seconds = Number(rtRange.value); this.host.querySelector("#k2RtValLbl").textContent = `${this.rt60.seconds.toFixed(2)} sn`; this._drawRT60Curve(); });
      wetRange.addEventListener("input", () => { this.rt60.wetPct = Number(wetRange.value); this.host.querySelector("#k2RtWetLbl").textContent = `%${this.rt60.wetPct}`; });
      this.host.querySelector("#k2RtStartBtn").addEventListener("click", () => this._runRT60());
      this.host.querySelector("#k2RtStopBtn").addEventListener("click", () => { this.engine.stopProcessing(); this.rt60.running = false; });
    }

    async _runRT60() {
      try {
        this.rt60.running = true;
        await this.engine.startReverb({ rt60Sec: this.rt60.seconds, wetPct: this.rt60.wetPct, sourceSpec: this._resolveSourceSpec(this.rt60.sourceId, true) });
      } catch (err) { this.rt60.running = false; this.host.querySelector("#k2RtInfo").textContent = `Başlatılamadı: ${err.message}`; }
    }

    _drawRT60Curve() {
      const canvas = this.host.querySelector("#k2RtCanvas");
      const prep = global.SudLcdCanvas?.prepare(canvas);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const rt = this.rt60.seconds, pad = 22, pw = w - pad * 2, ph = h - pad * 2, y60 = pad + ph * 0.88;
      ctx.strokeStyle = "rgba(150,160,175,0.35)"; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(pad, y60); ctx.lineTo(w - pad, y60); ctx.stroke(); ctx.setLineDash([]);
      const xRt = pad + (Math.min(3.0, rt) / 3.0) * pw;
      ctx.strokeStyle = "#5aa3c2"; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * 3.0, x = pad + (t / 3.0) * pw, y = pad + (Math.min(72, (60 / rt) * t) / 68) * ph;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(203,213,225,0.88)"; ctx.font = "600 11px ui-monospace, Consolas, monospace";
      ctx.fillText(`RT60: ${rt.toFixed(2)} sn`, Math.min(w - 110, xRt + 6), pad + 14);
    }

    _getHoodCase() { return HOOD_CASES.find((c) => c.id === this.hood.caseId) || HOOD_CASES[0]; }

    _emitHoodState() {
      try {
        const c = this._getHoodCase();
        global.dispatchEvent(new CustomEvent("sudeloji:k2-hood-case-changed", {
          detail: { caseData: { ...c }, iaDb: this.hood.iaDb, maskDb: this.hood.maskDb },
        }));
      } catch {}
    }

    _computeHoodPhysics(c, iaDb, maskDb) {
      const abgNte = Math.max(0, c.acNte - c.bcNte);
      const abgTe = Math.max(0, c.trueAcTe - c.trueBcTe);
      const trueTarget = c.mode === "BC" ? c.trueBcTe : c.trueAcTe;
      let nteCross, teThresh;
      if (c.mode === "BC") {
        const effOe = iaDb >= 55 ? Math.round((c.oeDb || 0) * 0.25) : (c.oeDb || 0);
        nteCross = maskDb > 0 ? Math.max(c.bcNte, maskDb - abgNte - effOe) : c.bcNte;
        teThresh = maskDb > 0 ? Math.max(c.trueBcTe, maskDb - iaDb) : c.trueBcTe;
      } else {
        nteCross = (maskDb > 0 ? Math.max(c.bcNte, maskDb - abgNte) : c.bcNte) + iaDb;
        teThresh = (maskDb > 0 ? Math.max(c.trueBcTe, maskDb - iaDb) : c.trueBcTe) + abgTe;
      }
      const apparent = Math.min(nteCross, teThresh);
      const isOver = teThresh > trueTarget, isUnder = nteCross < trueTarget;
      let zone = "plateau", zoneLabel = "Plato";
      if (isOver && isUnder) { zone = "dilemma"; zoneLabel = "Maskeleme İkilemi"; }
      else if (isOver) { zone = "overmasking"; zoneLabel = "Aşırı Maskeleme"; }
      else if (isUnder) { zone = "undermasking"; zoneLabel = "Yetersiz Maskeleme"; }
      return { maskDb, apparent, trueTarget, zone, zoneLabel };
    }

    _detectHoodPlateau() {
      const pts = [...this.hood.plotted].sort((a, b) => a.maskDb - b.maskDb);
      if (pts.length < 3) return null;
      let run = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const prev = run[run.length - 1], curr = pts[i], step = curr.maskDb - prev.maskDb;
        if (curr.apparent === prev.apparent && step >= 5 && step <= 10) {
          run.push(curr);
          if (run.length >= 3 && (run[run.length - 1].maskDb - run[0].maskDb) >= 15) {
            return { thresholdDb: curr.apparent, startMask: run[0].maskDb, endMask: run[run.length - 1].maskDb };
          }
        } else run = [curr];
      }
      return null;
    }

    _bindHood() {
      const noteEl = this.host.querySelector("#k2HoodCaseNote");
      const maskRange = this.host.querySelector("#k2HoodMaskRange");
      const maskLbl = this.host.querySelector("#k2HoodMaskLbl");
      const refreshNote = () => {
        const c = this._getHoodCase();
        noteEl.textContent = `${c.note} (${c.freqHz} Hz · ${c.mode === "BC" ? "Kemik Yolu" : "Hava Yolu"})`;
      };

      mountCustomDropdown(this.host.querySelector("#k2HoodCaseDd"), HOOD_CASES.map((c) => ({ value: c.id, label: c.label, meta: c.meta })), this.hood.caseId, (val) => {
        this.hood.caseId = val; this.hood.maskDb = 0; this.hood.plotted = [];
        maskRange.value = "0"; maskLbl.textContent = "0 dB"; refreshNote(); this._renderHoodSVG(); this._updateHoodKpis(null); this._emitHoodState();
      });

      const iaSeg = this.host.querySelector("#k2HoodIaSeg");
      iaSeg.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.hood.iaDb = Number(b.dataset.val);
          iaSeg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          this.hood.plotted = []; refreshNote(); this._renderHoodSVG(); this._updateHoodKpis(null); this._emitHoodState();
        });
      });

      maskRange.addEventListener("input", () => { this.hood.maskDb = Number(maskRange.value); maskLbl.textContent = `${this.hood.maskDb} dB`; this._emitHoodState(); });
      const plotCurrent = () => {
        const res = this._computeHoodPhysics(this._getHoodCase(), this.hood.iaDb, this.hood.maskDb);
        this.hood.plotted = this.hood.plotted.filter((p) => p.maskDb !== res.maskDb);
        this.hood.plotted.push(res);
        this.hood.plotted.sort((a, b) => a.maskDb - b.maskDb);
        this._renderHoodSVG();
        this._updateHoodKpis(res);
      };
      const stepPlot = (d) => { this.hood.maskDb = Math.min(115, this.hood.maskDb + d); maskRange.value = String(this.hood.maskDb); maskLbl.textContent = `${this.hood.maskDb} dB`; plotCurrent(); this._emitHoodState(); };

      this.host.querySelector("#k2HoodPlotBtn").addEventListener("click", plotCurrent);
      this.host.querySelector("#k2HoodStep5Btn").addEventListener("click", () => stepPlot(5));
      this.host.querySelector("#k2HoodStep10Btn").addEventListener("click", () => stepPlot(10));
      this.host.querySelector("#k2HoodListenBtn").addEventListener("click", () => {
        const c = this._getHoodCase(), res = this._computeHoodPhysics(c, this.hood.iaDb, this.hood.maskDb);
        this.engine.playHoodPreview({ freqHz: c.freqHz, toneDb: res.apparent, maskDb: this.hood.maskDb });
      });
      const zBtn = this.host.querySelector("#k2HoodZonesBtn");
      zBtn.addEventListener("click", () => { this.hood.showZones = !this.hood.showZones; zBtn.textContent = `Eğitmen Çözüm Bölgeleri: ${this.hood.showZones ? "Açık" : "Kapalı"}`; this._renderHoodSVG(); });
      this.host.querySelector("#k2HoodResetBtn").addEventListener("click", () => { this.hood.maskDb = 0; this.hood.plotted = []; maskRange.value = "0"; maskLbl.textContent = "0 dB"; this._renderHoodSVG(); this._updateHoodKpis(null); this._emitHoodState(); });
      refreshNote();
      this._emitHoodState();
    }

    _updateHoodKpis(pt) {
      const vEl = this.host.querySelector("#k2HoodVerdict");
      if (!pt) {
        this.host.querySelector("#k2HoodKpiMask").textContent = "0 dB";
        this.host.querySelector("#k2HoodKpiApp").textContent = "—";
        this.host.querySelector("#k2HoodKpiZone").textContent = "Bekliyor";
        vEl.textContent = "Önce 0 dB maskesiz ölçümü işaretleyin, ardından +5 veya +10 dB adımlarla plato arayın.";
        return;
      }
      flashValue(this.host.querySelector("#k2HoodKpiMask"), `${pt.maskDb} dB`);
      flashValue(this.host.querySelector("#k2HoodKpiApp"), `${pt.apparent} dB`);
      flashValue(this.host.querySelector("#k2HoodKpiZone"), this.hood.showZones ? pt.zoneLabel : "Ölçüldü");
      const pl = this._detectHoodPlateau();
      if (pl) vEl.textContent = `Plato doğrulandı: ${pl.startMask}–${pl.endMask} dB aralığında eşik ${pl.thresholdDb} dB sabit kaldı (Gerçek eşik: ${pt.trueTarget} dB).`;
      else vEl.textContent = `${this.hood.plotted.length} nokta işaretlendi. Sabit 15 dB plato genişliğine kadar adımlamaya devam edin.`;
    }

    _renderHoodSVG() {
      const host = this.host.querySelector("#k2HoodSvgHost");
      if (!host) return;
      const c = this._getHoodCase(), W = 520, H = 270, padL = 44, padR = 16, padT = 20, padB = 30, pw = W - padL - padR, ph = H - padT - padB;
      const xOf = (m) => padL + (Math.min(120, Math.max(0, m)) / 120) * pw;
      const yOf = (db) => padT + (1 - Math.min(110, Math.max(0, db)) / 110) * ph;
      let out = "";
      if (this.hood.showZones) {
        const col = { undermasking: "rgba(214,148,62,0.16)", plateau: "rgba(70,168,124,0.20)", overmasking: "rgba(217,91,82,0.18)", dilemma: "rgba(180,35,24,0.26)" };
        for (let m = 0; m < 120; m += 5) {
          const r = this._computeHoodPhysics(c, this.hood.iaDb, m);
          out += `<rect x="${xOf(m).toFixed(1)}" y="${padT}" width="${(xOf(m + 5) - xOf(m)).toFixed(1)}" height="${ph}" fill="${col[r.zone]}"/>`;
        }
      }
      for (let db = 0; db <= 100; db += 20) {
        const y = yOf(db).toFixed(1);
        out += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" opacity="0.12"/><text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.65">${db}</text>`;
      }
      for (let m = 0; m <= 120; m += 20) {
        const x = xOf(m).toFixed(1);
        out += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${H - padB}" stroke="currentColor" opacity="0.12"/><text x="${x}" y="${H - padB + 14}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.65">${m}</text>`;
      }
      if (this.hood.plotted.length) {
        out += `<polyline points="${this.hood.plotted.map((p) => `${xOf(p.maskDb).toFixed(1)},${yOf(p.apparent).toFixed(1)}`).join(" ")}" fill="none" stroke="#5aa3c2" stroke-width="2"/>`;
        this.hood.plotted.forEach((p) => { out += `<circle cx="${xOf(p.maskDb).toFixed(1)}" cy="${yOf(p.apparent).toFixed(1)}" r="4.5" fill="#5aa3c2"/>`; });
      }
      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${out}</svg>`;
    }

    _getRgdtFreqMeta(id) { return RGDT_FREQS.find((f) => f.id === (id || this.rgdt.freqId)) || RGDT_FREQS[1]; }

    _computeFreqRgdtThreshold(freqId) {
      const map = this.rgdt.responses[freqId] || {};
      const pos = RGDT_GAPS.filter((g) => g > 0);
      if (Object.keys(map).length < 3) return null;
      for (let i = 0; i < pos.length; i++) {
        const g = pos[i];
        if (map[g] === 2 && pos.slice(i + 1).every((hg) => map[hg] === undefined || map[hg] === 2)) return g;
      }
      return map[40] === 1 ? ">40" : null;
    }

    _computeCompositeRgdt() {
      const vals = ["500", "1000", "2000", "4000"].map((id) => this._computeFreqRgdtThreshold(id)).filter((v) => typeof v === "number");
      return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
    }

    _bindRGDT() {
      const startBtn = this.host.querySelector("#k2RgdtStartBtn");
      const replayBtn = this.host.querySelector("#k2RgdtReplayBtn");
      const waveToggle = this.host.querySelector("#k2RgdtWaveToggle");
      const btn1 = this.host.querySelector("#k2RgdtBtn1");
      const btn2 = this.host.querySelector("#k2RgdtBtn2");

      mountCustomDropdown(this.host.querySelector("#k2RgdtFreqDd"), RGDT_FREQS.map((f) => ({ value: f.id, label: f.label, meta: f.isClick ? "2.5 ms" : "17 ms" })), this.rgdt.freqId, (val) => {
        this.rgdt.freqId = val; this.rgdt.queue = []; this.rgdt.qIndex = -1; this.rgdt.awaitingAnswer = false;
        btn1.disabled = true; btn2.disabled = true; replayBtn.disabled = true; this._renderRgdtUI();
      });

      const earSeg = this.host.querySelector("#k2RgdtEarSeg");
      earSeg.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => { this.rgdt.ear = b.dataset.val; earSeg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b)); });
      });

      const present = () => {
        if (this.rgdt.qIndex < 0 || this.rgdt.qIndex >= this.rgdt.queue.length) return;
        const meta = this._getRgdtFreqMeta(), gapMs = this.rgdt.queue[this.rgdt.qIndex];
        this.rgdt.currentGap = gapMs; this.rgdt.awaitingAnswer = true;
        btn1.disabled = false; btn2.disabled = false; replayBtn.disabled = false;
        const out = this.engine.playRgdtPair({ freqHz: meta.freqHz, gapMs, ear: this.rgdt.ear, isClick: meta.isClick });
        this.rgdt.presentedAt = performance.now();
        this.rgdt.lastBuffer = { buffer: out.buffer, sampleRate: out.sampleRate, gapMs };
        this._drawRgdtWave();
        this.host.querySelector("#k2RgdtPrompt").textContent = `Deneme ${this.rgdt.qIndex + 1} / ${this.rgdt.queue.length} (${meta.label}) — Tek ses mi, iki ses mi?`;
      };

      const answer = async (choice) => {
        if (!this.rgdt.awaitingAnswer) return;
        this.rgdt.awaitingAnswer = false; btn1.disabled = true; btn2.disabled = true;
        const meta = this._getRgdtFreqMeta(), gapMs = this.rgdt.currentGap;
        const rtMs = Math.max(80, Math.round(performance.now() - this.rgdt.presentedAt));
        this.rgdt.responses[meta.id][gapMs] = choice;
        const sid = this.getSessionId();
        if (sid) {
          try {
            await fetch("/api/trials", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ session_id: sid, task_type: "rgdt_gap", target_stimulus: `rgdt_${meta.id}_${gapMs}ms`, duration_ms: gapMs, selected_stimulus: `${choice}_ses`, is_correct: choice === (gapMs === 0 ? 1 : 2), rt_ms: rtMs, hint_level: 3 }),
            });
          } catch {}
        }
        this._renderRgdtUI();
        if (this.rgdt.qIndex + 1 < this.rgdt.queue.length) { this.rgdt.qIndex += 1; global.setTimeout(present, 500); }
        else { replayBtn.disabled = true; this.host.querySelector("#k2RgdtPrompt").textContent = `${meta.label} serisi tamamlandı.`; }
      };

      startBtn.addEventListener("click", () => { this.rgdt.queue = [...RGDT_GAPS].sort(() => Math.random() - 0.5); this.rgdt.qIndex = 0; this.rgdt.responses[this.rgdt.freqId] = {}; this._renderRgdtUI(); present(); });
      replayBtn.addEventListener("click", present);
      btn1.addEventListener("click", () => answer(1));
      btn2.addEventListener("click", () => answer(2));
      waveToggle.addEventListener("click", () => { this.rgdt.showWave = !this.rgdt.showWave; waveToggle.textContent = `Dalga Formu: ${this.rgdt.showWave ? "Açık" : "Gizli"}`; this._drawRgdtWave(); });
      this.host.querySelector("#k2RgdtResetBtn").addEventListener("click", () => {
        this.rgdt.responses[this.rgdt.freqId] = {}; this.rgdt.queue = []; this.rgdt.qIndex = -1; this.rgdt.lastBuffer = null;
        btn1.disabled = true; btn2.disabled = true; replayBtn.disabled = true; this._renderRgdtUI(); this._drawRgdtWave();
      });
      this._renderRgdtUI(); this._drawRgdtWave();
    }

    _renderRgdtUI() {
      const map = this.rgdt.responses[this.rgdt.freqId] || {};
      const pills = this.host.querySelector("#k2RgdtPills");
      pills.innerHTML = "";
      RGDT_GAPS.forEach((g) => {
        const a = map[g], sp = document.createElement("span");
        sp.className = "k2-gap-pill" + (a === 1 ? " one" : a === 2 ? (g === 0 ? " alarm" : " two") : "");
        sp.textContent = `${g} ms: ${a || "—"}`;
        pills.appendChild(sp);
      });
      const th = this._computeFreqRgdtThreshold(this.rgdt.freqId), comp = this._computeCompositeRgdt();
      flashValue(this.host.querySelector("#k2RgdtKpiFreq"), th === ">40" ? "40+ ms" : th !== null ? `${th} ms` : "—");
      flashValue(this.host.querySelector("#k2RgdtKpiComp"), comp !== null ? `${comp} ms` : "—");
      this.host.querySelector("#k2RgdtKpiNorm").textContent = comp !== null ? (comp <= 20 ? "Normal (≤ 20 ms)" : "20 ms üstü") : "20 ms altı";

      const tbody = this.host.querySelector("#k2RgdtSummaryBody");
      tbody.innerHTML = "";
      RGDT_FREQS.forEach((f) => {
        const fm = this.rgdt.responses[f.id] || {}, fth = this._computeFreqRgdtThreshold(f.id);
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${f.label}</td><td>${Object.keys(fm).length} / 9</td><td>${fth === ">40" ? "40+ ms" : fth !== null ? `${fth} ms` : "—"}</td><td>${fm[0] === 1 ? "Doğru" : fm[0] === 2 ? "Yalancı Alarm" : "—"}</td>`;
        tbody.appendChild(tr);
      });
    }

    _drawRgdtWave() {
      const canvas = this.host.querySelector("#k2RgdtCanvas");
      const prep = global.SudLcdCanvas?.prepare(canvas);
      if (!prep) return;
      const { ctx, w, h } = prep;
      if (!this.rgdt.showWave || !this.rgdt.lastBuffer) {
        ctx.fillStyle = "rgba(150,160,175,0.85)"; ctx.font = "12px system-ui, sans-serif";
        ctx.fillText(this.rgdt.showWave ? "Deneme çalındığında 2–40 ms boşluk burada görünür." : "Yalın Test Modu — Dalga formu gizli.", 12, h / 2);
        return;
      }
      const { buffer, gapMs } = this.rgdt.lastBuffer, data = buffer.getChannelData(0), step = Math.max(1, Math.floor(data.length / w));
      ctx.strokeStyle = "#5aa3c2"; ctx.lineWidth = 1.4; ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const idx = Math.min(data.length - 1, x * step);
        let mn = 1, mx = -1;
        for (let k = 0; k < step && idx + k < data.length; k++) { const v = data[idx + k]; if (v < mn) mn = v; if (v > mx) mx = v; }
        ctx.moveTo(x, h / 2 - mx * (h * 0.38)); ctx.lineTo(x, h / 2 - mn * (h * 0.38));
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(203,213,225,0.9)"; ctx.font = "600 11px ui-monospace, Consolas, monospace";
      ctx.fillText(`Son Uyaran: ${gapMs} ms boşluk`, 10, 18);
    }

    _startSpectrumLoop() {
      this._specBins = null;
      this._specIdleCanvas = null;
      const render = () => {
        const isSpectrumTab = this.activeSub === "ling6" || this.activeSub === "vocoder";
        if (document.visibilityState !== "hidden" && this.engine.analyser && isSpectrumTab) {
          const c = this.activeSub === "ling6" ? this.host.querySelector("#k2LingSpectrum") : this.host.querySelector("#k2VocCanvas");
          const audioActive = Boolean(
            (this.vocoder && this.vocoder.running) ||
            (this.engine.toneNodes && this.engine.toneNodes.length > 0) ||
            (this._lastLingPlayAt && (Date.now() - this._lastLingPlayAt) < 2500)
          );
          if (c) {
            if (audioActive) {
              this._specIdleCanvas = null;
              this._drawBars(c, this.activeSub === "vocoder" ? Math.max(8, this.vocoder.channels || 16) : 16);
            } else if (this._specIdleCanvas !== c) {
              this._specIdleCanvas = c;
              this._clearBars(c);
            }
          }
        }
        this.rafId = global.requestAnimationFrame(render);
      };
      render();
    }

    _clearBars(canvas) {
      global.SudLcdCanvas?.prepare(canvas);
    }

    _drawBars(canvas, barCount) {
      const prep = global.SudLcdCanvas?.prepare(canvas);
      if (!prep) return;
      const { ctx, w, h } = prep;
      const an = this.engine.analyser, sr = this.engine.ctx.sampleRate;
      // SUD-20: 60 FPS GC baskisini onlemek icin tek Uint8Array tamponunu yeniden kullan
      if (!this._specBins || this._specBins.length !== an.frequencyBinCount) {
        this._specBins = new Uint8Array(an.frequencyBinCount);
      }
      const bins = this._specBins;
      an.getByteFrequencyData(bins);
      const ratio = Math.pow(8000 / 200, 1 / barCount), gap = 5, bw = Math.max(4, (w - 24 - gap * (barCount - 1)) / barCount);
      ctx.fillStyle = "#5aa3c2";
      for (let i = 0; i < barCount; i++) {
        const b1 = Math.max(1, Math.floor(((200 * Math.pow(ratio, i)) / (sr / 2)) * bins.length));
        const b2 = Math.min(bins.length - 1, Math.max(b1 + 1, Math.floor(((200 * Math.pow(ratio, i + 1)) / (sr / 2)) * bins.length)));
        let sum = 0; for (let b = b1; b <= b2; b++) sum += bins[b];
        const bh = Math.max(3, (sum / (b2 - b1 + 1) / 255) * (h - 32));
        ctx.fillRect(12 + i * (bw + gap), h - 18 - bh, bw, bh);
      }
    }
  }

  global.SudelojiK2Clinical = SudelojiK2Clinical;
})(window);
