(function (global) {
  "use strict";

  function injectStyles() {
    if (document.getElementById("sudeloji-fb-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-fb-style";
    st.textContent = `
      .fb-backdrop {
        position: fixed; inset: 0; z-index: 72; background: rgba(15, 23, 42, 0.56);
        backdrop-filter: blur(8px); display: none; align-items: center; justify-content: center; padding: 16px;
      }
      .fb-backdrop.open { display: flex; }
      .fb-modal {
        width: min(620px, 100%); max-height: 90dvh; overflow-y: auto;
        background: var(--surface); border: 1px solid var(--border); border-radius: 16px;
        padding: 20px; box-shadow: 0 20px 48px rgba(0,0,0,0.32); display: grid; gap: 14px;
      }
      .fb-stars { display: flex; gap: 6px; }
      .fb-star {
        border: 1px solid var(--border); background: var(--panel); color: var(--muted);
        border-radius: 8px; padding: 6px 11px; font-size: 16px; cursor: pointer;
      }
      .fb-star.on { border-color: var(--warn); color: var(--warn); }
      .fb-pre {
        max-height: 160px; overflow: auto; font-family: ui-monospace, Consolas, monospace;
        font-size: 11px; padding: 10px; border-radius: 9px; background: var(--panel);
        border: 1px solid var(--border); margin: 0;
      }
    `;
    document.head.appendChild(st);
  }

  class SudelojiFeedbackAndToolsUI {
    constructor(opts = {}) {
      this.getRole = opts.getRole || (() => "student");
      this.rating = 5;
      this.category = "feature_request";
      this.backdrop = null;
    }

    mount(triggerHostEl) {
      injectStyles();
      if (triggerHostEl) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lic-badge-btn";
        btn.textContent = "Yedek & Yorum";
        btn.addEventListener("click", () => this.open());
        triggerHostEl.appendChild(btn);
      }

      this.backdrop = document.createElement("div");
      this.backdrop.className = "fb-backdrop";
      this.backdrop.innerHTML = this._template();
      document.body.appendChild(this.backdrop);
      this.backdrop.addEventListener("click", (e) => { if (e.target === this.backdrop) this.close(); });
      this._bindEvents();
    }

    open() {
      this.backdrop.classList.add("open");
      this._refreshUsageAndBackups();
    }

    close() { this.backdrop.classList.remove("open"); }

    _template() {
      return `
      <div class="fb-modal">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="font-weight:500; font-size:16px;">Yedekleme, LAN Aktarım ve Geri Bildirim</strong>
          <span style="font-size:12px; color:var(--muted);">Tamamen Yerel · KVKK</span>
        </div>
        <div class="lic-tabs">
          <button type="button" class="lic-tab active" data-ftab="feedback">Yorum &amp; Talep</button>
          <button type="button" class="lic-tab" data-ftab="usage">Kullanım İstatistiği</button>
          <button type="button" class="lic-tab" data-ftab="backup">Yedek &amp; LAN QR</button>
        </div>

        <!-- 1. YORUM / TALEP / DEGERLENDIRME -->
        <div class="lic-pane active" data-fpane="feedback">
          <div class="field" style="margin:0;">
            <label>Değerlendirme Puanı (1–5)</label>
            <div class="fb-stars" id="fbStars">
              <button type="button" class="fb-star on" data-v="1">★</button>
              <button type="button" class="fb-star on" data-v="2">★</button>
              <button type="button" class="fb-star on" data-v="3">★</button>
              <button type="button" class="fb-star on" data-v="4">★</button>
              <button type="button" class="fb-star on" data-v="5">★</button>
            </div>
          </div>
          <div class="field" style="margin:0;">
            <label>Kategori</label>
            <div class="lic-tabs" id="fbCatSeg" style="grid-template-columns:repeat(3,1fr);">
              <button type="button" class="lic-tab active" data-c="feature_request">Özellik Talebi</button>
              <button type="button" class="lic-tab" data-c="new_test_device">Yeni Test</button>
              <button type="button" class="lic-tab" data-c="bug_report">Hata Bildir</button>
            </div>
          </div>
          <div class="field" style="margin:0;">
            <label for="fbTitle">Başlık</label>
            <input id="fbTitle" class="text-input" placeholder="Kısa başlık (vaka kodu yazmayın)" />
          </div>
          <div class="field" style="margin:0;">
            <label for="fbBody">Yorum / Talep Detayı</label>
            <textarea id="fbBody" class="lic-code" rows="3" style="font-family:inherit;" placeholder="Önerinizi veya yaşadığınız sorunu yazın..."></textarea>
          </div>
          <div class="btn-row">
            <button id="fbSendBtn" class="btn primary" type="button">Kaydet</button>
            <a id="fbWaLink" class="btn" href="#" target="_blank" rel="noopener" style="display:none; text-decoration:none;">WhatsApp ile İlet</a>
            <a id="fbMailLink" class="btn" href="#" style="display:none; text-decoration:none;">E-posta ile İlet</a>
          </div>
          <div id="fbMsg" class="ai-note">Geri bildirimleriniz geliştirme önceliklerini belirler; vaka kodu içermez.</div>
        </div>

        <!-- 2. ACIK RIZALI KULLANIM ISTATISTIGI -->
        <div class="lic-pane" data-fpane="usage">
          <div id="fbUsageSummary" class="ai-note">Yükleniyor...</div>
          <label style="display:flex; align-items:center; gap:8px; font-size:12px;">
            <input id="fbOptInChk" type="checkbox" />
            <span>Anonim özellik kullanım sayaçlarının (sıfır hasta verisi) paylaşımına açık rıza veriyorum.</span>
          </label>
          <pre id="fbUsagePreview" class="fb-pre"></pre>
          <div class="btn-row">
            <button id="fbClearUsageBtn" class="btn danger" type="button">Yerel Sayaçları Sıfırla</button>
          </div>
        </div>

        <!-- 3. SIFRELI .sudbak YEDEK & LAN QR AKTARIM -->
        <div class="lic-pane" data-fpane="backup">
          <div class="field" style="margin:0;">
            <label for="bakPass">Yedekleme Parolası (En az 6 karakter)</label>
            <input id="bakPass" class="text-input" type="password" placeholder="Parolalı .sudbak yedeği için parola" />
          </div>
          <div class="btn-row">
            <button id="bakCreateBtn" class="btn primary" type="button">Parolalı .sudbak İndir</button>
            <button id="lanOfferBtn" class="btn ok" type="button">LAN QR + 6 Haneli PIN Üret</button>
          </div>
          <div id="lanOfferBox" style="display:none; gap:10px;">
            <div class="lic-qr-row">
              <div id="lanQrStage" class="lic-qr-box"></div>
              <div style="display:grid; gap:6px;">
                <div style="font-size:12px; color:var(--muted);">Tek Kullanımlık 6 Haneli PIN</div>
                <div id="lanPinText" style="font-size:26px; letter-spacing:5px; font-variant-numeric:tabular-nums;">------</div>
                <textarea id="lanQrRaw" class="lic-code" rows="2" readonly></textarea>
              </div>
            </div>
          </div>
          <div id="bakMsg" class="ai-note">Salt-Okunur Kasa modunda dahi kendi verilerinizi her zaman .sudbak olarak indirebilirsiniz.</div>
        </div>
      </div>`;
    }

    _bindEvents() {
      this.backdrop.querySelectorAll("[data-ftab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const t = btn.dataset.ftab;
          this.backdrop.querySelectorAll("[data-ftab]").forEach((b) => b.classList.toggle("active", b === btn));
          this.backdrop.querySelectorAll("[data-fpane]").forEach((p) => p.classList.toggle("active", p.dataset.fpane === t));
        });
      });

      this.backdrop.querySelectorAll("#fbStars .fb-star").forEach((s) => {
        s.addEventListener("click", () => {
          this.rating = Number(s.dataset.v);
          this.backdrop.querySelectorAll("#fbStars .fb-star").forEach((x) => {
            x.classList.toggle("on", Number(x.dataset.v) <= this.rating);
          });
        });
      });

      this.backdrop.querySelectorAll("#fbCatSeg button").forEach((b) => {
        b.addEventListener("click", () => {
          this.category = b.dataset.c;
          this.backdrop.querySelectorAll("#fbCatSeg button").forEach((x) => x.classList.toggle("active", x === b));
        });
      });

      this.backdrop.querySelector("#fbSendBtn").addEventListener("click", async () => {
        const title = this.backdrop.querySelector("#fbTitle").value.trim();
        const message = this.backdrop.querySelector("#fbBody").value.trim();
        const msgEl = this.backdrop.querySelector("#fbMsg");
        const resp = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: this.category,
            rating: this.rating,
            title,
            message,
            role_context: this.getRole(),
          }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "Kaydedilemedi."; return; }
        msgEl.textContent = "Geri bildiriminiz kaydedildi. İsterseniz tek tıkla WhatsApp veya E-posta ile de iletebilirsiniz.";
        const wa = this.backdrop.querySelector("#fbWaLink");
        const ml = this.backdrop.querySelector("#fbMailLink");
        wa.href = data.manual_share.whatsapp_url; wa.style.display = "inline-flex";
        ml.href = data.manual_share.mailto_url; ml.style.display = "inline-flex";
        this.backdrop.querySelector("#fbTitle").value = "";
        this.backdrop.querySelector("#fbBody").value = "";
      });

      this.backdrop.querySelector("#fbOptInChk").addEventListener("change", async (e) => {
        await fetch("/api/feedback/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ telemetry_opt_in: e.target.checked }),
        });
        await this._refreshUsageAndBackups();
      });

      this.backdrop.querySelector("#fbClearUsageBtn").addEventListener("click", async () => {
        await fetch("/api/telemetry/usage", { method: "DELETE" });
        await this._refreshUsageAndBackups();
      });

      this.backdrop.querySelector("#bakCreateBtn").addEventListener("click", async () => {
        const password = this.backdrop.querySelector("#bakPass").value;
        const msgEl = this.backdrop.querySelector("#bakMsg");
        const resp = await fetch("/api/transfer/backup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password, include_media: true }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "Yedek oluşturulamadı."; return; }
        msgEl.textContent = `Şifreli yedek hazır (${data.filename} · ${data.size_kb} KB). İndiriliyor...`;
        global.location.href = data.download_url;
      });

      this.backdrop.querySelector("#lanOfferBtn").addEventListener("click", async () => {
        const msgEl = this.backdrop.querySelector("#bakMsg");
        const resp = await fetch("/api/transfer/lan/offer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ include_media: true, ttl_minutes: 10 }),
        });
        const data = await resp.json();
        if (!resp.ok) { msgEl.textContent = data.error || "LAN aktarımı açılamadı."; return; }
        this.backdrop.querySelector("#lanOfferBox").style.display = "grid";
        this.backdrop.querySelector("#lanPinText").textContent = data.pin;
        this.backdrop.querySelector("#lanQrRaw").value = data.qr_payload;
        if (global.SudelojiQR) global.SudelojiQR.mount(this.backdrop.querySelector("#lanQrStage"), data.qr_payload);
        msgEl.textContent = `LAN aktarımı 10 dk açık (${data.size_kb} KB). Aynı Wi-Fi'daki yeni cihazdan QR + PIN girin.`;
      });
    }

    async _refreshUsageAndBackups() {
      try {
        const [sumR, prevR] = await Promise.all([
          fetch("/api/telemetry/usage/summary?days=30"),
          fetch("/api/telemetry/usage/preview"),
        ]);
        if (sumR.ok) {
          const s = await sumR.json();
          this.backdrop.querySelector("#fbOptInChk").checked = Boolean(s.telemetry_opt_in);
          this.backdrop.querySelector("#fbUsageSummary").textContent =
            `Son 30 gün: ${s.total_events} etkileşim · ${s.total_duration_min} dk · ${s.active_days} aktif gün`;
        }
        if (prevR.ok) {
          const p = await prevR.json();
          this.backdrop.querySelector("#fbUsagePreview").textContent = JSON.stringify(p, null, 2);
        }
      } catch {}
    }
  }

  global.SudelojiFeedbackAndToolsUI = SudelojiFeedbackAndToolsUI;
})(window);
