/* ==========================================================================
   SUDELOJI — BENZERSIZ KAZINMIS METAL IKON & RENK KAYIT DEFTERI (v102)
   Her kart ve her ekran icin deterministik renk tonu + ozel 24x24 vektor ikon.
   ========================================================================== */
(function (global) {
  "use strict";

  const ICONS = {
    // --- 6 ANA PORTAL EKRANI ---
    "/cihaz": {
      tone: "clinical",
      hue: "cyan",
      svg: '<rect x="3" y="4" width="18" height="14" rx="2"/><polyline points="6 13 9 9 13 13 17 8"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="18" x2="12" y2="21"/>',
    },
    "/studyo": {
      tone: "studio",
      hue: "copper",
      svg: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="9" y1="9" x2="20" y2="7"/>',
    },
    "/vakalar": {
      tone: "cases",
      hue: "cobalt",
      svg: '<path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="10" cy="12" r="2"/><path d="M7 17a3 3 0 0 1 6 0"/><line x1="15" y1="11" x2="18" y2="11"/><line x1="15" y1="15" x2="18" y2="15"/>',
    },
    "/akademi": {
      tone: "academy",
      hue: "crimson",
      svg: '<polygon points="12 3 2 8 12 13 22 8 12 3"/><path d="M6 10.5V16c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5"/><line x1="20" y1="9" x2="20" y2="16"/>',
    },
    "/kalibrasyon": {
      tone: "calibration",
      hue: "emerald",
      svg: '<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4"/><line x1="12" y1="5" x2="12" y2="7"/><line x1="6" y1="13" x2="8" y2="13"/><line x1="16" y1="13" x2="18" y2="13"/><line x1="8" y1="21" x2="16" y2="21"/>',
    },
    "/sistem": {
      tone: "system",
      hue: "gold",
      svg: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    },

    // --- 15 KLINIK CIHAZ (Kart ve Sayfada birebir eslesen 12-ton renk sirasi) ---
    "/cihaz/ac40": {
      tone: "clinical",
      hue: "cyan",
      svg: '<rect x="3" y="4" width="18" height="16" rx="2"/><polyline points="6 13 9 10 13 14 18 8"/><circle cx="9" cy="10" r="1.2"/><circle cx="18" cy="8" r="1.2"/><line x1="3" y1="16" x2="21" y2="16"/>',
    },
    "/cihaz/konusma": {
      tone: "clinical",
      hue: "copper",
      svg: '<path d="M4 5h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-5 4V7a2 2 0 0 1 2-2z"/><line x1="8" y1="9" x2="8" y2="11"/><line x1="11" y1="8" x2="11" y2="12"/><line x1="14" y1="9" x2="14" y2="11"/><path d="M20 8a4 4 0 0 1 0 5"/>',
    },
    "/cihaz/ling6": {
      tone: "clinical",
      hue: "cobalt",
      svg: '<circle cx="6" cy="7" r="2.2"/><circle cx="12" cy="7" r="2.2"/><circle cx="18" cy="7" r="2.2"/><circle cx="6" cy="15" r="2.2"/><circle cx="12" cy="15" r="2.2"/><circle cx="18" cy="15" r="2.2"/><line x1="5" y1="20" x2="19" y2="20"/>',
    },
    "/cihaz/vokoder": {
      tone: "clinical",
      hue: "crimson",
      svg: '<line x1="4" y1="18" x2="4" y2="10"/><line x1="8" y1="18" x2="8" y2="6"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="16" y1="18" x2="16" y2="4"/><line x1="20" y1="18" x2="20" y2="9"/><line x1="2" y1="20" x2="22" y2="20"/>',
    },
    "/cihaz/rt60": {
      tone: "clinical",
      hue: "emerald",
      svg: '<polygon points="4 18 4 6 12 6"/><path d="M8 6c3 5 7 9 13 12"/><line x1="3" y1="18" x2="21" y2="18"/><line x1="14" y1="8" x2="20" y2="8"/>',
    },
    "/cihaz/hood": {
      tone: "clinical",
      hue: "gold",
      svg: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="3.5" height="6" rx="1.5"/><rect x="17.5" y="13" width="3.5" height="6" rx="1.5"/><line x1="8" y1="16" x2="16" y2="16"/><line x1="10" y1="19" x2="14" y2="19"/>',
    },
    "/cihaz/rgdt": {
      tone: "clinical",
      hue: "violet",
      svg: '<line x1="3" y1="16" x2="7" y2="16"/><rect x="7" y="7" width="3" height="9"/><line x1="10" y1="16" x2="14" y2="16"/><rect x="14" y="7" width="3" height="9"/><line x1="17" y1="16" x2="21" y2="16"/><path d="M8.5 4h7"/>',
    },
    "/cihaz/snr": {
      tone: "clinical",
      hue: "mint",
      svg: '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/><line x1="3" y1="19" x2="21" y2="19"/><polyline points="4 19 6 17 8 19 11 16 14 19 17 17 20 19"/>',
    },
    "/cihaz/tinnitus": {
      tone: "clinical",
      hue: "amber",
      svg: '<path d="M12 12m-2 0a2 2 0 1 0 4 0a4 4 0 1 0-8 0a6 6 0 1 0 12 0a8 8 0 0 0-16 0"/>',
    },
    "/cihaz/timpanometri": {
      tone: "clinical",
      hue: "sky",
      svg: '<line x1="3" y1="19" x2="21" y2="19"/><path d="M4 18c4 0 6-1 8-12 2 11 4 12 8 12"/><line x1="12" y1="4" x2="12" y2="19"/>',
    },
    "/cihaz/oae": {
      tone: "clinical",
      hue: "rose",
      svg: '<path d="M6 8a7 7 0 0 1 0 8"/><path d="M9.5 10a4 4 0 0 1 0 4"/><circle cx="14" cy="12" r="2"/><path d="M18 8c1.8 1.2 1.8 6.8 0 8"/>',
    },
    "/cihaz/abr": {
      tone: "clinical",
      hue: "silver",
      svg: '<polyline points="2 15 5 15 7 9 9 16 11 10 13 15 15 6 17 17 20 14 22 14"/><circle cx="15" cy="5" r="1"/>',
    },
    "/cihaz/vestibuler": {
      tone: "clinical",
      hue: "cyan",
      svg: '<circle cx="12" cy="12" r="3.5"/><path d="M3 12c2.5-4.5 6-6.5 9-6.5s6.5 2 9 6.5c-2.5 4.5-6 6.5-9 6.5s-6.5-2-9-6.5z"/><path d="M8 3l-2 2 2 2"/><path d="M16 3l2 2-2 2"/>',
    },
    "/cihaz/sisi": {
      tone: "clinical",
      hue: "copper",
      svg: '<polyline points="3 17 8 17 8 14 10 14 10 17 14 17 14 11 16 11 16 17 21 17"/><polyline points="14 7 17 4 20 7"/>',
    },
    "/cihaz/hit": {
      tone: "clinical",
      hue: "cobalt",
      svg: '<path d="M7 9a5 5 0 0 1 10 0c0 4-3 5-3 8h-4c0-3-3-4-3-8z"/><rect x="14" y="13" width="6" height="4" rx="1"/><line x1="10" y1="20" x2="14" y2="20"/>',
    },
    "/cihaz/assr": {
      tone: "clinical",
      hue: "teal",
      svg: '<path d="M3 16l3-8 3 10 3-12 3 11 3-7 3 6"/><circle cx="12" cy="5" r="1.2"/>',
    },
    "/cihaz/rem-fit": {
      tone: "clinical",
      hue: "copper",
      svg: '<path d="M4 17c3-7 7-11 11-11 3 0 5 2 5 5"/><path d="M4 13h16"/><circle cx="15" cy="9" r="1.5"/>',
    },
    "/cihaz/vemp": {
      tone: "clinical",
      hue: "teal",
      svg: '<path d="M2 14h4l3-7 4 11 3-6 2 4h4"/><circle cx="12" cy="5" r="1.5"/>',
    },
    "/cihaz/capd": {
      tone: "clinical",
      hue: "cobalt",
      svg: '<circle cx="8" cy="12" r="4"/><circle cx="16" cy="12" r="4"/><path d="M12 5v14"/>',
    },
    "/cihaz/ten": {
      tone: "clinical",
      hue: "copper",
      svg: '<path d="M4 17h16"/><path d="M6 17v-5h3v5m3 0V9h3v8m3 0v-7h2v7"/>',
    },

    // --- 4 VAKA & ODA ---
    "/vakalar/liste": {
      tone: "cases",
      hue: "cobalt",
      svg: '<rect x="5" y="3" width="14" height="18" rx="2"/><line x1="9" y1="8" x2="16" y2="8"/><line x1="9" y1="12" x2="16" y2="12"/><line x1="9" y1="16" x2="14" y2="16"/><circle cx="7" cy="8" r="0.7"/><circle cx="7" cy="12" r="0.7"/><circle cx="7" cy="16" r="0.7"/>',
    },
    "/vakalar/kayit": {
      tone: "cases",
      hue: "cyan",
      svg: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/><line x1="17" y1="9" x2="19" y2="9"/>',
    },
    "/vakalar/ses-arsivi": {
      tone: "cases",
      hue: "emerald",
      svg: '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8" y1="21" x2="16" y2="21"/>',
    },
    "/oda": {
      tone: "cases",
      hue: "amber",
      svg: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="3" height="3"/><rect x="18" y="18" width="3" height="3"/><line x1="14" y1="20" x2="16" y2="20"/>',
    },

    // --- 8 OYUN STUDYOSU ---
    "game=explore": {
      tone: "studio",
      hue: "cyan",
      svg: '<circle cx="12" cy="12" r="9"/><polygon points="10 14 15 9 13 15 9 10 10 14"/><circle cx="12" cy="12" r="1.5"/>',
    },
    "game=match": {
      tone: "studio",
      hue: "copper",
      svg: '<rect x="3" y="4" width="8" height="8" rx="1.5"/><rect x="13" y="12" width="8" height="8" rx="1.5"/><path d="M14 5h4v4"/><path d="M10 19H6v-4"/>',
    },
    "game=same_diff": {
      tone: "studio",
      hue: "cobalt",
      svg: '<circle cx="7" cy="12" r="4"/><circle cx="17" cy="12" r="4"/><line x1="10" y1="7" x2="14" y2="17"/>',
    },
    "game=sequence": {
      tone: "studio",
      hue: "crimson",
      svg: '<rect x="3" y="14" width="4" height="6" rx="1"/><rect x="10" y="9" width="4" height="11" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/>',
    },
    "game=snr_focus": {
      tone: "studio",
      hue: "emerald",
      svg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/>',
    },
    "game=rhythm_count": {
      tone: "studio",
      hue: "gold",
      svg: '<ellipse cx="12" cy="9" rx="8" ry="3.5"/><path d="M4 9v6c0 2 3.6 3.5 8 3.5s8-1.5 8-3.5V9"/><line x1="8" y1="5" x2="11" y2="8"/><line x1="16" y1="5" x2="13" y2="8"/>',
    },
    "/studyo/medya": {
      tone: "studio",
      hue: "violet",
      svg: '<rect x="3" y="5" width="18" height="14" rx="2"/><polygon points="10 9 16 12 10 15 10 9"/><line x1="7" y1="19" x2="17" y2="19"/>',
    },
    "/studyo/dsp": {
      tone: "studio",
      hue: "mint",
      svg: '<line x1="4" y1="20" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="4"/><line x1="12" y1="20" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="4"/><line x1="20" y1="20" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="4"/><circle cx="4" cy="12" r="2"/><circle cx="12" cy="10" r="2"/><circle cx="20" cy="14" r="2"/>',
    },

    // --- 10 AKADEMI & AR-GE ---
    "/akademi/gruplar": {
      tone: "academy",
      hue: "cyan",
      svg: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.2"/><path d="M16 19h5a4 4 0 0 0-4-4"/>',
    },
    "/akademi/eslestirme": {
      tone: "academy",
      hue: "copper",
      svg: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="7" r="2.5"/><circle cx="12" cy="18" r="2.5"/><line x1="8.2" y1="8.5" x2="10.8" y2="15.8"/><line x1="15.8" y1="8.5" x2="13.2" y2="15.8"/><line x1="8.5" y1="7" x2="15.5" y2="7"/>',
    },
    "/akademi/qr-tara": {
      tone: "academy",
      hue: "cobalt",
      svg: '<path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3"/><rect x="7" y="7" width="4" height="4"/><rect x="13" y="7" width="4" height="4"/><rect x="7" y="13" width="4" height="4"/><line x1="13" y1="15" x2="17" y2="15"/>',
    },
    "/akademi/arsiv": {
      tone: "academy",
      hue: "crimson",
      svg: '<path d="M4 4h16v4H4z"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><line x1="10" y1="13" x2="14" y2="13"/>',
    },
    "/akademi/kimlik": {
      tone: "academy",
      hue: "emerald",
      svg: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 5 0"/><line x1="14" y1="10" x2="18" y2="10"/><line x1="14" y1="14" x2="18" y2="14"/>',
    },
    "/akademi/osce": {
      tone: "academy",
      hue: "gold",
      svg: '<circle cx="12" cy="13" r="7.5"/><polyline points="12 9 12 13 15 15"/><line x1="9" y1="3" x2="15" y2="3"/><line x1="12" y1="3" x2="12" y2="5.5"/>',
    },
    "/arge/rem": {
      tone: "academy",
      hue: "violet",
      svg: '<path d="M6 8a6 6 0 0 1 12 0c0 3-2 4-2 6 0 2-1.5 3-3 3"/><polyline points="3 19 8 15 12 17 16 12 21 12"/>',
    },
    "/analiz/bep": {
      tone: "academy",
      hue: "mint",
      svg: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><line x1="15" y1="4" x2="15" y2="20"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><line x1="3" y1="14.5" x2="21" y2="14.5"/>',
    },
    "/sunum/ody372": {
      tone: "academy",
      hue: "amber",
      svg: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><line x1="12" y1="16" x2="12" y2="20"/><line x1="8" y1="20" x2="16" y2="20"/><polyline points="7 12 10 9 13 11 17 7"/>',
    },
    "/sunum/pasif-akustik": {
      tone: "academy",
      hue: "sky",
      svg: '<path d="M3 10h6l8-5v14l-8-5H3z"/><circle cx="19" cy="12" r="2.5"/>',
    },

    // --- 4 KALIBRASYON ---
    "/kalibrasyon/ortam": {
      tone: "calibration",
      hue: "cyan",
      svg: '<path d="M5 17a7.5 7.5 0 1 1 14 0"/><line x1="12" y1="17" x2="16" y2="11"/><circle cx="12" cy="17" r="1.5"/><line x1="4" y1="20" x2="20" y2="20"/>',
    },
    "/kalibrasyon/kulaklik": {
      tone: "calibration",
      hue: "copper",
      svg: '<path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="3.5" height="6" rx="1.5"/><rect x="17.5" y="13" width="3.5" height="6" rx="1.5"/><circle cx="12" cy="17" r="2"/>',
    },
    "/kalibrasyon/sihirbaz": {
      tone: "calibration",
      hue: "gold",
      svg: '<line x1="4" y1="20" x2="15" y2="9"/><polygon points="15 4 16.5 7.5 20 9 16.5 10.5 15 14 13.5 10.5 10 9 13.5 7.5 15 4"/>',
    },
    "/frekanslar": {
      tone: "calibration",
      hue: "emerald",
      svg: '<line x1="3" y1="20" x2="21" y2="20"/><line x1="3" y1="4" x2="3" y2="20"/><polyline points="5 15 9 11 13 13 17 7 20 9"/><circle cx="9" cy="11" r="1"/><circle cx="17" cy="7" r="1"/>',
    },
    "/gelisim": {
      tone: "calibration",
      hue: "mint",
      svg: '<polyline points="4 17 9 12 13 15 20 7"/><polyline points="15 7 20 7 20 12"/><line x1="4" y1="20" x2="20" y2="20"/>',
    },

    // --- 4 GELISIM ---
    "/gelisim/grafikler": {
      tone: "calibration",
      hue: "cyan",
      svg: '<line x1="4" y1="19" x2="20" y2="19"/><polyline points="4 15 8 10 12 13 16 7 20 9"/><circle cx="8" cy="10" r="1.2"/><circle cx="16" cy="7" r="1.2"/>',
    },
    "/gelisim/olcekler": {
      tone: "calibration",
      hue: "emerald",
      svg: '<rect x="5" y="3" width="14" height="18" rx="2"/><polyline points="8 9 9.5 10.5 12 8"/><line x1="14" y1="9" x2="17" y2="9"/><polyline points="8 14 9.5 15.5 12 13"/><line x1="14" y1="14" x2="17" y2="14"/>',
    },
    "/gelisim/karsilastirma": {
      tone: "calibration",
      hue: "violet",
      svg: '<line x1="4" y1="20" x2="20" y2="20"/><path d="M5 16c3-2 6-5 14-10"/><path d="M5 12c3 0 7-1 14-3" stroke-dasharray="2 2"/>',
    },
    "/gelisim/dokum": {
      tone: "calibration",
      hue: "amber",
      svg: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/><polyline points="15 15 17 17 19 15"/>',
    },

    // --- 7 AYARLAR ---
    "/ayarlar": {
      tone: "system",
      hue: "cyan",
      svg: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    },
    "/ayarlar/gorsel": {
      tone: "system",
      hue: "copper",
      svg: '<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="9" r="1.2"/><circle cx="14.5" cy="9" r="1.2"/><circle cx="8.5" cy="13.5" r="1.2"/><circle cx="15" cy="14" r="1.5"/>',
    },
    "/ayarlar/isitsel": {
      tone: "system",
      hue: "cobalt",
      svg: '<polygon points="4 9 8 9 13 5 13 19 8 15 4 15 4 9"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    },
    "/ayarlar/uslup": {
      tone: "system",
      hue: "crimson",
      svg: '<path d="M4 5h16v11H9l-5 4V5z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="12.5" x2="13" y2="12.5"/>',
    },
    "/ayarlar/donanim": {
      tone: "system",
      hue: "emerald",
      svg: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><line x1="9" y1="3" x2="9" y2="6"/><line x1="15" y1="3" x2="15" y2="6"/><line x1="9" y1="18" x2="9" y2="21"/><line x1="15" y1="18" x2="15" y2="21"/>',
    },
    "/ayarlar/profil": {
      tone: "system",
      hue: "gold",
      svg: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/><rect x="3" y="3" width="18" height="18" rx="3"/>',
    },
    "/ayarlar/kvkk": {
      tone: "system",
      hue: "violet",
      svg: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><rect x="9.5" y="11" width="5" height="4" rx="1"/><path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11"/>',
    },

    // --- KASA, SISTEM & ADMIN ---
    "/kasa": {
      tone: "system",
      hue: "mint",
      svg: '<rect x="3" y="5" width="18" height="14" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><rect x="14" y="13" width="5" height="3" rx="1"/>',
    },
    "/kasa/taksitler": {
      tone: "system",
      hue: "amber",
      svg: '<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="3" x2="8" y2="6"/><line x1="16" y1="3" x2="16" y2="6"/><polyline points="9 15 11 17 15 13"/>',
    },
    "/kasa/hareketler": {
      tone: "system",
      hue: "sky",
      svg: '<polyline points="7 8 4 11 7 14"/><line x1="4" y1="11" x2="16" y2="11"/><polyline points="17 16 20 13 17 10"/><line x1="8" y1="13" x2="20" y2="13"/>',
    },
    "/kasa/kayit": {
      tone: "system",
      hue: "rose",
      svg: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>',
    },
    "/lisans": {
      tone: "system",
      hue: "silver",
      svg: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8"/><line x1="17" y1="5" x2="20" y2="8"/><line x1="15" y1="7" x2="17" y2="9"/>',
    },
    "/tanitim": {
      tone: "system",
      hue: "sky",
      svg: '<rect x="3" y="4" width="18" height="14" rx="2"/><circle cx="12" cy="11" r="3"/><line x1="7" y1="21" x2="17" y2="21"/>',
    },
    "/yorumlar": {
      tone: "system",
      hue: "rose",
      svg: '<polygon points="12 3 14.8 8.8 21 9.6 16.5 14 17.6 20 12 17 6.4 20 7.5 14 3 9.6 9.2 8.8 12 3"/>',
    },
    "/yasal": {
      tone: "system",
      hue: "silver",
      svg: '<line x1="12" y1="4" x2="12" y2="20"/><line x1="6" y1="20" x2="18" y2="20"/><line x1="5" y1="8" x2="19" y2="8"/><polygon points="5 8 3 14 7 14 5 8"/><polygon points="19 8 17 14 21 14 19 8"/>',
    },
    "/profil": {
      tone: "system",
      hue: "cobalt",
      svg: '<circle cx="12" cy="8" r="3.5"/><path d="M5 19a7 7 0 0 1 14 0"/><circle cx="12" cy="12" r="9.5"/>',
    },
    "/gozlem": {
      tone: "clinical",
      hue: "mint",
      svg: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/>',
    },
    "/admin": {
      tone: "academy",
      hue: "crimson",
      svg: '<path d="M12 3l8 3.5v5.5c0 4.5-3.2 8-8 9.5-4.8-1.5-8-5-8-9.5V6.5L12 3z"/><circle cx="12" cy="11" r="2.2"/><path d="M9 16a3 3 0 0 1 6 0"/>',
    },
    "/admin/uyeler": {
      tone: "system",
      hue: "cyan",
      svg: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><line x1="17" y1="10" x2="21" y2="10"/><line x1="17" y1="14" x2="21" y2="14"/>',
    },
    "/admin/uye-ekle": {
      tone: "system",
      hue: "emerald",
      svg: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><line x1="18" y1="8" x2="18" y2="14"/><line x1="15" y1="11" x2="21" y2="11"/>',
    },
    "/admin/lisanslar": {
      tone: "system",
      hue: "gold",
      svg: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="3" y="15" width="6" height="6" rx="1"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    },
    "/admin/kasa": {
      tone: "system",
      hue: "copper",
      svg: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="2.5"/><line x1="6" y1="9" x2="6" y2="15"/>',
    },
    "/admin/sistem": {
      tone: "system",
      hue: "silver",
      svg: '<rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/><circle cx="8" cy="7" r="0.8"/><circle cx="8" cy="17" r="0.8"/>',
    },
    "/admin/satis": {
      tone: "academy",
      hue: "amber",
      svg: '<rect x="3" y="4" width="18" height="16" rx="2"/><polyline points="7 14 10 10 14 13 18 8"/><line x1="3" y1="8" x2="21" y2="8"/>',
    },
    "/admin/kurumlar": {
      tone: "academy",
      hue: "violet",
      svg: '<rect x="4" y="7" width="16" height="13"/><polygon points="12 3 3 7 21 7 12 3"/><line x1="8" y1="11" x2="8" y2="17"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="16" y1="11" x2="16" y2="17"/>',
    },
  };

  const K2_TAB_TO_ROUTE = {
    ac40: "/cihaz/ac40",
    speech: "/cihaz/konusma",
    ling6: "/cihaz/ling6",
    vocoder: "/cihaz/vokoder",
    rt60: "/cihaz/rt60",
    hood: "/cihaz/hood",
    rgdt: "/cihaz/rgdt",
    snr: "/cihaz/snr",
    tinnitus: "/cihaz/tinnitus",
    tymp: "/cihaz/timpanometri",
    oae: "/cihaz/oae",
    abr: "/cihaz/abr",
    vestibular: "/cihaz/vestibuler",
    sisi: "/cihaz/sisi",
    hit: "/cihaz/hit",
  };

  function resolveMeta(rawHref) {
    const s = String(rawHref || "").trim();
    if (!s) return ICONS["/sistem"];
    if (s.includes("/studyo/oyun")) {
      const m = s.match(/game=([a-z0-9_]+)/i);
      const gk = m ? `game=${m[1]}` : "game=explore";
      if (ICONS[gk]) return ICONS[gk];
    }
    const clean = s.split("?")[0].replace(/\/+$/, "") || "/";
    if (ICONS[clean]) return ICONS[clean];
    const parts = clean.split("/").filter(Boolean);
    if (parts.length) {
      const root = "/" + parts[0];
      if (ICONS[root]) return ICONS[root];
    }
    return ICONS["/sistem"];
  }

  const HUE_CYCLE = [
    "cyan", "copper", "cobalt", "crimson", "emerald", "gold",
    "violet", "mint", "amber", "sky", "rose", "silver",
  ];

  const TONE_DEFAULT_HUE = {
    clinical: "cyan",
    studio: "copper",
    cases: "cobalt",
    academy: "crimson",
    calibration: "emerald",
    system: "gold",
  };

  function makeSvg(svgInner) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${svgInner}</svg>`;
  }

  function getCurrentPageRoute() {
    const path = (global.location.pathname || "/").replace(/\/+$/, "") || "/";
    const search = global.location.search || "";
    const activeK2 = document.querySelector("#view-k2.active .k2-panel.active");
    if (activeK2?.dataset?.k2Panel && K2_TAB_TO_ROUTE[activeK2.dataset.k2Panel]) {
      return K2_TAB_TO_ROUTE[activeK2.dataset.k2Panel];
    }
    const focusedDev = document.body?.dataset?.focusedDevice;
    if (document.body?.dataset?.focusedModule === "k2" && focusedDev && K2_TAB_TO_ROUTE[focusedDev]) {
      return K2_TAB_TO_ROUTE[focusedDev];
    }
    return path + search;
  }

  function applyCardEngravings() {
    document.querySelectorAll(".v3-home-grid .dev-btn, .hub-rack .dev-btn").forEach((card, idx) => {
      const meta = resolveMeta(card.getAttribute("href") || "");
      const hue = meta.hue || HUE_CYCLE[idx % HUE_CYCLE.length];
      card.setAttribute("data-engrave-tone", meta.tone || "system");
      card.setAttribute("data-engrave-hue", hue);
      if (card.querySelector(".sud-engrave-plate")) return;
      const plate = document.createElement("span");
      plate.className = "sud-engrave-plate";
      plate.setAttribute("aria-hidden", "true");
      plate.innerHTML = makeSvg(meta.svg);
      card.appendChild(plate);
    });

    const hero = document.querySelector(".hub-hero");
    const copy = document.querySelector(".hub-hero-copy");
    if (hero && copy && !hero.querySelector(".hub-hero-badge")) {
      const meta = resolveMeta(global.location.pathname || "/");
      const heroHue = meta.hue || TONE_DEFAULT_HUE[meta.tone] || "cyan";
      hero.setAttribute("data-engrave-tone", meta.tone || "system");
      hero.setAttribute("data-engrave-hue", heroHue);
      const wrap = document.createElement("div");
      wrap.className = "hub-hero-headwrap";
      const badge = document.createElement("span");
      badge.className = "sud-engrave-plate hub-hero-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = makeSvg(meta.svg);
      copy.parentNode.insertBefore(wrap, copy);
      wrap.appendChild(badge);
      wrap.appendChild(copy);
    }
  }

  function mountPageSymbol() {
    const path = (global.location.pathname || "/").replace(/\/+$/, "") || "/";
    const devNav = document.getElementById("sudV3DevNav");
    if (path === "/" || path === "/vitrin") {
      document.getElementById("sudV3PageSym")?.remove();
      if (devNav) devNav.style.display = "none";
      return;
    }
    if (devNav) devNav.style.display = "";

    const route = getCurrentPageRoute();
    const meta = resolveMeta(route);
    const hue = meta.hue || TONE_DEFAULT_HUE[meta.tone] || "cyan";
    const svgHtml = makeSvg(meta.svg);

    // 1) Ust Medikal LCD cubuguna (#sudInstrumentLcd) sayfa sembolu ekle/guncelle
    const symSlot = document.getElementById("sudV3PageSymSlot");
    const leftBar = document.querySelector("#sudInstrumentLcd .sud-v3-left");
    const titleEl = document.getElementById("sudLcdV3Title");
    if (symSlot || (leftBar && titleEl)) {
      let sym = document.getElementById("sudV3PageSym");
      if (!sym) {
        sym = document.createElement("span");
        sym.id = "sudV3PageSym";
        sym.className = "sud-v3-page-sym";
        sym.setAttribute("aria-hidden", "true");
        if (symSlot) symSlot.appendChild(sym);
        else leftBar.insertBefore(sym, titleEl);
      } else if (symSlot && sym.parentElement !== symSlot) {
        symSlot.appendChild(sym);
      }
      if (sym.getAttribute("data-engrave-hue") !== hue) {
        sym.setAttribute("data-engrave-hue", hue);
      }
      if (sym.dataset.routeKey !== route) {
        sym.dataset.routeKey = route;
        sym.innerHTML = svgHtml;
      }
    }

    // 2) Aktif cihaz sayfasinin baslik paneline (.card > h3) kart sembolunu yerlestir
    const activePanel = document.querySelector("#view-k2.active .k2-panel.active");
    if (activePanel) {
      const h3 = activePanel.querySelector(".card > h3");
      if (h3) {
        let pSym = h3.querySelector(".sud-panel-sym");
        if (!pSym) {
          pSym = document.createElement("span");
          pSym.className = "sud-panel-sym";
          pSym.setAttribute("aria-hidden", "true");
          h3.insertBefore(pSym, h3.firstChild);
        }
        if (pSym.getAttribute("data-engrave-hue") !== hue) {
          pSym.setAttribute("data-engrave-hue", hue);
        }
        if (pSym.dataset.routeKey !== route) {
          pSym.dataset.routeKey = route;
          pSym.innerHTML = svgHtml;
        }
      }
    }
  }

  function initAll() {
    applyCardEngravings();
    mountPageSymbol();
  }

  let syncScheduled = false;
  function scheduleSync() {
    if (syncScheduled) return;
    syncScheduled = true;
    global.setTimeout(() => {
      syncScheduled = false;
      mountPageSymbol();
    }, 30);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }

  global.addEventListener("sudeloji:view-changed", scheduleSync);
  global.addEventListener("sudeloji:k2-tab", scheduleSync);

  [80, 260, 700, 1400].forEach((ms) => global.setTimeout(mountPageSymbol, ms));

  global.SudCardEngrave = {
    apply: applyCardEngravings,
    mountPageSymbol,
    resolveMeta,
  };
})(window);
