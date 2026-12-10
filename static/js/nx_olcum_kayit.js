/* NexTR Sudeloji Ölçüm Kayıt, Lokal Adres, JSON/CSV Dışa Aktarma ve Google Drive Yedekleme Motoru */
(function (global) {
  "use strict";

  var KAYIT_ANAHTAR = "sud_olcum_kayitlari_v1";
  var AYAR_ANAHTAR = "sud_kayit_ayarlari_v1";
  var ESKI_ODYO_ANAHTAR = "sud_static_audiograms_v1";

  var VARSAYILAN_AYAR = {
    aktifVaka: "VK-2026-001",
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
    if (!obj.aktifVaka) obj.aktifVaka = VARSAYILAN_AYAR.aktifVaka;
    if (!obj.lokalUrl) obj.lokalUrl = VARSAYILAN_AYAR.lokalUrl;
    if (!obj.driveDosyaAd) obj.driveDosyaAd = VARSAYILAN_AYAR.driveDosyaAd;
    return obj;
  }

  function ayarlariKaydet(yeni) {
    var mevcut = ayarlariOku();
    for (var k in yeni) {
      if (Object.prototype.hasOwnProperty.call(yeni, k)) mevcut[k] = yeni[k];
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

  function kaydet(ham) {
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
  }

  function otomatikIsaretleKaydet(ham) {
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
      ayarlariKaydet({ aktifVaka: vakaInp.value.trim() || "VK-2026-001" });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", baglaCihazKayitSeridi);
  } else {
    baglaCihazKayitSeridi();
  }

  global.NexTROlcumKayit = {
    ayarlariOku: ayarlariOku,
    ayarlariKaydet: ayarlariKaydet,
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
