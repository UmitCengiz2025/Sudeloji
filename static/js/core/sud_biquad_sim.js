(function (global) {
  "use strict";

  function SudBiquadSim() {
    this.ctx = null;
    this.source = null;
    this.notchFilter = null;
    this.hornFilter = null;
    this.compressor = null;
  }

  SudBiquadSim.prototype._ensureCtx = function () {
    if (!this.ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) throw new Error("Web Audio API desteklenmiyor.");
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  };

  SudBiquadSim.prototype.zincirKur = function (mediaElement, opts) {
    var ctx = this._ensureCtx();
    var ayar = opts || {};
    if (!this.source && mediaElement) {
      this.source = ctx.createMediaElementSource(mediaElement);
    }
    this.notchFilter = ctx.createBiquadFilter();
    this.notchFilter.type = "notch";
    this.notchFilter.frequency.value = Number(ayar.helmholtzHz || ayar.tinnitusHz || 3200);
    this.notchFilter.Q.value = Number(ayar.q || 2.8);

    this.hornFilter = ctx.createBiquadFilter();
    this.hornFilter.type = "peaking";
    this.hornFilter.frequency.value = Number(ayar.hornHz || 2400);
    this.hornFilter.gain.value = Number(ayar.hornGainDb || 4.5);

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = Number(ayar.drcThreshold || -24);
    this.compressor.ratio.value = Number(ayar.drcRatio || 4);

    if (this.source) {
      this.source.connect(this.notchFilter);
      this.notchFilter.connect(this.hornFilter);
      this.hornFilter.connect(this.compressor);
      this.compressor.connect(ctx.destination);
    }
    return {
      ok: true,
      helmholtzHz: this.notchFilter.frequency.value,
      hornHz: this.hornFilter.frequency.value,
    };
  };

  SudBiquadSim.prototype.guncelle = function (ayar) {
    if (!ayar) return;
    if (this.notchFilter && typeof ayar.helmholtzHz === "number") this.notchFilter.frequency.value = ayar.helmholtzHz;
    if (this.notchFilter && typeof ayar.q === "number") this.notchFilter.Q.value = ayar.q;
    if (this.hornFilter && typeof ayar.hornHz === "number") this.hornFilter.frequency.value = ayar.hornHz;
    if (this.hornFilter && typeof ayar.hornGainDb === "number") this.hornFilter.gain.value = ayar.hornGainDb;
  };

  global.SudBiquadSim = new SudBiquadSim();
})(window);
