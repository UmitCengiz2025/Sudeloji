(function (global) {
  "use strict";

  if (global.__sudK1PickerPageV44) return;
  global.__sudK1PickerPageV44 = true;

  const CAT_LABELS = {
    tumu: "Tümü",
    hayvan: "Hayvanlar",
    ev: "Ev İçi",
    gunluk: "Günlük Yaşam",
    doga: "Doğa & Ulaşım",
    acil: "Acil & Uyarı",
    muzik: "Müzik & Ritim",
    aile: "Aile Sesi",
  };

  let labelToCat = new Map();
  let activeCat = "tumu";
  let manifestLoaded = false;

  function normKey(s) {
    return String(s || "")
      .toLocaleLowerCase("tr-TR")
      .replace(/\s+/g, " ")
      .trim();
  }

  async function loadSfxCategoryMap() {
    if (manifestLoaded) return;
    manifestLoaded = true;
    try {
      const r = await fetch("/static/audio/sfx/sfx_archive.json", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      const map = new Map();
      (d.items || []).forEach((it) => {
        if (!it) return;
        const cat = String(it.category || "ev").toLowerCase();
        if (it.label) map.set(normKey(it.label), cat);
        if (it.id) map.set(normKey(it.id), cat);
      });
      labelToCat = map;
      const modal = findPickerBackdrop();
      if (modal) {
        tagItemCategories(modal);
        applyCategoryFilter(modal);
      }
    } catch {}
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = global.getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0.05;
  }

  function findPickerBackdrop() {
    const byId = document.getElementById("csClinModalBackdrop");
    if (byId) {
      return byId.closest(".cs-modal-backdrop") || byId;
    }
    const candidates = Array.from(document.querySelectorAll(".cs-modal-backdrop, [role='dialog'], #childStudioMount > div, body > div"));
    for (const el of candidates) {
      if (el.id === "sudAc40ReportModal") continue;
      const txt = (el.textContent || "").slice(0, 420);
      if (/Odyolog\s*\/\s*AI\s*Hedef\s*Ses/i.test(txt) && el.querySelector('input[type="checkbox"]')) {
        return el.closest(".cs-modal-backdrop") || el;
      }
    }
    return null;
  }

  function findPickerCard(backdrop) {
    if (!backdrop) return null;
    const inner = backdrop.querySelector(".cs-modal, .cs-modal-card, [role='dialog']");
    if (inner && inner !== backdrop) return inner;
    const direct = Array.from(backdrop.children).find((ch) => /Odyolog\s*\/\s*AI\s*Hedef\s*Ses/i.test(ch.textContent || ""));
    return direct || backdrop;
  }

  function findItemGrid(card) {
    if (!card) return null;
    const byId = card.querySelector("#csClinList, #csClinGrid, .cs-clin-grid, .cs-clin-list");
    if (byId) return byId;
    const firstChk = card.querySelector('input[type="checkbox"]');
    if (!firstChk) return null;
    let row = firstChk.parentElement;
    while (row && row.parentElement && row.parentElement !== card) {
      const p = row.parentElement;
      if (p.querySelectorAll('input[type="checkbox"]').length >= 6) {
        return p;
      }
      row = p;
    }
    return null;
  }

  function findCloseButton(card) {
    if (!card) return null;
    return (
      card.querySelector("#csCloseClinBtn, #csClinCancelBtn") ||
      Array.from(card.querySelectorAll("button")).find((b) => /^[✕×x]?\s*Kapat$/i.test((b.textContent || "").trim())) ||
      null
    );
  }

  function getRowLabelText(row) {
    const lblEl = row.querySelector("label, .cs-clin-lbl, .lbl, span");
    let raw = (lblEl?.textContent || row.textContent || "").trim();
    raw = raw.replace(/\bDinlet\b/gi, "").replace(/[▶►]/g, "").replace(/\s+/g, " ").trim();
    return raw;
  }

  function tagItemCategories(backdrop) {
    const card = findPickerCard(backdrop);
    const grid = findItemGrid(card);
    if (!grid) return;

    const counts = { tumu: 0 };
    Array.from(grid.children).forEach((row) => {
      if (!row.querySelector('input[type="checkbox"]')) return;
      row.classList.add("sud-clin-item-card");

      const chk = row.querySelector('input[type="checkbox"]');
      row.classList.toggle("is-checked", Boolean(chk && chk.checked));

      const idAttr = chk?.value || chk?.dataset?.id || row.dataset?.id || "";
      const txt = getRowLabelText(row);
      const cat = labelToCat.get(normKey(idAttr)) || labelToCat.get(normKey(txt)) || "ev";
      row.dataset.sudCat = cat;

      counts.tumu += 1;
      counts[cat] = (counts[cat] || 0) + 1;

      if (!row.querySelector(".sud-clin-cat-tag")) {
        const badge = document.createElement("span");
        badge.className = "sud-clin-cat-tag";
        badge.textContent = CAT_LABELS[cat] || cat;
        const dinletBtn = Array.from(row.querySelectorAll("button"))[0];
        if (dinletBtn && dinletBtn.parentElement === row) {
          row.insertBefore(badge, dinletBtn);
        } else {
          row.appendChild(badge);
        }
      }
    });

    const catBar = card.querySelector("#sudClinCatBarV44");
    if (catBar) {
      catBar.querySelectorAll("[data-sud-cat]").forEach((btn) => {
        const c = btn.dataset.sudCat;
        const n = counts[c] || 0;
        btn.classList.toggle("sud-cat-btn-hidden", !(c === "tumu" || n > 0));
        const cntEl = btn.querySelector(".sud-cat-cnt");
        if (cntEl) cntEl.textContent = String(n);
      });
    }
  }

  function applyCategoryFilter(backdrop) {
    const card = findPickerCard(backdrop);
    const grid = findItemGrid(card);
    if (!grid) return;

    Array.from(grid.children).forEach((row) => {
      if (!row.classList.contains("sud-clin-item-card")) return;
      const cat = row.dataset.sudCat || "ev";
      const hideByCat = activeCat !== "tumu" && cat !== activeCat;
      row.classList.toggle("sud-cat-hidden", hideByCat);
    });
  }

  function syncQueuePreview(backdrop) {
    const card = findPickerCard(backdrop);
    const grid = findItemGrid(card);
    const strip = card?.querySelector("#sudClinQueueStripV44");
    if (!grid || !strip) return;

    const checkedRows = Array.from(grid.children).filter((row) => {
      const chk = row.querySelector('input[type="checkbox"]');
      const on = Boolean(chk && chk.checked);
      row.classList.toggle("is-checked", on);
      return on;
    });

    if (!checkedRows.length) {
      strip.innerHTML = '<span class="sud-q-empty">Henüz ses seçilmedi — yukarıdan hazır paket seçin veya kartları işaretleyin.</span>';
      return;
    }

    const chips = checkedRows.slice(0, 18).map((row, idx) => {
      const txt = getRowLabelText(row);
      const chk = row.querySelector('input[type="checkbox"]');
      const val = (chk?.value || String(idx)).replace(/"/g, "&quot;");
      return `<button type="button" class="sud-q-chip" data-uncheck-idx="${idx}" data-val="${val}" title="Kuyruktan çıkar"><span>${idx + 1}. ${txt}</span><span class="sud-q-x">×</span></button>`;
    }).join("");
    const extra = checkedRows.length > 18 ? `<span class="sud-q-more">+${checkedRows.length - 18} ses daha</span>` : "";
    strip.innerHTML = `<span class="sud-q-lbl">Aktif Kuyruk (${checkedRows.length}):</span>${chips}${extra}`;

    strip.querySelectorAll(".sud-q-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const idx = Number(chip.dataset.uncheckIdx);
        const targetRow = checkedRows[idx];
        const chk = targetRow?.querySelector('input[type="checkbox"]');
        if (chk) {
          chk.click();
          global.setTimeout(() => syncQueuePreview(backdrop), 25);
        }
      });
    });
  }

  function upgradePickerToFullPage(backdrop) {
    if (!backdrop) return;
    const card = findPickerCard(backdrop);
    const grid = findItemGrid(card);
    if (!card || !grid) return;

    backdrop.classList.add("sud-clin-page-backdrop");
    card.classList.add("sud-clin-page-chassis");
    grid.classList.add("sud-clin-page-grid");

    // 1) Ust AC40 Cihaz Bezeli ekle
    if (!card.querySelector("#sudClinBezelV44")) {
      const bezel = document.createElement("div");
      bezel.id = "sudClinBezelV44";
      bezel.className = "sud-clin-bezel";
      bezel.innerHTML = `
        <div class="sud-clin-bezel-l">
          <span class="sud-clin-code">SUDELOJI K1-CLIN</span>
          <span>· ODYOLOG / AI HEDEF SES &amp; GRUP DEĞERLENDİRME SAYFASI</span>
        </div>
        <div class="sud-clin-bezel-r">
          <span class="sud-clin-spec">TAM EKRAN SEÇİM · ÖN DİNLEME · ANLIK DİNLET</span>
          <button type="button" class="sud-clin-back-btn" id="sudClinBackBtnV44">← Oyun Stüdyosuna Dön (ESC)</button>
        </div>
      `;
      card.insertBefore(bezel, card.firstChild);

      bezel.querySelector("#sudClinBackBtnV44").addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        forceClosePicker(backdrop);
      });
    }

    // 2) Kategori Filtre Seridi ekle (arama kutusunun hemen ustune/altina)
    if (!card.querySelector("#sudClinCatBarV44")) {
      const bar = document.createElement("div");
      bar.id = "sudClinCatBarV44";
      bar.className = "sud-clin-cat-bar";
      bar.innerHTML = Object.entries(CAT_LABELS)
        .map(([k, lbl]) => `<button type="button" class="sud-clin-cat-btn${k === activeCat ? " active" : ""}" data-sud-cat="${k}"><span>${lbl}</span><span class="sud-cat-cnt">0</span></button>`)
        .join("");

      grid.parentNode.insertBefore(bar, grid);
      bar.querySelectorAll("[data-sud-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCat = btn.dataset.sudCat || "tumu";
          bar.querySelectorAll("[data-sud-cat]").forEach((x) => x.classList.toggle("active", x === btn));
          applyCategoryFilter(backdrop);
        });
      });
    }

    // 3) Secili Kuyruk Onizleme Seridi + Alt AC40 Gravur Seridi ekle
    if (!card.querySelector("#sudClinQueueStripV44")) {
      const qStrip = document.createElement("div");
      qStrip.id = "sudClinQueueStripV44";
      qStrip.className = "sud-clin-queue-strip";
      const footerEl = Array.from(card.children).slice().reverse().find(
        (ch) => ch !== grid && /Seçili\s*Kuyrukla\s*Başlat/i.test(ch.textContent || "")
      );
      if (footerEl) {
        footerEl.classList.add("sud-clin-page-footer");
        card.insertBefore(qStrip, footerEl);
      } else {
        card.appendChild(qStrip);
      }
    }

    if (!card.querySelector("#sudClinEngraveV44")) {
      const engr = document.createElement("div");
      engr.id = "sudClinEngraveV44";
      engr.className = "sud-clin-engrave";
      engr.innerHTML = `
        <span>SUDELOJI K1-CLIN · Ody. Öğr. Sude CENĞİZ · 2026 · v2.5</span>
        <span>Üretici: Ümit CENGİZ &amp; Gemini NEON</span>
      `;
      card.appendChild(engr);
    }

    // 4) Etkilesim olaylarini bir kez bagla
    if (card.dataset.sudV44Bound !== "1") {
      card.dataset.sudV44Bound = "1";
      card.addEventListener("change", () => syncQueuePreview(backdrop), true);
      card.addEventListener("click", () => {
        global.setTimeout(() => {
          tagItemCategories(backdrop);
          applyCategoryFilter(backdrop);
          syncQueuePreview(backdrop);
        }, 35);
      }, true);
      card.addEventListener("input", () => {
        global.setTimeout(() => {
          tagItemCategories(backdrop);
          applyCategoryFilter(backdrop);
        }, 25);
      }, true);
    }

    tagItemCategories(backdrop);
    applyCategoryFilter(backdrop);
    syncQueuePreview(backdrop);
  }

  // K1 alt sekme cubuguna 3. sayfa tusu ("Odyolog Hedef & Grup Seçici") ekle
  function ensureK1ThirdSubTab() {
    const vc = document.getElementById("view-control");
    if (!vc) return;
    const tabBar = vc.querySelector(":scope > .sud-k1-bottom-tabs, :scope > .k1-subnav, :scope > .subnav, :scope > .sub-tabs");
    if (!tabBar || tabBar.querySelector("#sudK1PickerSubTabV44")) return;

    const btn = document.createElement("button");
    btn.id = "sudK1PickerSubTabV44";
    btn.type = "button";
    btn.className = "btn";
    btn.textContent = "Odyolog Hedef & Grup Seçici";
    btn.title = "Tam ekran Odyolog / AI Hedef Ses & Grup Değerlendirme sayfasını aç";
    btn.addEventListener("click", () => {
      const openBtn = document.getElementById("csClinOpenBtn");
      if (openBtn) {
        openBtn.click();
      } else {
        const pill = Array.from(document.querySelectorAll("#childStudioMount button")).find(
          (b) => /Hedef\s*\/\s*Grup|Odyolog\s*Seçimi/i.test(b.textContent || "")
        );
        if (pill) pill.click();
      }
      global.setTimeout(scanAndSync, 60);
    });
    tabBar.appendChild(btn);
  }

  function isPickerReallyOpen(backdrop) {
    if (!backdrop || !backdrop.isConnected) return false;
    if (backdrop.hidden || backdrop.dataset.sudForcedClosed === "1") return false;
    const inlineDisp = (backdrop.style.display || "").trim().toLowerCase();
    if (inlineDisp === "none") return false;
    const cs = global.getComputedStyle(backdrop);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    return true;
  }

  function syncSubTabActiveState(backdrop) {
    const tabBtn = document.getElementById("sudK1PickerSubTabV44");
    const openNow = Boolean(backdrop && isPickerReallyOpen(backdrop));
    if (backdrop) {
      backdrop.classList.toggle("sud-clin-visible", openNow);
    }
    document.documentElement.toggleAttribute("data-sud-clin-page-open", openNow);
    if (tabBtn) tabBtn.classList.toggle("active", openNow);
  }

  function forceClosePicker(backdrop) {
    if (!backdrop) return;
    const card = findPickerCard(backdrop);
    // Once orijinal iptal / kapat butonunu tetikle (k1_child_studio ic durumunu temizlesin)
    const origClose = card?.querySelector("#csCloseClinBtn, #csClinCancelBtn, .cs-modal-close");
    if (origClose) {
      try { origClose.click(); } catch {}
    }
    // Ardindan kesin kapatma (display:none + sinif temizligi)
    backdrop.dataset.sudForcedClosed = "1";
    backdrop.classList.remove("sud-clin-visible", "open", "is-open", "show", "active");
    backdrop.style.setProperty("display", "none", "important");
    backdrop.hidden = true;
    document.documentElement.removeAttribute("data-sud-clin-page-open");
    const tabBtn = document.getElementById("sudK1PickerSubTabV44");
    if (tabBtn) tabBtn.classList.remove("active");
  }

  function closePickerIfOpen() {
    const backdrop = findPickerBackdrop();
    if (!backdrop || !isPickerReallyOpen(backdrop)) return;
    forceClosePicker(backdrop);
  }

  function scanAndSync() {
    ensureK1ThirdSubTab();
    const backdrop = findPickerBackdrop();
    if (backdrop) {
      upgradePickerToFullPage(backdrop);
      syncSubTabActiveState(backdrop);
    } else {
      syncSubTabActiveState(null);
    }
  }

  function handleUrlSubParam() {
    const params = new URLSearchParams(global.location.search || "");
    if ((params.get("sub") || "").toLowerCase() === "hedef") {
      global.setTimeout(() => {
        const openBtn = document.getElementById("csClinOpenBtn");
        if (openBtn) openBtn.click();
        global.setTimeout(scanAndSync, 80);
      }, 360);
    }
  }

  function init() {
    loadSfxCategoryMap();
    scanAndSync();
    handleUrlSubParam();

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePickerIfOpen();
    });

    // Acma butonlarina tiklaninca forcedClosed kilidini kaldir; baska modula gecince kapat
    document.addEventListener("click", (e) => {
      const tgt = e.target;
      if (tgt?.closest?.("#csClinOpenBtn, #csClinModeBtn, #sudK1PickerSubTabV44")) {
        const bd = findPickerBackdrop();
        if (bd) {
          delete bd.dataset.sudForcedClosed;
          bd.hidden = false;
          bd.style.removeProperty("display");
          bd.classList.add("sud-clin-visible");
        }
      }
      if (tgt?.closest?.("#csCloseClinBtn, #csClinCancelBtn, .cs-modal-close, #csClinStartQueueBtn")) {
        const bd = findPickerBackdrop();
        if (bd) global.setTimeout(() => forceClosePicker(bd), 20);
      }
      if (tgt?.closest?.(".sud-dock-btn-u, .sud-fsb-link[data-tab]")) {
        closePickerIfOpen();
      }
      global.setTimeout(scanAndSync, 45);
      global.setTimeout(scanAndSync, 180);
    }, true);

    // SUD-19: 120 ms debounced tekil SudDomScheduler uzerinden dinle
    if (global.SudDomScheduler) {
      global.SudDomScheduler.register("k1_picker_sync", scanAndSync);
    } else if (typeof global.MutationObserver === "function") {
      let raf = 0;
      const obs = new MutationObserver(() => {
        if (raf) return;
        raf = global.requestAnimationFrame(() => {
          raf = 0;
          scanAndSync();
        });
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "hidden"] });
    }
  }

  function bindPickerNaturalScrollAndSwipe() {
    const attachHorizontalDrag = (container) => {
      if (!container || container.dataset.sudNatDrag === "1") return;
      container.dataset.sudNatDrag = "1";
      let dragging = false, startX = 0, startScrollLeft = 0;

      container.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || container.scrollWidth <= container.clientWidth + 4) return;
        dragging = true;
        startX = e.clientX;
        startScrollLeft = container.scrollLeft;
      });
      global.addEventListener("mousemove", (e) => {
        if (!dragging) return;
        container.scrollLeft = startScrollLeft - (e.clientX - startX);
      });
      global.addEventListener("mouseup", () => { dragging = false; });

      let tDrag = false, tStartX = 0, tStartScroll = 0;
      container.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1 || container.scrollWidth <= container.clientWidth + 4) return;
        tDrag = true; tStartX = e.touches[0].clientX; tStartScroll = container.scrollLeft;
      }, { passive: true });
      container.addEventListener("touchmove", (e) => {
        if (!tDrag || !e.touches || e.touches.length !== 1) return;
        container.scrollLeft = tStartScroll - (e.touches[0].clientX - tStartX);
      }, { passive: true });
      container.addEventListener("touchend", () => { tDrag = false; }, { passive: true });
    };

    const modal = findPickerBackdrop();
    if (!modal) return;
    const catBar = modal.querySelector("#sudClinCatBarV44");
    const qStrip = modal.querySelector("#sudClinQueueStripV44");
    if (catBar) attachHorizontalDrag(catBar);
    if (qStrip) attachHorizontalDrag(qStrip);

    const grid = findItemGrid(findPickerCard(modal));
    if (grid && grid.dataset.sudCatSwipe !== "1") {
      grid.dataset.sudCatSwipe = "1";
      const catKeys = Object.keys(CAT_LABELS);
      let sX = 0, sY = 0, active = false;
      const stepCat = (dir) => {
        const curIdx = Math.max(0, catKeys.indexOf(activeCat));
        const nextKey = catKeys[(curIdx + dir + catKeys.length) % catKeys.length];
        activeCat = nextKey;
        const btn = modal.querySelector(`#sudClinCatBarV44 [data-sud-cat="${nextKey}"]`);
        if (btn) btn.click();
      };
      const done = (ex, ey) => {
        if (!active) return;
        active = false;
        const deltaX = ex - sX;
        const deltaY = ey - sY;
        if (Math.abs(deltaX) <= Math.abs(deltaY) * 1.25) return;
        if (deltaX > 45) stepCat(-1);
        else if (deltaX < -45) stepCat(1);
      };
      grid.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        active = true; sX = e.touches[0].clientX; sY = e.touches[0].clientY;
      }, { passive: true });
      grid.addEventListener("touchend", (e) => {
        if (!e.changedTouches || !e.changedTouches.length) return;
        done(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }, { passive: true });
      grid.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || e.target?.closest?.("input, button, label")) return;
        active = true; sX = e.clientX; sY = e.clientY;
      });
      global.addEventListener("mouseup", (e) => { if (active) done(e.clientX, e.clientY); });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      init();
      global.setTimeout(bindPickerNaturalScrollAndSwipe, 300);
    });
  } else {
    init();
    global.setTimeout(bindPickerNaturalScrollAndSwipe, 300);
  }
  document.addEventListener("click", () => global.setTimeout(bindPickerNaturalScrollAndSwipe, 160), true);
})(window);
