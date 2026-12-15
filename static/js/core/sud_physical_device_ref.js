/* ==========================================================================
   SUDELOJI — GERÇEK FİZİKSEL KLİNİK CİHAZ HARİTASI & REFERANS MODALI
   0xCF Endüstriyel Minimalist Modal · Görsel + Port/Soket + Klinik Not
   ========================================================================== */
(function (global) {
  "use strict";

  const DEVICE_REF_MAP = {
    ac40: {
      kod: "ac40",
      baslik: "AC40 Klinik Saf Ses Odyometresi",
      gercekCihaz: "Interacoustics AC40 / Madsen Astera²",
      kategori: "Saf Ses & Konuşma Odyometrisi (IEC 60645-1 · Tip 1)",
      img: "/static/resimler/ac40.png",
      fallbackSvg: "/static/img/devices/ac40.svg",
      portlar: [
        { ad: "Hava Yolu (AC R / AC L)", aciklama: "TDH-39, DD45 veya HDA-300 / ER-3A insert kulaklık çıkışı (Kırmızı = Sağ, Mavi = Sol)." },
        { ad: "Kemik Vibratörü (B71 / B81)", aciklama: "Mastoid veya frontal yerleşim; 250–4000 Hz arası koklear rezerv ölçümü." },
        { ad: "Maskeleme Çıkışı (NBN)", aciklama: "Karşı kulakta dar bant gürültü ile çapraz işitmeyi önleme (Hood Plateau)." },
        { ad: "Hasta Yanıt Butonu & Talkback", aciklama: "Ses geçirmez kabin hastası tepki anahtarı ve çift yönlü iletişim mikrofonu." },
      ],
      klinikNot: "1000 Hz ile başlanır; Hughson-Westlake (+5 / -10 dB) protokolü izlenir. Hava-kemik farkı ≥ 15 dB veya interaural fark ≥ transdüser IA olduğunda karşı kulak maskelenir.",
    },
    konusma: {
      kod: "konusma",
      baslik: "Konuşma Odyometrisi (SRT · WRS · MCL/UCL)",
      gercekCihaz: "Interacoustics AC40 / Madsen Astera²",
      kategori: "İki Kanallı Konuşma Odyometresi",
      img: "/static/resimler/konusma.png",
      fallbackSvg: "/static/img/devices/konusma.svg",
      portlar: [
        { ad: "Kanal 1 (Konuşma Sinyali)", aciklama: "WAV/MP3 veya canlı ses (MLV) VU metre kontrollü kulaklık/insert çıkışı." },
        { ad: "Kanal 2 (Speech Noise / SSN)", aciklama: "Asimetrik işitmede karşı kulağa konuşma spektrumlu gürültü maskelemesi." },
        { ad: "Serbest Alan Hoparlörleri (45°)", aciklama: "İşitme cihazlı/İmplantlı serbest alan kazanç doğrulaması." },
      ],
      klinikNot: "SRT, 3 heceli kelimelerle saf ses ortalamasıyla (±6 dB) tutarlı olmalıdır. WRS (PB-25) genellikle SRT + 35–40 dB SL seviyesinde uygulanır.",
    },
    sisi: {
      kod: "sisi",
      baslik: "SISI · Tone Decay · ABLB Bataryası",
      gercekCihaz: "Interacoustics AC40 / Madsen Astera²",
      kategori: "Eşik Üstü Koklear / Retrokoklear Ayırım",
      img: "/static/resimler/sisi.png",
      fallbackSvg: "/static/img/devices/sisi.svg",
      portlar: [
        { ad: "AC +1 dB Modülasyon Çıkışı", aciklama: "20 dB SL taşıyıcı üzerinde her 5 saniyede +1 dB (200 ms) artış üretimi." },
        { ad: "Hasta Sayacı & Kronometre", aciklama: "20 uyaranda yüzde skor (%70–100 koklear rekrütman) ve 60 sn ton çürümesi kaydı." },
      ],
      klinikNot: "Yüksek SISI (%70+) koklear patolojiyi; Tone Decay ≥ 30 dB çürüme retrokoklear adaptasyonu düşündürür.",
    },
    ten: {
      kod: "ten",
      baslik: "TEN (HL) Koklear Ölü Bölge Testi",
      gercekCihaz: "Interacoustics AC40 / Madsen Astera²",
      kategori: "Threshold Equalizing Noise (Moore Kriteri)",
      img: "/static/resimler/ten.png",
      fallbackSvg: "/static/img/devices/ten.svg",
      portlar: [
        { ad: "TEN(HL) Maskeleme Mikseri", aciklama: "Saf ton + geniş bant eşitlenmiş gürültünün aynı kulağa ipsilateral miksajı." },
        { ad: "Hassas 2 dB Adım Attenuatörü", aciklama: "Ölü bölge sınırında (±2 dB) net eşik ayrımı sağlar." },
      ],
      klinikNot: "TEN seviyesinin ≥ 10 dB üzerinde kalan ve aynı zamanda işitme eşiğinden ≥ 10 dB kötüleşen sonuçlarda koklear ölü bölge pozitiftir.",
    },
    timpanometri: {
      kod: "timpanometri",
      baslik: "Klinik Timpanometri & Akustik Refleks",
      gercekCihaz: "Interacoustics Titan / GSI TympStar Pro",
      kategori: "Orta Kulak İmitans Analizörü (IEC 60645-5)",
      img: "/static/resimler/timpanometri.png",
      fallbackSvg: "/static/img/devices/timpanometri.svg",
      portlar: [
        { ad: "Prob Ucu (3 Kanallı Port)", aciklama: "226/1000 Hz prob tonu hoparlörü, ölçüm mikrofonu ve +200 → -400 daPa hava pompası." },
        { ad: "Kontralateral TDH/Insert Jakı", aciklama: "Karşı kulaktan 500–4000 Hz akustik refleks uyaranı gönderimi." },
        { ad: "Kulak İçi Basınç Seal LED", aciklama: "Hava kaçağı (Leak) olmadan sızdırmazlık kilidi göstergesi." },
      ],
      klinikNot: "6 aydan küçük yenidoğanlarda kıkırdak kanal esnekliği nedeniyle mutlaka 1000 Hz prob tonu kullanılmalıdır. Jerger Tip A/As/Ad/B/C ile orta kulak değerlendirilir.",
    },
    abr: {
      kod: "abr",
      baslik: "ABR / BERA İşitsel Beyin Sapı Yanıtı",
      gercekCihaz: "Interacoustics Eclipse / Natus Navigator Pro",
      kategori: "Uyarılmış İşitsel Potansiyel Sistemi (AEP)",
      img: "/static/resimler/abr.png",
      fallbackSvg: "/static/img/devices/abr.svg",
      portlar: [
        { ad: "3/4 Elektrot Preamp Kablosu", aciklama: "Verteks/Yüksek alın (+), Test kulağı mastoid/lobül (−), Karşı mastoid/alın (Toprak). Empedans < 5 kΩ." },
        { ad: "ER-3A / Shielded Insert", aciklama: "Elektromanyetik artefaktı (ECochG/CM karışmasını) önlemek için zırhlı tüp dönüştürücü." },
        { ad: "Optik Hasta İzolasyonu", aciklama: "Şebeke parazitinden arınmış tıbbi izolasyon modülü." },
      ],
      klinikNot: "Nörolojik taramada 80 dB nHL'de Dalga I, III, V latansları ve I–V ≤ 4.4 ms santral iletim süresi incelenir. ANSD şüphesinde Rarefaction/Condensation polarite karşılaştırılır.",
    },
    assr: {
      kod: "assr",
      baslik: "ASSR Çoklu-Frekans Kararlı Durum Yanıtı",
      gercekCihaz: "Interacoustics Eclipse / Natus Navigator Pro",
      kategori: "Frekansa Özgü Nesnel Eşik Tahmini",
      img: "/static/resimler/assr.png",
      fallbackSvg: "/static/img/devices/assr.svg",
      portlar: [
        { ad: "Binaural Zırhlı Insert (ER-3A)", aciklama: "500, 1000, 2000, 4000 Hz AM/FM taşıyıcıların aynı anda sağ/sol kulağa sunumu." },
        { ad: "EEG Preamp Girişi (40/80 Hz)", aciklama: "Faz-kilitli FFT spektral analiz için düşük gürültülü diferansiyel yükselteç." },
      ],
      klinikNot: "Uyku/sedasyon altında 80–90 Hz modülasyon hızı kullanılır; çok ileri kayıplarda eHL tahmini için vazgeçilmezdir.",
    },
    vemp: {
      kod: "vemp",
      baslik: "cVEMP · oVEMP & ECochG",
      gercekCihaz: "Interacoustics Eclipse / Natus Navigator Pro",
      kategori: "Vestibüler Uyarılmış Miyojenik Potansiyeller",
      img: "/static/resimler/vemp.png",
      fallbackSvg: "/static/img/devices/vemp.svg",
      portlar: [
        { ad: "EMG Geri Bildirim & Preamp", aciklama: "SCM kas kasılmasını (50–150 µV) gerçek zamanlı izleyen yüzey elektrot girişi." },
        { ad: "500 Hz Yüksek Şiddet Insert / B81", aciklama: "Sakkül (cVEMP) ve utrikül (oVEMP) uyarımı için 95–100 dB nHL kısa ton patlaması." },
      ],
      klinikNot: "Asimetri oranı hesaplaması için SCM EMG rektifiye amplitüd kontrolü zorunludur (> %35 asimetri klinik anlamlı kabul edilir).",
    },
    oae: {
      kod: "oae",
      baslik: "OAE Otoakustik Emisyon (DPOAE / TEOAE)",
      gercekCihaz: "Otodynamics ILO292 / Madsen AccuScreen",
      kategori: "Dış Tüy Hücresi (OHC) Fonksiyon Analizi",
      img: "/static/resimler/oae.png",
      fallbackSvg: "/static/img/devices/oae.svg",
      portlar: [
        { ad: "Çift Alıcı/Verici Mini Prob (f₁ + f₂)", aciklama: "DPOAE için f₂/f₁ = 1.22 (L₁/L₂ = 65/55 dB SPL) iki ayrı minyatür alıcı + düşük gürültülü mikrofon." },
        { ad: "Kalibrasyon Test Kavitesi (1 cc)", aciklama: "Seans öncesi prob mikrofon/hoparlör yanıt doğrulama boşluğu." },
      ],
      klinikNot: "Frekans bantlarında SNR ≥ 6 dB ve güvenilir gürültü tabanı şarttır; orta kulak efüzyonu emisyon iletimini bloke edebilir.",
    },
    "yenidogan-tarama": {
      kod: "yenidogan-tarama",
      baslik: "Yenidoğan İşitme Tarama (TEOAE + AABR)",
      gercekCihaz: "Otodynamics ILO292 / Madsen AccuScreen",
      kategori: "UDİTP Protokolü Tarama Konsolu",
      img: "/static/resimler/yenidogan-tarama.png",
      fallbackSvg: "/static/img/devices/yenidogan-tarama.svg",
      portlar: [
        { ad: "Yenidoğan Tek Kullanımlık Prob", aciklama: "3.5–4.5 mm yumuşak silikon uçlu TEOAE tarama probu." },
        { ad: "AABR Hidrojelli Kulak Kuplörü", aciklama: "35 dB nHL klik AABR için yapışkan kulak kapçığı ve tek parça elektrot kablosu." },
      ],
      klinikNot: "Yoğun bakım bebeklerinde (ANSD riski) yalnızca OAE yeterli değildir; AABR (35 dB nHL) birlikte uygulanmalıdır.",
    },
    "rem-fit": {
      kod: "rem-fit",
      baslik: "REM-FIT Gerçek Kulak Ölçümü",
      gercekCihaz: "Audioscan Verifit2 / Interacoustics Affinity Compact",
      kategori: "Prob Mikrofon İşitme Cihazı Doğrulama",
      img: "/static/resimler/rem-fit.png",
      fallbackSvg: "/static/img/devices/rem-fit.svg",
      portlar: [
        { ad: "Referans & Prob Silikon Tüp Modülü", aciklama: "Kulak zarına ~3–5 mm kala yerleştirilen ince prob tüpü ve kulak arkası referans mikrofonu." },
        { ad: "Kalibre Serbest Alan Hoparlörü", aciklama: "0°/45° azimutta 50, 65 ve 80 dB SPL ISTS konuşma sinyali sunumu." },
      ],
      klinikNot: "REUG ile kulak kanalı rezonansı ölçülür; 50/65/80 dB ISTS seviyelerinde REAR eğrilerinin NAL-NL2 veya DSL v5 hedefine ±3 dB RMS içinde oturması sağlanır.",
    },
    hit: {
      kod: "hit",
      baslik: "HIT Test Kutusu (IEC 60118-7)",
      gercekCihaz: "Audioscan Verifit2 / Interacoustics Affinity Compact",
      kategori: "Akustik Ses İzolasyon Test Kutusu & 2cc Coupler",
      img: "/static/resimler/hit.png",
      fallbackSvg: "/static/img/devices/hit.svg",
      portlar: [
        { ad: "2 cc HA-1 / HA-2 Coupler & IEC 711", aciklama: "BTE, RIC ve ITE işitme cihazı çıkış/kazanç/THD ölçüm yuvası." },
        { ad: "Test Kutusu Referans Mikrofonu", aciklama: "Kapalı odada 50/60/90 dB SPL girdi geri beslemesi ve pil akım probu." },
      ],
      klinikNot: "OSPL90, Full-On Gain (50 dB), Eşdeğer Giriş Gürültüsü (EIN) ve harmonik distorsiyon fabrika toleranslarıyla kıyaslanır.",
    },
    "coupler-box": {
      kod: "coupler-box",
      baslik: "711 Coupler & Pasif Mercek Test Kutusu",
      gercekCihaz: "Audioscan Verifit2 / Interacoustics Affinity Compact",
      kategori: "IEC 60318-4 Kulak Simülatörü",
      img: "/static/resimler/coupler-box.png",
      fallbackSvg: "/static/img/devices/coupler-box.svg",
      portlar: [
        { ad: "IEC 60318-4 (711) Yapay Kulak", aciklama: "Gerçek insan kulak kanalı akustik empedansını taklit eden ölçüm mikrofonu." },
        { ad: "Pasif Akustik Mercek Bağlantı Soketi", aciklama: "Horn 40 ve Helmholtz 41A/41B akustik kazanç karakterizasyonu." },
      ],
      klinikNot: "3B üretilmiş pasif akustik mercek prototiplerinin 250–8000 Hz arası rezonans tepe noktalarını ve kazancını doğrular.",
    },
    otoskop: {
      kod: "otoskop",
      baslik: "Video Otoskop & Timpanik Membran",
      gercekCihaz: "Welch Allyn MacroView / MedRx Video Otoscope",
      kategori: "Dijital Dış Kulak Yolu & Zar Görüntüleme",
      img: "/static/resimler/otoskop.png",
      fallbackSvg: "/static/img/devices/otoskop.svg",
      portlar: [
        { ad: "USB-C / UVC Makro Kamera Probu", aciklama: "LED koaksiyel aydınlatmalı 2.75–4.25 mm spekulum uçlu dijital optik başlık." },
        { ad: "Pnömatik İnflasyon Portu", aciklama: "Zar hareketliliğini değerlendirmek için puar bağlantı girişi." },
      ],
      klinikNot: "Odyometri ve timpanometri öncesinde mutlaka buşon, yabancı cisim veya zar perforasyonu ekarte edilmelidir.",
    },
    vng: {
      kod: "vng",
      baslik: "VNG Videonistagmografi Konsolu",
      gercekCihaz: "Interacoustics VisualEyes 525",
      kategori: "Kızılötesi Göz Hareketi & Vestibüler Lab",
      img: "/static/resimler/vng.png",
      fallbackSvg: "/static/img/devices/vng.svg",
      portlar: [
        { ad: "IR Kızılötesi VNG Gözlüğü", aciklama: "Tam karanlıkta fiksasyon blokajlı, 100–250 Hz çift/tek göz pupil takip kamerası." },
        { ad: "Kalorik Hava/Su İrigatörü & Ekran", aciklama: "Okülomotor (sakkad/pursuit/OPK) stimülasyon ve sıcak/soğuk kalorik uyaran." },
      ],
      klinikNot: "Yavaş faz hızı (SPV °/sn) analizinde spontan, gaze ve Dix-Hallpike pozisyonel nistagmus yönü ve fiksasyon baskılaması kontrol edilir.",
    },
    vestibuler: {
      kod: "vestibuler",
      baslik: "Vestibüler Değerlendirme & Denge Lab",
      gercekCihaz: "Interacoustics VisualEyes 525",
      kategori: "Baş Savurma (vHIT) & Kalorik / Pozisyonel Test",
      img: "/static/resimler/vestibuler.png",
      fallbackSvg: "/static/img/devices/vestibuler.svg",
      portlar: [
        { ad: "IMU Jiroskop + IR Kamera Gözlüğü", aciklama: "6 yarım daire kanalı düzleminde baş/göz hızı eşzamanlı örnekleme." },
        { ad: "Kalibrasyon Lazer Nokta Verici", aciklama: "Test öncesi ±15° göz-baş koordinasyon kalibrasyonu." },
      ],
      klinikNot: "VOR kazancı < 0.75–0.80 ve covert/overt catch-up sakkadları periferik vestibülopati lehinedir.",
    },
    vhit: {
      kod: "vhit",
      baslik: "vHIT Video Head Impulse Test",
      gercekCihaz: "Interacoustics VisualEyes 525",
      kategori: "6 Kanal Yüksek Frekans VOR Analizi",
      img: "/static/resimler/vhit.png",
      fallbackSvg: "/static/img/devices/vhit.svg",
      portlar: [
        { ad: "Yüksek Hızlı (250 fps) Göz Kamerası", aciklama: "150–300 °/sn pasif baş savurmalarında mikrosakkad yakalama." },
      ],
      klinikNot: "Lateral, LARP ve RALP düzlemlerinde baş hızı yeterli iken örtük ve açık sakkadları ayırır.",
    },
    ling6: {
      kod: "ling6",
      baslik: "Ling-6 Konuşma Sesleri Doğrulama",
      gercekCihaz: "Interacoustics AC40 / Serbest Alan Stüdyosu",
      kategori: "Pediatrik İşitme Cihazı / CI Fonksiyonel Kontrol",
      img: "/static/resimler/ling6.png",
      fallbackSvg: "/static/img/devices/ling6.svg",
      portlar: [
        { ad: "Kalibre Hoparlör / Canlı Ses Mikrofonu", aciklama: "/m/, /u/, /a/, /i/, /ş/, /s/ seslerinin 50–65 dB SPL sunumu." },
      ],
      klinikNot: "Her terapi veya ders başında cihazlı çocuğun 250 Hz–6 kHz arası tüm konuşma spektrumuna erişimini doğrular.",
    },
    vokoder: {
      kod: "vokoder",
      baslik: "Koklear İmplant Vokoder Simülatörü",
      gercekCihaz: "Sudeloji DSP · CI İşlemci Emülatörü",
      kategori: "Bant Geçişli Zarflı Spektral Çözünürlük",
      img: "/static/resimler/vokoder.png",
      fallbackSvg: "/static/img/devices/vokoder.svg",
      portlar: [
        { ad: "Binaural Monitör Çıkışı", aciklama: "4–16 kanal arası ACE/CIS spektral bant azaltma önizlemesi." },
      ],
      klinikNot: "Aile danışmanlığı ve eğitimde koklear implantın kanal sayısı ile konuşma algısı ilişkisini somutlaştırır.",
    },
    rt60: {
      kod: "rt60",
      baslik: "Oda Akustiği & RT60 Çınlama Süresi",
      gercekCihaz: "NTi Audio XL2 / Sınıf I SLM Analizör",
      kategori: "ISO 3382 Çınlama & NC Gürültü Kriteri",
      img: "/static/resimler/rt60.png",
      fallbackSvg: "/static/img/devices/rt60.svg",
      portlar: [
        { ad: "Ölçüm Mikrofonu (Omnidirectional)", aciklama: "500–2000 Hz arası 60 dB sönümleme eğrisi ve ortam gürültüsü ölçümü." },
      ],
      klinikNot: "Sınıf ve rehabilitasyon odalarında ideal RT60 ≤ 0.4–0.6 sn aralığında olmalıdır.",
    },
    hood: {
      kod: "hood",
      baslik: "Hood Maskeleme Platosu Eğitim Konsolu",
      gercekCihaz: "Interacoustics AC40 / Eğitim Modülü",
      kategori: "Karşı Kulak Maskeleme & Plato Analizi",
      img: "/static/resimler/hood.png",
      fallbackSvg: "/static/img/devices/hood.svg",
      portlar: [
        { ad: "Test & Maske Çift Attenuatör", aciklama: "10 dB efektif maskeleme artışına karşın eşik stabilitesi (≥ 30 dB plato)." },
      ],
      klinikNot: "Yetersiz maskeleme, gerçek plato bölgesi ve aşırı maskeleme sınırlarını uygulamalı öğretir.",
    },
    rgdt: {
      kod: "rgdt",
      baslik: "RGDT Rastgele Boşluk Algılama",
      gercekCihaz: "Interacoustics AC40 / Klinik İşlemleme Modülü",
      kategori: "Zamansal Çözünürlük (0–40 ms)",
      img: "/static/resimler/rgdt.png",
      fallbackSvg: "/static/img/devices/rgdt.svg",
      portlar: [
        { ad: "Binaural Ton Çifti Üreteci", aciklama: "500–4000 Hz arasında 0–40 ms boşluklu çift ton sunumu." },
      ],
      klinikNot: "Çift tonu tutarlı biçimde 'iki ayrı ses' olarak ayırt edebildiği en kısa süre normalde ≤ 20 ms'dir.",
    },
    snr: {
      kod: "snr",
      baslik: "Gürültüde Konuşma (SNR-50) & Kayıp Sim.",
      gercekCihaz: "Interacoustics AC40 / SNR-QuickSIN İstasyonu",
      kategori: "Sinyal-Gürültü Oranı & İşitsel Empati",
      img: "/static/resimler/snr.png",
      fallbackSvg: "/static/img/devices/snr.svg",
      portlar: [
        { ad: "Çift Kanal Sinyal + Babble Gürültü", aciklama: "AC40 odyogramına göre şekillendirilmiş işitme kaybı + SNR düşümü." },
      ],
      klinikNot: "Gürültüde konuşma anlama kaybını (SNR Loss dB) ölçer ve işitme cihazı yönlü mikrofon ihtiyacını belirler.",
    },
    tinnitus: {
      kod: "tinnitus",
      baslik: "Tinnitus Akustik Eşleştirme & Notch",
      gercekCihaz: "Interacoustics AC40 / Yüksek Frekans Modülü",
      kategori: "Perde/Şiddet Eşleştirme, MML & THI",
      img: "/static/resimler/tinnitus.png",
      fallbackSvg: "/static/img/devices/tinnitus.svg",
      portlar: [
        { ad: "Yüksek Çözünürlüklü Frekans Üreteci", aciklama: "125–12000 Hz perde eşleştirme ve dar çentik (notch) terapi filtresi." },
      ],
      klinikNot: "Minimum Maskeleme Seviyesi (MML) ve Rezidüel İnhibisyon süresi kaydedilerek THI skalası ile izlenir.",
    },
    capd: {
      kod: "capd",
      baslik: "CAPD Merkezi İşitsel İşlemleme",
      gercekCihaz: "Madsen Astera² / Binaural Dikotik İstasyon",
      kategori: "GIN · Frekans Örüntü · Dikotik Rakam",
      img: "/static/resimler/capd.png",
      fallbackSvg: "/static/img/devices/capd.svg",
      portlar: [
        { ad: "Bağımsız L/R Dikotik Kanal", aciklama: "Sağ ve sol kulağa eşzamanlı farklı uyaran (Dikotik Rakam / Binaural Entegrasyon)." },
      ],
      klinikNot: "Periferik işitme normal olduğu halde gürültüde anlama güçlüğü çeken vakalarda beyin sapı/kortikal işlemlemeyi sınar.",
    },
    "koklear-implant": {
      kod: "koklear-implant",
      baslik: "Koklear İmplant MAP & NRT Telemetri",
      gercekCihaz: "Cochlear Custom Sound / MED-EL MAESTRO",
      kategori: "22 Kanallı İntrakoklear Empedans & ECAP",
      img: "/static/resimler/koklear-implant.png",
      fallbackSvg: "/static/img/devices/koklear-implant.svg",
      portlar: [
        { ad: "RF İletim Bobini & İşlemci Ara Birimi", aciklama: "İmplant alıcı-uyarıcısına çift yönlü telemetri, empedans (kΩ) ve NRT/ECAP okuma." },
      ],
      klinikNot: "Açık/kısa devre elektrot taramasından sonra tüm aktif kanallarda T (Eşik) ve C/M (Konfor) seviyeleri dengelenir.",
    },
    wbt: {
      kod: "wbt",
      baslik: "Geniş Bant Timpanometri (Titan WBT)",
      gercekCihaz: "Interacoustics Titan WBT / Wideband",
      kategori: "226–8000 Hz Absorbans & Rezonans Frekansı (RF)",
      img: "/static/resimler/wbt.png",
      fallbackSvg: "/static/img/devices/wbt.svg",
      portlar: [
        { ad: "WBT Geniş Bant Prob Başlığı", aciklama: "Tek basınç taramasında (-300..+200 daPa) klik uyaranıyla 226–8000 Hz enerji absorbansı ölçümü." },
        { ad: "Pompa & Kalibrasyon Boşluğu Soketi", aciklama: "0.5 / 2.0 / 5.0 ml akustik boşluk referans kalibrasyon ve basınç kontrol hattı." },
      ],
      klinikNot: "Rezonans frekansı (RF) kaymaları ve ortam/tepe basınç farkıyla otoskleroz, kemikçik ayrılması ve EOM ayırt edilir.",
    },
  };

  const SLUG_ALIAS = {
    speech: "konusma",
    tymp: "timpanometri",
    tympanometry: "timpanometri",
    vestibular: "vestibuler",
    vocoder: "vokoder",
    rem_fit: "rem-fit",
    bera: "abr",
  };

  function normDeviceCode(raw) {
    const k = String(raw || "").trim().toLowerCase().replace(/_/g, "-");
    if (!k) return "";
    if (DEVICE_REF_MAP[k]) return k;
    const alt = SLUG_ALIAS[k] || SLUG_ALIAS[k.replace(/-/g, "_")];
    return alt && DEVICE_REF_MAP[alt] ? alt : "";
  }

  function resolveCurrentDeviceCode() {
    const bodySlug = normDeviceCode(document.body?.dataset?.cihazSlug || document.body?.dataset?.deviceKey);
    if (bodySlug) return bodySlug;
    const p = String((global.location && global.location.pathname) || "").toLowerCase();
    const m = p.match(/\/cihaz\/([a-z0-9_-]+)/);
    const pathSlug = normDeviceCode(m && m[1]);
    if (pathSlug) return pathSlug;
    const focusedSlug = normDeviceCode(document.body?.dataset?.focusedDevice);
    if (focusedSlug) return focusedSlug;
    const activeK2 = document.querySelector(".k2-dev-btn.active, [data-k2-dev].active");
    if (activeK2) {
      const k = normDeviceCode(activeK2.dataset.dev || activeK2.dataset.k2Dev);
      if (k) return k;
    }
    try {
      const sp = new URLSearchParams(global.location.search || "");
      const q = normDeviceCode(sp.get("dev") || sp.get("mod"));
      if (q) return q;
    } catch {}
    return "ac40";
  }

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  function closeModal() {
    const el = document.getElementById("sudPhysRefBackdrop");
    if (el) el.remove();
  }

  function openModal(deviceCode) {
    closeModal();
    const kod = DEVICE_REF_MAP[String(deviceCode || "").toLowerCase()] ? String(deviceCode).toLowerCase() : resolveCurrentDeviceCode();
    const ref = DEVICE_REF_MAP[kod] || DEVICE_REF_MAP.ac40;

    const bd = document.createElement("div");
    bd.id = "sudPhysRefBackdrop";
    bd.style.cssText = "position:fixed;inset:0;z-index:2147482000;background:rgba(15,23,42,0.72);display:flex;align-items:center;justify-content:center;padding:16px;";
    bd.setAttribute("role", "dialog");
    bd.setAttribute("aria-modal", "true");
    bd.setAttribute("aria-label", ref.baslik + " Fiziksel Referans");

    const portsHtml = (ref.portlar || []).map((pt) =>
      `<li style="margin-bottom:6px;font-size:12.5px;line-height:1.45;"><strong>${esc(pt.ad)}:</strong> <span style="opacity:0.86;">${esc(pt.aciklama)}</span></li>`
    ).join("");

    bd.innerHTML = `
      <div style="width:min(740px,100%);max-height:90vh;overflow:auto;background:var(--nx-surface,#ffffff);color:var(--nx-text-1,#0f172a);border:1px solid var(--nx-border,#cbd5e1);border-radius:10px;padding:16px 18px;box-shadow:0 20px 50px rgba(0,0,0,0.35);font-family:system-ui,-apple-system,'Segoe UI',sans-serif;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:1px solid var(--nx-border,#e2e8f0);padding-bottom:10px;margin-bottom:12px;">
          <div>
            <div style="font-size:11.5px;color:var(--nx-muted,#64748b);">${esc(ref.kategori)}</div>
            <h2 style="margin:2px 0 0;font-size:16.5px;font-weight:700;">${esc(ref.baslik)}</h2>
            <div style="margin-top:4px;font-size:12.5px;color:#1d4ed8;font-weight:600;">Gerçek Klinik Karşılığı: ${esc(ref.gercekCihaz)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" id="sudPhysRef3dBtn" style="height:30px;padding:0 10px;border-radius:6px;border:1px solid var(--nx-accent,#0284c7);background:rgba(2,132,199,0.08);color:var(--nx-accent,#0284c7);cursor:pointer;font-size:12px;font-weight:600;">3B Simülasyon</button>
            <button type="button" id="sudPhysRefCloseBtn" style="height:30px;padding:0 12px;border-radius:6px;border:1px solid var(--nx-border,#cbd5e1);background:transparent;color:inherit;cursor:pointer;font-size:12.5px;">Kapat</button>
          </div>
        </div>

        <div style="border:1px solid var(--nx-border,#cbd5e1);border-radius:8px;overflow:hidden;background:#f8fafc;margin-bottom:12px;">
          <img src="${esc(ref.img)}" alt="${esc(ref.gercekCihaz)}" style="display:block;width:100%;max-height:240px;object-fit:contain;"
            data-fb="${esc(ref.fallbackSvg || ("/static/img/devices/" + ref.kod + ".svg"))}"
            onerror="if(this.dataset.triedSvg!=='1'){this.dataset.triedSvg='1';this.src=this.dataset.fb;}else{this.style.display='none';this.nextElementSibling.style.display='block';}" />
          <div style="display:none;padding:14px;text-align:center;color:#334155;font-size:12px;">
            Teknik Ön Panel Şeması (${esc(ref.gercekCihaz)})
          </div>
        </div>

        <div style="margin-bottom:10px;">
          <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">Fiziksel Soket / Port Yerleşimi ve Bağlantılar</div>
          <ul style="margin:0;padding-left:18px;">${portsHtml}</ul>
        </div>

        <div style="padding:9px 11px;border:1px solid var(--nx-border,#cbd5e1);border-radius:7px;font-size:12.5px;line-height:1.5;background:rgba(148,163,184,0.08);">
          <strong>Klinik Uygulama Notu:</strong> ${esc(ref.klinikNot)}
        </div>
      </div>
    `;

    bd.addEventListener("click", (ev) => { if (ev.target === bd) closeModal(); });
    document.body.appendChild(bd);
    document.getElementById("sudPhysRefCloseBtn")?.addEventListener("click", closeModal);
    document.getElementById("sudPhysRef3dBtn")?.addEventListener("click", () => {
      closeModal();
      ensure3dSimulatorLoaded(() => { global.SudDeviceSim3D?.open?.(ref.kod); });
    });
    const onEsc = (ev) => {
      if (ev.key === "Escape") {
        closeModal();
        document.removeEventListener("keydown", onEsc);
      }
    };
    document.addEventListener("keydown", onEsc);
  }

  function renderDeviceHero(deviceCode) {
    /* Görev B: Aktif ölçüm/kontrol cihaz sayfalarından stüdyo görseli kaldırıldı.
       Stüdyo görseli yalnızca Vitrin, Fiziksel Cihaz modalı ve ?ekran=aciklama (Açıklama sekmesi) içinde gösterilir. */
    const kod = normDeviceCode(deviceCode) || resolveCurrentDeviceCode();
    const ref = DEVICE_REF_MAP[kod] || DEVICE_REF_MAP.ac40;
    const fb = ref.fallbackSvg || ("/static/img/devices/" + ref.kod + ".svg");

    const buildHeroHtml = () => `
      <div class="sud-dev-hero sud-dev-hero-aciklama" data-cihaz-hero="${esc(ref.kod)}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;margin:4px auto 10px;padding:6px 8px;width:100%;text-align:center;">
        <img src="${esc(ref.img)}?v=20261247" alt="${esc(ref.baslik)}" data-fb="${esc(fb)}"
          onclick="window.SudPhysicalDeviceRef&&window.SudPhysicalDeviceRef.open('${esc(ref.kod)}')"
          onerror="if(this.dataset.triedSvg!=='1'){this.dataset.triedSvg='1';this.src=this.dataset.fb;}"
          style="display:block;max-height:190px;width:auto;max-width:100%;object-fit:contain;border-radius:10px;cursor:pointer;border:none;box-shadow:0 6px 20px rgba(15,23,42,0.08);" />
      </div>`;

    document.querySelectorAll(".sud-dev-hero-wrap").forEach((el) => el.remove());

    const paneAciklama = document.getElementById("paneAciklama");
    if (paneAciklama) {
      if (!paneAciklama.querySelector(".sud-dev-hero")) {
        const kutu = paneAciklama.querySelector(".nx-aciklama-kutu");
        const wrap = document.createElement("div");
        wrap.innerHTML = buildHeroHtml();
        if (wrap.firstElementChild) {
          paneAciklama.insertBefore(wrap.firstElementChild, kutu || paneAciklama.lastElementChild);
        }
      }
      return;
    }

    if (isExplanationRequested()) {
      const k2Host = document.getElementById("sudK2DeviceHeroHost");
      if (k2Host) {
        k2Host.innerHTML = buildHeroHtml();
      }
    }
  }

  function decorateDeviceCards() {
    /* Kullanici istegi uzerine cihaz kartlarina resim enjeksiyonu kaldirildi; yalnizca cihaz sayfası ust hero ve modal aktiftir. */
  }

  function isExplanationRequested() {
    try {
      const sp = new URLSearchParams(global.location.search || "");
      if (String(sp.get("ekran") || "").toLowerCase() === "aciklama") return true;
    } catch {}
    const h = String((global.location && global.location.hash) || "").toLowerCase();
    return h === "#aciklama" || h === "#paneaciklama";
  }

  function openExplanationIfRequested(deviceCode) {
    if (!isExplanationRequested()) return;
    const kod = normDeviceCode(deviceCode) || resolveCurrentDeviceCode();
    const ref = DEVICE_REF_MAP[kod] || DEVICE_REF_MAP.ac40;

    const applyStaticPane = () => {
      const p4 = document.getElementById("paneAciklama");
      if (p4) {
        ["paneKontrol", "paneGrafik", "paneAyarlar"].forEach((pid) => {
          const el = document.getElementById(pid);
          if (el) el.classList.remove("is-active");
        });
        p4.classList.add("is-active");
        const bAck = document.getElementById("btnAciklamaAc");
        if (bAck) bAck.classList.add("is-active");
        const navAck = document.getElementById("nxBarAciklamaBtn");
        if (navAck) navAck.classList.add("is-active");
        const ov = document.getElementById("nxVakaBaglaOverlay");
        if (ov) ov.remove();
        try {
          global.dispatchEvent(new CustomEvent("nx-ekran-degisti", {
            detail: { ekran: "aciklama", baslik: "Cihaz Açıklama ve Protokol" },
          }));
        } catch {}
        return true;
      }
      return false;
    };

    if (applyStaticPane()) {
      global.setTimeout(applyStaticPane, 40);
      return;
    }

    const k2Host = document.getElementById("sudK2DeviceHeroHost");
    if (k2Host && !document.getElementById("sudK2InlineAciklama")) {
      const portsHtml = (ref.portlar || []).map((pt) =>
        `<li style="margin-bottom:4px;font-size:12px;line-height:1.45;"><strong>${esc(pt.ad)}:</strong> <span style="opacity:0.86;">${esc(pt.aciklama)}</span></li>`
      ).join("");
      const card = document.createElement("div");
      card.id = "sudK2InlineAciklama";
      card.style.cssText = "max-width:780px;margin:6px auto 12px;padding:12px 14px;border:1px solid var(--nx-border,#cbd5e1);border-radius:10px;background:var(--nx-surface,#ffffff);color:var(--nx-text-1,#0f172a);text-align:left;";
      card.innerHTML = `
        <div style="font-size:11.5px;color:var(--nx-muted,#64748b);">${esc(ref.kategori)} · Gerçek Klinik Karşılığı: <strong>${esc(ref.gercekCihaz)}</strong></div>
        <h3 style="margin:4px 0 8px;font-size:15px;font-weight:700;">${esc(ref.baslik)} — Klinik Açıklama &amp; Protokol</h3>
        <ul style="margin:0 0 8px;padding-left:18px;">${portsHtml}</ul>
        <div style="font-size:12px;line-height:1.5;opacity:0.9;"><strong>Klinik Uygulama Notu:</strong> ${esc(ref.klinikNot)}</div>
      `;
      k2Host.appendChild(card);
    }
  }

  function ensure3dSimulatorLoaded(cb) {
    if (global.SudDeviceSim3D && typeof global.SudDeviceSim3D.open === "function") {
      if (typeof cb === "function") cb();
      return;
    }
    if (document.getElementById("sud3dSimScript")) {
      if (typeof cb === "function") global.setTimeout(cb, 120);
      return;
    }
    const sc = document.createElement("script");
    sc.id = "sud3dSimScript";
    sc.src = "/static/js/core/device_sim_3d.js?v=20261248";
    sc.onload = () => { if (typeof cb === "function") cb(); };
    document.head.appendChild(sc);
  }

  function initHeroListeners() {
    renderDeviceHero();
    openExplanationIfRequested();
    const isDeviceCtx = Boolean(
      document.body && (document.body.dataset.cihazSlug || document.getElementById("paneKontrol") || /^\/cihaz\//i.test(global.location.pathname || ""))
    );
    if (isDeviceCtx) ensure3dSimulatorLoaded();
    document.addEventListener("click", (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest(".k2-dev-btn, [data-k2-dev]") : null;
      if (btn) {
        const dev = normDeviceCode(btn.dataset.dev || btn.dataset.k2Dev);
        if (dev) global.setTimeout(() => renderDeviceHero(dev), 20);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      decorateDeviceCards(document);
      initHeroListeners();
    });
  } else {
    decorateDeviceCards(document);
    initHeroListeners();
  }

  global.SudPhysicalDeviceRef = {
    MAP: DEVICE_REF_MAP,
    resolveCurrentDeviceCode,
    getRef: (kod) => DEVICE_REF_MAP[normDeviceCode(kod) || String(kod || "").toLowerCase()] || null,
    renderHero: renderDeviceHero,
    decorateDeviceCards,
    open: openModal,
    close: closeModal,
  };
})(window);
