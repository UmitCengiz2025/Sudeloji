/* NexTR / Sudeloji Kesintisiz Klinik Ton ve 12 Doğal Ses Rehabilitasyon Motoru */
(function (global) {
  "use strict";

  var SES_AYAR_ANAHTAR = "nx_ses_ayarlar";
  var VARSAYILAN_SES_AYAR = {
    masterVolum: 80,
    kalibOfsetDb: 0,
    splLimitDb: 95,
    ttsHiz: 1.0,
    ttsVolum: 100
  };
  var ctx = null;
  var analyser = null;
  var mikKaynak = null;
  var aktifTon = null;
  var aktifDogal = null;
  var dogalIstekNo = 0;

  function ayarOku() {
    var s = {
      masterVolum: VARSAYILAN_SES_AYAR.masterVolum,
      kalibOfsetDb: VARSAYILAN_SES_AYAR.kalibOfsetDb,
      splLimitDb: VARSAYILAN_SES_AYAR.splLimitDb,
      ttsHiz: VARSAYILAN_SES_AYAR.ttsHiz,
      ttsVolum: VARSAYILAN_SES_AYAR.ttsVolum
    };
    try {
      var ham = global.localStorage.getItem(SES_AYAR_ANAHTAR);
      if (ham) {
        var p = JSON.parse(ham);
        if (p && typeof p === "object") {
          if (p.masterVolum !== undefined) s.masterVolum = Math.max(0, Math.min(100, Number(p.masterVolum)));
          if (p.kalibOfsetDb !== undefined) s.kalibOfsetDb = Math.max(-15, Math.min(15, Number(p.kalibOfsetDb)));
          if (p.splLimitDb !== undefined) s.splLimitDb = Math.max(70, Math.min(105, Number(p.splLimitDb)));
          if (p.ttsHiz !== undefined) s.ttsHiz = Math.max(0.7, Math.min(1.4, Number(p.ttsHiz)));
          if (p.ttsVolum !== undefined) s.ttsVolum = Math.max(10, Math.min(100, Number(p.ttsVolum)));
        }
      }
    } catch (_) {}
    return s;
  }

  function panDegeri(kulak) {
    var k = String(kulak || "").toLowerCase().trim();
    if (k === "l" || k === "sol" || k === "left") return -1;
    if (k === "r" || k === "sağ" || k === "sag" || k === "right") return 1;
    return 0;
  }

  function ayarKaydet(yeni) {
    var m = ayarOku();
    if (yeni && typeof yeni === "object") {
      if (yeni.masterVolum !== undefined) m.masterVolum = Math.max(0, Math.min(100, Number(yeni.masterVolum)));
      if (yeni.kalibOfsetDb !== undefined) m.kalibOfsetDb = Math.max(-15, Math.min(15, Number(yeni.kalibOfsetDb)));
      if (yeni.splLimitDb !== undefined) m.splLimitDb = Math.max(70, Math.min(105, Number(yeni.splLimitDb)));
      if (yeni.ttsHiz !== undefined) m.ttsHiz = Math.max(0.7, Math.min(1.4, Number(yeni.ttsHiz)));
      if (yeni.ttsVolum !== undefined) m.ttsVolum = Math.max(10, Math.min(100, Number(yeni.ttsVolum)));
    }
    try { global.localStorage.setItem(SES_AYAR_ANAHTAR, JSON.stringify(m)); } catch (_) {}
    if (aktifTon && aktifTon.masterGain) {
      try {
        var now = aktifTon.ctx.currentTime;
        aktifTon.masterGain.gain.setTargetAtTime(dbToGain(aktifTon.db), now, 0.02);
      } catch (_) {}
    }
    if (aktifDogal && aktifDogal.masterGain) {
      try {
        aktifDogal.masterGain.gain.setTargetAtTime(dbToGain(aktifDogal.db || 60), aktifDogal.ctx.currentTime, 0.02);
      } catch (_) {}
    }
    try { global.dispatchEvent(new CustomEvent("nx-ses-ayari-degisti", { detail: m })); } catch (_) {}
    return m;
  }

  function baglamAl() {
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (!analyser) {
      analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.65;
      analyser.connect(ctx.destination);
      if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.registerAnalyser === "function") {
        global.NexTRAudioRouter.registerAnalyser("ses_motoru", analyser, ctx, "motor");
      }
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function getAnalyser() {
    return analyser;
  }

  function mikrofonBagla(stream) {
    mikrofonKes();
    var c = baglamAl();
    if (!c || !stream) return null;
    try {
      mikKaynak = c.createMediaStreamSource(stream);
      var mikAnalyser = c.createAnalyser();
      mikAnalyser.fftSize = 512;
      mikAnalyser.smoothingTimeConstant = 0.78;
      mikKaynak.connect(mikAnalyser); // Hoparlöre vermeden yalnızca osiloskoba bağla
      if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.registerAnalyser === "function") {
        global.NexTRAudioRouter.registerAnalyser("ses_motoru_mik", mikAnalyser, c, "mic");
        global.NexTRAudioRouter.notifyActive("ses_motoru_mik", true);
      }
      return mikAnalyser;
    } catch (_) {
      return null;
    }
  }

  function mikrofonKes() {
    if (mikKaynak) {
      try { mikKaynak.disconnect(); } catch (_) {}
      mikKaynak = null;
    }
    if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.notifyActive === "function") {
      global.NexTRAudioRouter.notifyActive("ses_motoru_mik", false);
    }
  }

  /* dB HL / SPL değerini kalibrasyon ofseti, SPL güvenlik tavanı ve Master Volüm (%) ile güvenli kazanca çevirir */
  function dbToGain(db) {
    var a = ayarOku();
    if (a.masterVolum <= 0) return 0.0001;
    var efektifDb = Number(db !== undefined ? db : 25) + a.kalibOfsetDb;
    var n = Math.max(-10, Math.min(a.splLimitDb, efektifDb));
    var norm = (n + 10) / 120;
    var taban = Math.min(0.32, Math.max(0.0025, 0.003 + Math.pow(norm, 2.2) * 0.28));
    return taban * (a.masterVolum / 100);
  }

  function tonDurdur() {
    if (!aktifTon) return;
    var s = aktifTon;
    aktifTon = null;
    try {
      if (s.timerId) global.clearInterval(s.timerId);
      var c = s.ctx;
      var t = c.currentTime;
      s.masterGain.gain.cancelScheduledValues(t);
      s.masterGain.gain.setValueAtTime(s.masterGain.gain.value || 0.01, t);
      s.masterGain.gain.linearRampToValueAtTime(0.0001, t + 0.03);
      global.setTimeout(function () {
        s.nodes.forEach(function (n) {
          try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
          try { if (typeof n.disconnect === "function") n.disconnect(); } catch (_) {}
        });
      }, 45);
    } catch (_) {}
    if (global.NexTRKonusanCizgi && typeof global.NexTRKonusanCizgi.setDalga === "function") {
      global.NexTRKonusanCizgi.setDalga(false);
    }
    if (!aktifDogal && global.NexTRAudioRouter && typeof global.NexTRAudioRouter.notifyActive === "function") {
      global.NexTRAudioRouter.notifyActive("ses_motoru", false);
    }
  }

  /* Sürekli, kesikli veya warble tonu DURDURULANA KADAR kesintisiz üretir */
  function tonBaslat(opts) {
    tonDurdur();
    var c = baglamAl();
    if (!c) return false;

    var o = opts || {};
    var freq = Math.max(60, Math.min(12000, Number(o.freq) || 1000));
    var db = o.db !== undefined ? Number(o.db) : 35;
    var mod = String(o.mod || "surekli");
    var t = c.currentTime;

    var master = c.createGain();
    master.gain.setValueAtTime(0.0001, t);
    var hedefGain = dbToGain(db);

    var nodes = [master];
    var osc = null;
    var gateGain = c.createGain();
    gateGain.gain.setValueAtTime(1, t);
    nodes.push(gateGain);

    if (mod === "gurultu" || mod === "pink") {
      var len = Math.floor(c.sampleRate * 2);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var ch = buf.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        ch[i] = (b0 + b1 + b2 + w * 0.02) * 1.4;
      }
      var src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var flt = c.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.setValueAtTime(freq, t);
      flt.Q.value = 1.2;
      src.connect(flt).connect(gateGain);
      src.start(t);
      nodes.push(src, flt);
    } else {
      osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      osc.connect(gateGain);
      osc.start(t);
      nodes.push(osc);

      if (mod === "warble") {
        var lfo = c.createOscillator();
        var lfoG = c.createGain();
        lfo.frequency.setValueAtTime(5, t);
        lfoG.gain.setValueAtTime(freq * 0.045, t);
        lfo.connect(lfoG).connect(osc.frequency);
        lfo.start(t);
        nodes.push(lfo, lfoG);
      }
    }

    gateGain.connect(master);
    var panNode = c.createStereoPanner ? c.createStereoPanner() : null;
    if (panNode) {
      panNode.pan.setValueAtTime(panDegeri(o.kulak), t);
      master.connect(panNode).connect(analyser || c.destination);
      nodes.push(panNode);
    } else {
      master.connect(analyser || c.destination);
    }
    master.gain.linearRampToValueAtTime(hedefGain, t + 0.025);

    var timerId = null;
    if (mod === "kesikli") {
      var acik = true;
      timerId = global.setInterval(function () {
        if (!aktifTon) return;
        acik = !acik;
        var now = c.currentTime;
        gateGain.gain.cancelScheduledValues(now);
        gateGain.gain.linearRampToValueAtTime(acik ? 1 : 0.001, now + 0.02);
      }, 220);
    }

    aktifTon = { ctx: c, osc: osc, masterGain: master, gateGain: gateGain, panNode: panNode, kulak: o.kulak || "", mod: mod, freq: freq, db: db, timerId: timerId, nodes: nodes };
    if (global.NexTRKonusanCizgi && typeof global.NexTRKonusanCizgi.setDalga === "function") {
      global.NexTRKonusanCizgi.setDalga(true);
    }
    if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.notifyActive === "function") {
      global.NexTRAudioRouter.notifyActive("ses_motoru", true);
    }
    return true;
  }

  /* Çalmakta olan tonu kesintisiz gerçek zamanlı günceller */
  function tonGuncelle(opts) {
    if (!aktifTon) return;
    var o = opts || {};
    var yeniMod = o.mod ? String(o.mod) : aktifTon.mod;
    if (yeniMod !== aktifTon.mod) {
      tonBaslat({ freq: o.freq || aktifTon.freq, db: o.db !== undefined ? o.db : aktifTon.db, kulak: o.kulak !== undefined ? o.kulak : aktifTon.kulak, mod: yeniMod });
      return;
    }
    var c = aktifTon.ctx;
    var t = c.currentTime;
    if (o.freq !== undefined && aktifTon.osc) {
      var f = Math.max(60, Math.min(12000, Number(o.freq) || 1000));
      aktifTon.freq = f;
      aktifTon.osc.frequency.setTargetAtTime(f, t, 0.015);
    }
    if (o.db !== undefined) {
      aktifTon.db = Number(o.db);
      aktifTon.masterGain.gain.setTargetAtTime(dbToGain(aktifTon.db), t, 0.02);
    }
    if (o.kulak !== undefined && aktifTon.panNode) {
      aktifTon.kulak = o.kulak;
      aktifTon.panNode.pan.setTargetAtTime(panDegeri(o.kulak), t, 0.015);
    }
  }

  /* Doğal / Çevresel Ses Rehabilitasyon Örnekleri (12 Doğal Örnek) */
  var DOGAL_SESLER = [
    { id: "kus", kisa: "Kuş", baslik: "Kuş Cıvıltısı (3–5 kHz)", alt: "Yüksek frekans ince ayırt etme", aciklama: "Tiz ötüş örüntüsü ile yüksek frekans farkındalığı.", rozet: "3–5 kHz" },
    { id: "yagmur", kisa: "Yağmur", baslik: "Doğal Yağmur Sesi", alt: "Geniş bant sakin fon", aciklama: "Geniş spektrumlu doğal yağmur uyaranı ve gürültü toleransı.", rozet: "Geniş Bant" },
    { id: "su", kisa: "Akarsu", baslik: "Akarsu Şırıltısı", alt: "Modülasyonlu su akışı", aciklama: "500–2500 Hz arası değişken su akışı ritmi.", rozet: "500–2.5k" },
    { id: "zil", kisa: "Kapı Zili", baslik: "İki Tonlu Kapı Zili", alt: "Ding-Dong günlük uyarı", aciklama: "Ev içi temel farkındalık ve lokalizasyon uyaranı.", rozet: "650/520 Hz" },
    { id: "telefon", kisa: "Telefon", baslik: "Çalan Telefon Sesi", alt: "Orta frekans ritmik zil", aciklama: "Gündelik iletişim çağrısı fark etme ve ayırt etme.", rozet: "440/480 Hz" },
    { id: "saat", kisa: "Saat", baslik: "Duvar Saati Tik-Tak", alt: "Temporal kısa darbe", aciklama: "Saniyelik kısa geçici darbelerle zaman çözümleme.", rozet: "1 Hz Darbe" },
    { id: "piyano", kisa: "Piyano", baslik: "Do Majör Piyano Akoru", alt: "Müzikal harmonik perde", aciklama: "261–329–392 Hz harmonik tını ile perde eğitimi.", rozet: "261–392 Hz" },
    { id: "kedi", kisa: "Kedi", baslik: "Kedi Miyavlaması", alt: "Değişken intonasyonlu vokal", aciklama: "Çıkıp inen frekans konturu ile prozodik takip.", rozet: "450–900 Hz" },
    { id: "korna", kisa: "Trafik", baslik: "Uzak Trafik / Korna", alt: "Alçak-orta uyarı tonu", aciklama: "Sokak güvenliği için alçak frekans yönelimi.", rozet: "340/425 Hz" },
    { id: "alkis", kisa: "Alkış", baslik: "Ritmik Alkış / Tempo", alt: "Hızlı genlik zarfı", aciklama: "Başlangıç-bitiş (attack) ayırt etme egzersizi.", rozet: "Genlik Zarfı" },
    { id: "ling", kisa: "Ling-6", baslik: "Ling-6 Doğal Konuşma Sesi", alt: "/m/, /u/, /a/, /i/, /ş/, /s/ sırası", aciklama: "Doğal Türkçe ses sentezi ile konuşma bandı doğrulaması.", rozet: "Konuşma" },
    { id: "turkce", kisa: "Konuşma", baslik: "Doğal Türkçe Cümle Akışı", alt: "Yavaş / net odyolog konuşması", aciklama: "Gürültüde veya sessizde doğal Türkçe kelime/cümle tekrarı.", rozet: "TTS Doğal" }
  ];

  function dogalSesDurdur() {
    dogalIstekNo += 1;
    if (!aktifDogal) return;
    var d = aktifDogal;
    aktifDogal = null;
    try {
      if (d.timerId) global.clearInterval(d.timerId);
      d.nodes.forEach(function (n) {
        try { if (typeof n.stop === "function") n.stop(); } catch (_) {}
        try { if (typeof n.disconnect === "function") n.disconnect(); } catch (_) {}
      });
    } catch (_) {}
    if (global.speechSynthesis && d.isSpeech) {
      try { global.speechSynthesis.cancel(); } catch (_) {}
    }
    if (global.NexTRKonusanCizgi && typeof global.NexTRKonusanCizgi.setDalga === "function") {
      global.NexTRKonusanCizgi.setDalga(false);
    }
    if (!aktifTon && global.NexTRAudioRouter && typeof global.NexTRAudioRouter.notifyActive === "function") {
      global.NexTRAudioRouter.notifyActive("ses_motoru", false);
    }
  }

  function dogalSesBaslat(kod, db, snrDb, kulak) {
    dogalSesDurdur();
    var buIstekId = dogalIstekNo;
    var refDb = db !== undefined ? db : 60;
    var seviye = dbToGain(refDb);
    var arkaPlan = snrDb !== undefined && snrDb < 20 ? seviye * Math.pow(10, -Number(snrDb) / 22) : 0;

    var c = baglamAl();
    if (!c) {
      if (kod === "ling" || kod === "turkce") {
        var yedekMetin = kod === "ling"
          ? "mı, u, a, i, şı, sı"
          : "Merhaba, şimdi beni dikkatle dinleyin ve duyduğunuz kelimeleri tekrarlayın. Bahçede güneş parlıyor.";
        if (global.NexTRKonusanCizgi && typeof global.NexTRKonusanCizgi.seslendir === "function") {
          global.NexTRKonusanCizgi.seslendir(yedekMetin, { zorla: true, hiz: 0.92 });
        }
        aktifDogal = { timerId: null, nodes: [], isSpeech: true };
        return true;
      }
      return false;
    }
    var master = c.createGain();
    master.gain.value = seviye;
    var panNode = c.createStereoPanner ? c.createStereoPanner() : null;
    if (panNode) {
      panNode.pan.setValueAtTime(panDegeri(kulak), c.currentTime);
      master.connect(panNode).connect(analyser || c.destination);
    } else {
      master.connect(analyser || c.destination);
    }
    var nodes = panNode ? [master, panNode] : [master];

    // Opsiyonel gürültü tabanı (SNR rehabilitasyonu için)
    if (arkaPlan > 0.001) {
      var nLen = Math.floor(c.sampleRate * 2);
      var nBuf = c.createBuffer(1, nLen, c.sampleRate);
      var nCh = nBuf.getChannelData(0);
      for (var k = 0; k < nLen; k++) nCh[k] = Math.random() * 2 - 1;
      var nSrc = c.createBufferSource();
      nSrc.buffer = nBuf;
      nSrc.loop = true;
      var nFlt = c.createBiquadFilter();
      nFlt.type = "lowpass";
      nFlt.frequency.value = 1800;
      var nG = c.createGain();
      nG.gain.value = Math.min(0.18, arkaPlan);
      nSrc.connect(nFlt).connect(nG).connect(analyser || c.destination);
      nSrc.start();
      nodes.push(nSrc, nFlt, nG);
    }

    if (kod === "ling" || kod === "turkce") {
      var mp3Yol = kod === "ling" ? "/static/audio/ling6_tr.mp3" : "/static/audio/konusma_tr.mp3";
      var metin = kod === "ling"
        ? "mı, u, a, i, şı, sı"
        : "Merhaba, şimdi beni dikkatle dinleyin ve duyduğunuz kelimeleri tekrarlayın. Bahçede güneş parlıyor.";
      aktifDogal = { ctx: c, masterGain: master, db: refDb, timerId: null, nodes: nodes, isSpeech: false, reqId: buIstekId };
      if (typeof global.fetch === "function") {
        global.fetch(mp3Yol).then(function (r) {
          if (!r || !r.ok) throw new Error("static_mp3_err");
          return r.arrayBuffer();
        }).then(function (buf) {
          if (buIstekId !== dogalIstekNo || !aktifDogal) return null;
          return c.decodeAudioData(buf);
        }).then(function (audioBuf) {
          if (!audioBuf || buIstekId !== dogalIstekNo || !aktifDogal) return;
          if (c.state === "suspended") {
            try { c.resume(); } catch (_) {}
          }
          var src = c.createBufferSource();
          src.buffer = audioBuf;
          src.connect(master);
          nodes.push(src);
          src.onended = function () {
            if (buIstekId === dogalIstekNo && aktifDogal) {
              dogalSesDurdur();
            }
          };
          src.start(0);
        }).catch(function () {
          if (buIstekId !== dogalIstekNo) return;
          if (aktifDogal) aktifDogal.isSpeech = true;
          if (global.NexTRKonusanCizgi && typeof global.NexTRKonusanCizgi.seslendir === "function") {
            global.NexTRKonusanCizgi.seslendir(metin, { zorla: true, hiz: 0.92 });
          }
        });
      } else {
        aktifDogal.isSpeech = true;
        if (global.NexTRKonusanCizgi && typeof global.NexTRKonusanCizgi.seslendir === "function") {
          global.NexTRKonusanCizgi.seslendir(metin, { zorla: true, hiz: 0.92 });
        }
      }
      return true;
    }

    var timerId = null;
    if (kod === "yagmur" || kod === "su") {
      var len = Math.floor(c.sampleRate * 2);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      var src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      var flt = c.createBiquadFilter();
      flt.type = kod === "yagmur" ? "bandpass" : "lowpass";
      flt.frequency.value = kod === "yagmur" ? 1600 : 950;
      flt.Q.value = 0.7;
      src.connect(flt).connect(master);
      src.start();
      nodes.push(src, flt);
    } else if (kod === "piyano") {
      [261.6, 329.6, 392.0, 523.2].forEach(function (f) {
        var o = c.createOscillator();
        var g = c.createGain();
        o.type = "triangle";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.32, c.currentTime);
        g.gain.exponentialRampToValueAtTime(0.015, c.currentTime + 2.4);
        o.connect(g).connect(master);
        o.start();
        nodes.push(o, g);
      });
    } else {
      function vurus() {
        if (!aktifDogal) return;
        var now = c.currentTime;
        var o = c.createOscillator();
        var g = c.createGain();
        if (kod === "kus") {
          o.type = "sine";
          o.frequency.setValueAtTime(2900, now);
          o.frequency.exponentialRampToValueAtTime(4400, now + 0.08);
          o.frequency.exponentialRampToValueAtTime(3200, now + 0.16);
          g.gain.setValueAtTime(0.65, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        } else if (kod === "zil") {
          o.type = "sine";
          o.frequency.setValueAtTime(660, now);
          o.frequency.setValueAtTime(523, now + 0.35);
          g.gain.setValueAtTime(0.7, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        } else if (kod === "telefon") {
          o.type = "triangle";
          o.frequency.setValueAtTime(440, now);
          g.gain.setValueAtTime(0.55, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        } else if (kod === "saat") {
          o.type = "square";
          o.frequency.setValueAtTime(1400, now);
          g.gain.setValueAtTime(0.4, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        } else if (kod === "kedi") {
          o.type = "triangle";
          o.frequency.setValueAtTime(480, now);
          o.frequency.linearRampToValueAtTime(860, now + 0.25);
          o.frequency.linearRampToValueAtTime(440, now + 0.65);
          g.gain.setValueAtTime(0.6, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        } else if (kod === "korna") {
          o.type = "sawtooth";
          o.frequency.setValueAtTime(340, now);
          g.gain.setValueAtTime(0.35, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        } else {
          o.type = "sine";
          o.frequency.setValueAtTime(1000, now);
          g.gain.setValueAtTime(0.5, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        }
        o.connect(g).connect(master);
        o.start(now);
        o.stop(now + 0.85);
      }
      aktifDogal = { ctx: c, masterGain: master, db: refDb, timerId: null, nodes: nodes, isSpeech: false };
      vurus();
      var aralik = kod === "kus" ? 420 : kod === "saat" ? 950 : kod === "alkis" ? 360 : 1200;
      timerId = global.setInterval(vurus, aralik);
      aktifDogal.timerId = timerId;
    }
    if (!aktifDogal) aktifDogal = { ctx: c, masterGain: master, db: refDb, timerId: timerId, nodes: nodes, isSpeech: false };
    if (global.NexTRKonusanCizgi && typeof global.NexTRKonusanCizgi.setDalga === "function") {
      global.NexTRKonusanCizgi.setDalga(true);
    }
    if (global.NexTRAudioRouter && typeof global.NexTRAudioRouter.notifyActive === "function") {
      global.NexTRAudioRouter.notifyActive("ses_motoru", true);
    }
    return true;
  }

  global.NexTRSesMotoru = {
    tonBaslat: tonBaslat,
    tonGuncelle: tonGuncelle,
    tonDurdur: tonDurdur,
    caliyorMu: function () { return Boolean(aktifTon); },
    getAudioContext: baglamAl,
    getAnalyser: getAnalyser,
    mikrofonBagla: mikrofonBagla,
    mikrofonKes: mikrofonKes,
    dogalSesler: DOGAL_SESLER,
    dogalSesBaslat: dogalSesBaslat,
    dogalSesDurdur: dogalSesDurdur,
    dogalCaliyorMu: function () { return Boolean(aktifDogal); },
    ayarOku: ayarOku,
    ayarKaydet: ayarKaydet
  };
})(window);
