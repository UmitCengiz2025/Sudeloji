(function (global) {
  "use strict";

  const SPEED_OF_SOUND_MM_S = 343000;
  const AB_FREQS = [250, 500, 1000, 2000, 3000, 4000, 6000, 8000];

  const REUG_ANCHORS = [
    [125, 0.0], [250, 0.5], [500, 1.5], [750, 2.2], [1000, 3.0],
    [1500, 6.2], [2000, 11.5], [2700, 17.0], [3000, 16.4],
    [4000, 12.8], [6000, 5.5], [8000, 1.5],
  ];

  const LAT_ZONES = [
    { id: "far_left", idx: 0, label: "Tam Sol", short: "Sol ++", itdUs: -620, ildDb: -12 },
    { id: "mid_left", idx: 1, label: "Sol-Orta", short: "Sol", itdUs: -280, ildDb: -5 },
    { id: "center", idx: 2, label: "Merkez", short: "Orta", itdUs: 0, ildDb: 0 },
    { id: "mid_right", idx: 3, label: "Sağ-Orta", short: "Sağ", itdUs: 280, ildDb: 5 },
    { id: "far_right", idx: 4, label: "Tam Sağ", short: "Sağ ++", itdUs: 620, ildDb: 12 },
  ];

  function injectStyles() {
    if (document.getElementById("sudeloji-k4-style")) return;
    const style = document.createElement("style");
    style.id = "sudeloji-k4-style";
    style.textContent = `
      .k4-root { display: grid; gap: 12px; }
      .k4-disclaimer { font-size: 12px; color: var(--muted); padding: 8px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--panel); }
      .k4-subnav { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 6px; }
      @media (max-width: 820px) { .k4-subnav { grid-template-columns: repeat(2, 1fr); } }
      @media (max-width: 520px) { .k4-subnav { grid-template-columns: 1fr; } }
      .k4-tab { border: 1px solid transparent; background: transparent; color: var(--muted); border-radius: 9px; padding: 9px 10px; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 7px; }
      .k4-tab.active { background: var(--panel); color: var(--ink); border-color: var(--border); }
      .k4-tab svg { width: 16px; height: 16px; stroke: currentColor; fill: none; stroke-width: 1.5; }
      .k4-panel { display: none; gap: 14px; }
      .k4-panel.active { display: grid; }
      .k4-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 310px), 1fr)); gap: 10px; }
      .k4-grid > * { min-width: 0; max-width: 100%; }
      .k4-slider-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 10px; }
      @media (max-width: 520px) { .k4-slider-grid { grid-template-columns: 1fr; } }
      .k4-seg { display: inline-flex; flex-wrap: wrap; gap: 4px; background: var(--panel); border: 1px solid var(--border); border-radius: 9px; padding: 3px; }
      .k4-seg button { border: none; background: transparent; color: var(--muted); padding: 6px 10px; border-radius: 7px; font-size: 12px; cursor: pointer; }
      .k4-seg button.active { background: var(--accent); color: #ffffff; }
      .k4-svg-box { width: 100%; background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 8px; overflow: hidden; }
      .k4-svg-box svg { width: 100%; height: auto; display: block; }
      .k4-res-box { border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px; background: var(--panel); margin-bottom: 7px; }
      .k4-res-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 13px; }
      .k4-freq-tag { font-variant-numeric: tabular-nums; padding: 2px 8px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 12px; }
      .k4-freq-tag.val-flash { font-weight: 700; color: var(--accent); }
      .k4-ab-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
      .k4-ab-table th, .k4-ab-table td { padding: 7px 8px; border-bottom: 1px solid var(--border); text-align: left; font-variant-numeric: tabular-nums; }
      .k4-ab-table th { color: var(--muted); font-weight: 500; }
      .k4-zone-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 10px; }
      .k4-zone-btn { border: 1px solid var(--border); background: var(--panel); color: var(--ink); border-radius: 10px; padding: 12px 6px; font-size: 12px; cursor: pointer; text-align: center; }
      .k4-zone-btn:disabled { opacity: 0.45; cursor: not-allowed; }
      .k4-zone-btn.hit { border-color: var(--ok); color: var(--ok); }
      .k4-zone-btn.miss { border-color: var(--danger); color: var(--danger); }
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

  function mountCustomDropdown(host, items, initialVal, onChange) {
    if (!host) return;
    let current = items.find((i) => i.value === initialVal) || items[0];
    host.className = "c-dropdown";
    host.innerHTML = `<button type="button" class="c-dd-trigger"><span class="c-dd-text">${current ? current.label : "Seçiniz"}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9l6 6 6-6"/></svg></button><div class="c-dd-menu"></div>`;
    const trig = host.querySelector(".c-dd-trigger"), textEl = host.querySelector(".c-dd-text"), menu = host.querySelector(".c-dd-menu");
    function render() {
      menu.innerHTML = "";
      items.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "c-dd-item" + (current && it.value === current.value ? " selected" : "");
        b.innerHTML = `<span>${it.label}</span><span style="color:var(--muted);font-size:11px;">${it.meta || ""}</span>`;
        b.addEventListener("click", (e) => { e.stopPropagation(); current = it; textEl.textContent = it.label; host.classList.remove("open"); render(); onChange(it.value); });
        menu.appendChild(b);
      });
    }
    trig.addEventListener("click", (e) => { e.stopPropagation(); document.querySelectorAll(".c-dropdown.open").forEach((d) => { if (d !== host) d.classList.remove("open"); }); host.classList.toggle("open"); });
    render();
  }

  function evalReugDb(freqHz) {
    if (freqHz <= REUG_ANCHORS[0][0]) return REUG_ANCHORS[0][1];
    const last = REUG_ANCHORS[REUG_ANCHORS.length - 1];
    if (freqHz >= last[0]) return last[1];
    const lf = Math.log2(freqHz);
    for (let i = 0; i < REUG_ANCHORS.length - 1; i++) {
      const [f1, g1] = REUG_ANCHORS[i], [f2, g2] = REUG_ANCHORS[i + 1];
      if (freqHz >= f1 && freqHz <= f2) return g1 + ((lf - Math.log2(f1)) / (Math.log2(f2) - Math.log2(f1))) * (g2 - g1);
    }
    return 0;
  }

  function computeHelmholtzHz(volMm3, neckDiamMm, neckLenMm) {
    const r = Math.max(0.25, Number(neckDiamMm) / 2);
    const areaS = Math.PI * r * r;
    const lEff = Math.max(0.5, Number(neckLenMm)) + 1.7 * r;
    const f0 = (SPEED_OF_SOUND_MM_S / (2 * Math.PI)) * Math.sqrt(areaS / (Math.max(15, Number(volMm3)) * lEff));
    return Math.round(Math.max(250, Math.min(7800, f0)));
  }

  function evalPeakDb(freqHz, f0, q, gainDb) {
    return gainDb / (1 + Math.pow(freqHz / f0 - f0 / freqHz, 2) * q * q);
  }

  function evalLensReigDb(freqHz, p) {
    const f41A = computeHelmholtzHz(p.r41a.vol, p.r41a.diam, p.r41a.len);
    const f41B = computeHelmholtzHz(p.r41b.vol, p.r41b.diam, p.r41b.len);
    const gA = p.r41a.sign === "notch" ? -Math.abs(p.r41a.gain) : Math.abs(p.r41a.gain);
    const gB = p.r41b.sign === "notch" ? -Math.abs(p.r41b.gain) : Math.abs(p.r41b.gain);
    const horn = evalPeakDb(freqHz, 3100, 0.85, Number(p.hornDb));
    const ventCut = 120 + Number(p.ventMm) * 140;
    const ventLoss = freqHz < ventCut ? -Math.min(9, ((ventCut - freqHz) / ventCut) * Number(p.ventMm) * 3.0) : 0;
    const spiral = evalPeakDb(freqHz, 450, 1.3, Number(p.spiralDb));
    return horn + ventLoss + spiral + evalPeakDb(freqHz, f41A, Number(p.r41a.q), gA) + evalPeakDb(freqHz, f41B, Number(p.r41b.q), gB);
  }

  function evalLensReagDb(freqHz, p) {
    return evalReugDb(freqHz) + evalLensReigDb(freqHz, p);
  }

  function computeSpeechBandAvgReig(p) {
    return (evalLensReigDb(2000, p) + evalLensReigDb(3000, p) + evalLensReigDb(4000, p)) / 3;
  }

  // SUD-14: Masaustu ve PWA icin tek standart analitik Helmholtz/Lorentzian + REUG/REIG/REAG cekirdegi
  global.SudelojiLensPhysics = {
    SPEED_OF_SOUND_MM_S,
    REUG_ANCHORS,
    evalReugDb,
    computeHelmholtzHz,
    evalPeakDb,
    evalLensReigDb,
    evalLensReagDb,
    computeSpeechBandAvgReig,
  };

  function nextDetUnit(seedRef) {
    seedRef.s = (Math.imul(seedRef.s, 1664525) + 1013904223) >>> 0;
    return seedRef.s / 4294967296;
  }

  class AcousticRDEngine {
    constructor(externalDsp) {
      this.externalDsp = externalDsp || null;
      this.ctx = null; this.limiter = null; this.activeNodes = [];
    }

    ensureContext() {
      if (this.externalDsp && typeof this.externalDsp.ensureContext === "function") this.ctx = this.externalDsp.ensureContext();
      else if (!this.ctx) { const AC = global.AudioContext || global.webkitAudioContext; this.ctx = new AC(); }
      if (this.ctx.state === "suspended") this.ctx.resume();
      if (!this.limiter) {
        this.limiter = this.ctx.createDynamicsCompressor();
        this.limiter.threshold.value = -8; this.limiter.ratio.value = 12;
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.limiter.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
        if (global.SudelojiAudioTap) global.SudelojiAudioTap.register("output", "k4_acoustic_rd", this.analyser);
      }
      return this.ctx;
    }

    stopAll() {
      this.activeNodes.forEach((n) => { try { if (typeof n.stop === "function") n.stop(); if (typeof n.disconnect === "function") n.disconnect(); } catch {} });
      this.activeNodes = [];
    }

    buildPinkNoise(sec) {
      const ctx = this.ensureContext(), len = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(1, len, ctx.sampleRate), out = buf.getChannelData(0);
      const prng = { s: (0x5EED118 ^ len) >>> 0 };
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = nextDetUnit(prng) * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856; b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.12; b6 = w * 0.115926;
      }
      return buf;
    }

    buildSpeechStimulus() {
      const ctx = this.ensureContext(), sr = ctx.sampleRate, buf = ctx.createBuffer(1, Math.floor(sr * 2.2), sr), ch = buf.getChannelData(0);
      const prng = { s: 0x5EED2204 };
      const bands = [
        { s: 0.06, e: 0.52, f0: 150, f1: 740, f2: 1250 },
        { s: 0.62, e: 1.08, f0: 180, f1: 310, f2: 2450 },
        { s: 1.18, e: 1.62, f0: 165, f1: 580, f2: 1950 },
        { s: 1.70, e: 2.12, f0: 145, f1: 420, f2: 2900 },
      ];
      for (let i = 0; i < ch.length; i++) {
        const t = i / sr; let s = 0;
        for (const b of bands) {
          if (t >= b.s && t <= b.e) {
            const p = (t - b.s) / (b.e - b.s);
            s = (0.46 * Math.sin(2 * Math.PI * b.f0 * t) + 0.30 * Math.sin(2 * Math.PI * b.f1 * t) + 0.24 * Math.sin(2 * Math.PI * b.f2 * t) + (p < 0.15 ? (nextDetUnit(prng) * 2 - 1) * 0.35 : 0)) * Math.sin(Math.PI * p) * 0.52;
            break;
          }
        }
        ch[i] = s;
      }
      return buf;
    }

    async playLensAudition({ sourceId, lensOn, params }) {
      this.stopAll();
      const ctx = this.ensureContext();
      let buffer;
      if (String(sourceId).startsWith("media:")) {
        const url = sourceId.slice(6);
        buffer = this.externalDsp && typeof this.externalDsp.loadAudioBuffer === "function"
          ? await this.externalDsp.loadAudioBuffer(url)
          : await ctx.decodeAudioData(await (await fetch(url, { cache: "no-store" })).arrayBuffer());
      } else if (sourceId === "pink_noise") buffer = this.buildPinkNoise(2.2);
      else buffer = this.buildSpeechStimulus();

      const src = ctx.createBufferSource(); src.buffer = buffer;
      const outG = ctx.createGain(); outG.gain.value = 0.65; outG.connect(this.limiter);
      this.activeNodes.push(src, outG);

      if (!lensOn) { src.connect(outG); }
      else {
        const fAHz = computeHelmholtzHz(params.r41a.vol, params.r41a.diam, params.r41a.len);
        const fBHz = computeHelmholtzHz(params.r41b.vol, params.r41b.diam, params.r41b.len);
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = Math.max(80, 100 + Number(params.ventMm) * 110);
        const fSp = ctx.createBiquadFilter(); fSp.type = "peaking"; fSp.frequency.value = 450; fSp.Q.value = 1.3; fSp.gain.value = Number(params.spiralDb);
        const fH = ctx.createBiquadFilter(); fH.type = "peaking"; fH.frequency.value = 3100; fH.Q.value = 0.85; fH.gain.value = Number(params.hornDb);
        const fA = ctx.createBiquadFilter(); fA.type = "peaking"; fA.frequency.value = fAHz; fA.Q.value = Number(params.r41a.q); fA.gain.value = params.r41a.sign === "notch" ? -Math.abs(params.r41a.gain) : Math.abs(params.r41a.gain);
        const fB = ctx.createBiquadFilter(); fB.type = "peaking"; fB.frequency.value = fBHz; fB.Q.value = Number(params.r41b.q); fB.gain.value = params.r41b.sign === "notch" ? -Math.abs(params.r41b.gain) : Math.abs(params.r41b.gain);
        src.connect(hp).connect(fSp).connect(fH).connect(fA).connect(fB).connect(outG);
        this.activeNodes.push(hp, fSp, fH, fA, fB);
      }
      src.start();
    }

    playShortTone(freqHz, dbHl, ear) {
      this.stopAll();
      const ctx = this.ensureContext(), now = ctx.currentTime + 0.02, dur = 0.85;
      const gVal = Math.min(0.6, Math.max(0.0001, 0.0002 * Math.pow(10, Math.max(-10, dbHl) / 26)));
      const osc = ctx.createOscillator(), g = ctx.createGain(), pan = ctx.createStereoPanner();
      osc.frequency.setValueAtTime(freqHz, now);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(gVal, now + 0.03);
      g.gain.setValueAtTime(gVal, now + dur - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      pan.pan.value = ear === "L" ? -1 : 1;
      osc.connect(g).connect(pan).connect(this.limiter);
      osc.start(now); osc.stop(now + dur);
      this.activeNodes.push(osc, g, pan);
    }

    playBinauralStimulus({ itdUs, ildDb, stimType, lensOn, params }) {
      this.stopAll();
      const ctx = this.ensureContext(), now = ctx.currentTime + 0.02, dur = 0.72;
      let srcNode;
      if (stimType === "tone_500") {
        const osc = ctx.createOscillator(); osc.frequency.setValueAtTime(500, now); osc.start(now); osc.stop(now + dur); srcNode = osc;
      } else {
        const src = ctx.createBufferSource(); src.buffer = this.buildPinkNoise(dur + 0.1);
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = stimType === "high_band" ? 3200 : 1200; bp.Q.value = 0.9;
        src.connect(bp); src.start(now); src.stop(now + dur); srcNode = bp; this.activeNodes.push(src);
      }
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now); env.gain.linearRampToValueAtTime(0.55, now + 0.03);
      env.gain.setValueAtTime(0.55, now + dur - 0.05); env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      if (lensOn && params) {
        const fAHz = computeHelmholtzHz(params.r41a.vol, params.r41a.diam, params.r41a.len);
        const fBHz = computeHelmholtzHz(params.r41b.vol, params.r41b.diam, params.r41b.len);
        const fH = ctx.createBiquadFilter(); fH.type = "peaking"; fH.frequency.value = 3100; fH.Q.value = 0.85; fH.gain.value = Number(params.hornDb || 0);
        const fA = ctx.createBiquadFilter(); fA.type = "peaking"; fA.frequency.value = fAHz; fA.Q.value = Number(params.r41a.q || 3.2); fA.gain.value = params.r41a.sign === "notch" ? -Math.abs(params.r41a.gain) : Math.abs(params.r41a.gain);
        const fB = ctx.createBiquadFilter(); fB.type = "peaking"; fB.frequency.value = fBHz; fB.Q.value = Number(params.r41b.q || 4.0); fB.gain.value = params.r41b.sign === "notch" ? -Math.abs(params.r41b.gain) : Math.abs(params.r41b.gain);
        srcNode.connect(fH).connect(fA).connect(fB).connect(env);
        this.activeNodes.push(fH, fA, fB);
      } else {
        srcNode.connect(env);
      }

      const absItd = Math.min(0.002, Math.abs(Number(itdUs || 0)) / 1e6);
      const dL = ctx.createDelay(0.01), dR = ctx.createDelay(0.01);
      dL.delayTime.setValueAtTime(itdUs > 0 ? absItd : 0, now);
      dR.delayTime.setValueAtTime(itdUs < 0 ? absItd : 0, now);

      const halfIld = Number(ildDb || 0) / 2;
      const gL = ctx.createGain(), gR = ctx.createGain();
      gL.gain.setValueAtTime(Math.pow(10, -halfIld / 20), now);
      gR.gain.setValueAtTime(Math.pow(10, halfIld / 20), now);

      const merger = ctx.createChannelMerger(2);
      env.connect(dL).connect(gL).connect(merger, 0, 0);
      env.connect(dR).connect(gR).connect(merger, 0, 1);
      merger.connect(this.limiter);
      this.activeNodes.push(srcNode, env, dL, dR, gL, gR, merger);
    }
  }

  class SudelojiK4AcousticRD {
    constructor(opts = {}) {
      this.getSessionId = opts.getSessionId || (() => null);
      this.getCustomMedia = opts.getCustomMedia || (() => []);
      this.engine = new AcousticRDEngine(opts.dsp);
      this.host = null; this.activeSub = "rem";
      this._detRef = { s: 0x20261216 };
      this._monolitikCtrl = null;
      this.lensParams = {
        r41a: { vol: 180, diam: 1.8, len: 4.0, q: 3.2, gain: 6.5, sign: "boost" },
        r41b: { vol: 75, diam: 1.7, len: 3.5, q: 4.0, gain: 5.5, sign: "boost" },
        hornDb: 5.0, spiralDb: 2.0, ventMm: 1.2,
      };
      this.corridor = {
        formula: "nal_nl2", // "off" | "nal_nl2" | "dsl_v5"
        lossProfile: "ac40", // "ac40" | "mild_hf" | "mod_flat" | "ped_mod"
        toleranceDb: 5,
      };
      this.ab = { ear: "R", freqHz: 2000, dbHl: 25, sourceId: "demo_speech", blindXIsOn: null, blindTrials: 0, blindHits: 0, points: [] };
      this.lat = { cueMode: "both", stimType: "band_noise", lensState: "off", itdUs: 0, ildDb: 0, activeTarget: null, startedAt: 0, trials: 0, hits: 0, errorSum: 0 };
    }

    mount(el) {
      injectStyles();
      this.host = el;
      this.host.innerHTML = this._template();
      this._bindSubNav(); this._bindREM(); this._bindAB(); this._bindBinaural();
      this.refreshMediaSources(); this._renderRemSVG(); this._renderHeadArcSVG(0);
      this.syncAudiogramsFromServer();
    }

    unmount() { this.engine.stopAll(); if (this._monolitikCtrl && typeof this._monolitikCtrl.destroy === "function") { this._monolitikCtrl.destroy(); this._monolitikCtrl = null; } if (this.host) this.host.innerHTML = ""; }

    refreshMediaSources() {
      if (!this.host) return;
      const custom = (this.getCustomMedia() || []).map((m) => ({ value: `media:${m.audio_url}`, label: m.label, meta: m.group || "Kayıt" }));
      mountCustomDropdown(this.host.querySelector("#k4AbSourceDd"), [
        { value: "demo_speech", label: "Yerleşik Konuşma Örneği (4 Hece)", meta: "Çevrimdışı" },
        { value: "pink_noise", label: "Geniş Bant Pembe Gürültü", meta: "Spektral Test" },
        ...custom,
      ], this.ab.sourceId, (v) => { this.ab.sourceId = v; });
    }

    async syncAudiogramsFromServer() {
      const sid = this.getSessionId();
      if (!sid) return;
      try {
        const resp = await fetch(`/api/sessions/${encodeURIComponent(sid)}/audiograms`);
        if (!resp.ok) return;
        this.ab.points = (await resp.json()).points || [];
        this._renderAbTable(); this._renderRemSVG();
      } catch {}
    }

    _template() {
      return `
      <div class="k4-root">
        <div class="k4-disclaimer">TÜRKPATENT 2026/018596 Pasif Akustik Mercek Ar-Ge Modülü: 41A/41B Helmholtz analitik akustik fizik modeli ve gerçek kulak içi A/B doğrulama konsolu.</div>
        <div class="k4-subnav" role="tablist">
          <button class="k4-tab active" data-k4-tab="rem" type="button"><svg viewBox="0 0 24 24"><path d="M3 17c3-1 5-10 9-10s5 7 9 6"/><path d="M3 20h18"/></svg><span>41A/41B vs REM</span></button>
          <button class="k4-tab" data-k4-tab="monolitik3b" type="button"><svg viewBox="0 0 24 24"><path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z"/><path d="M12 21.5V12"/><path d="M20 7l-8 5-8-5"/></svg><span>3B Monolitik Mercek</span></button>
          <button class="k4-tab" data-k4-tab="ab" type="button"><svg viewBox="0 0 24 24"><path d="M6 12h12"/><circle cx="7" cy="12" r="3"/><circle cx="17" cy="12" r="3"/></svg><span>Mercek A/B Testi</span></button>
          <button class="k4-tab" data-k4-tab="binaural" type="button"><svg viewBox="0 0 24 24"><path d="M4 14a8 8 0 0 1 16 0"/><circle cx="12" cy="15" r="3"/></svg><span>Binaural Lateralizasyon</span></button>
        </div>

        <section class="k4-panel active" data-k4-panel="rem">
          <div class="k4-grid">
            <div class="card">
              <h3>Parametrik Rezonatör ve Kanal Geometrisi</h3>
              <div class="k4-res-box">
                <div class="k4-res-head"><span>41A Helmholtz (Konuşma Bandı)</span><span id="k4F41aTag" class="k4-freq-tag">2760 Hz</span></div>
                <div class="k4-slider-grid">
                <div class="field"><label><span>Hacim V</span><span id="k4A_volLbl">180 mm³</span></label><input id="k4A_vol" type="range" min="30" max="420" step="5" value="180" /></div>
                <div class="field"><label><span>Boyun Çapı d</span><span id="k4A_diamLbl">1.8 mm</span></label><input id="k4A_diam" type="range" min="0.8" max="3.4" step="0.1" value="1.8" /></div>
                <div class="field"><label><span>Boyun Uzunluğu L</span><span id="k4A_lenLbl">4.0 mm</span></label><input id="k4A_len" type="range" min="1.5" max="9.0" step="0.5" value="4.0" /></div>
                <div class="field"><label><span>Etki Şiddeti</span><span id="k4A_gainLbl">6.5 dB</span></label><input id="k4A_gain" type="range" min="0" max="14" step="0.5" value="6.5" /></div>
                </div>
                <div class="k4-seg" id="k4A_signSeg"><button type="button" data-val="boost" class="active">Kazanç (+dB)</button><button type="button" data-val="notch">Çentik (-dB)</button></div>
              </div>
              <div class="k4-res-box">
                <div class="k4-res-head"><span>41B Helmholtz (Üst Harmonik)</span><span id="k4F41bTag" class="k4-freq-tag">4270 Hz</span></div>
                <div class="k4-slider-grid">
                <div class="field"><label><span>Hacim V</span><span id="k4B_volLbl">75 mm³</span></label><input id="k4B_vol" type="range" min="25" max="320" step="5" value="75" /></div>
                <div class="field"><label><span>Boyun Çapı d</span><span id="k4B_diamLbl">1.7 mm</span></label><input id="k4B_diam" type="range" min="0.8" max="3.4" step="0.1" value="1.7" /></div>
                <div class="field"><label><span>Boyun Uzunluğu L</span><span id="k4B_lenLbl">3.5 mm</span></label><input id="k4B_len" type="range" min="1.5" max="9.0" step="0.5" value="3.5" /></div>
                <div class="field"><label><span>Etki Şiddeti</span><span id="k4B_gainLbl">5.5 dB</span></label><input id="k4B_gain" type="range" min="0" max="14" step="0.5" value="5.5" /></div>
                </div>
                <div class="k4-seg" id="k4B_signSeg"><button type="button" data-val="boost" class="active">Kazanç (+dB)</button><button type="button" data-val="notch">Çentik (-dB)</button></div>
              </div>
              <div class="k4-slider-grid">
              <div class="field"><label><span>40/40R Horn Kazancı</span><span id="k4HornLbl">+5.0 dB</span></label><input id="k4HornRange" type="range" min="0" max="12" step="0.5" value="5.0" /></div>
              <div class="field"><label><span>51 Vent Çapı</span><span id="k4VentLbl">1.2 mm</span></label><input id="k4VentRange" type="range" min="0" max="3.0" step="0.2" value="1.2" /></div>
              </div>
              <div id="k4VentOcclusionBar" style="margin:-4px 0 8px;padding:6px 9px;border-radius:8px;font-size:11px;font-weight:700;border:1px solid rgba(56,189,248,0.28);background:rgba(14,165,233,0.08);display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;">
                <span id="k4VentCutRead">f_vent: 288 Hz · 250 Hz Sızıntı: −0.5 dB</span>
                <span id="k4OcclusionRead" style="color:#fbbf24;">Oklüzyon Riski: Orta (1.2 mm)</span>
              </div>
              <div class="btn-row">
                <button id="k4RemPlayOffBtn" class="btn" type="button">Açık Kulak Dinle</button>
                <button id="k4RemPlayOnBtn" class="btn primary" type="button">Mercek Profilini Dinle</button>
                <button id="k4ExportJsonBtn" class="btn ok" type="button">CadQuery JSON İndir</button>
              </div>
            </div>
            <div class="card">
              <h3>Dış Kulak (REUG) vs. Pasif Mercek (REAG / REIG) &amp; Hedef Koridorlar</h3>
              <div class="btn-row" style="margin-bottom:8px;align-items:center;">
                <div class="k4-seg" id="k4CorridorFormulaSeg">
                  <button type="button" data-val="off">Koridor: Kapalı</button>
                  <button type="button" data-val="nal_nl2" class="active">Yetişkin · NAL-NL2 (±5 dB)</button>
                  <button type="button" data-val="dsl_v5">Çocuk · DSL v5 (±5 dB)</button>
                </div>
                <select id="k4CorridorLossSel" style="height:30px;padding:0 8px;border-radius:7px;border:1px solid var(--border);background:var(--panel);color:var(--ink);font-size:12px;">
                  <option value="ac40">Aktif AC40 Odyogramı</option>
                  <option value="mild_hf">Hafif Yüksek Frekans (Presbiakuzi)</option>
                  <option value="mod_flat">Orta Düzey Düz Kayıp</option>
                  <option value="ped_mod">Pediatrik Orta-İleri Kayıp</option>
                </select>
              </div>
              <div class="kpi-grid" style="margin-bottom:10px;grid-template-columns:repeat(4,minmax(0,1fr));">
                <div class="kpi-box"><div class="kpi-label">41A Rezonans</div><div id="k4Kpi41a" class="kpi-val">2760 Hz</div></div>
                <div class="kpi-box"><div class="kpi-label">41B Rezonans</div><div id="k4Kpi41b" class="kpi-val">4270 Hz</div></div>
                <div class="kpi-box"><div class="kpi-label">Tepe REIG</div><div id="k4KpiPeakReig" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Koridor Uyumu</div><div id="k4KpiCorridorFit" class="kpi-val">—</div></div>
              </div>
              <div id="k4RemSvgHost" class="k4-svg-box"></div>
            </div>
          </div>
        </section>

        <section class="k4-panel" data-k4-panel="monolitik3b">
          <div id="k4Monolitik3BHost"></div>
        </section>

        <section class="k4-panel" data-k4-panel="ab">
          <div class="k4-grid">
            <div class="card">
              <h3>Canlı A/B Dinleme ve Kör Ayrım</h3>
              <div class="field"><label>Test Ses Kaynağı</label><div id="k4AbSourceDd"></div></div>
              <div class="btn-row" style="margin-bottom:10px;">
                <button id="k4AbPlayABtn" class="btn" type="button">A: Mercek Yok</button>
                <button id="k4AbPlayBBtn" class="btn primary" type="button">B: Mercek Takılı</button>
                <button id="k4AbPlayXBtn" class="btn ok" type="button">Kör Örnek (X)</button>
              </div>
              <div class="btn-row" style="margin-bottom:10px;">
                <button id="k4AbGuessOffBtn" class="btn" type="button" disabled>X = Yok (A)</button>
                <button id="k4AbGuessOnBtn" class="btn" type="button" disabled>X = Takılı (B)</button>
              </div>
              <div id="k4AbBlindStatus" class="ai-note">Kör X örneğini çalıp A/B ayrımı yapın.</div>
              <h3 style="margin-top:14px;">Gerçek Eşik Kaydı</h3>
              <div class="field"><label>Kulak ve Frekans</label><div class="btn-row"><div class="k4-seg" id="k4AbEarSeg"><button type="button" data-val="R" class="active">Sağ</button><button type="button" data-val="L">Sol</button></div><div id="k4AbFreqDd" style="flex:1;"></div></div></div>
              <div class="field"><label><span>Ölçülen Eşik</span><span id="k4AbDbLbl">25 dB</span></label><input id="k4AbDbRange" type="range" min="-10" max="100" step="5" value="25" /></div>
              <div class="btn-row">
                <button id="k4AbToneBtn" class="btn" type="button">Referans Ton</button>
                <button id="k4AbSaveOffBtn" class="btn" type="button">YOK Kaydet</button>
                <button id="k4AbSaveOnBtn" class="btn primary" type="button">TAKILI Kaydet</button>
              </div>
            </div>
            <div class="card">
              <h3>Ölçülen Ekleme Kazancı (ΔdB)</h3>
              <div class="kpi-grid" style="margin-bottom:10px;">
                <div class="kpi-box"><div class="kpi-label">Kör A/B İsabet</div><div id="k4KpiBlind" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Ort. Mercek Kazancı</div><div id="k4KpiAvgGain" class="kpi-val">—</div></div>
              </div>
              <table class="k4-ab-table"><thead><tr><th>Frekans</th><th>Yok</th><th>Takılı</th><th>ΔdB</th></tr></thead><tbody id="k4AbTableBody"></tbody></table>
            </div>
          </div>
        </section>

        <section class="k4-panel" data-k4-panel="binaural">
          <div class="k4-grid">
            <div class="card">
              <h3>Binaural ITD / ILD Kontrolü</h3>
              <div class="field"><label>İpucu ve Mercek</label><div class="btn-row"><div class="k4-seg" id="k4LatCueSeg"><button type="button" data-val="both" class="active">ITD+ILD</button><button type="button" data-val="itd">ITD</button><button type="button" data-val="ild">ILD</button></div><div class="k4-seg" id="k4LatLensSeg"><button type="button" data-val="off" class="active">Yok</button><button type="button" data-val="on">Takılı</button></div></div></div>
              <div class="field"><label>Uyaran Bandı</label><div id="k4LatStimDd"></div></div>
              <div class="field"><label><span>Serbest ITD</span><span id="k4ItdLbl">0 µs</span></label><input id="k4ItdRange" type="range" min="-700" max="700" step="20" value="0" /></div>
              <div class="field"><label><span>Serbest ILD</span><span id="k4IldLbl">0 dB</span></label><input id="k4IldRange" type="range" min="-15" max="15" step="1" value="0" /></div>
              <div class="btn-row">
                <button id="k4LatPreviewBtn" class="btn" type="button">Serbest Önizle</button>
                <button id="k4LatTrialBtn" class="btn primary" type="button">Rastgele Yönelim Sorusu</button>
                <button id="k4LatResetBtn" class="btn danger" type="button">Sıfırla</button>
              </div>
            </div>
            <div class="card">
              <h3>İşitsel Görüntü Yayı</h3>
              <div class="kpi-grid" style="margin-bottom:10px;">
                <div class="kpi-box"><div class="kpi-label">İsabet</div><div id="k4KpiLatAcc" class="kpi-val">—</div></div>
                <div class="kpi-box"><div class="kpi-label">Ort. Sapma</div><div id="k4KpiLatErr" class="kpi-val">—</div></div>
              </div>
              <div id="k4HeadArcHost" class="k4-svg-box"></div>
              <div id="k4LatPrompt" class="ai-note" style="margin-top:10px;">Stereo kulaklıkla yönelim sorusunu başlatın.</div>
              <div id="k4LatZones" class="k4-zone-row"></div>
            </div>
          </div>
        </section>
      </div>`;
    }

    _bindSubNav() {
      this.host.querySelectorAll("[data-k4-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.engine.stopAll(); this.activeSub = btn.dataset.k4Tab;
          this.host.querySelectorAll("[data-k4-tab]").forEach((b) => b.classList.toggle("active", b === btn));
          this.host.querySelectorAll("[data-k4-panel]").forEach((p) => p.classList.toggle("active", p.dataset.k4Panel === this.activeSub));
          if (this.activeSub === "rem") this._renderRemSVG();
          if (this.activeSub === "ab") this._renderAbTable();
          if (this.activeSub === "monolitik3b") this._mountMonolitik3B();
        });
      });
    }

    _mountMonolitik3B() {
      const mHost = this.host && this.host.querySelector("#k4Monolitik3BHost");
      if (!mHost) return;
      const fA = computeHelmholtzHz(this.lensParams.r41a.vol, this.lensParams.r41a.diam, this.lensParams.r41a.len);
      const syncParams = {
        conchaDb: Math.max(10, Math.min(16, 10 + Number(this.lensParams.hornDb || 5) * 0.45)),
        helmholtzHz: Math.max(2500, Math.min(4000, fA)),
        helmholtzGainDb: Number(this.lensParams.r41a.gain || 6.5),
        ventMm: Number(this.lensParams.ventMm || 1.2),
      };
      if (this._monolitikCtrl && typeof this._monolitikCtrl.setParams === "function") {
        this._monolitikCtrl.setParams(syncParams);
        return;
      }
      if (global.SudDeviceSim3D && typeof global.SudDeviceSim3D.mountMonolitikAkustikMercek3B === "function") {
        this._monolitikCtrl = global.SudDeviceSim3D.mountMonolitikAkustikMercek3B(mHost, syncParams);
      } else {
        mHost.innerHTML = '<div class="k4-disclaimer">3B Monolitik Akustik Mercek motoru (device_sim_3d.js) yükleniyor...</div>';
      }
    }

    _bindREM() {
      const bind = (id, lbl, fmt, set) => {
        const el = this.host.querySelector(id), l = this.host.querySelector(lbl);
        el.addEventListener("input", () => { const v = Number(el.value); l.textContent = fmt(v); set(v); this._renderRemSVG(); });
      };
      bind("#k4A_vol", "#k4A_volLbl", (v) => `${v} mm³`, (v) => { this.lensParams.r41a.vol = v; });
      bind("#k4A_diam", "#k4A_diamLbl", (v) => `${v.toFixed(1)} mm`, (v) => { this.lensParams.r41a.diam = v; });
      bind("#k4A_len", "#k4A_lenLbl", (v) => `${v.toFixed(1)} mm`, (v) => { this.lensParams.r41a.len = v; });
      bind("#k4A_gain", "#k4A_gainLbl", (v) => `${v.toFixed(1)} dB`, (v) => { this.lensParams.r41a.gain = v; });
      bind("#k4B_vol", "#k4B_volLbl", (v) => `${v} mm³`, (v) => { this.lensParams.r41b.vol = v; });
      bind("#k4B_diam", "#k4B_diamLbl", (v) => `${v.toFixed(1)} mm`, (v) => { this.lensParams.r41b.diam = v; });
      bind("#k4B_len", "#k4B_lenLbl", (v) => `${v.toFixed(1)} mm`, (v) => { this.lensParams.r41b.len = v; });
      bind("#k4B_gain", "#k4B_gainLbl", (v) => `${v.toFixed(1)} dB`, (v) => { this.lensParams.r41b.gain = v; });
      bind("#k4HornRange", "#k4HornLbl", (v) => `+${v.toFixed(1)} dB`, (v) => { this.lensParams.hornDb = v; });
      bind("#k4VentRange", "#k4VentLbl", (v) => `${v.toFixed(1)} mm`, (v) => { this.lensParams.ventMm = v; });

      const bindSign = (sel, key) => {
        const seg = this.host.querySelector(sel);
        seg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { this.lensParams[key].sign = b.dataset.val; seg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b)); this._renderRemSVG(); }));
      };
      bindSign("#k4A_signSeg", "r41a"); bindSign("#k4B_signSeg", "r41b");

      // F6-10: NAL-NL2 / DSL v5 hedef koridor secicileri + canli AC40 dinleyicisi
      const cSeg = this.host.querySelector("#k4CorridorFormulaSeg");
      cSeg?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.corridor.formula = b.dataset.val;
          cSeg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
          this._renderRemSVG();
        });
      });
      this.host.querySelector("#k4CorridorLossSel")?.addEventListener("change", (e) => {
        this.corridor.lossProfile = e.target.value;
        this._renderRemSVG();
      });
      if (!this._ac40CorridorBound) {
        this._ac40CorridorBound = true;
        global.addEventListener("sudeloji:k2-ac40-updated", () => {
          if (this.corridor.lossProfile === "ac40") this._renderRemSVG();
        });
      }

      this.host.querySelector("#k4RemPlayOffBtn").addEventListener("click", () => this.engine.playLensAudition({ sourceId: this.ab.sourceId, lensOn: false, params: this.lensParams }));
      this.host.querySelector("#k4RemPlayOnBtn").addEventListener("click", () => this.engine.playLensAudition({ sourceId: this.ab.sourceId, lensOn: true, params: this.lensParams }));
      this.host.querySelector("#k4ExportJsonBtn").addEventListener("click", () => {
        const targetInfo = this._computePrescriptionTarget();
        const payload = {
          patent_application: "TURKPATENT 2026/018596",
          exported_utc: new Date().toISOString(),
          channels: {
            "40_40R_horn_gain_db": this.lensParams.hornDb,
            "41A_helmholtz": { ...this.lensParams.r41a, target_f0_hz: computeHelmholtzHz(this.lensParams.r41a.vol, this.lensParams.r41a.diam, this.lensParams.r41a.len) },
            "41B_helmholtz": { ...this.lensParams.r41b, target_f0_hz: computeHelmholtzHz(this.lensParams.r41b.vol, this.lensParams.r41b.diam, this.lensParams.r41b.len) },
            "50_spiral_bass_db": this.lensParams.spiralDb,
            "51_vent_diameter_mm": this.lensParams.ventMm,
          },
          prescription_target: targetInfo,
          measured_audiogram_points: this.ab.points,
        };
        const u = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }));
        const a = document.createElement("a"); a.href = u; a.download = "pasif_mercek_2026_018596_profil.json"; a.click(); URL.revokeObjectURL(u);
      });
    }

    _resolveLossThresholds() {
      const PRESETS = {
        mild_hf:  { 250: 15, 500: 20, 1000: 25, 2000: 35, 4000: 45, 6000: 50 },
        mod_flat: { 250: 40, 500: 45, 1000: 45, 2000: 50, 4000: 50, 6000: 55 },
        ped_mod:  { 250: 35, 500: 45, 1000: 55, 2000: 60, 4000: 65, 6000: 65 },
      };
      if (this.corridor.lossProfile !== "ac40") {
        return { thresholds: { ...PRESETS[this.corridor.lossProfile] }, source: this.corridor.lossProfile };
      }
      const pts = (global.SudelojiK2Active?.ac40?.points || this.ab.points || [])
        .filter((p) => String(p.conduction || "AC").toUpperCase() === "AC" && String(p.lens_state || "off") === "off");
      if (!pts.length) {
        return { thresholds: { ...PRESETS.mild_hf }, source: "mild_hf_default" };
      }
      const out = { ...PRESETS.mild_hf };
      [250, 500, 1000, 2000, 4000, 6000].forEach((f) => {
        const hit = pts.filter((p) => Number(p.freq_hz) === f);
        if (hit.length) out[f] = Math.round(hit.reduce((s, p) => s + Number(p.threshold_db || 0), 0) / hit.length);
      });
      return { thresholds: out, source: "ac40_live" };
    }

    _computePrescriptionTarget() {
      const FREQS = [250, 500, 1000, 2000, 4000, 6000];
      const NAL_K = { 250: -8, 500: -3, 1000: 0, 2000: 2, 4000: 1, 6000: -1 };
      const DSL_K = { 250: -4, 500: 0, 1000: 2, 2000: 4, 4000: 5, 6000: 3 };
      const { thresholds, source } = this._resolveLossThresholds();
      const formula = this.corridor.formula;
      const tol = this.corridor.toleranceDb || 5;
      const pta3 = (thresholds[500] + thresholds[1000] + thresholds[2000]) / 3;
      const targetReig = {};
      let inBand = 0;
      let errSum = 0;

      FREQS.forEach((f) => {
        const hl = Number(thresholds[f] || 20);
        const tgt = formula === "dsl_v5"
          ? Math.max(0, Math.min(35, Math.round((0.42 * hl + DSL_K[f]) * 10) / 10))
          : Math.max(0, Math.min(32, Math.round((0.31 * hl + 0.05 * pta3 + NAL_K[f]) * 10) / 10));
        targetReig[f] = tgt;
        const actual = evalLensReigDb(f, this.lensParams);
        const diff = Math.abs(actual - tgt);
        errSum += diff;
        if (diff <= tol) inBand += 1;
      });

      const fitPct = Math.round((inBand / FREQS.length) * 100);
      const maeDb = Math.round((errSum / FREQS.length) * 10) / 10;
      return {
        formula,
        label: formula === "dsl_v5" ? "DSL v5 (Çocuk)" : (formula === "nal_nl2" ? "NAL-NL2 (Yetişkin)" : "Kapalı"),
        loss_profile: this.corridor.lossProfile,
        threshold_source: source,
        tolerance_db: tol,
        thresholds_db_hl: thresholds,
        target_reig_db: targetReig,
        corridor_fit_pct: fitPct,
        mean_abs_error_db: maeDb,
      };
    }

    _renderRemSVG() {
      const host = this.host.querySelector("#k4RemSvgHost");
      if (!host) return;
      const fA = computeHelmholtzHz(this.lensParams.r41a.vol, this.lensParams.r41a.diam, this.lensParams.r41a.len);
      const fB = computeHelmholtzHz(this.lensParams.r41b.vol, this.lensParams.r41b.diam, this.lensParams.r41b.len);
      flashValue(this.host.querySelector("#k4F41aTag"), `${fA} Hz`); flashValue(this.host.querySelector("#k4F41bTag"), `${fB} Hz`);
      flashValue(this.host.querySelector("#k4Kpi41a"), `${fA} Hz`); flashValue(this.host.querySelector("#k4Kpi41b"), `${fB} Hz`);

      // Paket 2 (#5): Vent Capi (0.8-3.0 mm) Dusuk Frekans Sizinti & Okluzyon Simulasyonu
      const vMm = Number(this.lensParams.ventMm || 0);
      const ventCut = Math.round(120 + vMm * 140);
      const loss250 = vMm <= 0.05 ? 0 : (250 < ventCut ? -Math.min(9, ((ventCut - 250) / ventCut) * vMm * 3.0) : 0);
      const occEstDb = Math.max(0, Math.round((18 - vMm * 6.5) * 10) / 10);
      const occEl = this.host.querySelector("#k4OcclusionRead");
      const cutEl = this.host.querySelector("#k4VentCutRead");
      if (cutEl) cutEl.textContent = `f_vent: ${ventCut} Hz · 250 Hz Sızıntı: ${loss250.toFixed(1)} dB`;
      if (occEl) {
        if (vMm < 1.0) {
          occEl.textContent = `Oklüzyon Riski: YÜKSEK (+${occEstDb} dB · Kapalı)`;
          occEl.style.color = "#f87171";
        } else if (vMm < 2.0) {
          occEl.textContent = `Oklüzyon Riski: ORTA (+${occEstDb} dB · ${vMm.toFixed(1)} mm)`;
          occEl.style.color = "#fbbf24";
        } else {
          occEl.textContent = `Oklüzyon Riski: DÜŞÜK / AÇIK (+${occEstDb} dB · ${vMm.toFixed(1)} mm)`;
          occEl.style.color = "#34d399";
        }
      }

      const W = 540, H = 300, padL = 44, padR = 16, padT = 22, padB = 34, pw = W - padL - padR, ph = H - padT - padB;
      const xOf = (f) => padL + ((Math.log2(f) - Math.log2(125)) / (Math.log2(8000) - Math.log2(125))) * pw;
      const yOf = (db) => padT + ((35 - Math.max(-15, Math.min(35, db))) / 50) * ph;

      let out = "";
      for (let db = -10; db <= 30; db += 10) {
        const y = yOf(db).toFixed(1);
        out += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" opacity="${db === 0 ? 0.30 : 0.12}"/><text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.65">${db >= 0 ? "+" + db : db}</text>`;
      }
      [125, 250, 500, 1000, 2000, 4000, 8000].forEach((f) => {
        const x = xOf(f).toFixed(1);
        out += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${H - padB}" stroke="currentColor" opacity="0.12"/><text x="${x}" y="${H - padB + 14}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7">${f >= 1000 ? f / 1000 + "k" : f}</text>`;
      });

      // F6-10: NAL-NL2 / DSL v5 hedef kazanc koridoru (±5 dB)
      const targetInfo = this._computePrescriptionTarget();
      const fitEl = this.host.querySelector("#k4KpiCorridorFit");
      if (this.corridor.formula !== "off") {
        const cFreqs = [250, 500, 1000, 2000, 4000, 6000];
        const col = this.corridor.formula === "dsl_v5" ? "#a78bfa" : "#f59e0b";
        const upper = cFreqs.map((f) => `${xOf(f).toFixed(1)},${yOf(targetInfo.target_reig_db[f] + targetInfo.tolerance_db).toFixed(1)}`);
        const lower = cFreqs.slice().reverse().map((f) => `${xOf(f).toFixed(1)},${yOf(targetInfo.target_reig_db[f] - targetInfo.tolerance_db).toFixed(1)}`);
        const mid = cFreqs.map((f) => `${xOf(f).toFixed(1)},${yOf(targetInfo.target_reig_db[f]).toFixed(1)}`);
        out += `<polygon points="${upper.concat(lower).join(" ")}" fill="${col}" fill-opacity="0.18" stroke="${col}" stroke-opacity="0.42" stroke-width="1"/>`;
        out += `<polyline points="${mid.join(" ")}" fill="none" stroke="${col}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
        if (fitEl) flashValue(fitEl, `%${targetInfo.corridor_fit_pct}`);
      } else if (fitEl) {
        fitEl.textContent = "Kapalı";
      }

      const reug = [], reag = [], reig = []; let peak = -99;
      for (let i = 0; i <= 100; i++) {
        const f = 125 * Math.pow(8000 / 125, i / 100), u = evalReugDb(f), ig = evalLensReigDb(f, this.lensParams), ag = u + ig;
        if (f >= 1000 && f <= 4000 && ig > peak) peak = ig;
        const x = xOf(f).toFixed(1);
        reug.push(`${x},${yOf(u).toFixed(1)}`); reig.push(`${x},${yOf(ig).toFixed(1)}`); reag.push(`${x},${yOf(ag).toFixed(1)}`);
      }
      flashValue(this.host.querySelector("#k4KpiPeakReig"), `${peak >= 0 ? "+" : ""}${peak.toFixed(1)} dB`);
      out += `<polyline points="${reug.join(" ")}" fill="none" stroke="#9aa5b1" stroke-width="1.6" stroke-dasharray="5 4"/>`;
      out += `<polyline points="${reig.join(" ")}" fill="none" stroke="#46a87c" stroke-width="1.8"/>`;
      out += `<polyline points="${reag.join(" ")}" fill="none" stroke="#5aa3c2" stroke-width="2.1"/>`;
      const corrLeg = this.corridor.formula !== "off"
        ? ` · ${targetInfo.label} ±5 dB (Uyum %${targetInfo.corridor_fit_pct}, MAE ${targetInfo.mean_abs_error_db} dB)`
        : "";
      out += `<text x="${padL}" y="${H - 5}" font-size="9.5" fill="currentColor" opacity="0.74">REUG · Mavi: REAG · Yeşil: REIG${corrLeg}</text>`;
      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${out}</svg>`;
    }

    _bindAB() {
      mountCustomDropdown(this.host.querySelector("#k4AbFreqDd"), AB_FREQS.map((f) => ({ value: f, label: `${f} Hz` })), this.ab.freqHz, (v) => { this.ab.freqHz = Number(v); });
      const earSeg = this.host.querySelector("#k4AbEarSeg");
      earSeg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { this.ab.ear = b.dataset.val; earSeg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b)); this._renderAbTable(); }));
      this.host.querySelector("#k4AbDbRange").addEventListener("input", (e) => { this.ab.dbHl = Number(e.target.value); this.host.querySelector("#k4AbDbLbl").textContent = `${this.ab.dbHl} dB`; });
      this.host.querySelector("#k4AbPlayABtn").addEventListener("click", () => this.engine.playLensAudition({ sourceId: this.ab.sourceId, lensOn: false, params: this.lensParams }));
      this.host.querySelector("#k4AbPlayBBtn").addEventListener("click", () => this.engine.playLensAudition({ sourceId: this.ab.sourceId, lensOn: true, params: this.lensParams }));

      const gOff = this.host.querySelector("#k4AbGuessOffBtn"), gOn = this.host.querySelector("#k4AbGuessOnBtn");
      this.host.querySelector("#k4AbPlayXBtn").addEventListener("click", () => {
        const idx = this.ab.blindTrials + this.ab.blindHits + 1;
        this.ab.blindXIsOn = (Math.floor(nextDetUnit(this._detRef) * 2) + idx) % 2 === 1;
        gOff.disabled = false; gOn.disabled = false;
        this.engine.playLensAudition({ sourceId: this.ab.sourceId, lensOn: this.ab.blindXIsOn, params: this.lensParams });
        this.host.querySelector("#k4AbBlindStatus").textContent = "Kör örnek X çalındı. A mı, B mi?";
      });
      const guess = async (on) => {
        if (this.ab.blindXIsOn === null) return;
        const ok = on === this.ab.blindXIsOn, tgt = this.ab.blindXIsOn ? "lens_on" : "lens_off";
        this.ab.blindXIsOn = null; gOff.disabled = true; gOn.disabled = true;
        this.ab.blindTrials += 1; if (ok) this.ab.blindHits += 1;
        flashValue(this.host.querySelector("#k4KpiBlind"), `%${Math.round((this.ab.blindHits / this.ab.blindTrials) * 100)} (${this.ab.blindHits}/${this.ab.blindTrials})`);
        this.host.querySelector("#k4AbBlindStatus").textContent = ok ? "Doğru ayrım!" : `Kör örnek: ${tgt === "lens_on" ? "Mercek Takılı (B)" : "Mercek Yok (A)"}.`;
        const sid = this.getSessionId();
        if (sid) { try { await fetch("/api/trials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: sid, task_type: "acoustic_lens_ab", target_stimulus: tgt, selected_stimulus: on ? "lens_on" : "lens_off", is_correct: ok, hint_level: 3 }) }); } catch {} }
      };
      gOff.addEventListener("click", () => guess(false)); gOn.addEventListener("click", () => guess(true));
      this.host.querySelector("#k4AbToneBtn").addEventListener("click", () => this.engine.playShortTone(this.ab.freqHz, this.ab.dbHl, this.ab.ear));
      this.host.querySelector("#k4AbSaveOffBtn").addEventListener("click", () => this._saveAbPoint("off"));
      this.host.querySelector("#k4AbSaveOnBtn").addEventListener("click", () => this._saveAbPoint("on"));
      this._renderAbTable();
    }

    async _saveAbPoint(ls) {
      const pt = { ear: this.ab.ear, freq_hz: this.ab.freqHz, threshold_db: this.ab.dbHl, masked: 0, lens_state: ls };
      this.ab.points = this.ab.points.filter((p) => !(p.ear === pt.ear && p.freq_hz === pt.freq_hz && p.lens_state === pt.lens_state));
      this.ab.points.push(pt); this._renderAbTable(); this._renderRemSVG();
      const sid = this.getSessionId();
      if (sid) { try { await fetch("/api/audiograms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: sid, ...pt }) }); } catch {} }
    }

    _renderAbTable() {
      const tb = this.host.querySelector("#k4AbTableBody"); if (!tb) return; tb.innerHTML = ""; const gains = [];
      AB_FREQS.forEach((f) => {
        const pO = this.ab.points.find((p) => p.ear === this.ab.ear && p.freq_hz === f && p.lens_state === "off");
        const pN = this.ab.points.find((p) => p.ear === this.ab.ear && p.freq_hz === f && p.lens_state === "on");
        let dTxt = "—";
        if (pO && pN) { const d = Math.round((Number(pO.threshold_db) - Number(pN.threshold_db)) * 10) / 10; gains.push(d); dTxt = `${d >= 0 ? "+" : ""}${d} dB`; }
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${f} Hz</td><td>${pO ? pO.threshold_db + " dB" : "—"}</td><td>${pN ? pN.threshold_db + " dB" : "—"}</td><td>${dTxt}</td>`;
        tb.appendChild(tr);
      });
      flashValue(this.host.querySelector("#k4KpiAvgGain"), gains.length ? `${(gains.reduce((a, b) => a + b, 0) / gains.length).toFixed(1)} dB` : "—");
    }

    _bindBinaural() {
      mountCustomDropdown(this.host.querySelector("#k4LatStimDd"), [
        { value: "band_noise", label: "Orta Bant Gürültü (1200 Hz)" },
        { value: "tone_500", label: "500 Hz Saf Ton" },
        { value: "high_band", label: "Yüksek Bant Gürültü (3200 Hz)" },
      ], this.lat.stimType, (v) => { this.lat.stimType = v; });

      const bindSeg = (sel, key) => {
        const seg = this.host.querySelector(sel);
        seg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { this.lat[key] = b.dataset.val; seg.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b)); }));
      };
      bindSeg("#k4LatCueSeg", "cueMode"); bindSeg("#k4LatLensSeg", "lensState");

      const updateArc = () => this._renderHeadArcSVG(Math.max(-1, Math.min(1, (this.lat.itdUs / 700) * 0.5 + (this.lat.ildDb / 15) * 0.5)));
      this.host.querySelector("#k4ItdRange").addEventListener("input", (e) => { this.lat.itdUs = Number(e.target.value); this.host.querySelector("#k4ItdLbl").textContent = `${this.lat.itdUs >= 0 ? "+" : ""}${this.lat.itdUs} µs`; updateArc(); });
      this.host.querySelector("#k4IldRange").addEventListener("input", (e) => { this.lat.ildDb = Number(e.target.value); this.host.querySelector("#k4IldLbl").textContent = `${this.lat.ildDb >= 0 ? "+" : ""}${this.lat.ildDb} dB`; updateArc(); });
      this.host.querySelector("#k4LatPreviewBtn").addEventListener("click", () => this.engine.playBinauralStimulus({ itdUs: this.lat.cueMode === "ild" ? 0 : this.lat.itdUs, ildDb: this.lat.cueMode === "itd" ? 0 : this.lat.ildDb, stimType: this.lat.stimType, lensOn: this.lat.lensState === "on", params: this.lensParams }));

      const zHost = this.host.querySelector("#k4LatZones");
      LAT_ZONES.forEach((z) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "k4-zone-btn"; b.disabled = true; b.textContent = z.short;
        b.addEventListener("click", () => this._handleLatAnswer(z, b));
        zHost.appendChild(b);
      });
      this.host.querySelector("#k4LatTrialBtn").addEventListener("click", () => {
        const zIdx = Math.floor(nextDetUnit(this._detRef) * LAT_ZONES.length) % LAT_ZONES.length;
        const t = LAT_ZONES[zIdx];
        this.lat.activeTarget = t; this.lat.startedAt = performance.now(); this._renderHeadArcSVG(null);
        zHost.querySelectorAll("button").forEach((b) => { b.disabled = false; b.classList.remove("hit", "miss"); });
        this.engine.playBinauralStimulus({ itdUs: this.lat.cueMode === "ild" ? 0 : t.itdUs, ildDb: this.lat.cueMode === "itd" ? 0 : t.ildDb, stimType: this.lat.stimType, lensOn: this.lat.lensState === "on", params: this.lensParams });
        this.host.querySelector("#k4LatPrompt").textContent = "Ses hangi bölgeden geldi?";
      });
      this.host.querySelector("#k4LatResetBtn").addEventListener("click", () => {
        this.lat.trials = 0; this.lat.hits = 0; this.lat.errorSum = 0; this.lat.activeTarget = null;
        this.host.querySelector("#k4KpiLatAcc").textContent = "—"; this.host.querySelector("#k4KpiLatErr").textContent = "—";
        zHost.querySelectorAll("button").forEach((b) => { b.disabled = true; b.classList.remove("hit", "miss"); });
        this._renderHeadArcSVG(0);
      });
    }

    async _handleLatAnswer(picked, btn) {
      if (!this.lat.activeTarget) return;
      const t = this.lat.activeTarget, rt = Math.max(100, Math.round(performance.now() - this.lat.startedAt)), err = Math.abs(picked.idx - t.idx), ok = err === 0;
      this.lat.activeTarget = null; this.host.querySelectorAll("#k4LatZones button").forEach((b) => { b.disabled = true; });
      btn.classList.add(ok ? "hit" : "miss");
      this.lat.trials += 1; if (ok) this.lat.hits += 1; this.lat.errorSum += err;
      flashValue(this.host.querySelector("#k4KpiLatAcc"), `%${Math.round((this.lat.hits / this.lat.trials) * 100)}`);
      flashValue(this.host.querySelector("#k4KpiLatErr"), `${(this.lat.errorSum / this.lat.trials).toFixed(2)} bölge`);
      this._renderHeadArcSVG((t.idx - 2) / 2);
      this.host.querySelector("#k4LatPrompt").textContent = ok ? `Doğru: ${t.label} (${rt} ms).` : `Hedef ${t.label}, seçim ${picked.label}.`;
      const sid = this.getSessionId();
      if (sid) { try { await fetch("/api/trials", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: sid, task_type: "binaural_lat", target_stimulus: `lat_${t.id}_${this.lat.cueMode}_${this.lat.lensState}`, selected_stimulus: picked.id, is_correct: ok, rt_ms: rt, hint_level: 3 }) }); } catch {} }
    }

    _renderHeadArcSVG(normPos) {
      const host = this.host.querySelector("#k4HeadArcHost"); if (!host) return;
      const W = 420, H = 160, cx = 210, cy = 130, r = 90;
      let marker = "";
      if (normPos !== null && normPos !== undefined) {
        const a = (Math.PI / 2) * (1 - normPos), mx = (cx + Math.cos(a) * r).toFixed(1), my = (cy - Math.sin(a) * r).toFixed(1);
        marker = `<line x1="${cx}" y1="${cy}" x2="${mx}" y2="${my}" stroke="#5aa3c2" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="${mx}" cy="${my}" r="7" fill="#5aa3c2"/>`;
      }
      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img"><path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="currentColor" opacity="0.25" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="18" fill="none" stroke="currentColor" opacity="0.45" stroke-width="1.5"/><text x="${cx - r - 18}" y="${cy + 4}" font-size="11" fill="currentColor" opacity="0.7">L</text><text x="${cx}" y="${cy - r - 10}" text-anchor="middle" font-size="11" fill="currentColor" opacity="0.7">0°</text><text x="${cx + r + 10}" y="${cy + 4}" font-size="11" fill="currentColor" opacity="0.7">R</text>${marker}</svg>`;
    }
  }

  global.SudelojiK4AcousticRD = SudelojiK4AcousticRD;
})(window);
