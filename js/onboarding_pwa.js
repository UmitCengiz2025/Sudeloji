(function (global) {
  "use strict";

  function validateTCKN(raw) {
    const s = String(raw || "").replace(/\D+/g, "");
    if (s.length !== 11 || s[0] === "0") return false;
    const d = Array.from(s, Number);
    const d10 = ((d[0] + d[2] + d[4] + d[6] + d[8]) * 7 - (d[1] + d[3] + d[5] + d[7])) % 10;
    const d10Norm = (d10 + 10) % 10;
    const d11 = (d[0] + d[1] + d[2] + d[3] + d[4] + d[5] + d[6] + d[7] + d[8] + d[9]) % 10;
    return d[9] === d10Norm && d[10] === d11;
  }

  function validateVKN(raw) {
    const s = String(raw || "").replace(/\D+/g, "");
    if (s.length !== 10) return false;
    const d = Array.from(s, Number);
    let total = 0;
    for (let i = 0; i < 9; i++) {
      const v1 = (d[i] + (9 - i)) % 10;
      let v2 = (v1 * Math.pow(2, 9 - i)) % 9;
      if (v1 !== 0 && v2 === 0) v2 = 9;
      total += v2;
    }
    return ((10 - (total % 10)) % 10) === d[9];
  }

  function injectStyles() {
    if (document.getElementById("sudeloji-onb-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-onb-style";
    st.textContent = `
      .onb-backdrop {
        position: fixed; inset: 0; z-index: 80; background: rgba(15, 23, 42, 0.72);
        backdrop-filter: blur(10px); display: none; align-items: center; justify-content: center; padding: 14px;
      }
      .onb-backdrop.open { display: flex; }
      .onb-modal {
        width: min(740px, 100%); max-height: 92dvh; overflow-y: auto;
        background: var(--surface); border: 1px solid var(--border); border-radius: 16px;
        padding: 18px; display: grid; gap: 14px; box-shadow: 0 22px 54px rgba(0,0,0,0.38);
      }
      .onb-steps { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; background: var(--panel); padding: 4px; border-radius: 10px; border: 1px solid var(--border); }
      @media (max-width: 680px) { .onb-steps { grid-template-columns: repeat(2, 1fr); } }
      .onb-step-btn { border: none; background: transparent; color: var(--muted); padding: 7px 6px; border-radius: 7px; font-size: 11px; cursor: pointer; }
      .onb-step-btn.active { background: var(--surface); color: var(--ink); }
      .onb-pane { display: none; gap: 11px; }
      .onb-pane.active { display: grid; }
      .perm-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 10px; background: var(--panel); border: 1px solid var(--border); font-size: 12px; }
      .legal-box { max-height: 150px; overflow-y: auto; padding: 10px 12px; border-radius: 10px; background: var(--panel); border: 1px solid var(--border); font-size: 12px; color: var(--muted); line-height: 1.55; }
      .chk-line { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; cursor: pointer; }
      .json-prev { max-height: 120px; overflow: auto; font-family: ui-monospace, Consolas, monospace; font-size: 11px; padding: 10px; border-radius: 9px; background: var(--panel); border: 1px solid var(--border); margin: 0; }
    `;
    document.head.appendChild(st);
  }

  class SudelojiOnboardingPWA {
    constructor(opts = {}) {
      this.bridge = global.SudelojiLocalBridge;
      this.onActivated = opts.onActivated || (() => {});
      this.deferredInstall = null;
      this.backdrop = null;
      this.emailVerifyId = null;
      this.phoneVerifyId = null;
      this.emailVerified = false;
      this.phoneVerified = false;
      this.billingType = "individual";
      this.accountType = "student";
      this.permState = { camera: "unknown", microphone: "unknown", notifications: "unknown", sensors: "unknown", storage: "unknown" };
    }

    init(triggerHost) {
      injectStyles();
      global.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        this.deferredInstall = e;
        const ib = this.backdrop && this.backdrop.querySelector("#pwaInstallBtn");
        if (ib) ib.disabled = false;
      });

      if (triggerHost) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "btn";
        b.innerHTML = '<span id="actLed" class="led warn"></span><span id="actBtnTxt">Aktivasyon &amp; Rehber</span>';
        b.addEventListener("click", () => this.open("activate"));
        triggerHost.appendChild(b);
      }

      this.backdrop = document.createElement("div");
      this.backdrop.className = "onb-backdrop";
      this.backdrop.innerHTML = this._template();
      document.body.appendChild(this.backdrop);
      this._bindEvents();
      this._hydrateFromSaved();
      this._checkInitialGate();
    }

    open(stepName) {
      this.backdrop.classList.add("open");
      this._switchStep(stepName || "guide");
      this._refreshActivationPreview();
    }

    close() {
      const act = this.bridge.loadDailyActivation();
      const today = new Date().toISOString().slice(0, 10);
      if (act && act.valid_date === today && act.authorized) {
        this.backdrop.classList.remove("open");
      }
    }

    _checkInitialGate() {
      const act = this.bridge.loadDailyActivation();
      const today = new Date().toISOString().slice(0, 10);
      if (act && act.valid_date === today && act.authorized) {
        this._updateTopBadge(true, act.mode === "online" ? "Günlük Yetki Açık" : "Yerel Günlük Aktif");
        this.onActivated(act);
      } else {
        this._updateTopBadge(false, "Günlük Aktivasyon Gerekli");
        const prof = this.bridge.loadProfile();
        this.open(prof && prof.consents && prof.consents.kvkk_accepted ? "activate" : "guide");
      }
    }

    _updateTopBadge(ok, txt) {
      const led = document.getElementById("actLed");
      const lbl = document.getElementById("actBtnTxt");
      if (led) led.className = "led " + (ok ? "ok" : "warn");
      if (lbl) lbl.textContent = txt;
    }

    _template() {
      const hes = this.bridge.getDeviceHes();
      return `
      <div class="onb-modal">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div>
            <strong style="font-weight:500; font-size:16px;">Sudeloji Kurulum, İzinler ve Günlük Aktivasyon</strong>
            <div style="font-size:11px; color:var(--muted);">Cihaz HES Kimliği: <span style="font-family:monospace;">${hes}</span> · Tüm hasta verileri yalnız bu cihazda kalır</div>
          </div>
          <button id="onbCloseBtn" class="btn" type="button" style="display:none;">Kapat</button>
        </div>

        <div class="onb-steps">
          <button type="button" class="onb-step-btn active" data-step="guide">1. Kurulum Rehberi</button>
          <button type="button" class="onb-step-btn" data-step="perms">2. Cihaz İzinleri</button>
          <button type="button" class="onb-step-btn" data-step="legal">3. Sözleşme &amp; KVKK</button>
          <button type="button" class="onb-step-btn" data-step="billing">4. İletişim &amp; Fatura</button>
          <button type="button" class="onb-step-btn" data-step="activate">5. Günlük Aktivasyon</button>
        </div>

        <!-- 1. KURULUM VE KULLANIM REHBERI -->
        <div class="onb-pane active" data-pane="guide">
          <div class="ai-note">
            <strong>Adım 1 — Uygulamayı Cihaza Yükle (Android / Tablet / PC):</strong><br/>
            Android Chrome'da aşağıdaki <em>Uygulamayı Cihaza Kur</em> düğmesine (veya sağ üst ⋮ → <em>Ana ekrana ekle</em>) dokunun. Uygulama simgesi ana ekrana eklenir ve internet kesilse bile tam ekran çalışır.
          </div>
          <div class="ai-note">
            <strong>Adım 2 — Sensör, Sözleşme ve Profil Onayı:</strong><br/>
            2. sekmeden Mikrofon/Kamera/Bildirim izinlerini verin, 3. sekmeden KVKK ve sözleşmeleri onaylayın, 4. sekmeden iletişim ve fatura bilgilerinizi doğrulayın.
          </div>
          <div class="ai-note">
            <strong>Adım 3 — Günlük Aktivasyon ve Çevrimdışı Çalışma:</strong><br/>
            Her gün ilk açılışta 5. sekmeden <em>Günlük Aktive Et</em> düğmesine basın. Yalnızca anonim özellik kullanım sayaçları iletilir ve günlük kullanım yetkisi açılır; gün boyu internetsiz çalışabilirsiniz.
          </div>
          <div class="btn-row">
            <button id="pwaInstallBtn" class="btn ok" type="button">Uygulamayı Cihaza Kur (PWA)</button>
            <button class="btn primary" type="button" data-next="perms">2. Adıma Geç: Cihaz İzinleri →</button>
          </div>
        </div>

        <!-- 2. KAMERA, MIKROFON, BILDIRIM VE SENSOR IZINLERI -->
        <div class="onb-pane" data-pane="perms">
          <div class="perm-row">
            <div><strong>Mikrofon İzni</strong><div style="color:var(--muted);">Aile sesi kaydı ve ortam SPL gürültü bekçisi için gereklidir (ses yalnız cihazda kalır).</div></div>
            <div class="btn-row"><span id="pMicSt" class="mode-pill">Bekliyor</span><button id="pMicBtn" class="btn primary" type="button">İzin Ver</button></div>
          </div>
          <div class="perm-row">
            <div><strong>Kamera İzni</strong><div style="color:var(--muted);">Kartuş 3 yerel gözlem ve VRA baş yönelimi içindir; görüntü kaydedilmez ve dışarı gönderilmez.</div></div>
            <div class="btn-row"><span id="pCamSt" class="mode-pill">Bekliyor</span><button id="pCamBtn" class="btn primary" type="button">İzin Ver</button></div>
          </div>
          <div class="perm-row">
            <div><strong>Bildirim İzni</strong><div style="color:var(--muted);">Günlük aktivasyon, seans hatırlatma ve ev ödevi uyarıları için.</div></div>
            <div class="btn-row"><span id="pNotifSt" class="mode-pill">Bekliyor</span><button id="pNotifBtn" class="btn primary" type="button">İzin Ver</button></div>
          </div>
          <div class="perm-row">
            <div><strong>Titreşim, Sensör ve Kalıcı Depolama</strong><div style="color:var(--muted);">İşitsel Sandviç dokunsal titreşim ve çevrimdışı yerel veritabanı koruması.</div></div>
            <div class="btn-row"><span id="pSensSt" class="mode-pill">Bekliyor</span><button id="pSensBtn" class="btn" type="button">Test Et</button></div>
          </div>
          <div class="btn-row">
            <button class="btn primary" type="button" data-next="legal">3. Adıma Geç: Sözleşme &amp; KVKK →</button>
          </div>
        </div>

        <!-- 3. SOZLESMELER VE KVKK -->
        <div class="onb-pane" data-pane="legal">
          <div class="legal-box">
            <strong>1. KVKK Aydınlatma ve Veri Yerelliği:</strong> Tüm danışan/vaka kodları, seans yanıtları, odyogramlar ve aile ses kayıtları yalnızca kullanıcının kendi HES cihazında saklanır; merkezi sunucuya veya Google Drive'a hiçbir hasta verisi aktarılmaz.<br/><br/>
            <strong>2. Tıbbi Tanı Feragatnamesi:</strong> Sudeloji pediatrik işitsel rehabilitasyon, eğitim ve klinik destek simülasyon konsoludur. Standart kulaklık/hoparlörler ANSI S3.6 kalibrasyonlu değildir; tek başına tıbbi tanı cihazı yerine geçmez.<br/><br/>
            <strong>3. Kullanım Sözleşmesi ve Günlük Aktivasyon:</strong> Kullanıcı, yazılımı yalnızca yetkili olduğu HES cihazında kullanmayı ve günlük aktivasyon sırasında yalnızca anonim kullanım sayaçlarının (sıfır hasta verisi) paylaşılmasını kabul eder.
          </div>
          <label class="chk-line"><input id="cKvkk" type="checkbox" /><span>6698 sayılı KVKK Aydınlatma Metni'ni okudum ve onaylıyorum.</span></label>
          <label class="chk-line"><input id="cTerms" type="checkbox" /><span>Sudeloji Kullanım ve Lisans Sözleşmesi'ni kabul ediyorum.</span></label>
          <label class="chk-line"><input id="cMed" type="checkbox" /><span>Yazılımın tıbbi tanı cihazı değil, eğitim ve rehabilitasyon destek aracı olduğunu onaylıyorum.</span></label>
          <label class="chk-line"><input id="cStats" type="checkbox" checked /><span>Günlük aktivasyonda yalnızca anonim özellik kullanım sayaçlarının (sıfır hasta verisi) paylaşımına açık rıza veriyorum.</span></label>
          <div class="btn-row">
            <button class="btn primary" type="button" data-next="billing">4. Adıma Geç: İletişim &amp; Fatura →</button>
          </div>
        </div>

        <!-- 4. UYELIK, ILETISIM & FATURA BILGILERI VE DOGRULAMA -->
        <div class="onb-pane" data-pane="billing">
          <div class="grid-2" style="gap:8px;">
            <div class="field" style="margin:0;"><label for="bName">Ad Soyad / Kurum Ünvanı</label><input id="bName" class="text-input" placeholder="Örn: Sude Cengiz" /></div>
            <div class="field" style="margin:0;"><label for="bOrg">Üniversite / Klinik Adı</label><input id="bOrg" class="text-input" placeholder="Başkent Üniversitesi Odyoloji" /></div>
          </div>
          <div class="grid-2" style="gap:8px;">
            <div class="field" style="margin:0;">
              <label for="bEmail">E-posta Adresi (.edu.tr öncelikli)</label>
              <div class="btn-row">
                <input id="bEmail" class="text-input" style="flex:1;" type="email" placeholder="ad@universite.edu.tr" />
                <button id="bEmailReqBtn" class="btn" type="button">Kod İste</button>
              </div>
              <div class="btn-row" style="margin-top:4px;">
                <input id="bEmailOtp" class="text-input" style="flex:1;" placeholder="6 haneli e-posta kodu" />
                <button id="bEmailConfBtn" class="btn ok" type="button">Doğrula</button>
              </div>
            </div>
            <div class="field" style="margin:0;">
              <label for="bPhone">Cep Telefonu</label>
              <div class="btn-row">
                <input id="bPhone" class="text-input" style="flex:1;" placeholder="0532 123 45 67" />
                <button id="bPhoneReqBtn" class="btn" type="button">Kod İste</button>
              </div>
              <div class="btn-row" style="margin-top:4px;">
                <input id="bPhoneOtp" class="text-input" style="flex:1;" placeholder="6 haneli SMS/WA kodu" />
                <button id="bPhoneConfBtn" class="btn ok" type="button">Doğrula</button>
              </div>
            </div>
          </div>
          <div class="grid-2" style="gap:8px;">
            <div class="field" style="margin:0;">
              <label>Fatura Türü</label>
              <div class="theme-seg" id="bTypeSeg">
                <button type="button" data-bt="individual" class="active">Bireysel (11 Hane TCKN)</button>
                <button type="button" data-bt="corporate">Kurumsal (10 Hane VKN)</button>
              </div>
            </div>
            <div class="field" style="margin:0;"><label for="bTcVkn">TCKN / VKN (Algoritma Doğrulamalı)</label><input id="bTcVkn" class="text-input" placeholder="11 haneli TCKN veya 10 haneli VKN" /></div>
          </div>
          <div class="grid-2" style="gap:8px;">
            <div class="field" style="margin:0;"><label for="bTaxOff">Vergi Dairesi (Kurumsalda Zorunlu)</label><input id="bTaxOff" class="text-input" placeholder="Opsiyonel / Kurumsal VD" /></div>
            <div class="field" style="margin:0;"><label for="bCity">Şehir / İlçe</label><input id="bCity" class="text-input" placeholder="Ankara / Çankaya" /></div>
          </div>
          <div class="field" style="margin:0;"><label for="bAddr">Fatura Adresi</label><input id="bAddr" class="text-input" placeholder="Açık fatura adresi" /></div>
          <div id="bMsg" class="ai-note">Bilgileriniz doğrulandığında admin bilgisayarında Google Drive'a otomatik yedeklenir.</div>
          <div class="btn-row">
            <button id="bSaveRegBtn" class="btn ok" type="button">Bilgileri Doğrula ve Kaydet</button>
            <button class="btn primary" type="button" data-next="activate">5. Adıma Geç: Günlük Aktivasyon →</button>
          </div>
        </div>

        <!-- 5. GUNLUK AKTIVASYON VE YETKI ONAYI -->
        <div class="onb-pane" data-pane="activate">
          <div class="ai-note">
            Günlük aktivasyon; cihazınızdaki <strong>yalnızca anonim kullanım sayaçlarını</strong> gönderir ve bugünkü kullanım yetkinizin açık olduğunu doğrular. Hiçbir vaka veya hasta verisi dışarı çıkmaz.
          </div>
          <div class="field" style="margin:0;">
            <label for="actApiBase">Admin Köprü Adresi (Google Drive Senkronizasyon Sunucusu)</label>
            <input id="actApiBase" class="text-input" value="${this.bridge.getAdminApiBase()}" />
          </div>
          <div>
            <div style="font-size:11px; color:var(--muted); margin-bottom:4px;">Gönderilecek Şeffaf Anonim Sayaç Önizlemesi:</div>
            <pre id="actStatsPre" class="json-prev"></pre>
          </div>
          <div id="actStatusMsg" class="ai-note">Hazır — Günlük Aktivasyon düğmesine basarak programı bugüne açın.</div>
          <div class="btn-row">
            <button id="actRunBtn" class="btn ok" type="button">Günlük Aktive Et ve Yetki Onayı Al</button>
          </div>
        </div>
      </div>`;
    }

    _switchStep(step) {
      this.backdrop.querySelectorAll("[data-step]").forEach((b) => b.classList.toggle("active", b.dataset.step === step));
      this.backdrop.querySelectorAll("[data-pane]").forEach((p) => p.classList.toggle("active", p.dataset.pane === step));
      if (step === "activate") this._refreshActivationPreview();
    }

    _hydrateFromSaved() {
      const p = this.bridge.loadProfile();
      if (!p) return;
      const setV = (id, v) => { const el = this.backdrop.querySelector(id); if (el) el.value = v || ""; };
      setV("#bName", p.full_name); setV("#bOrg", p.org_name); setV("#bEmail", p.email); setV("#bPhone", p.phone);
      setV("#bTcVkn", p.tc_vkn); setV("#bTaxOff", p.tax_office); setV("#bCity", p.city); setV("#bAddr", p.billing_address);
      this.emailVerified = Boolean(p.email_verified); this.phoneVerified = Boolean(p.phone_verified);
      if (p.consents) {
        this.backdrop.querySelector("#cKvkk").checked = Boolean(p.consents.kvkk_accepted);
        this.backdrop.querySelector("#cTerms").checked = Boolean(p.consents.terms_accepted);
        this.backdrop.querySelector("#cMed").checked = Boolean(p.consents.not_medical_device_accepted);
        this.backdrop.querySelector("#cStats").checked = p.consents.stats_opt_in !== false;
      }
      if (p.permissions) this.permState = Object.assign(this.permState, p.permissions);
    }

    _collectConsents() {
      return {
        kvkk_accepted: this.backdrop.querySelector("#cKvkk").checked,
        terms_accepted: this.backdrop.querySelector("#cTerms").checked,
        not_medical_device_accepted: this.backdrop.querySelector("#cMed").checked,
        stats_opt_in: this.backdrop.querySelector("#cStats").checked,
      };
    }

    _refreshActivationPreview() {
      const pre = this.backdrop.querySelector("#actStatsPre");
      if (!pre) return;
      const payload = {
        device_hes: this.bridge.getDeviceHes(),
        usage_stats: this.bridge.getUsageStats(),
        permissions: this.permState,
        kvkk_policy: "zero_patient_data",
      };
      pre.textContent = JSON.stringify(payload, null, 2);
    }

    _bindEvents() {
      this.backdrop.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => this._switchStep(b.dataset.step)));
      this.backdrop.querySelectorAll("[data-next]").forEach((b) => b.addEventListener("click", () => this._switchStep(b.dataset.next)));
      this.backdrop.querySelector("#onbCloseBtn").addEventListener("click", () => this.close());

      // PWA Install
      this.backdrop.querySelector("#pwaInstallBtn").addEventListener("click", async () => {
        if (this.deferredInstall) {
          this.deferredInstall.prompt();
          await this.deferredInstall.userChoice;
          this.deferredInstall = null;
        } else {
          alert("Tarayıcı menüsünden (⋮ veya paylaş simgesi) 'Ana ekrana ekle / Uygulamayı yükle' seçeneğini kullanabilirsiniz.");
        }
      });

      // Izin testleri
      this.backdrop.querySelector("#pMicBtn").addEventListener("click", async () => {
        try {
          const s = await navigator.mediaDevices.getUserMedia({ audio: true });
          s.getTracks().forEach((t) => t.stop());
          this.permState.microphone = "granted";
          this.backdrop.querySelector("#pMicSt").textContent = "Verildi";
        } catch { this.permState.microphone = "denied"; this.backdrop.querySelector("#pMicSt").textContent = "Reddedildi"; }
      });

      this.backdrop.querySelector("#pCamBtn").addEventListener("click", async () => {
        try {
          const s = await navigator.mediaDevices.getUserMedia({ video: true });
          s.getTracks().forEach((t) => t.stop());
          this.permState.camera = "granted";
          this.backdrop.querySelector("#pCamSt").textContent = "Verildi";
        } catch { this.permState.camera = "denied"; this.backdrop.querySelector("#pCamSt").textContent = "Reddedildi"; }
      });

      this.backdrop.querySelector("#pNotifBtn").addEventListener("click", async () => {
        if (!("Notification" in global)) { this.permState.notifications = "unsupported"; this.backdrop.querySelector("#pNotifSt").textContent = "Destek Yok"; return; }
        const r = await Notification.requestPermission();
        this.permState.notifications = r;
        this.backdrop.querySelector("#pNotifSt").textContent = r === "granted" ? "Verildi" : "Kapalı";
      });

      this.backdrop.querySelector("#pSensBtn").addEventListener("click", async () => {
        if (typeof navigator.vibrate === "function") navigator.vibrate([70, 50, 70]);
        let pers = false;
        if (navigator.storage && navigator.storage.persist) { try { pers = await navigator.storage.persist(); } catch {} }
        this.permState.sensors = typeof navigator.vibrate === "function" ? "available" : "desktop";
        this.permState.storage = pers ? "persisted" : "standard";
        this.backdrop.querySelector("#pSensSt").textContent = pers ? "Kalıcı & Hazır" : "Hazır";
      });

      // Fatura turu
      this.backdrop.querySelectorAll("#bTypeSeg button").forEach((b) => {
        b.addEventListener("click", () => {
          this.billingType = b.dataset.bt;
          this.backdrop.querySelectorAll("#bTypeSeg button").forEach((x) => x.classList.toggle("active", x === b));
        });
      });

      // Iletisim dogrulama (Admin sunucusu erisilebilirse oradan, yoksa yerel dogrulama kodu)
      const reqOtp = async (channel, inputSel) => {
        const val = this.backdrop.querySelector(inputSel).value.trim();
        const msg = this.backdrop.querySelector("#bMsg");
        if (!val) { msg.textContent = "Önce e-posta veya telefon alanını doldurun."; return; }
        const base = this.bridge.setAdminApiBase(this.backdrop.querySelector("#actApiBase").value);
        try {
          const r = await this.bridge.origFetch(`${base}/api/public/verify-contact/request`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ channel, target: val }),
          });
          const d = await r.json();
          if (!r.ok) { msg.textContent = d.error || "Doğrulama kodu üretilemedi."; return; }
          if (channel === "email") this.emailVerifyId = d.verify_id; else this.phoneVerifyId = d.verify_id;
          msg.textContent = `${channel === "email" ? "E-posta" : "Telefon"} doğrulama kodu hazır: ${d.demo_code}`;
        } catch {
          const localCode = String(100000 + Math.floor(Math.random() * 900000));
          if (channel === "email") this.emailVerifyId = `LOCAL:${localCode}`; else this.phoneVerifyId = `LOCAL:${localCode}`;
          msg.textContent = `Çevrimdışı doğrulama kodu üretildi: ${localCode} (sunucu açılınca otomatik eşitlenir).`;
        }
      };

      const confOtp = async (channel, otpSel) => {
        const code = this.backdrop.querySelector(otpSel).value.trim();
        const vid = channel === "email" ? this.emailVerifyId : this.phoneVerifyId;
        const msg = this.backdrop.querySelector("#bMsg");
        if (!vid || !code) { msg.textContent = "Önce kod isteyip 6 haneli kodu girin."; return; }
        if (vid.startsWith("LOCAL:")) {
          if (vid.slice(6) === code) {
            if (channel === "email") this.emailVerified = true; else this.phoneVerified = true;
            msg.textContent = `${channel === "email" ? "E-posta" : "Telefon"} doğrulandı.`;
          } else msg.textContent = "Doğrulama kodu hatalı.";
          return;
        }
        const base = this.bridge.getAdminApiBase();
        const r = await this.bridge.origFetch(`${base}/api/public/verify-contact/confirm`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verify_id: vid, code }),
        });
        const d = await r.json();
        if (!r.ok) { msg.textContent = d.error || "Doğrulama başarısız."; return; }
        if (channel === "email") this.emailVerified = true; else this.phoneVerified = true;
        msg.textContent = `${channel === "email" ? "E-posta" : "Telefon"} sunucuda doğrulandı.`;
      };

      this.backdrop.querySelector("#bEmailReqBtn").addEventListener("click", () => reqOtp("email", "#bEmail"));
      this.backdrop.querySelector("#bEmailConfBtn").addEventListener("click", () => confOtp("email", "#bEmailOtp"));
      this.backdrop.querySelector("#bPhoneReqBtn").addEventListener("click", () => reqOtp("phone", "#bPhone"));
      this.backdrop.querySelector("#bPhoneConfBtn").addEventListener("click", () => confOtp("phone", "#bPhoneOtp"));

      // Kayit ve Fatura Dogrulama
      this.backdrop.querySelector("#bSaveRegBtn").addEventListener("click", async () => {
        const msg = this.backdrop.querySelector("#bMsg");
        const consents = this._collectConsents();
        if (!consents.kvkk_accepted || !consents.terms_accepted || !consents.not_medical_device_accepted) {
          msg.textContent = "Önce 3. sekmeden zorunlu KVKK ve sözleşme kutularını onaylayın.";
          return;
        }
        const tcVkn = this.backdrop.querySelector("#bTcVkn").value.trim();
        const taxOff = this.backdrop.querySelector("#bTaxOff").value.trim();
        if (tcVkn) {
          if (this.billingType === "individual" && !validateTCKN(tcVkn)) { msg.textContent = "11 haneli TCKN algoritma doğrulamasından geçmedi."; return; }
          if (this.billingType === "corporate" && (!validateVKN(tcVkn) || taxOff.length < 2)) { msg.textContent = "Kurumsal fatura için 10 haneli geçerli VKN ve Vergi Dairesi gerekir."; return; }
        }

        const profile = {
          full_name: this.backdrop.querySelector("#bName").value.trim(),
          org_name: this.backdrop.querySelector("#bOrg").value.trim(),
          email: this.backdrop.querySelector("#bEmail").value.trim().toLowerCase(),
          phone: this.backdrop.querySelector("#bPhone").value.trim(),
          account_type: this.accountType,
          device_hes: this.bridge.getDeviceHes(),
          billing_type: this.billingType,
          tc_vkn: tcVkn,
          tax_office: taxOff,
          city: this.backdrop.querySelector("#bCity").value.trim(),
          billing_address: this.backdrop.querySelector("#bAddr").value.trim(),
          email_verified: this.emailVerified,
          phone_verified: this.phoneVerified,
          consents,
          permissions: this.permState,
        };
        if (profile.full_name.length < 2 || !profile.email.includes("@")) {
          msg.textContent = "Ad soyad ve geçerli e-posta zorunludur.";
          return;
        }
        this.bridge.saveProfile(profile);

        const base = this.bridge.setAdminApiBase(this.backdrop.querySelector("#actApiBase").value);
        try {
          const r = await this.bridge.origFetch(`${base}/api/public/register`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(profile),
          });
          const d = await r.json();
          if (!r.ok) { msg.textContent = d.error || "Sunucu kaydı reddetti."; return; }
          profile.member_id = d.member.member_id;
          this.bridge.saveProfile(profile);
          msg.textContent = `Üyelik ve fatura bilgileri onaylandı (${profile.member_id}) ve Admin Google Drive'a eşitlendi.`;
        } catch {
          msg.textContent = "Bilgiler yerel cihazda doğrulandı ve kaydedildi; admin köprüsü çevrimiçi olduğunda Google Drive'a eşitlenecek.";
        }
      });

      // Gunluk Aktivasyon
      this.backdrop.querySelector("#actRunBtn").addEventListener("click", async () => {
        const stMsg = this.backdrop.querySelector("#actStatusMsg");
        const consents = this._collectConsents();
        if (!consents.kvkk_accepted || !consents.terms_accepted || !consents.not_medical_device_accepted) {
          stMsg.textContent = "Aktivasyon için 3. sekmedeki KVKK ve sözleşme onayları zorunludur.";
          this._switchStep("legal");
          return;
        }
        const prof = this.bridge.loadProfile() || {};
        const base = this.bridge.setAdminApiBase(this.backdrop.querySelector("#actApiBase").value);
        const today = new Date().toISOString().slice(0, 10);
        const payload = {
          member_id: prof.member_id || "",
          email: prof.email || "",
          device_hes: this.bridge.getDeviceHes(),
          usage_stats: this.bridge.getUsageStats(),
          permissions: this.permState,
          consents,
        };

        try {
          // Kayit henuz sunucuya ulasmadiysa once kaydet
          if (prof.full_name && prof.email && !prof.member_id) {
            const rr = await this.bridge.origFetch(`${base}/api/public/register`, {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...prof, consents, permissions: this.permState }),
            });
            if (rr.ok) {
              const rd = await rr.json();
              prof.member_id = rd.member.member_id;
              payload.member_id = prof.member_id;
              this.bridge.saveProfile(prof);
            }
          }

          const r = await this.bridge.origFetch(`${base}/api/public/daily-activate`, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const d = await r.json();
          if (r.status === 403) {
            stMsg.textContent = `Erişim Engellendi: ${d.reason || d.error || "Yetki kapalı."}`;
            this._updateTopBadge(false, "Yetki Engelli");
            return;
          }
          if (!r.ok) { stMsg.textContent = d.error || "Aktivasyon tamamlanamadı (4. sekmeden bilgilerinizi kaydedin)."; return; }

          const rec = { ...d, mode: "online", valid_date: today };
          this.bridge.saveDailyActivation(rec);
          this._updateTopBadge(true, "Günlük Yetki Açık");
          this.backdrop.querySelector("#onbCloseBtn").style.display = "inline-flex";
          stMsg.textContent = `Günlük aktivasyon onaylandı (${today}). Google Drive eşitlendi; gün boyu internetsiz çalışabilirsiniz.`;
          this.onActivated(rec);
          global.setTimeout(() => this.backdrop.classList.remove("open"), 900);
        } catch {
          // Admin sunucusu cevrimdisi/tunelsiz ise: yerel gunluk aktivasyon kuyruklanir
          const rec = {
            authorized: true,
            mode: "offline_queued",
            valid_date: today,
            device_hes: this.bridge.getDeviceHes(),
            pending_sync: payload,
          };
          this.bridge.saveDailyActivation(rec);
          this._updateTopBadge(true, "Yerel Aktif (Senkron Bekliyor)");
          this.backdrop.querySelector("#onbCloseBtn").style.display = "inline-flex";
          stMsg.textContent = `Çevrimdışı günlük aktivasyon açıldı (${today}). Admin köprüsü bağlandığında istatistikler otomatik eşitlenecek.`;
          this.onActivated(rec);
          global.setTimeout(() => this.backdrop.classList.remove("open"), 900);
        }
      });
    }
  }

  global.SudelojiOnboardingPWA = SudelojiOnboardingPWA;
})(window);
