(function (global) {
  "use strict";

  // F6-09: LittlEARS (35 madde), IT-MAIS (10 madde), PEACH (13 madde: 2 kullanim + 6 Sessiz + 5 Gurultulu)
  const LITTLEARS_ITEMS = [
    "Çocuğunuz tanıdık bir sese tepki veriyor mu?",
    "Çocuğunuz konuşan kişiyi dinliyor mu?",
    "Çocuğunuz bir ses duyduğunda başını sesin kaynağına çeviriyor mu?",
    "Çocuğunuz müzik veya ses çıkaran oyuncaklara ilgi gösteriyor mu?",
    "Çocuğunuz odada göremediği konuşan kişiyi arıyor mu?",
    "Çocuğunuz radyodan, televizyondan veya hoparlörden gelen müziği dinliyor mu?",
    "Çocuğunuz uzaktan gelen seslere tepki veriyor mu?",
    "Çocuğunuz siz konuştuğunuzda ağlamayı bırakıp sakinleşiyor mu?",
    "Çocuğunuz ses tonunuzdaki kızgınlık veya sevgiyi ayırt ediyor mu?",
    "Çocuğunuz günlük rutin sesleri (kapı zili, su sesi vb.) tanıyor mu?",
    "Çocuğunuz adını söylediğinizde size bakıyor mu?",
    "Çocuğunuz konuşmanıza ses çıkararak (babıldama) karşılık veriyor mu?",
    "Çocuğunuz ritmik tekerleme veya ninnilere tepki veriyor mu?",
    "Çocuğunuz 'hayır' veya 'dur' uyarısını ses tonuyla anlıyor mu?",
    "Çocuğunuz ev içindeki belirli seslerin (köpek, araba vb.) neye ait olduğunu biliyor mu?",
    "Çocuğunuz basit sesleri veya heceleri (ba-ba, ma-ma) taklit ediyor mu?",
    "Çocuğunuz 'gel', 'ver' gibi basit sözlü komutları jest olmadan anlıyor mu?",
    "Çocuğunuz tanıdık bir nesnenin adı söylendiğinde ona bakıyor veya gösteriyor mu?",
    "Çocuğunuz müzik duyduğunda sallanıyor veya ritim tutuyor mu?",
    "Çocuğunuz kısa sorulara ('Nerede?') sesle veya işaretle yanıt veriyor mu?",
    "Çocuğunuz çevresel sesleri duyduğunda bunu size gösteriyor veya bildiriyor mu?",
    "Çocuğunuz iki farklı sesli oyuncağı sesinden ayırt ediyor mu?",
    "Çocuğunuz sevdiği şarkı veya ses başladığında gülümsüyor/heyecanlanıyor mu?",
    "Çocuğunuz arkasından seslenildiğinde dönüp bakıyor mu?",
    "Çocuğunuz hayvan veya taşıt seslerini taklit ediyor mu?",
    "Çocuğunuz 'topu getir' gibi tek basamaklı sözlü yönergeleri yerine getiriyor mu?",
    "Çocuğunuz vücut bölümlerinin ('burnun nerede?') adını duyunca gösteriyor mu?",
    "Çocuğunuz telefon veya görüntülü görüşmeden gelen tanıdık sesi tanıyor mu?",
    "Çocuğunuz iki kelimelik basit ifadeleri ('anne gel', 'su ver') anlıyor mu?",
    "Çocuğunuz tanıdık kelimeleri duyduğunda tekrarlamaya çalışıyor mu?",
    "Çocuğunuz gürültülü bir ortamda bile seslendiğinizde tepki veriyor mu?",
    "Çocuğunuz resim kitabında adı söylenen nesneyi işaret ediyor mu?",
    "Çocuğunuz iki aşamalı basit sözlü yönergeleri ('kitabı al ve masaya koy') izliyor mu?",
    "Çocuğunuz kısa hikaye veya konuşmaları dikkatle dinliyor mu?",
    "Çocuğunuz günlük konuşmada yeni kelimeleri işiterek kendiliğinden öğreniyor mu?",
  ];

  const ITMAIS_ITEMS = [
    { q: "1. İşitme cihazı/implant takılıyken çocuğun ses çıkarması (vokalizasyon) artıyor mu?", dim: "bonding" },
    { q: "2. Çocuk cihazını gün boyunca isteyerek takıyor ve çıkınca/pili bitince fark ediyor mu?", dim: "bonding" },
    { q: "3. Sessiz ortamda çocuğun adına kendiliğinden tepki verme sıklığı nedir?", dim: "detection" },
    { q: "4. Gürültülü ortamda çocuğun adına kendiliğinden tepki verme sıklığı nedir?", dim: "detection" },
    { q: "5. Evdeki günlük çevresel seslere (kapı, telefon, su) kendiliğinden dikkat ediyor mu?", dim: "detection" },
    { q: "6. Yeni veya alışılmadık ortamlardaki seslere kendiliğinden tepki veriyor mu?", dim: "detection" },
    { q: "7. Günlük rutinlerde (banyo, yemek) sesli ipuçlarını görsel ipucu olmadan anlıyor mu?", dim: "meaning" },
    { q: "8. İki farklı konuşmacının sesini (ör. anne ve baba) sesinden ayırt ediyor mu?", dim: "meaning" },
    { q: "9. Konuşma sesleri ile konuşma dışı sesleri (oyuncak, kapı) birbirinden ayırıyor mu?", dim: "meaning" },
    { q: "10. Ses tonundaki duygusal anlamı (mutlu, kızgın, şaşkın) yüz ifadesi görmeden anlıyor mu?", dim: "meaning" },
  ];

  const PEACH_ITEMS = [
    { q: "1. Çocuk işitme cihazını / implantını günlük düzenli kullanıyor mu?", grp: "usage" },
    { q: "2. Çocuk yüksek seslerden rahatsız olmadan cihazını takabiliyor mu?", grp: "usage" },
    { q: "3. Sessiz ortamda çocuk seslenildiğinde yanıt veriyor mu?", grp: "quiet" },
    { q: "4. Sessiz ortamda basit sözlü yönergeleri yerine getiriyor mu?", grp: "quiet" },
    { q: "5. Sessiz ortamda tanıdık bir kişinin anlattığı hikayeyi/konuşmayı takip ediyor mu?", grp: "quiet" },
    { q: "6. Sessiz ortamda konuşmaya uygun sözlü/işitsel tepki veriyor mu?", grp: "quiet" },
    { q: "7. Sessiz ortamda çevresel sesleri (zil, köpek, araç) tanıyıp anlamlandırıyor mu?", grp: "quiet" },
    { q: "8. Sessiz ortamda telefon/hoparlör üzerinden gelen tanıdık sesi anlıyor mu?", grp: "quiet" },
    { q: "9. Gürültülü ortamda (park, kalabalık) adına seslenildiğinde tepki veriyor mu?", grp: "noise" },
    { q: "10. Gürültülü ortamda basit yönergeleri anlayıp uyguluyor mu?", grp: "noise" },
    { q: "11. Arka planda televizyon/konuşma varken sizinle sohbeti sürdürebiliyor mu?", grp: "noise" },
    { q: "12. Araç içinde veya dış mekan gürültüsünde konuşmayı ayırt edebiliyor mu?", grp: "noise" },
    { q: "13. Gürültülü ortamda birden fazla kişinin konuşmasını takip edebiliyor mu?", grp: "noise" },
  ];

  const LIKERT_LABELS = ["0: Hiç (0%)", "1: Nadiren (25%)", "2: Bazen (50%)", "3: Sıkça (75%)", "4: Her zaman (100%)"];
  const SCALE_META = {
    littlears: { label: "LittlEARS", color: "#a78bfa", max: 35 },
    itmais:    { label: "IT-MAIS",   color: "#38bdf8", max: 40 },
    peach:     { label: "PEACH",     color: "#f59e0b", max: 44 }, // 11 dinleme maddesi (6 sessiz + 5 gurultulu) * 4
  };

  let activeScale = "littlears";
  let savedScales = [];
  let littlearsVals = new Array(LITTLEARS_ITEMS.length).fill(0);
  let itmaisVals = new Array(ITMAIS_ITEMS.length).fill(0);
  let peachVals = new Array(PEACH_ITEMS.length).fill(0);

  function getDefaultCaseCode() {
    try {
      const ctx = global.SudCaseContext?.get?.();
      if (ctx && ctx.caseCode) return ctx.caseCode;
    } catch {}
    try {
      const raw = JSON.parse(localStorage.getItem("sudeloji_k1_history_v1") || "{}");
      const last = Array.isArray(raw.trials) && raw.trials.length ? raw.trials[raw.trials.length - 1] : null;
      if (last && last.case_code) return String(last.case_code).trim().toUpperCase();
    } catch {}
    return "VK-2026-001";
  }

  function computeLittlearsNorm(ageMonths) {
    const a = Number(ageMonths);
    if (!Number.isFinite(a) || a <= 0) return null;
    // LittlEARS 0-24 ay yayinlanmis referans kritik/beklenen esik egilimi
    if (a <= 3) return 4;
    if (a <= 6) return 10;
    if (a <= 9) return 16;
    if (a <= 12) return 21;
    if (a <= 15) return 25;
    if (a <= 18) return 28;
    if (a <= 21) return 30;
    return 32;
  }

  function computeActiveScores() {
    if (activeScale === "littlears") {
      const raw = littlearsVals.reduce((s, v) => s + (v ? 1 : 0), 0);
      const max = LITTLEARS_ITEMS.length;
      const pct = Math.round((raw / max) * 1000) / 10;
      const ageEl = document.getElementById("scaleAgeMonths");
      const norm = computeLittlearsNorm(ageEl ? ageEl.value : null);
      return {
        raw, max, pct,
        subscores: { norm_expected: norm, meets_norm: norm !== null ? raw >= norm : null },
        items: [...littlearsVals],
        summaryText: `LittlEARS: ${raw} / ${max} (%${pct})` + (norm !== null ? ` · Yaş Beklenen: ≥ ${norm}` : ""),
      };
    }
    if (activeScale === "itmais") {
      const raw = itmaisVals.reduce((s, v) => s + Number(v || 0), 0);
      const max = ITMAIS_ITEMS.length * 4;
      const pct = Math.round((raw / max) * 1000) / 10;
      const bonding = itmaisVals[0] + itmaisVals[1];
      const detection = itmaisVals[2] + itmaisVals[3] + itmaisVals[4] + itmaisVals[5];
      const meaning = itmaisVals[6] + itmaisVals[7] + itmaisVals[8] + itmaisVals[9];
      return {
        raw, max, pct,
        subscores: {
          bonding_pct: Math.round((bonding / 8) * 1000) / 10,
          detection_pct: Math.round((detection / 16) * 1000) / 10,
          meaning_pct: Math.round((meaning / 16) * 1000) / 10,
        },
        items: [...itmaisVals],
        summaryText: `IT-MAIS: ${raw} / ${max} (%${pct}) · Bağlanma %${Math.round((bonding / 8) * 100)} · Algılama %${Math.round((detection / 16) * 100)} · Anlam %${Math.round((meaning / 16) * 100)}`,
      };
    }
    // PEACH: Sessiz (6 madde, max 24) + Gurultulu (5 madde, max 20) -> Toplam 44
    let quietRaw = 0, noiseRaw = 0, usageRaw = 0;
    PEACH_ITEMS.forEach((it, idx) => {
      const v = Number(peachVals[idx] || 0);
      if (it.grp === "quiet") quietRaw += v;
      else if (it.grp === "noise") noiseRaw += v;
      else usageRaw += v;
    });
    const raw = quietRaw + noiseRaw;
    const max = 44;
    const pct = Math.round((raw / max) * 1000) / 10;
    const quietPct = Math.round((quietRaw / 24) * 1000) / 10;
    const noisePct = Math.round((noiseRaw / 20) * 1000) / 10;
    const usagePct = Math.round((usageRaw / 8) * 1000) / 10;
    return {
      raw, max, pct,
      subscores: { quiet_pct: quietPct, noise_pct: noisePct, usage_pct: usagePct },
      items: [...peachVals],
      summaryText: `PEACH Genel: %${pct} (${raw}/${max}) · Sessiz: %${quietPct} · Gürültülü: %${noisePct} · Kullanım: %${usagePct}`,
    };
  }

  function renderForm() {
    const host = document.getElementById("scaleItemsHost");
    if (!host) return;
    host.innerHTML = "";

    if (activeScale === "littlears") {
      LITTLEARS_ITEMS.forEach((txt, idx) => {
        const row = document.createElement("div");
        row.className = "scale-item-row";
        row.innerHTML = `
          <span class="scale-item-q"><strong>${idx + 1}.</strong> ${txt}</span>
          <div class="scale-yn">
            <button type="button" class="sud-btn${littlearsVals[idx] === 1 ? " is-active" : ""}" data-v="1">Evet (1)</button>
            <button type="button" class="sud-btn${littlearsVals[idx] === 0 ? " is-active" : ""}" data-v="0">Hayır (0)</button>
          </div>
        `;
        row.querySelectorAll("button").forEach((b) => {
          b.addEventListener("click", () => {
            littlearsVals[idx] = Number(b.dataset.v);
            row.querySelectorAll("button").forEach((x) => x.classList.toggle("is-active", x === b));
            updateLivePreview();
          });
        });
        host.appendChild(row);
      });
    } else if (activeScale === "itmais") {
      ITMAIS_ITEMS.forEach((it, idx) => {
        const row = document.createElement("div");
        row.className = "scale-item-row";
        row.innerHTML = `
          <span class="scale-item-q">${it.q}</span>
          <select class="scale-sel" aria-label="IT-MAIS Madde ${idx + 1}">
            ${LIKERT_LABELS.map((lbl, v) => `<option value="${v}"${itmaisVals[idx] === v ? " selected" : ""}>${lbl}</option>`).join("")}
          </select>
        `;
        row.querySelector("select").addEventListener("change", (e) => {
          itmaisVals[idx] = Number(e.target.value);
          updateLivePreview();
        });
        host.appendChild(row);
      });
    } else {
      PEACH_ITEMS.forEach((it, idx) => {
        const tag = it.grp === "quiet" ? "Sessiz" : (it.grp === "noise" ? "Gürültülü" : "Kullanım");
        const row = document.createElement("div");
        row.className = "scale-item-row";
        row.innerHTML = `
          <span class="scale-item-q"><span class="scale-tag">${tag}</span> ${it.q}</span>
          <select class="scale-sel" aria-label="PEACH Madde ${idx + 1}">
            ${LIKERT_LABELS.map((lbl, v) => `<option value="${v}"${peachVals[idx] === v ? " selected" : ""}>${lbl}</option>`).join("")}
          </select>
        `;
        row.querySelector("select").addEventListener("change", (e) => {
          peachVals[idx] = Number(e.target.value);
          updateLivePreview();
        });
        host.appendChild(row);
      });
    }
    updateLivePreview();
  }

  function updateLivePreview() {
    const sc = computeActiveScores();
    const el = document.getElementById("scaleLiveScore");
    if (el) el.textContent = sc.summaryText;
  }

  function drawCombinedTimelineChart(k1Sessions, scales) {
    const canvas = document.getElementById("scalesTimelineCanvas");
    if (!canvas) return;
    const dpr = global.devicePixelRatio || 1;
    const w = canvas.clientWidth || 720;
    const h = canvas.clientHeight || 230;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const padL = 44, padR = 24, padT = 24, padB = 30;
    const pw = w - padL - padR, ph = h - padT - padB;

    // Izgara (%0 - %100)
    ctx.strokeStyle = "rgba(148,163,184,0.16)";
    ctx.font = "10.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#8aa0b8";
    [0, 25, 50, 75, 100].forEach((pct) => {
      const y = padT + ((100 - pct) / 100) * ph;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.stroke();
      ctx.fillText(`%${pct}`, 4, y + 4);
    });

    // Ortak zaman cizelgesi noktalarini topla
    const k1Pts = (k1Sessions || []).map((s, idx) => ({
      ts: Date.parse(s.ts || s.ended_at || s.started_at || "") || (Date.now() - ((k1Sessions.length - idx) * 86400000)),
      acc: Number(s.accuracy_pct || 0),
      rt: Number(s.avg_rt_ms || 0),
    }));
    const scalePts = (scales || []).map((r, idx) => ({
      ts: Date.parse(r.assessed_at || r.created_at || "") || (Date.now() + idx * 1000),
      type: r.scale_type,
      pct: Number(r.score_pct || 0),
    }));

    const allTs = [...k1Pts.map((p) => p.ts), ...scalePts.map((p) => p.ts)];
    if (!allTs.length) {
      ctx.fillStyle = "#8aa0b8";
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.fillText("K1 oturumu veya LittlEARS / IT-MAIS / PEACH ölçeği kaydedildiğinde boylamsal eğri burada çizilir.", padL + 12, padT + ph / 2);
      return;
    }

    const minTs = Math.min(...allTs);
    const maxTs = Math.max(...allTs);
    const span = Math.max(1, maxTs - minTs);
    const xOf = (ts) => allTs.length === 1 || maxTs === minTs ? padL + pw / 2 : padL + ((ts - minTs) / span) * pw;
    const yOf = (pct) => padT + ((100 - Math.max(0, Math.min(100, pct))) / 100) * ph;

    // 1) K1 Basari % serisi (yesil) + K1 RT (normalize turuncu kesikli)
    if (k1Pts.length) {
      k1Pts.sort((a, b) => a.ts - b.ts);
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      k1Pts.forEach((p, i) => {
        const x = xOf(p.ts), y = yOf(p.acc);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      k1Pts.forEach((p) => {
        ctx.fillStyle = "#34d399";
        ctx.beginPath(); ctx.arc(xOf(p.ts), yOf(p.acc), 4, 0, Math.PI * 2); ctx.fill();
      });

      const maxRt = Math.max(2500, ...k1Pts.map((p) => p.rt));
      ctx.strokeStyle = "#e69a68";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      k1Pts.forEach((p, i) => {
        const x = xOf(p.ts), y = padT + (1 - Math.min(1, p.rt / maxRt)) * ph;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2) Pediatrik olcek serileri (LittlEARS, IT-MAIS, PEACH)
    ["littlears", "itmais", "peach"].forEach((st) => {
      const pts = scalePts.filter((p) => p.type === st).sort((a, b) => a.ts - b.ts);
      if (!pts.length) return;
      const col = SCALE_META[st].color;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const x = xOf(p.ts), y = yOf(p.pct);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      pts.forEach((p) => {
        const x = xOf(p.ts), y = yOf(p.pct);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.rect(x - 4, y - 4, 8, 8); ctx.fill();
      });
    });

    // Alt tarih etiketleri
    ctx.fillStyle = "#8aa0b8";
    ctx.font = "10px ui-monospace, Consolas, monospace";
    ctx.fillText(new Date(minTs).toLocaleDateString("tr-TR"), padL, h - 8);
    if (maxTs > minTs) {
      const endLbl = new Date(maxTs).toLocaleDateString("tr-TR");
      ctx.fillText(endLbl, padL + pw - 62, h - 8);
    }

    // Ust lejant
    const legend = [
      ["K1 Başarı %", "#34d399"],
      ["K1 Tepki (RT)", "#e69a68"],
      ["LittlEARS", "#a78bfa"],
      ["IT-MAIS", "#38bdf8"],
      ["PEACH", "#f59e0b"],
    ];
    let lx = padL;
    ctx.font = "10.5px Segoe UI, sans-serif";
    legend.forEach(([lbl, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(lx, 6, 9, 9);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(lbl, lx + 13, 14);
      lx += ctx.measureText(lbl).width + 26;
    });
  }

  function renderSavedTable() {
    const tbody = document.getElementById("scalesTbody");
    if (!tbody) return;
    if (!savedScales.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="color:var(--muted);text-align:center;">Henüz kayıtlı LittlEARS, IT-MAIS veya PEACH ölçeği yok.</td></tr>';
      return;
    }
    tbody.innerHTML = "";
    savedScales.slice().reverse().forEach((r) => {
      const sub = r.subscores || {};
      let detail = "—";
      if (r.scale_type === "peach") {
        detail = `Sessiz: %${sub.quiet_pct ?? "—"} · Gürültülü: %${sub.noise_pct ?? "—"}`;
      } else if (r.scale_type === "itmais") {
        detail = `Bağl: %${sub.bonding_pct ?? "—"} · Algı: %${sub.detection_pct ?? "—"} · Anlam: %${sub.meaning_pct ?? "—"}`;
      } else if (r.scale_type === "littlears" && sub.norm_expected != null) {
        detail = `Yaş Normu ≥ ${sub.norm_expected} (${sub.meets_norm ? "Uygun" : "Destek"})`;
      }
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${String(r.assessed_at || r.created_at || "").slice(0, 10)}</td>
        <td><strong>${r.case_code}</strong></td>
        <td><span style="color:${SCALE_META[r.scale_type]?.color || "#fff"};font-weight:700;">${SCALE_META[r.scale_type]?.label || r.scale_type}</span></td>
        <td>${r.raw_score} / ${r.max_score} (<strong>%${r.score_pct}</strong>)</td>
        <td>${detail}</td>
        <td>${r.respondent || "ebeveyn"}${r.age_months ? ` · ${r.age_months} ay` : ""}</td>
        <td class="no-print"><button type="button" class="sud-btn" data-del-scale="${r.scale_id}" style="padding:3px 8px;font-size:11px;">Sil</button></td>
      `;
      tr.querySelector("[data-del-scale]")?.addEventListener("click", async () => {
        try {
          const resp = await fetch(`/api/scales/${encodeURIComponent(r.scale_id)}`, { method: "DELETE" });
          if (resp.ok) await refreshFromServer();
        } catch {}
      });
      tbody.appendChild(tr);
    });
  }

  function getK1Sessions() {
    try {
      const raw = JSON.parse(localStorage.getItem("sudeloji_k1_history_v1") || "{}");
      return Array.isArray(raw.sessions) ? raw.sessions : [];
    } catch {
      return [];
    }
  }

  async function refreshFromServer() {
    const codeInp = document.getElementById("scaleCaseCode");
    const filterCode = (codeInp?.value || "").trim().toUpperCase();
    const qs = filterCode ? `?case_code=${encodeURIComponent(filterCode)}` : "";
    try {
      const resp = await fetch(`/api/scales${qs}`, { cache: "no-store" });
      if (resp.ok) {
        const d = await resp.json();
        savedScales = Array.isArray(d.items) ? d.items : [];
      }
    } catch {}
    renderSavedTable();
    drawCombinedTimelineChart(getK1Sessions(), savedScales);
    if (typeof global.SudGelisimSyncScalesOverlay === "function") {
      global.SudGelisimSyncScalesOverlay(savedScales);
    }
  }

  function initScalesUI() {
    const host = document.getElementById("pediatricScalesSection");
    if (!host) return;

    const codeInp = document.getElementById("scaleCaseCode");
    if (codeInp && !codeInp.value) codeInp.value = getDefaultCaseCode();
    const dateInp = document.getElementById("scaleAssessedDate");
    if (dateInp && !dateInp.value) dateInp.value = new Date().toISOString().slice(0, 10);

    host.querySelectorAll("[data-scale-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeScale = btn.dataset.scaleTab;
        host.querySelectorAll("[data-scale-tab]").forEach((x) => x.classList.toggle("is-active", x === btn));
        renderForm();
      });
    });

    document.getElementById("scaleAgeMonths")?.addEventListener("input", updateLivePreview);
    document.getElementById("scaleFilterBtn")?.addEventListener("click", refreshFromServer);

    document.getElementById("scaleClearFormBtn")?.addEventListener("click", () => {
      if (activeScale === "littlears") littlearsVals.fill(0);
      else if (activeScale === "itmais") itmaisVals.fill(0);
      else peachVals.fill(0);
      renderForm();
    });

    document.getElementById("scaleSaveBtn")?.addEventListener("click", async () => {
      const sc = computeActiveScores();
      const statusEl = document.getElementById("scaleSaveStatus");
      const caseCode = (document.getElementById("scaleCaseCode")?.value || "VK-2026-001").trim().toUpperCase();
      const ageVal = document.getElementById("scaleAgeMonths")?.value;
      const respVal = document.getElementById("scaleRespondent")?.value || "ebeveyn";
      const dateVal = document.getElementById("scaleAssessedDate")?.value || new Date().toISOString().slice(0, 10);
      const notesVal = document.getElementById("scaleNotes")?.value || "";

      try {
        const resp = await fetch("/api/scales", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            case_code: caseCode,
            scale_type: activeScale,
            age_months: ageVal ? Number(ageVal) : null,
            respondent: respVal,
            raw_score: sc.raw,
            max_score: sc.max,
            score_pct: sc.pct,
            subscores: sc.subscores,
            items: sc.items,
            notes: notesVal,
            assessed_at: `${dateVal}T12:00:00+00:00`,
          }),
        });
        const d = await resp.json();
        if (resp.ok && d.ok) {
          if (statusEl) statusEl.textContent = `✓ ${SCALE_META[activeScale].label} (%${sc.pct}) SQLite veritabanına kaydedildi.`;
          await refreshFromServer();
        } else {
          if (statusEl) statusEl.textContent = `Hata: ${d.error || resp.status}`;
        }
      } catch {
        if (statusEl) statusEl.textContent = "Sunucu bağlantısı kurulamadı.";
      }
    });

    document.getElementById("scaleExportCsvBtn")?.addEventListener("click", () => {
      const code = (document.getElementById("scaleCaseCode")?.value || "").trim().toUpperCase();
      const url = code ? `/api/scales?case_code=${encodeURIComponent(code)}&format=csv` : "/api/scales?format=csv";
      global.location.assign(url);
    });

    global.addEventListener("resize", () => drawCombinedTimelineChart(getK1Sessions(), savedScales));
    renderForm();
    refreshFromServer();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScalesUI);
  } else {
    initScalesUI();
  }

  global.SudPediatricScales = { refresh: refreshFromServer, getSaved: () => savedScales };
})(window);
