(function (global) {
  "use strict";

  const DB_NAME = "SudelojiRealMediaDB";
  const DB_STORE = "media_cards";
  const HISTORY_KEY = "sudeloji_k1_history_v1";
  const AUDIO_CFG_KEY = "sudeloji_k1_audio_cfg_v1";
  const CLIN_QUEUE_KEY = "sudeloji_k1_clinician_queue_v1";
  const K1_VIEW_MODE_KEY = "sudeloji_k1_view_mode";
  const K1_FAV_KEY = "sudeloji_k1_favorites_v1";

  function loadK1Favorites() {
    try {
      const raw = JSON.parse(localStorage.getItem(K1_FAV_KEY) || "[]");
      return Array.isArray(raw) ? raw.map(String) : [];
    } catch { return []; }
  }

  function saveK1Favorites(ids) {
    try { localStorage.setItem(K1_FAV_KEY, JSON.stringify(ids || [])); } catch {}
  }

  const CATEGORIES = {
    tumu: "Tüm Sesler",
    hayvan: "Hayvanlar",
    ev: "Ev İçi",
    gunluk: "Günlük Yaşam",
    doga: "Doğa & Ulaşım",
    acil: "Acil & Uyarı",
    muzik: "Müzik & Ritim",
    konusma: "Aile Sesi",
  };

  const SERVER_CAT_MAP = {
    hayvan: "dis_ortam",
    ev: "ev_ici",
    gunluk: "ev_ici",
    doga: "dis_ortam",
    acil: "dis_ortam",
    muzik: "ev_ici",
    konusma: "aile_kayit",
  };

  const AGE_GROUPS = {
    "2_4":      { label: "2–4 Yaş",         cardCount: 2, cols: 2, rows: 1, hint: "2 geniş kart · masalsı belirgin ses ve görsel eşleştirme" },
    "5_7":      { label: "5–7 Yaş",         cardCount: 4, cols: 2, rows: 2, hint: "4 kart · illüstrasyonlu hayvan, ev, doğa ve müzik sesleri" },
    "8_12":     { label: "8–12 Yaş",        cardCount: 6, cols: 3, rows: 2, hint: "6 kart · modern genç tasarım, dikkat ve ince ayırt etme" },
    "yetiskin": { label: "Yetişkin Klinik", cardCount: 6, cols: 3, rows: 2, hint: "6 klinik kart · yetişkin odyoloji ve akustik ayırt etme" },
  };

  const CLINICAL_BUNDLES = {
    tiz_yuksek: {
      label: "Tiz / Yüksek Frekans (2–6 kHz)",
      ids: ["kus_civilti", "makas_kesme", "cay_bardagi", "anahtar_sesi", "duduk_sesi", "islik_sesi", "bisiklet_zili", "ucgen_zil", "yangin_alarm", "su_damla"],
    },
    bas_alcak: {
      label: "Alçak / Bas Frekans (< 1 kHz)",
      ids: ["gok_gurultu", "davul_ritim", "kopek_sesi", "kurbaga_sesi", "kapi_tiklama", "adim_sesi", "supurge_sesi", "tren_dudugu"],
    },
    orta_konusma: {
      label: "Orta Konuşma (0.5–2 kHz)",
      ids: ["kedi_sesi", "ordek_sesi", "horoz_otusu", "kapi_zili", "telefon_cali", "zil_okul", "araba_kornasi", "alkis_sesi", "bebek_gulme", "piyano_nota"],
    },
    gunluk_ev: {
      label: "Günlük Ev & Yaşam Temeli",
      ids: ["kapi_zili", "kapi_tiklama", "telefon_cali", "saat_tiktak", "caydanlik_islik", "klavye_sesi", "cay_bardagi", "su_dokme", "fermuar_sesi", "zil_okul"],
    },
    acil_guvenlik: {
      label: "Acil & Güvenlik Sirenleri",
      ids: ["ambulans_siren", "itfaiye_siren", "polis_siren", "acil_siren", "yangin_alarm", "cam_kirilma", "araba_kornasi", "duduk_sesi"],
    },
    hayvan_klasik: {
      label: "Hayvan Sesleri (Pediatrik Başlangıç)",
      ids: ["kedi_sesi", "kopek_sesi", "kus_civilti", "kurbaga_sesi", "ordek_sesi", "horoz_otusu", "baykus_sesi", "ari_vizilti"],
    },
  };

  // Dogal, robotik olmayan Turkce cumle havuzlari
  const PROMPT_PHRASES = [
    "Hangi ses çaldı? Doğru karta dokun!",
    "Sence bu hangi sesti? Haydi seç!",
    "Kulaklar hazır mı? Duyduğun kartı bul!",
    "Bakalım bunu tanıyacak mısın? Doğru resme dokun!",
    "İşte ses geldi! Sence hangi kart?",
    "Çok dikkatli dinledin, şimdi doğru kartı göster!",
    "Hadi bakalım, bu ses hangi karta ait?",
    "Duyduğun sesi resimlerden bulup dokun!",
  ];

  const PRAISE_PHRASES = [
    "Aaa, harikasın {name}! {sound} sesini şıp diye tanıdın!",
    "Vay canına {name}! Bu gerçekten {sound} sesiydi, süpersin!",
    "Bravo {name}! Kulakların çok keskin, {sound} doğru!",
    "Yaşasın! {sound} sesini tam isabetle yakaladın {name}!",
    "Alkış sana {name}! {sound} kartını hemen buldun!",
    "Aferin {name}, müthiş dinledin! Doğru cevap {sound}!",
    "İşte bu kadar! {sound} sesini hiç şaşırmadan bildin {name}!",
    "Harika bir kulak {name}! {sound} sesi tam doğru!",
    "Tebrikler {name}! {sound} sesini çok hızlı fark ettin!",
    "Süper gidiyorsun {name}, {sound} kartı tam yerinde!",
    "Ooo, ne güzel yakaladın {name}! Evet, bu {sound} sesiydi!",
    "Çok iyisin {name}! {sound} sesini hemen çözdün!",
  ];

  const STREAK_PHRASES = [
    "Vay canına {name}! Üst üste {streak} doğru oldu, {sound} da harika!",
    "İnanılmaz gidiyorsun {name}! Tam {streak} doğru seri, {sound} yine bildin!",
    "Durdurulamıyorsun {name}! {sound} ile serin {streak} oldu, bravo!",
  ];

  const MISS_PHRASES = [
    "Hoppala, çok yaklaştın {name}! Bu aslında {sound} sesiydi.",
    "Aaa, azıcık farklıymış {name}. Çalan {sound} sesiydi, bir sonrakinde yakalarız!",
    "Hımm, güzel denemeydi {name}! Doğrusu {sound} olacaktı, hadi devam edelim.",
    "Hiç sorun değil {name}, kulaklarımız yeni öğreniyor. Bu {sound} sesiydi.",
    "Neredeyse oluyordu {name}! Duyduğumuz ses {sound} idi, şimdi yenisine bakalım.",
    "Güzel dikkat {name}, bu seferki {sound} sesiydi. Bir sonrakinde kesin bulursun!",
    "Azıcık kaçırdık {name}, çalan {sound} kartıydı. Haydi beraber deneyelim!",
    "Olsun bakalım {name}! Bu ses {sound} idi, yavaş yavaş hepsini tanıyacağız.",
  ];

  const DEFAULT_AUDIO_CFG = {
    volume: 0.85,
    bassDb: 0,
    trebleDb: 0,
    pan: 0,
    maxClipSec: 2.6,
    voiceProfile: "cocuk_abla",
    speakPrompt: true,
    cheerEffects: true,
  };

  function makeAnimalSvgUri(bg1, bg2, bodySvg) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><radialGradient id="g" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></radialGradient></defs><circle cx="48" cy="48" r="44" fill="url(#g)" stroke="rgba(255,255,255,0.45)" stroke-width="2.5"/>${bodySvg}</svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  const EXTRA_ANIMAL_ITEMS = [
    {
      id: "aslan_kukreme", label: "Aslan Kükremesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#f59e0b", "#b45309", `<circle cx="48" cy="49" r="28" fill="#92400e"/><circle cx="48" cy="49" r="20" fill="#fbbf24"/><circle cx="32" cy="33" r="6" fill="#d97706"/><circle cx="64" cy="33" r="6" fill="#d97706"/><circle cx="41" cy="46" r="3" fill="#1e293b"/><circle cx="55" cy="46" r="3" fill="#1e293b"/><polygon points="48,50 43,55 53,55" fill="#7c2d12"/><path d="M41 59 Q48 64 55 59" stroke="#7c2d12" stroke-width="2.6" fill="none" stroke-linecap="round"/>`),
    },
    {
      id: "fil_borazan", label: "Fil Sesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#64748b", "#334155", `<ellipse cx="26" cy="47" rx="14" ry="19" fill="#94a3b8"/><ellipse cx="70" cy="47" rx="14" ry="19" fill="#94a3b8"/><circle cx="48" cy="46" r="20" fill="#cbd5e1"/><path d="M48 52 C48 67 57 73 63 67" stroke="#94a3b8" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="41" cy="42" r="3" fill="#0f172a"/><circle cx="55" cy="42" r="3" fill="#0f172a"/><path d="M36 58 Q33 65 38 66" stroke="#f8fafc" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M58 58 Q61 64 56 66" stroke="#f8fafc" stroke-width="3.2" fill="none" stroke-linecap="round"/>`),
    },
    {
      id: "maymun_sesi", label: "Maymun Sesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#a16207", "#713f12", `<circle cx="24" cy="46" r="9" fill="#92400e"/><circle cx="72" cy="46" r="9" fill="#92400e"/><circle cx="24" cy="46" r="5" fill="#fde68a"/><circle cx="72" cy="46" r="5" fill="#fde68a"/><circle cx="48" cy="48" r="22" fill="#78350f"/><ellipse cx="48" cy="54" rx="16" ry="13" fill="#fde68a"/><circle cx="41" cy="42" r="7" fill="#fde68a"/><circle cx="55" cy="42" r="7" fill="#fde68a"/><circle cx="41" cy="42" r="3" fill="#1e293b"/><circle cx="55" cy="42" r="3" fill="#1e293b"/><path d="M41 58 Q48 65 55 58" stroke="#78350f" stroke-width="2.8" fill="none" stroke-linecap="round"/>`),
    },
    {
      id: "yunus_islik", label: "Yunus Islığı", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#0284c7", "#0369a1", `<path d="M22 58 C24 34 50 24 68 38 C76 44 79 52 72 56 C64 60 54 54 44 60 C34 65 26 65 22 58 Z" fill="#7dd3fc"/><path d="M45 30 L55 20 L55 34 Z" fill="#38bdf8"/><path d="M24 58 L14 66 L26 67 Z" fill="#38bdf8"/><circle cx="62" cy="43" r="2.8" fill="#0f172a"/><path d="M64 49 Q71 51 74 47" stroke="#0c4a6e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`),
    },
    {
      id: "at_kisneme", label: "At Kişnemesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#b45309", "#7c2d12", `<polygon points="34,26 40,14 45,27" fill="#9a3412"/><polygon points="52,27 57,14 62,26" fill="#9a3412"/><rect x="34" y="25" width="28" height="40" rx="14" fill="#c2410c"/><ellipse cx="48" cy="60" rx="13" ry="10" fill="#fed7aa"/><circle cx="41" cy="40" r="3" fill="#1e293b"/><circle cx="55" cy="40" r="3" fill="#1e293b"/><circle cx="43" cy="60" r="2.2" fill="#7c2d12"/><circle cx="53" cy="60" r="2.2" fill="#7c2d12"/><path d="M46 24 L48 39 L50 24 Z" fill="#fff7ed"/>`),
    },
    {
      id: "koyun_meleme", label: "Koyun Melemesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#10b981", "#047857", `<circle cx="34" cy="36" r="12" fill="#f8fafc"/><circle cx="62" cy="36" r="12" fill="#f8fafc"/><circle cx="48" cy="28" r="13" fill="#ffffff"/><circle cx="29" cy="52" r="11" fill="#f1f5f9"/><circle cx="67" cy="52" r="11" fill="#f1f5f9"/><ellipse cx="48" cy="54" rx="15" ry="17" fill="#334155"/><circle cx="42" cy="50" r="2.8" fill="#ffffff"/><circle cx="54" cy="50" r="2.8" fill="#ffffff"/><path d="M44 61 Q48 65 52 61" stroke="#cbd5e1" stroke-width="2.3" fill="none" stroke-linecap="round"/>`),
    },
    {
      id: "inek_mogul", label: "İnek Mölemesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#16a34a", "#15803d", `<path d="M32 30 Q26 21 35 20" stroke="#fde68a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M64 30 Q70 21 61 20" stroke="#fde68a" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="29" y="27" width="38" height="36" rx="16" fill="#f8fafc"/><circle cx="38" cy="36" r="7" fill="#1e293b"/><ellipse cx="48" cy="59" rx="18" ry="12" fill="#fbcfe8"/><circle cx="41" cy="43" r="3" fill="#0f172a"/><circle cx="55" cy="43" r="3" fill="#0f172a"/><circle cx="42" cy="58" r="2.5" fill="#9d174d"/><circle cx="54" cy="58" r="2.5" fill="#9d174d"/>`),
    },
    {
      id: "kurt_uluma", label: "Kurt Uluması", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#475569", "#1e293b", `<polygon points="30,36 33,16 45,30" fill="#64748b"/><polygon points="66,36 63,16 51,30" fill="#64748b"/><polygon points="48,74 26,44 34,30 62,30 70,44" fill="#94a3b8"/><polygon points="48,72 34,48 48,54 62,48" fill="#e2e8f0"/><circle cx="40" cy="44" r="3" fill="#facc15"/><circle cx="56" cy="44" r="3" fill="#facc15"/><polygon points="48,66 43,60 53,60" fill="#0f172a"/>`),
    },
    {
      id: "marti_sesi", label: "Martı Sesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#0ea5e9", "#0284c7", `<path d="M18 54 Q34 32 48 46 Q62 32 78 54" stroke="#ffffff" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="48" cy="42" r="13" fill="#f8fafc"/><polygon points="48,46 66,50 48,53" fill="#f59e0b"/><circle cx="45" cy="40" r="2.6" fill="#0f172a"/>`),
    },
    {
      id: "penguen_sesi", label: "Penguen Sesi", sub: "Hayvanlar", category: "hayvan", synthAnimal: true,
      imgUrl: makeAnimalSvgUri("#06b6d4", "#0e7490", `<ellipse cx="48" cy="52" rx="22" ry="26" fill="#1e293b"/><ellipse cx="48" cy="57" rx="14" ry="18" fill="#f8fafc"/><circle cx="41" cy="40" r="4.5" fill="#ffffff"/><circle cx="55" cy="40" r="4.5" fill="#ffffff"/><circle cx="41" cy="40" r="2.2" fill="#0f172a"/><circle cx="55" cy="40" r="2.2" fill="#0f172a"/><polygon points="48,45 42,51 54,51" fill="#f97316"/>`),
    },
  ];

  function mergeExtraAnimals(baseList) {
    const out = Array.isArray(baseList) ? [...baseList] : [];
    const seen = new Set(out.map((x) => x.id));
    EXTRA_ANIMAL_ITEMS.forEach((a) => {
      if (!seen.has(a.id)) {
        out.push({ ...a });
        seen.add(a.id);
      }
    });
    return out;
  }

  let BUILTIN_ITEMS = [
  {
    "id": "kus_civilti",
    "label": "Kuş Cıvıltısı",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "kedi_sesi",
    "label": "Kedi Sesi",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "kopek_sesi",
    "label": "Köpek Sesi",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "kurbaga_sesi",
    "label": "Kurbağa Sesi",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "ari_vizilti",
    "label": "Arı Vızıltısı",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "baykus_sesi",
    "label": "Baykuş Sesi",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "horoz_otusu",
    "label": "Horoz Ötüşü",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "ordek_sesi",
    "label": "Ördek Sesi",
    "sub": "Hayvanlar",
    "category": "hayvan"
  },
  {
    "id": "kapi_zili",
    "label": "Kapı Zili",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "su_damla",
    "label": "Su Damlası",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "saat_tiktak",
    "label": "Saat Tik-Tak",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "telefon_cali",
    "label": "Telefon Çalması",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "kapi_tiklama",
    "label": "Kapı Tıklaması",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "caydanlik_islik",
    "label": "Çaydanlık Islığı",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "mikrodalga_bip",
    "label": "Mikrodalga Bipi",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "supurge_sesi",
    "label": "Elektrik Süpürgesi",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "bulut_yagmur",
    "label": "Yağmur Sesi",
    "sub": "Doğa",
    "category": "doga"
  },
  {
    "id": "tren_dudugu",
    "label": "Tren Düdüğü",
    "sub": "Ulaşım",
    "category": "doga"
  },
  {
    "id": "gok_gurultu",
    "label": "Gök Gürültüsü",
    "sub": "Doğa",
    "category": "doga"
  },
  {
    "id": "ruzgar_ugultu",
    "label": "Rüzgar Uğultusu",
    "sub": "Doğa",
    "category": "doga"
  },
  {
    "id": "deniz_dalgasi",
    "label": "Deniz Dalgası",
    "sub": "Doğa",
    "category": "doga"
  },
  {
    "id": "araba_kornasi",
    "label": "Araba Kornası",
    "sub": "Ulaşım",
    "category": "doga"
  },
  {
    "id": "ambulans_siren",
    "label": "Ambulans Sireni",
    "sub": "Acil & Uyarı",
    "category": "acil"
  },
  {
    "id": "bisiklet_zili",
    "label": "Bisiklet Zili",
    "sub": "Ulaşım",
    "category": "doga"
  },
  {
    "id": "yildiz_cani",
    "label": "Yıldız Çanı",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "davul_ritim",
    "label": "Davul Ritmi",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "ucgen_zil",
    "label": "Üçgen Zil",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "piyano_akoru",
    "label": "Piyano Akoru",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "flut_melodi",
    "label": "Flüt Melodisi",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "gitar_teli",
    "label": "Gitar Teli",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "ksilofon_sesi",
    "label": "Ksilofon",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "marakas_ritim",
    "label": "Marakas",
    "sub": "Müzik",
    "category": "muzik"
  },
  {
    "id": "klavye_sesi",
    "label": "Klavye Tuş Sesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "cay_bardagi",
    "label": "Çay Bardağı & Kaşık",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "kapi_gici",
    "label": "Kapı Açılma Sesi",
    "sub": "Ev İçi",
    "category": "ev"
  },
  {
    "id": "anahtar_sesi",
    "label": "Anahtar Şıngırtısı",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "makas_kesme",
    "label": "Makas Kesme",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "kagit_yirtma",
    "label": "Kağıt Çevirme",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "su_dokme",
    "label": "Bardağa Su Dökme",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "el_cirpma",
    "label": "Alkış / El Çırpma",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "adim_sesi",
    "label": "Ayak Sesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "fermuar_sesi",
    "label": "Fermuar Çekme",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "tabak_catal",
    "label": "Çatal Kaşık Sesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "dis_fircala",
    "label": "Diş Fırçalama",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "kamera_deklansor",
    "label": "Fotoğraf Makinesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "kahkaha_gulme",
    "label": "Gülme Sesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "oksuruk_sesi",
    "label": "Öksürük Sesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "zil_okul",
    "label": "Okul Zili",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "duduk_sesi",
    "label": "Düdük Sesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "islik_sesi",
    "label": "Islık Sesi",
    "sub": "Günlük Yaşam",
    "category": "gunluk"
  },
  {
    "id": "kar_yurume",
    "label": "Karlara Basma",
    "sub": "Doğa",
    "category": "doga"
  },
  {
    "id": "cam_kirilma",
    "label": "Cam Kırılması",
    "sub": "Acil & Uyarı",
    "category": "acil"
  },
  {
    "id": "itfaiye_siren",
    "label": "İtfaiye Sireni",
    "sub": "Acil & Uyarı",
    "category": "acil"
  },
  {
    "id": "polis_siren",
    "label": "Polis Sireni",
    "sub": "Acil & Uyarı",
    "category": "acil"
  },
  {
    "id": "acil_siren",
    "label": "Acil Durum Sireni",
    "sub": "Acil & Uyarı",
    "category": "acil"
  },
  {
    "id": "yangin_alarm",
    "label": "Yangın Alarmı",
    "sub": "Acil & Uyarı",
    "category": "acil"
  }
];
  BUILTIN_ITEMS = mergeExtraAnimals(BUILTIN_ITEMS);

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Turkce seslendirmede "Makas Kesme sesini" / "Kedi Sesi sesini" bozulmasini onleyen temizleyici
  function spokenSoundName(label) {
    const exact = {
      "Makas Kesme": "makas",
      "Çay Bardağı & Kaşık": "çay bardağı ve kaşık",
      "Alkış / El Çırpma": "alkış",
      "Kapı Tıklaması": "kapı tıklama",
      "Kapı Açılma Sesi": "kapı açılma",
      "Klavye Tuş Sesi": "klavye",
      "Bardağa Su Dökme": "su dökme",
      "Kağıt Çevirme": "kağıt",
      "Fermuar Çekme": "fermuar",
      "Çatal Kaşık Sesi": "çatal kaşık",
      "Diş Fırçalama": "diş fırçalama",
      "Fotoğraf Makinesi": "fotoğraf makinesi",
      "Karlara Basma": "karda yürüme",
      "Cam Kırılması": "cam kırılma",
      "Telefon Çalması": "telefon",
      "Mikrodalga Bipi": "mikrodalga",
      "Saat Tik-Tak": "saat",
    };
    if (exact[label]) return exact[label];
    let s = String(label || "")
      .replace(/&/g, " ve ")
      .replace(/\//g, " ")
      .replace(/\s+Sesi$/i, "")
      .replace(/\s+Kesme$/i, "")
      .replace(/\s+/g, " ")
      .trim();
    return s.toLocaleLowerCase("tr-TR");
  }

  function loadAudioCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(AUDIO_CFG_KEY) || "{}");
      return {
        volume: clamp(Number(raw.volume ?? DEFAULT_AUDIO_CFG.volume), 0.1, 1.0),
        bassDb: clamp(Number(raw.bassDb ?? DEFAULT_AUDIO_CFG.bassDb), -12, 12),
        trebleDb: clamp(Number(raw.trebleDb ?? DEFAULT_AUDIO_CFG.trebleDb), -12, 12),
        pan: clamp(Number(raw.pan ?? DEFAULT_AUDIO_CFG.pan), -1, 1),
        maxClipSec: clamp(Number(raw.maxClipSec ?? DEFAULT_AUDIO_CFG.maxClipSec), 1.2, 5.0),
        voiceProfile: String(raw.voiceProfile || DEFAULT_AUDIO_CFG.voiceProfile),
        speakPrompt: raw.speakPrompt !== undefined ? Boolean(raw.speakPrompt) : true,
        cheerEffects: raw.cheerEffects !== undefined ? Boolean(raw.cheerEffects) : true,
      };
    } catch {
      return { ...DEFAULT_AUDIO_CFG };
    }
  }

  function saveAudioCfg(cfg) {
    try { localStorage.setItem(AUDIO_CFG_KEY, JSON.stringify(cfg)); } catch {}
  }

  function loadSavedClinicianQueue() {
    try {
      const arr = JSON.parse(localStorage.getItem(CLIN_QUEUE_KEY) || "[]");
      return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
    } catch { return []; }
  }

  function saveClinicianQueue(ids) {
    try { localStorage.setItem(CLIN_QUEUE_KEY, JSON.stringify(ids)); } catch {}
  }

  function openMediaDB() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) return resolve(null);
      const req = global.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE, { keyPath: "id" });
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
    } catch { return []; }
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

  function mapServerCategory(srvCat) {
    if (srvCat === "aile_kayit") return "konusma";
    if (srvCat === "ev_ici") return "ev";
    if (srvCat === "dis_ortam") return "doga";
    return "ev";
  }

  function formatMmSs(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function loadHistoryStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
      return {
        sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
        trials: Array.isArray(raw.trials) ? raw.trials : [],
      };
    } catch {
      return { sessions: [], trials: [] };
    }
  }

  function saveHistoryStore(store) {
    try {
      store.sessions = store.sessions.slice(-120);
      store.trials = store.trials.slice(-1200);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(store));
    } catch {}
  }

  // Gercek kayitlarin basindaki sessizligi otomatik atlar ve tepe genligi olcer
  function analyzeAudioBuffer(buf) {
    const ch = buf.getChannelData(0);
    const sr = buf.sampleRate || 22050;
    let peak = 0;
    for (let i = 0; i < ch.length; i += 4) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
    const thresh = Math.max(0.014, peak * 0.08);
    let firstIdx = 0;
    for (let i = 0; i < ch.length; i += 16) {
      if (Math.abs(ch[i]) >= thresh) {
        firstIdx = Math.max(0, i - Math.floor(sr * 0.03));
        break;
      }
    }
    const startSec = firstIdx / sr;
    const makeupGain = peak > 0.005 && peak < 0.35 ? Math.min(3.6, 0.55 / peak) : 1.0;
    return { startSec: startSec < buf.duration - 0.3 ? startSec : 0, makeupGain, peak };
  }

  function injectStyles() {
    if (document.getElementById("sudeloji-child-studio-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-child-studio-style";
    st.textContent = `
      .cs-wrap {
        flex: 1 1 auto;
        min-height: 0;
        height: 100%;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--ink);
        border-radius: 13px;
        padding: 8px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        overflow: hidden;
      }

      .cs-head {
        flex: 0 0 auto;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 4px 8px;
      }
      .cs-title { font-size: 13.5px; font-weight: 700; color: var(--ink); line-height: 1.15; }
      .cs-hint { font-size: 10.5px; color: var(--muted); }

      .cs-pills { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
      .cs-pill {
        border: 1px solid var(--border);
        background: var(--panel);
        color: var(--ink);
        border-radius: 7px;
        padding: 3px 8px;
        font-size: 10.8px;
        font-weight: 600;
        cursor: pointer;
        transition: border-color 0.14s ease, transform 0.07s ease, background 0.14s ease;
      }
      .cs-pill:hover { border-color: var(--accent); }
      .cs-pill:active { transform: translateY(1.5px); }
      .cs-pill.active { background: var(--accent); border-color: var(--accent); color: #ffffff; }
      .cs-pill.clin-on { background: #b45309; border-color: #f59e0b; color: #fff; }
      .cs-pill.ai-on { background: #0f766e; border-color: #2dd4bf; color: #fff; }

      .cs-mini-sel {
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--ink);
        border-radius: 6px;
        padding: 2px 6px;
        font-size: 10.8px;
        font-weight: 600;
        cursor: pointer;
      }

      .cs-metrics-bar {
        flex: 0 0 auto;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border-radius: 9px;
        background: var(--panel);
        border: 1px solid var(--border);
        font-size: 11px;
      }
      .cs-metric-group { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .cs-m-chip {
        font-family: ui-monospace, Consolas, monospace;
        font-size: 10.8px;
        font-weight: 700;
        color: var(--ink);
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 7px;
        padding: 2px 7px;
      }
      .cs-m-chip.ok { color: #34d399; border-color: rgba(52, 211, 153, 0.45); }
      .cs-m-chip.accent { color: #38bdf8; border-color: rgba(56, 189, 248, 0.45); }
      .cs-m-chip.warn { color: #f59e0b; border-color: rgba(245, 158, 11, 0.50); }
      .cs-m-chip.btn-chip { cursor: pointer; }
      .cs-m-chip.btn-chip:hover { border-color: #38bdf8; }

      .cs-feedback-line {
        flex: 0 0 auto;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 5px 11px;
        border-radius: 9px;
        background: var(--panel);
        border: 1px solid var(--border);
        font-size: 12px;
        font-weight: 600;
        color: var(--ink);
      }
      .cs-feedback-line.ok { border-color: #22c55e; }
      .cs-feedback-line.miss { border-color: #f59e0b; }
      .cs-reward-video {
        width: 120px; max-height: 68px; border-radius: 7px;
        border: 1px solid var(--border); background: #000;
      }

      .cs-grid {
        flex: 1 1 auto;
        min-height: 0;
        display: grid;
        grid-template-columns: repeat(var(--cs-cols, 3), minmax(0, 1fr));
        grid-template-rows: repeat(var(--cs-rows, 2), minmax(0, 1fr));
        gap: 9px;
      }
      .cs-grid.locked { opacity: 0.58; pointer-events: none; }

      .cs-card {
        position: relative;
        overflow: hidden;
        height: 100%;
        min-height: 0;
        background: var(--panel);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 7px 10px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        cursor: pointer;
        color: var(--ink);
        box-shadow: 0 4px 0 rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.10);
        transition: transform 0.08s ease, box-shadow 0.08s ease, border-color 0.14s ease, filter 0.14s ease;
      }
      .cs-card:hover {
        border-color: #4aa8c2;
        box-shadow: 0 4px 0 rgba(0, 0, 0, 0.48), 0 0 0 1px rgba(74, 168, 194, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.18);
        filter: brightness(1.06);
      }
      .cs-card:active {
        transform: translateY(3px);
        box-shadow: 0 1px 0 rgba(0, 0, 0, 0.45), inset 0 2px 8px rgba(0, 0, 0, 0.55);
      }
      .cs-card.hit {
        border-color: #22c55e;
        box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.48), inset 0 0 18px rgba(34, 197, 94, 0.20);
      }
      .cs-card.miss {
        border-color: #ef4444;
        box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.45), inset 0 0 18px rgba(239, 68, 68, 0.16);
      }
      .cs-card.target-hint {
        border-color: #f59e0b;
      }

      .cs-color-icon {
        width: clamp(48px, 7.8vh, 74px);
        height: clamp(48px, 7.8vh, 74px);
        object-fit: contain;
        display: block;
        filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.35));
      }
      .cs-real-img {
        width: clamp(60px, 8.8vh, 92px);
        height: clamp(50px, 7.2vh, 74px);
        object-fit: cover;
        border-radius: 9px;
        border: 1px solid var(--border);
      }
      .cs-tag {
        position: absolute; top: 6px; right: 7px;
        font-size: 9.5px; font-weight: 700;
        background: var(--surface); color: var(--ink);
        border: 1px solid var(--border); padding: 1px 6px; border-radius: 999px;
      }
      .cs-lbl {
        font-size: clamp(12.2px, 1.48vh, 14.5px);
        color: var(--ink); font-weight: 700; text-align: center; line-height: 1.15;
      }
      .cs-sub { font-size: 10.5px; color: var(--muted); line-height: 1.1; }

      .cs-footer {
        flex: 0 0 auto;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 6px 8px;
        padding-top: 4px;
        border-top: 1px solid var(--border);
      }

      .cs-transport {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        padding: 3px 6px;
        border-radius: 10px;
        background: var(--panel);
        border: 1px solid var(--border);
      }
      .cs-tbtn {
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--ink);
        border-radius: 7px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 3px;
        box-shadow: 0 2px 0 rgba(0, 0, 0, 0.38);
        transition: border-color 0.14s ease, transform 0.07s ease;
      }
      .cs-tbtn:hover:not(:disabled) { border-color: #38bdf8; }
      .cs-tbtn:active:not(:disabled) { transform: translateY(2px); box-shadow: none; }
      .cs-tbtn:disabled { opacity: 0.40; cursor: not-allowed; }
      .cs-tbtn.active { border-color: #38bdf8; color: #38bdf8; }
      .cs-tbtn.stop:hover:not(:disabled) { border-color: #ef4444; color: #ef4444; }
      .cs-tstate {
        font-family: ui-monospace, Consolas, monospace;
        font-size: 10.2px;
        color: var(--muted);
        padding: 0 4px;
        min-width: 58px;
        text-align: center;
      }

      /* OPAK MODALLAR (MEDYA EKLE + SES/EQ + ODYOLOG HEDEF/GRUP SECICI) */
      .cs-modal-backdrop {
        position: fixed; inset: 0; z-index: 9500;
        background: rgba(5, 9, 15, 0.78);
        display: none; align-items: center; justify-content: center; padding: 16px;
      }
      .cs-modal-backdrop.open { display: flex; }
      .cs-modal-card {
        width: min(820px, 96vw); max-height: 88dvh;
        background: var(--surface); color: var(--ink);
        border: 1px solid var(--border); border-radius: 13px;
        overflow: hidden; display: flex; flex-direction: column;
        opacity: 1; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.74);
      }
      .cs-modal-card.audio-eq { width: min(560px, 95vw); }
      .cs-modal-head {
        flex: 0 0 auto; background: var(--panel); border-bottom: 1px solid var(--border);
        padding: 10px 15px; display: flex; justify-content: space-between; align-items: center; gap: 10px;
      }
      .cs-modal-head strong { font-size: 13.5px; font-weight: 700; color: var(--ink); }
      .cs-modal-close {
        border: 1px solid var(--border); background: var(--surface); color: var(--ink);
        border-radius: 8px; padding: 5px 11px; font-size: 12px; font-weight: 700; cursor: pointer;
      }
      .cs-modal-close:hover { border-color: #ef4444; color: #ef4444; }
      .cs-modal-body {
        flex: 1 1 auto; overflow-y: auto; padding: 13px 15px;
        display: grid; gap: 10px; background: var(--surface);
      }
      .cs-drawer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 9px; }
      .cs-arch-list { display: grid; gap: 6px; max-height: 145px; overflow-y: auto; }
      .cs-arch-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 6px 10px; border-radius: 8px; background: var(--panel);
        border: 1px solid var(--border); font-size: 11.5px;
      }
      .cs-modal-foot {
        flex: 0 0 auto; background: var(--panel); border-top: 1px solid var(--border);
        padding: 10px 15px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
      }

      .cs-eq-box {
        background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
        padding: 9px 11px; display: grid; gap: 6px;
      }
      .cs-eq-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; }
      .cs-eq-val { font-family: ui-monospace, Consolas, monospace; font-size: 12px; font-weight: 700; color: #38bdf8; }
      .cs-eq-box input[type="range"] { width: 100%; accent-color: #38bdf8; cursor: pointer; margin: 0; }
      .cs-pan-btns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }

      /* ODYOLOG HEDEF & GRUP SECICI LISTESI */
      .cs-clin-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(225px, 1fr));
        gap: 6px;
      }
      .cs-clin-item {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        padding: 6px 8px; border-radius: 8px;
        background: var(--panel); border: 1px solid var(--border);
        font-size: 11.5px;
      }
      .cs-clin-item.selected { border-color: #38bdf8; background: rgba(56, 189, 248, 0.12); }
      .cs-clin-item label { display: flex; align-items: center; gap: 6px; cursor: pointer; flex: 1; min-width: 0; }
      .cs-clin-item span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      @media (max-width: 780px) {
        .cs-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; grid-template-rows: auto !important; }
        .cs-card { min-height: 112px; }
      }

      /* KLINISYEN LISTE MODU (SADE TABLO + FREKANS BANT & FAVORILER) */
      .cs-mode-seg {
        display: inline-flex;
        align-items: center;
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 2px;
        gap: 2px;
        background: var(--panel);
      }
      .cs-mode-seg .cs-pill {
        border: none !important;
        background: transparent !important;
        border-radius: 6px !important;
        padding: 3px 9px !important;
      }
      .cs-mode-seg .cs-pill.active {
        background: var(--teal, #2B95D6) !important;
        color: #ffffff !important;
      }
      .cs-clin-list-pane {
        border: 1px solid var(--border);
        border-radius: 10px;
        background: var(--surface);
        padding: 12px;
        display: grid;
        gap: 10px;
      }
      .cs-clin-list-pane[hidden] { display: none !important; }
      .cs-clin-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .cs-clin-bar-l, .cs-clin-bar-r {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .cs-clin-input, .cs-clin-sel {
        height: 32px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: var(--panel);
        color: var(--ink);
        font-size: 12px;
      }
      .cs-clin-input { min-width: 200px; }
      .cs-clin-table-wrap {
        max-height: 52dvh;
        overflow-y: auto;
        border: 1px solid var(--border);
        border-radius: 8px;
      }
      .cs-clin-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.5px;
      }
      .cs-clin-table th {
        position: sticky;
        top: 0;
        background: var(--panel);
        color: var(--muted);
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        text-align: left;
        padding: 8px 10px;
        border-bottom: 1px solid var(--border);
        z-index: 2;
      }
      .cs-clin-table td {
        padding: 7px 10px;
        border-bottom: 1px solid var(--border);
        color: var(--ink);
        vertical-align: middle;
      }
      .cs-clin-row { cursor: pointer; transition: background 0.1s ease; }
      .cs-clin-row:hover { background: rgba(43, 149, 214, 0.08); }
      .cs-clin-row.is-playing {
        background: rgba(43, 149, 214, 0.16);
      }
      .cs-clin-num {
        font-family: ui-monospace, Consolas, monospace;
        font-variant-numeric: tabular-nums;
        color: var(--muted);
        width: 38px;
      }
      .cs-clin-badge {
        display: inline-block;
        padding: 2px 7px;
        border-radius: 6px;
        border: 1px solid var(--border);
        background: var(--panel);
        font-size: 11px;
        color: var(--muted);
        white-space: nowrap;
      }
      .cs-clin-fav-btn {
        border: 1px solid var(--border);
        background: var(--panel);
        color: var(--muted);
        border-radius: 6px;
        width: 28px;
        height: 26px;
        cursor: pointer;
        font-size: 13px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .cs-clin-fav-btn.is-fav {
        color: #f59e0b;
        border-color: #f59e0b;
        background: rgba(245, 158, 11, 0.12);
      }
      .cs-clin-play-btn {
        height: 26px;
        padding: 0 10px;
        border-radius: 6px;
        border: 1px solid var(--teal, #2B95D6);
        background: rgba(43, 149, 214, 0.12);
        color: var(--teal, #2B95D6);
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .cs-clin-row.is-playing .cs-clin-play-btn {
        background: var(--teal, #2B95D6);
        color: #ffffff;
      }
      .cs-clin-chips {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .cs-clin-chip {
        height: 26px;
        padding: 0 9px;
        border-radius: 6px;
        border: 1px solid var(--border);
        background: var(--panel);
        color: var(--ink);
        font-size: 11.2px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .cs-clin-chip.active {
        background: var(--teal, #2B95D6);
        border-color: var(--teal, #2B95D6);
        color: #FFFFFF;
      }
      .cs-clin-qbtn {
        height: 24px;
        padding: 0 8px;
        border-radius: 6px;
        border: 1px solid var(--border);
        background: var(--panel);
        color: var(--ink);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      .cs-clin-qbtn.in-q {
        border-color: #2BB673;
        color: #15803D;
        background: rgba(43, 182, 115, 0.12);
      }
      .cs-clin-transport {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 8px 12px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: var(--panel);
        font-size: 12px;
      }
      .cs-clin-tr-l, .cs-clin-tr-r {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .cs-clin-wave {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        height: 18px;
      }
      .cs-clin-wave i {
        display: block;
        width: 2.5px;
        height: 6px;
        border-radius: 2px;
        background: var(--muted);
        opacity: 0.45;
      }
      .cs-clin-transport.is-playing .cs-clin-wave i {
        background: var(--teal, #2B95D6);
        opacity: 1;
        height: 14px;
      }
    `;
    document.head.appendChild(st);
  }

  class SudelojiChildStudio {
    constructor(opts = {}) {
      this.dsp = opts.dsp || null;
      this.getSessionId = opts.getSessionId || (() => null);
      this.getPatientLabel = opts.getPatientLabel || (() => global.SudCaseContext?.getPatientName?.("Danışan") || "Danışan");
      this.onTrialLogged = opts.onTrialLogged || (() => {});
      this.host = null;
      this.modalEl = null;
      this.audioModalEl = null;
      this.clinModalEl = null;

      this.ageKey = "5_7";
      this.iconStyle = "5_7"; // 2_4 | 5_7 | 8_12 | yetiskin
      this.categoryKey = "tumu";
      this.sourceMode = "mix";
      this.audioMode = "real";
      this.evalMode = "random"; // random | clinician | ai
      this.realAudioMap = {};
      this.voiceFeedbackOn = true;
      this.k1ViewMode = (() => {
        try {
          const savedMode = localStorage.getItem(K1_VIEW_MODE_KEY) || localStorage.getItem("sudeloji_k1_view_mode_v1");
          return savedMode === "clinician" ? "clinician" : "card";
        } catch { return "card"; }
      })();
      this.clinFavIds = new Set(loadK1Favorites());
      this.clinFavOnly = false;
      this.clinBandFilter = "all";
      this.clinCatFilter = "tumu";
      this.clinSearchTerm = "";

      // Odyolog kuyrugu & gecmis turlar (Onceki/Sonraki icin)
      this.clinicianQueueIds = loadSavedClinicianQueue();
      this.clinicianCursor = 0;
      this.aiQueueIds = [];
      this.aiCursor = 0;
      this.roundHistory = [];
      this.historyCursor = -1;
      this.recentPhrases = [];

      // Web Audio EQ + Stereo Pan + Safety Calibration + Mutex
      this.audioCfg = loadAudioCfg();
      this._ac = null;
      this._lowShelf = null;
      this._highShelf = null;
      this._panner = null;
      this._masterGain = null;
      this._calChain = null;
      this.audioBufferCache = new Map();

      this.playToken = 0;
      this.roundSeq = 0;
      this.phase = "idle"; // idle | stimulus | awaiting | feedback
      this.playbackStatus = "idle"; // idle | playing | paused | tts
      this.activeSource = null;
      this.activeClipGain = null;
      this.activeAudioEl = null;
      this.voiceAudioEl = null;
      this.clipStopTimer = null;
      this.playStartedCtxTime = 0;
      this.playBaseOffset = 0;
      this.pausedOffsetSec = 0;
      this.currentPlayUrl = null;
      this.currentSynthFallbackUrl = null;
      this.currentRoundCards = [];

      this.autoPlayActive = false;
      this.autoTotalRounds = 10;
      this.autoTimer = null;
      this.clockTimer = null;
      this.sessionStartMs = 0;
      this.pausedElapsedMs = 0;
      this.currentRunId = null;

      this.stars = 0;
      this.totalAttempts = 0;
      this.correctAttempts = 0;
      this.streak = 0;
      this.rtList = [];

      this.activeTarget = null;
      this.unlockedAt = 0;
      this.localItems = [];
      this.sharedItems = [];
      this.shuffleBags = {};
      this.objectUrls = [];
      this.liveRecorder = null;
      this.recordedChunks = [];
      this.recordedBlob = null;
    }

    async mount(el) {
      if (!el) return;
      injectStyles();
      this.host = el;
      this.host.innerHTML = this._template();
      this._mountModal();
      this._mountAudioModal();
      this._mountClinicianModal();
      this._bindEvents();
      this._bindVisibilityGuard();
      await this._loadAllCustomItems();
      this._renderPreviewCards();
      this._applyK1ViewMode(this.k1ViewMode);
      this._renderClinListPane();
      this._updateAudioBadge();
      this._updateEvalModeUI();
      this._updateTransportUI();

      global.SudelojiK1StudioActive = this;
      try {
        global.dispatchEvent(new CustomEvent("sudeloji:k1-mounted", { detail: { studio: this } }));
      } catch {}

      global.addEventListener("sudeloji:reload-archive", async () => {
        await this._loadAllCustomItems();
        this._renderPreviewCards();
        this._renderClinListPane();
      });
      global.addEventListener("sudeloji:k1-archive-ready", () => {
        this._renderClinListPane();
      });
      global.addEventListener("sudeloji:role-mode-changed", (e) => {
        const km = e?.detail?.preset?.k1Mode;
        if (km === "clinician" || km === "card") {
          this._applyK1ViewMode(km);
        }
      });
    }

    _template() {
      const ageBtns = Object.entries(AGE_GROUPS)
        .map(([k, v]) => `<button type="button" class="cs-pill ${k === this.ageKey ? "active" : ""}" data-age="${k}">${v.label}</button>`)
        .join("");
      const catBtns = Object.entries(CATEGORIES)
        .map(([k, v]) => `<button type="button" class="cs-pill ${k === this.categoryKey ? "active" : ""}" data-cat="${k}">${v}</button>`)
        .join("");

      return `
        <div class="cs-wrap k1-compact-bars" id="csWrap" data-k1-game="explore">
          <div class="cs-head">
            <div>
              <div class="cs-title">Çocuk Ses, Resim &amp; Video Eşleştirme Stüdyosu</div>
              <div id="csAgeHint" class="cs-hint">${AGE_GROUPS[this.ageKey].hint} · ${BUILTIN_ITEMS.length} ses kartı</div>
            </div>
            <div class="cs-pills">
              <button id="csVoiceToggleBtn" class="cs-pill active" type="button" title="Doğru/yanlış sesli konuşma ve soru okuma">Sesli Konuşma: AÇIK</button>
              <button id="csCheerToggleBtn" class="cs-pill ${this.audioCfg.cheerEffects ? "active" : ""}" type="button" title="Alkış ve coşkulu nidalar">Alkış &amp; Nida: ${this.audioCfg.cheerEffects ? "AÇIK" : "KAPALI"}</button>
              <button id="csAudioCfgBtn" class="cs-pill" type="button" title="Ses seviyesi, TTS profili, Bas/Tiz EQ, Sağ/Sol kulak">⚙ Ses / EQ / Kulak</button>
              <a class="cs-pill" href="/gelisim" style="text-decoration:none;">Gelişim ↗</a>
              <button id="csCompactBarsBtn" class="cs-pill" type="button" title="Üst filtre çubuklarını gizle/göster">Çubukları Gizle</button>
              <button id="csChildFsBtn" class="cs-pill active" type="button" title="Çocuk için tam ekran büyük kart modu">⛶ Çocuk Tam Ekran</button>
              <button id="csOpenModalBtn" class="btn" type="button" style="padding:3.5px 8px; font-size:10.8px;">+ Medya Ekle</button>
            </div>
          </div>

          <div class="cs-head cs-therapist-row">
            <div class="cs-pills" id="csAgePills">${ageBtns}</div>
            <div class="cs-pills" id="csCatPills">${catBtns}</div>
            <div class="cs-pills" id="csAudioModePills" title="Gerçek çevre kaydı veya ölçülebilir sentez">
              <button type="button" class="cs-pill active" data-amode="real">Gerçek Ses</button>
              <button type="button" class="cs-pill" data-amode="synth">Sentez</button>
              <button type="button" class="cs-pill" data-amode="mix">Karma</button>
            </div>
            <div class="cs-pills" id="csEvalModePills" title="Hedef ses seçim modu">
              <button type="button" class="cs-pill active" data-emode="random">Rastgele</button>
              <button type="button" class="cs-pill" data-emode="clinician" id="csClinModeBtn">🎯 Odyolog Seçimi</button>
              <button type="button" class="cs-pill" data-emode="ai" id="csAiModeBtn">🤖 AI Adaptif</button>
            </div>
          </div>

          <div class="cs-metrics-bar">
            <div class="cs-metric-group">
              <span class="cs-m-chip accent" id="csTimerBox">Süre: 00:00</span>
              <span class="cs-m-chip" id="csRoundBox">Tur: 0 / 10</span>
              <span class="cs-m-chip ok" id="csAccBox">Başarı: %0 (0/0)</span>
              <span class="cs-m-chip" id="csRtBox">Ort. Tepki: —</span>
              <span class="cs-m-chip" id="csStarsBox">★ 0</span>
              <span class="cs-m-chip warn" id="csQueueBadge" style="display:none; cursor:pointer;" title="Odyolog / AI hedef listesini düzenle">Kuyruk: 0</span>
            </div>
            <div class="cs-metric-group">
              <button type="button" class="cs-m-chip btn-chip" id="csAudioStatusChip" title="Ses, TTS, EQ ve Kulak ayarları">Ses %85 · Çift</button>
              <select id="csSourceSel" class="cs-mini-sel" title="Arşiv kaynağı">
                <option value="mix">Kaynak: Karma</option>
                <option value="shared">Ortak Arşiv</option>
                <option value="local">Yalnız Bu Cihaz</option>
              </select>
              <span id="csArchiveCount" style="font-size:10.5px; color:var(--muted);">Arşiv: 0·0</span>
            </div>
          </div>

          <div id="csFeedbackLine" class="cs-feedback-line">
            <span id="csPrompt">Keşif Modu: İstediğin 3B hologram karta dokun ve sesini dinle! Test için <strong>Yeni Ses Çal</strong> veya <strong>🎮 Oyun &amp; Dünya Seç</strong> kullan.</span>
            <div style="display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <div class="cs-mode-seg" id="csViewModeSeg" role="group" aria-label="K1 Görünüm Modu">
                <button type="button" class="cs-pill ${this.k1ViewMode === "clinician" ? "active" : ""}" data-k1mode="clinician">Mod: Klinisyen Liste</button>
                <button type="button" class="cs-pill ${this.k1ViewMode === "card" ? "active" : ""}" data-k1mode="card">Çocuk Kart</button>
              </div>
              <button id="csShuffleCardsBtn" class="k1-shuffle-btn" type="button" title="Kısır döngü olmadan yeni ses kartları getir">🎲 Yeni Kartlar</button>
              <video id="csRewardVideo" class="cs-reward-video" style="display:none;" controls playsinline></video>
              <button id="csExitChildFsBtn" class="cs-pill cs-exit-fs-btn" type="button" style="display:none;">✕ Terapist Görünümü (ESC)</button>
            </div>
          </div>

          <div id="csClinListPane" class="cs-clin-list-pane" hidden aria-label="Klinisyen Liste Modu">
            <div class="cs-clin-bar">
              <div class="cs-clin-bar-l">
                <input id="csClinListSearch" class="cs-clin-input" type="search" placeholder="Ses dosyası veya kategori ara..." aria-label="Ses listesinde ara" />
                <select id="csClinCatSel" class="cs-clin-sel" aria-label="Kategori filtresi">
                  ${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}
                </select>
                <select id="csClinBandSel" class="cs-clin-sel" aria-label="Frekans bandı ve klinik grup filtresi">
                  <option value="all">Frekans / Grup: Tümü</option>
                  ${Object.entries(CLINICAL_BUNDLES).map(([k, b]) => `<option value="${k}">${b.label}</option>`).join("")}
                </select>
              </div>
              <div class="cs-clin-bar-r">
                <button type="button" class="cs-pill" id="csClinFavOnlyBtn" aria-pressed="false">★ Favoriler (0)</button>
                <span id="csClinListCount" style="font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums;">0 ses</span>
              </div>
            </div>
            <div class="cs-clin-chips" id="csClinFilterChips">
              <button type="button" class="cs-clin-chip active" data-clin-band="all">Tümü</button>
              <button type="button" class="cs-clin-chip" data-clin-band="bas_alcak">Alçak &lt;1 kHz</button>
              <button type="button" class="cs-clin-chip" data-clin-band="orta_konusma">Orta Konuşma</button>
              <button type="button" class="cs-clin-chip" data-clin-band="tiz_yuksek">Tiz 2–6 kHz</button>
              <button type="button" class="cs-clin-chip" data-clin-band="gunluk_ev">Günlük Ev</button>
              <button type="button" class="cs-clin-chip" data-clin-band="acil_guvenlik">Acil Siren</button>
              <button type="button" class="cs-clin-chip" data-clin-band="hayvan_klasik">Hayvanlar</button>
            </div>
            <div class="cs-clin-table-wrap">
              <table class="cs-clin-table">
                <thead>
                  <tr>
                    <th>Oynat</th>
                    <th>Ses Dosyası Adı</th>
                    <th>Kategori</th>
                    <th>Frekans / Bant</th>
                    <th>Süre</th>
                    <th>Favori</th>
                    <th>Aksiyon</th>
                  </tr>
                </thead>
                <tbody id="csClinListBody"></tbody>
              </table>
            </div>
            <div class="cs-clin-transport" id="csClinTransportBar" aria-label="Klinisyen Liste Oynatıcı">
              <div class="cs-clin-tr-l">
                <button type="button" class="cs-clin-chip" id="csClinTrPrev" title="Önceki ses">⏮</button>
                <button type="button" class="cs-clin-play-btn" id="csClinTrPlay" title="Seçili sesi çal">▶ Çal</button>
                <button type="button" class="cs-clin-chip" id="csClinTrStop" title="Durdur">■</button>
                <button type="button" class="cs-clin-chip" id="csClinTrNext" title="Sonraki ses">⏭</button>
                <span class="cs-clin-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
                <span id="csClinNowPlaying" style="font-weight:700;">Şu an Çalınan: Hazır</span>
              </div>
              <div class="cs-clin-tr-r">
                <span style="font-size:11px;color:var(--muted);">Ses:</span>
                <input id="csClinVolRange" type="range" min="10" max="100" step="5" value="${Math.round((this.audioCfg.volume || 0.85) * 100)}" style="width:92px;accent-color:var(--teal,#2B95D6);" aria-label="Klinisyen Ses Seviyesi" />
                <span id="csClinVolLbl" style="font-family:ui-monospace,Consolas,monospace;font-size:11px;font-variant-numeric:tabular-nums;">%${Math.round((this.audioCfg.volume || 0.85) * 100)}</span>
              </div>
            </div>
          </div>

          <div id="csGrid" class="cs-grid"></div>
          <div id="k1ExtraStage" aria-live="polite"></div>

          <div class="cs-footer">
            <div class="btn-row">
              <button id="csAutoPlayBtn" class="btn ok" type="button">▶ Kendi Başına Oyna (10 Tur)</button>
              <button id="csStopAutoBtn" class="btn danger" type="button" style="display:none;">■ Oturumu Bitir</button>
            </div>

            <div class="cs-transport" aria-label="Ses ve Tur Kontrolleri">
              <button id="csBtnPrev" class="cs-tbtn" type="button" title="Önceki Ses / Tur" disabled>⏮ Önceki</button>
              <button id="csBtnPlay" class="cs-tbtn" type="button" title="Oynat / Devam Et">▶ Play</button>
              <button id="csBtnPause" class="cs-tbtn" type="button" title="Duraklat" disabled>⏸ Pause</button>
              <button id="csBtnStop" class="cs-tbtn stop" type="button" title="Tüm Sesleri Anında Sustur" disabled>■ Stop</button>
              <button id="csBtnReplay" class="cs-tbtn" type="button" title="Aktif Sesi Baştan Tekrar Çal" disabled>↺ Replay</button>
              <button id="csBtnNext" class="cs-tbtn" type="button" title="Sonraki Ses / Tur">Sonraki ⏭</button>
              <span id="csTransportState" class="cs-tstate">Hazır</span>
            </div>

            <div class="btn-row">
              <button id="csClinOpenBtn" class="btn" type="button" title="Odyolog hedef ses ve grup seçici">🎯 Hedef / Grup</button>
              <button id="csPlayBtn" class="btn primary" type="button">Yeni Ses Çal</button>
            </div>
          </div>
        </div>
      `;
    }

    _mountModal() {
      const existing = document.getElementById("csMediaModalBackdrop");
      if (existing) existing.remove();
      const catOpts = Object.entries(CATEGORIES)
        .filter(([k]) => k !== "tumu")
        .map(([k, v]) => `<option value="${k}">${v}</option>`)
        .join("");

      const backdrop = document.createElement("div");
      backdrop.id = "csMediaModalBackdrop";
      backdrop.className = "cs-modal-backdrop";
      backdrop.innerHTML = `
        <div class="cs-modal-card" role="dialog" aria-modal="true" aria-label="Gerçek Medya Kartı Ekle">
          <div class="cs-modal-head">
            <strong>Gerçek Medya Kartı Ekle (Yerel + İsteğe Bağlı Ortak Sunucu Arşivi)</strong>
            <button type="button" class="cs-modal-close" id="csCloseModalBtn">✕ Kapat</button>
          </div>
          <div class="cs-modal-body">
            <label style="display:flex; align-items:center; gap:8px; font-size:12px; color:var(--ink); cursor:pointer;">
              <input id="csShareServerChk" type="checkbox" />
              <span>Kişisel veri içermiyor; sunucudaki <strong>Ortak Arşive</strong> de ekle</span>
            </label>
            <div class="cs-drawer-grid">
              <div class="field" style="margin:0;"><label for="csNewLabel">Kart Adı</label><input id="csNewLabel" class="text-input" placeholder="Örn: Kedi, Kapı Zili, Anne" /></div>
              <div class="field" style="margin:0;"><label for="csNewCat">Kategori</label><select id="csNewCat" class="text-input">${catOpts}</select></div>
              <div class="field" style="margin:0;"><label for="csNewImg">Gerçek Fotoğraf (.jpg/.png)</label><input id="csNewImg" class="text-input" type="file" accept="image/*" /></div>
              <div class="field" style="margin:0;"><label for="csNewAudio">Gerçek Ses Dosyası (.mp3/.wav)</label><input id="csNewAudio" class="text-input" type="file" accept="audio/*" /></div>
              <div class="field" style="margin:0;"><label for="csNewVideo">Ödül Videosu (.mp4/.webm)</label><input id="csNewVideo" class="text-input" type="file" accept="video/*" /></div>
              <div class="field" style="margin:0;">
                <label>Mikrofondan Hızlı Ses Kaydet</label>
                <div class="btn-row" style="align-items:center;">
                  <button id="csMicRecBtn" class="btn" type="button" style="padding:5px 9px; font-size:11px;">Kaydet</button>
                  <button id="csMicStopBtn" class="btn danger" type="button" style="padding:5px 9px; font-size:11px;" disabled>Durdur</button>
                  <span id="csMicStat" style="font-size:11px; color:var(--muted);">Hazır</span>
                </div>
              </div>
            </div>
            <div style="font-size:12px; font-weight:600; color:var(--muted);">Kayıtlı Gerçek Medya Kartları</div>
            <div id="csArchList" class="cs-arch-list"></div>
          </div>
          <div class="cs-modal-foot">
            <span id="csSaveMsg" style="font-size:11.5px; color:var(--muted);">Kart eklendiğinde oyun havuzuna anında katılır.</span>
            <div class="btn-row">
              <button id="csCancelModalBtn" class="btn" type="button">Kapat</button>
              <button id="csSaveCardBtn" class="btn ok" type="button">Kartı Arşive Ekle</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
      this.modalEl = backdrop;
    }

    _mountAudioModal() {
      const existing = document.getElementById("csAudioModalBackdrop");
      if (existing) existing.remove();
      const c = this.audioCfg;
      const backdrop = document.createElement("div");
      backdrop.id = "csAudioModalBackdrop";
      backdrop.className = "cs-modal-backdrop";
      backdrop.innerHTML = `
        <div class="cs-modal-card audio-eq" role="dialog" aria-modal="true" aria-label="Ses, TTS, Ekolayzer ve Kulak Ayarları">
          <div class="cs-modal-head">
            <strong>Ses Seviyesi, Çocuk TTS, Alkış/Nida, EQ &amp; Stereo Kulak</strong>
            <button type="button" class="cs-modal-close" id="csCloseAudioBtn">✕ Kapat</button>
          </div>
          <div class="cs-modal-body">
            <div class="cs-eq-box">
              <div class="cs-eq-row">
                <span>Çocuk Seslendirme Sesi (TTS Profili)</span>
                <button type="button" class="cs-pill" id="csEqVoiceTestBtn">▶ Sesi Dene</button>
              </div>
              <select id="csEqVoice" class="text-input" style="font-size:12px;">
                <option value="cocuk_abla">Sevecen Genç Abla (Çocuk · Varsayılan)</option>
                <option value="neseli_masal">Neşeli Oyun Arkadaşı (Canlı Kadın)</option>
                <option value="gemini_leda">Gemini Leda (Doğal Genç Kadın AI)</option>
                <option value="emel_klinik">Klinik Doğal Kadın (Emel)</option>
                <option value="ahmet_klinik">Sakin Erkek Ses (Ahmet)</option>
              </select>
              <div style="display:flex; flex-wrap:wrap; gap:14px; font-size:12px; margin-top:2px;">
                <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                  <input id="csChkSpeakPrompt" type="checkbox" ${c.speakPrompt ? "checked" : ""} />
                  <span>Soruyu sesli oku ("Hangi ses çaldı?")</span>
                </label>
                <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;">
                  <input id="csChkCheerFx" type="checkbox" ${c.cheerEffects ? "checked" : ""} />
                  <span>Doğruda alkış &amp; coşkulu nidalar</span>
                </label>
              </div>
            </div>

            <div class="cs-eq-box">
              <div class="cs-eq-row"><span>Ana Ses Seviyesi (Çocuk Konfor Sınırı)</span><strong class="cs-eq-val" id="csEqVolVal">%${Math.round(c.volume * 100)}</strong></div>
              <input id="csEqVol" type="range" min="10" max="100" step="5" value="${Math.round(c.volume * 100)}" />
            </div>

            <div class="cs-eq-box">
              <div class="cs-eq-row"><span>Kulak Yönlendirme (Tek Kulak / Bimodal)</span><strong class="cs-eq-val" id="csEqPanVal">${this._panText(c.pan)}</strong></div>
              <div class="cs-pan-btns">
                <button type="button" class="cs-pill ${c.pan <= -0.9 ? "active" : ""}" data-pan="-1">◀ Sol Kulak (L)</button>
                <button type="button" class="cs-pill ${Math.abs(c.pan) < 0.1 ? "active" : ""}" data-pan="0">◉ Çift Kulak</button>
                <button type="button" class="cs-pill ${c.pan >= 0.9 ? "active" : ""}" data-pan="1">Sağ Kulak (R) ▶</button>
              </div>
              <input id="csEqPan" type="range" min="-100" max="100" step="10" value="${Math.round(c.pan * 100)}" />
            </div>

            <div class="cs-eq-box">
              <div class="cs-eq-row"><span>Bas (250 Hz)</span><strong class="cs-eq-val" id="csEqBassVal">${c.bassDb > 0 ? "+" : ""}${c.bassDb} dB</strong></div>
              <input id="csEqBass" type="range" min="-12" max="12" step="1" value="${c.bassDb}" />
              <div class="cs-eq-row" style="margin-top:3px;"><span>Tiz (3500 Hz)</span><strong class="cs-eq-val" id="csEqTrebVal">${c.trebleDb > 0 ? "+" : ""}${c.trebleDb} dB</strong></div>
              <input id="csEqTreb" type="range" min="-12" max="12" step="1" value="${c.trebleDb}" />
              <div class="cs-eq-row" style="margin-top:3px;"><span>Maksimum Efekt Süresi</span><strong class="cs-eq-val" id="csEqDurVal">${c.maxClipSec.toFixed(1)} sn</strong></div>
              <input id="csEqDur" type="range" min="1.2" max="5.0" step="0.1" value="${c.maxClipSec.toFixed(1)}" />
            </div>
          </div>
          <div class="cs-modal-foot">
            <div class="btn-row">
              <button id="csEqTestBtn" class="btn primary" type="button">▶ Test Tonu</button>
              <button id="csEqResetBtn" class="btn" type="button">Sıfırla</button>
            </div>
            <button id="csEqDoneBtn" class="btn ok" type="button">Tamam</button>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
      this.audioModalEl = backdrop;
    }

    _mountClinicianModal() {
      const existing = document.getElementById("csClinModalBackdrop");
      if (existing) existing.remove();

      const bundleBtns = Object.entries(CLINICAL_BUNDLES)
        .map(([k, v]) => `<button type="button" class="cs-pill" data-bundle="${k}">${v.label}</button>`)
        .join("");

      const backdrop = document.createElement("div");
      backdrop.id = "csClinModalBackdrop";
      backdrop.className = "cs-modal-backdrop";
      backdrop.innerHTML = `
        <div class="cs-modal-card" role="dialog" aria-modal="true" aria-label="Odyolog Hedef Ses ve Grup Seçici">
          <div class="cs-modal-head">
            <strong>🎯 Odyolog / AI Hedef Ses &amp; Grup Değerlendirme Seçici</strong>
            <button type="button" class="cs-modal-close" id="csCloseClinBtn">✕ Kapat</button>
          </div>
          <div class="cs-modal-body">
            <div style="font-size:12px; color:var(--muted); line-height:1.45;">
              Değerlendirme sırasında karşı tarafa dinletilecek sesleri tek tek işaretleyin veya hazır klinik grup seçin.
              <strong>▶</strong> ile önce kendiniz dinleyebilir, <strong>Dinlet</strong> ile anında o sesi hedef olarak çocuğa verebilirsiniz.
            </div>
            <div class="cs-pills">
              ${bundleBtns}
              <button type="button" class="cs-pill ai-on" id="csClinAiPickBtn">🤖 AI Zayıf Sesleri Seç</button>
              <button type="button" class="cs-pill" id="csClinClearBtn">Seçimi Temizle</button>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <input id="csClinSearch" class="text-input" placeholder="Ses ara (örn: makas, siren, kedi, çay)..." style="max-width:300px; padding:5px 9px; font-size:12px;" />
              <span id="csClinCountLbl" style="font-size:12px; font-weight:700; color:#38bdf8;">Seçili: 0 ses</span>
            </div>
            <div id="csClinList" class="cs-clin-grid"></div>
          </div>
          <div class="cs-modal-foot">
            <span style="font-size:11.5px; color:var(--muted);">Seçilen liste <strong>⏮ Önceki / ⏭ Sonraki</strong> tuşlarıyla sırayla dinletilir.</span>
            <div class="btn-row">
              <button id="csClinCancelBtn" class="btn" type="button">Kapat</button>
              <button id="csClinStartQueueBtn" class="btn ok" type="button">🎯 Seçili Kuyrukla Başlat</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);
      this.clinModalEl = backdrop;
    }

    _panText(pan) {
      if (pan <= -0.9) return "Sol Kulak (L)";
      if (pan >= 0.9) return "Sağ Kulak (R)";
      if (Math.abs(pan) < 0.08) return "Çift Kulak (Stereo)";
      return pan < 0 ? `Sol %${Math.round(Math.abs(pan) * 100)}` : `Sağ %${Math.round(pan * 100)}`;
    }

    _pickFreshPhrase(list, vars = {}) {
      const candidates = list.filter((tpl) => !this.recentPhrases.includes(tpl));
      const pool = candidates.length ? candidates : list;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      this.recentPhrases.push(chosen);
      if (this.recentPhrases.length > 6) this.recentPhrases.shift();
      return chosen.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
    }

    _computeAiPriorityIds() {
      const store = loadHistoryStore();
      const stats = {};
      (store.trials || []).forEach((t) => {
        const id = t.target_id;
        if (!id) return;
        if (!stats[id]) stats[id] = { total: 0, miss: 0, rtSum: 0 };
        stats[id].total += 1;
        if (!t.is_correct) stats[id].miss += 1;
        stats[id].rtSum += Number(t.rt_ms || 1500);
      });

      const allPool = this._getAllItemsMerged();
      const scored = allPool.map((it) => {
        const st = stats[it.id];
        if (!st) return { id: it.id, score: 15 + Math.random() * 5 }; // Henuz denenmemis seslere orta oncelik
        const errRate = st.miss / Math.max(1, st.total);
        const avgRt = st.rtSum / Math.max(1, st.total);
        const score = errRate * 100 + Math.min(30, avgRt / 140) + (st.miss > 0 ? 25 : 0);
        return { id: it.id, score };
      });
      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, 10).map((x) => x.id);
    }

    _getAllItemsMerged() {
      return [...this.localItems, ...this.sharedItems, ...BUILTIN_ITEMS];
    }

    _findItemById(id) {
      return this._getAllItemsMerged().find((x) => x.id === id) || null;
    }

    _renderClinicianList() {
      const wrap = this.clinModalEl?.querySelector("#csClinList");
      const cntEl = this.clinModalEl?.querySelector("#csClinCountLbl");
      if (!wrap) return;
      const q = (this.clinModalEl.querySelector("#csClinSearch")?.value || "").trim().toLocaleLowerCase("tr-TR");
      const all = this._getAllItemsMerged();
      const set = new Set(this.clinicianQueueIds);
      if (cntEl) cntEl.textContent = `Seçili: ${this.clinicianQueueIds.length} ses`;

      wrap.innerHTML = "";
      all.forEach((it) => {
        const hay = `${it.label} ${it.sub} ${CATEGORIES[it.category] || ""}`.toLocaleLowerCase("tr-TR");
        if (q && !hay.includes(q)) return;
        const checked = set.has(it.id);
        const row = document.createElement("div");
        row.className = "cs-clin-item" + (checked ? " selected" : "");
        row.innerHTML = `
          <label>
            <input type="checkbox" ${checked ? "checked" : ""} />
            <span title="${escHtml(it.label)} (${escHtml(it.sub)})"><strong>${escHtml(it.label)}</strong></span>
          </label>
          <div style="display:inline-flex; gap:3px;">
            <button type="button" class="cs-tbtn" data-cprev="${it.id}" title="Ön dinleme" style="padding:2px 6px;">▶</button>
            <button type="button" class="cs-tbtn" data-csend="${it.id}" title="Bu sesi hemen hedef olarak dinlet" style="padding:2px 6px; border-color:#38bdf8;">Dinlet</button>
          </div>
        `;
        row.querySelector("input").addEventListener("change", (e) => {
          if (e.target.checked) {
            if (!this.clinicianQueueIds.includes(it.id)) this.clinicianQueueIds.push(it.id);
          } else {
            this.clinicianQueueIds = this.clinicianQueueIds.filter((x) => x !== it.id);
          }
          saveClinicianQueue(this.clinicianQueueIds);
          row.classList.toggle("selected", e.target.checked);
          if (cntEl) cntEl.textContent = `Seçili: ${this.clinicianQueueIds.length} ses`;
          this._updateEvalModeUI();
        });
        row.querySelector("[data-cprev]").addEventListener("click", () => this._playItemSound(it, 0));
        row.querySelector("[data-csend]").addEventListener("click", () => {
          this.evalMode = "clinician";
          if (!this.clinicianQueueIds.includes(it.id)) {
            this.clinicianQueueIds.unshift(it.id);
            saveClinicianQueue(this.clinicianQueueIds);
          }
          this.clinicianCursor = this.clinicianQueueIds.indexOf(it.id);
          this._closeClinModal();
          this._updateEvalModeUI();
          this._startRound({ forcedTarget: it });
        });
        wrap.appendChild(row);
      });
    }

    _updateEvalModeUI() {
      this.host?.querySelectorAll("#csEvalModePills [data-emode]").forEach((b) => {
        const m = b.dataset.emode;
        b.classList.toggle("active", m === this.evalMode && m === "random");
        b.classList.toggle("clin-on", m === this.evalMode && m === "clinician");
        b.classList.toggle("ai-on", m === this.evalMode && m === "ai");
      });
      const qb = this.host?.querySelector("#csQueueBadge");
      if (!qb) return;
      if (this.evalMode === "clinician") {
        qb.style.display = "inline-flex";
        qb.textContent = `Odyolog Kuyruğu: ${Math.min(this.clinicianCursor, this.clinicianQueueIds.length)}/${this.clinicianQueueIds.length}`;
      } else if (this.evalMode === "ai") {
        qb.style.display = "inline-flex";
        qb.textContent = `AI Odak Listesi: ${Math.min(this.aiCursor, this.aiQueueIds.length)}/${this.aiQueueIds.length}`;
      } else {
        qb.style.display = "none";
      }
    }

    _ensureAudioGraph() {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!this._ac) {
        const rSrc = global.NexTRAudioRouter && typeof global.NexTRAudioRouter.getActiveSource === "function" ? global.NexTRAudioRouter.getActiveSource() : null;
        this._ac = (this.dsp && typeof this.dsp.ensureContext === "function") ? this.dsp.ensureContext() : (rSrc && rSrc.ctx ? rSrc.ctx : new AC());
      }
      if (this._ac.state === "suspended") this._ac.resume().catch(() => {});
      if (!this._masterGain) {
        this._lowShelf = this._ac.createBiquadFilter();
        this._lowShelf.type = "lowshelf";
        this._lowShelf.frequency.value = 250;

        this._highShelf = this._ac.createBiquadFilter();
        this._highShelf.type = "highshelf";
        this._highShelf.frequency.value = 3500;

        this._panner = typeof this._ac.createStereoPanner === "function" ? this._ac.createStereoPanner() : null;
        this._masterGain = this._ac.createGain();
        this._tapAnalyser = this._ac.createAnalyser();
        this._tapAnalyser.fftSize = 512;
        this._tapAnalyser.smoothingTimeConstant = 0.72;
        if (global.SudelojiAudioTap) global.SudelojiAudioTap.register("output", "k1_child_studio", this._tapAnalyser);

        if (global.SudCalibration && typeof global.SudCalibration.createSafetyCalibrationChain === "function") {
          const earTag = this.audioCfg.pan <= -0.5 ? "L" : (this.audioCfg.pan >= 0.5 ? "R" : "B");
          this._calChain = global.SudCalibration.createSafetyCalibrationChain(this._ac, earTag);
          this._lowShelf.connect(this._highShelf).connect(this._calChain.input);
          if (this._panner) {
            this._calChain.output.connect(this._panner).connect(this._masterGain).connect(this._tapAnalyser).connect(this._ac.destination);
          } else {
            this._calChain.output.connect(this._masterGain).connect(this._tapAnalyser).connect(this._ac.destination);
          }
          global.SudCalibration.onChange(() => this._applyAudioGraphParams());
        } else if (this._panner) {
          this._lowShelf.connect(this._highShelf).connect(this._panner).connect(this._masterGain).connect(this._tapAnalyser).connect(this._ac.destination);
        } else {
          this._lowShelf.connect(this._highShelf).connect(this._masterGain).connect(this._tapAnalyser).connect(this._ac.destination);
        }
      }
      this._applyAudioGraphParams();
      return this._ac;
    }

    _applyAudioGraphParams() {
      if (!this._ac || !this._masterGain) return;
      const now = this._ac.currentTime;
      this._masterGain.gain.setTargetAtTime(this.audioCfg.volume, now, 0.015);
      this._lowShelf.gain.setTargetAtTime(this.audioCfg.bassDb, now, 0.02);
      this._highShelf.gain.setTargetAtTime(this.audioCfg.trebleDb, now, 0.02);
      if (this._panner) this._panner.pan.setTargetAtTime(this.audioCfg.pan, now, 0.015);
      if (this._calChain && typeof this._calChain.update === "function") {
        const earTag = this.audioCfg.pan <= -0.5 ? "L" : (this.audioCfg.pan >= 0.5 ? "R" : "B");
        this._calChain.update(earTag);
      }
    }

    _updateAudioBadge() {
      const chip = this.host?.querySelector("#csAudioStatusChip");
      if (!chip) return;
      const c = this.audioCfg;
      const panShort = c.pan <= -0.9 ? "Sol" : (c.pan >= 0.9 ? "Sağ" : (Math.abs(c.pan) < 0.08 ? "Çift" : (c.pan < 0 ? `L${Math.round(-c.pan * 100)}` : `R${Math.round(c.pan * 100)}`)));
      const eqChanged = c.bassDb !== 0 || c.trebleDb !== 0;
      const eqPart = eqChanged ? ` · EQ ${c.bassDb > 0 ? "+" : ""}${c.bassDb}/${c.trebleDb > 0 ? "+" : ""}${c.trebleDb}` : "";
      chip.textContent = `Ses %${Math.round(c.volume * 100)} · ${panShort}${eqPart}`;
      chip.classList.toggle("warn", Math.abs(c.pan) >= 0.1 || eqChanged);
    }

    _updateTransportUI() {
      const btnPrev = this.host?.querySelector("#csBtnPrev");
      const btnPlay = this.host?.querySelector("#csBtnPlay");
      const btnPause = this.host?.querySelector("#csBtnPause");
      const btnStop = this.host?.querySelector("#csBtnStop");
      const btnReplay = this.host?.querySelector("#csBtnReplay");
      const btnNext = this.host?.querySelector("#csBtnNext");
      const stEl = this.host?.querySelector("#csTransportState");
      if (!btnPlay) return;

      const isPlaying = this.playbackStatus === "playing" || this.playbackStatus === "tts";
      const isPaused = this.playbackStatus === "paused";
      const hasTarget = Boolean(this.activeTarget);

      if (btnPrev) btnPrev.disabled = this.historyCursor <= 0;
      btnPlay.disabled = isPlaying;
      btnPlay.classList.toggle("active", isPlaying);
      btnPause.disabled = !isPlaying;
      btnPause.classList.toggle("active", isPaused);
      btnStop.disabled = !isPlaying && !isPaused && !this.autoPlayActive;
      btnReplay.disabled = !hasTarget;
      if (btnNext) btnNext.disabled = false;

      if (stEl) {
        if (this.playbackStatus === "playing") stEl.textContent = "Çalıyor";
        else if (this.playbackStatus === "tts") stEl.textContent = "Konuşuyor";
        else if (isPaused) stEl.textContent = "Duraklatıldı";
        else stEl.textContent = "Hazır";
      }
    }

    _stopAllAudio(opts = {}) {
      this.playToken += 1;

      if (!opts.keepAutoTimer && this.autoTimer) {
        global.clearTimeout(this.autoTimer);
        this.autoTimer = null;
      }
      if (this.clipStopTimer) {
        global.clearTimeout(this.clipStopTimer);
        this.clipStopTimer = null;
      }
      if (this.activeSource) {
        try { this.activeSource.onended = null; this.activeSource.stop(); this.activeSource.disconnect(); } catch {}
        this.activeSource = null;
      }
      if (this.activeClipGain) {
        try { this.activeClipGain.disconnect(); } catch {}
        this.activeClipGain = null;
      }
      if (this.activeAudioEl) {
        try { this.activeAudioEl.onended = null; this.activeAudioEl.onerror = null; this.activeAudioEl.pause(); this.activeAudioEl.currentTime = 0; } catch {}
        this.activeAudioEl = null;
      }
      if (this.voiceAudioEl) {
        try { this.voiceAudioEl.onended = null; this.voiceAudioEl.onerror = null; this.voiceAudioEl.pause(); this.voiceAudioEl.currentTime = 0; } catch {}
        this.voiceAudioEl = null;
      }
      if (global.speechSynthesis) {
        try { global.speechSynthesis.cancel(); } catch {}
      }
      const rv = this.host?.querySelector("#csRewardVideo");
      if (rv && !opts.keepVideo) { try { rv.pause(); } catch {} }

      if (!opts.preservePause) {
        this.pausedOffsetSec = 0;
        this.playbackStatus = "idle";
      }
      this._updateTransportUI();
    }

    _isStudioVisible() {
      if (document.visibilityState !== "visible") return false;
      const viewEl = document.getElementById("view-control");
      if (viewEl && !viewEl.classList.contains("active")) return false;
      if (!this.host || this.host.offsetParent === null) return false;
      const rect = this.host.getBoundingClientRect();
      return rect.width > 40 && rect.height > 40;
    }

    _hardHaltForNavigation() {
      if (this.playbackStatus === "idle" && !this.autoPlayActive && !this.autoTimer && this.phase === "idle") return;
      this.roundSeq += 1;
      this.autoPlayActive = false;
      this.phase = "idle";
      this.unlockedAt = 0;
      this._stopClock();
      this._setAutoUI(false);
      this._stopAllAudio();
    }

    _bindVisibilityGuard() {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") this._hardHaltForNavigation();
      });
      global.addEventListener("pagehide", () => this._hardHaltForNavigation());
      global.addEventListener("beforeunload", () => this._hardHaltForNavigation());

      if (typeof global.MutationObserver === "function") {
        const checkVis = () => { if (!this._isStudioVisible()) this._hardHaltForNavigation(); };
        const mo = new MutationObserver(checkVis);
        const viewEl = document.getElementById("view-control");
        if (viewEl) mo.observe(viewEl, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
        if (this.host) {
          mo.observe(this.host, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
          if (this.host.parentElement) mo.observe(this.host.parentElement, { attributes: true, attributeFilter: ["class", "style", "hidden"] });
        }
      }
      if (typeof global.IntersectionObserver === "function" && this.host) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((en) => { if (!en.isIntersecting) this._hardHaltForNavigation(); });
        }, { threshold: 0.05 });
        io.observe(this.host);
      }
      document.addEventListener("click", (e) => {
        const navTarget = e.target?.closest?.(
          ".nav-btn, .tab-btn, .subtab-btn, .k1-subnav button, .sub-tabs button, .nx-bottom-drawer button, .edge-tab, .sud-edge-tab, a[href]"
        );
        if (!navTarget) return;
        if (this.host && this.host.contains(navTarget)) return;
        if (this.clinModalEl && this.clinModalEl.contains(navTarget)) return;
        this._hardHaltForNavigation();
      }, true);
    }

    _openModal() { if (this.modalEl) this.modalEl.classList.add("open"); }
    _closeModal() { if (this.modalEl) this.modalEl.classList.remove("open"); }
    _openAudioModal() { if (this.audioModalEl) this.audioModalEl.classList.add("open"); }
    _closeAudioModal() { if (this.audioModalEl) this.audioModalEl.classList.remove("open"); }
    _openClinModal() {
      this._renderClinicianList();
      if (this.clinModalEl) this.clinModalEl.classList.add("open");
    }
    _closeClinModal() { if (this.clinModalEl) this.clinModalEl.classList.remove("open"); }

    _clearUrls() {
      this.objectUrls.forEach((u) => {
        try { URL.revokeObjectURL(u); } catch {}
        if (this.audioBufferCache && this.audioBufferCache.has(u)) {
          this.audioBufferCache.delete(u);
        }
      });
      if (this.audioBufferCache) {
        for (const key of Array.from(this.audioBufferCache.keys())) {
          if (String(key).startsWith("blob:")) this.audioBufferCache.delete(key);
        }
      }
      this.objectUrls = [];
    }

    async _loadAllCustomItems() {
      this._clearUrls();
      const rows = await dbGetAll();
      this.localItems = rows.map((r) => {
        const imgUrl = r.imageBlob ? URL.createObjectURL(r.imageBlob) : null;
        const audioUrl = r.audioBlob ? URL.createObjectURL(r.audioBlob) : null;
        const videoUrl = r.videoBlob ? URL.createObjectURL(r.videoBlob) : null;
        if (imgUrl) this.objectUrls.push(imgUrl);
        if (audioUrl) this.objectUrls.push(audioUrl);
        if (videoUrl) this.objectUrls.push(videoUrl);
        return {
          id: r.id, label: r.label, sub: CATEGORIES[r.category] || "Yerel Arşiv",
          category: r.category || "ev", isReal: true, scope: "local", imgUrl, audioUrl, videoUrl,
        };
      });

      this.sharedItems = [];
      try {
        const resp = await fetch("/api/media", { cache: "no-store" });
        if (resp.ok) {
          const data = await resp.json();
          this.sharedItems = (data.items || []).map((m) => {
            const cat = mapServerCategory(m.category);
            return {
              id: m.id, label: m.label, sub: m.group || CATEGORIES[cat] || "Ortak Arşiv",
              category: cat, isReal: true, scope: "shared",
              imgUrl: m.image_url || null, audioUrl: m.audio_url || null, videoUrl: m.video_url || null,
            };
          });
        }
      } catch {}

      this.realAudioMap = {};
      try {
        const sr = await fetch("/static/audio/sfx/sfx_archive.json?v=v22", { cache: "no-store" });
        if (sr.ok) {
          const sd = await sr.json();
          if (Array.isArray(sd.items) && sd.items.length >= 16) {
            const verifiedOnly = sd.items.filter((x) => x && x.id && (x.real_url || x.url));
            BUILTIN_ITEMS = mergeExtraAnimals(verifiedOnly.map((x) => ({
              id: x.id, label: x.label, sub: x.sub || CATEGORIES[x.category] || "Genel", category: x.category || "ev", icon_url: x.icon_url || "",
            })));
          }
          (sd.items || []).forEach((x) => { if (x.id && x.real_url) this.realAudioMap[x.id] = x.real_url; });
          const hintEl = this.host?.querySelector("#csAgeHint");
          if (hintEl && AGE_GROUPS[this.ageKey]) {
            hintEl.textContent = `${AGE_GROUPS[this.ageKey].hint} · ${BUILTIN_ITEMS.length} ses kartı`;
          }
          try {
            global.dispatchEvent(new CustomEvent("sudeloji:k1-archive-ready", { detail: { count: BUILTIN_ITEMS.length } }));
          } catch {}
        }
      } catch {}

      try {
        const pr = await fetch("/api/ai/tts/profiles", { cache: "no-store" });
        if (pr.ok) {
          const pd = await pr.json();
          const sel = this.audioModalEl?.querySelector("#csEqVoice");
          if (sel && Array.isArray(pd.profiles) && pd.profiles.length) {
            sel.innerHTML = pd.profiles.map((p) => `<option value="${p.id}">${p.label}</option>`).join("");
            sel.value = this.audioCfg.voiceProfile || pd.default || "cocuk_abla";
          }
        }
      } catch {}

      this._syncCategoryPillsVisibility();
      this._updateArchiveUI();
    }

    _syncCategoryPillsVisibility() {
      const allBase = [...this.localItems, ...this.sharedItems, ...BUILTIN_ITEMS];
      this.host?.querySelectorAll("#csCatPills [data-cat]").forEach((btn) => {
        const cat = btn.dataset.cat;
        if (cat === "tumu") {
          btn.style.display = "";
          return;
        }
        const count = allBase.filter((it) => it.category === cat).length;
        const show = count >= 2;
        btn.style.display = show ? "" : "none";
        if (!show && this.categoryKey === cat) {
          this.categoryKey = "tumu";
          this.host.querySelectorAll("#csCatPills [data-cat]").forEach((x) => {
            x.classList.toggle("active", x.dataset.cat === "tumu");
          });
        }
      });
    }

    _updateArchiveUI() {
      const cnt = this.host?.querySelector("#csArchiveCount");
      if (cnt) cnt.textContent = `Arşiv: ${this.localItems.length}·${this.sharedItems.length}`;
      const list = this.modalEl?.querySelector("#csArchList");
      if (!list) return;
      const allReal = [...this.localItems, ...this.sharedItems];
      if (!allReal.length) {
        list.innerHTML = '<div style="font-size:11.5px; color:var(--muted);">Henüz yerel veya ortak gerçek medya kartı eklenmedi.</div>';
        return;
      }
      list.innerHTML = "";
      allReal.forEach((it) => {
        const row = document.createElement("div");
        row.className = "cs-arch-row";
        row.innerHTML = `
          <span><strong>${escHtml(it.label)}</strong> (${escHtml(it.sub)})</span>
          <div class="btn-row">
            <button type="button" class="btn" data-prev="${it.id}" style="padding:3px 8px; font-size:10.5px;">Dinle</button>
            <button type="button" class="btn danger" data-del="${it.id}" style="padding:3px 8px; font-size:10.5px;">Sil</button>
          </div>
        `;
        row.querySelector("[data-prev]").addEventListener("click", () => this._playItemSound(it, 0));
        row.querySelector("[data-del]").addEventListener("click", async () => {
          if (it.scope === "shared") await fetch(`/api/media/${encodeURIComponent(it.id)}`, { method: "DELETE" });
          else await dbDelete(it.id);
          await this._loadAllCustomItems();
          this._renderPreviewCards();
        });
        list.appendChild(row);
      });
    }

    _getPool() {
      let base = [];
      if (this.sourceMode === "shared") {
        base = this.sharedItems.length >= 2 ? [...this.sharedItems] : [...this.sharedItems, ...BUILTIN_ITEMS];
      } else if (this.sourceMode === "local") {
        base = this.localItems.length >= 2 ? [...this.localItems] : [...this.localItems, ...BUILTIN_ITEMS];
      } else {
        base = [...this.localItems, ...this.sharedItems, ...BUILTIN_ITEMS];
      }
      if (this.categoryKey === "tumu") return base;
      const filtered = base.filter((x) => x.category === this.categoryKey);
      return filtered.length >= 2 ? filtered : base;
    }

    _updateMetricsUI() {
      const acc = this.totalAttempts > 0 ? Math.round((this.correctAttempts / this.totalAttempts) * 100) : 0;
      const avgRt = this.rtList.length > 0 ? Math.round(this.rtList.reduce((a, b) => a + b, 0) / this.rtList.length) : 0;
      const rBox = this.host?.querySelector("#csRoundBox");
      const aBox = this.host?.querySelector("#csAccBox");
      const rtBox = this.host?.querySelector("#csRtBox");
      const sBox = this.host?.querySelector("#csStarsBox");
      if (rBox) rBox.textContent = `Tur: ${this.totalAttempts} / ${this.autoTotalRounds}`;
      if (aBox) aBox.textContent = `Başarı: %${acc} (${this.correctAttempts}/${this.totalAttempts})`;
      if (rtBox) rtBox.textContent = avgRt ? `Ort. Tepki: ${avgRt} ms` : "Ort. Tepki: —";
      if (sBox) sBox.textContent = `★ ${this.stars}`;
    }

    _startClockIfNeeded() {
      if (this.clockTimer) return;
      if (!this.sessionStartMs) {
        this.sessionStartMs = Date.now();
        this.pausedElapsedMs = 0;
        this.currentRunId = `run_${this.sessionStartMs}`;
      } else {
        this.sessionStartMs = Date.now() - this.pausedElapsedMs;
      }
      this.clockTimer = global.setInterval(() => {
        const el = this.host?.querySelector("#csTimerBox");
        if (el && this.sessionStartMs > 0) {
          el.textContent = `Süre: ${formatMmSs((Date.now() - this.sessionStartMs) / 1000)}`;
        }
      }, 400);
    }

    _pauseClock() {
      if (this.sessionStartMs > 0) this.pausedElapsedMs = Date.now() - this.sessionStartMs;
      this._stopClock();
    }

    _stopClock() {
      if (this.clockTimer) { global.clearInterval(this.clockTimer); this.clockTimer = null; }
    }

    async _decodeUrlToBuffer(url) {
      if (this.audioBufferCache.has(url)) return this.audioBufferCache.get(url);
      const ctx = this._ensureAudioGraph();
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const ab = await resp.arrayBuffer();
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      if (this.audioBufferCache.size > 60) {
        const firstKey = this.audioBufferCache.keys().next().value;
        this.audioBufferCache.delete(firstKey);
      }
      this.audioBufferCache.set(url, decoded);
      return decoded;
    }

    _resolveItemUrls(item) {
      const realCandidate = this.realAudioMap[item.id] || null;
      const synthUrl = `/static/audio/sfx/${encodeURIComponent(item.id)}.wav`;
      let primary = synthUrl;
      if (item.audioUrl) primary = item.audioUrl;
      else if (realCandidate) {
        if (this.audioMode === "real") primary = realCandidate;
        else if (this.audioMode === "mix") primary = Math.random() < 0.7 ? realCandidate : synthUrl;
      }
      return { primary, fallback: synthUrl };
    }

    async _playItemSound(item, startOffset = 0, forcedUrl = null) {
      this._stopAllAudio({ keepAutoTimer: false });
      const token = this.playToken;

      const urls = forcedUrl
        ? { primary: forcedUrl, fallback: this.currentSynthFallbackUrl || `/static/audio/sfx/${encodeURIComponent(item.id)}.wav` }
        : this._resolveItemUrls(item);

      this.currentPlayUrl = urls.primary;
      this.currentSynthFallbackUrl = urls.fallback;

      const ctx = this._ensureAudioGraph();
      if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }
      if (token !== this.playToken) return false;

      if (item && item.synthAnimal) {
        return await this._playAnimalSynth(item, token);
      }

      let buf = null;
      try { buf = await this._decodeUrlToBuffer(urls.primary); } catch {
        if (urls.primary !== urls.fallback) {
          try { buf = await this._decodeUrlToBuffer(urls.fallback); this.currentPlayUrl = urls.fallback; } catch { buf = null; }
        }
      }
      if (token !== this.playToken) return false;

      if (!buf) {
        return await this._playAnimalSynth(item, token);
      }

      if (buf) {
        // Bastaki bos sessizligi atla ve kisik gercek kayitlara (makas vb.) guvenli kazanc ver
        const info = analyzeAudioBuffer(buf);
        const baseTrim = startOffset > 0 ? startOffset : info.startSec;
        const availAfterTrim = Math.max(0.15, buf.duration - baseTrim);
        const playDur = Math.min(availAfterTrim, this.audioCfg.maxClipSec);
        const now = ctx.currentTime;

        const src = ctx.createBufferSource();
        src.buffer = buf;

        const clipGain = ctx.createGain();
        const peakLevel = clamp(info.makeupGain, 1.0, 3.4);
        clipGain.gain.setValueAtTime(0.001, now);
        clipGain.gain.linearRampToValueAtTime(peakLevel, now + Math.min(0.025, playDur * 0.2));
        const fadeStart = Math.max(now + 0.03, now + playDur - 0.12);
        clipGain.gain.setValueAtTime(peakLevel, fadeStart);
        clipGain.gain.linearRampToValueAtTime(0.0001, now + playDur);

        src.connect(clipGain).connect(this._lowShelf);

        this.activeSource = src;
        this.activeClipGain = clipGain;
        this.playStartedCtxTime = now;
        this.playBaseOffset = baseTrim;
        this.playbackStatus = "playing";
        this._updateTransportUI();

        return await new Promise((resolve) => {
          let settled = false;
          const finish = (ok) => {
            if (settled) return;
            settled = true;
            if (this.clipStopTimer) { global.clearTimeout(this.clipStopTimer); this.clipStopTimer = null; }
            if (token === this.playToken && this.activeSource === src) {
              try { src.disconnect(); } catch {}
              try { clipGain.disconnect(); } catch {}
              this.activeSource = null;
              this.activeClipGain = null;
              if (this.playbackStatus === "playing") {
                this.playbackStatus = "idle";
                this.pausedOffsetSec = 0;
              }
              this._updateTransportUI();
            }
            resolve(ok && token === this.playToken);
          };
          src.onended = () => finish(true);
          try { src.start(now, baseTrim, playDur); } catch { finish(false); return; }
          this.clipStopTimer = global.setTimeout(() => {
            if (token === this.playToken && this.activeSource === src) { try { src.stop(); } catch {} }
            finish(true);
          }, Math.round((playDur + 0.14) * 1000));
        });
      }
      return false;
    }

    // 10 Yeni Hayvan + Yedek Sesler Icin Gercek Web Audio Akustik Sentezi (EQ/Pan/Safety zincirinden gecer)
    async _playAnimalSynth(item, token) {
      const ctx = this._ensureAudioGraph();
      if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }
      if (token !== this.playToken) return false;

      const id = String(item?.id || "");
      const now = ctx.currentTime + 0.02;
      const out = ctx.createGain();
      out.gain.value = 0.85;
      out.connect(this._lowShelf);
      this.activeClipGain = out;
      this.playbackStatus = "playing";
      this._updateTransportUI();

      let dur = 1.25;
      const makeNoise = (lenSec, filterType, freq, q, gainPeak, t0) => {
        const len = Math.max(256, Math.floor(ctx.sampleRate * lenSec));
        const nb = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = nb;
        const flt = ctx.createBiquadFilter();
        flt.type = filterType; flt.frequency.value = freq; flt.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + lenSec);
        src.connect(flt).connect(g).connect(out);
        src.start(t0); src.stop(t0 + lenSec + 0.02);
      };

      if (id === "aslan_kukreme") {
        dur = 1.55;
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o1.type = "sawtooth"; o2.type = "triangle";
        o1.frequency.setValueAtTime(145, now); o1.frequency.exponentialRampToValueAtTime(76, now + 1.35);
        o2.frequency.setValueAtTime(210, now); o2.frequency.exponentialRampToValueAtTime(98, now + 1.35);
        flt.type = "bandpass"; flt.frequency.setValueAtTime(340, now); flt.Q.value = 1.6;
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.45, now + 0.14);
        g.gain.setValueAtTime(0.42, now + 0.72); g.gain.exponentialRampToValueAtTime(0.001, now + 1.48);
        o1.connect(flt); o2.connect(flt); flt.connect(g).connect(out);
        o1.start(now); o2.start(now); o1.stop(now + 1.5); o2.stop(now + 1.5);
        makeNoise(1.4, "bandpass", 420, 1.2, 0.28, now + 0.04);
      } else if (id === "fil_borazan") {
        dur = 1.35;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(290, now); o.frequency.exponentialRampToValueAtTime(760, now + 0.36);
        o.frequency.exponentialRampToValueAtTime(510, now + 1.2);
        lfo.frequency.value = 18; lfoG.gain.value = 24;
        lfo.connect(lfoG).connect(o.frequency);
        flt.type = "bandpass"; flt.frequency.setValueAtTime(1150, now); flt.Q.value = 2.4;
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.42, now + 0.12);
        g.gain.setValueAtTime(0.38, now + 0.8); g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
        o.connect(flt).connect(g).connect(out);
        o.start(now); lfo.start(now); o.stop(now + 1.32); lfo.stop(now + 1.32);
      } else if (id === "maymun_sesi") {
        dur = 1.25;
        [0, 0.24, 0.50, 0.78].forEach((off, idx) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "triangle";
          const t0 = now + off;
          const base = idx % 2 === 0 ? 520 : 660;
          o.frequency.setValueAtTime(base, t0);
          o.frequency.exponentialRampToValueAtTime(base * 1.65, t0 + 0.08);
          o.frequency.exponentialRampToValueAtTime(base * 0.9, t0 + 0.18);
          g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(0.34, t0 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.19);
          o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.21);
        });
      } else if (id === "yunus_islik") {
        dur = 1.3;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(1650, now); o.frequency.exponentialRampToValueAtTime(3400, now + 0.35);
        o.frequency.exponentialRampToValueAtTime(2100, now + 0.75); o.frequency.exponentialRampToValueAtTime(3600, now + 1.15);
        lfo.frequency.value = 14; lfoG.gain.value = 160;
        lfo.connect(lfoG).connect(o.frequency);
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.28, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.24);
        o.connect(g).connect(out); o.start(now); lfo.start(now); o.stop(now + 1.26); lfo.stop(now + 1.26);
      } else if (id === "at_kisneme") {
        dur = 1.4;
        const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(780, now); o.frequency.exponentialRampToValueAtTime(980, now + 0.2);
        o.frequency.exponentialRampToValueAtTime(340, now + 1.25);
        lfo.frequency.value = 16; lfoG.gain.value = 55;
        lfo.connect(lfoG).connect(o.frequency);
        flt.type = "bandpass"; flt.frequency.value = 1250; flt.Q.value = 2.0;
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.36, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.34);
        o.connect(flt).connect(g).connect(out); o.start(now); lfo.start(now); o.stop(now + 1.36); lfo.stop(now + 1.36);
      } else if (id === "koyun_meleme") {
        dur = 1.25;
        const o = ctx.createOscillator(), am = ctx.createOscillator(), amG = ctx.createGain(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(285, now); o.frequency.linearRampToValueAtTime(248, now + 1.15);
        flt.type = "bandpass"; flt.frequency.value = 920; flt.Q.value = 3.2;
        am.frequency.value = 13.5; amG.gain.value = 0.16;
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.32, now + 0.08);
        g.gain.setValueAtTime(0.28, now + 0.9); g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        am.connect(amG).connect(g.gain);
        o.connect(flt).connect(g).connect(out);
        o.start(now); am.start(now); o.stop(now + 1.22); am.stop(now + 1.22);
      } else if (id === "inek_mogul") {
        dur = 1.65;
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "sawtooth"; o2.type = "triangle";
        o.frequency.setValueAtTime(118, now); o.frequency.linearRampToValueAtTime(152, now + 0.45); o.frequency.linearRampToValueAtTime(106, now + 1.5);
        o2.frequency.setValueAtTime(236, now); o2.frequency.linearRampToValueAtTime(304, now + 0.45); o2.frequency.linearRampToValueAtTime(212, now + 1.5);
        flt.type = "lowpass"; flt.frequency.setValueAtTime(480, now); flt.Q.value = 2.6;
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.40, now + 0.22);
        g.gain.setValueAtTime(0.36, now + 1.1); g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
        o.connect(flt); o2.connect(flt); flt.connect(g).connect(out);
        o.start(now); o2.start(now); o.stop(now + 1.62); o2.stop(now + 1.62);
      } else if (id === "kurt_uluma") {
        dur = 1.75;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(290, now); o.frequency.exponentialRampToValueAtTime(590, now + 0.55);
        o.frequency.setValueAtTime(575, now + 1.05); o.frequency.exponentialRampToValueAtTime(340, now + 1.68);
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.34, now + 0.25);
        g.gain.setValueAtTime(0.32, now + 1.15); g.gain.exponentialRampToValueAtTime(0.001, now + 1.72);
        o.connect(g).connect(out); o.start(now); o.stop(now + 1.74);
      } else if (id === "marti_sesi") {
        dur = 1.35;
        [0, 0.44, 0.86].forEach((off) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "triangle";
          const t0 = now + off;
          o.frequency.setValueAtTime(1450, t0); o.frequency.exponentialRampToValueAtTime(1920, t0 + 0.12);
          o.frequency.exponentialRampToValueAtTime(1080, t0 + 0.34);
          g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(0.28, t0 + 0.05);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
          o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.36);
        });
      } else if (id === "penguen_sesi") {
        dur = 1.05;
        [0, 0.32, 0.62].forEach((off, idx) => {
          const o = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
          o.type = "sawtooth";
          const t0 = now + off;
          o.frequency.setValueAtTime(idx === 2 ? 620 : 510, t0);
          o.frequency.exponentialRampToValueAtTime(idx === 2 ? 430 : 390, t0 + 0.20);
          flt.type = "bandpass"; flt.frequency.value = 1100; flt.Q.value = 2.8;
          g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(0.30, t0 + 0.025);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.21);
          o.connect(flt).connect(g).connect(out); o.start(t0); o.stop(t0 + 0.22);
        });
      } else {
        dur = 0.7;
        [440, 554.37, 659.25].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "triangle"; o.frequency.value = f;
          const t0 = now + i * 0.14;
          g.gain.setValueAtTime(0.001, t0); g.gain.linearRampToValueAtTime(0.25, t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
          o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.24);
        });
      }

      return await new Promise((resolve) => {
        this.clipStopTimer = global.setTimeout(() => {
          if (token === this.playToken) {
            try { out.disconnect(); } catch {}
            if (this.activeClipGain === out) this.activeClipGain = null;
            if (this.playbackStatus === "playing") this.playbackStatus = "idle";
            this._updateTransportUI();
          }
          resolve(token === this.playToken);
        }, Math.round((dur + 0.08) * 1000));
      });
    }

    // Oyun 5 (Gurultude Sesi Bul — SNR Odak) icin gercek sekillendirilmis pembe gurultu + hedef ses
    async playItemWithNoise(item, snrDb = 6) {
      this._stopAllAudio({ keepAutoTimer: false });
      const ctx = this._ensureAudioGraph();
      if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }
      const token = this.playToken;

      const noiseDur = 3.2;
      const len = Math.floor(ctx.sampleRate * noiseDur);
      const nb = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = nb.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        d[i] = clamp((b0 + b1 + b2 + w * 0.04) * 0.55, -1, 1);
      }
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = nb;
      const nFlt = ctx.createBiquadFilter();
      nFlt.type = "lowpass"; nFlt.frequency.value = 2600;
      const nGain = ctx.createGain();
      const linearRatio = Math.pow(10, -snrDb / 20);
      const nAmp = clamp(0.26 * linearRatio, 0.04, 0.48);
      const now = ctx.currentTime;
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(nAmp, now + 0.18);
      nSrc.connect(nFlt).connect(nGain).connect(this._lowShelf);
      nSrc.start(now);

      const stopNoise = () => {
        try {
          const t = ctx.currentTime;
          nGain.gain.cancelScheduledValues(t);
          nGain.gain.setValueAtTime(Math.max(0.001, nGain.gain.value), t);
          nGain.gain.linearRampToValueAtTime(0.0001, t + 0.14);
          nSrc.stop(t + 0.16);
        } catch {}
      };

      await new Promise((r) => global.setTimeout(r, 260));
      if (token !== this.playToken) { stopNoise(); return false; }

      // Hedef sesi cal (stopAllAudio cagirmadan ayni token ustunden)
      const ok = await this._playItemLayerNoStop(item, token);
      stopNoise();
      return ok;
    }

    async _playItemLayerNoStop(item, token) {
      const ctx = this._ensureAudioGraph();
      if (token !== this.playToken) return false;
      if (item && item.synthAnimal) return await this._playAnimalSynth(item, token);
      const urls = this._resolveItemUrls(item);
      let buf = null;
      try { buf = await this._decodeUrlToBuffer(urls.primary); } catch {
        try { buf = await this._decodeUrlToBuffer(urls.fallback); } catch { buf = null; }
      }
      if (token !== this.playToken) return false;
      if (!buf) return await this._playAnimalSynth(item, token);

      const info = analyzeAudioBuffer(buf);
      const playDur = Math.min(Math.max(0.25, buf.duration - info.startSec), Math.min(2.2, this.audioCfg.maxClipSec));
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      const peak = clamp(info.makeupGain, 1.0, 3.2);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.03);
      g.gain.setValueAtTime(peak, Math.max(now + 0.05, now + playDur - 0.1));
      g.gain.linearRampToValueAtTime(0.0001, now + playDur);
      src.connect(g).connect(this._lowShelf);
      this.activeSource = src;
      this.activeClipGain = g;
      return await new Promise((resolve) => {
        let done = false;
        const fin = () => {
          if (done) return;
          done = true;
          if (this.activeSource === src) { this.activeSource = null; this.activeClipGain = null; }
          resolve(token === this.playToken);
        };
        src.onended = fin;
        try { src.start(now, info.startSec, playDur); } catch { fin(); return; }
        this.clipStopTimer = global.setTimeout(fin, Math.round((playDur + 0.12) * 1000));
      });
    }

    // Oyun 6 (Ritim & Sayi Yankisi) icin gercek davul / zil vuruslari
    async playRhythmBeats(count, timbre = "davul", onBeat = null) {
      this._stopAllAudio({ keepAutoTimer: false });
      const token = this.playToken;
      const ctx = this._ensureAudioGraph();
      if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }
      if (token !== this.playToken) return false;

      const intervalMs = 460;
      for (let i = 0; i < count; i++) {
        if (token !== this.playToken) return false;
        const now = ctx.currentTime + 0.01;
        if (typeof onBeat === "function") onBeat(i);
        if (timbre === "zil") {
          [1174.66, 2349.32].forEach((f, j) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = "sine"; o.frequency.value = f;
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(j === 0 ? 0.34 : 0.15, now + 0.01);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
            o.connect(g).connect(this._lowShelf);
            o.start(now); o.stop(now + 0.36);
          });
        } else {
          // Gercek tom / davul vurusu
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "sine";
          o.frequency.setValueAtTime(165, now);
          o.frequency.exponentialRampToValueAtTime(58, now + 0.18);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.62, now + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          o.connect(g).connect(this._lowShelf);
          o.start(now); o.stop(now + 0.26);
        }
        await new Promise((r) => global.setTimeout(r, intervalMs));
      }
      return token === this.playToken;
    }

    // Dogru cevapta kisa, yumusak gercek alkis veya melodik odul tınısı (konusma oncesi, ust uste binmeden)
    async _playCheerEffect(token) {
      if (!this.audioCfg.cheerEffects || token !== this.playToken) return true;
      const useApplause = this.correctAttempts % 2 === 1 && this.realAudioMap.el_cirpma;
      const ctx = this._ensureAudioGraph();
      if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }
      if (token !== this.playToken) return false;

      if (useApplause) {
        try {
          const buf = await this._decodeUrlToBuffer(this.realAudioMap.el_cirpma);
          if (token !== this.playToken) return false;
          const info = analyzeAudioBuffer(buf);
          const dur = Math.min(0.85, Math.max(0.3, buf.duration - info.startSec));
          const now = ctx.currentTime;
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.55, now + 0.04);
          g.gain.setValueAtTime(0.55, now + Math.max(0.08, dur - 0.18));
          g.gain.linearRampToValueAtTime(0.0001, now + dur);
          src.connect(g).connect(this._lowShelf);
          this.activeSource = src;
          this.activeClipGain = g;
          return await new Promise((resolve) => {
            let done = false;
            const fin = () => {
              if (done) return;
              done = true;
              if (this.activeSource === src) { this.activeSource = null; this.activeClipGain = null; }
              resolve(token === this.playToken);
            };
            src.onended = fin;
            src.start(now, info.startSec, dur);
            this.clipStopTimer = global.setTimeout(fin, Math.round((dur + 0.08) * 1000));
          });
        } catch {}
      }

      // Yumusak neşeli 3 nota odul arpı
      const now = ctx.currentTime + 0.01;
      const gWrap = ctx.createGain();
      gWrap.connect(this._lowShelf);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.value = f;
        const t0 = now + idx * 0.075;
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.22, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
        o.connect(g).connect(gWrap);
        o.start(t0); o.stop(t0 + 0.24);
      });
      return await new Promise((resolve) => {
        this.clipStopTimer = global.setTimeout(() => resolve(token === this.playToken), 420);
      });
    }

    async _playTestTone() {
      this._stopAllAudio();
      const token = this.playToken;
      const ctx = this._ensureAudioGraph();
      if (ctx.state === "suspended") { try { await ctx.resume(); } catch {} }
      if (token !== this.playToken) return;
      const now = ctx.currentTime + 0.02;
      const clipGain = ctx.createGain();
      clipGain.connect(this._lowShelf);
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.value = freq;
        const t0 = now + i * 0.16;
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.32, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        o.connect(g).connect(clipGain);
        o.start(t0); o.stop(t0 + 0.30);
      });
    }

    async _speakFeedback(text, stageKey, emotion = "neutral") {
      if (!this.voiceFeedbackOn || !text) return true;
      const token = this.playToken;
      this.playbackStatus = "tts";
      this._updateTransportUI();

      try {
        if (global.SudI18n && global.SudI18n.getLang() !== "tr") {
          const okLang = await global.SudI18n.speak(text, { autoTranslate: true, volume: this.audioCfg.volume });
          if (token === this.playToken && this.playbackStatus === "tts") {
            this.playbackStatus = "idle";
            this._updateTransportUI();
          }
          if (okLang) return token === this.playToken;
        }
        const r = await fetch("/api/ai/tts/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            stage_id: stageKey || "k1_tts",
            voice_profile: this.audioCfg.voiceProfile || "cocuk_abla",
            emotion,
          }),
        });
        if (token !== this.playToken) return false;
        if (r.ok) {
          const d = await r.json();
          if (token !== this.playToken) return false;
          if (d && d.ready && d.audio_url) {
            return await new Promise((resolve) => {
              const a = new Audio(d.audio_url);
              a.volume = this.audioCfg.volume;
              this.voiceAudioEl = a;
              let doneFlag = false;
              const done = () => {
                if (doneFlag) return;
                doneFlag = true;
                try { a.pause(); } catch {}
                if (this.voiceAudioEl === a) this.voiceAudioEl = null;
                if (token === this.playToken && this.playbackStatus === "tts") {
                  this.playbackStatus = "idle";
                  this._updateTransportUI();
                }
                resolve(token === this.playToken);
              };
              a.onended = done;
              a.onerror = done;
              a.play().catch(done);
              this.clipStopTimer = global.setTimeout(done, 5800);
            });
          }
        }
      } catch {}

      if (token !== this.playToken) return false;

      if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
        return await new Promise((resolve) => {
          const u = new SpeechSynthesisUtterance(text);
          u.lang = "tr-TR";
          u.rate = emotion === "cheer" ? 1.02 : (emotion === "gentle" ? 0.94 : 0.98);
          u.pitch = this.audioCfg.voiceProfile === "ahmet_klinik" ? 0.94 : (emotion === "cheer" ? 1.24 : 1.16);
          u.volume = this.audioCfg.volume;
          const voices = global.speechSynthesis.getVoices() || [];
          const tr = voices.find((v) => /emel|google.*türkçe|yelda|tr/i.test(`${v.name} ${v.lang}`));
          if (tr) u.voice = tr;
          let doneFlag = false;
          const done = () => {
            if (doneFlag) return;
            doneFlag = true;
            if (token === this.playToken && this.playbackStatus === "tts") {
              this.playbackStatus = "idle";
              this._updateTransportUI();
            }
            resolve(token === this.playToken);
          };
          u.onend = done; u.onerror = done;
          global.speechSynthesis.speak(u);
          this.clipStopTimer = global.setTimeout(done, 5000);
        });
      }

      if (token === this.playToken) { this.playbackStatus = "idle"; this._updateTransportUI(); }
      return token === this.playToken;
    }

    async _handleTransportPrev() {
      if (this.historyCursor <= 0) return;
      this.historyCursor -= 1;
      const rec = this.roundHistory[this.historyCursor];
      if (!rec) return;
      await this._startRound({ replayRecord: rec });
    }

    async _handleTransportNext() {
      if (this.historyCursor >= 0 && this.historyCursor < this.roundHistory.length - 1) {
        this.historyCursor += 1;
        await this._startRound({ replayRecord: this.roundHistory[this.historyCursor] });
      } else {
        await this._startRound();
      }
    }

    async _handleTransportPlay() {
      if (this.playbackStatus === "playing" || this.playbackStatus === "tts") return;
      if (this.playbackStatus === "paused" && this.activeTarget) {
        const resumeAt = this.pausedOffsetSec;
        this._startClockIfNeeded();
        this.host.querySelector("#csPrompt").textContent = "Devam ediliyor...";
        const okDone = await this._playItemSound(this.activeTarget, resumeAt, this.currentPlayUrl);
        if (okDone && this.activeTarget && !this.unlockedAt && this._isStudioVisible()) {
          this.phase = "awaiting";
          this._renderCards(this.currentRoundCards, false);
          this.unlockedAt = performance.now();
          this.host.querySelector("#csPrompt").textContent = "Hangi ses çaldı? Doğru karta dokun!";
        }
        return;
      }
      if (this.activeTarget) await this._handleTransportReplay();
      else await this._startRound();
    }

    _handleTransportPause() {
      if (this.playbackStatus !== "playing" && this.playbackStatus !== "tts") return;
      if (this.playbackStatus === "playing" && this.activeSource && this._ac) {
        const elapsed = this.playBaseOffset + Math.max(0, this._ac.currentTime - this.playStartedCtxTime);
        this.pausedOffsetSec = Math.max(0, elapsed);
      }
      this._pauseClock();
      this.playbackStatus = "paused";
      this._stopAllAudio({ preservePause: true });
      this.host.querySelector("#csPrompt").textContent = "Duraklatıldı. Devam etmek için ▶ Play tuşuna dokunun.";
      this._updateTransportUI();
    }

    _handleTransportStop() {
      this._stopAllAudio();
      if (this.autoPlayActive) {
        this.autoPlayActive = false;
        this._setAutoUI(false);
        this._stopClock();
        this._finalizeLocalSession("otonom_durduruldu");
      } else {
        this._pauseClock();
      }
      if (this.activeTarget && this.currentRoundCards.length && !this.unlockedAt) {
        this.phase = "awaiting";
        this._renderCards(this.currentRoundCards, false);
        this.unlockedAt = performance.now();
      }
      this.host.querySelector("#csPrompt").textContent = "Durduruldu. Tekrar için ↺ Replay veya ⏭ Sonraki kullanın.";
      this._updateTransportUI();
    }

    async _handleTransportReplay() {
      if (!this.activeTarget) return;
      this.pausedOffsetSec = 0;
      const wasUnlocked = Boolean(this.unlockedAt);
      this.host.querySelector("#csPrompt").textContent = "Ses baştan çalınıyor...";
      const completed = await this._playItemSound(this.activeTarget, 0, this.currentPlayUrl);
      if (completed && this.activeTarget && this._isStudioVisible()) {
        if (!wasUnlocked && this.currentRoundCards.length) {
          this.phase = "awaiting";
          this._renderCards(this.currentRoundCards, false);
          this.unlockedAt = performance.now();
        }
        this.host.querySelector("#csPrompt").textContent = "Hangi ses çaldı? Doğru karta dokun!";
      }
    }

    // Kisir donguyu onleyen Shuffle-Bag (havuzdaki tum sesler bitmeden ayni ses tekrar gelmez)
    _drawFromShuffleBag(pool, count = 1, bagScope = "default") {
      if (!Array.isArray(pool) || !pool.length) return [];
      const key = `${bagScope}_${this.categoryKey}_${this.sourceMode}`;
      const validIds = new Set(pool.map((x) => x.id));
      let bag = (this.shuffleBags[key] || []).filter((id) => validIds.has(id));
      const out = [];
      const pickedSet = new Set();

      const refill = () => {
        const fresh = pool.map((x) => x.id).filter((id) => !pickedSet.has(id));
        for (let i = fresh.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = fresh[i]; fresh[i] = fresh[j]; fresh[j] = tmp;
        }
        bag = fresh;
      };

      const want = Math.min(count, pool.length);
      while (out.length < want) {
        if (!bag.length) refill();
        if (!bag.length) break;
        const nextId = bag.shift();
        if (pickedSet.has(nextId)) continue;
        const item = pool.find((x) => x.id === nextId);
        if (item) {
          pickedSet.add(nextId);
          out.push(item);
        }
      }
      this.shuffleBags[key] = bag;
      return out;
    }

    _selectNextTarget(pool) {
      if (this.evalMode === "clinician" && this.clinicianQueueIds.length > 0) {
        const idx = this.clinicianCursor % this.clinicianQueueIds.length;
        const id = this.clinicianQueueIds[idx];
        this.clinicianCursor = idx + 1;
        this._updateEvalModeUI();
        return this._findItemById(id) || pool[Math.floor(Math.random() * pool.length)];
      }
      if (this.evalMode === "ai") {
        if (!this.aiQueueIds.length || this.aiCursor >= this.aiQueueIds.length) {
          this.aiQueueIds = this._computeAiPriorityIds();
          this.aiCursor = 0;
        }
        const id = this.aiQueueIds[this.aiCursor++];
        this._updateEvalModeUI();
        return this._findItemById(id) || pool[Math.floor(Math.random() * pool.length)];
      }
      // Shuffle-bag ile kisir dongusuz hedef secimi
      let cand = this._drawFromShuffleBag(pool, 1, "target")[0];
      if (cand && this.activeTarget && cand.id === this.activeTarget.id && pool.length > 1) {
        cand = this._drawFromShuffleBag(pool, 1, "target")[0] || cand;
      }
      return cand || pool[0];
    }

    _readCaseContext() {
      const ctx = global.SudCaseContext?.getAll?.();
      const caseCode = ctx?.caseCode || (document.getElementById("caseCode")?.value || document.getElementById("inpCaseCode")?.value || "VK-2026-001").trim();
      const patient = (typeof this.getPatientLabel === "function" ? this.getPatientLabel() : "") || ctx?.patient || "Danışan";
      const audiologist = ctx?.audiologist || (document.getElementById("audiologistName")?.value || document.getElementById("inpAudiologist")?.value || "Ody. Öğr. Sude CENĞİZ").trim();
      return { caseCode, patient, audiologist };
    }

    _recordTrialLocal(target, picked, ok, rtMs) {
      const store = loadHistoryStore();
      const ctx = this._readCaseContext();
      store.trials.push({
        ts: new Date().toISOString(),
        run_id: this.currentRunId || `run_${Date.now()}`,
        case_code: ctx.caseCode,
        patient: ctx.patient,
        audiologist: ctx.audiologist,
        age_group: this.ageKey,
        category: target.category || "genel",
        eval_mode: this.evalMode,
        target_id: target.id,
        target_label: target.label,
        selected_id: picked.id,
        selected_label: picked.label,
        is_correct: Boolean(ok),
        rt_ms: rtMs,
      });
      saveHistoryStore(store);
    }

    _finalizeLocalSession(completedReason) {
      if (this.totalAttempts === 0) return;
      const store = loadHistoryStore();
      const ctx = this._readCaseContext();
      const elapsedSec = this.sessionStartMs > 0 ? Math.max(1, Math.round((Date.now() - this.sessionStartMs) / 1000)) : 0;
      const acc = Math.round((this.correctAttempts / this.totalAttempts) * 100);
      const avgRt = this.rtList.length > 0 ? Math.round(this.rtList.reduce((a, b) => a + b, 0) / this.rtList.length) : 0;
      const rec = {
        run_id: this.currentRunId || `run_${Date.now()}`,
        ts: new Date().toISOString(),
        case_code: ctx.caseCode,
        patient: ctx.patient,
        audiologist: ctx.audiologist,
        age_group: this.ageKey,
        category: this.categoryKey,
        eval_mode: this.evalMode,
        total: this.totalAttempts,
        correct: this.correctAttempts,
        accuracy_pct: acc,
        avg_rt_ms: avgRt,
        duration_sec: elapsedSec,
        stars: this.stars,
        mode: completedReason || "manuel",
      };
      const idx = store.sessions.findIndex((s) => s.run_id === rec.run_id);
      if (idx >= 0) store.sessions[idx] = rec;
      else store.sessions.push(rec);
      saveHistoryStore(store);
    }

    setIconStyle(styleKey) {
      const valid = ["2_4", "5_7", "8_12", "yetiskin"].includes(styleKey) ? styleKey : "5_7";
      this.iconStyle = valid;
      const wrap = this.host?.querySelector("#csWrap");
      if (wrap) wrap.setAttribute("data-icon-style", valid);
      if (this.currentRoundCards && this.currentRoundCards.length) {
        this._renderCards(this.currentRoundCards, this.phase === "stimulus" || this.phase === "feedback");
      } else {
        this._renderPreviewCards();
      }
      try {
        global.dispatchEvent(new CustomEvent("sudeloji:k1-style-changed", { detail: { iconStyle: valid } }));
      } catch {}
    }

    _renderCards(cards, locked) {
      const grid = this.host.querySelector("#csGrid");
      const wrap = this.host.querySelector("#csWrap");
      const cfg = AGE_GROUPS[this.ageKey] || AGE_GROUPS["5_7"];
      const st = this.iconStyle || this.ageKey || "5_7";
      if (wrap) wrap.setAttribute("data-icon-style", st);
      const isAdult = st === "yetiskin";
      const catStampMap = isAdult
        ? { hayvan: "BIO", ev: "ENV", doga: "EXT", muzik: "MUS", gunluk: "DAY", acil: "ALR", konusma: "VOX" }
        : { hayvan: "🐾", ev: "🏠", doga: "🌿", muzik: "🎵", gunluk: "☀", acil: "🚨", konusma: "🎙" };
      grid.style.setProperty("--cs-cols", String(cfg.cols));
      grid.style.setProperty("--cs-rows", String(cfg.rows));
      grid.dataset.age = this.ageKey;
      grid.dataset.cards = String(cards.length);
      grid.innerHTML = "";
      grid.classList.toggle("locked", Boolean(locked));

      const isExplore = this.phase === "idle";
      cards.forEach((it) => {
        const cat = it.category || "ev";
        const catTitle = (CATEGORIES[cat] || it.sub || "SES KARTI").toUpperCase();
        const stampIco = catStampMap[cat] || (isAdult ? "Hz" : "★");
        const freqTxt = global.SudK1IconStyles?.getFreqBand?.(it) || "";
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cs-card";
        b.dataset.itemId = it.id;
        b.dataset.cat = cat;
        b.dataset.iconStyle = st;
        const visual = global.SudK1IconStyles
          ? global.SudK1IconStyles.renderVisualHtml(it, st)
          : (it.imgUrl
              ? `<img class="${it.synthAnimal ? "cs-color-icon" : "cs-real-img"}" src="${it.imgUrl}" alt="${it.label}" />`
              : `<img class="cs-color-icon" src="/static/img/sfx/${encodeURIComponent(it.id)}.svg?v=v81" alt="${it.label}" />`);
        const tag = it.isReal ? `<span class="cs-tag">${it.scope === "shared" ? "Ortak" : "Yerel"}</span>` : "";
        const topTxt = isAdult ? `• ${catTitle} • ${freqTxt} •` : `• ${catTitle} • SUDELOJİ HOLO •`;
        const bottomTxt = isExplore
          ? (isAdult ? `AKUSTİK UYARAN · ${freqTxt}` : "★ DOKUN & DİNLE ★")
          : (isAdult ? "KLİNİK SEÇİM · UYARAN" : "★ HANGİ SES? SEÇ ★");
        b.innerHTML = `
          <span class="sud-holo-strip top"><span class="sud-holo-strip-txt">${topTxt}</span></span>
          <span class="k1-drag-grip" aria-hidden="true">⋮⋮</span>
          <span class="sud-holo-glare" aria-hidden="true"></span>
          ${tag}
          <span class="cs-visual-box cs-holo-orb">${visual}</span>
          <span class="cs-lbl">${escHtml(it.label)}</span>
          <span class="cs-sub">${escHtml(isAdult ? freqTxt : (it.sub || CATEGORIES[cat] || ""))}</span>
          <span class="sud-holo-strip bottom"><span class="sud-holo-strip-txt">${bottomTxt}</span></span>
        `;
        b.addEventListener("click", (ev) => {
          if (wrap?.classList.contains("k1-drag-mode") || global.__k1SuppressCardClickUntil > Date.now()) {
            ev.preventDefault();
            return;
          }
          try { global.SudTactileFx?.triggerHaptic?.(22); } catch {}
          this._pickCard(it, b);
        });
        grid.appendChild(b);
      });
    }

    _renderPreviewCards() {
      const cfg = AGE_GROUPS[this.ageKey] || AGE_GROUPS["5_7"];
      const pool = this._getPool();
      this.phase = "idle";
      this.activeTarget = null;
      this.unlockedAt = 0;
      this.currentRoundCards = this._drawFromShuffleBag(pool, Math.min(cfg.cardCount, pool.length), "preview");
      this._renderCards(this.currentRoundCards, false);
    }

    // Kesif / Ogrenme Modu: Test baslamadan once karta dokununca ses calar + adini ogretir (olcum istatistiklerini bozmaz)
    async _exploreCard(picked, btnEl) {
      if (!picked) return;
      this._stopAllAudio({ keepAutoTimer: false });
      const tok = this.playToken;

      this.host?.querySelectorAll(".cs-card.playing-holo").forEach((el) => el.classList.remove("playing-holo"));
      if (btnEl) btnEl.classList.add("playing-holo");

      const line = this.host?.querySelector("#csFeedbackLine");
      const prompt = this.host?.querySelector("#csPrompt");
      if (line) line.className = "cs-feedback-line ok";
      if (prompt) {
        prompt.innerHTML = `🔊 <strong>${picked.label}</strong> dinleniyor! (${picked.sub || CATEGORIES[picked.category] || "Ses"}) — Başka bir karta dokun veya <strong>Yeni Ses Çal</strong> ile oyuna başla.`;
      }
      try {
        global.SudCommandLcd?.setMaestroNote?.(`Keşif Modu: ${picked.label} sesi çalınıyor. Çocuk dinleyerek öğreniyor.`);
      } catch {}

      const ok = await this._playItemSound(picked, 0);
      if (btnEl) btnEl.classList.remove("playing-holo");
      if (!ok || tok !== this.playToken || !this._isStudioVisible()) return;

      if (this.voiceFeedbackOn) {
        await this._speakFeedback(`${picked.label}!`, "k1_explore", "cheer");
      }
    }

    _getClinBandTag(itemId) {
      const kisaEtiket = {
        bas_alcak: "Alçak <1 kHz",
        orta_konusma: "Orta Konuşma",
        tiz_yuksek: "Tiz 2–6 kHz",
      };
      for (const [key, b] of Object.entries(CLINICAL_BUNDLES)) {
        if (Array.isArray(b.ids) && b.ids.includes(itemId)) {
          return { key, label: kisaEtiket[key] || b.label };
        }
      }
      return { key: "", label: "Geniş Bant" };
    }

    _applyK1ViewMode(mode) {
      const m = mode === "clinician" ? "clinician" : "card";
      this.k1ViewMode = m;
      try { localStorage.setItem(K1_VIEW_MODE_KEY, m); } catch {}
      const listPane = this.host?.querySelector("#csClinListPane");
      const grid = this.host?.querySelector("#csGrid");
      const extra = this.host?.querySelector("#k1ExtraStage");
      if (listPane) listPane.hidden = m !== "clinician";
      if (grid) grid.hidden = m === "clinician";
      if (extra) extra.hidden = m === "clinician";
      this.host?.querySelectorAll("#csViewModeSeg [data-k1mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.k1mode === m);
      });
      if (m === "clinician") this._renderClinListPane();
    }

    _renderClinListPane() {
      const tbody = this.host?.querySelector("#csClinListBody");
      const countEl = this.host?.querySelector("#csClinListCount");
      const favBtn = this.host?.querySelector("#csClinFavOnlyBtn");
      if (!tbody) return;

      const allItems = [...this.localItems, ...this.sharedItems, ...BUILTIN_ITEMS];
      if (favBtn) {
        favBtn.textContent = `★ Favoriler (${this.clinFavIds.size})`;
        favBtn.classList.toggle("active", this.clinFavOnly);
        favBtn.setAttribute("aria-pressed", this.clinFavOnly ? "true" : "false");
      }

      const q = (this.clinSearchTerm || "").trim().toLocaleLowerCase("tr-TR");
      const bandIds = this.clinBandFilter !== "all" && CLINICAL_BUNDLES[this.clinBandFilter]
        ? new Set(CLINICAL_BUNDLES[this.clinBandFilter].ids)
        : null;

      const filtered = allItems.filter((it) => {
        if (this.clinFavOnly && !this.clinFavIds.has(it.id)) return false;
        if (this.clinCatFilter !== "tumu" && it.category !== this.clinCatFilter) return false;
        if (bandIds && !bandIds.has(it.id)) return false;
        if (q) {
          const catTxt = CATEGORIES[it.category] || it.sub || "";
          const hay = `${it.label} ${catTxt} ${it.id}`.toLocaleLowerCase("tr-TR");
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (countEl) countEl.textContent = `${filtered.length} / ${allItems.length} ses`;

      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:16px;">Filtreye uygun ses kaydı bulunamadı.</td></tr>`;
        return;
      }

      this.clinFilteredItems = filtered;
      const esc = (s) => String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

      const durText = `${Number(this.audioCfg.maxClipSec || 2.6).toFixed(1)}s`;
      const qSet = new Set(this.clinicianQueueIds || []);
      this.host?.querySelectorAll("#csClinFilterChips [data-clin-band]").forEach((c) => {
        c.classList.toggle("active", c.dataset.clinBand === this.clinBandFilter);
      });
      const bandSel = this.host?.querySelector("#csClinBandSel");
      if (bandSel && bandSel.value !== this.clinBandFilter) bandSel.value = this.clinBandFilter;

      tbody.innerHTML = filtered.map((it) => {
        const band = this._getClinBandTag(it.id);
        const catName = CATEGORIES[it.category] || it.sub || "Genel";
        const isFav = this.clinFavIds.has(it.id);
        const inQ = qSet.has(it.id);
        const sid = esc(it.id);
        return `
          <tr class="cs-clin-row" data-clin-id="${sid}">
            <td><button type="button" class="cs-clin-play-btn" data-clin-play="${sid}">▶ Çal</button></td>
            <td><strong>${esc(it.label)}</strong></td>
            <td><span class="cs-clin-badge">${esc(catName)}</span></td>
            <td><span class="cs-clin-badge">${esc(band.label)}</span></td>
            <td class="cs-clin-num">${durText}</td>
            <td><button type="button" class="cs-clin-fav-btn ${isFav ? "is-fav" : ""}" data-fav-id="${sid}" aria-label="Favori">${isFav ? "★" : "☆"}</button></td>
            <td><button type="button" class="cs-clin-qbtn ${inQ ? "in-q" : ""}" data-queue-id="${sid}">${inQ ? "✓ Kuyrukta" : "+ Kuyruk"}</button></td>
          </tr>
        `;
      }).join("");

      const byId = new Map(filtered.map((x) => [x.id, x]));
      tbody.querySelectorAll(".cs-clin-row").forEach((row) => {
        const item = byId.get(row.dataset.clinId);
        if (!item) return;
        row.addEventListener("click", (e) => {
          if (e.target.closest("[data-fav-id]") || e.target.closest("[data-queue-id]")) return;
          this._playClinListItem(item, row);
        });
      });
      tbody.querySelectorAll("[data-fav-id]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = btn.dataset.favId;
          if (!id) return;
          if (this.clinFavIds.has(id)) this.clinFavIds.delete(id);
          else this.clinFavIds.add(id);
          saveK1Favorites([...this.clinFavIds]);
          this._renderClinListPane();
        });
      });
      tbody.querySelectorAll("[data-queue-id]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = btn.dataset.queueId;
          if (!id) return;
          const idx = this.clinicianQueueIds.indexOf(id);
          if (idx === -1) this.clinicianQueueIds.push(id);
          else this.clinicianQueueIds.splice(idx, 1);
          saveClinicianQueue(this.clinicianQueueIds);
          this._updateEvalModeUI();
          this._renderClinListPane();
        });
      });
    }

    async _playClinListItem(item, rowEl) {
      if (!item) return;
      this._stopAllAudio({ keepAutoTimer: false });
      const tok = this.playToken;
      this.activeTarget = item;
      this.host?.querySelectorAll(".cs-clin-row.is-playing").forEach((r) => r.classList.remove("is-playing"));
      if (rowEl) rowEl.classList.add("is-playing");
      const trBar = this.host?.querySelector("#csClinTransportBar");
      const nowLbl = this.host?.querySelector("#csClinNowPlaying");
      if (trBar) trBar.classList.add("is-playing");
      if (nowLbl) nowLbl.textContent = `Şu an Çalınan: ${item.label}`;
      const prompt = this.host?.querySelector("#csPrompt");
      if (prompt) {
        prompt.innerHTML = `🎧 <strong>Klinisyen Liste:</strong> <strong>${item.label}</strong> çalınıyor (${CATEGORIES[item.category] || item.sub || "Ses"}).`;
      }
      try {
        global.SudCommandLcd?.setMaestroNote?.(`Klinisyen Liste: ${item.label} seslendiriliyor.`);
      } catch {}
      await this._playItemSound(item, 0);
      if (tok === this.playToken) {
        if (rowEl) rowEl.classList.remove("is-playing");
        if (trBar) trBar.classList.remove("is-playing");
      }
    }

    // Oyun 3-6 dis oyun modullerinden gelen gercek olcum denemelerini ayni klinik gecmise ve SQLite'a kaydeder
    async recordExternalTrial({ gameId, targetId, targetLabel, selectedId, selectedLabel, ok, rtMs, category }) {
      const safeRt = Math.max(80, Math.round(rtMs || 400));
      this._startClockIfNeeded();
      this.totalAttempts += 1;
      this.rtList.push(safeRt);
      if (ok) {
        this.correctAttempts += 1;
        this.stars += 1;
        this.streak += 1;
      } else {
        this.streak = 0;
      }
      this._updateMetricsUI();

      this._recordTrialLocal(
        { id: targetId, label: targetLabel, category: category || this.categoryKey || "genel" },
        { id: selectedId, label: selectedLabel },
        Boolean(ok),
        safeRt
      );
      this._finalizeLocalSession(`oyun_${gameId || "ek"}`);

      const sid = this.getSessionId();
      if (sid) {
        try {
          const r = await fetch("/api/trials", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: sid,
              task_type: `child_game_${gameId || "extra"}_${this.ageKey}`,
              target_stimulus: String(targetId || ""),
              selected_stimulus: String(selectedId || ""),
              is_correct: Boolean(ok),
              rt_ms: safeRt,
              hint_level: 1,
            }),
          });
          if (r.ok) this.onTrialLogged(await r.json());
        } catch {}
      }
    }

    _setAutoUI(running) {
      const startBtn = this.host?.querySelector("#csAutoPlayBtn");
      const stopBtn = this.host?.querySelector("#csStopAutoBtn");
      if (startBtn) startBtn.style.display = running ? "none" : "inline-flex";
      if (stopBtn) stopBtn.style.display = running ? "inline-flex" : "none";
      this._updateTransportUI();
    }

    async _startAutonomousSession() {
      this._stopAllAudio();
      this._stopClock();
      this.autoPlayActive = true;
      this.totalAttempts = 0;
      this.correctAttempts = 0;
      this.streak = 0;
      this.rtList = [];
      this.sessionStartMs = 0;
      this.pausedElapsedMs = 0;
      this._startClockIfNeeded();
      this._updateMetricsUI();
      this._setAutoUI(true);
      await this._startRound();
    }

    async _finishAutonomousSession(earlyStop) {
      this._stopAllAudio();
      this.autoPlayActive = false;
      this._stopClock();
      this._setAutoUI(false);
      this._finalizeLocalSession(earlyStop ? "otonom_erken" : "otonom_tam");

      const acc = this.totalAttempts > 0 ? Math.round((this.correctAttempts / this.totalAttempts) * 100) : 0;
      const line = this.host.querySelector("#csFeedbackLine");
      const prompt = this.host.querySelector("#csPrompt");
      line.className = "cs-feedback-line ok";
      prompt.innerHTML = `Oturum tamamlandı! ${this.totalAttempts} soruda ${this.correctAttempts} doğru (%${acc} başarı). <a href="/gelisim" target="_blank" rel="noopener" style="color:#38bdf8; margin-left:6px;">Gelişim Raporunu Aç ↗</a>`;
      if (!earlyStop && this.totalAttempts > 0) {
        const tok = this.playToken;
        await this._playCheerEffect(tok);
        await this._speakFeedback(`Harika iş çıkardın ${this.getPatientLabel()}! ${this.totalAttempts} soruda ${this.correctAttempts} doğru yaptın, seni alkışlıyorum!`, "k1_done", "cheer");
      }
    }

    async _startRound(opts = {}) {
      if (!this._isStudioVisible()) { this._hardHaltForNavigation(); return; }
      this.roundSeq += 1;
      const myRound = this.roundSeq;
      this.phase = "stimulus";
      this._stopAllAudio();
      this._startClockIfNeeded();

      const cfg = AGE_GROUPS[this.ageKey] || AGE_GROUPS["5_7"];
      const pool = this._getPool();
      let target = null;
      let cards = [];

      if (opts.replayRecord) {
        target = opts.replayRecord.target;
        cards = opts.replayRecord.cards;
      } else {
        target = opts.forcedTarget || this._selectNextTarget(pool);
        const count = Math.min(cfg.cardCount, Math.max(2, pool.length));
        const allForDist = pool.length >= count ? pool : this._getAllItemsMerged();
        const distractors = allForDist.filter((x) => x.id !== target.id).sort(() => Math.random() - 0.5).slice(0, count - 1);
        cards = [target, ...distractors].sort(() => Math.random() - 0.5);

        // Onceki/Sonraki gecmisine ekle
        if (this.historyCursor < this.roundHistory.length - 1) {
          this.roundHistory = this.roundHistory.slice(0, this.historyCursor + 1);
        }
        this.roundHistory.push({ target, cards });
        if (this.roundHistory.length > 40) this.roundHistory.shift();
        this.historyCursor = this.roundHistory.length - 1;
      }

      this.activeTarget = target;
      this.currentRoundCards = cards;
      this.unlockedAt = 0;

      // Cift ekran / Kiosk dinleyicilerine secili hedefi bildir
      global.dispatchEvent(new CustomEvent("sudeloji:k1-target-selected", {
        detail: { target, cards, evalMode: this.evalMode },
      }));

      const line = this.host.querySelector("#csFeedbackLine");
      const vid = this.host.querySelector("#csRewardVideo");
      line.className = "cs-feedback-line";
      vid.pause(); vid.style.display = "none"; vid.removeAttribute("src");

      this.host.querySelector("#csPrompt").textContent = "Dinleyelim... (Ses bitince kartlar açılacak)";
      this._renderCards(cards, true);
      this._updateTransportUI();

      const completed = await this._playItemSound(target, 0);
      if (!completed || myRound !== this.roundSeq || this.activeTarget !== target || this.playbackStatus === "paused" || !this._isStudioVisible()) {
        return;
      }

      // Kartlari ac ve degisken soruyu sesli oku (cocuk hemen dokunursa soru aninda kesilir)
      const promptText = this._pickFreshPhrase(PROMPT_PHRASES);
      this.phase = "awaiting";
      this._renderCards(cards, false);
      this.unlockedAt = performance.now();
      this.host.querySelector("#csPrompt").textContent = promptText;
      this._updateTransportUI();

      if (this.audioCfg.speakPrompt && this.voiceFeedbackOn) {
        this._speakFeedback(promptText, "k1_prompt", "prompt");
      }
    }

    async _pickCard(picked, btnEl) {
      if (this.phase === "idle") {
        await this._exploreCard(picked, btnEl);
        return;
      }
      if (this.phase !== "awaiting" || !this.activeTarget || !this.unlockedAt) return;
      const myRound = this.roundSeq;
      this.phase = "feedback";
      const rtMs = Math.max(80, Math.round(performance.now() - this.unlockedAt));
      this.unlockedAt = 0;

      // Mevcut soru TTS / efektini aninda kes
      this._stopAllAudio();
      const pickToken = this.playToken;

      const target = this.activeTarget;
      const ok = picked.id === target.id;

      this.totalAttempts += 1;
      this.rtList.push(rtMs);
      if (ok) {
        this.correctAttempts += 1;
        this.stars += 1;
        this.streak += 1;
      } else {
        this.streak = 0;
      }
      this._updateMetricsUI();

      btnEl.classList.add(ok ? "hit" : "miss");
      this.host.querySelector("#csGrid").classList.add("locked");

      const line = this.host.querySelector("#csFeedbackLine");
      const prompt = this.host.querySelector("#csPrompt");
      const vid = this.host.querySelector("#csRewardVideo");
      const childName = this.getPatientLabel();
      const cleanSound = spokenSoundName(target.label);

      let spokenText = "";
      if (ok) {
        if (typeof navigator.vibrate === "function") navigator.vibrate([70, 50, 90]);
        line.className = "cs-feedback-line ok";
        const tplPool = this.streak >= 3 && this.streak % 3 === 0 ? STREAK_PHRASES : PRAISE_PHRASES;
        spokenText = this._pickFreshPhrase(tplPool, { name: childName, sound: cleanSound, streak: this.streak });
        prompt.textContent = `${spokenText} (${rtMs} ms · ★ ${this.stars})`;
        if (picked.videoUrl) {
          vid.src = picked.videoUrl;
          vid.style.display = "block";
          vid.play().catch(() => {});
        }
      } else {
        line.className = "cs-feedback-line miss";
        spokenText = this._pickFreshPhrase(MISS_PHRASES, { name: childName, sound: cleanSound });
        prompt.textContent = spokenText;
      }

      this._recordTrialLocal(target, picked, ok, rtMs);
      this._finalizeLocalSession(this.autoPlayActive ? "otonom" : "manuel");

      const sid = this.getSessionId();
      if (sid) {
        try {
          const r = await fetch("/api/trials", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id: sid,
              task_type: `child_media_${this.ageKey}_${this.evalMode}`,
              target_stimulus: target.id,
              selected_stimulus: picked.id,
              is_correct: ok,
              rt_ms: rtMs,
              hint_level: 1,
            }),
          });
          if (r.ok) this.onTrialLogged(await r.json());
        } catch {}
      }

      // 1) Dogruysa kisa gercek alkis / tını (konusmayla karismadan once)
      if (ok) {
        const cheerOk = await this._playCheerEffect(pickToken);
        if (!cheerOk || pickToken !== this.playToken || myRound !== this.roundSeq) return;
      }

      // 2) Canli tonlamali degisken Turkce geri bildirim
      const spokeOk = await this._speakFeedback(spokenText, ok ? "k1_hit" : "k1_miss", ok ? "cheer" : "gentle");
      if (!spokeOk || pickToken !== this.playToken || myRound !== this.roundSeq || !this._isStudioVisible()) return;

      this.phase = "idle";
      this._updateTransportUI();

      if (this.autoPlayActive) {
        if (this.totalAttempts >= this.autoTotalRounds) {
          await this._finishAutonomousSession(false);
        } else {
          this.autoTimer = global.setTimeout(() => {
            if (this.autoPlayActive && pickToken === this.playToken && myRound === this.roundSeq && this._isStudioVisible()) {
              this._startRound();
            }
          }, 850);
        }
      }
    }

    _syncAudioModalInputs() {
      const m = this.audioModalEl;
      if (!m) return;
      const c = this.audioCfg;
      const vSel = m.querySelector("#csEqVoice");
      if (vSel) vSel.value = c.voiceProfile || "cocuk_abla";
      m.querySelector("#csChkSpeakPrompt").checked = Boolean(c.speakPrompt);
      m.querySelector("#csChkCheerFx").checked = Boolean(c.cheerEffects);
      m.querySelector("#csEqVol").value = String(Math.round(c.volume * 100));
      m.querySelector("#csEqVolVal").textContent = `%${Math.round(c.volume * 100)}`;
      m.querySelector("#csEqPan").value = String(Math.round(c.pan * 100));
      m.querySelector("#csEqPanVal").textContent = this._panText(c.pan);
      m.querySelector("#csEqBass").value = String(c.bassDb);
      m.querySelector("#csEqBassVal").textContent = `${c.bassDb > 0 ? "+" : ""}${c.bassDb} dB`;
      m.querySelector("#csEqTreb").value = String(c.trebleDb);
      m.querySelector("#csEqTrebVal").textContent = `${c.trebleDb > 0 ? "+" : ""}${c.trebleDb} dB`;
      m.querySelector("#csEqDur").value = c.maxClipSec.toFixed(1);
      m.querySelector("#csEqDurVal").textContent = `${c.maxClipSec.toFixed(1)} sn`;
      m.querySelectorAll("[data-pan]").forEach((b) => {
        b.classList.toggle("active", Math.abs(c.pan - Number(b.dataset.pan)) < 0.08);
      });
    }

    _setChildFullscreen(on) {
      const next = Boolean(on);
      if (next) {
        document.documentElement.setAttribute("data-child-fullscreen", "1");
        try {
          if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        } catch {}
      } else {
        document.documentElement.removeAttribute("data-child-fullscreen");
        try {
          if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
          }
        } catch {}
      }
      global.setTimeout(() => { try { global.dispatchEvent(new Event("resize")); } catch {} }, 120);
    }

    _bindEvents() {
      // Mod: Cocuk Kart | Klinisyen Liste + Filtreler
      this.host.querySelectorAll("#csViewModeSeg [data-k1mode]").forEach((b) => {
        b.addEventListener("click", () => this._applyK1ViewMode(b.dataset.k1mode));
      });
      this.host.querySelector("#csClinListSearch")?.addEventListener("input", (e) => {
        this.clinSearchTerm = String(e.target.value || "");
        this._renderClinListPane();
      });
      this.host.querySelector("#csClinCatSel")?.addEventListener("change", (e) => {
        this.clinCatFilter = String(e.target.value || "tumu");
        this._renderClinListPane();
      });
      this.host.querySelector("#csClinBandSel")?.addEventListener("change", (e) => {
        this.clinBandFilter = String(e.target.value || "all");
        this._renderClinListPane();
      });
      this.host.querySelector("#csClinFavOnlyBtn")?.addEventListener("click", () => {
        this.clinFavOnly = !this.clinFavOnly;
        this._renderClinListPane();
      });
      this.host.querySelectorAll("#csClinFilterChips [data-clin-band]").forEach((b) => {
        b.addEventListener("click", () => {
          this.clinBandFilter = b.dataset.clinBand || "all";
          this._renderClinListPane();
        });
      });
      const stepClinTrack = (dir) => {
        const list = this.clinFilteredItems || [];
        if (!list.length) return;
        const curIdx = this.activeTarget ? list.findIndex((x) => x.id === this.activeTarget.id) : -1;
        const nextIdx = dir === 0
          ? (curIdx >= 0 ? curIdx : 0)
          : (curIdx === -1 ? 0 : (curIdx + dir + list.length) % list.length);
        const item = list[nextIdx];
        const rowEl = this.host.querySelector(`.cs-clin-row[data-clin-id="${item.id}"]`);
        this._playClinListItem(item, rowEl);
      };
      this.host.querySelector("#csClinTrPlay")?.addEventListener("click", () => stepClinTrack(0));
      this.host.querySelector("#csClinTrPrev")?.addEventListener("click", () => stepClinTrack(-1));
      this.host.querySelector("#csClinTrNext")?.addEventListener("click", () => stepClinTrack(1));
      this.host.querySelector("#csClinTrStop")?.addEventListener("click", () => {
        this._stopAllAudio();
        this.host.querySelector("#csClinTransportBar")?.classList.remove("is-playing");
        const nowLbl = this.host.querySelector("#csClinNowPlaying");
        if (nowLbl) nowLbl.textContent = "Şu an Çalınan: Durduruldu";
      });
      this.host.querySelector("#csClinVolRange")?.addEventListener("input", (e) => {
        const pct = Math.max(10, Math.min(100, Number(e.target.value || 85)));
        this.audioCfg.volume = pct / 100;
        saveAudioCfg(this.audioCfg);
        this._applyAudioGraphParams();
        this._updateAudioBadge();
        const lbl = this.host.querySelector("#csClinVolLbl");
        if (lbl) lbl.textContent = `%${pct}`;
      });

      // Medya Ekle Modali
      this.host.querySelector("#csOpenModalBtn").addEventListener("click", () => this._openModal());
      this.modalEl.querySelector("#csCloseModalBtn").addEventListener("click", () => this._closeModal());
      this.modalEl.querySelector("#csCancelModalBtn").addEventListener("click", () => this._closeModal());
      this.modalEl.addEventListener("click", (e) => { if (e.target === this.modalEl) this._closeModal(); });

      // Ses / EQ / TTS Modali
      this.host.querySelector("#csAudioCfgBtn").addEventListener("click", () => { this._syncAudioModalInputs(); this._openAudioModal(); });
      this.host.querySelector("#csAudioStatusChip").addEventListener("click", () => { this._syncAudioModalInputs(); this._openAudioModal(); });
      this.audioModalEl.querySelector("#csCloseAudioBtn").addEventListener("click", () => this._closeAudioModal());
      this.audioModalEl.querySelector("#csEqDoneBtn").addEventListener("click", () => this._closeAudioModal());
      this.audioModalEl.addEventListener("click", (e) => { if (e.target === this.audioModalEl) this._closeAudioModal(); });

      // Odyolog Hedef & Grup Secici Modali
      this.host.querySelector("#csClinOpenBtn").addEventListener("click", () => this._openClinModal());
      this.host.querySelector("#csQueueBadge").addEventListener("click", () => this._openClinModal());
      this.clinModalEl.querySelector("#csCloseClinBtn").addEventListener("click", () => this._closeClinModal());
      this.clinModalEl.querySelector("#csClinCancelBtn").addEventListener("click", () => this._closeClinModal());
      this.clinModalEl.addEventListener("click", (e) => { if (e.target === this.clinModalEl) this._closeClinModal(); });
      this.clinModalEl.querySelector("#csClinSearch").addEventListener("input", () => this._renderClinicianList());

      this.clinModalEl.querySelectorAll("[data-bundle]").forEach((b) => {
        b.addEventListener("click", () => {
          const bObj = CLINICAL_BUNDLES[b.dataset.bundle];
          if (!bObj) return;
          this.clinicianQueueIds = [...bObj.ids];
          this.clinicianCursor = 0;
          saveClinicianQueue(this.clinicianQueueIds);
          this._renderClinicianList();
          this._updateEvalModeUI();
        });
      });
      this.clinModalEl.querySelector("#csClinAiPickBtn").addEventListener("click", () => {
        this.clinicianQueueIds = this._computeAiPriorityIds();
        this.clinicianCursor = 0;
        saveClinicianQueue(this.clinicianQueueIds);
        this._renderClinicianList();
        this._updateEvalModeUI();
      });
      this.clinModalEl.querySelector("#csClinClearBtn").addEventListener("click", () => {
        this.clinicianQueueIds = [];
        this.clinicianCursor = 0;
        saveClinicianQueue([]);
        this._renderClinicianList();
        this._updateEvalModeUI();
      });
      this.clinModalEl.querySelector("#csClinStartQueueBtn").addEventListener("click", () => {
        if (!this.clinicianQueueIds.length) {
          global.SudOpakModal?.alert("Lütfen en az bir ses veya hazır klinik grup seçin.", { title: "Liste Boş", tone: "warn" });
          return;
        }
        this.evalMode = "clinician";
        this.clinicianCursor = 0;
        this._closeClinModal();
        this._updateEvalModeUI();
        this._startRound();
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.modalEl.classList.contains("open")) this._closeModal();
          if (this.audioModalEl.classList.contains("open")) this._closeAudioModal();
          if (this.clinModalEl.classList.contains("open")) this._closeClinModal();
        }
      });

      const commitAudioCfg = () => {
        saveAudioCfg(this.audioCfg);
        this._applyAudioGraphParams();
        this._updateAudioBadge();
        this._syncAudioModalInputs();
        const chBtn = this.host.querySelector("#csCheerToggleBtn");
        if (chBtn) {
          chBtn.classList.toggle("active", this.audioCfg.cheerEffects);
          chBtn.textContent = `Alkış & Nida: ${this.audioCfg.cheerEffects ? "AÇIK" : "KAPALI"}`;
        }
      };

      this.audioModalEl.querySelector("#csEqVoice").addEventListener("change", (e) => {
        this.audioCfg.voiceProfile = String(e.target.value || "cocuk_abla");
        commitAudioCfg();
      });
      this.audioModalEl.querySelector("#csChkSpeakPrompt").addEventListener("change", (e) => {
        this.audioCfg.speakPrompt = Boolean(e.target.checked);
        commitAudioCfg();
      });
      this.audioModalEl.querySelector("#csChkCheerFx").addEventListener("change", (e) => {
        this.audioCfg.cheerEffects = Boolean(e.target.checked);
        commitAudioCfg();
      });
      this.audioModalEl.querySelector("#csEqVoiceTestBtn").addEventListener("click", async () => {
        this._stopAllAudio();
        const tok = this.playToken;
        const prev = this.voiceFeedbackOn;
        this.voiceFeedbackOn = true;
        await this._playCheerEffect(tok);
        await this._speakFeedback("Vay canına! Harika dinledin, bir sonraki sese hazır mısın?", "k1_preview_cheer", "cheer");
        this.voiceFeedbackOn = prev;
      });
      this.audioModalEl.querySelector("#csEqVol").addEventListener("input", (e) => {
        this.audioCfg.volume = clamp(Number(e.target.value) / 100, 0.1, 1.0);
        commitAudioCfg();
      });
      this.audioModalEl.querySelector("#csEqPan").addEventListener("input", (e) => {
        this.audioCfg.pan = clamp(Number(e.target.value) / 100, -1, 1);
        commitAudioCfg();
      });
      this.audioModalEl.querySelectorAll("[data-pan]").forEach((b) => {
        b.addEventListener("click", () => { this.audioCfg.pan = clamp(Number(b.dataset.pan), -1, 1); commitAudioCfg(); });
      });
      this.audioModalEl.querySelector("#csEqBass").addEventListener("input", (e) => {
        this.audioCfg.bassDb = clamp(Number(e.target.value), -12, 12);
        commitAudioCfg();
      });
      this.audioModalEl.querySelector("#csEqTreb").addEventListener("input", (e) => {
        this.audioCfg.trebleDb = clamp(Number(e.target.value), -12, 12);
        commitAudioCfg();
      });
      this.audioModalEl.querySelector("#csEqDur").addEventListener("input", (e) => {
        this.audioCfg.maxClipSec = clamp(Number(e.target.value), 1.2, 5.0);
        commitAudioCfg();
      });
      this.audioModalEl.querySelector("#csEqTestBtn").addEventListener("click", () => this._playTestTone());
      this.audioModalEl.querySelector("#csEqResetBtn").addEventListener("click", () => {
        this.audioCfg = { ...DEFAULT_AUDIO_CFG };
        commitAudioCfg();
      });

      // Hizli ust togglelar
      const voiceBtn = this.host.querySelector("#csVoiceToggleBtn");
      voiceBtn.addEventListener("click", () => {
        this.voiceFeedbackOn = !this.voiceFeedbackOn;
        voiceBtn.classList.toggle("active", this.voiceFeedbackOn);
        voiceBtn.textContent = this.voiceFeedbackOn ? "Sesli Konuşma: AÇIK" : "Sesli Konuşma: KAPALI";
        if (!this.voiceFeedbackOn) this._stopAllAudio();
      });
      this.host.querySelector("#csCheerToggleBtn").addEventListener("click", () => {
        this.audioCfg.cheerEffects = !this.audioCfg.cheerEffects;
        commitAudioCfg();
      });

      // Yas, Kategori, Ses Turu, Degerlendirme Modu, Kaynak
      this.host.querySelectorAll("#csAgePills [data-age]").forEach((b) => {
        b.addEventListener("click", () => {
          this._stopAllAudio();
          this.ageKey = b.dataset.age;
          // Secilen yas/klinik grubuna gore ikon tarzi da otomatik eslesir (istenirse Ust Panelden ayri degistirilebilir)
          this.iconStyle = this.ageKey;
          this.host.querySelectorAll("#csAgePills [data-age]").forEach((x) => x.classList.toggle("active", x === b));
          this.host.querySelector("#csAgeHint").textContent = `${AGE_GROUPS[this.ageKey].hint} · ${BUILTIN_ITEMS.length} ses kartı`;
          this._renderPreviewCards();
          try { global.dispatchEvent(new CustomEvent("sudeloji:k1-filter-changed", { detail: { ageKey: this.ageKey, iconStyle: this.iconStyle, categoryKey: this.categoryKey } })); } catch {}
        });
      });
      this.host.querySelectorAll("#csCatPills [data-cat]").forEach((b) => {
        b.addEventListener("click", () => {
          this._stopAllAudio();
          this.categoryKey = b.dataset.cat;
          this.host.querySelectorAll("#csCatPills [data-cat]").forEach((x) => x.classList.toggle("active", x === b));
          this._renderPreviewCards();
          try { global.dispatchEvent(new CustomEvent("sudeloji:k1-filter-changed", { detail: { ageKey: this.ageKey, categoryKey: this.categoryKey } })); } catch {}
        });
      });
      this.host.querySelectorAll("#csAudioModePills [data-amode]").forEach((b) => {
        b.addEventListener("click", () => {
          this.audioMode = b.dataset.amode;
          this.host.querySelectorAll("#csAudioModePills [data-amode]").forEach((x) => x.classList.toggle("active", x === b));
        });
      });
      this.host.querySelectorAll("#csEvalModePills [data-emode]").forEach((b) => {
        b.addEventListener("click", () => {
          const m = b.dataset.emode;
          this.evalMode = m;
          if (m === "clinician") {
            this._updateEvalModeUI();
            if (!this.clinicianQueueIds.length) this._openClinModal();
            else this._openClinModal();
          } else if (m === "ai") {
            this.aiQueueIds = this._computeAiPriorityIds();
            this.aiCursor = 0;
            this._updateEvalModeUI();
            this.host.querySelector("#csPrompt").textContent =
              `AI Adaptif Mod hazır: Geçmiş performansa göre öncelikli ${this.aiQueueIds.length} ses belirlendi. Başlamak için ▶ veya Yeni Ses Çal kullanın.`;
          } else {
            this._updateEvalModeUI();
          }
        });
      });
      this.host.querySelector("#csSourceSel").addEventListener("change", (e) => {
        this._stopAllAudio();
        this.sourceMode = e.target.value || "mix";
        this._renderPreviewCards();
      });

      // Mikrofon kayit + Medya kaydetme
      const recBtn = this.modalEl.querySelector("#csMicRecBtn");
      const stopBtn = this.modalEl.querySelector("#csMicStopBtn");
      const micStat = this.modalEl.querySelector("#csMicStat");
      recBtn.addEventListener("click", async () => {
        try {
          this._stopAllAudio();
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
        } catch { micStat.textContent = "Mikrofon izni gerekli"; }
      });
      stopBtn.addEventListener("click", () => {
        if (this.liveRecorder && this.liveRecorder.state !== "inactive") this.liveRecorder.stop();
      });
      this.modalEl.querySelector("#csSaveCardBtn").addEventListener("click", async () => {
        const label = (this.modalEl.querySelector("#csNewLabel").value || "").trim();
        const category = this.modalEl.querySelector("#csNewCat").value;
        const shareOnServer = Boolean(this.modalEl.querySelector("#csShareServerChk").checked);
        const imgFile = this.modalEl.querySelector("#csNewImg").files[0] || null;
        const audioFile = this.modalEl.querySelector("#csNewAudio").files[0] || this.recordedBlob || null;
        const videoFile = this.modalEl.querySelector("#csNewVideo").files[0] || null;
        const msg = this.modalEl.querySelector("#csSaveMsg");
        if (!label) { msg.textContent = "Lütfen kart için bir ad yazın."; return; }
        if (!imgFile && !audioFile && !videoFile) { msg.textContent = "En az bir fotoğraf, ses veya video seçin."; return; }
        await dbPut({ id: `real_${Date.now()}`, label, category, imageBlob: imgFile, audioBlob: audioFile, videoBlob: videoFile, createdAt: new Date().toISOString() });
        if (shareOnServer && audioFile) {
          try {
            const fd = new FormData();
            fd.append("label", label);
            fd.append("category", SERVER_CAT_MAP[category] || "ev_ici");
            fd.append("source_type", this.recordedBlob && audioFile === this.recordedBlob ? "mic_record" : "upload");
            fd.append("audio", audioFile, audioFile.name || "kayit.webm");
            if (imgFile) fd.append("image", imgFile);
            if (videoFile) fd.append("video", videoFile);
            await fetch("/api/media/upload", { method: "POST", body: fd });
          } catch {}
        }
        this.modalEl.querySelector("#csNewLabel").value = "";
        this.modalEl.querySelector("#csNewImg").value = "";
        this.modalEl.querySelector("#csNewAudio").value = "";
        this.modalEl.querySelector("#csNewVideo").value = "";
        this.recordedBlob = null;
        micStat.textContent = "Hazır";
        msg.textContent = `"${label}" arşive eklendi.`;
        await this._loadAllCustomItems();
        this._renderPreviewCards();
      });

      this.host.querySelector("#csShuffleCardsBtn")?.addEventListener("click", () => {
        this._stopAllAudio();
        this._renderPreviewCards();
        const prompt = this.host.querySelector("#csPrompt");
        if (prompt) prompt.innerHTML = "🎲 <strong>Yeni ses kartları geldi!</strong> Herhangi bir 3B hologram karta dokunup sesini dinleyebilirsin.";
      });
      // Otonom Oturum + Tam Tasima Kontrolleri (Onceki / Play / Pause / Stop / Replay / Sonraki)
      this.host.querySelector("#csAutoPlayBtn").addEventListener("click", () => this._startAutonomousSession());
      this.host.querySelector("#csStopAutoBtn").addEventListener("click", () => this._finishAutonomousSession(true));
      this.host.querySelector("#csPlayBtn").addEventListener("click", () => this._startRound());
      this.host.querySelector("#csBtnPrev").addEventListener("click", () => this._handleTransportPrev());
      this.host.querySelector("#csBtnPlay").addEventListener("click", () => this._handleTransportPlay());
      this.host.querySelector("#csBtnPause").addEventListener("click", () => this._handleTransportPause());
      this.host.querySelector("#csBtnStop").addEventListener("click", () => this._handleTransportStop());
      this.host.querySelector("#csBtnReplay").addEventListener("click", () => this._handleTransportReplay());
      this.host.querySelector("#csBtnNext").addEventListener("click", () => this._handleTransportNext());
      // Cocuk Tam Ekran + Terapist Cubuklarini Gizle/Goster
      this.host.querySelector("#csChildFsBtn")?.addEventListener("click", () => {
        const isOn = document.documentElement.getAttribute("data-child-fullscreen") === "1";
        this._setChildFullscreen(!isOn);
      });
      this.host.querySelector("#csExitChildFsBtn")?.addEventListener("click", () => this._setChildFullscreen(false));
      this.host.querySelector("#csCompactBarsBtn")?.addEventListener("click", (e) => {
        const wrap = this.host.querySelector("#csWrap");
        if (!wrap) return;
        const hidden = wrap.classList.toggle("cs-bars-hidden");
        e.currentTarget.textContent = hidden ? "Çubukları Göster" : "Çubukları Gizle";
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && document.documentElement.getAttribute("data-child-fullscreen") === "1") {
          this._setChildFullscreen(false);
        }
      });
    }
  }

  global.SudelojiChildStudio = SudelojiChildStudio;
})(window);
