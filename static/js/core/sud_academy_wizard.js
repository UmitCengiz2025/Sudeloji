(function (global) {
  "use strict";

  const PROGRESS_KEY = "sudeloji_academy_progress_v1";
  const FREQS = [125, 250, 500, 1000, 2000, 4000, 8000];
  const DB_STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  // Sanal stajyer hasta profili (hafif-orta yuksek frekans asimetrisi)
  const VIRTUAL_THRESHOLDS = {
    right: { 125: 20, 250: 25, 500: 25, 1000: 30, 2000: 45, 4000: 55, 8000: 60 },
    left:  { 125: 15, 250: 15, 500: 20, 1000: 20, 2000: 25, 4000: 35, 8000: 40 },
  };

  const STEPS = [
    {
      id: "01",
      title: "01. Hazırlık ve Anamnez",
      subSteps: null,
      tip: "Hastadan önce sessiz kabin kurallarını açıklayın, gözlük/küpe gibi aksesuarları çıkarın ve hangi kulağının daha iyi duyduğunu sorun.",
      qaTitle: "Neden Önce Anamnez Alınır?",
      qaText: "İyi işiten kulağı belirlemek, maskeleme gereksinimini öngörmek ve kulak çınlaması/akıntı gibi uyarıları yakalamak test güvenliğini artırır.",
      noteTitle: "Hazırlık Notu",
      noteText: "Hasta odyolog yüzünü göremeyecek açıda oturmalı; görsel ipucu vermemek kritik klinik kuraldır.",
    },
    {
      id: "02",
      title: "02. Otoskopi Muayenesi",
      subSteps: null,
      tip: "Kulaklık yerleştirmeden önce dış kulak yolunu kontrol edin. Tıkayıcı buşon varsa hava yolu eşikleri yapay olarak düşük çıkabilir.",
      qaTitle: "Otoskopide Nelere Bakılır?",
      qaText: "Dış kulak kanalında buşon, ödem, akıntı, perforasyon veya kulak kanalının basınca bağlı kollaps riski değerlendirilir.",
      noteTitle: "Kollaps Uyarısı",
      noteText: "Supra-aural (TDH-39) kulaklık basısı dar kulak kanalını kapatıyorsa insert kulaklık tercih edilmelidir.",
    },
    {
      id: "03.1",
      group: "03. Saf Ses Odyometrisi",
      title: "Adım 1: Kulaklık Yerleşimi",
      tip: "Kırmızı kulaklığı sağ (O), mavi kulaklığı sol (X) kulağa tam merkezleyerek yerleştirin.",
      qaTitle: "Renk Kodlaması Neden Önemlidir?",
      qaText: "Odyolojide standart olarak Kırmızı/Daire (O) Sağ kulağı, Mavi/Çarpı (X) ise Sol kulağı temsil eder.",
      noteTitle: "Transdüser Konumu",
      noteText: "Kulaklık diyaframı doğrudan dış kulak kanalı girişine hizalanmalı, saç veya gözlük sapı araya girmemelidir.",
    },
    {
      id: "03.2",
      group: "03. Saf Ses Odyometrisi",
      title: "Adım 2: Frekans & Şiddet Seçimi (Start at 1000 Hz)",
      tip: "Teste her zaman hastanın iyi işiten kulağından ve 1000 Hz frekanstan başlayın. İlk uyarımı genellikle 30–40 dB HL seviyesinde verin.",
      qaTitle: "Test Başlangıç Protokolü",
      qaText: "Hastanın yanıtını teyit ettikten sonra sırayla 2000, 4000, 8000 Hz ve tekrar 1000, 500, 250 Hz taranır.",
      noteTitle: "Neden 1000 Hz?",
      noteText: "Çünkü bu frekans insan kulağının en hassas olduğu ve yanıtların en güvenilir alındığı bölgedir.",
    },
    {
      id: "03.3",
      group: "03. Saf Ses Odyometrisi",
      title: "Adım 3: Eşik Belirleme (Aşağı-Yukarı)",
      tip: "Hughson-Westlake kuralı: Hasta yanıt verdiğinde şiddeti 10 dB azaltın, yanıt vermediğinde 5 dB artırın. Çıkışlarda %50 üzeri (en az 2/3) yanıt alınan en düşük düzeyi 'Eşik Değeri Gir' ile işaretleyin.",
      qaTitle: "10 dB İn – 5 dB Çık Kuralı",
      qaText: "İnerken 10 dB büyük adım hız kazandırır; çıkarken 5 dB ince adım klinik eşiği (±5 dB hata payıyla) kesinleştirir.",
      noteTitle: "Eşik Tanımı",
      noteText: "Sanal Odyogram üzerindeki hedef (+) noktasına tıklayarak veya 'Eşik Değeri Gir' düğmesiyle O/X kaydı ekleyebilirsiniz.",
    },
    {
      id: "04",
      title: "04. Kemik Yolu & Maskeleme",
      tip: "Hava-kemik aralığı (ABG) ≥15 dB ise veya kulaklar arası fark interaural attenuasyonu (40 dB) aşıyorsa karşı kulağa dar bant gürültü (NBN) maskesi uygulayın.",
      qaTitle: "Ne Zaman Maskeleme Yapılır?",
      qaText: "Test edilen kulağın hava yolu ile karşı kulağın kemik yolu eşiği arasında ≥40 dB fark varsa çapraz işitmeyi önlemek için maskeleme şarttır.",
      noteTitle: "Kemik Yolu Yerleşimi",
      noteText: "Kemik vibratörü (B71) mastoid çıkıntıya yerleştirilir ve pinna'ya temas etmemesine özen gösterilir.",
    },
  ];

  const GLOSSARY_TERMS = [
    { term: "Saf Ses Ortalaması (PTA)", desc: "500, 1000, 2000 (ve gereğinde 4000) Hz hava yolu eşiklerinin aritmetik ortalamasıdır." },
    { term: "Hughson-Westlake Yöntemi", desc: "Yanıt varsa 10 dB azaltıp yanıt yoksa 5 dB artırmaya dayanan standart eşik arama tekniğidir." },
    { term: "Hava-Kemik Aralığı (ABG)", desc: "Aynı frekansta hava yolu ile kemik yolu eşiği arasındaki ≥15 dB fark; iletim tipi patolojiyi gösterir." },
    { term: "İnteraural Attenuasyon (IA)", desc: "Bir kulağa verilen sesin kafatası kemikleri üzerinden karşı kulağa geçerken uğradığı enerji kaybıdır (~40 dB TDH-39)." },
    { term: "O ve X Sembolleri", desc: "Kırmızı O: Sağ kulak hava yolu eşiği; Mavi X: Sol kulak hava yolu eşiği." },
    { term: "NBN (Dar Bant Gürültü)", desc: "Saf ses maskelemesinde yalnızca hedeflenen frekans etrafını maskeleyen gürültüdür." },
  ];

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function injectStyles() {
    if (document.getElementById("sudAcademyWizardStyles")) return;
    const st = document.createElement("style");
    st.id = "sudAcademyWizardStyles";
    st.textContent = `
      .sud-acad-shell {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
        color: var(--ink, #1E293B);
      }
      .sud-acad-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        padding: 12px 16px;
        border: 1px solid var(--border, #E2E8F0);
        border-radius: 10px;
        background: var(--surface, #FFFFFF);
      }
      .sud-acad-title-wrap {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .sud-acad-title {
        font-size: 16px;
        font-weight: 800;
        color: var(--ink, #1E293B);
        letter-spacing: -0.01em;
      }
      .sud-acad-sub {
        font-size: 12px;
        color: var(--muted, #475569);
      }
      .sud-acad-top-r {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .sud-acad-seg {
        display: inline-flex;
        border: 1px solid var(--border, #E2E8F0);
        border-radius: 8px;
        padding: 2px;
        background: var(--panel, #F1F5F9);
        gap: 2px;
      }
      .sud-acad-seg button {
        height: 30px;
        padding: 0 11px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--muted, #475569);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .sud-acad-seg button.is-active {
        background: #3B9AE1;
        color: #FFFFFF;
      }
      .sud-acad-prog-box {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 170px;
      }
      .sud-acad-prog-lbl {
        font-size: 11.5px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        display: flex;
        justify-content: space-between;
        color: var(--ink, #1E293B);
      }
      .sud-acad-prog-track {
        height: 7px;
        border-radius: 999px;
        background: var(--panel, #E2E8F0);
        overflow: hidden;
        border: 1px solid var(--border, #E2E8F0);
      }
      .sud-acad-prog-fill {
        height: 100%;
        width: 0%;
        background: #2BB673;
        transition: width 0.2s ease;
      }
      .sud-acad-grid {
        display: grid;
        grid-template-columns: 270px 1fr 270px;
        gap: 12px;
        align-items: start;
      }
      @media (max-width: 1120px) {
        .sud-acad-grid { grid-template-columns: 240px 1fr; }
        .sud-acad-col-r { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
      }
      @media (max-width: 780px) {
        .sud-acad-grid { grid-template-columns: 1fr; }
      }
      .sud-acad-card {
        border: 1px solid var(--border, #E2E8F0);
        border-radius: 10px;
        background: var(--surface, #FFFFFF);
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .sud-acad-col-hdr {
        font-size: 12px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--muted, #475569);
        padding-bottom: 6px;
        border-bottom: 1px solid var(--border, #E2E8F0);
      }
      .sud-acad-step-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sud-acad-step-btn {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 9px 10px;
        border-radius: 8px;
        border: 1px solid var(--border, #E2E8F0);
        background: var(--panel, #F8FAFC);
        color: var(--ink, #1E293B);
        font-size: 12.2px;
        font-weight: 600;
        cursor: pointer;
        text-align: left;
      }
      .sud-acad-step-btn.is-done {
        background: rgba(43, 182, 115, 0.12);
        border-color: rgba(43, 182, 115, 0.45);
      }
      .sud-acad-step-btn.is-active {
        background: rgba(59, 154, 225, 0.14);
        border-color: #3B9AE1;
        color: #1D4ED8;
      }
      [data-theme="dark"] .sud-acad-step-btn.is-active {
        color: #7DD3FC;
      }
      .sud-acad-step-btn.is-sub {
        margin-left: 10px;
        width: calc(100% - 10px);
        font-size: 11.6px;
        padding: 7px 9px;
      }
      .sud-acad-step-btn.is-locked {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .sud-acad-dot {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: 1px solid var(--border, #CBD5E1);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 800;
        flex: 0 0 20px;
        background: var(--surface, #FFFFFF);
      }
      .sud-acad-step-btn.is-done .sud-acad-dot {
        background: #2BB673;
        border-color: #2BB673;
        color: #FFFFFF;
      }
      .sud-acad-step-btn.is-active .sud-acad-dot {
        background: #3B9AE1;
        border-color: #3B9AE1;
        color: #FFFFFF;
      }
      .sud-acad-sim-split {
        display: grid;
        grid-template-columns: 245px 1fr;
        gap: 14px;
        align-items: start;
      }
      @media (max-width: 680px) {
        .sud-acad-sim-split { grid-template-columns: 1fr; }
      }
      .sud-acad-dials {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 10px;
        border-radius: 10px;
        border: 1px solid var(--border, #E2E8F0);
        background: var(--panel, #F8FAFC);
      }
      .sud-acad-dial-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .sud-acad-dial-lbl {
        font-size: 12px;
        font-weight: 700;
        color: var(--ink, #1E293B);
        font-variant-numeric: tabular-nums;
      }
      .sud-acad-dial-ctrl {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .sud-acad-step-ctl {
        width: 30px;
        height: 30px;
        border-radius: 7px;
        border: 1px solid var(--border, #CBD5E1);
        background: var(--surface, #FFFFFF);
        color: var(--ink, #1E293B);
        font-weight: 800;
        font-size: 15px;
        cursor: pointer;
      }
      .sud-acad-step-ctl:hover { border-color: #3B9AE1; }
      .sud-acad-readout {
        min-width: 84px;
        height: 30px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 7px;
        border: 1px solid var(--border, #CBD5E1);
        background: var(--surface, #FFFFFF);
        font-family: ui-monospace, Consolas, monospace;
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .sud-acad-tip {
        border: 1px solid #FCD34D;
        background: #FFFBEB;
        color: #78350F;
        border-radius: 9px;
        padding: 10px 12px;
        font-size: 12px;
        line-height: 1.45;
      }
      [data-theme="dark"] .sud-acad-tip {
        background: rgba(245, 158, 11, 0.12);
        border-color: rgba(245, 158, 11, 0.45);
        color: #FDE68A;
      }
      .sud-acad-ear-row {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .sud-acad-btn {
        height: 34px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid var(--border, #CBD5E1);
        background: var(--surface, #FFFFFF);
        color: var(--ink, #1E293B);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .sud-acad-btn.is-pri { background: #3B9AE1; border-color: #3B9AE1; color: #FFFFFF; }
      .sud-acad-btn.is-ok  { background: #2BB673; border-color: #2BB673; color: #FFFFFF; }
      .sud-acad-btn.is-ear-r { border-color: #EF4444; color: #DC2626; background: rgba(239, 68, 68, 0.08); }
      .sud-acad-btn.is-ear-l { border-color: #3B82F6; color: #2563EB; background: rgba(59, 130, 246, 0.08); }
      .sud-acad-resp {
        padding: 7px 10px;
        border-radius: 8px;
        border: 1px solid var(--border, #E2E8F0);
        background: var(--panel, #F8FAFC);
        font-size: 12px;
        font-weight: 700;
        text-align: center;
      }
      .sud-acad-resp.is-heard {
        border-color: #2BB673;
        background: rgba(43, 182, 115, 0.14);
        color: #15803D;
      }
      [data-theme="dark"] .sud-acad-resp.is-heard { color: #86EFAC; }
      .sud-acad-svg-wrap {
        border: 1px solid var(--border, #E2E8F0);
        border-radius: 10px;
        background: var(--surface, #FFFFFF);
        padding: 8px;
      }
      .sud-acad-info-box {
        border: 1px solid var(--border, #E2E8F0);
        border-radius: 9px;
        padding: 10px 11px;
        background: #FFFBF5;
        color: #1E293B;
        font-size: 12px;
        line-height: 1.45;
      }
      [data-theme="dark"] .sud-acad-info-box {
        background: #162032;
        color: #E2E8F0;
      }
      .sud-acad-mentor-log {
        max-height: 135px;
        overflow-y: auto;
        border: 1px solid var(--border, #E2E8F0);
        border-radius: 8px;
        padding: 8px;
        background: var(--panel, #F8FAFC);
        font-size: 11.8px;
        line-height: 1.4;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sud-acad-bot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 10px 14px;
        border: 1px solid var(--border, #E2E8F0);
        border-radius: 10px;
        background: var(--surface, #FFFFFF);
      }
      .sud-acad-bot-g {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sud-acad-modal-bg {
        position: fixed;
        inset: 0;
        z-index: 9800;
        background: rgba(15, 23, 42, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      .sud-acad-modal-bg[hidden] { display: none !important; }
      .sud-acad-modal {
        width: min(620px, 95vw);
        max-height: 85dvh;
        overflow-y: auto;
        border-radius: 12px;
        border: 1px solid var(--border, #CBD5E1);
        background: var(--surface, #FFFFFF);
        color: var(--ink, #1E293B);
        padding: 16px;
        display: grid;
        gap: 10px;
      }
    `;
    document.head.appendChild(st);
  }

  class SudAcademyWizard {
    constructor(host) {
      this.host = host;
      this.mode = "egitim"; // egitim | sinav
      this.stepIdx = 3; // Default 03.2 ("Adım 2: Frekans & Şiddet Seçimi (Start at 1000 Hz)")
      this.freqHz = 1000;
      this.dbHl = 30;
      this.ear = "right"; // right | left
      this.plotted = { right: { 500: null, 1000: null, 2000: null, 4000: null }, left: { 500: 15, 1000: 20, 2000: 25, 4000: 35 } };
      this.completed = this._loadProgress();
      this.showHintInExam = false;
      this._ac = null;
      this.mentorMessages = [
        { who: "AI Mentor", text: "Hoş geldin! Bugünkü hastamızda sağ kulakta hafif-orta yüksek frekans kaybı şüphesi var. İyi kulaktan 1000 Hz ile başla." },
      ];
    }

    _loadProgress() {
      try {
        const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
        if (Array.isArray(raw) && raw.length) return new Set(raw.map(String));
      } catch {}
      return new Set(["01", "02", "03.1"]);
    }

    _saveProgress() {
      try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...this.completed])); } catch {}
    }

    _progressPct() {
      return Math.min(100, Math.round((this.completed.size / STEPS.length) * 100));
    }

    mount() {
      if (!this.host) return;
      injectStyles();
      this._render();
    }

    _render() {
      const step = STEPS[this.stepIdx] || STEPS[3];
      const pct = this._progressPct();
      const tipVisible = this.mode === "egitim" || this.showHintInExam;

      this.host.innerHTML = `
        <div class="sud-acad-shell">
          <div class="sud-acad-top">
            <div class="sud-acad-title-wrap">
              <div class="sud-acad-title">Sudeloji Akademi · Stajyer &amp; Öğrenci Klinik Simülasyonu</div>
              <div class="sud-acad-sub">Adım adım rehberli sanal odyometre, canlı ton üretimi ve interaktif odyogram eğitimi</div>
            </div>
            <div class="sud-acad-top-r">
              <div class="sud-acad-seg" id="sudAcadModeSeg" role="group" aria-label="Akademi Modu">
                <button type="button" class="${this.mode === "egitim" ? "is-active" : ""}" data-acad-mode="egitim">Mod: İnteraktif Eğitim</button>
                <button type="button" class="${this.mode === "sinav" ? "is-active" : ""}" data-acad-mode="sinav">Pratik Sınav</button>
              </div>
              <div class="sud-acad-prog-box">
                <div class="sud-acad-prog-lbl"><span>Modül İlerlemesi</span><span id="sudAcadProgPct">%${pct}</span></div>
                <div class="sud-acad-prog-track"><div class="sud-acad-prog-fill" style="width:${pct}%"></div></div>
              </div>
            </div>
          </div>

          <div class="sud-acad-grid">
            <!-- SOL: KLINIK UYGULAMA ADIMLARI -->
            <aside class="sud-acad-card" aria-label="Klinik Uygulama Adımları">
              <div class="sud-acad-col-hdr">Klinik Uygulama Adımları</div>
              <div class="sud-acad-step-list" id="sudAcadStepList">
                ${this._renderStepListHtml()}
              </div>
            </aside>

            <!-- ORTA: SANAL ODYOMETRE VE EGITIM SIMULATORU -->
            <section class="sud-acad-card" aria-label="Sanal Odyometre ve Eğitim Simülatörü">
              <div class="sud-acad-col-hdr" style="display:flex;justify-content:space-between;align-items:center;">
                <span>Sanal Odyometre · ${esc(step.title)}</span>
                <span style="font-family:ui-monospace,Consolas,monospace;font-size:11px;">${this.ear === "right" ? "O: Sağ Kulak" : "X: Sol Kulak"}</span>
              </div>

              <div class="sud-acad-sim-split">
                <div class="sud-acad-dials">
                  <div class="sud-acad-dial-box">
                    <div class="sud-acad-dial-lbl">Frekans: <span id="sudAcadFreqTxt">${this.freqHz} Hz</span></div>
                    ${this._renderFreqDialSvg()}
                    <div class="sud-acad-dial-ctrl">
                      <button type="button" class="sud-acad-step-ctl" id="sudAcadFreqDown" aria-label="Frekansı düşür">−</button>
                      <span class="sud-acad-readout">${this.freqHz} Hz</span>
                      <button type="button" class="sud-acad-step-ctl" id="sudAcadFreqUp" aria-label="Frekansı artır">+</button>
                    </div>
                  </div>

                  <div class="sud-acad-dial-box">
                    <div class="sud-acad-dial-lbl">Şiddet: <span id="sudAcadDbTxt">${this.dbHl} dB HL</span></div>
                    ${this._renderDbDialSvg()}
                    <div class="sud-acad-dial-ctrl">
                      <button type="button" class="sud-acad-step-ctl" id="sudAcadDbDown" aria-label="Şiddeti azalt">−</button>
                      <span class="sud-acad-readout">${this.dbHl} dB HL</span>
                      <button type="button" class="sud-acad-step-ctl" id="sudAcadDbUp" aria-label="Şiddeti artır">+</button>
                    </div>
                  </div>

                  <div class="sud-acad-ear-row">
                    <button type="button" class="sud-acad-btn ${this.ear === "right" ? "is-ear-r" : ""}" style="flex:1;" id="sudAcadEarR">O Sağ</button>
                    <button type="button" class="sud-acad-btn ${this.ear === "left" ? "is-ear-l" : ""}" style="flex:1;" id="sudAcadEarL">X Sol</button>
                  </div>

                  <button type="button" class="sud-acad-btn is-pri" id="sudAcadToneBtn">🔊 Ton Ver (${this.freqHz} Hz · ${this.dbHl} dB)</button>
                  <button type="button" class="sud-acad-btn is-ok" id="sudAcadMarkBtn">✓ Eşik Değeri Gir</button>
                  <div class="sud-acad-resp" id="sudAcadPatientResp">Ton vermek için 🔊 Ton Ver düğmesine basın</div>
                </div>

                <div style="display:flex;flex-direction:column;gap:10px;">
                  ${tipVisible
                    ? `<div class="sud-acad-tip" id="sudAcadTipBox"><strong>💡 Eğitmen İpucu:</strong> ${esc(step.tip)}</div>`
                    : `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;"><span style="font-size:12px;color:var(--muted);">Sınav modunda ipuçları gizlidir.</span><button type="button" class="sud-acad-btn" id="sudAcadShowHintBtn">💡 İpucu Göster</button></div>`}

                  <div class="sud-acad-svg-wrap">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11.5px;font-weight:700;">
                      <span>Sanal Odyogram (Tıklayarak Eşik İşaretlenebilir)</span>
                      <span><span style="color:#DC2626;">O Sağ</span> &nbsp; <span style="color:#2563EB;">X Sol</span></span>
                    </div>
                    ${this._renderAudiogramSvg()}
                  </div>

                  ${this.mode === "sinav" ? `<div id="sudAcadExamEval" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;"><span style="font-size:12px;color:var(--muted);">Sağ kulak eşiklerini (500–4k Hz) tamamlayıp değerlendirin.</span><button type="button" class="sud-acad-btn is-ok" id="sudAcadEvalBtn">📊 Sınavı Değerlendir</button></div>` : ""}
                </div>
              </div>
            </section>

            <!-- SAG: SORU-CEVAP, PRATIK NOTU & AI MENTOR -->
            <aside class="sud-acad-card sud-acad-col-r" aria-label="Uygulama İpuçları ve AI Mentor">
              <div class="sud-acad-col-hdr">Uygulama İpuçları &amp; Hızlı Soru-Cevap</div>
              <div class="sud-acad-info-box">
                <strong style="display:block;margin-bottom:3px;">💬 ${esc(step.qaTitle)}</strong>
                <span>${esc(step.qaText)}</span>
              </div>
              <div class="sud-acad-info-box" style="background:#F0F9FF;border-color:#BAE6FD;color:#0C4A6E;">
                <strong style="display:block;margin-bottom:3px;">📝 Pratik Notları — ${esc(step.noteTitle)}</strong>
                <span>${esc(step.noteText)}</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;">
                <strong style="font-size:12px;">🎓 AI Mentor</strong>
                <div class="sud-acad-mentor-log" id="sudAcadMentorLog">
                  ${this.mentorMessages.map((m) => `<div><strong>${esc(m.who)}:</strong> ${esc(m.text)}</div>`).join("")}
                </div>
                <div style="display:flex;gap:6px;">
                  <input id="sudAcadMentorInput" type="text" placeholder="Mentöre sor (ör. Maskeleme ne zaman?)" style="flex:1;height:32px;padding:0 9px;border-radius:7px;border:1px solid var(--border);background:var(--panel);color:var(--ink);font-size:12px;" />
                  <button type="button" class="sud-acad-btn is-pri" id="sudAcadMentorSend" style="height:32px;">Sor</button>
                </div>
              </div>
            </aside>
          </div>

          <div class="sud-acad-bot">
            <div class="sud-acad-bot-g">
              <button type="button" class="sud-acad-btn" id="sudAcadGlossaryBtn">📖 Terimler Sözlüğü</button>
              <button type="button" class="sud-acad-btn" id="sudAcadGuideBtn">🧭 Klinik Rehber</button>
            </div>
            <div class="sud-acad-bot-g">
              <button type="button" class="sud-acad-btn" id="sudAcadPrevStep">‹ Geri Dön</button>
              <button type="button" class="sud-acad-btn is-pri" id="sudAcadNextStep">Devam Et (Sonraki Adım) ›</button>
              <button type="button" class="sud-acad-btn" id="sudAcadFocusMentorBtn">💬 Yardım İste / Mentör Sor</button>
            </div>
          </div>
        </div>

        <div class="sud-acad-modal-bg" id="sudAcadModalBg" hidden>
          <div class="sud-acad-modal" role="dialog" aria-modal="true">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong id="sudAcadModalTitle" style="font-size:15px;"></strong>
              <button type="button" class="sud-acad-btn" id="sudAcadModalClose">✕ Kapat</button>
            </div>
            <div id="sudAcadModalBody" style="display:grid;gap:8px;"></div>
          </div>
        </div>
      `;

      this._bindEvents();
    }

    _renderStepListHtml() {
      let groupShown = false;
      const step03Done = this.completed.has("03.3") || this.completed.has("03.2");
      return STEPS.map((st, idx) => {
        const isDone = this.completed.has(st.id);
        const isActive = idx === this.stepIdx;
        const locked = this.mode === "sinav" && st.id === "04" && !step03Done;
        let pre = "";
        if (st.group && !groupShown) {
          groupShown = true;
          pre = `<div style="font-size:11.5px;font-weight:800;color:var(--muted);margin:4px 0 2px;">${esc(st.group)}</div>`;
        }
        const cls = ["sud-acad-step-btn", isDone ? "is-done" : "", isActive ? "is-active" : "", st.group ? "is-sub" : "", locked ? "is-locked" : ""].filter(Boolean).join(" ");
        return `${pre}<button type="button" class="${cls}" data-step-idx="${idx}" ${locked ? "disabled" : ""}><span>${esc(st.title)}</span><span class="sud-acad-dot">${isDone ? "✓" : (locked ? "🔒" : (idx + 1))}</span></button>`;
      }).join("");
    }

    _renderFreqDialSvg() {
      const idx = FREQS.indexOf(this.freqHz);
      const deg = -120 + (idx >= 0 ? idx * (240 / (FREQS.length - 1)) : 120);
      return `
        <svg width="78" height="78" viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r="32" fill="#E0F2FE" stroke="#3B9AE1" stroke-width="5" stroke-dasharray="155 60" transform="rotate(140 40 40)"/>
          <circle cx="40" cy="40" r="22" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
          <g transform="rotate(${deg} 40 40)">
            <line x1="40" y1="40" x2="40" y2="17" stroke="#2563EB" stroke-width="3" stroke-linecap="round"/>
            <circle cx="40" cy="40" r="4" fill="#1E293B"/>
          </g>
        </svg>
      `;
    }

    _renderDbDialSvg() {
      const ratio = Math.max(0, Math.min(1, this.dbHl / 100));
      const deg = -120 + ratio * 240;
      return `
        <svg width="78" height="78" viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r="32" fill="#EDE9FE" stroke="#8B5CF6" stroke-width="5" stroke-dasharray="155 60" transform="rotate(140 40 40)"/>
          <circle cx="40" cy="40" r="22" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
          <g transform="rotate(${deg} 40 40)">
            <line x1="40" y1="40" x2="40" y2="17" stroke="#7C3AED" stroke-width="3" stroke-linecap="round"/>
            <circle cx="40" cy="40" r="4" fill="#1E293B"/>
          </g>
        </svg>
      `;
    }

    _renderAudiogramSvg() {
      const w = 440, h = 228, padL = 36, padR = 16, padT = 18, padB = 26;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const xForIdx = (i) => padL + (i / (FREQS.length - 1)) * plotW;
      const yForDb = (db) => padT + (Math.max(0, Math.min(100, db)) / 100) * plotH;

      let grid = "";
      DB_STEPS.forEach((db) => {
        const y = yForDb(db).toFixed(1);
        grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#E2E8F0" stroke-width="1"/>`;
        if (db % 20 === 0 || db === 10 || db === 30 || db === 50) {
          grid += `<text x="${padL - 6}" y="${Number(y) + 3.5}" text-anchor="end" font-size="9.5" fill="#64748B">${db}</text>`;
        }
      });
      FREQS.forEach((f, idx) => {
        const x = xForIdx(idx).toFixed(1);
        grid += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${h - padB}" stroke="#E2E8F0" stroke-width="1"/>`;
        grid += `<text x="${x}" y="${h - 8}" text-anchor="middle" font-size="9.5" fill="#64748B">${f >= 1000 ? (f / 1000) + "k" : f}</text>`;
      });

      const plotSeries = (earKey, color, isRight) => {
        const pts = [];
        let marks = "";
        FREQS.forEach((f, idx) => {
          const val = this.plotted[earKey]?.[f];
          if (val === null || val === undefined) return;
          const cx = xForIdx(idx), cy = yForDb(val);
          pts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
          if (isRight) {
            marks += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.8" fill="none" stroke="${color}" stroke-width="2.2"/>`;
          } else {
            marks += `<path d="M${(cx - 4).toFixed(1)} ${(cy - 4).toFixed(1)} L${(cx + 4).toFixed(1)} ${(cy + 4).toFixed(1)} M${(cx + 4).toFixed(1)} ${(cy - 4).toFixed(1)} L${(cx - 4).toFixed(1)} ${(cy + 4).toFixed(1)}" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`;
          }
        });
        const line = pts.length > 1 ? `<polyline fill="none" stroke="${color}" stroke-width="2" points="${pts.join(" ")}"/>` : "";
        return line + marks;
      };

      const curIdx = Math.max(0, FREQS.indexOf(this.freqHz));
      const tx = xForIdx(curIdx), ty = yForDb(this.dbHl);
      const target = `
        <line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="#94A3B8" stroke-dasharray="3 3" stroke-width="1"/>
        <line x1="${tx.toFixed(1)}" y1="${padT}" x2="${tx.toFixed(1)}" y2="${h - padB}" stroke="#94A3B8" stroke-dasharray="3 3" stroke-width="1"/>
        <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="9" fill="rgba(245,158,11,0.28)" stroke="#F59E0B" stroke-width="1.6"/>
        <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3" fill="#1E293B"/>
        <rect x="${Math.min(w - 112, tx + 8).toFixed(1)}" y="${Math.max(padT + 2, ty - 22).toFixed(1)}" width="102" height="19" rx="4" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1"/>
        <text x="${Math.min(w - 61, tx + 59).toFixed(1)}" y="${Math.max(padT + 14.5, ty - 9.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#78350F">Eşik Değeri Gir</text>
      `;

      return `<svg id="sudAcadAudioSvg" viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;cursor:crosshair;">${grid}${plotSeries("right", "#DC2626", true)}${plotSeries("left", "#2563EB", false)}${target}</svg>`;
    }

    _playSafeTone() {
      const resp = this.host?.querySelector("#sudAcadPatientResp");
      const thr = VIRTUAL_THRESHOLDS[this.ear]?.[this.freqHz] ?? 30;
      const heard = this.dbHl >= thr;
      if (resp) {
        resp.classList.toggle("is-heard", heard);
        resp.textContent = heard
          ? `✓ Hasta Yanıt Verdi (El Kaldırdı · ${this.freqHz} Hz @ ${this.dbHl} dB HL)`
          : `— Yanıt Yok (${this.freqHz} Hz @ ${this.dbHl} dB HL eşik altı)`;
      }
      try {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return;
        if (!this._ac) this._ac = new AC();
        if (this._ac.state === "suspended") this._ac.resume().catch(() => {});
        const now = this._ac.currentTime;
        const osc = this._ac.createOscillator();
        const gain = this._ac.createGain();
        const pan = this._ac.createStereoPanner ? this._ac.createStereoPanner() : null;
        osc.type = "sine";
        osc.frequency.setValueAtTime(this.freqHz, now);
        const amp = Math.min(0.18, Math.max(0.008, (this.dbHl / 100) * 0.16));
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(amp, now + 0.04);
        gain.gain.setValueAtTime(amp, now + 0.36);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.48);
        osc.connect(gain);
        if (pan) {
          pan.pan.setValueAtTime(this.ear === "right" ? 0.85 : -0.85, now);
          gain.connect(pan);
          pan.connect(this._ac.destination);
        } else {
          gain.connect(this._ac.destination);
        }
        osc.start(now);
        osc.stop(now + 0.5);
      } catch {}
    }

    _commitThreshold(freqHz, dbHl) {
      const f = Number(freqHz || this.freqHz);
      const db = Math.max(0, Math.min(100, Math.round(Number(dbHl ?? this.dbHl) / 5) * 5));
      this.plotted[this.ear][f] = db;
      this.completed.add(STEPS[this.stepIdx]?.id || "03.2");
      if (this.stepIdx === 3) this.completed.add("03.3");
      this._saveProgress();
      this._render();
    }

    async _askMentor(question) {
      const q = String(question || "").trim();
      if (!q) return;
      this.mentorMessages.push({ who: "Öğrenci", text: q });
      this._render();
      let reply = "";
      try {
        const res = global.SudMaestroAPI?.ask
          ? await global.SudMaestroAPI.ask({ message: q, context: "/akademi/egitim", allow_tts: false, lang: "tr" })
          : await fetch("/api/ai/ask", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ message: q, context: "/akademi/egitim", allow_tts: false }),
            }).then((r) => (r.ok ? r.json() : null));
        reply = res?.reply || res?.answer || res?.text || "";
      } catch {}
      if (!reply) {
        const ql = q.toLocaleLowerCase("tr-TR");
        if (ql.includes("mask")) {
          reply = "Hava-kemik aralığı ≥15 dB veya kulaklar arası ≥40 dB fark olduğunda karşı kulağa dar bant gürültü (NBN) maskesi uygula.";
        } else if (ql.includes("1000")) {
          reply = "1000 Hz işitme duyarlılığının ve test-tekrar test güvenilirliğinin en yüksek olduğu başlangıç frekansıdır.";
        } else {
          reply = "Hughson-Westlake kuralını izle: yanıt varsa 10 dB azalt, yanıt yoksa 5 dB artır; çıkıştaki en az 2/3 yanıt düzeyini işaretle.";
        }
      }
      this.mentorMessages.push({ who: "AI Mentor", text: reply });
      if (this.mentorMessages.length > 8) this.mentorMessages = this.mentorMessages.slice(-8);
      this._render();
    }

    _openModal(title, html) {
      const bg = this.host?.querySelector("#sudAcadModalBg");
      const t = this.host?.querySelector("#sudAcadModalTitle");
      const b = this.host?.querySelector("#sudAcadModalBody");
      if (!bg || !t || !b) return;
      t.textContent = title;
      b.innerHTML = html;
      bg.hidden = false;
    }

    _bindEvents() {
      const h = this.host;
      h.querySelectorAll("#sudAcadModeSeg [data-acad-mode]").forEach((b) => {
        b.addEventListener("click", () => {
          this.mode = b.dataset.acadMode === "sinav" ? "sinav" : "egitim";
          this.showHintInExam = false;
          this._render();
        });
      });
      h.querySelectorAll("#sudAcadStepList [data-step-idx]").forEach((b) => {
        b.addEventListener("click", () => {
          const idx = Number(b.dataset.stepIdx);
          if (!Number.isNaN(idx) && STEPS[idx]) {
            this.stepIdx = idx;
            this._render();
          }
        });
      });
      h.querySelector("#sudAcadFreqDown")?.addEventListener("click", () => {
        const i = FREQS.indexOf(this.freqHz);
        if (i > 0) { this.freqHz = FREQS[i - 1]; this._render(); }
      });
      h.querySelector("#sudAcadFreqUp")?.addEventListener("click", () => {
        const i = FREQS.indexOf(this.freqHz);
        if (i !== -1 && i < FREQS.length - 1) { this.freqHz = FREQS[i + 1]; this._render(); }
      });
      h.querySelector("#sudAcadDbDown")?.addEventListener("click", () => {
        this.dbHl = Math.max(0, this.dbHl - 5);
        this._render();
      });
      h.querySelector("#sudAcadDbUp")?.addEventListener("click", () => {
        this.dbHl = Math.min(100, this.dbHl + 5);
        this._render();
      });
      h.querySelector("#sudAcadEarR")?.addEventListener("click", () => { this.ear = "right"; this._render(); });
      h.querySelector("#sudAcadEarL")?.addEventListener("click", () => { this.ear = "left"; this._render(); });
      h.querySelector("#sudAcadToneBtn")?.addEventListener("click", () => this._playSafeTone());
      h.querySelector("#sudAcadMarkBtn")?.addEventListener("click", () => this._commitThreshold(this.freqHz, this.dbHl));
      h.querySelector("#sudAcadShowHintBtn")?.addEventListener("click", () => { this.showHintInExam = true; this._render(); });
      h.querySelector("#sudAcadAudioSvg")?.addEventListener("click", (ev) => {
        const svg = ev.currentTarget;
        const rect = svg.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const xRatio = ((ev.clientX - rect.left) / rect.width) * 440;
        const yRatio = ((ev.clientY - rect.top) / rect.height) * 228;
        const idx = Math.max(0, Math.min(FREQS.length - 1, Math.round(((xRatio - 36) / (440 - 36 - 16)) * (FREQS.length - 1))));
        const db = Math.max(0, Math.min(100, Math.round((((yRatio - 18) / (228 - 18 - 26)) * 100) / 5) * 5));
        this.freqHz = FREQS[idx];
        this.dbHl = db;
        this._commitThreshold(this.freqHz, this.dbHl);
      });
      h.querySelector("#sudAcadEvalBtn")?.addEventListener("click", () => {
        const evalF = [500, 1000, 2000, 4000];
        let total = 0, exact = 0;
        const lines = evalF.map((f) => {
          const got = this.plotted.right[f];
          const exp = VIRTUAL_THRESHOLDS.right[f];
          if (got === null || got === undefined) return `${f} Hz: İşaretlenmedi (Hedef ${exp} dB)`;
          total += 1;
          const diff = Math.abs(got - exp);
          if (diff <= 5) exact += 1;
          return `${f} Hz: ${got} dB (Hedef ${exp} dB · Fark ${diff} dB)`;
        });
        this._openModal("Pratik Sınav Değerlendirmesi", `<div style="font-weight:700;">Doğruluk (±5 dB): ${exact} / 4 frekans</div><div>${lines.map((l) => `<div>• ${esc(l)}</div>`).join("")}</div>`);
      });
      h.querySelector("#sudAcadPrevStep")?.addEventListener("click", () => {
        if (this.stepIdx > 0) { this.stepIdx -= 1; this._render(); }
      });
      h.querySelector("#sudAcadNextStep")?.addEventListener("click", () => {
        this.completed.add(STEPS[this.stepIdx].id);
        this._saveProgress();
        if (this.stepIdx < STEPS.length - 1) this.stepIdx += 1;
        this._render();
      });
      h.querySelector("#sudAcadFocusMentorBtn")?.addEventListener("click", () => {
        h.querySelector("#sudAcadMentorInput")?.focus();
      });
      h.querySelector("#sudAcadMentorSend")?.addEventListener("click", () => {
        const inp = h.querySelector("#sudAcadMentorInput");
        if (inp) this._askMentor(inp.value);
      });
      h.querySelector("#sudAcadGlossaryBtn")?.addEventListener("click", () => {
        this._openModal(
          "Odyoloji Terimler Sözlüğü",
          GLOSSARY_TERMS.map((g) => `<div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;"><strong>${esc(g.term)}</strong><div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(g.desc)}</div></div>`).join("")
        );
      });
      h.querySelector("#sudAcadGuideBtn")?.addEventListener("click", () => {
        this._openModal(
          "Adım Adım Klinik Rehber (SOP)",
          STEPS.map((s) => `<div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;"><strong>${esc(s.title)}</strong><div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(s.tip)}</div></div>`).join("")
        );
      });
      h.querySelector("#sudAcadModalClose")?.addEventListener("click", () => {
        const bg = h.querySelector("#sudAcadModalBg");
        if (bg) bg.hidden = true;
      });
      h.querySelector("#sudAcadModalBg")?.addEventListener("click", (e) => {
        if (e.target.id === "sudAcadModalBg") e.currentTarget.hidden = true;
      });
    }
  }

  global.SudAcademyWizard = {
    mount(hostEl) {
      if (!hostEl) return null;
      const inst = new SudAcademyWizard(hostEl);
      inst.mount();
      return inst;
    },
  };
})(window);
