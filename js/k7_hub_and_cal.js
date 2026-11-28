(function (global) {
  "use strict";

  const CAL_STORAGE_KEY = "sudeloji_bio_calibration_v1";
  const ROLE_STORAGE_KEY = "sudeloji_active_role_v1";
  const CAL_FREQS = [250, 500, 1000, 2000, 4000, 8000];

  const ROLES = {
    odyolog: {
      label: "Odyolog",
      desc: "Tam klinik kontrol, K1–K5 tüm modüller, kalibrasyon, QR cihaz eşleştirme ve akademik raporlama.",
      views: ["welcome", "control", "paircal", "media", "k2", "k3", "k4", "report", "sunum"],
      defaultView: "welcome",
    },
    klinik: {
      label: "Klinik",
      desc: "Çoklu vaka yönetimi, cihaz kalibrasyonu, QR oda eşleştirme, K1/K2/K3 klinik akışı ve BEP çıktıları.",
      views: ["welcome", "control", "paircal", "media", "k2", "k3", "report"],
      defaultView: "control",
    },
    universite: {
      label: "Üniversite",
      desc: "Başkent Üniversitesi Odyoloji akademik ödev değerlendirme, K2 simülatörler, K4 Ar-Ge ve ODY372 sunum ekranı.",
      views: ["welcome", "k2", "k4", "report", "sunum"],
      defaultView: "sunum",
    },
    ogrenci: {
      label: "Öğrenci",
      desc: "Klinik eğitim cihazları (AC40, Ling 6, Vokoder, Hood Plato, RGDT), K4 akustik laboratuvarı ve ODY372 sunumu.",
      views: ["welcome", "k2", "k4", "report", "sunum"],
      defaultView: "k2",
    },
    ebeveyn: {
      label: "Ebeveyn",
      desc: "Evde aile sesi kaydı, gerçek fotoğraf/video kartı yükleme, çocuk oyun stüdyosu ve günlük ev ödevi takibi.",
      views: ["welcome", "control", "paircal", "media", "report"],
      defaultView: "control",
    },
    cocuk: {
      label: "Çocuk",
      desc: "Dikkat dağıtmayan tam ekran ses, gerçek resim ve video eşleştirme oyun stüdyosu (yıldız ödüllü).",
      views: ["control"],
      defaultView: "control",
    },
  };

  const SUNUM_SLIDES = [
    {
      no: 1,
      tag: "ODY372 · Başkent Üniversitesi Odyoloji (2026–2027 Güz)",
      title: "Yaşlılıkta İşitme Güçlüğünü Yeniden Düşünmek",
      body: "Presbiakuzi yalnızca periferik bir kulak sorunu değil; bilişsel yük, sosyal izolasyon ve yaşam kalitesini doğrudan etkileyen nöro-işitsel bir süreçtir. Bu sunum, erken odyolojik müdahale ve dinleme çabasının azaltılmasını ele alır.",
      points: [
        "Hazırlayanlar: Sude Cengiz (22395057), Ali Baran Akçakoca, Şevval Karakoç, İbrahim Fırat Kızıloğlu",
        "Danışman: Dr. Öğr. Üyesi Eda Çakmak Aktan · Başkent Üniversitesi Sağlık Bilimleri Fakültesi",
      ],
      narration: "Yaşlılıkta işitme güçlüğünü yeniden düşünmek sunumuna hoş geldiniz. İşitme kaybı yalnızca kulağın değil, beynin dinleme çabasının ve sosyal yaşamın ortak meselesidir.",
    },
    {
      no: 2,
      tag: "Nörobilim & Dinleme Çabası",
      title: "Kulak Sesi Yakalar, Beyin Anlamlandırır",
      body: "Yüksek frekanslı ünsüzler (/s/, /ş/, /f/, /t/) zayıfladığında kişi konuşmayı duyar ama kelimeleri seçemez. Beyin eksik fonemleri tamamlamak için çalışma belleğini aşırı tüketir ve konuşma gürültü gibi filtrelenir.",
      points: [
        "İşitsel yoksunluk: Uzun süre uyarılmayan işitsel kortekste konuşmayı ayırt etme hızı düşer.",
        "Dinleme yorgunluğu: Gürültülü ortamlarda artan bilişsel yük sosyal geri çekilmeye yol açar.",
      ],
      narration: "Kulak sesi yakalar ancak anlamlandırma beyinde gerçekleşir. Yüksek frekanslar kaybolduğunda beyin kelimeleri tahmin etmek için yorulur ve kişi kalabalıktan uzaklaşmaya başlar.",
    },
    {
      no: 3,
      tag: "Klinik Görünüm & Presbiakuzi",
      title: "Duyuyorum Ama Anlayamıyorum Paradoksu",
      body: "Yaşa bağlı işitme kaybı çoğunlukla bilateral, simetrik ve yüksek frekanslara doğru eğimli (ski-slope) sensörinöral kayıp olarak başlar. Sessiz odada anlaşılır olan konuşma, düşük SNR'de hızla bozulur.",
      points: [
        "2–4 kHz bandındaki kayıp konuşma netliğinin ana taşıyıcısı olan ünsüzleri doğrudan etkiler.",
        "Odyogram tek başına yeterli değildir; gürültüde konuşma (SIN) ve öznel ölçekler birlikte değerlendirilmelidir.",
      ],
      narration: "Duyuyorum ama anlayamıyorum şikayeti presbiakuzinin en tipik bulgusudur. Bu nedenle saf ses odyometrisine ek olarak gürültüde konuşmayı anlama testleri büyük önem taşır.",
    },
    {
      no: 4,
      tag: "Bilişsel Sağlık & Sosyal Katılım",
      title: "Müdahale Edilmeyen İşitme Kaybının Etkileri",
      body: "Epidemiyolojik çalışmalar, orta yaştan itibaren düzeltilmeyen işitme kaybının değiştirilebilir en güçlü bilişsel gerileme risk faktörlerinden biri olduğunu göstermektedir.",
      points: [
        "Sosyal izolasyon, depresif belirtiler ve denge/düşme riskinde belirgin artış görülür.",
        "Erken cihazlandırma ve işitsel rehabilitasyon bilişsel rezervi korumaya yardımcı olur.",
      ],
      narration: "Müdahale edilmeyen işitme kaybı sosyal izolasyonu ve bilişsel yükü artırır. Erken rehabilitasyon ise hem iletişimi hem de bilişsel sağlığı korur.",
    },
    {
      no: 5,
      tag: "Teknoloji & Pasif Akustik Yaklaşımlar",
      title: "İşitme Cihazları, REM ve Pasif Akustik Destek",
      body: "Doğru kazanç yalnızca cihaz takmakla değil, gerçek kulak ölçümü (REM) ve kulak kanalı akustiğinin kişiye özel modellenmesiyle sağlanır.",
      points: [
        "K4 Pasif Akustik Mercek (2026/018596): 41A/41B Helmholtz boşlukları ve 40/40R horn ile pilsiz 2–4 kHz konuşma desteği.",
        "51 Vent geometrisi ile oklüzyon (kendi sesinin yankılanması) hissinin azaltılması.",
      ],
      narration: "Doğru odyolojik uygulama gerçek kulak ölçümü ve akustik uyum gerektirir. Pasif Akustik Mercek çalışmamız da konuşma bandını pilsiz mekanik rezonansla desteklemeyi hedefler.",
    },
    {
      no: 6,
      tag: "Bütüncül Rehabilitasyon & Sudeloji",
      title: "Pediatrikten Geriatriye İşitsel Eğitim Köprüsü",
      body: "Cihaz veya implant sonrası beynin yeni ses haritasına alışması için yapılandırılmış işitsel eğitim şarttır. Sudeloji; aile sesi, gerçek çevre medya arşivi ve adaptif SNR eğitimiyle klinik ile evi birleştirir.",
      points: [
        "Erber Hiyerarşisi + İşitsel Sandviç yaklaşımı ile anlamlı ses-nesne eşleştirmesi.",
        "Referans sağlıklı kişi kalibrasyonu ile evde standart kulaklık/tablet üzerinden güvenli pratik.",
      ],
      narration: "İşitsel eğitim yalnızca çocuklar için değil her yaş grubunda beynin sesleri yeniden öğrenmesi için kritiktir. Sudeloji bu süreci klinik ve ev arasında kesintisiz hale getirir.",
    },
    {
      no: 7,
      tag: "Sonuç & Akademik Mesaj",
      title: "İşitmeyi Korumak, Hayata Bağlı Kalmaktır",
      body: "Yaşlılıkta işitme güçlüğü kaçınılmaz bir sessizlik değil; erken tanı, kişiselleştirilmiş akustik çözüm, aile eğitimi ve sürekli işitsel rehabilitasyonla yönetilebilen bir sağlık sürecidir.",
      points: [
        "Teşekkürler — Sorularınız için aşağıdaki Jüri Soru-Cevap panelini kullanabilirsiniz.",
        "Platform: odyoloji.nextr.tr · Başkent Üniversitesi Odyoloji Prototip Çalışması",
      ],
      narration: "Dinlediğiniz için teşekkür ederiz. İşitmeyi korumak hayata bağlı kalmaktır; jüri sorularınızı yanıtlamaktan mutluluk duyarız.",
    },
  ];

  const JURY_QA = [
    { q: "Presbiakuzide neden önce yüksek frekanslar etkilenir?", a: "Kokleanın bazal kıvrımındaki dış tüy hücreleri yüksek frekansları işler ve yaşam boyu akustik stres ile metabolik yıpranmaya en erken maruz kalan bölgedir." },
    { q: "Kulak duyduğu halde beyin neden sesi gürültü olarak filtreler?", a: "Uzun süreli işitsel yoksunlukta kortikal ses-anlam eşleşmesi zayıflar; ani gelen yeni akustik uyaranlar düzenli eşleştirme (işitsel rehabilitasyon) yapılmazsa anlamlı sinyal yerine arka plan gürültüsü gibi bastırılır." },
    { q: "Referans sağlıklı kişi kalibrasyonu klinik odyometrenin yerini alır mı?", a: "Hayır. Klinik tanı kalibreli odyometre gerektirir; sağlıklı kişi referansı, evdeki Bluetooth kulaklık veya tabletin görece kazanç sapmasını dengeleyerek rehabilitasyon alıştırmalarını tutarlı kılar." },
    { q: "Pasif Akustik Mercek (2026/018596) ne amaçlar?", a: "Pil veya elektronik amplifikasyon kullanmadan, 40/40R horn ve 41A/41B Helmholtz rezonatör geometrisiyle 2–4 kHz konuşma anlaşılırlığı bandında doğal akustik vurgu sağlamayı araştırır." },
    { q: "Sudeloji'de KVKK ve hasta gizliliği nasıl korunuyor?", a: "Gerçek ad, fotoğraf, ses ve video kayıtları hiçbir uzak sunucuya gönderilmez; yalnızca kullanıcının kendi cihazındaki IndexedDB/HES alanında saklanır ve raporlarda anonim vaka kodu kullanılır." },
  ];

  function loadCalStore() {
    try { return JSON.parse(localStorage.getItem(CAL_STORAGE_KEY) || "{}"); } catch { return {}; }
  }
  function saveCalStore(obj) {
    try { localStorage.setItem(CAL_STORAGE_KEY, JSON.stringify(obj)); } catch {}
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve) => {
      if (!blob) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  }

  async function dataUrlToBlob(dataUrl) {
    if (!dataUrl) return null;
    const r = await fetch(dataUrl);
    return await r.blob();
  }

  function openRealMediaDB() {
    return new Promise((resolve, reject) => {
      const req = global.indexedDB.open("SudelojiRealMediaDB", 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("media_cards")) db.createObjectStore("media_cards", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  class SudelojiEcosystemHub {
    constructor(opts = {}) {
      this.switchView = opts.switchView || (() => {});
      this.role = localStorage.getItem(ROLE_STORAGE_KEY) || "odyolog";
      this.calLevels = { 250: 0, 500: 0, 1000: 0, 2000: 0, 4000: 0, 8000: 0 };
      this.calActiveFreq = 1000;
      this.calDeviceName = "Varsayılan Kulaklık / Hoparlör";
      this.slideIdx = 0;
      this.ttsMuted = false;
      this.childExitClicks = 0;
      this.audioCtx = null;
    }

    init() {
      this._parseUrlParams();
      this._setupK1Subtabs();
      this._setupRoleControls();
      this._mountPairAndCal(document.getElementById("pairCalMountPoint"));
      this._mountSunum(document.getElementById("sunumMountPoint"));
      this.applyRole(this.role, false);
      this._exposeCalibrationAPI();
    }

    _exposeCalibrationAPI() {
      global.SudelojiCalibration = {
        getActiveDevice: () => this.calDeviceName,
        getProfile: () => loadCalStore()[this.calDeviceName] || this.calLevels,
        getOffset: (freq) => {
          const prof = loadCalStore()[this.calDeviceName] || this.calLevels;
          return Number(prof[freq] || 0);
        },
      };
    }

    _parseUrlParams() {
      const sp = new URLSearchParams(global.location.search);
      const r = sp.get("role");
      if (r && ROLES[r]) this.role = r;
      const cc = sp.get("case");
      if (cc && document.getElementById("caseCode")) document.getElementById("caseCode").value = cc;
      const aud = sp.get("aud");
      if (aud && document.getElementById("audiologistName")) document.getElementById("audiologistName").value = aud;
      const pat = sp.get("pat");
      if (pat && document.getElementById("patientLabel")) document.getElementById("patientLabel").value = pat;
      const cal = sp.get("cal");
      if (cal) {
        const parts = cal.split(",").map(Number);
        if (parts.length === 6 && parts.every((n) => !Number.isNaN(n))) {
          CAL_FREQS.forEach((f, i) => { this.calLevels[f] = parts[i]; });
          const st = loadCalStore();
          st["QR Eşleşmiş Cihaz"] = { ...this.calLevels };
          saveCalStore(st);
          this.calDeviceName = "QR Eşleşmiş Cihaz";
        }
      }
    }

    _setupK1Subtabs() {
      const btns = document.querySelectorAll("#k1SubTabs [data-k1tab]");
      const panels = document.querySelectorAll("[data-k1panel]");
      if (!btns.length) return;
      const activate = (key) => {
        btns.forEach((b) => b.classList.toggle("active", b.dataset.k1tab === key));
        panels.forEach((p) => { p.style.display = p.dataset.k1panel === key ? "grid" : "none"; });
      };
      btns.forEach((b) => b.addEventListener("click", () => activate(b.dataset.k1tab)));
      this._activateK1Tab = activate;
      activate("studio");
    }

    _setupRoleControls() {
      const host = document.getElementById("roleBar");
      if (host) {
        host.innerHTML = Object.entries(ROLES)
          .map(([k, v]) => `<button type="button" class="wtab-btn ${k === this.role ? "active" : ""}" data-role-pick="${k}">${v.label}</button>`)
          .join("");
        host.querySelectorAll("[data-role-pick]").forEach((b) => {
          b.addEventListener("click", () => this.applyRole(b.dataset.rolePick, true));
        });
      }

      const exitBtn = document.getElementById("childExitBtn");
      if (exitBtn) {
        exitBtn.addEventListener("click", () => {
          this.childExitClicks += 1;
          if (this.childExitClicks >= 2) {
            this.childExitClicks = 0;
            exitBtn.textContent = "Çocuk Modundan Çık (2x Dokun)";
            this.applyRole("odyolog", true);
          } else {
            exitBtn.textContent = "Çıkmak için 1 kez daha dokun";
            global.setTimeout(() => {
              this.childExitClicks = 0;
              exitBtn.textContent = "Çocuk Modundan Çık (2x Dokun)";
            }, 3000);
          }
        });
      }
    }

    applyRole(roleKey, shouldNavigate) {
      if (!ROLES[roleKey]) roleKey = "odyolog";
      this.role = roleKey;
      localStorage.setItem(ROLE_STORAGE_KEY, roleKey);
      const cfg = ROLES[roleKey];

      document.body.dataset.role = roleKey;
      const pill = document.getElementById("rolePill");
      if (pill) pill.textContent = `Rol: ${cfg.label}`;
      const desc = document.getElementById("roleDescText");
      if (desc) desc.textContent = `${cfg.label} Görünümü: ${cfg.desc}`;

      document.querySelectorAll("#roleBar [data-role-pick]").forEach((b) => {
        b.classList.toggle("active", b.dataset.rolePick === roleKey);
      });

      document.querySelectorAll(".bottom-nav .nav-btn[data-view]").forEach((btn) => {
        btn.style.display = cfg.views.includes(btn.dataset.view) ? "flex" : "none";
      });

      const isChild = roleKey === "cocuk";
      const exitWrap = document.getElementById("childExitWrap");
      if (exitWrap) exitWrap.style.display = isChild ? "flex" : "none";
      const k1Sub = document.getElementById("k1SubTabs");
      if (k1Sub) k1Sub.style.display = isChild ? "none" : "flex";
      if (isChild && this._activateK1Tab) this._activateK1Tab("studio");

      if (shouldNavigate || isChild) {
        this.switchView(cfg.defaultView);
      }
    }

    _playCalTone(freq, dbOffset) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === "suspended") this.audioCtx.resume();
      const ctx = this.audioCtx;
      const now = ctx.currentTime + 0.02;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      // Referans 0 dB HL yaklasik cok kisik genlik (0.008) uzerinden ±25 dB ayarlanir
      const amp = Math.min(0.45, Math.max(0.0008, 0.008 * Math.pow(10, dbOffset / 20)));
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.04);
      gain.gain.setValueAtTime(amp, now + 0.62);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.75);
    }

    _mountPairAndCal(el) {
      if (!el) return;
      el.innerHTML = `
        <div class="grid-2" style="align-items:start;">
          <!-- SOL: QR CIHAZ ESLESTIRME + TEK DOSYA GERCEK MEDYA PAKETI -->
          <div class="card">
            <h3>QR Kod ile Cihaz &amp; Rol Eşleştirme</h3>
            <div class="grid-2" style="gap:8px; align-items:center;">
              <div style="display:grid; gap:7px;">
                <div class="field" style="margin:0;">
                  <label for="qrTargetRole">Eşleştirilecek Cihaz Rolü</label>
                  <select id="qrTargetRole" class="text-input">
                    <option value="cocuk">Çocuk Tableti / Telefonu (Sade Oyun Ekranı)</option>
                    <option value="ebeveyn">Ebeveyn Telefonu (Ev Ödevi &amp; Aile Sesi)</option>
                    <option value="ogrenci">Öğrenci Cihazı (K2 Cihazlar &amp; Sunum)</option>
                    <option value="klinik">Klinik / Oda Ekranı</option>
                    <option value="universite">Üniversite / Jüri İnceleme</option>
                  </select>
                </div>
                <div class="ai-note" id="qrPairSummary" style="font-size:11px;">
                  QR kod; aktif vaka kodu, odyolog adı, seçilen rol ve cihaz kalibrasyon ofsetini karşı cihaza otomatik aktarır.
                </div>
                <div class="btn-row">
                  <button id="qrRefreshBtn" class="btn primary" type="button">QR Güncelle</button>
                  <button id="qrCopyBtn" class="btn" type="button">Bağlantıyı Kopyala</button>
                </div>
              </div>
              <div style="display:flex; flex-direction:column; align-items:center; gap:5px;">
                <div id="pairQrSvgHost" style="width:146px; height:146px; background:#fff; border:1px solid var(--border); border-radius:12px; padding:7px;"></div>
                <span id="pairQrLabel" style="font-size:10.5px; color:var(--muted);">Tarayarak eşleştirin</span>
              </div>
            </div>

            <div class="mini-box" style="margin-top:9px;">
              <strong>Gerçek Medya Paketi Aktarımı (Sude → Veli Telefonu)</strong>
              <div style="margin-bottom:6px; color:var(--muted);">
                K1 Stüdyosuna eklenen gerçek fotoğraf, aile sesi ve kısa videoları tek dosya (<code>.sudeloji.json</code>) olarak dışa aktarın; veli WhatsApp'tan gelen dosyayı tek tıkla telefonuna yüklesin.
              </div>
              <div class="btn-row">
                <button id="mediaExportBtn" class="btn ok" type="button">Gerçek Arşivi Tek Dosya Dışa Aktar</button>
                <label class="btn" style="cursor:pointer;">
                  Paketi İçe Aktar (.json)
                  <input id="mediaImportInp" type="file" accept=".json,application/json" style="display:none;" />
                </label>
              </div>
              <div id="mediaTransferMsg" style="font-size:11px; color:var(--muted); margin-top:5px;"></div>
            </div>
          </div>

          <!-- SAG: BLUETOOTH / MIKROFON / TIBBI CIHAZ + REFERANS SAGLIKLI KISI KALIBRASYONU -->
          <div class="card">
            <h3>Bluetooth / Tıbbi Cihaz &amp; Referans Sağlıklı Kişi Kalibrasyonu</h3>
            <div class="grid-2" style="gap:7px;">
              <div class="field" style="margin:0;">
                <label for="calDevClass">Donanım Tipi</label>
                <select id="calDevClass" class="text-input">
                  <option value="Bluetooth Kulaklık">Bluetooth Kulaklık / TWS</option>
                  <option value="Kablolu Kulaklık">Kablolu / Stüdyo Kulaklık</option>
                  <option value="Tıbbi / Klinik Cihaz">Tıbbi / Klinik Ses Arayüzü</option>
                  <option value="Tablet / Telefon Hoparlörü">Tablet / Telefon Hoparlörü</option>
                </select>
              </div>
              <div class="field" style="margin:0;">
                <label for="calDevSelect">Algılanan Ses Çıkışı / Mikrofon</label>
                <select id="calDevSelect" class="text-input">
                  <option value="Varsayılan Kulaklık / Hoparlör">Varsayılan Sistem Cihazı</option>
                </select>
              </div>
            </div>
            <div class="btn-row" style="margin:7px 0;">
              <button id="calScanBtn" class="btn" type="button">Bluetooth / Mikrofon Cihazlarını Tara</button>
              <span id="calStatusPill" class="mode-pill">Referans: Henüz kalibre edilmedi</span>
            </div>

            <div class="mini-box">
              <strong>Biyolojik Referans (Sağlıklı Yetişkin / 0 dB HL Eşitleme)</strong>
              <div style="color:var(--muted); margin-bottom:6px;">
                Normal işiten bir kişi kulaklığı takıp her frekansta sesi <strong>zar zor duyduğu</strong> en kısık seviyeyi seçer; bu değer cihaza özel kalibrasyon ofseti olarak saklanır.
              </div>
              <div id="calFreqBtns" class="btn-row" style="margin-bottom:7px;"></div>
              <div class="btn-row" style="align-items:center; justify-content:space-between;">
                <div class="btn-row">
                  <button id="calMinusBtn" class="btn" type="button">−5 dB</button>
                  <button id="calPlayBtn" class="btn primary" type="button">Referans Tonu Çal</button>
                  <button id="calPlusBtn" class="btn" type="button">+5 dB</button>
                </div>
                <span id="calCurrentRead" class="mode-pill">1000 Hz · 0 dB</span>
              </div>
              <div class="btn-row" style="margin-top:8px; justify-content:space-between; align-items:center;">
                <span id="calSummaryText" style="font-size:11px; color:var(--muted);">250:0 · 500:0 · 1k:0 · 2k:0 · 4k:0 · 8k:0 dB</span>
                <button id="calSaveBtn" class="btn ok" type="button">Bu Cihaz Profilini Kaydet</button>
              </div>
            </div>
          </div>
        </div>
      `;

      // QR Guncelleme
      const updateQR = () => {
        const role = el.querySelector("#qrTargetRole").value;
        const aud = (document.getElementById("audiologistName")?.value || "Sude CENGİZ").trim();
        const pat = (document.getElementById("patientLabel")?.value || "Deniz").trim();
        const cc = (document.getElementById("caseCode")?.value || "VK-2026-001").trim();
        const calStr = CAL_FREQS.map((f) => this.calLevels[f] || 0).join(",");
        const base = global.location.origin && global.location.origin.startsWith("http") ? global.location.origin + global.location.pathname : "https://odyoloji.nextr.tr/";
        const url = `${base}?role=${encodeURIComponent(role)}&case=${encodeURIComponent(cc)}&aud=${encodeURIComponent(aud)}&pat=${encodeURIComponent(pat)}&cal=${encodeURIComponent(calStr)}`;
        if (global.SudelojiQR) global.SudelojiQR.mount(el.querySelector("#pairQrSvgHost"), url);
        el.querySelector("#pairQrLabel").textContent = `${ROLES[role].label} · ${cc}`;
        el.dataset.lastPairUrl = url;
      };

      el.querySelector("#qrTargetRole").addEventListener("change", updateQR);
      el.querySelector("#qrRefreshBtn").addEventListener("click", updateQR);
      el.querySelector("#qrCopyBtn").addEventListener("click", async () => {
        updateQR();
        try {
          await navigator.clipboard.writeText(el.dataset.lastPairUrl || "");
          el.querySelector("#pairQrLabel").textContent = "Eşleştirme bağlantısı kopyalandı!";
        } catch {
          el.querySelector("#pairQrLabel").textContent = "Bağlantı hazır (QR okutun)";
        }
      });

      // Gercek Medya Paketi Disa / Ice Aktar
      const msgEl = el.querySelector("#mediaTransferMsg");
      el.querySelector("#mediaExportBtn").addEventListener("click", async () => {
        try {
          const db = await openRealMediaDB();
          const rows = await new Promise((res, rej) => {
            const req = db.transaction("media_cards", "readonly").objectStore("media_cards").getAll();
            req.onsuccess = () => res(req.result || []);
            req.onerror = () => rej(req.error);
          });
          if (!rows.length) {
            msgEl.textContent = "Dışa aktarılacak gerçek kart yok. Önce K1 Stüdyosundan fotoğraf/ses ekleyin.";
            return;
          }
          msgEl.textContent = `${rows.length} gerçek kart paketleniyor...`;
          const packed = [];
          for (const r of rows) {
            packed.push({
              id: r.id, label: r.label, category: r.category, createdAt: r.createdAt,
              imageData: await blobToDataUrl(r.imageBlob),
              audioData: await blobToDataUrl(r.audioBlob),
              videoData: await blobToDataUrl(r.videoBlob),
            });
          }
          const payload = {
            format: "SudelojiRealMediaPack_v1",
            exportedAt: new Date().toISOString(),
            audiologist: document.getElementById("audiologistName")?.value || "Sude CENGİZ",
            cards: packed,
          };
          const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `Sudeloji_Medya_Paketi_${new Date().toISOString().slice(0, 10)}.sudeloji.json`;
          a.click();
          msgEl.textContent = `${packed.length} kart tek dosya olarak indirildi! Velinin telefonuna gönderebilirsiniz.`;
        } catch (err) {
          msgEl.textContent = "Dışa aktarma hatası: " + err.message;
        }
      });

      el.querySelector("#mediaImportInp").addEventListener("change", async (ev) => {
        const file = ev.target.files[0];
        if (!file) return;
        try {
          const data = JSON.parse(await file.text());
          const cards = Array.isArray(data.cards) ? data.cards : [];
          if (!cards.length) { msgEl.textContent = "Geçersiz veya boş medya paketi."; return; }
          const db = await openRealMediaDB();
          for (const c of cards) {
            const rec = {
              id: c.id || `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              label: c.label || "Kart",
              category: c.category || "ev",
              createdAt: c.createdAt || new Date().toISOString(),
              imageBlob: await dataUrlToBlob(c.imageData),
              audioBlob: await dataUrlToBlob(c.audioData),
              videoBlob: await dataUrlToBlob(c.videoData),
            };
            await new Promise((res, rej) => {
              const tx = db.transaction("media_cards", "readwrite");
              tx.objectStore("media_cards").put(rec);
              tx.oncomplete = () => res(true);
              tx.onerror = () => rej(tx.error);
            });
          }
          msgEl.textContent = `${cards.length} gerçek medya kartı başarıyla cihaza yüklendi! K1 Oyun Stüdyosu güncellendi.`;
          global.dispatchEvent(new CustomEvent("sudeloji:reload-archive"));
        } catch (err) {
          msgEl.textContent = "İçe aktarma hatası: " + err.message;
        }
        ev.target.value = "";
      });

      // Kalibrasyon UI
      const freqHost = el.querySelector("#calFreqBtns");
      const renderFreqBtns = () => {
        freqHost.innerHTML = CAL_FREQS.map((f) => {
          const val = this.calLevels[f] || 0;
          const act = f === this.calActiveFreq ? "primary" : "";
          return `<button type="button" class="btn ${act}" data-cf="${f}" style="padding:4px 8px; font-size:11px;">${f >= 1000 ? f / 1000 + "k" : f} Hz (${val >= 0 ? "+" : ""}${val})</button>`;
        }).join("");
        freqHost.querySelectorAll("[data-cf]").forEach((b) => {
          b.addEventListener("click", () => {
            this.calActiveFreq = Number(b.dataset.cf);
            renderFreqBtns();
          });
        });
        const cur = this.calLevels[this.calActiveFreq] || 0;
        el.querySelector("#calCurrentRead").textContent = `${this.calActiveFreq} Hz · ${cur >= 0 ? "+" : ""}${cur} dB`;
        el.querySelector("#calSummaryText").textContent = CAL_FREQS.map((f) => `${f >= 1000 ? f / 1000 + "k" : f}:${this.calLevels[f] || 0}`).join(" · ") + " dB";
      };

      el.querySelector("#calMinusBtn").addEventListener("click", () => {
        this.calLevels[this.calActiveFreq] = Math.max(-25, (this.calLevels[this.calActiveFreq] || 0) - 5);
        renderFreqBtns();
        this._playCalTone(this.calActiveFreq, this.calLevels[this.calActiveFreq]);
      });
      el.querySelector("#calPlusBtn").addEventListener("click", () => {
        this.calLevels[this.calActiveFreq] = Math.min(25, (this.calLevels[this.calActiveFreq] || 0) + 5);
        renderFreqBtns();
        this._playCalTone(this.calActiveFreq, this.calLevels[this.calActiveFreq]);
      });
      el.querySelector("#calPlayBtn").addEventListener("click", () => {
        this._playCalTone(this.calActiveFreq, this.calLevels[this.calActiveFreq] || 0);
      });

      el.querySelector("#calScanBtn").addEventListener("click", async () => {
        const sel = el.querySelector("#calDevSelect");
        const pill = el.querySelector("#calStatusPill");
        try {
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            const s = await navigator.mediaDevices.getUserMedia({ audio: true });
            s.getTracks().forEach((t) => t.stop());
          }
          const devs = await navigator.mediaDevices.enumerateDevices();
          const audioDevs = devs.filter((d) => d.kind === "audiooutput" || d.kind === "audioinput");
          sel.innerHTML = "";
          audioDevs.forEach((d, idx) => {
            const opt = document.createElement("option");
            const prefix = d.kind === "audiooutput" ? "[Çıkış] " : "[Mikrofon] ";
            opt.value = d.label || `${prefix}Cihaz ${idx + 1}`;
            opt.textContent = opt.value;
            sel.appendChild(opt);
          });
          if (!audioDevs.length) sel.innerHTML = '<option value="Varsayılan Cihaz">Varsayılan Sistem Cihazı</option>';
          this.calDeviceName = sel.value;
          pill.textContent = `${audioDevs.length} ses cihazı algılandı`;
        } catch {
          pill.textContent = "Mikrofon izni verilmedi (varsayılan kullanılıyor)";
        }
      });

      el.querySelector("#calDevSelect").addEventListener("change", (ev) => {
        this.calDeviceName = ev.target.value;
        const saved = loadCalStore()[this.calDeviceName];
        if (saved) {
          this.calLevels = { ...saved };
          el.querySelector("#calStatusPill").textContent = "Kayıtlı kalibrasyon yüklendi";
          renderFreqBtns();
        }
      });

      el.querySelector("#calSaveBtn").addEventListener("click", () => {
        const cls = el.querySelector("#calDevClass").value;
        const dev = el.querySelector("#calDevSelect").value || cls;
        this.calDeviceName = `${cls} — ${dev}`;
        const st = loadCalStore();
        st[this.calDeviceName] = { ...this.calLevels, savedAt: new Date().toISOString() };
        saveCalStore(st);
        const avg = (CAL_FREQS.reduce((a, f) => a + (this.calLevels[f] || 0), 0) / CAL_FREQS.length).toFixed(1);
        el.querySelector("#calStatusPill").textContent = `Kalibre Edildi (${Number(avg) >= 0 ? "+" : ""}${avg} dB)`;
        updateQR();
      });

      renderFreqBtns();
      global.setTimeout(updateQR, 220);
    }

    _mountSunum(el) {
      if (!el) return;
      el.innerHTML = `
        <div class="card" id="sunumStageCard" style="background:linear-gradient(135deg, rgba(140,45,62,0.08), rgba(45,111,130,0.08));">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="uni-chip" style="margin:0;">Başkent Üniversitesi Odyoloji · ODY372 Sunum Modülü</span>
              <span id="sunumCounter" class="mode-pill">Slayt 1 / 7</span>
            </div>
            <div class="btn-row">
              <button id="sunumSpeakBtn" class="btn ok" type="button">Sesli Anlat</button>
              <button id="sunumMuteBtn" class="btn danger" type="button">Gevezeyi Sustur</button>
              <button id="sunumJuryBtn" class="btn" type="button">Jüri Soru-Cevap (5)</button>
              <button id="sunumFsBtn" class="btn" type="button">Tam Ekran (F11)</button>
            </div>
          </div>

          <div class="grid-2" style="grid-template-columns:minmax(0, 1.55fr) minmax(0, 1fr); align-items:stretch;">
            <div class="card" style="margin:0; display:flex; flex-direction:column; justify-content:space-between; min-height:255px;">
              <div>
                <div id="sunumTag" style="font-size:11px; color:var(--accent); margin-bottom:4px;"></div>
                <h2 id="sunumTitle" style="margin:0 0 8px 0; font-size:19px; font-weight:500;"></h2>
                <p id="sunumBody" style="margin:0 0 10px 0; font-size:13px; line-height:1.55; color:var(--ink);"></p>
                <ul id="sunumPoints" style="margin:0; padding-left:18px; display:grid; gap:5px; font-size:12px; color:var(--muted);"></ul>
              </div>
              <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-top:12px; padding-top:8px; border-top:1px solid var(--border);">
                <div id="sunumDots" class="btn-row"></div>
                <div class="btn-row">
                  <button id="sunumPrevBtn" class="btn" type="button">← Önceki</button>
                  <button id="sunumNextBtn" class="btn primary" type="button">Sonraki →</button>
                </div>
              </div>
            </div>

            <div class="card" id="sunumJuryCard" style="margin:0; display:flex; flex-direction:column; gap:7px; max-height:310px; overflow-y:auto;">
              <h3 style="margin:0;">Akademik Jüri Soru-Cevap Hazırlığı</h3>
              <div id="sunumJuryList" style="display:grid; gap:6px;"></div>
            </div>
          </div>
        </div>
      `;

      const juryList = el.querySelector("#sunumJuryList");
      JURY_QA.forEach((item, idx) => {
        const box = document.createElement("div");
        box.className = "mini-box";
        box.style.cursor = "pointer";
        box.innerHTML = `<strong>S${idx + 1}: ${item.q}</strong><div class="qa-ans" style="display:${idx === 0 ? "block" : "none"}; color:var(--muted); margin-top:3px;">${item.a}</div>`;
        box.addEventListener("click", () => {
          const ans = box.querySelector(".qa-ans");
          ans.style.display = ans.style.display === "none" ? "block" : "none";
        });
        juryList.appendChild(box);
      });

      const stopSpeech = () => {
        if (global.speechSynthesis) global.speechSynthesis.cancel();
      };

      const speakSlide = () => {
        if (this.ttsMuted || !global.speechSynthesis) return;
        stopSpeech();
        const u = new SpeechSynthesisUtterance(SUNUM_SLIDES[this.slideIdx].narration);
        u.lang = "tr-TR";
        u.rate = 0.98;
        global.speechSynthesis.speak(u);
      };

      const renderSlide = () => {
        const s = SUNUM_SLIDES[this.slideIdx];
        el.querySelector("#sunumCounter").textContent = `Slayt ${s.no} / ${SUNUM_SLIDES.length}`;
        el.querySelector("#sunumTag").textContent = s.tag;
        el.querySelector("#sunumTitle").textContent = s.title;
        el.querySelector("#sunumBody").textContent = s.body;
        el.querySelector("#sunumPoints").innerHTML = s.points.map((p) => `<li>${p}</li>`).join("");
        const dots = el.querySelector("#sunumDots");
        dots.innerHTML = SUNUM_SLIDES.map((sl, i) =>
          `<button type="button" class="btn ${i === this.slideIdx ? "primary" : ""}" data-sidx="${i}" style="padding:3px 8px; font-size:11px;">${sl.no}</button>`
        ).join("");
        dots.querySelectorAll("[data-sidx]").forEach((b) => {
          b.addEventListener("click", () => { stopSpeech(); this.slideIdx = Number(b.dataset.sidx); renderSlide(); });
        });
      };

      el.querySelector("#sunumPrevBtn").addEventListener("click", () => {
        stopSpeech();
        this.slideIdx = (this.slideIdx - 1 + SUNUM_SLIDES.length) % SUNUM_SLIDES.length;
        renderSlide();
      });
      el.querySelector("#sunumNextBtn").addEventListener("click", () => {
        stopSpeech();
        this.slideIdx = (this.slideIdx + 1) % SUNUM_SLIDES.length;
        renderSlide();
      });
      el.querySelector("#sunumSpeakBtn").addEventListener("click", () => {
        this.ttsMuted = false;
        speakSlide();
      });
      el.querySelector("#sunumMuteBtn").addEventListener("click", () => {
        this.ttsMuted = true;
        stopSpeech();
      });
      el.querySelector("#sunumJuryBtn").addEventListener("click", () => {
        const jc = el.querySelector("#sunumJuryCard");
        jc.style.display = jc.style.display === "none" ? "flex" : "none";
      });
      el.querySelector("#sunumFsBtn").addEventListener("click", () => {
        const card = el.querySelector("#sunumStageCard");
        if (!document.fullscreenElement) card.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      });

      renderSlide();
    }
  }

  global.SudelojiEcosystemHub = SudelojiEcosystemHub;
})(window);
