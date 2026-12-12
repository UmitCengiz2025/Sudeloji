(function (global) {
  "use strict";

  const STYLE_KEY = "sudeloji_speech_style_v1";
  const VARIETY_KEY = "sudeloji_speech_variety_v1";
  const STYLE_CSS_ID = "sud-maestro-coach-css";

  function loadVarietyState() {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(VARIETY_KEY) || "{}");
      return {
        recent: (parsed && typeof parsed.recent === "object" && parsed.recent) || {},
        lastWord: String(parsed?.lastWord || ""),
      };
    } catch {
      return { recent: {}, lastWord: "" };
    }
  }

  function saveVarietyState(st) {
    try { sessionStorage.setItem(VARIETY_KEY, JSON.stringify(st)); } catch {}
  }

  function firstWordOf(txt) {
    const clean = String(txt || "").trim().replace(/^\d+[.)]\s*/, "");
    return clean.split(/\s+/)[0]?.toLocaleLowerCase("tr-TR")?.replace(/[.,:;!?]+$/, "") || "";
  }

  function pickFresh(bucket, options, candidateFirstWordFn) {
    if (!Array.isArray(options) || !options.length) return "";
    const st = loadVarietyState();
    const recent = Array.isArray(st.recent[bucket]) ? st.recent[bucket] : [];
    const pool = options.filter((opt, idx) => !recent.includes(idx));
    const usable = pool.length ? pool : options;
    let chosenIdx = -1;
    for (let i = 0; i < options.length; i++) {
      if (!usable.includes(options[i])) continue;
      if (candidateFirstWordFn) {
        const fw = firstWordOf(candidateFirstWordFn(options[i]));
        if (fw && st.lastWord && fw === st.lastWord) continue;
      }
      chosenIdx = i;
      break;
    }
    if (chosenIdx < 0) {
      chosenIdx = options.indexOf(usable[0]);
      if (chosenIdx < 0) chosenIdx = 0;
    }
    st.recent[bucket] = [chosenIdx, ...recent.filter((x) => x !== chosenIdx)].slice(0, Math.min(options.length - 1, 2));
    saveVarietyState(st);
    return options[chosenIdx];
  }

  function markLastSpokenWord(txt) {
    const fw = firstWordOf(txt);
    if (!fw) return;
    const st = loadVarietyState();
    st.lastWord = fw;
    saveVarietyState(st);
  }

  function joinClause(prefix, body) {
    const p = String(prefix || "");
    let b = String(body || "").trim().replace(/^\s*(?:\d+[.)]\s*|birinci\s+|ikinci\s+|üçüncü\s+|önce\s+)/i, "");
    if (!b) return p.trim();
    if (!p) return b;
    if (/[:.!?]$/.test(p.trim())) return `${p.trim()} ${b}`;
    const keepUpper = /^([A-ZÇĞİÖŞÜ]{2,}|\/|\d|Tanı|Sağ|Sol|Başkent|Sudeloji|Ling|Hood|Timpanometri|Otoskopik|Koklear|Klinik)/.test(b);
    if (!keepUpper) b = b.charAt(0).toLocaleLowerCase("tr-TR") + b.slice(1);
    return `${p.trim()} ${b}`;
  }

  function defaultSpeechStyle() {
    return {
      dialect: "standart",   // standart | trakya | ege | karadeniz | ic_anadolu | guneydogu
      satireMode: "kapali",  // kapali | samimi | ince | babacan
      satireDose: 35,        // 0..100
      clinicalLock: true,    // tani / kritik uyarilarda her zaman notr kal
      foreignStyle: "neutral", // neutral | warm | light_wit
    };
  }

  const DIALECT_META = {
    standart: { label: "Standart İstanbul Türkçesi", prefixes: [""], suffixes: [""], vocab: [] },
    trakya: {
      label: "Rumeli / Trakya Şivesi",
      prefixes: ["Bak buraya: ", "Şöyle dinleyelim: "],
      suffixes: [" — terazimiz şaşmaz!", " — gayet yerinde oldu!"],
      vocab: [[/şimdi\b/gi, "hemen şincik"], [/çok iyi/gi, "on numara"], [/lütfen /gi, ""]],
    },
    ege: {
      label: "Ege / İzmir Ağzı",
      prefixes: ["Şöyle yapalım: ", "Rahatça bakalım: "],
      suffixes: [" — haydi devam edelim.", " — rahatça ilerleyiverelim."],
      vocab: [[/şimdi\b/gi, "şindik"], [/tamam\b/gi, "oldubitti"]],
    },
    karadeniz: {
      label: "Karadeniz Ağzı",
      prefixes: ["Bak şuna: ", "Şuraya dikkat edelum: "],
      suffixes: [" — tamamdir!", " — gayet temiz oldi!"],
      vocab: [[/şimdi\b/gi, "ha şindi"], [/lütfen /gi, ""]],
    },
    ic_anadolu: {
      label: "İç Anadolu / Ankara Ağzı",
      prefixes: ["Şöyle bakalım: ", "Gelin şu ayarı tutalım: "],
      suffixes: [" — gayet temiz oldu ha.", " — düzenli gidiyor."],
      vocab: [[/şimdi\b/gi, "birezden"], [/tamam\b/gi, "oldu gitti"]],
    },
    guneydogu: {
      label: "Güneydoğu / Sıcak Anadolu",
      prefixes: ["Gönül rahatlığıyla, ", "Güzelce bakalım: "],
      suffixes: [" — eline sağlık, bereketli olsun.", " — şifa ve kolaylık olsun."],
      vocab: [[/şimdi\b/gi, "hele şimdi"], [/çok iyi/gi, "vallahi harika"]],
    },
  };

  const DEVICE_GUIDES = {
    home: [
      { label: "Ana Modül Seçimi", action: "Klinik cihazlar, oyun stüdyosu, vaka arşivi veya akademi kartlarından birini seçin.", why: "Her bölüm dikkat dağıtmayan tek ekran düzeninde açılır." },
      { label: "Kalibrasyon & Hoparlör", action: "Ölçüme geçmeden önce kalibrasyon durumunu ve üstteki Hoparlör / AI anahtarlarını ayarlayın.", why: "Seçtiğiniz hoparlör ve AI ayarları tüm sayfalarda korunur." },
    ],
    cihaz_hub: [
      { label: "Test Bataryası Seçimi", action: "Vakanın yaşına ve şikayetine göre 5 klinik gruptaki 27 cihazdan ilgili olanı açın.", why: "Orta kulak için Timpanometri veya OAE, davranışsal eşik için AC40 ile başlamak standarttır." },
      { label: "Sıralı Klinik Akış", action: "Her cihaz ekranında ölçümü tamamladıktan sonra AI panelindeki yorum ve sonraki adım butonunu kullanın.", why: "Geçmiş bulgular sonraki cihaz yorumuna otomatik taşınır." },
    ],
    studyo_hub: [
      { label: "Pediatrik Oyun & Ses Stüdyosu", action: "Yaş grubuna uygun işitsel oyunu seçin veya Aile Sesi kaydı ekleyin.", why: "Çocuğun tanıdığı seslerle rehabilitasyon uyumu hızlanır." },
      { label: "Seans Takibi", action: "Oyun doğruluğu ve tepki süresi otomatik olarak Gelişim Raporuna işlenir.", why: "Ebeveyn ve akademisyen oturumlar arası gelişimi izleyebilir." },
    ],
    oda: [
      { label: "Anonim Vaka Kodu & QR", action: "KVKK uyumlu anonim vaka kodunu seçin ve gerekirse ikinci tablet için QR kodu okutun.", why: "Tüm cihaz ölçümleri ve seans kayıtları aktif vaka kodu altında toplanır." },
    ],
    "k2:ac40": [
      { label: "Başlangıç Frekansı & Kulak", action: "Sağ (R) veya Sol (L) kulak seçin ve 1000 Hz ile başlayıp 30 dB HL sunun.", why: "1000 Hz test-tekrar test güvenilirliği en yüksek frekanstır." },
      { label: "10 Aşağı / 5 Yukarı Eşik", action: "Yanıt varsa şiddeti 10 dB azaltın, yoksa 5 dB artırın ve 'Eşiği İşaretle'ye basın.", why: "Modifiye Hughson-Westlake prosedürü gerçek işitme eşiği verir." },
      { label: "Kemik Yolu & Maskeleme", action: "Hava-kemik farkı ≥ 15 dB ise 'Kemik Yolu' ve 'Maske' modlarını açıp karşı kulağı maskeleyin.", why: "Kafatası kemik iletiminin karşı kokleaya geçişini önlemek gerekir." },
    ],
    "k2:speech": [
      { label: "SRT Konuşmayı Alma Eşiği", action: "Üç heceli SRT listesini açın; doğru tekrarda 5 dB inip yanlışta 5 dB çıkarak eşiği kaydedin.", why: "SRT değeri saf ses ortalaması (SSO) ile ±6 dB uyumlu olmalıdır." },
      { label: "WRS/SDS & Dinamik Aralık", action: "SRT + 35 dB düzeyinde PB-25 kelime ayırt etme yüzdesini ve MCL/UCL rahat-rahatsız düzeyleri ölçün.", why: "Cihaz kazancı ve MPO sınırı için dinamik aralık kritik veridir." },
    ],
    "k2:ling6": [
      { label: "Alçak-Yüksek Frekans Erişimi", action: "Bir metre mesafeden /m/, /u/, /a/, /i/, /ş/, /s/ seslerini rastgele sunup boş deneme ekleyin.", why: "250–8000 Hz konuşma bandına işitme cihazı veya implant erişimini doğrular." },
      { label: "Algılama ve Tanıma", action: "Çocuk sesi duyduğunda 'Algıladı', tekrar ettiğinde 'Tanıdı' düğmesini işaretleyin.", why: "Yüksek frekans /s/ ve /ş/ eksikleri ince ayar gereksinimini gösterir." },
    ],
    "k2:vocoder": [
      { label: "Spektral Kanal Karşılaştırması", action: "Orijinal kayıtla başlayıp ardından 16, 8 ve 4 kanallı koklear implant simülasyonunu dinletin.", why: "Aileye ve öğrenciye koklear implantta frekans çözünürlüğünün nasıl değiştiğini öğretir." },
      { label: "Zarf Kesim Frekansı", action: "Zarf kesim frekansını değiştirerek zamansal bilginin konuşma anlaşılırlığına etkisini gösterin.", why: "Düşük kanal sayısında zamansal zarf ipuçları önem kazanır." },
    ],
    "k2:rt60": [
      { label: "Akustik Ortam Karşılaştırması", action: "Sessiz Kabin (0.15 sn), Okul Sınıfı (0.65 sn) ve Spor Salonu (2.4 sn) önayarlarını sırayla dinletin.", why: "Yankılanma süresi 0.60 sn üzerine çıktığında ayırt etme hızla düşer." },
      { label: "Sınıf Düzenleme Tavsiyesi", action: "Önerilen pediatrik RT60 sınırı olan ≤ 0.40 sn hedefini rapor notuna ekleyin.", why: "Akustik yalıtım ve FM mikrofon gereksinimini gerekçelendirir." },
    ],
    "k2:hood": [
      { label: "Maskesiz ve Başlangıç NTE", action: "Klinik vakayı seçin, 0 dB maskesiz gölge eşiği işaretleyip başlangıç NTE düzeyine geçin.", why: "Kulaklar arası atenuasyon aşıldığında karşı kulak duyumu gölge eşik yaratır." },
      { label: "Plato Bölgesini Bulma", action: "Beş veya on dB adımlarla arka arkaya üç ölçümlük sabit eşik platosunu doğrulayın.", why: "Plato bölgesi test kulağının gerçek eşiğini verir." },
    ],
    "k2:rgdt": [
      { label: "Zamansal Boşluk Algısı", action: "500–4000 Hz uyaranlarda rastgele 0–40 ms boşluk serisini sunup Tek veya Çift yanıtını alın.", why: "20 ms üzeri eşikler işitsel işlemleme güçlüğüne işaret edebilir." },
      { label: "Bileşik RGDT Skoru", action: "En az 4 frekansı tamamlayarak Bileşik RGDT ortalamasını değerlendirin.", why: "Santral işitsel işlemleme takibinde temel göstergedir." },
    ],
    "k2:snr": [
      { label: "Adaptif SNR-50 Taraması", action: "Gürültüde konuşma cümlelerini okutun; anladıkça 2 dB zorlaştırıp anlamadıkça 2 dB kolaylaştırın.", why: "Gürültüde %50 anlama için gereken sinyal-gürültü oranını belirler." },
      { label: "Aile Kayıp Simülasyonu", action: "AC40 eşiklerini çekip A/B karşılaştırmayla aileye işitme kaybının gürültüdeki etkisini dinletin.", why: "Aile empatisi ve uzaktan mikrofon uyumunu güçlendirir." },
    ],
    "k2:tinnitus": [
      { label: "Çınlama Pitch & Oktav Testi", action: "Kaydırıcı ve oktav karşılaştırma testiyle hastanın çınlama frekansını ve düzeyini eşleştirin.", why: "Oktav karışıklığını elemek doğru çentik merkez frekansını belirler." },
      { label: "Notch Maskeleme & THI", action: "Yarım veya bir oktav çentik filtresiyle pembe gürültüyü dinletip THI skorunu kaydedin.", why: "Lateral inhibisyon mekanizmasıyla çınlama algısını baskılamaya yardımcı olur." },
    ],
    "k2:tymp": [
      { label: "Prob Tonu Seçimi", action: "Yetişkin ve büyük çocuklar için 226 Hz, altı aydan küçük bebekler için 1000 Hz seçin.", why: "Yenidoğan kulak kanalındaki kıkırdak titreşim artefaktını 1000 Hz önler." },
      { label: "Basınç Taraması Başlat", action: "Vaka şablonu veya ECV/Ytm/TPP seçip basınç taramasını başlatın.", why: "+200'den -400 daPa'ya süpürme orta kulak paternini netleştirir." },
      { label: "Akustik Refleks Matrisi", action: "İpsilateral / Kontralateral 500–4000 Hz 85+ dB HL uyaranı verin ve Δ ml sapmasını gözleyin.", why: "Stapes refleksi VII–VIII. sinir arkını ve otosklerozu doğrulamaya yardımcı olur." },
    ],
    "k2:oae": [
      { label: "Protokol & Ortam Gürültüsü", action: "DPOAE veya TEOAE seçin ve ortam gürültüsünün 35 dB SPL altında olduğundan emin olun.", why: "Yüksek ortam gürültüsü yanlış KALDI sonucuna yol açabilir." },
      { label: "OAE Taramasını Başlat", action: "OAE taramasını başlatıp frekans bantlarının +6 dB SNR barajını geçip geçmediğini izleyin.", why: "Dış tüy hücresi sağlığı için her bantta SNR ≥ 6 dB aranır." },
    ],
    "k2:abr": [
      { label: "Uyaran & Polarite", action: "Tarama için Klik (Alternating) seçin; ANSD şüphesinde Rarefaction/Condensation karşılaştırın.", why: "Polarite değişimiyle ters dönen dalga koklear mikrofonik ayrımını sağlar." },
      { label: "Şelale & I–V Analizi", action: "80 dB nHL düzeyinde ortalama alarak I–III–V dalgalarını çıkarın ve eşiği 10 dB'e kadar takip edin.", why: "I–V > 4.4 ms gecikmesi santral iletim uzaması açısından önemlidir." },
    ],
    "k2:vestibular": [
      { label: "vHIT ve VNG Seçimi", action: "Yüksek hızlı baş savurma (VOR) için vHIT, nistagmus & SPV için VNG modunu seçin.", why: "Her yarım daire kanalı farklı patolojilerde tutulur." },
      { label: "Covert / Overt Sakkad", action: "Başlat düğmesiyle göz hızı eğrisini izleyin; baş durduktan sonraki pikler Overt sakkadtır.", why: "Düşük VOR kazancı ve catch-up sakkad vestibüler hipofonksiyonu gösterir." },
    ],
    "k2:sisi": [
      { label: "Ayırıcı Test Seçimi", action: "Koklear rekrütman için SISI (%70–100), sinir yorgunluğu için Tone Decay veya ABLB seçin.", why: "Eşik üstü testler koklear ve retrokoklear lezyon yerini ayırt eder." },
      { label: "Test & Karşılaştırma", action: "Canlı testi veya 20-deneme simülasyonunu çalıştırarak yüzde skorunu hesaplayın.", why: "1 dB artışların ≥%70 algılanması iç kulak tutulumuna işaret eder." },
    ],
    "k2:hit": [
      { label: "2 cc Coupler Giriş Seviyesi", action: "OSPL90, RTG ve FOG eğrilerini karşılaştırıp elektroakustik tarama başlatın.", why: "İşitme cihazının maksimum çıkışı IEC 60118-7 sınırında kalmalıdır." },
      { label: "THD & EIN Kontrolü", action: "Alt tablodaki EIN ≤ 26 dB ve THD ≤ %3 değerlerinin 'GEÇTİ' olduğunu doğrulayın.", why: "Yüksek THD hoparlör arızasını veya filtre tıkanıklığını gösterir." },
    ],
    "k2:assr": [
      { label: "Çoklu-Frekans Taşıyıcılar", action: "500, 1000, 2000 ve 4000 Hz AM/FM taşıyıcılarını aktif edip faz-kilitli (PC) tarama başlatın.", why: "Pediatrik ve uyuyan hastalarda frekansa özgü tahmini davranışsal eşikler elde edilir." },
      { label: "Düzeltme & Odyogram Aktarımı", action: "Ölçüm tamamlanınca tahmini eHL (estimated HL) tablosunu ve AC40 referans farkını doğrulayın.", why: "Frekansa göre değişen ABR→eHL düzeltme faktörleri aşırı amplifikasyonu önler." },
    ],
    "k2:rem_fit": [
      { label: "REUG & Prob Yerleşimi", action: "Kulak zarına ~5 mm mesafede (28–31 mm) açık kulak kazancını (REUG) ölçüp NAL-NL2 hedefini seçin.", why: "Yanlış prob derinliği 4–6 kHz'de yapay çökme üreterek yanlış kazanç ayarına yol açar." },
      { label: "REAR / REIG Doğrulama", action: "50, 65 ve 80 dB ISTS konuşma girişlerinde REAR eğrisini ±5 dB NAL-NL2 koridoruna oturtun.", why: "Gerçek kulak kazancı üreticinin ilk-uygulama tahmininden belirgin şekilde sapabilir." },
    ],
    "k2:vemp": [
      { label: "cVEMP vs. oVEMP & EMG", action: "500 Hz tone-burst uyaranda SCM kas EMG normalizasyonunu kontrol edin; oVEMP için yukarı bakışı sabitleyin.", why: "Asimetri oranı > %35 sakküler (cVEMP) veya utriküler (oVEMP) vestibüler zayıflığı düşündürür." },
      { label: "ECochG SP/AP Oranı", action: "90 dB nHL klik uyaranda SP/AP genlik oranını ölçün (normal < 0.35–0.40).", why: "Artmış SP/AP oranı endolenfatik hidrops / Ménière hastalığını destekler." },
    ],
    "k2:capd": [
      { label: "Dikotik Rakamlar & REA", action: "İki kulaktan eşzamanlı sunulan çift rakam testinde sağ/sol kulak yüzdelerini ve kulak asimetrisini hesaplayın.", why: "Klasik periferik odyogram normal olsa bile işitsel ayırma/bütünleme bozukluğu saptanabilir." },
      { label: "FPT & GDT Zamansal Tarama", action: "Frekans Örüntü (FPT) ve Boşluk Algısı (GDT ≤ 8 ms) alt testlerini tamamlayın.", why: "Mülazeme, korpus kallozum aktarımı ve zamansal çözünürlük merkezi işlemleme profilini belirler." },
    ],
    "k2:ten": [
      { label: "TEN (HL) Seviye Seçimi", action: "Test frekansındaki mutlak eşikten ~10 dB daha yüksek TEN gürültü seviyesi seçin (ör. eşik +10 dB).", why: "Çok düşük TEN gürültüsü maskelemeyi yetersiz bırakır; gereksiz yüksek seviye rahatsızlık verir." },
      { label: "Ölü Bölge Kriteri", action: "Maskeli eşiğin hem TEN seviyesinden ≥10 dB yüksek hem de mutlak eşikten ≥10 dB sapma gösterdiğini doğrulayın.", why: "İç tüy hücresi (IHC) ölü bölgesinde aşırı kazanç konuşma netliğini bozabilir (dead-region yönetimi)." },
    ],
    control: [
      { label: "Yaş, Kategori & Kartlar", action: "Oyun & Dünya bölümünden ses kategorisi seçin; yetişkin veya çocuk modunda rahatça uygulayın.", why: "Görsel karmaşa olmadan saf işitsel ayırt etmeye odaklanılır." },
      { label: "Yeni Ses Çal", action: "'Yeni Ses Çal' butonuna basın; ses bitince doğru kart seçilmesini bekleyin.", why: "Tepki süresi ve konfüzyon matrisi Gelişim ekranına kaydedilir." },
    ],
    gelisim: [
      { label: "Boylamsal Gelişim İncelemesi", action: "Başarı %, tepki süresi grafiklerini ve Ölçüm Yorumları & Video/Ses Arşivi penceresini açın.", why: "Cihaz ölçümleri ile rehabilitasyon ilerlemesini birlikte sunar." },
    ],
    report: [
      { label: "BEP & Ölçüm Yorumları", action: "Konfüzyon ve boyuna grafikleri inceleyip Ölçüm Yorumları & Akademisyen Değerlendirme penceresini açın.", why: "Akademisyenler öğrenci yorumlarını puanlayıp ebeveyn sunumunu onaylayabilir." },
    ],
    kalibrasyon: [
      { label: "Mikrofon İzni & Ortam SPL", action: "Mikrofonu başlatıp ortamın 35–45 dBA altında olduğunu doğrulayın.", why: "Gürültülü oda düşük şiddet eşiklerini maskeler." },
      { label: "SLM / Coupler veya Biyolojik Referans", action: "Ölçüm cihazınız varsa SLM değerini girin; yoksa normal işiten kulakla biyolojik referans alın.", why: "Tarayıcı kulaklıkta mutlak dB HL için harici referans şarttır." },
    ],
    "ayarlar:gorsel": [
      { label: "Tema & Okunabilirlik", action: "Koyu, Aydınlık, Pastel veya Metalik temadan ortama uygun olanı ve yazı boyutunu seçin.", why: "Çalışma ortamına uygun kontrast göz yorgunluğunu azaltır." },
      { label: "Kart Hareketi Kontrolü", action: "3B kart sallanma ve eğim efektlerini istemiyorsanız 'Kart Hareketleri' anahtarını kapalı tutun.", why: "Durağan kartlar dikkati dağılmayan sade medikal görünüm sağlar." },
    ],
    "ayarlar:isitsel": [
      { label: "Çıkış Limiter & Stereo", action: "Üst ses sınırını belirleyip güvenlik sınırlayıcısını açık tutun.", why: "Kulaklıkta ani yüksek ses sıçramasını önler." },
      { label: "Otomatik Mikrofon Bekçisi", action: "Mikrofon izlemeyi açarak dBFS kırpma durumunu ve tek tıkla akustik kontrolü test edin.", why: "Farklı bilgisayar veya kulaklık değişiminde donanımı otomatik yakalar." },
    ],
    "ayarlar:uslup": [
      { label: "Yerel Şive & Nükte Dozu", action: "Tercih ettiğiniz yerel lehçeyi ve nükte dozunu seçip 'Üslubu Sesli Dene'ye basın.", why: "Klinik Güvenlik Kilidi tıbbi uyarıları her zaman ciddi tutar." },
    ],
    "vakalar:liste": [
      { label: "Vaka Ara & Aktif Seç", action: "Listeden vaka kodu/isimle arama yapıp 'Aktif Seç' ile çalışacağınız danışanı belirleyin.", why: "Seçilen vaka kodu AC40, Oda ve Gelişim raporlarıyla otomatik eşleşir." },
    ],
    "vakalar:kayit": [
      { label: "Vaka/Vasi & KVKK Fotoğraf", action: "Vaka ve vasi bilgilerini kaydedin; fotoğraf çekmeden önce KVKK açık rıza onayını işaretleyin.", why: "Veli onayı olmadan hiçbir görsel kaydedilmez." },
    ],
    "vakalar:ses-arsivi": [
      { label: "Dönemsel Sesli & Görüntülü Gelişim", action: "KVKK açık rızasını işaretleyin, ses veya kompakt video kaydını vaka dosyasına ekleyin.", why: "Cihaz ve rehabilitasyon gelişimi ay ay takip edilip paylaşılabilir." },
    ],
    akademi: [
      { label: "Akademi, Öğrenci & Vaka Takibi", action: "Gruplar, Eşleştirme, OSCE veya Vaka Ölçüm Yorumları ekranından öğrenci takibini yönetin.", why: "Akademisyen öğrencinin cihaz ölçüm yorumlarını onaylayıp puanlayabilir." },
    ],
    "akademi:gruplar": [
      { label: "Akademi, Klinik & Kişi Kaydı", action: "Üniversite/klinik birimini, akademisyenleri, öğrencileri ve klinik odyologları tanımlayıp gruplara atayın.", why: "Her akademisyen kendi öğrencilerini ve staj gruplarını tek ekrandan takip edebilir." },
    ],
    "akademi:eslestirme": [
      { label: "Vaka–Öğrenci–Akademisyen Eşleştirme", action: "Vakayı ilgili akademi, grup, öğrenci, akademisyen ve klinik odyologla eşleştirip rol sekmelerinden filtreleyin.", why: "Öğrenci, akademisyen ve klinik kurum vakalarını kendi ekranında net görür." },
    ],
    sistem: [
      { label: "Ayarlar, Lisans & Yedekleme", action: "Görsel/işitsel tercihleri, lisans paketini veya yerel/Google Drive yedeklemelerini yönetin.", why: "Tüm vaka dosyaları yerel cihazda tutulur; bulut paylaşımı lisans sahibinin sorumluluğundadır." },
    ],
  };

  function injectStyles() {
    if (document.getElementById(STYLE_CSS_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_CSS_ID;
    st.textContent = `
      .sud-coach-card {
        border: 1px solid rgba(56, 189, 248, 0.34);
        border-radius: 10px;
        background: rgba(14, 24, 38, 0.72);
        padding: 9px 10px;
        margin-bottom: 8px;
        display: grid;
        gap: 6px;
        font-size: 12px;
      }
      [data-theme="light"] .sud-coach-card,
      [data-theme="pastel"] .sud-coach-card,
      [data-theme="metallic"] .sud-coach-card {
        background: rgba(241, 245, 250, 0.92);
        color: #0f172a;
      }
      .sud-coach-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        font-weight: 700;
        color: #38bdf8;
      }
      .sud-coach-pill {
        font-size: 10px;
        padding: 2px 7px;
        border-radius: 999px;
        border: 1px solid rgba(56,189,248,0.4);
        background: rgba(56,189,248,0.12);
        color: inherit;
      }
      .sud-coach-why {
        font-size: 11px;
        opacity: 0.85;
        line-height: 1.4;
      }
      .sud-coach-nav {
        display: flex;
        gap: 5px;
        flex-wrap: wrap;
      }
      .sud-coach-btn {
        padding: 5px 8px;
        border-radius: 6px;
        border: 1px solid rgba(148,163,184,0.32);
        background: rgba(148,163,184,0.12);
        color: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: border-color .12s ease, filter .12s ease;
      }
      .sud-coach-btn:hover {
        border-color: #38bdf8;
        filter: brightness(1.1);
      }
      .sud-coach-btn.is-replay {
        border-color: rgba(56,189,248,0.52);
        background: rgba(14,165,233,0.18);
      }
    `;
    document.head.appendChild(st);
  }

  class SudMaestroCoach {
    constructor() {
      this.style = this.loadSpeechStyle();
      this.stepIdx = 0;
      this.lastKey = "";
      this._activeAudio = null;
    }

    loadSpeechStyle() {
      try {
        return { ...defaultSpeechStyle(), ...(JSON.parse(localStorage.getItem(STYLE_KEY) || "{}")) };
      } catch {
        return defaultSpeechStyle();
      }
    }

    saveSpeechStyle(patch) {
      this.style = { ...this.style, ...(patch || {}) };
      try {
        localStorage.setItem(STYLE_KEY, JSON.stringify(this.style));
      } catch {}
      this.syncCoachWidgets();
      global.dispatchEvent(new CustomEvent("sudeloji:speech-style-updated", { detail: { ...this.style } }));
      return this.style;
    }

    formatCoachingText(baseText, opts = {}) {
      let txt = String(baseText || "").trim();
      if (!txt) return txt;
      const isCrit = Boolean(opts.isClinicalWarning);
      if (this.style.clinicalLock && isCrit) return txt;

      const lang = (global.SudI18n && typeof global.SudI18n.getLang === "function") ? global.SudI18n.getLang() : "tr";
      if (lang !== "tr") {
        if (this.style.foreignStyle === "light_wit") return `${txt} ✨`;
        if (this.style.foreignStyle === "warm") return `Tip: ${txt}`;
        return txt;
      }

      const d = DIALECT_META[this.style.dialect] || DIALECT_META.standart;
      const sat = this.style.satireMode;
      const dose = Number(this.style.satireDose || 0);

      if (this.style.dialect !== "standart" && dose > 0) {
        (d.vocab || []).forEach(([rx, rep]) => { txt = txt.replace(rx, rep); });
        const pref = pickFresh(`d_pre_${this.style.dialect}`, d.prefixes || [""]);
        const suf = pickFresh(`d_suf_${this.style.dialect}`, d.suffixes || [""]);
        if (dose >= 25 && pref && !txt.startsWith(pref)) txt = pref + txt;
        if (dose >= 60 && suf && !txt.includes(suf)) txt = txt.replace(/[.!?]+$/, "") + suf;
      }

      if (sat !== "kapali" && dose >= 20) {
        if (sat === "ince") {
          txt += dose >= 55 ? " (Kulak burun boğaz şaşırmasın, adım adım temiz gidelim!)" : " (Adım adım temiz ilerleyelim.)";
        } else if (sat === "babacan") {
          txt += dose >= 55 ? " Teraziyi tam tutturuyoruz!" : " Rahat ol, her şey kontrol altında.";
        } else if (sat === "samimi") {
          txt += " Birlikte kolayca hallederiz.";
        }
      }
      return txt;
    }

    detectScreenKey() {
      const path = (global.location.pathname || "/").replace(/\/+$/, "") || "/";
      if (path === "/" || path === "/vitrin") return "home";
      if (path === "/cihaz") return "cihaz_hub";
      if (path === "/studyo") return "studyo_hub";
      if (path === "/oda") return "oda";
      if (path === "/akademi") return "akademi";
      if (path === "/sistem") return "sistem";
      if (path.startsWith("/gelisim")) return "gelisim";
      if (path.startsWith("/analiz/bep")) return "report";
      if (path.startsWith("/ayarlar/")) return `ayarlar:${path.split("/")[2] || "gorsel"}`;
      if (path.startsWith("/vakalar/")) return `vakalar:${path.split("/")[2] || "liste"}`;
      if (path.startsWith("/vakalar")) return "vakalar:liste";
      if (path.startsWith("/akademi/")) return `akademi:${path.split("/")[2] || "gruplar"}`;
      if (path.startsWith("/kalibrasyon")) return "kalibrasyon";
      const mod = document.body?.dataset?.focusedModule || document.querySelector(".view.active")?.id?.replace("view-", "") || "";
      const activeTab = document.querySelector("#view-k2 .k2-panel.active")?.dataset?.k2Panel || document.querySelector("#view-k2 .k2-tab.active")?.dataset?.k2Tab || document.body?.dataset?.focusedDevice || "";
      if (mod === "k2" && activeTab && DEVICE_GUIDES[`k2:${activeTab}`]) return `k2:${activeTab}`;
      if (path.startsWith("/cihaz/")) {
        const slugMap = { timpanometri: "tymp", konusma: "speech", vokoder: "vocoder", vestibuler: "vestibular" };
        const s = path.split("/")[2] || "";
        const norm = slugMap[s] || s;
        if (DEVICE_GUIDES[`k2:${norm}`]) return `k2:${norm}`;
      }
      if (DEVICE_GUIDES[mod]) return mod;
      return "k2:ac40";
    }

    getActiveGuide() {
      const key = this.detectScreenKey();
      if (key !== this.lastKey) {
        this.lastKey = key;
        this.stepIdx = 0;
      }
      const steps = DEVICE_GUIDES[key] || DEVICE_GUIDES["k2:ac40"];
      const idx = Math.max(0, Math.min(steps.length - 1, this.stepIdx));
      return { key, steps, idx, current: steps[idx] };
    }

    stopAudio() {
      if (this._activeAudio) {
        try { this._activeAudio.pause(); this._activeAudio.currentTime = 0; } catch {}
        this._activeAudio = null;
      }
      try { global.speechSynthesis?.cancel?.(); } catch {}
    }

    async speakStep(text) {
      const clean = String(text || "").trim();
      if (!clean) return;
      this.stopAudio();
      if (global.SudCommandLcd && typeof global.SudCommandLcd.speakForced === "function") {
        global.SudCommandLcd.speakForced(clean);
        return;
      }
      try {
        const res = await fetch("/api/ai/tts/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: clean.slice(0, 260),
            voice_profile: (JSON.parse(localStorage.getItem("sudeloji_k1_audio_cfg_v1") || "{}").voiceProfile) || "emel_klinik",
            stage_id: "maestro_coach",
          }),
        });
        const d = await res.json();
        if (d.ready && d.audio_url) {
          const a = new Audio(d.audio_url);
          const mul = global.SudAudioWatchdog ? global.SudAudioWatchdog.getEffectiveGainMultiplier() : 0.85;
          a.volume = Math.min(1, mul);
          this._activeAudio = a;
          a.play().catch(() => {});
          return;
        }
      } catch {}
      if (global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function") {
        const u = new global.SpeechSynthesisUtterance(clean);
        u.lang = "tr-TR";
        global.speechSynthesis.speak(u);
      }
    }

    composeStepSpeech(mode = "intro") {
      const g = this.getActiveGuide();
      const rawLabel = String(g.current.label || "").replace(/^\s*\d+[.)]\s*/, "").trim();
      const rawAction = String(g.current.action || "").trim().replace(/^\s*(?:\d+[.)]\s*|birinci\s+|ikinci\s+|önce\s+)/i, "");
      const rawWhy = String(g.current.why || "").trim();
      const actionStyled = this.formatCoachingText(rawAction, { isClinicalWarning: false });

      let lead = "";
      if (mode === "next") {
        lead = pickFresh("next", ["Devamında ", "Sıradaki aşamada ", "Bunu takiben ", "Ardından ", "Şimdi de ", "İlerlerken "], (o) => o || actionStyled);
      } else if (mode === "prev") {
        lead = pickFresh("prev", ["Bir adım geriye dönelim: ", "Az önceki kontrole bakalım: ", "Önceki aşamayı hatırlayalım: "], (o) => o || actionStyled);
      } else if (mode === "detail") {
        lead = pickFresh("detail", ["", "Bu bölümde hedefimiz şu: ", "Kısaca özetleyecek olursak ", "Klinik protokol gereği "], (o) => o || actionStyled);
      } else {
        lead = pickFresh("intro", ["", "Bu ekranda ", "Aktif bölümde ", "Şimdi burada ", "Klinik akışta ", "Hazırsanız ", "Bu testte "], (o) => o || rawLabel || actionStyled);
      }

      const whyBridge = pickFresh("why", ["", "Çünkü ", "Bunun klinik karşılığı: ", "Bu nokta şu açıdan önemlidir: ", "Böylece "]);
      let mainSentence = lead ? joinClause(lead, actionStyled) : (rawLabel && mode === "intro" && g.idx === 0 ? `${rawLabel}: ${actionStyled}` : actionStyled);
      if (mode !== "prev" && rawWhy) {
        mainSentence = `${mainSentence.replace(/[.!?]+$/, "")}. ${whyBridge ? joinClause(whyBridge, rawWhy) : rawWhy}`;
      }
      markLastSpokenWord(mainSentence);
      return mainSentence;
    }

    speakCurrentStep(mode = "play") {
      const msg = this.composeStepSpeech(mode);
      this.speakStep(msg);
      return msg;
    }

    prevStep(speak = true) {
      const g = this.getActiveGuide();
      this.stepIdx = (g.idx - 1 + g.steps.length) % g.steps.length;
      this.syncCoachWidgets();
      if (speak) this.speakCurrentStep("prev");
      return this.getActiveGuide();
    }

    nextStep(speak = true) {
      const g = this.getActiveGuide();
      this.stepIdx = (g.idx + 1) % g.steps.length;
      this.syncCoachWidgets();
      if (speak) this.speakCurrentStep("next");
      return this.getActiveGuide();
    }

    _mountCardInto(containerEl) {
      // Alt ucuncu rehber metin kutusu artik sag cekmecede gosterilmez; basliktaki (?) bilgi penceresi ve medya kontrolleri kullanilir.
      containerEl?.querySelector?.("#sudLiveCoachCard")?.remove();
    }

    syncCoachWidgets() {
      injectStyles();
      document.querySelectorAll("#sudLiveCoachCard").forEach((el) => el.remove());
      const target2 = document.querySelector("#nxRightDrawer #maestroChat");
      if (target2 && target2.parentElement && !target2.parentElement.querySelector("#sudNxCoachHolder")) {
        const holder = document.createElement("div");
        holder.id = "sudNxCoachHolder";
        target2.parentElement.insertBefore(holder, target2);
      }
      if (global.SudCommandLcd && typeof global.SudCommandLcd.setMaestroNote === "function") {
        const g = this.getActiveGuide();
        global.SudCommandLcd.setMaestroNote(this.formatCoachingText(`${g.current.label}: ${g.current.action}`));
      }
    }

    init() {
      injectStyles();
      global.setTimeout(() => this.syncCoachWidgets(), 220);
      global.addEventListener("sudeloji:view-changed", () => this.syncCoachWidgets());
      global.addEventListener("sudeloji:k2-tab", () => this.syncCoachWidgets());
      global.addEventListener("sudeloji:ai-drawer-toggled", () => this.syncCoachWidgets());
      global.addEventListener("click", (e) => {
        if (e.target?.closest?.("[data-k2-tab], #sudLcdAiOpenBtn, #sudU47TopAiBtn")) {
          global.setTimeout(() => this.syncCoachWidgets(), 80);
        }
      });
    }
  }

  const coach = new SudMaestroCoach();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => coach.init());
  } else {
    coach.init();
  }
  global.SudMaestroCoach = coach;
})(window);
