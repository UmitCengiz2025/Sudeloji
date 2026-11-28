(function (global) {
  "use strict";

  const DB_NAME = "SudelojiRealMediaDB";
  const DB_STORE = "media_cards";

  const PALETTES = {
    pudra: { label: "Pudra & Lavanta", bg: "#fdf4f8", card: "#ffffff", border: "#ebd4e2", accent: "#b85d87", soft: "#f6e5ef", ink: "#3b2835" },
    gokyuzu: { label: "Gökyüzü & Mint", bg: "#f2f9fc", card: "#ffffff", border: "#cde3ec", accent: "#36819c", soft: "#e3f2f7", ink: "#1f3542" },
    orman: { label: "Orman & Güneş", bg: "#f5faf4", card: "#ffffff", border: "#d2e6d0", accent: "#478a5e", soft: "#e5f3e4", ink: "#243b2c" },
    yildiz: { label: "Yıldız & Turkuaz", bg: "#f4f6fc", card: "#ffffff", border: "#d5dcf0", accent: "#5b69b5", soft: "#e6eaf9", ink: "#262d47" },
  };

  const CATEGORIES = {
    tumu: "Tüm Kategoriler",
    ev: "Ev İçi Sesler",
    doga: "Doğa & Dış Ortam",
    hayvan: "Hayvanlar",
    konusma: "Aile & Konuşma",
    muzik: "Müzik & Şekiller",
  };

  const AGE_GROUPS = {
    "2_4": { label: "2–4 Yaş", cardCount: 2, hint: "2 büyük kart · belirgin ses ve görsel eşleştirme" },
    "5_7": { label: "5–7 Yaş", cardCount: 4, hint: "4 kart · ev, doğa, hayvan ve aile sesleri" },
    "8_12": { label: "8–12 Yaş", cardCount: 6, hint: "6 kart · yüksek seçicilik ve dikkat serisi" },
  };

  const BUILTIN_ITEMS = [
    { id: "yildiz_cani", label: "Yıldız Çanı", sub: "Müzik", category: "muzik", color: "#d89b3c", fill: "#fdf2dc", svg: '<polygon points="12 2.5 14.9 8.5 21.5 9.4 16.7 14 17.9 20.5 12 17.4 6.1 20.5 7.3 14 2.5 9.4 9.1 8.5 12 2.5"/>' },
    { id: "kus_civilti", label: "Kuş Cıvıltısı", sub: "Hayvanlar", category: "hayvan", color: "#3d8ba3", fill: "#e3f3f8", svg: '<path d="M4 16c2-5 6-8 11-8 2 0 4 1 5 2-2 1-3 3-3 5 0 2-2 4-5 4H7l-3-3z"/><circle cx="15" cy="11" r="1"/>' },
    { id: "davul_ritim", label: "Davul Ritmi", sub: "Müzik", category: "muzik", color: "#c25b56", fill: "#fbe8e7", svg: '<ellipse cx="12" cy="8" rx="7.5" ry="3.2"/><path d="M4.5 8v8c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2V8"/><path d="M8 11.2l4 4.5 4-4.5"/>' },
    { id: "bulut_yagmur", label: "Yağmur Sesi", sub: "Doğa", category: "doga", color: "#5c7ab8", fill: "#eaeff9", svg: '<path d="M6.5 15h11a3.5 3.5 0 0 0 .5-6.95A5.5 5.5 0 0 0 7.2 7.2 3.8 3.8 0 0 0 6.5 15z"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>' },
    { id: "kapi_zili", label: "Kapı Zili", sub: "Ev İçi", category: "ev", color: "#c25f86", fill: "#fae8f0", svg: '<path d="M18 16H6l1.5-2.5V10a4.5 4.5 0 0 1 9 0v3.5L18 16z"/><path d="M10 19a2 2 0 0 0 4 0"/>' },
    { id: "ucgen_zil", label: "Üçgen Zil", sub: "Müzik", category: "muzik", color: "#4a946b", fill: "#e5f4ec", svg: '<polygon points="12 3.5 20.5 19 3.5 19 12 3.5"/><line x1="16" y1="7" x2="21" y2="4"/>' },
    { id: "tren_dudugu", label: "Tren Düdüğü", sub: "Dış Ortam", category: "doga", color: "#7b63b0", fill: "#efeaf9", svg: '<rect x="5" y="5" width="14" height="12" rx="3"/><path d="M5 12h14"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/><path d="M8 17l-2 3M16 17l2 3"/>' },
    { id: "su_damla", label: "Su Damlası", sub: "Ev İçi", category: "ev", color: "#2d7d9a", fill: "#e1f3fa", svg: '<path d="M12 3.5S6.5 10 6.5 14a5.5 5.5 0 0 0 11 0C17.5 10 12 3.5 12 3.5z"/>' },
  ];

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) return resolve(null);
      const req = global.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbGetAll() {
    try {
      const db = await openMediaDB();
      if (!db) return [];
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  async function dbPut(record) {
    const db = await openMediaDB();
    if (!db) return false;
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function dbDelete(id) {
    const db = await openMediaDB();
    if (!db) return false;
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  function injectStyles() {
    if (document.getElementById("sudeloji-child-studio-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-child-studio-style";
    st.textContent = `
      .cs-wrap {
        border: 1px solid var(--cs-border, var(--border));
        background: var(--cs-bg, var(--panel));
        color: var(--cs-ink, var(--ink));
        border-radius: 14px; padding: 11px 12px; display: grid; gap: 9px;
      }
      .cs-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 7px; }
      .cs-pills { display: flex; flex-wrap: wrap; gap: 4px; }
      .cs-pill {
        border: 1px solid var(--cs-border, var(--border));
        background: var(--cs-card, var(--surface)); color: var(--cs-ink, var(--ink));
        border-radius: 999px; padding: 3px 9px; font-size: 11px; cursor: pointer;
      }
      .cs-pill.active { background: var(--cs-accent, var(--accent)); border-color: var(--cs-accent, var(--accent)); color: #ffffff; }
      .cs-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(126px, 1fr)); gap: 9px; }
      .cs-grid.locked { opacity: 0.45; pointer-events: none; }
      .cs-card {
        background: var(--cs-card, #ffffff); border: 2px solid var(--cs-border, var(--border));
        border-radius: 13px; padding: 10px 8px; min-height: 118px;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 6px; cursor: pointer; transition: transform .15s ease, border-color .2s ease;
        position: relative; overflow: hidden;
      }
      .cs-card:hover { transform: translateY(-2px); }
      .cs-card.hit { border-color: #3f9c72; background: #eaf7f0; }
      .cs-card.miss { border-color: #c65850; background: #fcedec; }
      .cs-icon-circle { width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
      .cs-icon-circle svg { width: 30px; height: 30px; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
      .cs-real-img { width: 76px; height: 64px; object-fit: cover; border-radius: 10px; border: 1px solid var(--cs-border, var(--border)); }
      .cs-tag { position: absolute; top: 5px; right: 6px; font-size: 9.5px; background: var(--cs-soft, #eef4f7); color: var(--cs-ink, #1f2937); padding: 1px 6px; border-radius: 999px; }
      .cs-lbl { font-size: 12.5px; color: var(--cs-ink, #1f2937); font-weight: 500; text-align: center; }
      .cs-sub { font-size: 10.5px; color: var(--muted); }
      .cs-stars { display: flex; align-items: center; gap: 4px; font-size: 13px; background: var(--cs-soft, var(--panel)); padding: 3px 9px; border-radius: 999px; }
      .cs-reward-toast {
        display: none; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px;
        padding: 9px 12px; border-radius: 12px; background: var(--cs-soft, #eef7f1);
        border: 1px solid var(--cs-accent, #3f9c72); font-size: 12.5px; text-align: center;
      }
      .cs-reward-toast.show { display: flex; }
      .cs-reward-video { width: 170px; max-height: 110px; border-radius: 10px; border: 1px solid var(--border); background: #000; }
      .cs-drawer {
        display: none; border: 1px dashed var(--cs-accent, var(--accent));
        background: var(--cs-card, #ffffff); border-radius: 12px; padding: 10px 12px; gap: 8px;
      }
      .cs-drawer.open { display: grid; }
      .cs-drawer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 8px; }
      .cs-arch-list { display: grid; gap: 5px; max-height: 140px; overflow-y: auto; }
      .cs-arch-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 5px 8px; border-radius: 8px; background: var(--cs-soft, var(--panel)); font-size: 11.5px;
      }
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
      this.categoryKey = "tumu";
      this.sourceMode = "mix";
      this.stars = 0;
      this.activeTarget = null;
      this.unlockedAt = 0;
      this.customItems = [];
      this.objectUrls = [];
      this.liveRecorder = null;
      this.recordedChunks = [];
      this.recordedBlob = null;
      this.activeAudioEl = null;
    }

    async mount(el) {
      if (!el) return;
      injectStyles();
      this.host = el;
      this.host.innerHTML = this._template();
      this._applyPalette();
      this._bindEvents();
      await this._loadCustomItems();
      this._renderPreviewCards();
      global.addEventListener("sudeloji:reload-archive", async () => {
        await this._loadCustomItems();
        this._renderPreviewCards();
      });
    }

    _template() {
      const ageBtns = Object.entries(AGE_GROUPS)
        .map(([k, v]) => `<button type="button" class="cs-pill ${k === this.ageKey ? "active" : ""}" data-age="${k}">${v.label}</button>`)
        .join("");
      const palBtns = Object.entries(PALETTES)
        .map(([k, v]) => `<button type="button" class="cs-pill ${k === this.paletteKey ? "active" : ""}" data-pal="${k}">${v.label}</button>`)
        .join("");
      const catBtns = Object.entries(CATEGORIES)
        .map(([k, v]) => `<button type="button" class="cs-pill ${k === this.categoryKey ? "active" : ""}" data-cat="${k}">${v}</button>`)
        .join("");
      const catOpts = Object.entries(CATEGORIES)
        .filter(([k]) => k !== "tumu")
        .map(([k, v]) => `<option value="${k}">${v}</option>`)
        .join("");

      return `
      <div class="cs-wrap" id="csWrap">
        <div class="cs-head">
          <div>
            <strong style="font-size:13px; font-weight:500;">Çocuk Ses, Resim &amp; Video Eşleştirme Stüdyosu</strong>
            <div id="csAgeHint" style="font-size:11px; color:var(--muted);">${AGE_GROUPS[this.ageKey].hint}</div>
          </div>
          <div class="btn-row" style="align-items:center;">
            <span class="cs-stars" id="csArchiveCount">Gerçek Arşiv: 0</span>
            <span class="cs-stars" id="csStarsBox">★ 0 Yıldız</span>
            <button id="csToggleDrawerBtn" class="btn" type="button" style="padding:4px 9px; font-size:11px;">+ Gerçek Resim / Ses / Video Ekle</button>
          </div>
        </div>

        <div class="cs-head">
          <div class="cs-pills" id="csAgePills">${ageBtns}</div>
          <div class="cs-pills" id="csCatPills">${catBtns}</div>
          <div class="cs-pills" id="csPalPills">${palBtns}</div>
        </div>

        <div id="csDrawer" class="cs-drawer">
          <div class="cs-head">
            <strong style="font-size:12px; font-weight:500;">Cihaz İçi Gerçek Medya Kartı Ekle (KVKK: Yalnız Bu Cihazda Saklanır)</strong>
            <div class="cs-pills" id="csSourcePills">
              <button type="button" class="cs-pill active" data-src="mix">Karma (Yerleşik + Gerçek)</button>
              <button type="button" class="cs-pill" data-src="real">Yalnız Gerçek Arşivim</button>
            </div>
          </div>
          <div class="cs-drawer-grid">
            <div class="field" style="margin:0;"><label for="csNewLabel">Kart Adı</label><input id="csNewLabel" class="text-input" placeholder="Örn: Kedi, Kapı Zili, Anne" /></div>
            <div class="field" style="margin:0;"><label for="csNewCat">Kategori</label><select id="csNewCat" class="text-input">${catOpts}</select></div>
            <div class="field" style="margin:0;"><label for="csNewImg">Gerçek Fotoğraf (.jpg/.png)</label><input id="csNewImg" class="text-input" type="file" accept="image/*" /></div>
            <div class="field" style="margin:0;"><label for="csNewAudio">Gerçek Ses Dosyası (.mp3/.wav)</label><input id="csNewAudio" class="text-input" type="file" accept="audio/*" /></div>
            <div class="field" style="margin:0;"><label for="csNewVideo">Kısa Video Ödülü/İpucu (.mp4/.webm)</label><input id="csNewVideo" class="text-input" type="file" accept="video/*" /></div>
            <div class="field" style="margin:0;">
              <label>Veya Mikrofondan Hızlı Ses Kaydet</label>
              <div class="btn-row">
                <button id="csMicRecBtn" class="btn" type="button" style="padding:6px 8px; font-size:11px;">Kaydet</button>
                <button id="csMicStopBtn" class="btn danger" type="button" style="padding:6px 8px; font-size:11px;" disabled>Durdur</button>
                <span id="csMicStat" style="font-size:10.5px; color:var(--muted); align-self:center;">Hazır</span>
              </div>
            </div>
          </div>
          <div class="btn-row" style="justify-content:space-between; align-items:center;">
            <span id="csSaveMsg" style="font-size:11px; color:var(--muted);">Gerçek resim, ses ve video eklendiğinde oyun kartları anında güncellenir.</span>
            <button id="csSaveCardBtn" class="btn ok" type="button">Gerçek Kartı Arşive Ekle</button>
          </div>
          <div id="csArchList" class="cs-arch-list"></div>
        </div>

        <div id="csRewardToast" class="cs-reward-toast">
          <span id="csRewardText">Harika dinledin!</span>
          <video id="csRewardVideo" class="cs-reward-video" style="display:none;" controls playsinline></video>
        </div>

        <div id="csGrid" class="cs-grid"></div>

        <div class="btn-row" style="justify-content:space-between; align-items:center;">
          <span id="csPrompt" style="font-size:12px;">Dinleme ve eşleştirme için <strong>Yeni Ses Çal</strong> düğmesine dokunun.</span>
          <div class="btn-row">
            <button id="csReplayBtn" class="btn" type="button" disabled>Sesi Tekrar Çal</button>
            <button id="csPlayBtn" class="btn primary" type="button">Yeni Ses Çal (Oyun)</button>
          </div>
        </div>
      </div>`;
    }

    _clearUrls() {
      this.objectUrls.forEach((u) => URL.revokeObjectURL(u));
      this.objectUrls = [];
    }

    async _loadCustomItems() {
      this._clearUrls();
      const rows = await dbGetAll();
      this.customItems = rows.map((r) => {
        const imgUrl = r.imageBlob ? URL.createObjectURL(r.imageBlob) : null;
        const audioUrl = r.audioBlob ? URL.createObjectURL(r.audioBlob) : null;
        const videoUrl = r.videoBlob ? URL.createObjectURL(r.videoBlob) : null;
        if (imgUrl) this.objectUrls.push(imgUrl);
        if (audioUrl) this.objectUrls.push(audioUrl);
        if (videoUrl) this.objectUrls.push(videoUrl);
        return {
          id: r.id,
          label: r.label,
          sub: CATEGORIES[r.category] || "Gerçek Arşiv",
          category: r.category || "ev",
          isReal: true,
          imgUrl,
          audioUrl,
          videoUrl,
          color: "#2d6f82",
          fill: "#e3f2f7",
          svg: '<circle cx="12" cy="12" r="7"/><path d="M10 9l5 3-5 3z"/>',
        };
      });
      this._updateArchiveUI();
      global.dispatchEvent(new CustomEvent("sudeloji:archive-changed", { detail: { count: this.customItems.length } }));
    }

    _updateArchiveUI() {
      const cnt = this.host.querySelector("#csArchiveCount");
      if (cnt) cnt.textContent = `Gerçek Arşiv: ${this.customItems.length}`;
      const list = this.host.querySelector("#csArchList");
      if (!list) return;
      if (!this.customItems.length) {
        list.innerHTML = '<div style="font-size:11px; color:var(--muted);">Henüz özel gerçek medya kartı eklenmedi. Yukarıdan fotoğraf, ses veya kısa video ekleyebilirsiniz.</div>';
        return;
      }
      list.innerHTML = "";
      this.customItems.forEach((it) => {
        const badges = [it.imgUrl ? "Fotoğraf" : null, it.audioUrl ? "Ses" : null, it.videoUrl ? "Video" : null].filter(Boolean).join(" + ");
        const row = document.createElement("div");
        row.className = "cs-arch-row";
        row.innerHTML = `
          <span><strong>${it.label}</strong> (${it.sub}) · ${badges || "Metin"}</span>
          <div class="btn-row">
            <button type="button" class="btn" data-prev="${it.id}" style="padding:3px 7px; font-size:10.5px;">Dinle</button>
            <button type="button" class="btn danger" data-del="${it.id}" style="padding:3px 7px; font-size:10.5px;">Sil</button>
          </div>
        `;
        row.querySelector("[data-prev]").addEventListener("click", () => this._playItemSound(it));
        row.querySelector("[data-del]").addEventListener("click", async () => {
          await dbDelete(it.id);
          await this._loadCustomItems();
          this._renderPreviewCards();
        });
        list.appendChild(row);
      });
    }

    _getPool() {
      const base = this.sourceMode === "real" && this.customItems.length >= 2
        ? [...this.customItems]
        : [...this.customItems, ...BUILTIN_ITEMS];
      if (this.categoryKey === "tumu") return base;
      const filtered = base.filter((x) => x.category === this.categoryKey);
      return filtered.length >= 2 ? filtered : base;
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

    _playItemSound(item) {
      if (this.activeAudioEl) {
        this.activeAudioEl.pause();
        this.activeAudioEl = null;
      }
      if (item.audioUrl) {
        return new Promise((resolve) => {
          const a = new Audio(item.audioUrl);
          this.activeAudioEl = a;
          const done = () => resolve();
          a.onended = done;
          a.onerror = done;
          a.play().catch(done);
          global.setTimeout(done, 4000);
        });
      }
      return this._playSynthSound(item.id);
    }

    _playSynthSound(itemId) {
      const AC = global.AudioContext || global.webkitAudioContext;
      const ctx = this.dsp && typeof this.dsp.ensureContext === "function" ? this.dsp.ensureContext() : new AC();
      if (ctx.state === "suspended") ctx.resume();
      const now = ctx.currentTime + 0.02;
      const tone = (f, t0, dur, type, amp) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || "sine"; o.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(amp || 0.24, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur);
      };

      if (itemId === "yildiz_cani") {
        tone(1046.5, now, 0.3, "sine", 0.24); tone(1318.5, now + 0.16, 0.34, "sine", 0.24); tone(1568.0, now + 0.32, 0.44, "triangle", 0.22);
      } else if (itemId === "kus_civilti") {
        for (let i = 0; i < 3; i++) {
          const o = ctx.createOscillator(), g = ctx.createGain(); const t0 = now + i * 0.24;
          o.type = "sine"; o.frequency.setValueAtTime(1900, t0); o.frequency.exponentialRampToValueAtTime(2900, t0 + 0.09); o.frequency.exponentialRampToValueAtTime(2100, t0 + 0.18);
          g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(0.22, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.19);
          o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + 0.2);
        }
      } else if (itemId === "davul_ritim") {
        [0, 0.26, 0.52].forEach((off) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "triangle"; o.frequency.setValueAtTime(180, now + off); o.frequency.exponentialRampToValueAtTime(62, now + off + 0.18);
          g.gain.setValueAtTime(0.35, now + off); g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.2);
          o.connect(g).connect(ctx.destination); o.start(now + off); o.stop(now + off + 0.21);
        });
      } else if (itemId === "bulut_yagmur") {
        const len = Math.floor(ctx.sampleRate * 0.85); const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource(); src.buffer = buf;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.8;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.22, now + 0.1); g.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
        src.connect(bp).connect(g).connect(ctx.destination); src.start(now); src.stop(now + 0.85);
      } else if (itemId === "kapi_zili") {
        tone(784, now, 0.32, "sine", 0.26); tone(622.25, now + 0.28, 0.45, "sine", 0.26);
      } else if (itemId === "ucgen_zil") {
        tone(2637, now, 0.6, "sine", 0.2); tone(3951, now, 0.4, "triangle", 0.1);
      } else if (itemId === "tren_dudugu") {
        tone(311, now, 0.65, "sawtooth", 0.12); tone(392, now, 0.65, "sawtooth", 0.12);
      } else {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(620, now); o.frequency.exponentialRampToValueAtTime(1450, now + 0.14);
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.25, now + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.connect(g).connect(ctx.destination); o.start(now); o.stop(now + 0.18);
      }
      return new Promise((r) => global.setTimeout(r, 820));
    }

    _renderCards(cards, locked) {
      const grid = this.host.querySelector("#csGrid");
      grid.innerHTML = "";
      grid.classList.toggle("locked", Boolean(locked));
      cards.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cs-card";
        const visual = it.imgUrl
          ? `<img class="cs-real-img" src="${it.imgUrl}" alt="${it.label}" />`
          : `<div class="cs-icon-circle" style="background:${it.fill};"><svg viewBox="0 0 24 24" style="stroke:${it.color};">${it.svg}</svg></div>`;
        const tag = it.isReal ? `<span class="cs-tag">${it.videoUrl ? "Gerçek + Video" : "Gerçek"}</span>` : "";
        b.innerHTML = `${tag}${visual}<span class="cs-lbl">${it.label}</span><span class="cs-sub">${it.sub}</span>`;
        b.addEventListener("click", () => this._pickCard(it, b));
        grid.appendChild(b);
      });
    }

    _renderPreviewCards() {
      const cfg = AGE_GROUPS[this.ageKey];
      const pool = this._getPool();
      this._renderCards(pool.slice(0, Math.min(cfg.cardCount, pool.length)), true);
    }

    async _startRound() {
      const cfg = AGE_GROUPS[this.ageKey];
      const pool = this._getPool();
      const target = pool[Math.floor(Math.random() * pool.length)];
      const count = Math.min(cfg.cardCount, pool.length);
      const distractors = pool.filter((x) => x.id !== target.id).sort(() => Math.random() - 0.5).slice(0, count - 1);
      const cards = [target, ...distractors].sort(() => Math.random() - 0.5);

      this.activeTarget = target;
      this.unlockedAt = 0;
      const toast = this.host.querySelector("#csRewardToast");
      const vid = this.host.querySelector("#csRewardVideo");
      toast.classList.remove("show");
      vid.pause(); vid.style.display = "none"; vid.removeAttribute("src");

      this.host.querySelector("#csReplayBtn").disabled = false;
      this.host.querySelector("#csPrompt").textContent = "Dinleyelim...";
      this._renderCards(cards, true);

      await this._playItemSound(target);
      this._renderCards(cards, false);
      this.unlockedAt = performance.now();
      this.host.querySelector("#csPrompt").textContent = "Hangi ses çaldı? Doğru karta dokun!";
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
        if (this.dsp && typeof this.dsp.playRewardChime === "function") this.dsp.playRewardChime();
        if (typeof navigator.vibrate === "function") navigator.vibrate([70, 50, 90]);
        const toast = this.host.querySelector("#csRewardToast");
        const vid = this.host.querySelector("#csRewardVideo");
        this.host.querySelector("#csRewardText").textContent =
          `Harikasın ${this.getPatientLabel()}! "${picked.label}" sesini ${rtMs} ms'de eşleştirdin (★ ${this.stars}).`;
        if (picked.videoUrl) {
          vid.src = picked.videoUrl;
          vid.style.display = "block";
          vid.play().catch(() => {});
        }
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
              task_type: `child_media_${this.ageKey}`,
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
      this.host.querySelector("#csToggleDrawerBtn").addEventListener("click", () => {
        this.host.querySelector("#csDrawer").classList.toggle("open");
      });

      this.host.querySelectorAll("#csAgePills [data-age]").forEach((b) => {
        b.addEventListener("click", () => {
          this.ageKey = b.dataset.age;
          this.host.querySelectorAll("#csAgePills [data-age]").forEach((x) => x.classList.toggle("active", x === b));
          this.host.querySelector("#csAgeHint").textContent = AGE_GROUPS[this.ageKey].hint;
          this._renderPreviewCards();
        });
      });

      this.host.querySelectorAll("#csCatPills [data-cat]").forEach((b) => {
        b.addEventListener("click", () => {
          this.categoryKey = b.dataset.cat;
          this.host.querySelectorAll("#csCatPills [data-cat]").forEach((x) => x.classList.toggle("active", x === b));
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

      this.host.querySelectorAll("#csSourcePills [data-src]").forEach((b) => {
        b.addEventListener("click", () => {
          this.sourceMode = b.dataset.src;
          this.host.querySelectorAll("#csSourcePills [data-src]").forEach((x) => x.classList.toggle("active", x === b));
          this._renderPreviewCards();
        });
      });

      const recBtn = this.host.querySelector("#csMicRecBtn");
      const stopBtn = this.host.querySelector("#csMicStopBtn");
      const micStat = this.host.querySelector("#csMicStat");

      recBtn.addEventListener("click", async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          this.recordedChunks = [];
          this.liveRecorder = new MediaRecorder(stream);
          this.liveRecorder.ondataavailable = (e) => { if (e.data.size > 0) this.recordedChunks.push(e.data); };
          this.liveRecorder.onstop = () => {
            this.recordedBlob = new Blob(this.recordedChunks, { type: "audio/webm" });
            stream.getTracks().forEach((t) => t.stop());
            micStat.textContent = "Ses kaydedildi";
            recBtn.disabled = false; stopBtn.disabled = true;
          };
          this.liveRecorder.start();
          micStat.textContent = "Kaydediliyor...";
          recBtn.disabled = true; stopBtn.disabled = false;
        } catch {
          micStat.textContent = "Mikrofon izni gerekli";
        }
      });

      stopBtn.addEventListener("click", () => {
        if (this.liveRecorder && this.liveRecorder.state !== "inactive") this.liveRecorder.stop();
      });

      this.host.querySelector("#csSaveCardBtn").addEventListener("click", async () => {
        const label = (this.host.querySelector("#csNewLabel").value || "").trim();
        const category = this.host.querySelector("#csNewCat").value;
        const imgFile = this.host.querySelector("#csNewImg").files[0] || null;
        const audioFile = this.host.querySelector("#csNewAudio").files[0] || this.recordedBlob || null;
        const videoFile = this.host.querySelector("#csNewVideo").files[0] || null;
        const msg = this.host.querySelector("#csSaveMsg");

        if (!label) { msg.textContent = "Lütfen kart için bir ad yazın (ör: Kedi, Anne, Kapı Zili)."; return; }
        if (!imgFile && !audioFile && !videoFile) { msg.textContent = "En az bir gerçek fotoğraf, ses veya video seçin/kaydedin."; return; }

        await dbPut({
          id: `real_${Date.now()}`,
          label,
          category,
          imageBlob: imgFile,
          audioBlob: audioFile,
          videoBlob: videoFile,
          createdAt: new Date().toISOString(),
        });

        this.host.querySelector("#csNewLabel").value = "";
        this.host.querySelector("#csNewImg").value = "";
        this.host.querySelector("#csNewAudio").value = "";
        this.host.querySelector("#csNewVideo").value = "";
        this.recordedBlob = null;
        micStat.textContent = "Hazır";
        msg.textContent = `"${label}" gerçek medya arşivine eklendi!`;
        await this._loadCustomItems();
        this._renderPreviewCards();
      });

      this.host.querySelector("#csPlayBtn").addEventListener("click", () => this._startRound());
      this.host.querySelector("#csReplayBtn").addEventListener("click", () => {
        if (this.activeTarget) this._playItemSound(this.activeTarget);
      });
    }
  }

  global.SudelojiChildStudio = SudelojiChildStudio;
})(window);
