(function (global) {
  "use strict";

  const CFG_KEY = "sudeloji_audio_guard_v1";

  function defaultCfg() {
    return {
      masterGainPct: 85,
      limiterEnabled: true,
      micTrimDb: 0,
      autoAgcOff: true,
      selectedMicId: "",
      selectedOutputId: "",
      lastFingerprint: "",
      lastLoopback: null,
    };
  }

  class SudAudioWatchdog {
    constructor() {
      this.cfg = this.loadCfg();
      this.devices = { inputs: [], outputs: [], fingerprint: "" };
      this.deviceChangedWarning = false;
      this.monCtx = null;
      this.monStream = null;
      this.monAnalyser = null;
      this.monRaf = 0;
      this._boundDeviceChange = false;
    }

    loadCfg() {
      try {
        return { ...defaultCfg(), ...(JSON.parse(localStorage.getItem(CFG_KEY) || "{}")) };
      } catch {
        return defaultCfg();
      }
    }

    saveCfg(patch) {
      this.cfg = { ...this.cfg, ...(patch || {}) };
      try {
        localStorage.setItem(CFG_KEY, JSON.stringify(this.cfg));
      } catch {}
      global.dispatchEvent(new CustomEvent("sudeloji:audio-guard-updated", { detail: { ...this.cfg } }));
      return this.cfg;
    }

    async refreshDevices() {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== "function") {
        return this.devices;
      }
      try {
        const all = await navigator.mediaDevices.enumerateDevices();
        const inputs = all.filter((d) => d.kind === "audioinput");
        const outputs = all.filter((d) => d.kind === "audiooutput");
        const fp = [...inputs, ...outputs].map((d) => `${d.kind}:${d.deviceId || d.label || "def"}`).join("|");
        const changed = Boolean(this.cfg.lastFingerprint && fp && fp !== this.cfg.lastFingerprint);
        this.devices = { inputs, outputs, fingerprint: fp };
        this.deviceChangedWarning = changed;
        if (!this.cfg.lastFingerprint && fp) {
          this.saveCfg({ lastFingerprint: fp });
        }
        global.dispatchEvent(new CustomEvent("sudeloji:audio-device-changed", {
          detail: { changed, inputs, outputs, fingerprint: fp },
        }));
      } catch {}
      return this.devices;
    }

    lockCurrentHardwareFingerprint() {
      if (this.devices.fingerprint) {
        this.deviceChangedWarning = false;
        this.saveCfg({ lastFingerprint: this.devices.fingerprint });
      }
    }

    initAutoWatch() {
      this.refreshDevices();
      if (!this._boundDeviceChange && navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === "function") {
        this._boundDeviceChange = true;
        navigator.mediaDevices.addEventListener("devicechange", () => {
          this.refreshDevices();
        });
      }
    }

    getEffectiveGainMultiplier() {
      const pct = Math.max(10, Math.min(100, Number(this.cfg.masterGainPct || 85))) / 100;
      return this.cfg.limiterEnabled ? Math.min(0.92, pct) : pct;
    }

    stopMonitor() {
      if (this.monRaf) { global.cancelAnimationFrame(this.monRaf); this.monRaf = 0; }
      if (this.monStream) {
        try { this.monStream.getTracks().forEach((t) => t.stop()); } catch {}
        this.monStream = null;
      }
      if (this.monCtx) {
        try { this.monCtx.close(); } catch {}
        this.monCtx = null;
      }
      this.monAnalyser = null;
    }

    async startMonitor(onMetrics) {
      this.stopMonitor();
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
        throw new Error("Tarayıcı mikrofon erişimini desteklemiyor.");
      }
      const micConstraints = {
        echoCancellation: !this.cfg.autoAgcOff,
        noiseSuppression: !this.cfg.autoAgcOff,
        autoGainControl: !this.cfg.autoAgcOff,
      };
      if (this.cfg.selectedMicId) micConstraints.deviceId = { exact: this.cfg.selectedMicId };

      const stream = await navigator.mediaDevices.getUserMedia({ audio: micConstraints });
      const AC = global.AudioContext || global.webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = Math.pow(10, Number(this.cfg.micTrimDb || 0) / 20);
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      src.connect(gain);
      gain.connect(an);

      this.monStream = stream;
      this.monCtx = ctx;
      this.monAnalyser = an;
      await this.refreshDevices();

      const td = new Float32Array(an.fftSize);
      const fd = new Float32Array(an.frequencyBinCount);

      const loop = () => {
        if (!this.monAnalyser) return;
        this.monAnalyser.getFloatTimeDomainData(td);
        let sumSq = 0;
        let peak = 0;
        for (let i = 0; i < td.length; i++) {
          const v = Math.abs(td[i]);
          sumSq += v * v;
          if (v > peak) peak = v;
        }
        const rms = Math.sqrt(sumSq / td.length);
        const dbfs = 20 * Math.log10(Math.max(rms, 1e-6));
        const peakDb = 20 * Math.log10(Math.max(peak, 1e-6));
        const estDba = Math.max(20, Math.min(100, dbfs + 96 + Number(this.cfg.micTrimDb || 0) * 0.5));

        this.monAnalyser.getFloatFrequencyData(fd);
        let maxIdx = 1;
        let maxMag = -160;
        for (let i = 1; i < fd.length; i++) {
          if (fd[i] > maxMag) { maxMag = fd[i]; maxIdx = i; }
        }
        const domFreqHz = Math.round((maxIdx * ctx.sampleRate) / this.monAnalyser.fftSize);

        let health = "normal";
        let healthText = "Hassasiyet Dengeli · AGC Kapalı";
        if (peakDb > -1.5) {
          health = "clip";
          healthText = "Mikrofon Kırpıyor (Clipping) — Trim veya giriş seviyesini düşürün";
        } else if (dbfs < -74) {
          health = "muted";
          healthText = "Sinyal Çok Zayıf / Mikrofon Kapalı";
        } else if (estDba >= 45) {
          health = "noisy";
          healthText = `Ortam Gürültüsü Yüksek (~${estDba.toFixed(0)} dBA)`;
        }

        if (typeof onMetrics === "function") {
          onMetrics({
            dbfs: Number(dbfs.toFixed(1)),
            peakDb: Number(peakDb.toFixed(1)),
            estDba: Number(estDba.toFixed(1)),
            domFreqHz,
            health,
            healthText,
          });
        }
        this.monRaf = global.requestAnimationFrame(loop);
      };
      this.monRaf = global.requestAnimationFrame(loop);
    }

    async runQuickLoopbackCheck(onStep) {
      let latest = null;
      let started = false;
      try {
        await this.startMonitor((m) => { latest = m; });
        started = true;
      } catch (err) {
        return {
          ok: false,
          reason: err?.message || "Mikrofon izni verilmedi.",
        };
      }

      try {
        if (typeof onStep === "function") onStep("Ortam gürültüsü ölçülüyor (0.5 sn)...");
        await new Promise((r) => global.setTimeout(r, 550));
        const noiseSnap = latest ? latest.estDba : 35;

        if (typeof onStep === "function") onStep("1000 Hz referans ses gönderilip mikrofonla doğrulanıyor...");
        const ctx = this.monCtx || new (global.AudioContext || global.webkitAudioContext)();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1000, now);
        const amp = 0.09 * this.getEffectiveGainMultiplier();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(amp, now + 0.04);
        g.gain.setValueAtTime(amp, now + 0.85);
        g.gain.linearRampToValueAtTime(0.0001, now + 0.95);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 1.0);

        let bestFreq = 0;
        let bestDbfs = -90;
        for (let i = 0; i < 6; i++) {
          await new Promise((r) => global.setTimeout(r, 130));
          if (latest) {
            if (Math.abs(latest.domFreqHz - 1000) < Math.abs(bestFreq - 1000) || bestFreq === 0) {
              bestFreq = latest.domFreqHz;
            }
            if (latest.dbfs > bestDbfs) bestDbfs = latest.dbfs;
          }
        }
        const freqErrPct = bestFreq > 0 ? Number((Math.abs(bestFreq - 1000) / 10).toFixed(2)) : null;
        const freqOk = freqErrPct !== null && freqErrPct <= 2.5;
        const summary = {
          ok: true,
          checkedUtc: new Date().toISOString(),
          ambientDba: noiseSnap,
          detectedHz: bestFreq,
          freqErrPct,
          freqOk,
          returnDbfs: Number(bestDbfs.toFixed(1)),
          note: freqOk
            ? `Frekans doğrulandı (${bestFreq} Hz, hata %${freqErrPct}), mikrofon geri dönüşü ${bestDbfs.toFixed(1)} dBFS, ortam ${noiseSnap.toFixed(0)} dBA. Mutlak dB HL için Kalibrasyon > SLM/Coupler aktarımı önerilir.`
            : `Geri dönüş 1000 Hz pikini zayıf yakaladı (${bestFreq} Hz, ${bestDbfs.toFixed(1)} dBFS); kulaklık mikrofona yakınlaştırılabilir veya /kalibrasyon'dan SLM aktarımı girilebilir.`,
        };
        this.lockCurrentHardwareFingerprint();
        this.saveCfg({ lastLoopback: summary });
        return summary;
      } finally {
        if (started) this.stopMonitor();
      }
    }
  }

  const inst = new SudAudioWatchdog();
  inst.initAutoWatch();
  global.SudAudioWatchdog = inst;
})(window);
