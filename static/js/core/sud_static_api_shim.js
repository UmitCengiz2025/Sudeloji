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
};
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
if (p === "/api/calibration") {
if (method === "POST") { saveJson(LS.CAL, { ...body, updated_utc: utcIso() }); }
return jsonResp({ ok: true, calibration: loadJson(LS.CAL, { status: "kalibrasyonsuz", transducer: "custom_pc", offsets_r: {}, offsets_l: {} }) });
}
if (p === "/api/cases" && method === "POST") {
return jsonResp({ ok: true, case_code: body.case_code || "VK-2026-001" }, 201);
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
if (p === "/api/ai/tts/speak") return jsonResp({ ready: false, fallback: "speech_synthesis" });
if (p === "/api/settings") {
if (method === "POST") saveJson(LS.SETTINGS, body);
return jsonResp({ ok: true, settings: loadJson(LS.SETTINGS, {}) });
}
if (p === "/api/media/list") return jsonResp({ items: [], media: [] });
if (p === "/api/kasa/dashboard") return jsonResp({ balances: { TRY: { in: 0, out: 0, net: 0 }, USD: { in: 0, out: 0, net: 0 }, EUR: { in: 0, out: 0, net: 0 } }, overdue_count: 0, upcoming_installments: [], recent_entries: [] });
if (p === "/api/kasa/settings") return jsonResp({ doc_type: "e_arsiv", vat_rate: 20, paytr_configured: false, einvoice_configured: false });
return jsonResp({ ok: true, mode: "static_pwa", device_hes: hes });
};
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
