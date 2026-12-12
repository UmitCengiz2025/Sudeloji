(function (global) {
  "use strict";

  if (global.__sudEdgeGuardV53) return;
  global.__sudEdgeGuardV53 = true;

  // Varsayilan gorsel tercihler (Kart hareketleri varsayilan KAPALI)
  try {
    const cm = localStorage.getItem("sudeloji_card_motion_v1") === "on" ? "on" : "off";
    document.documentElement.dataset.cardMotion = cm;
    const fs = Number(localStorage.getItem("sudeloji_font_scale_v1") || "100");
    if (fs && fs !== 100) document.documentElement.style.fontSize = `${Math.max(90, Math.min(115, fs))}%`;
    if (localStorage.getItem("sudeloji_high_contrast_v1") === "1") {
      document.documentElement.dataset.highContrast = "1";
    }
  } catch {}

  const DRAWER_SEL = [
    ".sud-edge-unified",
    ".sud-v-drawer",
    ".sud-formal-drawer",
    ".nx-left-drawer",
    ".nx-right-drawer",
    ".nx-top-drawer",
    ".nx-bottom-drawer",
    "#leftDrawer",
    "#rightDrawer",
    "#topDrawer",
    "#bottomDrawer",
    "#maestroDrawer",
    "[data-drawer]",
    "aside[class*='drawer']",
    "aside[id*='maestro' i]",
    "[class*='left-drawer']",
    "[class*='right-drawer']",
    "[class*='maestro-drawer']",
    "[class*='maestro-panel']",
  ].join(", ");

  let lastEdgeTabClickAt = 0;

  function getEdgeTabInfo(node) {
    let el = node && node.nodeType === 1 ? node : node?.parentElement;
    for (let d = 0; d < 4 && el && el !== document.body; d++) {
      const cls = String(el.className || "").toLowerCase();
      const id = String(el.id || "").toLowerCase();
      const txt = (el.textContent || "").trim();
      const isKnownTab =
        /(edge-tab|sud-edge-tab|drawer-handle|drawer-tab|edge-trigger|edge-strip|nx-handle)/.test(cls + " " + id) ||
        el.hasAttribute("data-edge-tab") ||
        el.hasAttribute("data-sud-dr");
      const mTxt = txt.length > 0 && txt.length <= 28
        ? txt.match(/^(?:[⌄⌃^«»‹›<>v\s]*)(üst\s*panel|modüller|kullanıc[ıi]|kullan[ıi]m|maestro\s*ai)(?:[⌄⌃^«»‹›<>v\s]*)$/i)
        : null;
      if (isKnownTab || mTxt) return el;
      el = el.parentElement;
    }
    return null;
  }

  function isEdgeZoneOrDrawer(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest?.(".views")) return false;
    const comb = `${el.className || ""} ${el.id || ""}`.toLowerCase();
    if (/(edge-zone|edge-sensor|hot-zone|hotzone|edge-trigger|edge-strip|edge-tab|sud-edge-tab|dock-sensor|peek-zone|drawer-handle|drawer-tab|nx-handle)/.test(comb)) {
      return true;
    }
    if (/(sud-edge-unified|sud-v-drawer|sud-formal-drawer|nx-left-drawer|nx-right-drawer|nx-top-drawer|nx-bottom-drawer|left-drawer|right-drawer|top-drawer|bottom-drawer|maestro-drawer|maestro-panel|leftdrawer|rightdrawer|topdrawer|bottomdrawer|maestrodrawer|edge-drawer|shell-drawer)/.test(comb)) {
      return true;
    }
    if (el.hasAttribute("data-drawer") || el.hasAttribute("data-edge-zone") || el.hasAttribute("data-edge-sensor") || el.hasAttribute("data-edge-tab")) {
      return true;
    }
    if (el.tagName === "ASIDE" && /drawer|maestro|side|rail|shell|user|acct/i.test(comb)) {
      return true;
    }
    return Boolean(getEdgeTabInfo(el));
  }

  function getDrawerSide(el) {
    if (!el) return "";
    if (el.classList.contains("sud-edge-left") || el.classList.contains("left") || el.dataset.drawer === "left") return "left";
    if (el.classList.contains("sud-edge-right") || el.classList.contains("right") || el.dataset.drawer === "right") return "right";
    if (el.classList.contains("sud-edge-top") || el.classList.contains("top") || el.dataset.drawer === "top") return "top";
    if (el.classList.contains("sud-edge-bottom") || el.classList.contains("bottom") || el.dataset.drawer === "bottom") return "bottom";
    const comb = `${el.className || ""} ${el.id || ""}`.toLowerCase();
    if (/left|kullan|acct|user|formal-drawer/.test(comb)) return "left";
    if (/right|maestro/.test(comb)) return "right";
    if (/top|topbar|header/.test(comb)) return "top";
    if (/bottom|dock/.test(comb)) return "bottom";
    return "";
  }

  function isDrawerPinned(el, side) {
    if (!el) return false;
    if (
      el.classList.contains("pinned") ||
      el.classList.contains("is-pinned") ||
      el.classList.contains("sud-drawer-pinned") ||
      el.dataset.pinned === "1" ||
      el.dataset.pinned === "true" ||
      el.getAttribute("data-pin") === "1"
    ) {
      return true;
    }
    const bCls = `${document.documentElement.className || ""} ${document.body.className || ""}`.toLowerCase();
    if (side && (bCls.includes(`pin-${side}`) || bCls.includes(`pinned-${side}`))) return true;
    const pinBtn = el.querySelector(
      '.sud-dock-pin-u, .sud-v43-dock-pin, .sud-u47-pin, .pin-btn, .nx-pin-btn, [data-pin], [data-action="pin"], button[title*="sabitle" i], button[title*="pin" i], button[aria-label*="sabitle" i], button[aria-label*="pin" i]'
    );
    if (pinBtn) {
      if (
        pinBtn.classList.contains("active") ||
        pinBtn.classList.contains("pinned") ||
        pinBtn.classList.contains("is-pinned") ||
        pinBtn.getAttribute("aria-pressed") === "true" ||
        pinBtn.dataset.pinned === "1"
      ) {
        return true;
      }
    }
    return false;
  }

  function isDrawerOpen(el) {
    if (!el || !el.isConnected) return false;
    if (["open", "is-open", "show", "visible", "expanded"].some((c) => el.classList.contains(c))) return true;
    if (el.getAttribute("data-open") === "1") return true;
    const cs = global.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.05) return false;
    const r = el.getBoundingClientRect();
    const side = getDrawerSide(el);
    if (side === "left") return r.right > 60 && r.width > 120;
    if (side === "right") return r.left < global.innerWidth - 60 && r.width > 120;
    if (side === "top") return r.bottom > 28 && r.height > 32;
    if (side === "bottom") return r.top < global.innerHeight - 28 && r.height > 28;
    return false;
  }

  function closeUnpinnedDrawers() {
    const drawers = Array.from(document.querySelectorAll(DRAWER_SEL)).filter((el) => !el.closest(".views"));
    const sm = global.sudelojiShellMaestro;
    drawers.forEach((dr) => {
      const side = getDrawerSide(dr);
      if (!side) return;
      if (isDrawerPinned(dr, side)) return;
      if (!isDrawerOpen(dr)) return;

      if (sm && typeof sm.closeDrawer === "function") {
        try { sm.closeDrawer(side); } catch {}
      }
      dr.classList.remove("open", "is-open", "show", "visible", "expanded");
      if (dr.getAttribute("data-open") === "1") dr.setAttribute("data-open", "0");
    });
  }

  // SUD-18: Global prototip yamasi olmadan temiz capture-phase koruyucular
  ["mouseenter", "mouseover", "pointerenter", "mouseleave", "mouseout", "pointerleave"].forEach((evName) => {
    document.addEventListener(evName, (e) => {
      const tgt = e.target;
      if (!tgt || tgt.nodeType !== 1) return;
      if (tgt.closest?.(".views")) return;
      if (getEdgeTabInfo(tgt) || isEdgeZoneOrDrawer(tgt)) {
        e.stopImmediatePropagation();
      }
    }, true);
  });

  document.addEventListener("click", (e) => {
    if (global.__sudSwipeShieldUntil && Date.now() < global.__sudSwipeShieldUntil) return;
    const tgt = e.target;
    if (!tgt || tgt.nodeType !== 1) return;
    if (getEdgeTabInfo(tgt)) {
      lastEdgeTabClickAt = Date.now();
      return;
    }
    if (tgt.closest?.(DRAWER_SEL)) return;
    if (Date.now() - lastEdgeTabClickAt > 180) {
      closeUnpinnedDrawers();
    }
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeUnpinnedDrawers();
  }, true);

  global.SudEdgeGuard = { closeUnpinnedDrawers, isDrawerPinned, isDrawerOpen };

  // =========================================================================
  // SUD-19: Tekil 120 ms Debounced DOM MutationObserver Koordinatoru
  // =========================================================================
  const domTasks = new Map();
  let sharedObserver = null;
  let flushTimer = null;
  let silentDepth = 0;

  function flushDomTasks(onlyKey) {
    if (flushTimer) {
      global.clearTimeout(flushTimer);
      flushTimer = null;
    }
    silentDepth += 1;
    try {
      if (onlyKey) {
        const entry = domTasks.get(onlyKey);
        if (entry && typeof entry.fn === "function") {
          try { entry.fn(); } catch {}
        }
      } else {
        domTasks.forEach((entry) => {
          if (entry && typeof entry.fn === "function") {
            try { entry.fn(); } catch {}
          }
        });
      }
    } finally {
      if (sharedObserver) {
        try { sharedObserver.takeRecords(); } catch {}
      }
      silentDepth = Math.max(0, silentDepth - 1);
    }
  }

  function scheduleDomFlush(delayMs) {
    if (silentDepth > 0 || domTasks.size === 0) return;
    if (flushTimer) global.clearTimeout(flushTimer);
    flushTimer = global.setTimeout(() => {
      flushTimer = null;
      flushDomTasks();
    }, typeof delayMs === "number" ? delayMs : 120);
  }

  function ensureSharedObserver() {
    if (sharedObserver || typeof global.MutationObserver !== "function") return;
    const attach = () => {
      if (sharedObserver || !document.body) return;
      sharedObserver = new MutationObserver((records) => {
        if (silentDepth > 0 || !records || !records.length) return;
        scheduleDomFlush(120);
      });
      sharedObserver.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style", "hidden", "data-theme"],
        characterData: true,
      });
    };
    if (document.body) attach();
    else document.addEventListener("DOMContentLoaded", attach, { once: true });
  }

  global.SudDomScheduler = {
    register(key, fn) {
      if (!key || typeof fn !== "function") return;
      domTasks.set(String(key), { fn });
      ensureSharedObserver();
    },
    unregister(key) {
      domTasks.delete(String(key));
    },
    trigger(key, delayMs) {
      if (key && delayMs === 0) {
        flushDomTasks(String(key));
      } else {
        scheduleDomFlush(typeof delayMs === "number" ? delayMs : 120);
      }
    },
    runSilently(fn) {
      if (typeof fn !== "function") return;
      silentDepth += 1;
      try {
        return fn();
      } finally {
        if (sharedObserver) {
          try { sharedObserver.takeRecords(); } catch {}
        }
        silentDepth = Math.max(0, silentDepth - 1);
      }
    },
  };

  // =========================================================================
  // SUD-19: Tekil Deep-Link (?mod= / ?dev=) Koordinatoru
  // =========================================================================
  let deepLinkDone = false;
  let deepLinkInProgress = false;

  function readDeepLinkParams() {
    try {
      const sp = new URLSearchParams(global.location.search || "");
      const mod = (sp.get("mod") || "").trim().toLowerCase();
      const dev = (sp.get("dev") || "").trim().toLowerCase();
      return { mod, dev, hasAny: Boolean(mod || dev) };
    } catch {
      return { mod: "", dev: "", hasAny: false };
    }
  }

  global.SudDeepLink = {
    getParams: readDeepLinkParams,
    isDone: () => deepLinkDone,
    markDone() {
      deepLinkDone = true;
      deepLinkInProgress = false;
    },
    claim() {
      if (deepLinkDone || deepLinkInProgress) return false;
      const p = readDeepLinkParams();
      if (!p.hasAny) {
        deepLinkDone = true;
        return false;
      }
      deepLinkInProgress = true;
      return true;
    },
    release() {
      deepLinkInProgress = false;
    },
  };

  // =========================================================================
  // SUD-22: Birlesik Maestro AI Istemci Yardimcisi (/api/ai/maestro)
  // =========================================================================
  const VALID_ROLES = new Set(["child", "parent", "student", "expert", "admin"]);

  function resolveRole(rawRole) {
    const r = String(rawRole || "").trim().toLowerCase();
    if (VALID_ROLES.has(r)) return r;
    try {
      const s = (sessionStorage.getItem("sudeloji_active_role") || "").trim().toLowerCase();
      if (VALID_ROLES.has(s)) return s;
    } catch {}
    return "expert";
  }

  global.SudMaestroAPI = {
    async ask(opts = {}) {
      const message = String(opts.message ?? opts.question ?? "").trim();
      if (!message) {
        return { ok: false, status: 400, code: "EMPTY_MESSAGE", error: "Boş mesaj gönderilemez.", data: null };
      }
      const context = String(opts.context || opts.current_view || global.location.pathname || "/").trim() || "/";
      const payload = {
        message,
        context,
        role: resolveRole(opts.role),
        allow_tts: Boolean(opts.allow_tts),
        lang: String(opts.lang || global.SudI18n?.getLang?.() || "tr").trim(),
      };
      if (typeof opts.strict_live === "boolean") payload.strict_live = opts.strict_live;
      if (opts.speech_style && typeof opts.speech_style === "object") payload.speech_style = opts.speech_style;
      if (opts.screen_context) payload.screen_context = String(opts.screen_context).slice(0, 120);

      try {
        const resp = await fetch("/api/ai/maestro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        let data = null;
        try { data = await resp.json(); } catch {}
        if (resp.ok && data && data.ok) {
          return { ok: true, status: resp.status, data, error: null, code: null };
        }
        const code = (data && data.code) || ("HTTP_" + resp.status);
        let error = (data && data.error) || ("İstek başarısız oldu (HTTP " + resp.status + ").");
        if (code === "AI_PROVIDER_NOT_CONFIGURED") {
          error = "Canlı AI anahtarı tanımlı değil (GEMINI_API_KEY veya GROQ_API_KEY gerekli).";
        } else if (code === "SCHEMA_VALIDATION_ERROR" && Array.isArray(data?.details) && data.details.length) {
          error += " (" + data.details.map((it) => it.field + ": " + it.issue).join(", ") + ")";
        }
        return { ok: false, status: resp.status, data, error, code };
      } catch {
        return {
          ok: false,
          status: 0,
          data: null,
          code: "NETWORK_ERROR",
          error: "Sunucu bağlantısı kurulamadı. Yerel Flask servisinin çalıştığını doğrulayın.",
        };
      }
    },
  };
})(window);
