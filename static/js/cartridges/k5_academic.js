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
    if (document.getElementById("sudeloji-k5-style")) return;
    const st = document.createElement("style");
    st.id = "sudeloji-k5-style";
    st.textContent = `
      .k5-root { display: grid; gap: 12px; }
      .k5-toolbar { display: grid; grid-template-columns: minmax(210px, 1fr) auto; gap: 10px; align-items: end; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
      @media (max-width: 640px) { .k5-toolbar { grid-template-columns: 1fr; } }
      .k5-subnav { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 6px; }
      @media (max-width: 900px) { .k5-subnav { grid-template-columns: repeat(3, 1fr); } }
      @media (max-width: 560px) { .k5-subnav { grid-template-columns: repeat(2, 1fr); } }
      .k5-tab { border: 1px solid transparent; background: transparent; color: var(--muted); border-radius: 9px; padding: 8px 6px; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px; }
      .k5-tab.active { background: var(--panel); color: var(--ink); border-color: var(--border); }
      .k5-tab svg { width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 1.5; }
      .k5-panel { display: none; gap: 14px; }
      .k5-panel.active { display: grid; }
      .k5-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 14px; }
      .k5-svg-box { width: 100%; background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 10px; overflow-x: auto; }
      .k5-svg-box svg { width: 100%; height: auto; display: block; }
      .k5-table { width: 100%; border-collapse: collapse; font-size: 12px; }
      .k5-table th, .k5-table td { padding: 7px 8px; border-bottom: 1px solid var(--border); text-align: left; font-variant-numeric: tabular-nums; }
      .k5-table th { color: var(--muted); font-weight: 500; }
      .k5-textarea { width: 100%; min-height: 210px; padding: 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--panel); color: var(--ink); font-family: "Segoe UI", system-ui, sans-serif; font-size: 13px; line-height: 1.55; resize: vertical; outline: none; }
      .k5-pill-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
      .k5-pill { border: 1px solid var(--border); background: var(--panel); color: var(--ink); border-radius: 8px; padding: 4px 9px; font-size: 12px; }
      .k5-empty { padding: 16px; text-align: center; color: var(--muted); font-size: 13px; border: 1px dashed var(--border); border-radius: 10px; background: var(--panel); }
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
    const safe = items.length ? items : [{ value: "", label: "Kayıt bulunamadı", meta: "" }];
    let current = safe.find((i) => i.value === initialVal) || safe[0];
    host.className = "c-dropdown";
    host.innerHTML = `<button type="button" class="c-dd-trigger"><span class="c-dd-text">${escHtml(current.label)}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9l6 6 6-6"/></svg></button><div class="c-dd-menu"></div>`;
    const trig = host.querySelector(".c-dd-trigger"), textEl = host.querySelector(".c-dd-text"), menu = host.querySelector(".c-dd-menu");
    function render() {
      menu.innerHTML = "";
      safe.forEach((it) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "c-dd-item" + (it.value === current.value ? " selected" : "");
        b.innerHTML = `<span>${escHtml(it.label)}</span><span style="color:var(--muted);font-size:11px;">${escHtml(it.meta || "")}</span>`;
        b.addEventListener("click", (e) => { e.stopPropagation(); current = it; textEl.textContent = it.label; host.classList.remove("open"); render(); onChange(it.value); });
        menu.appendChild(b);
      });
    }
    trig.addEventListener("click", (e) => { e.stopPropagation(); document.querySelectorAll(".c-dropdown.open").forEach((d) => { if (d !== host) d.classList.remove("open"); }); host.classList.toggle("open"); });
    render();
  }

  function shortLabel(s, maxLen = 11) { const t = String(s || ""); return t.length > maxLen ? t.slice(0, maxLen - 1) + "…" : t; }

  class SudelojiK5Academic {
    constructor(opts = {}) {
      this.getActiveCaseCode = opts.getActiveCaseCode || (() => "VK-2026-001");
      this.getActiveSessionId = opts.getActiveSessionId || (() => null);
      this.host = null; this.activeSub = "confusion";
      this.cases = []; this.sessions = []; this.selectedCase = "";
      this.confusionScope = ""; this.retestA = ""; this.retestB = ""; this.bepScope = "";
      this.hw = { hintLevel: 2, trialCount: 8, setSize: 2 };
    }

    mount(el) {
      injectStyles(); this.host = el; this.host.innerHTML = this._template();
      this._bindEvents(); this.refreshAll();
    }

    unmount() { if (this.host) this.host.innerHTML = ""; }

    async refreshAll() {
      if (!this.host) return;
      await this._loadCases();
      await Promise.all([this._loadOdy372Archive(), this._loadHomeworkPacks()]);
      if (this.selectedCase) await this._loadCaseData();
    }

    _template() {
      return `
      <div class="k5-root">
        <div class="k5-toolbar">
          <div class="field" style="margin:0;"><label>Analiz Edilen Anonim Vaka (KVKK)</label><div id="k5CaseDd"></div></div>
          <div class="btn-row">
            <button id="k5OpenJournalBtn" class="btn primary" type="button">📋 Ölçüm Yorumları &amp; Akademisyen</button>
            <button id="k5RefreshBtn" class="btn" type="button">Yenile</button>
            <button id="k5CaseCsvBtn" class="btn primary" type="button">Boyuna SPSS CSV</button>
            <button id="k5BackupBtn" class="btn" type="button">DB Yedeği Al</button>
          </div>
        </div>

        <div class="k5-subnav" role="tablist">
          <button class="k5-tab active" data-k5-tab="confusion" type="button"><span>Konfüzyon</span></button>
          <button class="k5-tab" data-k5-tab="longitudinal" type="button"><span>Gelişim</span></button>
          <button class="k5-tab" data-k5-tab="retest" type="button"><span>Test–Tekrar</span></button>
          <button class="k5-tab" data-k5-tab="bep" type="button"><span>BEP &amp; Paylaş</span></button>
          <button class="k5-tab" data-k5-tab="homework" type="button"><span>Veli Ev Ödevi</span></button>
          <button class="k5-tab" data-k5-tab="ody372" type="button"><span>ODY372 Arşivi</span></button>
        </div>

        <section class="k5-panel active" data-k5-panel="confusion">
          <div class="k5-grid">
            <div class="card"><h3>Hedef × Seçilen Isı Haritası</h3><div class="field"><label>Oturum Kapsamı</label><div id="k5ConfScopeDd"></div></div><div id="k5ConfSvgHost" class="k5-svg-box"></div></div>
            <div class="card">
              <h3>En Sık Karıştırılan Çiftler</h3>
              <div class="kpi-grid" style="margin-bottom:10px;"><div class="kpi-box"><div class="kpi-label">Puanlı Deneme</div><div id="k5ConfTotal" class="kpi-val">0</div></div><div class="kpi-box"><div class="kpi-label">Genel Doğruluk</div><div id="k5ConfAcc" class="kpi-val">—</div></div></div>
              <table class="k5-table"><thead><tr><th>Hedef</th><th>Seçilen</th><th>Tekrar</th></tr></thead><tbody id="k5ConfTableBody"></tbody></table>
            </div>
          </div>
        </section>

        <section class="k5-panel" data-k5-panel="longitudinal">
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Oturum</div><div id="k5LongCount" class="kpi-val">0</div></div>
            <div class="kpi-box"><div class="kpi-label">Δ Doğruluk</div><div id="k5LongDeltaAcc" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Δ RT</div><div id="k5LongDeltaRt" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Δ SNR</div><div id="k5LongDeltaSnr" class="kpi-val">—</div></div>
          </div>
          <div class="card"><h3>Boyuna Gelişim Eğrisi</h3><div id="k5LongSvgHost" class="k5-svg-box"></div></div>
          <div class="card"><h3>Haftalık Özet</h3><table class="k5-table"><thead><tr><th>Hafta</th><th>Oturum</th><th>Deneme</th><th>Doğruluk</th><th>Ort. RT</th><th>SNR</th></tr></thead><tbody id="k5WeeklyBody"></tbody></table></div>
        </section>

        <section class="k5-panel" data-k5-panel="retest">
          <div class="card">
            <h3>Oturum A vs. Oturum B Güvenilirlik Kıyası</h3>
            <div class="k5-grid"><div class="field"><label>Oturum A</label><div id="k5RetestADd"></div></div><div class="field"><label>Oturum B</label><div id="k5RetestBDd"></div></div></div>
            <button id="k5RunRetestBtn" class="btn primary" type="button">Güvenilirliği Hesapla</button>
          </div>
          <div class="kpi-grid">
            <div class="kpi-box"><div class="kpi-label">Δ Doğruluk</div><div id="k5RtAccDiff" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Δ RT</div><div id="k5RtMsDiff" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Ortak Uyum</div><div id="k5RtCons" class="kpi-val">—</div></div>
            <div class="kpi-box"><div class="kpi-label">Odyogram MAD</div><div id="k5RtAgMad" class="kpi-val">—</div></div>
          </div>
          <div class="card">
            <div id="k5RetestVerdict" class="ai-note" style="margin-bottom:10px;">En az iki oturum seçip hesapla tuşuna basın.</div>
            <table class="k5-table"><thead><tr><th>Ortak Uyaran</th><th>Oturum A</th><th>Oturum B</th><th>Fark</th></tr></thead><tbody id="k5RetestSharedBody"></tbody></table>
          </div>
        </section>

        <section class="k5-panel" data-k5-panel="bep">
          <div class="card">
            <h3>Otomatik Vaka Özeti, BEP Taslağı ve Paylaşım</h3>
            <div class="field"><label>Rapor Kapsamı</label><div id="k5BepScopeDd"></div></div>
            <div class="kpi-grid" style="margin-bottom:10px;">
              <div class="kpi-box"><div class="kpi-label">Erber Basamağı</div><div id="k5BepStage" class="kpi-val" style="font-size:14px;">—</div></div>
              <div class="kpi-box"><div class="kpi-label">Deneme · Doğruluk</div><div id="k5BepAcc" class="kpi-val">—</div></div>
              <div class="kpi-box"><div class="kpi-label">Yorgunluk</div><div id="k5BepFatigue" class="kpi-val">0</div></div>
            </div>
            <textarea id="k5BepText" class="k5-textarea"></textarea>
            <div class="btn-row" style="margin-top:10px;">
              <button id="k5CopyBepBtn" class="btn" type="button">Kopyala</button>
              <button id="k5PrintBepBtn" class="btn primary" type="button">Yazdır / PDF</button>
              <button id="k5WaBepBtn" class="btn ok" type="button">WhatsApp ile Paylaş</button>
              <button id="k5MailBepBtn" class="btn" type="button">E-posta ile Paylaş</button>
            </div>
          </div>
        </section>

        <section class="k5-panel" data-k5-panel="homework">
          <div class="k5-grid">
            <div class="card">
              <h3>1. Kilitli Çevrimdışı Ev Ödevi Üret (.html)</h3>
              <div class="field"><label><span>Perde Oranı</span><span id="k5HwPitchLbl">1.00x</span></label><input id="k5HwPitch" type="range" min="0.60" max="1.60" step="0.05" value="1.00" /></div>
              <div class="field"><label><span>Uyaran Süresi</span><span id="k5HwDurLbl">1200 ms</span></label><input id="k5HwDur" type="range" min="500" max="2600" step="100" value="1200" /></div>
              <div class="field"><label><span>SNR Seviyesi</span><span id="k5HwSnrLbl">+12 dB</span></label><input id="k5HwSnr" type="range" min="-6" max="18" step="3" value="12" /></div>
              <div class="field"><label>İpucu Kademesi</label><div id="k5HwHintDd"></div></div>
              <div class="field"><label>Deneme ve Kart Seti</label><div class="btn-row"><div id="k5HwCountDd" style="flex:1;"></div><div id="k5HwSetDd" style="flex:1;"></div></div></div>
              <div class="field"><label for="k5HwNote">Veliye Kısa Yönerge</label><input id="k5HwNote" class="text-input" placeholder="Sessiz odada günde 1 tur uygulayın." /></div>
              <button id="k5HwExportBtn" class="btn primary" type="button">Kilitli HTML Üret ve İndir</button>
              <div id="k5HwExportStatus" class="ai-note" style="margin-top:10px;">İnternetsiz telefonda tek başına açılır.</div>
            </div>
            <div class="card">
              <h3>2. Veliden Gelen Sonuç Kodunu İçe Aktar (SDL1)</h3>
              <div class="field"><label for="k5HwCodeInput">SDL1-XXXXXXXX-...</label><textarea id="k5HwCodeInput" class="k5-textarea" style="min-height:110px;"></textarea></div>
              <button id="k5HwImportBtn" class="btn ok" type="button">Kodu Doğrula ve Veritabanına İşle</button>
              <div id="k5HwImportStatus" class="ai-note" style="margin-top:10px;">İçe aktarılan veriler tüm grafiklere otomatik yansır.</div>
              <h3 style="margin-top:14px;">Son Üretilen Paketler</h3>
              <div id="k5HwPacksList" class="log-list" style="max-height:150px;"></div>
            </div>
          </div>
        </section>

        <section class="k5-panel" data-k5-panel="ody372">
          <div class="k5-grid">
            <div class="card"><h3>ODY372 Grup Çalışması Referansı</h3><div id="k5OdyMetaBox" class="ai-note">Yükleniyor...</div><div id="k5OdyBatteryPills" class="k5-pill-row"></div></div>
            <div class="card"><h3>Yerel Arşiv Dosyaları (archive/ody372/)</h3><div id="k5OdyFilesHost" class="log-list" style="max-height:240px;"></div></div>
          </div>
        </section>
      </div>`;
    }

    _bindEvents() {
      this.host.querySelectorAll("[data-k5-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeSub = btn.dataset.k5Tab;
          this.host.querySelectorAll("[data-k5-tab]").forEach((b) => b.classList.toggle("active", b === btn));
          this.host.querySelectorAll("[data-k5-panel]").forEach((p) => p.classList.toggle("active", p.dataset.k5Panel === this.activeSub));
        });
      });

      this.host.querySelector("#k5OpenJournalBtn")?.addEventListener("click", () => {
        global.SudClinicalCommentary?.openReportModal?.({ caseCode: this.selectedCase || "VK-2026-001", tab: "notes" });
      });
      this.host.querySelector("#k5RefreshBtn").addEventListener("click", () => this.refreshAll());
      this.host.querySelector("#k5CaseCsvBtn").addEventListener("click", () => { if (this.selectedCase) global.location.href = `/api/academic/cases/${encodeURIComponent(this.selectedCase)}/export/csv`; });
      this.host.querySelector("#k5BackupBtn").addEventListener("click", async () => {
        let pin = sessionStorage.getItem("sudeloji_admin_pin") || "";
        const callBackup = (p) => fetch("/api/admin/backup", { method: "POST", headers: p ? { "X-Sudeloji-Admin-Pin": p } : {} });
        let r = await callBackup(pin);
        if (r.status === 401) {
          pin = global.SudOpakModal && typeof global.SudOpakModal.prompt === "function"
            ? (await global.SudOpakModal.prompt("Veritabanı yedeği için Yönetici PIN kodunu girin:", { title: "Yönetici Yetkisi" })) || ""
            : (global.prompt("Veritabanı yedeği için Yönetici PIN kodunu girin:") || "");
          if (!pin) return;
          r = await callBackup(pin.trim());
          if (r.ok) sessionStorage.setItem("sudeloji_admin_pin", pin.trim());
        }
        const d = await r.json().catch(() => ({}));
        if (r.ok) alert(`Yedek alındı: data/_ARSIV/${d.backup_file}`);
        else alert(d.error || "Yedek alınamadı (yetki gerekli).");
      });
      this.host.querySelector("#k5RunRetestBtn").addEventListener("click", () => this._runRetest());
      this.host.querySelector("#k5CopyBepBtn").addEventListener("click", async () => { const t = this.host.querySelector("#k5BepText").value; if (t) await navigator.clipboard.writeText(t); });
      this.host.querySelector("#k5PrintBepBtn").addEventListener("click", () => {
        const t = this.host.querySelector("#k5BepText").value; if (!t) return;
        const docHtml = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Sudeloji BEP</title><style>body{font-family:Segoe UI,sans-serif;padding:32px;line-height:1.6;color:#0f172a;background:#fff;}pre{white-space:pre-wrap;font-family:inherit;}</style></head><body><pre>${t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre></body></html>`;
        if (global.SudOpakModal && typeof global.SudOpakModal.openDocument === "function") {
          global.SudOpakModal.openDocument(docHtml, { title: "Sudeloji BEP Raporu (A4 Yazdır)" });
        } else {
          global.print();
        }
      });

      const shareBep = async (mode) => {
        const txt = this.host.querySelector("#k5BepText").value; if (!txt) return;
        const r = await fetch("/api/notifier/prepare-manual", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ report_type: "bep_summary", data: { case_code: this.selectedCase || "ANON", report_text: txt } }),
        });
        if (!r.ok) return;
        const d = await r.json();
        global.open(mode === "wa" ? d.whatsapp_url : d.mailto_url, "_blank");
      };
      this.host.querySelector("#k5WaBepBtn").addEventListener("click", () => shareBep("wa"));
      this.host.querySelector("#k5MailBepBtn").addEventListener("click", () => shareBep("mail"));

      // Veli Ev Odevi kontrolleri
      const hwP = this.host.querySelector("#k5HwPitch"), hwD = this.host.querySelector("#k5HwDur"), hwS = this.host.querySelector("#k5HwSnr");
      hwP.addEventListener("input", () => { this.host.querySelector("#k5HwPitchLbl").textContent = `${Number(hwP.value).toFixed(2)}x`; });
      hwD.addEventListener("input", () => { this.host.querySelector("#k5HwDurLbl").textContent = `${hwD.value} ms`; });
      hwS.addEventListener("input", () => { const v = Number(hwS.value); this.host.querySelector("#k5HwSnrLbl").textContent = v >= 18 ? "Sessiz (+18 dB)" : `${v >= 0 ? "+" : ""}${v} dB`; });

      mountCustomDropdown(this.host.querySelector("#k5HwHintDd"), [
        { value: 1, label: "Kademe 1 — Tam Destek" }, { value: 2, label: "Kademe 2 — İşitsel Sandviç" },
        { value: 3, label: "Kademe 3 — Yalın İşitsel" }, { value: 4, label: "Kademe 4 — Saf Test" },
      ], 2, (v) => { this.hw.hintLevel = Number(v); });
      mountCustomDropdown(this.host.querySelector("#k5HwCountDd"), [{ value: 6, label: "6 Deneme" }, { value: 8, label: "8 Deneme" }, { value: 12, label: "12 Deneme" }], 8, (v) => { this.hw.trialCount = Number(v); });
      mountCustomDropdown(this.host.querySelector("#k5HwSetDd"), [{ value: 2, label: "2 Kart" }, { value: 4, label: "4 Kart" }], 2, (v) => { this.hw.setSize = Number(v); });

      this.host.querySelector("#k5HwExportBtn").addEventListener("click", async () => {
        const code = this.selectedCase || (this.getActiveCaseCode() || "").trim().toUpperCase();
        const r = await fetch("/api/homework/export", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ case_code: code, pitch_ratio: Number(hwP.value), duration_ms: Number(hwD.value), snr_db: Number(hwS.value), hint_level: this.hw.hintLevel, trial_count: this.hw.trialCount, set_size: this.hw.setSize, therapist_note: this.host.querySelector("#k5HwNote").value.trim(), embed_custom_media: true }),
        });
        const d = await r.json();
        if (!r.ok) { this.host.querySelector("#k5HwExportStatus").textContent = d.error || "Paket üretilemedi."; return; }
        this.host.querySelector("#k5HwExportStatus").textContent = `Hazır: ${d.filename} (${d.size_kb} KB). İndiriliyor...`;
        global.location.href = d.download_url;
        await this._loadHomeworkPacks();
      });

      this.host.querySelector("#k5HwImportBtn").addEventListener("click", async () => {
        const raw = this.host.querySelector("#k5HwCodeInput").value.trim();
        const stEl = this.host.querySelector("#k5HwImportStatus");
        if (!raw) { stEl.textContent = "SDL1 sonuç kodunu yapıştırın."; return; }
        const r = await fetch("/api/homework/import-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ result_code: raw }) });
        const d = await r.json();
        if (!r.ok) { stEl.textContent = d.error || "Kod doğrulanamadı."; return; }
        this.host.querySelector("#k5HwCodeInput").value = "";
        stEl.textContent = `İçe aktarıldı: ${d.session_id} (${d.imported_trials} deneme · %${d.accuracy_pct ?? "—"}).`;
        this.selectedCase = d.case_code;
        await this.refreshAll();
      });
    }

    async _loadCases() {
      const r = await fetch("/api/cases"); if (!r.ok) return;
      this.cases = (await r.json()).cases || [];
      const active = (this.getActiveCaseCode() || "").trim().toUpperCase();
      if (!this.selectedCase || !this.cases.some((c) => c.case_code === this.selectedCase)) {
        this.selectedCase = this.cases.some((c) => c.case_code === active) ? active : (this.cases[0] ? this.cases[0].case_code : "");
      }
      mountCustomDropdown(this.host.querySelector("#k5CaseDd"), this.cases.map((c) => ({ value: c.case_code, label: c.case_code, meta: c.device_type })), this.selectedCase, async (v) => {
        this.selectedCase = v; this.confusionScope = ""; this.bepScope = ""; await this._loadCaseData();
      });
    }

    async _loadCaseData() {
      if (!this.selectedCase) return;
      const r = await fetch(`/api/academic/cases/${encodeURIComponent(this.selectedCase)}/sessions`);
      this.sessions = r.ok ? ((await r.json()).sessions || []) : [];
      const scopes = [{ value: "", label: "Tüm Oturumlar", meta: `${this.sessions.length} oturum` }, ...this.sessions.map((s) => ({ value: s.session_id, label: `${s.session_id} (${s.cartridge_id})`, meta: `${s.date_label} · ${s.total_trials}` }))];
      mountCustomDropdown(this.host.querySelector("#k5ConfScopeDd"), scopes, this.confusionScope, (v) => { this.confusionScope = v; this._loadConfusion(); });
      mountCustomDropdown(this.host.querySelector("#k5BepScopeDd"), scopes, this.bepScope, (v) => { this.bepScope = v; this._loadBep(); });
      const rtItems = this.sessions.map((s) => ({ value: s.session_id, label: `${s.session_id} · ${s.date_label}`, meta: `${s.total_trials} deneme` }));
      this.retestA = rtItems[0] ? rtItems[0].value : "";
      this.retestB = rtItems.length > 1 ? rtItems[rtItems.length - 1].value : this.retestA;
      mountCustomDropdown(this.host.querySelector("#k5RetestADd"), rtItems, this.retestA, (v) => { this.retestA = v; });
      mountCustomDropdown(this.host.querySelector("#k5RetestBDd"), rtItems, this.retestB, (v) => { this.retestB = v; });
      await Promise.all([this._loadConfusion(), this._loadLongitudinal(), this._loadBep()]);
      if (this.retestA && this.retestB && this.retestA !== this.retestB) await this._runRetest();
    }

    async _loadConfusion() {
      const qs = this.confusionScope ? `session_id=${encodeURIComponent(this.confusionScope)}` : `case_code=${encodeURIComponent(this.selectedCase)}`;
      const r = await fetch(`/api/academic/confusion?${qs}`); if (!r.ok) return;
      const d = await r.json();
      flashValue(this.host.querySelector("#k5ConfTotal"), String(d.total_scored || 0));
      flashValue(this.host.querySelector("#k5ConfAcc"), d.accuracy_pct !== null ? `%${d.accuracy_pct}` : "—");
      const tb = this.host.querySelector("#k5ConfTableBody"); tb.innerHTML = "";
      if (!d.top_confusions.length) tb.innerHTML = '<tr><td colspan="3" style="color:var(--muted);">Karıştırma hatası yok.</td></tr>';
      else d.top_confusions.forEach((p) => { const tr = document.createElement("tr"); tr.innerHTML = `<td>${escHtml(p.target)}</td><td style="color:var(--danger);">${escHtml(p.selected)}</td><td>${escHtml(p.count)}</td>`; tb.appendChild(tr); });

      const host = this.host.querySelector("#k5ConfSvgHost"), labels = d.labels || [];
      if (!labels.length) { host.innerHTML = '<div class="k5-empty">En az bir tamamlanmış deneme gerekir.</div>'; return; }
      const n = labels.length, cell = Math.max(34, Math.min(52, Math.floor(360 / n))), padL = 90, padT = 60, W = padL + n * cell + 16, H = padT + n * cell + 20;
      let out = "";
      labels.forEach((l, c) => { const x = padL + c * cell + cell / 2; out += `<text x="${x}" y="${padT - 8}" transform="rotate(-32 ${x} ${padT - 8})" font-size="10" fill="currentColor" opacity="0.8">${escHtml(shortLabel(l, 10))}</text>`; });
      for (let i = 0; i < n; i++) {
        const y = padT + i * cell, rs = Math.max(1, d.row_totals[i] || 0);
        out += `<text x="${padL - 8}" y="${y + cell / 2 + 4}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.85">${escHtml(shortLabel(labels[i], 11))}</text>`;
        for (let c = 0; c < n; c++) {
          const x = padL + c * cell, cnt = d.matrix[i][c], ratio = cnt / rs;
          const fill = cnt > 0 ? (i === c ? `rgba(70,168,124,${(0.22 + ratio * 0.65).toFixed(2)})` : `rgba(217,91,82,${(0.22 + ratio * 0.65).toFixed(2)})`) : "rgba(148,163,184,0.08)";
          out += `<rect x="${x + 1}" y="${y + 1}" width="${cell - 2}" height="${cell - 2}" rx="5" fill="${fill}" stroke="var(--border)" stroke-width="0.8"/>`;
          if (cnt > 0) out += `<text x="${x + cell / 2}" y="${y + cell / 2 + 4}" text-anchor="middle" font-size="11" fill="currentColor">${cnt}</text>`;
        }
      }
      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${out}</svg>`;
    }

    async _loadLongitudinal() {
      const r = await fetch(`/api/academic/cases/${encodeURIComponent(this.selectedCase)}/longitudinal`); if (!r.ok) return;
      const d = await r.json(), dl = d.deltas || {};
      flashValue(this.host.querySelector("#k5LongCount"), String(d.session_count || 0));
      flashValue(this.host.querySelector("#k5LongDeltaAcc"), dl.accuracy_pct !== null ? `${dl.accuracy_pct >= 0 ? "+" : ""}${dl.accuracy_pct}%` : "—");
      flashValue(this.host.querySelector("#k5LongDeltaRt"), dl.mean_rt_ms !== null ? `${dl.mean_rt_ms >= 0 ? "+" : ""}${dl.mean_rt_ms} ms` : "—");
      flashValue(this.host.querySelector("#k5LongDeltaSnr"), dl.mean_snr_db !== null ? `${dl.mean_snr_db >= 0 ? "+" : ""}${dl.mean_snr_db} dB` : "—");
      const tb = this.host.querySelector("#k5WeeklyBody"); tb.innerHTML = "";
      (d.weekly || []).forEach((w) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${escHtml(w.week)}</td><td>${escHtml(w.session_count)}</td><td>${escHtml(w.total_trials)}</td><td>${w.accuracy_pct !== null ? "%" + escHtml(w.accuracy_pct) : "—"}</td><td>${w.mean_rt_ms !== null ? escHtml(w.mean_rt_ms) + " ms" : "—"}</td><td>${w.mean_snr_db !== null ? escHtml(w.mean_snr_db) + " dB" : "—"}</td>`;
        tb.appendChild(tr);
      });
      const host = this.host.querySelector("#k5LongSvgHost"), ses = d.sessions || [];
      if (!ses.length) { host.innerHTML = '<div class="k5-empty">Boyuna grafik için oturum verisi gerekir.</div>'; return; }
      const W = 600, H = 220, padL = 42, padR = 46, padT = 20, padB = 34, pw = W - padL - padR, ph = H - padT - padB;
      const xOf = (i) => ses.length === 1 ? padL + pw / 2 : padL + (i / (ses.length - 1)) * pw;
      const yA = (p) => padT + (1 - Math.max(0, Math.min(100, p)) / 100) * ph;
      let out = "";
      [0, 50, 100].forEach((p) => { const y = yA(p).toFixed(1); out += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" opacity="0.12"/><text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#46a87c">%${p}</text>`; });
      const pts = [];
      ses.forEach((s, i) => {
        const x = xOf(i).toFixed(1);
        out += `<text x="${x}" y="${H - padB + 14}" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.7">#${i + 1}</text>`;
        if (s.accuracy_pct !== null) pts.push(`${x},${yA(s.accuracy_pct).toFixed(1)}`);
      });
      if (pts.length >= 2) out += `<polyline points="${pts.join(" ")}" fill="none" stroke="#46a87c" stroke-width="2"/>`;
      pts.forEach((p) => { const [x, y] = p.split(","); out += `<circle cx="${x}" cy="${y}" r="4" fill="#46a87c"/>`; });
      host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img">${out}</svg>`;
    }

    async _runRetest() {
      if (!this.retestA || !this.retestB) return;
      const r = await fetch(`/api/academic/retest?session_a=${encodeURIComponent(this.retestA)}&session_b=${encodeURIComponent(this.retestB)}`); if (!r.ok) return;
      const d = await r.json();
      flashValue(this.host.querySelector("#k5RtAccDiff"), d.delta_accuracy_pct !== null ? `${d.delta_accuracy_pct >= 0 ? "+" : ""}${d.delta_accuracy_pct}%` : "—");
      flashValue(this.host.querySelector("#k5RtMsDiff"), d.delta_mean_rt_ms !== null ? `${d.delta_mean_rt_ms >= 0 ? "+" : ""}${d.delta_mean_rt_ms} ms` : "—");
      flashValue(this.host.querySelector("#k5RtCons"), d.item_consistency_pct !== null ? `%${d.item_consistency_pct}` : "—");
      flashValue(this.host.querySelector("#k5RtAgMad"), d.audiogram_mad_db !== null ? `${d.audiogram_mad_db} dB` : "—");
      this.host.querySelector("#k5RetestVerdict").textContent = `${d.reliability_grade}: ${d.verdict}`;
      const tb = this.host.querySelector("#k5RetestSharedBody"); tb.innerHTML = "";
      (d.shared_stimuli || []).forEach((s) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${escHtml(s.stimulus)}</td><td>%${escHtml(s.acc_a)}</td><td>%${escHtml(s.acc_b)}</td><td>${escHtml((s.acc_b - s.acc_a).toFixed(1))}%</td>`;
        tb.appendChild(tr);
      });
    }

    async _loadBep() {
      const qs = this.bepScope ? `?session_id=${encodeURIComponent(this.bepScope)}` : "";
      const r = await fetch(`/api/academic/cases/${encodeURIComponent(this.selectedCase)}/bep${qs}`); if (!r.ok) return;
      const d = await r.json();
      flashValue(this.host.querySelector("#k5BepStage"), d.erber_stage || "—");
      flashValue(this.host.querySelector("#k5BepAcc"), `${d.total_trials} · ${d.accuracy_pct !== null ? "%" + d.accuracy_pct : "—"}`);
      flashValue(this.host.querySelector("#k5BepFatigue"), String(d.fatigue_events || 0));
      this.host.querySelector("#k5BepText").value = d.report_text || "";
    }

    async _loadHomeworkPacks() {
      const r = await fetch("/api/homework/packs"); if (!r.ok) return;
      const packs = (await r.json()).packs || [], host = this.host.querySelector("#k5HwPacksList");
      if (!host) return;
      if (!packs.length) { host.innerHTML = '<div class="k5-empty">Henüz ev ödevi paketi üretilmedi.</div>'; return; }
      host.innerHTML = "";
      packs.slice(0, 8).forEach((p) => {
        const row = document.createElement("div"); row.className = "log-item"; row.style.alignItems = "center";
        row.innerHTML = `<div><div>${escHtml(p.filename)}</div><div style="font-size:11px;color:var(--muted);">${escHtml(p.size_kb)} KB</div></div><a class="btn" href="${escHtml(p.download_url)}" style="text-decoration:none;">İndir</a>`;
        host.appendChild(row);
      });
    }

    async _loadOdy372Archive() {
      const r = await fetch("/api/academic/ody372"); if (!r.ok) return;
      const d = await r.json(), m = d.course_meta || {};
      this.host.querySelector("#k5OdyMetaBox").innerHTML = `<strong>${escHtml(m.title || "ODY372")}</strong><br/>${escHtml(m.course || "")}<br/>Danışman: ${escHtml(m.advisor || "")}`;
      const pills = this.host.querySelector("#k5OdyBatteryPills"); pills.innerHTML = "";
      (m.battery || []).forEach((b) => { const s = document.createElement("span"); s.className = "k5-pill"; s.textContent = b; pills.appendChild(s); });
      const host = this.host.querySelector("#k5OdyFilesHost"); host.innerHTML = "";
      if (!d.files || !d.files.length) { host.innerHTML = `<div class="k5-empty"><code>${escHtml(d.directory)}</code> klasörüne <code>baskent_odyoloji_sunum.html</code> dosyasını koyduğunuzda burada tek tıkla açılır.</div>`; return; }
      d.files.forEach((f) => {
        const row = document.createElement("div"); row.className = "log-item"; row.style.alignItems = "center";
        row.innerHTML = `<div><div>${escHtml(f.name)}</div><div style="font-size:11px;color:var(--muted);">${escHtml(String(f.ext || "").toUpperCase())} · ${escHtml(f.size_kb)} KB</div></div><a class="btn ${f.is_primary_html ? "primary" : ""}" href="${escHtml(f.url)}" target="_blank" rel="noopener" style="text-decoration:none;">Aç</a>`;
        host.appendChild(row);
      });
    }
  }

  global.SudelojiK5Academic = SudelojiK5Academic;
})(window);
