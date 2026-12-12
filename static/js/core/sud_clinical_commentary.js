/* ==========================================================================
   SUDELOJI — CANLI OLCUM YORUMU, BOYUNA GECMIS ANALIZI, AKADEMISYEN
   DEGERLENDIRMESI, IKINCI EKRAN RAPORU & KOMPAKT VIDEO/SES ARSIVI (v105)
   ========================================================================== */
(function (global) {
  "use strict";

  if (global.__sudClinicalCommentaryV105) return;
  global.__sudClinicalCommentaryV105 = true;

  const STYLE_ID = "sud-clinical-commentary-css";
  const CASE_STORAGE_KEY = "sudeloji_active_case_code_v1";
  const COMM_VAR_KEY = "sudeloji_commentary_variety_v1";

  function pickCommentaryPhrase(bucket, options) {
    if (!Array.isArray(options) || !options.length) return "";
    let st = {};
    try { st = JSON.parse(sessionStorage.getItem(COMM_VAR_KEY) || "{}"); } catch {}
    const recent = Array.isArray(st[bucket]) ? st[bucket] : [];
    const avail = options.map((v, i) => ({ v, i })).filter((x) => !recent.includes(x.i));
    const chosen = (avail.length ? avail[0] : { v: options[0], i: 0 });
    st[bucket] = [chosen.i, ...recent.filter((x) => x !== chosen.i)].slice(0, Math.min(options.length - 1, 2));
    try { sessionStorage.setItem(COMM_VAR_KEY, JSON.stringify(st)); } catch {}
    return chosen.v;
  }

  function joinAdvice(bridge, advice) {
    let a = String(advice || "").trim().replace(/^\s*(?:\d+[.)]\s*|birinci\s+|ikinci\s+|önce\s+)/i, "");
    if (!a) return "";
    const b = String(bridge || "").trim();
    if (!b) return a;
    if (/[:.!?]$/.test(b)) return `${b} ${a}`;
    const keepUpper = /^([A-ZÇĞİÖŞÜ]{2,}|\/|\d|KBB|AC40|OAE|ABR|SRT|SISI)/.test(a);
    if (!keepUpper) a = a.charAt(0).toLocaleLowerCase("tr-TR") + a.slice(1);
    return `${b} ${a}`;
  }

  const DEVICE_NAV = {
    ac40: { label: "AC40 Saf Ses Odyometri", href: "/cihaz/ac40", prev: "Dış ve orta kulak kontrolünün (Timpanometri) yapılmış olması önerilir.", nextHref: "/cihaz/konusma", nextLabel: "Konuşma (SRT/WRS)" },
    speech: { label: "Konuşma Odyometrisi (SRT/WRS)", href: "/cihaz/konusma", prev: "AC40 saf ses ortalaması (SSO) ölçülmüş olmalıdır.", nextHref: "/cihaz/snr", nextLabel: "SNR-50 & Kayıp Sim." },
    tymp: { label: "Timpanometri & Akustik Refleks", href: "/cihaz/timpanometri", prev: "Otoskopik kulak kanalı açıklığı doğrulanmış olmalıdır.", nextHref: "/cihaz/oae", nextLabel: "OAE Otoakustik" },
    oae: { label: "OAE Otoakustik Emisyon", href: "/cihaz/oae", prev: "Orta kulak efüzyonunu dışlamak için Timpanometri bulgusu önerilir.", nextHref: "/cihaz/abr", nextLabel: "ABR / BERA" },
    abr: { label: "ABR / BERA Beyinsapı Cevabı", href: "/cihaz/abr", prev: "OAE ve Timpanometri tarama sonucuyla birlikte yorumlanmalıdır.", nextHref: "/cihaz/ac40", nextLabel: "AC40 Odyometre" },
    ling6: { label: "Ling 6 Doğrulama", href: "/cihaz/ling6", prev: "Cihaz/implant pil ve bağlantı kontrolü yapılmış olmalıdır.", nextHref: "/studyo", nextLabel: "K1 Oyun Stüdyosu" },
    vocoder: { label: "CI Vokoder Simülatörü", href: "/cihaz/vokoder", prev: "Aile danışmanlığı için temel AC40 / Ling 6 verisi hazır olmalıdır.", nextHref: "/cihaz/snr", nextLabel: "SNR-50 & Kayıp Sim." },
    rt60: { label: "RT60 Akustik Ölçer", href: "/cihaz/rt60", prev: "Terapi odası veya sınıf ortam gürültüsü kontrol edilmiş olmalıdır.", nextHref: "/cihaz/snr", nextLabel: "SNR-50 & Kayıp Sim." },
    hood: { label: "Hood Maskeleme Ünitesi", href: "/cihaz/hood", prev: "AC40 maskesiz hava-kemik farkı (≥15 dB) belirlenmiş olmalıdır.", nextHref: "/cihaz/ac40", nextLabel: "AC40 Odyometre" },
    rgdt: { label: "RGDT Zamansal Boşluk Algısı", href: "/cihaz/rgdt", prev: "Periferik işitme eşikleri AC40 ile doğrulanmış olmalıdır.", nextHref: "/gelisim", nextLabel: "Gelişim Raporu" },
    snr: { label: "SNR-50 & Kayıp Simülatörü", href: "/cihaz/snr", prev: "AC40 eşikleri ve Konuşma SRT verisi ile entegre çalışır.", nextHref: "/cihaz/hit", nextLabel: "HIT Test Kutusu" },
    tinnitus: { label: "Tinnitus Eşleştirme & Notch", href: "/cihaz/tinnitus", prev: "AC40 ile çınlama frekans bandındaki işitme eşiği belirlenmiş olmalıdır.", nextHref: "/gelisim", nextLabel: "Gelişim Raporu" },
    vestibular: { label: "Vestibüler Lab (vHIT / VNG)", href: "/cihaz/vestibuler", prev: "Boyun ve oküler mobilite taraması yapılmış olmalıdır.", nextHref: "/cihaz/abr", nextLabel: "ABR / BERA" },
    sisi: { label: "SISI · Tone Decay · ABLB Bataryası", href: "/cihaz/sisi", prev: "AC40 eşiklerinin en az 20 dB üstü sunum gerektirir.", nextHref: "/cihaz/abr", nextLabel: "ABR / BERA" },
    hit: { label: "HIT Test Kutusu (IEC 60118)", href: "/cihaz/hit", prev: "2 cc coupler kalibrasyonu doğrulanmış olmalıdır.", nextHref: "/cihaz/ling6", nextLabel: "Ling 6 Doğrulama" },
    assr: { label: "ASSR Çoklu-Frekans Analizi", href: "/cihaz/assr", prev: "Timpanometri (Tip A) ve elektrot empedansı ≤ 5 kΩ doğrulanmalıdır.", nextHref: "/cihaz/abr", nextLabel: "ABR / BERA" },
    rem_fit: { label: "REM-FIT Gerçek Kulak Ölçümü", href: "/cihaz/rem-fit", prev: "Otoskopi temizliği, AC40 eşikleri ve HIT kutu doğrulaması yapılmış olmalıdır.", nextHref: "/cihaz/ling6", nextLabel: "Ling 6 Doğrulama" },
    vemp: { label: "cVEMP · oVEMP & ECochG", href: "/cihaz/vemp", prev: "İletim tipi patoloji (A-B gap) ve EMG elektrot yerleşimi kontrol edilmelidir.", nextHref: "/cihaz/vestibuler", nextLabel: "Vestibüler Lab" },
    capd: { label: "CAPD Merkezi İşitsel Batarya", href: "/cihaz/capd", prev: "Periferik AC40 saf ses eşikleri ve WRS normal simetride olmalıdır.", nextHref: "/gelisim", nextLabel: "Gelişim Raporu" },
    ten: { label: "TEN (HL) Koklear Ölü Bölge", href: "/cihaz/ten", prev: "AC40 hava yolu eşikleri yüksek frekanslı kayıp bölgesinde ölçülmüş olmalıdır.", nextHref: "/cihaz/rem-fit", nextLabel: "REM-FIT Uygulama" },
  };

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function activeCaseCode() {
    const inp = document.getElementById("caseCodeInput") || document.getElementById("vCaseCode");
    if (inp && inp.value && inp.value.trim()) return inp.value.trim().toUpperCase();
    try {
      const q = new URLSearchParams(global.location.search).get("vaka");
      if (q && q.trim()) return q.trim().toUpperCase();
      const s = localStorage.getItem(CASE_STORAGE_KEY);
      if (s && s.trim()) return s.trim().toUpperCase();
    } catch {}
    return "VK-2026-001";
  }

  function activeAuthorMeta() {
    const role = String(document.body?.dataset?.activeRole || localStorage.getItem("sudeloji_active_role_v1") || "student").toLowerCase();
    const audInp = document.getElementById("audiologistName");
    const name = (audInp && audInp.value && audInp.value.trim()) || document.body?.dataset?.ownerName || "Ody. Öğr. Sude CENĞİZ";
    const stuNo = document.body?.dataset?.ownerNo || "";
    return { role, name, studentId: stuNo };
  }

  function detectDeviceKey() {
    const activeTab = document.querySelector("#view-k2 .k2-panel.active")?.dataset?.k2Panel
      || document.querySelector("#view-k2 .k2-tab.active")?.dataset?.k2Tab
      || document.body?.dataset?.focusedDevice
      || "";
    if (activeTab && DEVICE_NAV[activeTab]) return activeTab;
    const p = (global.location.pathname || "").replace(/\/+$/, "");
    if (p.startsWith("/cihaz/")) {
      const s = p.split("/")[2] || "";
      const m = { timpanometri: "tymp", konusma: "speech", vokoder: "vocoder", vestibuler: "vestibular", "rem-fit": "rem_fit" };
      const k = m[s] || s;
      if (DEVICE_NAV[k]) return k;
    }
    return "";
  }

  function qTxt(sel) {
    return (document.querySelector(sel)?.textContent || "").replace(/\s+/g, " ").trim();
  }

  function extractSnapshot(devKey) {
    const key = devKey || detectDeviceKey();
    if (!key) return null;
    const meta = DEVICE_NAV[key] || { label: key.toUpperCase(), href: "/cihaz", prev: "", nextHref: "/cihaz", nextLabel: "Cihazlar" };
    const metrics = {};

    if (key === "ac40") {
      metrics["Sağ SSO"] = qTxt("#k2PtaR") || "—";
      metrics["Sol SSO"] = qTxt("#k2PtaL") || "—";
      metrics["Mercek Kazancı"] = qTxt("#k2LensGain") || "—";
      metrics["Seçili Frekans/Şiddet"] = `${qTxt("#k2AcFreqRead")} · ${qTxt("#k2AcDbRead")}`;
    } else if (key === "tymp") {
      metrics["Jerger Tipi"] = qTxt("#tympKpiType") || "Tip A";
      metrics["ECV (Hacim)"] = qTxt("#tympKpiEcv") || "1.10 ml";
      metrics["Kompliyans"] = qTxt("#tympKpiComp") || "0.85 ml";
      metrics["Tepe Basıncı"] = qTxt("#tympKpiTpp") || "-10 daPa";
      metrics["Not"] = qTxt("#tympClinicalNote");
    } else if (key === "oae") {
      metrics["Sonuç"] = qTxt("#oaeKpiResult") || "GEÇTİ";
      metrics["Geçen Bant"] = qTxt("#oaeKpiBands") || "6 / 6";
      metrics["Ort. SNR"] = qTxt("#oaeKpiSnr") || "—";
      metrics["Ortam Gürültüsü"] = qTxt("#oaeKpiNoise") || "—";
    } else if (key === "abr") {
      metrics["Dalga I"] = qTxt("#abrKpiW1") || "—";
      metrics["Dalga III"] = qTxt("#abrKpiW3") || "—";
      metrics["Dalga V"] = qTxt("#abrKpiW5") || "—";
      metrics["I–V İnterpeak"] = qTxt("#abrKpiIv") || "—";
    } else if (key === "vestibular") {
      metrics["VOR Kazancı"] = qTxt("#vestKpiGain") || "—";
      metrics["Sakkad"] = qTxt("#vestKpiSaccade") || "—";
      metrics["SPV"] = qTxt("#vestKpiSpv") || "—";
      metrics["Kalorik UW"] = qTxt("#vestKpiUw") || "—";
    } else if (key === "sisi") {
      metrics["Aktif Test"] = qTxt("#sisiKpiMode") || "SISI";
      metrics["Skor / Kayma"] = qTxt("#sisiKpiScore") || "—";
      metrics["Lokalizasyon"] = qTxt("#sisiKpiSite") || "—";
      metrics["Frekans"] = qTxt("#sisiKpiFreq") || "—";
    } else if (key === "hit") {
      metrics["IEC Durumu"] = qTxt("#hitKpiStatus") || "—";
      metrics["HFA-OSPL90"] = qTxt("#hitKpiOspl") || "—";
      metrics["HFA-FOG"] = qTxt("#hitKpiFog") || "—";
      metrics["EIN Gürültü"] = qTxt("#hitKpiEin") || "—";
    } else if (key === "assr") {
      metrics["Ort. eHL"] = qTxt("#assrKpiEhl") || "—";
      metrics["Faz Tutarlılığı"] = qTxt("#assrKpiCoh") || "—";
      metrics["Durum"] = qTxt("#assrKpiStatus") || "—";
    } else if (key === "rem_fit") {
      metrics["Hedef Uyumu"] = qTxt("#remfKpiMatch") || "—";
      metrics["Ort. Sapma"] = qTxt("#remfKpiErr") || "—";
      metrics["REUG Tepe"] = qTxt("#remfKpiReug") || "—";
    } else if (key === "vemp") {
      metrics["P13 / N23"] = qTxt("#vempKpiLat") || "—";
      metrics["IAR Asimetri"] = qTxt("#vempKpiIar") || "—";
      metrics["ECochG SP/AP"] = qTxt("#vempKpiSpAp") || "—";
    } else if (key === "capd") {
      metrics["GIN Eşiği"] = qTxt("#capdKpiGin") || "—";
      metrics["FPT Patern"] = qTxt("#capdKpiFpt") || "—";
      metrics["DDT Sağ/Sol"] = qTxt("#capdKpiDdt") || "—";
      metrics["REA"] = qTxt("#capdKpiRea") || "—";
    } else if (key === "ten") {
      metrics["TEN Seviyesi"] = qTxt("#tenKpiLvl") || "—";
      metrics["Ölü Bölge"] = qTxt("#tenKpiDead") || "—";
      metrics["Sonuç"] = qTxt("#tenKpiRes") || "—";
    } else if (key === "ling6") {
      metrics["Doğrulama"] = qTxt("#k2LingScore") || "0 / 6";
      metrics["Özet"] = qTxt("#sudLing6SummaryV45") || "";
    } else if (key === "vocoder") {
      const ch = document.querySelector("#k2VocChSeg .active")?.textContent?.trim() || "8 Kanal";
      metrics["Kanal"] = ch;
      metrics["Zarf Kesim"] = qTxt("#k2VocEnvLbl") || "160 Hz";
    } else if (key === "rt60") {
      metrics["RT60"] = qTxt("#k2RtValLbl") || "0.65 sn";
      metrics["Karışım"] = qTxt("#k2RtWetLbl") || "%38";
    } else if (key === "hood") {
      metrics["Maske (NTE)"] = qTxt("#k2HoodKpiMask") || "0 dB";
      metrics["Ölçülen Eşik"] = qTxt("#k2HoodKpiApp") || "—";
      metrics["Plato Durumu"] = qTxt("#k2HoodKpiZone") || "Bekliyor";
    } else if (key === "rgdt") {
      metrics["Aktif Frekans"] = qTxt("#k2RgdtKpiFreq") || "—";
      metrics["Bileşik RGDT"] = qTxt("#k2RgdtKpiComp") || "—";
      metrics["Norm"] = qTxt("#k2RgdtKpiNorm") || "20 ms altı";
    } else if (key === "tinnitus") {
      metrics["Hedef f0"] = qTxt("#tinKpiFreq") || "4000 Hz";
      metrics["Çentik Bandı"] = qTxt("#tinKpiBw") || "1 Oktav";
      metrics["THI Skoru"] = qTxt("#tinThiLbl") || "—";
    } else if (key === "speech") {
      metrics["Özet"] = qTxt("#k2SpeechPanelHost .sud-sp-pill") || "SRT / WRS / MCL";
    } else if (key === "snr") {
      metrics["SNR Eşiği"] = qTxt("#k2SnrPanelHost .kpi-val") || "+10 dB";
    }

    return { deviceKey: key, deviceLabel: meta.label, meta, metrics };
  }

  function numFrom(str) {
    const m = String(str || "").replace(",", ".").match(/-?\d+(\.\d+)?/);
    return m ? Number(m[0]) : null;
  }

  function buildCommentary(snap, pastNotes) {
    if (!snap) return null;
    const m = snap.metrics;
    const sameDevicePast = (pastNotes || []).filter((n) => n.device_key === snap.deviceKey);
    const prevSame = sameDevicePast[0] || null;
    const otherTests = (pastNotes || []).filter((n) => n.device_key !== snap.deviceKey);

    let clinicalText = "";
    let nextAdvice = `${snap.meta.nextLabel} aşamasına geçip veriyi doğrulayın.`;
    let trend = prevSame ? "takip" : "baseline";

    if (snap.deviceKey === "tymp") {
      const tip = m["Jerger Tipi"] || "Tip A";
      const comp = m["Kompliyans"];
      const tpp = m["Tepe Basıncı"];
      const ecv = m["ECV (Hacim)"];
      clinicalText = `${tip} bulgusu izleniyor (ECV: ${ecv}, Kompliyans: ${comp}, TPP: ${tpp}). `;
      if (tip.includes("Tip B") || tip.includes("Tip C")) {
        clinicalText += "Orta kulak iletim patolojisi/basınç düşüklüğü olasılığı nedeniyle KBB & tekrarlı timpanometrik takip önerilir.";
        nextAdvice = "OAE taraması öncesi medikal değerlendirme veya efüzyon kontrolü yapın; hava-kemik aralığı için AC40'a geçin.";
      } else {
        clinicalText += "Orta kulak havalanması ve timpanik mobilite fizyolojik aralıktadır.";
        nextAdvice = "Orta kulak normal olduğundan OAE veya AC40 eşik testine güvenle geçebilirsiniz.";
      }
      if (prevSame && prevSame.metrics && prevSame.metrics["Jerger Tipi"]) {
        const oldTip = prevSame.metrics["Jerger Tipi"];
        if (oldTip !== tip) {
          trend = tip.includes("Tip A") ? "iyilesme" : "takip_gerekli";
          clinicalText += ` Vaka geçmişinde önceki ölçüm (${oldTip}) ile karşılaştırıldığında belirgin orta kulak durum değişimi gözleniyor.`;
        } else {
          trend = "stabil";
          clinicalText += ` Önceki kayıtla (${oldTip}) uyumlu stabil seyir izleniyor.`;
        }
      }
    } else if (snap.deviceKey === "oae") {
      const res = m["Sonuç"] || "GEÇTİ";
      const snrVal = numFrom(m["Ort. SNR"]);
      clinicalText = `OAE taraması ${res} (${m["Geçen Bant"]} bant, Ort. SNR ${m["Ort. SNR"]}, Ortam ${m["Ortam Gürültüsü"]}). `;
      clinicalText += res.includes("GEÇTİ")
        ? "Dış tüy hücreleri (OHC) yanıtları sağlamdır."
        : "Dış tüy hücresi yanıtı yetersiz veya ortam/orta kulak blokajı mevcut; timpanometri + ABR ile çapraz doğrulama önerilir.";
      if (prevSame && prevSame.metrics) {
        const oldSnr = numFrom(prevSame.metrics["Ort. SNR"]);
        if (snrVal !== null && oldSnr !== null) {
          const d = +(snrVal - oldSnr).toFixed(1);
          trend = d >= 2 ? "iyilesme" : (d <= -3 ? "takip_gerekli" : "stabil");
          clinicalText += ` Önceki ölçüme göre SNR değişimi: ${d >= 0 ? "+" : ""}${d} dB.`;
        }
      }
    } else if (snap.deviceKey === "abr") {
      const iv = numFrom(m["I–V İnterpeak"]);
      const w5 = m["Dalga V"];
      clinicalText = `ABR şelale analizinde Dalga V ${w5}, I–V interpeak latansı ${m["I–V İnterpeak"]} ölçüldü. `;
      if (iv !== null && iv > 4.4) {
        trend = "takip_gerekli";
        clinicalText += "I–V > 4.4 ms gecikmesi santral iletim uzaması / retrokoklear şüphe yönünden kritik bulgudur.";
        nextAdvice = "KBB / MR konsültasyonu ve SISI/Tone Decay ayırıcı batarya ile teyit önerilir.";
      } else {
        clinicalText += "Santral iletim süresi fizyolojik (≤ 4.4 ms) sınırlar içindedir.";
      }
      if (prevSame && prevSame.metrics) {
        const oldW5 = numFrom(prevSame.metrics["Dalga V"]);
        const curW5 = numFrom(w5);
        if (oldW5 !== null && curW5 !== null) {
          const d = +(curW5 - oldW5).toFixed(2);
          clinicalText += ` Önceki ABR kaydına göre Dalga V farkı: ${d >= 0 ? "+" : ""}${d} ms.`;
        }
      }
    } else if (snap.deviceKey === "ac40") {
      const rPta = m["Sağ SSO"];
      const lPta = m["Sol SSO"];
      clinicalText = `AC40 saf ses odyometride Sağ SSO: ${rPta}, Sol SSO: ${lPta}, Mercek kazancı: ${m["Mercek Kazancı"]}. `;
      const curR = numFrom(rPta), curL = numFrom(lPta);
      if (prevSame && prevSame.metrics) {
        const oldR = numFrom(prevSame.metrics["Sağ SSO"]);
        if (curR !== null && oldR !== null) {
          const diff = +(curR - oldR).toFixed(1);
          trend = diff < -5 ? "iyilesme" : (diff > 5 ? "takip_gerekli" : "stabil");
          clinicalText += ` Önceki sağ kulak SSO değerine göre ${diff >= 0 ? "+" : ""}${diff} dB değişim görüldü.`;
        }
      }
      if ((curR !== null && curR > 25) || (curL !== null && curL > 25)) {
        nextAdvice = "Eşik yüksekliği saptandığından kemik yolu + maskeleme ve Konuşma (SRT/WRS) adımına geçilmelidir.";
      }
    } else if (snap.deviceKey === "vestibular") {
      const g = numFrom(m["VOR Kazancı"]);
      clinicalText = `Vestibüler analizde VOR kazancı ${m["VOR Kazancı"]}, sakkad: ${m["Sakkad"]}, SPV: ${m["SPV"]} °/sn, Kalorik UW: ${m["Kalorik UW"]}. `;
      if (g !== null && g < 0.78) {
        trend = "takip_gerekli";
        clinicalText += "Düşük VOR kazancı ve catch-up sakkad vestibüler hipofonksiyonla uyumludur.";
      } else {
        clinicalText += "Semisirküler kanal VOR kazancı fizyolojik aralıktadır.";
      }
    } else if (snap.deviceKey === "hit") {
      clinicalText = `HIT 2 cc coupler kontrolü: ${m["IEC Durumu"]} (HFA-OSPL90: ${m["HFA-OSPL90"]}, FOG: ${m["HFA-FOG"]}, EIN: ${m["EIN Gürültü"]}). `;
      if (String(m["IEC Durumu"]).includes("KALDI")) {
        trend = "takip_gerekli";
        clinicalText += "IEC 60118-7 tolerans dışı parametre nedeniyle cihaz teknik servis / filtre temizliği gerektirir.";
      } else {
        clinicalText += "Elektroakustik çıkış parametreleri standart dahilindedir.";
      }
    } else {
      const pairs = Object.entries(m).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(", ");
      clinicalText = `${snap.deviceLabel} ölçüm değerleri: ${pairs}. `;
      if (prevSame) {
        trend = "stabil";
        clinicalText += `Vaka geçmişinde aynı cihazda ${sameDevicePast.length} adet önceki ölçüm kaydı mevcuttur.`;
      }
    }

    if (otherTests.length) {
      const lastOther = otherTests[0];
      clinicalText += ` Vakanın önceki ${lastOther.device_label} kaydı da (${lastOther.history_trend || "mevcut"}) bütünsel takipte dikkate alınmıştır.`;
    } else {
      clinicalText += " " + pickCommentaryPhrase("baseline_tail", [
        "Bu ölçüm vakanın çok-cihazlı temel referansını oluşturuyor.",
        "Başlangıç klinik tablosu için referans verisi kaydedilebilir.",
        "Çok-cihazlı izlem için başlangıç eşiği hazır.",
        "İlk değerlendirme verisi karşılaştırma zemini sunar.",
      ]);
    }

    return {
      autoCommentary: clinicalText,
      prevAdvice: snap.meta.prev,
      nextAdvice,
      nextHref: snap.meta.nextHref,
      nextLabel: snap.meta.nextLabel,
      trend,
      prevCount: sameDevicePast.length,
    };
  }

  function composeSpokenCommentary(ev, userNote = "") {
    if (!ev) return "";
    const bridge = pickCommentaryPhrase("next_advice", [
      "Sıradaki aşama olarak",
      "Devamında",
      "Takip açısından",
      "Önerilen adım:",
      "",
    ]);
    const nextPart = joinAdvice(bridge, ev.nextAdvice);
    const notePart = userNote ? ` Eklenen gözlem: ${userNote}` : "";
    return `${ev.autoCommentary} ${nextPart}${notePart}`.trim();
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      .sud-eval-card {
        border: 1px solid rgba(52, 211, 153, 0.36);
        border-radius: 10px;
        background: rgba(11, 22, 34, 0.80);
        padding: 9px 10px;
        margin-bottom: 8px;
        display: grid;
        gap: 6px;
        font-size: 11.6px;
        line-height: 1.42;
      }
      [data-theme="light"] .sud-eval-card,
      [data-theme="pastel"] .sud-eval-card,
      [data-theme="metallic"] .sud-eval-card {
        background: rgba(248, 250, 252, 0.96);
        color: #0f172a;
      }
      .sud-eval-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        font-weight: 700;
        color: #34d399;
      }
      [data-theme="light"] .sud-eval-head,
      [data-theme="pastel"] .sud-eval-head,
      [data-theme="metallic"] .sud-eval-head {
        color: #047857;
      }
      .sud-eval-pill {
        font-size: 10px;
        padding: 2px 7px;
        border-radius: 999px;
        border: 1px solid rgba(52,211,153,0.42);
        background: rgba(16,185,129,0.14);
        color: inherit;
      }
      .sud-eval-box {
        padding: 6px 8px;
        border-radius: 7px;
        border: 1px solid rgba(148,163,184,0.22);
        background: rgba(15,23,42,0.42);
      }
      [data-theme="light"] .sud-eval-box,
      [data-theme="pastel"] .sud-eval-box,
      [data-theme="metallic"] .sud-eval-box {
        background: #f1f5f9;
      }
      .sud-eval-inp {
        width: 100%;
        min-height: 46px;
        padding: 6px 8px;
        border-radius: 7px;
        border: 1px solid rgba(148,163,184,0.28);
        background: rgba(15,23,42,0.65);
        color: #f8fafc;
        font-size: 11.5px;
        resize: vertical;
        font-family: inherit;
      }
      [data-theme="light"] .sud-eval-inp,
      [data-theme="pastel"] .sud-eval-inp,
      [data-theme="metallic"] .sud-eval-inp {
        background: #ffffff;
        color: #0f172a;
      }
      .sud-eval-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .sud-eval-btn {
        padding: 4px 8px;
        border-radius: 6px;
        border: 1px solid rgba(148,163,184,0.32);
        background: rgba(148,163,184,0.14);
        color: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .sud-eval-btn.is-teal { border-color: rgba(56,189,248,0.55); background: rgba(14,165,233,0.22); }
      .sud-eval-btn.is-ok   { border-color: rgba(52,211,153,0.55); background: rgba(16,185,129,0.22); }
      .sud-eval-btn.is-next { border-color: rgba(250,204,21,0.48); background: rgba(234,179,8,0.16); }

      /* MODAL OVERLAY — TAM OPAK KLINIK RAPOR, AKADEMISYEN & VIDEO PENCERESI */
      #sudClinicalJournalOverlay {
        position: fixed;
        inset: 0;
        z-index: 99980;
        background: rgba(5, 10, 18, 0.90);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
      }
      .sud-cj-dialog {
        width: min(1040px, 97vw);
        height: min(88dvh, 760px);
        background: #0f1724;
        color: #f1f5f9;
        border: 1.5px solid rgba(56, 189, 248, 0.38);
        border-radius: 14px;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      [data-theme="light"] .sud-cj-dialog,
      [data-theme="pastel"] .sud-cj-dialog,
      [data-theme="metallic"] .sud-cj-dialog {
        background: #f8fafc;
        color: #0f172a;
      }
      .sud-cj-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 16px;
        border-bottom: 1px solid rgba(148,163,184,0.22);
        background: rgba(15, 23, 42, 0.65);
      }
      [data-theme="light"] .sud-cj-head,
      [data-theme="pastel"] .sud-cj-head,
      [data-theme="metallic"] .sud-cj-head {
        background: #e2e8f0;
      }
      .sud-cj-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 9px 16px;
        border-bottom: 1px solid rgba(148,163,184,0.18);
      }
      .sud-cj-tab {
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px solid rgba(148,163,184,0.3);
        background: transparent;
        color: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .sud-cj-tab.active {
        border-color: #38bdf8;
        background: rgba(14, 165, 233, 0.22);
      }
      .sud-cj-body {
        flex: 1 1 0%;
        min-height: 0;
        overflow-y: auto;
        padding: 14px 16px;
        display: grid;
        gap: 12px;
        align-content: start;
      }
      .sud-cj-note {
        border: 1px solid rgba(148,163,184,0.25);
        border-radius: 10px;
        padding: 11px 13px;
        background: rgba(15, 23, 42, 0.55);
        display: grid;
        gap: 7px;
      }
      [data-theme="light"] .sud-cj-note,
      [data-theme="pastel"] .sud-cj-note,
      [data-theme="metallic"] .sud-cj-note {
        background: #ffffff;
      }
      .sud-cj-chips { display: flex; flex-wrap: wrap; gap: 5px; }
      .sud-cj-chip {
        font-size: 11px;
        padding: 2px 8px;
        border-radius: 999px;
        border: 1px solid rgba(56,189,248,0.34);
        background: rgba(56,189,248,0.10);
      }
      .sud-cj-revbox {
        display: grid;
        grid-template-columns: 150px 100px 1fr auto;
        gap: 7px;
        align-items: center;
        padding-top: 7px;
        border-top: 1px dashed rgba(148,163,184,0.25);
      }
      @media (max-width: 760px) {
        .sud-cj-revbox { grid-template-columns: 1fr; }
      }
      .sud-cj-inp, .sud-cj-sel {
        padding: 6px 8px;
        border-radius: 7px;
        border: 1px solid rgba(148,163,184,0.32);
        background: rgba(15,23,42,0.75);
        color: #f8fafc;
        font-size: 12px;
      }
      [data-theme="light"] .sud-cj-inp,
      [data-theme="light"] .sud-cj-sel,
      [data-theme="pastel"] .sud-cj-inp,
      [data-theme="pastel"] .sud-cj-sel,
      [data-theme="metallic"] .sud-cj-inp,
      [data-theme="metallic"] .sud-cj-sel {
        background: #ffffff;
        color: #0f172a;
      }
      .sud-cj-kvkk {
        border: 1.5px solid rgba(245, 158, 11, 0.55);
        background: rgba(245, 158, 11, 0.12);
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 12px;
        line-height: 1.5;
      }
      .sud-vid-preview {
        width: 100%;
        max-height: 220px;
        border-radius: 9px;
        background: #020617;
        border: 1px solid rgba(56,189,248,0.3);
        object-fit: contain;
      }
    `;
    document.head.appendChild(st);
  }

  class SudClinicalCommentaryController {
    constructor() {
      this._cachedNotesByCase = new Map();
      this._currentEval = null;
      this._modal = null;
      this._recStream = null;
      this._rec = null;
      this._recTimer = 0;
      this._recChunks = [];
      this._lastBlob = null;
      this._lastDur = 0;
    }

    async fetchCaseNotes(caseCode, force = false) {
      const cc = (caseCode || activeCaseCode()).toUpperCase();
      if (!force && this._cachedNotesByCase.has(cc)) return this._cachedNotesByCase.get(cc);
      try {
        const r = await fetch(`/api/clinical-notes?case_code=${encodeURIComponent(cc)}&limit=100`);
        if (r.ok) {
          const d = await r.json();
          const list = Array.isArray(d.notes) ? d.notes : [];
          this._cachedNotesByCase.set(cc, list);
          return list;
        }
      } catch {}
      return [];
    }

    composeSpokenCommentary(ev, userNote = "") {
      return composeSpokenCommentary(ev, userNote);
    }

    getSpokenSummary() {
      if (!this._currentEval || !this._currentEval.ev) return "";
      const noteEl = document.getElementById("sudEvalNoteInp");
      const uNote = (noteEl && noteEl.value ? noteEl.value : "").trim();
      return composeSpokenCommentary(this._currentEval.ev, uNote);
    }

    speak(text) {
      const clean = String(text || "").trim();
      if (!clean) return;
      if (global.SudCommandLcd && typeof global.SudCommandLcd.speakForced === "function") {
        global.SudCommandLcd.speakForced(clean, { mode: "dynamic" });
      } else if (global.SudMaestroCoach && typeof global.SudMaestroCoach.speakStep === "function") {
        global.SudMaestroCoach.speakStep(clean);
      }
    }

    async refreshLiveWidget(speakAfter = false) {
      injectStyles();
      const devKey = detectDeviceKey();
      const targets = [
        document.querySelector("#sudDrRight .sud-u47-ai-body"),
        document.querySelector("#nxRightDrawer #sudNxCoachHolder")?.parentElement,
      ].filter(Boolean);

      if (!targets.length) return;
      if (!devKey) {
        targets.forEach((t) => t.querySelector("#sudClinicalEvalCard")?.remove());
        return;
      }

      const cc = activeCaseCode();
      const snap = extractSnapshot(devKey);
      const past = await this.fetchCaseNotes(cc);
      const ev = buildCommentary(snap, past);
      this._currentEval = { caseCode: cc, snap, ev };

      for (const host of targets) {
        let card = host.querySelector("#sudClinicalEvalCard");
        if (!card) {
          card = document.createElement("div");
          card.id = "sudClinicalEvalCard";
          card.className = "sud-eval-card";
          const mediaBar = host.querySelector("#sudAiMediaBar");
          if (mediaBar && mediaBar.nextSibling) host.insertBefore(card, mediaBar.nextSibling);
          else host.prepend(card);
        }

        const trendTxt = ev.trend === "iyilesme" ? "İyileşme" : (ev.trend === "takip_gerekli" ? "Yakın Takip" : (ev.trend === "stabil" ? "Stabil" : "Baz Ölçüm"));
        const icoSvg = (d) => `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
        const ICO_EVAL = icoSvg('<path d="M4 19V5"/><path d="M4 19h16"/><polyline points="7 14 11 10 15 13 19 7"/>');
        const ICO_SAVE = icoSvg('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4"/><rect x="8" y="14" width="8" height="6"/>');
        const ICO_REP = icoSvg('<rect x="5" y="4" width="14" height="16" rx="1.5"/><line x1="8.5" y1="9" x2="15.5" y2="9"/><line x1="8.5" y1="13" x2="15.5" y2="13"/><line x1="8.5" y1="17" x2="12.5" y2="17"/>');
        const ICO_VID = icoSvg('<rect x="3" y="7" width="13" height="10" rx="1.5"/><polygon points="16 10 21 7.5 21 16.5 16 14"/>');

        card.innerHTML = `
          <div class="sud-eval-head">
            <span style="display:inline-flex;align-items:center;gap:5px;">${ICO_EVAL}<span>Ölçüm Yorumu · ${escHtml(cc)}</span></span>
            <span class="sud-eval-pill">${trendTxt}</span>
          </div>
          <div class="sud-eval-box" id="sudEvalAutoTxt">${escHtml(ev.autoCommentary)}</div>
          <div style="font-size:11px;opacity:.88;">
            <strong>Önceki Durum:</strong> ${escHtml(ev.prevAdvice)}<br/>
            <strong>Sonraki Tavsiye:</strong> ${escHtml(ev.nextAdvice)}
          </div>
          <textarea class="sud-eval-inp" id="sudEvalNoteInp" placeholder="Öğrenci / Odyolog klinik gözlem notu ekle..."></textarea>
          <div class="sud-eval-actions">
            <button type="button" class="sud-eval-btn is-teal" data-eval-act="analyze">${ICO_EVAL}<span>Yorumla</span></button>
            <button type="button" class="sud-eval-btn is-ok" data-eval-act="save">${ICO_SAVE}<span>Kaydet</span></button>
            <button type="button" class="sud-eval-btn" data-eval-act="report">${ICO_REP}<span>Rapor</span></button>
            <button type="button" class="sud-eval-btn" data-eval-act="video">${ICO_VID}<span>Video/Ses</span></button>
          </div>
          <div id="sudEvalSaveStat" style="font-size:10.5px;color:#94a3b8;"></div>
        `;

        card.querySelector('[data-eval-act="analyze"]')?.addEventListener("click", (e) => {
          e.stopPropagation();
          this.refreshLiveWidget(Boolean(global.SudCommandLcd?.isSpeakerEnabled?.()));
        });
        card.querySelector('[data-eval-act="save"]')?.addEventListener("click", async (e) => {
          e.stopPropagation();
          const stEl = card.querySelector("#sudEvalSaveStat");
          const author = activeAuthorMeta();
          const freshSnap = extractSnapshot(devKey);
          const freshPast = await this.fetchCaseNotes(cc, true);
          const freshEv = buildCommentary(freshSnap, freshPast);
          const uNote = (card.querySelector("#sudEvalNoteInp")?.value || "").trim();
          const payload = {
            case_code: cc,
            device_key: freshSnap.deviceKey,
            device_label: freshSnap.deviceLabel,
            metrics: freshSnap.metrics,
            auto_commentary: freshEv.autoCommentary,
            clinician_note: uNote,
            prev_step_advice: freshEv.prevAdvice,
            next_step_advice: freshEv.nextAdvice,
            next_device_href: freshEv.nextHref,
            history_trend: freshEv.trend,
            author_role: author.role,
            author_name: author.name,
            student_id: author.studentId,
          };
          const res = await fetch("/api/clinical-notes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            this._cachedNotesByCase.delete(cc);
            if (stEl) stEl.textContent = `✓ ${cc} · ${freshSnap.deviceLabel} yorumu kaydedildi (Akademisyen/Rapor ekranında görünür).`;
            if (global.SudCommandLcd?.isSpeakerEnabled?.()) {
              this.speak(`${freshSnap.deviceLabel} ölçüm yorumu kaydedildi. ${joinAdvice(pickCommentaryPhrase("save_next", ["Devamında", "Şimdi", ""]), freshEv.nextAdvice)}`);
            }
          } else {
            if (stEl) stEl.textContent = "Kaydedilemedi — vaka kodunu kontrol edin.";
          }
        });
        card.querySelector('[data-eval-act="report"]')?.addEventListener("click", (e) => {
          e.stopPropagation();
          this.openReportModal({ caseCode: cc, tab: "notes" });
        });
        card.querySelector('[data-eval-act="video"]')?.addEventListener("click", (e) => {
          e.stopPropagation();
          this.openReportModal({ caseCode: cc, tab: "video" });
        });
      }

      if (speakAfter) {
        this.speak(composeSpokenCommentary(ev));
      }
    }

    async openReportModal(opts = {}) {
      injectStyles();
      const targetCase = String(opts.caseCode || activeCaseCode()).toUpperCase();
      const initialTab = opts.tab || "notes";

      document.getElementById("sudClinicalJournalOverlay")?.remove();
      const ov = document.createElement("div");
      ov.id = "sudClinicalJournalOverlay";
      ov.innerHTML = `
        <div class="sud-cj-dialog" role="dialog" aria-modal="true" aria-label="Vaka Ölçüm Yorumları, Akademisyen Kontrolü ve Video Arşivi">
          <div class="sud-cj-head">
            <div>
              <strong style="font-size:14px;">📋 Klinik Ölçüm Yorumları · Akademisyen Kontrolü · İzinli Video/Ses &amp; Bulut</strong>
              <div style="font-size:11px;opacity:.78;">Tüm cihaz ölçümleri geçmişle kıyaslanır, raporlanır, seslendirilir ve KVKK rızasıyla yerel saklanır.</div>
            </div>
            <button type="button" class="sud-eval-btn" id="sudCjCloseBtn">✕ Kapat</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 16px;border-bottom:1px solid rgba(148,163,184,0.18);">
            <label style="font-size:11.5px;font-weight:700;">Vaka:</label>
            <select id="sudCjCaseSel" class="sud-cj-sel" style="min-width:170px;"></select>
            <select id="sudCjDevFilter" class="sud-cj-sel">
              <option value="">Tüm Cihazlar</option>
              ${Object.entries(DEVICE_NAV).map(([k, v]) => `<option value="${k}">${escHtml(v.label)}</option>`).join("")}
            </select>
            <select id="sudCjStatusFilter" class="sud-cj-sel">
              <option value="">Tüm Durumlar</option>
              <option value="pending">Bekliyor (Öğrenci)</option>
              <option value="approved">Onaylandı (Akademisyen)</option>
              <option value="revision">Revizyon İstendi</option>
            </select>
            <button type="button" class="sud-eval-btn is-teal" id="sudCjPrintAllBtn" style="margin-left:auto;">🖨 Rapor Yazdır</button>
          </div>
          <div class="sud-cj-tabs">
            <button type="button" class="sud-cj-tab${initialTab === "notes" ? " active" : ""}" data-cj-tab="notes">📋 Ölçüm Yorumları &amp; Akademisyen</button>
            <button type="button" class="sud-cj-tab${initialTab === "video" ? " active" : ""}" data-cj-tab="video">🎥 İzinli Video &amp; Ses Arşivi</button>
            <button type="button" class="sud-cj-tab${initialTab === "cloud" ? " active" : ""}" data-cj-tab="cloud">☁ Dışa Aktarım &amp; Bulut (KVKK)</button>
          </div>
          <div class="sud-cj-body" id="sudCjBody">Yükleniyor...</div>
        </div>
      `;
      document.body.appendChild(ov);
      this._modal = ov;

      const closeModal = () => {
        this._stopRecordingStream();
        ov.remove();
        this._modal = null;
      };
      ov.querySelector("#sudCjCloseBtn").addEventListener("click", closeModal);
      ov.addEventListener("click", (e) => { if (e.target === ov) closeModal(); });

      // Vaka listesini doldur
      const caseSel = ov.querySelector("#sudCjCaseSel");
      try {
        const r = await fetch("/api/cases");
        const d = r.ok ? await r.json() : { cases: [] };
        const rows = Array.isArray(d.cases) ? d.cases : [];
        if (!rows.some((c) => c.case_code === targetCase)) rows.unshift({ case_code: targetCase, patient_full_name: "" });
        caseSel.innerHTML = rows.map((c) =>
          `<option value="${escHtml(c.case_code)}">${escHtml(c.case_code)}${c.patient_full_name ? " · " + escHtml(c.patient_full_name) : ""}</option>`
        ).join("");
        caseSel.value = targetCase;
      } catch {
        caseSel.innerHTML = `<option value="${escHtml(targetCase)}">${escHtml(targetCase)}</option>`;
      }

      let curTab = initialTab;
      const renderActiveTab = async () => {
        const cc = caseSel.value || targetCase;
        const devF = ov.querySelector("#sudCjDevFilter").value;
        const stF = ov.querySelector("#sudCjStatusFilter").value;
        const bodyEl = ov.querySelector("#sudCjBody");
        if (curTab === "notes") await this._renderNotesTab(bodyEl, cc, devF, stF);
        else if (curTab === "video") await this._renderVideoTab(bodyEl, cc);
        else await this._renderCloudTab(bodyEl, cc);
      };

      ov.querySelectorAll("[data-cj-tab]").forEach((b) => {
        b.addEventListener("click", () => {
          this._stopRecordingStream();
          curTab = b.dataset.cjTab;
          ov.querySelectorAll("[data-cj-tab]").forEach((x) => x.classList.toggle("active", x === b));
          renderActiveTab();
        });
      });
      caseSel.addEventListener("change", renderActiveTab);
      ov.querySelector("#sudCjDevFilter").addEventListener("change", renderActiveTab);
      ov.querySelector("#sudCjStatusFilter").addEventListener("change", renderActiveTab);
      ov.querySelector("#sudCjPrintAllBtn").addEventListener("click", () => global.print());

      await renderActiveTab();
    }

    async _renderNotesTab(bodyEl, caseCode, devFilter, statusFilter) {
      const qs = new URLSearchParams({ case_code: caseCode });
      if (devFilter) qs.set("device_key", devFilter);
      if (statusFilter) qs.set("review_status", statusFilter);
      const r = await fetch(`/api/clinical-notes?${qs.toString()}`);
      const d = r.ok ? await r.json() : { notes: [] };
      const notes = Array.isArray(d.notes) ? d.notes : [];

      if (!notes.length) {
        bodyEl.innerHTML = `<div class="sud-cj-note"><strong>${escHtml(caseCode)}</strong> için kayıtlı ölçüm yorumu bulunamadı. Herhangi bir cihaz ekranında AI panelinden <em>📊 Yorumla → 💾 Kaydet</em> adımıyla ekleyebilirsiniz.</div>`;
        return;
      }

      bodyEl.innerHTML = notes.map((n) => {
        const chips = Object.entries(n.metrics || {}).filter(([, v]) => v).map(([k, v]) =>
          `<span class="sud-cj-chip"><strong>${escHtml(k)}:</strong> ${escHtml(v)}</span>`
        ).join("");
        const stLbl = n.review_status === "approved"
          ? `✅ Onaylandı (${n.academician_score !== null ? n.academician_score + "/100" : "Puanlı"})`
          : (n.review_status === "revision" ? "↩ Revizyon İstendi" : "⏳ Akademisyen Kontrolü Bekliyor");
        const author = activeAuthorMeta();
        return `
          <div class="sud-cj-note" data-note-id="${escHtml(n.note_id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>${escHtml(n.device_label || n.device_key)} · <span style="opacity:.75;">${escHtml((n.created_at || "").slice(0, 16).replace("T", " "))}</span></strong>
              <span class="sud-cj-chip">${escHtml(stLbl)}</span>
            </div>
            <div class="sud-cj-chips">${chips}</div>
            <div>${escHtml(n.auto_commentary)}</div>
            ${n.clinician_note ? `<div style="padding:5px 8px;border-left:3px solid #38bdf8;background:rgba(56,189,248,0.08);"><strong>Öğrenci / Odyolog Notu (${escHtml(n.author_name || n.author_role)}):</strong> ${escHtml(n.clinician_note)}</div>` : ""}
            <div style="font-size:11px;opacity:.85;">
              <strong>⏮ Önceki:</strong> ${escHtml(n.prev_step_advice)} &nbsp;|&nbsp;
              <strong>⏭ Sonraki Tavsiye:</strong> ${escHtml(n.next_step_advice)}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="sud-eval-btn is-teal" data-note-speak>🔊 Seslendir</button>
              <button type="button" class="sud-eval-btn" data-note-replay>↺ Tekrar</button>
              <button type="button" class="sud-eval-btn" data-note-del style="margin-left:auto;border-color:rgba(248,113,113,0.45);">🗑 Sil</button>
            </div>
            <div class="sud-cj-revbox">
              <select class="sud-cj-sel" data-rev-status>
                <option value="approved"${n.review_status === "approved" ? " selected" : ""}>Onaylandı</option>
                <option value="revision"${n.review_status === "revision" ? " selected" : ""}>Revizyon</option>
                <option value="pending"${n.review_status === "pending" ? " selected" : ""}>Bekliyor</option>
              </select>
              <input type="number" class="sud-cj-inp" min="0" max="100" step="1" placeholder="Puan 0-100" data-rev-score value="${n.academician_score !== null && n.academician_score !== undefined ? escHtml(n.academician_score) : ""}" />
              <input type="text" class="sud-cj-inp" placeholder="Akademisyen değerlendirme geri bildirimi..." data-rev-comment value="${escHtml(n.academician_comment || "")}" />
              <button type="button" class="sud-eval-btn is-ok" data-rev-save data-acad-name="${escHtml(n.academician_name || author.name)}">✓ Değerlendir</button>
            </div>
          </div>
        `;
      }).join("");

      bodyEl.querySelectorAll(".sud-cj-note[data-note-id]").forEach((cardEl) => {
        const nid = cardEl.dataset.noteId;
        const noteObj = notes.find((x) => x.note_id === nid);
        const bridge = pickCommentaryPhrase("modal_next", ["Devamında", "Takiben", "Önerilen adım:"]);
        const fullSpeech = `${noteObj.device_label}. ${noteObj.auto_commentary}${noteObj.clinician_note ? " Gözlem notu: " + noteObj.clinician_note : ""} ${joinAdvice(bridge, noteObj.next_step_advice)}${noteObj.academician_comment ? " Akademisyen notu: " + noteObj.academician_comment : ""}`;

        cardEl.querySelector("[data-note-speak]")?.addEventListener("click", () => this.speak(fullSpeech));
        cardEl.querySelector("[data-note-replay]")?.addEventListener("click", () => this.speak(fullSpeech));
        cardEl.querySelector("[data-note-del]")?.addEventListener("click", async () => {
          const rDel = await fetch(`/api/clinical-notes/${encodeURIComponent(nid)}`, { method: "DELETE" });
          if (rDel.ok) {
            this._cachedNotesByCase.delete(caseCode);
            this._renderNotesTab(bodyEl, caseCode, devFilter, statusFilter);
          }
        });
        cardEl.querySelector("[data-rev-save]")?.addEventListener("click", async (e) => {
          const btn = e.currentTarget;
          const st = cardEl.querySelector("[data-rev-status]").value;
          const sc = cardEl.querySelector("[data-rev-score]").value;
          const cm = cardEl.querySelector("[data-rev-comment]").value;
          const rRev = await fetch(`/api/clinical-notes/${encodeURIComponent(nid)}/review`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              review_status: st,
              academician_score: sc === "" ? null : Number(sc),
              academician_comment: cm,
              academician_name: btn.dataset.acadName || "Akademisyen",
            }),
          });
          if (rRev.ok) {
            this._cachedNotesByCase.delete(caseCode);
            this._renderNotesTab(bodyEl, caseCode, devFilter, statusFilter);
          }
        });
      });
    }

    _stopRecordingStream() {
      if (this._recTimer) { global.clearInterval(this._recTimer); this._recTimer = 0; }
      try { if (this._rec && this._rec.state !== "inactive") this._rec.stop(); } catch {}
      this._rec = null;
      if (this._recStream) {
        this._recStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
        this._recStream = null;
      }
    }

    async _renderVideoTab(bodyEl, caseCode) {
      const [rV, rA] = await Promise.all([
        fetch(`/api/cases/${encodeURIComponent(caseCode)}/videos`),
        fetch(`/api/cases/${encodeURIComponent(caseCode)}/voices`),
      ]);
      const videos = rV.ok ? ((await rV.json()).videos || []) : [];
      const voices = rA.ok ? ((await rA.json()).voices || []) : [];

      bodyEl.innerHTML = `
        <div class="sud-cj-kvkk">
          <strong>KVKK &amp; Açık Rıza Zorunluluğu:</strong> Görüntü kalitesi korunarak düşük kapasiteli (640×360 / 480×270 · H.264/VP8 kompakt bit hızı) kısa değerlendirme videoları yalnızca aşağıdaki açık rıza onaylandıktan sonra yerel cihazda saklanır.
        </div>

        <div class="sud-cj-note">
          <strong>🎥 Yeni İzinli Seans Video + Ses Kaydı (${escHtml(caseCode)})</strong>
          <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;cursor:pointer;">
            <input type="checkbox" id="sudVidConsentChk" />
            <span>Ebeveyn / Danışan açık rızası alındı (Gözlem, eğitim, ebeveyn ve akademisyen sunumu amacıyla yerel saklama)</span>
          </label>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:8px;">
            <select id="sudVidScope" class="sud-cj-sel">
              <option value="ebeveyn_akademisyen">Ebeveyn + Akademisyen</option>
              <option value="ebeveyn">Yalnızca Ebeveyn Gelişim</option>
              <option value="akademisyen">Akademisyen Değerlendirme</option>
              <option value="egitim">Eğitim / Vaka Sunumu</option>
            </select>
            <select id="sudVidPreset" class="sud-cj-sel">
              <option value="640x360|350000">Kompakt Klinik 640×360 (~2.8 MB/dk)</option>
              <option value="480x270|200000">Ultra Ekonomik 480×270 (~1.7 MB/dk)</option>
              <option value="854x480|560000">Yüksek Netlik Kısa Klip 854×480 (~4.4 MB/dk)</option>
            </select>
            <select id="sudVidMaxSec" class="sud-cj-sel">
              <option value="15">Maks. 15 saniye</option>
              <option value="30" selected>Maks. 30 saniye</option>
              <option value="60">Maks. 60 saniye</option>
              <option value="90">Maks. 90 saniye</option>
            </select>
            <input id="sudVidMilestone" class="sud-cj-inp" placeholder="Aşama / Cihaz (örn. Timpano Seans 1)" value="${escHtml(detectDeviceKey() ? DEVICE_NAV[detectDeviceKey()]?.label : "Klinik Seans")}" />
          </div>
          <video id="sudVidLivePreview" class="sud-vid-preview" muted playsinline autoplay></video>
          <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;">
            <button type="button" class="sud-eval-btn is-ok" id="sudVidStartBtn" disabled>● Kayıt Başlat</button>
            <button type="button" class="sud-eval-btn" id="sudVidStopBtn" disabled>■ Durdur</button>
            <button type="button" class="sud-eval-btn is-teal" id="sudVidSaveBtn" disabled>💾 Vaka Dosyasına Kaydet</button>
            <span id="sudVidTimer" style="font-size:11.5px;opacity:.85;font-variant-numeric:tabular-nums;">Süre: 0 sn · Kapasite: 0 KB</span>
          </div>
          <div id="sudVidStatus" style="font-size:11px;color:#94a3b8;">Kayıt için açık rıza kutucuğunu işaretleyin.</div>
        </div>

        <div class="sud-cj-note">
          <strong>📁 Kayıtlı Kısa Videolar (${videos.length})</strong>
          ${videos.length ? videos.map((v) => `
            <div style="border-top:1px solid rgba(148,163,184,0.2);padding-top:8px;display:grid;gap:6px;" data-vid-id="${escHtml(v.video_id)}">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:11.5px;">
                <span><strong>${escHtml(v.milestone_label || "Seans")}</strong> · ${escHtml(v.audience_scope)} · ${escHtml(v.resolution)} · ${escHtml(v.duration_sec)} sn · ${escHtml(v.size_kb)} KB</span>
                <span style="opacity:.75;">${escHtml((v.created_at || "").slice(0, 16).replace("T", " "))}</span>
              </div>
              <video controls preload="metadata" src="${escHtml(v.media_url)}" class="sud-vid-preview" style="max-height:190px;"></video>
              <div style="display:flex;gap:6px;">
                <a class="sud-eval-btn is-teal" href="${escHtml(v.media_url)}" download="${escHtml(v.video_id)}.webm">⬇ İndir</a>
                <button type="button" class="sud-eval-btn" data-vid-del style="border-color:rgba(248,113,113,0.45);">🗑 Sil</button>
              </div>
            </div>
          `).join("") : '<div style="font-size:12px;opacity:.75;">Henüz video kaydı eklenmemiş.</div>'}
        </div>

        <div class="sud-cj-note">
          <strong>🎙 Kayıtlı Vaka Ses Arşivi (${voices.length})</strong>
          ${voices.length ? voices.map((a) => `
            <div style="border-top:1px solid rgba(148,163,184,0.2);padding-top:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
              <span style="font-size:11.5px;"><strong>${escHtml(a.milestone_label || "Ses")}</strong> (${escHtml(a.recorded_by)})</span>
              <audio controls preload="metadata" src="/media/${escHtml(a.file_rel_path || "")}" style="height:30px;max-width:340px;"></audio>
            </div>
          `).join("") : '<div style="font-size:12px;opacity:.75;">Vaka Ses Arşivi ekranından ses kaydı ekleyebilirsiniz.</div>'}
        </div>
      `;

      const chk = bodyEl.querySelector("#sudVidConsentChk");
      const btnStart = bodyEl.querySelector("#sudVidStartBtn");
      const btnStop = bodyEl.querySelector("#sudVidStopBtn");
      const btnSave = bodyEl.querySelector("#sudVidSaveBtn");
      const preview = bodyEl.querySelector("#sudVidLivePreview");
      const stLbl = bodyEl.querySelector("#sudVidStatus");
      const timerLbl = bodyEl.querySelector("#sudVidTimer");

      chk.addEventListener("change", () => {
        btnStart.disabled = !chk.checked;
        stLbl.textContent = chk.checked ? "✓ Rıza onaylandı — kamera/mikrofon ile kısa klip kaydedebilirsiniz." : "Kayıt için açık rıza kutucuğunu işaretleyin.";
      });

      btnStart.addEventListener("click", async () => {
        if (!chk.checked) return;
        const [resStr, bpsStr] = (bodyEl.querySelector("#sudVidPreset").value || "640x360|350000").split("|");
        const [vw, vh] = resStr.split("x").map(Number);
        const bps = Number(bpsStr || 350000);
        const maxSec = Number(bodyEl.querySelector("#sudVidMaxSec").value || 30);

        try {
          this._stopRecordingStream();
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: vw }, height: { ideal: vh }, frameRate: { ideal: 24, max: 24 } },
            audio: { echoCancellation: true, noiseSuppression: true },
          });
          this._recStream = stream;
          preview.muted = true;
          preview.srcObject = stream;
          this._recChunks = [];
          this._lastBlob = null;

          const mimeCandidates = [
            "video/webm;codecs=vp9,opus",
            "video/webm;codecs=vp8,opus",
            "video/webm",
            "video/mp4",
          ];
          const chosenMime = mimeCandidates.find((m) => global.MediaRecorder?.isTypeSupported?.(m)) || "";
          const mrOpts = { videoBitsPerSecond: bps, audioBitsPerSecond: 48000 };
          if (chosenMime) mrOpts.mimeType = chosenMime;
          const mr = new global.MediaRecorder(stream, mrOpts);
          this._rec = mr;

          const t0 = Date.now();
          mr.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) this._recChunks.push(ev.data); };
          mr.onstop = () => {
            if (this._recTimer) { global.clearInterval(this._recTimer); this._recTimer = 0; }
            const blob = new Blob(this._recChunks, { type: mr.mimeType || "video/webm" });
            this._lastBlob = blob;
            this._lastDur = Math.max(1, Math.round((Date.now() - t0) / 1000));
            preview.srcObject = null;
            preview.muted = false;
            preview.controls = true;
            preview.src = URL.createObjectURL(blob);
            timerLbl.textContent = `Süre: ${this._lastDur} sn · Boyut: ${(blob.size / 1024).toFixed(1)} KB`;
            btnStart.disabled = !chk.checked;
            btnStop.disabled = true;
            btnSave.disabled = false;
            stLbl.textContent = `✓ Kayıt hazır (${(blob.size / 1048576).toFixed(2)} MB). 'Vaka Dosyasına Kaydet' ile arşive ekleyin.`;
          };

          mr.start(500);
          btnStart.disabled = true;
          btnStop.disabled = false;
          btnSave.disabled = true;
          stLbl.textContent = "● Kayıt sürüyor (düşük kapasite modu aktif)...";

          this._recTimer = global.setInterval(() => {
            const sec = Math.floor((Date.now() - t0) / 1000);
            const approxKb = Math.round(this._recChunks.reduce((a, b) => a + b.size, 0) / 1024);
            timerLbl.textContent = `Süre: ${sec}/${maxSec} sn · Boyut: ~${approxKb} KB`;
            if (sec >= maxSec) {
              this._stopRecordingStream();
            }
          }, 500);
        } catch (err) {
          stLbl.textContent = `Kamera/mikrofon açılamadı: ${err?.message || "izin veya donanım yok"}`;
        }
      });

      btnStop.addEventListener("click", () => this._stopRecordingStream());

      btnSave.addEventListener("click", async () => {
        if (!this._lastBlob || !chk.checked) return;
        btnSave.disabled = true;
        stLbl.textContent = "Vaka dosyasına kaydediliyor...";
        const resStr = (bodyEl.querySelector("#sudVidPreset").value || "640x360").split("|")[0];
        const fd = new FormData();
        fd.append("video", this._lastBlob, "seans_klip.webm");
        fd.append("consent", "true");
        fd.append("kvkk_owner_ack", "true");
        fd.append("device_key", detectDeviceKey() || "k2");
        fd.append("audience_scope", bodyEl.querySelector("#sudVidScope").value);
        fd.append("milestone_label", bodyEl.querySelector("#sudVidMilestone").value || "Seans");
        fd.append("duration_sec", String(this._lastDur || 1));
        fd.append("resolution", resStr);
        fd.append("recorded_by", activeAuthorMeta().role || "odyolog");

        const res = await fetch(`/api/cases/${encodeURIComponent(caseCode)}/videos`, { method: "POST", body: fd });
        if (res.ok) {
          this._renderVideoTab(bodyEl, caseCode);
        } else {
          btnSave.disabled = false;
          const er = await res.json().catch(() => ({}));
          stLbl.textContent = er.error || "Video kaydedilemedi.";
        }
      });

      bodyEl.querySelectorAll("[data-vid-id]").forEach((row) => {
        row.querySelector("[data-vid-del]")?.addEventListener("click", async () => {
          const vid = row.dataset.vidId;
          const rDel = await fetch(`/api/cases/${encodeURIComponent(caseCode)}/videos/${encodeURIComponent(vid)}`, { method: "DELETE" });
          if (rDel.ok) this._renderVideoTab(bodyEl, caseCode);
        });
      });
    }

    async _renderCloudTab(bodyEl, caseCode) {
      bodyEl.innerHTML = `
        <div class="sud-cj-kvkk">
          <strong>6698 Sayılı KVKK Veri Sorumluluğu Bildirimi:</strong>
          Vaka ölçüm yorumları, ses kayıtları ve kompakt seans videoları cihazda <strong>%100 yerel</strong> olarak saklanır.
          Bu dosyaların dışarı aktarılması, ebeveyn/akademisyen ile paylaşılması ve <strong>Google Drive</strong> veya diğer bulut kayıt alanlarına yedeklenmesi tamamen <strong>lisans sahibi kullanıcının sorumluluğundadır</strong>.
        </div>

        <div class="sud-cj-note">
          <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;font-weight:700;cursor:pointer;">
            <input type="checkbox" id="sudCloudKvkkChk" style="margin-top:3px;" />
            <span>KVKK gereği dışa aktarma, paylaşım ve bulut yedekleme sorumluluğunun lisans sahibi kullanıcı olarak şahsıma/kurumuma ait olduğunu onaylıyorum.</span>
          </label>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
            <button type="button" class="sud-eval-btn is-ok" id="sudCloudGdriveBtn" disabled>☁ Google Drive Klasörüne Yedekle</button>
            <button type="button" class="sud-eval-btn is-teal" id="sudCloudZipBtn" disabled>📦 Vaka Paketini İndir (OneDrive / iCloud / Bulut)</button>
            <button type="button" class="sud-eval-btn" id="sudCloudShareBtn" disabled>📤 Ebeveyn / Akademisyen Özeti Paylaş</button>
          </div>
          <div id="sudCloudResult" style="font-size:12px;line-height:1.45;color:#cbd5e1;">Onay kutucuğunu işaretlediğinizde yedekleme ve dışa aktarım araçları aktif olur.</div>
        </div>
      `;

      const chk = bodyEl.querySelector("#sudCloudKvkkChk");
      const bG = bodyEl.querySelector("#sudCloudGdriveBtn");
      const bZ = bodyEl.querySelector("#sudCloudZipBtn");
      const bS = bodyEl.querySelector("#sudCloudShareBtn");
      const resEl = bodyEl.querySelector("#sudCloudResult");

      chk.addEventListener("change", () => {
        const ok = Boolean(chk.checked);
        bG.disabled = !ok;
        bZ.disabled = !ok;
        bS.disabled = !ok;
      });

      const runBackup = async (provider) => {
        if (!chk.checked) return;
        resEl.textContent = "Yedek paketi hazırlanıyor...";
        const r = await fetch(`/api/cases/${encodeURIComponent(caseCode)}/cloud-backup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider, kvkk_licensee_ack: true }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          resEl.textContent = d.error || "Yedekleme başarısız.";
          return;
        }
        resEl.innerHTML = `
          ✓ <strong>${escHtml(d.filename)}</strong> (${escHtml(d.size_kb)} KB · ${escHtml(d.note_count)} yorum, ${escHtml(d.voice_count || 0)} ses, ${escHtml(d.video_count || 0)} video) hazırlandı.
          <br/><span style="opacity:.82;">Konum: ${escHtml(d.target_path || d.mode)}</span>
          ${d.download_url ? `<br/><a class="sud-eval-btn is-teal" style="margin-top:6px;" href="${escHtml(d.download_url)}" download="${escHtml(d.filename)}">⬇ Bilgisayara / Bulut Klasörüne İndir</a>` : ""}
        `;
        if (provider !== "google_drive" && d.download_url) {
          const a = document.createElement("a");
          a.href = d.download_url;
          a.download = d.filename;
          a.click();
        }
      };

      bG.addEventListener("click", () => runBackup("google_drive"));
      bZ.addEventListener("click", () => runBackup("cloud_zip"));
      bS.addEventListener("click", async () => {
        if (!chk.checked) return;
        const notes = await this.fetchCaseNotes(caseCode, true);
        const lines = notes.slice(0, 6).map((n) => `• ${n.device_label}: ${n.auto_commentary}`).join("\n");
        const shareText = `Sudeloji Klinik Takip Özeti (${caseCode})\n${lines || "Kayıtlı ölçüm özeti."}\n\n[KVKK gereği paylaşım lisans sahibinin sorumluluğundadır.]`;
        if (navigator.share) {
          try { await navigator.share({ title: `Sudeloji Vaka ${caseCode}`, text: shareText }); return; } catch {}
        }
        try {
          await navigator.clipboard.writeText(shareText);
          resEl.textContent = "✓ Ebeveyn / akademisyen özeti panoya kopyalandı.";
        } catch {
          resEl.textContent = shareText;
        }
      });
    }

    init() {
      injectStyles();
      const sched = () => global.setTimeout(() => this.refreshLiveWidget(false), 120);
      global.setTimeout(() => this.refreshLiveWidget(false), 260);
      global.addEventListener("sudeloji:view-changed", sched);
      global.addEventListener("sudeloji:k2-tab", sched);
      global.addEventListener("sudeloji:ai-drawer-toggled", sched);
      global.addEventListener("sudeloji:k2-ac40-updated", sched);
      document.addEventListener("click", (e) => {
        if (e.target?.closest?.("#view-k2 button, #sudLcdAiOpenBtn, #sudU47TopAiBtn")) {
          global.setTimeout(() => this.refreshLiveWidget(false), 180);
        }
      }, true);
    }
  }

  const ctrl = new SudClinicalCommentaryController();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => ctrl.init());
  } else {
    ctrl.init();
  }
  global.SudClinicalCommentary = ctrl;
})(window);
