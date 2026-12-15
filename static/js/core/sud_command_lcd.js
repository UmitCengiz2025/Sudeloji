(function (global) {
  "use strict";

  if (global.__sudCommandLcdV58) return;
  global.__sudCommandLcdV58 = true;

  const THEME_KEY = "sudeloji_theme";
  const PROFILE_BADGE_KEY = "sudeloji_show_profile_badge";
  const THEMES = [
    { id: "pastel",    label: "Pastel" },
    { id: "light",     label: "Aydınlık" },
    { id: "dark",      label: "Karanlık" },
    { id: "pediatric", label: "Pediatrik" },
    { id: "academy",   label: "Akademi" },
    { id: "panel",     label: "Panel" },
    { id: "metallic",  label: "Metalik" },
  ];

  const UI_ROLES = [
    { id: "klasik",    label: "Mod: Klasik" },
    { id: "klinisyen", label: "Rol: Klinisyen" },
    { id: "pediatri",  label: "Rol: Pediatri" },
    { id: "muhendis",  label: "Rol: Mühendis 3D" },
    { id: "ogrenci",   label: "Rol: Öğrenci" },
  ];

  function getStoredUiRole() {
    try {
      const r = localStorage.getItem("sudeloji_ui_role_mode");
      if (UI_ROLES.some((x) => x.id === r)) return r;
    } catch {}
    return "klinisyen";
  }

  function isProfileBadgeShown() {
    try {
      const v = localStorage.getItem(PROFILE_BADGE_KEY);
      if (v === "1" || v === "true") return true;
      if (v === "0" || v === "false") return false;
    } catch {}
    return document.body?.dataset?.showProfileBadge === "1";
  }

  function syncThemeSegUI(activeTheme) {
    const t = activeTheme || document.documentElement.getAttribute("data-theme") || "panel";
    document.querySelectorAll(".sud-v3-theme-btn[data-lcd-th]").forEach((b) => {
      const k = b.dataset.lcdTh;
      const on = k === t || (k === "dark" && (t === "dark" || t === "panel")) || (k === "light" && (t === "light" || t === "academy" || t === "pastel" || t === "metallic"));
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  const BOOK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v17H4.5A2.5 2.5 0 0 0 2 22z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v17h7.5A2.5 2.5 0 0 1 22 22z"/></svg>';
  const FIHRIST_CLOSE_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const NEXTR_FIHRIST_CANLI = [
    { name: "NexTR Ana Portal", url: "https://nextr.tr", desc: "NexTR dijital çözüm merkezi, kurumsal vitrin ve dış erişim kapısı." },
    { name: "Kasa Defteri (PWA)", url: "https://kasa.nextr.tr", desc: "Çoklu döviz (TRY/USD/EUR) destekli, cihaz HES ve Google Drive kilitli mobil kasa." },
    { name: "Sudeloji · Odyoloji Platformu", url: "https://odyoloji.nextr.tr", desc: "Medikal odyoloji simülasyon, 27 klinik cihaz konsolu ve akademik eğitim." },
    { name: "Sudeloji · Klinik Cihazlar (K2)", url: "https://odyoloji.nextr.tr/cihaz/", desc: "AC40 odyometri, ABR, OAE, timpanometri, REM-FIT ve vestibüler modüller." },
    { name: "Sudeloji · Akademi & OSCE (K5)", url: "https://odyoloji.nextr.tr/akademi/", desc: "Öğrenci arşivi, QR eşleştirme ve akademik değerlendirme merkezi." },
    { name: "Sudeloji · Yedek Alan Adı", url: "https://sudeloji.nextr.tr", desc: "Sudeloji alternatif kurumsal web erişim noktası." }
  ];
  const NEXTR_FIHRIST_YEREL = [
    { name: "NexTR Yerel Komuta Merkezi", url: "http://127.0.0.1:5000", desc: "Ana Flask sunucusu, portföy, kasa ve ticaret/analitik motorları." },
    { name: "Sudeloji Yerel Sunucu", url: "http://127.0.0.1:5055", desc: "Sudeloji yerel Flask geliştirme ve klinik test sunucusu." },
    { name: "Maestro AI Köprüsü", url: "http://127.0.0.1:5077", desc: "Yerel ajansal CLI ve kod denetim köprüsü." }
  ];
  function _fihristEsc(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function _renderFihristRows(items) {
    return items.map((it) => {
      let aktif = false;
      try {
        const u = new URL(it.url);
        aktif = u.origin === global.location.origin && (u.pathname === "/" || global.location.pathname.startsWith(u.pathname));
      } catch {}
      const kisa = it.url.replace(/^https?:\/\//, "");
      return `<a class="sud-fihrist-row" href="${_fihristEsc(it.url)}" target="_blank" rel="noopener noreferrer">` +
        `<div><div class="sud-fihrist-name">${_fihristEsc(it.name)}${aktif ? ' <span class="sud-fihrist-tag">Aktif</span>' : ""}</div>` +
        `<div class="sud-fihrist-desc">${_fihristEsc(it.desc)}</div></div>` +
        `<span class="sud-fihrist-link">${_fihristEsc(kisa)}</span></a>`;
    }).join("");
  }
  function _syncFihristBtns(openState) {
    document.querySelectorAll("[data-sud-reading-toggle]").forEach((b) => {
      b.classList.toggle("active", openState);
      b.setAttribute("aria-expanded", openState ? "true" : "false");
    });
  }
  function closeNextrFihristModal() {
    const bd = document.getElementById("sudNextrFihristBackdrop");
    if (bd) bd.classList.remove("is-open");
    _syncFihristBtns(false);
  }
  function openNextrFihristModal() {
    let bd = document.getElementById("sudNextrFihristBackdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "sudNextrFihristBackdrop";
      bd.className = "sud-fihrist-backdrop";
      bd.setAttribute("role", "dialog");
      bd.setAttribute("aria-modal", "true");
      bd.setAttribute("aria-label", "NexTR Proje Fihristi");
      bd.innerHTML =
        `<div class="sud-fihrist-modal"><div class="sud-fihrist-head">` +
        `<div><h3 class="sud-fihrist-title">NexTR Proje Fihristi</h3>` +
        `<p class="sud-fihrist-sub">Aktif GitHub Pages, web portalları ve yerel komuta servisleri</p></div>` +
        `<button type="button" class="sud-fihrist-close" id="sudNextrFihristClose" aria-label="Kapat">${FIHRIST_CLOSE_SVG}</button></div>` +
        `<div class="sud-fihrist-grp">Yayınlanmış Web &amp; GitHub Pages Projeleri</div><div>${_renderFihristRows(NEXTR_FIHRIST_CANLI)}</div>` +
        `<div class="sud-fihrist-grp">Yerel Geliştirme / Komuta Servisleri</div><div>${_renderFihristRows(NEXTR_FIHRIST_YEREL)}</div></div>`;
      bd.addEventListener("click", (ev) => { if (ev.target === bd) closeNextrFihristModal(); });
      document.body.appendChild(bd);
      document.getElementById("sudNextrFihristClose")?.addEventListener("click", closeNextrFihristModal);
      document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && bd.classList.contains("is-open")) closeNextrFihristModal(); });
    }
    bd.classList.add("is-open");
    _syncFihristBtns(true);
  }
  function toggleNextrFihristModal() {
    const bd = document.getElementById("sudNextrFihristBackdrop");
    if (bd && bd.classList.contains("is-open")) closeNextrFihristModal(); else openNextrFihristModal();
  }
  global.SudNextrFihrist = { open: openNextrFihristModal, close: closeNextrFihristModal, toggle: toggleNextrFihristModal };

  const MAIN_MODULES = [
    { id: "home",    href: "/",              view: null,      label: "Ana Sayfa",         svg: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>' },
    { id: "setup",   href: "/oda",           view: "setup",   label: "Oda & Kurulum",     svg: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 20h8"/></svg>' },
    { id: "control", href: "/studyo",        view: "control", label: "K1 Rehabilitasyon", svg: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg>' },
    { id: "media",   href: "/studyo/medya",  view: "media",   label: "Aile Sesi",         svg: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/></svg>' },
    { id: "k2",      href: "/cihaz",         view: "k2",      label: "K2 Cihazlar",       svg: '<svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M7 15l4-5 4 3 4-6"/></svg>' },
    { id: "k3",      href: "/gozlem",        view: "k3",      label: "K3 Gözlem",         svg: '<svg viewBox="0 0 24 24"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/></svg>' },
    { id: "k4",      href: "/arge/rem",      view: "k4",      label: "K4 Mercek",         svg: '<svg viewBox="0 0 24 24"><path d="M12 4L4 19h16L12 4z"/></svg>' },
    { id: "report",  href: "/analiz/bep",    view: "report",  label: "K5 Akademik",       svg: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="1.5"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="16" y2="13"/></svg>' },
    { id: "k6",      href: "/kasa",          view: "k6",      label: "K6 Kasa",           svg: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' },
    { id: "admin",   href: "/admin",         view: "admin",   label: "Admin",             svg: '<svg viewBox="0 0 24 24"><path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/><path d="M9.5 12.2l1.8 1.8 3.5-3.8"/></svg>' },
  ];

  const SYS_PAGES = [
    { href: "/ayarlar",     label: "Ayarlar",        svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>' },
    { href: "/vakalar",     label: "Vakalar",        svg: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' },
    { href: "/kalibrasyon", label: "Kalibrasyon",    svg: '<svg viewBox="0 0 24 24"><line x1="4" y1="20" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="4"/><line x1="12" y1="20" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="4"/><line x1="20" y1="20" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="4"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/></svg>' },
    { href: "/frekanslar",  label: "Frekanslar",     svg: '<svg viewBox="0 0 24 24"><path d="M2 12h3l2.5-6.5L11 18.5l3-11 2.5 7.5 2-3H22"/></svg>' },
    { href: "/gelisim",     label: "Gelişim",        svg: '<svg viewBox="0 0 24 24"><line x1="4" y1="20" x2="20" y2="20"/><rect x="5.5" y="13" width="3" height="7" rx="0.8"/><rect x="10.5" y="9" width="3" height="11" rx="0.8"/><rect x="15.5" y="5" width="3" height="15" rx="0.8"/></svg>' },
    { href: "/profil",      label: "Profil",         svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>' },
    { href: "/akademi",     label: "Akademi & QR",   svg: '<svg viewBox="0 0 24 24"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>' },
    { href: "/tanitim",     label: "Tanıtım",        svg: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><circle cx="12" cy="16" r="0.8"/></svg>' },
    { href: "/lisans",      label: "Lisans & Fiyat", svg: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' },
    { href: "/yorumlar",    label: "Yorumlar ★",     svg: '<svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' },
    { href: "/yasal",       label: "Yasal & KVKK",   svg: '<svg viewBox="0 0 24 24"><path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/></svg>' },
  ];

  const PAGE_CYCLE = ["/", "/cihaz", "/studyo", "/tanitim", "/ayarlar", "/kalibrasyon", "/frekanslar", "/gelisim", "/profil", "/akademi", "/lisans", "/yorumlar", "/yasal"];
  const DEVICE_CYCLE = [
    "/cihaz/ac40", "/cihaz/konusma", "/cihaz/ling6", "/cihaz/vokoder", "/cihaz/rt60",
    "/cihaz/hood", "/cihaz/rgdt", "/cihaz/snr", "/cihaz/tinnitus", "/cihaz/timpanometri",
    "/cihaz/oae", "/cihaz/abr", "/cihaz/vestibuler", "/cihaz/sisi", "/cihaz/hit",
    "/cihaz/assr", "/cihaz/rem-fit", "/cihaz/vemp", "/cihaz/capd", "/cihaz/ten",
    "/cihaz/vng", "/cihaz/otoskop", "/cihaz/coupler-box", "/cihaz/yenidogan-tarama",
    "/cihaz/koklear-implant", "/cihaz/vhit", "/cihaz/wbt",
  ];
  const VIEW_CYCLE = ["setup", "control", "media", "k2", "k3", "k4", "report", "k6"];

  const HAMBURGER_SVG = '<svg viewBox="0 0 24 24" stroke-width="1.35"><line x1="4" y1="6.5" x2="20" y2="6.5"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17.5" x2="20" y2="17.5"/></svg>';
  const CLOSE_SVG = '<svg viewBox="0 0 24 24" stroke-width="1.35"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';
  const PREV_CHEVRON_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 6 9 12 15 18"/></svg>';
  const NEXT_CHEVRON_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>';
  const GLOBE_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="3.8" ry="9"/><line x1="3.5" y1="9.5" x2="20.5" y2="9.5"/><line x1="3.5" y1="14.5" x2="20.5" y2="14.5"/></svg>';
  const SPEAKER_ON_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5.5 6.5 9 3 9 3 15 6.5 15 11 18.5 11 5.5"/><path d="M15 9a4.5 4.5 0 0 1 0 6"/><path d="M18 6.5a8 8 0 0 1 0 11"/></svg>';
  const SPEAKER_OFF_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5.5 6.5 9 3 9 3 15 6.5 15 11 18.5 11 5.5"/><line x1="16" y1="9" x2="21" y2="15"/><line x1="21" y1="9" x2="16" y2="15"/></svg>';
  const AUTH_SVG = '<svg viewBox="0 0 24 24" stroke-width="1.35"><path d="M9 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4"/><polyline points="15 16.5 20 12 15 7.5"/><line x1="20" y1="12" x2="9" y2="12"/></svg>';
  const HELP_SVG = '<svg viewBox="0 0 24 24" stroke-width="1.35"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.1-2.4 3.4"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/></svg>';
  const PHYS_CAM_SVG = '<svg viewBox="0 0 24 24" stroke-width="1.35"><path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/><circle cx="12" cy="13.5" r="3.5"/></svg>';
  const CUBE_3D_LCD_SVG = '<svg viewBox="0 0 24 24" stroke-width="1.35"><path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z"/><path d="M12 21.5V12"/><path d="M20 7l-8 5-8-5"/></svg>';
  const AI_NODE_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="4.5" width="15" height="15" rx="3"/><circle cx="12" cy="12" r="2.5"/><line x1="12" y1="2" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22"/><line x1="2" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22" y2="12"/></svg>';

  function openPhysicalDeviceRef() {
    if (global.SudPhysicalDeviceRef && typeof global.SudPhysicalDeviceRef.open === "function") {
      global.SudPhysicalDeviceRef.open();
      return;
    }
    if (document.getElementById("sudPhysRefScript")) return;
    const s = document.createElement("script");
    s.id = "sudPhysRefScript";
    s.src = "/static/js/core/sud_physical_device_ref.js?v=20261212v68";
    s.onload = () => {
      try { global.SudPhysicalDeviceRef?.open?.(); } catch {}
    };
    document.head.appendChild(s);
  }

  function open3dSimConsole() {
    const devKod = global.SudPhysicalDeviceRef?.resolveCurrentDeviceCode?.() || undefined;
    if (global.SudDeviceSim3D && typeof global.SudDeviceSim3D.toggle === "function") {
      global.SudDeviceSim3D.toggle(devKod);
      return;
    }
    if (document.getElementById("sud3dSimScript")) return;
    const s = document.createElement("script");
    s.id = "sud3dSimScript";
    s.src = "/static/js/core/device_sim_3d.js?v=20261248";
    s.onload = () => {
      try { global.SudDeviceSim3D?.open?.(devKod); } catch {}
    };
    document.head.appendChild(s);
  }

  const MAESTRO_HINTS = {
    "/":            "Ana Vitrin: 12 ana platform bölümüne (27 klinik cihaz dahil) tek tıkla geçebilir, üst kenardan aşağı kaydırarak Komut Panelini veya ortadan sağa/sola kaydırarak diğer sayfaları açabilirsiniz.",
    "/cihaz":       "Klinik Cihazlar: Her klinik simülatör kendi sade sayfasında açılır; çalışmak istediğiniz cihazı seçin.",
    "/profil":      "Akademik Profil: Portreye tıklayarak tam boyut inceleyebilir, Ayarlar sayfasından öğrenci/mezun ünvanını güncelleyebilirsiniz.",
    "/ayarlar":     "Site & Cihaz Ayarları: Tema, çocuk seslendirme (TTS), kamera/mikrofon izinleri ve KVKK yerel yedeği tüm modüllerle anlık eşitlenir.",
    "/vakalar":     "Vaka Merkezi: Kayıtlı tüm vakaları görüntüleyip aktif seçin; KVKK açık rızası ile yerel fotoğraf çekip ebeveyn/odyolog ses gelişim arşivi tutun.",
    "/kalibrasyon": "Kalibrasyon Merkezi: Coupler/SLM, AC40 biyolojik aktarım veya iki adımlı mikrofon kalibrasyonu ile tüm klinik çıkışları referanslayın.",
    "/frekanslar":  "11 Frekans Matrisi: 125–8000 Hz aralığında Sağ/Sol RETSPL ofsetlerini dengeleyip kaydederek AC40 ve K1 çıkışına yansıtın.",
    "/gelisim":     "Vaka Gelişim Takibi: K1 oyun doğruluk/tepki eğrisini ve LittlEARS, IT-MAIS, PEACH pediatrik ölçeklerini boylamsal olarak izleyin.",
    "/akademi":     "Akademi Modu: Öğrenci QR kodlarını okutarak yerel öğrenci arşivinize ekleyin, pratik skorlarını ve OSCE sınavlarını değerlendirin.",
    "/tanitim":     "Sudeloji Platform Tanıtımı: 27 klinik odyoloji cihaz simülatörü, K1 3B Hologram Stüdyo, Akademisyen OSCE Modu ve %100 Yerel KVKK mimarisini keşfedin.",
    "/lisans":      "Lisans & Fiyatlandırma: Değer bazlı klinik ve üniversite (yıllık 50 öğrenci) lisans paketleri; yalnızca HES sunucuda, tüm vaka verisi yerel cihazda tutulur.",
    "/yorumlar":    "Herkese Açık Yorumlar: Akademisyen, odyolog ve öğrenci görüşleri ünvan/kurum/şehir bilgisi ve HES + zaman damgalı açık rıza onayıyla kalıcı olarak yayınlanır.",
    "/yasal":       "Yasal & KVKK Merkezi: Medikal/tıbbi cihaz feragatnamesi, sıfır-sunucu yerel KVKK politikası, mesafeli satış ve fikri mülkiyet hakları.",
    "setup":        "Oda & Kurulum: KVKK anonim vaka kodu ile oturumu başlatın; tablet eşleştirmesi için QR kodu okutarak çift ekranlı çalışmaya geçin.",
    "control":      "K1 Pediatrik Rehabilitasyon: Yaş grubunu ve ses kategorisini seçin; çocuk dikkatini korumak için Çocuk Tam Ekran modunu kullanabilirsiniz.",
    "media":        "Aile Sesi & Medya: Anne-baba ses kayıtları pediatrik işitsel ayırt etme motivasyonunu artırır; kayıt sonrası Hedef Seç ile K1'e aktarın.",
    "k2:ac40":      "AC40 Saf Ses Odyometresi: 1000 Hz'den başlayarak 10 dB aşağı / 5 dB yukarı eşik arayın; hava-kemik farkı ≥15 dB ise maskelemeyi açın.",
    "k2:ling6":     "Ling 6 Doğrulama: /a/, /u/, /i/, /ş/, /s/, /m/ sesleriyle cihazın konuşma bandı erişimini seans başında hızlıca doğrulayın.",
    "k2:vocoder":   "CI Vokoder Simülatörü: Kanal sayısını 4–16 arasında değiştirerek koklear implant spektral çözünürlüğünü ailelere canlı dinletin.",
    "k2:rt60":      "RT60 Yankılanma Analizi: Sınıf ve terapi odası için ideal RT60 ≤ 0.4–0.6 sn aralığındadır; yüksek yankı konuşma anlaşılırlığını düşürür.",
    "k2:hood":      "Hood Maskeleme Platosu: Test edilmeyen kulakta 10 dB adımlarla plato bölgesini belirleyin; aşırı maskeleme sınırını gözleyin.",
    "k2:rgdt":      "RGDT Boşluk Algısı: 0–40 ms aralıklarıyla zamansal işitsel çözünürlük eşiğini ölçün; normal eşik genellikle ≤ 20 ms'dir.",
    "k2:speech":    "Konuşma Odyometrisi: 1. SRT eşiği → 2. WRS/SDS (SRT+35 dB, PB-25) → 3. MCL/UCL dinamik aralık sırasıyla manuel geçiş yapın.",
    "k2:snr":       "Gürültüde Konuşma (SNR-50) & Kayıp Simülasyonu: Aktif AC40 odyogramını senkronize ederek ailelere gerçekçi işitme kaybı deneyimi sunun.",
    "k2:tinnitus":  "Tinnitus Eşleştirme & Notch Terapisi: Çınlama frekansını eşleştirip çentik (notch) filtresi ile canlı ses maskeleme ve THI skoru kaydedin.",
    "k2:tymp":      "Klinik Timpanometri & Akustik Refleks: 226/1000 Hz prob tonu ile +200 → -400 daPa basınç taraması yapın, Jerger sınıflandırmasını ve İpsi/Kontra refleks eşiklerini inceleyin.",
    "k2:oae":       "OAE Otoakustik Emisyon: DPOAE ve TEOAE modlarında SNR ≥ 6 dB kriteriyle dış tüy hücresi (OHC) yanıtını ve ortam gürültüsü etkisini doğrulayın.",
    "k2:abr":       "ABR / BERA: 80→10 dB nHL şelale izi üzerinde Dalga I–III–V latanslarını ve I–V ≤ 4.4 ms santral iletim süresini analiz edin.",
    "k2:vestibular":"Vestibüler Lab (vHIT / VNG): Baş savurma VOR kazancını, covert/overt catch-up sakkadları ve VNG nistagmus SPV hızını inceleyin.",
    "k2:sisi":      "Ayırıcı Batarya (SISI · Tone Decay · ABLB): Koklear rekrütman ile retrokoklear sinir adaptasyonunu eşik üstü testlerle ayırt edin.",
    "k2:hit":       "HIT İşitme Cihazı Test Kutusu (IEC 60118-7): 2 cc coupler üzerinde OSPL90, FOG, EIN ve THD elektroakustik toleranslarını test edin.",
    "k2:assr":      "ASSR Çoklu-Frekans Eşik Analizi: 500–4000 Hz AM/FM faz-kilitli taşıyıcılarla nesnel tahmini odyogram (dB eHL) elde edin.",
    "k2:rem_fit":   "REM-FIT Gerçek Kulak Ölçümü: Prob mikrofonla REUG/REAR kaydedin ve 50/65/80 dB ISTS çıkışını NAL-NL2 hedefine ±5 dB içinde eşleyin.",
    "k2:vemp":      "cVEMP · oVEMP & ECochG: SCM EMG tonusunu 50–150 µV tutarak P13/N23 asimetrisi ile SP/AP endolenfatik hidrops oranını analiz edin.",
    "k2:capd":      "CAPD Merkezi İşlemleme: GIN boşluk algısı, Frekans Örüntü (FPT) ve Dikotik Rakam (DDT) testleriyle santral işitsel işlemlemeyi değerlendirin.",
    "k2:ten":       "TEN (HL) Ölü Bölge Testi: Moore kriterine göre TEN gürültü seviyesinden ≥10 dB sapan eşiklerde koklear ölü bölgeyi doğrulayın.",
    "k3":           "K3 Optik Gözlem & VRA: Kamera akışı yalnızca bellekte işlenir (0 kayıt / KVKK); baş yönelimi algılandığında görsel ödül tetiklenir.",
    "k4":           "K4 Pasif Akustik Mercek (REM): 41A/41B Helmholtz parametreleriyle NAL-NL2 veya DSL v5 ±5 dB hedef koridor uyumunu optimize edin.",
    "report":       "K5 Akademik Analiz & BEP: Oturum özetini, konfüzyon matrisini ve SPSS uyumlu CSV çıktısını tek tıkla oluşturun.",
    "k6":           "K6 Yerel Kasa & Tahsilat: Tüm finansal kayıtlar cihaz içi yerel SQLite veritabanında tutulur; bekleyen taksitleri tek tıkla işleyin.",
    "admin":        "Merkezi Admin Konsolu: Üye yetkileri, cihaz HES lisans QR üretimi ve Google Drive yedekleme işlemlerini buradan yönetin.",
  };

  let isKonsol = false;
  let deckOpen = false;
  let liveSplDb = null;
  let liveSplActive = false;
  let deviceHes = "—";
  let lastMaestroMsg = "";
  let toastTimer = 0;
  let syncTimer = 0;
  let activeAudio = null;
  let lastSpokenText = "";
  let speechPaused = false;
  let pendingAutoSpeakText = "";
  const SPEAK_PREF_KEY = "sudeloji_speak_pref_v1";
  const AI_PREF_KEY = "sudeloji_ai_open_pref_v1";
  const LOGOUT_PREF_KEY = "sudeloji_logged_out_v1";
  const prevSnap = {};

  function isSpeakerEnabled() {
    try { return localStorage.getItem(SPEAK_PREF_KEY) === "1"; } catch { return false; }
  }

  function isAiOpenPreferred() {
    try { return localStorage.getItem(AI_PREF_KEY) === "1"; } catch { return false; }
  }

  function syncTopTogglePills() {
    const sb = document.getElementById("sudLcdSpeakBtn");
    const ab = document.getElementById("sudLcdAiOpenBtn");
    const spOn = isSpeakerEnabled();
    const aiOn = isAiOpenPreferred();
    if (sb) {
      sb.classList.toggle("is-selected", spOn);
      sb.setAttribute("aria-pressed", spOn ? "true" : "false");
      if (!spOn && !sb.classList.contains("is-speaking")) {
        sb.innerHTML = SPEAKER_OFF_SVG;
        sb.setAttribute("aria-label", "Hoparlör kapalı — tüm sayfalarda sesli rehberi aç");
      } else {
        sb.innerHTML = SPEAKER_ON_SVG;
        sb.setAttribute("aria-label", spOn ? "Hoparlör aktif (seçili kalır)" : "Seçili dilde sesli oku / aç");
      }
      sb.removeAttribute("title");
    }
    if (ab) {
      ab.classList.toggle("is-selected", aiOn);
      ab.setAttribute("aria-pressed", aiOn ? "true" : "false");
      ab.setAttribute("aria-label", aiOn ? "Maestro AI paneli açık (seçili kalır)" : "Maestro AI Odyolog Paneli");
      ab.removeAttribute("title");
    }
  }

  function setSpeakerEnabled(on) {
    const val = Boolean(on);
    try { localStorage.setItem(SPEAK_PREF_KEY, val ? "1" : "0"); } catch {}
    speechMuted = !val;
    if (!val) {
      stopLcdSpeech();
      try { global.SudI18n?.stopSpeaking?.(); } catch {}
    }
    syncTopTogglePills();
    global.dispatchEvent(new CustomEvent("sudeloji:speaker-pref-changed", { detail: { enabled: val } }));
    return val;
  }

  function setAiOpenPreferred(on) {
    const val = Boolean(on);
    try { localStorage.setItem(AI_PREF_KEY, val ? "1" : "0"); } catch {}
    syncTopTogglePills();
    global.dispatchEvent(new CustomEvent("sudeloji:ai-drawer-toggled", { detail: { open: val } }));
    return val;
  }

  function curPath() {
    return (global.location.pathname || "/").replace(/\/+$/, "") || "/";
  }

  function setTextIfChanged(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    const s = String(val ?? "");
    if (prevSnap[id] !== s) {
      prevSnap[id] = s;
      el.textContent = s;
    }
  }

  function showToast(msg) {
    const t = document.getElementById("sudSwipeToast");
    if (!t || !msg) return;
    t.textContent = msg;
    t.classList.add("show");
    global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(() => t.classList.remove("show"), 1350);
  }

  function applyThemeAll(th) {
    const valid = THEMES.some((x) => x.id === th) ? th : "panel";
    document.documentElement.setAttribute("data-theme", valid);
    try {
      localStorage.setItem(THEME_KEY, valid);
      localStorage.setItem("sud_theme", valid);
    } catch {}
    const segBtn = document.querySelector(`#themeSeg button[data-th="${valid}"]`);
    if (segBtn) segBtn.click();
    if (global.SudEdgeShell && typeof global.SudEdgeShell.applyTheme === "function") {
      global.SudEdgeShell.applyTheme(valid);
    }
    document.querySelectorAll("#sudCommandDeck [data-deck-th]").forEach((b) => {
      b.classList.toggle("active", b.dataset.deckTh === valid);
    });
    syncThemeSegUI(valid);
    try {
      global.dispatchEvent(new CustomEvent("sudeloji:theme-changed", { detail: { theme: valid } }));
    } catch {}
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  function getActiveConsoleView() {
    const av = document.querySelector(".views > .view.active");
    return av ? av.id.replace(/^view-/, "") : "setup";
  }

  function getContextSubButtons() {
    const p = curPath();
    if (isKonsol) {
      const v = getActiveConsoleView();
      if (v === "k2") {
        return {
          title: "K2 Klinik Cihazları (Aktif Sayfa Alt Modülleri)",
          items: Array.from(document.querySelectorAll("#view-k2 [data-k2-tab]")).map((b) => ({
            el: b,
            id: b.dataset.k2Tab,
            label: (b.textContent || "").replace(/\s+/g, " ").trim(),
            active: b.classList.contains("active"),
          })),
        };
      }
      if (v === "control") {
        // K1 Rehabilitasyon: Tum ust butonlar Ust Panelin alt bolumune esit boyutlu, alt etiketli olarak tasinir
        const groups = [];
        const studioWrap = document.getElementById("csWrap");
        const k1ModeBtns = Array.from(document.querySelectorAll("#k1ModeBar [data-k1-sub]"));

        // 1) Oyunlar & Modlar
        const gameItems = [];
        const lobbyBtn = document.getElementById("k1OpenLobbyBtn");
        if (lobbyBtn) {
          const lobbyOpen = Boolean(document.getElementById("k1HoloLobby")?.classList.contains("open"));
          gameItems.push({ el: lobbyBtn, icon: "🎮", label: "Oyun Lobisi", active: lobbyOpen, closeOnClick: true });
        }
        const gameIconMap = {
          explore: "🔍", match: "🎯", same_diff: "⚖️", sequence: "🧩", snr_focus: "🌧️", rhythm_count: "🥁",
        };
        const gameLabelMap = {
          explore: "1. Ses Atlası", match: "2. Eşleştirme", same_diff: "3. Aynı/Farklı",
          sequence: "4. Sırayı Yakala", snr_focus: "5. Gürültüde Bul", rhythm_count: "6. Ritim Yankısı",
        };
        document.querySelectorAll("#k1GameBar [data-k1-g]").forEach((b) => {
          const gid = b.dataset.k1G;
          gameItems.push({
            el: b,
            icon: gameIconMap[gid] || "🎮",
            label: gameLabelMap[gid] || b.textContent.trim(),
            active: b.classList.contains("active"),
            closeOnClick: true,
          });
        });
        k1ModeBtns.forEach((b) => {
          const id = b.dataset.k1Sub || "";
          const isChild = id === "child" || id === "studio";
          gameItems.push({
            el: b,
            icon: isChild ? "🃏" : "📈",
            label: isChild ? "Çocuk Stüdyo" : "K1 DSP / Osi",
            active: b.classList.contains("active"),
            closeOnClick: true,
          });
        });
        if (gameItems.length) groups.push({ title: "K1 Modları & 6 Pediatrik Oyun", items: gameItems });

        if (studioWrap) {
          // 2) Ses Dunyasi (Kategoriler)
          const catIconMap = {
            tumu: "🌍", hayvan: "🐾", ev: "🏠", gunluk: "☀️", doga: "🚂", acil: "🚨", muzik: "🎵", konusma: "🎙️",
          };
          const catItems = Array.from(studioWrap.querySelectorAll("#csCatPills [data-cat]"))
            .filter((b) => b.style.display !== "none")
            .map((b) => ({
              el: b,
              icon: catIconMap[b.dataset.cat] || "🔊",
              label: (b.textContent || "").trim(),
              active: b.classList.contains("active"),
              closeOnClick: false,
            }));
          if (catItems.length) groups.push({ title: "Ses Dünyası (Kısır Döngüsüz Kategori)", items: catItems });

          // 3) Yas Grubu, Ses Kaynagi & Secim Modu
          const modeItems = [];
          studioWrap.querySelectorAll("#csAgePills [data-age]").forEach((b) => {
            const ageIcoMap = { "2_4": "2️⃣", "5_7": "4️⃣", "8_12": "6️⃣", "yetiskin": "🩺" };
            modeItems.push({ el: b, icon: ageIcoMap[b.dataset.age] || "👤", label: (b.textContent || "").trim(), active: b.classList.contains("active"), closeOnClick: false });
          });
          studioWrap.querySelectorAll("#csAudioModePills [data-amode]").forEach((b) => {
            const ico = b.dataset.amode === "real" ? "🎙️" : (b.dataset.amode === "synth" ? "🎛️" : "🔀");
            modeItems.push({ el: b, icon: ico, label: (b.textContent || "").trim(), active: b.classList.contains("active"), closeOnClick: false });
          });
          studioWrap.querySelectorAll("#csEvalModePills [data-emode]").forEach((b) => {
            const ico = b.dataset.emode === "random" ? "🎲" : (b.dataset.emode === "clinician" ? "🎯" : "🤖");
            const cleanLbl = (b.textContent || "").replace(/[^\p{L}\p{N}\s\/&-]/gu, "").trim();
            modeItems.push({
              el: b,
              icon: ico,
              label: cleanLbl || b.dataset.emode,
              active: b.classList.contains("active") || b.classList.contains("clin-on") || b.classList.contains("ai-on"),
              closeOnClick: b.dataset.emode === "clinician",
            });
          });
          if (modeItems.length) groups.push({ title: "Grup (3 Çocuk + Yetişkin) · Ses Türü · Hedef Seçimi", items: modeItems });

          // 4) 4 Sembol Stili & Hareket / Sensor / Kart Tasima Kontrolleri
          const styleMotionItems = [];
          const holoCtrl = global.SudelojiK1HoloGames;
          const activeStyle = global.SudelojiK1StudioActive?.iconStyle || studioWrap.getAttribute("data-icon-style") || "5_7";
          const styleDefs = [
            { id: "2_4",      icon: "🧸", label: "Stil: 2–4 Masalsı" },
            { id: "5_7",      icon: "🎨", label: "Stil: 5–7 İllüst." },
            { id: "8_12",     icon: "⚡", label: "Stil: 8–12 Modern" },
            { id: "yetiskin", icon: "🩺", label: "Stil: Klinik Pro" },
          ];
          styleDefs.forEach((sd) => {
            styleMotionItems.push({
              icon: sd.icon,
              label: sd.label,
              active: activeStyle === sd.id,
              closeOnClick: false,
              onClick: () => holoCtrl?.setIconStyle?.(sd.id),
            });
          });
          const curSensor = holoCtrl?.getSensorMode?.() || "pointer";
          styleMotionItems.push({
            icon: "🖱️", label: "Fare / Dokunma", active: curSensor === "pointer", okTone: true, closeOnClick: false,
            onClick: () => holoCtrl?.setSensorMode?.("pointer"),
          });
          styleMotionItems.push({
            icon: "🧭", label: "Jiroskop + Salla", active: curSensor === "gyro", okTone: true, closeOnClick: false,
            onClick: () => holoCtrl?.setSensorMode?.("gyro"),
          });
          styleMotionItems.push({
            icon: "🧲", label: "Manyetik Sensör", active: curSensor === "magnetic", okTone: true, closeOnClick: false,
            onClick: () => holoCtrl?.setSensorMode?.("magnetic"),
          });
          styleMotionItems.push({
            icon: "✋", label: "Kart Taşı / Diz", active: Boolean(holoCtrl?.dragMode), okTone: true, closeOnClick: false,
            onClick: () => holoCtrl?.toggleDragMode?.(),
          });
          styleMotionItems.push({
            icon: "〰️", label: "Kartları Çırp", active: false, closeOnClick: true,
            onClick: () => holoCtrl?.triggerShakeFlutter?.(),
          });
          groups.push({ title: "4 Sembol Tarzı · Hareket Sensörleri (Jiroskop / Manyetik) · Kart Taşıma", items: styleMotionItems });

          // 5) Studyo Araclari
          const toolItems = [];
          const voiceBtn = studioWrap.querySelector("#csVoiceToggleBtn");
          if (voiceBtn) toolItems.push({ el: voiceBtn, icon: "🗣️", label: "Sesli Konuşma", active: voiceBtn.classList.contains("active"), okTone: true, closeOnClick: false });
          const cheerBtn = studioWrap.querySelector("#csCheerToggleBtn");
          if (cheerBtn) toolItems.push({ el: cheerBtn, icon: "👏", label: "Alkış & Nida", active: cheerBtn.classList.contains("active"), okTone: true, closeOnClick: false });
          const eqBtn = studioWrap.querySelector("#csAudioCfgBtn");
          if (eqBtn) toolItems.push({ el: eqBtn, icon: "🎚️", label: "Ses / EQ / Kulak", active: false, closeOnClick: true });
          const fsBtn = studioWrap.querySelector("#csChildFsBtn");
          if (fsBtn) {
            const isFs = document.documentElement.getAttribute("data-child-fullscreen") === "1";
            toolItems.push({ el: fsBtn, icon: "⛶", label: "Çocuk Tam Ekran", active: isFs, okTone: true, closeOnClick: true });
          }
          const addBtn = studioWrap.querySelector("#csOpenModalBtn");
          if (addBtn) toolItems.push({ el: addBtn, icon: "➕", label: "Medya Ekle", active: false, closeOnClick: true });
          const shufBtn = studioWrap.querySelector("#csShuffleCardsBtn");
          if (shufBtn) toolItems.push({ el: shufBtn, icon: "🎲", label: "Yeni Kartlar", active: false, closeOnClick: true });
          if (toolItems.length) groups.push({ title: "Stüdyo Ses, Görünüm & Medya Araçları", items: toolItems });
        }

        return {
          title: "K1 Çocuk Stüdyosu — Tüm Oyun, Kategori & Terapist Kontrolleri",
          items: k1ModeBtns.map((b) => ({
            el: b,
            id: b.dataset.k1Sub,
            label: (b.textContent || "").replace(/\s+/g, " ").trim(),
            active: b.classList.contains("active"),
          })),
          groups,
        };
      }
      if (v === "k4") {
        return {
          title: "K4 Pasif Akustik Mercek Modülleri",
          items: Array.from(document.querySelectorAll("#view-k4 [data-k4-tab]")).map((b) => ({
            el: b,
            id: b.dataset.k4Tab,
            label: (b.textContent || "").replace(/\s+/g, " ").trim(),
            active: b.classList.contains("active"),
          })),
        };
      }
      return { title: "", items: [] };
    }
    if (p === "/ayarlar") {
      return {
        title: "Site Ayarları Sekmeleri",
        items: Array.from(document.querySelectorAll("[data-set-tab]")).map((b) => ({
          el: b,
          id: b.dataset.setTab,
          label: (b.textContent || "").replace(/\s+/g, " ").trim(),
          active: b.classList.contains("is-active") || b.classList.contains("active"),
        })),
      };
    }
    if (p === "/gelisim") {
      return {
        title: "Vaka Gelişim Sekmeleri",
        items: ["tabParent", "tabClinician", "tabScales"]
          .map((id) => document.getElementById(id))
          .filter(Boolean)
          .map((b) => ({
            el: b,
            id: b.id,
            label: (b.textContent || "").replace(/\s+/g, " ").trim(),
            active: b.classList.contains("is-active") || b.classList.contains("active"),
          })),
      };
    }
    return { title: "", items: [] };
  }

  function stepContext(dir) {
    const sub = getContextSubButtons();
    if (sub.items.length > 1) {
      const idx = Math.max(0, sub.items.findIndex((it) => it.active));
      const nextIdx = (idx + dir + sub.items.length) % sub.items.length;
      const target = sub.items[nextIdx];
      if (target && target.el) {
        target.el.click();
        showToast(dir > 0 ? `${target.label} →` : `← ${target.label}`);
        scheduleSync();
        return;
      }
    }
    if (isKonsol) {
      const curV = getActiveConsoleView();
      const idx = Math.max(0, VIEW_CYCLE.indexOf(curV));
      const nextV = VIEW_CYCLE[(idx + dir + VIEW_CYCLE.length) % VIEW_CYCLE.length];
      const navBtn = document.querySelector(`.bottom-nav .nav-btn[data-view="${nextV}"]`);
      if (navBtn && !navBtn.classList.contains("locked")) {
        navBtn.click();
        const lbl = (navBtn.textContent || nextV).trim();
        showToast(dir > 0 ? `${lbl} →` : `← ${lbl}`);
        scheduleSync();
      }
      return;
    }
    const p = curPath();
    const idx = PAGE_CYCLE.indexOf(p);
    if (idx >= 0) {
      const nextP = PAGE_CYCLE[(idx + dir + PAGE_CYCLE.length) % PAGE_CYCLE.length];
      global.location.assign(nextP);
    }
  }

  const ROLE_OPTIONS = [
    { id: "parent",   label: "Veli / Çocuk",       short: "Veli" },
    { id: "student",  label: "Öğrenci",            short: "Öğrenci" },
    { id: "academic", label: "Akademisyen",        short: "Akademisyen" },
    { id: "expert",   label: "Odyolog / Klinik",   short: "Odyolog" },
    { id: "admin",    label: "Admin",              short: "Admin" },
  ];

  function getActiveRoleId() {
    const stored = (sessionStorage.getItem("sudeloji_active_role") || localStorage.getItem("sudeloji_active_role") || "").trim();
    if (ROLE_OPTIONS.some((r) => r.id === stored)) return stored;
    const badge = (document.getElementById("activeRoleBadgeText")?.textContent || "").toLowerCase();
    if (badge.includes("admin") || badge.includes("yönet")) return "admin";
    if (badge.includes("akadem")) return "academic";
    if (badge.includes("öğren")) return "student";
    if (badge.includes("veli") || badge.includes("çocuk")) return "parent";
    return "expert";
  }

  function switchRoleFromDeck(roleId) {
    const r = ROLE_OPTIONS.find((x) => x.id === roleId);
    if (!r) return;
    if (roleId === "admin" && !sessionStorage.getItem("sudeloji_admin_pin")) {
      setDeckOpen(false);
      if (global.sudelojiRoleGate && typeof global.sudelojiRoleGate.open === "function") {
        global.sudelojiRoleGate.open("login");
      } else {
        global.location.assign("/admin");
      }
      return;
    }
    if (global.sudelojiRoleGate && typeof global.sudelojiRoleGate.applyRole === "function") {
      // navigate = false: mevcut modulden (orn. K1) baska sayfaya atlamadan rol yetkisini uygula
      const mapped = roleId === "academic" && !global.sudelojiRoleGate.supportsAcademic ? "expert" : roleId;
      global.sudelojiRoleGate.applyRole(mapped, false);
      const badgeEl = document.getElementById("activeRoleBadgeText");
      if (badgeEl && roleId === "academic") badgeEl.textContent = "Akademisyen";
    }
    try {
      sessionStorage.setItem("sudeloji_active_role", roleId);
      localStorage.setItem("sudeloji_active_role", roleId);
    } catch {}
    syncRoleUI();
    showToast(`Aktif Rol: ${r.label}`);
    try { global.dispatchEvent(new CustomEvent("sudeloji:role-changed", { detail: { role: roleId, label: r.label } })); } catch {}
    scheduleSync();
  }

  function syncRoleUI() {
    const rid = getActiveRoleId();
    const rObj = ROLE_OPTIONS.find((x) => x.id === rid) || ROLE_OPTIONS[3];
    document.querySelectorAll("#sudCommandDeck [data-deck-role]").forEach((b) => {
      b.classList.toggle("active", b.dataset.deckRole === rid);
    });
    setTextIfChanged("sudLcdRoleTag", rObj.short.toUpperCase());
  }

  function setDeckOpen(open) {
    deckOpen = Boolean(open);
    if (deckOpen) {
      toggleSideDrawer("left", false);
      if (global.innerWidth <= 860) toggleSideDrawer("right", false);
    }
    const deck = document.getElementById("sudCommandDeck");
    const bd = document.getElementById("sudCommandBackdrop");
    const trig = document.getElementById("sudLcdDeckBtn");
    if (deck) deck.classList.toggle("open", deckOpen);
    if (bd) bd.classList.toggle("open", deckOpen);
    if (trig) {
      trig.classList.toggle("is-active", deckOpen);
      trig.classList.toggle("is-selected", deckOpen);
      trig.setAttribute("aria-expanded", deckOpen ? "true" : "false");
      trig.innerHTML = deckOpen ? CLOSE_SVG : HAMBURGER_SVG;
      trig.title = deckOpen ? "Menüyü Kapat" : "Menü";
    }
    if (deckOpen) {
      syncRoleUI();
      renderDeckSubRow();
    }
  }

  function toggleSideDrawer(side, forceOpen) {
    if (isKonsol && global.sudelojiShellMaestro) {
      const sm = global.sudelojiShellMaestro;
      const dr = sm.drawers && sm.drawers[side];
      if (!dr) return;
      const isOpen = dr.classList.contains("open") || dr.classList.contains("pinned");
      const want = typeof forceOpen === "boolean" ? forceOpen : !isOpen;
      if (want && side === "left") setDeckOpen(false);
      if (want) {
        if (typeof sm.openDrawer === "function") sm.openDrawer(side);
        dr.classList.add("open");
        if (side === "right") dr.classList.add("pinned");
      } else {
        if (side === "right") dr.classList.remove("pinned");
        if (typeof sm.closeDrawer === "function") sm.closeDrawer(side);
        dr.classList.remove("open", "pinned");
      }
      if (side === "right" && sm.pins) {
        sm.pins.right = want;
        try { if (typeof sm._applyPinLayout === "function") sm._applyPinLayout(); } catch {}
      }
      if (side === "right") {
        setAiOpenPreferred(want);
        const notifyLayout = () => {
          try { if (global.SudViewportFit && typeof global.SudViewportFit.sync === "function") global.SudViewportFit.sync(); } catch {}
          try { global.dispatchEvent(new CustomEvent("sud:sideLayoutChanged")); } catch {}
        };
        global.setTimeout(notifyLayout, 220);
      }
      return;
    }
    const dr = document.querySelector(`.sud-v-drawer.${side}`);
    if (!dr) return;
    const isOpen = dr.classList.contains("open") || dr.classList.contains("pinned");
    const want = typeof forceOpen === "boolean" ? forceOpen : !isOpen;
    if (want && side === "left") setDeckOpen(false);
    if (want) {
      dr.classList.add("open");
      if (side === "right") dr.classList.add("pinned");
    } else {
      dr.classList.remove("open", "pinned");
    }
    if (side === "right") setAiOpenPreferred(want);
    if (global.SudEdgeShell && typeof global.SudEdgeShell.syncPinnedInsetsAndViewportFit === "function") {
      global.SudEdgeShell.syncPinnedInsetsAndViewportFit();
    }
  }

  // ── Gercek PCM Osiloskop Bus'i (SudelojiAudioTap) + Evrensel Ses Cikisi Tap'i ──
  function ensureGlobalAudioTap() {
    if (global.SudelojiAudioTap) {
      if (typeof global.SudelojiAudioTap.hasSources !== "function") {
        global.SudelojiAudioTap.hasSources = () => true;
      }
      if (typeof global.SudelojiAudioTap.onChange !== "function") {
        global.SudelojiAudioTap.onChange = () => () => {};
      }
      return global.SudelojiAudioTap;
    }
    const sources = { input: new Map(), output: new Map() };
    const listeners = new Set();
    const notify = () => listeners.forEach((fn) => { try { fn(); } catch {} });

    const tap = {
      register(kind, id, analyser) {
        if (!analyser || (kind !== "input" && kind !== "output")) return;
        sources[kind].set(String(id), analyser);
        notify();
      },
      unregister(kind, id) {
        if (kind !== "input" && kind !== "output") return;
        sources[kind].delete(String(id));
        notify();
      },
      hasSources() {
        return sources.output.size > 0 || sources.input.size > 0;
      },
      onChange(fn) {
        if (typeof fn === "function") listeners.add(fn);
        return () => listeners.delete(fn);
      },
      sample() {
        const readKind = (kind) => {
          let bestBuf = null;
          let bestRms = 0;
          for (const analyser of sources[kind].values()) {
            if (!analyser || !analyser.fftSize) continue;
            const n = analyser.fftSize;
            const buf = new Float32Array(n);
            try { analyser.getFloatTimeDomainData(buf); } catch { continue; }
            let sumSq = 0;
            for (let i = 0; i < n; i++) sumSq += buf[i] * buf[i];
            const rms = Math.sqrt(sumSq / n);
            if (rms > bestRms) {
              bestRms = rms;
              bestBuf = buf;
            }
          }
          return { buf: bestBuf, rms: bestRms };
        };
        const out = readKind("output");
        const inp = readKind("input");
        if (out.buf && out.rms > 0.0009) return { kind: "output", buf: out.buf, rms: out.rms };
        if (inp.buf && inp.rms > 0.0018) return { kind: "input", buf: inp.buf, rms: inp.rms };
        if (sources.input.size > 0 && inp.buf) return { kind: "input_quiet", buf: inp.buf, rms: inp.rms };
        return { kind: "idle", buf: null, rms: 0 };
      },
    };
    global.SudelojiAudioTap = tap;
    return tap;
  }

  let universalTapInstalled = false;
  let tapCtxSeq = 0;
  let mediaTapCtx = null;
  let mediaTapAnalyser = null;

  function installUniversalAudioTap(onSignalWake) {
    if (universalTapInstalled) return;
    universalTapInstalled = true;
    const tap = ensureGlobalAudioTap();

    // 1) Tum Web Audio API cikislarini (AC40, Ling6, K1, K3, K4, Tinnitus, Vokoder vb.) gercek AnalyserNode uzerinden yakala
    const ANProto = global.AudioNode && global.AudioNode.prototype;
    if (ANProto && typeof ANProto.connect === "function" && !ANProto.__sudOscTapHooked) {
      const origConnect = ANProto.connect;
      ANProto.connect = function (dest) {
        try {
          if (
            dest &&
            this &&
            !this.__sudIsTapAnalyser &&
            this.context &&
            dest === this.context.destination
          ) {
            // Baglanan dugum zaten bir AnalyserNode ise dogrudan kaydet, ekstra dugum acma
            if (typeof global.AnalyserNode === "function" && this instanceof global.AnalyserNode) {
              if (!this.__sudTapId) {
                this.__sudTapId = "an_" + (++tapCtxSeq);
                tap.register("output", this.__sudTapId, this);
              }
              if (typeof onSignalWake === "function") onSignalWake();
              return origConnect.apply(this, arguments);
            }
            const ctx = this.context;
            if (!ctx.__sudTapAnalyser) {
              const an = ctx.createAnalyser();
              an.fftSize = 512;
              an.smoothingTimeConstant = 0.58;
              an.__sudIsTapAnalyser = true;
              origConnect.call(an, ctx.destination);
              ctx.__sudTapAnalyser = an;
              ctx.__sudTapId = "ac_" + (++tapCtxSeq);
              tap.register("output", ctx.__sudTapId, an);
            }
            const args = Array.prototype.slice.call(arguments);
            args[0] = ctx.__sudTapAnalyser;
            if (typeof onSignalWake === "function") onSignalWake();
            return origConnect.apply(this, args);
          }
        } catch {}
        return origConnect.apply(this, arguments);
      };
      ANProto.__sudOscTapHooked = true;
    }

    // 2) Ayni kaynakli HTMLAudioElement (<audio>) ses cikislarini gercek MediaElementSource -> AnalyserNode ile yakala
    if (global.HTMLAudioElement && !global.HTMLAudioElement.prototype.__sudWaveHooked) {
      const origPlay = global.HTMLAudioElement.prototype.play;
      global.HTMLAudioElement.prototype.play = function () {
        if (speechMuted) {
          try { this.pause(); } catch {}
          return Promise.resolve();
        }
        try {
          if (!this.__sudTapWired) {
            const srcStr = String(this.currentSrc || this.src || "");
            const isSameOrigin = !srcStr || srcStr.startsWith("/") || srcStr.startsWith("blob:") || srcStr.startsWith("data:") || srcStr.startsWith(global.location.origin);
            if (isSameOrigin) {
              const AC = global.AudioContext || global.webkitAudioContext;
              if (AC) {
                if (!mediaTapCtx) {
                  mediaTapCtx = new AC();
                  mediaTapAnalyser = mediaTapCtx.createAnalyser();
                  mediaTapAnalyser.fftSize = 512;
                  mediaTapAnalyser.smoothingTimeConstant = 0.58;
                  mediaTapAnalyser.__sudIsTapAnalyser = true;
                  mediaTapAnalyser.connect(mediaTapCtx.destination);
                  tap.register("output", "html_audio_bus", mediaTapAnalyser);
                }
                if (mediaTapCtx.state === "suspended") mediaTapCtx.resume().catch(() => {});
                const srcNode = mediaTapCtx.createMediaElementSource(this);
                srcNode.connect(mediaTapAnalyser);
                this.__sudTapWired = true;
              }
            }
          }
          if (!this.__sudWaveWakeBound) {
            this.__sudWaveWakeBound = true;
            this.addEventListener("playing", () => {
              waveAudioActiveCount += 1;
              if (typeof onSignalWake === "function") onSignalWake();
            });
            const dec = () => {
              waveAudioActiveCount = Math.max(0, waveAudioActiveCount - 1);
            };
            this.addEventListener("ended", dec);
            this.addEventListener("pause", dec);
          }
        } catch {}
        if (typeof onSignalWake === "function") onSignalWake();
        return origPlay.apply(this, arguments);
      };
      global.HTMLAudioElement.prototype.__sudWaveHooked = true;
    }
  }

  // ── Sabit Ust Gercek PCM Osiloskop Cizgisi (#sudSpeechWaveBar — %0 Simulasyon) ──
  let waveCanvas = null;
  let waveCtx = null;
  let waveRaf = 0;
  let waveLastSignalTs = 0;
  let waveAudioActiveCount = 0;
  let speechMuted = false;
  let activeTtsSource = null;
  let lcdTtsCtx = null;
  let lcdTtsAnalyser = null;

  function setSpeakBtnState(state) {
    const btn = document.getElementById("sudLcdSpeakBtn");
    if (!btn) return;
    btn.classList.toggle("is-speaking", state === "speaking");
    btn.classList.toggle("is-muted", state === "muted" || !isSpeakerEnabled());
    syncTopTogglePills();
  }

  function drawStaticWaveLine() {
    if (!waveCanvas || !waveCtx) return;
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    waveCtx.clearRect(0, 0, w, h);
    waveCtx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    waveCtx.lineWidth = Math.max(1.2, (global.devicePixelRatio || 1));
    waveCtx.beginPath();
    waveCtx.moveTo(0, h * 0.5);
    waveCtx.lineTo(w, h * 0.5);
    waveCtx.stroke();
  }

  function wakeOscilloscope() {
    waveLastSignalTs = Date.now();
    if (!waveRaf && waveCanvas && waveCtx) {
      waveRaf = global.requestAnimationFrame(pumpSpeechWave);
    }
  }

  function pumpSpeechWave() {
    if (!waveCanvas || !waveCtx) { waveRaf = 0; return; }
    if (document.visibilityState === "hidden") {
      waveRaf = 0;
      return;
    }

    const tap = ensureGlobalAudioTap();
    const snap = speechMuted ? { kind: "idle", buf: null, rms: 0 } : tap.sample();
    const hasRealSignal = Boolean(
      !speechMuted &&
      snap &&
      (snap.kind === "output" || snap.kind === "input") &&
      snap.buf &&
      snap.rms > 0.0009
    );

    const w = waveCanvas.width;
    const h = waveCanvas.height;

    if (hasRealSignal) {
      waveLastSignalTs = Date.now();
      waveCanvas.classList.add("is-speaking");
      if (snap.kind === "output") {
        setSpeakBtnState("speaking");
        // Gercek cikis RMS genligini dogrudan titresim motoruna yansit (sifir sahte zamanlayici)
        try { global.SudTactileFX?.pulseSpeechLevel?.(Math.min(1, snap.rms * 3.2)); } catch {}
      }

      const buf = snap.buf;
      const n = buf.length;
      // Yukselen sifir-gecis (rising zero-crossing) tetiklemesi — gercek donanim osiloskop sabitlemesi
      let start = 0;
      const half = Math.floor(n * 0.5);
      for (let i = 1; i < half; i++) {
        if (buf[i - 1] <= 0 && buf[i] > 0) {
          start = i;
          break;
        }
      }
      const span = Math.max(64, n - start);
      const gain = Math.min(4.8, Math.max(1.1, 0.38 / Math.max(0.016, snap.rms)));

      waveCtx.clearRect(0, 0, w, h);
      const isMic = snap.kind === "input";
      const grad = waveCtx.createLinearGradient(0, 0, w, 0);
      if (isMic) {
        grad.addColorStop(0, "#10b981");
        grad.addColorStop(0.5, "#34d399");
        grad.addColorStop(1, "#22c55e");
      } else {
        grad.addColorStop(0, "#38bdf8");
        grad.addColorStop(0.5, "#a5f3fc");
        grad.addColorStop(1, "#34d399");
      }

      const midY = h * 0.5;
      const ampY = h * 0.42;
      const stepX = w / Math.max(1, span - 1);
      const traceWave = () => {
        waveCtx.beginPath();
        for (let i = 0; i < span; i++) {
          const v = Math.max(-1, Math.min(1, buf[start + i] * gain));
          const y = midY - v * ampY;
          if (i === 0) waveCtx.moveTo(0, y);
          else waveCtx.lineTo(i * stepX, y);
        }
      };

      // Parlak AI cizgisi parlama + net cekirdek gecisi
      waveCtx.save();
      waveCtx.strokeStyle = isMic ? "rgba(16, 185, 129, 0.35)" : "rgba(56, 189, 248, 0.38)";
      waveCtx.lineWidth = Math.max(4, (global.devicePixelRatio || 1) * 3.2);
      waveCtx.lineJoin = "round";
      waveCtx.lineCap = "round";
      traceWave();
      waveCtx.stroke();
      waveCtx.restore();

      waveCtx.strokeStyle = grad;
      waveCtx.lineWidth = Math.max(1.6, (global.devicePixelRatio || 1) * 1.35);
      waveCtx.lineJoin = "round";
      waveCtx.lineCap = "round";
      traceWave();
      waveCtx.stroke();

      waveRaf = global.requestAnimationFrame(pumpSpeechWave);
      return;
    }

    // Sessizlik: %100 duz referans cizgisi (asla sahte dalga cizmez!)
    waveCanvas.classList.remove("is-speaking");
    drawStaticWaveLine();
    setSpeakBtnState(speechMuted ? "muted" : "idle");

    const quietMs = Date.now() - waveLastSignalTs;
    const keepPolling = !speechMuted && (waveAudioActiveCount > 0 || activeTtsSource !== null || (tap.hasSources() && quietMs < 2400));
    if (keepPolling) {
      waveRaf = global.requestAnimationFrame(pumpSpeechWave);
    } else {
      waveRaf = 0;
    }
  }

  function activateSpeechWave() {
    wakeOscilloscope();
  }

  function mountTopSpeechWaveBar() {
    if (document.getElementById("sudSpeechWaveBar")) return;
    const tap = ensureGlobalAudioTap();
    installUniversalAudioTap(wakeOscilloscope);

    const c = document.createElement("canvas");
    c.id = "sudSpeechWaveBar";
    c.setAttribute("aria-hidden", "true");
    document.body.appendChild(c);
    waveCanvas = c;
    waveCtx = c.getContext("2d");

    const resize = () => {
      if (!waveCanvas) return;
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      waveCanvas.width = Math.max(300, Math.floor(global.innerWidth * dpr));
      waveCanvas.height = Math.floor(44 * dpr);
      if (!waveRaf) drawStaticWaveLine();
    };
    resize();
    global.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && tap.hasSources()) wakeOscilloscope();
    });

    tap.onChange(() => {
      if (tap.hasSources()) wakeOscilloscope();
    });

    // Her kullanici etkilesiminde (yeni Web Audio uyarani tetiklenebilecegi icin) kisa sureli gercek PCM dinlemesini uyandir
    document.addEventListener("pointerdown", () => {
      if (tap.hasSources()) wakeOscilloscope();
    }, { passive: true, capture: true });

    global.addEventListener("sudeloji:speech-wave", wakeOscilloscope);
  }

  function stopLcdSpeech() {
    speechPaused = false;
    pendingAutoSpeakText = "";
    if (activeTtsSource) {
      try { activeTtsSource.onended = null; activeTtsSource.stop(); activeTtsSource.disconnect(); } catch {}
      activeTtsSource = null;
    }
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.currentTime = 0; } catch {}
      activeAudio = null;
    }
    try { global.speechSynthesis?.cancel?.(); } catch {}
    try { global.SudelojiAudioTap?.unregister?.("output", "lcd_tts"); } catch {}
    try { global.SudTactileFX?.stopSpeechHaptic?.(); } catch {}
    setSpeakBtnState(speechMuted ? "muted" : "idle");
  }

  function pauseSpeech() {
    if (speechPaused) return;
    speechPaused = true;
    try { if (lcdTtsCtx && lcdTtsCtx.state === "running") lcdTtsCtx.suspend(); } catch {}
    try { if (activeAudio && !activeAudio.paused) activeAudio.pause(); } catch {}
    try { if (global.speechSynthesis && global.speechSynthesis.speaking) global.speechSynthesis.pause(); } catch {}
    try { global.SudI18n?.pauseSpeaking?.(); } catch {}
    setSpeakBtnState("idle");
  }

  function resumeSpeech() {
    if (!speechPaused) return false;
    speechPaused = false;
    try { if (lcdTtsCtx && lcdTtsCtx.state === "suspended") lcdTtsCtx.resume(); } catch {}
    try { if (activeAudio && activeAudio.paused) activeAudio.play().catch(() => {}); } catch {}
    try { if (global.speechSynthesis && global.speechSynthesis.paused) global.speechSynthesis.resume(); } catch {}
    try { global.SudI18n?.resumeSpeaking?.(); } catch {}
    setSpeakBtnState("speaking");
    wakeOscilloscope();
    return true;
  }

  function togglePauseSpeech() {
    if (speechPaused) resumeSpeech();
    else pauseSpeech();
    return speechPaused;
  }

  function replaySpeech() {
    const txt = lastSpokenText || global.SudMaestroCoach?.getActiveGuide?.()?.current?.action || "";
    if (!txt) return false;
    speakForced(txt);
    return true;
  }

  function sanitizeSpokenText(raw) {
    let s = String(raw || "").trim();
    if (!s) return "";
    // Tumce baslarindaki liste rakamlarini ("1.", "2)", "Birinci", "Once") temizle ve ilk harfi duzelt
    const pat = /(^|[.!?]\s+)(?:\d+[.)]\s*|(?:birinci|ikinci|üçüncü)(?:\s+adım)?\s*[:.\-]?\s*|önce\s+)/gi;
    s = s.replace(pat, (_, sep) => sep || "");
    s = s.replace(/(^|[.!?]\s+)([a-zçğıöşü])/g, (_, sep, ch) => (sep || "") + ch.toLocaleUpperCase("tr-TR"));
    s = s.replace(/\s*\bNeden\?\s*/g, " ");
    // Konuşma sonu aktif rol tekrarını temizle
    s = s.replace(/\(\s*(?:Odyolog|Klinik\s+Odyolog|Akademisyen|Öğrenci|Veli|Yönetici|Admin|Kullanıcı)\s*\)/gi, "");
    s = s.replace(/(?:[,.\-·—]\s*|\s+)(?:Odyolog|Klinik\s+Odyolog|Akademisyen|Öğrenci|Veli|Yönetici)\s*[.!?]?\s*$/gi, "");
    return s.replace(/\s+/g, " ").trim();
  }

  let langRespeakTimer = 0;

  function speakForced(text, packKeyOrOpts) {
    const clean = sanitizeSpokenText(text);
    if (!clean) return;
    lastSpokenText = clean;
    stopLcdSpeech();
    try { global.SudI18n?.stopSpeaking?.(); } catch {}
    speechMuted = false;
    speechPaused = false;
    setSpeakBtnState("speaking");

    const opts = (packKeyOrOpts && typeof packKeyOrOpts === "object")
      ? {
          mode: packKeyOrOpts.mode || (packKeyOrOpts.packKey ? "static" : "auto"),
          packKey: packKeyOrOpts.packKey || "",
          autoTranslate: packKeyOrOpts.autoTranslate,
        }
      : {
          mode: packKeyOrOpts ? "static" : "auto",
          packKey: String(packKeyOrOpts || ""),
          autoTranslate: true,
        };

    if (global.SudI18n && typeof global.SudI18n.speak === "function") {
      global.SudI18n.speak(clean.slice(0, 600), {
        autoTranslate: opts.autoTranslate !== false,
        mode: opts.mode,
        packKey: opts.packKey || "",
      })
        .catch(() => { pendingAutoSpeakText = clean; })
        .finally(() => setSpeakBtnState(speechMuted ? "muted" : "idle"));
      return;
    }

    const tap = ensureGlobalAudioTap();
    fetch("/api/ai/tts/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean.slice(0, 260), voice_profile: "emel_klinik", stage_id: "lcd_maestro" }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        if (d && d.ready && d.audio_url) {
          try {
            const resp = await fetch(d.audio_url, { cache: "force-cache" });
            if (!resp.ok) throw new Error("fetch_err");
            const ab = await resp.arrayBuffer();
            const AC = global.AudioContext || global.webkitAudioContext;
            if (!AC) throw new Error("no_ac");
            if (!lcdTtsCtx) lcdTtsCtx = new AC();
            if (lcdTtsCtx.state === "suspended") {
              await lcdTtsCtx.resume().catch(() => {});
            }
            if (lcdTtsCtx.state === "suspended") {
              pendingAutoSpeakText = clean;
            }
            if (!lcdTtsAnalyser) {
              lcdTtsAnalyser = lcdTtsCtx.createAnalyser();
              lcdTtsAnalyser.fftSize = 512;
              lcdTtsAnalyser.smoothingTimeConstant = 0.58;
              lcdTtsAnalyser.__sudIsTapAnalyser = true;
              lcdTtsAnalyser.connect(lcdTtsCtx.destination);
            }
            const decoded = await lcdTtsCtx.decodeAudioData(ab.slice(0));
            const src = lcdTtsCtx.createBufferSource();
            src.buffer = decoded;
            src.connect(lcdTtsAnalyser);
            activeTtsSource = src;
            tap.register("output", "lcd_tts", lcdTtsAnalyser);
            wakeOscilloscope();
            src.onended = () => {
              if (activeTtsSource === src) {
                activeTtsSource = null;
                tap.unregister("output", "lcd_tts");
              }
              setSpeakBtnState(speechMuted ? "muted" : "idle");
            };
            src.start(0);
            return;
          } catch {
            const a = new Audio(d.audio_url);
            activeAudio = a;
            a.onended = () => { if (activeAudio === a) activeAudio = null; setSpeakBtnState(speechMuted ? "muted" : "idle"); };
            a.play().catch(() => {
              pendingAutoSpeakText = clean;
              activeAudio = null;
              setSpeakBtnState(speechMuted ? "muted" : "idle");
            });
            wakeOscilloscope();
            return;
          }
        }
        if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
          global.speechSynthesis.cancel();
          const bcp47 = global.SudI18n?.getBcp47?.() || "tr-TR";
          const u = new global.SpeechSynthesisUtterance(clean);
          u.lang = bcp47;
          const v = global.SudI18n?.pickBestVoice?.(bcp47);
          if (v) u.voice = v;
          u.onend = () => setSpeakBtnState(speechMuted ? "muted" : "idle");
          u.onerror = () => { pendingAutoSpeakText = clean; setSpeakBtnState(speechMuted ? "muted" : "idle"); };
          global.speechSynthesis.speak(u);
        }
      })
      .catch(() => {
        if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
          const bcp47 = global.SudI18n?.getBcp47?.() || "tr-TR";
          const u = new global.SpeechSynthesisUtterance(clean);
          u.lang = bcp47;
          const v = global.SudI18n?.pickBestVoice?.(bcp47);
          if (v) u.voice = v;
          u.onend = () => setSpeakBtnState(speechMuted ? "muted" : "idle");
          global.speechSynthesis.speak(u);
        }
      });
  }

  function speakIfEnabled(text) {
    if (!isSpeakerEnabled()) return false;
    speakForced(text);
    return true;
  }

  function speakText(text) {
    const clean = String(text || "").trim();
    const currentlySpeaking = Boolean(activeTtsSource || activeAudio || (global.speechSynthesis && global.speechSynthesis.speaking));
    if (currentlySpeaking) {
      stopLcdSpeech();
      global.SudI18n?.stopSpeaking?.();
      return;
    }
    if (!clean) return;
    speakForced(clean);
    return;
  }

  function computeLiveTelemetry() {
    const p = curPath();
    const calOk = Boolean(
      (global.SudCalibration && typeof global.SudCalibration.isCalibrated === "function" && global.SudCalibration.isCalibrated()) ||
      (document.getElementById("calStatusPill")?.textContent || "").includes("Kalibreli")
    );
    const caseTxt = (
      document.getElementById("hdrPatient")?.textContent ||
      document.getElementById("caseCode")?.value ||
      document.body.dataset.ownerNo ||
      "VK-2026-001"
    ).trim();

    const showBadgeNow = isProfileBadgeShown();
    if (!isKonsol) {
      const map = {
        "/":            { code: "SUD-VTR", name: "Akademik & Klinik Vitrin", big: "12 BÖLÜM", sub: "27 Cihaz · 3B Konsol" },
        "/cihaz":       { code: "SUD-K2",  name: "Klinik Cihazlar Merkezi", big: "27 CİHAZ", sub: "5 Klinik Batarya" },
        "/profil":      { code: "SUD-PRO", name: "Klinik Uygulayıcı Profili", big: showBadgeNow ? (document.body.dataset.ownerNo || "22395057") : "KLİNİK", sub: showBadgeNow ? (document.body.dataset.ownerName || "Ody. Öğr. Sude CENĞİZ") : "Klinik Uygulayıcı" },
        "/ayarlar":     { code: "SUD-SET", name: "Merkezi Site & Cihaz Ayarları", big: (document.documentElement.getAttribute("data-theme") || "PANEL").toUpperCase(), sub: calOk ? "Kalibreli" : "Yerel Mod" },
        "/kalibrasyon": { code: "SUD-CAL", name: "Kablosuz Kalibrasyon Merkezi", big: calOk ? "KALİBRELİ" : "REFERANS", sub: "SPL · SLM · AC40" },
        "/frekanslar":  { code: "SUD-FRQ", name: "11 Frekans Ofset Matrisi", big: "125–8000 Hz", sub: "Sağ / Sol RETSPL" },
        "/gelisim":     { code: "SUD-DEV", name: "Vaka Gelişim & Pediatrik Ölçekler", big: document.getElementById("kAcc")?.textContent || "BOYLAMSAL", sub: "K1 · LittlEARS · IT-MAIS · PEACH" },
        "/akademi":     { code: "SUD-EDU", name: "Akademi & QR Öğrenci Arşivi", big: document.getElementById("hCountBadge")?.textContent || "AKADEMİ", sub: "QR Öğrenci Takibi & OSCE" },
        "/tanitim":     { code: "SUD-PRO", name: "Platform Tanıtımı & Özellikler",   big: "27 CİHAZ", sub: "Medikal Simülasyon · KVKK" },
        "/lisans":      { code: "SUD-LIC", name: "Lisanslama & Üniversite Programı",   big: document.getElementById("licCurStat")?.textContent || "LİSANS", sub: "HES Korumalı · Yerel KVKK" },
        "/yorumlar":    { code: "SUD-REV", name: "Doğrulanmış Yorumlar & 5 Yıldız",    big: document.getElementById("revAvgBox")?.textContent || "5.0 ★", sub: "HES & Zaman Damgalı Açık Onay" },
        "/yasal":       { code: "SUD-LAW", name: "Yasal Merkez & KVKK Güvencesi",      big: "KVKK 6698", sub: "MDR Feragatname · Mesafeli Satış" },
      };
      const baseKey = map[p] ? p : Object.keys(map).find((k) => k !== "/" && p.startsWith(k + "/"));
      const m = (baseKey ? map[baseKey] : null) || { code: "SUD-SYS", name: document.body.dataset.pageBrief || "Sudeloji", big: "HAZIR", sub: "Odyoloji Platformu" };
      return {
        code: m.code,
        name: m.name,
        big: m.big,
        sub: m.sub,
        earTag: "ÇİFT",
        earCls: "is-ok",
        calTag: calOk ? "KALİBRELİ" : "KVKK YEREL",
        calCls: calOk ? "is-ok" : "is-wn",
        caseTxt,
        hintKey: baseKey || p,
      };
    }

    const v = getActiveConsoleView();
    if (v === "k2") {
      const actTab = document.querySelector("#view-k2 [data-k2-tab].active");
      const subId = actTab?.dataset?.k2Tab || "ac40";
      const subLbl = (actTab?.textContent || "AC40 Odyometre").replace(/\s+/g, " ").trim();
      let big = "HAZIR";
      let sub = subLbl;
      let earTag = "SAĞ · R";
      let earCls = "is-r";

      if (subId === "ac40") {
        const dbTxt = (document.getElementById("k2DbVal")?.textContent || document.getElementById("k2DbLbl")?.textContent || "25 dB HL").trim();
        const hzTxt = (document.getElementById("k2FreqVal")?.textContent || document.getElementById("k2FreqLbl")?.textContent || "1000 Hz").trim();
        big = `${dbTxt} · ${hzTxt}`;
        const earBtn = document.querySelector('#view-k2 [data-k2-panel="ac40"] .k2-seg button.active');
        const eTxt = (earBtn?.textContent || "Sağ").trim();
        if (/sol/i.test(eTxt)) { earTag = "SOL · L"; earCls = "is-l"; }
        else if (/çift|bin/i.test(eTxt)) { earTag = "BİNAURAL"; earCls = "is-ok"; }
        sub = "Saf Ses & Maskeleme";
      } else if (subId === "speech") {
        const pill = (document.getElementById("spSummaryPill")?.textContent || "SRT: — · WRS: %0").trim();
        big = pill.split("·")[0]?.trim() || "SRT / WRS";
        sub = pill;
      } else if (subId === "snr") {
        big = (document.getElementById("snrCurLbl")?.textContent || "SNR +5 dB").trim();
        sub = "Gürültüde Konuşma & Kayıp Sim.";
      } else if (subId === "tinnitus") {
        big = (document.getElementById("tinFreqLbl")?.textContent || "4000 Hz").trim();
        sub = "Tinnitus & Çift-Kaskad Notch";
      } else if (subId === "tymp") {
        const typ = (document.getElementById("tympKpiType")?.textContent || "Tip A").trim();
        const tpp = (document.getElementById("tympKpiTpp")?.textContent || "-10 daPa").trim();
        const comp = (document.getElementById("tympKpiComp")?.textContent || "0.85 ml").trim();
        big = `${typ} · ${tpp}`;
        sub = `Kompliyans ${comp} · İmitansmetre`;
        const isLeft = document.getElementById("tympEarL")?.classList.contains("active");
        if (isLeft) { earTag = "SOL · L"; earCls = "is-l"; }
      } else if (subId === "oae") {
        const res = (document.getElementById("oaeKpiResult")?.textContent || "GEÇTİ").trim();
        const bands = (document.getElementById("oaeKpiBands")?.textContent || "6 / 6").trim();
        big = `${res} · ${bands}`;
        sub = `Ort. SNR ${(document.getElementById("oaeKpiSnr")?.textContent || "21.5 dB").trim()}`;
        if (document.getElementById("oaeEarL")?.classList.contains("active")) { earTag = "SOL · L"; earCls = "is-l"; }
      } else if (subId === "abr") {
        const w5 = (document.getElementById("abrKpiW5")?.textContent || "5.50 ms").trim();
        const iv = (document.getElementById("abrKpiIv")?.textContent || "3.95 ms").trim();
        big = `V: ${w5}`;
        sub = `I–V: ${iv} · Şelale`;
        if (document.getElementById("abrEarL")?.classList.contains("active")) { earTag = "SOL · L"; earCls = "is-l"; }
      } else if (subId === "vestibular") {
        const gain = (document.getElementById("vestKpiGain")?.textContent || "0.98").trim();
        const sac = (document.getElementById("vestKpiSaccade")?.textContent || "Yok").trim();
        big = `VOR ${gain}`;
        sub = `Sakkad: ${sac}`;
      } else if (subId === "sisi") {
        const mode = (document.getElementById("sisiKpiMode")?.textContent || "SISI").trim();
        const score = (document.getElementById("sisiKpiScore")?.textContent || "%90").trim();
        big = `${mode} · ${score}`;
        sub = (document.getElementById("sisiKpiSite")?.textContent || "Koklear").trim();
        if (document.getElementById("sisiEarL")?.classList.contains("active")) { earTag = "SOL · L"; earCls = "is-l"; }
      } else if (subId === "hit") {
        const st = (document.getElementById("hitKpiStatus")?.textContent || "GEÇTİ").trim();
        const ospl = (document.getElementById("hitKpiOspl")?.textContent || "115.7 dB").trim();
        big = `${st} · ${ospl}`;
        sub = `FOG ${(document.getElementById("hitKpiFog")?.textContent || "46.7 dB").trim()} · 2cc`;
      } else if (subId === "assr") {
        const ehl = (document.getElementById("assrKpiEhl")?.textContent || "17.5 dB").trim();
        const coh = (document.getElementById("assrKpiCoh")?.textContent || "0.89").trim();
        big = `${ehl} · PC ${coh}`;
        sub = `ASSR · ${(document.getElementById("assrKpiStatus")?.textContent || "ANLAMLI").trim()}`;
      } else if (subId === "rem_fit") {
        const m = (document.getElementById("remfKpiMatch")?.textContent || "%100").trim();
        const err = (document.getElementById("remfKpiErr")?.textContent || "1.6 dB").trim();
        big = `${m} · ±${err}`;
        sub = `REM · ${(document.getElementById("remfKpiIn")?.textContent || "65 SPL").trim()}`;
      } else if (subId === "vemp") {
        const lat = (document.getElementById("vempKpiLat")?.textContent || "13.4 / 22.8").trim();
        const sp = (document.getElementById("vempKpiSpAp")?.textContent || "0.24").trim();
        big = `P13/N23 · SP/AP ${sp}`;
        sub = `${lat} ms · IAR ${(document.getElementById("vempKpiIar")?.textContent || "%12").trim()}`;
      } else if (subId === "capd") {
        const gin = (document.getElementById("capdKpiGin")?.textContent || "6 ms").trim();
        const ddt = (document.getElementById("capdKpiDdt")?.textContent || "92 / 86").trim();
        big = `GIN ${gin} · DDT ${ddt}`;
        sub = `FPT ${(document.getElementById("capdKpiFpt")?.textContent || "%80").trim()} · REA ${(document.getElementById("capdKpiRea")?.textContent || "+%6").trim()}`;
      } else if (subId === "ten") {
        const res = (document.getElementById("tenKpiRes")?.textContent || "NEGATİF").trim();
        const dead = (document.getElementById("tenKpiDead")?.textContent || "0 Bant").trim();
        big = `${res} · ${dead}`;
        sub = `TEN ${(document.getElementById("tenKpiLvl")?.textContent || "60 dB").trim()}`;
      } else if (subId === "rt60") {
        big = (document.getElementById("k2RtLbl")?.textContent || "0.65 sn").trim();
        sub = "Oda Yankılanma & SPL";
      }
      return {
        code: `SUD-K2 · ${subId.toUpperCase()}`,
        name: subLbl,
        big,
        sub,
        earTag,
        earCls,
        calTag: calOk ? "KALİBRELİ" : "REFERANS",
        calCls: calOk ? "is-ok" : "is-wn",
        caseTxt,
        hintKey: `k2:${subId}`,
      };
    }

    if (v === "k4") {
      const f1 = (document.getElementById("k4KpiF1")?.textContent || "2760 Hz").trim();
      const reig = (document.getElementById("k4KpiReig")?.textContent || "+11.7 dB").trim();
      const fit = (document.getElementById("k4KpiFit")?.textContent || "—").trim();
      return {
        code: "SUD-K4 · REM",
        name: "Pasif Akustik Mercek Analizörü",
        big: `REIG ${reig}`,
        sub: `41A: ${f1} · Uyum: ${fit}`,
        earTag: "REM",
        earCls: "is-ok",
        calTag: "NAL-NL2 / DSL v5",
        calCls: "is-ok",
        caseTxt,
        hintKey: "k4",
      };
    }

    if (v === "control") {
      const acc = (document.getElementById("csAccBox")?.textContent || document.getElementById("kpiAcc")?.textContent || "K1 STÜDYO").replace(/^Başarı:\s*/i, "").trim();
      return {
        code: "SUD-K1 · REHAB",
        name: "Pediatrik İşitsel Rehabilitasyon",
        big: acc,
        sub: "75 Ses · 6 Oyun · Altın Oran",
        earTag: "ÇOCUK",
        earCls: "is-ok",
        calTag: calOk ? "KALİBRELİ" : "KVKK YEREL",
        calCls: calOk ? "is-ok" : "is-wn",
        caseTxt,
        hintKey: "control",
      };
    }

    const vMap = {
      setup:  { code: "SUD-01 · ODA",  name: "Vaka, Vasi & Çift Ekran Odası", big: "KVKK ODA" },
      media:  { code: "SUD-02 · VOX",  name: "Aile Sesi & Özel Medya",        big: "AİLE SESİ" },
      k3:     { code: "SUD-K3 · VRA",  name: "Kamera Gözlem & VRA",           big: "0 KAYIT" },
      report: { code: "SUD-K5 · LAB",  name: "Akademik Analiz & BEP",         big: "SPSS · BEP" },
      k6:     { code: "SUD-K6 · FIN",  name: "Yerel Kasa & Tahsilat",         big: "YEREL KASA" },
      admin:  { code: "SUD-ADM",       name: "Merkezi Admin & HES Konsolu",   big: deviceHes },
    };
    const vm = vMap[v] || { code: "SUD-SYS", name: "Sudeloji Konsol", big: "HAZIR" };
    return {
      code: vm.code,
      name: vm.name,
      big: vm.big,
      sub: "Odyoloji Platformu · v2.5",
      earTag: "HAZIR",
      earCls: "is-ok",
      calTag: calOk ? "KALİBRELİ" : "KVKK YEREL",
      calCls: calOk ? "is-ok" : "is-wn",
      caseTxt,
      hintKey: v,
    };
  }

  function renderDeckSubRow() {
    const wrap = document.getElementById("sudDeckSubWrap");
    if (wrap) wrap.classList.add("is-empty");
    return;
  }

  function setTranslatableText(el, val) {
    if (!el) return;
    const raw = String(val || "").trim();
    if (global.SudI18n && typeof global.SudI18n.setSourceText === "function") {
      global.SudI18n.setSourceText(el, raw);
      return;
    }
    if (el.dataset.sudSrcText !== raw) {
      el.dataset.sudSrcText = raw;
      if (el.textContent !== raw) el.textContent = raw;
    }
  }

  function syncLcdAndDeck() {
    const t = computeLiveTelemetry();
    setTextIfChanged("sudLcdUnitCode", t.code);
    const titleEl = document.getElementById("sudLcdV3Title");
    const preferredTitle = (document.body.dataset.pageBrief || "").trim();
    const titleVal = (preferredTitle && curPath() !== "/" && curPath() !== "/vitrin") ? preferredTitle : t.name;
    setTranslatableText(titleEl, titleVal);

    const calEl = document.getElementById("sudLcdCalTag");
    if (calEl) {
      let calTxt = "Yerel";
      let isOk = false;
      if (global.SudCalibration && typeof global.SudCalibration.getCalibrationAgeInfo === "function") {
        const info = global.SudCalibration.getCalibrationAgeInfo();
        if (info.status === "ok") {
          calTxt = "Kalibreli";
          isOk = true;
        } else if (info.status === "due") {
          calTxt = "Yenile";
          isOk = false;
        } else {
          calTxt = `Referans`;
          isOk = false;
        }
      }
      calEl.className = `sud-v3-pill ${isOk ? "is-cal-ok" : "is-cal-wn"}`;
      const calTxtEl = calEl.querySelector(".sud-v3-cal-txt");
      setTranslatableText(calTxtEl, calTxt);
    }

    const p = curPath();
    document.querySelectorAll("#sudCommandDeck [data-deck-mod]").forEach((el) => {
      const mHref = (el.getAttribute("href") || "").split("?")[0];
      const act = mHref === "/" ? (p === "/" || p === "/vitrin") : (mHref === p || p.startsWith(mHref + "/"));
      el.classList.toggle("active", Boolean(act));
    });

    syncRoleUI();
  }

  function scheduleSync() {
    if (syncTimer) return;
    syncTimer = global.setTimeout(() => {
      syncTimer = 0;
      syncLcdAndDeck();
    }, 65);
  }

  function updateLcdVu(detail) {
    const widget = document.getElementById("sudLcdSplWidget");
    const bars = document.querySelectorAll("#sudLcdVuBars .sud-lcd-vu-seg");
    const numEl = document.getElementById("sudLcdSplTxt");
    if (!detail || !detail.active || detail.db === null || detail.db === undefined) {
      liveSplActive = false;
      liveSplDb = null;
      if (widget) {
        widget.classList.remove("is-spl-active", "is-spl-ok", "is-spl-warn", "is-spl-hi");
        widget.setAttribute("aria-pressed", "false");
      }
      if (numEl) numEl.textContent = "SPL";
      bars.forEach((b, i) => { b.className = i < 2 ? "sud-lcd-vu-seg on-ok" : "sud-lcd-vu-seg"; });
      return;
    }
    liveSplActive = true;
    liveSplDb = Number(detail.db);
    if (widget) {
      widget.classList.add("is-spl-active");
      widget.classList.toggle("is-spl-ok", liveSplDb <= 35);
      widget.classList.toggle("is-spl-warn", liveSplDb > 35 && liveSplDb <= 45);
      widget.classList.toggle("is-spl-hi", liveSplDb > 45);
      widget.setAttribute("aria-pressed", "true");
    }
    if (numEl) numEl.textContent = `${liveSplDb.toFixed(0)} dBA`;
    const lit = Math.max(1, Math.min(bars.length || 10, Math.round(((liveSplDb - 22) / 60) * (bars.length || 10))));
    bars.forEach((b, i) => {
      if (i < lit) b.className = "sud-lcd-vu-seg " + (i >= 8 ? "on-hi" : (i >= 6 ? "on-warn" : "on-ok"));
      else b.className = "sud-lcd-vu-seg";
    });
  }

  let fallbackSplCtx = null;
  let fallbackSplStream = null;
  let fallbackSplRaf = 0;

  function stopHeaderSplMonitor() {
    if (fallbackSplRaf) { global.cancelAnimationFrame(fallbackSplRaf); fallbackSplRaf = 0; }
    if (fallbackSplStream) {
      try { fallbackSplStream.getTracks().forEach((t) => t.stop()); } catch {}
      fallbackSplStream = null;
    }
    if (fallbackSplCtx) {
      try { fallbackSplCtx.close(); } catch {}
      fallbackSplCtx = null;
    }
    try { global.SudAudioWatchdog?.stopMonitor?.(); } catch {}
    updateLcdVu({ active: false, db: null });
    global.dispatchEvent(new CustomEvent("sudeloji:spl-reading", { detail: { active: false, db: null } }));
  }

  async function toggleHeaderSplMonitor() {
    if (liveSplActive) {
      stopHeaderSplMonitor();
      return;
    }
    if (global.SudAudioWatchdog && typeof global.SudAudioWatchdog.startMonitor === "function") {
      try {
        await global.SudAudioWatchdog.startMonitor((m) => {
          const detail = { active: true, db: Number(m.estDba || 0) };
          updateLcdVu(detail);
          global.dispatchEvent(new CustomEvent("sudeloji:spl-reading", { detail }));
        });
        return;
      } catch (err) {
        showToast(err?.message || "Mikrofon izni alınamadı — Ortam SPL başlatılamadı.");
        stopHeaderSplMonitor();
        return;
      }
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      global.location.assign("/kalibrasyon/ortam");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const AC = global.AudioContext || global.webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      fallbackSplStream = stream;
      fallbackSplCtx = ctx;
      const td = new Float32Array(an.fftSize);
      const tick = () => {
        if (!fallbackSplStream) return;
        an.getFloatTimeDomainData(td);
        let sum = 0;
        for (let i = 0; i < td.length; i += 1) sum += td[i] * td[i];
        const rms = Math.sqrt(sum / td.length);
        const dbfs = 20 * Math.log10(Math.max(rms, 1e-6));
        const estDba = Math.max(20, Math.min(100, dbfs + 96));
        const detail = { active: true, db: estDba };
        updateLcdVu(detail);
        global.dispatchEvent(new CustomEvent("sudeloji:spl-reading", { detail }));
        fallbackSplRaf = global.requestAnimationFrame(tick);
      };
      fallbackSplRaf = global.requestAnimationFrame(tick);
    } catch {
      showToast("Mikrofon izni verilmedi veya cihaz bulunamadı.");
      stopHeaderSplMonitor();
    }
  }

  function bindSwipeGestures() {
    let startX = 0, startY = 0, lastX = 0, lastY = 0, startT = 0;
    let tracking = false;
    let mode = ""; // "edge-top" | "edge-left" | "edge-right" | "close-deck" | "close-left" | "close-right" | "center"

    // Tamamlanan bir kaydirma jestinin arkasindan gelen tarayici kaynakli (isTrusted) click olayini yut
    global.addEventListener("click", (e) => {
      if (e.isTrusted && global.__sudSwipeShieldUntil && Date.now() < global.__sudSwipeShieldUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);

    const markSwipeDone = () => {
      global.__sudSwipeShieldUntil = Date.now() + 360;
    };

    const isInteractiveDrag = (el) => {
      if (!el || el.nodeType !== 1) return false;
      return Boolean(el.closest(
        'input, textarea, select, option, [type="range"], canvas, video, audio, [data-no-swipe], [role="slider"], .sim3d-knob, .sim3d-ctrl-wrap, .c-dd-menu, .tbl-wrap, .scale-items-scroll, .sud-sp-log, .sud-u47-ai-log, .nx-maestro-log, .cs-card, .sud-holo-card'
      ));
    };

    const onStart = (x, y, target, isTouch) => {
      tracking = false;
      mode = "";
      const vw = global.innerWidth;
      startX = lastX = x;
      startY = lastY = y;
      startT = Date.now();

      // Acik panelleri disari kaydirarak kapatma
      if (deckOpen && target?.closest?.("#sudCommandDeck")) {
        tracking = true; mode = "close-deck"; return;
      }
      if (target?.closest?.(".nx-left-drawer.open, .sud-v-drawer.left.open")) {
        if (target?.closest?.("input, textarea")) return;
        tracking = true; mode = "close-left"; return;
      }
      if (target?.closest?.("#nxRightDrawer.open, .nx-right-drawer.open, .sud-v-drawer.right.open")) {
        if (target?.closest?.("input, textarea")) return;
        tracking = true; mode = "close-right"; return;
      }

      // Kenarlardan iceri kaydirarak panel acma
      if (y <= 40) {
        tracking = true; mode = "edge-top"; return;
      }
      if (x <= 36) {
        tracking = true; mode = "edge-left"; return;
      }
      if (x >= vw - 36) {
        tracking = true; mode = "edge-right"; return;
      }

      // Ekran ortasindan saga/sola kaydirarak cihaz/sayfa gecisi
      if (y > 90 && x > 44 && x < vw - 44 && !deckOpen) {
        if (isInteractiveDrag(target)) return;
        if (!isTouch && target?.closest?.("button, a, label")) return;
        tracking = true;
        mode = "center";
      }
    };

    const onEnd = (x, y) => {
      if (!tracking) return;
      tracking = false;
      const dx = x - startX;
      const dy = y - startY;
      const dt = Date.now() - startT;
      if (dt > 1200) return;

      if (mode === "edge-top" && dy >= 36 && Math.abs(dy) > Math.abs(dx) * 1.1) {
        markSwipeDone();
        setDeckOpen(true);
        return;
      }
      if (mode === "close-deck" && ((dy <= -36 && Math.abs(dy) > Math.abs(dx) * 1.1) || (dx <= -36 && Math.abs(dx) > Math.abs(dy) * 1.1))) {
        markSwipeDone();
        setDeckOpen(false);
        return;
      }
      if (mode === "edge-left" && dx >= 36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        markSwipeDone();
        setDeckOpen(true);
        return;
      }
      if (mode === "close-left" && dx <= -36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        markSwipeDone();
        toggleSideDrawer("left", false);
        return;
      }
      if (mode === "edge-right" && dx <= -36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        markSwipeDone();
        toggleSideDrawer("right", true);
        return;
      }
      if (mode === "close-right" && dx >= 36 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        markSwipeDone();
        toggleSideDrawer("right", false);
        return;
      }
      if (mode === "center" && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        // Merkezi 4-yonlu swipe (SudEdgeShell) aktifse cift tetiklemeyi ve ters yon catismasini onle
        if (global.SudEdgeShell && typeof global.SudEdgeShell.bindFourWaySwipe === "function") {
          return;
        }
        const cur = curPath();
        const dIdx = DEVICE_CYCLE.indexOf(cur);
        if (dIdx !== -1) {
          const targetHref = DEVICE_CYCLE[(dIdx + (dx > 0 ? 1 : -1) + DEVICE_CYCLE.length) % DEVICE_CYCLE.length];
          markSwipeDone();
          global.location.assign(targetHref);
          return;
        }
        stepContext(dx > 0 ? 1 : -1);
        markSwipeDone();
      }
    };

    // Dokunmatik (Touch) + Fare/Kalem (Pointer) destegi
    global.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      onStart(t.clientX, t.clientY, e.target, true);
    }, { passive: true, capture: true });
    global.addEventListener("touchmove", (e) => {
      if (!tracking || e.touches.length !== 1) return;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    }, { passive: true, capture: true });
    global.addEventListener("touchend", (e) => {
      if (!e.changedTouches.length) return;
      const t = e.changedTouches[0];
      onEnd(t.clientX, t.clientY);
    }, { passive: true, capture: true });

    global.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      onStart(e.clientX, e.clientY, e.target, false);
    }, { passive: true, capture: true });
    global.addEventListener("pointermove", (e) => {
      if (!tracking || e.pointerType === "touch") return;
      lastX = e.clientX;
      lastY = e.clientY;
      const dx = Math.abs(lastX - startX);
      const dy = Math.abs(lastY - startY);
      if ((mode !== "center" && (dx > 10 || dy > 10)) || (mode === "center" && dx > 20 && dx > dy * 1.4)) {
        try { global.getSelection?.()?.removeAllRanges?.(); } catch {}
      }
    }, { passive: true, capture: true });
    global.addEventListener("pointerup", (e) => {
      if (e.pointerType === "touch") return;
      onEnd(e.clientX, e.clientY);
    }, { passive: true, capture: true });
    global.addEventListener("pointercancel", (e) => {
      if (e.pointerType === "touch" || !tracking) return;
      onEnd(lastX, lastY);
    }, { passive: true, capture: true });
  }

  function getSmartBackTarget(path) {
    if (!path || path === "/" || path === "/vitrin") return null;
    if (path.startsWith("/cihaz/")) return { href: "/cihaz", label: "← Cihazlar" };
    if (path.startsWith("/studyo/")) return { href: "/studyo", label: "← Stüdyo" };
    if (path.startsWith("/akademi/") || path.startsWith("/arge/") || path.startsWith("/analiz/") || path.startsWith("/sunum/")) {
      return { href: "/akademi", label: "← Akademi" };
    }
    if (path === "/gelisim/karsilastirma") return { href: "/gelisim", label: "← Gelişim" };
    if (path === "/frekanslar/egri") return { href: "/frekanslar", label: "← 11 Frekans" };
    if (path.startsWith("/kalibrasyon/") || path === "/frekanslar" || path === "/gelisim" || path.startsWith("/gelisim/")) {
      return { href: "/kalibrasyon", label: "← Kalibrasyon" };
    }
    if (path === "/yorumlar/yaz") return { href: "/yorumlar", label: "← Yorumlar" };
    if (path === "/admin/uye-ekle") return { href: "/admin/uyeler", label: "← Üyeler" };
    if (path.startsWith("/kasa/")) return { href: "/kasa", label: "← Kasa" };
    if (path.startsWith("/ayarlar/") || path === "/ayarlar" || path.startsWith("/lisans/") || path === "/lisans" ||
        path === "/tanitim" || path === "/yorumlar" || path === "/yasal" || path.startsWith("/profil") ||
        path.startsWith("/admin/") || path === "/admin" || path === "/kasa") {
      return { href: "/sistem", label: "← Sistem" };
    }
    return { href: "/", label: "← Ana Sayfa" };
  }

  function mountCommandLcd() {
    if (document.getElementById("sudInstrumentLcd")) return;
    const pNow = curPath();
    if (pNow === "/" || pNow === "/vitrin") {
      document.documentElement.setAttribute("data-sud-home", "1");
    }
    document.documentElement.setAttribute("data-show-profile-badge", isProfileBadgeShown() ? "1" : "0");
    isKonsol = pNow === "/konsol" || pNow === "/konsol/tumu" || document.body?.dataset?.sudConsolePage === "1";
    document.documentElement.setAttribute("data-sud-lcd", "1");

    const curTheme = document.documentElement.getAttribute("data-theme") || "panel";
    const backInfo = getSmartBackTarget(pNow);
    const backHtml = backInfo ? `<a class="sud-v3-back" href="${backInfo.href}">${backInfo.label}</a>` : "";
    const curLangCode = (global.SudI18n?.getLang?.() || localStorage.getItem("sudeloji_lang") || "tr").toUpperCase();
    const ACOUSTIC_SPL_PATHS = new Set([
      "/cihaz/ac40", "/cihaz/konusma", "/cihaz/ling6", "/cihaz/vokoder", "/cihaz/rt60",
      "/cihaz/hood", "/cihaz/rgdt", "/cihaz/snr", "/cihaz/tinnitus", "/cihaz/timpanometri",
      "/cihaz/oae", "/cihaz/sisi", "/cihaz/hit",
      "/cihaz/assr", "/cihaz/rem-fit", "/cihaz/vemp", "/cihaz/capd", "/cihaz/ten",
      "/kalibrasyon", "/kalibrasyon/ortam", "/oda", "/konsol",
    ]);
    const showSplWidget = ACOUSTIC_SPL_PATHS.has(pNow);
    const splHtml = showSplWidget ? `
          <button type="button" class="sud-v3-pill sud-v3-spl" id="sudLcdSplWidget" data-no-translate="1" aria-pressed="false" aria-label="Canlı Ortam Gürültüsü Ölçer (dBA / SPL)">
            <span class="sud-spl-vu" id="sudLcdVuBars" aria-hidden="true">${Array.from({ length: 10 }, (_, idx) => `<i class="sud-lcd-vu-seg${idx < 2 ? " on-ok" : ""}"></i>`).join("")}</span>
            <span class="sud-v3-spl-txt" id="sudLcdSplTxt">SPL</span>
          </button>` : "";

    // 1) Tek 42px Sade Medikal Ust Bar (#sudInstrumentLcd)
    const lcd = document.createElement("header");
    lcd.id = "sudInstrumentLcd";
    lcd.setAttribute("aria-label", "Sudeloji Medikal Üst Çubuk");
    lcd.innerHTML = `
      <div class="sud-v3-bar">
        <div class="sud-v3-left">
          <button type="button" class="sud-v3-pill is-primary is-icon-only" id="sudLcdDeckBtn" data-no-translate="1" aria-label="Menü" aria-expanded="false">${HAMBURGER_SVG}</button>
          ${backHtml}
          <a class="sud-v3-brand" href="/" aria-label="Sudeloji Ana Sayfa">
            <img src="/static/img/logo_sudeloji.png?v=logo9" alt="Sudeloji" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='/static/img/sudeloji_koklea.svg?v=logo9';}" />
            <span class="sud-v3-brand-name" data-no-translate="1">Sudeloji</span>
          </a>
          <span class="sud-v3-devnav" id="sudV3DevNav" role="group" aria-label="Cihazlar Arası Geçiş">
            <button type="button" class="sud-v3-navbtn" id="sudLcdPrevDeviceBtn" data-no-translate="1" aria-label="Önceki Cihaz">${PREV_CHEVRON_SVG}</button>
            <span class="sud-v3-sym-slot" id="sudV3PageSymSlot" aria-hidden="true"></span>
            <button type="button" class="sud-v3-navbtn" id="sudLcdNextDeviceBtn" data-no-translate="1" aria-label="Sonraki Cihaz">${NEXT_CHEVRON_SVG}</button>
          </span>
          <span class="sud-v3-sep" aria-hidden="true"></span>
          <span class="sud-v3-title" id="sudLcdV3Title">Sudeloji</span>
          <span class="sud-v3-code" id="sudLcdUnitCode" data-no-translate="1">SUD-OS</span>
          <span class="sud-v3-owner" id="sudLcdOwnerTag" data-no-translate="1" hidden></span>
        </div>
        <span class="sud-v3-mbreak" aria-hidden="true"></span>
        <div class="sud-v3-right">
          <select class="sud-v3-role-sel" id="sudLcdRoleSel" data-no-translate="1" aria-label="Kullanıcı Rolü ve Arayüz Modu">
            ${UI_ROLES.map((r) => `<option value="${r.id}">${r.label}</option>`).join("")}
          </select>
          <div class="sud-v3-theme-seg" id="sudLcdThemeSeg" role="group" aria-label="Tema Seçimi">
            <button type="button" class="sud-v3-theme-btn" data-lcd-th="light">Aydınlık</button>
            <button type="button" class="sud-v3-theme-btn" data-lcd-th="dark">Karanlık</button>
            <button type="button" class="sud-v3-theme-btn" data-lcd-th="pediatric">Pediatrik</button>
          </div>
          <button type="button" class="sud-v3-pill sud-v3-reading-btn" id="sudLcdReadingBtn" data-sud-reading-toggle="1" data-no-translate="1" aria-expanded="false" title="NexTR Proje Fihristi / Rehberi">${BOOK_SVG}<span>Fihrist</span></button>
          ${splHtml}
          <a class="sud-v3-pill is-cal-wn" id="sudLcdCalTag" href="/kalibrasyon" aria-label="Kalibrasyon Durumu"><span class="sud-v3-dot"></span><span class="sud-v3-cal-txt">Referans</span></a>
          <button type="button" class="sud-v3-pill is-icon-only" id="sudLcdSpeakBtn" data-no-translate="1" aria-label="Sesli Rehber Aç veya Sustur">${SPEAKER_OFF_SVG}</button>
          <button type="button" class="sud-v3-pill is-icon-only" id="sudLcdAuthBtn" data-no-translate="1" aria-label="Oturum ve Çıkış">${AUTH_SVG}</button>
          <button type="button" class="sud-v3-pill is-icon-only" id="sudLcdPhysRefBtn" data-no-translate="1" title="Fiziksel Cihazı Gör" aria-label="Fiziksel Cihazı Gör">${PHYS_CAM_SVG}</button>
          <button type="button" class="sud-v3-pill is-icon-only" id="sudLcd3dBtn" data-no-translate="1" title="3B Simülasyon" aria-label="3B Simülasyon">${CUBE_3D_LCD_SVG}</button>
          <button type="button" class="sud-v3-pill is-icon-only" id="sudLcdHelpBtn" data-no-translate="1" aria-label="Sayfa Rehberi ve Bilgi">${HELP_SVG}</button>
          <button type="button" class="sud-v3-pill" id="sudLcdAiOpenBtn" data-no-translate="1" aria-label="Maestro AI Paneli">${AI_NODE_SVG}<span>AI</span></button>
        </div>
      </div>
    `;

    // 2) Sade Minimal 7-Rota Medikal Cekmecesi (#sudCommandDeck)
    const backdrop = document.createElement("div");
    backdrop.id = "sudCommandBackdrop";

    const deck = document.createElement("section");
    deck.id = "sudCommandDeck";
    deck.setAttribute("aria-label", "Sudeloji Hızlı Menü");

    const themeHtml = THEMES.map(
      (th) => `<button type="button" class="sud-deck-btn is-tool${th.id === curTheme ? " active" : ""}" data-deck-th="${th.id}">${th.label}</button>`
    ).join("");

    const V3_MENU_ROUTES = [
      { id: "home",    href: "/",            label: "Ana Sayfa",             svg: MAIN_MODULES[0].svg },
      { id: "k2",      href: "/cihaz",       label: "Klinik Cihazlar",       svg: MAIN_MODULES[4].svg },
      { id: "control", href: "/studyo",      label: "Oyun Stüdyosu",         svg: MAIN_MODULES[2].svg },
      { id: "setup",   href: "/oda",         label: "Vaka & QR Odası",       svg: MAIN_MODULES[1].svg },
      { id: "akademi", href: "/akademi",     label: "Akademi & Ar-Ge",       svg: SYS_PAGES[5].svg },
      { id: "cal",     href: "/kalibrasyon", label: "Kalibrasyon & Gelişim", svg: SYS_PAGES[1].svg },
      { id: "sistem",  href: "/sistem",      label: "Sistem & Platform",     svg: SYS_PAGES[0].svg },
    ];

    const menuHtml = V3_MENU_ROUTES.map((m) =>
      `<a class="sud-deck-btn" href="${m.href}" data-deck-mod="${m.id}">${m.svg}<span>${m.label}</span></a>`
    ).join("");

    deck.innerHTML = `
      <div class="sud-deck-row is-top" style="justify-content:space-between;width:100%;">
        <strong style="font-size:13px;">Sudeloji Menü</strong>
        <div class="sud-deck-row">
          <button type="button" class="sud-deck-btn is-tool" id="sudDeckFsBtn">⛶ F11</button>
          <button type="button" class="sud-deck-btn is-tool" id="sudDeckCloseBtn">✕</button>
        </div>
      </div>

      <div class="sud-deck-row">${themeHtml}</div>

      <div class="sud-deck-grid">
        ${menuHtml}
      </div>

      <div class="sud-deck-row" style="justify-content:space-between;padding-top:4px;border-top:1px solid rgba(148,163,184,0.16);flex-wrap:wrap;">
        <a class="sud-deck-btn is-tool" href="/ayarlar/dil">${GLOBE_SVG}<span>Dil &amp; Paket</span></a>
        <button type="button" class="sud-deck-btn is-tool" id="sudDeckUserBtn">👤 Profil &amp; Rol</button>
        <button type="button" class="sud-deck-btn is-tool" id="sudDeckInstallBtn" data-sud-install-btn="1">📲 Uygulama Kur</button>
      </div>
    `;

    // 3) Yalnızca Ana Sayfada Gorunen Tek Ince Alt Serit (#sudBottomRail)
    const rail = document.createElement("div");
    rail.id = "sudBottomRail";
    rail.innerHTML = `
      <span>SUDELOJİ · KLİNİK ODYOLOJİ &amp; REHABİLİTASYON PLATFORMU</span>
      <span data-sud-privacy-person="1">BAŞKENT ÜNİVERSİTESİ ODYOLOJİ · Ümit CENGİZ &amp; Ody. Öğr. Sude CENĞİZ · © 2026</span>
    `;

    const toast = document.createElement("div");
    toast.id = "sudSwipeToast";

    document.body.appendChild(lcd);
    document.body.appendChild(backdrop);
    document.body.appendChild(deck);
    if (pNow === "/" || pNow === "/vitrin") {
      document.body.appendChild(rail);
    }
    document.body.appendChild(toast);
    mountTopSpeechWaveBar();

    // Olay Baglantilari
    document.getElementById("sudLcdDeckBtn")?.addEventListener("click", () => setDeckOpen(!deckOpen));
    document.getElementById("sudLcdSplWidget")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleHeaderSplMonitor();
    });
    global.addEventListener("sudeloji:lang-changed", (e) => {
      const titleEl = document.getElementById("sudLcdV3Title");
      if (titleEl) setTranslatableText(titleEl, titleEl.dataset.sudSrcText || titleEl.textContent);
      const calTxtEl = document.querySelector("#sudLcdCalTag .sud-v3-cal-txt");
      if (calTxtEl) setTranslatableText(calTxtEl, calTxtEl.dataset.sudSrcText || calTxtEl.textContent);
      if (!e?.detail?.userInitiated) return;
      global.clearTimeout(langRespeakTimer);
      stopLcdSpeech();
      try { global.SudI18n?.stopSpeaking?.(); } catch {}
      if (isSpeakerEnabled()) {
        langRespeakTimer = global.setTimeout(() => {
          const composed = global.SudMaestroCoach?.composeStepSpeech?.("intro");
          const t = computeLiveTelemetry();
          const spoken = composed || lastSpokenText || lastMaestroMsg || MAESTRO_HINTS[t.hintKey] || document.getElementById("sudLcdV3Title")?.textContent || "Sudeloji";
          speakForced(spoken, MAESTRO_HINTS[t.hintKey] ? { mode: "static", packKey: MAESTRO_HINTS[t.hintKey] } : { mode: "auto" });
        }, 320);
      }
    });
    backdrop.addEventListener("click", () => setDeckOpen(false));
    document.getElementById("sudDeckCloseBtn")?.addEventListener("click", () => setDeckOpen(false));

    document.getElementById("sudLcdPrevDeviceBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = DEVICE_CYCLE.indexOf(pNow);
      if (idx !== -1) {
        const prevHref = DEVICE_CYCLE[(idx - 1 + DEVICE_CYCLE.length) % DEVICE_CYCLE.length];
        global.location.assign(prevHref);
        return;
      }
      stepContext(-1);
    });
    document.getElementById("sudLcdNextDeviceBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = DEVICE_CYCLE.indexOf(pNow);
      if (idx !== -1) {
        const nextHref = DEVICE_CYCLE[(idx + 1) % DEVICE_CYCLE.length];
        global.location.assign(nextHref);
        return;
      }
      stepContext(1);
    });

    function openPageInfoModal() {
      const prevOv = document.getElementById("sudPageInfoOverlay");
      if (prevOv) { prevOv.remove(); return; }
      const guide = global.SudMaestroCoach?.getActiveGuide?.();
      const titleTxt = document.getElementById("sudLcdV3Title")?.textContent || "Sudeloji";
      const hintTxt = MAESTRO_HINTS[guide?.key || pNow] || MAESTRO_HINTS[pNow] || "Klinik işlem ve simülasyon ekranı.";
      const stepsHtml = (guide?.steps || []).map((st, idx) => `
        <div class="sud-pinfo-step">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong>${idx + 1}. ${String(st.label || "")}</strong>
            ${idx === guide.idx ? '<span class="sud-v3-code">Aktif Adım</span>' : ""}
          </div>
          <div><strong>Ne yapmalı:</strong> ${String(st.action || "")}</div>
          <div style="opacity:0.82;margin-top:3px;"><strong>Neden:</strong> ${String(st.why || "")}</div>
        </div>
      `).join("");

      const ov = document.createElement("div");
      ov.id = "sudPageInfoOverlay";
      ov.innerHTML = `
        <div class="sud-pinfo-dialog" role="dialog" aria-modal="true" aria-label="Sayfa Rehberi ve Bilgi">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:1px solid rgba(148,163,184,0.22);padding-bottom:8px;">
            <div>
              <strong style="font-size:15px;">ℹ️ ${titleTxt} — Klinik Rehber &amp; Bilgi</strong>
              <div style="font-size:11.5px;opacity:0.82;margin-top:2px;">${hintTxt}</div>
            </div>
            <button type="button" class="sud-v3-pill" id="sudPinfoCloseBtn">✕ Kapat</button>
          </div>
          <div style="display:grid;gap:8px;">${stepsHtml || `<div class="sud-pinfo-step">${hintTxt}</div>`}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.2);">
            <span style="font-size:11px;opacity:0.78;">Kısayollar: Alt+Sol/Sağ (Sayfa), Space (Ton), ↑/↓ (±5 dB), ←/→ (Hz)</span>
            <button type="button" class="sud-v3-pill is-primary" id="sudPinfoSpeakBtn">🔊 Adımları Seslendir</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      ov.querySelector("#sudPinfoCloseBtn")?.addEventListener("click", () => ov.remove());
      ov.addEventListener("click", (ev) => { if (ev.target === ov) ov.remove(); });
      ov.querySelector("#sudPinfoSpeakBtn")?.addEventListener("click", () => {
        const msg = global.SudMaestroCoach?.composeStepSpeech?.("detail") || hintTxt;
        speakForced(msg);
      });
    }

    document.getElementById("sudLcdHelpBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openPageInfoModal();
    });

    function refreshOwnerAndAuthState() {
      const ownerEl = document.getElementById("sudLcdOwnerTag");
      const authBtn = document.getElementById("sudLcdAuthBtn");
      const showBadge = isProfileBadgeShown();
      document.documentElement.setAttribute("data-show-profile-badge", showBadge ? "1" : "0");
      const loggedOut = (() => { try { return localStorage.getItem(LOGOUT_PREF_KEY) === "1"; } catch { return false; } })();
      const applyDisplay = (instName, personName, hasActiveSession) => {
        const isLogged = !loggedOut && Boolean(hasActiveSession || instName || personName);
        const label = instName || personName || "";
        if (ownerEl) {
          if (showBadge && isLogged && label) {
            ownerEl.hidden = false;
            ownerEl.textContent = label;
            ownerEl.title = instName ? `Kurumsal Lisans: ${instName}` : `Oturum Sahibi: ${personName}`;
          } else {
            ownerEl.hidden = false;
            ownerEl.textContent = "Klinik Uygulayıcı";
            ownerEl.title = "Standart Klinik Uygulayıcı";
          }
        }
        if (authBtn) {
          authBtn.classList.toggle("is-auth-on", isLogged);
          authBtn.classList.toggle("is-selected", isLogged);
          authBtn.setAttribute("aria-label", isLogged ? "Oturum Açık — Çıkış" : "Oturum Kapalı — Giriş");
          authBtn.removeAttribute("title");
        }
      };

      const bodyOwner = (
        document.getElementById("audiologistName")?.value ||
        document.getElementById("hdrAudiologist")?.textContent ||
        (showBadge ? document.body?.dataset?.ownerName : "") ||
        localStorage.getItem("sudeloji_user_name") ||
        (showBadge ? "Ody. Öğr. Sude CENĞİZ" : "Klinik Uygulayıcı")
      ).trim();
      applyDisplay("", bodyOwner, Boolean(bodyOwner));
      fetch("/api/license/status")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d) return;
          const h = d.holder || d.student || {};
          const inst = String(h.institution || h.org_name || d.org_pool_id || "").trim();
          const person = String(h.full_name || h.name || bodyOwner || "").trim();
          const active = d.status === "active" || d.status === "trial_full" || Boolean(person || inst);
          applyDisplay(inst, person, active);
        })
        .catch(() => {});
    }

    document.getElementById("sudLcdAuthBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const loggedOut = (() => { try { return localStorage.getItem(LOGOUT_PREF_KEY) === "1"; } catch { return false; } })();
      if (!loggedOut) {
        try { localStorage.setItem(LOGOUT_PREF_KEY, "1"); } catch {}
        refreshOwnerAndAuthState();
        showToast("Oturum kapatıldı — giriş için tekrar tıklayın.");
      } else {
        try { localStorage.removeItem(LOGOUT_PREF_KEY); } catch {}
        refreshOwnerAndAuthState();
        showToast("Oturum yeniden açıldı.");
      }
    });
    refreshOwnerAndAuthState();

    document.getElementById("sudLcdAiOpenBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleSideDrawer("right");
    });
    document.getElementById("sudLcdPhysRefBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openPhysicalDeviceRef();
    });
    document.getElementById("sudLcd3dBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      open3dSimConsole();
    });
    document.getElementById("sudLcdSpeakBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = setSpeakerEnabled(!isSpeakerEnabled());
      if (next) {
        const composed = global.SudMaestroCoach?.composeStepSpeech?.("intro");
        const t = computeLiveTelemetry();
        const spoken = composed || lastMaestroMsg || MAESTRO_HINTS[t.hintKey] || document.getElementById("sudLcdV3Title")?.textContent || "Sudeloji";
        speakForced(spoken, MAESTRO_HINTS[t.hintKey] ? { mode: "static", packKey: MAESTRO_HINTS[t.hintKey] } : { mode: "auto" });
      }
    });
    syncTopTogglePills();
    if (isAiOpenPreferred()) {
      global.setTimeout(() => toggleSideDrawer("right", true), 220);
      global.setTimeout(() => {
        if (isAiOpenPreferred()) toggleSideDrawer("right", true);
      }, 650);
    }
    if (isSpeakerEnabled()) {
      speechMuted = false;
      syncTopTogglePills();
      const autoSpeakPage = () => {
        if (!isSpeakerEnabled()) return;
        const composed = global.SudMaestroCoach?.composeStepSpeech?.("intro");
        const t = computeLiveTelemetry();
        const spoken = composed || lastMaestroMsg || MAESTRO_HINTS[t.hintKey] || document.getElementById("sudLcdV3Title")?.textContent || "";
        if (spoken) speakForced(spoken, MAESTRO_HINTS[t.hintKey] ? { mode: "static", packKey: MAESTRO_HINTS[t.hintKey] } : { mode: "auto" });
      };
      global.setTimeout(autoSpeakPage, 460);
      // Tarayici ilk tiklama oncesi sesi engellerse ilk dokunusta otomatik devam et
      const unlockPending = () => {
        if (pendingAutoSpeakText && isSpeakerEnabled()) {
          const t = pendingAutoSpeakText;
          pendingAutoSpeakText = "";
          speakForced(t);
        }
        document.removeEventListener("pointerdown", unlockPending, true);
        document.removeEventListener("keydown", unlockPending, true);
      };
      document.addEventListener("pointerdown", unlockPending, true);
      document.addEventListener("keydown", unlockPending, true);
    }

    deck.querySelectorAll("[data-deck-th]").forEach((b) => {
      b.addEventListener("click", () => applyThemeAll(b.dataset.deckTh));
    });
    lcd.querySelectorAll(".sud-v3-theme-btn[data-lcd-th]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        applyThemeAll(b.dataset.lcdTh);
      });
    });
    syncThemeSegUI(curTheme);
    try { document.documentElement.removeAttribute("data-reading-mode"); } catch {}
    lcd.querySelector("#sudLcdReadingBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleNextrFihristModal();
    });
    const roleSel = lcd.querySelector("#sudLcdRoleSel");
    if (roleSel) {
      roleSel.value = getStoredUiRole();
      roleSel.addEventListener("change", () => {
        const nextRole = roleSel.value;
        if (global.SudEdgeShell && typeof global.SudEdgeShell.applyUiRoleMode === "function") {
          global.SudEdgeShell.applyUiRoleMode(nextRole, { applyPreset: true });
        } else {
          const fbMap = {
            klasik:    { id: "klasik",    theme: "panel",     view: "kartlar",  focus: "0", k1Mode: "card" },
            klinisyen: { id: "klinisyen", theme: "light",     view: "fihrist",  focus: "1", k1Mode: "clinician" },
            pediatri:  { id: "pediatri",  theme: "pediatric", view: "fihrist",  focus: "1", k1Mode: "card" },
            muhendis:  { id: "muhendis",  theme: "dark",      view: "split3d",  focus: "0", k1Mode: "clinician" },
            ogrenci:   { id: "ogrenci",   theme: "academy",   view: "akademi",  focus: "1", k1Mode: "card" },
          };
          const pr = fbMap[nextRole] || fbMap.klinisyen;
          try {
            localStorage.setItem("sudeloji_ui_role_mode", pr.id);
            localStorage.setItem("sudeloji_view_mode", pr.view);
            localStorage.setItem("sudeloji_focus_mode", pr.focus);
            localStorage.setItem("sudeloji_k1_view_mode_v1", pr.k1Mode);
          } catch {}
          document.documentElement.setAttribute("data-ui-role", pr.id);
          applyThemeAll(pr.theme);
          try { global.dispatchEvent(new CustomEvent("sudeloji:role-mode-changed", { detail: { mode: pr.id, preset: pr, applyPreset: true } })); } catch {}
        }
      });
      global.addEventListener("sudeloji:role-mode-changed", (e) => {
        const m = e?.detail?.mode || getStoredUiRole();
        if (roleSel.value !== m) roleSel.value = m;
        syncThemeSegUI();
      });
      global.addEventListener("sudeloji:theme-changed", (e) => {
        syncThemeSegUI(e?.detail?.theme);
      });
    }
    global.addEventListener("sudeloji:profile-badge-changed", refreshOwnerAndAuthState);
    document.getElementById("sudDeckFsBtn")?.addEventListener("click", () => { toggleFullscreen(); setDeckOpen(false); });
    document.getElementById("sudDeckUserBtn")?.addEventListener("click", () => { setDeckOpen(false); toggleSideDrawer("left", true); });
    document.getElementById("sudDeckPdfBtn")?.addEventListener("click", () => {
      setDeckOpen(false);
      if (global.SudClinicalReport && typeof global.SudClinicalReport.open === "function") {
        global.SudClinicalReport.open();
      } else {
        global.print();
      }
    });

    // Paket 3 (#28): Veliye Ozel K1 Ev Odevi QR Karti
    function ensureQrLib(cb) {
      if (global.SudelojiQR) { cb(); return; }
      const s = document.createElement("script");
      s.src = "/static/js/core/qr_svg.js?v=v72";
      s.onload = () => cb();
      s.onerror = () => cb();
      document.head.appendChild(s);
    }

    function openParentHomeworkQrModal() {
      let ov = document.getElementById("sudHwQrOverlay");
      if (!ov) {
        ov = document.createElement("div");
        ov.id = "sudHwQrOverlay";
        ov.style.cssText = "position:fixed;inset:0;z-index:99995;background:#070c14;opacity:1;display:flex;align-items:center;justify-content:center;padding:16px;";
        ov.innerHTML = `
          <div style="width:min(560px,95vw);background:var(--som-bg,#151c26);border:1.5px solid var(--som-border,#334559);border-radius:14px;padding:16px;color:var(--som-ink,#f1f5f9);opacity:1;box-shadow:0 24px 64px rgba(0,0,0,0.84);">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:8px;margin-bottom:10px;">
              <div>
                <div style="font-size:10px;font-weight:800;color:#38bdf8;letter-spacing:.08em;text-transform:uppercase;">K1 Pediatrik Rehabilitasyon · Çevrimdışı QR</div>
                <h3 style="margin:2px 0 0;font-size:15px;">🏡 Veliye Özel K1 Ev Ödevi QR Kartı</h3>
              </div>
              <button type="button" id="hwQrClose" style="background:none;border:1px solid rgba(148,163,184,0.35);color:#f1f5f9;border-radius:6px;padding:3px 9px;cursor:pointer;">✕</button>
            </div>
            <div style="display:grid;grid-template-columns:1fr 165px;gap:12px;align-items:center;">
              <div style="display:flex;flex-direction:column;gap:7px;">
                <input id="hwChildCode" style="padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#1e293b;color:#f8fafc;font-size:12px;" value="VK-2026-001" placeholder="Anonim Vaka Kodu" />
                <select id="hwAgeGrp" style="padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#1e293b;color:#f8fafc;font-size:12px;">
                  <option value="2_4">2–4 Yaş · Temel Hayvan &amp; Çevre Sesleri (10 dk/gün)</option>
                  <option value="5_7" selected>5–7 Yaş · Eşleştirme + Sırayı Yakala (15 dk/gün)</option>
                  <option value="8_12">8–12 Yaş · Gürültüde Bul + Ritim Yankısı (15 dk/gün)</option>
                </select>
                <input id="hwNote" style="padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:#1e293b;color:#f8fafc;font-size:12px;" placeholder="Odyolog ev ödevi notu (örn. 4 kHz yüksek frekans odağı)" />
                <div style="display:flex;gap:6px;">
                  <button type="button" id="hwQrBuildBtn" style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid #38bdf8;background:rgba(14,165,233,0.2);color:#e0f2fe;font-weight:800;font-size:11.5px;cursor:pointer;">📲 QR Kartı Güncelle</button>
                  <button type="button" id="hwQrPrintBtn" style="padding:7px 10px;border-radius:8px;border:1px solid #10b981;background:rgba(16,185,129,0.2);color:#d1fae5;font-weight:800;font-size:11.5px;cursor:pointer;">🖨️ Yazdır</button>
                </div>
                <div id="hwQrMeta" style="font-size:10.5px;color:#94a3b8;">Veli bu QR kodu tabletle okuttuğunda K1 doğrudan hedeflenen oyun ve frekans bandıyla açılır.</div>
              </div>
              <div style="background:#fff;border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:165px;">
                <div id="hwQrMount"></div>
                <div style="font-size:9px;color:#0f172a;font-weight:800;margin-top:4px;">SUD-HW1 · KVKK YEREL</div>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(ov);
        ov.querySelector("#hwQrClose").addEventListener("click", () => { ov.style.display = "none"; });
        const buildHwQr = () => {
          let band = "Yüksek Frekans";
          try {
            const p = JSON.parse(localStorage.getItem("sudeloji_k1_ac40_priority_v1") || "null");
            if (p && p.bandLabel) band = p.bandLabel;
          } catch {}
          const code = ov.querySelector("#hwChildCode").value.trim() || "VK-2026-001";
          const age = ov.querySelector("#hwAgeGrp").value;
          const note = ov.querySelector("#hwNote").value.trim() || band;
          const url = `${global.location.origin}/studyo?age=${encodeURIComponent(age)}&vaka=${encodeURIComponent(code)}&hw=1`;
          const m = ov.querySelector("#hwQrMount");
          ensureQrLib(() => {
            if (global.SudelojiQR && typeof global.SudelojiQR.mount === "function") {
              m.innerHTML = "";
              global.SudelojiQR.mount(m, url, { size: 142, margin: 2 });
            } else {
              m.innerHTML = `<div style="font-size:10px;color:#0f172a;word-break:break-all;padding:6px;">${url}</div>`;
            }
          });
          ov.querySelector("#hwQrMeta").textContent = `✓ Vaka: ${code} · Hedef: ${note} · URL QR olarak hazırlandı.`;
        };
        ov.querySelector("#hwQrBuildBtn").addEventListener("click", buildHwQr);
        ov.querySelector("#hwQrPrintBtn").addEventListener("click", () => { global.print(); });
        buildHwQr();
      } else {
        ov.style.display = "flex";
      }
    }

    document.getElementById("sudDeckHwQrBtn")?.addEventListener("click", () => {
      setDeckOpen(false);
      openParentHomeworkQrModal();
    });

    // Paket 3 (#29): Coklu Dil (TR / EN) Arayuz Anahtari
    const LANG_KEY = "sudeloji_lang_v1";
    const EN_MAP = {
      "Ana Sayfa": "Home",
      "Oda & Kurulum": "Room & Setup",
      "K1 Rehabilitasyon": "K1 Pediatric Rehab",
      "Aile Sesi": "Family Voice",
      "K2 Cihazlar": "K2 Clinical",
      "K3 Gözlem": "K3 VRA & Gaze",
      "K4 Mercek": "K4 Acoustic Lens",
      "K5 Akademik": "K5 Academic",
      "K6 Kasa": "K6 Ledger",
      "Ayarlar": "Settings",
      "Kalibrasyon": "Calibration",
      "Frekanslar": "Frequencies",
      "Gelişim": "Progress",
      "Profil": "Profile",
      "Akademisyen & QR": "Faculty & QR",
      "Tanıtım": "Showcase",
      "Lisans & Fiyat": "Pricing",
      "Yorumlar ★": "Reviews ★",
      "Yasal & KVKK": "Legal & Privacy",
    };
    const TR_REV = Object.fromEntries(Object.entries(EN_MAP).map(([k, v]) => [v, k]));

    function applyLanguage(lang) {
      const target = lang === "en" ? "en" : "tr";
      document.documentElement.setAttribute("data-sud-lang", target);
      try { localStorage.setItem(LANG_KEY, target); } catch {}
      const btn = document.getElementById("sudLangToggleBtn");
      if (btn) btn.textContent = target === "en" ? "🌐 EN (TR)" : "🌐 TR / EN";
      document.querySelectorAll("#sudCommandDeck .sud-deck-btn span:last-child").forEach((sp) => {
        const cur = sp.textContent.trim();
        if (target === "en" && EN_MAP[cur]) sp.textContent = EN_MAP[cur];
        else if (target === "tr" && TR_REV[cur]) sp.textContent = TR_REV[cur];
      });
      const deckBtn = document.getElementById("sudLcdDeckBtn");
      if (deckBtn && !deckOpen) deckBtn.textContent = "☰ Menü";
    }

    document.getElementById("sudLangToggleBtn")?.addEventListener("click", () => {
      const cur = (localStorage.getItem(LANG_KEY) || "tr") === "en" ? "tr" : "en";
      applyLanguage(cur);
      showToast(cur === "en" ? "Interface Language: English" : "Arayüz Dili: Türkçe");
    });
    try { if (localStorage.getItem(LANG_KEY) === "en") applyLanguage("en"); } catch {}

    // Paket 3 (#30): 30 Saniyelik Etkilesimli "Ilk Kez Kullaniyorum" Rehber Turu
    const TOUR_STEPS = [
      { title: "1 / 5 · Ana Vitrin & 27 Klinik Cihaz", body: "Ana sayfadaki 12 bölüm kartıyla 27 klinik odyoloji cihazına (AC40, ABR, ASSR, REM-FIT, vHIT, Titan WBT, VEMP, CAPD, TEN vb.), K1 3B Hologram Stüdyoya ve Pasif Akustik Merceğe tek tıkla geçebilirsiniz." },
      { title: "2 / 5 · Tek Satır Üst Şasi & Rol Geçişi", body: "Üst kenardaki kulakçıktan Komut Panelini açarak Veli, Öğrenci, Akademisyen, Odyolog ve Admin rolleri arasında anında geçiş yapabilir; 30 günlük kalibrasyon LED durumunu izleyebilirsiniz." },
      { title: "3 / 5 · AC40 Klavye Kısayolları & TR-Matrix SNR-50", body: "AC40 ekranında Space (Ton), ↑/↓ (±5 dB), ←/→ (Hz) kısayolları, otomatik Plateau Guard maskeleme asistanı, Önce/Sonra odyogram karşılaştırması ve Türkçe Matrix gürültüde cümle testi hazırdır." },
      { title: "4 / 5 · K1 3B Hologram Kartlar & Veli QR", body: "K1 Çocuk Stüdyosu altın oranlı 3B hologram kartlar, 6 pediatrik oyun, 75 gerçek ses, 4 ikon stili ve Veli Ev Ödevi QR kartı ile hem ölçer hem öğretir." },
      { title: "5 / 5 · Akademisyen OSCE, PDF Rapor & %100 Yerel KVKK", body: "Akademisyen Modu ile QR öğrenci arşivi ve gizli OSCE pratik sınavı uygulayın; tek tıkla HES filigranlı A4 PDF rapor alın. Tüm hasta verileri yalnızca sizin cihazınızda saklanır!" },
    ];

    function openQuickTourModal() {
      let stepIdx = 0;
      let ov = document.getElementById("sudQuickTourOverlay");
      if (!ov) {
        ov = document.createElement("div");
        ov.id = "sudQuickTourOverlay";
        ov.style.cssText = "position:fixed;inset:0;z-index:99996;background:#070c14;opacity:1;display:flex;align-items:center;justify-content:center;padding:16px;";
        ov.innerHTML = `
          <div style="width:min(520px,94vw);background:var(--som-bg,#151c26);border:1.5px solid var(--som-border,#334559);border-radius:14px;padding:18px;color:var(--som-ink,#f1f5f9);opacity:1;box-shadow:0 24px 64px rgba(0,0,0,0.85);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="font-size:10.5px;font-weight:800;color:#38bdf8;letter-spacing:.08em;text-transform:uppercase;">🧭 30 Saniyelik Sudeloji Rehber Turu</span>
              <button type="button" id="tourCloseBtn" style="background:none;border:1px solid rgba(148,163,184,0.35);color:#f1f5f9;border-radius:6px;padding:2px 8px;cursor:pointer;">✕</button>
            </div>
            <h3 id="tourTitle" style="margin:0 0 8px;font-size:16px;color:#f8fafc;"></h3>
            <p id="tourBody" style="margin:0 0 14px;font-size:12.8px;line-height:1.55;color:#cbd5e1;"></p>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <button type="button" id="tourPrevBtn" style="padding:6px 12px;border-radius:8px;border:1px solid rgba(148,163,184,0.35);background:transparent;color:#e2e8f0;font-weight:700;cursor:pointer;">← Önceki</button>
              <div id="tourDots" style="display:flex;gap:5px;"></div>
              <button type="button" id="tourNextBtn" style="padding:6px 14px;border-radius:8px;border:1px solid #38bdf8;background:rgba(14,165,233,0.22);color:#e0f2fe;font-weight:800;cursor:pointer;">Sonraki →</button>
            </div>
          </div>
        `;
        document.body.appendChild(ov);
        ov.querySelector("#tourCloseBtn").addEventListener("click", () => { ov.style.display = "none"; });
        ov.querySelector("#tourPrevBtn").addEventListener("click", () => { if (stepIdx > 0) { stepIdx -= 1; renderTour(); } });
        ov.querySelector("#tourNextBtn").addEventListener("click", () => {
          if (stepIdx < TOUR_STEPS.length - 1) { stepIdx += 1; renderTour(); }
          else { ov.style.display = "none"; showToast("Rehber tur tamamlandı!"); }
        });
      }
      function renderTour() {
        const st = TOUR_STEPS[stepIdx];
        ov.querySelector("#tourTitle").textContent = st.title;
        ov.querySelector("#tourBody").textContent = st.body;
        ov.querySelector("#tourPrevBtn").disabled = stepIdx === 0;
        ov.querySelector("#tourNextBtn").textContent = stepIdx === TOUR_STEPS.length - 1 ? "✓ Başla" : "Sonraki →";
        ov.querySelector("#tourDots").innerHTML = TOUR_STEPS.map((_, i) =>
          `<span style="width:8px;height:8px;border-radius:50%;background:${i === stepIdx ? "#38bdf8" : "rgba(148,163,184,0.3)"};display:inline-block;"></span>`
        ).join("");
      }
      ov.style.display = "flex";
      renderTour();
    }

    document.getElementById("sudTourBtn")?.addEventListener("click", () => {
      setDeckOpen(false);
      openQuickTourModal();
    });

    document.getElementById("sudDeckSensorBtn")?.addEventListener("click", () => {
      setDeckOpen(false);
      if (global.SudTactileFX && typeof global.SudTactileFX.openPermissionHub === "function") {
        global.SudTactileFX.openPermissionHub();
      } else {
        showToast("Sensör & İzin Merkezi yükleniyor...");
      }
    });

    // PWA Kurulum, Mobil Responsive CSS, Medical v3 CSS & Çoklu Dil modullerini tum sayfalara otomatik yukle
    if (!document.querySelector('link[href*="sud_mobile_responsive.css"]')) {
      const ml = document.createElement("link");
      ml.rel = "stylesheet";
      ml.href = "/static/css/sud_mobile_responsive.css?v=v115";
      document.head.appendChild(ml);
    }
    if (!document.querySelector('link[href*="sud_medical_v3.css"]')) {
      const v3 = document.createElement("link");
      v3.rel = "stylesheet";
      v3.href = "/static/css/sud_medical_v3.css?v=v115";
      document.head.appendChild(v3);
    }
    if (!document.querySelector('link[href*="sud_card_engrave.css"]')) {
      const ceCss = document.createElement("link");
      ceCss.rel = "stylesheet";
      ceCss.href = "/static/css/sud_card_engrave.css?v=v102";
      document.head.appendChild(ceCss);
    }
    if (global.SudCardEngrave && typeof global.SudCardEngrave.mountPageSymbol === "function") {
      global.SudCardEngrave.mountPageSymbol();
    } else if (!document.querySelector('script[src*="sud_card_engrave.js"]')) {
      const ceJs = document.createElement("script");
      ceJs.src = "/static/js/core/sud_card_engrave.js?v=v115";
      ceJs.onload = () => global.SudCardEngrave?.mountPageSymbol?.();
      document.head.appendChild(ceJs);
    }
    if (!global.SudClinicalCommentary && !document.querySelector('script[src*="sud_clinical_commentary.js"]')) {
      const ccJs = document.createElement("script");
      ccJs.src = "/static/js/core/sud_clinical_commentary.js?v=v115";
      document.head.appendChild(ccJs);
    }

    const DEVICE_HARDWARE_SPEC = {
      "/cihaz/ac40":         { probe: false, multi: true,  text: "Gerekli Donanım: TDH-39 / ER-3A Kulaklık + B71 Kemik Vibratörü (ABG için)" },
      "/cihaz/konusma":      { probe: false, multi: true,  text: "Gerekli Donanım: Kalibre Kulaklık + Klinik Mikrofon (Canlı Ses / TTS)" },
      "/cihaz/ling6":        { probe: false, multi: false, text: "Gerekli Donanım: Serbest Saha Hoparlörü (1m/2m/3m) veya Kalibre Kulaklık" },
      "/cihaz/vokoder":      { probe: false, multi: false, text: "Gerekli Donanım: Geniş Bant Kulaklık veya Klinik Monitör Hoparlörü" },
      "/cihaz/rt60":         { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: Kalibre SPL Ölçüm Mikrofonu + Oda Hoparlörü gerekir" },
      "/cihaz/hood":         { probe: false, multi: true,  text: "Gerekli Donanım: Çift Kulak TDH-39/ER-3A + B71 Kemik Vibratörü (Kontra Maske)" },
      "/cihaz/rgdt":         { probe: false, multi: false, text: "Gerekli Donanım: Kalibre Hava Yolu Kulaklık (Binaural / Sağ-Sol)" },
      "/cihaz/snr":          { probe: false, multi: true,  text: "Gerekli Donanım: Çift Kulaklık veya Serbest Saha Ön + Arka Gürültü Hoparlörü" },
      "/cihaz/tinnitus":     { probe: false, multi: false, text: "Gerekli Donanım: Düşük Bozunumlu Referans Kulaklık (Eşleştirme & Notch)" },
      "/cihaz/timpanometri": { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: 226/1000 Hz İmmitans Prob + Hava Pompası + Kontra Kulaklık" },
      "/cihaz/oae":          { probe: true,  multi: false, text: "Sadece kulaklık yetmez: OAE Akustik Prob (Mikrofonlu + Çift Alıcı) & Kulak Ucu" },
      "/cihaz/abr":          { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: Yüzey EEG Elektrotları (Cz/M1/M2/Fpz) + ER-3A İnsert Prob" },
      "/cihaz/vestibuler":   { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: vHIT İvmeölçer Gözlüğü, VNG Kamera & Kalorik Su/Hava Ünitesi" },
      "/cihaz/sisi":         { probe: false, multi: true,  text: "Gerekli Donanım: Tek/Çift Kulaklık + Opsiyonel B71 Kemik Vibratörü" },
      "/cihaz/hit":          { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: IEC 60118 Akustik Test Kutusu + 2 cc Coupler + Ölçüm Mikrofonu" },
      "/cihaz/assr":         { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: Çoklu-Frekans ASSR EEG Elektrotları + ER-3A İnsert Kulaklık" },
      "/cihaz/rem-fit":      { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: Gerçek Kulak Prob Mikrofon Tüpü + Referans Mikrofon + ISTS Hoparlör" },
      "/cihaz/vemp":         { probe: true,  multi: true,  text: "Sadece kulaklık yetmez: SCM/Oküler Yüzey EMG Elektrotları + İnsert Prob / ECochG TM Elektrot" },
      "/cihaz/capd":         { probe: false, multi: true,  text: "Gerekli Donanım: İki Kanallı Dikotik Kalibre Kulaklık + Hastaya Özgü Yanıt Mikrofonu" },
      "/cihaz/ten":          { probe: false, multi: false, text: "Gerekli Donanım: TDH-39 / HDA-200 Kalibre Hava Yolu Kulaklık + Hasta Yanıt Butonu" },
    };
    const HW_PROBE_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h4l2-5 4 10 2-5h4"/><circle cx="19" cy="12" r="2"/></svg>';

    function mountDeviceHardwareStrip() {
      const p = curPath();
      const spec = DEVICE_HARDWARE_SPEC[p];
      const hostCard =
        document.querySelector("#view-k2.active .k2-panel.active .card:first-child") ||
        document.querySelector("#view-k2.active #k2SpeechPanelHost .sud-sp-pane.active > .card");
      if (!hostCard || !spec) return;
      hostCard.querySelectorAll(".sud-hw-req-strip").forEach((el) => el.remove());
      const h3 = hostCard.querySelector("h3");
      const strip = document.createElement("div");
      strip.className = "sud-hw-req-strip" + (spec.probe ? " is-probe" : spec.multi ? " is-multi" : "");
      strip.innerHTML = `${HW_PROBE_SVG}<span>${spec.text}</span>`;
      if (h3) h3.insertAdjacentElement("afterend", strip);
      else hostCard.prepend(strip);
    }

    function clearAllEdgeTabsAndCues() {
      document.querySelectorAll(".sud-edge-cue, .sud-edge-tab, .edge-tab, .sud-edge-tab-unified").forEach((el) => el.remove());
    }
    clearAllEdgeTabsAndCues();
    mountDeviceHardwareStrip();
    global.setTimeout(() => { clearAllEdgeTabsAndCues(); mountDeviceHardwareStrip(); }, 450);
    global.addEventListener("sudeloji:k2-tab", () => global.setTimeout(() => { clearAllEdgeTabsAndCues(); mountDeviceHardwareStrip(); }, 60));
    if (!global.SudI18n && !document.querySelector('script[src*="sud_i18n_online.js"]')) {
      const is = document.createElement("script");
      is.src = "/static/js/core/sud_i18n_online.js?v=v115";
      document.head.appendChild(is);
    }
    if (!global.SudOpakModal && !document.querySelector('script[src*="sud_opak_modal.js"]')) {
      const os = document.createElement("script");
      os.src = "/static/js/core/sud_opak_modal.js?v=v15";
      document.head.appendChild(os);
    }
    if (!global.__sudPwaInstallV75 && !document.querySelector('script[src*="sud_pwa_install.js"]')) {
      const ps = document.createElement("script");
      ps.src = "/static/js/core/sud_pwa_install.js?v=v115";
      ps.defer = true;
      document.head.appendChild(ps);
    }
    document.getElementById("sudDeckSplBtn")?.addEventListener("click", () => {
      const btn = document.getElementById("toggleSplBtn");
      if (btn) btn.click();
      else showToast("SPL ölçümü Konsol ekranında aktif edilir.");
    });
    document.getElementById("sudDeckKvkkBtn")?.addEventListener("click", () => {
      setDeckOpen(false);
      if (global.sudelojiShellMaestro && typeof global.sudelojiShellMaestro.openInfoModal === "function") {
        global.sudelojiShellMaestro.openInfoModal("contract");
        return;
      }
      const msg = "Sudeloji eğitim, akademik ödev sunumu ve işitsel rehabilitasyon destek prototipidir; MDR/CE tıbbi cihaz sertifikasına sahip değildir ve tanı amaçlı kullanılamaz. Tüm vaka verileri yalnızca yerel cihazda saklanır (KVKK).";
      if (global.SudOpakModal) global.SudOpakModal.alert(msg, { title: "KVKK & Resmi Medikal & Tıbbi Feragatname" });
    });
    document.getElementById("sudDeckContactBtn")?.addEventListener("click", () => {
      setDeckOpen(false);
      if (global.sudelojiShellMaestro && typeof global.sudelojiShellMaestro.openInfoModal === "function") {
        global.sudelojiShellMaestro.openInfoModal("contact");
        return;
      }
      const msg = "Sudeloji Odyoloji Platformu · Başkent Üniversitesi SBF Odyoloji · Web: https://odyoloji.nextr.tr · Üretici: Ümit CENGİZ & Gemini NEON";
      if (global.SudOpakModal) global.SudOpakModal.alert(msg, { title: "İletişim & Künye" });
    });

    // Modul tiklamalari (Konsolda anlik SPA gecisi, diger sayfalarda dogrudan URL)
    deck.querySelectorAll("[data-deck-mod]").forEach((a) => {
      a.addEventListener("click", (e) => {
        const view = a.dataset.deckView || "";
        const href = a.getAttribute("href") || "/";
        if (isKonsol && view) {
          const navBtn = document.querySelector(`.bottom-nav .nav-btn[data-view="${view}"]`);
          if (navBtn) {
            e.preventDefault();
            navBtn.click();
            setDeckOpen(false);
            scheduleSync();
            return;
          }
        }
        setDeckOpen(false);
        if (href === curPath()) e.preventDefault();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && deckOpen) setDeckOpen(false);
    });

    // Canli olaylar & HES yukleme
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || !d.device_hes) return;
        deviceHes = String(d.device_hes).replace(/^HES-SUD-/i, "");
        setTextIfChanged("sudLcdHesLbl", `HES ${deviceHes}`);
        setTextIfChanged("sudDeckHesBtn", `HES ${deviceHes}`);
      })
      .catch(() => {});

    global.addEventListener("sudeloji:view-changed", () => { lastMaestroMsg = ""; scheduleSync(); });
    global.addEventListener("sudeloji:k1-mounted", () => scheduleSync());
    global.addEventListener("sudeloji:k1-filter-changed", () => scheduleSync());
    global.addEventListener("sudeloji:spl-reading", (e) => updateLcdVu(e.detail || {}));
    global.addEventListener("sudeloji:maestro-note", (e) => {
      if (e.detail && e.detail.text) {
        lastMaestroMsg = String(e.detail.text);
        scheduleSync();
      }
    });
    document.addEventListener("click", scheduleSync, true);
    document.addEventListener("input", scheduleSync, true);
    document.addEventListener("change", scheduleSync, true);

    bindSwipeGestures();
    syncLcdAndDeck();
    global.setTimeout(syncLcdAndDeck, 350);
    global.setTimeout(() => {
      syncLcdAndDeck();
      if (global.SudViewportFit && typeof global.SudViewportFit.sync === "function") global.SudViewportFit.sync();
      if (global.SudEdgeShell && typeof global.SudEdgeShell.syncPinnedInsetsAndViewportFit === "function") {
        global.SudEdgeShell.syncPinnedInsetsAndViewportFit();
      }
    }, 650);
    global.setInterval(syncLcdAndDeck, 1200);
  }

  ensureGlobalAudioTap();
  installUniversalAudioTap(wakeOscilloscope);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountCommandLcd);
  } else {
    mountCommandLcd();
  }

  global.SudCommandLcd = {
    openDeck: () => setDeckOpen(true),
    closeDeck: () => setDeckOpen(false),
    toggleDeck: () => setDeckOpen(!deckOpen),
    stepContext,
    sync: syncLcdAndDeck,
    activateSpeechWave,
    setMaestroNote: (txt) => { lastMaestroMsg = String(txt || ""); syncLcdAndDeck(); },
    isSpeakerEnabled,
    setSpeakerEnabled,
    isAiOpenPreferred,
    setAiOpenPreferred,
    speakForced,
    speakDynamic: (text, opts = {}) => speakForced(text, { ...opts, mode: "dynamic" }),
    speakIfEnabled,
    stopSpeech: stopLcdSpeech,
    pauseSpeech,
    resumeSpeech,
    togglePauseSpeech,
    replaySpeech,
    isPaused: () => speechPaused,
  };
})(window);
