(function (global) {
"use strict";
const STYLE_KEY = "sudeloji_speech_style_v1";
const STYLE_CSS_ID = "sud-maestro-coach-css";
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
standart: { label: "Standart İstanbul Türkçesi", prefix: "", suffix: "", vocab: [] },
trakya: {
label: "Rumeli / Trakya Şivesi",
prefix: "Bak buraya kızanım: ",
suffix: " — terazimiz şaşmaz be ya!",
vocab: [[/şimdi\b/gi, "hemen şincik"], [/çok iyi/gi, "on numara be ya"], [/lütfen /gi, "kızanım "]],
},
ege: {
label: "Ege / İzmir Ağzı",
prefix: "Gari şöyle yapalım: ",
suffix: " — haydi bakalım gari.",
vocab: [[/şimdi\b/gi, "şindik"], [/tamam\b/gi, "oldubitti gari"]],
},
karadeniz: {
label: "Karadeniz Ağzı",
prefix: "Uşağum bak şuna: ",
suffix: " — haçan tamamdir!",
vocab: [[/şimdi\b/gi, "ha şindi"], [/lütfen /gi, "gözünü seveyum "]],
},
ic_anadolu: {
label: "İç Anadolu / Ankara Ağzı",
prefix: "Hocam şöyle bakalım: ",
suffix: " — gayet temiz oldu ha.",
vocab: [[/şimdi\b/gi, "birezden"], [/tamam\b/gi, "oldu gitti"]],
},
guneydogu: {
label: "Güneydoğu / Sıcak Anadolu",
prefix: "Canım kardeşim, ",
suffix: " — eline sağlık, bereketli olsun.",
vocab: [[/şimdi\b/gi, "hele şimdi"], [/çok iyi/gi, "vallahi harika"]],
},
};
const DEVICE_GUIDES = {
home: [
{ label: "1. Ana Modül Seçimi", action: "Klinik cihazlar, oyun stüdyosu, vaka arşivi veya akademi kartlarından birini seçin.", why: "Her bölüm dikkat dağıtmayan tek ekran düzeninde açılır." },
{ label: "2. Kalibrasyon & Hoparlör", action: "Ölçüme geçmeden önce kalibrasyon durumunu ve üstteki Hoparlör / AI anahtarlarını ayarlayın.", why: "Seçtiğiniz hoparlör ve AI ayarları tüm sayfalarda korunur." },
],
cihaz_hub: [
{ label: "1. Test Bataryası Seçimi", action: "Vakanın yaşına ve şikayetine göre 15 klinik cihazdan ilgili olanı açın.", why: "Orta kulak için Timpanometri/OAE, davranışsal eşik için AC40 ile başlamak standarttır." },
{ label: "2. Sıralı Klinik Akış", action: "Her cihaz ekranında ölçümü tamamladıktan sonra AI panelindeki yorum ve sonraki adım butonunu kullanın.", why: "Önceki bulgular sonraki cihaz yorumuna otomatik taşınır." },
],
studyo_hub: [
{ label: "1. Pediatrik Oyun & Ses Stüdyosu", action: "Yaş grubuna uygun işitsel oyunu seçin veya Aile Sesi kaydı ekleyin.", why: "Çocuğun tanıdığı seslerle rehabilitasyon uyumu hızlanır." },
{ label: "2. Seans Takibi", action: "Oyun doğruluğu ve tepki süresi otomatik olarak Gelişim Raporuna işlenir.", why: "Ebeveyn ve akademisyen oturumlar arası gelişimi izleyebilir." },
],
oda: [
{ label: "1. Anonim Vaka Kodu & QR", action: "KVKK uyumlu anonim vaka kodunu seçin ve gerekirse ikinci tablet için QR kodu okutun.", why: "Tüm cihaz ölçümleri ve seans kayıtları aktif vaka kodu altında toplanır." },
],
"k2:ac40": [
{ label: "1. Başlangıç Frekansı & Kulak", action: "Sağ (R) veya Sol (L) kulak seçin ve 1000 Hz ile başlayıp 30 dB HL sunun.", why: "1000 Hz test-tekrar test güvenilirliği en yüksek frekanstır." },
{ label: "2. 10 Aşağı / 5 Yukarı Eşik", action: "Yanıt varsa şiddeti 10 dB azaltın, yoksa 5 dB artırın ve 'Eşiği İşaretle'ye basın.", why: "Modifiye Hughson-Westlake prosedürü gerçek işitme eşiği verir." },
{ label: "3. Kemik Yolu & Maskeleme", action: "Hava-kemik farkı ≥ 15 dB ise 'Kemik Yolu' ve 'Maske' modlarını açıp karşı kulağı maskeleyin.", why: "Kafatası kemik iletimi karşı kokleaya geçişi (IA=0 dB) önlemek gerekir." },
],
"k2:speech": [
{ label: "1. SRT Konuşmayı Alma Eşiği", action: "3 heceli SRT listesinden başlayın; doğru tekrarda 5 dB inip yanlışta 5 dB çıkarak eşiği kaydedin.", why: "SRT değeri saf ses ortalaması (SSO) ile ±6 dB uyumlu olmalıdır." },
{ label: "2. WRS/SDS & Dinamik Aralık", action: "SRT + 35 dB düzeyinde PB-25 kelime ayırt etme yüzdesini ve MCL/UCL rahat-rahatsız düzeyleri ölçün.", why: "Cihaz kazancı ve MPO sınırı için dinamik aralık kritik veridir." },
],
"k2:ling6": [
{ label: "1. Alçak-Yüksek Frekans Erişimi", action: "1 m mesafeden /m/, /u/, /a/, /i/, /ş/, /s/ seslerini rastgele sunup boş deneme (/∅/) ekleyin.", why: "250–8000 Hz konuşma bandına işitme cihazı veya implant erişimini doğrular." },
{ label: "2. Algılama vs. Tanıma", action: "Çocuk sesi duyduğunda 'Algıladı', tekrar ettiğinde 'Tanıdı' düğmesini işaretleyin.", why: "Yüksek frekans /s/ ve /ş/ eksikleri ince ayar gereksinimini gösterir." },
],
"k2:vocoder": [
{ label: "1. Spektral Kanal Karşılaştırması", action: "Önce 'Orijinal', ardından 16, 8 ve 4 kanallı koklear implant simülasyonunu dinletin.", why: "Aileye ve öğrenciye koklear implantta frekans çözünürlüğünün nasıl değiştiğini öğretir." },
{ label: "2. Zarf Kesim Frekansı", action: "Zarf kesim frekansını değiştirerek zamansal bilginin konuşma anlaşılırlığına etkisini gösterin.", why: "Düşük kanal sayısında zamansal zarf ipuçları önem kazanır." },
],
"k2:rt60": [
{ label: "1. Akustik Ortam Karşılaştırması", action: "Sessiz Kabin (0.15 sn), Okul Sınıfı (0.65 sn) ve Spor Salonu (2.4 sn) önayarlarını sırayla dinletin.", why: "Yankılanma süresi > 0.60 sn olduğunda işitme cihazı kullanan çocuklarda ayırt etme hızla düşer." },
{ label: "2. Sınıf Düzenleme Tavsiyesi", action: "Önerilen pediatrik RT60 sınırı olan ≤ 0.40 sn hedefini rapor notuna ekleyin.", why: "Akustik yalıtım ve FM/DM mikrofon gereksinimini gerekçelendirir." },
],
"k2:hood": [
{ label: "1. Maskesiz ve Başlangıç NTE", action: "Klinik vakayı seçin, 0 dB maskesiz gölge eşiği işaretleyip başlangıç NTE düzeyine geçin.", why: "Kulaklar arası atenuasyon (IA) aşıldığında karşı kulak duyumu gölge eşik yaratır." },
{ label: "2. Plato Bölgesini Bulma", action: "+5/+10 dB adımlarla arka arkaya 3 ölçümlük sabit eşik platosunu doğrulayın.", why: "Plato bölgesi test kulağının gerçek kemik/hava eşiğini verir." },
],
"k2:rgdt": [
{ label: "1. Zamansal Boşluk Algısı", action: "500–4000 Hz uyaranlarda rastgele 0–40 ms boşluk serisini sunup Tek vs. Çift yanıtını alın.", why: "0 ms kontrolü dikkati ölçer; 20 ms üzeri eşikler işitsel işlemleme güçlüğüne işaret edebilir." },
{ label: "2. Bileşik RGDT Skoru", action: "En az 4 frekansı tamamlayarak Bileşik RGDT ortalamasını değerlendirin.", why: "Santral işitsel işlemleme bozukluğu (CAPD) takibinde temel göstergedir." },
],
"k2:snr": [
{ label: "1. Adaptif SNR-50 Taraması", action: "Gürültüde konuşma cümlelerini okutun; anladıkça -2 dB zorlaştırıp anlamadıkça +2 dB kolaylaştırın.", why: "Çocuğun veya yetişkinin gürültüde %50 anlama için ihtiyaç duyduğu SNR değerini bulur." },
{ label: "2. Aile Kayıp Simülasyonu", action: "AC40 eşiklerini çekip A/B karşılaştırmayla aileye işitme kaybının gürültüdeki etkisini dinletin.", why: "Aile empatisi ve FM/uzaktan mikrofon uyumunu güçlendirir." },
],
"k2:tinnitus": [
{ label: "1. Çınlama Pitch & Oktav Testi", action: "Kaydırıcı ve ÷2 · ×2 · f/2·f·2f testiyle hastanın çınlama frekansını ve düzeyini eşleştirin.", why: "Oktav karışıklığını elemek doğru çentik (notch) merkez frekansını belirler." },
{ label: "2. Notch Maskeleme & THI", action: "1/2 veya 1 oktav çentik filtresiyle pembe gürültüyü dinletip THI skorunu kaydedin.", why: "Lateral inhibisyon mekanizmasıyla çınlama algısını baskılamaya yardımcı olur." },
],
"k2:tymp": [
{ label: "1. Prob Tonunu Seçin", action: "Yetişkin/çocuk (>6 ay) için 226 Hz, 6 aydan küçük bebekler için 1000 Hz seçin.", why: "Yenidoğan kulak kanalındaki kıkırdak titreşim artefaktını 1000 Hz önler." },
{ label: "2. Basınç Taraması Başlat", action: "Vaka şablonu veya ECV/Ytm/TPP seçip '▶ Basınç Taramasını Başlat' butonuna basın.", why: "+200 → -400 daPa süpürmesi Tip A / As / Ad / B / C paternini çıkarır." },
{ label: "3. Akustik Refleks Matrisi", action: "İpsilateral / Kontralateral 500–4000 Hz 85+ dB HL uyaranı verin ve Δ ml sapmasını gözleyin.", why: "Stapes refleksi VII–VIII. sinir arkını ve otosklerozu doğrulamaya yardımcı olur." },
],
"k2:oae": [
{ label: "1. Protokol & Ortam Gürültüsü", action: "DPOAE (2f1−f2) veya TEOAE seçin ve ortam gürültüsünün ≤35 dB SPL olduğundan emin olun.", why: "Yüksek ortam gürültüsü OAE gürültü tabanını yükselterek yanlış KALDI (REFER) üretebilir." },
{ label: "2. OAE Taramasını Başlat", action: "'▶ OAE Taramasını Başlat' ile frekans bantlarının +6 dB SNR barajını geçip geçmediğini izleyin.", why: "Dış tüy hücresi (OHC) sağlığı için her bantta SNR ≥ 6 dB aranır." },
],
"k2:abr": [
{ label: "1. Uyaran & Polarite", action: "Tarama için Klik (Alternating) seçin; ANSD şüphesinde Rarefaction/Condensation karşılaştırın.", why: "Polarite değişimiyle ters dönen dalga gerçek nöral cevap değil Koklear Mikrofoniktir." },
{ label: "2. Şelale & I–V Analizi", action: "80 dB nHL'de '▶ Ortalama Al' ile I–III–V dalgalarını çıkarın, eşiği 10 dB'e kadar inerek takip edin.", why: "I–V > 4.4 ms gecikmesi retrokoklear patoloji açısından kritik bulgudur." },
],
"k2:vestibular": [
{ label: "1. vHIT mi VNG mi?", action: "Yüksek hızlı baş savurma (VOR) için vHIT, nistagmus & SPV için VNG modunu seçin.", why: "Her yarım daire kanalı (Lateral, RALP, LARP) farklı patolojilerde tutulur." },
{ label: "2. Covert / Overt Sakkad", action: "'▶ Başlat' ile göz hızı eğrisini izleyin; baş durduktan sonraki pikler Overt sakkadtır.", why: "VOR kazancı <0.78 + catch-up sakkad vestibüler hipofonksiyonu gösterir." },
],
"k2:sisi": [
{ label: "1. Ayırıcı Testi Seçin", action: "Koklear rekrütman için SISI (%70–100), sinir yorgunluğu için Tone Decay (≥30 dB) veya ABLB seçin.", why: "Eşik üstü testler koklear vs. retrokoklear lezyon yerini ayırt eder." },
{ label: "2. Test & Karşılaştırma", action: "'▶ Canlı Testi Başlat' veya '⚡ Hızlı 20-Deneme Simülasyonu' ile skoru hesaplayın.", why: "1 dB artışların ≥%70 algılanması iç kulak (OHC) hasarına işaret eder." },
],
"k2:hit": [
{ label: "1. 2 cc Coupler Giriş Seviyesi", action: "OSPL90 (90 dB), RTG (60 dB) ve FOG (50 dB) eğrilerini karşılaştırıp tarama başlatın.", why: "İşitme cihazının maksimum çıkışı ve kazanç eğrisi IEC 60118-7 sınırında kalmalıdır." },
{ label: "2. THD & EIN Kontrolü", action: "Alt tablodaki EIN ≤ 26 dB ve THD ≤ %3 değerlerinin 'GEÇTİ' olduğunu doğrulayın.", why: "Yüksek THD hoparlör arızasını, yüksek HF düşüşü ise tıkalı serumen filtresini gösterir." },
],
control: [
{ label: "1. Yaş, Kategori & Kart Hareketi", action: "Oyun & Dünya bölümünden ses kategorisi seçin; yetişkin veya çocuk modunda rahatça uygulayın.", why: "Görsel karmaşa olmadan saf işitsel ayırt etmeye odaklanılır." },
{ label: "2. Yeni Ses Çal", action: "'Yeni Ses Çal' butonuna basın; ses bitince doğru kart seçilmesini bekleyin.", why: "Tepki süresi ve konfüzyon matrisi K5 Gelişim ekranına kaydedilir." },
],
gelisim: [
{ label: "1. Boyuna Gelişim İncelemesi", action: "Başarı %, tepki süresi grafiklerini ve Ölçüm Yorumları & Video/Ses Arşivi penceresini açın.", why: "Cihaz ölçümleri ile rehabilitasyon ilerlemesini birlikte sunar." },
],
report: [
{ label: "1. BEP & Ölçüm Yorumları", action: "Konfüzyon ve boyuna grafikleri inceleyip 'Ölçüm Yorumları & Akademisyen Değerlendirme' penceresini açın.", why: "Akademisyenler öğrenci yorumlarını puanlayıp ebeveyn sunumunu onaylayabilir." },
],
kalibrasyon: [
{ label: "1. Mikrofon İzni & Ortam SPL", action: "Mikrofonu başlatıp ortamın 35–45 dBA altında olduğunu doğrulayın.", why: "Gürültülü oda düşük şiddet eşiklerini maskeler." },
{ label: "2. SLM / Coupler veya Biyolojik Referans", action: "Ölçüm cihazınız varsa SLM değerini girin; yoksa normal işiten kulakla biyolojik referans alın.", why: "Tarayıcı + sıradan kulaklıkta mutlak dB HL için harici referans şarttır." },
],
"ayarlar:gorsel": [
{ label: "1. Tema & Okunabilirlik", action: "Koyu, Aydınlık, Pastel veya Metalik temadan ortama uygun olanı ve yazı boyutunu seçin.", why: "Parlak odalarda aydınlık, karanlık odyometri kabininde koyu tema gözü yormaz." },
{ label: "2. Kart Hareketi Kontrolü", action: "3B kart sallanma ve eğim efektlerini istemiyorsanız 'Kart Hareketleri' anahtarını kapalı tutun (varsayılan kapalıdır).", why: "Durağan kartlar dikkati dağılmayan sade medikal görünüm sağlar." },
],
"ayarlar:isitsel": [
{ label: "1. Çıkış Limiter & Stereo", action: "Üst ses sınırını belirleyip güvenlik sınırlayıcısını açık tutun.", why: "Kulaklıkta ani yüksek ses sıçramasını önler." },
{ label: "2. Otomatik Mikrofon Bekçisi", action: "Mikrofon izlemeyi açarak dBFS kırpma (clipping) durumunu ve 1-tık akustik kontrolü test edin.", why: "Farklı bilgisayar/tablet kulaklık değiştiğinde cihazı otomatik yakalar." },
],
"ayarlar:uslup": [
{ label: "1. Yerel Şive & Hiciv Dozu", action: "Tercih ettiğiniz yerel lehçeyi ve nükte dozunu seçip 'Üslubu Sesli Dene'ye basın.", why: "Eğitim ve rehabilitasyonda motivasyonu artırırken Klinik Güvenlik Kilidi tıbbi uyarıları ciddi tutar." },
],
"vakalar:liste": [
{ label: "1. Vaka Ara & Aktif Seç", action: "Listeden vaka kodu/isimle arama yapıp '▶ Aktif Seç' ile çalışacağınız danışanı belirleyin.", why: "Seçilen vaka kodu AC40, Oda ve Gelişim raporlarıyla otomatik eşleşir." },
],
"vakalar:kayit": [
{ label: "1. Vaka/Vasi & KVKK Fotoğraf", action: "Vaka ve vasi bilgilerini kaydedin; fotoğraf çekmeden önce KVKK açık rıza onayını işaretleyin.", why: "Veli onayı olmadan hiçbir görsel kaydedilmez ve fotoğraf dış sunucuya çıkmaz." },
],
"vakalar:ses-arsivi": [
{ label: "1. Dönemsel Sesli & Görüntülü Gelişim", action: "KVKK açık rızasını işaretleyin, odyolog/ebeveyn ses veya kompakt video kaydını vaka dosyasına ekleyin.", why: "Cihaz ve rehabilitasyon gelişimi ay ay takip edilip paylaşılabilir." },
],
akademi: [
{ label: "1. Akademi, Öğrenci & Vaka Takibi", action: "Gruplar, Eşleştirme, OSCE veya Vaka Ölçüm Yorumları ekranından öğrenci takibini yönetin.", why: "Akademisyen öğrencinin cihaz ölçüm yorumlarını onaylayıp puanlayabilir." },
],
"akademi:gruplar": [
{ label: "1. Akademi, Klinik & Kişi Kaydı", action: "Üniversite/klinik birimini, akademisyenleri, öğrencileri ve klinik odyologları tanımlayıp gruplara atayın.", why: "Her akademisyen kendi öğrencilerini ve staj gruplarını tek ekrandan takip edebilir." },
],
"akademi:eslestirme": [
{ label: "1. Vaka–Öğrenci–Akademisyen Eşleştirme", action: "Vakayı ilgili akademi, grup, öğrenci, akademisyen ve klinik odyologla eşleştirip rol sekmelerinden filtreleyin.", why: "Öğrenci kendi vakalarını, akademisyen öğrenci vakalarını, klinik ise kurum vakalarını net görür." },
],
sistem: [
{ label: "1. Ayarlar, Lisans & Yedekleme", action: "Görsel/işitsel tercihleri, lisans paketini veya yerel/Google Drive yedeklemelerini yönetin.", why: "Tüm vaka dosyaları yerel cihazda tutulur; bulut paylaşımı lisans sahibinin sorumluluğundadır." },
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
if (dose >= 25 && d.prefix && !txt.startsWith(d.prefix)) txt = d.prefix + txt;
if (dose >= 60 && d.suffix && !txt.includes(d.suffix)) txt = txt.replace(/[.!?]+$/, "") + d.suffix;
}
if (sat !== "kapali" && dose >= 20) {
if (sat === "ince") {
txt += dose >= 55 ? " (Kulak burun boğaz şaşırmasın, adım adım temiz gidelim!)" : " (Adım adım temiz ilerleyelim.)";
} else if (sat === "babacan") {
txt += dose >= 55 ? " Haydi aslanım, teraziyi tam tutturuyoruz!" : " Rahat ol, her şey kontrol altında.";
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
speakCurrentStep() {
const g = this.getActiveGuide();
const actionStyled = this.formatCoachingText(g.current.action, { isClinicalWarning: false });
const msg = `${g.current.label}. ${actionStyled} Neden? ${g.current.why}`;
this.speakStep(msg);
return msg;
}
_mountCardInto(containerEl) {
if (!containerEl) return;
let card = containerEl.querySelector("#sudLiveCoachCard");
if (!card) {
card = document.createElement("div");
card.id = "sudLiveCoachCard";
card.className = "sud-coach-card";
containerEl.prepend(card);
}
const g = this.getActiveGuide();
const actionStyled = this.formatCoachingText(g.current.action, { isClinicalWarning: false });
const styleTag = this.style.dialect === "standart" && this.style.satireMode === "kapali"
? "Klinik Rehber"
: `${(DIALECT_META[this.style.dialect]?.label || "Standart").split(" ")[0]} · ${this.style.satireMode}`;
card.innerHTML = `
<div class="sud-coach-head">
<span>🎯 ${g.current.label}</span>
<span class="sud-coach-pill">${g.idx + 1}/${g.steps.length} · ${styleTag}</span>
</div>
<div><strong>Şimdi ne yapmalı:</strong> ${actionStyled}</div>
<div class="sud-coach-why"><strong>Neden?</strong> ${g.current.why}</div>
<div class="sud-coach-nav">
<button type="button" class="sud-coach-btn" data-coach-act="prev">◀ Önceki</button>
<button type="button" class="sud-coach-btn is-replay" data-coach-act="replay">↺ Tekrar Oku</button>
<button type="button" class="sud-coach-btn" data-coach-act="next">Sonraki Adım ▶</button>
</div>
`;
card.querySelector('[data-coach-act="prev"]')?.addEventListener("click", (e) => {
e.stopPropagation();
this.stepIdx = (g.idx - 1 + g.steps.length) % g.steps.length;
this.syncCoachWidgets();
this.speakCurrentStep();
});
card.querySelector('[data-coach-act="next"]')?.addEventListener("click", (e) => {
e.stopPropagation();
this.stepIdx = (g.idx + 1) % g.steps.length;
this.syncCoachWidgets();
this.speakCurrentStep();
});
card.querySelector('[data-coach-act="replay"]')?.addEventListener("click", (e) => {
e.stopPropagation();
this.speakCurrentStep();
});
}
syncCoachWidgets() {
injectStyles();
const target1 = document.querySelector("#sudDrRight .sud-u47-ai-body");
const target2 = document.querySelector("#nxRightDrawer #maestroChat");
if (target1) this._mountCardInto(target1);
if (target2 && target2.parentElement) {
let holder = target2.parentElement.querySelector("#sudNxCoachHolder");
if (!holder) {
holder = document.createElement("div");
holder.id = "sudNxCoachHolder";
target2.parentElement.insertBefore(holder, target2);
}
this._mountCardInto(holder);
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
