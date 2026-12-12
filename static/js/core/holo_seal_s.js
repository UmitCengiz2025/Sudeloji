(function (global) {
  "use strict";

  let pointerBound = false;
  let pendingEvt = null;
  let rafScheduled = false;

  function ensureStyles() {
    if (document.getElementById("sud-holo-seal-style")) return;
    const st = document.createElement("style");
    st.id = "sud-holo-seal-style";
    st.textContent = `
      .sud-holo-wrap {
        perspective: 720px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        user-select: none;
      }
      .sud-holo-body {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        position: relative;
        cursor: pointer;
        background: transparent;
        transition: transform 0.16s ease-out, filter 0.2s ease;
        will-change: transform;
        filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.44));
      }
      .sud-holo-body:hover {
        filter: drop-shadow(0 3px 10px rgba(56, 189, 248, 0.52));
      }
      .sud-holo-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
        pointer-events: none;
      }
    `;
    document.head.appendChild(st);
  }

  function updateAllSeals(clientX, clientY) {
    const vh = Math.max(1, global.innerHeight);
    document.querySelectorAll(".sud-holo-body").forEach((body) => {
      const rect = body.getBoundingClientRect();
      if (!rect.width || rect.bottom < 0 || rect.top > vh) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (clientX - cx) / Math.max(200, rect.width * 4)));
      const dy = Math.max(-1, Math.min(1, (clientY - cy) / Math.max(200, rect.height * 4)));
      body.style.transform = `rotateX(${(-dy * 12).toFixed(1)}deg) rotateY(${(dx * 12).toFixed(1)}deg)`;
    });
  }

  function bindGlobalPointer() {
    if (pointerBound) return;
    pointerBound = true;
    document.addEventListener("pointermove", (e) => {
      pendingEvt = { x: e.clientX, y: e.clientY };
      if (rafScheduled) return;
      rafScheduled = true;
      global.requestAnimationFrame(() => {
        rafScheduled = false;
        if (pendingEvt && document.visibilityState !== "hidden") {
          updateAllSeals(pendingEvt.x, pendingEvt.y);
        }
      });
    }, { passive: true });
  }

  function createElement(opts = {}) {
    ensureStyles();
    bindGlobalPointer();

    const sizePx = Number(opts.size || 34);
    const tip = opts.tooltip || "Sudeloji · İşitsel Rehabilitasyon ve Odyoloji";

    const wrap = document.createElement("div");
    wrap.className = "sud-holo-wrap" + (opts.className ? ` ${opts.className}` : "");
    wrap.dataset.nxIpucu = tip;
    if (opts.id) wrap.id = opts.id;

    const body = document.createElement("div");
    body.className = "sud-holo-body";
    body.style.width = `${sizePx}px`;
    body.style.height = `${sizePx}px`;

    const img = document.createElement("img");
    img.className = "sud-holo-img";
    img.alt = "Sudeloji Logosu";
    img.src = "/static/img/logo_sudeloji.png?v=logo9";
    img.onerror = () => {
      if (img.dataset.fallbackDone === "1") return;
      img.dataset.fallbackDone = "1";
      img.src = "/static/img/sudeloji_koklea.svg?v=logo9";
    };

    body.appendChild(img);
    wrap.appendChild(body);
    return wrap;
  }

  function mountAuto() {
    document.querySelectorAll("[data-sud-holo]").forEach((host) => {
      if (host.dataset.holoMounted === "1") return;
      host.dataset.holoMounted = "1";
      const size = Number(host.dataset.sudHolo || 38);
      const el = createElement({ size });
      host.innerHTML = "";
      host.appendChild(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAuto);
  } else {
    mountAuto();
  }

  global.SudelojiHoloSeal = { createElement, mountAuto };
})(window);
