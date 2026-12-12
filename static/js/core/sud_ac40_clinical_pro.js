(function (global) {
  "use strict";

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const FREQS = [125, 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000];
  const PTA4_FREQS = [500, 1000, 2000, 4000];
  const BC_FREQS = [250, 500, 1000, 2000, 4000];

  const MODES = [
    { id: "AC",   label: "Hava Yolu (O / X)",     symR: "O", symL: "X" },
    { id: "AC_M", label: "Maskeli Hava (△ / □)",  symR: "△", symL: "□" },
    { id: "BC",   label: "Kemik Yolu (< / >)",    symR: "<", symL: ">" },
    { id: "BC_M", label: "Maskeli Kemik ([ / ])", symR: "[", symL: "]" },
  ];

  function createEmptyStore() {
    return {
      R: { AC: {}, AC_M: {}, BC: {}, BC_M: {} },
      L: { AC: {}, AC_M: {}, BC: {}, BC_M: {} },
    };
  }

  let store = createEmptyStore();
  let activeMode = "AC";
  let activeTransducer = "tdh39";
  let nrFlag = false;
  let lastMaskAlertMs = 0;
  let maskAudioCtx = null;

  const TRANSDUCER_OPTIONS = [
    { id: "tdh39",  label: "TDH-39 (IA 40 dB)" },
    { id: "dd45",   label: "DD45 (IA 40 dB)" },
    { id: "er3a",   label: "ER-3A (IA 60 dB)" },
    { id: "hda300", label: "HDA-300 (IA 45 dB)" },
    { id: "b71",    label: "B71 Kemik (IA 0 dB)" },
  ];
  const OCCLUSION_EFFECT_DB = { 125: 15, 250: 15, 500: 15, 750: 12, 1000: 10, 1500: 0, 2000: 0, 3000: 0, 4000: 0, 6000: 0, 8000: 0 };

  function playMaskAlertFeedback(msgText) {
    const now = Date.now();
    if (now - lastMaskAlertMs < 4500) return;
    lastMaskAlertMs = now;
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) {
        if (!maskAudioCtx) maskAudioCtx = new AC();
        if (maskAudioCtx.state === "suspended") maskAudioCtx.resume().catch(() => {});
        const t = maskAudioCtx.currentTime;
        [[660, 0, 0.08], [880, 0.10, 0.09]].forEach(([f, off, dur]) => {
          const osc = maskAudioCtx.createOscillator();
          const g = maskAudioCtx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, t + off);
          g.gain.setValueAtTime(0.0001, t + off);
          g.gain.linearRampToValueAtTime(0.045, t + off + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + off + dur);
          osc.connect(g).connect(maskAudioCtx.destination);
          osc.start(t + off);
          osc.stop(t + off + dur + 0.02);
        });
      }
    } catch {}
    try {
      const speakAllowed = localStorage.getItem("sudeloji_speak_pref_v1") === "1";
      if (speakAllowed && global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
        const u = new global.SpeechSynthesisUtterance(msgText || "Maske gerekli. Hood platosu uygulayın.");
        u.lang = "tr-TR";
        u.rate = 1.02;
        global.speechSynthesis.speak(u);
      }
    } catch {}
  }

  function evaluateMaskingGuard(ear, freq, conduction = "AC", dbLevel = null, transducerOverride = null) {
    const te = String(ear || "R").toUpperCase() === "L" ? "L" : "R";
    const nte = te === "R" ? "L" : "R";
    const f = parseFreqText(freq);
    const cond = String(conduction || "AC").toUpperCase().startsWith("BC") ? "BC" : "AC";
    const trans = String(transducerOverride || (cond === "BC" ? "b71" : activeTransducer) || "tdh39");
    const iaDb = (global.SudCalibration && typeof global.SudCalibration.getTransducerIA === "function")
      ? global.SudCalibration.getTransducerIA(trans, cond)
      : (cond === "BC" ? 0 : (trans === "er3a" ? 60 : (trans === "hda300" ? 45 : 40)));

    const acTeRec = getBestAir(te, f);
    const bcTeRec = getBestBone(te, f);
    const acNteRec = getBestAir(nte, f);
    const bcNteRec = getBestBone(nte, f);

    const acTe = cond === "AC" && Number.isFinite(dbLevel) ? Number(dbLevel) : (acTeRec ? acTeRec.db : null);
    const bcTe = cond === "BC" && Number.isFinite(dbLevel) ? Number(dbLevel) : (bcTeRec ? bcTeRec.db : null);
    const refNteBc = bcNteRec ? bcNteRec.db : (acNteRec ? acNteRec.db : null);
    const abgTe = (acTe !== null && bcTe !== null) ? Math.round((acTe - bcTe) * 10) / 10 : null;

    const acMaskedDone = Boolean(store[te].AC_M[String(f)]);
    const bcMaskedDone = Boolean(store[te].BC_M[String(f)]);
    const retsplDb = (global.SudCalibration && typeof global.SudCalibration.getRetsplDb === "function")
      ? global.SudCalibration.getRetsplDb(f, trans)
      : 7.0;
    const splVal = Number.isFinite(acTe ?? bcTe) ? Math.round(((acTe ?? bcTe) + retsplDb) * 10) / 10 : null;

    let reason = "";
    let required = false;
    if (cond === "AC" && acTe !== null && refNteBc !== null && (acTe - refNteBc) >= iaDb && !acMaskedDone) {
      required = true;
      reason = `AC(${te})−${bcNteRec ? "BC" : "AC"}(${nte}) = ${Math.round(acTe - refNteBc)} dB ≥ IA (${iaDb} dB)`;
    }
    if (abgTe !== null && abgTe >= 15) {
      if (cond === "BC" && !bcMaskedDone) {
        required = true;
        reason = `ABG = ${abgTe} dB ≥ 15 dB · Kemik yolu karşı kulak maskesi gerekli`;
      } else if (!required && !acMaskedDone && acTe !== null && refNteBc !== null && (acTe - refNteBc) >= iaDb) {
        required = true;
        reason = `ABG ≥ 15 dB ve İnteraural Fark ≥ ${iaDb} dB`;
      }
    }

    const oe = cond === "BC" ? Number(OCCLUSION_EFFECT_DB[f] ?? 0) : 0;
    const baseNteAc = acNteRec ? acNteRec.db : 20;
    const startNbn = Math.max(10, Math.min(100, Math.round(baseNteAc + 10 + oe)));
    const boneOrAirTe = bcTe !== null ? bcTe : (acTe !== null ? acTe : 40);
    const maxNbn = Math.max(startNbn, Math.min(105, Math.round(boneOrAirTe + (cond === "BC" ? 40 : iaDb) - 5)));

    return {
      required,
      te,
      nte,
      freq: f,
      conduction: cond,
      transducer: trans,
      iaDb,
      abgTe,
      oe,
      startNbn,
      maxNbn,
      retsplDb,
      splVal,
      reason,
      label: required ? "Maske Gerekli (Hood Plateau)" : "Maskeleme Eşiği İçinde",
    };
  }

  function parseFreqText(raw) {
    const m = String(raw || "").toLowerCase().match(/(\d+(?:\.\d+)?)\s*(k)?/);
    if (!m) return 1000;
    const val = Math.round(Number(m[1]) * (m[2] ? 1000 : 1));
    return FREQS.includes(val) ? val : 1000;
  }

  function findAc40Elements() {
    const view = document.querySelector(".views") || document.body;
    const cards = Array.from(view.querySelectorAll(".card"));
    const leftCard = cards.find((c) => /AC40\s*Kontrol\s*Paneli/i.test(c.textContent || ""));
    const rightCard = cards.find((c) => /Canlı\s*Odyogram/i.test(c.textContent || ""));
    if (!leftCard || !rightCard) return null;

    const btns = Array.from(leftCard.querySelectorAll("button"));
    const markBtn = btns.find((b) => /Eşiği\s*İşaretle/i.test(b.textContent || ""));
    const clearBtn = btns.find((b) => /Grafiği\s*Temizle/i.test(b.textContent || ""));
    const extraBtn = btns.find((b) => /Ek\s*Modül/i.test(b.textContent || ""));
    return { view, leftCard, rightCard, markBtn, clearBtn, extraBtn };
  }

  function readCurrentAc40Params(leftCard) {
    let freq = 1000;
    let ear = "R";
    let db = 25;

    const activeFreqBtn = Array.from(leftCard.querySelectorAll("button")).find((b) => {
      if (b.closest(".sud-ac40-pro-bar")) return false;
      const isAct = b.classList.contains("active") || b.getAttribute("aria-pressed") === "true";
      return isAct && /^(125|250|500|750|1k|1\.5k|2k|3k|4k|6k|8k)$/i.test((b.textContent || "").trim());
    });
    if (activeFreqBtn) freq = parseFreqText(activeFreqBtn.textContent);

    const activeEarBtn = Array.from(leftCard.querySelectorAll("button")).find((b) => {
      if (b.closest(".sud-ac40-pro-bar")) return false;
      const isAct = b.classList.contains("active") || b.getAttribute("aria-pressed") === "true";
      return isAct && /^(Sağ|Sol)\s*\(/i.test((b.textContent || "").trim());
    });
    if (activeEarBtn) {
      ear = /sol/i.test(activeEarBtn.textContent || "") ? "L" : "R";
    }

    const rng = leftCard.querySelector('input[type="range"]');
    if (rng && Number.isFinite(Number(rng.value))) {
      db = Math.round(Number(rng.value));
    }
    return { freq, ear, db };
  }

  function getBestAir(ear, f) {
    const k = String(f);
    return store[ear].AC_M[k] || store[ear].AC[k] || null;
  }

  function getBestBone(ear, f) {
    const k = String(f);
    return store[ear].BC_M[k] || store[ear].BC[k] || null;
  }

  function calcPta4(ear) {
    const vals = [];
    PTA4_FREQS.forEach((f) => {
      const rec = getBestAir(ear, f);
      if (rec && Number.isFinite(rec.db)) vals.push(rec.db);
    });
    if (!vals.length) return null;
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  }

  function calcBonePta4(ear) {
    const vals = [];
    PTA4_FREQS.forEach((f) => {
      const rec = getBestBone(ear, f);
      if (rec && Number.isFinite(rec.db)) vals.push(rec.db);
    });
    if (!vals.length) return null;
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  }

  // WHO 2021 Isitme Kaybi Siniflamasi (4-Frekans SSO: 500, 1000, 2000, 4000 Hz)
  function classifyWho2021(pta) {
    if (pta === null || !Number.isFinite(pta)) return { label: "Ölçüm Bekleniyor", short: "—", tone: "muted" };
    if (pta < 20) return { label: "Normal İşitme (< 20 dB)", short: "Normal", tone: "ok" };
    if (pta < 35) return { label: "Hafif Derece (20–34 dB)", short: "Hafif", tone: "info" };
    if (pta < 50) return { label: "Orta Derece (35–49 dB)", short: "Orta", tone: "warn" };
    if (pta < 65) return { label: "Orta-İleri (50–64 dB)", short: "Orta-İleri", tone: "warn" };
    if (pta < 80) return { label: "İleri Derece (65–79 dB)", short: "İleri", tone: "risk" };
    if (pta < 95) return { label: "Çok İleri (80–94 dB)", short: "Çok İleri", tone: "risk" };
    return { label: "Total / İleri-Total (≥ 95 dB)", short: "Total", tone: "risk" };
  }

  // Hava-Kemik Araligi (ABG) ve On Kayip Tipi Siniflamasi
  function classifyLossType(ear) {
    const acPta = calcPta4(ear);
    const bcPta = calcBonePta4(ear);
    const gaps = [];
    PTA4_FREQS.forEach((f) => {
      const a = getBestAir(ear, f);
      const b = getBestBone(ear, f);
      if (a && b && !a.nr && !b.nr) gaps.push(a.db - b.db);
    });
    const avgAbg = gaps.length ? Math.round((gaps.reduce((x, y) => x + y, 0) / gaps.length) * 10) / 10 : null;

    if (acPta === null) return { type: "—", avgAbg };
    if (acPta < 20) return { type: "Normal", avgAbg };
    if (avgAbg === null || bcPta === null) return { type: "Kemik Yolu Bekleniyor", avgAbg: null };
    if (avgAbg >= 15) {
      return bcPta < 20 ? { type: "İletim Tipi (İTİK)", avgAbg } : { type: "Mikst Tip", avgAbg };
    }
    return { type: "Sensörinöral (SNİK)", avgAbg };
  }

  function countExtraMarkers() {
    let n = 0;
    ["R", "L"].forEach((ear) => {
      ["AC_M", "BC", "BC_M"].forEach((m) => { n += Object.keys(store[ear][m]).length; });
      Object.values(store[ear].AC).forEach((v) => { if (v && v.nr) n += 1; });
    });
    return n;
  }

  function updateSummaryStrip(els) {
    const strip = els.rightCard.querySelector("#sudAc40WhoStrip");
    if (!strip) return;

    const ptaR = calcPta4("R");
    const ptaL = calcPta4("L");
    const whoR = classifyWho2021(ptaR);
    const whoL = classifyWho2021(ptaL);
    const typR = classifyLossType("R");
    const typL = classifyLossType("L");
    const extraCount = countExtraMarkers();

    const fmtSide = (tag, pta, who, typ) => {
      if (pta === null) return `${tag}: —`;
      const abgTxt = typ.avgAbg !== null ? ` · ABG ${typ.avgAbg} dB` : "";
      return `${tag}: ${pta} dB · ${who.short} (${typ.type}${abgTxt})`;
    };

    strip.innerHTML = `
      <span class="sud-who-pill tone-${whoR.tone}"><strong>WHO-2021</strong> · ${fmtSide("Sağ", ptaR, whoR, typR)}</span>
      <span class="sud-who-pill tone-${whoL.tone}">${fmtSide("Sol", ptaL, whoL, typL)}</span>
      <span class="sud-who-pill tone-muted">BC / Maskeli / NR: ${extraCount} nokta</span>
    `;

    const guard = els.rightCard.querySelector("#sudAc40MaskGuard");
    if (guard) {
      const p = readCurrentAc40Params(els.leftCard);
      const cond = (activeMode === "BC" || activeMode === "BC_M") ? "BC" : "AC";
      const mg = evaluateMaskingGuard(p.ear, p.freq, cond, p.db, activeTransducer);
      const isMaskedNow = (activeMode === "AC_M" || activeMode === "BC_M");
      guard.style.display = "flex";
      guard.style.flexWrap = "wrap";
      guard.style.alignItems = "center";
      guard.style.justifyContent = "space-between";
      guard.style.gap = "8px";
      guard.style.marginTop = "6px";
      guard.style.padding = "7px 10px";
      guard.style.borderRadius = "7px";
      guard.style.fontSize = "12px";
      guard.style.border = mg.required ? "1px solid #d97706" : "1px solid var(--border, #cbd5e1)";
      guard.style.background = mg.required ? "rgba(217,119,6,0.12)" : "rgba(148,163,184,0.06)";
      const splInfo = mg.splVal !== null ? `${mg.splVal} dB SPL (RETSPL ${mg.retsplDb})` : `RETSPL ${mg.retsplDb} dB`;
      guard.innerHTML = `
        <span>
          <strong>${mg.required ? "⚠ Maske Gerekli (Hood Plateau)" : "✓ Maskeleme Bekçisi"}:</strong>
          ${mg.required
            ? `${mg.reason} · Karşı (${mg.nte}) Başlangıç: <strong>${mg.startNbn} dB NBN</strong> · Maks: <strong>${mg.maxNbn} dB</strong>${mg.oe ? ` (OE +${mg.oe})` : ""}`
            : `${mg.te} ${mg.freq} Hz · IA ${mg.iaDb} dB · ${splInfo}`}
        </span>
        ${mg.required && !isMaskedNow ? `<button type="button" class="btn" id="sudAc40AutoMaskBtn" style="height:26px;padding:0 10px;font-size:11.5px;">Maskeli Moda Geç</button>` : ""}
      `;
      const autoBtn = guard.querySelector("#sudAc40AutoMaskBtn");
      if (autoBtn) {
        autoBtn.addEventListener("click", () => {
          const targetMode = cond === "BC" ? "BC_M" : "AC_M";
          activeMode = targetMode;
          els.leftCard.querySelectorAll("[data-acmode]").forEach((x) => x.classList.toggle("active", x.dataset.acmode === targetMode));
          syncModeToK2();
          updateSummaryStrip(els);
        });
      }
      if (mg.required && !isMaskedNow) {
        playMaskAlertFeedback(`Dikkat, maske gerekli. ${mg.nte === "L" ? "Sol" : "Sağ"} kulakta ${mg.startNbn} desibel ile Hood platosuna başlayın.`);
      }
    }
  }

  function buildAudiogramSvg(width, height) {
    const padL = 48, padR = 24, padT = 28, padB = 34;
    const pw = width - padL - padR;
    const ph = height - padT - padB;
    const xAt = (f) => {
      const idx = FREQS.indexOf(f);
      return padL + ((idx >= 0 ? idx : 4) / (FREQS.length - 1)) * pw;
    };
    const yAt = (db) => {
      const clamped = Math.max(-10, Math.min(120, Number(db) || 0));
      return padT + ((clamped + 10) / 130) * ph;
    };

    let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${width}px; height:auto; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-family:'Segoe UI',sans-serif;">`;

    // Normal isitme bandi (-10 .. 20 dB)
    svg += `<rect x="${padL}" y="${yAt(-10)}" width="${pw}" height="${yAt(20) - yAt(-10)}" fill="#ecfdf5" />`;

    // Yatay dB cizgileri
    for (let db = -10; db <= 120; db += 10) {
      const y = yAt(db);
      const isMajor = db === 0 || db === 20 || db % 20 === 0;
      svg += `<line x1="${padL}" y1="${y}" x2="${padL + pw}" y2="${y}" stroke="${db === 20 ? "#10b981" : (isMajor ? "#cbd5e1" : "#e2e8f0")}" stroke-width="${db === 20 ? 1.2 : 0.8}" stroke-dasharray="${db === 20 ? "4,3" : ""}" />`;
      svg += `<text x="${padL - 8}" y="${y + 3.5}" text-anchor="end" font-size="10" fill="#475569">${db}</text>`;
    }

    // Dikey frekans cizgileri
    FREQS.forEach((f) => {
      const x = xAt(f);
      const isOctave = [125, 250, 500, 1000, 2000, 4000, 8000].includes(f);
      svg += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + ph}" stroke="${isOctave ? "#cbd5e1" : "#e2e8f0"}" stroke-width="${isOctave ? 0.9 : 0.6}" stroke-dasharray="${isOctave ? "" : "3,3"}" />`;
      const lbl = f >= 1000 ? `${f / 1000}k` : `${f}`;
      svg += `<text x="${x}" y="${padT - 9}" text-anchor="middle" font-size="10" font-weight="${isOctave ? 600 : 400}" fill="#334155">${lbl}</text>`;
    });

    svg += `<text x="${padL + pw / 2}" y="${height - 8}" text-anchor="middle" font-size="10.5" fill="#475569">Frekans (Hz) · İşitme Düzeyi (dB HL · ISO 8253-1)</text>`;

    // Hava yolu birlestirme cizgileri (Sag kirmizi, Sol mavi)
    const drawAirLine = (ear, color) => {
      const pts = [];
      FREQS.forEach((f) => {
        const rec = getBestAir(ear, f);
        if (rec && !rec.nr) pts.push(`${xAt(f).toFixed(1)},${yAt(rec.db).toFixed(1)}`);
      });
      if (pts.length >= 2) {
        svg += `<polyline points="${pts.join(" ")}" fill="none" stroke="${color}" stroke-width="1.8" />`;
      }
    };
    drawAirLine("R", "#dc2626");
    drawAirLine("L", "#2563eb");

    // Semboller
    const drawSym = (ear, mode, f, rec) => {
      const x = xAt(f);
      const y = yAt(rec.db);
      const color = ear === "R" ? "#dc2626" : "#2563eb";
      const dx = mode === "BC" || mode === "BC_M" ? (ear === "R" ? -7 : 7) : 0;
      const sx = x + dx;

      if (mode === "AC") {
        if (ear === "R") svg += `<circle cx="${sx}" cy="${y}" r="5.5" fill="none" stroke="${color}" stroke-width="2" />`;
        else svg += `<path d="M${sx - 5},${y - 5} L${sx + 5},${y + 5} M${sx + 5},${y - 5} L${sx - 5},${y + 5}" stroke="${color}" stroke-width="2" />`;
      } else if (mode === "AC_M") {
        if (ear === "R") svg += `<polygon points="${sx},${y - 6} ${sx - 6},${y + 5} ${sx + 6},${y + 5}" fill="none" stroke="${color}" stroke-width="1.9" />`;
        else svg += `<rect x="${sx - 5.5}" y="${y - 5.5}" width="11" height="11" fill="none" stroke="${color}" stroke-width="1.9" />`;
      } else if (mode === "BC") {
        if (ear === "R") svg += `<path d="M${sx + 4},${y - 5.5} L${sx - 3},${y} L${sx + 4},${y + 5.5}" fill="none" stroke="${color}" stroke-width="2" />`;
        else svg += `<path d="M${sx - 4},${y - 5.5} L${sx + 3},${y} L${sx - 4},${y + 5.5}" fill="none" stroke="${color}" stroke-width="2" />`;
      } else if (mode === "BC_M") {
        if (ear === "R") svg += `<path d="M${sx + 3},${y - 6} L${sx - 2},${y - 6} L${sx - 2},${y + 6} L${sx + 3},${y + 6}" fill="none" stroke="${color}" stroke-width="2" />`;
        else svg += `<path d="M${sx - 3},${y - 6} L${sx + 2},${y - 6} L${sx + 2},${y + 6} L${sx - 3},${y + 6}" fill="none" stroke="${color}" stroke-width="2" />`;
      }

      // Yanit Yok (NR) asagi ok isareti
      if (rec.nr) {
        const ax = ear === "R" ? sx - 9 : sx + 9;
        const ay = y + 12;
        svg += `<line x1="${sx}" y1="${y + 4}" x2="${ax}" y2="${ay}" stroke="${color}" stroke-width="1.5" />`;
        svg += `<polygon points="${ax},${ay} ${ax + (ear === "R" ? 4 : -4)},${ay - 2} ${ax + (ear === "R" ? 1 : -1)},${ay - 5}" fill="${color}" />`;
      }
    };

    ["R", "L"].forEach((ear) => {
      ["AC", "AC_M", "BC", "BC_M"].forEach((m) => {
        FREQS.forEach((f) => {
          const rec = store[ear][m][String(f)];
          if (rec) drawSym(ear, m, f, rec);
        });
      });
    });

    svg += `</svg>`;
    return svg;
  }

  function openA4ReportModal() {
    const ctx = global.SudCaseContext?.getAll?.() || {};
    const patient = ctx.patient || (document.getElementById("patientLabel")?.value || document.getElementById("inpPatientName")?.value || "Deniz").trim();
    const caseCode = ctx.caseCode || (document.getElementById("caseCode")?.value || document.getElementById("inpCaseCode")?.value || "VK-2026-001").trim();
    const aud = ctx.audiologist || (document.getElementById("audiologistName")?.value || document.getElementById("inpAudiologist")?.value || "Ody. Öğr. Sude CENĞİZ").trim();
    const cal = global.SudCalibration?.getState?.() || {};
    const calInfo = cal.status && cal.status !== "kalibrasyonsuz"
      ? `${cal.transducer_label || "Özel Kulaklık"} (${cal.method})`
      : "Kalibrasyonsuz / Referans Modu";

    const ptaR = calcPta4("R"), ptaL = calcPta4("L");
    const whoR = classifyWho2021(ptaR), whoL = classifyWho2021(ptaL);
    const typR = classifyLossType("R"), typL = classifyLossType("L");
    const nowStr = new Date().toLocaleString("tr-TR");

    const rowsHtml = FREQS.map((f) => {
      const fmt = (rec) => rec ? `${rec.db} dB${rec.nr ? " NR" : ""}` : "—";
      const ar = getBestAir("R", f), br = getBestBone("R", f);
      const al = getBestAir("L", f), bl = getBestBone("L", f);
      const abgR = ar && br && !ar.nr && !br.nr ? `${ar.db - br.db} dB` : "—";
      const abgL = al && bl && !al.nr && !bl.nr ? `${al.db - bl.db} dB` : "—";
      return `<tr>
        <td><strong>${f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`}</strong></td>
        <td style="color:#b91c1c;">${fmt(ar)}</td>
        <td style="color:#b91c1c;">${fmt(br)}</td>
        <td>${abgR}</td>
        <td style="color:#1d4ed8;">${fmt(al)}</td>
        <td style="color:#1d4ed8;">${fmt(bl)}</td>
        <td>${abgL}</td>
      </tr>`;
    }).join("");

    const reportBody = `
      <div style="font-family:'Segoe UI',system-ui,sans-serif; color:#0f172a; background:#ffffff; padding:22px 26px; max-width:840px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #b91c1c; padding-bottom:10px; margin-bottom:14px;">
          <div>
            <div style="font-size:11px; color:#64748b; letter-spacing:0.4px;">BAŞKENT ÜNİVERSİTESİ · ODYOLOJİ BÖLÜMÜ · SUDELOJİ KLİNİK PROTOTİPİ</div>
            <h1 style="margin:3px 0 0; font-size:19px; font-weight:700;">Saf Ses Odyometri (Hava / Kemik Yolu) &amp; WHO 2021 Raporu</h1>
          </div>
          <div style="text-align:right; font-size:11.5px; color:#475569;">
            <div><strong>Tarih:</strong> ${escHtml(nowStr)}</div>
            <div><strong>Vaka Kodu:</strong> ${escHtml(caseCode)}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:14px; font-size:12px;">
          <div style="border:1px solid #cbd5e1; border-radius:6px; padding:7px 10px;"><strong>Danışan:</strong> ${escHtml(patient)}</div>
          <div style="border:1px solid #cbd5e1; border-radius:6px; padding:7px 10px;"><strong>Uygulayıcı:</strong> ${escHtml(aud)}</div>
          <div style="border:1px solid #cbd5e1; border-radius:6px; padding:7px 10px;"><strong>Kalibrasyon:</strong> ${escHtml(calInfo)}</div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin-bottom:14px; font-size:12px;">
          <div style="border:1px solid #fecaca; background:#fef2f2; border-radius:6px; padding:9px 12px;">
            <div style="color:#b91c1c; font-weight:700;">SAĞ KULAK (O / △ / &lt; / [)</div>
            <div>4-Frekans SSO (500–4k Hz): <strong>${ptaR !== null ? `${ptaR} dB HL` : "—"}</strong></div>
            <div>WHO 2021 Sınıfı: <strong>${whoR.label}</strong></div>
            <div>Ön Kayıp Tipi / Ort. ABG: <strong>${typR.type}${typR.avgAbg !== null ? ` (${typR.avgAbg} dB)` : ""}</strong></div>
          </div>
          <div style="border:1px solid #bfdbfe; background:#eff6ff; border-radius:6px; padding:9px 12px;">
            <div style="color:#1d4ed8; font-weight:700;">SOL KULAK (X / □ / &gt; / ])</div>
            <div>4-Frekans SSO (500–4k Hz): <strong>${ptaL !== null ? `${ptaL} dB HL` : "—"}</strong></div>
            <div>WHO 2021 Sınıfı: <strong>${whoL.label}</strong></div>
            <div>Ön Kayıp Tipi / Ort. ABG: <strong>${typL.type}${typL.avgAbg !== null ? ` (${typL.avgAbg} dB)` : ""}</strong></div>
          </div>
        </div>

        <div style="margin-bottom:12px; text-align:center;">
          ${buildAudiogramSvg(760, 310)}
          <div style="font-size:10.5px; color:#475569; margin-top:4px;">
            Sembol Anahtarı (ISO 8253-1 / ASHA): Sağ Hava O · Sağ Maskeli Hava △ · Sağ Kemik &lt; · Sağ Maskeli Kemik [ · Sol Hava X · Sol Maskeli Hava □ · Sol Kemik &gt; · Sol Maskeli Kemik ] · Aşağı Ok: Yanıt Yok (NR)
          </div>
        </div>

        <table style="width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:12px;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="border:1px solid #cbd5e1; padding:5px;">Frekans</th>
              <th style="border:1px solid #cbd5e1; padding:5px; color:#b91c1c;">Sağ Hava</th>
              <th style="border:1px solid #cbd5e1; padding:5px; color:#b91c1c;">Sağ Kemik</th>
              <th style="border:1px solid #cbd5e1; padding:5px;">Sağ ABG</th>
              <th style="border:1px solid #cbd5e1; padding:5px; color:#1d4ed8;">Sol Hava</th>
              <th style="border:1px solid #cbd5e1; padding:5px; color:#1d4ed8;">Sol Kemik</th>
              <th style="border:1px solid #cbd5e1; padding:5px;">Sol ABG</th>
            </tr>
          </thead>
          <tbody style="text-align:center;">${rowsHtml}</tbody>
        </table>

        <div style="font-size:10.5px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:8px;">
          Not: Bu rapor eğitim, araştırma ve rehabilitasyon destek amaçlıdır; ANSI S3.6 / IEC 60645 yasal tıbbi tanı belgesi yerine geçmez.
        </div>
      </div>
    `;

    // Opak onizleme + tek tik A4/PDF yazdirma modali
    let modal = document.getElementById("sudAc40ReportModal");
    if (modal) modal.remove();
    modal = document.createElement("div");
    modal.id = "sudAc40ReportModal";
    modal.className = "sud-ac40-rep-backdrop";
    modal.innerHTML = `
      <div class="sud-ac40-rep-card" role="dialog" aria-modal="true" aria-label="A4 Klinik Odyogram Raporu">
        <div class="sud-ac40-rep-head">
          <strong>A4 / PDF Klinik Odyogram ve WHO 2021 Rapor Önizlemesi</strong>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn primary" id="sudAc40PrintBtn">Yazdır / PDF Kaydet</button>
            <button type="button" class="btn" id="sudAc40CloseRepBtn">Kapat</button>
          </div>
        </div>
        <div class="sud-ac40-rep-body">${reportBody}</div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.querySelector("#sudAc40CloseRepBtn").addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector("#sudAc40PrintBtn").addEventListener("click", () => {
      const docHtml =
        `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Odyogram Raporu — ${escHtml(caseCode)}</title>` +
        `<style>@page{size:A4;margin:10mm;}body{margin:0;padding:16px;background:#fff;}</style></head><body>${reportBody}</body></html>`;
      if (global.SudOpakModal && typeof global.SudOpakModal.openDocument === "function") {
        modal.remove();
        global.SudOpakModal.openDocument(docHtml, { title: `AC40 Odyogram Raporu — ${caseCode}` });
      } else {
        global.print();
      }
    });
  }

  function syncModeToK2() {
    const k2 = global.SudelojiK2Active;
    if (!k2 || typeof k2.setAc40ClinicalMode !== "function") return;
    const conduction = (activeMode === "BC" || activeMode === "BC_M") ? "BC" : "AC";
    const masked = (activeMode === "AC_M" || activeMode === "BC_M");
    k2.setAc40ClinicalMode({ conduction, masked, noResponse: nrFlag });
  }

  function syncStoreFromPoints(points) {
    const next = createEmptyStore();
    (Array.isArray(points) ? points : []).forEach((p) => {
      if (!p || (p.lens_state && p.lens_state !== "off")) return;
      const ear = String(p.ear || "R").toUpperCase() === "L" ? "L" : "R";
      const cond = String(p.conduction || "AC").toUpperCase() === "BC" ? "BC" : "AC";
      const masked = Boolean(p.masked);
      const modeKey = cond === "BC" ? (masked ? "BC_M" : "BC") : (masked ? "AC_M" : "AC");
      next[ear][modeKey][String(Math.round(Number(p.freq_hz)))] = {
        db: Number(p.threshold_db),
        nr: Boolean(p.no_response || p.nr),
      };
    });
    store = next;
  }

  function mountIntoAc40() {
    const els = findAc40Elements();
    if (!els) return;

    // 1) Sol karta Iletim & Sembol cubugu ekle
    if (!els.leftCard.querySelector("#sudAc40ProBar")) {
      const bar = document.createElement("div");
      bar.id = "sudAc40ProBar";
      bar.className = "sud-ac40-pro-bar";
      bar.innerHTML = `
        <div class="sud-ac40-pro-lbl">İletim, Transdüser (ISO 389) &amp; Klinik Sembol Modu</div>
        <div class="sud-ac40-pro-row" style="margin-bottom:5px;">
          ${TRANSDUCER_OPTIONS.map((t) => `<button type="button" class="sud-ac40-mbtn ${t.id === activeTransducer ? "active" : ""}" data-actrans="${t.id}">${t.label}</button>`).join("")}
        </div>
        <div class="sud-ac40-pro-row">
          ${MODES.map((m) => `<button type="button" class="sud-ac40-mbtn ${m.id === activeMode ? "active" : ""}" data-acmode="${m.id}">${m.label}</button>`).join("")}
          <button type="button" class="sud-ac40-mbtn" id="sudAc40NrBtn" title="Yanıt Yok (No Response) oku ekle">NR: Kapalı</button>
        </div>
      `;

      const actionRow = els.markBtn?.parentElement;
      if (actionRow && actionRow.parentElement === els.leftCard) {
        els.leftCard.insertBefore(bar, actionRow);
      } else {
        els.leftCard.appendChild(bar);
      }

      bar.querySelectorAll("[data-actrans]").forEach((tb) => {
        tb.addEventListener("click", () => {
          activeTransducer = tb.dataset.actrans;
          bar.querySelectorAll("[data-actrans]").forEach((x) => x.classList.toggle("active", x.dataset.actrans === activeTransducer));
          if (global.SudCalibration && typeof global.SudCalibration.setTransducer === "function") {
            global.SudCalibration.setTransducer(activeTransducer);
          }
          updateSummaryStrip(els);
        });
      });

      bar.querySelectorAll("[data-acmode]").forEach((b) => {
        b.addEventListener("click", () => {
          activeMode = b.dataset.acmode;
          bar.querySelectorAll("[data-acmode]").forEach((x) => x.classList.toggle("active", x === b));
          syncModeToK2();
          if ((activeMode === "BC" || activeMode === "BC_M") && els.markBtn) {
            const p = readCurrentAc40Params(els.leftCard);
            if (!BC_FREQS.includes(p.freq)) {
              const infoEl = els.rightCard.querySelector("#sudAc40WhoStrip");
              if (infoEl) infoEl.dataset.hint = "Kemik yolu standart frekansları: 250–4000 Hz";
            }
          }
          updateSummaryStrip(els);
        });
      });

      const rngEl = els.leftCard.querySelector('input[type="range"]');
      if (rngEl && rngEl.dataset.sudMaskBound !== "1") {
        rngEl.dataset.sudMaskBound = "1";
        rngEl.addEventListener("input", () => updateSummaryStrip(els));
      }

      const nrBtn = bar.querySelector("#sudAc40NrBtn");
      nrBtn.addEventListener("click", () => {
        nrFlag = !nrFlag;
        nrBtn.classList.toggle("is-nr", nrFlag);
        nrBtn.textContent = nrFlag ? "NR: AÇIK (↓)" : "NR: Kapalı";
        syncModeToK2();
      });
    }

    syncModeToK2();

    // 2) Ek Modul yanina A4 / PDF Odyogram Raporu butonu ekle
    if (els.extraBtn && !els.leftCard.querySelector("#sudAc40PdfBtn")) {
      const repBtn = document.createElement("button");
      repBtn.id = "sudAc40PdfBtn";
      repBtn.type = "button";
      repBtn.className = "btn";
      repBtn.textContent = "A4 / PDF Rapor";
      repBtn.title = "WHO 2021 Derecelendirme ve Hava/Kemik Yolu A4 Odyogram Raporu";
      repBtn.addEventListener("click", openA4ReportModal);
      els.extraBtn.insertAdjacentElement("afterend", repBtn);
    }

    // 3) Sag kartta WHO 2021, ABG ve Hood Plateau Maske Bekcisi seridini bagla
    if (!els.rightCard.querySelector("#sudAc40WhoStrip")) {
      const strip = document.createElement("div");
      strip.id = "sudAc40WhoStrip";
      strip.className = "sud-who-strip";
      const guard = document.createElement("div");
      guard.id = "sudAc40MaskGuard";
      const agHost = els.rightCard.querySelector("#k2AudiogramHost");
      if (agHost && agHost.parentElement) {
        agHost.parentElement.insertBefore(strip, agHost);
        agHost.parentElement.insertBefore(guard, agHost);
      } else {
        els.rightCard.appendChild(strip);
        els.rightCard.appendChild(guard);
      }
      if (global.SudelojiK2Active?.ac40?.points) {
        syncStoreFromPoints(global.SudelojiK2Active.ac40.points);
      }
      updateSummaryStrip(els);
    }

    // 4) Esigi Isaretle & Grafigi Temizle kancalari (k2_clinical.js akisini ENGELLEMEDEN senkronla)
    if (els.markBtn && els.markBtn.dataset.sudProBound !== "1") {
      els.markBtn.dataset.sudProBound = "1";
      els.markBtn.addEventListener("click", () => {
        syncModeToK2();
        if (!global.SudelojiK2Active) {
          const { freq, ear, db } = readCurrentAc40Params(els.leftCard);
          store[ear][activeMode][String(freq)] = { db, nr: nrFlag };
          updateSummaryStrip(els);
        }
      }, true);
    }

    if (els.clearBtn && els.clearBtn.dataset.sudProBound !== "1") {
      els.clearBtn.dataset.sudProBound = "1";
      els.clearBtn.addEventListener("click", () => {
        store = createEmptyStore();
        updateSummaryStrip(els);
      }, true);
    }
  }

  function init() {
    if (!global.__sudAc40SyncEvtBound) {
      global.__sudAc40SyncEvtBound = true;
      global.addEventListener("sudeloji:k2-ac40-updated", (ev) => {
        syncStoreFromPoints(ev?.detail?.points || global.SudelojiK2Active?.ac40?.points || []);
        const els = findAc40Elements();
        if (els) updateSummaryStrip(els);
      });
    }
    mountIntoAc40();
    let tries = 0;
    const t = global.setInterval(() => {
      tries += 1;
      mountIntoAc40();
      if (tries >= 10) global.clearInterval(t);
    }, 500);
    document.addEventListener("click", () => global.setTimeout(mountIntoAc40, 80), true);
  }

  global.SudAc40ClinicalPro = {
    getStore: () => store,
    classifyWho2021,
    classifyLossType,
    evaluateMaskingGuard,
    getTransducer: () => activeTransducer,
    openA4ReportModal,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
