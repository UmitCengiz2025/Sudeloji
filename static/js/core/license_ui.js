(function (global) {
  "use strict";

  function injectStyles() {
    if (document.getElementById("sudeloji-lic-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-lic-style";
    st.textContent = `
      .lic-badge-btn {
        border: 1px solid var(--border); background: var(--panel); color: var(--ink);
        border-radius: 9px; padding: 5px 10px; font-size: 12px; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
      }
      .lic-backdrop {
        position: fixed; inset: 0; z-index: 70; background: rgba(15, 23, 42, 0.56);
        backdrop-filter: blur(8px); display: none; align-items: center; justify-content: center; padding: 16px;
      }
      .lic-backdrop.open { display: flex; }
      .lic-modal {
        width: min(600px, 100%); max-height: 90dvh; overflow-y: auto;
        background: var(--surface); border: 1px solid var(--border); border-radius: 16px;
        padding: 20px; box-shadow: 0 20px 48px rgba(0, 0, 0, 0.32); display: grid; gap: 14px;
      }
      .lic-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; background: var(--panel); padding: 4px; border-radius: 10px; border: 1px solid var(--border); }
      .lic-tab { border: none; background: transparent; color: var(--muted); padding: 8px; border-radius: 7px; font-size: 12px; cursor: pointer; }
      .lic-tab.active { background: var(--surface); color: var(--ink); }
      .lic-pane { display: none; gap: 12px; }
      .lic-pane.active { display: grid; }
      .lic-qr-row { display: grid; grid-template-columns: 156px 1fr; gap: 14px; align-items: center; }
      @media (max-width: 520px) { .lic-qr-row { grid-template-columns: 1fr; } }
      .lic-qr-box { width: 156px; height: 156px; background: #ffffff; border-radius: 12px; padding: 8px; border: 1px solid var(--border); }
      .lic-qr-box svg { width: 100%; height: 100%; display: block; }
      .lic-code {
        font-family: ui-monospace, Consolas, monospace; font-size: 12px; padding: 9px 10px;
        border-radius: 9px; border: 1px solid var(--border); background: var(--panel);
        color: var(--ink); word-break: break-all; width: 100%;
      }
      .lic-warn-box {
        padding: 10px 12px; border-radius: 10px; border: 1px solid var(--warn);
        background: rgba(214, 148, 62, 0.12); font-size: 12px; line-height: 1.5;
      }
    `;
    document.head.appendChild(st);
  }

  class SudelojiLicenseUI {
    constructor(opts = {}) {
      this.onStatusChange = opts.onStatusChange || (() => {});
      this.status = null;
      this.pendingStudentVid = null;
      this.backdrop = null;
      this.badgeBtn = null;
    }

    async mount(triggerHostEl) {
      injectStyles();
      if (triggerHostEl) {
        this.badgeBtn = document.createElement("button");
        this.badgeBtn.type = "button";
        this.badgeBtn.className = "lic-badge-btn";
        this.badgeBtn.innerHTML = '<span id="licLed" class="led"></span><span id="licBtnTxt">Lisans</span>';
        this.badgeBtn.addEventListener("click", () => this.open());
        triggerHostEl.appendChild(this.badgeBtn);
      }

      this.backdrop = document.createElement("div");
      this.backdrop.className = "lic-backdrop";
      this.backdrop.innerHTML = this._template();
      document.body.appendChild(this.backdrop);
      this.backdrop.addEventListener("click", (e) => { if (e.target === this.backdrop) this.close(); });
      this._bindEvents();
      await this.refreshStatus();
    }

    open() { this.refreshStatus(); this.backdrop.classList.add("open"); }
    close() { this.backdrop.classList.remove("open"); }

    _template() {
      return `
      <div class="lic-modal">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="font-weight:500; font-size:16px;">Sudeloji HES Cihaz Lisansı</strong>
          <span id="licTopBadge" style="font-size:12px; color:var(--muted);">—</span>
        </div>
        <div class="lic-tabs">
          <button type="button" class="lic-tab active" data-ltab="status">HES &amp; Lisans</button>
          <button type="button" class="lic-tab" data-ltab="student">Öğrenci Doğrulama</button>
          <button type="button" class="lic-tab" data-ltab="transfer">QR Cihaz Aktarımı</button>
        </div>

        <div class="lic-pane active" data-lpane="status">
          <div class="lic-qr-row">
            <div id="licHesQr" class="lic-qr-box"></div>
            <div style="display:grid; gap:8px;">
              <div style="font-size:12px; color:var(--muted);">Bu Cihazın HES Kimliği</div>
              <div id="licHesText" class="lic-code" style="font-size:15px; letter-spacing:1px;">HES-SUD-....</div>
              <div id="licSummaryText" style="font-size:12px; color:var(--muted); line-height:1.5;">—</div>
            </div>
          </div>
          <div class="field" style="margin:0;">
            <label for="licTokenInput">İmzalı Lisans Anahtarı (SUDLIC1-...)</label>
            <textarea id="licTokenInput" class="lic-code" rows="3" placeholder="Onaylanan SUDLIC1-... lisans kodunu yapıştırın"></textarea>
          </div>
          <div class="btn-row">
            <button id="licActivateBtn" class="btn primary" type="button">Lisansı Bu Cihaza Bağla</button>
          </div>
          <div id="licActMsg" class="ai-note">İlk 30 gün tam deneme açıktır; verileriniz yalnızca bu cihazda korunur.</div>
        </div>

        <div class="lic-pane" data-lpane="student">
          <div class="field" style="margin:0;">
            <label for="stuEmail">Üniversite E-postası (.edu.tr)</label>
            <input id="stuEmail" class="text-input" type="email" placeholder="ad.soyad@universite.edu.tr" />
          </div>
          <div class="field" style="margin:0;">
            <label for="stuEndDate">Eğitim / Mezuniyet Bitiş Tarihi</label>
            <input id="stuEndDate" class="text-input" type="date" value="2027-06-30" />
          </div>
          <div class="field" style="margin:0;">
            <label for="stuNo">Öğrenci No (KVKK: yalnız özet saklanır, opsiyonel)</label>
            <input id="stuNo" class="text-input" placeholder="Opsiyonel" />
          </div>
          <div class="btn-row">
            <button id="stuReqBtn" class="btn primary" type="button">Doğrulama Kodu Oluştur</button>
          </div>
          <div class="field" style="margin:0;">
            <label for="stuOtp">6 Haneli Doğrulama Kodu</label>
            <input id="stuOtp" class="text-input" placeholder="6 haneli kod" />
          </div>
          <div class="btn-row">
            <button id="stuVerifyBtn" class="btn ok" type="button" disabled>Doğrula ve Öğrenci Lisansını Aç</button>
          </div>
          <div id="stuMsg" class="ai-note">Eğitim bitiş tarihine kadar öğrenci lisansı bu cihaza bağlanır.</div>
        </div>

        <div class="lic-pane" data-lpane="transfer">
          <div class="lic-warn-box">
            Aktarım QR kodu üretildiği anda <strong>bu cihazdaki lisans iptal edilir</strong>; ancak özel dosyalarınız asla silinmez.
          </div>
          <div class="field" style="margin:0;">
            <label for="xferTargetHes">Yeni Cihazın HES Kodu</label>
            <input id="xferTargetHes" class="text-input" placeholder="HES-SUD-XXXX-XXXX" />
          </div>
          <label style="display:flex; align-items:center; gap:8px; font-size:12px;">
            <input id="xferConfirmChk" type="checkbox" />
            <span>Bu cihazdaki lisansın anında iptal edilmesini onaylıyorum.</span>
          </label>
          <div class="btn-row">
            <button id="xferInitBtn" class="btn danger" type="button">Eski Cihazı İptal Et ve Aktarım QR Üret</button>
          </div>
          <div id="xferOutArea" style="display:none; gap:10px;">
            <div class="lic-qr-row">
              <div id="xferQrBox" class="lic-qr-box"></div>
              <div style="display:grid; gap:8px;">
                <div style="font-size:12px; color:var(--muted);">15 dk Geçerli Tek Kullanımlık Aktarım Kodu</div>
                <textarea id="xferCodeOut" class="lic-code" rows="4" readonly></textarea>
                <button id="xferCopyBtn" class="btn" type="button">Kodu Kopyala</button>
              </div>
            </div>
          </div>
          <hr style="border:none; border-top:1px solid var(--border); width:100%;" />
          <div class="field" style="margin:0;">
            <label for="xferInCode">Yeni Cihazda: Eski Cihazdan Gelen Kod (SUDXFER1-...)</label>
            <textarea id="xferInCode" class="lic-code" rows="3" placeholder="SUDXFER1-..."></textarea>
          </div>
          <div class="btn-row">
            <button id="xferAcceptBtn" class="btn ok" type="button">Aktarımı Bu Cihazda Tamamla</button>
          </div>
          <div id="xferMsg" class="ai-note">Aktarım tamamlandığında yeni cihaz bir üst sürümle aktifleşir.</div>
        </div>
      </div>`;
    }

    _bindEvents() {
      this.backdrop.querySelectorAll("[data-ltab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.dataset.ltab;
          this.backdrop.querySelectorAll("[data-ltab]").forEach((b) => b.classList.toggle("active", b === btn));
          this.backdrop.querySelectorAll("[data-lpane]").forEach((p) => p.classList.toggle("active", p.dataset.lpane === target));
        });
      });

      this.backdrop.querySelector("#licActivateBtn").addEventListener("click", async () => {
        const token = this.backdrop.querySelector("#licTokenInput").value.trim();
        const msgEl = this.backdrop.querySelector("#licActMsg");
        const resp = await fetch("/api/license/activate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "Aktivasyon başarısız."; return; }
        msgEl.textContent = `Lisans aktif: ${data.account_type} (${data.cartridges.join(", ")}).`;
        this.backdrop.querySelector("#licTokenInput").value = "";
        await this.refreshStatus();
      });

      this.backdrop.querySelector("#stuReqBtn").addEventListener("click", async () => {
        const email = this.backdrop.querySelector("#stuEmail").value.trim();
        const edu_end_date = this.backdrop.querySelector("#stuEndDate").value;
        const student_no = this.backdrop.querySelector("#stuNo").value.trim();
        const msgEl = this.backdrop.querySelector("#stuMsg");
        const resp = await fetch("/api/license/student/request-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, edu_end_date, student_no }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "Başlatılamadı."; return; }
        this.pendingStudentVid = data.verification_id;
        this.backdrop.querySelector("#stuVerifyBtn").disabled = false;
        msgEl.textContent = data.demo_otp ? `Kayıt açıldı (${data.email_domain}). Test kodu: ${data.demo_otp}` : `Doğrulama kodu ${data.email_domain} adresine iletildi. Gelen 6 haneli kodu girin.`;
      });

      this.backdrop.querySelector("#stuVerifyBtn").addEventListener("click", async () => {
        const otp_code = this.backdrop.querySelector("#stuOtp").value.trim();
        const msgEl = this.backdrop.querySelector("#stuMsg");
        if (!this.pendingStudentVid) return;
        const resp = await fetch("/api/license/student/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verification_id: this.pendingStudentVid, otp_code }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "Doğrulanamadı."; return; }
        msgEl.textContent = `Öğrenci lisansı açıldı (${data.status.days_left} gün).`;
        await this.refreshStatus();
      });

      this.backdrop.querySelector("#xferInitBtn").addEventListener("click", async () => {
        const target_hes = this.backdrop.querySelector("#xferTargetHes").value.trim().toUpperCase();
        const confirm_revoke_old = this.backdrop.querySelector("#xferConfirmChk").checked;
        const msgEl = this.backdrop.querySelector("#xferMsg");
        const resp = await fetch("/api/license/transfer/initiate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ target_hes, confirm_revoke_old }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "Aktarım başlatılamadı."; return; }
        this.backdrop.querySelector("#xferOutArea").style.display = "grid";
        this.backdrop.querySelector("#xferCodeOut").value = data.transfer_code;
        if (global.SudelojiQR) global.SudelojiQR.mount(this.backdrop.querySelector("#xferQrBox"), data.transfer_code);
        msgEl.textContent = `Eski cihaz iptal edildi. Yeni cihaz (${data.to_hes}) 15 dk içinde QR/kodu girerek aktifleşebilir.`;
        await this.refreshStatus();
      });

      this.backdrop.querySelector("#xferCopyBtn").addEventListener("click", async () => {
        const txt = this.backdrop.querySelector("#xferCodeOut").value;
        if (txt) await navigator.clipboard.writeText(txt);
      });

      this.backdrop.querySelector("#xferAcceptBtn").addEventListener("click", async () => {
        const transfer_code = this.backdrop.querySelector("#xferInCode").value.trim();
        const msgEl = this.backdrop.querySelector("#xferMsg");
        const resp = await fetch("/api/license/transfer/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transfer_code }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "Aktarım kabul edilemedi."; return; }
        this.backdrop.querySelector("#xferInCode").value = "";
        msgEl.textContent = `Lisans aktarıldı (${data.lic_id} · Sürüm ${data.generation}).`;
        await this.refreshStatus();
      });
    }

    async refreshStatus() {
      const resp = await fetch("/api/license/status");
      if (!resp.ok) return;
      const st = await resp.json();
      this.status = st;

      this.backdrop.querySelector("#licHesText").textContent = st.device_hes;
      if (global.SudelojiQR) global.SudelojiQR.mount(this.backdrop.querySelector("#licHesQr"), st.device_hes);

      const statusMap = {
        trial_full: `Tam Deneme (${st.days_left}g)`,
        active: `Aktif (${st.account_type})`,
        grace1: "Kısıtlama Kademe 1",
        grace2: "Kısıtlama Kademe 2",
        vault: "Salt-Okunur Kasa",
        revoked_transferred: "Aktarıldı (İptal)",
        seat_released: "Koltuk İade Edildi",
        clock_error: "Saat Hatası",
      };
      const label = statusMap[st.status] || st.status;
      this.backdrop.querySelector("#licTopBadge").textContent = label;
      const expTxt = st.days_left !== null ? `Kalan: ${st.days_left} gün` : "Süresiz";
      this.backdrop.querySelector("#licSummaryText").textContent =
        `Durum: ${label} · Açık Kartuşlar: ${(st.cartridges || []).join(", ") || "Salt-Okunur"} · ${expTxt}`;

      if (this.badgeBtn) {
        const led = this.badgeBtn.querySelector("#licLed");
        const txt = this.badgeBtn.querySelector("#licBtnTxt");
        led.className = "led " + (st.status === "active" || st.status === "trial_full" ? "ok" : st.status === "grace1" ? "warn" : "danger");
        txt.textContent = label;
      }
      this.onStatusChange(st);
    }
  }

  global.SudelojiLicenseUI = SudelojiLicenseUI;
})(window);
