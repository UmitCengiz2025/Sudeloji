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
"k2:ac40": [
{ label: "1. Başlangıç Frekansı & Kulak", action: "Sağ (R) veya Sol (L) kulak seçin ve 1000 Hz ile başlayıp 30 dB HL sunun.", why: "1000 Hz test-tekrar test güvenilirliği en yüksek frekanstır." },
{ label: "2. 10 Aşağı / 5 Yukarı Eşik", action: "Yanıt varsa şiddeti 10 dB azaltın, yoksa 5 dB artırın ve 'Eşiği İşaretle'ye basın.", why: "Modifiye Hughson-Westlake prosedürü gerçek işitme eşiği verir." },
{ label: "3. Kemik Yolu & Maskeleme", action: "Hava-kemik farkı ≥ 15 dB ise 'Kemik Yolu' ve 'Maske' modlarını açıp karşı kulağı maskeleyin.", why: "Kafatası kemik iletimi karşı kokleaya geçişi (IA=0 dB) önlemek gerekir." },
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
"control": [
{ label: "1. Yaş, Kategori & Kart Hareketi", action: "Oyun & Dünya bölümünden ses kategorisi seçin; yetişkin veya çocuk modunda rahatça uygulayın.", why: "Görsel karmaşa olmadan saf işitsel ayırt etmeye odaklanılır." },
{ label: "2. Yeni Ses Çal", action: "'Yeni Ses Çal' butonuna basın; ses bitince doğru kart seçilmesini bekleyin.", why: "Tepki süresi ve konfüzyon matrisi K5 Gelişim ekranına kaydedilir." },
],
"kalibrasyon": [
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
{ label: "1. Dönemsel Sesli Gelişim", action: "KVKK ses onayını işaretleyin, aşama etiketi (Örn: 3. Ay) yazıp odyolog veya ebeveyn ses kaydını arşive ekleyin.", why: "Cihaz/implant sonrası konuşma ve telaffuz gelişimi ay ay dinlenerek karşılaştırılır." },
],
"akademi:gruplar": [
{ label: "1. Akademi, Klinik & Kişi Kaydı", action: "Üniversite/klinik birimini, akademisyenleri, öğrencileri ve klinik odyologları tanımlayıp gruplara atayın.", why: "Her akademisyen kendi öğrencilerini ve staj gruplarını tek ekrandan takip edebilir." },
],
"akademi:eslestirme": [
{ label: "1. Vaka–Öğrenci–Akademisyen Eşleştirme", action: "Vakayı ilgili akademi, grup, öğrenci, akademisyen ve klinik odyologla eşleştirip rol sekmelerinden filtreleyin.", why: "Öğrenci kendi vakalarını, akademisyen öğrenci vakalarını, klinik ise kurum vakalarını net görür." },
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
padding: 4px 8px;
border-radius: 6px;
border: 1px solid rgba(148,163,184,0.32);
background: rgba(148,163,184,0.12);
color: inherit;
font-size: 11px;
font-weight: 600;
cursor: pointer;
}
`;
document.head.appendChild(st);
}
class SudMaestroCoach {
constructor() {
this.style = this.loadSpeechStyle();
this.stepIdx = 0;
this.lastKey = "";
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
if (path.startsWith("/ayarlar/")) return `ayarlar:${path.split("/")[2] || "gorsel"}`;
if (path.startsWith("/vakalar/")) return `vakalar:${path.split("/")[2] || "liste"}`;
if (path.startsWith("/akademi/")) return `akademi:${path.split("/")[2] || "gruplar"}`;
if (path.startsWith("/kalibrasyon")) return "kalibrasyon";
const mod = document.body?.dataset?.focusedModule || document.querySelector(".view.active")?.id?.replace("view-", "") || "";
const dev = document.body?.dataset?.focusedDevice || document.querySelector("#view-k2 .k2-tab.active")?.dataset?.k2Tab || "";
if (mod === "k2" && dev && DEVICE_GUIDES[`k2:${dev}`]) return `k2:${dev}`;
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
async speakStep(text) {
try {
const res = await fetch("/api/ai/tts/speak", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
text: String(text || "").slice(0, 260),
voice_profile: (JSON.parse(localStorage.getItem("sudeloji_k1_audio_cfg_v1") || "{}").voiceProfile) || "emel_klinik",
stage_id: "maestro_coach",
}),
});
const d = await res.json();
if (d.ready && d.audio_url) {
const a = new Audio(d.audio_url);
const mul = global.SudAudioWatchdog ? global.SudAudioWatchdog.getEffectiveGainMultiplier() : 0.85;
a.volume = Math.min(1, mul);
a.play().catch(() => {});
}
} catch {}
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
<button type="button" class="sud-coach-btn" data-coach-act="next">Sonraki Adım ▶</button>
<button type="button" class="sud-coach-btn" data-coach-act="speak">🔊 Sesli Oku</button>
</div>
`;
card.querySelector('[data-coach-act="prev"]')?.addEventListener("click", () => {
this.stepIdx = (g.idx - 1 + g.steps.length) % g.steps.length;
this.syncCoachWidgets();
});
card.querySelector('[data-coach-act="next"]')?.addEventListener("click", () => {
this.stepIdx = (g.idx + 1) % g.steps.length;
this.syncCoachWidgets();
});
card.querySelector('[data-coach-act="speak"]')?.addEventListener("click", () => {
this.speakStep(`${actionStyled} Neden? ${g.current.why}`);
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
