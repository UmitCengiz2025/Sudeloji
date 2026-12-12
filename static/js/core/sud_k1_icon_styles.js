/* ==========================================================================
   SUDELOJI K1 — 4 GRUPLU PROFESYONEL İKON & SEMBOL STÜDYOSU (v66)
   1) 2_4      : Masalsı / Oyun (Yüksek kaliteli katmanlı pediatrik illüstrasyon)
   2) 5_7      : İllüstrasyon (Canlı kitap / geometrik çocuk illüstrasyonu)
   3) 8_12     : Genç / Modern (Şık geometrik vektör + akustik dalga amblemi)
   4) yetiskin : Klinik Yetişkin Pro (ISO/odyoloji ciddiyetinde çizgisel şema + frekans bandı)
   %100 Çevrimdışı · Sıfır Dış Bağımlılık
   ========================================================================== */
(function (global) {
  "use strict";

  const STYLE_META = {
    "2_4":      { id: "2_4",      label: "2–4 Masalsı",      fullLabel: "2–4 Yaş · Masalsı İllüstrasyon", short: "MASALSI",    ico: "🧸" },
    "5_7":      { id: "5_7",      label: "5–7 İllüstrasyon", fullLabel: "5–7 Yaş · Modern İllüstrasyon",  short: "İLLÜSTRASYON", ico: "🎨" },
    "8_12":     { id: "8_12",     label: "8–12 Modern",      fullLabel: "8–12 Yaş · Genç Geometrik",      short: "GENÇ MODERN", ico: "⚡" },
    "yetiskin": { id: "yetiskin", label: "Klinik Yetişkin",  fullLabel: "Yetişkin · Klinik Odyoloji Pro", short: "KLİNİK PRO",  ico: "🩺" },
  };

  // Gercek akustik baskin frekans sinifi (Klinik Yetiskin ve 8-12 kartlarinda gosterilir)
  const FREQ_BANDS = {
    kus_civilti: "HF 3–6 kHz", kedi_sesi: "MF 1–3 kHz", kopek_sesi: "LF 0.3–1 kHz", kurbaga_sesi: "LF 0.2–0.8 kHz",
    ari_vizilti: "MF 0.2–2 kHz", baykus_sesi: "LF 0.4–0.9 kHz", horoz_otusu: "MF 1–4 kHz", ordek_sesi: "MF 0.8–2.5 kHz",
    agackakan_sesi: "MF 1–3.5 kHz", circir_bocegi: "HF 4–6 kHz", karga_sesi: "MF 0.9–2.5 kHz", fare_sesi: "HF 3–7 kHz",
    aslan_kukreme: "LF 0.1–0.6 kHz", fil_borazan: "MF 0.4–1.8 kHz", maymun_sesi: "MF 0.6–2.4 kHz", yunus_islik: "HF 2–6 kHz",
    at_kisneme: "MF 0.5–2 kHz", koyun_meleme: "MF 0.3–1.4 kHz", inek_mogul: "LF 0.1–0.5 kHz", kurt_uluma: "LF 0.3–0.9 kHz",
    marti_sesi: "HF 1.5–4 kHz", penguen_sesi: "MF 0.5–1.8 kHz",
    kapi_zili: "MF 1–3 kHz", su_damla: "HF 2–5 kHz", saat_tiktak: "HF 2–4 kHz", telefon_cali: "MF 1–3 kHz",
    kapi_tiklama: "LF 0.2–0.8 kHz", caydanlik_islik: "HF 2.5–5 kHz", mikrodalga_bip: "HF 2–3 kHz", supurge_sesi: "BB 0.2–4 kHz",
    gok_gurultu: "LF 0.06–0.4 kHz", davul_ritim: "LF 0.08–0.5 kHz", tren_dudugu: "LF 0.3–1 kHz",
    ambulans_siren: "MF 0.7–1.8 kHz", polis_siren: "MF 0.8–2.5 kHz", itfaiye_siren: "MF 0.6–1.6 kHz",
    yangin_alarm: "HF 2.5–4 kHz", makas_kesme: "HF 3–6 kHz", anahtar_sesi: "HF 3–7 kHz", cay_bardagi: "HF 2.5–6 kHz",
    duduk_sesi: "HF 2.5–4.5 kHz", islik_sesi: "HF 1.8–3.5 kHz", ucgen_zil: "HF 3–8 kHz", piyano_akoru: "MF 0.25–2 kHz",
  };

  function getFreqBand(item) {
    if (!item) return "BB 0.5–4 kHz";
    if (FREQ_BANDS[item.id]) return FREQ_BANDS[item.id];
    const cat = item.category || "ev";
    if (cat === "acil") return "MF–HF 1–4 kHz";
    if (cat === "muzik") return "MF 0.3–3 kHz";
    if (cat === "doga") return "BB 0.2–3 kHz";
    if (cat === "hayvan") return "MF 0.5–3 kHz";
    return "MF 0.8–3 kHz";
  }

  // Klinik Yetiskin (ISO cizgisel) & 8-12 Modern Geometrik sembol yollari (viewBox 0 0 120 120)
  function getClinicalVectorPaths(item) {
    const id = String(item?.id || "");
    const cat = item?.category || "ev";

    // Hayvan sesleri: stilize biyolojik siluet + akustik dalga yaylari
    if (/kus|marti|baykus|horoz|ordek|agackakan|karga|penguen/.test(id)) {
      return `
        <path d="M28 66 C34 44 56 36 74 44 C80 47 84 52 90 50 C86 58 80 62 72 64 C62 74 44 76 28 66 Z" />
        <path d="M46 56 C54 50 64 52 70 58" opacity="0.7" />
        <circle cx="72" cy="49" r="2.2" fill="currentColor" stroke="none" />
        <path d="M92 42 Q99 48 92 54 M98 37 Q107 48 98 59" opacity="0.85" />
      `;
    }
    if (/kedi|aslan|kopek|kurt/.test(id)) {
      return `
        <path d="M36 44 L32 28 L48 38 L72 38 L88 28 L84 44 C90 52 90 66 80 76 C70 84 50 84 40 76 C30 66 30 52 36 44 Z" />
        <circle cx="49" cy="55" r="2.4" fill="currentColor" stroke="none" />
        <circle cx="71" cy="55" r="2.4" fill="currentColor" stroke="none" />
        <path d="M56 64 L60 68 L64 64 M52 72 Q60 77 68 72" />
        <path d="M22 54 Q17 60 22 66 M98 54 Q103 60 98 66" opacity="0.75" />
      `;
    }
    if (/fil/.test(id)) {
      return `
        <path d="M34 48 C24 44 22 64 32 70 M86 48 C96 44 98 64 88 70" />
        <path d="M38 44 C46 34 74 34 82 44 C86 56 80 68 70 72 L70 84 C70 90 78 90 80 84" />
        <path d="M50 72 L50 84 C50 90 42 90 40 84" opacity="0.55" />
        <circle cx="50" cy="52" r="2.2" fill="currentColor" stroke="none" />
        <circle cx="70" cy="52" r="2.2" fill="currentColor" stroke="none" />
      `;
    }
    if (/yunus/.test(id)) {
      return `
        <path d="M24 72 C30 44 58 32 82 46 C90 51 94 58 86 62 C74 66 64 58 48 68 C36 74 28 76 24 72 Z" />
        <path d="M54 38 L64 26 L66 40" />
        <path d="M88 34 Q96 40 88 46 M95 29 Q105 40 95 51" opacity="0.85" />
      `;
    }
    if (/kurbaga|ari|circir|fare|maymun|at|koyun|inek/.test(id) || cat === "hayvan") {
      return `
        <circle cx="60" cy="56" r="22" />
        <path d="M40 42 L34 30 L48 36 M80 42 L86 30 L72 36" />
        <path d="M48 58 Q60 67 72 58" />
        <path d="M26 48 Q20 56 26 64 M94 48 Q100 56 94 64" opacity="0.8" />
      `;
    }
    // Muzik & Ritim
    if (/davul|marakas/.test(id)) {
      return `
        <ellipse cx="60" cy="46" rx="26" ry="10" />
        <path d="M34 46 L34 72 C34 78 86 78 86 72 L86 46" />
        <path d="M44 55 L52 74 M76 55 L68 74 M38 30 L56 44 M82 30 L64 44" />
      `;
    }
    if (/piyano|ksilofon/.test(id)) {
      return `
        <rect x="26" y="40" width="68" height="42" rx="6" />
        <line x1="40" y1="40" x2="40" y2="82" /><line x1="54" y1="40" x2="54" y2="82" />
        <line x1="68" y1="40" x2="68" y2="82" /><line x1="82" y1="40" x2="82" y2="82" />
        <rect x="36" y="40" width="8" height="22" fill="currentColor" opacity="0.65" />
        <rect x="50" y="40" width="8" height="22" fill="currentColor" opacity="0.65" />
        <rect x="78" y="40" width="8" height="22" fill="currentColor" opacity="0.65" />
      `;
    }
    if (cat === "muzik") {
      return `
        <path d="M46 76 V38 L82 30 V68" />
        <circle cx="40" cy="76" r="7" />
        <circle cx="76" cy="68" r="7" />
        <path d="M46 48 L82 40" opacity="0.7" />
      `;
    }
    // Acil & Uyari
    if (cat === "acil") {
      return `
        <path d="M60 28 L92 82 H28 Z" />
        <line x1="60" y1="48" x2="60" y2="65" />
        <circle cx="60" cy="73" r="2.5" fill="currentColor" stroke="none" />
        <path d="M22 44 Q16 56 22 68 M98 44 Q104 56 98 68" opacity="0.8" />
      `;
    }
    // Doga & Ulasim
    if (/tren|araba|bisiklet|helikopter/.test(id)) {
      return `
        <rect x="28" y="42" width="64" height="32" rx="8" />
        <line x1="28" y1="58" x2="92" y2="58" />
        <circle cx="42" cy="78" r="6" /><circle cx="78" cy="78" r="6" />
        <path d="M42 34 H78" />
      `;
    }
    if (cat === "doga") {
      return `
        <path d="M32 64 C24 64 22 50 32 48 C34 36 52 32 62 40 C74 34 90 42 88 56 C96 58 94 68 84 68 H34 Z" />
        <path d="M42 76 L38 86 M58 76 L54 86 M74 76 L70 86" opacity="0.85" />
      `;
    }
    // Ev ici
    if (/telefon/.test(id)) {
      return `
        <path d="M40 34 L50 34 L54 48 L46 54 C50 63 57 70 66 74 L72 66 L86 70 L86 80 C86 84 82 86 78 86 C52 86 34 68 34 42 C34 38 36 34 40 34 Z" />
        <path d="M68 34 Q82 36 86 50 M68 44 Q76 46 78 54" opacity="0.85" />
      `;
    }
    if (/saat/.test(id)) {
      return `
        <circle cx="60" cy="60" r="28" />
        <path d="M60 40 V60 L74 68" />
        <circle cx="60" cy="60" r="2.5" fill="currentColor" stroke="none" />
      `;
    }
    if (/su_damla|su_dokme/.test(id)) {
      return `
        <path d="M60 26 C60 26 84 54 84 68 C84 81 73 90 60 90 C47 90 36 81 36 68 C36 54 60 26 60 26 Z" />
        <path d="M48 66 C48 74 53 80 60 81" opacity="0.7" />
      `;
    }
    if (/kapi|zil|pencere/.test(id)) {
      return `
        <path d="M60 28 C44 28 36 40 36 56 V68 L28 76 H92 L84 68 V56 C84 40 76 28 60 28 Z" />
        <path d="M52 80 C53 86 67 86 68 80" />
      `;
    }
    // Varsayilan akustik kaynak & dalga sembolu (Gunluk Yasam / Ev)
    return `
      <path d="M30 50 H44 L62 34 V86 L44 70 H30 Z" />
      <path d="M72 48 Q80 60 72 72 M80 40 Q92 60 80 80 M88 32 Q104 60 88 88" opacity="0.88" />
    `;
  }

  function buildClinicalSvgUri(item, styleKey) {
    const isAdult = styleKey === "yetiskin";
    const band = getFreqBand(item);
    const paths = getClinicalVectorPaths(item);

    // Şeffaf arkaplan (arkadaki gökkuşağı hologram doğrudan görünsün) +
    // Çift katmanlı ters-kontrast çizgi (kalın koyu dış kontur #040812 + keskin parlak iç çizgi)
    const accent = isAdult ? "#38bdf8" : "#f5d0fe";
    const outerInk = "#040812";
    const innerInk = isAdult ? "#ffffff" : "#fef9c3";

    // Klinik olcum halkasi kertikleri (12 saat yonu - yüksek kontrastlı koyu+beyaz)
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const a = (i * 30) * Math.PI / 180;
      const x1 = (60 + Math.cos(a) * 51).toFixed(1);
      const y1 = (60 + Math.sin(a) * 51).toFixed(1);
      const x2 = (60 + Math.cos(a) * 56.5).toFixed(1);
      const y2 = (60 + Math.sin(a) * 56.5).toFixed(1);
      const w = i % 3 === 0 ? 3.2 : 1.8;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${outerInk}" stroke-width="${w + 1.4}" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${innerInk}" stroke-width="${w * 0.65}" stroke-linecap="round"/>`;
    }).join("");

    const badge = `<rect x="20" y="95" width="80" height="17" rx="8.5" fill="rgba(4,8,18,0.90)" stroke="${accent}" stroke-width="1.3"/><text x="60" y="106.5" text-anchor="middle" font-family="Consolas,monospace" font-size="8.8" font-weight="800" fill="${accent}">${band}</text>`;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="57" fill="none" stroke="${outerInk}" stroke-width="2.6" opacity="0.88"/>
        <circle cx="60" cy="60" r="55" fill="none" stroke="${innerInk}" stroke-width="1.0" opacity="0.72"/>
        ${ticks}
        <g transform="translate(60,55) scale(1.12) translate(-60,-58)" fill="none" stroke="${outerInk}" stroke-width="${isAdult ? "6.2" : "6.8"}" stroke-linecap="round" stroke-linejoin="round" color="${outerInk}">
          ${paths}
        </g>
        <g transform="translate(60,55) scale(1.12) translate(-60,-58)" fill="none" stroke="${innerInk}" stroke-width="${isAdult ? "2.6" : "3.1"}" stroke-linecap="round" stroke-linejoin="round" color="${accent}">
          ${paths}
        </g>
        ${badge}
      </svg>
    `.replace(/\s+/g, " ").trim();

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function renderVisualHtml(item, styleKey) {
    const sk = STYLE_META[styleKey] ? styleKey : "5_7";
    // Gercek yuklenmis fotograf (aile/kullanici medyasi) varsa her stilde saygiyla korunur
    if (item && item.isReal && item.imgUrl) {
      return `<img class="cs-real-img" src="${item.imgUrl}" alt="${item.label}" />`;
    }

    // 8-12 Genc Modern ve Yetiskin Klinik Pro icin ciddi geometrik/ISO vektor ikonlar
    if (sk === "yetiskin" || sk === "8_12") {
      const uri = buildClinicalSvgUri(item, sk);
      return `<img class="cs-color-icon is-style-${sk}" src="${uri}" alt="${item.label}" />`;
    }

    // 2-4 Masalsi ve 5-7 Illustrasyon: seffaf arkaplanli, yuksek kontrastli cocuk gorselleri
    const src = item && item.imgUrl
      ? item.imgUrl
      : `/static/img/sfx/${encodeURIComponent(item?.id || "kus_civilti")}.svg?v=v81`;
    return `<img class="cs-color-icon is-style-${sk}" src="${src}" alt="${item?.label || ""}" />`;
  }

  global.SudK1IconStyles = {
    STYLES: STYLE_META,
    getFreqBand,
    renderVisualHtml,
    buildClinicalSvgUri,
  };
})(window);
