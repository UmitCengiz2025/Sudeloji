(function (global) {
  "use strict";

  const STYLE_ID = "sud-opak-modal-style";
  const ROOT_ID = "sud-opak-modal-root";
  const nativeAlert = typeof global.alert === "function" ? global.alert.bind(global) : null;

  const queue = [];
  let activeItem = null;
  let lastFocused = null;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      :root, [data-theme="panel"] {
        --som-bg: #151c26;
        --som-head: #1c2634;
        --som-foot: #111720;
        --som-ink: #eef4fa;
        --som-muted: #9eb2c7;
        --som-border: #334559;
        --som-input-bg: #0c1118;
        --som-btn-grad: linear-gradient(180deg, #252f3d 0%, #171f2a 54%, #10161f 100%);
        --som-btn-lip: #06090e;
      }
      [data-theme="dark"] {
        --som-bg: #11161f;
        --som-head: #171e2a;
        --som-foot: #0c1017;
        --som-ink: #edf3f9;
        --som-muted: #90a2b6;
        --som-border: #2a374a;
        --som-input-bg: #080c12;
        --som-btn-grad: linear-gradient(180deg, #212936 0%, #141a24 54%, #0d1118 100%);
        --som-btn-lip: #04060a;
      }
      [data-theme="metallic"] {
        --som-bg: #d9e0e8;
        --som-head: #cbd4df;
        --som-foot: #cfd7e1;
        --som-ink: #131c27;
        --som-muted: #425367;
        --som-border: #8b99ab;
        --som-input-bg: #edf1f6;
        --som-btn-grad: linear-gradient(180deg, #e7edf4 0%, #cdd6e1 54%, #b6c2d0 100%);
        --som-btn-lip: #707e90;
      }
      [data-theme="light"], [data-theme="pastel"] {
        --som-bg: #ffffff;
        --som-head: #f1f5f9;
        --som-foot: #f8fafc;
        --som-ink: #16202d;
        --som-muted: #4f6175;
        --som-border: #c2cedc;
        --som-input-bg: #ffffff;
        --som-btn-grad: linear-gradient(180deg, #ffffff 0%, #eef2f7 54%, #dce4ee 100%);
        --som-btn-lip: #96a5b8;
      }

      .som-backdrop {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: rgba(6, 10, 16, 0.92);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
      }
      .som-backdrop.open { display: flex; }

      .som-doc-backdrop {
        position: fixed;
        inset: 0;
        z-index: 100000;
        background: #070c14;
        display: none;
        flex-direction: column;
        padding: 14px 18px;
        opacity: 1;
      }
      .som-doc-backdrop.open { display: flex; }
      .som-doc-shell {
        width: min(1080px, 98vw);
        height: 100%;
        margin: 0 auto;
        background: var(--som-bg);
        color: var(--som-ink);
        border: 1px solid var(--som-border);
        border-radius: 12px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        opacity: 1;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
      }
      .som-doc-frame {
        flex: 1 1 0%;
        width: 100%;
        border: 0;
        background: #ffffff;
      }

      .som-form {
        width: min(500px, 94vw);
        background: var(--som-bg);
        color: var(--som-ink);
        border: 1px solid var(--som-border);
        border-radius: 12px;
        overflow: hidden;
        opacity: 1;
        box-shadow: 0 22px 54px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(255, 255, 255, 0.05);
        font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
        animation: somPopIn 0.14s ease-out;
      }
      @keyframes somPopIn {
        from { opacity: 0; transform: translateY(-6px) scale(0.985); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }

      .som-head {
        background: var(--som-head);
        border-bottom: 1px solid var(--som-border);
        padding: 11px 15px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .som-title-wrap { display: flex; align-items: center; gap: 9px; min-width: 0; }
      .som-led {
        width: 9px; height: 9px; border-radius: 50%; flex: 0 0 auto;
        background: #38bdf8; box-shadow: 0 0 7px rgba(56, 189, 248, 0.9);
      }
      .som-led.warn { background: #e69a68; box-shadow: 0 0 7px rgba(230, 154, 104, 0.9); }
      .som-led.err  { background: #ef4444; box-shadow: 0 0 7px rgba(239, 68, 68, 0.9); }
      .som-led.ok   { background: #22c55e; box-shadow: 0 0 7px rgba(34, 197, 94, 0.9); }

      .som-title {
        margin: 0; font-size: 13.5px; font-weight: 700; letter-spacing: 0.25px;
        color: var(--som-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .som-close {
        width: 28px; height: 28px; border-radius: 7px;
        border: 1px solid var(--som-border); background: var(--som-bg); color: var(--som-muted);
        font-size: 14px; font-weight: 700; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .som-close:hover { border-color: #4aa8c2; color: var(--som-ink); }

      .som-body { padding: 16px 18px; background: var(--som-bg); display: grid; gap: 12px; }
      .som-msg {
        margin: 0; font-size: 13.5px; line-height: 1.56; color: var(--som-ink);
        white-space: pre-line; user-select: text; -webkit-user-select: text;
      }
      .som-input {
        width: 100%; padding: 9px 11px; border-radius: 8px;
        border: 1px solid var(--som-border); background: var(--som-input-bg); color: var(--som-ink);
        font-family: inherit; font-size: 13px; outline: none;
      }
      .som-input:focus { border-color: #4aa8c2; }

      .som-foot {
        background: var(--som-foot); border-top: 1px solid var(--som-border);
        padding: 11px 16px; display: flex; align-items: center; justify-content: flex-end; gap: 9px;
      }
      .som-btn {
        min-width: 92px; padding: 7px 16px; border-radius: 8px;
        font-family: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
        color: var(--som-ink);
        background-image:
          repeating-linear-gradient(0deg, rgba(255,255,255,0.028) 0px, rgba(255,255,255,0.028) 1px, rgba(0,0,0,0.16) 1px, rgba(0,0,0,0.16) 2px),
          var(--som-btn-grad);
        border: 1px solid var(--som-border);
        box-shadow: 0 3px 0 var(--som-btn-lip), 0 5px 10px rgba(0,0,0,0.38), inset 0 1px 0 rgba(255,255,255,0.16);
        transition: transform 0.075s ease, box-shadow 0.075s ease, border-color 0.14s ease, filter 0.14s ease;
      }
      .som-btn:hover {
        border-color: #4aa8c2;
        box-shadow: 0 3px 0 var(--som-btn-lip), 0 6px 12px rgba(0,0,0,0.44), 0 0 0 1px rgba(74,168,194,0.38), inset 0 1px 0 rgba(255,255,255,0.24);
        filter: brightness(1.07);
      }
      .som-btn:active {
        transform: translateY(2.5px);
        box-shadow: 0 0.5px 0 var(--som-btn-lip), 0 1px 3px rgba(0,0,0,0.44), inset 0 2px 7px rgba(0,0,0,0.65);
      }
      .som-btn.primary { border-color: #3d98b0; }
      .som-btn.warn { border-color: #c98055; }
      .som-btn.err { border-color: #c7303c; }
    `;
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureDom() {
    ensureStyles();
    let root = document.getElementById(ROOT_ID);
    if (root) return root;

    root = document.createElement("div");
    root.id = ROOT_ID;
    root.className = "som-backdrop";
    root.innerHTML = `
      <form class="som-form" id="somForm" role="dialog" aria-modal="true" aria-labelledby="somTitle">
        <div class="som-head">
          <div class="som-title-wrap">
            <span class="som-led" id="somLed"></span>
            <h3 class="som-title" id="somTitle">Sudeloji — Bilgilendirme</h3>
          </div>
          <button type="button" class="som-close" id="somCloseBtn" aria-label="Kapat">✕</button>
        </div>
        <div class="som-body">
          <p class="som-msg" id="somMsg"></p>
          <input type="text" class="som-input" id="somInput" style="display:none;" autocomplete="off" />
        </div>
        <div class="som-foot">
          <button type="button" class="som-btn" id="somCancelBtn" style="display:none;">İptal</button>
          <button type="submit" class="som-btn primary" id="somOkBtn">Tamam</button>
        </div>
      </form>
    `;
    document.body.appendChild(root);

    const form = root.querySelector("#somForm");
    const closeBtn = root.querySelector("#somCloseBtn");
    const cancelBtn = root.querySelector("#somCancelBtn");
    const inputEl = root.querySelector("#somInput");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!activeItem) return;
      if (activeItem.kind === "prompt") finishActive(inputEl.value);
      else if (activeItem.kind === "confirm") finishActive(true);
      else finishActive(undefined);
    });

    function cancelActive() {
      if (!activeItem) return;
      if (activeItem.kind === "prompt") finishActive(null);
      else if (activeItem.kind === "confirm") finishActive(false);
      else finishActive(undefined);
    }

    closeBtn.addEventListener("click", cancelActive);
    cancelBtn.addEventListener("click", cancelActive);
    root.addEventListener("click", (e) => { if (e.target === root) cancelActive(); });
    document.addEventListener("keydown", (e) => {
      if (!activeItem) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancelActive(); }
    }, true);

    return root;
  }

  function inferMeta(text) {
    const low = String(text || "").toLowerCase();
    if (/türkpatent|pasif akustik|helmholtz|ar-ge/.test(low)) {
      return { title: "Pasif Akustik Mercek — Ar-Ge Bilgisi", tone: "info" };
    }
    if (/ansi|kalibrasyon|tıbbi|tibbi|tanı|tani|feragat|simülasyon|simulasyon|rehabilitasyon destek/.test(low)) {
      return { title: "Klinik Bilgilendirme & Feragatname", tone: "warn" };
    }
    if (/hata|başarısız|basarisiz|geçersiz|gecersiz|bulunamadı|bulunamadi|engellendi|yetkisiz|uyarı|uyari/.test(low)) {
      return { title: "Sistem Uyarısı", tone: "err" };
    }
    if (/tamamlandı|tamamlandi|kaydedildi|başarılı|basarili|kopyalandı|kopyalandi|hazır|hazir/.test(low)) {
      return { title: "İşlem Tamamlandı", tone: "ok" };
    }
    return { title: "Sudeloji — Bilgilendirme", tone: "info" };
  }

  function finishActive(result) {
    const item = activeItem;
    activeItem = null;
    const root = document.getElementById(ROOT_ID);
    if (root) root.classList.remove("open");
    if (item && typeof item.resolve === "function") {
      try { item.resolve(result); } catch {}
    }
    if (queue.length > 0) openNext();
    else if (lastFocused && typeof lastFocused.focus === "function") {
      try { lastFocused.focus(); } catch {}
      lastFocused = null;
    }
  }

  function openNext() {
    if (activeItem || queue.length === 0) return;
    if (!document.body) {
      document.addEventListener("DOMContentLoaded", openNext, { once: true });
      return;
    }
    activeItem = queue.shift();
    lastFocused = document.activeElement;

    const root = ensureDom();
    const led = root.querySelector("#somLed");
    const titleEl = root.querySelector("#somTitle");
    const msgEl = root.querySelector("#somMsg");
    const inputEl = root.querySelector("#somInput");
    const cancelBtn = root.querySelector("#somCancelBtn");
    const okBtn = root.querySelector("#somOkBtn");

    const inferred = inferMeta(activeItem.message);
    const tone = activeItem.tone || inferred.tone;
    const title = activeItem.title || inferred.title;

    led.className = "som-led" + (tone && tone !== "info" ? ` ${tone}` : "");
    titleEl.textContent = title;
    msgEl.textContent = String(activeItem.message ?? "");

    okBtn.textContent = activeItem.okText || "Tamam";
    okBtn.className = "som-btn " + (tone === "err" ? "err" : (tone === "warn" ? "warn" : "primary"));

    if (activeItem.kind === "confirm" || activeItem.kind === "prompt") {
      cancelBtn.style.display = "inline-flex";
      cancelBtn.textContent = activeItem.cancelText || "İptal";
    } else {
      cancelBtn.style.display = "none";
    }

    if (activeItem.kind === "prompt") {
      inputEl.style.display = "block";
      inputEl.value = activeItem.defaultValue ?? "";
      inputEl.placeholder = activeItem.placeholder || "";
    } else {
      inputEl.style.display = "none";
      inputEl.value = "";
    }

    root.classList.add("open");
    global.requestAnimationFrame(() => {
      if (activeItem && activeItem.kind === "prompt") { inputEl.focus(); inputEl.select(); }
      else okBtn.focus();
    });
  }

  function enqueue(item) {
    return new Promise((resolve) => {
      queue.push({ ...item, resolve });
      openNext();
    });
  }

  function showAlert(message, opts = {}) {
    return enqueue({ kind: "alert", message, title: opts.title, tone: opts.tone, okText: opts.okText || "Tamam" });
  }
  function showConfirm(message, opts = {}) {
    return enqueue({ kind: "confirm", message, title: opts.title || "Onay Gerekli", tone: opts.tone || "warn", okText: opts.okText || "Onayla", cancelText: opts.cancelText || "İptal" });
  }
  function showPrompt(message, opts = {}) {
    return enqueue({ kind: "prompt", message, title: opts.title || "Bilgi Girişi", tone: opts.tone || "info", defaultValue: opts.defaultValue || "", placeholder: opts.placeholder || "", okText: opts.okText || "Kaydet", cancelText: opts.cancelText || "İptal" });
  }

  function openDocument(htmlOrUrl, opts = {}) {
    ensureStyles();
    let bd = document.getElementById("sudOpakDocOverlay");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "sudOpakDocOverlay";
      bd.className = "som-doc-backdrop";
      bd.setAttribute("role", "dialog");
      bd.setAttribute("aria-modal", "true");
      bd.innerHTML = `
        <div class="som-doc-shell">
          <div class="som-head">
            <div class="som-title-wrap">
              <span class="som-led ok"></span>
              <h3 class="som-title" id="somDocTitle">Sudeloji Belge Önizleme</h3>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="som-btn primary" id="somDocPrintBtn" style="min-width:auto;padding:5px 12px;font-size:11.5px;">🖨️ Yazdır / PDF Kaydet</button>
              <button type="button" class="som-close" id="somDocCloseBtn" aria-label="Kapat">✕</button>
            </div>
          </div>
          <iframe id="somDocFrame" class="som-doc-frame" title="Sudeloji Opak Belge Sayfası"></iframe>
        </div>
      `;
      document.body.appendChild(bd);
      bd.querySelector("#somDocCloseBtn").addEventListener("click", () => {
        bd.classList.remove("open");
        const fr = bd.querySelector("#somDocFrame");
        if (fr) { fr.removeAttribute("srcdoc"); fr.src = "about:blank"; }
      });
      bd.querySelector("#somDocPrintBtn").addEventListener("click", () => {
        const fr = bd.querySelector("#somDocFrame");
        try { fr?.contentWindow?.focus(); fr?.contentWindow?.print(); } catch { global.print(); }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && bd.classList.contains("open")) {
          bd.querySelector("#somDocCloseBtn").click();
        }
      });
    }
    const titleEl = bd.querySelector("#somDocTitle");
    const fr = bd.querySelector("#somDocFrame");
    const printBtn = bd.querySelector("#somDocPrintBtn");
    if (titleEl) titleEl.textContent = opts.title || "Sudeloji Belge Önizleme";
    if (printBtn) printBtn.style.display = opts.printable === false ? "none" : "inline-flex";
    if (opts.isUrl) {
      fr.removeAttribute("srcdoc");
      fr.src = String(htmlOrUrl || "about:blank");
    } else {
      fr.removeAttribute("src");
      fr.srcdoc = String(htmlOrUrl || "");
    }
    bd.classList.add("open");
    if (opts.autoPrint) {
      fr.onload = () => {
        try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch {}
        fr.onload = null;
      };
    }
  }

  global.alert = function (message) {
    try { showAlert(message); } catch { if (nativeAlert) nativeAlert(message); }
  };

  global.SudOpakModal = {
    alert: showAlert,
    confirm: showConfirm,
    prompt: showPrompt,
    openDocument,
    close: () => finishActive(undefined),
  };
})(window);
