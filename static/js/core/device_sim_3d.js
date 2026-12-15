/* Sudeloji — 27 Klinik Cihaz İçin Etkileşimli 3B Donanım Simülasyonu (0xCF Endüstriyel Minimalist) */
(function (global) {
  "use strict";

  const CUBE_3D_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z"/><path d="M12 21.5V12"/><path d="M20 7l-8 5-8-5"/></svg>';

  const DEVICE_META = {
    "ac40":             { ad: "AC40 Saf Ses Odyometresi", family: "audiometer", model: "Klinik 2 Kanallı Odyometre" },
    "hood":             { ad: "Hood Maskeleme Konsolu", family: "audiometer", model: "Plateau Maskeleme Modülü" },
    "konusma":          { ad: "Konuşma Odyometrisi (SRT/WRS)", family: "audiometer", model: "Konuşma & PB-25 Matrisi" },
    "sisi":             { ad: "SISI · Tone Decay · ABLB", family: "audiometer", model: "Koklear / Retrokoklear Batarya" },
    "ten":              { ad: "TEN (HL) Ölü Bölge Testi", family: "audiometer", model: "Moore Eşik Eşitleme Gürültüsü" },
    "ling6":            { ad: "Ling-6 Konuşma Doğrulama", family: "audiometer", model: "6 Fonem Bant Spektrumu" },
    "snr":              { ad: "Gürültüde Konuşma (SNR-50)", family: "audiometer", model: "TR-Matrix Adaptif SNR" },
    "tinnitus":         { ad: "Tinnitus Eşleştirme & Notch", family: "audiometer", model: "Pitch Match & Çentik Filtre" },
    "rgdt":             { ad: "RGDT Rastgele Aralık Tespiti", family: "audiometer", model: "Zamansal Çözünürlük (ms)" },
    "capd":             { ad: "CAPD Merkezi İşlemleme", family: "audiometer", model: "GIN · FPT · Dikotik Rakam" },
    "timpanometri":     { ad: "Klinik Timpanometri & Refleks", family: "immittance", model: "226 / 1000 Hz İmmitans" },
    "wbt":              { ad: "Geniş Bant Timpanometri (WBT)", family: "immittance", model: "226–8000 Hz 3B Absorbans" },
    "oae":              { ad: "OAE Otoakustik Emisyon", family: "immittance", model: "DPOAE f2/f1=1.22 & TEOAE" },
    "yenidogan-tarama": { ad: "Yenidoğan İşitme Taraması", family: "immittance", model: "Otomatik OAE + AABR Tarama" },
    "otoskop":          { ad: "Dijital Video Otoskop", family: "immittance", model: "Pnömatik Kulak Zarı Optik Prob" },
    "abr":              { ad: "ABR / BERA İşitsel Beyinsapı", family: "electrophys", model: "Dalga I–III–V Elektrofizyoloji" },
    "assr":             { ad: "ASSR Çoklu-Frekans Analizi", family: "electrophys", model: "80 Hz AM/FM Faz Kilitli" },
    "vemp":             { ad: "cVEMP · oVEMP & ECochG", family: "electrophys", model: "SCM EMG Tonus + P13/N23" },
    "koklear-implant":  { ad: "Koklear İmplant Programlama", family: "electrophys", model: "NRT Telemetri & M-Level Harita" },
    "vokoder":          { ad: "CI 4–16 Kanal Vokoder", family: "electrophys", model: "Spektral Zarflama Simülatörü" },
    "rem-fit":          { ad: "REM-FIT Gerçek Kulak Ölçümü", family: "vestibular_acoustic", model: "NAL-NL2 / DSL v5 Prob Tüp" },
    "vhit":             { ad: "vHIT Video Baş Savurma", family: "vestibular_acoustic", model: "6 Kanal VOR Kazancı & Sakkad" },
    "vng":              { ad: "VNG Videonistagmografi", family: "vestibular_acoustic", model: "Okülomotor & Kalorik SPV" },
    "vestibuler":       { ad: "Vestibüler Denge Laboratuvarı", family: "vestibular_acoustic", model: "Dinamik Postürografi & VOR" },
    "rt60":             { ad: "RT60 Akustik Yankılanma", family: "vestibular_acoustic", model: "T30/EDT Oda Akustik Analizi" },
    "hit":              { ad: "HIT Akustik Test Kutusu", family: "vestibular_acoustic", model: "IEC 60118-7 OSPL90/FOG" },
    "coupler-box":      { ad: "2cc Akustik Coupler Kutusu", family: "vestibular_acoustic", model: "ANSI S3.7 RETSPL Referans" },
  };

  function normSlug(raw) {
    const k = String(raw || "").trim().toLowerCase().replace(/_/g, "-");
    if (k === "tymp" || k === "tympanometry") return "timpanometri";
    if (k === "speech") return "konusma";
    if (k === "vocoder") return "vokoder";
    if (k === "vestibular") return "vestibuler";
    if (k === "rem_fit") return "rem-fit";
    if (k === "coupler_box") return "coupler-box";
    if (k === "yenidogan") return "yenidogan-tarama";
    if (k === "koklear" || k === "ci") return "koklear-implant";
    return DEVICE_META[k] ? k : "";
  }

  function resolveSlug() {
    const bSlug = normSlug(document.body && (document.body.dataset.cihazSlug || document.body.getAttribute("data-cihaz-slug")));
    if (bSlug) return bSlug;
    const path = String((global.location && global.location.pathname) || "").toLowerCase();
    const parts = path.split("/").filter(Boolean);
    const ix = parts.indexOf("cihaz");
    if (ix >= 0 && parts[ix + 1] && parts[ix + 1] !== "index.html") {
      const s = normSlug(parts[ix + 1].replace(".html", ""));
      if (s) return s;
    }
    for (const seg of parts) {
      const s = normSlug(seg.replace(".html", ""));
      if (s) return s;
    }
    return "ac40";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const state = {
    slug: "ac40",
    open: false,
    modalMode: false,
    yaw: -14,
    pitch: 12,
    zoom: 1.0,
    // Aile 1: Odyometre
    ear: "R",
    freq: 1000,
    dbR: 25,
    dbL: 30,
    transducer: "TDH39",
    toneActive: false,
    // Aile 2: Immitans / Emisyon / Otoskop
    probeSealPct: 25,
    probeToneHz: 226,
    pumpRan: false,
    pressureDapa: 0,
    peakComplianceMl: 0.72,
    resonanceHz: 920,
    // Aile 3: Elektrofizyoloji
    electrodes: {
      cz: { label: "Cz Verteks", placed: false, kOhm: 17.8 },
      mast: { label: "A1/A2 Mastoid", placed: false, kOhm: 19.4 },
      fpz: { label: "Fpz Alın (Toprak)", placed: false, kOhm: 16.2 },
    },
    stimRateHz: 21.1,
    stimIntensityDb: 70,
    // Aile 4: REM-FIT / Vestibuler / Akustik
    probeTubeMm: 12,
    vhitCanal: "Lateral",
    vhitTriggered: false,
    vorGain: 0.94,
    rt60Sec: 0.44,
    calRan: false,
    lastStatus: "3B Konsol Hazır",
  };

  let imgCache = {};
  let audioCtx = null;
  let audioOsc = null;
  let audioGain = null;
  let draggingScene = false;
  let lastPtr = { x: 0, y: 0 };
  let activeKnobDrag = null;

  function loadDeviceImg(slug) {
    if (imgCache[slug]) return imgCache[slug];
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.src = "/static/resimler/" + slug + ".png?v=20261247";
    im.onerror = () => {
      if (!im.dataset_fb) {
        im.dataset_fb = "1";
        im.src = "/static/img/devices/" + slug + ".svg";
      }
    };
    im.onload = () => {
      drawActiveScene();
    };
    imgCache[slug] = im;
    return im;
  }

  function injectStyles() {
    if (document.getElementById("sud3dSimStyles")) return;
    const st = document.createElement("style");
    st.id = "sud3dSimStyles";
    st.textContent = `
      .sud-3d-wrap{width:100%;max-width:100%;box-sizing:border-box;margin:6px 0 10px;border:1px solid var(--nx-border,#cbd5e1);border-radius:10px;background:var(--nx-surface,#ffffff);color:var(--nx-text,#0f172a);overflow:hidden;}
      .sud-3d-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-bottom:1px solid var(--nx-border,#cbd5e1);background:var(--nx-surface-alt,#f8fafc);flex-wrap:wrap;}
      .sud-3d-title{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;min-width:0;overflow-wrap:break-word;}
      .sud-3d-actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
      .sud-3d-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:26px;padding:3px 8px;border:1px solid var(--nx-border,#cbd5e1);border-radius:6px;background:var(--nx-surface,#ffffff);color:var(--nx-text,#0f172a);font-size:11.5px;font-weight:500;cursor:pointer;line-height:1.2;}
      .sud-3d-btn:hover{border-color:var(--nx-accent,#0284c7);color:var(--nx-accent,#0284c7);}
      .sud-3d-btn.is-on{border-color:var(--nx-accent,#0284c7);background:rgba(2,132,199,0.10);color:var(--nx-accent,#0284c7);font-weight:600;}
      .sud-3d-grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;padding:10px;box-sizing:border-box;width:100%;}
      .sud-3d-stage-box{position:relative;border:1px solid var(--nx-border,#cbd5e1);border-radius:8px;background:var(--nx-surface-alt,#f1f5f9);overflow:hidden;min-width:0;touch-action:none;}
      .sud-3d-canvas{display:block;width:100%;height:240px;cursor:grab;touch-action:none;}
      .sud-3d-canvas:active{cursor:grabbing;}
      .sud-3d-hud{position:absolute;left:7px;right:7px;bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10.5px;color:var(--nx-muted,#475569);pointer-events:none;flex-wrap:wrap;}
      .sud-3d-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 7px;border-radius:999px;border:1px solid var(--nx-border,#cbd5e1);background:var(--nx-surface,#ffffff);font-size:10.5px;font-weight:600;pointer-events:auto;}
      .sud-3d-led{width:7px;height:7px;border-radius:999px;background:#ef4444;display:inline-block;}
      .sud-3d-led.is-ok{background:#16a34a;}
      .sud-3d-ctrl-box{display:flex;flex-direction:column;gap:8px;min-width:0;border:1px solid var(--nx-border,#cbd5e1);border-radius:8px;padding:9px;background:var(--nx-surface,#ffffff);box-sizing:border-box;}
      .sud-3d-row{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;min-width:0;}
      .sud-3d-lbl{font-size:11px;color:var(--nx-muted,#64748b);font-weight:500;}
      .sud-3d-val{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;}
      .sud-3d-dials{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
      .sud-3d-dial{display:flex;flex-direction:column;align-items:center;gap:4px;padding:7px 6px;border:1px solid var(--nx-border,#cbd5e1);border-radius:8px;background:var(--nx-surface-alt,#f8fafc);cursor:ns-resize;user-select:none;touch-action:none;}
      .sud-3d-dial-ring{width:54px;height:54px;border-radius:999px;border:1.5px solid var(--nx-text,#0f172a);position:relative;background:var(--nx-surface,#ffffff);display:flex;align-items:center;justify-content:center;}
      .sud-3d-dial-ptr{position:absolute;top:5px;left:50%;width:2px;height:14px;background:var(--nx-accent,#0284c7);transform-origin:50% 21px;margin-left:-1px;border-radius:1px;}
      .sud-3d-freq-row{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;}
      .sud-3d-mini-btn{padding:4px 2px;font-size:10.5px;border:1px solid var(--nx-border,#cbd5e1);border-radius:5px;background:var(--nx-surface-alt,#f8fafc);color:var(--nx-text,#0f172a);cursor:pointer;text-align:center;}
      .sud-3d-mini-btn.is-on{border-color:var(--nx-accent,#0284c7);background:rgba(2,132,199,0.12);color:var(--nx-accent,#0284c7);font-weight:600;}
      .sud-3d-wave{display:block;width:100%;height:76px;border:1px solid var(--nx-border,#cbd5e1);border-radius:6px;background:var(--nx-surface-alt,#f8fafc);}
      .sud-3d-status{font-size:11px;padding:5px 7px;border:1px solid var(--nx-border,#cbd5e1);border-radius:6px;background:var(--nx-surface-alt,#f8fafc);color:var(--nx-text,#0f172a);line-height:1.35;overflow-wrap:break-word;}
      .sud-3d-elec-list{display:flex;flex-direction:column;gap:5px;}
      .sud-3d-elec-item{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 7px;border:1px solid var(--nx-border,#cbd5e1);border-radius:6px;background:var(--nx-surface-alt,#f8fafc);font-size:11.5px;cursor:pointer;}
      .sud-3d-modal-bg{position:fixed;inset:0;z-index:10060;background:rgba(15,23,42,0.52);display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box;}
      .sud-3d-modal-card{width:100%;max-width:780px;max-height:92vh;overflow-y:auto;overflow-x:hidden;border-radius:10px;background:var(--nx-surface,#ffffff);box-sizing:border-box;}
      .sud-3d-vit-btn{display:inline-flex;align-items:center;justify-content:center;gap:3px;height:26px;padding:0 7px;border-radius:999px;border:1px solid var(--nx-border,#cbd5e1);background:rgba(255,255,255,0.92);color:#0f172a;font-size:10.5px;font-weight:600;cursor:pointer;line-height:1;}
      .sud-3d-vit-btn:hover{border-color:#0284c7;color:#0284c7;}
      .sud-3d-head-btn{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border:1px solid var(--nx-border,#cbd5e1);border-radius:6px;background:var(--nx-surface,#ffffff);color:var(--nx-text,#0f172a);font-size:11.5px;font-weight:600;cursor:pointer;line-height:1.2;}
      .sud-3d-head-btn:hover,.sud-3d-head-btn.is-on{border-color:var(--nx-accent,#0284c7);color:var(--nx-accent,#0284c7);}
      html[data-theme="dark"] .sud-3d-wrap,html[data-theme="dark"] .sud-3d-ctrl-box,html[data-theme="dark"] .sud-3d-btn,html[data-theme="dark"] .sud-3d-pill{background:#111827;color:#f3f4f6;border-color:#334155;}
      html[data-theme="dark"] .sud-3d-head,html[data-theme="dark"] .sud-3d-stage-box,html[data-theme="dark"] .sud-3d-dial,html[data-theme="dark"] .sud-3d-mini-btn,html[data-theme="dark"] .sud-3d-wave,html[data-theme="dark"] .sud-3d-status,html[data-theme="dark"] .sud-3d-elec-item{background:#0f172a;color:#e2e8f0;border-color:#334155;}
      html[data-theme="dark"] .sud-3d-dial-ring{background:#1e293b;border-color:#e2e8f0;}
      html[data-theme="dark"] .sud-3d-vit-btn{background:rgba(15,23,42,0.9);color:#f3f4f6;border-color:#475569;}
      @media (max-width: 720px){
        .sud-3d-grid{grid-template-columns:minmax(0,1fr);gap:8px;padding:8px;}
        .sud-3d-canvas{height:205px;}
        .sud-3d-freq-row{grid-template-columns:repeat(3,minmax(0,1fr));}
      }
      @media (max-width: 400px){
        .sud-3d-head{padding:6px 8px;}
        .sud-3d-grid{padding:6px;}
        .sud-3d-canvas{height:185px;}
        .sud-3d-dial-ring{width:46px;height:46px;}
        .sud-3d-dial-ptr{height:11px;transform-origin:50% 18px;}
      }
    `;
    document.head.appendChild(st);
  }

  function themePalette() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    return dark
      ? { bg: "#0b1220", panel: "#1e293b", side: "#0f172a", top: "#334155", stroke: "#64748b", text: "#f1f5f9", muted: "#94a3b8", accent: "#38bdf8", ok: "#22c55e", warn: "#f59e0b" }
      : { bg: "#f4f6f9", panel: "#ffffff", side: "#cbd5e1", top: "#e2e8f0", stroke: "#64748b", text: "#0f172a", muted: "#475569", accent: "#0284c7", ok: "#16a34a", warn: "#d97706" };
  }

  function proj3D(x, y, z, yawDeg, pitchDeg, cx, cy, scale) {
    const ry = (yawDeg * Math.PI) / 180;
    const rx = (pitchDeg * Math.PI) / 180;
    const cosY = Math.cos(ry), sinY = Math.sin(ry);
    const cosX = Math.cos(rx), sinX = Math.sin(rx);
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    const dist = 520;
    const f = dist / Math.max(140, dist - z2);
    return { x: cx + x1 * f * scale, y: cy + y2 * f * scale, z: z2, f };
  }

  function drawPoly(ctx, pts, fill, stroke, lineW) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW || 1; ctx.stroke(); }
  }

  function drawSceneOnCanvas(canvas) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 360));
    const h = Math.max(170, Math.round(rect.height || 220));
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pal = themePalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Zemin izgarasi (perspektif referansi)
    ctx.strokeStyle = pal.stroke;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 1;
    const cy = h * 0.50;
    const cx = w * 0.50;
    for (let gx = -160; gx <= 160; gx += 40) {
      const a = proj3D(gx, 72, -110, state.yaw, state.pitch, cx, cy, state.zoom);
      const b = proj3D(gx, 72, 110, state.yaw, state.pitch, cx, cy, state.zoom);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3B Cihaz Govde Kutu Koordinatlari
    const hw = 105, hh = 56, hd = 52;
    const V = [
      [-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd],      // 0..3 On
      [-hw, -hh, -hd], [hw, -hh, -hd], [hw, hh, -hd], [-hw, hh, -hd],  // 4..7 Arka
    ];
    const P = V.map((v) => proj3D(v[0], v[1], v[2], state.yaw, state.pitch, cx, cy, state.zoom));

    const faces = [
      { idx: [4, 5, 6, 7], name: "back", fill: pal.side },
      { idx: [0, 3, 7, 4], name: "left", fill: pal.side },
      { idx: [1, 5, 6, 2], name: "right", fill: pal.side },
      { idx: [4, 5, 1, 0], name: "top", fill: pal.top },
      { idx: [3, 2, 6, 7], name: "bottom", fill: pal.side },
      { idx: [0, 1, 2, 3], name: "front", fill: pal.panel },
    ];
    faces.forEach((f) => {
      f.avgZ = f.idx.reduce((acc, k) => acc + P[k].z, 0) / 4;
    });
    faces.sort((a, b) => a.avgZ - b.avgZ);

    const meta = DEVICE_META[state.slug] || DEVICE_META.ac40;
    const im = loadDeviceImg(state.slug);

    faces.forEach((f) => {
      const pts = f.idx.map((k) => P[k]);
      drawPoly(ctx, pts, f.fill, pal.stroke, 1.1);
      if (f.name === "front" && Math.abs(state.yaw) < 88) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        ctx.clip();

        // Afin haritalama ile cihaz PNG dokusunu 3B on yuze projekte et
        const p0 = pts[0], p1 = pts[1], p3 = pts[3];
        if (im && im.complete && im.naturalWidth > 0) {
          const pad = 0.08;
          const ox = p0.x + (p1.x - p0.x) * pad + (p3.x - p0.x) * pad;
          const oy = p0.y + (p1.y - p0.y) * pad + (p3.y - p0.y) * pad;
          const ux = (p1.x - p0.x) * (1 - pad * 2);
          const uy = (p1.y - p0.y) * (1 - pad * 2);
          const vx = (p3.x - p0.x) * (1 - pad * 2);
          const vy = (p3.y - p0.y) * (1 - pad * 2);
          ctx.save();
          ctx.transform(ux / im.naturalWidth, uy / im.naturalWidth, vx / im.naturalHeight, vy / im.naturalHeight, ox, oy);
          ctx.drawImage(im, 0, 0);
          ctx.restore();
        }

        // Etkilesimli 3B donanim katmani (aileye gore LED + hotspotlar)
        drawFrontHardwareOverlay(ctx, P[0], P[1], P[3], meta.family, pal);
        ctx.restore();
      }
    });

    // Ust kose model rozeti
    ctx.fillStyle = pal.muted;
    ctx.font = "600 10.5px sans-serif";
    ctx.fillText(meta.model + " · Açı " + Math.round(state.yaw) + "°", 10, 17);
  }

  function drawFrontHardwareOverlay(ctx, p0, p1, p3, family, pal) {
    const pt = (u, v) => ({
      x: p0.x + (p1.x - p0.x) * u + (p3.x - p0.x) * v,
      y: p0.y + (p1.y - p0.y) * u + (p3.y - p0.y) * v,
    });
    const ledColor = (ok) => (ok ? pal.ok : pal.warn);

    // Guc LED (sol ust)
    const pwr = pt(0.08, 0.11);
    ctx.beginPath();
    ctx.arc(pwr.x, pwr.y, 4 * p0.f, 0, Math.PI * 2);
    ctx.fillStyle = pal.ok;
    ctx.fill();

    if (family === "audiometer") {
      // Iki doner kadran + TON LED
      [
        { u: 0.22, v: 0.78, val: state.dbL, active: state.ear === "L", lbl: "L" },
        { u: 0.78, v: 0.78, val: state.dbR, active: state.ear === "R", lbl: "R" },
      ].forEach((d) => {
        const c = pt(d.u, d.v);
        const r = Math.max(9, 14 * p0.f);
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fillStyle = pal.panel;
        ctx.fill();
        ctx.lineWidth = d.active ? 2 : 1;
        ctx.strokeStyle = d.active ? pal.accent : pal.stroke;
        ctx.stroke();
        const ang = ((-135 + ((d.val + 10) / 120) * 270) - 90) * (Math.PI / 180);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + Math.cos(ang) * (r - 2), c.y + Math.sin(ang) * (r - 2));
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      const tLed = pt(0.50, 0.80);
      ctx.beginPath();
      ctx.arc(tLed.x, tLed.y, 5 * p0.f, 0, Math.PI * 2);
      ctx.fillStyle = state.toneActive ? pal.accent : pal.stroke;
      ctx.fill();
    } else if (family === "immittance") {
      // Prob sizdirmazlik LED'i + kanal halkasi
      const sealed = state.probeSealPct >= 78;
      const probPt = pt(0.20 + (state.probeSealPct / 100) * 0.56, 0.80);
      ctx.beginPath();
      ctx.arc(probPt.x, probPt.y, 6 * p0.f, 0, Math.PI * 2);
      ctx.fillStyle = ledColor(sealed);
      ctx.fill();
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (family === "electrophys") {
      const keys = ["cz", "mast", "fpz"];
      keys.forEach((k, idx) => {
        const ep = state.electrodes[k];
        const cp = pt(0.22 + idx * 0.28, 0.82);
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 5.5 * p0.f, 0, Math.PI * 2);
        ctx.fillStyle = ep.placed ? pal.ok : pal.warn;
        ctx.fill();
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    } else {
      const calPt = pt(0.82, 0.80);
      ctx.beginPath();
      ctx.arc(calPt.x, calPt.y, 5.5 * p0.f, 0, Math.PI * 2);
      ctx.fillStyle = (state.vhitTriggered || state.calRan || state.probeTubeMm >= 25) ? pal.ok : pal.accent;
      ctx.fill();
    }
  }

  function drawWaveCanvas(waveCanvas) {
    if (!waveCanvas) return;
    const rect = waveCanvas.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width || 300));
    const h = Math.max(64, Math.round(rect.height || 76));
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    if (waveCanvas.width !== w * dpr || waveCanvas.height !== h * dpr) {
      waveCanvas.width = w * dpr;
      waveCanvas.height = h * dpr;
    }
    const ctx = waveCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pal = themePalette();
    ctx.fillStyle = pal.top;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = pal.stroke;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const meta = DEVICE_META[state.slug] || DEVICE_META.ac40;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();

    if (meta.family === "audiometer") {
      const db = state.ear === "R" ? state.dbR : state.dbL;
      const amp = Math.max(3, Math.min(h * 0.42, ((db + 10) / 120) * (h * 0.40)));
      const cyc = Math.max(2, Math.min(18, Math.log2(state.freq / 125) * 2.5));
      for (let x = 0; x <= w; x += 2) {
        const t = x / w;
        const y = h * 0.5 + Math.sin(t * Math.PI * 2 * cyc) * amp * (state.toneActive ? 1.0 : 0.42);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (meta.family === "immittance") {
      // Tip A timpanogram / Absorbans egrisi (deterministik Gaussian tepe)
      const peakX = w * 0.65;
      const q = state.probeSealPct >= 78 ? (state.pumpRan ? 1.0 : 0.55) : 0.18;
      for (let x = 0; x <= w; x += 2) {
        const dx = (x - peakX) / (w * 0.12);
        const y = h * 0.86 - Math.exp(-dx * dx) * (h * 0.68) * q;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (meta.family === "electrophys") {
      // ABR I-III-V Dalga Formu (deterministik 3 tepe)
      const allReady = Object.values(state.electrodes).every((e) => e.placed);
      const g = allReady ? 1.0 : 0.22;
      const peaks = [0.22, 0.42, 0.64];
      for (let x = 0; x <= w; x += 2) {
        const t = x / w;
        let val = 0;
        peaks.forEach((pk, ix) => {
          const d = (t - pk) / 0.045;
          val += Math.exp(-d * d) * (ix === 2 ? 1.0 : 0.68);
        });
        const y = h * 0.78 - val * (h * 0.58) * g;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      // vHIT / REM-FIT / RT60 egrisi
      const act = (state.vhitTriggered || state.calRan || state.probeTubeMm >= 25) ? 1.0 : 0.35;
      for (let x = 0; x <= w; x += 2) {
        const t = x / w;
        const dx = (t - 0.38) / 0.13;
        const y = h * 0.84 - Math.exp(-dx * dx) * (h * 0.64) * act;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function playAudiometerTone(on) {
    try {
      if (!on) {
        if (audioGain && audioCtx) {
          audioGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.02);
        }
        return;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      if (!audioOsc) {
        audioOsc = audioCtx.createOscillator();
        audioGain = audioCtx.createGain();
        audioGain.gain.value = 0.0001;
        audioOsc.connect(audioGain);
        audioGain.connect(audioCtx.destination);
        audioOsc.start();
      }
      audioOsc.frequency.setTargetAtTime(state.freq, audioCtx.currentTime, 0.01);
      const db = state.ear === "R" ? state.dbR : state.dbL;
      const g = Math.max(0.004, Math.min(0.18, ((db + 10) / 120) * 0.14));
      audioGain.gain.setTargetAtTime(g, audioCtx.currentTime, 0.02);
    } catch {}
  }

  function syncToDevicePage(action) {
    const db = state.ear === "R" ? state.dbR : state.dbL;
    const slider = document.getElementById("acDbSlider");
    if (slider) {
      slider.value = String(db);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const earSel = document.getElementById("acEarSel");
    if (earSel && earSel.value !== state.ear) {
      earSel.value = state.ear;
      earSel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const freqBtn = document.querySelector(`.nx-ac-freq-btn[data-freq="${state.freq}"]`);
    if (freqBtn && !freqBtn.classList.contains("is-active")) {
      freqBtn.click();
    }
    if (action === "mark") {
      const btnMark = document.getElementById("btnIsaretle");
      if (btnMark) btnMark.click();
    } else if (action === "tone") {
      const btnTon = document.getElementById("btnTon");
      if (btnTon) btnTon.click();
    }
    try {
      global.dispatchEvent(new CustomEvent("sud:3d-update", {
        detail: {
          slug: state.slug,
          action: action || "sync",
          ear: state.ear,
          freq: state.freq,
          dbR: state.dbR,
          dbL: state.dbL,
          transducer: state.transducer,
          probeSealPct: state.probeSealPct,
          vorGain: state.vorGain,
          rt60Sec: state.rt60Sec,
        },
      }));
    } catch {}
  }

  function familyControlsHtml(family) {
    if (family === "audiometer") {
      const angL = -135 + ((state.dbL + 10) / 120) * 270;
      const angR = -135 + ((state.dbR + 10) / 120) * 270;
      const freqs = [250, 500, 1000, 2000, 4000, 8000];
      return `
        <div class="sud-3d-row">
          <span class="sud-3d-lbl">Kulak &amp; Kablo Soketi</span>
          <div class="sud-3d-actions">
            <button type="button" class="sud-3d-btn ${state.ear === "L" ? "is-on" : ""}" data-3d-ear="L">Sol (L)</button>
            <button type="button" class="sud-3d-btn ${state.ear === "R" ? "is-on" : ""}" data-3d-ear="R">Sağ (R)</button>
            <button type="button" class="sud-3d-btn" data-3d-cycle-tr="1">${esc(state.transducer)}</button>
          </div>
        </div>
        <div class="sud-3d-dials">
          <div class="sud-3d-dial" data-3d-dial="L" title="Yukarı/aşağı sürükleyerek Sol dB ayarlayın">
            <span class="sud-3d-lbl">SOL POTANSİYOMETRE</span>
            <div class="sud-3d-dial-ring"><div class="sud-3d-dial-ptr" style="transform:rotate(${angL.toFixed(1)}deg)"></div><span class="sud-3d-val">${state.dbL}</span></div>
            <div class="sud-3d-actions"><button type="button" class="sud-3d-mini-btn" data-3d-step="L:-5">-5</button><button type="button" class="sud-3d-mini-btn" data-3d-step="L:5">+5</button></div>
          </div>
          <div class="sud-3d-dial" data-3d-dial="R" title="Yukarı/aşağı sürükleyerek Sağ dB ayarlayın">
            <span class="sud-3d-lbl">SAĞ POTANSİYOMETRE</span>
            <div class="sud-3d-dial-ring"><div class="sud-3d-dial-ptr" style="transform:rotate(${angR.toFixed(1)}deg)"></div><span class="sud-3d-val">${state.dbR}</span></div>
            <div class="sud-3d-actions"><button type="button" class="sud-3d-mini-btn" data-3d-step="R:-5">-5</button><button type="button" class="sud-3d-mini-btn" data-3d-step="R:5">+5</button></div>
          </div>
        </div>
        <div class="sud-3d-freq-row">
          ${freqs.map((f) => `<button type="button" class="sud-3d-mini-btn ${state.freq === f ? "is-on" : ""}" data-3d-freq="${f}">${f >= 1000 ? (f / 1000) + "k" : f}</button>`).join("")}
        </div>
        <div class="sud-3d-row">
          <button type="button" class="sud-3d-btn ${state.toneActive ? "is-on" : ""}" data-3d-tone="1" style="flex:1;">${state.toneActive ? "TON AKTİF (DURDUR)" : "TON VER (UYARAN)"}</button>
          <button type="button" class="sud-3d-btn" data-3d-mark="1" style="flex:1;">Eşiği İşaretle</button>
        </div>`;
    }

    if (family === "immittance") {
      const sealed = state.probeSealPct >= 78;
      return `
        <div class="sud-3d-row">
          <span class="sud-3d-lbl">Kulak Kanalı Prob Yerleşimi</span>
          <span class="sud-3d-pill"><span class="sud-3d-led ${sealed ? "is-ok" : ""}"></span>${sealed ? "Sızdırmazlık OK" : "Prob Açık"}</span>
        </div>
        <input type="range" min="0" max="100" value="${state.probeSealPct}" data-3d-probe-seal="1" style="width:100%;">
        <div class="sud-3d-row">
          <span class="sud-3d-lbl">Prob Tonu</span>
          <div class="sud-3d-actions">
            <button type="button" class="sud-3d-btn ${state.probeToneHz === 226 ? "is-on" : ""}" data-3d-ptone="226">226 Hz</button>
            <button type="button" class="sud-3d-btn ${state.probeToneHz === 1000 ? "is-on" : ""}" data-3d-ptone="1000">1000 Hz</button>
          </div>
        </div>
        <button type="button" class="sud-3d-btn ${state.pumpRan ? "is-on" : ""}" data-3d-pump="1">Basınç Pompası (+200 → -400 daPa) &amp; Ölçüm</button>`;
    }

    if (family === "electrophys") {
      const allPlaced = Object.values(state.electrodes).every((e) => e.placed);
      return `
        <div class="sud-3d-row">
          <span class="sud-3d-lbl">Yüzey Elektrot Yerleşimi (&lt; 5 kΩ)</span>
          <span class="sud-3d-pill"><span class="sud-3d-led ${allPlaced ? "is-ok" : ""}"></span>${allPlaced ? "Empedans Hazır" : "Elektrot Yerleştir"}</span>
        </div>
        <div class="sud-3d-elec-list">
          ${Object.entries(state.electrodes).map(([k, ep]) => `
            <div class="sud-3d-elec-item" data-3d-elec="${k}">
              <span>${esc(ep.label)}</span>
              <span><strong>${ep.kOhm.toFixed(1)} kΩ</strong> · ${ep.placed ? "Takılı" : "Tıkla / Tak"}</span>
            </div>`).join("")}
        </div>
        <button type="button" class="sud-3d-btn" data-3d-run-ep="1">Tüm Elektrotları Sabitle &amp; Kayıt Al</button>`;
    }

    // vestibular_acoustic
    return `
      <div class="sud-3d-row">
        <span class="sud-3d-lbl">Prob Tüpü Derinliği (mm)</span>
        <span class="sud-3d-val">${state.probeTubeMm} mm</span>
      </div>
      <input type="range" min="0" max="32" value="${state.probeTubeMm}" data-3d-tube="1" style="width:100%;">
      <div class="sud-3d-row">
        <span class="sud-3d-lbl">Test Kanalı</span>
        <div class="sud-3d-actions">
          ${["Lateral", "RALP", "LARP"].map((c) => `<button type="button" class="sud-3d-mini-btn ${state.vhitCanal === c ? "is-on" : ""}" data-3d-canal="${c}">${c}</button>`).join("")}
        </div>
      </div>
      <div class="sud-3d-row">
        <button type="button" class="sud-3d-btn ${state.vhitTriggered ? "is-on" : ""}" data-3d-impulse="1" style="flex:1;">Baş Savurma / Darbe Testi</button>
        <button type="button" class="sud-3d-btn ${state.calRan ? "is-on" : ""}" data-3d-cal="1" style="flex:1;">Kalibrasyon Ölç</button>
      </div>`;
  }

  function renderPanelHtml(slug, isModal) {
    const meta = DEVICE_META[slug] || DEVICE_META.ac40;
    const ledOk = (meta.family === "audiometer" && state.toneActive)
      || (meta.family === "immittance" && state.probeSealPct >= 78)
      || (meta.family === "electrophys" && Object.values(state.electrodes).every((e) => e.placed))
      || (meta.family === "vestibular_acoustic" && (state.vhitTriggered || state.calRan || state.probeTubeMm >= 25));

    return `
      <div class="sud-3d-head">
        <div class="sud-3d-title">${CUBE_3D_SVG}<span>${esc(meta.ad)} · 3B Simülasyon</span></div>
        <div class="sud-3d-actions">
          <button type="button" class="sud-3d-btn" data-3d-zoom="-0.15" title="Uzaklaştır">-</button>
          <button type="button" class="sud-3d-btn" data-3d-zoom="0.15" title="Yakınlaştır">+</button>
          <button type="button" class="sud-3d-btn" data-3d-reset="1" title="Açıyı Sıfırla">Sıfırla</button>
          <button type="button" class="sud-3d-btn" data-3d-close="1" title="3B Konsolu Kapat">Kapat</button>
        </div>
      </div>
      <div class="sud-3d-grid">
        <div class="sud-3d-stage-box" data-no-swipe="1">
          <canvas class="sud-3d-canvas" id="sud3dCanvas" data-no-swipe="1"></canvas>
          <div class="sud-3d-hud">
            <span class="sud-3d-pill"><span class="sud-3d-led ${ledOk ? "is-ok" : ""}"></span>${ledOk ? "Aktif" : "Hazır"}</span>
            <span class="sud-3d-pill">360° Sürükle · Tekerlek Yakınlaştır</span>
          </div>
        </div>
        <div class="sud-3d-ctrl-box" data-no-swipe="1">
          ${familyControlsHtml(meta.family)}
          <canvas class="sud-3d-wave" id="sud3dWaveCanvas" data-no-swipe="1"></canvas>
          <div class="sud-3d-status" id="sud3dStatusTxt">${esc(state.lastStatus)}</div>
        </div>
      </div>
      ${isModal ? `<div style="padding:0 10px 10px;display:flex;justify-content:flex-end;gap:6px;"><a class="sud-3d-btn is-on" href="/cihaz/${esc(slug)}${global.location.pathname.endsWith(".html") ? "/index.html" : ""}">Tam Cihaz Ekranına Geç</a></div>` : ""}
    `;
  }

  function drawActiveScene() {
    drawSceneOnCanvas(document.getElementById("sud3dCanvas"));
    drawWaveCanvas(document.getElementById("sud3dWaveCanvas"));
  }

  function refreshHostContents() {
    const wrap = document.getElementById("sud3dConsoleWrap");
    if (wrap) {
      wrap.innerHTML = renderPanelHtml(state.slug, false);
      bindContainerEvents(wrap);
      drawActiveScene();
    }
    const modalCard = document.getElementById("sud3dModalCard");
    if (modalCard) {
      modalCard.innerHTML = renderPanelHtml(state.slug, true);
      bindContainerEvents(modalCard);
      drawActiveScene();
    }
  }

  function bindContainerEvents(root) {
    if (!root) return;
    const canvas = root.querySelector("#sud3dCanvas");
    if (canvas) {
      canvas.addEventListener("pointerdown", (ev) => {
        ev.stopPropagation();
        draggingScene = true;
        lastPtr = { x: ev.clientX, y: ev.clientY };
        try { canvas.setPointerCapture(ev.pointerId); } catch {}
      });
      canvas.addEventListener("pointermove", (ev) => {
        if (!draggingScene) return;
        ev.stopPropagation();
        const dx = ev.clientX - lastPtr.x;
        const dy = ev.clientY - lastPtr.y;
        lastPtr = { x: ev.clientX, y: ev.clientY };
        state.yaw = ((state.yaw + dx * 0.65 + 180) % 360) - 180;
        if (state.yaw < -180) state.yaw += 360;
        state.pitch = Math.max(-42, Math.min(42, state.pitch + dy * 0.45));
        drawActiveScene();
      });
      const stopSceneDrag = () => { draggingScene = false; };
      canvas.addEventListener("pointerup", stopSceneDrag);
      canvas.addEventListener("pointercancel", stopSceneDrag);
      canvas.addEventListener("wheel", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        state.zoom = Math.max(0.75, Math.min(1.85, state.zoom + (ev.deltaY < 0 ? 0.08 : -0.08)));
        drawActiveScene();
      }, { passive: false });
    }

    root.querySelectorAll("[data-3d-dial]").forEach((dial) => {
      dial.addEventListener("pointerdown", (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest("button")) return;
        ev.preventDefault();
        ev.stopPropagation();
        const side = dial.getAttribute("data-3d-dial");
        activeKnobDrag = { side, y: ev.clientY, baseVal: side === "L" ? state.dbL : state.dbR };
        try { dial.setPointerCapture(ev.pointerId); } catch {}
      });
      dial.addEventListener("pointermove", (ev) => {
        if (!activeKnobDrag) return;
        ev.stopPropagation();
        const deltaSteps = Math.round((activeKnobDrag.y - ev.clientY) / 6) * 5;
        const nextVal = Math.max(-10, Math.min(110, activeKnobDrag.baseVal + deltaSteps));
        if (activeKnobDrag.side === "L") state.dbL = nextVal;
        else state.dbR = nextVal;
        state.ear = activeKnobDrag.side;
        state.lastStatus = `${state.ear === "R" ? "Sağ" : "Sol"} Kadran: ${nextVal} dB HL (${state.freq} Hz · ${state.transducer})`;
        if (state.toneActive) playAudiometerTone(true);
        syncToDevicePage("dial");
        const valEl = dial.querySelector(".sud-3d-val");
        if (valEl) valEl.textContent = String(nextVal);
        const ptrEl = dial.querySelector(".sud-3d-dial-ptr");
        if (ptrEl) ptrEl.style.transform = `rotate(${(-135 + ((nextVal + 10) / 120) * 270).toFixed(1)}deg)`;
        const stEl = root.querySelector("#sud3dStatusTxt");
        if (stEl) stEl.textContent = state.lastStatus;
        drawActiveScene();
      });
      const stopKnob = () => { activeKnobDrag = null; };
      dial.addEventListener("pointerup", stopKnob);
      dial.addEventListener("pointercancel", stopKnob);
    });

    root.querySelectorAll("[data-3d-probe-seal]").forEach((inp) => {
      inp.addEventListener("input", (ev) => {
        ev.stopPropagation();
        state.probeSealPct = Number(inp.value || 0);
        state.lastStatus = state.probeSealPct >= 78
          ? `Kulak probu sızdırmaz oturdu (%${state.probeSealPct}) — Ölçüme hazır.`
          : `Prob kanala yaklaştırılıyor (%${state.probeSealPct}) — Hedef >= %78.`;
        drawActiveScene();
        const stEl = root.querySelector("#sud3dStatusTxt");
        if (stEl) stEl.textContent = state.lastStatus;
      });
    });

    root.querySelectorAll("[data-3d-tube]").forEach((inp) => {
      inp.addEventListener("input", (ev) => {
        ev.stopPropagation();
        state.probeTubeMm = Number(inp.value || 0);
        state.lastStatus = `Prob tüp derinliği: ${state.probeTubeMm} mm${state.probeTubeMm >= 25 ? " (Kulak zarı referans mesafesi OK)" : " (Hedef: 25–28 mm)"}`;
        refreshHostContents();
      });
    });

    root.addEventListener("click", (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest("[data-3d-zoom], [data-3d-reset], [data-3d-close], [data-3d-ear], [data-3d-cycle-tr], [data-3d-step], [data-3d-freq], [data-3d-tone], [data-3d-mark], [data-3d-ptone], [data-3d-pump], [data-3d-elec], [data-3d-run-ep], [data-3d-canal], [data-3d-impulse], [data-3d-cal]") : null;
      if (!btn) return;
      ev.stopPropagation();

      if (btn.hasAttribute("data-3d-close")) { close(); return; }
      if (btn.hasAttribute("data-3d-reset")) {
        state.yaw = -14; state.pitch = 12; state.zoom = 1.0;
        drawActiveScene(); return;
      }
      if (btn.hasAttribute("data-3d-zoom")) {
        state.zoom = Math.max(0.75, Math.min(1.85, state.zoom + Number(btn.getAttribute("data-3d-zoom"))));
        drawActiveScene(); return;
      }
      if (btn.hasAttribute("data-3d-ear")) {
        state.ear = btn.getAttribute("data-3d-ear");
        state.lastStatus = `Aktif test kulağı: ${state.ear === "R" ? "Sağ" : "Sol"}`;
        syncToDevicePage("ear"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-cycle-tr")) {
        const order = ["TDH39", "ER-3A Insert", "B71 Kemik"];
        state.transducer = order[(order.indexOf(state.transducer) + 1) % order.length];
        state.lastStatus = `Transdüser kablosu bağlandı: ${state.transducer}`;
        syncToDevicePage("transducer"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-step")) {
        const [side, deltaStr] = btn.getAttribute("data-3d-step").split(":");
        const d = Number(deltaStr || 0);
        if (side === "L") state.dbL = Math.max(-10, Math.min(110, state.dbL + d));
        else state.dbR = Math.max(-10, Math.min(110, state.dbR + d));
        state.ear = side;
        const val = side === "L" ? state.dbL : state.dbR;
        state.lastStatus = `${side === "R" ? "Sağ" : "Sol"} Şiddet: ${val} dB HL (${state.freq} Hz)`;
        if (state.toneActive) playAudiometerTone(true);
        syncToDevicePage("dial"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-freq")) {
        state.freq = Number(btn.getAttribute("data-3d-freq"));
        state.lastStatus = `Frekans seçildi: ${state.freq} Hz`;
        if (state.toneActive) playAudiometerTone(true);
        syncToDevicePage("freq"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-tone")) {
        state.toneActive = !state.toneActive;
        playAudiometerTone(state.toneActive);
        state.lastStatus = state.toneActive ? `Ton uyaranı veriliyor: ${state.freq} Hz · ${state.ear === "R" ? state.dbR : state.dbL} dB HL` : "Ton uyaranı durduruldu.";
        syncToDevicePage("tone"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-mark")) {
        const db = state.ear === "R" ? state.dbR : state.dbL;
        state.lastStatus = `Eşik işaretlendi: ${state.ear === "R" ? "Sağ" : "Sol"} ${state.freq} Hz = ${db} dB HL`;
        syncToDevicePage("mark"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-ptone")) {
        state.probeToneHz = Number(btn.getAttribute("data-3d-ptone"));
        state.lastStatus = `Prob tonu ayarlandı: ${state.probeToneHz} Hz`;
        refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-pump")) {
        if (state.probeSealPct < 78) state.probeSealPct = 88;
        state.pumpRan = true;
        state.pressureDapa = state.probeToneHz === 1000 ? 12 : 4;
        state.peakComplianceMl = state.probeToneHz === 1000 ? 0.64 : 0.78;
        state.lastStatus = `Tip A Timpanogram (${state.probeToneHz} Hz) · Tepe: ${state.pressureDapa} daPa · Kompliyans: ${state.peakComplianceMl} ml`;
        syncToDevicePage("pump"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-elec")) {
        const k = btn.getAttribute("data-3d-elec");
        const ep = state.electrodes[k];
        if (ep) {
          ep.placed = !ep.placed;
          ep.kOhm = ep.placed ? (k === "cz" ? 2.1 : (k === "mast" ? 2.4 : 1.9)) : 17.5;
          state.lastStatus = `${ep.label}: ${ep.placed ? "Yerleştirildi" : "Çıkarıldı"} (${ep.kOhm} kΩ)`;
          syncToDevicePage("electrode"); refreshHostContents();
        }
        return;
      }
      if (btn.hasAttribute("data-3d-run-ep")) {
        state.electrodes.cz.placed = true; state.electrodes.cz.kOhm = 2.1;
        state.electrodes.mast.placed = true; state.electrodes.mast.kOhm = 2.4;
        state.electrodes.fpz.placed = true; state.electrodes.fpz.kOhm = 1.9;
        state.lastStatus = "Tüm elektrot empedansları < 2.5 kΩ · Dalga I (1.58 ms), III (3.72 ms), V (5.64 ms) · I–V IPL: 4.06 ms";
        syncToDevicePage("ep-record"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-canal")) {
        state.vhitCanal = btn.getAttribute("data-3d-canal");
        state.lastStatus = `Seçili yarım daire kanalı: ${state.vhitCanal}`;
        refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-impulse")) {
        state.vhitTriggered = true;
        state.vorGain = state.vhitCanal === "Lateral" ? 0.94 : (state.vhitCanal === "RALP" ? 0.89 : 0.91);
        state.lastStatus = `${state.vhitCanal} Kanal Baş Savurma · Baş Hızı 182°/sn · VOR Kazancı: ${state.vorGain.toFixed(2)} (Normal)`;
        syncToDevicePage("impulse"); refreshHostContents(); return;
      }
      if (btn.hasAttribute("data-3d-cal")) {
        state.calRan = true;
        state.probeTubeMm = Math.max(state.probeTubeMm, 28);
        state.lastStatus = `Kalibrasyon tamamlandı · Prob: ${state.probeTubeMm} mm · RT60: ${state.rt60Sec} sn · IEC Tolerans OK`;
        syncToDevicePage("calibrate"); refreshHostContents(); return;
      }
    });
  }

  function findInlineMountPoint() {
    const pane = document.getElementById("paneKontrol");
    if (pane) return { parent: pane, ref: pane.firstChild };
    const k2 = document.getElementById("sudK2DeviceHeroHost");
    if (k2) return { parent: k2, ref: k2.firstChild };
    const sec = document.querySelector(".nx-a5-sec");
    if (sec) return { parent: sec, ref: sec.firstChild };
    return { parent: document.body, ref: document.body.firstChild };
  }

  function open(slugArg) {
    injectStyles();
    const s = normSlug(slugArg) || resolveSlug();
    state.slug = s || "ac40";
    state.open = true;
    state.modalMode = false;

    const exModal = document.getElementById("sud3dModal");
    if (exModal) exModal.remove();

    let wrap = document.getElementById("sud3dConsoleWrap");
    if (!wrap) {
      wrap = document.createElement("section");
      wrap.id = "sud3dConsoleWrap";
      wrap.className = "sud-3d-wrap";
      wrap.setAttribute("data-no-swipe", "1");
      wrap.setAttribute("aria-label", "Etkileşimli 3B Cihaz Simülasyonu");
      const mp = findInlineMountPoint();
      mp.parent.insertBefore(wrap, mp.ref);
    }
    refreshHostContents();
    updateToggleButtons();
    try { wrap.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch {}
  }

  function openModal(slugArg) {
    injectStyles();
    const s = normSlug(slugArg) || resolveSlug();
    state.slug = s || "ac40";
    state.open = true;
    state.modalMode = true;

    const exModal = document.getElementById("sud3dModal");
    if (exModal) exModal.remove();

    const bg = document.createElement("div");
    bg.id = "sud3dModal";
    bg.className = "sud-3d-modal-bg";
    bg.setAttribute("data-no-swipe", "1");
    bg.innerHTML = `<div id="sud3dModalCard" class="sud-3d-modal-card sud-3d-wrap" data-no-swipe="1"></div>`;
    bg.addEventListener("click", (ev) => {
      if (ev.target === bg) close();
    });
    document.body.appendChild(bg);
    refreshHostContents();
  }

  function close() {
    state.open = false;
    if (state.toneActive) {
      state.toneActive = false;
      playAudiometerTone(false);
    }
    const wrap = document.getElementById("sud3dConsoleWrap");
    if (wrap) wrap.remove();
    const mod = document.getElementById("sud3dModal");
    if (mod) mod.remove();
    updateToggleButtons();
  }

  function toggle(slugArg) {
    if (state.open && (!slugArg || normSlug(slugArg) === state.slug)) {
      close();
    } else {
      open(slugArg);
    }
  }

  function updateToggleButtons() {
    document.querySelectorAll("[data-sud-3d-toggle], #sudLcd3dBtn").forEach((b) => {
      b.classList.toggle("is-on", state.open);
      b.setAttribute("aria-pressed", state.open ? "true" : "false");
    });
  }

  function ensureHeadToggleButton() {
    injectStyles();
    const isDevicePage = Boolean(
      document.body && (document.body.dataset.cihazSlug || document.getElementById("paneKontrol") || /^\/cihaz\//i.test(global.location.pathname || ""))
    );
    if (!isDevicePage) return;
    if (document.getElementById("sud3dToggleBtn")) return;

    const headCenter = document.querySelector(".nx-dev-head-bar") || document.querySelector(".nx-a5-sec-head");
    if (headCenter) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "sud3dToggleBtn";
      btn.className = "sud-3d-head-btn";
      btn.setAttribute("data-sud-3d-toggle", "1");
      btn.setAttribute("data-no-translate", "1");
      btn.setAttribute("aria-label", "3B Simülasyon");
      btn.title = "3B Simülasyon";
      btn.innerHTML = `${CUBE_3D_SVG}<span>3B Simülasyon</span>`;
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        toggle();
      });
      headCenter.appendChild(btn);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureHeadToggleButton);
  } else {
    ensureHeadToggleButton();
  }

  global.addEventListener("resize", () => {
    if (state.open) drawActiveScene();
  });

  global.SudDeviceSim3D = {
    open,
    openModal,
    close,
    toggle,
    isOpen: () => state.open,
    getState: () => Object.assign({}, state),
  };
})(window);
