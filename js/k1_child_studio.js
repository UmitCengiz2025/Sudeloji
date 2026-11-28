(function (global) {
  "use strict";

  const PALETTES = {
    pudra: {
      label: "Pudra & Lavanta",
      bg: "#fdf4f8",
      card: "#ffffff",
      border: "#ebd4e2",
      accent: "#b85d87",
      soft: "#f6e5ef",
      ink: "#3b2835",
    },
    gokyuzu: {
      label: "Gökyüzü & Mint",
      bg: "#f2f9fc",
      card: "#ffffff",
      border: "#cde3ec",
      accent: "#36819c",
      soft: "#e3f2f7",
      ink: "#1f3542",
    },
    orman: {
      label: "Orman & Güneş",
      bg: "#f5faf4",
      card: "#ffffff",
      border: "#d2e6d0",
      accent: "#478a5e",
      soft: "#e5f3e4",
      ink: "#243b2c",
    },
    yildiz: {
      label: "Yıldız & Turkuaz",
      bg: "#f4f6fc",
      card: "#ffffff",
      border: "#d5dcf0",
      accent: "#5b69b5",
      soft: "#e6eaf9",
      ink: "#262d47",
    },
  };

  const AGE_GROUPS = {
    "2_4": { label: "2–4 Yaş (Okul Öncesi)", cardCount: 2, poolLimit: 4, hint: "Büyük şekiller, yavaş ve belirgin temel sesler" },
    "5_7": { label: "5–7 Yaş (Anaokulu / İlkokul)", cardCount: 4, poolLimit: 6, hint: "Doğa, müzik ve şekil eşleştirme görevleri" },
    "8_12": { label: "8–12 Yaş (Okul Çağı)", cardCount: 4, poolLimit: 8, hint: "Tüm sesler, hız ve dikkat odaklı seri" },
  };

  const GAME_ITEMS = [
    {
      id: "yildiz_cani",
      label: "Yıldız Çanı",
      shape: "Yıldız",
      color: "#d89b3c",
      fill: "#fdf2dc",
      svg: '<polygon points="12 2.5 14.9 8.5 21.5 9.4 16.7 14 17.9 20.5 12 17.4 6.1 20.5 7.3 14 2.5 9.4 9.1 8.5 12 2.5"/>',
    },
    {
      id: "kus_civilti",
      label: "Kuş Sesi",
      shape: "Kuş",
      color: "#3d8ba3",
      fill: "#e3f3f8",
      svg: '<path d="M4 16c2-5 6-8 11-8 2 0 4 1 5 2-2 1-3 3-3 5 0 2-2 4-5 4H7l-3-3z"/><circle cx="15" cy="11" r="1"/>',
    },
    {
      id: "davul_ritim",
      label: "Davul",
      shape: "Daire",
      color: "#c25b56",
      fill: "#fbe8e7",
      svg: '<ellipse cx="12" cy="8" rx="7.5" ry="3.2"/><path d="M4.5 8v8c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2V8"/><path d="M8 11.2l4 4.5 4-4.5"/>',
    },
    {
      id: "bulut_yagmur",
      label: "Yağmur Bulutu",
      shape: "Bulut",
      color: "#5c7ab8",
      fill: "#eaeff9",
      svg: '<path d="M6.5 15h11a3.5 3.5 0 0 0 .5-6.95A5.5 5.5 0 0 0 7.2 7.2 3.8 3.8 0 0 0 6.5 15z"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>',
    },
    {
      id: "kalp_melodi",
      label: "Kalp Melodisi",
      shape: "Kalp",
      color: "#c25f86",
      fill: "#fae8f0",
      svg: '<path d="M12 20s-7-4.4-8.5-8.5A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 4.7C19 15.6 12 20 12 20z"/>',
    },
    {
      id: "ucgen_zil",
      label: "Üçgen Zil",
      shape: "Üçgen",
      color: "#4a946b",
      fill: "#e5f4ec",
      svg: '<polygon points="12 3.5 20.5 19 3.5 19 12 3.5"/><line x1="16" y1="7" x2="21" y2="4"/>',
    },
    {
      id: "tren_dudugu",
      label: "Tren Düdüğü",
      shape: "Kare",
      color: "#7b63b0",
      fill: "#efeaf9",
      svg: '<rect x="5" y="5" width="14" height="12" rx="3"/><path d="M5 12h14"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/><path d="M8 17l-2 3M16 17l2 3"/>',
    },
    {
      id: "gunes_akor",
      label: "Güneş Akoru",
      shape: "Güneş",
      color: "#c98332",
      fill: "#fcf0df",
      svg: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>',
    },
  ];

  function injectStyles() {
    if (document.getElementById("sudeloji-child-studio-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-child-studio-style";
    st.textContent = `
      .cs-wrap {
        border: 1px solid var(--cs-border, var(--border));
        background: var(--cs-bg, var(--panel));
        color: var(--cs-ink, var(--ink));
        border-radius: 14px;
        padding: 12px;
        display: grid;
        gap: 10px;
        transition: background .25s ease, border-color .25s ease;
      }
      .cs-head {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px;
      }
      .cs-pills { display: flex; flex-wrap: wrap; gap: 5px; }
      .cs-pill {
        border: 1px solid var(--cs-border, var(--border));
        background: var(--cs-card, var(--surface));
        color: var(--cs-ink, var(--ink));
        border-radius: 999px; padding: 4px 10px; font-size: 11px; cursor: pointer;
      }
      .cs-pill.active {
        background: var(--cs-accent, var(--accent));
        border-color: var(--cs-accent, var(--accent));
        color: #ffffff;
      }
      .cs-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); gap: 10px;
      }
      .cs-grid.locked { opacity: 0.45; pointer-events: none; }
      .cs-card {
        background: var(--cs-card, #ffffff);
        border: 2px solid var(--cs-border, var(--border));
        border-radius: 14px; padding: 12px 8px; min-height: 112px;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 7px; cursor: pointer; transition: transform .15s ease, border-color .2s ease;
      }
      .cs-card:hover { transform: translateY(-2px); }
      .cs-card.hit { border-color: #3f9c72; background: #eaf7f0; }
      .cs-card.miss { border-color: #c65850; background: #fcedec; }
      .cs-icon-circle {
        width: 54px; height: 54px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
      }
      .cs-icon-circle svg { width: 32px; height: 32px; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
      .cs-lbl { font-size: 13px; color: var(--cs-ink, #1f2937); font-weight: 500; }
      .cs-sub { font-size: 11px; color: var(--muted); }
      .cs-stars {
        display: flex; align-items: center; gap: 4px; font-size: 15px;
        background: var(--cs-soft, var(--panel)); padding: 4px 10px; border-radius: 999px;
      }
      .cs-reward-toast {
        display: none; align-items: center; justify-content: center; gap: 10px;
        padding: 10px 14px; border-radius: 12px;
        background: var(--cs-soft, #eef7f1); border: 1px solid var(--cs-accent, #3f9c72);
        font-size: 13px; text-align: center;
      }
      .cs-reward-toast.show { display: flex; }
    `;
    document.head.appendChild(st);
  }

  class SudelojiChildStudio {
    constructor(opts = {}) {
      this.dsp = opts.dsp || null;
      this.getSessionId = opts.getSessionId || (() => null);
      this.getPatientLabel = opts.getPatientLabel || (() => "Danışan");
      this.onTrialLogged = opts.onTrialLogged || (() => {});
      this.host = null;
      this.ageKey = "5_7";
      this.paletteKey = "gokyuzu";
      this.stars = 0;
      this.activeTarget = null;
      this.activeCards = [];
      this.unlockedAt = 0;
    }

    mount(el) {
      if (!el) return;
      injectStyles();
      this.host = el;
      this.host.innerHTML = this._template();
      this._applyPalette();
      this._bindEvents();
      this._renderPreviewCards();
    }

    _template() {
      const ageBtns = Object.entries(AGE_GROUPS)
        .map(([k, v]) => `<button type="button" class="cs-pill ${k === this.ageKey ? "active" : ""}" data-age="${k}">${v.label.split(" ")[0]} Yaş</button>`)
        .join("");
      const palBtns = Object.entries(PALETTES)
        .map(([k, v]) => `<button type="button" class="cs-pill ${k === this.paletteKey ? "active" : ""}" data-pal="${k}">${v.label}</button>`)
        .join("");

      return `
      <div class="cs-wrap" id="csWrap">
        <div class="cs-head">
          <div>
            <strong style="font-size:13px; font-weight:500;">Çocuk Ses &amp; Şekil Eşleştirme Oyunu</strong>
            <div id="csAgeHint" style="font-size:11px; color:var(--muted);">${AGE_GROUPS[this.ageKey].hint}</div>
          </div>
          <div class="cs-stars" id="csStarsBox" title="Kazanılan Yıldızlar">★ 0 Yıldız</div>
        </div>

        <div class="cs-head">
          <div class="cs-pills" id="csAgePills">${ageBtns}</div>
          <div class="cs-pills" id="csPalPills">${palBtns}</div>
        </div>

        <div id="csRewardToast" class="cs-reward-toast">
          <span id="csRewardText">Harika dinledin! Yeni yıldız kazandın.</span>
        </div>

        <div id="csGrid" class="cs-grid"></div>

        <div class="btn-row" style="justify-content:space-between; align-items:center;">
          <span id="csPrompt" style="font-size:12px;">Oyunu başlatmak için <strong>Yeni Ses Çal</strong> düğmesine dokunun.</span>
          <div class="btn-row">
            <button id="csReplayBtn" class="btn" type="button" disabled>Sesi Tekrar Çal</button>
            <button id="csPlayBtn" class="btn primary" type="button">Yeni Ses Çal (Oyun)</button>
          </div>
        </div>
      </div>`;
    }

    _applyPalette() {
      const wrap = this.host.querySelector("#csWrap");
      const p = PALETTES[this.paletteKey] || PALETTES.gokyuzu;
      wrap.style.setProperty("--cs-bg", p.bg);
      wrap.style.setProperty("--cs-card", p.card);
      wrap.style.setProperty("--cs-border", p.border);
      wrap.style.setProperty("--cs-accent", p.accent);
      wrap.style.setProperty("--cs-soft", p.soft);
      wrap.style.setProperty("--cs-ink", p.ink);
    }

    _playGameSound(itemId) {
      const AC = global.AudioContext || global.webkitAudioContext;
      const ctx = this.dsp && typeof this.dsp.ensureContext === "function" ? this.dsp.ensureContext() : new AC();
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime + 0.02;

      const tone = (f, t0, dur, type, amp) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(amp || 0.25, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        o.connect(g).connect(ctx.destination);
        o.start(t0); o.stop(t0 + dur);
      };

      if (itemId === "yildiz_cani") {
        tone(1046.5, now, 0.32, "sine", 0.24);
        tone(1318.5, now + 0.16, 0.36, "sine", 0.24);
        tone(1568.0, now + 0.32, 0.48, "triangle", 0.22);
      } else if (itemId === "kus_civilti") {
        for (let i = 0; i < 3; i++) {
          const o = ctx.createOscillator(), g = ctx.createGain();
          const t0 = now + i * 0.24;
          o.type = "sine"; o.frequency.setValueAtTime(1900, t0);
          o.frequency.exponentialRampToValueAtTime(2900, t0 + 0.09);
          o.frequency.exponentialRampToValueAtTime(2100, t0 + 0.18);
          g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(0.22, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.19);
          o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + 0.2);
        }
      } else if (itemId === "davul_ritim") {
        [0, 0.26, 0.52].forEach((off) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "triangle"; o.frequency.setValueAtTime(180, now + off);
          o.frequency.exponentialRampToValueAtTime(62, now + off + 0.18);
          g.gain.setValueAtTime(0.35, now + off); g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.2);
          o.connect(g).connect(ctx.destination); o.start(now + off); o.stop(now + off + 0.21);
        });
      } else if (itemId === "bulut_yagmur") {
        const len = Math.floor(ctx.sampleRate * 0.9);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource(); src.buffer = buf;
        const hp = ctx.createBiquadFilter(); hp.type = "bandpass"; hp.frequency.value = 1800; hp.Q.value = 0.8;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.22, now + 0.1); g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
        src.connect(hp).connect(g).connect(ctx.destination); src.start(now); src.stop(now + 0.9);
      } else if (itemId === "kalp_melodi") {
        tone(523.25, now, 0.25, "sine", 0.24);
        tone(659.25, now + 0.2, 0.25, "sine", 0.24);
        tone(587.33, now + 0.42, 0.4, "sine", 0.24);
      } else if (itemId === "ucgen_zil") {
        tone(2637, now, 0.65, "sine", 0.2);
        tone(3951, now, 0.45, "triangle", 0.1);
      } else if (itemId === "tren_dudugu") {
        tone(311, now, 0.65, "sawtooth", 0.12);
        tone(392, now, 0.65, "sawtooth", 0.12);
      } else {
        tone(440, now, 0.6, "sine", 0.2);
        tone(554.37, now + 0.08, 0.55, "sine", 0.18);
        tone(659.25, now + 0.16, 0.5, "sine", 0.18);
      }
      return new Promise((r) => global.setTimeout(r, 850));
    }

    _playVictoryFanfare() {
      if (this.dsp && typeof this.dsp.playRewardChime === "function") this.dsp.playRewardChime();
    }

    _renderCards(cards, locked) {
      const grid = this.host.querySelector("#csGrid");
      grid.innerHTML = "";
      grid.classList.toggle("locked", Boolean(locked));
      cards.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cs-card";
        b.innerHTML = `
          <div class="cs-icon-circle" style="background:${it.fill};">
            <svg viewBox="0 0 24 24" style="stroke:${it.color};">${it.svg}</svg>
          </div>
          <span class="cs-lbl">${it.label}</span>
          <span class="cs-sub">${it.shape}</span>
        `;
        b.addEventListener("click", () => this._pickCard(it, b));
        grid.appendChild(b);
      });
    }

    _renderPreviewCards() {
      const cfg = AGE_GROUPS[this.ageKey];
      this._renderCards(GAME_ITEMS.slice(0, cfg.cardCount), true);
    }

    async _startRound() {
      const cfg = AGE_GROUPS[this.ageKey];
      const pool = GAME_ITEMS.slice(0, cfg.poolLimit);
      const target = pool[Math.floor(Math.random() * pool.length)];
      const distractors = pool.filter((x) => x.id !== target.id).sort(() => Math.random() - 0.5).slice(0, cfg.cardCount - 1);
      const cards = [target, ...distractors].sort(() => Math.random() - 0.5);

      this.activeTarget = target;
      this.activeCards = cards;
      this.unlockedAt = 0;
      this.host.querySelector("#csRewardToast").classList.remove("show");
      this.host.querySelector("#csReplayBtn").disabled = false;
      this.host.querySelector("#csPrompt").textContent = "Dinleyelim...";
      this._renderCards(cards, true);

      await this._playGameSound(target.id);
      this._renderCards(cards, false);
      this.unlockedAt = performance.now();
      this.host.querySelector("#csPrompt").textContent = "Hangi ses çaldı? Şekle dokun!";
    }

    async _pickCard(picked, btnEl) {
      if (!this.activeTarget || !this.unlockedAt) return;
      const rtMs = Math.max(80, Math.round(performance.now() - this.unlockedAt));
      this.unlockedAt = 0;
      const ok = picked.id === this.activeTarget.id;
      btnEl.classList.add(ok ? "hit" : "miss");
      this.host.querySelector("#csGrid").classList.add("locked");

      if (ok) {
        this.stars += 1;
        this.host.querySelector("#csStarsBox").textContent = `★ ${this.stars} Yıldız`;
        this._playVictoryFanfare();
        if (typeof navigator.vibrate === "function") navigator.vibrate([70, 50, 90]);
        const toast = this.host.querySelector("#csRewardToast");
        this.host.querySelector("#csRewardText").textContent =
          `Harikasın ${this.getPatientLabel()}! "${picked.label}" sesini ${rtMs} ms'de buldun (★ ${this.stars}).`;
        toast.classList.add("show");
      } else {
        this.host.querySelector("#csPrompt").textContent = `Tekrar deneyelim — doğru yanıt "${this.activeTarget.label}" idi.`;
      }

      const sid = this.getSessionId();
      if (sid) {
        try {
          const r = await fetch("/api/trials", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: sid,
              task_type: `child_shape_${this.ageKey}`,
              target_stimulus: this.activeTarget.id,
              selected_stimulus: picked.id,
              is_correct: ok,
              rt_ms: rtMs,
              hint_level: 1,
            }),
          });
          if (r.ok) this.onTrialLogged(await r.json());
        } catch {}
      }
    }

    _bindEvents() {
      this.host.querySelectorAll("#csAgePills [data-age]").forEach((b) => {
        b.addEventListener("click", () => {
          this.ageKey = b.dataset.age;
          this.host.querySelectorAll("#csAgePills [data-age]").forEach((x) => x.classList.toggle("active", x === b));
          this.host.querySelector("#csAgeHint").textContent = AGE_GROUPS[this.ageKey].hint;
          this._renderPreviewCards();
        });
      });

      this.host.querySelectorAll("#csPalPills [data-pal]").forEach((b) => {
        b.addEventListener("click", () => {
          this.paletteKey = b.dataset.pal;
          this.host.querySelectorAll("#csPalPills [data-pal]").forEach((x) => x.classList.toggle("active", x === b));
          this._applyPalette();
        });
      });

      this.host.querySelector("#csPlayBtn").addEventListener("click", () => this._startRound());
      this.host.querySelector("#csReplayBtn").addEventListener("click", () => {
        if (this.activeTarget) this._playGameSound(this.activeTarget.id);
      });
    }
  }

  global.SudelojiChildStudio = SudelojiChildStudio;
})(window);
