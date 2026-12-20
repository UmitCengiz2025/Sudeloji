(function (global) {
  "use strict";

  function escHtml(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function injectStyles() {
    if (document.getElementById("sudeloji-k6-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-k6-style";
    st.textContent = `
      .k6-root { display: grid; gap: 12px; }
      .k6-subnav { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 6px; }
      @media (max-width: 600px) { .k6-subnav { grid-template-columns: 1fr; } }
      .k6-tab { border: 1px solid transparent; background: transparent; color: var(--muted); border-radius: 9px; padding: 9px; font-size: 12px; cursor: pointer; }
      .k6-tab.active { background: var(--panel); color: var(--ink); border-color: var(--border); }
      .k6-panel { display: none; gap: 14px; }
      .k6-panel.active { display: grid; }
      .k6-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 14px; }
      .k6-code { font-family: ui-monospace, Consolas, monospace; font-size: 12px; padding: 9px; border-radius: 9px; border: 1px solid var(--border); background: var(--panel); color: var(--ink); width: 100%; word-break: break-all; }
    `;
    document.head.appendChild(st);
  }

  function flashValue(el, text) {
    if (!el || el.textContent === text) return;
    el.textContent = text; el.classList.remove("val-flash"); void el.offsetWidth; el.classList.add("val-flash");
    global.setTimeout(() => el.classList.remove("val-flash"), 500);
  }

  function mountCustomDropdown(host, items, initialVal, onChange) {
    if (!host) return;
    let current = items.find((i) => i.value === initialVal) || items[0];
    host.className = "c-dropdown";
    host.innerHTML = `<button type="button" class="c-dd-trigger"><span class="c-dd-text">${current.label}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9l6 6 6-6"/></svg></button><div class="c-dd-menu"></div>`;
    const trig = host.querySelector(".c-dd-trigger"), textEl = host.querySelector(".c-dd-text"), menu = host.querySelector(".c-dd-menu");
    function render() {
      menu.innerHTML = "";
      items.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "c-dd-item" + (it.value === current.value ? " selected" : "");
        b.innerHTML = `<span>${it.label}</span><span style="color:var(--muted);font-size:11px;">${it.meta || ""}</span>`;
        b.addEventListener("click", (e) => { e.stopPropagation(); current = it; textEl.textContent = it.label; host.classList.remove("open"); render(); onChange(it.value); });
        menu.appendChild(b);
      });
    }
    trig.addEventListener("click", (e) => { e.stopPropagation(); document.querySelectorAll(".c-dropdown.open").forEach((d) => { if (d !== host) d.classList.remove("open"); }); host.classList.toggle("open"); });
    render();
  }

  class SudelojiK6Kasa {
    constructor(opts = {}) {
      this.getActiveCaseCode = opts.getActiveCaseCode || (() => "VK-2026-001");
      this.getActiveSessionId = opts.getActiveSessionId || (() => null);
      this.host = null;
      this.activeSub = "ledger";
      this.planCur = "TRY";
      this.planCount = 1;
      this.entryDir = "in";
      this.entryCur = "TRY";
      this.entryMethod = "cash";
      this.docType = "e_smm";
    }

    mount(el) {
      injectStyles();
      this.host = el;
      this.host.innerHTML = this._template();
      this._bindEvents();
      this.refresh();
    }

    async refresh() {
      if (!this.host) return;
      const codeIn = this.host.querySelector("#k6PlanCase");
      if (codeIn && !codeIn.value) codeIn.value = this.getActiveCaseCode();
      await Promise.all([this._loadDashboard(), this._loadSettings()]);
    }

    _template() {
      return `
      <div class="k6-root">
        <div class="ai-note">
          NexTR™ Yerel Kasa &amp; Tahsilat (kasa.nextr.tr uyumlu): Tüm cari hareketler ve taksit planları yalnızca bu cihazda tutulur; BYO-PayTR ve e-SMM/e-Arşiv doğrudan kendi hesabınıza bağlanır.
        </div>

        <div class="kpi-grid">
          <div class="kpi-box"><div class="kpi-label">Net TRY Kasa</div><div id="k6BalTry" class="kpi-val">0.00 ₺</div></div>
          <div class="kpi-box"><div class="kpi-label">Net USD Kasa</div><div id="k6BalUsd" class="kpi-val">0.00 $</div></div>
          <div class="kpi-box"><div class="kpi-label">Net EUR Kasa</div><div id="k6BalEur" class="kpi-val">0.00 €</div></div>
          <div class="kpi-box"><div class="kpi-label">Geciken Taksit</div><div id="k6Overdue" class="kpi-val">0</div></div>
        </div>

        <div class="k6-subnav">
          <button type="button" class="k6-tab active" data-k6-tab="ledger">Kasa &amp; Taksitler</button>
          <button type="button" class="k6-tab" data-k6-tab="plans">Yeni Plan &amp; SUDPAY1 Fiş</button>
          <button type="button" class="k6-tab" data-k6-tab="settings">BYO-PayTR &amp; e-SMM</button>
        </div>

        <section class="k6-panel active" data-k6-panel="ledger">
          <div class="k6-grid">
            <div class="card k6-installments-card">
              <h3>Bekleyen Taksitler (Tek Tıkla Tahsilat)</h3>
              <div id="k6UpcomingList" class="log-list" style="max-height:280px;"></div>
            </div>
            <div class="card k6-entry-card">
              <h3>Hızlı Gelir / Gider Kaydı</h3>
              <div class="btn-row" style="margin-bottom:10px;">
                <div id="k6EntryDirDd" style="flex:1;"></div>
                <div id="k6EntryCurDd" style="flex:1;"></div>
                <div id="k6EntryMethodDd" style="flex:1;"></div>
              </div>
              <div class="field"><label for="k6EntryAmt">Tutar</label><input id="k6EntryAmt" class="text-input" placeholder="1500.00" /></div>
              <div class="field"><label for="k6EntryDesc">Açıklama</label><input id="k6EntryDesc" class="text-input" placeholder="Seans tahsilatı / sarf gideri" /></div>
              <button id="k6AddEntryBtn" class="btn primary" type="button">Kasaya İşle</button>
            </div>
            <div class="card k6-logs-card">
              <h3>Son Kasa Hareketleri</h3>
              <div id="k6EntriesList" class="log-list" style="max-height:260px;"></div>
            </div>
          </div>
        </section>

        <section class="k6-panel" data-k6-panel="plans">
          <div class="k6-grid">
            <div class="card">
              <h3>Yeni Seans / Paket Taksit Planı</h3>
              <div class="field"><label for="k6PlanCase">Anonim Vaka Kodu</label><input id="k6PlanCase" class="text-input" placeholder="VK-2026-001" /></div>
              <div class="field"><label for="k6PlanTitle">Hizmet / Paket Adı</label><input id="k6PlanTitle" class="text-input" placeholder="4 Seans Pediatrik Rehabilitasyon" /></div>
              <div class="field"><label for="k6PlanTotal">Toplam Tutar</label><input id="k6PlanTotal" class="text-input" placeholder="4000.00" /></div>
              <div class="btn-row" style="margin-bottom:10px;">
                <div id="k6PlanCurDd" style="flex:1;"></div>
                <div id="k6PlanCountDd" style="flex:1;"></div>
              </div>
              <label style="display:flex; align-items:center; gap:8px; font-size:12px; margin-bottom:10px;">
                <input id="k6PlanStopaj" type="checkbox" />
                <span>Kurumsal vergi mükellefi (e-SMM %20 Stopaj uygula)</span>
              </label>
              <button id="k6CreatePlanBtn" class="btn primary" type="button">Taksit Planı Oluştur</button>
              <div id="k6PlanMsg" class="ai-note" style="margin-top:10px;">Kuruş artığı otomatik olarak ilk taksite eklenir.</div>
            </div>

            <div class="card">
              <h3>İmzalı Tahsilat Fişi İşle (SUDPAY1)</h3>
              <div class="field"><label for="k6ReceiptIn">kasa.nextr.tr / PayTR Köprü Fişi (SUDPAY1-...)</label><textarea id="k6ReceiptIn" class="k6-code" rows="4" placeholder="SUDPAY1-..."></textarea></div>
              <button id="k6ApplyReceiptBtn" class="btn ok" type="button">Fişi Doğrula ve Taksiti Kapat</button>
              <div id="k6ReceiptMsg" class="ai-note" style="margin-top:10px;">Aynı fiş ikinci kez yapıştırılırsa mükerrer kayıt engellenir.</div>
            </div>
          </div>
        </section>

        <section class="k6-panel" data-k6-panel="settings">
          <div class="k6-grid">
            <div class="card">
              <h3>İşletme, Vergi ve Belge Türü</h3>
              <div class="field"><label for="k6SetTitle">Ünvan / Muayenehane Adı</label><input id="k6SetTitle" class="text-input" /></div>
              <div class="field"><label for="k6SetTaxOffice">Vergi Dairesi</label><input id="k6SetTaxOffice" class="text-input" /></div>
              <div class="field"><label for="k6SetTaxNo">VKN / TCKN</label><input id="k6SetTaxNo" class="text-input" /></div>
              <div class="field"><label>Belge Türü (e-SMM / e-Arşiv / e-Fatura)</label><div id="k6DocTypeDd"></div></div>
              <div class="field"><label for="k6SetVat">KDV Oranı (%)</label><input id="k6SetVat" class="text-input" type="number" value="10" /></div>
              <div class="field"><label for="k6BridgeToken">kasa.nextr.tr Yerel Köprü Anahtarı (Salt-Okunur)</label><input id="k6BridgeToken" class="k6-code" readonly /></div>
            </div>
            <div class="card">
              <h3>BYO-PayTR ve e-Fatura Entegratör Anahtarları</h3>
              <div class="field"><label for="k6PaytrId">PayTR Merchant ID</label><input id="k6PaytrId" class="text-input" /></div>
              <div class="field"><label for="k6PaytrKey">PayTR Merchant Key</label><input id="k6PaytrKey" class="text-input" type="password" /></div>
              <div class="field"><label for="k6PaytrSalt">PayTR Merchant Salt</label><input id="k6PaytrSalt" class="text-input" type="password" /></div>
              <div class="field"><label for="k6EinvUrl">e-SMM / e-Fatura Entegratör API URL</label><input id="k6EinvUrl" class="text-input" placeholder="https://..." /></div>
              <div class="field"><label for="k6EinvKey">Entegratör API Anahtarı</label><input id="k6EinvKey" class="text-input" type="password" /></div>
              <button id="k6SaveSetBtn" class="btn primary" type="button">Ayarları Cihaza Kaydet</button>
              <div id="k6SetMsg" class="ai-note" style="margin-top:10px;">Gizli anahtarlar yalnız bu cihazdaki yerel SQLite veritabanında tutulur.</div>
            </div>
          </div>
        </section>
      </div>`;
    }

    _bindEvents() {
      this.host.querySelectorAll("[data-k6-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeSub = btn.dataset.k6Tab;
          this.host.querySelectorAll("[data-k6-tab]").forEach((b) => b.classList.toggle("active", b === btn));
          this.host.querySelectorAll("[data-k6-panel]").forEach((p) => p.classList.toggle("active", p.dataset.k6Panel === this.activeSub));
        });
      });

      mountCustomDropdown(this.host.querySelector("#k6EntryDirDd"), [{ value: "in", label: "Gelir (+)" }, { value: "out", label: "Gider (-)" }], "in", (v) => { this.entryDir = v; });
      mountCustomDropdown(this.host.querySelector("#k6EntryCurDd"), [{ value: "TRY", label: "TRY" }, { value: "USD", label: "USD" }, { value: "EUR", label: "EUR" }], "TRY", (v) => { this.entryCur = v; });
      mountCustomDropdown(this.host.querySelector("#k6EntryMethodDd"), [{ value: "cash", label: "Nakit" }, { value: "eft", label: "EFT / Havale" }, { value: "pos", label: "POS" }], "cash", (v) => { this.entryMethod = v; });

      mountCustomDropdown(this.host.querySelector("#k6PlanCurDd"), [{ value: "TRY", label: "TRY (₺)" }, { value: "USD", label: "USD ($)" }, { value: "EUR", label: "EUR (€)" }], "TRY", (v) => { this.planCur = v; });
      mountCustomDropdown(this.host.querySelector("#k6PlanCountDd"), [1, 2, 3, 4, 6, 9, 12].map((n) => ({ value: n, label: `${n} Taksit` })), 1, (v) => { this.planCount = Number(v); });
      mountCustomDropdown(this.host.querySelector("#k6DocTypeDd"), [
        { value: "e_smm", label: "e-SMM (Serbest Meslek Odyolog)" },
        { value: "e_arsiv", label: "e-Arşiv Fatura (Bireysel)" },
        { value: "e_fatura", label: "e-Fatura (Kurumsal)" },
      ], "e_smm", (v) => { this.docType = v; });

      this.host.querySelector("#k6AddEntryBtn").addEventListener("click", async () => {
        const amt = this.host.querySelector("#k6EntryAmt").value.trim();
        const desc = this.host.querySelector("#k6EntryDesc").value.trim();
        const r = await fetch("/api/kasa/entries", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ direction: this.entryDir, category: this.entryDir === "in" ? "manuel_gelir" : "manuel_gider", amount: amt, currency: this.entryCur, payment_method: this.entryMethod, description: desc, case_code: this.getActiveCaseCode() }),
        });
        if (!r.ok) { alert((await r.json()).error || "Kaydedilemedi."); return; }
        this.host.querySelector("#k6EntryAmt").value = ""; this.host.querySelector("#k6EntryDesc").value = "";
        await this._loadDashboard();
      });

      this.host.querySelector("#k6CreatePlanBtn").addEventListener("click", async () => {
        const r = await fetch("/api/kasa/plans", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            case_code: this.host.querySelector("#k6PlanCase").value.trim().toUpperCase(),
            title: this.host.querySelector("#k6PlanTitle").value.trim(),
            total_amount: this.host.querySelector("#k6PlanTotal").value.trim(),
            currency: this.planCur,
            installment_count: this.planCount,
            session_id: this.getActiveSessionId(),
            apply_stopaj: this.host.querySelector("#k6PlanStopaj").checked,
          }),
        });
        const d = await r.json();
        this.host.querySelector("#k6PlanMsg").textContent = r.ok ? `Plan oluşturuldu: ${d.plan_id} (${d.installment_count} taksit).` : (d.error || "Hata");
        if (r.ok) await this._loadDashboard();
      });

      this.host.querySelector("#k6ApplyReceiptBtn").addEventListener("click", async () => {
        const token = this.host.querySelector("#k6ReceiptIn").value.trim();
        const r = await fetch("/api/kasa/receipt/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ receipt_token: token }) });
        const d = await r.json();
        this.host.querySelector("#k6ReceiptMsg").textContent = r.ok ? `Tahsilat işlendi (${d.merchant_oid}).` : (d.error || "Fiş geçersiz.");
        if (r.ok) { this.host.querySelector("#k6ReceiptIn").value = ""; await this._loadDashboard(); }
      });

      this.host.querySelector("#k6SaveSetBtn").addEventListener("click", async () => {
        const r = await fetch("/api/kasa/settings", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            business_title: this.host.querySelector("#k6SetTitle").value.trim(),
            tax_office: this.host.querySelector("#k6SetTaxOffice").value.trim(),
            tax_no: this.host.querySelector("#k6SetTaxNo").value.trim(),
            doc_type: this.docType,
            vat_rate: Number(this.host.querySelector("#k6SetVat").value || 10),
            paytr_merchant_id: this.host.querySelector("#k6PaytrId").value.trim(),
            paytr_merchant_key: this.host.querySelector("#k6PaytrKey").value.trim(),
            paytr_merchant_salt: this.host.querySelector("#k6PaytrSalt").value.trim(),
            einvoice_api_url: this.host.querySelector("#k6EinvUrl").value.trim(),
            einvoice_api_key: this.host.querySelector("#k6EinvKey").value.trim(),
          }),
        });
        const d = await r.json();
        this.host.querySelector("#k6SetMsg").textContent = r.ok ? "Kasa, BYO-PayTR ve belge ayarları kaydedildi." : (d.error || "Kaydedilemedi.");
      });
    }

    async _loadDashboard() {
      const r = await fetch("/api/kasa/dashboard");
      if (!r.ok) return;
      const d = await r.json();
      flashValue(this.host.querySelector("#k6BalTry"), `${Number(d.balances.TRY.net).toFixed(2)} ₺`);
      flashValue(this.host.querySelector("#k6BalUsd"), `${Number(d.balances.USD.net).toFixed(2)} $`);
      flashValue(this.host.querySelector("#k6BalEur"), `${Number(d.balances.EUR.net).toFixed(2)} €`);
      flashValue(this.host.querySelector("#k6Overdue"), String(d.overdue_count || 0));

      const upHost = this.host.querySelector("#k6UpcomingList");
      upHost.innerHTML = "";
      if (!d.upcoming_installments.length) {
        upHost.innerHTML = '<div class="log-item"><span>Bekleyen taksit bulunmuyor.</span></div>';
      } else {
        d.upcoming_installments.forEach((it) => {
          const row = document.createElement("div"); row.className = "log-item"; row.style.alignItems = "center";
          row.innerHTML = `
            <div>
              <div>${escHtml(it.case_code)} · ${escHtml(it.title)} (${escHtml(it.seq_no)}/${escHtml(it.installment_count)})</div>
              <div style="font-size:11px;color:${it.is_overdue ? "var(--danger)" : "var(--muted)"};">Vade: ${it.due_date} · Kalan: ${it.remaining_amount} ${it.currency}</div>
            </div>
            <div class="btn-row">
              <button type="button" class="btn ok" data-pay="cash">Nakit</button>
              <button type="button" class="btn" data-pay="eft">EFT</button>
            </div>
          `;
          row.querySelectorAll("[data-pay]").forEach((btn) => {
            btn.addEventListener("click", async () => {
              await fetch(`/api/kasa/installments/${it.inst_id}/pay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payment_method: btn.dataset.pay }) });
              await this._loadDashboard();
            });
          });
          upHost.appendChild(row);
        });
      }

      const entHost = this.host.querySelector("#k6EntriesList");
      entHost.innerHTML = "";
      (d.recent_entries || []).slice(0, 10).forEach((e) => {
        const row = document.createElement("div"); row.className = "log-item";
        row.innerHTML = `<span>${escHtml(e.description || e.category)} (${escHtml(e.payment_method)})</span><span style="color:${e.direction === "in" ? "var(--ok)" : "var(--danger)"};">${e.direction === "in" ? "+" : "-"}${e.amount} ${e.currency}</span>`;
        entHost.appendChild(row);
      });
    }

    async _loadSettings() {
      const r = await fetch("/api/kasa/settings");
      if (!r.ok) return;
      const s = await r.json();
      this.host.querySelector("#k6SetTitle").value = s.business_title || "";
      this.host.querySelector("#k6SetTaxOffice").value = s.tax_office || "";
      this.host.querySelector("#k6SetTaxNo").value = s.tax_no || "";
      this.host.querySelector("#k6SetVat").value = s.vat_rate ?? 10;
      this.host.querySelector("#k6BridgeToken").value = s.local_bridge_token || "";
      this.host.querySelector("#k6PaytrId").value = s.paytr_merchant_id || "";
      this.host.querySelector("#k6PaytrKey").value = s.paytr_merchant_key || "";
      this.host.querySelector("#k6PaytrSalt").value = s.paytr_merchant_salt || "";
      this.host.querySelector("#k6EinvUrl").value = s.einvoice_api_url || "";
      this.host.querySelector("#k6EinvKey").value = s.einvoice_api_key || "";
      this.docType = s.doc_type || "e_smm";
      const docLabels = { e_smm: "e-SMM (Serbest Meslek Odyolog)", e_arsiv: "e-Arşiv Fatura (Bireysel)", e_fatura: "e-Fatura (Kurumsal)" };
      const docTxt = this.host.querySelector("#k6DocTypeDd .c-dd-text");
      if (docTxt && docLabels[this.docType]) docTxt.textContent = docLabels[this.docType];
    }
  }

  global.SudelojiK6Kasa = SudelojiK6Kasa;
})(window);
