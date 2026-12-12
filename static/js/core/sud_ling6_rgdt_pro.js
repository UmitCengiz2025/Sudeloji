(function (global) {
  "use strict";

  if (global.__sudLing6RgdtProV45) return;
  global.__sudLing6RgdtProV45 = true;

  const LING_PHONEMES = ["/m/", "/u/", "/a/", "/i/", "/ş/", "/s/"];
  const LING_PHONEME_IDS = { "/m/": "m", "/u/": "u", "/a/": "a", "/i/": "i", "/ş/": "sh", "/s/": "s" };
  const RGDT_TONE_FREQS = ["500 Hz", "1000 Hz", "2000 Hz", "4000 Hz"];
  const RGDT_PRACTICE_GAPS = [0, 2, 5, 10, 15, 20, 25, 30, 40];
  let lastLoggedRgdtCompositeKey = "";

  async function postClinicalTrial(payload) {
    const k2 = global.SudelojiK2Active;
    if (k2 && typeof k2.postClinicalTrial === "function") {
      return await k2.postClinicalTrial(payload);
    }
    return null;
  }

  /* =========================================================================
     BOLUM A — F6-03: LING-6 BOS DENEME (CATCH TRIAL), MESAFE (1-3 M),
               ALGILAMA vs TANIMA (TEKRAR ETTI) AYRIMI
     ========================================================================= */
  const lingState = {
    distanceM: 1,
    earMode: "Binaural",
    results: {},        // { "/m/": "detected" | "identified" | "missed" }
    catchTrueNeg: 0,    // Sessiz denemede dogru ret
    catchFalsePos: 0,   // Sessiz denemede yanlis alarm
    catchActive: false,
    queue: [],          // 6 fonem + 2 bos deneme karisik sira
    queueIdx: -1,
  };

  function findLing6Root() {
    const cards = Array.from(document.querySelectorAll(".views .card, .views section, .views div"));
    return cards.find((el) => {
      if (el.children.length > 20) return false;
      const t = (el.textContent || "").slice(0, 260);
      return /Ling\s*6\s*Seans\s*Başı/i.test(t) && el.querySelectorAll("button").length >= 12;
    }) || null;
  }

  function findLingPhonemeCard(root, phoneme) {
    const all = Array.from(root.querySelectorAll("div, article, section"));
    return all.find((el) => {
      const btns = el.querySelectorAll("button");
      if (btns.length < 3 || btns.length > 5) return false;
      const t = (el.textContent || "");
      return t.includes(phoneme) && /Algıladı/i.test(t) && /Yok/i.test(t);
    }) || null;
  }

  function updateLing6Summary(root) {
    const bar = root.querySelector("#sudLing6SummaryV45");
    if (!bar) return;

    let detected = 0;
    let identified = 0;
    let missed = 0;
    LING_PHONEMES.forEach((ph) => {
      const st = lingState.results[ph];
      if (st === "identified") { identified += 1; detected += 1; }
      else if (st === "detected") detected += 1;
      else if (st === "missed") missed += 1;
    });

    const catchTotal = lingState.catchTrueNeg + lingState.catchFalsePos;
    let relTxt = "Boş Deneme Bekleniyor";
    let relCls = "tone-muted";
    if (catchTotal > 0) {
      if (lingState.catchFalsePos === 0) {
        relTxt = `Güvenilir (0/${catchTotal} Yanlış Alarm)`;
        relCls = "tone-ok";
      } else {
        relTxt = `Dikkat: ${lingState.catchFalsePos}/${catchTotal} Yanlış Alarm!`;
        relCls = "tone-risk";
      }
    }

    const qTxt = lingState.queue.length
      ? `Sıra: ${Math.max(0, lingState.queueIdx + 1)}/${lingState.queue.length}`
      : "Serbest Mod";

    bar.innerHTML = `
      <span class="sud-l6-chip tone-info">Mesafe: ${lingState.distanceM} m · ${lingState.earMode}</span>
      <span class="sud-l6-chip tone-ok">Algılama: ${detected}/6</span>
      <span class="sud-l6-chip tone-ok">Tanıma (Tekrar): ${identified}/6</span>
      <span class="sud-l6-chip ${missed > 0 ? "tone-warn" : "tone-muted"}">Yok: ${missed}/6</span>
      <span class="sud-l6-chip ${relCls}">${relTxt}</span>
      <span class="sud-l6-chip tone-muted">${qTxt}</span>
    `;

    const catchStats = root.querySelector("#sudLingCatchStatsV45");
    if (catchStats) {
      catchStats.textContent = `Doğru Ret: ${lingState.catchTrueNeg} · Yanlış Alarm: ${lingState.catchFalsePos}`;
    }
  }

  function runSilentCatchTrial(root) {
    const strip = root.querySelector("#sudLingCatchStripV45");
    const status = root.querySelector("#sudLingCatchStatusV45");
    if (!strip || !status) return;
    lingState.catchActive = true;
    strip.classList.add("is-presenting");
    status.textContent = "Sessiz sunum aktif (0 dB — ses verilmiyor, çocuğun tepkisini gözlemleyin)...";
    global.setTimeout(() => {
      strip.classList.remove("is-presenting");
      status.textContent = "Boş deneme tamamlandı — çocuğun tepkisini işaretleyin (Doğru Ret / Yanlış Alarm).";
    }, 1250);
  }

  function openLing6SummaryModal() {
    const ctx = global.SudCaseContext?.getAll?.() || {};
    const patient = ctx.patient || (document.getElementById("patientLabel")?.value || document.getElementById("inpPatientName")?.value || "Deniz").trim();
    const caseCode = ctx.caseCode || (document.getElementById("caseCode")?.value || document.getElementById("inpCaseCode")?.value || "VK-2026-001").trim();
    const aud = ctx.audiologist || (document.getElementById("audiologistName")?.value || document.getElementById("inpAudiologist")?.value || "Ody. Öğr. Sude CENĞİZ").trim();
    const rows = LING_PHONEMES.map((ph) => {
      const st = lingState.results[ph];
      const lbl = st === "identified" ? "Tanıdı (Tekrar Etti)" : (st === "detected" ? "Yalnızca Algıladı" : (st === "missed" ? "Tepki Yok" : "Ölçülmedi"));
      return `${ph.padEnd(5, " ")} : ${lbl}`;
    }).join("\n");

    const text =
      `SUDELOJİ LİNG-6 KLİNİK DOĞRULAMA ÖZETİ\n` +
      `Tarih: ${new Date().toLocaleString("tr-TR")} | Vaka: ${caseCode} (${patient})\n` +
      `Uygulayıcı: ${aud} | Mesafe: ${lingState.distanceM} m | Kulak: ${lingState.earMode}\n` +
      `--------------------------------------------------\n` +
      `${rows}\n` +
      `--------------------------------------------------\n` +
      `Boş Deneme (Catch Trial): Doğru Ret=${lingState.catchTrueNeg}, Yanlış Alarm=${lingState.catchFalsePos}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    if (global.SudOpakModal?.alert) {
      global.SudOpakModal.alert(text, { title: "Ling-6 Klinik Özeti (Panoya Kopyalandı)", tone: "ok" });
    }
  }

  function mountLing6Pro() {
    const root = findLing6Root();
    if (!root || root.dataset.sudLing6ProV45 === "1") return;
    root.dataset.sudLing6ProV45 = "1";

    // 1) Ust klinik protokol cubugu (Mesafe 1-3 m + Kulak + Bos Denemeli Rastgele Akis)
    const protoBar = document.createElement("div");
    protoBar.id = "sudLing6ProtoBarV45";
    protoBar.className = "sud-l6-proto-bar";
    protoBar.innerHTML = `
      <div class="sud-l6-ctrl-group">
        <span class="sud-l6-lbl">Mesafe:</span>
        <button type="button" class="sud-pro-btn active" data-l6-dist="1">1 m</button>
        <button type="button" class="sud-pro-btn" data-l6-dist="2">2 m</button>
        <button type="button" class="sud-pro-btn" data-l6-dist="3">3 m</button>
      </div>
      <div class="sud-l6-ctrl-group">
        <span class="sud-l6-lbl">Kulak:</span>
        <button type="button" class="sud-pro-btn active" data-l6-ear="Binaural">Binaural</button>
        <button type="button" class="sud-pro-btn" data-l6-ear="Sağ">Sağ</button>
        <button type="button" class="sud-pro-btn" data-l6-ear="Sol">Sol</button>
      </div>
      <div class="sud-l6-ctrl-group">
        <button type="button" class="sud-pro-btn is-accent" id="sudLingRandCatchStartV45" title="6 Ling sesi + 2 rastgele boş deneme (8 adım)">Rastgele + Boş Deneme Başlat</button>
        <button type="button" class="sud-pro-btn" id="sudLingRandCatchNextV45" disabled>Sıradaki Adımı Sun</button>
        <button type="button" class="sud-pro-btn" id="sudLingSummaryBtnV45">Klinik Özet</button>
      </div>
      <div class="sud-l6-summary" id="sudLing6SummaryV45"></div>
    `;

    // Mevcut buton satirindan hemen sonra yerlestir
    const firstBtn = Array.from(root.querySelectorAll("button")).find((b) => /Rastgele\s*Sıra/i.test(b.textContent || ""));
    const toolbar = firstBtn?.parentElement;
    if (toolbar && toolbar.parentElement) {
      toolbar.insertAdjacentElement("afterend", protoBar);
    } else {
      root.insertBefore(protoBar, root.children[1] || null);
    }

    // 2) Her bir 6 fonem kartina "Tanıdı" (Identification) dugmesi ekle ve Algıladı/Yok olaylarini dinle
    let lastPhonemeCard = null;
    LING_PHONEMES.forEach((ph) => {
      const card = findLingPhonemeCard(root, ph);
      if (!card) return;
      lastPhonemeCard = card;

      const btns = Array.from(card.querySelectorAll("button"));
      const detBtn = btns.find((b) => /^Algıladı$/i.test((b.textContent || "").trim()));
      const missBtn = btns.find((b) => /^Yok$/i.test((b.textContent || "").trim()));
      if (!detBtn || !missBtn) return;

      const idBtn = document.createElement("button");
      idBtn.type = "button";
      idBtn.className = "sud-l6-id-btn";
      idBtn.textContent = "Tanıdı";
      idBtn.title = "Çocuk fonemi doğru tekrar etti / eşleştirdi (Tanıma)";
      detBtn.insertAdjacentElement("afterend", idBtn);

      const syncCardState = () => {
        const st = lingState.results[ph] || "";
        idBtn.classList.toggle("is-active", st === "identified");
        card.classList.toggle("sud-l6-identified", st === "identified");
      };

      detBtn.addEventListener("click", () => {
        lingState.results[ph] = "detected";
        syncCardState();
        updateLing6Summary(root);
      });
      missBtn.addEventListener("click", () => {
        lingState.results[ph] = "missed";
        syncCardState();
        updateLing6Summary(root);
      });
      idBtn.addEventListener("click", () => {
        lingState.results[ph] = "identified";
        const pid = LING_PHONEME_IDS[ph] || ph.replace(/\//g, "");
        // Görsel 0/6 sayacını çift/yanlış 'Algıladı' kaydı atmadan güncelle
        if (global.SudelojiK2Active && typeof global.SudelojiK2Active.markLingIdentifiedUI === "function") {
          global.SudelojiK2Active.markLingIdentifiedUI(pid);
        }
        postClinicalTrial({
          task_type: "ling6_identification",
          target_stimulus: `ling_${pid}_${lingState.distanceM}m`,
          distractors: [`dist_${lingState.distanceM}m`, `ear_${lingState.earMode}`],
          selected_stimulus: `identified_${lingState.earMode.toLowerCase()}`,
          is_correct: true,
          hint_level: 3,
        });
        syncCardState();
        updateLing6Summary(root);
      });
    });

    // 3) 6 kartin hemen altina Bos Deneme (/∅/ Catch Trial) kontrol seridi ekle
    const catchStrip = document.createElement("div");
    catchStrip.id = "sudLingCatchStripV45";
    catchStrip.className = "sud-l6-catch-strip";
    catchStrip.innerHTML = `
      <div class="sud-l6-catch-left">
        <span class="sud-l6-catch-sym">/∅/</span>
        <div>
          <div class="sud-l6-catch-title">Boş Deneme (Catch Trial · Sessiz Kontrol)</div>
          <div class="sud-l6-catch-sub" id="sudLingCatchStatusV45">Çocuğun refleksle "duydum" yanıtını elemek için ses vermeden sunun.</div>
        </div>
      </div>
      <div class="sud-l6-catch-actions">
        <button type="button" class="sud-pro-btn" id="sudLingCatchPlayV45" data-no-click-fx="1">Sessiz Sun (0 dB)</button>
        <button type="button" class="sud-pro-btn is-ok" id="sudLingCatchTnV45">Doğru Ret (Sessiz)</button>
        <button type="button" class="sud-pro-btn is-risk" id="sudLingCatchFpV45">Yanlış Alarm (+FP)</button>
        <span class="sud-l6-catch-stat" id="sudLingCatchStatsV45">Doğru Ret: 0 · Yanlış Alarm: 0</span>
      </div>
    `;

    const gridParent = lastPhonemeCard?.parentElement;
    if (gridParent && gridParent.parentElement) {
      gridParent.insertAdjacentElement("afterend", catchStrip);
    } else {
      root.appendChild(catchStrip);
    }

    // Olay baglantilari
    protoBar.querySelectorAll("[data-l6-dist]").forEach((b) => {
      b.addEventListener("click", () => {
        lingState.distanceM = Number(b.dataset.l6Dist) || 1;
        protoBar.querySelectorAll("[data-l6-dist]").forEach((x) => x.classList.toggle("active", x === b));
        updateLing6Summary(root);
      });
    });
    protoBar.querySelectorAll("[data-l6-ear]").forEach((b) => {
      b.addEventListener("click", () => {
        lingState.earMode = b.dataset.l6Ear || "Binaural";
        protoBar.querySelectorAll("[data-l6-ear]").forEach((x) => x.classList.toggle("active", x === b));
        updateLing6Summary(root);
      });
    });

    const btnRandStart = protoBar.querySelector("#sudLingRandCatchStartV45");
    const btnRandNext = protoBar.querySelector("#sudLingRandCatchNextV45");

    const presentQueueStep = () => {
      if (lingState.queueIdx < 0 || lingState.queueIdx >= lingState.queue.length) return;
      const step = lingState.queue[lingState.queueIdx];
      root.querySelectorAll(".sud-l6-focus-step").forEach((el) => el.classList.remove("sud-l6-focus-step"));
      if (step === "CATCH") {
        catchStrip.classList.add("sud-l6-focus-step");
        runSilentCatchTrial(root);
      } else {
        const card = findLingPhonemeCard(root, step);
        if (card) {
          card.classList.add("sud-l6-focus-step");
          const playBtn = Array.from(card.querySelectorAll("button")).find((b) => /^Çal$/i.test((b.textContent || "").trim()));
          if (playBtn) playBtn.click();
        }
      }
      updateLing6Summary(root);
    };

    btnRandStart.addEventListener("click", () => {
      const pool = [...LING_PHONEMES, "CATCH", "CATCH"];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      lingState.queue = pool;
      lingState.queueIdx = 0;
      btnRandNext.disabled = false;
      btnRandNext.textContent = "Sıradaki Adım (2/8)";
      presentQueueStep();
    });

    btnRandNext.addEventListener("click", () => {
      if (!lingState.queue.length) return;
      lingState.queueIdx += 1;
      if (lingState.queueIdx >= lingState.queue.length) {
        btnRandNext.disabled = true;
        btnRandNext.textContent = "8/8 Tur Tamamlandı";
        root.querySelectorAll(".sud-l6-focus-step").forEach((el) => el.classList.remove("sud-l6-focus-step"));
        updateLing6Summary(root);
        return;
      }
      btnRandNext.textContent = `Sıradaki Adım (${Math.min(lingState.queue.length, lingState.queueIdx + 2)}/${lingState.queue.length})`;
      presentQueueStep();
    });

    protoBar.querySelector("#sudLingSummaryBtnV45").addEventListener("click", openLing6SummaryModal);
    catchStrip.querySelector("#sudLingCatchPlayV45").addEventListener("click", () => runSilentCatchTrial(root));
    catchStrip.querySelector("#sudLingCatchTnV45").addEventListener("click", () => {
      lingState.catchTrueNeg += 1;
      postClinicalTrial({
        task_type: "ling6_catch_tn",
        target_stimulus: `ling_catch_${lingState.distanceM}m`,
        distractors: [`dist_${lingState.distanceM}m`, `ear_${lingState.earMode}`],
        selected_stimulus: `dogru_ret_${lingState.earMode.toLowerCase()}`,
        is_correct: true,
        hint_level: 3,
      });
      updateLing6Summary(root);
    });
    catchStrip.querySelector("#sudLingCatchFpV45").addEventListener("click", () => {
      lingState.catchFalsePos += 1;
      postClinicalTrial({
        task_type: "ling6_catch_fp",
        target_stimulus: `ling_catch_${lingState.distanceM}m`,
        distractors: [`dist_${lingState.distanceM}m`, `ear_${lingState.earMode}`],
        selected_stimulus: `yanlis_alarm_${lingState.earMode.toLowerCase()}`,
        is_correct: false,
        hint_level: 3,
      });
      updateLing6Summary(root);
    });

    // Karti Sifirla kancasi
    const resetBtn = Array.from(root.querySelectorAll("button")).find((b) => /Kartı\s*Sıfırla/i.test(b.textContent || ""));
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        lingState.results = {};
        lingState.catchTrueNeg = 0;
        lingState.catchFalsePos = 0;
        lingState.queue = [];
        lingState.queueIdx = -1;
        btnRandNext.disabled = true;
        btnRandNext.textContent = "Sıradaki Adımı Sun";
        root.querySelectorAll(".sud-l6-id-btn.is-active").forEach((x) => x.classList.remove("is-active"));
        root.querySelectorAll(".sud-l6-identified, .sud-l6-focus-step").forEach((x) => {
          x.classList.remove("sud-l6-identified", "sud-l6-focus-step");
        });
        updateLing6Summary(root);
      });
    }

    updateLing6Summary(root);
  }

  /* =========================================================================
     BOLUM B — F6-04: RGDT STANDART KEITH BILESIK HESABI (500-4000 HZ,
               GENIS BANT TIK AYRI) + 0-40 MS SIRALI ALISTIRMA TURU
     ========================================================================= */
  let rgdtPracticeCtx = null;
  const rgdtPractice = {
    active: false,
    stepIdx: 0,
    answers: [], // { gapMs, saidDouble }
  };

  function playRgdtPracticePair(gapMs, earMode) {
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    if (!rgdtPracticeCtx) rgdtPracticeCtx = new AC();
    if (rgdtPracticeCtx.state === "suspended") rgdtPracticeCtx.resume().catch(() => {});

    const ctx = rgdtPracticeCtx;
    const now = ctx.currentTime + 0.03;
    const toneDur = 0.017; // Keith standardi: 17 ms saf ses darbesi
    const ramp = 0.002;    // 2 ms yumusak yukselis/dusus
    const gapSec = Math.max(0, Number(gapMs)) / 1000;

    const panner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = earMode === "Sağ" ? 1 : (earMode === "Sol" ? -1 : 0);
      panner.connect(ctx.destination);
    }
    const dest = panner || ctx.destination;

    const fireBurst = (t0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 1000;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.24, t0 + ramp);
      gain.gain.setValueAtTime(0.24, t0 + toneDur - ramp);
      gain.gain.linearRampToValueAtTime(0.0001, t0 + toneDur);
      osc.connect(gain).connect(dest);
      osc.start(t0);
      osc.stop(t0 + toneDur + 0.004);
    };

    fireBurst(now);
    fireBurst(now + toneDur + gapSec);
  }

  function findRgdtCards() {
    const cards = Array.from(document.querySelectorAll(".views .card"));
    const left = cards.find((c) => /RGDT\s*Zamansal\s*Boşluk/i.test((c.textContent || "").slice(0, 260)));
    const right = cards.find((c) => /Bileşik\s*RGDT\s*Eşiği/i.test((c.textContent || "").slice(0, 260)));
    return left && right ? { left, right } : null;
  }

  function getActiveRgdtEar(leftCard) {
    const b = Array.from(leftCard.querySelectorAll("button")).find(
      (x) => (x.classList.contains("active") || x.getAttribute("aria-pressed") === "true") && /^(Binaural|Sağ|Sol)$/i.test((x.textContent || "").trim())
    );
    return b ? (b.textContent || "").trim() : "Binaural";
  }

  function parseMsValue(txt) {
    const s = String(txt || "").trim();
    if (!s || s === "—" || s === "-") return null;
    if (/>\s*40/.test(s)) return 45;
    const m = s.match(/(\d+(?:[.,]\d+)?)/);
    return m ? Number(m[1].replace(",", ".")) : null;
  }

  // Standart Keith RGDT Bilesik Hesabi: SADECE 500, 1000, 2000, 4000 Hz ortalamasi (Tik HARIC!)
  function syncRgdtKeithComposite(cards) {
    const table = cards.right.querySelector("table");
    const strip = cards.right.querySelector("#sudRgdtKeithStripV45");
    if (!table || !strip) return;

    const toneVals = [];
    let clickVal = null;
    let zeroFail = 0;
    let over40Count = 0;

    Array.from(table.querySelectorAll("tbody tr, tr")).forEach((tr) => {
      const tds = Array.from(tr.querySelectorAll("td"));
      if (tds.length < 3) return;
      const stim = (tds[0].textContent || "").trim();
      const thVal = parseMsValue(tds[2].textContent);
      const zeroTxt = tds[3] ? (tds[3].textContent || "").trim() : "";
      if (/hatalı|yanlış|2\s*ses|başarısız|fail/i.test(zeroTxt)) zeroFail += 1;

      if (RGDT_TONE_FREQS.includes(stim)) {
        if (thVal !== null) {
          toneVals.push(thVal);
          if (thVal > 40) over40Count += 1;
        }
      } else if (/Geniş\s*Bant\s*Tık/i.test(stim)) {
        clickVal = thVal;
      }
    });

    const composite = toneVals.length
      ? Math.round((toneVals.reduce((a, b) => a + b, 0) / toneVals.length) * 10) / 10
      : null;

    // Sag karttaki "Bileşik RGDT" KPI kutusunu Keith 4-frekans standardina esitle
    const kpiBoxes = Array.from(cards.right.querySelectorAll("div")).filter(
      (d) => d.children.length >= 2 && /Bileşik\s*RGDT/i.test(d.children[0]?.textContent || "")
    );
    if (kpiBoxes.length && composite !== null) {
      const valEl = kpiBoxes[0].children[1];
      const nextTxt = over40Count > 0 ? `> 40 ms` : `${composite} ms`;
      if (valEl && valEl.textContent.trim() !== nextTxt) {
        valEl.textContent = nextTxt;
      }
    }

    let normTxt = "4 saf ses frekansı (500–4k Hz) bekleniyor";
    let normCls = "tone-muted";
    if (composite !== null) {
      if (over40Count > 0 || composite > 40) {
        normTxt = "Genişletilmiş RGDT (> 40 ms) Önerilir";
        normCls = "tone-risk";
      } else if (composite <= 20) {
        normTxt = "Normal Zamansal Çözünürlük (≤ 20 ms)";
        normCls = "tone-ok";
      } else {
        normTxt = "Zamansal İşlemleme Riski (> 20 ms)";
        normCls = "tone-warn";
      }
    }

    const clickStr = clickVal !== null ? (clickVal > 40 ? "> 40 ms" : `${clickVal} ms`) : "—";
    const zeroCls = zeroFail > 0 ? "tone-risk" : "tone-ok";
    const zeroStr = zeroFail > 0 ? `0 ms Kontrol: ${zeroFail} Uyarı` : "0 ms Kontrol: Temiz";

    strip.innerHTML = `
      <span class="sud-l6-chip tone-info"><strong>Keith Bileşik (500–4k Hz):</strong> ${composite !== null ? `${composite} ms` : "—"} (${toneVals.length}/4)</span>
      <span class="sud-l6-chip tone-muted">Geniş Bant Tık (Ayrı): ${clickStr}</span>
      <span class="sud-l6-chip ${normCls}">${normTxt}</span>
      <span class="sud-l6-chip ${zeroCls}">${zeroStr}</span>
    `;

    // 4 saf ses (500-4000 Hz) tamamlandiginda Keith bilesik skorunu /api/trials kaydina dus (tekrar etmeden)
    if (toneVals.length === 4 && composite !== null) {
      const compKey = `${toneVals.join(",")}|${clickStr}|${zeroFail}`;
      if (compKey !== lastLoggedRgdtCompositeKey) {
        lastLoggedRgdtCompositeKey = compKey;
        const isNormal = over40Count === 0 && composite <= 20;
        postClinicalTrial({
          task_type: "rgdt_composite",
          target_stimulus: "rgdt_keith_500_4000hz",
          distractors: [`click_${clickStr}`, `zero_fail_${zeroFail}`],
          duration_ms: Math.round(composite),
          selected_stimulus: over40Count > 0 ? ">40ms" : `${composite}ms`,
          is_correct: isNormal,
          hint_level: 3,
        });
      }
    }
  }

  function mountRgdtPro() {
    const cards = findRgdtCards();
    if (!cards || cards.left.dataset.sudRgdtProV45 === "1") return;
    cards.left.dataset.sudRgdtProV45 = "1";

    // 1) Sol karta "▶ Alıştırma (0→40 ms)" butonu + gomulu siralama alistirma paneli ekle
    const startRandBtn = Array.from(cards.left.querySelectorAll("button")).find((b) => /Rastgele\s*9\s*Deneme/i.test(b.textContent || ""));
    if (startRandBtn && !cards.left.querySelector("#sudRgdtPracticeBtnV45")) {
      const pBtn = document.createElement("button");
      pBtn.id = "sudRgdtPracticeBtnV45";
      pBtn.type = "button";
      pBtn.className = "btn";
      pBtn.textContent = "▶ Alıştırma (0→40 ms)";
      pBtn.title = "Keith RGDT Alt Test 1: 1000 Hz artan sırada (0–40 ms) alıştırma turu (tabloyu etkilemez)";
      startRandBtn.insertAdjacentElement("afterend", pBtn);

      const box = document.createElement("div");
      box.id = "sudRgdtPracticeBoxV45";
      box.className = "sud-rgdt-prac-box";
      box.style.display = "none";
      box.innerHTML = `
        <div class="sud-rgdt-prac-head">
          <strong>Keith Alt Test 1 · 1000 Hz Sıralı Alıştırma (0 → 40 ms)</strong>
          <span id="sudRgdtPracStepV45">Adım 1/9 · 0 ms</span>
          <button type="button" class="sud-pro-btn" id="sudRgdtPracCloseV45">Kapat</button>
        </div>
        <div class="sud-rgdt-prac-fb" id="sudRgdtPracFbV45">Çocuğa 1 ses ile 2 ses arasındaki farkı öğretmek için "Çal" ile başlayın (klinik tabloya yazılmaz).</div>
        <div class="sud-rgdt-prac-btns">
          <button type="button" class="sud-pro-btn is-accent" id="sudRgdtPracPlayV45" data-no-click-fx="1">▶ Sesi Çal</button>
          <button type="button" class="sud-pro-btn" id="sudRgdtPracOneV45">1 Ses (Tek)</button>
          <button type="button" class="sud-pro-btn" id="sudRgdtPracTwoV45">2 Ses (Çift)</button>
          <button type="button" class="sud-pro-btn is-ok" id="sudRgdtPracGoRealV45" style="margin-left:auto;">Gerçek Teste Geç</button>
        </div>
      `;

      const rowParent = startRandBtn.parentElement;
      if (rowParent && rowParent.parentElement) {
        rowParent.insertAdjacentElement("afterend", box);
      } else {
        cards.left.appendChild(box);
      }

      const stepLbl = box.querySelector("#sudRgdtPracStepV45");
      const fbLbl = box.querySelector("#sudRgdtPracFbV45");

      const refreshPracUI = () => {
        const g = RGDT_PRACTICE_GAPS[rgdtPractice.stepIdx] ?? 40;
        stepLbl.textContent = `Adım ${Math.min(rgdtPractice.stepIdx + 1, RGDT_PRACTICE_GAPS.length)}/${RGDT_PRACTICE_GAPS.length} · ${g} ms`;
      };

      const recordPracticeAns = (saidDouble) => {
        const g = RGDT_PRACTICE_GAPS[rgdtPractice.stepIdx];
        rgdtPractice.answers.push({ gapMs: g, saidDouble });
        if (g === 0) {
          fbLbl.textContent = saidDouble
            ? "0 ms tek sestir; isterseniz tekrar dinletip '1 Ses' kavramını pekiştirin."
            : "0 ms doğru (1 Ses). Sonraki artan boşluğa geçildi.";
        } else if (saidDouble) {
          fbLbl.textContent = `${g} ms boşlukta 2 ayrı ses ayırt edildi! İsterseniz devam edin veya doğrudan 'Gerçek Teste Geç' deyin.`;
        } else {
          fbLbl.textContent = `${g} ms tek ses olarak algılandı; bir sonraki daha geniş boşluk hazır.`;
        }

        if (rgdtPractice.stepIdx < RGDT_PRACTICE_GAPS.length - 1) {
          rgdtPractice.stepIdx += 1;
          refreshPracUI();
          playRgdtPracticePair(RGDT_PRACTICE_GAPS[rgdtPractice.stepIdx], getActiveRgdtEar(cards.left));
        } else {
          const firstTwo = rgdtPractice.answers.find((a) => a.gapMs > 0 && a.saidDouble);
          fbLbl.textContent = firstTwo
            ? `Alıştırma tamamlandı (ilk çift ses algısı: ${firstTwo.gapMs} ms). Şimdi 'Gerçek Teste Geç' ile rastgele 9 denemeyi başlatabilirsiniz.`
            : "Alıştırma 0–40 ms tamamlandı. 'Gerçek Teste Geç' ile standart rastgele teste başlayabilirsiniz.";
        }
      };

      pBtn.addEventListener("click", () => {
        rgdtPractice.active = !rgdtPractice.active;
        box.style.display = rgdtPractice.active ? "grid" : "none";
        if (rgdtPractice.active) {
          rgdtPractice.stepIdx = 0;
          rgdtPractice.answers = [];
          refreshPracUI();
          fbLbl.textContent = "Adım 1/9 (0 ms — tek ses referansı) çalındı. Çocuğun yanıtını işaretleyin.";
          playRgdtPracticePair(0, getActiveRgdtEar(cards.left));
        }
      });

      box.querySelector("#sudRgdtPracCloseV45").addEventListener("click", () => {
        rgdtPractice.active = false;
        box.style.display = "none";
      });
      box.querySelector("#sudRgdtPracPlayV45").addEventListener("click", () => {
        const g = RGDT_PRACTICE_GAPS[rgdtPractice.stepIdx] ?? 0;
        playRgdtPracticePair(g, getActiveRgdtEar(cards.left));
      });
      box.querySelector("#sudRgdtPracOneV45").addEventListener("click", () => recordPracticeAns(false));
      box.querySelector("#sudRgdtPracTwoV45").addEventListener("click", () => recordPracticeAns(true));
      box.querySelector("#sudRgdtPracGoRealV45").addEventListener("click", () => {
        rgdtPractice.active = false;
        box.style.display = "none";
        startRandBtn.click();
      });
    }

    // 2) Sag karta Keith 4-Frekans Bilesik Dogrulama Seridi ekle
    if (!cards.right.querySelector("#sudRgdtKeithStripV45")) {
      const strip = document.createElement("div");
      strip.id = "sudRgdtKeithStripV45";
      strip.className = "sud-l6-summary";
      const table = cards.right.querySelector("table");
      if (table && table.parentElement) {
        table.parentElement.insertBefore(strip, table);
      } else {
        cards.right.appendChild(strip);
      }
      syncRgdtKeithComposite(cards);

      if (table && typeof global.MutationObserver === "function") {
        new MutationObserver(() => syncRgdtKeithComposite(cards)).observe(table, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      }
    }
  }

  function scan() {
    mountLing6Pro();
    mountRgdtPro();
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

  global.SudLing6RgdtPro = {
    getLing6State: () => ({ ...lingState }),
    openLing6SummaryModal,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
