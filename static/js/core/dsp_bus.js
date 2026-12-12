(function (global) {
  "use strict";

  const SudelojiAudioTap = global.SudelojiAudioTap || (() => {
    const sources = { input: new Map(), output: new Map() };
    const listeners = new Set();
    const notify = () => listeners.forEach((fn) => { try { fn(); } catch {} });

    function register(kind, id, analyser) {
      if (!analyser || (kind !== "input" && kind !== "output")) return;
      sources[kind].set(String(id), analyser);
      notify();
    }

    function unregister(kind, id) {
      if (kind !== "input" && kind !== "output") return;
      sources[kind].delete(String(id));
      notify();
    }

    function hasSources() {
      return sources.output.size > 0 || sources.input.size > 0;
    }

    function onChange(fn) {
      if (typeof fn === "function") listeners.add(fn);
      return () => listeners.delete(fn);
    }

    function readKind(kind) {
      let bestBuf = null;
      let bestRms = 0;
      for (const analyser of sources[kind].values()) {
        if (!analyser || !analyser.fftSize) continue;
        const n = analyser.fftSize;
        const buf = new Float32Array(n);
        try {
          analyser.getFloatTimeDomainData(buf);
        } catch {
          continue;
        }
        let sumSq = 0;
        for (let i = 0; i < n; i++) sumSq += buf[i] * buf[i];
        const rms = Math.sqrt(sumSq / n);
        if (rms > bestRms) {
          bestRms = rms;
          bestBuf = buf;
        }
      }
      return { buf: bestBuf, rms: bestRms };
    }

    function sample() {
      const out = readKind("output");
      const inp = readKind("input");
      if (out.buf && out.rms > 0.0012) {
        return { kind: "output", buf: out.buf, rms: out.rms };
      }
      if (inp.buf && inp.rms > 0.0022) {
        return { kind: "input", buf: inp.buf, rms: inp.rms };
      }
      if (sources.input.size > 0 && inp.buf) {
        return { kind: "input_quiet", buf: inp.buf, rms: inp.rms };
      }
      return { kind: "idle", buf: null, rms: 0 };
    }

    return { register, unregister, sample, hasSources, onChange };
  })();

  const ICON_PATHS = {
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    drop: '<path d="M12 2.7C8 8 6 11.4 6 14.5a6 6 0 0 0 12 0C18 11.4 16 8 12 2.7z"/>',
    wind: '<path d="M4 9h11a3 3 0 1 0-3-3"/><path d="M4 15h14a2.5 2.5 0 1 1-2.5 2.5"/><path d="M4 12h8"/>',
    utensil: '<path d="M7 3v8a3 3 0 0 0 6 0V3"/><path d="M10 3v18"/><path d="M17 3v18"/>',
    paw: '<circle cx="8" cy="9" r="1.6"/><circle cx="12" cy="7" r="1.6"/><circle cx="16" cy="9" r="1.6"/><path d="M8.5 16.5c0-2.2 1.6-4 3.5-4s3.5 1.8 3.5 4c0 1.4-1.2 2.5-3.5 2.5s-3.5-1.1-3.5-2.5z"/>',
    siren: '<path d="M7 18h10l-1-8a4 4 0 0 0-8 0l-1 8z"/><path d="M5 18h14"/><path d="M12 2v2"/>',
    cloud: '<path d="M6.5 15h11a3.5 3.5 0 0 0 .5-6.95A5.5 5.5 0 0 0 7.2 7.2 3.8 3.8 0 0 0 6.5 15z"/><path d="M8 18l-1 3"/><path d="M12 18l-1 3"/><path d="M16 18l-1 3"/>',
    horn: '<path d="M4 13v-2l10-4v10l-10-4z"/><path d="M14 11h3a2 2 0 0 1 0 4h-3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v4"/><path d="M9 21h6"/>',
    wave: '<path d="M3 12h3l2-6 4 12 3-8 2 2h4"/>',
  };

  const STIMULI = [
    { id: "kapi_zili", label: "Kapı Zili", group: "Ev İçi", icon: "bell" },
    { id: "su_akisi", label: "Su Akışı", group: "Ev İçi", icon: "drop" },
    { id: "supurge", label: "Elektrik Süpürgesi", group: "Ev İçi", icon: "wind" },
    { id: "catal_kasik", label: "Çatal-Kaşık", group: "Ev İçi", icon: "utensil" },
    { id: "kopek", label: "Köpek Sesi", group: "Dış Ortam", icon: "paw" },
    { id: "ambulans", label: "Ambulans", group: "Dış Ortam", icon: "siren" },
    { id: "yagmur", label: "Yağmur", group: "Dış Ortam", icon: "cloud" },
    { id: "korna", label: "Araç Kornası", group: "Dış Ortam", icon: "horn" },
  ];

  class SudelojiDSPBus {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.calChain = null;
      this.calibrationOffsetDb = 0;
      this.analyser = null;
      this.activeNodes = [];
      this.bufferCache = new Map();
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.85;
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 1024;
        this.analyser.smoothingTimeConstant = 0.72;
        if (global.SudCalibration && typeof global.SudCalibration.createSafetyCalibrationChain === "function") {
          this.calChain = global.SudCalibration.createSafetyCalibrationChain(this.ctx, "B");
          this.masterGain.connect(this.calChain.input);
          this.calChain.output.connect(this.analyser);
          if (typeof global.SudCalibration.onChange === "function") {
            global.SudCalibration.onChange(() => {
              if (this.calChain) this.calChain.update("B");
            });
          }
        } else {
          this.masterGain.connect(this.analyser);
        }
        this.analyser.connect(this.ctx.destination);
        SudelojiAudioTap.register("output", "dsp_bus", this.analyser);
      }
      if (this.calChain) this.calChain.update("B");
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    }

    stopAll() {
      this.activeNodes.forEach((n) => {
        try {
          if (typeof n.stop === "function") n.stop();
          if (typeof n.disconnect === "function") n.disconnect();
        } catch {}
      });
      this.activeNodes = [];
    }

    createNoiseBuffer(ctx, durSec) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * durSec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (last + 0.06 * w) / 1.06;
        last = data[i];
      }
      return buf;
    }

    async loadAudioBuffer(url) {
      const ctx = this.ensureContext();
      if (this.bufferCache.has(url)) return this.bufferCache.get(url);
      const resp = await fetch(url, { cache: "no-store" });
      if (!resp.ok) throw new Error("Ses dosyası yüklenemedi.");
      const decoded = await ctx.decodeAudioData(await resp.arrayBuffer());
      this.bufferCache.set(url, decoded);
      return decoded;
    }

    async playRecordedUrl(opts) {
      const ctx = this.ensureContext();
      this.stopAll();
      const buffer = await this.loadAudioBuffer(opts.audio_url);
      const pitch = Math.max(0.5, Math.min(2.0, Number(opts.pitch_ratio || 1.0)));
      const snrDb = opts.snr_db !== undefined && opts.snr_db !== null ? Number(opts.snr_db) : 18;
      const playDur = Math.min(15.0, Math.max(0.3, buffer.duration / pitch));
      const now = ctx.currentTime + 0.03;
      const end = now + playDur;

      const sigGain = ctx.createGain();
      sigGain.gain.setValueAtTime(0.001, now);
      sigGain.gain.linearRampToValueAtTime(0.9, now + 0.025);
      sigGain.gain.setValueAtTime(0.9, Math.max(now + 0.04, end - 0.05));
      sigGain.gain.exponentialRampToValueAtTime(0.001, end);
      sigGain.connect(this.masterGain);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.setValueAtTime(pitch, now);
      src.connect(sigGain);
      src.start(now);
      src.stop(end);
      this.activeNodes.push(src, sigGain);

      if (snrDb < 18) this._addSnrNoise(ctx, now, end, playDur, snrDb);
      return new Promise((r) => global.setTimeout(r, Math.round(playDur * 1000) + 60));
    }

    _addSnrNoise(ctx, now, end, durSec, snrDb) {
      const ratio = Math.min(1.4, Math.pow(10, -snrDb / 20));
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.createNoiseBuffer(ctx, durSec + 0.1);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 850;
      bp.Q.value = 0.7;
      const bgGain = ctx.createGain();
      bgGain.gain.value = 0.25 * ratio;
      nSrc.connect(bp).connect(bgGain).connect(this.masterGain);
      nSrc.start(now);
      nSrc.stop(end);
      this.activeNodes.push(nSrc, bp, bgGain);
    }

    _playTone(ctx, dest, freq, start, end, type, gainVal) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(60, Math.min(7500, freq)), start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(gainVal, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, end);
      osc.connect(g).connect(dest);
      osc.start(start);
      osc.stop(end);
      this.activeNodes.push(osc, g);
    }

    _playNoiseBand(ctx, dest, start, end, type, freq, q, gainVal) {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, end - start + 0.1);
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = Math.max(80, Math.min(7000, freq));
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = gainVal;
      src.connect(f).connect(g).connect(dest);
      src.start(start);
      src.stop(end);
      this.activeNodes.push(src, f, g);
    }

    async playStimulus(opts = {}) {
      if (opts.audio_url) return this.playRecordedUrl(opts);

      const ctx = this.ensureContext();
      this.stopAll();
      const id = opts.target_stimulus || opts.id || "kapi_zili";
      const pitch = Math.max(0.5, Math.min(2.0, Number(opts.pitch_ratio || 1.0)));
      const durSec = Math.max(0.35, Math.min(4.0, Number(opts.duration_ms || 1200) / 1000));
      const snrDb = opts.snr_db !== undefined && opts.snr_db !== null ? Number(opts.snr_db) : 18;

      const now = ctx.currentTime + 0.03;
      const end = now + durSec;
      const sigGain = ctx.createGain();
      sigGain.gain.setValueAtTime(0.001, now);
      sigGain.gain.linearRampToValueAtTime(0.55, now + 0.04);
      sigGain.gain.setValueAtTime(0.55, Math.max(now + 0.06, end - 0.08));
      sigGain.gain.exponentialRampToValueAtTime(0.001, end);
      sigGain.connect(this.masterGain);
      this.activeNodes.push(sigGain);

      if (id === "kapi_zili") {
        this._playTone(ctx, sigGain, 784 * pitch, now, now + durSec * 0.48, "sine", 0.65);
        this._playTone(ctx, sigGain, 622 * pitch, now + durSec * 0.44, end, "sine", 0.65);
      } else if (id === "ambulans") {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        let t = now, high = true, step = Math.max(0.22, durSec / 4);
        while (t < end) {
          osc.frequency.setValueAtTime((high ? 880 : 660) * pitch, t);
          high = !high;
          t += step;
        }
        osc.connect(sigGain);
        osc.start(now);
        osc.stop(end);
        this.activeNodes.push(osc);
      } else if (id === "kopek") {
        const pulses = Math.max(2, Math.round(durSec / 0.42));
        const slot = durSec / pulses;
        for (let i = 0; i < pulses; i++) {
          const ps = now + i * slot;
          const pe = ps + slot * 0.56;
          const osc = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(340 * pitch, ps);
          osc.frequency.exponentialRampToValueAtTime(165 * pitch, pe);
          lp.type = "lowpass";
          lp.frequency.value = 950 * pitch;
          g.gain.setValueAtTime(0.001, ps);
          g.gain.linearRampToValueAtTime(0.5, ps + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, pe);
          osc.connect(lp).connect(g).connect(sigGain);
          osc.start(ps);
          osc.stop(pe);
          this.activeNodes.push(osc, lp, g);
        }
      } else if (id === "korna") {
        this._playTone(ctx, sigGain, 410 * pitch, now, end, "sawtooth", 0.35);
        this._playTone(ctx, sigGain, 515 * pitch, now, end, "sawtooth", 0.30);
      } else if (id === "catal_kasik") {
        const hits = Math.max(2, Math.round(durSec / 0.32));
        for (let i = 0; i < hits; i++) {
          const hs = now + i * (durSec / hits);
          this._playTone(ctx, sigGain, 2450 * pitch, hs, hs + 0.16, "sine", 0.45);
          this._playTone(ctx, sigGain, 3680 * pitch, hs, hs + 0.12, "triangle", 0.25);
        }
      } else if (id === "supurge") {
        this._playNoiseBand(ctx, sigGain, now, end, "bandpass", 220 * pitch, 1.8, 0.75);
        this._playTone(ctx, sigGain, 145 * pitch, now, end, "sawtooth", 0.22);
      } else if (id === "su_akisi") {
        this._playNoiseBand(ctx, sigGain, now, end, "bandpass", 1050 * pitch, 1.1, 0.85);
      } else {
        this._playNoiseBand(ctx, sigGain, now, end, "highpass", 1450 * pitch, 0.7, 0.65);
      }

      if (snrDb < 18) this._addSnrNoise(ctx, now, end, durSec, snrDb);
      return new Promise((r) => global.setTimeout(r, Math.round(durSec * 1000) + 60));
    }

    playRewardChime() {
      const ctx = this.ensureContext();
      const now = ctx.currentTime + 0.02;
      this._playTone(ctx, this.masterGain, 523.25, now, now + 0.16, "sine", 0.3);
      this._playTone(ctx, this.masterGain, 659.25, now + 0.12, now + 0.30, "sine", 0.3);
      this._playTone(ctx, this.masterGain, 783.99, now + 0.24, now + 0.48, "sine", 0.35);
    }

    attachOscilloscope(canvasEl, strokeColor) {
      if (!canvasEl) return () => {};
      const ctx2d = canvasEl.getContext("2d");
      let active = true;
      const draw = () => {
        if (!active) return;
        if (document.visibilityState === "hidden") { global.setTimeout(() => { if (active) global.requestAnimationFrame(draw); }, 400); return; }
        const dpr = global.devicePixelRatio || 1;
        const w = canvasEl.clientWidth || 320;
        const h = canvasEl.clientHeight || 110;
        if (canvasEl.width !== Math.round(w * dpr) || canvasEl.height !== Math.round(h * dpr)) {
          canvasEl.width = Math.round(w * dpr);
          canvasEl.height = Math.round(h * dpr);
        }
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2d.clearRect(0, 0, w, h);

        ctx2d.strokeStyle = strokeColor || getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#4a8aa8";
        ctx2d.lineWidth = 1.8;
        ctx2d.beginPath();
        if (this.analyser) {
          const buf = new Uint8Array(this.analyser.fftSize);
          this.analyser.getByteTimeDomainData(buf);
          const step = w / buf.length;
          for (let i = 0; i < buf.length; i++) {
            const y = h / 2 + ((buf[i] - 128) / 128) * (h * 0.42);
            if (i === 0) ctx2d.moveTo(0, y);
            else ctx2d.lineTo(i * step, y);
          }
        } else {
          ctx2d.moveTo(0, h / 2);
          ctx2d.lineTo(w, h / 2);
        }
        ctx2d.stroke();
        global.requestAnimationFrame(draw);
      };
      draw();
      return () => { active = false; };
    }
  }

  class SudelojiVoiceRecorder {
    constructor() {
      this.stream = null;
      this.recorder = null;
      this.chunks = [];
      this.lastBlob = null;
      this.lastMime = "audio/webm";
      this.lastExt = ".webm";
      this.startedAt = 0;
    }

    static pickMime() {
      const candidates = [
        { mime: "audio/webm;codecs=opus", ext: ".webm" },
        { mime: "audio/webm", ext: ".webm" },
        { mime: "audio/ogg;codecs=opus", ext: ".ogg" },
        { mime: "audio/mp4", ext: ".m4a" },
      ];
      if (typeof global.MediaRecorder === "undefined") return candidates[1];
      for (const c of candidates) {
        if (MediaRecorder.isTypeSupported(c.mime)) return c;
      }
      return candidates[1];
    }

    async start() {
      this.chunks = [];
      this.lastBlob = null;
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
        video: false,
      });
      const picked = SudelojiVoiceRecorder.pickMime();
      this.lastMime = picked.mime;
      this.lastExt = picked.ext;
      this.recorder = new MediaRecorder(this.stream, { mimeType: picked.mime });
      this.recorder.addEventListener("dataavailable", (e) => {
        if (e.data && e.data.size > 0) this.chunks.push(e.data);
      });
      this.startedAt = Date.now();
      this.recorder.start(100);
    }

    stop() {
      return new Promise((resolve, reject) => {
        if (!this.recorder || this.recorder.state === "inactive") {
          reject(new Error("Aktif kayıt yok."));
          return;
        }
        this.recorder.addEventListener("stop", () => {
          const blob = new Blob(this.chunks, { type: this.lastMime });
          const durationMs = Date.now() - this.startedAt;
          this.lastBlob = blob;
          if (this.stream) {
            this.stream.getTracks().forEach((t) => t.stop());
            this.stream = null;
          }
          resolve({ blob, ext: this.lastExt, mime: this.lastMime, durationMs });
        }, { once: true });
        this.recorder.stop();
      });
    }
  }

  class SudelojiSPLWatchdog {
    constructor(onReading) {
      this.onReading = onReading || (() => {});
      this.stream = null;
      this.ctx = null;
      this.analyser = null;
      this.timer = null;
      this.lastDb = null;
    }

    async start() {
      if (this.timer) return;
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const AC = global.AudioContext || global.webkitAudioContext;
      this.ctx = new AC();
      const src = this.ctx.createMediaStreamSource(this.stream);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      src.connect(this.analyser);
      SudelojiAudioTap.register("input", "spl_mic", this.analyser);

      const buf = new Float32Array(this.analyser.fftSize);
      this.timer = global.setInterval(() => {
        if (!this.analyser) return;
        this.analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        // Goreceli oda SPL tahmini (kalibrasyonsuz mikrofon icin 25..95 dBA araligi)
        const approxDb = Math.max(25, Math.min(95, Math.round((20 * Math.log10(Math.max(1e-5, rms)) + 92) * 10) / 10));
        this.lastDb = approxDb;
        this.onReading(approxDb);
      }, 450);
    }

    stop() {
      if (this.timer) { global.clearInterval(this.timer); this.timer = null; }
      if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
      SudelojiAudioTap.unregister("input", "spl_mic");
      if (this.ctx) { this.ctx.close().catch(() => {}); this.ctx = null; }
      this.analyser = null;
      this.lastDb = null;
    }
  }

  global.SUDELOJI_ICON_PATHS = ICON_PATHS;
  global.SUDELOJI_STIMULI = STIMULI;
  global.SudelojiDSPBus = SudelojiDSPBus;
  global.SudelojiVoiceRecorder = SudelojiVoiceRecorder;
  global.SudelojiSPLWatchdog = SudelojiSPLWatchdog;
  global.SudelojiAudioTap = SudelojiAudioTap;

  if (global.SudCalibration && typeof global.SudCalibration.patchDspInstance === "function") {
    ["SudelojiDSPBus", "SudelojiDSP", "DSPBus", "AudioDSPBus"].forEach((k) => {
      if (global[k] && global[k].prototype) global.SudCalibration.patchDspInstance(global[k].prototype);
    });
  }
})(window);
