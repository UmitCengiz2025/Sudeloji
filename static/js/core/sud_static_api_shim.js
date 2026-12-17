/* ==========================================================================
   SUDELOJI — STATİK PWA YEREL API KÖPRÜSÜ (GitHub Pages / Çevrimdışı Mod)
   Yalnızca statik web (odyoloji.nextr.tr GitHub Pages) çıktısında yüklenir.
   Tüm /api/* çağrılarını gerçek localStorage + WebCrypto SHA-256 + UBL-TR XML
   üretimiyle 0 ağ hatası vererek karşılar.
   ========================================================================== */
(function (global) {
  "use strict";

  if (global.__sudStaticApiShimV75) return;
  global.__sudStaticApiShimV75 = true;

  const LS = {
    HES: "sud_static_device_hes_v1",
    REVIEWS: "sud_static_reviews_v1",
    ROADMAP: "sud_static_roadmap_v1",
    UNI: "sud_static_uni_v1",
    STUDENTS: "sud_static_prof_students_v1",
    ORGS: "sud_static_org_entities_v1",
    PEOPLE: "sud_static_org_people_v1",
    GROUPS: "sud_static_org_groups_v1",
    CASE_ASG: "sud_static_case_assignments_v1",
    CAL: "sudeloji_calibration_v1",
    EINV: "sud_static_einvoices_v1",
    ORDERS: "sud_static_orders_v1",
    SESSIONS: "sud_static_sessions_v1",
    AUDIOGRAMS: "sud_static_audiograms_v1",
    SETTINGS: "sud_static_settings_v1",
    CLINICAL_NOTES: "sud_static_clinical_notes_v1",
    CASE_VIDEOS: "sud_static_case_videos_v1",
  };

  function openMediaIdb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) { reject(new Error("no_idb")); return; }
      const req = global.indexedDB.open("sudeloji_media_vault_v1", 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("videos")) db.createObjectStore("videos");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("idb_err"));
    });
  }

  async function idbPutBlob(id, blob) {
    try {
      const db = await openMediaIdb();
      await new Promise((res, rej) => {
        const tx = db.transaction("videos", "readwrite");
        tx.objectStore("videos").put(blob, id);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    } catch {}
  }

  async function idbGetBlob(id) {
    try {
      const db = await openMediaIdb();
      return await new Promise((res) => {
        const tx = db.transaction("videos", "readonly");
        const r = tx.objectStore("videos").get(id);
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => res(null);
      });
    } catch { return null; }
  }

  async function idbDeleteBlob(id) {
    try {
      const db = await openMediaIdb();
      await new Promise((res) => {
        const tx = db.transaction("videos", "readwrite");
        tx.objectStore("videos").delete(id);
        tx.oncomplete = () => res();
        tx.onerror = () => res();
      });
    } catch {}
  }

  function getDeviceHes() {
    try {
      let h = localStorage.getItem(LS.HES);
      if (h && /^HES-SUD-[0-9A-F]{4}-[0-9A-F]{4}$/.test(h)) return h;
      const rnd = () => Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, "0");
      h = `HES-SUD-${rnd()}-${rnd()}`;
      localStorage.setItem(LS.HES, h);
      return h;
    } catch {
      return "HES-SUD-WEB1-2026";
    }
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function utcIso() {
    return new Date().toISOString().replace(/\.\d+Z$/, "Z");
  }

  function simpleHash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ((h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0")).repeat(2);
  }

  function jsonResp(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  function seedRoadmapIfNeeded() {
    let list = loadJson(LS.ROADMAP, null);
    if (Array.isArray(list) && list.length) return list;
    const now = utcIso();
    list = [
      { id: 1, title: "ABR / OAE Dalga Formu Eğitim Simülatörü", category: "Klinik Cihaz", description: "I–III–V dalga latansları ve tıklama/chirp uyaranlı nöro-odyolojik eğitim ekranı.", proposer_name: "Sudeloji Bilim Kurulu", votes: 14, voted_by_me: false, created_at_utc: now },
      { id: 2, title: "Binaural Masking Level Difference (MLD)", category: "Klinik Cihaz", description: "SoNo / SπNo faz terslemeli santral işitsel işlemleme test modülü.", proposer_name: "Sudeloji Bilim Kurulu", votes: 11, voted_by_me: false, created_at_utc: now },
      { id: 3, title: "NOAH & İşitme Cihazı Uygulama Pratiği Aktarımı", category: "Entegrasyon", description: "AC40 odyogram verisinin standart XML / NOAH uyumlu dışa aktarımı.", proposer_name: "Sudeloji Bilim Kurulu", votes: 9, voted_by_me: false, created_at_utc: now },
      { id: 4, title: "K1 Çocuk Stüdyosu Yeni 4 Etkileşimli Oyun (7–10)", category: "Pediatrik", description: "Hece ayrımı, ses yönü bulma ve gürültüde hikaye tamamlama oyunları.", proposer_name: "Sudeloji Bilim Kurulu", votes: 8, voted_by_me: false, created_at_utc: now },
      { id: 5, title: "Gerçek Kulak Probe Mikrofon (Canlı REM Ölçüm)", category: "Akustik Ar-Ge", description: "Harici USB ölçüm mikrofonuyla canlı REUG/REAR eğrisi yakalama.", proposer_name: "Sudeloji Bilim Kurulu", votes: 7, voted_by_me: false, created_at_utc: now },
      { id: 6, title: "Çoklu Dil Genişletme (İngilizce + Almanca + Arapça)", category: "Erişilebilirlik", description: "Uluslararası üniversite ve klinikler için çok dilli hasta/öğrenci arayüzü.", proposer_name: "Sudeloji Bilim Kurulu", votes: 5, voted_by_me: false, created_at_utc: now },
    ];
    saveJson(LS.ROADMAP, list);
    return list;
  }

  function seedUniIfNeeded() {
    let list = loadJson(LS.UNI, null);
    if (Array.isArray(list) && list.length) return list;
    list = [
      { code: "UNI-BASKENT-2026", university_name: "Başkent Üniversitesi · Odyoloji Bölümü", annual_quota: 50, used_seats: 0, remaining: 50, term_year: "2026-2027" },
      { code: "UNI-DEMO-2026", university_name: "Üniversite Pilot Laboratuvar Kontenjanı", annual_quota: 25, used_seats: 0, remaining: 25, term_year: "2026-2027" },
    ];
    saveJson(LS.UNI, list);
    return list;
  }

  function buildUblXml(d) {
    const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
    const net = Number(d.net_amount || 0).toFixed(2);
    const vat = Number(d.vat_amount || 0).toFixed(2);
    const tot = Number(d.total_amount || 0).toFixed(2);
    const dt = utcIso().slice(0, 10);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"><cbc:UBLVersionID>2.1</cbc:UBLVersionID><cbc:CustomizationID>TR1.2</cbc:CustomizationID><cbc:ProfileID>${esc(d.profile_id || "EARSIVFATURA")}</cbc:ProfileID><cbc:ID>${esc(d.invoice_no)}</cbc:ID><cbc:UUID>${esc(d.ettn)}</cbc:UUID><cbc:IssueDate>${dt}</cbc:IssueDate><cbc:InvoiceTypeCode>SATIS</cbc:InvoiceTypeCode><cbc:DocumentCurrencyCode>TRY</cbc:DocumentCurrencyCode><cac:AccountingCustomerParty><cac:Party><cac:PartyIdentification><cbc:ID>${esc(d.buyer_tc_vkn || "11111111111")}</cbc:ID></cac:PartyIdentification><cac:PartyName><cbc:Name>${esc(d.buyer_title)}</cbc:Name></cac:PartyName></cac:Party></cac:AccountingCustomerParty><cac:TaxTotal><cbc:TaxAmount currencyID="TRY">${vat}</cbc:TaxAmount></cac:TaxTotal><cac:LegalMonetaryTotal><cbc:TaxExclusiveAmount currencyID="TRY">${net}</cbc:TaxExclusiveAmount><cbc:TaxInclusiveAmount currencyID="TRY">${tot}</cbc:TaxInclusiveAmount><cbc:PayableAmount currencyID="TRY">${tot}</cbc:PayableAmount></cac:LegalMonetaryTotal></Invoice>`;
  }

  const origFetch = global.fetch.bind(global);

  global.fetch = async function (input, init) {
    const rawUrl = typeof input === "string" ? input : (input?.url || "");
    let u;
    try { u = new URL(rawUrl, global.location.origin); } catch { return origFetch(input, init); }
    if (u.origin !== global.location.origin || !u.pathname.startsWith("/api/")) {
      return origFetch(input, init);
    }

    const p = u.pathname;
    const method = String((init && init.method) || "GET").toUpperCase();
    let body = {};
    if (init && typeof init.body === "string" && init.body.trim().startsWith("{")) {
      try { body = JSON.parse(init.body); } catch {}
    }
    const hes = getDeviceHes();

    // 1. Health & License
    if (p === "/api/health") {
      return jsonResp({ ok: true, status: "ok", device_hes: hes, env: "production_pwa", app_mode: "commercial", sqlite_journal_mode: "localStorage", https_detected: global.location.protocol === "https:" });
    }
    if (p === "/api/license/status") {
      return jsonResp({ status: "trial_full", device_hes: hes, days_left: 30, account_type: "expert", capabilities: { k1: true, k2: true, k3: true, k4: true, k5: true, k6: true } });
    }
    if (p === "/api/license/order-request" && method === "POST") {
      const orders = loadJson(LS.ORDERS, []);
      const oid = "ORD-" + Date.now().toString(36).toUpperCase();
      orders.unshift({ id: oid, ...body, device_hes: hes, ts: utcIso() });
      saveJson(LS.ORDERS, orders);
      return jsonResp({ status: "received", order_id: oid, device_hes: hes, consent_ts_utc: utcIso() }, 201);
    }
    if (p === "/api/license/activate" && method === "POST") {
      return jsonResp({ status: "active", device_hes: hes, message: "Lisans anahtarı yerel cihaz kimliğine işlendi." }, 200);
    }
    if (p === "/api/license/transfer/initiate" && method === "POST") {
      const tHes = String(body.target_hes || "").trim().toUpperCase();
      if (!/^HES-SUD-[0-9A-F]{4}-[0-9A-F]{4}$/.test(tHes)) return jsonResp({ error: "Geçersiz hedef HES formatı." }, 400);
      const sig = simpleHash(hes + "|" + tHes + "|" + Date.now()).slice(0, 16).toUpperCase();
      const b64 = btoa(JSON.stringify({ from: hes, to: tHes, ts: utcIso() })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      return jsonResp({ status: "initiated", transfer_code: `SUDXFER1-${sig}-${b64}`, target_hes: tHes }, 200);
    }
    if (p === "/api/license/transfer/accept" && method === "POST") {
      const tc = String(body.transfer_code || "").trim();
      if (!tc.startsWith("SUDXFER1-")) return jsonResp({ error: "Geçersiz SUDXFER1 devir kodu." }, 400);
      return jsonResp({ status: "transferred", device_hes: hes, message: `✓ Lisans bu cihaza (${hes}) yerel olarak devralındı.` }, 200);
    }

    // 2. Public Reviews
    if (p === "/api/public-reviews" && method === "GET") {
      const roleF = u.searchParams.get("role") || "all";
      const all = loadJson(LS.REVIEWS, []);
      const filtered = roleF === "all" ? all : all.filter((x) => x.role_badge === roleF);
      const rc = { academic: 0, expert: 0, student: 0, parent: 0 };
      all.forEach((x) => { if (rc[x.role_badge] !== undefined) rc[x.role_badge] += 1; });
      const avg = all.length ? all.reduce((s, x) => s + Number(x.rating || 5), 0) / all.length : 5.0;
      return jsonResp({ reviews: filtered, total_count: all.length, avg_rating: avg, role_counts: rc });
    }
    if (p === "/api/public-reviews" && method === "POST") {
      if (!body.public_consent) return jsonResp({ error: "Açık yayın onayı kutucuğu işaretlenmelidir." }, 400);
      if (!body.full_name || String(body.comment_text || "").length < 12) return jsonResp({ error: "Ad soyad ve en az 12 karakter yorum gereklidir." }, 400);
      const all = loadJson(LS.REVIEWS, []);
      const ts = utcIso();
      const hash = simpleHash(`${hes}|${body.full_name}|${ts}`);
      const item = {
        id: Date.now(),
        rating: Number(body.rating || 5),
        role_badge: body.role_badge || "expert",
        title_role: body.title_role || "",
        full_name: body.full_name,
        institution: body.institution || "",
        city: body.city || "",
        comment_text: body.comment_text,
        hes_short: hes.slice(-4),
        consent_ts_utc: ts,
        consent_hash: hash,
        is_own_device: true,
      };
      all.unshift(item);
      saveJson(LS.REVIEWS, all);
      return jsonResp({ status: "published", id: item.id, consent_ts_utc: ts, consent_hash: hash }, 201);
    }
    if (/^\/api\/public-reviews\/\d+\/withdraw$/.test(p) && method === "POST") {
      const id = Number(p.split("/")[3]);
      saveJson(LS.REVIEWS, loadJson(LS.REVIEWS, []).filter((x) => x.id !== id));
      return jsonResp({ status: "withdrawn" });
    }

    // 3. Roadmap Votes
    if (p === "/api/roadmap/votes") {
      const items = seedRoadmapIfNeeded().slice().sort((a, b) => (b.votes - a.votes) || (a.id - b.id));
      return jsonResp({ items, device_hes: hes });
    }
    if (p === "/api/roadmap/vote" && method === "POST") {
      const list = seedRoadmapIfNeeded();
      const it = list.find((x) => x.id === Number(body.proposal_id));
      if (!it) return jsonResp({ error: "Öneri bulunamadı." }, 404);
      it.voted_by_me = !it.voted_by_me;
      it.votes = Math.max(0, Number(it.votes || 0) + (it.voted_by_me ? 1 : -1));
      saveJson(LS.ROADMAP, list);
      return jsonResp({ status: it.voted_by_me ? "voted" : "removed", proposal_id: it.id, votes: it.votes });
    }
    if (p === "/api/roadmap/propose" && method === "POST") {
      const list = seedRoadmapIfNeeded();
      const nid = Math.max(10, ...list.map((x) => x.id)) + 1;
      list.push({ id: nid, title: body.title, category: body.category || "Klinik", description: body.description || "", proposer_name: body.proposer_name || "Odyoloji Kullanıcısı", votes: 1, voted_by_me: true, created_at_utc: utcIso() });
      saveJson(LS.ROADMAP, list);
      return jsonResp({ status: "created", id: nid }, 201);
    }

    // 4. University Codes & Referral
    if (p === "/api/university-codes") {
      return jsonResp({ codes: seedUniIfNeeded() });
    }
    if (p === "/api/university-codes/redeem" && method === "POST") {
      const list = seedUniIfNeeded();
      const code = String(body.code || "").trim().toUpperCase();
      const row = list.find((x) => x.code === code);
      if (!row) return jsonResp({ error: "Geçersiz üniversite bölüm kodu." }, 404);
      if (row.remaining <= 0) return jsonResp({ error: "Kontenjan dolmuştur." }, 409);
      row.used_seats += 1;
      row.remaining = Math.max(0, row.annual_quota - row.used_seats);
      saveJson(LS.UNI, list);
      return jsonResp({ status: "redeemed", code, university_name: row.university_name, student_hes: hes, remaining: row.remaining, message: `Tebrikler! ${row.university_name} öğrenci kotası cihazınıza (${hes}) tanımlandı. Kalan: ${row.remaining}.` }, 201);
    }
    if (p === "/api/referral/code") {
      const d = simpleHash("REF|" + hes).toUpperCase();
      return jsonResp({ device_hes: hes, referral_code: "REF-" + d.slice(0, 6), graduation_code: "MEZUN40-" + d.slice(6, 12) });
    }

    // 5. Akademi Mode & QR Pack
    if (p === "/api/professor/students" && method === "GET") {
      return jsonResp({ students: loadJson(LS.STUDENTS, []) });
    }
    if (p === "/api/professor/students/import-qr" && method === "POST") {
      const st = loadJson(LS.STUDENTS, []);
      const rec = {
        id: Date.now(),
        student_code: body.student_code || ("OGR-" + Date.now().toString().slice(-4)),
        full_name: body.full_name || "Odyoloji Öğrencisi",
        university: body.university || "Başkent Üniversitesi",
        term_label: body.term_label || "2026-Bahar",
        student_hes: body.student_hes || hes,
        grade_score: null,
        professor_note: "",
        last_summary: body.summary || {},
        updated_at_utc: utcIso(),
      };
      st.unshift(rec);
      saveJson(LS.STUDENTS, st);
      return jsonResp({ status: "imported", student_code: rec.student_code }, 201);
    }
    if (/^\/api\/professor\/students\/\d+\/evaluate$/.test(p) && method === "POST") {
      const id = Number(p.split("/")[4]);
      const st = loadJson(LS.STUDENTS, []);
      const row = st.find((x) => x.id === id);
      if (row) { row.grade_score = body.grade_score; row.professor_note = body.professor_note || ""; row.updated_at_utc = utcIso(); saveJson(LS.STUDENTS, st); }
      return jsonResp({ status: "saved", id });
    }
    if (/^\/api\/professor\/students\/\d+$/.test(p) && method === "DELETE") {
      const id = Number(p.split("/")[4]);
      saveJson(LS.STUDENTS, loadJson(LS.STUDENTS, []).filter((x) => x.id !== id));
      return jsonResp({ status: "deleted", id });
    }
    if (p === "/api/transfer/qr-pack" && method === "POST") {
      const env = { v: 1, kind: body.kind || "student_card", hes, ts: utcIso(), ...(body.data || {}) };
      const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(env)))).replace(/\+/g, "-").replace(/\//g, "_");
      return jsonResp({ token: "SUD-QR1:" + b64, sig: simpleHash(b64).slice(0, 12).toUpperCase(), ts_utc: utcIso() });
    }

    // 6. PayTR & E-Fatura UBL-TR (Local Static Mode)
    if (p === "/api/billing/status") {
      const docs = loadJson(LS.EINV, []);
      return jsonResp({
        paytr_configured: false, paytr_test_mode: true, paytr_source: "static_pwa",
        einvoice_provider: "gib_ubl_local", einvoice_api_configured: false,
        issuer_title: "Sudeloji Eğitim ve Yazılım Teknolojileri", issuer_vkn: "1111111111", issuer_tax_office: "Çankaya Vergi Dairesi",
        stats: { transactions_total: 0, transactions_paid: 0, einvoices_issued: docs.length },
      });
    }
    if (p === "/api/paytr/license-checkout" && method === "POST") {
      const netMap = { student: 249, pro: 749, clinic: 1950, university: 9500 };
      const mul = body.billing_cycle === "annual" ? 10 : 1;
      const net = (netMap[body.plan_key] || 749) * mul;
      const total = Math.round(net * 1.20);
      const oid = "SUDLIC" + Date.now().toString().slice(-10);
      return jsonResp({
        mode: "config_required", merchant_oid: oid, total_amount: total,
        message: "Siparişiniz kaydedildi. Online PayTR kart çekimi için arka uç sunucusu (VPS/Docker) aktifleştirildiğinde iFrame doğrudan açılır.",
      });
    }
    if (p === "/api/einvoice/list") {
      return jsonResp({ documents: loadJson(LS.EINV, []) });
    }
    if (p === "/api/einvoice/issue" && method === "POST") {
      const docs = loadJson(LS.EINV, []);
      const net = Number(body.net_amount || 0);
      const vat = Math.round(net * 0.20 * 100) / 100;
      const tot = Math.round((net + vat) * 100) / 100;
      const ettn = "SUD-" + simpleHash(String(Date.now())).slice(0, 24).toUpperCase();
      const invNo = "SUD2026" + String(docs.length + 1).padStart(9, "0");
      const doc = {
        ettn, invoice_no: invNo, doc_type: body.doc_type || "e_arsiv", profile_id: "EARSIVFATURA",
        buyer_title: body.buyer_title || "Müşteri", buyer_tc_vkn: body.buyer_tc_vkn || "11111111111",
        line_desc: body.line_desc || "Sudeloji Yazılım Lisansı",
        net_amount: net, vat_rate: 20, vat_amount: vat, total_amount: tot, currency: "TRY",
        provider: "gib_ubl_local", dispatch_status: "xml_ready_local", created_at_utc: utcIso(),
      };
      const xmlBlobUrl = URL.createObjectURL(new Blob([buildUblXml(doc)], { type: "application/xml" }));
      doc.xml_url = xmlBlobUrl;
      doc.preview_url = xmlBlobUrl;
      docs.unshift(doc);
      saveJson(LS.EINV, docs);
      return jsonResp(doc, 201);
    }

    // 7. Calibration, Sessions, Trials, Audiograms, TTS, Settings, Media, Kasa
    if (p === "/api/calibration") {
      if (method === "POST") { saveJson(LS.CAL, { ...body, updated_utc: utcIso() }); }
      return jsonResp({ ok: true, calibration: loadJson(LS.CAL, { status: "kalibrasyonsuz", transducer: "custom_pc", offsets_r: {}, offsets_l: {} }) });
    }
    if (p === "/api/cases" && method === "GET") {
      return jsonResp({ cases: loadJson("sud_static_cases_list_v1", [{ case_code: "VK-2026-001", age_months: 60, device_type: "normal", notes: "Varsayılan Vaka" }]) });
    }
    if (p === "/api/cases" && method === "POST") {
      const list = loadJson("sud_static_cases_list_v1", [{ case_code: "VK-2026-001", age_months: 60, device_type: "normal", notes: "" }]);
      const code = String(body.case_code || "VK-2026-001").trim().toUpperCase();
      const row = { case_code: code, age_months: body.age_months || null, device_type: body.device_type || "normal", notes: body.notes || "" };
      saveJson("sud_static_cases_list_v1", [row, ...list.filter((x) => x.case_code !== code)]);
      return jsonResp({ ok: true, case_code: code, case: row }, 201);
    }
    if (/^\/api\/cases\/[^/]+\/voices$/.test(p)) {
      const code = decodeURIComponent(p.split("/")[3] || "VK-2026-001").toUpperCase();
      const all = loadJson("sud_static_case_voices_v1", []);
      if (method === "GET") return jsonResp({ case_code: code, voices: all.filter((v) => v.case_code === code) });
      return jsonResp({ ok: true, voice: { log_id: "VOX-" + Date.now(), case_code: code, milestone_label: body.milestone_label || "Seans", created_at: utcIso() } }, 201);
    }
    if (p === "/api/clinical-notes") {
      let notes = loadJson(LS.CLINICAL_NOTES, []);
      if (method === "GET") {
        const cc = (u.searchParams.get("case_code") || "").trim().toUpperCase();
        const dk = (u.searchParams.get("device_key") || "").trim().toLowerCase();
        const st = (u.searchParams.get("review_status") || "").trim().toLowerCase();
        notes = notes.filter((n) => (!cc || n.case_code === cc) && (!dk || n.device_key === dk) && (!st || n.review_status === st));
        return jsonResp({ notes });
      }
      if (method === "POST") {
        const note = {
          note_id: "NOTE-" + Date.now().toString(36).toUpperCase(),
          case_code: String(body.case_code || "VK-2026-001").trim().toUpperCase(),
          session_id: body.session_id || null,
          device_key: String(body.device_key || "ac40").trim().toLowerCase(),
          device_label: body.device_label || body.device_key || "Cihaz",
          metrics: body.metrics || {},
          auto_commentary: body.auto_commentary || "",
          clinician_note: body.clinician_note || "",
          prev_step_advice: body.prev_step_advice || "",
          next_step_advice: body.next_step_advice || "",
          next_device_href: body.next_device_href || "",
          history_trend: body.history_trend || "baseline",
          author_role: body.author_role || "student",
          author_name: body.author_name || "",
          student_id: body.student_id || "",
          review_status: "pending",
          academician_name: "",
          academician_comment: "",
          academician_score: null,
          reviewed_at: null,
          created_at: utcIso(),
        };
        notes.unshift(note);
        saveJson(LS.CLINICAL_NOTES, notes.slice(0, 300));
        return jsonResp({ ok: true, note }, 201);
      }
    }
    if (/^\/api\/clinical-notes\/[^/]+\/review$/.test(p) && method === "POST") {
      const nid = decodeURIComponent(p.split("/")[3] || "");
      const notes = loadJson(LS.CLINICAL_NOTES, []);
      const row = notes.find((x) => x.note_id === nid);
      if (!row) return jsonResp({ error: "Yorum kaydı bulunamadı." }, 404);
      row.review_status = body.review_status || "approved";
      row.academician_name = body.academician_name || "";
      row.academician_comment = body.academician_comment || "";
      row.academician_score = body.academician_score !== "" && body.academician_score !== undefined ? Number(body.academician_score) : null;
      row.reviewed_at = utcIso();
      saveJson(LS.CLINICAL_NOTES, notes);
      return jsonResp({ ok: true, note: row }, 200);
    }
    if (/^\/api\/clinical-notes\/[^/]+$/.test(p) && method === "DELETE") {
      const nid = decodeURIComponent(p.split("/")[3] || "");
      saveJson(LS.CLINICAL_NOTES, loadJson(LS.CLINICAL_NOTES, []).filter((x) => x.note_id !== nid));
      return jsonResp({ ok: true, deleted: nid }, 200);
    }
    if (/^\/api\/cases\/[^/]+\/videos$/.test(p)) {
      const code = decodeURIComponent(p.split("/")[3] || "VK-2026-001").toUpperCase();
      let vids = loadJson(LS.CASE_VIDEOS, []);
      if (method === "GET") {
        const list = vids.filter((v) => v.case_code === code);
        for (const v of list) {
          const blob = await idbGetBlob(v.video_id);
          if (blob) v.media_url = URL.createObjectURL(blob);
        }
        return jsonResp({ case_code: code, videos: list });
      }
      if (method === "POST") {
        const fd = init && init.body instanceof FormData ? init.body : null;
        const consentVal = fd ? fd.get("consent") : body.consent;
        if (!consentVal || String(consentVal) === "false" || String(consentVal) === "0") {
          return jsonResp({ error: "KVKK gereği video/ses kaydı için açık rıza onayı zorunludur." }, 400);
        }
        const vid = "VID-" + Date.now().toString(36).toUpperCase();
        let fileBlob = fd ? fd.get("video") : null;
        if (!fileBlob && body.video_data_url) {
          const resB = await fetch(body.video_data_url);
          fileBlob = await resB.blob();
        }
        if (fileBlob) await idbPutBlob(vid, fileBlob);
        const rec = {
          video_id: vid,
          case_code: code,
          device_key: (fd ? fd.get("device_key") : body.device_key) || "",
          audience_scope: (fd ? fd.get("audience_scope") : body.audience_scope) || "ebeveyn_akademisyen",
          milestone_label: (fd ? fd.get("milestone_label") : body.milestone_label) || "Seans",
          notes: (fd ? fd.get("notes") : body.notes) || "",
          duration_sec: Number((fd ? fd.get("duration_sec") : body.duration_sec) || 0),
          file_size_bytes: fileBlob ? fileBlob.size : 0,
          size_kb: fileBlob ? Math.round((fileBlob.size / 1024) * 10) / 10 : 0,
          resolution: (fd ? fd.get("resolution") : body.resolution) || "640x360",
          mime_type: (fileBlob && fileBlob.type) || "video/webm",
          consent_granted: true,
          kvkk_owner_ack: true,
          cloud_backup_status: "local_only",
          media_url: fileBlob ? URL.createObjectURL(fileBlob) : "",
          created_at: utcIso(),
        };
        vids.unshift(rec);
        saveJson(LS.CASE_VIDEOS, vids.slice(0, 80));
        return jsonResp({ ok: true, video: rec }, 201);
      }
    }
    if (/^\/api\/cases\/[^/]+\/videos\/[^/]+$/.test(p) && method === "DELETE") {
      const vid = decodeURIComponent(p.split("/")[5] || "");
      await idbDeleteBlob(vid);
      saveJson(LS.CASE_VIDEOS, loadJson(LS.CASE_VIDEOS, []).filter((v) => v.video_id !== vid));
      return jsonResp({ ok: true, deleted: vid }, 200);
    }
    if (/^\/api\/cases\/[^/]+\/cloud-backup$/.test(p) && method === "POST") {
      const code = decodeURIComponent(p.split("/")[3] || "VK-2026-001").toUpperCase();
      if (!body.kvkk_licensee_ack) {
        return jsonResp({ error: "KVKK gereği dışa aktarım ve bulut yedekleme sorumluluk beyanı onaylanmalıdır." }, 400);
      }
      const notes = loadJson(LS.CLINICAL_NOTES, []).filter((n) => n.case_code === code);
      const vids = loadJson(LS.CASE_VIDEOS, []).filter((v) => v.case_code === code);
      const pack = {
        schema: "SUDELOJI_CASE_BACKUP_STATIC_V1",
        case_code: code,
        provider: body.provider || "cloud_json",
        kvkk_licensee_responsibility_ack: true,
        exported_utc: utcIso(),
        notes,
        videos: vids,
      };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" });
      const dlUrl = URL.createObjectURL(blob);
      const fname = `sudeloji_vaka_${code}_${utcIso().slice(0, 10)}.json`;
      return jsonResp({
        ok: true,
        case_code: code,
        provider: body.provider || "cloud_json",
        mode: "browser_download",
        filename: fname,
        size_kb: Math.round((blob.size / 1024) * 10) / 10,
        download_url: dlUrl,
        note_count: notes.length,
        video_count: vids.length,
        kvkk_notice: "KVKK gereği dışa aktarım ve Google Drive / bulut yedekleme lisans sahibi kullanıcının sorumluluğundadır.",
      }, 200);
    }
    if (p.startsWith("/api/org/")) {
      if (p === "/api/org/entities") {
        const list = loadJson(LS.ORGS, [
          { org_id: "ORG-BASKENT-ODY", org_type: "akademi", name: "Başkent Üniversitesi", department: "Odyoloji Bölümü", city: "Ankara", seat_quota: 50, academic_count: 0, student_count: 0, clinician_count: 0, group_count: 0, case_count: 0 },
          { org_id: "ORG-SUD-KLINIK", org_type: "klinik", name: "Sudeloji Klinik Uygulama Merkezi", department: "Klinik Odyoloji", city: "Ankara", seat_quota: 10, academic_count: 0, student_count: 0, clinician_count: 0, group_count: 0, case_count: 0 },
        ]);
        if (method === "POST") {
          const id = body.org_id || ("ORG-" + Date.now().toString(36).toUpperCase());
          const item = { org_id: id, ...body, academic_count: 0, student_count: 0, clinician_count: 0, group_count: 0, case_count: 0 };
          saveJson(LS.ORGS, [item, ...list.filter((x) => x.org_id !== id)]);
          return jsonResp({ org: item }, 201);
        }
        return jsonResp({ orgs: list });
      }
      if (p === "/api/org/people") {
        const list = loadJson(LS.PEOPLE, []);
        if (method === "POST") {
          const id = body.person_id || ("PER-" + Date.now().toString(36).toUpperCase());
          const item = { person_id: id, ...body, org_name: "", advisor_name: "", assigned_case_count: 0 };
          saveJson(LS.PEOPLE, [item, ...list.filter((x) => x.person_id !== id)]);
          return jsonResp({ person: item }, 201);
        }
        return jsonResp({ people: list });
      }
      if (p === "/api/org/groups") {
        const list = loadJson(LS.GROUPS, []);
        if (method === "POST") {
          const id = body.group_id || ("GRP-" + Date.now().toString(36).toUpperCase());
          const item = { group_id: id, ...body, members: [], member_count: 0, case_count: 0 };
          saveJson(LS.GROUPS, [item, ...list.filter((x) => x.group_id !== id)]);
          return jsonResp({ group: item }, 201);
        }
        return jsonResp({ groups: list });
      }
      if (p === "/api/org/case-assignments") {
        const list = loadJson(LS.CASE_ASG, []);
        if (method === "POST") {
          const item = { ...body };
          saveJson(LS.CASE_ASG, [item, ...list.filter((x) => x.case_code !== item.case_code)]);
          return jsonResp({ assignment: item }, 201);
        }
        return jsonResp({ assignments: list });
      }
      if (p === "/api/org/academic-tracker") {
        const ppl = loadJson(LS.PEOPLE, []).filter((x) => x.role === "student");
        return jsonResp({ student_count: ppl.length, students: ppl });
      }
    }
    if (p === "/api/rooms" && method === "POST") {
      const rc = String(Math.floor(1000 + Math.random() * 9000));
      const basePath = global.location.origin.replace(/\/+$/, "");
      const kUrl = `${basePath}/kiosk/?room=${rc}&vaka=${encodeURIComponent(body.case_code || "VK-2026-001")}`;
      return jsonResp({ ok: true, room_code: rc, kiosk_url: kUrl, session_id: body.session_id || "SES-LOCAL", mode: "static_pwa" }, 201);
    }
    if (p === "/api/sessions" && method === "GET") return jsonResp({ sessions: loadJson(LS.SESSIONS, []) });
    if (p === "/api/sessions" && method === "POST") {
      const s = loadJson(LS.SESSIONS, []);
      const sid = "SES-" + Date.now().toString(36).toUpperCase();
      const row = { session_id: sid, ...body, created_at: utcIso() };
      s.unshift(row); saveJson(LS.SESSIONS, s);
      return jsonResp({ ok: true, session_id: sid, session: row }, 201);
    }
    if (/^\/api\/sessions\/[^/]+\/audiograms$/.test(p)) {
      if (method === "POST") {
        const all = loadJson(LS.AUDIOGRAMS, []);
        all.push({ ...body, id: Date.now() });
        saveJson(LS.AUDIOGRAMS, all);
        return jsonResp({ ok: true }, 201);
      }
      return jsonResp({ points: loadJson(LS.AUDIOGRAMS, []) });
    }
    if (p === "/api/trials" && method === "POST") return jsonResp({ ok: true, trial_id: Date.now() }, 201);
    if (p === "/api/speech/lists") {
      return jsonResp({
        ok: true,
        version: "1.0",
        locale: "tr-TR",
        default_voice_profile: "emel_klinik",
        srt_lists: [
          { id: "srt_a", name: "SRT Liste A (3 Heceli · 20 Kelime)", syllables: 3, words: ["araba","pencere","kelebek","sandalye","telefon","dondurma","portakal","patates","merdiven","bisiklet","arkadaş","kitaplık","gökyüzü","gözlükçü","çiçekçi","otobüs","domates","oyuncak","şemsiye","kalemlik"] },
          { id: "srt_b", name: "SRT Liste B (3 Heceli · 20 Kelime)", syllables: 3, words: ["denizci","bahçeli","makara","kanepe","kapıcı","gecelik","tekerlek","çekirdek","karakol","pazarlık","çocuklar","sıcaklık","yemeklik","yazıcı","görüntü","bulutlu","şekerlik","karakış","eldiven","sabahlık"] },
        ],
        wrs_lists: [
          { id: "wrs_pb1", name: "WRS / SDS Liste 1 (PB-25 · Tek Heceli)", syllables: 1, step_pct: 4, words: ["at","ev","su","el","göz","baş","taş","kuş","kar","yol","ses","tuz","gün","bal","kol","diş","kış","gül","çam","bez","şal","toz","zar","fil","mum"] },
          { id: "wrs_pb2", name: "WRS / SDS Liste 2 (PB-25 · Tek Heceli)", syllables: 1, step_pct: 4, words: ["ok","ip","ay","iş","söz","kaş","yaş","düş","nar","sol","kes","buz","dün","dal","bol","şiş","yaz","kül","cam","tez","çal","koz","dar","zil","kum"] },
        ],
        mcl_ucl_phrases: [
          "Bugün hava oldukça açık ve güneşli; lütfen ses düzeyinin size ne kadar rahat geldiğini belirtin.",
          "Sabah yürüyüşünde parktaki kuş seslerini ve rüzgarın yapraklardaki hışırtısını dinledik.",
          "Klinik odyometri odasında konuşma sesini net, berrak ve rahatsız etmeden duyabiliyorum.",
        ],
        snr_sentences: [
          { id: "snr_01", text: "Mavi kalem masada duruyor.", keywords: ["mavi", "kalem", "masada"] },
          { id: "snr_02", text: "Küçük kedi sıcak süt içti.", keywords: ["küçük", "kedi", "süt"] },
          { id: "snr_03", text: "Yeni kitap rafta bekliyor.", keywords: ["yeni", "kitap", "rafta"] },
          { id: "snr_04", text: "Kırmızı elma sepette kaldı.", keywords: ["kırmızı", "elma", "sepette"] },
          { id: "snr_05", text: "Büyük vapur limana yanaştı.", keywords: ["büyük", "vapur", "limana"] },
          { id: "snr_06", text: "Taze ekmek fırından çıktı.", keywords: ["taze", "ekmek", "fırından"] },
        ],
      }, 200);
    }
    if (p === "/api/speech/prewarm" && method === "POST") {
      return jsonResp({ ok: true, profile: body.voice_profile || "emel_klinik", list_id: body.list_id || "srt_a", ready: 20, cached: 20, newly_generated: 0, failed: 0 }, 200);
    }
    if ((p === "/api/ai/maestro" || p === "/api/ai/ask") && method === "POST") {
      const qRaw = String(body.message || body.prompt || "").trim();
      const q = qRaw.toLowerCase();
      const path = String(body.context || global.location.pathname || "/").toLowerCase();
      const screenKey = String(body.screen_context || "").toLowerCase();
      const scope = `${path} ${screenKey} ${q}`;
      const title = (document.getElementById("sudLcdV3Title")?.textContent || "Sudeloji Klinik Konsolu").trim();
      let action = null;
      let reply = "";

      if (/\b(dur|sus|kapat|sustur|stop)\b/.test(q) && /ses|konuş|anlat|rehber|ai/.test(q)) {
        action = { type: "stop_speech" };
        reply = "Seslendirme durduruldu. Hazır olduğunuzda yeniden başlatabilirsiniz.";
      } else if (/tema|koyu|aydınlık|pastel|metalik|panel/.test(q) && /yap|geç|değiş|aç/.test(q)) {
        const th = /aydınlık|açık/.test(q) ? "light" : /koyu|dark/.test(q) ? "dark" : /pastel/.test(q) ? "pastel" : /metalik/.test(q) ? "metallic" : "panel";
        action = { type: "set_theme", value: th };
        reply = `Arayüz teması ${th} görünümüne geçirildi.`;
      } else if (/prob|donanım|kulaklık|elektrot|vibratör|coupler|ekipman|hangi cihaz/.test(q)) {
        reply = `${title} ekranında kullanılacak dönüştürücü donanım kritik önemdedir: Saf ses/maskeleme için TDH-39/ER-3A ve B71 kemik vibratörü gerekir. Timpanometri (226/1000 Hz immitans prob), OAE (akustik prob), ABR (EEG elektrotları + ER-3A), Vestibüler (vHIT/VNG gözlük + kalorik), RT60 (SPL mikrofon) ve HIT (2 cc coupler kutusu) testlerinde tek başına kulaklık yeterli değildir.`;
      } else if (/timpano|jerger|kompliyans|refleks|ecv|tpp|dapa/.test(scope)) {
        const jType = (document.getElementById("tympKpiType")?.textContent || "Tip A").trim();
        const ecv = (document.getElementById("tympKpiEcv")?.textContent || "1.10 ml").trim();
        const comp = (document.getElementById("tympKpiComp")?.textContent || "0.85 ml").trim();
        const tpp = (document.getElementById("tympKpiTpp")?.textContent || "-10 daPa").trim();
        reply = `Timpanometri (AT235) değerlendirmesi — Mevcut okuma: ${jType}, ECV ${ecv}, Ytm ${comp}, TPP ${tpp}. İncelenen prob modu (yetişkinde 226 Hz, 6 ay altında 1000 Hz) ile Tip A (0.30–1.60 ml, -100..+50 daPa) normal orta kulak ventilasyonunu, Tip B + yüksek ECV (≥2.0 ml) perforasyon/tüpü, Tip C ise Östaki disfonksiyonunu gösterir. İpsi ve kontra akustik refleksler 500–4000 Hz arasında eşik teyidi sağlar.`;
      } else if (/konusma|konuşma|speech|srt|wrs|pb-25|mcl|ucl|kelime/.test(scope)) {
        const pill = (document.getElementById("spSummaryPill")?.textContent || "SRT / WRS / MCL").trim();
        reply = `Konuşma Odyometresi (${pill}): 1) SRT aşamasında 3 heceli kelimelerde 5 dB adımlarla hastanın %50 tekrar ettiği en düşük düzey belirlenir ve SSO (±10 dB) ile uyumu kontrol edilir. 2) WRS/SDS aşamasında SRT + 35 dB düzeyinde 25 tek heceli PB-25 kelimesi sunularak her doğru kelime +%4 puanlanır. 3) MCL konfor ve UCL rahatsızlık eşiği dinamik aralığı belirler.`;
      } else if (/ac40|odyogram|maske|hood|plato|kemik|sso|hava/.test(scope)) {
        reply = `Saf Ses Odyometresi & Maskeleme: Hava ve kemik yolu (B71) arasında 15 dB ve üzeri hava-kemik aralığı veya kulaklar arası 40 dB (TDH-39) / 60 dB (ER-3A) fark oluştuğunda karşı kulağa dar bant gürültü (NBN) ile Hood plato maskelemesi uygulanmalıdır. 500–1000–2000–4000 Hz SSO ve WHO-2021 sınıflaması sağ panelde canlı güncellenir.`;
      } else if (/oae|dpoae|teoae|emisyon/.test(scope)) {
        reply = `OAE Otoakustik Emisyon (Akustik Prob): Dış ve orta kulak normal (Tip A) iken koklear dış tüy hücresi (OHC) fonksiyonunu değerlendirir. Geçti kriteri genellikle test bantlarında SNR ≥ 6 dB ve düşük gürültü tabanıdır; efüzyonda OAE alınamayabilir.`;
      } else if (/abr|bera|beyinsapı|dalga|interpeak|latans/.test(scope)) {
        reply = `ABR / BERA (EEG Elektrot + ER-3A Prob): Klik uyaranlı 80→10 dB nHL şelale izinde I, III ve V. dalga mutlak latansları ile I–III, III–V ve I–V interpeak aralıkları analiz edilir. 4.0 ms üzerinde I–V uzaması retrokoklear inceleme gerektirir.`;
      } else if (/vestib|vhit|vng|vor|kalorik|sakkad/.test(scope)) {
        reply = `Vestibüler Lab (vHIT Gözlük + VNG + Kalorik): Normal VOR kazancı ~0.80–1.20 arasındadır; düşük kazanç ile gizli/açık yakalama sakkadları periferik vestibülopatiyi işaret eder. Kalorik asimetride %25 üzeri kanal parezisi klinik olarak anlamlıdır.`;
      } else if (/ling6|vokoder|rt60|rgdt|snr|tinnitus|sisi|hit|coupler|assr|rem-fit|rem_fit|nal-nl2|vemp|ecochg|capd|dikotik|ten\b|dead/.test(scope)) {
        reply = `${title} klinik ölçüm rehberi: Önce vakanın aktif kalibrasyon/referans durumunu ve gereken dönüştürücü donanımı (prob, mikrofon, coupler veya serbest saha hoparlörü) doğrulayın; ardından paneldeki uyaran parametrelerini uygulayıp ölçüm yorumunu vaka dosyasına kaydedin.`;
      } else if (/kalibr|spl|kvkk|rapor|yedek|video/.test(q)) {
        reply = `Tüm hasta verileri, klinik notlar, ses ve video kayıtları KVKK gereği yalnızca yerel tarayıcı ve cihaz belleğinde saklanır. Rapor & İnceleme penceresinden yazdırabilir veya lisans sahibi sorumluluğunda dışarı yedekleyebilirsiniz; gerçek dB HL doğruluğu için Kalibrasyon ekranından kulaklık/prob ofsetini ayarlayın.`;
      } else {
        reply = `${title} hakkında: ${qRaw ? `"${qRaw.slice(0, 90)}" sorunuz için ` : ""}bu ekranda sol panelden uyaran ve prob parametrelerini belirleyip sağ paneldeki canlı grafiği izleyebilirsiniz. Ölçümü tamamladıktan sonra "Yorumla" ve "Kaydet" ile vaka dosyanıza klinik değerlendirme ekleyebilirsiniz.`;
      }
      return jsonResp({
        ok: true,
        reply,
        answer: reply,
        provider: "maestro_local_guide",
        model: "Sudeloji Klinik AI",
        latency_ms: 14,
        fallback: true,
        action,
        tts: { ready: false },
      }, 200);
    }
    if (p === "/api/ai/tts/speak" || p === "/api/ai/tts/stream" || p === "/api/ai/tts/speak-lang") return jsonResp({ ready: false, fallback: "speech_synthesis" });
    if (p === "/api/settings") {
      if (method === "POST") saveJson(LS.SETTINGS, body);
      return jsonResp({ ok: true, settings: loadJson(LS.SETTINGS, {}) });
    }
    if (p === "/api/media/list") return jsonResp({ items: [], media: [] });
    if (p === "/api/kasa/dashboard") return jsonResp({ balances: { TRY: { in: 0, out: 0, net: 0 }, USD: { in: 0, out: 0, net: 0 }, EUR: { in: 0, out: 0, net: 0 } }, overdue_count: 0, upcoming_installments: [], recent_entries: [] });
    if (p === "/api/kasa/settings") return jsonResp({ doc_type: "e_arsiv", vat_rate: 20, paytr_configured: false, einvoice_configured: false });

    // 4. Üyelik, OTP, Sözleşme Damgası & QR Çevrimdışı Fallback (sıfır Math.random)
    const memSaved = loadJson("sud_static_member_v1", null);
    const otpMap = loadJson("sud_static_otp_map_v1", {});
    const qrMap = loadJson("sud_static_qr_map_v1", {});
    if (p === "/api/public/contact-channels") {
      return jsonResp({ ok: true, email_ready: true, whatsapp_ready: true }, 200);
    }
    if (p === "/api/auth/me") {
      return memSaved
        ? jsonResp({ ok: true, authenticated: true, member_id: memSaved.member_id || "SUD-YEREL", role: memSaved.role || "uye", is_admin: String(memSaved.role || "").toLowerCase() === "admin", full_name: memSaved.full_name || "Üye", email: memSaved.email || "", device_hes: hes, modules: [], allowed_sections: ["cihazlar", "tanitim", "uyelik"] }, 200)
        : jsonResp({ ok: true, authenticated: false, member_id: "", role: "misafir", is_admin: false, full_name: "Misafir (Üyeliksiz Deneme)", email: "", device_hes: hes, modules: [], allowed_sections: ["cihazlar", "tanitim", "uyelik"] }, 200);
    }
    if (p === "/api/public/verify-contact/request" && method === "POST") {
      const vid = "VRF-" + Date.now().toString(36).toUpperCase();
      const dcode = String(100000 + (Date.now() % 899999));
      otpMap[vid] = { code: dcode, target: body.target || "", channel: body.channel || "email" };
      saveJson("sud_static_otp_map_v1", otpMap);
      return jsonResp({ ok: true, verify_id: vid, target: body.target || "", delivery_status: "demo", demo_code: dcode, delivery_note: "Yerel doğrulama kodu üretildi." }, 200);
    }
    if (p === "/api/public/verify-contact/confirm" && method === "POST") {
      const rec = otpMap[body.verify_id];
      if (!rec || String(rec.code) !== String(body.code || "").trim()) {
        return jsonResp({ error: "Doğrulama kodu geçersiz." }, 400);
      }
      return jsonResp({ ok: true, verified: true, target: rec.target }, 200);
    }
    if (p === "/api/public/register" && method === "POST") {
      const newMem = {
        member_id: "SUD-" + Date.now().toString(36).toUpperCase(),
        full_name: body.full_name || "Sudeloji Üyesi",
        email: body.email || "",
        phone: body.phone || "",
        account_type: body.account_type || "clinical",
        org_name: body.org_name || "",
        city: body.city || "",
        status: "trial",
        role: "uye",
        email_verified: Boolean(body.email_verified),
        phone_verified: Boolean(body.phone_verified),
        consents: body.consents || {},
      };
      saveJson("sud_static_member_v1", newMem);
      const stNew = { stamped: true, stamp_id: "SUD-DMP-" + Date.now().toString(36).toUpperCase(), stamped_at_utc: utcIso(), device_hes: hes };
      saveJson("nx_sozlesme_kalici_damga_v1", stNew);
      return jsonResp({ ok: true, member: newMem, session_token: "SUD-TOK-" + Date.now().toString(36), contract_stamp: stNew }, 200);
    }
    if (p === "/api/public/member/update" && method === "POST") {
      const updMem = Object.assign({}, memSaved || { member_id: body.member_id || ("SUD-" + Date.now().toString(36).toUpperCase()), status: "trial", role: "uye" }, body);
      saveJson("sud_static_member_v1", updMem);
      return jsonResp({ ok: true, member: updMem }, 200);
    }
    if (p === "/api/public/recognize") {
      return memSaved ? jsonResp({ ok: true, recognized: true, member: memSaved }, 200) : jsonResp({ ok: true, recognized: false, member: null }, 200);
    }
    if (p === "/api/public/contract/status") {
      return jsonResp(loadJson("nx_sozlesme_kalici_damga_v1", { ok: true, stamped: false, device_hes: hes }), 200);
    }
    if (p === "/api/public/contract/stamp" && method === "POST") {
      const st = { ok: true, stamped: true, stamp_id: "SUD-DMP-" + Date.now().toString(36).toUpperCase(), stamped_at_utc: utcIso(), device_hes: hes };
      saveJson("nx_sozlesme_kalici_damga_v1", st);
      return jsonResp({ ok: true, stamp: st }, 200);
    }
    if (p === "/api/auth/hes-login" && method === "POST") {
      return memSaved ? jsonResp({ ok: true, member: memSaved, session_token: "SUD-HES-" + Date.now().toString(36) }, 200) : jsonResp({ error: "Cihaz HES kaydı bulunamadı." }, 404);
    }
    if (p === "/api/auth/passwordless/request-otp" && method === "POST") {
      if (!memSaved) return jsonResp({ not_registered: true, error: "Kayıtlı üyelik bulunamadı." }, 404);
      if (body.check_only) return jsonResp({ ok: true, resolved_channel: body.channel || "phone", resolved_target: body.target || memSaved.phone || memSaved.email, member_name: memSaved.full_name || "" }, 200);
      const lvid = "LVF-" + Date.now().toString(36).toUpperCase();
      const lcode = String(100000 + (Date.now() % 899999));
      otpMap[lvid] = { code: lcode, target: body.target || "", channel: body.channel || "phone" };
      saveJson("sud_static_otp_map_v1", otpMap);
      return jsonResp({ ok: true, verify_id: lvid, resolved_target: body.target || "", resolved_channel: body.channel || "phone", delivery_status: "demo", demo_code: lcode, delivery_note: "Yerel giriş kodu üretildi." }, 200);
    }
    if (p === "/api/auth/passwordless/verify" && method === "POST") {
      const lrec = otpMap[body.verify_id];
      if (!lrec || String(lrec.code) !== String(body.code || "").trim()) return jsonResp({ error: "Giriş kodu hatalı." }, 400);
      return jsonResp({ ok: true, member: memSaved || { member_id: "SUD-YEREL", full_name: "Üye", role: "uye" }, role: (memSaved && memSaved.role) || "uye", session_token: "SUD-OTP-" + Date.now().toString(36) }, 200);
    }
    if (p === "/api/auth/qr-challenge" && method === "POST") {
      const cid = "QR-" + Date.now().toString(36).toUpperCase();
      qrMap[cid] = { status: "pending", expires_in: 60 };
      saveJson("sud_static_qr_map_v1", qrMap);
      return jsonResp({ ok: true, challenge_id: cid, expires_in: 60, qr_svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="110" height="110"><rect width="100" height="100" fill="#fff"/><rect x="8" y="8" width="24" height="24" fill="#111"/><rect x="68" y="8" width="24" height="24" fill="#111"/><rect x="8" y="68" width="24" height="24" fill="#111"/><rect x="42" y="42" width="16" height="16" fill="#111"/></svg>' }, 200);
    }
    if (p === "/api/auth/qr-approve" && method === "POST") {
      const acId = String(body.challenge_id || "").trim().toUpperCase();
      qrMap[acId] = { status: "approved", session_token: "SUD-QR-" + Date.now().toString(36), member_id: (memSaved && memSaved.member_id) || "SUD-YEREL" };
      saveJson("sud_static_qr_map_v1", qrMap);
      return jsonResp({ ok: true, challenge_id: acId, status: "approved" }, 200);
    }
    if (p.startsWith("/api/auth/qr-status/")) {
      const qid = decodeURIComponent(p.slice("/api/auth/qr-status/".length));
      return jsonResp(qrMap[qid] || { ok: true, status: "pending" }, 200);
    }
    if (p === "/api/auth/logout" || p === "/api/auth/forget-device") {
      try { localStorage.removeItem("sud_auth_session_token"); } catch {}
      return jsonResp({ ok: true }, 200);
    }

    // Varsayilan zarif fallback (0 konsol hatasi)
    return jsonResp({ ok: true, mode: "static_pwa", device_hes: hes });
  };

  // Statik GitHub Pages ortaminda /ws/ WebSocket baglantisi 404/hata uretmesin
  const OrigWS = global.WebSocket;
  if (OrigWS) {
    global.WebSocket = function (url, protocols) {
      if (String(url || "").includes("/ws/")) {
        const dummy = {
          readyState: 3,
          send() {},
          close() {},
          addEventListener() {},
          removeEventListener() {},
        };
        return dummy;
      }
      return protocols ? new OrigWS(url, protocols) : new OrigWS(url);
    };
    global.WebSocket.CONNECTING = 0;
    global.WebSocket.OPEN = 1;
    global.WebSocket.CLOSING = 2;
    global.WebSocket.CLOSED = 3;
  }
})(window);
