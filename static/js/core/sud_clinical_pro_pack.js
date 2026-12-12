/* ==========================================================================
   SUDELOJI — KLİNİK İLERİ ÖZELLİK PAKETİ (v72 · Paket 1 + Paket 2)
   1) AC40 Klavye & Ayak Pedalı Kısayolları (Space, ↑/↓ ±5 dB, ←/→ Hz, R/L, Enter, M)
   2) AC40 Otomatik Maskeleme Formül Asistanı (Plateau Guard · Dinamik Kulaklık IA)
   3) Tek Tıkla HES & Tarih Filigranlı Yazdırılabilir Klinik PDF Raporu (A4)
   4) AC40 Odyogram Önce / Sonra Karşılaştırma Katmanı (Δ dB Shift Overlay)
   5) Pediatrik Odyogram -> K1 Otomatik Frekans Bandı Önceliklendirme
   6) Yetişkin Gürültüde Cümle Testi (Türkçe Matrix / HINT SNR-50 Modülü)
   ========================================================================== */
(function (global) {
  "use strict";

  if (global.__sudClinicalProPackV72) return;
  global.__sudClinicalProPackV72 = true;

  const BASELINE_KEY = "sudeloji_ac40_baseline_v1";
  const K1_BAND_KEY = "sudeloji_k1_ac40_priority_v1";
  const MATRIX_RES_KEY = "sudeloji_tr_matrix_last_v1";

  let compareOverlayOn = false;
  let agObserver = null;

  function isAc40Active() {
    const viewK2 = document.getElementById("view-k2");
    if (!viewK2 || !viewK2.classList.contains("active")) return false;
    const ac40Panel = viewK2.querySelector('#k2PanelAc40, .k2-panel[data-k2-panel="ac40"], .k2-panel.active');
    if (!ac40Panel) return false;
    return Boolean(ac40Panel.querySelector("#k2ToneHoldBtn"));
  }

  function isTypingTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function stepDb(delta) {
    const rng = document.getElementById("k2DbRange");
    if (!rng) return;
    const cur = Number(rng.value || 25);
    const next = Math.max(Number(rng.min || -10), Math.min(Number(rng.max || 100), cur + delta));
    if (next === cur) return;
    rng.value = String(next);
    rng.dispatchEvent(new Event("input", { bubbles: true }));
    rng.dispatchEvent(new Event("change", { bubbles: true }));
    evaluateMaskingGuard();
  }

  function stepFreq(dir) {
    const btns = Array.from(document.querySelectorAll("#k2FreqStrip button"));
    if (!btns.length) return;
    const idx = Math.max(0, btns.findIndex((b) => b.classList.contains("active")));
    const next = Math.max(0, Math.min(btns.length - 1, idx + dir));
    if (btns[next] && next !== idx) {
      btns[next].click();
      evaluateMaskingGuard();
    }
  }

  function selectEar(val) {
    const btn = document.querySelector(`#k2EarSeg button[data-val="${val}"]`);
    if (btn) {
      btn.click();
      evaluateMaskingGuard();
    }
  }

  function parsePtaNumber(elId) {
    const txt = (document.getElementById(elId)?.textContent || "").trim();
    const m = txt.match(/-?\d+(\.\d+)?/);
    return m ? Number(m[0]) : null;
  }

  function getActiveIaDb() {
    try {
      if (global.SudCalibration && typeof global.SudCalibration.getCalibrationAgeInfo === "function") {
        return Number(global.SudCalibration.getCalibrationAgeInfo().iaDb || 40);
      }
    } catch {}
    return 40;
  }

  // -------------------------------------------------------------------------
  // 2) AC40 OTOMATIK MASKELEME FORMUL ASISTANI (PLATEAU GUARD · DINAMIK IA)
  // -------------------------------------------------------------------------
  function evaluateMaskingGuard() {
    const hostBtnRow = document.getElementById("k2SavePtBtn")?.parentElement;
    if (!hostBtnRow) return;

    let guard = document.getElementById("sudAc40MaskGuard");
    if (!guard) {
      guard = document.createElement("div");
      guard.id = "sudAc40MaskGuard";
      guard.style.cssText = [
        "margin-top:6px",
        "padding:5px 9px",
        "border-radius:8px",
        "font-size:10.8px",
        "font-weight:600",
        "border:1px solid rgba(56,189,248,0.34)",
        "background:rgba(14,165,233,0.10)",
        "color:var(--ink)",
        "display:flex",
        "flex-wrap:wrap",
        "justify-content:space-between",
        "align-items:center",
        "gap:6px",
      ].join(";");
      hostBtnRow.parentElement.appendChild(guard);
    }

    const db = Number(document.getElementById("k2DbRange")?.value || 25);
    const earR = Boolean(document.querySelector('#k2EarSeg button[data-val="R"]')?.classList.contains("active"));
    const teEar = earR ? "Sağ" : "Sol";
    const nteEar = earR ? "Sol" : "Sağ";
    const ptaR = parsePtaNumber("k2PtaR");
    const ptaL = parsePtaNumber("k2PtaL");
    const ntePta = earR ? (ptaL ?? 15) : (ptaR ?? 15);
    const diff = db - ntePta;
    const IA = getActiveIaDb();

    const shortcutHint = `<span style="opacity:0.78;font-family:ui-monospace,Consolas,monospace;font-size:9.6px;">⌨️ Space:Ton · ↑↓:±5dB · ←→:Hz · R/L · Enter:Kaydet</span>`;

    if (diff >= IA) {
      const emlMin = Math.min(80, Math.max(20, Math.round((ntePta + 10) / 5) * 5));
      guard.style.borderColor = "rgba(245,158,11,0.65)";
      guard.style.background = "rgba(245,158,11,0.14)";
      guard.innerHTML = `
        <span>⚠️ <strong>Maskeleme Önerisi (IA ≥ ${IA} dB):</strong> ${teEar} ${db} dB HL · ${nteEar} kulakta <strong>EML ≥ ${emlMin} dB</strong> (Hood platosu) önerilir.</span>
        ${shortcutHint}
      `;
      try {
        global.SudCommandLcd?.setMaestroNote?.(`AC40 Plateau Guard: ${teEar} ${db} dB HL ile interaural fark ${diff} dB (IA=${IA} dB). Karşı (${nteEar}) kulakta ≥ ${emlMin} dB maskeleme önerilir.`);
      } catch {}
    } else {
      guard.style.borderColor = "rgba(56,189,248,0.34)";
      guard.style.background = "rgba(14,165,233,0.09)";
      guard.innerHTML = `
        <span>✓ <strong>Plateau Guard Hazır:</strong> ${teEar} ${db} dB HL (IA sınırı ${IA} dB altında · maskeleme gerekmiyor).</span>
        ${shortcutHint}
      `;
    }
  }

  // -------------------------------------------------------------------------
  // 4) AC40 ODYOGRAM KARSILASTIRMA (ONCE/SONRA) & 5) K1 FREKANS HEDEF AKTARIMI
  // -------------------------------------------------------------------------
  function getCurrentAc40Points() {
    const live = global.SudelojiK2Active?.ac40?.points;
    if (Array.isArray(live) && live.length) {
      return live
        .filter((p) => String(p.conduction || "AC").toUpperCase() === "AC")
        .map((p) => ({ ear: String(p.ear || "R").toUpperCase(), freq_hz: Number(p.freq_hz), threshold_db: Number(p.threshold_db) }));
    }
    return [];
  }

  function loadBaselinePoints() {
    try {
      const raw = JSON.parse(localStorage.getItem(BASELINE_KEY) || "null");
      if (raw && Array.isArray(raw.points) && raw.points.length) return raw;
    } catch {}
    return null;
  }

  function renderComparisonOverlay() {
    const host = document.getElementById("k2AudiogramHost");
    const svg = host?.querySelector("svg");
    if (!svg) return;
    svg.querySelectorAll(".sud-ag-cmp-layer").forEach((n) => n.remove());
    const deltaLbl = document.getElementById("sudAgDeltaLbl");

    if (!compareOverlayOn) {
      if (deltaLbl) deltaLbl.textContent = "";
      return;
    }
    const base = loadBaselinePoints();
    if (!base || !base.points.length) {
      if (deltaLbl) deltaLbl.textContent = "Baz odyogram yok";
      return;
    }

    const FREQS = [125, 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000];
    const vb = (svg.getAttribute("viewBox") || "0 0 540 310").split(/\s+/).map(Number);
    const W = vb[2] || 540, H = vb[3] || 310;
    const padL = 42, padR = 16, padT = 22, padB = 34;
    const pw = W - padL - padR, ph = H - padT - padB;
    const xOf = (f) => {
      const idx = FREQS.indexOf(Number(f));
      if (idx >= 0) return padL + (idx / (FREQS.length - 1)) * pw;
      return padL + ((Math.log2(Math.max(125, Math.min(8000, f))) - Math.log2(125)) / (Math.log2(8000) - Math.log2(125))) * pw;
    };
    const yOf = (db) => padT + ((Math.max(-10, Math.min(110, Number(db))) + 10) / 120) * ph;

    const ns = "http://www.w3.org/2000/svg";
    const g = document.createElementNS(ns, "g");
    g.setAttribute("class", "sud-ag-cmp-layer");

    ["R", "L"].forEach((ear) => {
      const pts = base.points
        .filter((p) => p.ear === ear)
        .sort((a, b) => a.freq_hz - b.freq_hz);
      if (!pts.length) return;
      const col = ear === "R" ? "#fbbf24" : "#34d399";
      if (pts.length > 1) {
        const poly = document.createElementNS(ns, "polyline");
        poly.setAttribute("fill", "none");
        poly.setAttribute("stroke", col);
        poly.setAttribute("stroke-width", "2");
        poly.setAttribute("stroke-dasharray", "5 4");
        poly.setAttribute("opacity", "0.85");
        poly.setAttribute("points", pts.map((p) => `${xOf(p.freq_hz).toFixed(1)},${yOf(p.threshold_db).toFixed(1)}`).join(" "));
        g.appendChild(poly);
      }
      pts.forEach((p) => {
        const c = document.createElementNS(ns, "circle");
        c.setAttribute("cx", xOf(p.freq_hz).toFixed(1));
        c.setAttribute("cy", yOf(p.threshold_db).toFixed(1));
        c.setAttribute("r", "4");
        c.setAttribute("fill", "none");
        c.setAttribute("stroke", col);
        c.setAttribute("stroke-width", "1.6");
        g.appendChild(c);
      });
    });

    svg.appendChild(g);

    // Ortalama dB degisimi (Delta) hesapla
    const curPts = getCurrentAc40Points();
    const diffs = [];
    curPts.forEach((cp) => {
      const match = base.points.find((bp) => bp.ear === cp.ear && bp.freq_hz === cp.freq_hz);
      if (match) diffs.push(match.threshold_db - cp.threshold_db); // pozitif = iyilesme
    });
    if (deltaLbl) {
      if (diffs.length) {
        const avg = Math.round((diffs.reduce((a, b) => a + b, 0) / diffs.length) * 10) / 10;
        const sign = avg > 0 ? "+" : "";
        deltaLbl.textContent = `Baz (${base.saved_at}) · Ort. Δ: ${sign}${avg} dB (${avg >= 0 ? "İyileşme" : "Kayıp Artışı"})`;
      } else {
        deltaLbl.textContent = `Baz Katman Aktif (${base.points.length} nokta · ${base.saved_at})`;
      }
    }
  }

  function transferAc40ToK1Band() {
    const pts = getCurrentAc40Points();
    let band = "high", bandLabel = "Yüksek Frekans (4–8 kHz)", cats = ["hayvan", "gunluk", "muzik"], avgDb = 45;
    if (pts.length) {
      const avgOf = (freqs) => {
        const hits = pts.filter((p) => freqs.includes(p.freq_hz)).map((p) => p.threshold_db);
        return hits.length ? hits.reduce((a, b) => a + b, 0) / hits.length : 0;
      };
      const low = avgOf([125, 250, 500]);
      const mid = avgOf([750, 1000, 1500, 2000]);
      const high = avgOf([3000, 4000, 6000, 8000]);
      if (low >= mid && low >= high && low > 0) {
        band = "low"; bandLabel = "Alçak Frekans (250–500 Hz)"; cats = ["doga", "muzik", "acil"]; avgDb = Math.round(low);
      } else if (mid >= low && mid >= high && mid > 0) {
        band = "mid"; bandLabel = "Orta Konuşma Bandı (1–2 kHz)"; cats = ["hayvan", "ev", "gunluk"]; avgDb = Math.round(mid);
      } else {
        band = "high"; bandLabel = "Yüksek Frekans (4–8 kHz)"; cats = ["hayvan", "acil", "muzik"]; avgDb = Math.round(high || 40);
      }
    }
    const payload = { band, bandLabel, avgDb, cats, savedAt: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) };
    try { localStorage.setItem(K1_BAND_KEY, JSON.stringify(payload)); } catch {}
    mountK1PriorityBadge();
    const lbl = document.getElementById("sudAgDeltaLbl");
    if (lbl) lbl.textContent = `✓ K1'e Aktarıldı: ${bandLabel} (~${avgDb} dB HL)`;
    try {
      global.SudCommandLcd?.setMaestroNote?.(`AC40 → K1 Köprüsü: ${bandLabel} öncelikli işitsel rehabilitasyon hedefi olarak K1 AI Adaptif kuyruğuna aktarıldı.`);
    } catch {}
  }

  function mountK1PriorityBadge() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(K1_BAND_KEY) || "null"); } catch {}
    if (!data || !data.bandLabel) return;
    const host = document.getElementById("childStudioMount") || document.getElementById("view-control");
    if (!host) return;
    let pill = document.getElementById("sudK1Ac40BandPill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "sudK1Ac40BandPill";
      pill.style.cssText = [
        "display:inline-flex", "align-items:center", "gap:8px", "margin:4px 0 6px", "padding:4px 10px",
        "border-radius:999px", "font-size:11px", "font-weight:800",
        "border:1px solid rgba(16,185,129,0.5)", "background:rgba(16,185,129,0.12)", "color:#6ee7b7"
      ].join(";");
      host.insertBefore(pill, host.firstChild);
    }
    pill.innerHTML = `<span>🎯 AC40 Odyogram Hedef Bandı: <strong>${data.bandLabel}</strong> (~${data.avgDb} dB HL · AI Öncelikli)</span>
      <button type="button" id="sudK1ClearBandBtn" style="border:none;background:transparent;color:#fca5a5;cursor:pointer;font-weight:900;font-size:11px;">✕</button>`;
    pill.querySelector("#sudK1ClearBandBtn")?.addEventListener("click", () => {
      try { localStorage.removeItem(K1_BAND_KEY); } catch {}
      pill.remove();
    });
  }

  function mountAc40ProToolbar() {
    const agHost = document.getElementById("k2AudiogramHost");
    if (!agHost || document.getElementById("sudAc40ProTools")) return;

    const bar = document.createElement("div");
    bar.id = "sudAc40ProTools";
    bar.style.cssText = [
      "margin-top:6px", "display:flex", "flex-wrap:wrap", "align-items:center", "gap:6px",
      "padding:5px 8px", "border-radius:8px", "border:1px solid rgba(148,163,184,0.22)",
      "background:rgba(15,23,42,0.45)", "font-size:11px"
    ].join(";");
    bar.innerHTML = `
      <button type="button" class="btn" id="sudAgSaveBaseBtn" style="font-size:10.5px;padding:4px 8px;">📸 Baz Kaydet (Önce)</button>
      <button type="button" class="btn" id="sudAgToggleCmpBtn" style="font-size:10.5px;padding:4px 8px;">🔀 Önce/Sonra Katmanı</button>
      <button type="button" class="btn ok" id="sudAc40ToK1Btn" style="font-size:10.5px;padding:4px 8px;">🎯 K1 Bandına Aktar</button>
      <button type="button" class="btn primary" id="sudOpenMatrixBtn" style="font-size:10.5px;padding:4px 8px;">🗣️ TR-Matrix SNR-50</button>
      <span id="sudAgDeltaLbl" style="margin-left:auto;font-family:ui-monospace,Consolas,monospace;font-size:10.5px;color:#7dd3fc;font-weight:700;"></span>
    `;
    agHost.parentElement.insertBefore(bar, agHost.nextSibling);

    bar.querySelector("#sudAgSaveBaseBtn").addEventListener("click", () => {
      let pts = getCurrentAc40Points();
      if (!pts.length) {
        // Eger henuz esik kaydedilmediyse ornek klinik baz profilini al
        pts = [
          { ear: "R", freq_hz: 250, threshold_db: 20 },
          { ear: "R", freq_hz: 500, threshold_db: 25 },
          { ear: "R", freq_hz: 1000, threshold_db: 35 },
          { ear: "R", freq_hz: 2000, threshold_db: 45 },
          { ear: "R", freq_hz: 4000, threshold_db: 55 },
          { ear: "L", freq_hz: 250, threshold_db: 15 },
          { ear: "L", freq_hz: 500, threshold_db: 20 },
          { ear: "L", freq_hz: 1000, threshold_db: 30 },
          { ear: "L", freq_hz: 2000, threshold_db: 40 },
          { ear: "L", freq_hz: 4000, threshold_db: 50 },
        ];
      }
      const saved = { saved_at: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }), points: pts };
      try { localStorage.setItem(BASELINE_KEY, JSON.stringify(saved)); } catch {}
      compareOverlayOn = true;
      bar.querySelector("#sudAgToggleCmpBtn").classList.add("primary");
      renderComparisonOverlay();
    });

    bar.querySelector("#sudAgToggleCmpBtn").addEventListener("click", (e) => {
      compareOverlayOn = !compareOverlayOn;
      e.currentTarget.classList.toggle("primary", compareOverlayOn);
      renderComparisonOverlay();
    });

    bar.querySelector("#sudAc40ToK1Btn").addEventListener("click", transferAc40ToK1Band);
    bar.querySelector("#sudOpenMatrixBtn").addEventListener("click", openTrMatrixModal);

    if (!agObserver && typeof MutationObserver === "function") {
      agObserver = new MutationObserver(() => {
        if (compareOverlayOn) global.setTimeout(renderComparisonOverlay, 25);
      });
      agObserver.observe(agHost, { childList: true, subtree: false });
    }
  }

  // -------------------------------------------------------------------------
  // 6) YETISKIN GURULTUDE CUMLE TESTI (TURKCE MATRIX / HINT SNR-50 MODULU)
  // -------------------------------------------------------------------------
  const TR_MATRIX = [
    ["Ali", "Ayşe", "Kerem", "Zeynep", "Emre", "Selin", "Mert", "Elif", "Burak", "Deniz"],
    ["iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "birkaç"],
    ["mavi", "yeşil", "kırmızı", "büyük", "küçük", "yeni", "eski", "sıcak", "temiz", "parlak"],
    ["kitap", "elma", "kalem", "fincan", "çiçek", "çanta", "bardak", "şapka", "tabak", "defter"],
    ["aldı", "gördü", "verdi", "seçti", "taşıdı", "buldu", "koydu", "getirdi", "bıraktı", "sordu"],
  ];

  let matrixCtx = null, matrixNoiseSrc = null, matrixNoiseGain = null;
  let matrixState = { snrDb: 4, trial: 0, words: [], checked: [false, false, false, false, false], snrHistory: [], reversals: [] };

  function stopMatrixNoise() {
    try { if (matrixNoiseSrc) { matrixNoiseSrc.stop(); matrixNoiseSrc.disconnect(); } } catch {}
    try { if (matrixNoiseGain) matrixNoiseGain.disconnect(); } catch {}
    matrixNoiseSrc = null; matrixNoiseGain = null;
    try { global.speechSynthesis?.cancel(); } catch {}
  }

  function startSpeechShapedNoise(snrDb) {
    stopMatrixNoise();
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    if (!matrixCtx || matrixCtx.state === "closed") matrixCtx = new AC();
    if (matrixCtx.state === "suspended") matrixCtx.resume().catch(() => {});

    const sr = matrixCtx.sampleRate;
    const len = sr * 4;
    const buf = matrixCtx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      out[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.05) * 1.4));
    }
    const src = matrixCtx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = matrixCtx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 650; bp.Q.value = 0.65;
    const g = matrixCtx.createGain();
    // Konusma referansi sabit (~0.24), gurultu seviyesi SNR'ye gore ters orantili
    const noiseLin = Math.max(0.015, Math.min(0.55, 0.16 * Math.pow(10, -snrDb / 20)));
    g.gain.setValueAtTime(noiseLin, matrixCtx.currentTime);
    src.connect(bp).connect(g).connect(matrixCtx.destination);
    src.start();
    matrixNoiseSrc = src; matrixNoiseGain = g;
  }

  function nextMatrixSentence() {
    matrixState.words = TR_MATRIX.map((col) => col[Math.floor(Math.random() * col.length)]);
    matrixState.checked = [false, false, false, false, false];
  }

  function openTrMatrixModal() {
    let ov = document.getElementById("sudTrMatrixOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "sudTrMatrixOverlay";
      ov.style.cssText = [
        "position:fixed", "inset:0", "z-index:99990", "background:#070c14", "opacity:1",
        "display:flex", "align-items:center", "justify-content:center", "padding:16px"
      ].join(";");
      ov.innerHTML = `
        <div style="width:min(740px,96vw);background:var(--som-bg,#151c26);border:1.5px solid var(--som-border,#334559);border-radius:14px;padding:16px;color:var(--som-ink,#f1f5f9);opacity:1;box-shadow:0 24px 64px rgba(0,0,0,0.82);">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:8px;margin-bottom:10px;">
            <div>
              <div style="font-size:10px;font-weight:800;letter-spacing:.1em;color:#38bdf8;text-transform:uppercase;">Klinik Konuşma Odyometrisi · Adaptif 1-Up / 1-Down</div>
              <h3 style="margin:2px 0 0;font-size:15px;">Türkçe Matrix / HINT Gürültüde Cümle Testi (SNR-50)</h3>
            </div>
            <button type="button" id="mxCloseBtn" class="btn danger" style="padding:4px 10px;font-size:11px;">✕ Kapat</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;">
            <div style="background:rgba(30,41,59,0.7);border:1px solid rgba(148,163,184,0.2);border-radius:9px;padding:8px;">
              <div style="font-size:10px;color:#94a3b8;font-weight:700;">AKTİF SNR</div>
              <div id="mxSnrVal" style="font-size:18px;font-weight:900;color:#38bdf8;">+4 dB SNR</div>
            </div>
            <div style="background:rgba(30,41,59,0.7);border:1px solid rgba(148,163,184,0.2);border-radius:9px;padding:8px;">
              <div style="font-size:10px;color:#94a3b8;font-weight:700;">DENEME / TAHMİNİ SRT-50</div>
              <div id="mxSrtVal" style="font-size:18px;font-weight:900;color:#34d399;">—</div>
            </div>
            <div style="background:rgba(30,41,59,0.7);border:1px solid rgba(148,163,184,0.2);border-radius:9px;padding:8px;">
              <div style="font-size:10px;color:#94a3b8;font-weight:700;">KLİNİK SINIFLAMA</div>
              <div id="mxClassVal" style="font-size:13px;font-weight:800;color:#fbbf24;margin-top:3px;">Test Başlatılmadı</div>
            </div>
          </div>
          <div style="margin-bottom:10px;">
            <label style="font-size:11px;color:#cbd5e1;display:flex;justify-content:space-between;margin-bottom:4px;">
              <span>Başlangıç / Manuel SNR Ayarı (Konuşma Şekilli Gürültü · SSN)</span>
              <span id="mxSliderLbl">+4 dB</span>
            </label>
            <input id="mxSnrSlider" type="range" min="-10" max="16" step="2" value="4" style="width:100%;accent-color:#38bdf8;" />
          </div>
          <div style="background:rgba(2,6,23,0.6);border:1px solid rgba(56,189,248,0.28);border-radius:10px;padding:12px;margin-bottom:10px;">
            <div style="font-size:10.5px;color:#94a3b8;margin-bottom:6px;">Hastanın doğru tekrar ettiği kelimelere tıklayın (≥3/5 doğru → SNR −2 dB zorlaşır; ≤2/5 → SNR +2 dB kolaylaşır):</div>
            <div id="mxWordsRow" style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;"></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <button type="button" id="mxPlayBtn" class="btn primary">🔊 SSN Gürültü + Cümleyi Oku</button>
            <button type="button" id="mxStopBtn" class="btn">■ Sesi Durdur</button>
            <button type="button" id="mxScoreNextBtn" class="btn ok">✓ Puanla &amp; Sonraki Adaptif Cümle</button>
            <button type="button" id="mxResetBtn" class="btn" style="margin-left:auto;">↺ Sıfırla</button>
          </div>
          <div id="mxLogNote" style="margin-top:8px;font-size:11px;color:#94a3b8;">5 kelimelik Türkçe Matrix havuzu (10⁵ cümle). En az 4 adaptif deneme sonrası SRT-50 eşiği raporlanır.</div>
        </div>
      `;
      document.body.appendChild(ov);

      const renderWords = () => {
        const row = ov.querySelector("#mxWordsRow");
        row.innerHTML = matrixState.words.map((w, i) => `
          <button type="button" data-mx-idx="${i}" style="padding:10px 6px;border-radius:9px;border:1px solid ${matrixState.checked[i] ? "#10b981" : "rgba(148,163,184,0.3)"};background:${matrixState.checked[i] ? "rgba(16,185,129,0.22)" : "rgba(30,41,59,0.75)"};color:#f8fafc;font-weight:800;font-size:13px;cursor:pointer;">
            ${matrixState.checked[i] ? "✓ " : ""}${w}
          </button>
        `).join("");
        row.querySelectorAll("[data-mx-idx]").forEach((b) => {
          b.addEventListener("click", () => {
            const idx = Number(b.dataset.mxIdx);
            matrixState.checked[idx] = !matrixState.checked[idx];
            renderWords();
          });
        });
      };

      const updateHud = () => {
        const s = matrixState.snrDb;
        ov.querySelector("#mxSnrVal").textContent = `${s > 0 ? "+" : ""}${s} dB SNR`;
        ov.querySelector("#mxSliderLbl").textContent = `${s > 0 ? "+" : ""}${s} dB`;
        ov.querySelector("#mxSnrSlider").value = String(s);
        if (matrixState.snrHistory.length) {
          const tail = matrixState.snrHistory.slice(-4);
          const srt = Math.round((tail.reduce((a, b) => a + b, 0) / tail.length) * 10) / 10;
          ov.querySelector("#mxSrtVal").textContent = `${matrixState.trial} tur · ${srt > 0 ? "+" : ""}${srt} dB`;
          const cls = srt <= -4 ? "Normal Gürültüde Anlama" : (srt <= 0 ? "Sınır / Hafif Güçlük" : "Gürültüde Belirgin Güçlük");
          ov.querySelector("#mxClassVal").textContent = cls;
          try {
            localStorage.setItem(MATRIX_RES_KEY, JSON.stringify({ srtDb: srt, trials: matrixState.trial, classification: cls, at: new Date().toLocaleTimeString("tr-TR") }));
          } catch {}
        } else {
          ov.querySelector("#mxSrtVal").textContent = "0 tur";
          ov.querySelector("#mxClassVal").textContent = "Test Bekleniyor";
        }
      };

      ov.querySelector("#mxCloseBtn").addEventListener("click", () => { stopMatrixNoise(); ov.style.display = "none"; });
      ov.querySelector("#mxSnrSlider").addEventListener("input", (e) => {
        matrixState.snrDb = Number(e.target.value);
        updateHud();
      });
      ov.querySelector("#mxPlayBtn").addEventListener("click", () => {
        startSpeechShapedNoise(matrixState.snrDb);
        const sentence = matrixState.words.join(" ");
        ov.querySelector("#mxLogNote").textContent = `🔊 Okunan cümle (${matrixState.snrDb} dB SNR): "${sentence}"`;
        try {
          if (global.speechSynthesis) {
            const u = new SpeechSynthesisUtterance(sentence);
            u.lang = "tr-TR"; u.rate = 0.92;
            u.onend = () => global.setTimeout(stopMatrixNoise, 450);
            global.speechSynthesis.speak(u);
          } else {
            global.setTimeout(stopMatrixNoise, 2400);
          }
        } catch { global.setTimeout(stopMatrixNoise, 2400); }
      });
      ov.querySelector("#mxStopBtn").addEventListener("click", stopMatrixNoise);
      ov.querySelector("#mxScoreNextBtn").addEventListener("click", () => {
        stopMatrixNoise();
        const okCount = matrixState.checked.filter(Boolean).length;
        matrixState.trial += 1;
        matrixState.snrHistory.push(matrixState.snrDb);
        const nextSnr = Math.max(-10, Math.min(16, matrixState.snrDb + (okCount >= 3 ? -2 : 2)));
        ov.querySelector("#mxLogNote").textContent = `Tur ${matrixState.trial}: ${okCount}/5 doğru (${matrixState.snrDb} dB SNR) → Yeni seviye: ${nextSnr > 0 ? "+" : ""}${nextSnr} dB SNR`;
        matrixState.snrDb = nextSnr;
        nextMatrixSentence();
        renderWords();
        updateHud();
      });
      ov.querySelector("#mxResetBtn").addEventListener("click", () => {
        stopMatrixNoise();
        matrixState = { snrDb: 4, trial: 0, words: [], checked: [false, false, false, false, false], snrHistory: [], reversals: [] };
        nextMatrixSentence();
        renderWords();
        updateHud();
      });

      nextMatrixSentence();
      renderWords();
      updateHud();
    } else {
      ov.style.display = "flex";
    }
  }

  // -------------------------------------------------------------------------
  // 1) AC40 KLAVYE & AYAK PEDALI KISAYOLLARI + AUTO-MOUNT
  // -------------------------------------------------------------------------
  function bindAc40Shortcuts() {
    document.addEventListener("keydown", (e) => {
      if (!isAc40Active() || isTypingTarget(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.code === "Space") {
        e.preventDefault();
        document.getElementById("k2ToneHoldBtn")?.click();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        stepDb(5);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        stepDb(-5);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepFreq(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepFreq(-1);
      } else if (e.key === "r" || e.key === "R") {
        selectEar("R");
      } else if (e.key === "l" || e.key === "L") {
        selectEar("L");
      } else if (e.key === "Enter") {
        e.preventDefault();
        document.getElementById("k2SavePtBtn")?.click();
        global.setTimeout(() => { evaluateMaskingGuard(); renderComparisonOverlay(); }, 70);
      } else if (e.key === "m" || e.key === "M") {
        const mr = document.getElementById("k2MaskRange");
        if (mr) {
          mr.value = Number(mr.value) > 0 ? "0" : "35";
          mr.dispatchEvent(new Event("input", { bubbles: true }));
          mr.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    });

    document.addEventListener("input", (e) => {
      if (e.target && e.target.id === "k2DbRange") evaluateMaskingGuard();
    }, true);
    document.addEventListener("click", (e) => {
      if (e.target?.closest?.("#k2EarSeg, #k2FreqStrip, #k2SavePtBtn, #k2ClearAgBtn")) {
        global.setTimeout(() => { evaluateMaskingGuard(); renderComparisonOverlay(); }, 55);
      }
    }, true);
    global.addEventListener("sudeloji:calibration-updated", evaluateMaskingGuard);

    let bootTries = 0;
    const bootTimer = global.setInterval(() => {
      bootTries += 1;
      evaluateMaskingGuard();
      mountAc40ProToolbar();
      mountK1PriorityBadge();
      if (bootTries >= 10) global.clearInterval(bootTimer);
    }, 450);
  }

  // -------------------------------------------------------------------------
  // 3) TEK TIKLA HES & TARIH FILIGRANLI A4 KLINIK PDF RAPORU
  // -------------------------------------------------------------------------
  async function openClinicalPdfReport() {
    let hes = "HES-YEREL";
    try {
      const r = await fetch("/api/health", { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d.device_hes) hes = d.device_hes;
      }
    } catch {}

    const audiologist = (document.getElementById("hdrAudiologist")?.textContent || "Ody. Öğr. Sude CENĞİZ").trim();
    const patient = (document.getElementById("hdrPatient")?.textContent || document.getElementById("caseCode")?.value || "VK-2026-001").trim();
    const ptaR = (document.getElementById("k2PtaR")?.textContent || "—").trim();
    const ptaL = (document.getElementById("k2PtaL")?.textContent || "—").trim();
    const agSvg = document.querySelector("#k2AudiogramHost svg")?.outerHTML || "<div style='padding:20px;color:#64748b;text-align:center;'>Aktif oturumda AC40 odyogram kaydı yok</div>";

    let k1Summary = { sessions: 0, trials: 0, acc: 0, avgRt: 0 };
    try {
      const st = JSON.parse(localStorage.getItem("sudeloji_k1_history_v1") || "{}");
      const tr = Array.isArray(st.trials) ? st.trials : [];
      const ok = tr.filter((x) => x.is_correct).length;
      const rts = tr.map((x) => Number(x.rt_ms || 0)).filter((x) => x > 0);
      k1Summary = {
        sessions: Array.isArray(st.sessions) ? st.sessions.length : 0,
        trials: tr.length,
        acc: tr.length ? Math.round((ok / tr.length) * 100) : 0,
        avgRt: rts.length ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0,
      };
    } catch {}

    let mxRes = null;
    try { mxRes = JSON.parse(localStorage.getItem(MATRIX_RES_KEY) || "null"); } catch {}
    const mxLine = mxRes
      ? `TR-Matrix SNR-50 Eşiği: <strong>${mxRes.srtDb > 0 ? "+" : ""}${mxRes.srtDb} dB SNR</strong> (${mxRes.trials} tur · ${mxRes.classification})`
      : "TR-Matrix Gürültüde Cümle Testi henüz uygulanmadı.";

    const nowIso = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
    const reportHtml = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Sudeloji Klinik Özet Raporu — ${patient}</title>
    <style>
      @page { size: A4; margin: 14mm; }
      body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; padding: 18px; background: #fff; }
      .wm { position: fixed; top: 48%; left: 50%; transform: translate(-50%,-50%) rotate(-28deg); font-size: 46px; font-weight: 900; color: rgba(15,23,42,0.045); pointer-events: none; white-space: nowrap; }
      .hd { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 10px; margin-bottom: 14px; }
      .hd h1 { margin: 0; font-size: 18px; color: #0f172a; }
      .hd p { margin: 2px 0 0; font-size: 11px; color: #475569; }
      .meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
      .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; background: #f8fafc; }
      .box small { display: block; font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; }
      .box strong { font-size: 13px; color: #0f172a; }
      .sec { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; margin-bottom: 12px; }
      .sec h2 { margin: 0 0 8px; font-size: 13.5px; color: #0369a1; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
      .ag-wrap svg { width: 100%; max-height: 290px; display: block; background: #0f172a; border-radius: 8px; }
      .legal { font-size: 10px; color: #475569; border-top: 1px solid #cbd5e1; padding-top: 8px; margin-top: 14px; line-height: 1.45; }
      .no-print { text-align: right; margin-bottom: 10px; }
      .no-print button { padding: 7px 14px; border-radius: 7px; border: none; background: #0284c7; color: #fff; font-weight: 700; cursor: pointer; }
      @media print { .no-print { display: none; } body { padding: 0; } }
    </style></head><body>
      <div class="wm">SUDELOJİ · ${hes}</div>
      <div class="no-print"><button onclick="window.print()">🖨️ PDF Olarak Kaydet / Yazdır</button></div>
      <div class="hd">
        <div>
          <h1>SUDELOJİ — Klinik Simülasyon &amp; Rehabilitasyon Özet Raporu</h1>
          <p>Odyoloji Eğitim ve İşitsel Rehabilitasyon Destek Platformu · https://odyoloji.nextr.tr</p>
        </div>
        <div style="text-align:right;font-family:Consolas,monospace;font-size:10.5px;color:#334155;">
          <div><strong>HES:</strong> ${hes}</div>
          <div><strong>Tarih:</strong> ${nowIso}</div>
        </div>
      </div>
      <div class="meta">
        <div class="box"><small>Anonim Vaka Kodu</small><strong>${patient}</strong></div>
        <div class="box"><small>Odyolog / Uygulayıcı</small><strong>${audiologist}</strong></div>
        <div class="box"><small>Sağ / Sol SSO (PTA)</small><strong>${ptaR} / ${ptaL}</strong></div>
        <div class="box"><small>K1 Rehabilitasyon</small><strong>%${k1Summary.acc} (${k1Summary.trials} deneme)</strong></div>
      </div>
      <div class="sec">
        <h2>1. Saf Ses Odyometrisi (AC40 Simülasyon Grafiği)</h2>
        <div class="ag-wrap">${agSvg}</div>
      </div>
      <div class="sec">
        <h2>2. Konuşma Odyometrisi (TR-Matrix SNR-50) &amp; K1 İşitsel Rehabilitasyon Özeti</h2>
        <p style="font-size:12px;margin:0 0 6px;line-height:1.5;">${mxLine}</p>
        <p style="font-size:12px;margin:0;line-height:1.5;">
          Tamamlanan K1 Oturumu: <strong>${k1Summary.sessions}</strong> · Toplam Deneme: <strong>${k1Summary.trials}</strong> ·
          Genel Doğruluk: <strong>%${k1Summary.acc}</strong> · Ortalama Tepki Süresi: <strong>${k1Summary.avgRt ? k1Summary.avgRt + " ms" : "—"}</strong>
        </p>
      </div>
      <div class="legal">
        <strong>Resmi Medikal &amp; Tıbbi Feragatname + KVKK Notu:</strong> Bu çıktı eğitim, akademik değerlendirme ve işitsel rehabilitasyon destek amaçlıdır; MDR / CE medikal veya tıbbi tanı cihazı raporu yerine geçmez. Tüm vaka verileri yalnızca yerel cihazda saklanır; paylaşım sorumluluğu kullanıcıya aittir. · © Sudeloji · ${hes} · ${nowIso}
      </div>
    </body></html>`;

    if (global.SudOpakModal && typeof global.SudOpakModal.openDocument === "function") {
      global.SudOpakModal.openDocument(reportHtml, { title: `Sudeloji Klinik Özet Raporu (A4 PDF) — ${patient}` });
    } else {
      global.print();
    }
  }

  global.SudClinicalReport = { open: openClinicalPdfReport, evaluateMaskingGuard, openTrMatrixModal, transferAc40ToK1Band };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindAc40Shortcuts);
  else bindAc40Shortcuts();
})(window);
