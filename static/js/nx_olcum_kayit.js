/* NexTR Sudeloji Ölçüm Kayıt, Lokal Adres, JSON/CSV Dışa Aktarma ve Google Drive Yedekleme Motoru */
(function (global) {
  "use strict";

  var KAYIT_ANAHTAR = "sud_olcum_kayitlari_v1";
  var AYAR_ANAHTAR = "sud_kayit_ayarlari_v1";
  var ESKI_ODYO_ANAHTAR = "sud_static_audiograms_v1";
  var AKTIF_VAKA_ANAHTAR = "sudeloji_active_case_v1";
  var VAKA_LISTE_ANAHTAR = "sud_static_cases_list_v1";
  var OTURUM_VAKA_ONAY_ANAHTAR = "sud_vaka_oturum_onay_v1";

  var PROFIL_ETIKET = {
    normal: "Normal / Tarama",
    isitmecihazi: "İşitme Cihazı",
    koklear_implant: "Koklear İmplant",
    bimodal: "Bimodal",
    diger: "Gözlem"
  };

  var VARSAYILAN_AYAR = {
    aktifVaka: "VK-2026-001",
    aktifVakaAd: "",
    aktifVakaYas: "",
    aktifVakaProfil: "",
    lokalAktif: false,
    lokalUrl: "http://127.0.0.1:5055/api/device-measurements",
    lokalKlasorAd: "",
    driveAktif: false,
    driveClientId: "",
    driveDosyaAd: "sudeloji_olcum_yedek.json",
    driveEmail: ""
  };

  var YASAKLI_MEDYA_ANAHTAR = {
    svg: 1, canvas: 1, graphic: 1, graphics: 1, image: 1,
    frame: 1, video: 1, photo: 1, snapshot: 1, data_url: 1,
    dataurl: 1, thumbnail: 1, screenshot: 1, blob: 1, png: 1, jpg: 1, webp: 1
  };

  function apiTabanBul() {
    var ham = "";
    try {
      ham = global.SUDELOJI_API_BASE || global.NexTR_API_BASE || global.localStorage.getItem("nx_odyoloji_api_url") || "";
    } catch (_) {}
    if (!ham && global.location) {
      var h = String(global.location.hostname || "").toLowerCase();
      var p = String(global.location.port || "");
      if ((h === "127.0.0.1" || h === "localhost") && p === "5055") {
        ham = global.location.origin;
      }
    }
    if (!ham) ham = "https://odyoloji-api.nextr.tr";
    return String(ham).replace(/\/+$/, "");
  }

  function safKopya(v, derinlik) {
    var d = derinlik || 0;
    if (d > 7 || v == null) return v;
    if (typeof v === "string") {
      var low = v.trim().toLowerCase();
      if (low.indexOf("data:image/") === 0 || low.slice(0, 64).indexOf("<svg") !== -1) return "";
      return v;
    }
    if (typeof v !== "object") return v;
    if (Array.isArray(v)) {
      return v.map(function (x) { return safKopya(x, d + 1); });
    }
    var out = {};
    for (var k in v) {
      if (!Object.prototype.hasOwnProperty.call(v, k)) continue;
      if (YASAKLI_MEDYA_ANAHTAR[String(k).toLowerCase()]) continue;
      out[k] = safKopya(v[k], d + 1);
    }
    return out;
  }

  var secilenKlasorTutucu = null;
  var gsiToken = null;
  var oturumKayitIdMap = {};

  function kopya(o) {
    try { return JSON.parse(JSON.stringify(o)); } catch (_) { return {}; }
  }

  function vakaKoduTemizle(kod) {
    return String(kod || "").trim().toUpperCase();
  }

  function urlVakaKoduAl() {
    try {
      if (!global.location || !global.location.search) return "";
      var sp = new URLSearchParams(global.location.search);
      return vakaKoduTemizle(sp.get("vaka") || sp.get("code") || "");
    } catch (_) {
      return "";
    }
  }

  function yerelVakaListesiOku() {
    var harita = {};
    var sirali = [];
    function ekle(item) {
      if (!item) return;
      var k = vakaKoduTemizle(item.case_code || item.vaka);
      if (!k) return;
      var mevcut = harita[k];
      if (!mevcut) {
        mevcut = {
          case_code: k,
          patient_full_name: String(item.patient_full_name || item.ad || "").trim(),
          age_months: item.age_months || item.yas || "",
          device_type: String(item.device_type || item.profil || "normal").trim(),
          guardian_name: String(item.guardian_name || "").trim(),
          notes: String(item.notes || "").trim()
        };
        harita[k] = mevcut;
        sirali.push(mevcut);
      } else {
        if (!mevcut.patient_full_name && (item.patient_full_name || item.ad)) {
          mevcut.patient_full_name = String(item.patient_full_name || item.ad).trim();
        }
        if (!mevcut.age_months && (item.age_months || item.yas)) {
          mevcut.age_months = item.age_months || item.yas;
        }
        if ((!mevcut.device_type || mevcut.device_type === "normal") && (item.device_type || item.profil)) {
          mevcut.device_type = String(item.device_type || item.profil).trim();
        }
      }
    }
    try {
      var raw = global.localStorage.getItem(VAKA_LISTE_ANAHTAR);
      var arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) arr.forEach(ekle);
    } catch (_) {}
    var olcumler = listele();
    for (var i = 0; i < olcumler.length; i++) {
      if (olcumler[i] && olcumler[i].vaka) ekle({ case_code: olcumler[i].vaka });
    }
    if (!harita[VARSAYILAN_AYAR.aktifVaka]) {
      ekle({ case_code: VARSAYILAN_AYAR.aktifVaka, patient_full_name: "Örnek Vaka", device_type: "normal" });
    }
    return sirali;
  }

  function vakaBilgisiBul(kod) {
    var k = vakaKoduTemizle(kod);
    if (!k) return null;
    var liste = yerelVakaListesiOku();
    for (var i = 0; i < liste.length; i++) {
      if (liste[i].case_code === k) return liste[i];
    }
    return null;
  }

  function ayarlariOku() {
    var obj = kopya(VARSAYILAN_AYAR);
    try {
      var raw = global.localStorage.getItem(AYAR_ANAHTAR);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          for (var k in p) {
            if (Object.prototype.hasOwnProperty.call(p, k)) obj[k] = p[k];
          }
        }
      }
    } catch (_) {}
    var urlKod = urlVakaKoduAl();
    var seciliKod = "";
    try { seciliKod = vakaKoduTemizle(global.localStorage.getItem(AKTIF_VAKA_ANAHTAR) || ""); } catch (_) {}
    if (urlKod) {
      obj.aktifVaka = urlKod;
      try {
        global.localStorage.setItem(AKTIF_VAKA_ANAHTAR, urlKod);
        global.sessionStorage.setItem(OTURUM_VAKA_ONAY_ANAHTAR, urlKod);
      } catch (_) {}
    } else if (seciliKod && (!obj.aktifVaka || obj.aktifVaka === VARSAYILAN_AYAR.aktifVaka || vakaKoduTemizle(obj.aktifVaka) !== seciliKod)) {
      obj.aktifVaka = seciliKod;
    }
    if (!obj.aktifVaka) obj.aktifVaka = VARSAYILAN_AYAR.aktifVaka;
    obj.aktifVaka = vakaKoduTemizle(obj.aktifVaka);
    var eslesen = vakaBilgisiBul(obj.aktifVaka);
    if (eslesen) {
      if (!obj.aktifVakaAd && eslesen.patient_full_name) obj.aktifVakaAd = eslesen.patient_full_name;
      if (!obj.aktifVakaYas && eslesen.age_months) obj.aktifVakaYas = String(eslesen.age_months);
      if (!obj.aktifVakaProfil && eslesen.device_type) obj.aktifVakaProfil = eslesen.device_type;
    }
    if (!obj.lokalUrl) obj.lokalUrl = VARSAYILAN_AYAR.lokalUrl;
    if (!obj.driveDosyaAd) obj.driveDosyaAd = VARSAYILAN_AYAR.driveDosyaAd;
    return obj;
  }

  function ayarlariKaydet(yeni) {
    var mevcut = ayarlariOku();
    for (var k in yeni) {
      if (Object.prototype.hasOwnProperty.call(yeni, k)) mevcut[k] = yeni[k];
    }
    if (mevcut.aktifVaka) {
      mevcut.aktifVaka = vakaKoduTemizle(mevcut.aktifVaka);
      try { global.localStorage.setItem(AKTIF_VAKA_ANAHTAR, mevcut.aktifVaka); } catch (_) {}
    }
    try {
      global.localStorage.setItem(AYAR_ANAHTAR, JSON.stringify(mevcut));
    } catch (_) {}
    return mevcut;
  }

  function listele() {
    try {
      var raw = global.localStorage.getItem(KAYIT_ANAHTAR);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function tumunuYaz(liste) {
    var temiz = Array.isArray(liste) ? liste : [];
    try {
      global.localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(temiz));
    } catch (_) {}
    return temiz;
  }

  function yerelKlasoreYaz(kayit) {
    if (!secilenKlasorTutucu || typeof secilenKlasorTutucu.getFileHandle !== "function") {
      return Promise.resolve(false);
    }
    var ad = "sudeloji_" + String(kayit.vaka || "vaka").replace(/[^a-zA-Z0-9_-]/g, "_") + "_" + kayit.id + ".json";
    return secilenKlasorTutucu.getFileHandle(ad, { create: true }).then(function (fh) {
      return fh.createWritable();
    }).then(function (w) {
      return w.write(JSON.stringify(kayit, null, 2)).then(function () { return w.close(); });
    }).then(function () { return true; }).catch(function () { return false; });
  }

  function dbSafDegerGonder(kayit, ayar) {
    var hedefUrl = (ayar && ayar.lokalAktif && ayar.lokalUrl)
      ? String(ayar.lokalUrl).trim()
      : (apiTabanBul() + "/api/device-measurements");
    if (!hedefUrl) {
      return Promise.resolve({ gonderildi: false, neden: "adres yok" });
    }
    var govde = {
      client_record_id: kayit.id,
      case_code: kayit.vaka,
      session_code: kayit.vaka,
      device_slug: kayit.cihazSlug,
      module: kayit.cihazSlug,
      device_name: kayit.cihazAd,
      ear: kayit.kulak,
      mode: kayit.mod,
      summary: kayit.ozet,
      lcd_main: kayit.lcdAna,
      lcd_detail: kayit.lcdDetay,
      values: safKopya(kayit.degerler || {}),
      points: safKopya(kayit.noktalar || []),
      recorded_at: kayit.tarih
    };
    return fetch(hedefUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(govde)
    }).then(function (res) {
      return { gonderildi: res.ok, durum: res.status };
    }).catch(function (err) {
      return { gonderildi: false, hata: err && err.message ? err.message : "bağlantı yok" };
    });
  }

  function dbSafDegerSil(id) {
    var cid = String(id || "").trim();
    if (!cid) return Promise.resolve({ silindi: false });
    var url = apiTabanBul() + "/api/device-measurements/" + encodeURIComponent(cid);
    return fetch(url, { method: "DELETE" })
      .then(function (res) { return { silindi: res.ok, durum: res.status }; })
      .catch(function () { return { silindi: false }; });
  }

  function lokalAdreseGonder(kayit, ayar) {
    return dbSafDegerGonder(kayit, ayar);
  }

  function ac40UyumKaydi(kayit) {
    if (kayit.cihazSlug !== "ac40") return;
    try {
      var raw = global.localStorage.getItem(ESKI_ODYO_ANAHTAR);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) arr = [];
      arr.unshift({
        id: kayit.id,
        case_code: kayit.vaka,
        created_at: kayit.tarih,
        notes: kayit.ozet,
        points: kayit.noktalar || []
      });
      global.localStorage.setItem(ESKI_ODYO_ANAHTAR, JSON.stringify(arr.slice(0, 200)));
    } catch (_) {}
  }

  function _kayitObjesiHazirla(ham, ayar, zorlaId) {
    var simdi = new Date();
    var vaka = String((ham && ham.vaka) || ayar.aktifVaka || "VK-2026-001").trim() || "VK-2026-001";
    ayarlariKaydet({ aktifVaka: vaka });
    return {
      id: zorlaId || ("OLC-" + simdi.getTime() + "-" + Math.floor(100 + Math.random() * 900)),
      tarih: simdi.toISOString(),
      tarihYerel: simdi.toLocaleString("tr-TR"),
      vaka: vaka,
      cihazSlug: String((ham && ham.cihazSlug) || "cihaz"),
      cihazAd: String((ham && ham.cihazAd) || "Ölçüm Modülü"),
      kulak: String((ham && ham.kulak) || "Genel"),
      mod: String((ham && ham.mod) || "Standart"),
      lcdAna: String((ham && ham.lcdAna) || ""),
      lcdDetay: String((ham && ham.lcdDetay) || ""),
      ozet: String((ham && ham.ozet) || ""),
      degerler: (ham && ham.degerler) || {},
      noktalar: Array.isArray(ham && ham.noktalar) ? ham.noktalar : []
    };
  }

  function aktifVakaBagliMi() {
    if (urlVakaKoduAl()) return true;
    try {
      return Boolean(String(global.sessionStorage.getItem(OTURUM_VAKA_ONAY_ANAHTAR) || "").trim());
    } catch (_) {
      return true;
    }
  }

  function cihazSayfasiMi() {
    return Boolean(document.body && document.body.getAttribute("data-cihaz-slug"));
  }

  function vakaKoduOner() {
    var yil = new Date().getFullYear();
    var liste = yerelVakaListesiOku();
    var maxNo = 1;
    var re = new RegExp("^VK-" + yil + "-(\\d+)$", "i");
    for (var i = 0; i < liste.length; i++) {
      var m = re.exec(liste[i].case_code || "");
      if (m) {
        var n = parseInt(m[1], 10);
        if (!isNaN(n) && n >= maxNo) maxNo = n + 1;
      }
    }
    return "VK-" + yil + "-" + String(maxNo).padStart(3, "0");
  }

  function vakaListesiGetir() {
    var baz = yerelVakaListesiOku();
    if (typeof global.fetch !== "function") return Promise.resolve(baz);
    var ac = typeof global.AbortController === "function" ? new global.AbortController() : null;
    var tid = ac ? global.setTimeout(function () { try { ac.abort(); } catch (_) {} }, 2500) : 0;
    return global.fetch(apiTabanBul() + "/api/cases", {
      cache: "no-store",
      signal: ac ? ac.signal : undefined
    }).then(function (r) {
      if (tid) global.clearTimeout(tid);
      return r && r.ok ? r.json() : null;
    }).then(function (d) {
      var rows = (d && Array.isArray(d.cases)) ? d.cases : [];
      if (!rows.length) return baz;
      var harita = {};
      var sonuc = [];
      function ekleBir(it) {
        var k = vakaKoduTemizle(it && (it.case_code || it.vaka));
        if (!k) return;
        if (!harita[k]) {
          harita[k] = {
            case_code: k,
            patient_full_name: String(it.patient_full_name || "").trim(),
            age_months: it.age_months || "",
            device_type: String(it.device_type || "normal").trim(),
            guardian_name: String(it.guardian_name || "").trim(),
            notes: String(it.notes || "").trim()
          };
          sonuc.push(harita[k]);
        }
      }
      rows.forEach(ekleBir);
      baz.forEach(ekleBir);
      return sonuc;
    }).catch(function () {
      if (tid) global.clearTimeout(tid);
      return baz;
    });
  }

  var bekleyenVakaResolve = null;

  function aktifVakaBagla(vakaObj, ops) {
    var o = ops || {};
    var girdi = typeof vakaObj === "string" ? { case_code: vakaObj } : (vakaObj || {});
    var kod = vakaKoduTemizle(girdi.case_code || girdi.vaka);
    if (!kod) return null;
    var varOlan = vakaBilgisiBul(kod);
    var ad = String(girdi.patient_full_name !== undefined ? girdi.patient_full_name : (varOlan ? varOlan.patient_full_name : "")).trim();
    var yas = String(girdi.age_months !== undefined ? girdi.age_months : (varOlan && varOlan.age_months ? varOlan.age_months : "")).trim();
    var profil = String(girdi.device_type !== undefined ? girdi.device_type : (varOlan && varOlan.device_type ? varOlan.device_type : "normal")).trim();

    var kayitRow = {
      case_code: kod,
      patient_full_name: ad,
      age_months: yas ? Number(yas) || yas : null,
      device_type: profil || "normal",
      guardian_name: String(girdi.guardian_name || (varOlan ? varOlan.guardian_name : "") || "").trim(),
      notes: String(girdi.notes || (varOlan ? varOlan.notes : "") || "").trim()
    };

    if (o.yeniKayit || !varOlan) {
      try {
        var raw = global.localStorage.getItem(VAKA_LISTE_ANAHTAR);
        var arr = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(arr)) arr = [];
        arr = [kayitRow].concat(arr.filter(function (x) { return vakaKoduTemizle(x && x.case_code) !== kod; }));
        global.localStorage.setItem(VAKA_LISTE_ANAHTAR, JSON.stringify(arr.slice(0, 300)));
      } catch (_) {}
      if (o.yeniKayit && typeof global.fetch === "function") {
        try {
          global.fetch(apiTabanBul() + "/api/cases", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(kayitRow)
          }).catch(function () {});
        } catch (_) {}
      }
    }

    var guncelAyar = ayarlariKaydet({
      aktifVaka: kod,
      aktifVakaAd: ad,
      aktifVakaYas: yas,
      aktifVakaProfil: profil
    });
    try {
      global.localStorage.setItem(AKTIF_VAKA_ANAHTAR, kod);
      global.sessionStorage.setItem(OTURUM_VAKA_ONAY_ANAHTAR, kod);
    } catch (_) {}

    var vakaInp = document.getElementById("nxKayitVakaInp");
    if (vakaInp) vakaInp.value = kod;
    cihazVakaSeridiGuncelle();
    vakaBaglaModalKapat();

    if (typeof bekleyenVakaResolve === "function") {
      var fn = bekleyenVakaResolve;
      bekleyenVakaResolve = null;
      fn(guncelAyar);
    }
    try {
      global.dispatchEvent(new CustomEvent("nx-aktif-vaka-degisti", { detail: kayitRow }));
    } catch (_) {}
    return guncelAyar;
  }

  function cihazVakaSeridiGuncelle() {
    var serit = document.getElementById("nxCihazVakaSerit");
    if (!serit) return;
    var ayar = ayarlariOku();
    var bagli = aktifVakaBagliMi();
    var kod = ayar.aktifVaka || VARSAYILAN_AYAR.aktifVaka;
    var olcumSay = listele().filter(function (x) { return vakaKoduTemizle(x.vaka) === kod; }).length;

    var kodEl = document.getElementById("nxCihazVakaKod");
    var metaEl = document.getElementById("nxCihazVakaMeta");
    var rozetEl = document.getElementById("nxCihazVakaRozet");
    var linkEl = document.getElementById("nxCihazVakaKayitLink");

    if (kodEl) kodEl.textContent = kod;
    if (metaEl) {
      var parcalar = [];
      parcalar.push(ayar.aktifVakaAd ? ayar.aktifVakaAd : "Anonim Kayıt");
      if (ayar.aktifVakaYas) parcalar.push(String(ayar.aktifVakaYas) + " ay");
      if (ayar.aktifVakaProfil && PROFIL_ETIKET[ayar.aktifVakaProfil]) parcalar.push(PROFIL_ETIKET[ayar.aktifVakaProfil]);
      metaEl.textContent = parcalar.join(" · ");
    }
    if (rozetEl) {
      rozetEl.textContent = bagli ? "Bağlı" : "Vaka Seçin";
      rozetEl.className = "nx-vaka-rozet " + (bagli ? "is-ok" : "is-warn");
    }
    if (linkEl) {
      linkEl.href = "/cihaz/kayitlar/index.html?vaka=" + encodeURIComponent(kod);
      linkEl.textContent = "Kayıtlar (" + olcumSay + ")";
    }
  }

  function cihazVakaSeridiKur() {
    if (!cihazSayfasiMi()) return;
    if (document.getElementById("nxCihazVakaSerit")) {
      cihazVakaSeridiGuncelle();
      return;
    }
    var sec = document.querySelector(".nx-a5-sec");
    if (!sec) return;
    var serit = document.createElement("div");
    serit.id = "nxCihazVakaSerit";
    serit.className = "nx-vaka-serit";
    serit.setAttribute("aria-live", "polite");
    serit.innerHTML =
      '<div class="nx-vaka-serit-sol">' +
        '<svg class="nx-vaka-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M16 11h6"/></svg>' +
        '<span>Aktif Vaka:</span>' +
        '<span class="nx-vaka-kod" id="nxCihazVakaKod">VK-2026-001</span>' +
        '<span class="nx-vaka-meta" id="nxCihazVakaMeta">Anonim Kayıt</span>' +
        '<span class="nx-vaka-rozet" id="nxCihazVakaRozet">Vaka Seçin</span>' +
      '</div>' +
      '<div class="nx-vaka-serit-sag">' +
        '<button type="button" class="nx-vaka-btn" id="nxCihazVakaDegistirBtn">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>' +
          '<span>Vaka Değiştir</span>' +
        '</button>' +
        '<a class="nx-vaka-btn" id="nxCihazVakaKayitLink" href="/cihaz/kayitlar/index.html">Kayıtlar (0)</a>' +
      '</div>';

    var hedef = document.getElementById("paneKontrol");
    if (hedef && hedef.parentNode === sec) {
      sec.insertBefore(serit, hedef);
    } else {
      var head = sec.querySelector(".nx-a5-sec-head");
      if (head && head.nextSibling) sec.insertBefore(serit, head.nextSibling);
      else sec.insertBefore(serit, sec.firstChild);
    }
    var degBtn = document.getElementById("nxCihazVakaDegistirBtn");
    if (degBtn) {
      degBtn.addEventListener("click", function () {
        vakaBaglamaModaliAc({ zorunlu: false });
      });
    }
    cihazVakaSeridiGuncelle();
  }

  function vakaBaglaModalKapat() {
    var ov = document.getElementById("nxVakaBaglaOverlay");
    if (ov) ov.hidden = true;
  }

  function htmlKacis(metin) {
    return String(metin || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function vakaBaglamaModaliAc(ops) {
    var o = ops || {};
    var zorunlu = Boolean(o.zorunlu);
    var ov = document.getElementById("nxVakaBaglaOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "nxVakaBaglaOverlay";
      ov.className = "nx-vaka-modal-ov";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-modal", "true");
      ov.setAttribute("aria-labelledby", "nxVmBaslik");
      ov.innerHTML =
        '<div class="nx-vaka-modal">' +
          '<div class="nx-vaka-modal-head">' +
            '<h2 id="nxVmBaslik">' +
              '<svg class="nx-vaka-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M16 11h6"/></svg>' +
              '<span>Ölçüm Öncesi Vaka Bağla</span>' +
            '</h2>' +
            '<button type="button" class="nx-vaka-btn" id="nxVmKapatBtn">Kapat</button>' +
          '</div>' +
          '<p class="nx-vaka-modal-sub">Bu cihazda alınacak ölçümlerin doğru dosyaya işlenmesi için kayıtlı bir vakayı seçin veya hızlı yeni vaka oluşturun.</p>' +
          '<div class="nx-vaka-tabs">' +
            '<button type="button" class="nx-vaka-tab is-active" data-vm-tab="sec">Kayıtlı Vaka Seç</button>' +
            '<button type="button" class="nx-vaka-tab" data-vm-tab="yeni">+ Yeni Vaka Oluştur</button>' +
          '</div>' +
          '<div id="nxVmPaneSec">' +
            '<div class="nx-vaka-field" style="margin-bottom:8px;">' +
              '<input type="text" id="nxVmAraInp" class="nx-a5-input" placeholder="Vaka kodu veya danışan adı ara...">'+
            '</div>' +
            '<div class="nx-vaka-list" id="nxVmListe"></div>' +
          '</div>' +
          '<div id="nxVmPaneYeni" hidden>' +
            '<div class="nx-vaka-form-grid">' +
              '<div class="nx-vaka-field"><label for="nxVmYeniKod">Vaka Kodu *</label><input type="text" id="nxVmYeniKod" class="nx-a5-input" placeholder="VK-2026-002"></div>' +
              '<div class="nx-vaka-field"><label for="nxVmYeniYas">Yaş (Ay)</label><input type="number" min="0" max="1200" id="nxVmYeniYas" class="nx-a5-input" placeholder="Örn: 48"></div>' +
            '</div>' +
            '<div class="nx-vaka-field" style="margin-top:8px;"><label for="nxVmYeniAd">Danışan / Etiket</label><input type="text" id="nxVmYeniAd" class="nx-a5-input" placeholder="Örn: Zeynep Kaya veya Anonim Etiket"></div>' +
            '<div class="nx-vaka-field" style="margin-top:8px;">' +
              '<label>İşitme Profili</label>' +
              '<div class="nx-vaka-profil-pills" id="nxVmProfilPills">' +
                '<button type="button" class="nx-vaka-pill-btn is-active" data-profil="normal">Normal / Tarama</button>' +
                '<button type="button" class="nx-vaka-pill-btn" data-profil="isitmecihazi">İşitme Cihazı</button>' +
                '<button type="button" class="nx-vaka-pill-btn" data-profil="koklear_implant">Koklear İmplant</button>' +
                '<button type="button" class="nx-vaka-pill-btn" data-profil="bimodal">Bimodal</button>' +
              '</div>' +
            '</div>' +
            '<div style="margin-top:10px;display:flex;justify-content:flex-end;">' +
              '<button type="button" class="nx-a5-btn nx-a5-btn-primary" id="nxVmYeniBaglaBtn">Vaka Oluştur ve Cihaza Bağla</button>' +
            '</div>' +
          '</div>' +
          '<div class="nx-vaka-modal-foot">' +
            '<a href="/vakalar/liste/index.html" class="nx-vaka-btn">Detaylı Vaka Yönetimi →</a>' +
            '<span style="color:var(--nx-muted);" id="nxVmNot">KVKK gereği yerel SQLite &amp; tarayıcı kilidi</span>' +
          '</div>' +
        '</div>';
      document.body.appendChild(ov);

      var seciliProfil = "normal";
      var tumVakalar = [];

      function listeCiz(filtre) {
        var host = document.getElementById("nxVmListe");
        if (!host) return;
        var q = String(filtre || "").trim().toLowerCase();
        var aktifKod = ayarlariOku().aktifVaka;
        var flt = tumVakalar.filter(function (v) {
          if (!q) return true;
          return (v.case_code || "").toLowerCase().indexOf(q) !== -1 ||
            (v.patient_full_name || "").toLowerCase().indexOf(q) !== -1 ||
            (v.notes || "").toLowerCase().indexOf(q) !== -1;
        });
        if (!flt.length) {
          host.innerHTML = '<div style="font-size:12px;color:var(--nx-muted);padding:10px;">Eşleşen kayıtlı vaka yok. "+ Yeni Vaka Oluştur" sekmesinden ekleyebilirsiniz.</div>';
          return;
        }
        host.innerHTML = flt.map(function (v) {
          var isAktif = v.case_code === aktifKod;
          var meta = [];
          if (v.patient_full_name) meta.push(v.patient_full_name);
          if (v.age_months) meta.push(String(v.age_months) + " ay");
          if (v.device_type && PROFIL_ETIKET[v.device_type]) meta.push(PROFIL_ETIKET[v.device_type]);
          return '<button type="button" class="nx-vaka-row' + (isAktif ? ' is-selected' : '') + '" data-vm-kod="' + htmlKacis(v.case_code) + '">' +
            '<div>' +
              '<div style="font-weight:600;font-size:12.5px;">' + htmlKacis(v.case_code) + (v.patient_full_name ? ' · ' + htmlKacis(v.patient_full_name) : '') + '</div>' +
              '<div style="font-size:11px;color:var(--nx-muted);">' + htmlKacis(meta.join(" · ") || "Anonim Klinik Kayıt") + '</div>' +
            '</div>' +
            '<span class="nx-vaka-rozet' + (isAktif ? ' is-ok' : '') + '">' + (isAktif ? "Seçili · Bağla" : "Seç & Başla") + '</span>' +
          '</button>';
        }).join("");
        host.querySelectorAll("[data-vm-kod]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var k = btn.getAttribute("data-vm-kod");
            var obj = tumVakalar.filter(function (x) { return x.case_code === k; })[0] || { case_code: k };
            aktifVakaBagla(obj, { yeniKayit: false });
          });
        });
      }

      ov._yenile = function () {
        tumVakalar = yerelVakaListesiOku();
        listeCiz(document.getElementById("nxVmAraInp") ? document.getElementById("nxVmAraInp").value : "");
        vakaListesiGetir().then(function (l) {
          tumVakalar = l;
          listeCiz(document.getElementById("nxVmAraInp") ? document.getElementById("nxVmAraInp").value : "");
        });
        var kodInp = document.getElementById("nxVmYeniKod");
        if (kodInp && !kodInp.value.trim()) kodInp.value = vakaKoduOner();
      };

      ov.querySelectorAll("[data-vm-tab]").forEach(function (tb) {
        tb.addEventListener("click", function () {
          var mod = tb.getAttribute("data-vm-tab");
          ov.querySelectorAll("[data-vm-tab]").forEach(function (b) { b.classList.toggle("is-active", b === tb); });
          document.getElementById("nxVmPaneSec").hidden = mod !== "sec";
          document.getElementById("nxVmPaneYeni").hidden = mod !== "yeni";
          if (mod === "yeni") {
            var kodInp = document.getElementById("nxVmYeniKod");
            if (kodInp && !kodInp.value.trim()) kodInp.value = vakaKoduOner();
          }
        });
      });

      document.getElementById("nxVmAraInp").addEventListener("input", function (e) {
        listeCiz(e.target.value);
      });

      document.getElementById("nxVmProfilPills").querySelectorAll("[data-profil]").forEach(function (pb) {
        pb.addEventListener("click", function () {
          seciliProfil = pb.getAttribute("data-profil") || "normal";
          document.getElementById("nxVmProfilPills").querySelectorAll("[data-profil]").forEach(function (x) {
            x.classList.toggle("is-active", x === pb);
          });
        });
      });

      document.getElementById("nxVmYeniBaglaBtn").addEventListener("click", function () {
        var kodInp = document.getElementById("nxVmYeniKod");
        var kod = vakaKoduTemizle((kodInp && kodInp.value) || vakaKoduOner());
        var ad = String((document.getElementById("nxVmYeniAd") && document.getElementById("nxVmYeniAd").value) || "").trim();
        var yas = String((document.getElementById("nxVmYeniYas") && document.getElementById("nxVmYeniYas").value) || "").trim();
        aktifVakaBagla({
          case_code: kod,
          patient_full_name: ad,
          age_months: yas,
          device_type: seciliProfil
        }, { yeniKayit: true });
      });

      document.getElementById("nxVmKapatBtn").addEventListener("click", function () {
        if (ov.getAttribute("data-zorunlu") === "1") return;
        vakaBaglaModalKapat();
      });
      ov.addEventListener("click", function (e) {
        if (e.target === ov && ov.getAttribute("data-zorunlu") !== "1") {
          vakaBaglaModalKapat();
        }
      });
    }

    ov.setAttribute("data-zorunlu", zorunlu ? "1" : "0");
    var kapatBtn = document.getElementById("nxVmKapatBtn");
    if (kapatBtn) {
      kapatBtn.hidden = zorunlu;
      kapatBtn.style.display = zorunlu ? "none" : "";
    }
    ov.hidden = false;
    if (typeof ov._yenile === "function") ov._yenile();

    return new Promise(function (resolve) {
      bekleyenVakaResolve = resolve;
    });
  }

  function kaydet(ham) {
    if (cihazSayfasiMi() && !aktifVakaBagliMi()) {
      return vakaBaglamaModaliAc({ zorunlu: true }).then(function () {
        return kaydet(ham);
      });
    }
    var ayar = ayarlariOku();
    var kayit = _kayitObjesiHazirla(ham, ayar, null);

    var liste = listele();
    liste.unshift(kayit);
    tumunuYaz(liste);
    ac40UyumKaydi(kayit);

    return Promise.all([
      dbSafDegerGonder(kayit, ayar),
      yerelKlasoreYaz(kayit)
    ]).then(function (sonuclar) {
      var lokalSonuc = sonuclar[0];
      var klasorOk = sonuclar[1];
      if (ayar.driveAktif && ayar.driveClientId && gsiToken) {
        driveKaydet(true).catch(function () {});
      }
      if (lokalSonuc && lokalSonuc.gonderildi) {
        _seritGuncelle(liste.length, "Kaydedildi (" + kayit.vaka + ") · VT OK");
      }
      return {
        ok: true,
        kayit: kayit,
        toplam: liste.length,
        lokal: lokalSonuc,
        klasorOk: klasorOk
      };
    });
  }

  function _seritGuncelle(toplam, durumMetni) {
    var linkEl = document.getElementById("nxKayitListeLink");
    if (linkEl) linkEl.textContent = "Kayıtlar (" + toplam + ")";
    var durumEl = document.getElementById("nxKayitDurum");
    if (durumEl && durumMetni) durumEl.textContent = durumMetni;
    cihazVakaSeridiGuncelle();
  }

  function otomatikIsaretleKaydet(ham) {
    if (cihazSayfasiMi() && !aktifVakaBagliMi()) {
      return vakaBaglamaModaliAc({ zorunlu: true }).then(function () {
        return otomatikIsaretleKaydet(ham);
      });
    }
    var ayar = ayarlariOku();
    var slug = String((ham && ham.cihazSlug) || document.body.getAttribute("data-cihaz-slug") || "cihaz");
    var vakaInp = document.getElementById("nxKayitVakaInp");
    var hamKopya = kopya(ham || {});
    if (vakaInp && vakaInp.value.trim()) hamKopya.vaka = vakaInp.value.trim();

    var mevcutId = oturumKayitIdMap[slug] || "";
    var liste = listele();
    var bulunanIdx = -1;
    if (mevcutId) {
      for (var i = 0; i < liste.length; i++) {
        if (liste[i] && liste[i].id === mevcutId) {
          bulunanIdx = i;
          break;
        }
      }
    }

    var kayit = _kayitObjesiHazirla(hamKopya, ayar, bulunanIdx >= 0 ? mevcutId : null);
    oturumKayitIdMap[slug] = kayit.id;

    if (bulunanIdx >= 0) {
      liste[bulunanIdx] = kayit;
    } else {
      liste.unshift(kayit);
      ac40UyumKaydi(kayit);
    }
    tumunuYaz(liste);
    _seritGuncelle(liste.length, "İşaretlendi ve Kaydedildi (" + kayit.vaka + ")");

    return Promise.all([
      dbSafDegerGonder(kayit, ayar),
      yerelKlasoreYaz(kayit)
    ]).then(function (sonuclar) {
      var lokalSonuc = sonuclar[0];
      var klasorOk = sonuclar[1];
      if (ayar.driveAktif && ayar.driveClientId && gsiToken) {
        driveKaydet(true).catch(function () {});
      }
      var ek = [];
      if (lokalSonuc && lokalSonuc.gonderildi) ek.push("VT OK");
      if (klasorOk) ek.push("Klasör OK");
      _seritGuncelle(
        listele().length,
        "İşaretlendi ve Kaydedildi (" + kayit.vaka + ")" + (ek.length ? " · " + ek.join(", ") : "")
      );
      return {
        ok: true,
        kayit: kayit,
        guncellendi: bulunanIdx >= 0,
        toplam: listele().length,
        lokal: lokalSonuc,
        klasorOk: klasorOk
      };
    });
  }

  function otomatikIsaretGuncelle(ham) {
    return otomatikIsaretleKaydet(ham);
  }

  function otomatikIsaretSil(cihazSlug) {
    var slug = String(cihazSlug || document.body.getAttribute("data-cihaz-slug") || "cihaz");
    var mevcutId = oturumKayitIdMap[slug] || "";
    if (!mevcutId) {
      _seritGuncelle(listele().length, "Tüm işaretler geri alındı");
      return Promise.resolve({ ok: true });
    }
    delete oturumKayitIdMap[slug];
    var kalan = sil(mevcutId);
    _seritGuncelle(kalan.length, "Son işaret geri alındı · kayıt temizlendi");
    return Promise.resolve({ ok: true, silindiId: mevcutId, toplam: kalan.length });
  }

  function otomatikIsaretYenile(cihazSlug) {
    var slug = String(cihazSlug || document.body.getAttribute("data-cihaz-slug") || "cihaz");
    delete oturumKayitIdMap[slug];
    _seritGuncelle(listele().length, "İşaretleme yenilendi · yeni ölçüm bekleniyor");
  }

  function sil(id) {
    var liste = listele().filter(function (x) { return x.id !== id; });
    tumunuYaz(liste);
    dbSafDegerSil(id);
    return liste;
  }

  function csvHucre(v) {
    var s = String(v == null ? "" : v).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function indirDosya(icerik, ad, tip) {
    var blob = new Blob([icerik], { type: tip });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = ad;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 300);
  }

  function disaAktarJSON(filtreliListe) {
    var veri = {
      uygulama: "Sudeloji",
      surum: 1,
      ihracTarihi: new Date().toISOString(),
      ayarlar: ayarlariOku(),
      kayitlar: Array.isArray(filtreliListe) ? filtreliListe : listele()
    };
    var gun = new Date().toISOString().slice(0, 10);
    indirDosya(JSON.stringify(veri, null, 2), "sudeloji_olcumler_" + gun + ".json", "application/json;charset=utf-8");
  }

  function disaAktarCSV(filtreliListe) {
    var liste = Array.isArray(filtreliListe) ? filtreliListe : listele();
    var satirlar = [
      ["ID", "Tarih", "Vaka Kodu", "Cihaz Kodu", "Cihaz Adı", "Kulak", "Mod", "LCD Değer", "LCD Detay", "Klinik Özet"].map(csvHucre).join(";")
    ];
    for (var i = 0; i < liste.length; i++) {
      var r = liste[i];
      satirlar.push([
        r.id,
        r.tarihYerel || r.tarih,
        r.vaka,
        r.cihazSlug,
        r.cihazAd,
        r.kulak,
        r.mod,
        r.lcdAna,
        r.lcdDetay,
        r.ozet
      ].map(csvHucre).join(";"));
    }
    var gun = new Date().toISOString().slice(0, 10);
    indirDosya("\uFEFF" + satirlar.join("\r\n"), "sudeloji_olcumler_" + gun + ".csv", "text/csv;charset=utf-8");
  }

  function iceAktarJSON(metin) {
    var parsed = JSON.parse(String(metin || "{}"));
    var gelen = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.kayitlar) ? parsed.kayitlar : []);
    var mevcut = listele();
    var varOlanId = {};
    for (var i = 0; i < mevcut.length; i++) varOlanId[mevcut[i].id] = true;
    var eklenen = 0;
    for (var j = 0; j < gelen.length; j++) {
      var item = gelen[j];
      if (!item || !item.id || varOlanId[item.id]) continue;
      mevcut.push(item);
      varOlanId[item.id] = true;
      eklenen++;
    }
    mevcut.sort(function (a, b) {
      return String(b.tarih || "").localeCompare(String(a.tarih || ""));
    });
    tumunuYaz(mevcut);
    return { eklenen: eklenen, toplam: mevcut.length };
  }

  function yerelKlasorSec() {
    if (typeof global.showDirectoryPicker !== "function") {
      return Promise.reject(new Error("Bu tarayıcı doğrudan yerel klasör seçmeyi desteklemiyor; Lokal HTTP Adresi veya JSON indirmeyi kullanabilirsiniz."));
    }
    return global.showDirectoryPicker({ mode: "readwrite" }).then(function (dir) {
      secilenKlasorTutucu = dir;
      ayarlariKaydet({ lokalKlasorAd: dir.name || "Seçilen Klasör" });
      return dir.name || "Seçilen Klasör";
    });
  }

  function driveTokenAl(clientId) {
    return new Promise(function (resolve, reject) {
      if (gsiToken) { resolve(gsiToken); return; }
      if (!clientId) {
        reject(new Error("Google Drive Client ID girilmemiş. Kendi Google Cloud OAuth Client ID bilginizi Ayarlar > Kayıt & Drive ekranına girin veya JSON dışa aktar kullanın."));
        return;
      }
      if (!global.google || !global.google.accounts || !global.google.accounts.oauth2) {
        reject(new Error("Google kimlik servisi yüklenemedi. İnternet bağlantısını kontrol edin."));
        return;
      }
      var client = global.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email",
        callback: function (resp) {
          if (resp && resp.error) {
            reject(new Error("Google yetkilendirme hatası: " + resp.error));
            return;
          }
          gsiToken = resp.access_token;
          fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: { Authorization: "Bearer " + gsiToken }
          }).then(function (r) { return r.json(); }).then(function (u) {
            if (u && u.email) ayarlariKaydet({ driveEmail: u.email });
            resolve(gsiToken);
          }).catch(function () { resolve(gsiToken); });
        }
      });
      client.requestAccessToken({ prompt: "" });
    });
  }

  function driveKaydet(sessiz) {
    var ayar = ayarlariOku();
    if (!ayar.driveAktif && !sessiz) {
      return Promise.reject(new Error("Google Drive yedekleme kutucuğu işaretli değil."));
    }
    var dosyaAdi = String(ayar.driveDosyaAd || "sudeloji_olcum_yedek.json").replace(/[^a-zA-Z0-9_.-]/g, "_");
    return driveTokenAl(ayar.driveClientId).then(function (token) {
      var q = encodeURIComponent("name='" + dosyaAdi + "' and trashed=false");
      return fetch("https://www.googleapis.com/drive/v3/files?q=" + q + "&fields=files(id,name,modifiedTime)", {
        headers: { Authorization: "Bearer " + token }
      }).then(function (r) { return r.json(); }).then(function (listData) {
        var mevcut = listData && listData.files && listData.files[0] ? listData.files[0] : null;
        var paket = JSON.stringify({
          uygulama: "Sudeloji",
          guncelleme: new Date().toISOString(),
          ayarlar: ayar,
          kayitlar: listele()
        }, null, 2);
        var meta = mevcut ? { name: dosyaAdi } : { name: dosyaAdi };
        var form = new FormData();
        form.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
        form.append("file", new Blob([paket], { type: "application/json" }));
        var url = mevcut
          ? "https://www.googleapis.com/upload/drive/v3/files/" + mevcut.id + "?uploadType=multipart"
          : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
        return fetch(url, {
          method: mevcut ? "PATCH" : "POST",
          headers: { Authorization: "Bearer " + token },
          body: form
        }).then(function (upRes) {
          if (!upRes.ok) throw new Error("Google Drive yükleme hatası (" + upRes.status + ").");
          return { ok: true, dosyaAdi: dosyaAdi, hesap: ayarlariOku().driveEmail, toplam: listele().length };
        });
      });
    });
  }

  function driveOku() {
    var ayar = ayarlariOku();
    var dosyaAdi = String(ayar.driveDosyaAd || "sudeloji_olcum_yedek.json").replace(/[^a-zA-Z0-9_.-]/g, "_");
    return driveTokenAl(ayar.driveClientId).then(function (token) {
      var q = encodeURIComponent("name='" + dosyaAdi + "' and trashed=false");
      return fetch("https://www.googleapis.com/drive/v3/files?q=" + q + "&fields=files(id,name,modifiedTime)", {
        headers: { Authorization: "Bearer " + token }
      }).then(function (r) { return r.json(); }).then(function (listData) {
        var mevcut = listData && listData.files && listData.files[0] ? listData.files[0] : null;
        if (!mevcut) throw new Error("Google Drive hesabınızda '" + dosyaAdi + "' dosyası bulunamadı.");
        return fetch("https://www.googleapis.com/drive/v3/files/" + mevcut.id + "?alt=media", {
          headers: { Authorization: "Bearer " + token }
        }).then(function (dl) {
          if (!dl.ok) throw new Error("Google Drive indirme hatası.");
          return dl.text();
        }).then(function (txt) {
          var sonuc = iceAktarJSON(txt);
          return { ok: true, dosyaAdi: dosyaAdi, eklenen: sonuc.eklenen, toplam: sonuc.toplam };
        });
      });
    });
  }

  function baglaCihazKayitSeridi() {
    var bar = document.getElementById("nxOlcumKayitBar");
    if (!bar || bar.getAttribute("data-bagli") === "1") return;
    bar.setAttribute("data-bagli", "1");

    var ayar = ayarlariOku();
    var toplam = listele().length;
    bar.innerHTML =
      '<div class="nx-save-bar-sol">' +
        '<span class="nx-a5-label" style="margin:0;">Vaka:</span>' +
        '<input type="text" id="nxKayitVakaInp" class="nx-a5-input" value="' + String(ayar.aktifVaka).replace(/"/g, "&quot;") + '" placeholder="VK-2026-001">' +
        '<a href="/cihaz/kayitlar/index.html" id="nxKayitListeLink" class="nx-a5-btn" style="padding:5px 10px;font-size:12.5px;text-decoration:none;">Kayıtlar (' + toplam + ')</a>' +
      '</div>' +
      '<span class="nx-save-status" id="nxKayitDurum">' +
        'Otomatik Kayıt (' + (ayar.lokalAktif ? "Lokal + Tarayıcı" : "İşaretlemede Kaydedilir") + (ayar.driveAktif ? " + Drive" : "") + ')' +
      '</span>';

    var vakaInp = document.getElementById("nxKayitVakaInp");
    vakaInp.addEventListener("change", function () {
      var yeniKod = vakaKoduTemizle(vakaInp.value) || VARSAYILAN_AYAR.aktifVaka;
      vakaInp.value = yeniKod;
      aktifVakaBagla({ case_code: yeniKod }, { yeniKayit: false });
    });
  }

  function aciklamaEkraniIstendiMi() {
    try {
      var sp = new URLSearchParams((global.location && global.location.search) || "");
      if (String(sp.get("ekran") || "").toLowerCase() === "aciklama") return true;
    } catch (_) {}
    var h = String((global.location && global.location.hash) || "").toLowerCase();
    return h === "#aciklama" || h === "#paneaciklama";
  }

  function baslatVakaVeKayit() {
    baglaCihazKayitSeridi();
    cihazVakaSeridiKur();
    if (cihazSayfasiMi() && !aktifVakaBagliMi() && !aciklamaEkraniIstendiMi()) {
      vakaBaglamaModaliAc({ zorunlu: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", baslatVakaVeKayit);
  } else {
    baslatVakaVeKayit();
  }

  global.NexTROlcumKayit = {
    ayarlariOku: ayarlariOku,
    ayarlariKaydet: ayarlariKaydet,
    aktifVakaBagla: aktifVakaBagla,
    aktifVakaBagliMi: aktifVakaBagliMi,
    vakaBaglamaModaliAc: vakaBaglamaModaliAc,
    vakaListesiGetir: vakaListesiGetir,
    cihazVakaSeridiKur: cihazVakaSeridiKur,
    listele: listele,
    kaydet: kaydet,
    otomatikIsaretleKaydet: otomatikIsaretleKaydet,
    otomatikIsaretGuncelle: otomatikIsaretGuncelle,
    otomatikIsaretSil: otomatikIsaretSil,
    otomatikIsaretYenile: otomatikIsaretYenile,
    sil: sil,
    dbSafDegerSil: dbSafDegerSil,
    disaAktarJSON: disaAktarJSON,
    disaAktarCSV: disaAktarCSV,
    iceAktarJSON: iceAktarJSON,
    yerelKlasorSec: yerelKlasorSec,
    driveKaydet: driveKaydet,
    driveOku: driveOku,
    baglaCihazKayitSeridi: baglaCihazKayitSeridi
  };
})(window);
