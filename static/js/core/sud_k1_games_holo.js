/* ==========================================================================
   SUDELOJI K1 — 3B HOLOGRAM KART MOTORU, GÖRSEL LOBİ & 6 PEDİATRİK OYUN (v62)
   - %100 Gerçek Web Audio + Gerçek Arşiv + Klinik Kayıt (Zero-Mock)
   - Olay Tabanlı 3B Tilt & Gökkuşağı Hologram Yansıması (Boşta %0 CPU)
   - 6 Pediatrik İşitsel Oyun + 7 Kategori Dünyası Hologram Kartı
   ========================================================================== */
(function (global) {
  "use strict";

  const GAMES = [
    {
      id: "explore",
      short: "1. Ses Atlası",
      name: "1. Ses Atlası (Keşfet)",
      ico: "🔍",
      cat: "doga",
      strip: "ÖĞRENME & KEŞİF",
      desc: "Kartlara dokun, gerçek sesleri özgürce dinle ve öğren",
    },
    {
      id: "match",
      short: "2. Eşleştirme",
      name: "2. Hangi Ses Çaldı?",
      ico: "🎯",
      cat: "ev",
      strip: "KLİNİK EŞLEŞTİRME",
      desc: "Sesi dinle, doğru 3B hologram kartını bul ve puan kazan",
    },
    {
      id: "same_diff",
      short: "3. Aynı / Farklı",
      name: "3. Aynı mı, Farklı mı?",
      ico: "⚖️",
      cat: "muzik",
      strip: "İŞİTSEL AYIRT ETME",
      desc: "İki ses peş peşe çalar; aynı mı yoksa farklı mı seç",
    },
    {
      id: "sequence",
      short: "4. Sırayı Yakala",
      name: "4. Sırayı Yakala",
      ico: "🧩",
      cat: "hayvan",
      strip: "İŞİTSEL HAFIZA",
      desc: "Peş peşe çalan 2 veya 3 sesi doğru sırayla işaretle",
    },
    {
      id: "snr_focus",
      short: "5. Gürültüde Bul",
      name: "5. Gürültüde Sesi Bul",
      ico: "🌧️",
      cat: "acil",
      strip: "SNR ODAK EĞİTİMİ",
      desc: "Arka plan gürültüsü (+12/+6/0 dB) içinde hedef sesi yakala",
    },
    {
      id: "rhythm_count",
      short: "6. Ritim Yankısı",
      name: "6. Ritim & Sayı Yankısı",
      ico: "🥁",
      cat: "gunluk",
      strip: "TEMPORAL SAYMA",
      desc: "Davul veya zil kaç kere çaldı? Doğru sayı kartına dokun",
    },
  ];

  const WORLDS = [
    { id: "tumu", name: "Tüm Sesler", ico: "🌍", cat: "doga", strip: "TÜM DÜNYA" },
    { id: "hayvan", name: "Hayvanlar", ico: "🐾", cat: "hayvan", strip: "22+ HAYVAN" },
    { id: "ev", name: "Ev İçi", ico: "🏠", cat: "ev", strip: "EV SESLERİ" },
    { id: "doga", name: "Doğa & Ulaşım", ico: "🚂", cat: "doga", strip: "DIŞ DÜNYA" },
    { id: "muzik", name: "Müzik & Ritim", ico: "🎵", cat: "muzik", strip: "ENSTRÜMAN" },
    { id: "gunluk", name: "Günlük Yaşam", ico: "☀️", cat: "gunluk", strip: "GÜNLÜK" },
    { id: "acil", name: "Acil & Uyarı", ico: "🚨", cat: "acil", strip: "GÜVENLİK" },
  ];

  const CAT_STAMP = {
    hayvan: "🐾", ev: "🏠", doga: "🌿", muzik: "🎵", gunluk: "☀", acil: "🚨", konusma: "🎙",
  };

  function holoCardShell({ cat, topTxt, bottomTxt, bodyHtml, extraClass = "", attrs = "", iconStyle = "5_7" }) {
    return `
      <button type="button" class="sud-holo-card ${extraClass}" data-cat="${cat || "ev"}" data-icon-style="${iconStyle}" ${attrs}>
        <span class="sud-holo-strip top"><span class="sud-holo-strip-txt">• ${topTxt} •</span></span>
        <span class="k1-drag-grip" aria-hidden="true">⋮⋮</span>
        <span class="sud-holo-glare" aria-hidden="true"></span>
        ${bodyHtml}
        <span class="sud-holo-strip bottom"><span class="sud-holo-strip-txt">${bottomTxt}</span></span>
      </button>
    `;
  }

  function itemVisualHtml(it, styleKey) {
    if (global.SudK1IconStyles && typeof global.SudK1IconStyles.renderVisualHtml === "function") {
      return global.SudK1IconStyles.renderVisualHtml(it, styleKey || "5_7");
    }
    if (it.imgUrl) {
      return `<img class="${it.synthAnimal ? "cs-color-icon" : "cs-real-img"}" src="${it.imgUrl}" alt="${it.label}" />`;
    }
    return `<img class="cs-color-icon" src="/static/img/sfx/${encodeURIComponent(it.id)}.svg?v=v81" alt="${it.label}" />`;
  }

  const PHI = 1.61803398875; // Gercek Altin Oran (Dikey Kart: Yukseklik / Genislik = 1.618)

  function layoutGoldenGrid(gridEl) {
    if (!gridEl) return;
    const rect = gridEl.getBoundingClientRect();
    if (rect.width < 60 || rect.height < 60) return;

    const cards = Array.from(gridEl.children).filter((el) => el.matches(".cs-card, .sud-holo-card"));
    const count = cards.length;
    if (!count) return;

    const padX = 28; // 14px sol + 14px sag 3B tilt guvenlik marji
    const padY = 24; // 12px ust + 12px alt 3B tilt guvenlik marji
    const availW = Math.max(120, rect.width - padX);
    const availH = Math.max(120, rect.height - padY);
    const gap = count >= 6 ? 12 : 18;

    // Tum olasi (sutun, satir) kombinasyonlarini dene ve altin oranda EN BUYUK karti sec
    const candidates = [[count, 1]];
    if (count > 2) candidates.push([Math.ceil(count / 2), 2]);
    if (count >= 6) candidates.push([Math.ceil(count / 3), 3]);

    let best = { cols: count, rows: 1, w: 80, h: Math.round(80 * PHI) };
    candidates.forEach(([cols, rows]) => {
      const maxWByW = (availW - (cols - 1) * gap) / cols;
      const maxHByH = (availH - (rows - 1) * gap) / rows;
      const maxWByH = maxHByH / PHI;
      // 0.94 guvenlik carpani: 3B perspektif donusunde kart koselerinin asla tasmamasini garanti eder
      const w = Math.floor(Math.min(maxWByW, maxWByH) * 0.94);
      if (w > best.w) {
        best = { cols, rows, w, h: Math.round(w * PHI) };
      }
    });

    const finalW = Math.max(88, best.w);
    const finalH = Math.round(finalW * PHI);
    gridEl.style.setProperty("--k1-gcols", String(best.cols));
    gridEl.style.setProperty("--k1-grows", String(best.rows));
    gridEl.style.setProperty("--k1-ggap", `${gap}px`);
    gridEl.style.setProperty("--k1-card-w", `${finalW}px`);
    gridEl.style.setProperty("--k1-card-h", `${finalH}px`);
  }

  // Ekran Geneli Fare + Dokunma + Mobil Jiroskop + Manyetik Sensor + Sallama Cirpilma Motoru (Bosta %0 CPU)
  class K1MotionSensorEngine {
    constructor(wrap, onStatusChange) {
      this.wrap = wrap;
      this.onStatusChange = onStatusChange || (() => {});
      this.sensorMode = "pointer"; // pointer | gyro | magnetic
      this.pointerOverrideUntil = 0;
      this.pendingFrame = 0;
      this.lastPoint = null;
      this.lastSensor = null; // { rx, ry, hue, mx, my }
      this.lastShakeTs = 0;
      this.lastAccel = null;
      this.magSensor = null;
      this.gyroBound = false;
      this.magBound = false;
      this.statusText = "Fare / Dokunma";

      this._onDeviceOrientation = this._handleOrientation.bind(this);
      this._onDeviceMotion = this._handleMotion.bind(this);
      this._onAbsoluteOrientation = this._handleAbsoluteOrientation.bind(this);

      this._bindGlobalPointerAndTouch();
    }

    _isK1Visible() {
      return Boolean(this.wrap && this.wrap.offsetParent !== null);
    }

    _scheduleRender() {
      if (this.pendingFrame) return;
      this.pendingFrame = global.requestAnimationFrame(() => {
        this.pendingFrame = 0;
        this._applyFrame();
      });
    }

    _getVisibleCards() {
      if (!this.wrap) return [];
      const list = [];
      this.wrap.querySelectorAll(".cs-card, .sud-holo-card").forEach((el) => {
        if (el.offsetParent !== null) list.push(el);
      });
      return list;
    }

    _applyFrame() {
      if (!this._isK1Visible()) return;
      const cards = this._getVisibleCards();
      if (!cards.length) return;
      if (document.documentElement.dataset.cardMotion !== "on") {
        cards.forEach((card) => {
          card.style.setProperty("--h-rx", "0deg");
          card.style.setProperty("--h-ry", "0deg");
          card.style.setProperty("--h-mouse-x", "50%");
          card.style.setProperty("--h-mouse-y", "50%");
        });
        return;
      }

      const now = Date.now();
      const usePointer = this.sensorMode === "pointer" || now < this.pointerOverrideUntil || !this.lastSensor;

      if (usePointer && this.lastPoint) {
        const { x, y } = this.lastPoint;
        const cx = global.innerWidth * 0.5;
        const cy = global.innerHeight * 0.5;
        const angle = Math.round(((Math.atan2(y - cy, x - cx) * (180 / Math.PI)) + 180 + 360) % 360);
        this.wrap.style.setProperty("--h-hue-rotate", `${angle}deg`);

        // Ekran genelindeki fare/dokunma konumuna gore TUM gorunur kartlar orantili ve tasmadan hareket eder
        cards.forEach((card) => {
          const r = card.getBoundingClientRect();
          if (r.width < 10 || r.height < 10) return;
          const ox = Math.max(-1, Math.min(1, (x - (r.left + r.width * 0.5)) / Math.max(r.width * 0.85, 160)));
          const oy = Math.max(-1, Math.min(1, (y - (r.top + r.height * 0.5)) / Math.max(r.height * 0.85, 160)));
          const rx = (-oy * 7.8).toFixed(2);
          const ry = (ox * 7.8).toFixed(2);
          const mx = (50 + ox * 42).toFixed(1);
          const my = (50 + oy * 42).toFixed(1);
          card.style.setProperty("--h-rx", `${rx}deg`);
          card.style.setProperty("--h-ry", `${ry}deg`);
          card.style.setProperty("--h-mouse-x", `${mx}%`);
          card.style.setProperty("--h-mouse-y", `${my}%`);
        });
        return;
      }

      if (this.lastSensor) {
        const s = this.lastSensor;
        this.wrap.style.setProperty("--h-hue-rotate", `${s.hue}deg`);
        cards.forEach((card) => {
          card.style.setProperty("--h-rx", `${s.rx.toFixed(2)}deg`);
          card.style.setProperty("--h-ry", `${s.ry.toFixed(2)}deg`);
          card.style.setProperty("--h-mouse-x", `${s.mx.toFixed(1)}%`);
          card.style.setProperty("--h-mouse-y", `${s.my.toFixed(1)}%`);
        });
      }
    }

    _bindGlobalPointerAndTouch() {
      const handleGlobalPoint = (x, y, isTouch) => {
        if (!this._isK1Visible()) return;
        this.lastPoint = { x, y };
        if (this.sensorMode !== "pointer") {
          // Dokunma/fare hareketi sensorun onune gecer, sonra sensore geri doner
          this.pointerOverrideUntil = Date.now() + (isTouch ? 1800 : 1200);
        }
        this._scheduleRender();
      };

      global.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        handleGlobalPoint(e.clientX, e.clientY, false);
      }, { passive: true });

      global.addEventListener("pointerdown", (e) => {
        handleGlobalPoint(e.clientX, e.clientY, e.pointerType === "touch");
      }, { passive: true });

      global.addEventListener("touchstart", (e) => {
        if (!e.touches.length) return;
        handleGlobalPoint(e.touches[0].clientX, e.touches[0].clientY, true);
      }, { passive: true });

      global.addEventListener("touchmove", (e) => {
        if (!e.touches.length) return;
        handleGlobalPoint(e.touches[0].clientX, e.touches[0].clientY, true);
      }, { passive: true });
    }

    _handleOrientation(e) {
      if (this.sensorMode !== "gyro") return;
      if (e.beta === null && e.gamma === null) return;
      const beta = Math.max(-45, Math.min(45, (e.beta || 0) - 35));
      const gamma = Math.max(-45, Math.min(45, e.gamma || 0));
      const rx = -(beta / 45) * 8.0;
      const ry = (gamma / 45) * 8.0;
      const hue = Math.round((((e.alpha || 0) + gamma * 2) % 360 + 360) % 360);
      this.lastSensor = { rx, ry, hue, mx: 50 + (gamma / 45) * 42, my: 50 + (beta / 45) * 42 };
      this._scheduleRender();
    }

    _handleMotion(e) {
      if (this.sensorMode !== "gyro") return;
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a || (a.x === null && a.y === null && a.z === null)) return;
      const x = a.x || 0, y = a.y || 0, z = a.z || 0;
      if (this.lastAccel) {
        const delta = Math.abs(x - this.lastAccel.x) + Math.abs(y - this.lastAccel.y) + Math.abs(z - this.lastAccel.z);
        if (delta > 18 && Date.now() - this.lastShakeTs > 700) {
          this.lastShakeTs = Date.now();
          this.triggerShakeFlutter();
        }
      }
      this.lastAccel = { x, y, z };
    }

    _handleAbsoluteOrientation(e) {
      if (this.sensorMode !== "magnetic") return;
      if (e.alpha === null && e.gamma === null) return;
      const heading = Number(e.alpha || 0);
      const rad = heading * Math.PI / 180;
      const rx = Math.sin(rad) * 7.2;
      const ry = Math.cos(rad) * 7.2;
      this.lastSensor = {
        rx,
        ry,
        hue: Math.round((heading % 360 + 360) % 360),
        mx: 50 + Math.cos(rad) * 40,
        my: 50 + Math.sin(rad) * 40,
      };
      this._scheduleRender();
    }

    _stopHardwareSensors() {
      if (this.gyroBound) {
        global.removeEventListener("deviceorientation", this._onDeviceOrientation);
        global.removeEventListener("devicemotion", this._onDeviceMotion);
        this.gyroBound = false;
      }
      if (this.magBound) {
        global.removeEventListener("deviceorientationabsolute", this._onAbsoluteOrientation);
        this.magBound = false;
      }
      if (this.magSensor) {
        try { this.magSensor.stop(); } catch {}
        this.magSensor = null;
      }
    }

    async setMode(mode) {
      const next = ["pointer", "gyro", "magnetic"].includes(mode) ? mode : "pointer";
      this._stopHardwareSensors();
      this.sensorMode = next;
      this.lastSensor = null;

      if (next === "pointer") {
        this.statusText = "Fare / Dokunma";
        this.onStatusChange(this.sensorMode, this.statusText);
        return true;
      }

      if (next === "gyro") {
        // iOS Safari 13+ acik izin istegi
        try {
          if (typeof global.DeviceOrientationEvent?.requestPermission === "function") {
            const p1 = await global.DeviceOrientationEvent.requestPermission();
            if (p1 !== "granted") {
              this.sensorMode = "pointer";
              this.statusText = "Jiroskop izni reddedildi · Fare/Dokunma";
              this.onStatusChange(this.sensorMode, this.statusText);
              return false;
            }
          }
          if (typeof global.DeviceMotionEvent?.requestPermission === "function") {
            await global.DeviceMotionEvent.requestPermission().catch(() => {});
          }
        } catch {}

        if ("DeviceOrientationEvent" in global) {
          global.addEventListener("deviceorientation", this._onDeviceOrientation, { passive: true });
          global.addEventListener("devicemotion", this._onDeviceMotion, { passive: true });
          this.gyroBound = true;
          this.statusText = "Jiroskop + Sallama Aktif";
          this.onStatusChange(this.sensorMode, this.statusText);
          return true;
        }
        this.sensorMode = "pointer";
        this.statusText = "Jiroskop yok · Fare/Dokunma";
        this.onStatusChange(this.sensorMode, this.statusText);
        return false;
      }

      if (next === "magnetic") {
        // 1) Gercek Magnetometer Sensor API (Chromium/Android HTTPS veya localhost)
        if (typeof global.Magnetometer === "function") {
          try {
            const mag = new global.Magnetometer({ frequency: 20 });
            mag.addEventListener("reading", () => {
              if (this.sensorMode !== "magnetic") return;
              const mxVal = mag.x || 0, myVal = mag.y || 0;
              const heading = Math.atan2(myVal, mxVal) * (180 / Math.PI);
              const rad = heading * Math.PI / 180;
              this.lastSensor = {
                rx: Math.sin(rad) * 7.5,
                ry: Math.cos(rad) * 7.5,
                hue: Math.round(((heading + 360) % 360)),
                mx: 50 + Math.cos(rad) * 40,
                my: 50 + Math.sin(rad) * 40,
              };
              this._scheduleRender();
            });
            mag.addEventListener("error", () => {
              this.statusText = "Manyetik izin yok · Dokunma öncelikli";
              this.onStatusChange(this.sensorMode, this.statusText);
            });
            mag.start();
            this.magSensor = mag;
            this.statusText = "Manyetik Sensör (Dokunma öncelikli)";
            this.onStatusChange(this.sensorMode, this.statusText);
            return true;
          } catch {}
        }
        // 2) Gercek pusula / deviceorientationabsolute yedegi
        if ("ondeviceorientationabsolute" in global) {
          global.addEventListener("deviceorientationabsolute", this._onAbsoluteOrientation, { passive: true });
          this.magBound = true;
          this.statusText = "Manyetik Pusula (Dokunma öncelikli)";
          this.onStatusChange(this.sensorMode, this.statusText);
          return true;
        }
        this.statusText = "Manyetik donanım yok · Fare/Dokunma aktif";
        this.onStatusChange(this.sensorMode, this.statusText);
        return false;
      }
      return true;
    }

    triggerShakeFlutter() {
      if (document.documentElement.dataset.cardMotion !== "on") return;
      const cards = this._getVisibleCards();
      cards.forEach((c, idx) => {
        c.classList.remove("holo-shake-flutter");
        void c.offsetWidth;
        c.style.animationDelay = `${idx * 35}ms`;
        c.classList.add("holo-shake-flutter");
        global.setTimeout(() => {
          c.classList.remove("holo-shake-flutter");
          c.style.animationDelay = "";
        }, 720 + idx * 40);
      });
    }
  }

  // Kartlari Fare ve Dokunmatik ile Surukleyip Sira / Yer Degistirme
  function attachCardDragReorder(wrap, onReordered) {
    if (!wrap || wrap.dataset.k1DragBound === "1") return;
    wrap.dataset.k1DragBound = "1";

    let dragCard = null;
    let dragGrid = null;
    let startX = 0, startY = 0;
    let isDragging = false;
    let dropTarget = null;

    const clearVisuals = () => {
      if (dragCard) dragCard.classList.remove("k1-card-dragging");
      if (dropTarget) dropTarget.classList.remove("k1-card-drop-target");
      dragCard = null;
      dragGrid = null;
      dropTarget = null;
      isDragging = false;
    };

    // Yerel tarayici resim suruklemesini engelle (kart surukleme pointercancel yemesin)
    wrap.addEventListener("dragstart", (e) => {
      if (e.target?.closest?.(".cs-card, .sud-holo-card")) e.preventDefault();
    });

    let lastX = 0, lastY = 0;

    wrap.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType !== "touch") return;
      const card = e.target?.closest?.("#csGrid > .cs-card, #k1ExtraStage .k1-ex-grid > .sud-holo-card");
      if (!card) return;
      const grid = card.parentElement;
      if (!grid || grid.classList.contains("locked")) return;
      dragCard = card;
      dragGrid = grid;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      isDragging = false;
    }, { passive: true });

    const findCardUnderPoint = (x, y) => {
      if (!dragGrid) return null;
      const els = typeof document.elementsFromPoint === "function"
        ? document.elementsFromPoint(x, y)
        : [document.elementFromPoint(x, y)].filter(Boolean);
      for (const el of els) {
        const cand = el?.closest?.(".cs-card, .sud-holo-card");
        if (cand && cand !== dragCard && cand.parentElement === dragGrid) return cand;
      }
      // Geometrik yedek (3B perspektif egiminde hit-test saparsa en yakin karti bul)
      for (const ch of Array.from(dragGrid.children)) {
        if (ch === dragCard) continue;
        const r = ch.getBoundingClientRect();
        if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) return ch;
      }
      return null;
    };

    global.addEventListener("pointermove", (e) => {
      if (!dragCard || !dragGrid) return;
      lastX = e.clientX;
      lastY = e.clientY;
      const dist = Math.hypot(lastX - startX, lastY - startY);
      if (!isDragging) {
        if (dist < 12) return;
        isDragging = true;
        dragCard.classList.add("k1-card-dragging");
        global.__k1SuppressCardClickUntil = Date.now() + 600;
      }

      const cand = findCardUnderPoint(lastX, lastY);
      if (dropTarget && dropTarget !== cand) dropTarget.classList.remove("k1-card-drop-target");
      if (cand) {
        dropTarget = cand;
        dropTarget.classList.add("k1-card-drop-target");
      } else {
        dropTarget = null;
      }
    }, { passive: true });

    const finishDrag = (e) => {
      if (!dragCard) return;
      if (e && typeof e.clientX === "number" && (e.clientX || e.clientY)) {
        lastX = e.clientX;
        lastY = e.clientY;
      }
      if (isDragging) {
        global.__k1SuppressCardClickUntil = Date.now() + 380;
        const target = dropTarget || findCardUnderPoint(lastX, lastY);
        if (target && dragGrid && target.parentElement === dragGrid) {
          const children = Array.from(dragGrid.children);
          const fromIdx = children.indexOf(dragCard);
          const toIdx = children.indexOf(target);
          if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
            if (fromIdx < toIdx) dragGrid.insertBefore(dragCard, target.nextSibling);
            else dragGrid.insertBefore(dragCard, target);
            if (typeof onReordered === "function") onReordered(dragGrid);
          }
        }
      }
      clearVisuals();
    };

    global.addEventListener("pointerup", finishDrag, { passive: true });
    global.addEventListener("pointercancel", finishDrag, { passive: true });
  }

  class K1HoloGamesController {
    constructor(studio) {
      this.studio = studio;
      this.wrap = studio.host?.querySelector("#csWrap");
      this.stage = studio.host?.querySelector("#k1ExtraStage");
      this.activeGame = "explore";
      this.lobbyOpen = false;
      this.roundToken = 0;

      // Oyun durumları
      this.sdState = { itemA: null, itemB: null, isSame: false, unlockedAt: 0, locked: true };
      this.seqState = { targets: [], cards: [], pickedIds: [], unlockedAt: 0, locked: true };
      this.snrState = { snrDb: 6, target: null, cards: [], unlockedAt: 0, locked: true };
      this.rhyState = { timbre: "davul", count: 2, unlockedAt: 0, locked: true };

      this.dragMode = false;
      this.motionEngine = new K1MotionSensorEngine(this.wrap, (mode, txt) => {
        const badge = this.wrap?.querySelector("#k1SensorStatusBadge");
        if (badge) badge.textContent = `📡 ${txt}`;
        try { global.SudCommandLcd?.sync?.(); } catch {}
      });

      this._mountGameBar();
      this._mountLobby();
      this._mountQuickPromptChips();
      this._hookFooterButtons();
      this._bindGoldenLayoutObservers();
      attachCardDragReorder(this.wrap, (gridEl) => {
        if (gridEl.id === "csGrid" && Array.isArray(this.studio.currentRoundCards)) {
          const orderIds = Array.from(gridEl.children).map((c) => c.dataset.itemId);
          this.studio.currentRoundCards.sort((a, b) => orderIds.indexOf(a.id) - orderIds.indexOf(b.id));
        }
        this._setPrompt("✋ <strong>Kart sırası güncellendi!</strong> Kartları sürükleyerek istediğin gibi dizebilirsin.", "ok");
      });
      this._syncBadges();
      this.relayoutGoldenCards();

      global.addEventListener("sudeloji:k1-archive-ready", () => {
        this._refreshWorldCounts();
        this._syncBadges();
        this.relayoutGoldenCards();
      });
      global.addEventListener("sudeloji:k1-filter-changed", () => {
        this._syncBadges();
        this._refreshLobbySelection();
        if (this.activeGame !== "explore" && this.activeGame !== "match") {
          this.startActiveExtraRound();
        } else {
          this.relayoutGoldenCards();
        }
      });
      global.addEventListener("sudeloji:k1-style-changed", () => {
        this._refreshLobbySelection();
        if (this.activeGame !== "explore" && this.activeGame !== "match") {
          this.startActiveExtraRound();
        } else {
          this.relayoutGoldenCards();
        }
      });
      global.addEventListener("sudeloji:view-changed", () => {
        global.setTimeout(() => this.relayoutGoldenCards(), 80);
      });
    }

    async setSensorMode(mode) {
      return await this.motionEngine.setMode(mode);
    }

    getSensorMode() {
      return this.motionEngine?.sensorMode || "pointer";
    }

    triggerShakeFlutter() {
      this.motionEngine?.triggerShakeFlutter();
    }

    toggleDragMode(force) {
      this.dragMode = typeof force === "boolean" ? force : !this.dragMode;
      this.wrap?.classList.toggle("k1-drag-mode", this.dragMode);
      if (this.dragMode) {
        this._setPrompt("✋ <strong>Kart Taşıma Modu AÇIK:</strong> Kartları tutup başka bir kartın üzerine bırakarak sırasını değiştir.", "ok");
      } else {
        this._setPrompt("🔍 <strong>Keşif / Oyun Modu:</strong> Kartlara dokunup dinleyebilir veya sürükleyerek yerini değiştirebilirsin.");
      }
      try { global.SudCommandLcd?.sync?.(); } catch {}
    }

    setIconStyle(styleKey) {
      this.studio?.setIconStyle?.(styleKey);
    }

    _mountQuickPromptChips() {
      const shuf = this.wrap?.querySelector("#csShuffleCardsBtn");
      const box = shuf?.parentElement;
      if (!box || box.querySelector("#k1PromptLobbyChip")) return;
      const sensorBadge = document.createElement("span");
      sensorBadge.id = "k1SensorStatusBadge";
      sensorBadge.className = "k1-sensor-badge";
      sensorBadge.textContent = "📡 Fare / Dokunma";
      const lobbyChip = document.createElement("button");
      lobbyChip.type = "button";
      lobbyChip.id = "k1PromptLobbyChip";
      lobbyChip.className = "k1-quick-chip is-lobby";
      lobbyChip.textContent = "🎮 Oyun & Dünya";
      lobbyChip.title = "6 Pediatrik Oyun ve Ses Dünyası Hologram Lobisini Aç";
      lobbyChip.addEventListener("click", () => this.toggleLobby(true));
      box.insertBefore(sensorBadge, shuf);
      box.insertBefore(lobbyChip, shuf);
    }

    _bindGoldenLayoutObservers() {
      const schedule = () => {
        if (this._glRaf) global.cancelAnimationFrame(this._glRaf);
        this._glRaf = global.requestAnimationFrame(() => {
          this._glRaf = 0;
          this.relayoutGoldenCards();
        });
      };

      if (typeof global.ResizeObserver === "function" && this.wrap) {
        this._ro = new global.ResizeObserver(schedule);
        this._ro.observe(this.wrap);
      }
      global.addEventListener("resize", schedule, { passive: true });

      const grid = this.wrap?.querySelector("#csGrid");
      if (typeof global.MutationObserver === "function") {
        this._mo = new global.MutationObserver(schedule);
        if (grid) this._mo.observe(grid, { childList: true });
        if (this.stage) this._mo.observe(this.stage, { childList: true, subtree: false });
      }
    }

    relayoutGoldenCards() {
      if (!this.wrap) return;
      const mainGrid = this.wrap.querySelector("#csGrid");
      if (mainGrid && mainGrid.offsetParent !== null) {
        layoutGoldenGrid(mainGrid);
      }
      this.stage?.querySelectorAll(".k1-ex-grid").forEach((g) => {
        if (g.offsetParent !== null) layoutGoldenGrid(g);
      });
    }

    _getCountForWorld(catId) {
      const all = this.studio._getAllItemsMerged();
      if (catId === "tumu") return all.length;
      return all.filter((x) => x.category === catId).length;
    }

    _mountGameBar() {
      if (!this.wrap || this.wrap.querySelector("#k1GameBar")) return;
      const bar = document.createElement("div");
      bar.id = "k1GameBar";
      const pillsHtml = GAMES.map((g) => `
        <button type="button" class="k1-game-pill ${g.id === this.activeGame ? "active" : ""}" data-k1-g="${g.id}" title="${g.desc}">
          <span>${g.ico}</span><span>${g.short}</span>
        </button>
      `).join("");

      bar.innerHTML = `
        <div class="k1-gb-left">
          <button type="button" id="k1OpenLobbyBtn" class="k1-lobby-btn" title="Oyun ve ses dünyasını 3B hologram kartlardan seç">🎮 Oyun &amp; Dünya Seç</button>
          <button type="button" id="k1WorldChipBtn" class="k1-world-chip" title="Ses kategorisini kartlardan değiştir">🌍 Tüm Sesler</button>
        </div>
        <div class="k1-gb-mid" id="k1GamePillsRow">${pillsHtml}</div>
        <div class="k1-gb-right">
          <button type="button" id="k1ToggleTherapistBtn" class="k1-gear-btn" title="Klasik terapist ayar ve filtre çubuklarını aç/gizle">⚙ Terapist</button>
        </div>
      `;
      this.wrap.insertBefore(bar, this.wrap.firstChild);

      bar.querySelector("#k1OpenLobbyBtn").addEventListener("click", () => this.toggleLobby());
      bar.querySelector("#k1WorldChipBtn").addEventListener("click", () => this.toggleLobby(true));
      bar.querySelector("#k1ToggleTherapistBtn").addEventListener("click", (e) => {
        const isCompact = this.wrap.classList.toggle("k1-compact-bars");
        e.currentTarget.classList.toggle("active", !isCompact);
        e.currentTarget.textContent = isCompact ? "⚙ Terapist" : "✕ Terapist";
      });
      bar.querySelectorAll("[data-k1-g]").forEach((btn) => {
        btn.addEventListener("click", () => this.selectGame(btn.dataset.k1G, { autoStart: true }));
      });
    }

    _mountLobby() {
      if (!this.wrap || this.wrap.querySelector("#k1HoloLobby")) return;
      const lobby = document.createElement("div");
      lobby.id = "k1HoloLobby";
      lobby.setAttribute("role", "dialog");
      lobby.setAttribute("aria-label", "3B Hologram Oyun ve Ses Dünyası Seçimi");

      const gamesHtml = GAMES.map((g) => holoCardShell({
        cat: g.cat,
        topTxt: g.strip,
        bottomTxt: "OYUNU BAŞLAT ★",
        stamp: g.ico,
        extraClass: `k1-lobby-card ${g.id === this.activeGame ? "selected" : ""}`,
        attrs: `data-lobby-game="${g.id}"`,
        bodyHtml: `
          <span class="k1-lc-ico">${g.ico}</span>
          <span class="k1-lc-name">${g.name}</span>
          <span class="k1-lc-desc">${g.desc}</span>
        `,
      })).join("");

      const worldsHtml = WORLDS.map((w) => {
        const cnt = this._getCountForWorld(w.id);
        return holoCardShell({
          cat: w.cat,
          topTxt: w.strip,
          bottomTxt: `${cnt} SES`,
          stamp: w.ico,
          extraClass: `k1-lobby-card k1-world-card ${w.id === this.studio.categoryKey ? "selected" : ""}`,
          attrs: `data-lobby-world="${w.id}"`,
          bodyHtml: `
            <span class="k1-lc-ico">${w.ico}</span>
            <span class="k1-lc-name">${w.name}</span>
            <span class="k1-lc-desc" data-w-cnt="${w.id}">${cnt} kart</span>
          `,
        });
      }).join("");

      lobby.innerHTML = `
        <div class="k1-lobby-head">
          <div class="k1-lobby-title">✨ 3B Hologram Oyun &amp; Ses Dünyası Seçimi</div>
          <div class="k1-ex-pills">
            <span style="font-size:10.5px; color:var(--muted); font-weight:700;">Grup / Stil:</span>
            <button type="button" class="k1-ex-pill ${this.studio.ageKey === "2_4" ? "active" : ""}" data-lobby-age="2_4">2–4 Yaş</button>
            <button type="button" class="k1-ex-pill ${this.studio.ageKey === "5_7" ? "active" : ""}" data-lobby-age="5_7">5–7 Yaş</button>
            <button type="button" class="k1-ex-pill ${this.studio.ageKey === "8_12" ? "active" : ""}" data-lobby-age="8_12">8–12 Yaş</button>
            <button type="button" class="k1-ex-pill ${this.studio.ageKey === "yetiskin" ? "active" : ""}" data-lobby-age="yetiskin">Yetişkin Klinik</button>
            <button type="button" id="k1CloseLobbyBtn" class="cs-modal-close" style="padding:3px 10px; font-size:11px;">✕ Kapat</button>
          </div>
        </div>
        <div class="k1-lobby-sec-lbl"><span>🎮 6 PEDİATRİK İŞİTSEL OYUN (BİR KART SEÇ)</span><span>Gerçek Ses + Klinik Ölçüm</span></div>
        <div class="k1-lobby-games-grid">${gamesHtml}</div>
        <div class="k1-lobby-sec-lbl"><span>🌍 SES DÜNYASI SEÇ (KISIR DÖNGÜSÜZ HAVUZ)</span><span id="k1LobbyTotalLbl">75+ Ses Kartı</span></div>
        <div class="k1-lobby-worlds-grid">${worldsHtml}</div>
      `;

      this.wrap.appendChild(lobby);
      this.lobbyEl = lobby;

      lobby.querySelector("#k1CloseLobbyBtn").addEventListener("click", () => this.toggleLobby(false));

      lobby.querySelectorAll("[data-lobby-game]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.toggleLobby(false);
          this.selectGame(btn.dataset.lobbyGame, { autoStart: true });
        });
      });

      lobby.querySelectorAll("[data-lobby-world]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const catId = btn.dataset.lobbyWorld;
          this.studio._stopAllAudio();
          this.studio.categoryKey = catId;
          this.studio.host?.querySelectorAll("#csCatPills [data-cat]").forEach((x) => {
            x.classList.toggle("active", x.dataset.cat === catId);
          });
          this.studio._renderPreviewCards();
          this._syncBadges();
          this._refreshLobbySelection();
          if (this.activeGame === "explore") {
            const wObj = WORLDS.find((w) => w.id === catId);
            const prompt = this.studio.host?.querySelector("#csPrompt");
            if (prompt && wObj) {
              prompt.innerHTML = `${wObj.ico} <strong>${wObj.name}</strong> dünyası açıldı! Herhangi bir 3B hologram karta dokunup sesini dinle.`;
            }
            this.toggleLobby(false);
          } else if (this.activeGame === "match") {
            this.toggleLobby(false);
            this.studio._startRound();
          } else {
            this.toggleLobby(false);
            this.startActiveExtraRound();
          }
        });
      });

      lobby.querySelectorAll("[data-lobby-age]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ageKey = btn.dataset.lobbyAge;
          const origBtn = this.studio.host?.querySelector(`#csAgePills [data-age="${ageKey}"]`);
          if (origBtn) origBtn.click();
          this._refreshLobbySelection();
        });
      });
    }

    _refreshWorldCounts() {
      if (!this.lobbyEl) return;
      WORLDS.forEach((w) => {
        const cnt = this._getCountForWorld(w.id);
        const desc = this.lobbyEl.querySelector(`[data-w-cnt="${w.id}"]`);
        const card = this.lobbyEl.querySelector(`[data-lobby-world="${w.id}"]`);
        if (desc) desc.textContent = `${cnt} kart`;
        const btm = card?.querySelector(".sud-holo-strip.bottom .sud-holo-strip-txt");
        if (btm) btm.textContent = `${cnt} SES`;
      });
      const tot = this.lobbyEl.querySelector("#k1LobbyTotalLbl");
      if (tot) tot.textContent = `${this._getCountForWorld("tumu")} Toplam Ses Kartı`;
    }

    _refreshLobbySelection() {
      if (!this.lobbyEl) return;
      this.lobbyEl.querySelectorAll("[data-lobby-game]").forEach((el) => {
        el.classList.toggle("selected", el.dataset.lobbyGame === this.activeGame);
      });
      this.lobbyEl.querySelectorAll("[data-lobby-world]").forEach((el) => {
        el.classList.toggle("selected", el.dataset.lobbyWorld === this.studio.categoryKey);
      });
      this.lobbyEl.querySelectorAll("[data-lobby-age]").forEach((el) => {
        el.classList.toggle("active", el.dataset.lobbyAge === this.studio.ageKey);
      });
    }

    _syncBadges() {
      const w = WORLDS.find((x) => x.id === this.studio.categoryKey) || WORLDS[0];
      const cnt = this._getCountForWorld(w.id);
      const chip = this.wrap?.querySelector("#k1WorldChipBtn");
      if (chip) chip.textContent = `${w.ico} ${w.name} (${cnt})`;
      this.wrap?.querySelectorAll("[data-k1-g]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.k1G === this.activeGame);
      });
      const shufBtn = this.wrap?.querySelector("#csShuffleCardsBtn");
      if (shufBtn) shufBtn.style.display = this.activeGame === "explore" ? "inline-flex" : "none";
    }

    toggleLobby(force) {
      if (!this.lobbyEl) return;
      this.lobbyOpen = typeof force === "boolean" ? force : !this.lobbyOpen;
      this._refreshWorldCounts();
      this._refreshLobbySelection();
      this.lobbyEl.classList.toggle("open", this.lobbyOpen);
    }

    _hookFooterButtons() {
      const playBtn = this.wrap?.querySelector("#csPlayBtn");
      const nextBtn = this.wrap?.querySelector("#csBtnNext");
      const replayBtn = this.wrap?.querySelector("#csBtnReplay");
      const stopBtn = this.wrap?.querySelector("#csBtnStop");

      if (playBtn) {
        playBtn.addEventListener("click", (e) => {
          if (this.activeGame !== "explore" && this.activeGame !== "match") {
            e.stopImmediatePropagation();
            this.startActiveExtraRound();
          } else if (this.activeGame === "explore") {
            this.selectGame("match", { autoStart: false });
          }
        }, true);
      }
      if (nextBtn) {
        nextBtn.addEventListener("click", (e) => {
          if (this.activeGame !== "explore" && this.activeGame !== "match") {
            e.stopImmediatePropagation();
            this.startActiveExtraRound();
          }
        }, true);
      }
      if (replayBtn) {
        replayBtn.addEventListener("click", (e) => {
          if (this.activeGame !== "explore" && this.activeGame !== "match") {
            e.stopImmediatePropagation();
            this.replayActiveExtraRound();
          }
        }, true);
      }
      if (stopBtn) {
        stopBtn.addEventListener("click", () => {
          this.roundToken += 1;
        }, true);
      }
    }

    selectGame(gameId, opts = {}) {
      const gObj = GAMES.find((g) => g.id === gameId) || GAMES[0];
      this.activeGame = gObj.id;
      this.roundToken += 1;
      this.studio._stopAllAudio();
      this.wrap.setAttribute("data-k1-game", this.activeGame);
      this._syncBadges();
      this._refreshLobbySelection();

      try {
        global.SudCommandLcd?.setMaestroNote?.(`K1 Çocuk Stüdyosu — ${gObj.name}: ${gObj.desc}.`);
      } catch {}

      const prompt = this.studio.host?.querySelector("#csPrompt");
      const line = this.studio.host?.querySelector("#csFeedbackLine");
      if (line) line.className = "cs-feedback-line";

      if (this.activeGame === "explore") {
        this.studio._renderPreviewCards();
        global.requestAnimationFrame(() => this.relayoutGoldenCards());
        if (prompt) {
          prompt.innerHTML = `🔍 <strong>Ses Atlası (Keşif Modu):</strong> İstediğin 3B hologram karta dokun ve sesini dinle! Yeni kartlar için <strong>🎲 Yeni Kartlar</strong> tuşuna bas.`;
        }
        return;
      }

      if (this.activeGame === "match") {
        if (opts.autoStart) {
          this.studio._startRound();
        } else if (prompt) {
          prompt.innerHTML = `🎯 <strong>Hangi Ses Çaldı?</strong> Başlamak için <strong>Yeni Ses Çal</strong> veya <strong>Kendi Başına Oyna</strong> düğmesine dokun.`;
        }
        global.requestAnimationFrame(() => this.relayoutGoldenCards());
        return;
      }

      // Oyun 3, 4, 5, 6
      this.startActiveExtraRound();
      global.requestAnimationFrame(() => this.relayoutGoldenCards());
    }

    startActiveExtraRound() {
      if (this.activeGame === "same_diff") this._startSameDiffRound();
      else if (this.activeGame === "sequence") this._startSequenceRound();
      else if (this.activeGame === "snr_focus") this._startSnrRound();
      else if (this.activeGame === "rhythm_count") this._startRhythmRound();
    }

    replayActiveExtraRound() {
      if (this.activeGame === "same_diff") this._playSameDiffStimuli();
      else if (this.activeGame === "sequence") this._playSequenceStimuli();
      else if (this.activeGame === "snr_focus") this._playSnrStimulus();
      else if (this.activeGame === "rhythm_count") this._playRhythmStimulus();
    }

    _setPrompt(html, tone = "") {
      const line = this.studio.host?.querySelector("#csFeedbackLine");
      const prompt = this.studio.host?.querySelector("#csPrompt");
      if (line) line.className = `cs-feedback-line ${tone}`.trim();
      if (prompt) prompt.innerHTML = html;
    }

    /* ======================================================================
       OYUN 3: AYNI MI, FARKLI MI? (İşitsel Ayırt Etme)
       ====================================================================== */
    async _startSameDiffRound() {
      const myTok = ++this.roundToken;
      const pool = this.studio._getPool();
      const pair = this.studio._drawFromShuffleBag(pool, 2, "samediff");
      const itemA = pair[0] || pool[0];
      const isSame = Math.random() < 0.5 || pair.length < 2;
      const itemB = isSame ? itemA : (pair[1] || itemA);
      this.sdState = { itemA, itemB, isSame, unlockedAt: 0, locked: true };

      this.stage.innerHTML = `
        <div class="k1-ex-toolbar">
          <div class="k1-sd-slots">
            <span class="k1-sound-orb" id="k1SdOrbA">🔊 1. Ses</span>
            <span style="font-size:13px; color:var(--muted); font-weight:800;">⇄</span>
            <span class="k1-sound-orb" id="k1SdOrbB">🔊 2. Ses</span>
          </div>
          <div class="k1-ex-pills">
            <button type="button" class="k1-ex-pill" id="k1SdReplayBtn">↺ İki Sesi Tekrar Dinle</button>
            <button type="button" class="k1-ex-pill active" id="k1SdNextBtn">Sonraki Soru ⏭</button>
          </div>
        </div>
        <div class="k1-ex-grid cols-2 locked" id="k1SdGrid">
          ${holoCardShell({
            cat: "hayvan",
            topTxt: "İŞİTSEL AYIRT ETME",
            bottomTxt: "İKİ SES BİRBİRİNİN AYNISI ★",
            stamp: "=",
            attrs: `data-sd-ans="same"`,
            bodyHtml: `
              <span class="k1-big-choice-ico">✅</span>
              <span class="k1-big-choice-title">AYNI SESLER</span>
              <span class="k1-big-choice-sub">1. ve 2. ses aynı kaynaktan geldi</span>
            `,
          })}
          ${holoCardShell({
            cat: "muzik",
            topTxt: "İŞİTSEL AYIRT ETME",
            bottomTxt: "İKİ FARKLI SES ÇALDI ★",
            stamp: "≠",
            attrs: `data-sd-ans="diff"`,
            bodyHtml: `
              <span class="k1-big-choice-ico">🔀</span>
              <span class="k1-big-choice-title">FARKLI SESLER</span>
              <span class="k1-big-choice-sub">1. ve 2. ses birbirinden farklıydı</span>
            `,
          })}
        </div>
      `;

      this.stage.querySelector("#k1SdReplayBtn").addEventListener("click", () => this._playSameDiffStimuli());
      this.stage.querySelector("#k1SdNextBtn").addEventListener("click", () => this._startSameDiffRound());
      this.stage.querySelectorAll("[data-sd-ans]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (this.dragMode || global.__k1SuppressCardClickUntil > Date.now()) return;
          this._handleSameDiffAnswer(btn.dataset.sdAns === "same", btn);
        });
      });

      await this._playSameDiffStimuli(myTok);
    }

    async _playSameDiffStimuli(expectedTok) {
      const tok = expectedTok || ++this.roundToken;
      const st = this.sdState;
      if (!st.itemA || !st.itemB) return;
      const grid = this.stage.querySelector("#k1SdGrid");
      const orbA = this.stage.querySelector("#k1SdOrbA");
      const orbB = this.stage.querySelector("#k1SdOrbB");
      if (grid) grid.classList.add("locked");
      st.locked = true;

      this._setPrompt("⚖️ <strong>1. Ses</strong> çalınıyor... Dikkatle dinle!");
      if (orbA) orbA.classList.add("speaking");
      await this.studio._playItemSound(st.itemA, 0);
      if (orbA) orbA.classList.remove("speaking");
      if (tok !== this.roundToken) return;

      await new Promise((r) => global.setTimeout(r, 480));
      if (tok !== this.roundToken) return;

      this._setPrompt("⚖️ Şimdi <strong>2. Ses</strong> çalınıyor...");
      if (orbB) orbB.classList.add("speaking");
      await this.studio._playItemSound(st.itemB, 0);
      if (orbB) orbB.classList.remove("speaking");
      if (tok !== this.roundToken) return;

      st.locked = false;
      st.unlockedAt = performance.now();
      if (grid) grid.classList.remove("locked");
      this._setPrompt("⚖️ İki ses <strong>AYNI</strong> mıydı yoksa <strong>FARKLI</strong> mıydı? Doğru hologram karta dokun!");
      const repBtn = this.wrap?.querySelector("#csBtnReplay");
      if (repBtn) repBtn.disabled = false;
    }

    async _handleSameDiffAnswer(choseSame, btnEl) {
      const st = this.sdState;
      if (st.locked || !st.unlockedAt) return;
      st.locked = true;
      const rtMs = Math.max(80, Math.round(performance.now() - st.unlockedAt));
      st.unlockedAt = 0;
      const ok = choseSame === st.isSame;
      const grid = this.stage.querySelector("#k1SdGrid");
      if (grid) grid.classList.add("locked");
      btnEl.classList.add(ok ? "hit" : "miss");

      await this.studio.recordExternalTrial({
        gameId: "same_diff",
        targetId: st.isSame ? `same_${st.itemA.id}` : `diff_${st.itemA.id}_${st.itemB.id}`,
        targetLabel: st.isSame ? `Aynı (${st.itemA.label})` : `Farklı (${st.itemA.label} / ${st.itemB.label})`,
        selectedId: choseSame ? "same" : "diff",
        selectedLabel: choseSame ? "Aynı" : "Farklı",
        ok,
        rtMs,
        category: st.itemA.category,
      });

      const detail = st.isSame
        ? `İkisi de <strong>${st.itemA.label}</strong> sesiydi!`
        : `1. ses <strong>${st.itemA.label}</strong>, 2. ses <strong>${st.itemB.label}</strong> idi!`;
      this._setPrompt(
        ok ? `🎉 Harika! Doğru bildin! ${detail} (${rtMs} ms)` : `💡 Çok yaklaştın! ${detail}`,
        ok ? "ok" : "miss"
      );

      const tok = this.studio.playToken;
      if (ok) await this.studio._playCheerEffect(tok);
      await this.studio._speakFeedback(
        ok ? "Bravo! İki sesi çok güzel ayırt ettin!" : "Güzel deneme, hadi yeni bir çift dinleyelim!",
        ok ? "k1_sd_ok" : "k1_sd_miss",
        ok ? "cheer" : "gentle"
      );
    }

    /* ======================================================================
       OYUN 4: SIRAYI YAKALA (İşitsel Hafıza / Sıralama)
       ====================================================================== */
    async _startSequenceRound() {
      const myTok = ++this.roundToken;
      const pool = this.studio._getPool();
      const seqLen = (this.studio.ageKey === "8_12" || this.studio.ageKey === "yetiskin") ? 3 : 2;
      const cardCount = (this.studio.ageKey === "8_12" || this.studio.ageKey === "yetiskin") ? 6 : 4;
      const drawn = this.studio._drawFromShuffleBag(pool, Math.max(cardCount, seqLen), "sequence");
      const targets = drawn.slice(0, Math.min(seqLen, drawn.length));
      const cards = [...drawn.slice(0, Math.min(cardCount, drawn.length))].sort(() => Math.random() - 0.5);

      this.seqState = { targets, cards, pickedIds: [], unlockedAt: 0, locked: true };

      const stKey = this.studio.iconStyle || this.studio.ageKey || "5_7";
      const isAdult = stKey === "yetiskin";
      const gridCls = cards.length > 4 ? "grid-3x2" : "grid-2x2";
      const cardsHtml = cards.map((it) => {
        const cat = it.category || "ev";
        const freqTxt = global.SudK1IconStyles?.getFreqBand?.(it) || "";
        return holoCardShell({
          cat,
          iconStyle: stKey,
          topTxt: isAdult ? `${(it.sub || "SES").toUpperCase()} • ${freqTxt}` : `${(it.sub || "SES").toUpperCase()} • SIRA OYUNU`,
          bottomTxt: isAdult ? "SIRAYLA SEÇ" : "SIRAYLA DOKUN ★",
          stamp: isAdult ? "SEQ" : (CAT_STAMP[cat] || "★"),
          attrs: `data-seq-id="${it.id}"`,
          bodyHtml: `
            <span class="cs-visual-box cs-holo-orb">${itemVisualHtml(it, stKey)}</span>
            <span class="cs-lbl">${it.label}</span>
            <span class="cs-sub">${isAdult ? freqTxt : (it.sub || "")}</span>
          `,
        });
      }).join("");

      const orbsHtml = targets.map((_, idx) => `<span class="k1-sound-orb" id="k1SeqOrb${idx}">🔊 ${idx + 1}. Ses</span>`).join("");

      this.stage.innerHTML = `
        <div class="k1-ex-toolbar">
          <div class="k1-sd-slots">${orbsHtml}</div>
          <div class="k1-ex-pills">
            <button type="button" class="k1-ex-pill" id="k1SeqReplayBtn">↺ Sırayı Tekrar Çal</button>
            <button type="button" class="k1-ex-pill active" id="k1SeqNextBtn">Yeni Sıra ⏭</button>
          </div>
        </div>
        <div class="k1-ex-grid ${gridCls} locked" id="k1SeqGrid">${cardsHtml}</div>
      `;

      this.stage.querySelector("#k1SeqReplayBtn").addEventListener("click", () => this._playSequenceStimuli());
      this.stage.querySelector("#k1SeqNextBtn").addEventListener("click", () => this._startSequenceRound());
      this.stage.querySelectorAll("[data-seq-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (this.dragMode || global.__k1SuppressCardClickUntil > Date.now()) return;
          this._handleSequencePick(btn.dataset.seqId, btn);
        });
      });

      await this._playSequenceStimuli(myTok);
    }

    async _playSequenceStimuli(expectedTok) {
      const tok = expectedTok || ++this.roundToken;
      const st = this.seqState;
      const grid = this.stage.querySelector("#k1SeqGrid");
      if (grid) {
        grid.classList.add("locked");
        grid.querySelectorAll(".k1-seq-badge").forEach((b) => b.remove());
        grid.querySelectorAll(".hit, .miss").forEach((c) => c.classList.remove("hit", "miss"));
      }
      st.pickedIds = [];
      st.locked = true;

      for (let i = 0; i < st.targets.length; i++) {
        if (tok !== this.roundToken) return;
        const orb = this.stage.querySelector(`#k1SeqOrb${i}`);
        this._setPrompt(`🧩 <strong>${i + 1}. Ses</strong> çalınıyor... Sırayı aklında tut!`);
        if (orb) orb.classList.add("speaking");
        await this.studio._playItemSound(st.targets[i], 0);
        if (orb) orb.classList.remove("speaking");
        if (tok !== this.roundToken) return;
        if (i < st.targets.length - 1) await new Promise((r) => global.setTimeout(r, 420));
      }

      if (tok !== this.roundToken) return;
      st.locked = false;
      st.unlockedAt = performance.now();
      if (grid) grid.classList.remove("locked");
      this._setPrompt(`🧩 Şimdi duyduğun <strong>${st.targets.length} sesi sırasıyla</strong> kartlardan seç! (Önce 1. ses)`);
      const repBtn = this.wrap?.querySelector("#csBtnReplay");
      if (repBtn) repBtn.disabled = false;
    }

    async _handleSequencePick(pickedId, btnEl) {
      const st = this.seqState;
      if (st.locked || !st.unlockedAt) return;
      const stepIdx = st.pickedIds.length;
      const expected = st.targets[stepIdx];
      if (!expected) return;

      st.pickedIds.push(pickedId);
      const badge = document.createElement("span");
      badge.className = "k1-seq-badge";
      badge.textContent = String(stepIdx + 1);
      btnEl.appendChild(badge);

      const stepOk = pickedId === expected.id;
      if (!stepOk) {
        st.locked = true;
        const rtMs = Math.max(80, Math.round(performance.now() - st.unlockedAt));
        btnEl.classList.add("miss");
        this.stage.querySelector("#k1SeqGrid")?.classList.add("locked");
        const orderStr = st.targets.map((t, i) => `${i + 1}. ${t.label}`).join(" → ");
        this._setPrompt(`💡 Sıra biraz karıştı! Doğru sıra: <strong>${orderStr}</strong>`, "miss");
        await this.studio.recordExternalTrial({
          gameId: "sequence",
          targetId: st.targets.map((x) => x.id).join("+"),
          targetLabel: orderStr,
          selectedId: st.pickedIds.join("+"),
          selectedLabel: pickedId,
          ok: false,
          rtMs,
          category: expected.category,
        });
        await this.studio._speakFeedback("Çok yaklaştın, tekrar dinleyip sırayı yakalayabilirsin!", "k1_seq_miss", "gentle");
        return;
      }

      btnEl.classList.add("hit");
      if (st.pickedIds.length < st.targets.length) {
        this._setPrompt(`✅ ${stepIdx + 1}. ses doğru! Şimdi <strong>${stepIdx + 2}. sese</strong> dokun!`, "ok");
        return;
      }

      // Tüm sıra doğru!
      st.locked = true;
      const rtMs = Math.max(80, Math.round(performance.now() - st.unlockedAt));
      this.stage.querySelector("#k1SeqGrid")?.classList.add("locked");
      const orderStr = st.targets.map((t, i) => `${i + 1}. ${t.label}`).join(" → ");
      this._setPrompt(`🎉 Süpersin! Tüm sırayı tam bildin: <strong>${orderStr}</strong> (${rtMs} ms)`, "ok");

      await this.studio.recordExternalTrial({
        gameId: "sequence",
        targetId: st.targets.map((x) => x.id).join("+"),
        targetLabel: orderStr,
        selectedId: st.pickedIds.join("+"),
        selectedLabel: orderStr,
        ok: true,
        rtMs,
        category: st.targets[0]?.category,
      });

      const tok = this.studio.playToken;
      await this.studio._playCheerEffect(tok);
      await this.studio._speakFeedback("Harika hafıza! Bütün sesleri tam sırasıyla bildin!", "k1_seq_ok", "cheer");
    }

    /* ======================================================================
       OYUN 5: GÜRÜLTÜDE SESİ BUL (SNR Odak Eğitimi — Gerçek Pembe Gürültü)
       ====================================================================== */
    async _startSnrRound() {
      const myTok = ++this.roundToken;
      const pool = this.studio._getPool();
      const cardCount = this.studio.ageKey === "2_4" ? 2 : ((this.studio.ageKey === "8_12" || this.studio.ageKey === "yetiskin") ? 6 : 4);
      const cards = this.studio._drawFromShuffleBag(pool, Math.min(cardCount, pool.length), "snr");
      const target = cards[Math.floor(Math.random() * cards.length)] || pool[0];
      this.snrState.target = target;
      this.snrState.cards = cards;
      this.snrState.unlockedAt = 0;
      this.snrState.locked = true;

      const stKey = this.studio.iconStyle || this.studio.ageKey || "5_7";
      const isAdult = stKey === "yetiskin";
      const gridCls = cards.length <= 2 ? "cols-2" : (cards.length > 4 ? "grid-3x2" : "grid-2x2");
      const cardsHtml = cards.map((it) => {
        const cat = it.category || "ev";
        const freqTxt = global.SudK1IconStyles?.getFreqBand?.(it) || "";
        return holoCardShell({
          cat,
          iconStyle: stKey,
          topTxt: `SNR ${this.snrState.snrDb >= 0 ? "+" : ""}${this.snrState.snrDb} dB • ODAK`,
          bottomTxt: isAdult ? `SNR HEDEF · ${freqTxt}` : "GÜRÜLTÜDE YAKALA ★",
          stamp: isAdult ? "SNR" : (CAT_STAMP[cat] || "★"),
          attrs: `data-snr-id="${it.id}"`,
          bodyHtml: `
            <span class="cs-visual-box cs-holo-orb">${itemVisualHtml(it, stKey)}</span>
            <span class="cs-lbl">${it.label}</span>
            <span class="cs-sub">${isAdult ? freqTxt : (it.sub || "")}</span>
          `,
        });
      }).join("");

      this.stage.innerHTML = `
        <div class="k1-ex-toolbar">
          <div class="k1-ex-pills">
            <span style="font-weight:800; color:var(--ink);">🌧️ Arka Plan Gürültüsü (SNR):</span>
            <button type="button" class="k1-ex-pill ${this.snrState.snrDb === 12 ? "active" : ""}" data-snr-lvl="12">+12 dB Kolay</button>
            <button type="button" class="k1-ex-pill ${this.snrState.snrDb === 6 ? "active" : ""}" data-snr-lvl="6">+6 dB Orta</button>
            <button type="button" class="k1-ex-pill ${this.snrState.snrDb === 0 ? "active" : ""}" data-snr-lvl="0">0 dB Zor</button>
          </div>
          <div class="k1-ex-pills">
            <button type="button" class="k1-ex-pill" id="k1SnrReplayBtn">↺ Gürültüde Tekrar Çal</button>
            <button type="button" class="k1-ex-pill active" id="k1SnrNextBtn">Yeni Ses ⏭</button>
          </div>
        </div>
        <div class="k1-ex-grid ${gridCls} locked" id="k1SnrGrid">${cardsHtml}</div>
      `;

      this.stage.querySelectorAll("[data-snr-lvl]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.snrState.snrDb = Number(btn.dataset.snrLvl);
          this._startSnrRound();
        });
      });
      this.stage.querySelector("#k1SnrReplayBtn").addEventListener("click", () => this._playSnrStimulus());
      this.stage.querySelector("#k1SnrNextBtn").addEventListener("click", () => this._startSnrRound());
      this.stage.querySelectorAll("[data-snr-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (this.dragMode || global.__k1SuppressCardClickUntil > Date.now()) return;
          this._handleSnrPick(btn.dataset.snrId, btn);
        });
      });

      await this._playSnrStimulus(myTok);
    }

    async _playSnrStimulus(expectedTok) {
      const tok = expectedTok || ++this.roundToken;
      const st = this.snrState;
      if (!st.target) return;
      const grid = this.stage.querySelector("#k1SnrGrid");
      if (grid) grid.classList.add("locked");
      st.locked = true;

      this._setPrompt(`🌧️ <strong>SNR ${st.snrDb >= 0 ? "+" : ""}${st.snrDb} dB</strong> arka plan gürültüsünde hedef ses çalınıyor... Dikkatle odaklan!`);
      await this.studio.playItemWithNoise(st.target, st.snrDb);
      if (tok !== this.roundToken) return;

      st.locked = false;
      st.unlockedAt = performance.now();
      if (grid) grid.classList.remove("locked");
      this._setPrompt("🌧️ Gürültünün içindeki <strong>gizli ses hangisiydi?</strong> Doğru 3B hologram karta dokun!");
      const repBtn = this.wrap?.querySelector("#csBtnReplay");
      if (repBtn) repBtn.disabled = false;
    }

    async _handleSnrPick(pickedId, btnEl) {
      const st = this.snrState;
      if (st.locked || !st.unlockedAt || !st.target) return;
      st.locked = true;
      const rtMs = Math.max(80, Math.round(performance.now() - st.unlockedAt));
      st.unlockedAt = 0;
      const ok = pickedId === st.target.id;
      this.stage.querySelector("#k1SnrGrid")?.classList.add("locked");
      btnEl.classList.add(ok ? "hit" : "miss");

      const pickedObj = st.cards.find((x) => x.id === pickedId) || { id: pickedId, label: pickedId };
      await this.studio.recordExternalTrial({
        gameId: `snr_${st.snrDb}dB`,
        targetId: st.target.id,
        targetLabel: `${st.target.label} (${st.snrDb} dB SNR)`,
        selectedId: pickedObj.id,
        selectedLabel: pickedObj.label,
        ok,
        rtMs,
        category: st.target.category,
      });

      this._setPrompt(
        ok
          ? `🎉 Müthiş odak! Gürültüde <strong>${st.target.label}</strong> sesini yakaladın! (${rtMs} ms)`
          : `💡 Gürültü biraz zorluydu! Gizli ses <strong>${st.target.label}</strong> idi.`,
        ok ? "ok" : "miss"
      );
      const tok = this.studio.playToken;
      if (ok) await this.studio._playCheerEffect(tok);
      await this.studio._speakFeedback(
        ok ? `Harika odaklandın! Gürültünün içinden ${st.target.label} sesini hemen buldun!` : `Azıcık karıştı, çalan ${st.target.label} sesiydi.`,
        ok ? "k1_snr_ok" : "k1_snr_miss",
        ok ? "cheer" : "gentle"
      );
    }

    /* ======================================================================
       OYUN 6: RİTİM & SAYI YANKISI (İşitsel Temporal Sayma — 1..4 Vuruş)
       ====================================================================== */
    async _startRhythmRound() {
      const myTok = ++this.roundToken;
      const prev = this.rhyState.count;
      let count = 1 + Math.floor(Math.random() * 4);
      if (count === prev) count = (count % 4) + 1;
      this.rhyState.count = count;
      this.rhyState.unlockedAt = 0;
      this.rhyState.locked = true;

      const timbreName = this.rhyState.timbre === "zil" ? "Zil" : "Davul";
      const numCards = [1, 2, 3, 4].map((n) => {
        const cats = ["doga", "hayvan", "muzik", "gunluk"];
        const dots = Array.from({ length: n }, () => `<span class="k1-rhythm-dot"></span>`).join("");
        return holoCardShell({
          cat: cats[n - 1],
          topTxt: `RİTİM SAYACI • ${timbreName.toUpperCase()}`,
          bottomTxt: `${n} VURUŞ SEÇ ★`,
          stamp: String(n),
          attrs: `data-rhy-n="${n}"`,
          bodyHtml: `
            <span class="k1-big-choice-ico" style="font-weight:900;">${n}</span>
            <span class="k1-big-choice-title">${n} Kere</span>
            <div class="k1-rhythm-dots">${dots}</div>
          `,
        });
      }).join("");

      this.stage.innerHTML = `
        <div class="k1-ex-toolbar">
          <div class="k1-ex-pills">
            <span style="font-weight:800; color:var(--ink);">🥁 Enstrüman:</span>
            <button type="button" class="k1-ex-pill ${this.rhyState.timbre === "davul" ? "active" : ""}" data-rhy-t="davul">🥁 Davul</button>
            <button type="button" class="k1-ex-pill ${this.rhyState.timbre === "zil" ? "active" : ""}" data-rhy-t="zil">🔔 Zil</button>
            <div class="k1-beat-pulse" id="k1BeatLeds" style="margin-left:8px;">
              <span class="k1-beat-led" data-bl="0"></span>
              <span class="k1-beat-led" data-bl="1"></span>
              <span class="k1-beat-led" data-bl="2"></span>
              <span class="k1-beat-led" data-bl="3"></span>
            </div>
          </div>
          <div class="k1-ex-pills">
            <button type="button" class="k1-ex-pill" id="k1RhyReplayBtn">↺ Ritmi Tekrar Çal</button>
            <button type="button" class="k1-ex-pill active" id="k1RhyNextBtn">Yeni Ritim ⏭</button>
          </div>
        </div>
        <div class="k1-ex-grid cols-4 locked" id="k1RhyGrid">${numCards}</div>
      `;

      this.stage.querySelectorAll("[data-rhy-t]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.rhyState.timbre = btn.dataset.rhyT;
          this._startRhythmRound();
        });
      });
      this.stage.querySelector("#k1RhyReplayBtn").addEventListener("click", () => this._playRhythmStimulus());
      this.stage.querySelector("#k1RhyNextBtn").addEventListener("click", () => this._startRhythmRound());
      this.stage.querySelectorAll("[data-rhy-n]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (this.dragMode || global.__k1SuppressCardClickUntil > Date.now()) return;
          this._handleRhythmPick(Number(btn.dataset.rhyN), btn);
        });
      });

      await this._playRhythmStimulus(myTok);
    }

    async _playRhythmStimulus(expectedTok) {
      const tok = expectedTok || ++this.roundToken;
      const st = this.rhyState;
      const grid = this.stage.querySelector("#k1RhyGrid");
      const leds = Array.from(this.stage.querySelectorAll("#k1BeatLeds .k1-beat-led"));
      leds.forEach((l) => l.classList.remove("lit"));
      if (grid) grid.classList.add("locked");
      st.locked = true;

      this._setPrompt(`🥁 <strong>Vuruşları say!</strong> ${st.timbre === "zil" ? "Zil" : "Davul"} kaç kere çalıyor?`);
      await this.studio.playRhythmBeats(st.count, st.timbre, (idx) => {
        const led = leds[idx];
        if (led) {
          led.classList.add("lit");
          global.setTimeout(() => led.classList.remove("lit"), 240);
        }
      });
      if (tok !== this.roundToken) return;

      st.locked = false;
      st.unlockedAt = performance.now();
      if (grid) grid.classList.remove("locked");
      this._setPrompt("🥁 Kaç vuruş duydun? Doğru <strong>sayı hologram kartına</strong> dokun!");
      const repBtn = this.wrap?.querySelector("#csBtnReplay");
      if (repBtn) repBtn.disabled = false;
    }

    async _handleRhythmPick(chosenN, btnEl) {
      const st = this.rhyState;
      if (st.locked || !st.unlockedAt) return;
      st.locked = true;
      const rtMs = Math.max(80, Math.round(performance.now() - st.unlockedAt));
      st.unlockedAt = 0;
      const ok = chosenN === st.count;
      this.stage.querySelector("#k1RhyGrid")?.classList.add("locked");
      btnEl.classList.add(ok ? "hit" : "miss");

      await this.studio.recordExternalTrial({
        gameId: "rhythm_count",
        targetId: `rhythm_${st.timbre}_${st.count}`,
        targetLabel: `${st.count} Vuruş (${st.timbre})`,
        selectedId: `rhythm_${chosenN}`,
        selectedLabel: `${chosenN} Vuruş`,
        ok,
        rtMs,
        category: "muzik",
      });

      this._setPrompt(
        ok
          ? `🎉 Süper ritim kulağı! Tam <strong>${st.count} vuruş</strong> saydın! (${rtMs} ms)`
          : `💡 Çok yaklaştın! Toplam <strong>${st.count} vuruş</strong> çalmıştı.`,
        ok ? "ok" : "miss"
      );
      const tok = this.studio.playToken;
      if (ok) await this.studio._playCheerEffect(tok);
      await this.studio._speakFeedback(
        ok ? `Harikasın! Tam ${st.count} vuruşu doğru saydın!` : `Bu sefer ${st.count} vuruş vardı, yeni ritmi birlikte sayalım!`,
        ok ? "k1_rhy_ok" : "k1_rhy_miss",
        ok ? "cheer" : "gentle"
      );
    }
  }

  function bindNaturalHoloSwipeAndScroll(controller) {
    if (!controller || controller._naturalSwipeBound) return;
    controller._naturalSwipeBound = true;

    // Yatay şeritler için doğal sürükleme (scrollLeft = startScrollLeft - (currentX - startX))
    const attachHorizontalDrag = (container) => {
      if (!container || container.dataset.sudNatDrag === "1") return;
      container.dataset.sudNatDrag = "1";
      let isDown = false, startX = 0, startScrollLeft = 0, moved = false;

      container.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        if (e.target?.closest?.("input, textarea, select, [data-no-drag]")) return;
        if (container.scrollWidth <= container.clientWidth + 4) return;
        isDown = true;
        moved = false;
        startX = e.clientX;
        startScrollLeft = container.scrollLeft;
      });
      global.addEventListener("mousemove", (e) => {
        if (!isDown) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 6) moved = true;
        container.scrollLeft = startScrollLeft - dx;
      });
      global.addEventListener("mouseup", () => {
        if (!isDown) return;
        isDown = false;
        if (moved) container.dataset.sudSuppressClickUntil = String(Date.now() + 180);
      });

      let tActive = false, tStartX = 0, tStartScroll = 0;
      container.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1 || container.scrollWidth <= container.clientWidth + 4) return;
        tActive = true;
        tStartX = e.touches[0].clientX;
        tStartScroll = container.scrollLeft;
      }, { passive: true });
      container.addEventListener("touchmove", (e) => {
        if (!tActive || !e.touches || e.touches.length !== 1) return;
        container.scrollLeft = tStartScroll - (e.touches[0].clientX - tStartX);
      }, { passive: true });
      container.addEventListener("touchend", () => { tActive = false; }, { passive: true });
    };

    // Kart geçişi: sağa çekildiğinde (deltaX > 45) önceki (-1), sola çekildiğinde (deltaX < -45) sonraki (+1)
    const stepGameOrWorld = (dir) => {
      try {
        const curGame = controller.activeGame || "explore";
        const idx = GAMES.findIndex((g) => g.id === curGame);
        if (idx >= 0 && typeof controller.selectGame === "function") {
          const nextIdx = (idx + dir + GAMES.length) % GAMES.length;
          controller.selectGame(GAMES[nextIdx].id, { autoStart: false });
        }
      } catch {}
    };

    const bindSwipeHost = (host) => {
      if (!host || host.dataset.sudCardSwipe === "1") return;
      host.dataset.sudCardSwipe = "1";
      let swActive = false, swStartX = 0, swStartY = 0;

      const finishSwipe = (endX, endY) => {
        if (!swActive) return;
        swActive = false;
        const deltaX = endX - swStartX;
        const deltaY = endY - swStartY;
        if (Math.abs(deltaX) <= Math.abs(deltaY) * 1.2) return;
        if (deltaX > 45) stepGameOrWorld(-1);
        else if (deltaX < -45) stepGameOrWorld(1);
      };

      host.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        if (e.target?.closest?.(".k1-drag-grip, input, textarea, select")) return;
        swActive = true; swStartX = e.touches[0].clientX; swStartY = e.touches[0].clientY;
      }, { passive: true });
      host.addEventListener("touchend", (e) => {
        if (!e.changedTouches || !e.changedTouches.length) return;
        finishSwipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }, { passive: true });

      host.addEventListener("mousedown", (e) => {
        if (e.button !== 0 || e.target?.closest?.(".k1-drag-grip, input, textarea, select, button")) return;
        swActive = true; swStartX = e.clientX; swStartY = e.clientY;
      });
      global.addEventListener("mouseup", (e) => { if (swActive) finishSwipe(e.clientX, e.clientY); });
    };

    const scan = () => {
      document.querySelectorAll(".k1-game-strip, .k1-world-strip, .sud-holo-strip-scroll, .k1-cat-bar").forEach(attachHorizontalDrag);
      document.querySelectorAll(".k1-holo-stage, .k1-lobby-card-deck, #k1HoloStage").forEach(bindSwipeHost);
    };
    scan();
    global.setTimeout(scan, 450);
  }

  function bootstrap(studio) {
    if (!studio || studio._k1HoloController) return;
    studio._k1HoloController = new K1HoloGamesController(studio);
    global.SudelojiK1HoloGames = studio._k1HoloController;
    bindNaturalHoloSwipeAndScroll(studio._k1HoloController);
    try {
      const g = (new URLSearchParams(global.location.search || "")).get("game") || "";
      if (g && GAMES.some((x) => x.id === g) && g !== "explore") {
        global.setTimeout(() => studio._k1HoloController.selectGame(g, { autoStart: true }), 120);
      }
    } catch {}
  }

  global.addEventListener("sudeloji:k1-mounted", (e) => {
    bootstrap(e?.detail?.studio || global.SudelojiK1StudioActive);
  });

  if (global.SudelojiK1StudioActive) {
    bootstrap(global.SudelojiK1StudioActive);
  }
})(window);
