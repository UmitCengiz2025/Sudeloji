(function (global) {
  "use strict";

  const ROLE_DEFS = [
    {
      id: "child",
      label: "Çocuk (Oyun Ekranı)",
      short: "Çocuk",
      desc: "Büyük, renkli ve göz dostu ses-resim eşleştirme ekranı. Klinik menüler gizlenir.",
      tags: "K1 Çocuk Stüdyosu · Tam Ekran",
      defaultView: "control",
      allowedViews: ["control"],
      icon: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.5 2.2 2.2 3.5 2.2s2.5-.7 3.5-2.2"/><circle cx="9" cy="10" r="1"/><circle cx="15" cy="10" r="1"/>',
    },
    {
      id: "parent",
      label: "Aile / Ebeveyn",
      short: "Ebeveyn",
      desc: "Evde oyun, anne-baba sesi kaydı ve tablet eşleştirme. Sade ve anlaşılır panel.",
      tags: "Oda · K1 Oyun · Aile Sesi",
      defaultView: "control",
      allowedViews: ["setup", "control", "media"],
      icon: '<path d="M3 11.5L12 4l9 7.5"/><path d="M5 10.5V20h14v-9.5"/>',
    },
    {
      id: "student",
      label: "Odyoloji Öğrencisi",
      short: "Öğrenci",
      desc: "Ders sunumu, K2 3D cihaz simülasyonları, K5 akademik analiz ve ODY372 arşivi.",
      tags: "Oda · K1 · Aile · K2 Cihaz · K5 Akademik",
      defaultView: "k2",
      allowedViews: ["setup", "control", "media", "k2", "report"],
      icon: '<path d="M2 10l10-5 10 5-10 5-10-5z"/><path d="M6 12v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5"/>',
    },
    {
      id: "expert",
      label: "Uzman Odyolog / Klinik",
      short: "Odyolog",
      desc: "Tüm klinik cihazlar, VRA gözlem, Pasif Akustik Mercek Ar-Ge, BEP ve Yerel Kasa.",
      tags: "K1 · K2 · K3 · K4 Mercek · K5 · K6 Kasa",
      defaultView: "setup",
      allowedViews: ["setup", "control", "media", "k2", "k3", "k4", "report", "k6"],
      icon: '<path d="M4 18V6m0 12h16M7 13l4-4 4 3 4-5"/>',
    },
    {
      id: "admin",
      label: "Yönetici (Admin Konsolu)",
      short: "Admin",
      desc: "Üye ve yetkinlik onayları, HES lisans QR üretimi, yerel kasa ve Drive eşitleme.",
      tags: "Tüm Modüller + Admin Konsolu (/admin)",
      defaultView: "admin",
      allowedViews: ["setup", "control", "media", "k2", "k3", "k4", "report", "k6", "admin"],
      icon: '<path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/><path d="M9.5 12.2l1.8 1.8 3.5-3.8"/>',
    },
  ];

  function mapAccountToRole(accountType) {
    if (accountType === "parent") return "parent";
    if (accountType === "student" || accountType === "faculty_seat") return "student";
    if (accountType === "dev") return "admin";
    return "expert";
  }

  class SudelojiRoleGateUI {
    constructor(opts = {}) {
      this.appMode = opts.appMode || "commercial";
      this.onApplyRole = opts.onApplyRole || (() => {});
      this.onSwitchView = opts.onSwitchView || (() => {});
      this.onUserRecognized = opts.onUserRecognized || (() => {});
      this.backdrop = null;
      this.deviceHes = "";
      this.lastRecognition = null;
      this.activeRole = sessionStorage.getItem("sudeloji_active_role") || "";
    }

    mount() {
      global.sudelojiRoleGate = this;
      this.backdrop = document.createElement("div");
      this.backdrop.className = "rg-backdrop";
      this.backdrop.id = "nxRoleGate";
      this.backdrop.innerHTML = this._template();
      document.body.appendChild(this.backdrop);

      this._bindEvents();
      const trigger = document.getElementById("roleGateTriggerBtn");
      if (trigger) trigger.addEventListener("click", () => this.open("recognize"));

      this.recognizeDevice(false);
      /* SUDELOJI_V50_DEEPLINK_ROLE_GUARD */
      const _sp = new URLSearchParams(global.location.search || "");
      const _dlMod = (_sp.get("mod") || _sp.get("dev") || _sp.get("view") || "").trim().toLowerCase();
      if (_dlMod) {
        const _needExpert = !["k1", "control"].includes(_dlMod) || _sp.get("role") === "expert";
        const _effRole = _needExpert ? "expert" : (this.activeRole || "expert");
        this.applyRole(_effRole, false);
      } else if (this.activeRole) {
        this.applyRole(this.activeRole, false);
      } else {
        this.applyRole("expert", false);
        this.open("recognize");
      }
    }

    open(tabName) {
      this.backdrop.classList.add("open");
      this._switchTab(tabName || "recognize");
      if (!tabName || tabName === "recognize") this.recognizeDevice(false);
    }

    close() {
      this.backdrop.classList.remove("open");
    }

    _switchTab(name) {
      this.backdrop.querySelectorAll("[data-rgtab]").forEach((b) => b.classList.toggle("active", b.dataset.rgtab === name));
      this.backdrop.querySelectorAll("[data-rgpane]").forEach((p) => p.classList.toggle("active", p.dataset.rgpane === name));
    }

    _template() {
      const cardsHtml = ROLE_DEFS.filter((r) => !(this.appMode === "academic" && r.id === "admin")).map((r) => `
        <button type="button" class="rg-role-card" data-pick-role="${r.id}">
          <div class="rg-role-icon"><svg viewBox="0 0 24 24">${r.icon}</svg></div>
          <div class="rg-role-name">${r.label}</div>
          <div class="rg-role-desc">${r.desc}</div>
          <div class="rg-role-tags">${r.tags}</div>
        </button>
      `).join("");

      return `
      <div class="rg-modal" role="dialog" aria-modal="true" aria-label="Sudeloji Karşılama, HES Giriş ve Rol Seçimi">
        <div class="rg-header">
          <div>
            <h2 class="rg-title">Sudeloji'ye Hoş Geldiniz — Cihaz HES Tanıma, Giriş &amp; Üyelik</h2>
            <div class="rg-sub">Önce cihaz HES kodunuzla tanının, giriş yapın veya üye olun; ardından rolünüze uygun ekran otomatik açılsın.</div>
          </div>
          <div class="btn-row" style="align-items:center;">
            <span id="rgHesPill" class="mode-pill">HES: Okunuyor...</span>
            <button type="button" id="rgCloseBtn" class="btn">Kapat</button>
          </div>
        </div>

        <div class="rg-tabs">
          <button type="button" class="rg-tab active" data-rgtab="recognize">1. Beni Tanı (HES)</button>
          <button type="button" class="rg-tab" data-rgtab="login">2. HES / Üye &amp; Admin Girişi</button>
          <button type="button" class="rg-tab" data-rgtab="register">3. Üye Ol (30 Gün)</button>
          <button type="button" class="rg-tab" data-rgtab="roles">4. Rol Seç</button>
        </div>

        <!-- 1. BENI TANI & KARSILAMA (VARSAYILAN ACILIS) -->
        <div class="rg-pane active" data-rgpane="recognize">
          <div class="rg-rec-box">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; align-items:center;">
              <strong style="font-size:15.5px;">Bu Cihazın HES Kimliği ile Otomatik Tanıma</strong>
              <span id="rgRecBadge" class="mode-pill">Denetleniyor...</span>
            </div>
            <div id="rgRecSummary" style="font-size:13.5px; line-height:1.5;">Cihaz HES kimliğiniz yerel veritabanından doğrulanıyor...</div>
            <div class="rg-form-grid">
              <div class="field" style="margin:0;">
                <label for="rgRecEmail">E-posta, Üye ID veya HES Kodu ile Tanı (Opsiyonel)</label>
                <input id="rgRecEmail" class="text-input" placeholder="ornek@universite.edu.tr, UYE-... veya HES-SUD-..." />
              </div>
              <div class="field" style="margin:0; align-self:end;">
                <div class="btn-row">
                  <button type="button" id="rgRecRunBtn" class="btn primary">Beni Tanı</button>
                  <button type="button" id="rgRecEnterBtn" class="btn ok" disabled>Devam Et</button>
                </div>
              </div>
            </div>
          </div>

          <div class="rg-role-grid" style="grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));">
            <button type="button" class="rg-role-card" id="rgGoRegisterCard">
              <div class="rg-role-name">Yeni Kullanıcıyım — Üye Ol</div>
              <div class="rg-role-desc">Bu cihazın HES koduyla 30 günlük tam deneme hesabı oluşturun.</div>
              <div class="rg-role-tags">Üye Kaydı &amp; KVKK Onayı →</div>
            </button>
            <button type="button" class="rg-role-card" id="rgGoLoginCard">
              <div class="rg-role-name">Cihaz HES / Admin Girişi</div>
              <div class="rg-role-desc">Kayıtlı HES kodunuz, e-postanız veya yönetici PIN kodunuzla girin.</div>
              <div class="rg-role-tags">Üye &amp; Admin Konsolu →</div>
            </button>
            <button type="button" class="rg-role-card" id="rgGoRolesCard">
              <div class="rg-role-name">Doğrudan Rol Seçerek Başla</div>
              <div class="rg-role-desc">Çocuk Oyun Ekranı, Ebeveyn, Öğrenci veya Odyolog görünümüne geçin.</div>
              <div class="rg-role-tags">Rol Ekranları →</div>
            </button>
          </div>
        </div>

        <!-- 2. GIRIS & ADMIN -->
        <div class="rg-pane" data-rgpane="login">
          <div class="rg-form-grid">
            <div class="rg-rec-box">
              <strong style="font-size:15.5px;">Üye / Cihaz HES Girişi</strong>
              <div class="field" style="margin:0;">
                <label for="rgLoginIdent">Cihaz HES Kodu, E-posta veya Üye ID</label>
                <input id="rgLoginIdent" class="text-input" placeholder="HES-SUD-... veya ad@universite.edu.tr" />
              </div>
              <button type="button" id="rgMemberLoginBtn" class="btn primary">Giriş Yap ve Rolümü Aç</button>
              <div id="rgMemberLoginMsg" class="ai-note">Cihaz HES kodunuz açılışta otomatik doldurulur; tek tıkla giriş yapabilirsiniz.</div>
            </div>

            <div class="rg-rec-box">
              <strong style="font-size:15.5px;">Yönetici (Admin) Girişi</strong>
              <div class="field" style="margin:0;">
                <label for="rgAdminPin">Yönetici PIN Kodu</label>
                <input id="rgAdminPin" class="text-input" type="password" placeholder="Yönetici PIN kodunu girin" autocomplete="off" />
              </div>
              <div class="btn-row">
                <button type="button" id="rgAdminLoginBtn" class="btn ok" ${this.appMode === "academic" ? "disabled" : ""}>Admin Konsolunu Aç</button>
                ${this.appMode !== "academic" ? '<a class="btn" href="/admin" target="_blank" rel="noopener">Ayrı Sekmede /admin</a>' : ""}
              </div>
              <div id="rgAdminLoginMsg" class="ai-note">${this.appMode === "academic" ? "Akademik Sunum Modunda ticari /admin kapalıdır." : "Doğrulandığında alt menüde ve sol menüde Admin sekmesi açılır."}</div>
            </div>
          </div>
        </div>

        <!-- 3. UYE OL -->
        <div class="rg-pane" data-rgpane="register">
          <div class="rg-form-grid">
            <div class="field" style="margin:0;">
              <label for="rgRegName">Ad Soyad / Kurum Adı *</label>
              <input id="rgRegName" class="text-input" placeholder="Örn: Sude CENĞİZ" />
            </div>
            <div class="field" style="margin:0;">
              <label for="rgRegEmail">E-posta Adresi *</label>
              <input id="rgRegEmail" class="text-input" type="email" placeholder="ad@universite.edu.tr" />
            </div>
            <div class="field" style="margin:0;">
              <label for="rgRegPhone">Telefon</label>
              <input id="rgRegPhone" class="text-input" placeholder="05XX XXX XX XX" />
            </div>
            <div class="field" style="margin:0;">
              <label for="rgRegOrg">Kurum / Üniversite</label>
              <input id="rgRegOrg" class="text-input" placeholder="Başkent Üniversitesi / Klinik Adı" />
            </div>
          </div>

          <div class="field" style="margin:0;">
            <label>Hesap Rolü Seçimi</label>
            <div class="btn-row" id="rgRegTypeRow">
              <button type="button" class="btn" data-reg-type="parent">Aile / Ebeveyn</button>
              <button type="button" class="btn primary" data-reg-type="student">Odyoloji Öğrencisi</button>
              <button type="button" class="btn" data-reg-type="clinical">Uzman Odyolog</button>
              <button type="button" class="btn" data-reg-type="faculty_seat">Fakülte / Akademisyen</button>
            </div>
          </div>

          <div style="display:grid; gap:6px;">
            <label class="rg-check-row"><input id="rgChkKvkk" type="checkbox" checked /><span>KVKK aydınlatmasını okudum; hasta verilerinin yalnızca bu cihazda yerel kaldığını onaylıyorum.</span></label>
            <label class="rg-check-row"><input id="rgChkTerms" type="checkbox" checked /><span>Kullanım sözleşmesini kabul ediyorum.</span></label>
            <label class="rg-check-row"><input id="rgChkNotMed" type="checkbox" checked /><span>Bu yazılımın rehabilitasyon destek ve eğitim simülasyonu olduğunu, tıbbi tanı cihazı olmadığını biliyorum.</span></label>
          </div>

          <div class="btn-row" style="justify-content:space-between; align-items:center;">
            <span id="rgRegMsg" style="font-size:13px; color:var(--muted);">Kayıt olduğunuzda 30 günlük tam deneme bu cihazın HES koduna tanımlanır.</span>
            <button type="button" id="rgRegSubmitBtn" class="btn ok">Kaydı Tamamla ve Başla</button>
          </div>
        </div>

        <!-- 4. ROL SEC -->
        <div class="rg-pane" data-rgpane="roles">
          <div class="rg-role-grid">${cardsHtml}</div>
          <div class="ai-note">İpucu: Çocuk modunda klinik kontroller ve alt menü gizlenir; yalnızca çocuk oyun ekranı kalır.</div>
        </div>
      </div>`;
    }

    _bindEvents() {
      this.backdrop.addEventListener("click", (e) => {
        if (e.target === this.backdrop) this.close();
      });
      this.backdrop.querySelector("#rgCloseBtn").addEventListener("click", () => this.close());

      this.backdrop.querySelectorAll("[data-rgtab]").forEach((btn) => {
        btn.addEventListener("click", () => this._switchTab(btn.dataset.rgtab));
      });

      this.backdrop.querySelector("#rgGoRegisterCard")?.addEventListener("click", () => this._switchTab("register"));
      this.backdrop.querySelector("#rgGoLoginCard")?.addEventListener("click", () => this._switchTab("login"));
      this.backdrop.querySelector("#rgGoRolesCard")?.addEventListener("click", () => this._switchTab("roles"));

      this.backdrop.querySelectorAll("[data-pick-role]").forEach((card) => {
        card.addEventListener("click", () => {
          const role = card.dataset.pickRole;
          if (role === "admin") {
            if (sessionStorage.getItem("sudeloji_admin_pin")) {
              this.applyRole("admin", true);
              this.close();
            } else {
              this._switchTab("login");
              const pinIn = this.backdrop.querySelector("#rgAdminPin");
              if (pinIn) pinIn.focus();
            }
            return;
          }
          this.applyRole(role, true);
          this.close();
        });
      });

      this.backdrop.querySelector("#rgRecRunBtn").addEventListener("click", () => this.recognizeDevice(true));
      this.backdrop.querySelector("#rgRecEnterBtn").addEventListener("click", async () => {
        if (!this.lastRecognition) return;
        const m = this.lastRecognition.member;
        const role = m ? mapAccountToRole(m.account_type) : "expert";
        if (m) {
          this.onUserRecognized(m);
          try {
            await fetch("/api/public/daily-activate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ device_hes: this.deviceHes, member_id: m.member_id, usage_stats: { app_open: 1 } }),
            });
          } catch {}
          this.applyRole(role, true);
          this.close();
        } else {
          this._switchTab("roles");
        }
      });

      this.backdrop.querySelector("#rgMemberLoginBtn").addEventListener("click", async () => {
        const ident = (this.backdrop.querySelector("#rgLoginIdent").value || "").trim();
        const msg = this.backdrop.querySelector("#rgMemberLoginMsg");
        if (!ident) { msg.textContent = "Lütfen Cihaz HES kodu, e-posta veya Üye ID girin."; return; }
        const body = ident.includes("@")
          ? { email: ident }
          : ident.toUpperCase().startsWith("HES-")
            ? { device_hes: ident.toUpperCase() }
            : { member_id: ident.toUpperCase() };
        const resp = await fetch("/api/public/recognize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await resp.json();
        if (!resp.ok || !data.recognized) {
          msg.textContent = "Bu HES/e-posta ile kayıtlı üye bulunamadı. '3. Üye Ol' sekmesinden hemen kayıt olabilirsiniz.";
          return;
        }
        this.lastRecognition = data;
        this.onUserRecognized(data.member);
        this.applyRole(mapAccountToRole(data.member.account_type), true);
        this.close();
      });

      this.backdrop.querySelector("#rgAdminLoginBtn").addEventListener("click", async () => {
        const pin = (this.backdrop.querySelector("#rgAdminPin").value || "").trim();
        const msg = this.backdrop.querySelector("#rgAdminLoginMsg");
        const resp = await fetch("/api/admin/overview", { headers: { "X-Sudeloji-Admin-Pin": pin } });
        if (!resp.ok) {
          msg.textContent = resp.status === 429 ? "Çok fazla hatalı PIN denemesi. 15 dakika sonra tekrar deneyin." : "Yönetici PIN kodu hatalı veya akademik modda kapalı.";
          return;
        }
        sessionStorage.setItem("sudeloji_admin_pin", pin);
        msg.textContent = "Admin doğrulandı! Konsol açılıyor...";
        this.applyRole("admin", true);
        this.close();
      });

      let regType = "student";
      this.backdrop.querySelectorAll("#rgRegTypeRow [data-reg-type]").forEach((btn) => {
        btn.addEventListener("click", () => {
          regType = btn.dataset.regType;
          this.backdrop.querySelectorAll("#rgRegTypeRow [data-reg-type]").forEach((b) => {
            b.classList.toggle("primary", b === btn);
          });
        });
      });

      this.backdrop.querySelector("#rgRegSubmitBtn").addEventListener("click", async () => {
        const msg = this.backdrop.querySelector("#rgRegMsg");
        const full_name = this.backdrop.querySelector("#rgRegName").value.trim();
        const email = this.backdrop.querySelector("#rgRegEmail").value.trim();
        const phone = this.backdrop.querySelector("#rgRegPhone").value.trim();
        const org_name = this.backdrop.querySelector("#rgRegOrg").value.trim();
        const consents = {
          kvkk_accepted: this.backdrop.querySelector("#rgChkKvkk").checked,
          terms_accepted: this.backdrop.querySelector("#rgChkTerms").checked,
          not_medical_device_accepted: this.backdrop.querySelector("#rgChkNotMed").checked,
        };
        if (!this.deviceHes) await this.recognizeDevice(false);
        const resp = await fetch("/api/public/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name, email, phone, org_name,
            account_type: regType,
            device_hes: this.deviceHes,
            consents,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          msg.textContent = data.error || "Kayıt tamamlanamadı.";
          return;
        }
        this.onUserRecognized(data.member);
        msg.textContent = `Hoş geldiniz ${data.member.full_name}! Kaydınız açıldı.`;
        this.applyRole(mapAccountToRole(data.member.account_type), true);
        this.close();
      });
    }

    async recognizeDevice(withInput) {
      const pill = this.backdrop.querySelector("#rgHesPill");
      const badge = this.backdrop.querySelector("#rgRecBadge");
      const sum = this.backdrop.querySelector("#rgRecSummary");
      const enterBtn = this.backdrop.querySelector("#rgRecEnterBtn");
      const loginIn = this.backdrop.querySelector("#rgLoginIdent");
      const raw = withInput ? (this.backdrop.querySelector("#rgRecEmail").value || "").trim() : "";

      const payload = {};
      if (raw) {
        if (raw.includes("@")) payload.email = raw;
        else if (raw.toUpperCase().startsWith("HES-")) payload.device_hes = raw.toUpperCase();
        else payload.member_id = raw.toUpperCase();
      }

      try {
        const resp = await fetch("/api/public/recognize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) return;
        const d = await resp.json();
        this.deviceHes = d.device_hes || "";
        this.lastRecognition = d;
        if (pill) pill.textContent = `HES: ${this.deviceHes}`;
        if (loginIn && !loginIn.value && this.deviceHes) loginIn.value = this.deviceHes;

        if (d.recognized && d.member) {
          badge.textContent = `Tanındı · ${d.member.status}`;
          sum.innerHTML = `Hoş geldiniz <strong>${d.member.full_name}</strong> (${d.member.member_id})<br/>Hesap: <strong>${d.member.account_type}</strong> · Cihaz: <code>${this.deviceHes}</code> · Modüller: ${(d.member.modules || []).join(", ") || "Standart"}`;
          enterBtn.disabled = false;
          enterBtn.textContent = `${d.member.full_name} olarak Gir`;
        } else {
          badge.textContent = d.license_status === "trial_full" ? `30g Deneme (${d.days_left}g)` : d.license_status;
          sum.innerHTML = `Cihaz HES kodunuz <code>${this.deviceHes}</code> doğrulandı; ancak bu cihazda henüz kayıtlı üye yok. Aşağıdan <strong>Üye Ol</strong>, <strong>Giriş Yap</strong> veya <strong>Rol Seç</strong> ile devam edebilirsiniz.`;
          enterBtn.disabled = false;
          enterBtn.textContent = "Rol Seçerek Devam Et";
        }
      } catch {
        if (sum) sum.textContent = "Yerel sunucu ile cihaz tanıma bağlantısı kurulamadı.";
      }
    }

    applyRole(roleId, switchDefaultView) {
      const def = ROLE_DEFS.find((r) => r.id === roleId) || ROLE_DEFS[3];
      this.activeRole = def.id;
      sessionStorage.setItem("sudeloji_active_role", def.id);
      document.body.setAttribute("data-active-role", def.id);

      const badge = document.getElementById("activeRoleBadgeText");
      if (badge) badge.textContent = `Rol: ${def.short}`;

      this.backdrop.querySelectorAll("[data-pick-role]").forEach((c) => {
        c.classList.toggle("active", c.dataset.pickRole === def.id);
      });

      document.querySelectorAll(".bottom-nav .nav-btn").forEach((btn) => {
        const v = btn.dataset.view;
        const allowed = def.allowedViews.includes(v);
        btn.classList.toggle("role-hidden", !allowed);
      });

      const childPane = document.getElementById("k1ChildPanel");
      const dspPane = document.getElementById("k1DspPanel");
      if (childPane && dspPane && (def.id === "child" || def.id === "parent")) {
        childPane.classList.add("active");
        dspPane.classList.remove("active");
        document.querySelectorAll("#k1ModeBar [data-k1-sub]").forEach((b) => {
          b.classList.toggle("active", b.dataset.k1Sub === "child");
        });
      }

      this.onApplyRole(def.id);
      if (switchDefaultView) {
        const rolePresetMap = {
          child: "pediatri",
          parent: "pediatri",
          student: "ogrenci",
          expert: "klinisyen",
          admin: "klasik",
        };
        const mappedPreset = rolePresetMap[def.id];
        if (mappedPreset && global.SudEdgeShell && typeof global.SudEdgeShell.applyUiRoleMode === "function") {
          global.SudEdgeShell.applyUiRoleMode(mappedPreset, { applyPreset: true });
        }
        const targetView = (def.id === "admin" && this.appMode === "academic") ? "setup" : def.defaultView;
        this.onSwitchView(targetView);
      }
    }
  }

  global.SudelojiRoleGateUI = SudelojiRoleGateUI;
})(window);
