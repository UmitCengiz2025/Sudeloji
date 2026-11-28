window.addEventListener("DOMContentLoaded", () => {
  "use strict";

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  const bridge = window.SudelojiLocalBridge;
  const dsp = new window.SudelojiDSPBus();
  const recorder = new window.SudelojiVoiceRecorder();
  let splWatchdog = null;
  let customMediaItems = [];
  let recordedDraft = null;
  let recInterval = null;
  let recSeconds = 0;

  const state = {
    sessionId: null,
    role: "student",
    deviceType: "normal",
    targetStimulus: "kapi_zili",
    hintLevel: 2,
    setSize: 2,
    uploadCategory: "ev_ici",
    activeCards: [],
    unlockedAt: 0,
    lastTrialId: null,
    trialsCount: 0,
    correctCount: 0,
    snrDb: 12,
    streak: 0,
  };

  // Dakika sayaci (yalniz anonim kullanim istatistigi)
  window.setInterval(() => {
    if (document.visibilityState === "visible") bridge.bumpStat("active_minutes", 1);
  }, 60000);

  function flashVal(el, text) {
    if (!el || el.textContent === text) return;
    el.textContent = text;
    el.classList.remove("val-flash");
    void el.offsetWidth;
    el.classList.add("val-flash");
    window.setTimeout(() => el.classList.remove("val-flash"), 500);
  }

  function createDropdown(hostId, items, initVal, onChange) {
    const host = document.getElementById(hostId);
    if (!host) return;
    let cur = items.find((i) => i.value === initVal) || items[0];
    host.className = "c-dropdown";
    host.innerHTML = `<button type="button" class="c-dd-trigger"><span class="c-dd-text">${cur ? cur.label : "Seçiniz"}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 9l6 6 6-6"/></svg></button><div class="c-dd-menu"></div>`;
    const trig = host.querySelector(".c-dd-trigger"), txt = host.querySelector(".c-dd-text"), menu = host.querySelector(".c-dd-menu");
    function render() {
      menu.innerHTML = "";
      items.forEach((it) => {
        const b = document.createElement("button"); b.type = "button";
        b.className = "c-dd-item" + (cur && it.value === cur.value ? " selected" : "");
        b.innerHTML = `<span>${it.label}</span><span style="color:var(--muted);font-size:11px;">${it.meta || ""}</span>`;
        b.addEventListener("click", (e) => { e.stopPropagation(); cur = it; txt.textContent = it.label; host.classList.remove("open"); render(); onChange(it.value); });
        menu.appendChild(b);
      });
    }
    trig.addEventListener("click", (e) => { e.stopPropagation(); document.querySelectorAll(".c-dropdown.open").forEach((d) => { if (d !== host) d.classList.remove("open"); }); host.classList.toggle("open"); });
    render();
  }
  document.addEventListener("click", () => document.querySelectorAll(".c-dropdown.open").forEach((d) => d.classList.remove("open")));

  // 3 Tema
  const savedTheme = localStorage.getItem("sudeloji_theme") || "pastel";
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.querySelectorAll("#themeSeg button").forEach((b) => {
    b.classList.toggle("active", b.dataset.th === savedTheme);
    b.addEventListener("click", () => {
      document.documentElement.setAttribute("data-theme", b.dataset.th);
      localStorage.setItem("sudeloji_theme", b.dataset.th);
      document.querySelectorAll("#themeSeg button").forEach((x) => x.classList.toggle("active", x === b));
    });
  });

  document.getElementById("hesPill").textContent = `HES: ${bridge.getDeviceHes()}`;

  // Onboarding + Gunluk Aktivasyon
  const onb = new window.SudelojiOnboardingPWA({});
  onb.init(document.getElementById("topActHost"));

  // Dropdownlar
  createDropdown("ddDevice", [
    { value: "normal", label: "Normal İşitme / Eğitim" },
    { value: "isitme_cihazi", label: "İşitme Cihazı" },
    { value: "koklear_implant", label: "Koklear İmplant" },
  ], "normal", (v) => { state.deviceType = v; });

  createDropdown("ddHint", [
    { value: 1, label: "Kademe 1 — Tam Destek (Kart + Çizgi)" },
    { value: 2, label: "Kademe 2 — İşitsel Sandviç (Önce Ses)" },
    { value: 3, label: "Kademe 3 — Yalın İşitsel" },
    { value: 4, label: "Kademe 4 — Saf Test" },
  ], 2, (v) => { state.hintLevel = Number(v); });

  createDropdown("ddSetSize", [
    { value: 2, label: "2 Kart (Ayırt Etme)" },
    { value: 4, label: "4 Kart (Kapalı Set Tanıma)" },
  ], 2, (v) => { state.setSize = Number(v); });

  createDropdown("ddUploadCat", [
    { value: "ev_ici", label: "Ev İçi Sesler" },
    { value: "dis_ortam", label: "Dış Ortam Sesleri" },
    { value: "minimal_ciftler", label: "Minimal Çiftler" },
    { value: "aile_kayit", label: "Aile / Terapist Sesi" },
  ], "ev_ici", (v) => { state.uploadCategory = v; });

  // Kartuslar (Pediatrik Odev Odakli: K1, K2, K3, K5)
  function syncHeaderBadges() {
    const aud = (document.getElementById("audiologistName")?.value || "Sude CENGİZ").trim();
    const pat = (document.getElementById("patientLabel")?.value || "").trim();
    const code = (document.getElementById("caseCode")?.value || "VK-2026-001").trim().toUpperCase();
    const patDisplay = pat ? `${pat} (${code})` : code;
    const hA = document.getElementById("hdrAudiologist"); if (hA) hA.textContent = aud;
    const hP = document.getElementById("hdrPatient"); if (hP) hP.textContent = patDisplay;
    document.querySelectorAll(".card > h3").forEach((h3) => {
      if (h3.textContent.includes("Oturum Kimliği") || h3.textContent.includes("Bize Ulaşın") || h3.textContent.includes("Prototip") || h3.textContent.includes("KVKK")) return;
      let badge = h3.querySelector(".card-badge-pair");
      if (!badge) { badge = document.createElement("span"); badge.className = "card-badge-pair"; h3.appendChild(badge); }
      badge.textContent = `${aud} · ${patDisplay}`;
    });
  }
  ["audiologistName", "patientLabel", "caseCode"].forEach((id) => {
    const el = document.getElementById(id); if (el) el.addEventListener("input", syncHeaderBadges);
  });
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.go)));
  if (window.SudelojiQR && document.getElementById("contactQrBox")) {
    window.SudelojiQR.mount(document.getElementById("contactQrBox"), "https://odyoloji.nextr.tr");
  }
  if (window.SudelojiChildStudio && document.getElementById("childStudioMount")) {
    new window.SudelojiChildStudio({
      dsp,
      getSessionId: () => state.sessionId,
      getPatientLabel: () => (document.getElementById("patientLabel")?.value || "Arkadaşım").trim(),
    }).mount(document.getElementById("childStudioMount"));
  }
  window.setTimeout(syncHeaderBadges, 200);

  const k2 = new window.SudelojiK2Clinical({ dsp, getSessionId: () => state.sessionId, getCustomMedia: () => customMediaItems });
  k2.mount(document.getElementById("k2MountPoint"));

  const k3 = new window.SudelojiK3Biometrics({ dsp, getSessionId: () => state.sessionId, getLastTrialId: () => state.lastTrialId, getWsClient: () => null });
  k3.mount(document.getElementById("k3MountPoint"));

  const k5 = new window.SudelojiK5Academic({ getActiveCaseCode: () => document.getElementById("caseCode").value.trim().toUpperCase(), getActiveSessionId: () => state.sessionId });
  k5.mount(document.getElementById("k5MountPoint"));

  function switchView(name) {
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    if (name === "k2") { k2.refreshMediaSources(); k2.syncAudiogramsFromServer(); }
    if (name === "report") k5.refreshAll();
  }
  document.querySelectorAll(".nav-btn").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.view)));

  dsp.attachOscilloscope(document.getElementById("therapistOsc"));

  function getAllStimuli() { return [...customMediaItems, ...window.SUDELOJI_STIMULI]; }
  function findStimulus(id) { return getAllStimuli().find((s) => s.id === id) || window.SUDELOJI_STIMULI[0]; }

  function refreshTargetDropdown() {
    const list = getAllStimuli().map((s) => ({ value: s.id, label: s.label, meta: s.audio_url ? `${s.group} · Kayıt` : s.group }));
    if (!list.some((x) => x.value === state.targetStimulus)) state.targetStimulus = list[0].value;
    createDropdown("ddTarget", list, state.targetStimulus, (v) => { state.targetStimulus = v; });
  }

  async function loadMediaLibrary() {
    const r = await fetch("/api/media");
    if (!r.ok) return;
    customMediaItems = (await r.json()).items || [];
    refreshTargetDropdown();
    k2.refreshMediaSources();

    const host = document.getElementById("mediaLibraryList");
    if (!customMediaItems.length) {
      host.innerHTML = '<div class="log-item"><span>Henüz aile sesi kaydı eklenmedi.</span></div>';
      return;
    }
    host.innerHTML = "";
    customMediaItems.forEach((item) => {
      const row = document.createElement("div"); row.className = "log-item";
      row.innerHTML = `<div><div>${item.label}</div><div style="font-size:11px;color:var(--muted);">${item.group}${item.speaker_tag ? " · " + item.speaker_tag : ""}</div></div><div class="btn-row"><button type="button" class="btn" data-a="play">Dinle</button><button type="button" class="btn" data-a="use">Hedef Seç</button><button type="button" class="btn danger" data-a="del">Sil</button></div>`;
      row.querySelector('[data-a="play"]').addEventListener("click", () => dsp.playStimulus({ audio_url: item.audio_url, snr_db: 18 }));
      row.querySelector('[data-a="use"]').addEventListener("click", () => { state.targetStimulus = item.id; refreshTargetDropdown(); switchView("control"); });
      row.querySelector('[data-a="del"]').addEventListener("click", async () => { await fetch(`/api/media/${encodeURIComponent(item.id)}`, { method: "DELETE" }); await loadMediaLibrary(); });
      host.appendChild(row);
    });
  }

  // Oturum baslat
  async function ensureSession() {
    if (state.sessionId) return state.sessionId;
    const code = document.getElementById("caseCode").value.trim().toUpperCase() || "VK-2026-001";
    await fetch("/api/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ case_code: code, device_type: state.deviceType }) });
    const r = await fetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ case_code: code, role: "student", cartridge_id: "K1" }) });
    const d = await r.json();
    if (!r.ok) { alert(d.error || "Oturum açılamadı."); return null; }
    state.sessionId = d.session_id;
    document.getElementById("sessionPill").textContent = `Oturum: ${state.sessionId}`;
    return state.sessionId;
  }

  document.getElementById("startSesBtn").addEventListener("click", async () => {
    state.sessionId = null; state.trialsCount = 0; state.correctCount = 0; state.streak = 0;
    const sid = await ensureSession();
    if (sid) document.getElementById("k1Prompt").textContent = `Oturum açıldı (${sid}). 'Sesi Çal ve Kartları Sun' düğmesine basın.`;
  });

  // SPL Bekcisi
  document.getElementById("toggleSplBtn").addEventListener("click", async (e) => {
    const btn = e.currentTarget, badge = document.getElementById("splBadge");
    if (splWatchdog) { splWatchdog.stop(); splWatchdog = null; btn.textContent = "Ortam SPL Aç"; badge.textContent = "SPL: Kapalı"; return; }
    try {
      splWatchdog = new window.SudelojiSPLWatchdog((db) => { badge.textContent = `SPL: ${db} dBA`; });
      await splWatchdog.start();
      btn.textContent = "SPL Durdur";
    } catch { splWatchdog = null; badge.textContent = "SPL: İzin Yok"; }
  });

  // Surgu etiketleri
  const pitchRange = document.getElementById("pitchRange"), durRange = document.getElementById("durRange"), snrRange = document.getElementById("snrRange");
  pitchRange.addEventListener("input", () => { document.getElementById("pitchLbl").textContent = `${Number(pitchRange.value).toFixed(2)}x`; });
  durRange.addEventListener("input", () => { document.getElementById("durLbl").textContent = `${durRange.value} ms`; });
  snrRange.addEventListener("input", () => {
    state.snrDb = Number(snrRange.value);
    document.getElementById("snrLbl").textContent = state.snrDb >= 18 ? "Sessiz (+18 dB)" : `${state.snrDb >= 0 ? "+" : ""}${state.snrDb} dB`;
  });

  // Tek Cihaz / Tablet Uzerinde Interaktif Kart Uygulamasi (K1)
  function renderPracticeCards(cards, locked) {
    const grid = document.getElementById("practiceCards");
    grid.innerHTML = "";
    grid.classList.toggle("locked", locked);
    cards.forEach((m) => {
      const btn = document.createElement("button"); btn.type = "button"; btn.className = "prac-card";
      const vis = m.image_url
        ? `<img src="${m.image_url}" alt="${m.label}" style="width:68px;height:68px;object-fit:cover;border-radius:10px;"/>`
        : `<svg viewBox="0 0 24 24">${window.SUDELOJI_ICON_PATHS[m.icon] || window.SUDELOJI_ICON_PATHS.wave}</svg>`;
      btn.innerHTML = `${vis}<span>${m.label}</span>`;
      btn.addEventListener("click", () => handleCardChoice(m, btn));
      grid.appendChild(btn);
    });
  }

  document.getElementById("runTrialBtn").addEventListener("click", async () => {
    const sid = await ensureSession();
    if (!sid) return;
    const all = getAllStimuli();
    const target = findStimulus(state.targetStimulus);
    const others = all.filter((x) => x.id !== target.id).sort(() => Math.random() - 0.5).slice(0, state.setSize - 1);
    const cards = [target, ...others].sort(() => Math.random() - 0.5);
    state.activeCards = cards;
    state.unlockedAt = 0;

    if (state.hintLevel === 1) renderPracticeCards(cards, true);
    else document.getElementById("practiceCards").innerHTML = "";

    document.getElementById("k1Prompt").textContent = "Dinleyelim...";
    if (state.hintLevel <= 2 && typeof navigator.vibrate === "function") navigator.vibrate(250);

    await dsp.playStimulus({
      target_stimulus: target.id,
      audio_url: target.audio_url || null,
      pitch_ratio: Number(pitchRange.value),
      duration_ms: Number(durRange.value),
      snr_db: state.snrDb,
    });
    renderPracticeCards(cards, false);
    state.unlockedAt = performance.now();
    document.getElementById("k1Prompt").textContent = "Hangisini duydun? Kartı seçin.";
  });

  async function handleCardChoice(picked, btnEl) {
    if (!state.unlockedAt) return;
    const rtMs = Math.max(80, Math.round(performance.now() - state.unlockedAt));
    state.unlockedAt = 0;
    const target = findStimulus(state.targetStimulus);
    const isOk = picked.id === target.id;
    btnEl.classList.add(isOk ? "ok" : "bad");
    document.getElementById("practiceCards").classList.add("locked");

    // 2-Down / 1-Up adaptif SNR
    if (isOk) {
      if (state.hintLevel < 4) dsp.playRewardChime();
      state.streak += 1;
      if (state.streak >= 2) { state.snrDb = Math.max(-6, state.snrDb - 3); state.streak = 0; }
    } else {
      state.streak = 0;
      state.snrDb = Math.min(18, state.snrDb + 3);
    }
    snrRange.value = String(state.snrDb);
    document.getElementById("snrLbl").textContent = state.snrDb >= 18 ? "Sessiz (+18 dB)" : `${state.snrDb >= 0 ? "+" : ""}${state.snrDb} dB`;

    const r = await fetch("/api/trials", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: state.sessionId, task_type: state.setSize === 2 ? "discrimination" : "recognition", target_stimulus: target.id, selected_stimulus: picked.id, is_correct: isOk, rt_ms: rtMs, snr_db: state.snrDb, hint_level: state.hintLevel }),
    });
    const saved = await r.json();
    state.lastTrialId = saved.trial_id;
    state.trialsCount += 1;
    if (isOk) state.correctCount += 1;
    flashVal(document.getElementById("kpiTrials"), String(state.trialsCount));
    flashVal(document.getElementById("kpiAcc"), `%${Math.round((state.correctCount / state.trialsCount) * 100)}`);
    flashVal(document.getElementById("kpiRt"), `${rtMs} ms`);
    flashVal(document.getElementById("kpiSnr"), `${state.snrDb >= 0 ? "+" : ""}${state.snrDb} dB`);
    document.getElementById("k1Prompt").textContent = isOk ? `Harika! Doğru yanıt (${rtMs} ms).` : `Yanıt kaydedildi (Hedef: ${target.label}).`;
    k3.ingestTrialResult({ trial_id: saved.trial_id, is_correct: isOk, rt_ms: rtMs });
  }

  // Aile Sesi Kayit & Yukleme
  const recStart = document.getElementById("recStartBtn"), recStop = document.getElementById("recStopBtn"), recPlay = document.getElementById("recPlayBtn"), recSave = document.getElementById("recSaveBtn");
  recStart.addEventListener("click", async () => {
    try {
      await recorder.start();
      recordedDraft = null; recSeconds = 0;
      document.getElementById("recTimer").textContent = "00:00";
      document.getElementById("recStatus").textContent = "Kayıt sürüyor...";
      recStart.disabled = true; recStop.disabled = false; recPlay.disabled = true; recSave.disabled = true;
      recInterval = window.setInterval(() => { recSeconds += 1; document.getElementById("recTimer").textContent = `${String(Math.floor(recSeconds / 60)).padStart(2, "0")}:${String(recSeconds % 60).padStart(2, "0")}`; }, 1000);
    } catch { document.getElementById("recStatus").textContent = "Mikrofon izni alınamadı."; }
  });
  recStop.addEventListener("click", async () => {
    if (recInterval) { window.clearInterval(recInterval); recInterval = null; }
    recordedDraft = await recorder.stop();
    recStart.disabled = false; recStop.disabled = true; recPlay.disabled = false; recSave.disabled = false;
    document.getElementById("recStatus").textContent = `Kayıt hazır (${(recordedDraft.durationMs / 1000).toFixed(1)} sn)`;
  });
  recPlay.addEventListener("click", () => {
    if (!recordedDraft) return;
    const u = URL.createObjectURL(recordedDraft.blob), a = new Audio(u);
    a.addEventListener("ended", () => URL.revokeObjectURL(u), { once: true }); a.play();
  });
  recSave.addEventListener("click", async () => {
    if (!recordedDraft) return;
    const lbl = document.getElementById("recLabel").value.trim();
    if (lbl.length < 2) { alert("Kayıt etiketi yazın."); return; }
    const fd = new FormData();
    fd.append("label", lbl); fd.append("category", "aile_kayit"); fd.append("speaker_tag", document.getElementById("recSpeaker").value.trim());
    fd.append("audio", recordedDraft.blob, `aile${recordedDraft.ext}`);
    await fetch("/api/media/upload", { method: "POST", body: fd });
    document.getElementById("recLabel").value = ""; recordedDraft = null; recPlay.disabled = true; recSave.disabled = true;
    await loadMediaLibrary();
  });
  document.getElementById("uploadMediaBtn").addEventListener("click", async () => {
    const lbl = document.getElementById("upLabel").value.trim(), aIn = document.getElementById("upAudio");
    if (lbl.length < 2 || !aIn.files.length) { alert("Uyaran adı ve ses dosyası zorunludur."); return; }
    const fd = new FormData();
    fd.append("label", lbl); fd.append("category", state.uploadCategory); fd.append("audio", aIn.files[0]);
    if (document.getElementById("upImage").files.length) fd.append("image", document.getElementById("upImage").files[0]);
    await fetch("/api/media/upload", { method: "POST", body: fd });
    document.getElementById("upLabel").value = ""; aIn.value = "";
    await loadMediaLibrary();
  });

  loadMediaLibrary();
});


  // Prototip Modu: Acilista Kurulum/Aktivasyon penceresi Karsilama sayfasini kapatmasin
  (function initWelcomeAndProtoBypass() {
    document.querySelectorAll("#welcomeTabs [data-wtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.wtab;
        document.querySelectorAll("#welcomeTabs [data-wtab]").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll("[data-wpanel]").forEach((p) => p.classList.toggle("active", p.dataset.wpanel === key));
      });
    });

    window.addEventListener("sudeloji:archive-changed", (ev) => {
      const n = (ev.detail && ev.detail.count) || 0;
      const el = document.getElementById("welcomeArchiveStat");
      if (el) el.textContent = `Şu an ${n} özel gerçek kart + 8 yerleşik ses hazır.`;
    });

    let userOpenedOnb = false;
    const topHost = document.getElementById("topActHost");
    if (topHost) {
      topHost.addEventListener("click", () => {
        userOpenedOnb = true;
        document.querySelectorAll("[data-proto-modal-hide='1']").forEach((m) => {
          m.style.display = "";
          m.removeAttribute("data-proto-modal-hide");
        });
      }, true);
    }

    function checkAndSoftenModal() {
      document.querySelectorAll("body > div").forEach((el) => {
        if (!el.textContent || !el.textContent.includes("Sudeloji Kurulum, İzinler ve Günlük Aktivasyon")) return;
        const card = el.firstElementChild;
        if (card && !card.querySelector(".proto-close-x")) {
          const closeBtn = document.createElement("button");
          closeBtn.type = "button";
          closeBtn.className = "btn proto-close-x";
          closeBtn.textContent = "× Karşılama Sayfasına Dön";
          closeBtn.style.cssText = "position:absolute; top:12px; right:12px; z-index:5; font-size:11px; padding:4px 9px;";
          if (getComputedStyle(card).position === "static") card.style.position = "relative";
          closeBtn.addEventListener("click", () => {
            userOpenedOnb = false;
            el.style.display = "none";
            el.setAttribute("data-proto-modal-hide", "1");
          });
          card.appendChild(closeBtn);
        }
        if (!userOpenedOnb) {
          el.style.display = "none";
          el.setAttribute("data-proto-modal-hide", "1");
        }
      });
    }

    [0, 80, 220, 500, 1000].forEach((ms) => window.setTimeout(checkAndSoftenModal, ms));
  
  // K4 Pasif Akustik Mercek + 6 Rol + QR Eslesme + Kalibrasyon + ODY372 Sunum Baslat
  (function initEcosystemModules() {
    if (window.SudelojiK4AcousticPWA && document.getElementById("k4MountPoint")) {
      new window.SudelojiK4AcousticPWA().mount(document.getElementById("k4MountPoint"));
    }
    if (window.SudelojiEcosystemHub) {
      const hub = new window.SudelojiEcosystemHub({ switchView });
      hub.init();
      window.__sudelojiHub = hub;
    }
  })();

})();
