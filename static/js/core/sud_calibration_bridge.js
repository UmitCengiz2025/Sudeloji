(function (global) {
"use strict";
const CAL_KEY = "sudeloji_calibration_v1";
const BYPASS_KEY = "sudeloji_calibration_bypass_v1";
const FREQS = [125, 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 6000, 8000];
const DEFAULT_STATE = {
status: "kalibrasyonsuz",
method: "none",
transducer: "custom_pc",
transducer_label: "Özel PC Kulaklığı",
windows_vol_pct: 50,
ambient_dba: null,
mic_ref_offset_db: 0,
reference_note: "",
updated_utc: "",
offsets_r: Object.fromEntries(FREQS.map((f) => [String(f), 0])),
offsets_l: Object.fromEntries(FREQS.map((f) => [String(f), 0])),
clinical_ref_r: Object.fromEntries(FREQS.map((f) => [String(f), 0])),
clinical_ref_l: Object.fromEntries(FREQS.map((f) => [String(f), 0])),
};
let state = { ...DEFAULT_STATE };
let bypassed = false;
const listeners = new Set();
try {
bypassed = localStorage.getItem(BYPASS_KEY) === "1";
const cached = JSON.parse(localStorage.getItem(CAL_KEY) || "null");
if (cached && typeof cached === "object") state = normalizeState(cached);
} catch {}
function clamp(v, lo, hi) {
return Math.max(lo, Math.min(hi, v));
}
function normalizeMap(raw) {
const out = {};
FREQS.forEach((f) => {
const k = String(f);
const n = Number((raw && raw[k]) ?? 0);
out[k] = Number.isFinite(n) ? clamp(Math.round(n * 10) / 10, -40, 40) : 0;
});
return out;
}
function normalizeState(raw) {
return {
...DEFAULT_STATE,
...(raw || {}),
offsets_r: normalizeMap(raw?.offsets_r),
offsets_l: normalizeMap(raw?.offsets_l),
clinical_ref_r: normalizeMap(raw?.clinical_ref_r),
clinical_ref_l: normalizeMap(raw?.clinical_ref_l),
};
}
function hasActiveOffsets() {
if (!state || state.status === "kalibrasyonsuz") {
return FREQS.some((f) => {
const k = String(f);
return Math.abs(state.offsets_r[k] || 0) >= 0.1 || Math.abs(state.offsets_l[k] || 0) >= 0.1;
});
}
return true;
}
function isEnabled() {
return !bypassed && hasActiveOffsets();
}
function interpFromMap(mapObj, freqHz) {
const f = clamp(Number(freqHz) || 1000, 125, 8000);
const exact = mapObj[String(Math.round(f))];
if (typeof exact === "number" && FREQS.includes(Math.round(f))) return exact;
let lo = FREQS[0], hi = FREQS[FREQS.length - 1];
for (let i = 0; i < FREQS.length - 1; i++) {
if (f >= FREQS[i] && f <= FREQS[i + 1]) {
lo = FREQS[i];
hi = FREQS[i + 1];
break;
}
}
const vLo = Number(mapObj[String(lo)] || 0);
const vHi = Number(mapObj[String(hi)] || 0);
if (lo === hi) return vLo;
const u = Math.log(f / lo) / Math.log(hi / lo);
return Math.round((vLo + (vHi - vLo) * u) * 10) / 10;
}
function normalizeEar(ear) {
const s = String(ear || "both").trim().toLowerCase();
if (s === "r" || s === "right" || s === "sag" || s === "sağ" || s === "1") return "R";
if (s === "l" || s === "left" || s === "sol" || s === "-1") return "L";
return "B";
}
function getOffsetDb(freqHz = 1000, ear = "B") {
if (!isEnabled()) return 0;
const e = normalizeEar(ear);
if (e === "R") return interpFromMap(state.offsets_r, freqHz);
if (e === "L") return interpFromMap(state.offsets_l, freqHz);
const r = interpFromMap(state.offsets_r, freqHz);
const l = interpFromMap(state.offsets_l, freqHz);
return Math.round(((r + l) / 2) * 10) / 10;
}
function getWidebandBands(ear = "B") {
if (!isEnabled()) return { lowDb: 0, midDb: 0, highDb: 0, avgDb: 0 };
const lowDb = clamp(
Math.round(((getOffsetDb(250, ear) + getOffsetDb(500, ear)) / 2) * 10) / 10,
-15, 15
);
const midDb = clamp(
Math.round(((getOffsetDb(1000, ear) + getOffsetDb(2000, ear)) / 2) * 10) / 10,
-15, 15
);
const highDb = clamp(
Math.round(((getOffsetDb(4000, ear) + getOffsetDb(6000, ear)) / 2) * 10) / 10,
-15, 15
);
const avgDb = Math.round(((lowDb + midDb + highDb) / 3) * 10) / 10;
return { lowDb, midDb, highDb, avgDb };
}
function getLinearMultiplier(freqHz = 1000, ear = "B") {
const db = getOffsetDb(freqHz, ear);
return clamp(Math.pow(10, db / 20), 0.05, 6.0);
}
function createSafetyCalibrationChain(ctx, ear = "B") {
const low = ctx.createBiquadFilter();
low.type = "lowshelf";
low.frequency.value = 280;
const mid = ctx.createBiquadFilter();
mid.type = "peaking";
mid.frequency.value = 1200;
mid.Q.value = 0.85;
const high = ctx.createBiquadFilter();
high.type = "highshelf";
high.frequency.value = 3800;
const limiter = ctx.createDynamicsCompressor();
limiter.threshold.value = -3.0;
limiter.knee.value = 6.0;
limiter.ratio.value = 12.0;
limiter.attack.value = 0.003;
limiter.release.value = 0.12;
low.connect(mid).connect(high).connect(limiter);
const update = (targetEar) => {
const bands = getWidebandBands(targetEar || ear);
const now = ctx.currentTime;
low.gain.setTargetAtTime(bands.lowDb, now, 0.02);
mid.gain.setTargetAtTime(bands.midDb, now, 0.02);
high.gain.setTargetAtTime(bands.highDb, now, 0.02);
return bands;
};
update(ear);
return { input: low, output: limiter, update };
}
function emitChange() {
listeners.forEach((fn) => {
try { fn(state, isEnabled()); } catch {}
});
updateBadgesInDom();
global.dispatchEvent(new CustomEvent("sudeloji:calibration-updated", {
detail: { state, enabled: isEnabled(), bypassed },
}));
}
async function refreshFromServer() {
try {
const r = await fetch("/api/calibration", { cache: "no-store" });
if (r.ok) {
const d = await r.json();
if (d && d.ok && d.calibration) {
state = normalizeState(d.calibration);
try { localStorage.setItem(CAL_KEY, JSON.stringify(state)); } catch {}
emitChange();
}
}
} catch {}
return state;
}
function setBypass(nextVal) {
bypassed = Boolean(nextVal);
try { localStorage.setItem(BYPASS_KEY, bypassed ? "1" : "0"); } catch {}
emitChange();
}
function readActiveAc40ParamsFromDom() {
let freq = 1000;
let ear = "R";
const activeFreqBtn = document.querySelector(".k2-freq-btn.active, [data-ac40-freq].active");
if (activeFreqBtn) {
const raw = activeFreqBtn.dataset.freq || activeFreqBtn.dataset.ac40Freq || activeFreqBtn.textContent || "1000";
const m = String(raw).toLowerCase().match(/(\d+(?:\.\d+)?)\s*(k)?/);
if (m) freq = Number(m[1]) * (m[2] ? 1000 : 1);
}
const segBtns = Array.from(document.querySelectorAll(".k2-seg button.active, [data-ear].active"));
for (const b of segBtns) {
const txt = (b.dataset.ear || b.textContent || "").toLowerCase();
if (txt.includes("sol") || txt === "l" || txt === "left") { ear = "L"; break; }
if (txt.includes("sağ") || txt.includes("sag") || txt === "r" || txt === "right") { ear = "R"; break; }
}
return { freq, ear };
}
function patchDspInstance(inst) {
if (!inst || typeof inst !== "object" || inst.__sudCalPatched) return;
inst.__sudCalPatched = true;
const syncScalar = () => {
const off = getOffsetDb(1000, "B");
if (typeof inst.setCalibrationOffset === "function") {
try { inst.setCalibrationOffset(off); } catch {}
} else if ("calibrationOffsetDb" in inst) {
inst.calibrationOffsetDb = off;
}
};
syncScalar();
listeners.add(syncScalar);
const toneMethods = ["playPureTone", "playTone", "startTone", "playAc40Tone", "startPureTone", "triggerTone"];
toneMethods.forEach((mName) => {
if (typeof inst[mName] !== "function") return;
const orig = inst[mName].bind(inst);
inst[mName] = function (...args) {
if (!isEnabled()) return orig(...args);
try {
if (args.length === 1 && args[0] && typeof args[0] === "object") {
const opts = { ...args[0] };
const f = Number(opts.freqHz ?? opts.freq ?? opts.frequency ?? 1000);
const ear = opts.ear ?? opts.side ?? opts.channel ?? "B";
const off = getOffsetDb(f, ear);
if (typeof opts.dbHl === "number") opts.dbHl = clamp(opts.dbHl + off, -10, 110);
else if (typeof opts.db === "number") opts.db = clamp(opts.db + off, -10, 110);
else if (typeof opts.levelDb === "number") opts.levelDb = clamp(opts.levelDb + off, -10, 110);
else if (typeof opts.gain === "number") opts.gain = clamp(opts.gain * getLinearMultiplier(f, ear), 0.0001, 0.92);
return orig(opts);
}
if (typeof args[0] === "number" && typeof args[1] === "number") {
const f = args[0];
const ear = typeof args[2] === "string" ? args[2] : "B";
const off = getOffsetDb(f, ear);
const nextArgs = [...args];
nextArgs[1] = clamp(args[1] + off, -10, 110);
return orig(...nextArgs);
}
} catch {}
return orig(...args);
};
});
const stimMethods = ["playStimulus", "playLing6", "playSound", "playTrialStimulus"];
stimMethods.forEach((mName) => {
if (typeof inst[mName] !== "function") return;
const orig = inst[mName].bind(inst);
inst[mName] = function (...args) {
syncScalar();
return orig(...args);
};
});
["dbToGain", "hlToGain"].forEach((mName) => {
if (typeof inst[mName] !== "function" || inst[mName].length >= 4) return;
const orig = inst[mName].bind(inst);
inst[mName] = function (dbVal, freqOrEar, maybeEar) {
if (!isEnabled()) return orig(dbVal, freqOrEar, maybeEar);
const f = typeof freqOrEar === "number" ? freqOrEar : 1000;
const e = typeof maybeEar === "string" ? maybeEar : (typeof freqOrEar === "string" ? freqOrEar : "B");
const off = getOffsetDb(f, e);
return clamp(orig(Number(dbVal) + off, freqOrEar, maybeEar), 0.00005, 0.92);
};
});
}
const origFetch = typeof global.fetch === "function" ? global.fetch.bind(global) : null;
if (origFetch && !global.__sudCalFetchPatched) {
global.__sudCalFetchPatched = true;
global.fetch = function (input, init) {
try {
const url = typeof input === "string" ? input : (input && input.url) || "";
if (url.includes("/api/sessions") && init && String(init.method || "GET").toUpperCase() === "POST" && typeof init.body === "string") {
const parsed = JSON.parse(init.body);
if (parsed && typeof parsed === "object" && (parsed.calibration_offset_db === undefined || Number(parsed.calibration_offset_db) === 0)) {
parsed.calibration_offset_db = getOffsetDb(1000, "B");
init = { ...init, body: JSON.stringify(parsed) };
}
}
} catch {}
return origFetch(input, init);
};
}
function ensureBadgeStyles() {
if (document.getElementById("sud-cal-badge-style")) return;
const st = document.createElement("style");
st.id = "sud-cal-badge-style";
st.textContent = `
.sud-cal-bar {
display: inline-flex;
align-items: center;
flex-wrap: wrap;
gap: 6px;
padding: 4px 10px;
border-radius: 8px;
background: var(--panel, #19222e);
border: 1px solid var(--border, #2c3c4f);
font-family: ui-monospace, Consolas, monospace;
font-size: 11px;
color: var(--ink, #eef4fa);
margin-bottom: 6px;
}
.sud-cal-dot {
width: 7px; height: 7px; border-radius: 50%;
background: #f59e0b; box-shadow: 0 0 6px rgba(245, 158, 11, 0.85);
}
.sud-cal-bar.active .sud-cal-dot {
background: #22c55e; box-shadow: 0 0 6px rgba(34, 197, 94, 0.9);
}
.sud-cal-bar.bypass .sud-cal-dot {
background: #94a3b8; box-shadow: none;
}
.sud-cal-mini {
border: 1px solid var(--border, #334559);
background: var(--surface, #131a23);
color: var(--ink, #eef4fa);
border-radius: 6px;
padding: 2px 7px;
font-size: 10.5px;
font-weight: 700;
cursor: pointer;
text-decoration: none;
}
.sud-cal-mini:hover { border-color: #38bdf8; color: #38bdf8; }
`;
document.head.appendChild(st);
}
function buildBadgeEl(contextTag) {
const bar = document.createElement("div");
bar.className = "sud-cal-bar";
bar.dataset.calContext = contextTag;
bar.innerHTML = `
<span class="sud-cal-dot"></span>
<span class="sud-cal-text">Kalibrasyon yükleniyor...</span>
<button type="button" class="sud-cal-mini" data-cal-toggle>AÇIK</button>
<a class="sud-cal-mini" href="/kalibrasyon" target="_blank" rel="noopener">Ayarla ↗</a>
`;
bar.querySelector("[data-cal-toggle]").addEventListener("click", () => setBypass(!bypassed));
return bar;
}
function mountBadges() {
ensureBadgeStyles();
const k2Panel = document.querySelector("#view-k2 .k2-panel.active, #view-k2 .k2-root, #view-k2, #view-clinical");
if (k2Panel && !document.querySelector('.sud-cal-bar[data-cal-context="ac40"]')) {
const ac40Target = document.querySelector("#view-k2 .k2-readout, #view-clinical .k2-readout")?.parentElement;
if (ac40Target) ac40Target.insertBefore(buildBadgeEl("ac40"), ac40Target.firstChild);
}
const k1DspCard = Array.from(document.querySelectorAll("#view-control .card")).find(
(c) => !c.closest("#childStudioMount") && /Akustik DSP|Uyaran/i.test(c.textContent || "")
);
if (k1DspCard && !document.querySelector('.sud-cal-bar[data-cal-context="k1dsp"]')) {
k1DspCard.insertBefore(buildBadgeEl("k1dsp"), k1DspCard.children[1] || k1DspCard.firstChild);
}
updateBadgesInDom();
}
function updateBadgesInDom() {
const active = isEnabled();
const hasCal = hasActiveOffsets();
const { freq, ear } = readActiveAc40ParamsFromDom();
const offR = getOffsetDb(freq, "R");
const offL = getOffsetDb(freq, "L");
const bands = getWidebandBands("B");
document.querySelectorAll(".sud-cal-bar").forEach((bar) => {
bar.classList.toggle("active", active);
bar.classList.toggle("bypass", hasCal && bypassed);
const txtEl = bar.querySelector(".sud-cal-text");
const btnEl = bar.querySelector("[data-cal-toggle]");
if (btnEl) {
btnEl.style.display = hasCal ? "inline-flex" : "none";
btnEl.textContent = bypassed ? "BYPASS (Aç)" : "AÇIK (Bypass)";
}
if (!txtEl) return;
if (!hasCal) {
txtEl.textContent = "Kalibrasyon: Yok (0.0 dB · Referans)";
} else if (bypassed) {
txtEl.textContent = `Kalibrasyon: BYPASS (${state.transducer_label})`;
} else if (bar.dataset.calContext === "ac40") {
const curOff = ear === "L" ? offL : offR;
const sign = curOff > 0 ? "+" : "";
txtEl.textContent = `Kalibrasyon AKTİF (${state.transducer_label}) · ${freq} Hz ${ear}: ${sign}${curOff.toFixed(1)} dB`;
} else {
const s = (n) => `${n > 0 ? "+" : ""}${n.toFixed(1)}`;
txtEl.textContent = `Kalibrasyon AKTİF · EQ Alt ${s(bands.lowDb)} / Orta ${s(bands.midDb)} / Üst ${s(bands.highDb)} dB`;
}
});
}
function scanAndPatchGlobals() {
["SudelojiDSPBus", "SudelojiDSP", "DSPBus", "AudioDSPBus"].forEach((clsName) => {
const cls = global[clsName];
if (cls && cls.prototype) patchDspInstance(cls.prototype);
});
["dsp", "dspBus", "sudelojiDsp", "audioDsp"].forEach((instName) => {
if (global[instName]) patchDspInstance(global[instName]);
});
}
function init() {
scanAndPatchGlobals();
refreshFromServer();
mountBadges();
let tries = 0;
const t = global.setInterval(() => {
tries += 1;
scanAndPatchGlobals();
mountBadges();
if (tries >= 8) global.clearInterval(t);
}, 500);
document.addEventListener("click", () => global.setTimeout(updateBadgesInDom, 60), true);
global.addEventListener("storage", (e) => {
if (e.key === CAL_KEY && e.newValue) {
try {
state = normalizeState(JSON.parse(e.newValue));
emitChange();
} catch {}
} else if (e.key === BYPASS_KEY) {
bypassed = e.newValue === "1";
emitChange();
}
});
}
const TRANSDUCER_IA_DB = {
er3a: 55,
hda200: 45,
tdh39: 40,
dd45: 40,
custom_pc: 40,
};
function getCalibrationAgeInfo() {
const trans = String(state.transducer || "custom_pc");
const iaDb = TRANSDUCER_IA_DB[trans] || 40;
const hasCal = hasActiveOffsets();
const rawTs = state.updated_utc || "";
if (!hasCal && !rawTs) {
return { daysOld: null, maxDays: 30, status: "missing", label: "Kalibrasyon Yok", transducer: trans, transducerLabel: state.transducer_label || trans, iaDb };
}
let daysOld = 0;
if (rawTs) {
const parsed = Date.parse(rawTs);
if (Number.isFinite(parsed)) {
daysOld = Math.max(0, Math.floor((Date.now() - parsed) / 86400000));
}
}
const status = daysOld > 30 ? "due" : "ok";
const label = status === "due" ? `CAL >30g (${daysOld}g)` : `CAL OK (${daysOld}g)`;
return { daysOld, maxDays: 30, status, label, transducer: trans, transducerLabel: state.transducer_label || trans, iaDb };
}
global.SudCalibration = {
getState: () => state,
isEnabled,
isBypassed: () => bypassed,
setBypass,
getOffsetDb,
getWidebandBands,
getLinearMultiplier,
getCalibrationAgeInfo,
createSafetyCalibrationChain,
patchDspInstance,
refreshFromServer,
onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
};
if (document.readyState === "loading") {
document.addEventListener("DOMContentLoaded", init);
} else {
init();
}
})(window);
