(function (global) {
  "use strict";

  const SPEECH_STYLE_ID = "sud-speech-audio-pro-css";

  const DEFAULT_SPEECH_LISTS = {
    version: "1.0",
    locale: "tr-TR",
    default_voice_profile: "emel_klinik",
    srt_lists: [
      { id: "srt_a", name: "SRT Liste A (3 Heceli · 20 Kelime)", syllables: 3, words: ["araba","pencere","kelebek","sandalye","telefon","dondurma","portakal","patates","merdiven","bisiklet","arkadaş","kitaplık","gökyüzü","gözlükçü","çiçekçi","otobüs","domates","oyuncak","şemsiye","kalemlik"] },
      { id: "srt_b", name: "SRT Liste B (3 Heceli · 20 Kelime)", syllables: 3, words: ["denizci","bahçeli","makara","kanepe","kapıcı","gecelik","tekerlek","çekirdek","karakol","pazarlık","çocuklar","sıcaklık","yemeklik","yazıcı","görüntü","bulutlu","şekerlik","karakış","eldiven","sabahlık"] },
    ],
    wrs_lists: [
      { id: "wrs_pb1", name: "WRS / SDS Liste 1 (PB-25 · Tek Heceli)", syllables: 1, step_pct: 4, words: ["at","ev","su","el","göz","baş","taş","kuş","kar","yol","ses","tuz","gün","bal","kol","diş","kış","gül","çam","bez","şal","toz","zar","fil","mum"] },
      { id: "wrs_pb2", name: "WRS / SDS Liste 2 (PB-25 · Tek Heceli)", syllables: 1, step_pct: 4, words: ["ok","ip","ay","iş","söz","kaş","yaş","düş","nar","sol","kes","buz","dün","dal","bol","şiş","yaz","kül","cam","tez","çal","koz","dar","zil","kum"] },
    ],
    mcl_ucl_phrases: [
      "Bugün hava oldukça açık ve güneşli; lütfen ses düzeyinin size ne kadar rahat geldiğini belirtin.",
      "Sabah yürüyüşünde parktaki kuş seslerini ve rüzgarın yapraklardaki hışırtısını dinledik.",
      "Klinik odyometri odasında konuşma sesini net, berrak ve rahatsız etmeden duyabiliyorum.",
    ],
    snr_sentences: [],
  };

  function cloneDefaultLists() {
    return JSON.parse(JSON.stringify(DEFAULT_SPEECH_LISTS));
  }

  function injectStyles() {
    if (document.getElementById(SPEECH_STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = SPEECH_STYLE_ID;
    st.textContent = `
      .sud-sp-shell { display:flex; flex-direction:column; gap:8px; flex:1 1 0%; min-height:0; height:100%; overflow:hidden; }
      .sud-sp-subbar {
        display:flex; flex-wrap:wrap; align-items:center; gap:8px; flex:0 0 auto;
        padding:5px 8px; border-radius:10px; border:1px solid rgba(56,189,248,0.22);
        background:rgba(12,19,30,0.78);
      }
      .sud-sp-seg-group {
        display:inline-grid; grid-template-columns:repeat(3, minmax(0, 1fr));
        border-radius:8px; border:1px solid rgba(148,163,184,0.26);
        background:rgba(15,23,36,0.9); padding:2px; gap:3px; flex:1 1 460px; min-width:0;
      }
      .sud-sp-tab {
        margin:0 !important; width:100%; border:none !important; box-shadow:none !important;
        background:transparent !important; color:#94a3b8 !important; font-size:11.2px !important;
        padding:0 8px !important; height:27px !important; min-height:27px !important;
        white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
      }
      .sud-sp-tab.active {
        background:linear-gradient(180deg, rgba(14,165,233,0.34), rgba(2,132,199,0.28)) !important;
        color:#e0f2fe !important; border-radius:6px !important;
        box-shadow:inset 0 0 0 1px rgba(56,189,248,0.52) !important;
      }
      .sud-sp-pill {
        margin-left:auto; font-size:11px; color:var(--muted);
        font-family:ui-monospace, Consolas, monospace;
        padding:3px 9px; border-radius:999px; border:1px solid var(--border);
        background:rgba(15,23,35,0.55); white-space:nowrap;
      }
      #k2SpeechPanelHost .sud-sp-pane:not(.active) { display:none !important; }
      #k2SpeechPanelHost .sud-sp-pane.active { display:flex !important; flex-direction:column; flex:1 1 0%; min-height:0; overflow:hidden; }
      #k2SpeechPanelHost .sud-sp-pane > .card {
        flex:1 1 0%; min-height:0; display:flex; flex-direction:column; overflow-y:auto;
      }
      .sud-sp-two { display:grid; grid-template-columns:1.15fr 0.85fr; gap:12px; flex:1 1 0%; min-height:0; }
      @media (max-width:900px) { .sud-sp-two { grid-template-columns:1fr; } }
      .sud-sp-word-box {
        display:flex; align-items:center; justify-content:space-between; gap:10px;
        padding:10px 14px; border-radius:10px; margin:6px 0 8px;
        border:1px solid var(--border); background:rgba(15,23,35,0.42);
      }
      .sud-sp-word-big { font-size:24px; font-weight:700; letter-spacing:.3px; text-transform:capitalize; }
      .sud-sp-wrs-grid {
        display:grid; grid-template-columns:repeat(5, minmax(0, 1fr)); gap:5px; margin-top:4px;
      }
      .sud-sp-wrs-chip {
        padding:6px 4px; border-radius:7px; border:1px solid var(--border);
        background:rgba(148,163,184,0.08); color:var(--ink); font-size:11.8px; font-weight:600;
        cursor:pointer; text-align:center; transition:transform .08s ease;
      }
      .sud-sp-wrs-chip.active { outline:2px solid var(--accent); }
      .sud-sp-wrs-chip.ok { background:rgba(34,197,94,0.22); border-color:rgba(34,197,94,0.65); }
      .sud-sp-wrs-chip.bad { background:rgba(239,68,68,0.22); border-color:rgba(239,68,68,0.65); }
      .sud-sp-log {
        flex:1 1 0%; min-height:70px; overflow:auto; font-size:11.5px; color:var(--muted);
        border:1px solid var(--border); border-radius:8px; padding:6px 8px;
        display:grid; align-content:start; gap:3px;
      }
      .sud-sp-mcl-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; flex:1 1 auto; }
      @media (max-width:720px) {
        .sud-sp-wrs-grid { grid-template-columns:repeat(3, minmax(0, 1fr)); }
        .sud-sp-mcl-grid { grid-template-columns:1fr; }
      }
    `;
    document.head.appendChild(st);
  }

  class SudSpeechAudioPro {
    constructor() {
      this.host = null;
      this.k2 = null;
      this.lists = cloneDefaultLists();
      this.audioCtx = null;
      this.activeSource = null;
      this.bufferCache = new Map();

      this.srt = {
        ear: "R",
        listId: "srt_a",
        dbHl: 40,
        idx: 0,
        autoStep: true,
        trials: [], // { word, dbHl, ok }
        savedR: null,
        savedL: null,
      };
      this.wrs = {
        ear: "R",
        listId: "wrs_pb1",
        dbHl: 65,
        idx: 0,
        marks: {}, // wordIdx -> true | false
      };
      this.mcl = {
        rMcl: 55, rUcl: 95,
        lMcl: 55, lUcl: 95,
      };
      this.activeSection = "srt";
      this._lastMaskWarnMs = 0;
    }

    evaluateSpeechMasking(ear = "R", levelDb = 40) {
      const te = String(ear || "R").toUpperCase();
      if (te !== "R" && te !== "L") {
        return { required: false, te: "B", nte: "-", iaDb: 40, levelDb: Number(levelDb || 0), startMaskDb: 0, maxMaskDb: 0, reason: "Binaural sunum" };
      }
      const nte = te === "R" ? "L" : "R";
      const iaDb = (global.SudCalibration && typeof global.SudCalibration.getTransducerIA === "function")
        ? global.SudCalibration.getTransducerIA(null, "AC")
        : 40;
      const store = global.SudAc40ClinicalPro?.getStore?.();
      let minNteBc = null;
      let ptaNteAc = null;
      let abgTeMax = 0;
      if (store && store[nte] && store[te]) {
        const bcVals = Object.values(store[nte].BC_M || {}).concat(Object.values(store[nte].BC || {}))
          .map((x) => (x && !x.nr ? Number(x.db) : NaN)).filter(Number.isFinite);
        const acValsNte = [500, 1000, 2000].map((f) => {
          const rec = (store[nte].AC_M || {})[String(f)] || (store[nte].AC || {})[String(f)];
          return rec && !rec.nr ? Number(rec.db) : NaN;
        }).filter(Number.isFinite);
        if (acValsNte.length) ptaNteAc = Math.round((acValsNte.reduce((a, b) => a + b, 0) / acValsNte.length) * 10) / 10;
        minNteBc = bcVals.length ? Math.min(...bcVals) : (acValsNte.length ? Math.min(...acValsNte) : null);

        [500, 1000, 2000, 4000].forEach((f) => {
          const a = (store[te].AC_M || {})[String(f)] || (store[te].AC || {})[String(f)];
          const b = (store[te].BC_M || {})[String(f)] || (store[te].BC || {})[String(f)];
          if (a && b && !a.nr && !b.nr) abgTeMax = Math.max(abgTeMax, a.db - b.db);
        });
      }
      const lvl = Number(levelDb || 0);
      const diff = minNteBc !== null ? Math.round((lvl - minNteBc) * 10) / 10 : null;
      const required = (diff !== null && diff >= iaDb) || (abgTeMax >= 15 && diff !== null && diff >= (iaDb - 10));
      const baseNteSrt = ptaNteAc !== null ? ptaNteAc : (minNteBc !== null ? minNteBc : 20);
      const startMaskDb = Math.max(20, Math.min(95, Math.round(baseNteSrt + 10)));
      const maxMaskDb = Math.max(startMaskDb, Math.min(100, Math.round((minNteBc ?? baseNteSrt) + iaDb - 5)));
      return {
        required,
        te,
        nte,
        iaDb,
        levelDb: lvl,
        minNteBc,
        abgTeMax,
        startMaskDb,
        maxMaskDb,
        reason: required ? `Sunum ${lvl} dB − ${nte} en iyi kemik ${minNteBc} dB ≥ IA ${iaDb} dB` : "",
      };
    }

    _playMaskChime(msgText) {
      const now = Date.now();
      if (now - this._lastMaskWarnMs < 4500) return;
      this._lastMaskWarnMs = now;
      try {
        const ctx = this._ensureCtx();
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(740, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.04, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(g).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      } catch {}
      try {
        if (localStorage.getItem("sudeloji_speak_pref_v1") === "1" && global.speechSynthesis) {
          const u = new global.SpeechSynthesisUtterance(msgText);
          u.lang = "tr-TR";
          global.speechSynthesis.speak(u);
        }
      } catch {}
    }

    _ensureCtx() {
      if (!this.audioCtx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        this.audioCtx = new AC();
      }
      if (this.audioCtx.state === "suspended") this.audioCtx.resume().catch(() => {});
      return this.audioCtx;
    }

    stopAudio() {
      if (this.activeSource) {
        try { this.activeSource.stop(); this.activeSource.disconnect(); } catch {}
        this.activeSource = null;
      }
      try { global.speechSynthesis?.cancel?.(); } catch {}
    }

    _hlToSpeechGain(dbHl, ear) {
      const calOff = (global.SudCalibration && typeof global.SudCalibration.getOffsetDb === "function")
        ? Number(global.SudCalibration.getOffsetDb(1000, ear || "B") || 0)
        : 0;
      const adj = Math.max(-10, Math.min(110, Number(dbHl) + calOff));
      // 65 dB HL -> ~0.28 linear referans; 5 dB adimlar gercek logaritmik olcekte yansir
      const linear = 0.28 * Math.pow(10, (adj - 65) / 26);
      return Math.min(1.35, Math.max(0.0015, linear));
    }

    async speakCached(text, { dbHl = 60, ear = "B", stageId = "speech_srt" } = {}) {
      this.stopAudio();
      const clean = String(text || "").trim();
      if (!clean) return { ok: false };
      const cacheKey = `${stageId}|emel_klinik|${clean}`;
      const ctx = this._ensureCtx();

      let decoded = this.bufferCache.get(cacheKey) || null;
      let audioUrl = null;
      let fromServer = false;

      if (!decoded) {
        try {
          const resp = await fetch("/api/ai/tts/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: clean,
              voice_profile: "emel_klinik",
              stage_id: stageId,
              emotion: "neutral",
            }),
          });
          if (resp.ok) {
            const d = await resp.json();
            if (d && d.ready && d.audio_url) {
              audioUrl = d.audio_url;
              const ab = await (await fetch(audioUrl)).arrayBuffer();
              decoded = await ctx.decodeAudioData(ab.slice(0));
              if (this.bufferCache.size > 120) {
                const firstKey = this.bufferCache.keys().next().value;
                this.bufferCache.delete(firstKey);
              }
              this.bufferCache.set(cacheKey, decoded);
              fromServer = true;
            }
          }
        } catch {}
      } else {
        fromServer = true;
      }

      if (decoded) {
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(this._hlToSpeechGain(dbHl, ear), ctx.currentTime);
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(ear === "L" ? -1 : (ear === "R" ? 1 : 0), ctx.currentTime);
        src.connect(gain).connect(panner).connect(ctx.destination);
        this.activeSource = src;
        src.onended = () => { if (this.activeSource === src) this.activeSource = null; };
        src.start(0);
        return { ok: true, engine: "tr-TR-EmelNeural", cached: fromServer, audioUrl };
      }

      // Sunucu TTS cevrimdisi ise tarayici yerel sesi yedegi (aktif dile duyarli)
      try {
        const lang = (global.SudI18n && typeof global.SudI18n.getLang === "function") ? global.SudI18n.getLang() : "tr";
        const bcp47 = (global.SudI18n && typeof global.SudI18n.getBcp47 === "function") ? global.SudI18n.getBcp47(lang) : "tr-TR";
        if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
          const spoken = (lang !== "tr" && !stageId.startsWith("speech_") && global.SudI18n && typeof global.SudI18n.translateText === "function")
            ? await global.SudI18n.translateText(clean, lang)
            : clean;
          const u = new global.SpeechSynthesisUtterance(spoken);
          u.lang = bcp47;
          const v = global.SudI18n?.pickBestVoice?.(bcp47);
          if (v) u.voice = v;
          u.volume = Math.min(1, Math.max(0.08, (dbHl + 10) / 110));
          global.speechSynthesis.speak(u);
          return { ok: true, engine: "browser_tts", cached: false };
        }
      } catch {}
      return { ok: false };
    }

    async _postTrial(payload) {
      if (this.k2 && typeof this.k2.postClinicalTrial === "function") {
        return await this.k2.postClinicalTrial(payload);
      }
      return null;
    }

    _getActiveSrtList() {
      return (this.lists.srt_lists || []).find((l) => l.id === this.srt.listId) || (this.lists.srt_lists || [])[0] || { id: "srt_a", name: "SRT Liste A", words: [] };
    }

    _getActiveWrsList() {
      return (this.lists.wrs_lists || []).find((l) => l.id === this.wrs.listId) || (this.lists.wrs_lists || [])[0] || { id: "wrs_pb1", name: "WRS Liste 1", words: [] };
    }

    _computeSrtThreshold() {
      // Ayni siddet duzeyinde en az 2 sunum ve >= %50 dogruluk veren en dusuk dB HL
      const byDb = new Map();
      this.srt.trials.forEach((t) => {
        if (!byDb.has(t.dbHl)) byDb.set(t.dbHl, { ok: 0, total: 0 });
        const b = byDb.get(t.dbHl);
        b.total += 1;
        if (t.ok) b.ok += 1;
      });
      const levels = Array.from(byDb.keys()).sort((a, b) => a - b);
      for (const db of levels) {
        const b = byDb.get(db);
        if (b.total >= 2 && (b.ok / b.total) >= 0.5) return db;
      }
      // Henuz 2'li esik yoksa en dusuk dogru yanitlanan seviye
      for (const db of levels) {
        if (byDb.get(db).ok >= 1) return db;
      }
      return null;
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
          if (d && d.ok && Array.isArray(d.srt_lists) && d.srt_lists.length) {
            this.lists = {
              ...cloneDefaultLists(),
              ...d,
              srt_lists: d.srt_lists,
              wrs_lists: (Array.isArray(d.wrs_lists) && d.wrs_lists.length) ? d.wrs_lists : DEFAULT_SPEECH_LISTS.wrs_lists,
              mcl_ucl_phrases: (Array.isArray(d.mcl_ucl_phrases) && d.mcl_ucl_phrases.length) ? d.mcl_ucl_phrases : DEFAULT_SPEECH_LISTS.mcl_ucl_phrases,
            };
          }
        }
      } catch {}

      this._render();
      this._bind();
      this._refreshUI();
      if (global.SudViewportFit && typeof global.SudViewportFit.sync === "function") {
        global.setTimeout(() => global.SudViewportFit.sync(), 35);
      }
    }

    _render() {
      const srtOpts = (this.lists.srt_lists || []).map((l) => `<option value="${l.id}">${l.name}</option>`).join("");
      const wrsOpts = (this.lists.wrs_lists || []).map((l) => `<option value="${l.id}">${l.name}</option>`).join("");

      this.host.innerHTML = `
        <div class="sud-sp-shell">
          <div class="sud-sp-subbar" role="tablist" aria-label="Konuşma Odyometrisi Bölümleri">
            <div class="sud-sp-seg-group">
              <button type="button" class="btn sud-sp-tab active" data-sp-sec="srt">1. SRT Eşiği</button>
              <button type="button" class="btn sud-sp-tab" data-sp-sec="wrs">2. WRS / SDS</button>
              <button type="button" class="btn sud-sp-tab" data-sp-sec="mcl">3. MCL / UCL</button>
            </div>
            <span class="sud-sp-pill" id="spSummaryPill">SRT: — · WRS: %0 · MCL/UCL: 55/95 dB</span>
          </div>
          <div id="spMaskGuardBanner" style="display:none;padding:6px 10px;border-radius:8px;border:1px solid #d97706;background:rgba(217,119,6,0.14);font-size:11.8px;color:var(--ink);"></div>

          <div class="sud-sp-pane active" data-sp-pane="srt">
            <div class="card">
              <h3>1. SRT — Konuşmayı Alma Eşiği (3 Heceli · 5 dB Adım)</h3>
              <div class="sud-sp-two">
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <div class="btn-row">
                    <div class="k2-seg" id="spSrtEarSeg">
                      <button type="button" data-val="R" class="active">Sağ</button>
                      <button type="button" data-val="L">Sol</button>
                      <button type="button" data-val="B">Binaural</button>
                    </div>
                    <select id="spSrtListSel" style="flex:1;min-width:150px;">${srtOpts}</select>
                  </div>

                  <div class="field">
                    <label><span>Sunum Şiddeti (5 dB Adımlı)</span><strong id="spSrtDbLbl">40 dB HL</strong></label>
                    <input id="spSrtDbRange" type="range" min="-10" max="100" step="5" value="40" />
                  </div>

                  <div class="btn-row">
                    <button type="button" class="btn" id="spSrtMinusBtn">-5 dB</button>
                    <button type="button" class="btn" id="spSrtPlusBtn">+5 dB</button>
                    <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;margin-left:auto;cursor:pointer;">
                      <input type="checkbox" id="spSrtAutoStep" checked /> Otomatik ±5 dB
                    </label>
                  </div>

                  <div class="sud-sp-word-box">
                    <div>
                      <div style="font-size:11px;color:var(--muted);" id="spSrtWordMeta">Kelime 1 / 20 · tr-TR-EmelNeural</div>
                      <div class="sud-sp-word-big" id="spSrtWordTxt">—</div>
                    </div>
                    <button type="button" class="btn primary" id="spSrtPlayBtn">▶ Kelimeyi Oku</button>
                  </div>

                  <div class="btn-row">
                    <button type="button" class="btn ok" id="spSrtOkBtn" style="flex:1;">✓ Doğru Tekrarladı (-5 dB)</button>
                    <button type="button" class="btn danger" id="spSrtBadBtn" style="flex:1;">✕ Yanlış / Duymadı (+5 dB)</button>
                  </div>

                  <div class="btn-row" style="margin-top:auto;">
                    <button type="button" class="btn primary" id="spSrtSaveBtn">SRT Eşiğini Kaydet (DB)</button>
                    <button type="button" class="btn" id="spSrtResetBtn">Sıfırla</button>
                    <button type="button" class="btn" id="spPrewarmBtn" title="Seçili listeyi yerel önbelleğe indirir">Önbelleği Isıt</button>
                    <button type="button" class="btn" data-sp-go="wrs" style="margin-left:auto;">2. WRS / SDS'ye Geç →</button>
                  </div>
                </div>

                <div style="display:flex;flex-direction:column;gap:8px;min-height:0;">
                  <div class="kpi-grid">
                    <div class="kpi-box"><div class="kpi-label">Hesaplanan SRT</div><div class="kpi-val" id="spSrtKpiVal">—</div></div>
                    <div class="kpi-box"><div class="kpi-label">Deneme</div><div class="kpi-val" id="spSrtKpiCnt">0</div></div>
                    <div class="kpi-box"><div class="kpi-label">Ses Motoru</div><div class="kpi-val" id="spSrtKpiEng" style="font-size:12px;">EmelNeural</div></div>
                  </div>
                  <div class="sud-sp-log" id="spSrtLog">Henüz SRT denemesi yapılmadı.</div>
                </div>
              </div>
            </div>
          </div>

          <div class="sud-sp-pane" data-sp-pane="wrs">
            <div class="card">
              <h3>2. WRS / SDS — Konuşmayı Ayırt Etme (PB-25 · %)</h3>
              <div class="sud-sp-two">
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <div class="btn-row">
                    <div class="k2-seg" id="spWrsEarSeg">
                      <button type="button" data-val="R" class="active">Sağ</button>
                      <button type="button" data-val="L">Sol</button>
                      <button type="button" data-val="B">Binaural</button>
                    </div>
                    <select id="spWrsListSel" style="flex:1;min-width:150px;">${wrsOpts}</select>
                  </div>

                  <div class="field">
                    <label><span>Sunum Seviyesi (Genellikle SRT + 35 dB)</span><strong id="spWrsDbLbl">65 dB HL</strong></label>
                    <input id="spWrsDbRange" type="range" min="0" max="100" step="5" value="65" />
                  </div>

                  <div class="sud-sp-word-box">
                    <div>
                      <div style="font-size:11px;color:var(--muted);" id="spWrsWordMeta">Kelime 1 / 25 · Her kelime %4</div>
                      <div class="sud-sp-word-big" id="spWrsWordTxt">—</div>
                    </div>
                    <div class="btn-row">
                      <button type="button" class="btn" id="spWrsSrtPlus35Btn" title="Aktif SRT + 35 dB uygula">SRT+35</button>
                      <button type="button" class="btn primary" id="spWrsPlayBtn">▶ Oku</button>
                    </div>
                  </div>

                  <div class="btn-row">
                    <button type="button" class="btn ok" id="spWrsOkBtn" style="flex:1;">✓ Doğru (+%4)</button>
                    <button type="button" class="btn danger" id="spWrsBadBtn" style="flex:1;">✕ Yanlış</button>
                  </div>

                  <div class="kpi-grid">
                    <div class="kpi-box"><div class="kpi-label">WRS / SDS Skoru</div><div class="kpi-val" id="spWrsKpiPct">%0</div></div>
                    <div class="kpi-box"><div class="kpi-label">Doğru / Puanlı</div><div class="kpi-val" id="spWrsKpiCnt">0 / 0</div></div>
                    <div class="kpi-box"><div class="kpi-label">Seviye</div><div class="kpi-val" id="spWrsKpiLvl">65 dB</div></div>
                  </div>

                  <div class="btn-row" style="margin-top:auto;">
                    <button type="button" class="btn" data-sp-go="srt">← 1. SRT</button>
                    <button type="button" class="btn primary" id="spWrsSaveBtn">WRS / SDS Kaydet (DB)</button>
                    <button type="button" class="btn" id="spWrsResetBtn">Listeyi Sıfırla</button>
                    <button type="button" class="btn" data-sp-go="mcl" style="margin-left:auto;">3. MCL / UCL'ye Geç →</button>
                  </div>
                </div>

                <div style="display:flex;flex-direction:column;gap:6px;min-height:0;">
                  <div style="font-size:11.5px;color:var(--muted);">25 Kelimelik Fonetik Dengeli Liste (Tıkla → Oku &amp; Seç):</div>
                  <div class="sud-sp-wrs-grid" id="spWrsGrid"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="sud-sp-pane" data-sp-pane="mcl">
            <div class="card">
              <h3>3. MCL (En Rahat Dinleme) &amp; UCL (Rahatsızlık Eşiği) — Sağ / Sol Kaydı</h3>
              <div class="sud-sp-mcl-grid">
                <div>
                  <div class="field"><label><span>Sağ Kulak MCL (Konfor)</span><strong id="spMclRLbl">55 dB HL</strong></label><input id="spMclR" type="range" min="20" max="100" step="5" value="55" /></div>
                  <div class="field"><label><span>Sağ Kulak UCL (Rahatsızlık)</span><strong id="spUclRLbl">95 dB HL</strong></label><input id="spUclR" type="range" min="50" max="115" step="5" value="95" /></div>
                  <div class="btn-row">
                    <button type="button" class="btn" id="spTestMclR">▶ Sağ MCL Dinlet</button>
                    <button type="button" class="btn" id="spTestUclR">▶ Sağ UCL Dinlet</button>
                  </div>
                </div>
                <div>
                  <div class="field"><label><span>Sol Kulak MCL (Konfor)</span><strong id="spMclLLbl">55 dB HL</strong></label><input id="spMclL" type="range" min="20" max="100" step="5" value="55" /></div>
                  <div class="field"><label><span>Sol Kulak UCL (Rahatsızlık)</span><strong id="spUclLLbl">95 dB HL</strong></label><input id="spUclL" type="range" min="50" max="115" step="5" value="95" /></div>
                  <div class="btn-row">
                    <button type="button" class="btn" id="spTestMclL">▶ Sol MCL Dinlet</button>
                    <button type="button" class="btn" id="spTestUclL">▶ Sol UCL Dinlet</button>
                  </div>
                </div>
              </div>
              <div class="btn-row" style="margin-top:auto;align-items:center;">
                <button type="button" class="btn" data-sp-go="wrs">← 2. WRS / SDS</button>
                <button type="button" class="btn primary" id="spMclSaveBtn">Sağ &amp; Sol MCL / UCL Kaydet (DB)</button>
                <button type="button" class="btn danger" id="spStopAllBtn">■ Sesi Durdur</button>
                <span id="spMclStatus" style="font-size:12px;color:var(--muted);margin-left:auto;">Dinamik Aralık (UCL − MCL): Sağ 40 dB · Sol 40 dB</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    switchSection(sec) {
      if (!["srt", "wrs", "mcl"].includes(sec)) return;
      this.activeSection = sec;
      if (!this.host) return;
      this.host.querySelectorAll("[data-sp-sec]").forEach((b) => {
        b.classList.toggle("active", b.dataset.spSec === sec);
      });
      this.host.querySelectorAll("[data-sp-pane]").forEach((p) => {
        const on = p.dataset.spPane === sec;
        p.classList.toggle("active", on);
        if (!on) {
          p.classList.remove("sud-flex-col-fill", "sud-grow-fill");
        }
      });
      try { global.dispatchEvent(new CustomEvent("sudeloji:k2-tab", { detail: { tab: "speech", section: sec } })); } catch {}
      if (global.SudViewportFit && typeof global.SudViewportFit.sync === "function") {
        global.setTimeout(() => global.SudViewportFit.sync(), 30);
      }
    }

    _bind() {
      const q = (sel) => this.host.querySelector(sel);

      // Manuel 3-bolumlu gecis (otomatik degisim SIFIR)
      this.host.querySelectorAll("[data-sp-sec]").forEach((b) => {
        b.addEventListener("click", () => this.switchSection(b.dataset.spSec));
      });
      this.host.querySelectorAll("[data-sp-go]").forEach((b) => {
        b.addEventListener("click", () => this.switchSection(b.dataset.spGo));
      });
      this.switchSection(this.activeSection);

      // SRT
      q("#spSrtEarSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.srt.ear = b.dataset.val;
          q("#spSrtEarSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
        });
      });
      q("#spSrtListSel")?.addEventListener("change", (e) => {
        this.srt.listId = e.target.value;
        this.srt.idx = 0;
        this._refreshUI();
      });
      q("#spSrtDbRange")?.addEventListener("input", (e) => {
        this.srt.dbHl = Number(e.target.value);
        this._refreshUI();
      });
      q("#spSrtMinusBtn")?.addEventListener("click", () => {
        this.srt.dbHl = Math.max(-10, this.srt.dbHl - 5);
        this._refreshUI();
      });
      q("#spSrtPlusBtn")?.addEventListener("click", () => {
        this.srt.dbHl = Math.min(100, this.srt.dbHl + 5);
        this._refreshUI();
      });
      q("#spSrtAutoStep")?.addEventListener("change", (e) => { this.srt.autoStep = e.target.checked; });

      q("#spSrtPlayBtn")?.addEventListener("click", async () => {
        const list = this._getActiveSrtList();
        const word = (list.words || [])[this.srt.idx % Math.max(1, (list.words || []).length)];
        if (!word) return;
        const r = await this.speakCached(word, { dbHl: this.srt.dbHl, ear: this.srt.ear, stageId: "speech_srt" });
        const eng = q("#spSrtKpiEng");
        if (eng) eng.textContent = r.ok ? (r.engine === "tr-TR-EmelNeural" ? "Emel (Önbellek)" : "Tarayıcı TTS") : "Hata";
      });

      const scoreSrt = (ok) => {
        const list = this._getActiveSrtList();
        const words = list.words || [];
        if (!words.length) return;
        const word = words[this.srt.idx % words.length];
        this.srt.trials.push({ word, dbHl: this.srt.dbHl, ok: Boolean(ok), ear: this.srt.ear });
        this.srt.idx = (this.srt.idx + 1) % words.length;
        if (this.srt.autoStep) {
          this.srt.dbHl = Math.max(-10, Math.min(100, this.srt.dbHl + (ok ? -5 : 5)));
        }
        this._refreshUI();
      };
      q("#spSrtOkBtn")?.addEventListener("click", () => scoreSrt(true));
      q("#spSrtBadBtn")?.addEventListener("click", () => scoreSrt(false));
      q("#spSrtResetBtn")?.addEventListener("click", () => {
        this.srt.trials = [];
        this.srt.idx = 0;
        this._refreshUI();
      });
      q("#spSrtSaveBtn")?.addEventListener("click", async () => {
        const th = this._computeSrtThreshold();
        const val = th !== null ? th : this.srt.dbHl;
        if (this.srt.ear === "R") this.srt.savedR = val;
        else if (this.srt.ear === "L") this.srt.savedL = val;
        const okCount = this.srt.trials.filter((t) => t.ok).length;
        const saved = await this._postTrial({
          task_type: "speech_srt",
          target_stimulus: `srt_${this.srt.ear}_${this.srt.listId}`,
          selected_stimulus: `${val}dB_${okCount}/${this.srt.trials.length}`,
          is_correct: 1,
          snr_db: val,
          hint_level: 0,
        });
        const log = q("#spSrtLog");
        if (log) {
          const msg = saved
            ? `✓ SRT (${this.srt.ear}) = ${val} dB HL oturum veritabanına kaydedildi.`
            : `ℹ SRT (${this.srt.ear}) = ${val} dB HL hesaplandı (kalıcı DB kaydı için aktif oturum başlatın).`;
          log.innerHTML = `<div style="color:var(--ok);font-weight:600;">${msg}</div>` + log.innerHTML;
        }
      });

      q("#spPrewarmBtn")?.addEventListener("click", async () => {
        const btn = q("#spPrewarmBtn");
        if (btn) { btn.disabled = true; btn.textContent = "Hazırlanıyor..."; }
        try {
          const r = await fetch("/api/speech/prewarm", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ list_id: this.srt.listId, voice_profile: "emel_klinik", max_items: 25 }),
          });
          const d = await r.json();
          const log = q("#spSrtLog");
          if (log) {
            log.innerHTML = `<div>✓ tr-TR-EmelNeural önbellek: ${d.ready || 0}/${d.processed || 0} kelime hazır (yeni: ${d.newly_generated || 0}).</div>` + log.innerHTML;
          }
        } catch {}
        if (btn) { btn.disabled = false; btn.textContent = "Önbelleği Isıt"; }
      });

      // WRS / SDS
      q("#spWrsEarSeg")?.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => {
          this.wrs.ear = b.dataset.val;
          q("#spWrsEarSeg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
        });
      });
      q("#spWrsListSel")?.addEventListener("change", (e) => {
        this.wrs.listId = e.target.value;
        this.wrs.idx = 0;
        this.wrs.marks = {};
        this._refreshUI();
      });
      q("#spWrsDbRange")?.addEventListener("input", (e) => {
        this.wrs.dbHl = Number(e.target.value);
        this._refreshUI();
      });
      q("#spWrsSrtPlus35Btn")?.addEventListener("click", () => {
        const refSrt = this.wrs.ear === "L" ? this.srt.savedL : this.srt.savedR;
        const base = refSrt !== null ? refSrt : (this._computeSrtThreshold() ?? 25);
        this.wrs.dbHl = Math.max(0, Math.min(100, base + 35));
        this._refreshUI();
      });
      q("#spWrsPlayBtn")?.addEventListener("click", async () => {
        const list = this._getActiveWrsList();
        const words = list.words || [];
        if (!words.length) return;
        await this.speakCached(words[this.wrs.idx % words.length], { dbHl: this.wrs.dbHl, ear: this.wrs.ear, stageId: "speech_wrs" });
      });

      const scoreWrs = (ok) => {
        const list = this._getActiveWrsList();
        const words = list.words || [];
        if (!words.length) return;
        this.wrs.marks[this.wrs.idx] = Boolean(ok);
        if (this.wrs.idx + 1 < words.length) this.wrs.idx += 1;
        this._refreshUI();
      };
      q("#spWrsOkBtn")?.addEventListener("click", () => scoreWrs(true));
      q("#spWrsBadBtn")?.addEventListener("click", () => scoreWrs(false));
      q("#spWrsResetBtn")?.addEventListener("click", () => {
        this.wrs.idx = 0;
        this.wrs.marks = {};
        this._refreshUI();
      });
      q("#spWrsSaveBtn")?.addEventListener("click", async () => {
        const entries = Object.values(this.wrs.marks);
        const total = entries.length;
        const correct = entries.filter(Boolean).length;
        const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
        const saved = await this._postTrial({
          task_type: "speech_wrs",
          target_stimulus: `wrs_${this.wrs.ear}_${this.wrs.listId}_${this.wrs.dbHl}dB`,
          selected_stimulus: `${pct}pct_${correct}/${total}`,
          is_correct: pct >= 80 ? 1 : 0,
          snr_db: pct,
          duration_ms: this.wrs.dbHl,
          hint_level: 0,
        });
        const st = q("#spMclStatus");
        if (st) {
          st.textContent = saved
            ? `✓ WRS/SDS (${this.wrs.ear}) = %${pct} (${correct}/${total} @ ${this.wrs.dbHl} dB) DB'ye kaydedildi.`
            : `ℹ WRS/SDS (${this.wrs.ear}) = %${pct} hesaplandı (DB kaydı için aktif oturum başlatın).`;
        }
      });

      // MCL / UCL
      const bindMcl = (id, key) => {
        q(id)?.addEventListener("input", (e) => {
          this.mcl[key] = Number(e.target.value);
          this._refreshUI();
        });
      };
      bindMcl("#spMclR", "rMcl");
      bindMcl("#spUclR", "rUcl");
      bindMcl("#spMclL", "lMcl");
      bindMcl("#spUclL", "lUcl");

      const phrase = () => (this.lists.mcl_ucl_phrases || [])[0] || "Bugün hava oldukça açık ve güneşli; lütfen ses düzeyinin rahatlığını belirtin.";
      q("#spTestMclR")?.addEventListener("click", () => this.speakCached(phrase(), { dbHl: this.mcl.rMcl, ear: "R", stageId: "speech_mcl" }));
      q("#spTestUclR")?.addEventListener("click", () => this.speakCached(phrase(), { dbHl: this.mcl.rUcl, ear: "R", stageId: "speech_mcl" }));
      q("#spTestMclL")?.addEventListener("click", () => this.speakCached(phrase(), { dbHl: this.mcl.lMcl, ear: "L", stageId: "speech_mcl" }));
      q("#spTestUclL")?.addEventListener("click", () => this.speakCached(phrase(), { dbHl: this.mcl.lUcl, ear: "L", stageId: "speech_mcl" }));
      q("#spStopAllBtn")?.addEventListener("click", () => this.stopAudio());

      q("#spMclSaveBtn")?.addEventListener("click", async () => {
        const sR = await this._postTrial({
          task_type: "speech_mcl_ucl",
          target_stimulus: "mcl_ucl_R",
          selected_stimulus: `MCL_${this.mcl.rMcl}_UCL_${this.mcl.rUcl}`,
          is_correct: 1,
          snr_db: this.mcl.rMcl,
          duration_ms: this.mcl.rUcl,
        });
        const sL = await this._postTrial({
          task_type: "speech_mcl_ucl",
          target_stimulus: "mcl_ucl_L",
          selected_stimulus: `MCL_${this.mcl.lMcl}_UCL_${this.mcl.lUcl}`,
          is_correct: 1,
          snr_db: this.mcl.lMcl,
          duration_ms: this.mcl.lUcl,
        });
        const st = q("#spMclStatus");
        if (st) {
          st.textContent = (sR || sL)
            ? `✓ Sağ (MCL ${this.mcl.rMcl} / UCL ${this.mcl.rUcl} dB) ve Sol (MCL ${this.mcl.lMcl} / UCL ${this.mcl.lUcl} dB) kaydedildi.`
            : `ℹ Değerler hazır: Sağ ${this.mcl.rMcl}/${this.mcl.rUcl} dB · Sol ${this.mcl.lMcl}/${this.mcl.lUcl} dB (DB için aktif oturum başlatın).`;
        }
      });
    }

    _refreshUI() {
      if (!this.host) return;
      const q = (sel) => this.host.querySelector(sel);

      // SRT UI
      const srtList = this._getActiveSrtList();
      const srtWords = srtList.words || [];
      const curSrtWord = srtWords[this.srt.idx % Math.max(1, srtWords.length)] || "—";
      if (q("#spSrtDbLbl")) q("#spSrtDbLbl").textContent = `${this.srt.dbHl} dB HL`;
      if (q("#spSrtDbRange")) q("#spSrtDbRange").value = String(this.srt.dbHl);
      if (q("#spSrtWordTxt")) q("#spSrtWordTxt").textContent = curSrtWord;
      if (q("#spSrtWordMeta")) q("#spSrtWordMeta").textContent = `Kelime ${(this.srt.idx % Math.max(1, srtWords.length)) + 1} / ${srtWords.length} · 3 Heceli · tr-TR-EmelNeural`;

      const th = this._computeSrtThreshold();
      if (q("#spSrtKpiVal")) q("#spSrtKpiVal").textContent = th !== null ? `${th} dB HL` : "—";
      if (q("#spSrtKpiCnt")) q("#spSrtKpiCnt").textContent = String(this.srt.trials.length);

      const log = q("#spSrtLog");
      if (log && this.srt.trials.length) {
        log.innerHTML = this.srt.trials.slice().reverse().map((t, i) =>
          `<div>#${this.srt.trials.length - i} [${t.ear}] <strong>${t.word}</strong> @ ${t.dbHl} dB → ${t.ok ? "✓ Doğru" : "✕ Yanlış"}</div>`
        ).join("");
      }

      // WRS UI
      const wrsList = this._getActiveWrsList();
      const wrsWords = wrsList.words || [];
      const curWrsWord = wrsWords[this.wrs.idx % Math.max(1, wrsWords.length)] || "—";
      if (q("#spWrsDbLbl")) q("#spWrsDbLbl").textContent = `${this.wrs.dbHl} dB HL`;
      if (q("#spWrsDbRange")) q("#spWrsDbRange").value = String(this.wrs.dbHl);
      if (q("#spWrsKpiLvl")) q("#spWrsKpiLvl").textContent = `${this.wrs.dbHl} dB`;
      if (q("#spWrsWordTxt")) q("#spWrsWordTxt").textContent = curWrsWord;
      if (q("#spWrsWordMeta")) q("#spWrsWordMeta").textContent = `Kelime ${this.wrs.idx + 1} / ${wrsWords.length} · Tek Heceli (PB-25)`;

      const entries = Object.values(this.wrs.marks);
      const corr = entries.filter(Boolean).length;
      const pct = entries.length ? Math.round((corr / entries.length) * 100) : 0;
      if (q("#spWrsKpiPct")) q("#spWrsKpiPct").textContent = `%${pct}`;
      if (q("#spWrsKpiCnt")) q("#spWrsKpiCnt").textContent = `${corr} / ${entries.length}`;

      const grid = q("#spWrsGrid");
      if (grid) {
        grid.innerHTML = "";
        wrsWords.forEach((w, idx) => {
          const b = document.createElement("button");
          b.type = "button";
          const mk = this.wrs.marks[idx];
          b.className = "sud-sp-wrs-chip" + (idx === this.wrs.idx ? " active" : "") + (mk === true ? " ok" : mk === false ? " bad" : "");
          b.textContent = `${idx + 1}. ${w}`;
          b.addEventListener("click", () => {
            this.wrs.idx = idx;
            this._refreshUI();
            this.speakCached(w, { dbHl: this.wrs.dbHl, ear: this.wrs.ear, stageId: "speech_wrs" });
          });
          grid.appendChild(b);
        });
      }

      // MCL/UCL UI
      if (q("#spMclRLbl")) q("#spMclRLbl").textContent = `${this.mcl.rMcl} dB HL`;
      if (q("#spUclRLbl")) q("#spUclRLbl").textContent = `${this.mcl.rUcl} dB HL`;
      if (q("#spMclLLbl")) q("#spMclLLbl").textContent = `${this.mcl.lMcl} dB HL`;
      if (q("#spUclLLbl")) q("#spUclLLbl").textContent = `${this.mcl.lUcl} dB HL`;
      if (q("#spMclStatus")) {
        const drR = Math.max(0, this.mcl.rUcl - this.mcl.rMcl);
        const drL = Math.max(0, this.mcl.lUcl - this.mcl.lMcl);
        q("#spMclStatus").textContent = `Dinamik Aralık (UCL − MCL): Sağ ${drR} dB · Sol ${drL} dB`;
      }
      if (q("#spSummaryPill")) {
        const srtLbl = th !== null ? `${th} dB` : "—";
        q("#spSummaryPill").textContent = `SRT: ${srtLbl} · WRS: %${pct} · MCL/UCL: ${this.mcl.rMcl}/${this.mcl.rUcl} dB`;
      }

      const maskBanner = q("#spMaskGuardBanner");
      if (maskBanner) {
        const activeEar = this.activeSection === "wrs" ? this.wrs.ear : (this.activeSection === "srt" ? this.srt.ear : "B");
        const activeDb = this.activeSection === "wrs" ? this.wrs.dbHl : this.srt.dbHl;
        const sm = this.evaluateSpeechMasking(activeEar, activeDb);
        if (sm.required) {
          maskBanner.style.display = "block";
          maskBanner.innerHTML = `<strong>⚠ Maske Gerekli (Hood Plateau · Konuşma):</strong> ${sm.reason} · Karşı (${sm.nte}) Kulak Konuşma Gürültüsü (SSN) Başlangıç: <strong>${sm.startMaskDb} dB EM</strong> · Maks: <strong>${sm.maxMaskDb} dB EM</strong>.`;
          this._playMaskChime(`Konuşma testinde karşı kulakta ${sm.startMaskDb} desibel maske gerekli.`);
        } else {
          maskBanner.style.display = "none";
          maskBanner.textContent = "";
        }
      }
    }
  }

  global.SudSpeechAudioPro = new SudSpeechAudioPro();
})(window);
