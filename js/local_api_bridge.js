(function (global) {
  "use strict";

  const DB_KEY = "sudeloji_pwa_local_db_v1";
  const HES_KEY = "sudeloji_pwa_device_hes_v1";
  const PROFILE_KEY = "sudeloji_pwa_member_profile_v1";
  const ACT_KEY = "sudeloji_pwa_daily_activation_v1";
  const STATS_KEY = "sudeloji_pwa_usage_counters_v1";
  const API_BASE_KEY = "sudeloji_pwa_admin_api_base_v1";
  const IDB_NAME = "sudeloji_local_media_v1";

  const CASE_RE = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;
  const FORBIDDEN_CAM_KEYS = new Set(["image", "frame", "video", "photo", "snapshot"]);

  function randHex(len) {
    const arr = new Uint8Array(Math.ceil(len / 2));
    if (global.crypto && global.crypto.getRandomValues) global.crypto.getRandomValues(arr);
    else for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, len).toUpperCase();
  }

  function getDeviceHes() {
    let hes = localStorage.getItem(HES_KEY);
    if (!hes || !/^HES-SUD-[0-9A-F]{4}-[0-9A-F]{4}$/.test(hes)) {
      hes = `HES-SUD-${randHex(4)}-${randHex(4)}`;
      localStorage.setItem(HES_KEY, hes);
    }
    return hes;
  }

  function getAdminApiBase() {
    const saved = (localStorage.getItem(API_BASE_KEY) || "").trim().replace(/\/+$/, "");
    if (saved) return saved;
    if (global.location.hostname === "127.0.0.1" || global.location.hostname === "localhost") {
      return `${global.location.protocol}//${global.location.host}`;
    }
    return "https://api.odyoloji.nextr.tr";
  }

  function setAdminApiBase(url) {
    const clean = String(url || "").trim().replace(/\/+$/, "");
    localStorage.setItem(API_BASE_KEY, clean);
    return getAdminApiBase();
  }

  function loadStore() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DB_KEY) || "null");
      if (parsed && typeof parsed === "object") {
        parsed.cases = parsed.cases || [];
        parsed.sessions = parsed.sessions || [];
        parsed.trials = parsed.trials || [];
        parsed.telemetry = parsed.telemetry || [];
        parsed.audiograms = parsed.audiograms || [];
        parsed.media = parsed.media || [];
        parsed.homework_packs = parsed.homework_packs || [];
        parsed.seq = parsed.seq || { trial: 1, snap: 1, ag: 1 };
        return parsed;
      }
    } catch {}
    return {
      cases: [],
      sessions: [],
      trials: [],
      telemetry: [],
      audiograms: [],
      media: [],
      homework_packs: [],
      seq: { trial: 1, snap: 1, ag: 1 },
    };
  }

  function saveStore(st) {
    localStorage.setItem(DB_KEY, JSON.stringify(st));
  }

  function getUsageStats() {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const s = JSON.parse(localStorage.getItem(STATS_KEY) || "null");
      if (s && s.date === today) return s;
    } catch {}
    const fresh = {
      date: today,
      k1_trials: 0,
      k2_events: 0,
      k3_events: 0,
      k5_exports: 0,
      active_minutes: 1,
      theme: localStorage.getItem("sudeloji_theme") || "panel",
      device_form: global.innerWidth < 680 ? "mobile" : global.innerWidth < 1024 ? "tablet" : "desktop",
    };
    localStorage.setItem(STATS_KEY, JSON.stringify(fresh));
    return fresh;
  }

  function bumpStat(key, delta) {
    const s = getUsageStats();
    s[key] = (Number(s[key]) || 0) + (delta || 1);
    s.theme = localStorage.getItem("sudeloji_theme") || "panel";
    localStorage.setItem(STATS_KEY, JSON.stringify(s));
    return s;
  }

  // IndexedDB: Yalniz kullanici cihazinda ses/gorsel kaydi (sifir bulut yuklemesi)
  function openMediaIDB() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) { reject(new Error("IndexedDB desteklenmiyor.")); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains("blobs")) req.result.createObjectStore("blobs");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPutBlob(key, blob) {
    const idb = await openMediaIDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction("blobs", "readwrite");
      tx.objectStore("blobs").put(blob, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbGetBlob(key) {
    const idb = await openMediaIDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction("blobs", "readonly");
      const req = tx.objectStore("blobs").get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbDeleteBlob(key) {
    const idb = await openMediaIDB();
    return new Promise((resolve) => {
      const tx = idb.transaction("blobs", "readwrite");
      tx.objectStore("blobs").delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  const blobUrlCache = new Map();
  async function resolveLocalBlobUrl(key) {
    if (!key) return null;
    if (blobUrlCache.has(key)) return blobUrlCache.get(key);
    try {
      const blob = await idbGetBlob(key);
      if (!blob) return null;
      const u = URL.createObjectURL(blob);
      blobUrlCache.set(key, u);
      return u;
    } catch { return null; }
  }

  function jsonResp(obj, status) {
    return new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  function textResp(txt, status, mime) {
    return new Response(txt, {
      status: status || 200,
      headers: { "Content-Type": mime || "text/plain; charset=utf-8" },
    });
  }

  function isoNow() { return new Date().toISOString().slice(0, 19) + "Z"; }

  function buildConfusion(trials) {
    const scored = trials.filter((t) => t.target_stimulus && t.selected_stimulus);
    if (!scored.length) return { labels: [], matrix: [], row_totals: [], total_scored: 0, accuracy_pct: null, top_confusions: [] };
    const freq = {};
    scored.forEach((t) => {
      freq[t.target_stimulus] = (freq[t.target_stimulus] || 0) + 1;
      freq[t.selected_stimulus] = (freq[t.selected_stimulus] || 0) + 1;
    });
    const labels = Object.keys(freq).sort((a, b) => freq[b] - freq[a]).slice(0, 12);
    const idx = Object.fromEntries(labels.map((l, i) => [l, i]));
    const n = labels.length;
    const matrix = Array.from({ length: n }, () => new Array(n).fill(0));
    const pairs = {};
    let total = 0, ok = 0;
    scored.forEach((t) => {
      if (!(t.target_stimulus in idx) || !(t.selected_stimulus in idx)) return;
      matrix[idx[t.target_stimulus]][idx[t.selected_stimulus]] += 1;
      total += 1;
      if (t.is_correct === 1 || t.target_stimulus === t.selected_stimulus) ok += 1;
      else {
        const k = `${t.target_stimulus}||${t.selected_stimulus}`;
        pairs[k] = (pairs[k] || 0) + 1;
      }
    });
    const top = Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, count]) => {
      const [target, selected] = k.split("||");
      return { target, selected, count };
    });
    return {
      labels,
      matrix,
      row_totals: matrix.map((r) => r.reduce((a, b) => a + b, 0)),
      total_scored: total,
      accuracy_pct: total ? Math.round((ok / total) * 1000) / 10 : null,
      top_confusions: top,
    };
  }

  function buildSessionStats(st, ses) {
    const ts = st.trials.filter((t) => t.session_id === ses.session_id);
    const scored = ts.filter((t) => t.is_correct !== null && t.is_correct !== undefined);
    const correct = scored.filter((t) => t.is_correct === 1).length;
    const rts = ts.map((t) => t.rt_ms).filter((v) => typeof v === "number");
    const snrs = ts.map((t) => t.snr_db).filter((v) => typeof v === "number");
    const d = new Date(ses.started_at);
    return {
      session_id: ses.session_id,
      case_code: ses.case_code,
      role: ses.role,
      cartridge_id: ses.cartridge_id,
      started_at: ses.started_at,
      ended_at: ses.ended_at || null,
      date_label: isNaN(d.getTime()) ? ses.started_at.slice(0, 16) : d.toLocaleString("tr-TR"),
      week_label: ses.started_at.slice(0, 10),
      total_trials: ts.length,
      scored_trials: scored.length,
      correct_trials: correct,
      accuracy_pct: scored.length ? Math.round((correct / scored.length) * 1000) / 10 : null,
      mean_rt_ms: rts.length ? Math.round((rts.reduce((a, b) => a + b, 0) / rts.length) * 10) / 10 : null,
      mean_snr_db: snrs.length ? Math.round((snrs.reduce((a, b) => a + b, 0) / snrs.length) * 10) / 10 : null,
      avg_room_spl: null,
      fatigue_triggered: false,
    };
  }

  function buildCsvFromTrials(st, trials) {
    const sMap = Object.fromEntries(st.sessions.map((s) => [s.session_id, s]));
    const header = [
      "vaka_kodu", "oturum_id", "rol", "kartus", "deneme_id", "gorev_tipi",
      "hedef_uyaran", "secilen_uyaran", "dogru", "rt_ms", "snr_db", "ipucu_kademesi", "zaman_utc",
    ];
    const rows = [header.join(",")];
    trials.forEach((t) => {
      const s = sMap[t.session_id] || {};
      rows.push([
        s.case_code || "", t.session_id, s.role || "", s.cartridge_id || "",
        t.trial_id, t.task_type || "", t.target_stimulus || "", t.selected_stimulus || "",
        t.is_correct ?? "", t.rt_ms ?? "", t.snr_db ?? "", t.hint_level ?? "", t.created_at || "",
      ].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","));
    });
    return "\ufeff" + rows.join("\r\n");
  }

  // CRC32 for SDL1 homework code import
  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABLE[i] = c >>> 0;
  }
  function crc32Hex(asciiStr) {
    let crc = 0xffffffff;
    for (let i = 0; i < asciiStr.length; i++) crc = CRC_TABLE[(crc ^ asciiStr.charCodeAt(i)) & 0xff] ^ (crc >>> 8);
    return ((crc ^ 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, "0");
  }

  async function handleLocalApi(urlObj, init) {
    const path = urlObj.pathname;
    const method = ((init && init.method) || "GET").toUpperCase();
    const st = loadStore();

    let body = {};
    if (init && init.body && typeof init.body === "string") {
      try { body = JSON.parse(init.body); } catch {}
    }

    if (path === "/api/health") {
      return jsonResp({ status: "ok", mode: "pwa_local_hes", device_hes: getDeviceHes() });
    }

    if (path === "/api/cases") {
      if (method === "GET") return jsonResp({ cases: st.cases });
      const code = String(body.case_code || "").trim().toUpperCase();
      if (!CASE_RE.test(code)) return jsonResp({ error: "KVKK kurali: Anonim vaka kodu 3-32 karakter buyuk harf/rakam olmalidir." }, 400);
      const now = isoNow();
      let found = st.cases.find((c) => c.case_code === code);
      if (found) {
        found.device_type = body.device_type || found.device_type;
        found.updated_at = now;
      } else {
        found = { case_code: code, age_months: body.age_months || null, device_type: body.device_type || "normal", notes: body.notes || "", created_at: now, updated_at: now };
        st.cases.unshift(found);
      }
      saveStore(st);
      return jsonResp(found, 201);
    }

    if (path === "/api/sessions" && method === "POST") {
      const code = String(body.case_code || "").trim().toUpperCase();
      if (!CASE_RE.test(code)) return jsonResp({ error: "Geçersiz anonim vaka kodu." }, 400);
      const now = isoNow();
      if (!st.cases.some((c) => c.case_code === code)) {
        st.cases.unshift({ case_code: code, device_type: "normal", notes: "", created_at: now, updated_at: now });
      }
      const ses = {
        session_id: `SES-${now.slice(0, 10).replace(/-/g, "")}-${randHex(6)}`,
        case_code: code,
        role: body.role || "student",
        cartridge_id: body.cartridge_id || "K1",
        room_code: body.room_code || null,
        started_at: now,
        ended_at: null,
      };
      st.sessions.push(ses);
      saveStore(st);
      return jsonResp(ses, 201);
    }

    const sesSumM = path.match(/^\/api\/sessions\/([^/]+)\/summary$/);
    if (sesSumM) {
      const ses = st.sessions.find((s) => s.session_id === decodeURIComponent(sesSumM[1]));
      if (!ses) return jsonResp({ error: "Oturum bulunamadı." }, 404);
      return jsonResp(buildSessionStats(st, ses));
    }

    const sesEndM = path.match(/^\/api\/sessions\/([^/]+)\/end$/);
    if (sesEndM && method === "POST") {
      const ses = st.sessions.find((s) => s.session_id === decodeURIComponent(sesEndM[1]));
      if (!ses) return jsonResp({ error: "Oturum bulunamadı." }, 404);
      ses.ended_at = isoNow();
      saveStore(st);
      return jsonResp(ses);
    }

    const sesAgM = path.match(/^\/api\/sessions\/([^/]+)\/audiograms$/);
    if (sesAgM) {
      const sid = decodeURIComponent(sesAgM[1]);
      return jsonResp({ session_id: sid, points: st.audiograms.filter((p) => p.session_id === sid) });
    }

    const sesCsvM = path.match(/^\/api\/sessions\/([^/]+)\/export\/csv$/);
    if (sesCsvM) {
      bumpStat("k5_exports", 1);
      const sid = decodeURIComponent(sesCsvM[1]);
      return textResp(buildCsvFromTrials(st, st.trials.filter((t) => t.session_id === sid)), 200, "text/csv; charset=utf-8");
    }

    if (path === "/api/trials" && method === "POST") {
      if (!body.session_id || !body.target_stimulus) return jsonResp({ error: "session_id ve target_stimulus zorunludur." }, 400);
      const rec = {
        trial_id: st.seq.trial++,
        session_id: body.session_id,
        task_type: body.task_type || "recognition",
        target_stimulus: body.target_stimulus,
        selected_stimulus: body.selected_stimulus || null,
        is_correct: body.is_correct === null || body.is_correct === undefined ? null : (body.is_correct ? 1 : 0),
        rt_ms: body.rt_ms ?? null,
        snr_db: body.snr_db ?? 18,
        hint_level: body.hint_level ?? 2,
        created_at: isoNow(),
      };
      st.trials.push(rec);
      saveStore(st);
      if (String(rec.task_type).startsWith("ling") || String(rec.task_type).startsWith("rgdt")) bumpStat("k2_events", 1);
      else if (String(rec.task_type).startsWith("vra")) bumpStat("k3_events", 1);
      else bumpStat("k1_trials", 1);
      return jsonResp(rec, 201);
    }

    if (path === "/api/telemetry" && method === "POST") {
      for (const k of Object.keys(body)) {
        if (FORBIDDEN_CAM_KEYS.has(k.toLowerCase())) return jsonResp({ error: "KVKK engeli: Ham görüntü kaydedilemez." }, 400);
      }
      const snap = { snap_id: st.seq.snap++, ...body, created_at: isoNow() };
      st.telemetry.push(snap);
      saveStore(st);
      bumpStat("k3_events", 1);
      return jsonResp(snap, 201);
    }

    if (path === "/api/audiograms" && method === "POST") {
      const pt = { point_id: st.seq.ag++, ...body, created_at: isoNow() };
      st.audiograms.push(pt);
      saveStore(st);
      bumpStat("k2_events", 1);
      return jsonResp(pt, 201);
    }

    // Medya (IndexedDB — yalniz cihazda saklanir)
    if (path === "/api/media" && method === "GET") {
      const items = [];
      for (const m of st.media) {
        const audioUrl = await resolveLocalBlobUrl(m.audio_key);
        const imgUrl = await resolveLocalBlobUrl(m.image_key);
        if (audioUrl) items.push({ ...m, audio_url: audioUrl, image_url: imgUrl });
      }
      return jsonResp({ items });
    }

    if (path === "/api/media/upload" && method === "POST" && init && init.body instanceof FormData) {
      const fd = init.body;
      const label = String(fd.get("label") || "").trim();
      const category = String(fd.get("category") || "aile_kayit");
      const audio = fd.get("audio");
      const image = fd.get("image");
      if (label.length < 2 || !audio) return jsonResp({ error: "Etiket ve ses dosyası zorunludur." }, 400);

      const id = `local_${randHex(8).toLowerCase()}`;
      const audioKey = `aud_${id}`;
      await idbPutBlob(audioKey, audio);
      let imageKey = null;
      if (image && image.size > 0) {
        imageKey = `img_${id}`;
        await idbPutBlob(imageKey, image);
      }
      const groupMap = { ev_ici: "Ev İçi", dis_ortam: "Dış Ortam", minimal_ciftler: "Minimal Çiftler", aile_kayit: "Aile / Terapist Sesi" };
      const rec = {
        id,
        label,
        category,
        group: groupMap[category] || "Özel",
        speaker_tag: String(fd.get("speaker_tag") || ""),
        icon: category === "aile_kayit" ? "mic" : "wave",
        audio_key: audioKey,
        image_key: imageKey,
        created_at: isoNow(),
      };
      st.media.unshift(rec);
      saveStore(st);
      return jsonResp({ ...rec, audio_url: await resolveLocalBlobUrl(audioKey), image_url: await resolveLocalBlobUrl(imageKey) }, 201);
    }

    const delMedM = path.match(/^\/api\/media\/([^/]+)$/);
    if (delMedM && method === "DELETE") {
      const id = decodeURIComponent(delMedM[1]);
      const found = st.media.find((m) => m.id === id);
      if (found) {
        if (found.audio_key) await idbDeleteBlob(found.audio_key);
        if (found.image_key) await idbDeleteBlob(found.image_key);
        st.media = st.media.filter((m) => m.id !== id);
        saveStore(st);
      }
      return jsonResp({ status: "deleted", id });
    }

    // K5 Akademik uclar
    const caseSesM = path.match(/^\/api\/academic\/cases\/([^/]+)\/sessions$/);
    if (caseSesM) {
      const code = decodeURIComponent(caseSesM[1]).toUpperCase();
      return jsonResp({ case_code: code, sessions: st.sessions.filter((s) => s.case_code === code).map((s) => buildSessionStats(st, s)) });
    }

    if (path === "/api/academic/confusion") {
      const sid = urlObj.searchParams.get("session_id");
      const code = (urlObj.searchParams.get("case_code") || "").toUpperCase();
      let list = [];
      if (sid) list = st.trials.filter((t) => t.session_id === sid);
      else if (code) {
        const sids = new Set(st.sessions.filter((s) => s.case_code === code).map((s) => s.session_id));
        list = st.trials.filter((t) => sids.has(t.session_id));
      }
      return jsonResp(buildConfusion(list));
    }

    const caseLongM = path.match(/^\/api\/academic\/cases\/([^/]+)\/longitudinal$/);
    if (caseLongM) {
      const code = decodeURIComponent(caseLongM[1]).toUpperCase();
      const ses = st.sessions.filter((s) => s.case_code === code).map((s) => buildSessionStats(st, s)).filter((s) => s.total_trials > 0);
      const deltas = { accuracy_pct: null, mean_rt_ms: null, mean_snr_db: null };
      if (ses.length >= 2) {
        const a = ses[0], b = ses[ses.length - 1];
        if (a.accuracy_pct !== null && b.accuracy_pct !== null) deltas.accuracy_pct = Math.round((b.accuracy_pct - a.accuracy_pct) * 10) / 10;
        if (a.mean_rt_ms !== null && b.mean_rt_ms !== null) deltas.mean_rt_ms = Math.round((b.mean_rt_ms - a.mean_rt_ms) * 10) / 10;
        if (a.mean_snr_db !== null && b.mean_snr_db !== null) deltas.mean_snr_db = Math.round((b.mean_snr_db - a.mean_snr_db) * 10) / 10;
      }
      return jsonResp({
        case_code: code,
        session_count: ses.length,
        sessions: ses,
        weekly: ses.map((s) => ({ week: s.week_label, session_count: 1, total_trials: s.total_trials, accuracy_pct: s.accuracy_pct, mean_rt_ms: s.mean_rt_ms, mean_snr_db: s.mean_snr_db })),
        deltas,
      });
    }

    if (path === "/api/academic/retest") {
      const sa = st.sessions.find((s) => s.session_id === urlObj.searchParams.get("session_a"));
      const sb = st.sessions.find((s) => s.session_id === urlObj.searchParams.get("session_b"));
      if (!sa || !sb) return jsonResp({ error: "Oturum bulunamadı." }, 404);
      const a = buildSessionStats(st, sa), b = buildSessionStats(st, sb);
      const diffAcc = a.accuracy_pct !== null && b.accuracy_pct !== null ? Math.round((b.accuracy_pct - a.accuracy_pct) * 10) / 10 : null;
      const diffRt = a.mean_rt_ms !== null && b.mean_rt_ms !== null ? Math.round((b.mean_rt_ms - a.mean_rt_ms) * 10) / 10 : null;
      return jsonResp({
        session_a: a,
        session_b: b,
        shared_stimuli: [],
        delta_accuracy_pct: diffAcc,
        delta_mean_rt_ms: diffRt,
        item_consistency_pct: diffAcc !== null ? Math.max(0, Math.round((100 - Math.abs(diffAcc)) * 10) / 10) : null,
        audiogram_mad_db: null,
        reliability_grade: diffAcc !== null && Math.abs(diffAcc) <= 10 ? "Yüksek Tutarlılık" : "İnceleme Gerekir",
        verdict: "Yerel cihaz veritabanındaki iki oturum karşılaştırıldı.",
      });
    }

    const caseBepM = path.match(/^\/api\/academic\/cases\/([^/]+)\/bep$/);
    if (caseBepM) {
      const code = decodeURIComponent(caseBepM[1]).toUpperCase();
      const sid = urlObj.searchParams.get("session_id");
      const sids = new Set(st.sessions.filter((s) => s.case_code === code && (!sid || s.session_id === sid)).map((s) => s.session_id));
      const ts = st.trials.filter((t) => sids.has(t.session_id));
      const scored = ts.filter((t) => t.is_correct !== null && t.is_correct !== undefined);
      const ok = scored.filter((t) => t.is_correct === 1).length;
      const acc = scored.length ? Math.round((ok / scored.length) * 1000) / 10 : null;
      const stage = !ts.length ? "Veri Bekleniyor" : (acc >= 85 ? "Tanıma / Gürültüde Anlama" : acc >= 65 ? "Ayırt Etme / Kapalı Set" : "Fark Etme / Temel Ayrım");
      const reportText = [
        `SUDELOJİ PEDİATRİK REHABİLİTASYON VAKA ÖZETİ (${code})`,
        `Cihaz HES: ${getDeviceHes()} | Kapsam: ${sid || "Tüm Yerel Oturumlar"}`,
        `Toplam Deneme: ${ts.length} | Doğruluk: ${acc !== null ? "%" + acc : "—"}`,
        `Erber Hiyerarşisi Basamağı: ${stage}`,
        "",
        "Önerilen Çalışma Hedefleri:",
        "- Sessiz ortamda (+18 dB) 2-4 kartlık kapalı set çalışmalarını tamamlayıp SNR düzeyini kademeli zorlaştırın.",
        "- Not: Tüm veriler yalnızca bu cihazda (KVKK) saklanır; tıbbi tanı yerine geçmez.",
      ].join("\n");
      return jsonResp({ case_code: code, total_trials: ts.length, accuracy_pct: acc, fatigue_events: 0, erber_stage: stage, report_text: reportText });
    }

    const caseCsvM = path.match(/^\/api\/academic\/cases\/([^/]+)\/export\/csv$/);
    if (caseCsvM) {
      bumpStat("k5_exports", 1);
      const code = decodeURIComponent(caseCsvM[1]).toUpperCase();
      const sids = new Set(st.sessions.filter((s) => s.case_code === code).map((s) => s.session_id));
      return textResp(buildCsvFromTrials(st, st.trials.filter((t) => sids.has(t.session_id))), 200, "text/csv; charset=utf-8");
    }

    if (path === "/api/academic/ody372") {
      return jsonResp({
        directory: "yerel-cihaz",
        files: [],
        course_meta: {
          course: "Pediatrik İşitsel Rehabilitasyon & ODY372",
          title: "Çevrimdışı Eğitim ve Klinik Destek Konsolu",
          advisor: "Başkent Üniversitesi Odyoloji",
          battery: ["Erber Hiyerarşisi", "Ling 6", "AC40 Simülasyon", "CI Vokoder", "RT60", "Hood Plato", "RGDT"],
        },
      });
    }

    if (path === "/api/homework/packs") return jsonResp({ packs: st.homework_packs });

    if (path === "/api/homework/export" && method === "POST") {
      const code = String(body.case_code || "VK-2026-001").toUpperCase();
      const packId = randHex(6);
      const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sudeloji Ev Ödevi ${code}</title></head><body style="font-family:Segoe UI,sans-serif;padding:24px;max-width:560px;margin:auto;"><h2>Sudeloji Ev Ödevi (${code} · ${packId})</h2><p>${String(body.therapist_note || "Sessiz odada günde 1 tur uygulayın.")}</p><p>Kilitli Ayarlar: Perde ${body.pitch_ratio || 1}x · Süre ${body.duration_ms || 1200} ms · SNR ${body.snr_db ?? 12} dB · Kademe ${body.hint_level || 2}</p></body></html>`;
      const blobUrl = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      const fname = `sudeloji_ev_odevi_${code}_${packId}.html`;
      const item = { filename: fname, size_kb: Math.round((html.length / 1024) * 10) / 10, download_url: blobUrl };
      st.homework_packs.unshift(item);
      saveStore(st);
      return jsonResp({ pack_id: packId, case_code: code, ...item }, 201);
    }

    if (path === "/api/homework/import-code" && method === "POST") {
      const raw = String(body.result_code || "").replace(/\s+/g, "");
      const m = raw.match(/^SDL1-([0-9A-F]{8})-([A-Za-z0-9_-]+)$/);
      if (!m) return jsonResp({ error: "Sonuç kodu biçimi geçersiz (SDL1-XXXXXXXX-...)." }, 400);
      if (crc32Hex(m[2]) !== m[1]) return jsonResp({ error: "CRC32 doğrulaması başarısız." }, 400);
      const pad = m[2].replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (m[2].length % 4)) % 4);
      const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(pad), (c) => c.charCodeAt(0))));
      const code = String(payload.c || "").toUpperCase();
      const now = isoNow();
      const ses = { session_id: `SES-HW-${randHex(6)}`, case_code: code, role: "child", cartridge_id: "K1", room_code: `HW-${payload.p}`, started_at: now, ended_at: now };
      st.sessions.push(ses);
      let ok = 0;
      (payload.t || []).forEach((item) => {
        if (item[2] === 1) ok += 1;
        st.trials.push({ trial_id: st.seq.trial++, session_id: ses.session_id, task_type: "homework", target_stimulus: item[0], selected_stimulus: item[1], is_correct: item[2], rt_ms: item[3], snr_db: payload.d ? payload.d[2] : 12, hint_level: payload.d ? payload.d[3] : 2, created_at: now });
      });
      saveStore(st);
      const total = (payload.t || []).length;
      return jsonResp({ status: "imported", session_id: ses.session_id, case_code: code, imported_trials: total, accuracy_pct: total ? Math.round((ok / total) * 1000) / 10 : null }, 201);
    }

    if (path === "/api/admin/backup" && method === "POST") {
      const blob = new Blob([JSON.stringify({ hes: getDeviceHes(), exported_utc: isoNow(), data: st }, null, 2)], { type: "application/json" });
      const u = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = u;
      a.download = `sudeloji_cihaz_yedek_${getDeviceHes()}.json`;
      a.click();
      URL.revokeObjectURL(u);
      return jsonResp({ status: "ok", backup_file: a.download });
    }

    if (path === "/api/notifier/prepare-manual" && method === "POST") {
      const d = body.data || body;
      const text = String(d.report_text || d.body || `Sudeloji Özeti (${d.case_code || "ANON"})`);
      const subj = `Sudeloji Vaka Özeti — ${d.case_code || "ANON"}`;
      return jsonResp({
        whatsapp_url: `https://wa.me/?text=${encodeURIComponent(text)}`,
        mailto_url: `mailto:?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(text)}`,
      });
    }

    return jsonResp({ error: `Yerel PWA köprüsünde tanımsız uç: ${path}` }, 404);
  }

  // fetch sarmalayicisi: Yalniz ayni origin'deki /api/ cagrilarini yerelde isler
  const origFetch = global.fetch.bind(global);
  global.fetch = function (input, init) {
    try {
      const rawUrl = typeof input === "string" ? input : (input && input.url ? input.url : "");
      const urlObj = new URL(rawUrl, global.location.href);
      if (urlObj.origin === global.location.origin && urlObj.pathname.startsWith("/api/")) {
        return handleLocalApi(urlObj, init);
      }
    } catch {}
    return origFetch(input, init);
  };

  global.SudelojiLocalBridge = {
    getDeviceHes,
    getAdminApiBase,
    setAdminApiBase,
    getUsageStats,
    bumpStat,
    loadProfile: () => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "null"); } catch { return null; } },
    saveProfile: (p) => localStorage.setItem(PROFILE_KEY, JSON.stringify(p)),
    loadDailyActivation: () => { try { return JSON.parse(localStorage.getItem(ACT_KEY) || "null"); } catch { return null; } },
    saveDailyActivation: (a) => localStorage.setItem(ACT_KEY, JSON.stringify(a)),
    origFetch,
    downloadBlobText: (filename, text, mime) => {
      const u = URL.createObjectURL(new Blob([text], { type: mime || "text/plain;charset=utf-8" }));
      const a = document.createElement("a"); a.href = u; a.download = filename; a.click();
      global.setTimeout(() => URL.revokeObjectURL(u), 2000);
    },
  };
})(window);
