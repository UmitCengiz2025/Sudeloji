(function (global) {
  "use strict";

  if (global.__sudHoodRt60ProV48) return;
  global.__sudHoodRt60ProV48 = true;

  // Standart klinik okkluzyon etkisi (dB) — TDH-39 Supra-aural vs ER-3A Insert
  const OE_TDH39 = { 250: 15, 500: 15, 1000: 10, 2000: 0, 4000: 0 };
  const OE_ER3A  = { 250: 5,  500: 5,  1000: 0,  2000: 0, 4000: 0 };
  const HOOD_FREQS = [250, 500, 1000, 2000, 4000];

  /* =========================================================================
     BOLUM A — F6-05: HOOD MASKELEME BASLANGIC KURALI, OKKLUZYON (OE) &
               ASIRI MASKELEME (OVERMASKING) UYARISI
     ========================================================================= */
  const hoodState = {
    mode: "AC",     // "AC" (Hava Yolu) | "BC" (Kemik Yolu)
    freq: 1000,
    nteAc: 10,      // Iyi kulak hava yolu esigi (dB HL)
    teBc: 75,       // Test kulagi kemik yolu esigi (dB HL)
  };

  function findHoodCards() {
    const cards = Array.from(document.querySelectorAll(".views .card"));
    const left = cards.find((c) => /Hood\s*Maskeleme\s*Platosu/i.test((c.textContent || "").slice(0, 260)));
    const right = cards.find((c) => /Canlı\s*Hood\s*Plato/i.test((c.textContent || "").slice(0, 260)));
    return left && right ? { left, right } : null;
  }

  function syncHoodCaseFromK2(detail) {
    const active = detail && detail.caseData
      ? detail
      : (global.SudelojiK2HoodAPI && typeof global.SudelojiK2HoodAPI.getActive === "function"
          ? global.SudelojiK2HoodAPI.getActive()
          : null);
    const c = active && active.caseData ? active.caseData : null;
    if (!c) return false;
    hoodState.mode = String(c.mode || "AC").toUpperCase() === "BC" ? "BC" : "AC";
    if (Number.isFinite(Number(c.freqHz))) hoodState.freq = Number(c.freqHz);
    if (Number.isFinite(Number(c.acNte))) hoodState.nteAc = Number(c.acNte);
    if (Number.isFinite(Number(c.trueBcTe))) hoodState.teBc = Number(c.trueBcTe);
    return true;
  }

  function readHoodTransducerIA(leftCard) {
    const activeBtn = Array.from(leftCard.querySelectorAll("button")).find((b) => {
      if (b.closest("#sudHoodProPanelV48")) return false;
      const isAct = b.classList.contains("active") || b.getAttribute("aria-pressed") === "true";
      return isAct && /(TDH-39|ER-3A)/i.test(b.textContent || "");
    });
    const isEr3a = Boolean(activeBtn && /ER-3A/i.test(activeBtn.textContent || ""));
    return {
      isEr3a,
      name: isEr3a ? "ER-3A Insert" : "TDH-39",
      ia: isEr3a ? 60 : 40,
    };
  }

  function readHoodNteLevel(leftCard) {
    const rng = leftCard.querySelector('input[type="range"]');
    return rng && Number.isFinite(Number(rng.value)) ? Math.round(Number(rng.value)) : 0;
  }

  function setHoodNteLevel(leftCard, targetDb) {
    const rng = leftCard.querySelector('input[type="range"]');
    if (!rng) return;
    const min = rng.min !== "" ? Number(rng.min) : 0;
    const max = rng.max !== "" ? Number(rng.max) : 100;
    const val = Math.max(min, Math.min(max, Math.round(targetDb)));
    rng.value = String(val);
    rng.dispatchEvent(new Event("input", { bubbles: true }));
    rng.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function updateHoodClinicalStrip(cards) {
    const strip = cards.right.querySelector("#sudHoodClinicalStripV48");
    const formulaBox = cards.left.querySelector("#sudHoodFormulaInfoV48");
    if (!strip || !formulaBox) return;

    const tr = readHoodTransducerIA(cards.left);
    const nteCur = readHoodNteLevel(cards.left);
    const oeTable = tr.isEr3a ? OE_ER3A : OE_TDH39;
    const oe = hoodState.mode === "BC" ? (oeTable[hoodState.freq] ?? 0) : 0;

    // Klinik Baslangic Maske Duzeyi (NTE):
    // AC: İyi Kulak AC + 10 dB | BC: İyi Kulak AC + 10 dB + OE
    const startNte = hoodState.nteAc + 10 + oe;
    // Asiri Maskeleme (Overmasking) Siniri: TE Kemik Yolu Esigi + IA
    const omLimit = hoodState.teBc + tr.ia;
    const dilemma = startNte >= omLimit;

    let statusText = "Güvenli / Etkili Maskeleme Aralığı";
    let statusCls = "tone-ok";
    if (dilemma) {
      statusText = "Maskeleme İkilemi! ER-3A Insert (IA 60 dB) kullanın";
      statusCls = "tone-risk";
    } else if (nteCur >= omLimit) {
      statusText = `AŞIRI MASKELEME RİSKİ! (NTE ${nteCur} ≥ ${omLimit} dB)`;
      statusCls = "tone-risk";
    } else if (nteCur < startNte) {
      statusText = `Yetersiz Başlangıç Maskesi (Önerilen: ≥ ${startNte} dB EM)`;
      statusCls = "tone-warn";
    }

    const oeLabel = hoodState.mode === "BC"
      ? `+${oe} dB (${tr.name} · ${hoodState.freq} Hz)`
      : "0 dB (Hava Yolu)";

    formulaBox.innerHTML =
      `<span>Başlangıç: <strong>${hoodState.nteAc} + 10${oe > 0 ? ` + ${oe} OE` : ""} = ${startNte} dB EM</strong></span>` +
      `<span> · OM Sınırı: <strong>${hoodState.teBc} + ${tr.ia} IA = ${omLimit} dB</strong></span>`;

    strip.innerHTML = `
      <span class="sud-l6-chip tone-info">Başlangıç NTE: <strong>${startNte} dB EM</strong></span>
      <span class="sud-l6-chip tone-muted">Okklüzyon (OE): <strong>${oeLabel}</strong></span>
      <span class="sud-l6-chip ${nteCur >= omLimit ? "tone-risk" : "tone-muted"}">OM Sınırı: <strong>${omLimit} dB</strong></span>
      <span class="sud-l6-chip ${statusCls}">${statusText}</span>
    `;

    const jumpBtn = cards.left.querySelector("#sudHoodJumpStartBtnV48");
    if (jumpBtn) {
      jumpBtn.textContent = `Başlangıç NTE'ye Git (${startNte} dB)`;
      jumpBtn.dataset.targetNte = String(startNte);
    }
  }

  function mountHoodPro() {
    const cards = findHoodCards();
    if (!cards || cards.left.dataset.sudHoodProV48 === "1") return;
    cards.left.dataset.sudHoodProV48 = "1";
    syncHoodCaseFromK2();

    const panel = document.createElement("div");
    panel.id = "sudHoodProPanelV48";
    panel.className = "sud-f6-pro-box";
    panel.innerHTML = `
      <div class="sud-f6-pro-row">
        <span class="sud-f6-lbl">İletim:</span>
        <button type="button" class="sud-pro-btn${hoodState.mode === "AC" ? " active" : ""}" data-hmode="AC">Hava Yolu (AC)</button>
        <button type="button" class="sud-pro-btn${hoodState.mode === "BC" ? " active" : ""}" data-hmode="BC">Kemik Yolu (BC + OE)</button>
        <span class="sud-f6-lbl" style="margin-left:6px;">Hz:</span>
        ${HOOD_FREQS.map((f) => `<button type="button" class="sud-pro-btn${f === hoodState.freq ? " active" : ""}" data-hfreq="${f}">${f >= 1000 ? `${f / 1000}k` : f}</button>`).join("")}
      </div>
      <div class="sud-f6-pro-row">
        <label class="sud-f6-num-lbl">İyi Kulak AC (dB): <input type="number" id="sudHoodNteAcInpV48" min="-10" max="90" step="5" value="${hoodState.nteAc}" /></label>
        <label class="sud-f6-num-lbl">Test Kulak BC (dB): <input type="number" id="sudHoodTeBcInpV48" min="-10" max="90" step="5" value="${hoodState.teBc}" /></label>
        <button type="button" class="sud-pro-btn is-accent" id="sudHoodJumpStartBtnV48">Başlangıç NTE'ye Git (20 dB)</button>
      </div>
      <div class="sud-f6-formula" id="sudHoodFormulaInfoV48"></div>
    `;

    // Sol kartta maske surgu alaninin ustune yerlestir
    const rngField = cards.left.querySelector('input[type="range"]')?.closest(".field");
    if (rngField && rngField.parentElement) {
      rngField.parentElement.insertBefore(panel, rngField);
    } else {
      cards.left.appendChild(panel);
    }

    // Sag kartta #k2HoodSvgHost ustune canli klinik norm & OM uyari seridi ekle
    const strip = document.createElement("div");
    strip.id = "sudHoodClinicalStripV48";
    strip.className = "sud-l6-summary";
    const svgHost = cards.right.querySelector("#k2HoodSvgHost");
    if (svgHost && svgHost.parentElement) {
      svgHost.parentElement.insertBefore(strip, svgHost);
    } else {
      cards.right.appendChild(strip);
    }

    const inpNte = panel.querySelector("#sudHoodNteAcInpV48");
    const inpBc = panel.querySelector("#sudHoodTeBcInpV48");
    const applyStateToPanel = () => {
      inpNte.value = String(hoodState.nteAc);
      inpBc.value = String(hoodState.teBc);
      panel.querySelectorAll("[data-hmode]").forEach((x) => x.classList.toggle("active", x.dataset.hmode === hoodState.mode));
      panel.querySelectorAll("[data-hfreq]").forEach((x) => x.classList.toggle("active", Number(x.dataset.hfreq) === hoodState.freq));
      updateHoodClinicalStrip(cards);
    };

    // Olaylar
    panel.querySelectorAll("[data-hmode]").forEach((b) => {
      b.addEventListener("click", () => {
        hoodState.mode = b.dataset.hmode || "AC";
        panel.querySelectorAll("[data-hmode]").forEach((x) => x.classList.toggle("active", x === b));
        updateHoodClinicalStrip(cards);
      });
    });
    panel.querySelectorAll("[data-hfreq]").forEach((b) => {
      b.addEventListener("click", () => {
        hoodState.freq = Number(b.dataset.hfreq) || 1000;
        panel.querySelectorAll("[data-hfreq]").forEach((x) => x.classList.toggle("active", x === b));
        updateHoodClinicalStrip(cards);
      });
    });

    inpNte.addEventListener("input", () => {
      hoodState.nteAc = Number(inpNte.value) || 0;
      updateHoodClinicalStrip(cards);
    });
    inpBc.addEventListener("input", () => {
      hoodState.teBc = Number(inpBc.value) || 0;
      updateHoodClinicalStrip(cards);
    });

    panel.querySelector("#sudHoodJumpStartBtnV48").addEventListener("click", (e) => {
      const t = Number(e.currentTarget.dataset.targetNte);
      if (Number.isFinite(t)) {
        setHoodNteLevel(cards.left, t);
        updateHoodClinicalStrip(cards);
      }
    });

    // k2_clinical.js HOOD_CASES veri olayini dogrudan dinle (regex tahmini yok)
    global.addEventListener("sudeloji:k2-hood-case-changed", (ev) => {
      if (syncHoodCaseFromK2(ev?.detail)) {
        applyStateToPanel();
      } else {
        updateHoodClinicalStrip(cards);
      }
    });

    // Surgu ve donusturucu hareketinde canli guncelle
    cards.left.addEventListener("input", () => updateHoodClinicalStrip(cards), true);
    cards.left.addEventListener("click", () => global.setTimeout(() => updateHoodClinicalStrip(cards), 30), true);

    applyStateToPanel();
  }

  /* =========================================================================
     BOLUM B — F6-08: RT60 PEDIATRIK ISITME KAYIPLI SINIF NORMU
               (<= 0.30-0.40 SN, <= 35 DBA, >= +15 DB SNR)
     ========================================================================= */
  function findRt60Cards() {
    const cards = Array.from(document.querySelectorAll(".views .card"));
    const left = cards.find((c) => /RT60\s*Oda\s*Akustiği/i.test((c.textContent || "").slice(0, 260)));
    const right = cards.find((c) => /Üstel\s*Sönüm\s*Eğrisi/i.test((c.textContent || "").slice(0, 260)));
    return left && right ? { left, right } : null;
  }

  function readRt60Value(leftCard) {
    const rng = leftCard.querySelector('input[type="range"]');
    if (rng && Number.isFinite(Number(rng.value))) return Number(rng.value);
    const m = (leftCard.textContent || "").match(/(\d+(?:[.,]\d+)?)\s*sn/i);
    return m ? Number(m[1].replace(",", ".")) : 0.65;
  }

  function setRt60Value(leftCard, secVal) {
    const rng = leftCard.querySelector('input[type="range"]');
    if (!rng) return;
    rng.value = String(secVal);
    rng.dispatchEvent(new Event("input", { bubbles: true }));
    rng.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function readAmbientDba() {
    try {
      const cal = global.SudCalibration?.getState?.();
      if (cal && Number.isFinite(Number(cal.ambient_dba)) && Number(cal.ambient_dba) > 0) {
        return Math.round(Number(cal.ambient_dba) * 10) / 10;
      }
    } catch {}
    return null;
  }

  function updateRt60PediatricPanel(cards) {
    const box = cards.right.querySelector("#sudRt60PedNormV48");
    if (!box) return;

    const rt = readRt60Value(cards.left);
    const rtStr = rt.toFixed(2).replace(".", ",");
    const amb = readAmbientDba();

    // Basitlesitirilmis STI (Speech Transmission Index) yaklasimi (oda yankisi bazli)
    const sti = Math.max(0.18, Math.min(0.95, 1 / (1 + 0.85 * Math.pow(Math.max(0.05, rt), 0.9))));
    const stiPct = Math.round(sti * 100);

    let pedStatus = "";
    let pedCls = "tone-ok";
    let guidance = "";

    if (rt <= 0.30) {
      pedStatus = `İdeal Pediatrik Akustik (${rtStr} sn ≤ 0,30 sn)`;
      pedCls = "tone-ok";
      guidance = "İşitme cihazı ve koklear implant kullanan çocuklar için ideal sınıf yankı süresi. Konuşma anlaşılırlığı yüksek (≥ +15 dB SNR hedefine uygun).";
    } else if (rt <= 0.40) {
      pedStatus = `Pediatrik İK Sınıfı Uygun (${rtStr} sn ≤ 0,40 sn)`;
      pedCls = "tone-ok";
      guidance = "İşitme kayıplı çocuk sınıfları için ASHA / ANSI S12.60 (0,30–0,40 sn) üst sınırında uygun; ortam gürültüsü ≤ 35 dBA ve SNR ≥ +15 dB korunmalıdır.";
    } else if (rt <= 0.60) {
      pedStatus = `Genel Sınıfa Uygun, İK Çocuk İçin Yüksek (${rtStr} sn)`;
      pedCls = "tone-warn";
      guidance = "Genel okul sınıfı sınırında (≤ 0,60 sn) ancak işitme kayıplı / Kİ çocuklarda ünsüz maskelenmesi artar. Kablosuz FM / Uzaktan Mikrofon (RM) ve akustik panel önerilir.";
    } else {
      pedStatus = `Klinik Uygunsuz — Aşırı Yankı (${rtStr} sn > 0,60 sn)`;
      pedCls = "tone-risk";
      guidance = "Hem genel hem pediatrik sınıf sınırının üzerinde. Koklear implant ve işitme cihazı kullanıcılarında konuşma anlaşılırlığı belirgin düşer; akustik yalıtım ve FM sistem zorunludur.";
    }

    const genOk = rt <= 0.60;
    const ambTxt = amb !== null
      ? `Ölçülen Ortam: ${amb} dBA (${amb <= 35 ? "Uygun ≤35" : "Yüksek >35"})`
      : "Ortam Hedefi: ≤ 30–35 dBA";
    const ambCls = amb !== null ? (amb <= 35 ? "tone-ok" : "tone-risk") : "tone-muted";

    box.innerHTML = `
      <div class="sud-l6-summary">
        <span class="sud-l6-chip ${pedCls}"><strong>Pediatrik İK Normu (≤ 0,30–0,40 sn):</strong> ${pedStatus}</span>
        <span class="sud-l6-chip ${genOk ? "tone-info" : "tone-risk"}">Genel Sınıf (ANSI S12.60 ≤ 0,60 sn): ${genOk ? "Uygun" : "Aşıldı"}</span>
        <span class="sud-l6-chip ${ambCls}">${ambTxt}</span>
        <span class="sud-l6-chip tone-info">Hedef SNR: ≥ +15 dB · Tahmini STI: %${stiPct}</span>
      </div>
      <div class="sud-rt60-ped-note">${guidance}</div>
    `;
  }

  function mountRt60Pro() {
    const cards = findRt60Cards();
    if (!cards || cards.left.dataset.sudRt60ProV48 === "1") return;
    cards.left.dataset.sudRt60ProV48 = "1";

    // 1) Sol kartta "Sessiz Kabin (0.15s)" yanina "İK Çocuk Sınıfı (0.35s)" onayar tusu ekle
    const kabinBtn = Array.from(cards.left.querySelectorAll("button")).find((b) => /Sessiz\s*Kabin/i.test(b.textContent || ""));
    if (kabinBtn && !cards.left.querySelector("#sudRt60PedPresetBtnV48")) {
      const pedBtn = document.createElement("button");
      pedBtn.id = "sudRt60PedPresetBtnV48";
      pedBtn.type = "button";
      pedBtn.className = kabinBtn.className || "btn";
      pedBtn.textContent = "İK Çocuk Sınıfı (0.35s)";
      pedBtn.title = "İşitme kayıplı ve koklear implantlı çocuk sınıfları için önerilen RT60 (≤ 0.30–0.40 sn)";
      kabinBtn.insertAdjacentElement("afterend", pedBtn);

      pedBtn.addEventListener("click", () => {
        setRt60Value(cards.left, 0.35);
        updateRt60PediatricPanel(cards);
      });
    }

    // 2) Sag karta Pediatrik Sinif Normu kutusu ekle
    const box = document.createElement("div");
    box.id = "sudRt60PedNormV48";
    box.className = "sud-rt60-ped-box";
    cards.right.appendChild(box);

    cards.left.addEventListener("input", () => updateRt60PediatricPanel(cards), true);
    cards.left.addEventListener("change", () => updateRt60PediatricPanel(cards), true);
    cards.left.addEventListener("click", () => global.setTimeout(() => updateRt60PediatricPanel(cards), 40), true);

    updateRt60PediatricPanel(cards);
  }

  function scan() {
    mountHoodPro();
    mountRt60Pro();
  }

  function init() {
    scan();
    let tries = 0;
    const iv = global.setInterval(() => {
      tries += 1;
      scan();
      if (tries >= 12) global.clearInterval(iv);
    }, 450);
    document.addEventListener("click", () => global.setTimeout(scan, 75), true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
