(function (global) {
  "use strict";

  // ISO/IEC 18004 Surum 1..15, Hata Duzeltme Seviyesi M (EC-M, 412 bayta kadar)
  // [ver, size, totalData, [[count, dataPerBlk, ecPerBlk], ...], alignCenters]
  const SPECS = [
    [1, 21, 16, [[1, 16, 10]], []],
    [2, 25, 28, [[1, 28, 16]], [6, 18]],
    [3, 29, 44, [[1, 44, 26]], [6, 22]],
    [4, 33, 64, [[2, 32, 18]], [6, 26]],
    [5, 37, 86, [[2, 43, 24]], [6, 30]],
    [6, 41, 108, [[4, 27, 16]], [6, 34]],
    [7, 45, 124, [[4, 31, 18]], [6, 22, 38]],
    [8, 49, 154, [[2, 38, 22], [2, 39, 22]], [6, 24, 42]],
    [9, 53, 182, [[3, 36, 22], [2, 37, 22]], [6, 26, 46]],
    [10, 57, 216, [[4, 43, 26], [1, 44, 26]], [6, 28, 50]],
    [11, 61, 254, [[1, 50, 30], [4, 51, 30]], [6, 30, 54]],
    [12, 65, 290, [[6, 36, 22], [2, 37, 22]], [6, 32, 58]],
    [13, 69, 334, [[8, 37, 22], [1, 38, 22]], [6, 34, 62]],
    [14, 73, 365, [[4, 40, 24], [5, 41, 24]], [6, 26, 46, 66]],
    [15, 77, 415, [[5, 41, 24], [5, 42, 24]], [6, 26, 48, 70]],
  ];

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let val = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = val;
      GF_LOG[val] = i;
      val <<= 1;
      if (val & 0x100) val ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) { return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]; }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const root = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
      rem[ecCount - 1] = gfMul(gen[ecCount], factor);
    }
    return rem;
  }

  function pickSpec(byteLen) {
    for (const spec of SPECS) {
      const headerBytes = spec[0] <= 9 ? 2 : 3;
      if (byteLen <= spec[2] - headerBytes) return spec;
    }
    throw new Error("QR icerigi Surum 15 EC-M kapasitesini (412 bayt) asiyor.");
  }

  function encodeData(bytes, version, totalDataBytes) {
    const bits = [];
    const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(0b0100, 4);
    push(bytes.length, version <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) push(bytes[i], 8);

    const capBits = totalDataBytes * 8;
    const term = Math.min(4, capBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const out = new Uint8Array(totalDataBytes);
    let idx = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
      out[idx++] = b;
    }
    const pads = [0xec, 0x11];
    let p = 0;
    while (idx < totalDataBytes) { out[idx++] = pads[p]; p ^= 1; }
    return out;
  }

  function interleave(dataBytes, groups) {
    const dataChunks = [];
    const ecChunks = [];
    let offset = 0;
    let maxData = 0;
    let ecLen = 0;

    for (const [count, dLen, ecPerBlk] of groups) {
      ecLen = ecPerBlk;
      if (dLen > maxData) maxData = dLen;
      for (let b = 0; b < count; b++) {
        const chunk = dataBytes.subarray(offset, offset + dLen);
        offset += dLen;
        dataChunks.push(chunk);
        ecChunks.push(rsComputeEC(chunk, ecPerBlk));
      }
    }

    const totalLen = dataBytes.length + dataChunks.length * ecLen;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (let i = 0; i < maxData; i++) {
      for (const ch of dataChunks) if (i < ch.length) out[pos++] = ch[i];
    }
    for (let i = 0; i < ecLen; i++) {
      for (const ec of ecChunks) out[pos++] = ec[i];
    }
    return out;
  }

  function createGrid(size) { return Array.from({ length: size }, () => new Uint8Array(size)); }

  function placeFunctions(modules, isFunc, version, size, alignCenters) {
    const setF = (r, c, dark) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    for (const [fr, fc] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          setF(fr + dr, fc + dc, inBox && Math.max(Math.abs(dr - 3), Math.abs(dc - 3)) !== 2);
        }
      }
    }

    for (let i = 8; i < size - 8; i++) {
      setF(6, i, i % 2 === 0);
      setF(i, 6, i % 2 === 0);
    }

    if (alignCenters.length) {
      const last = alignCenters[alignCenters.length - 1];
      for (const ar of alignCenters) {
        for (const ac of alignCenters) {
          if ((ar === 6 && ac === 6) || (ar === 6 && ac === last) || (ar === last && ac === 6)) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              setF(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
            }
          }
        }
      }
    }

    setF(size - 8, 8, true);
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) { setF(8, i, false); setF(i, 8, false); }
    }
    for (let i = 0; i < 8; i++) setF(8, size - 1 - i, false);
    for (let i = 0; i < 7; i++) setF(size - 1 - i, 8, false);

    // Surum >= 7 icin 18-bit BCH surum bilgisi bloklari
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25);
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const dark = ((bits >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setF(a, b, dark);
        setF(b, a, dark);
      }
    }
  }

  function placeData(modules, isFunc, size, codewords) {
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < size; step++) {
        const row = upward ? size - 1 - step : step;
        for (let off = 0; off < 2; off++) {
          const c = col - off;
          if (isFunc[row][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          modules[row][c] = bit;
        }
      }
      upward = !upward;
    }
  }

  function drawFormat(modules, size, mask) {
    const data = (0b00 << 3) | mask; // EC-M = 00
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;

    for (let k = 0; k <= 5; k++) modules[k][8] = (bits >>> k) & 1;
    modules[7][8] = (bits >>> 6) & 1;
    modules[8][8] = (bits >>> 7) & 1;
    modules[8][7] = (bits >>> 8) & 1;
    for (let k = 9; k <= 14; k++) modules[8][14 - k] = (bits >>> k) & 1;
    for (let k = 0; k <= 7; k++) modules[8][size - 1 - k] = (bits >>> k) & 1;
    for (let k = 8; k <= 14; k++) modules[size - 15 + k][8] = (bits >>> k) & 1;
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  }

  function penalty(grid, size) {
    let score = 0;
    for (let r = 0; r < size; r++) {
      let col = grid[r][0], run = 1;
      for (let c = 1; c < size; c++) {
        if (grid[r][c] === col) run++;
        else { if (run >= 5) score += 3 + (run - 5); col = grid[r][c]; run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let col = grid[0][c], run = 1;
      for (let r = 1; r < size; r++) {
        if (grid[r][c] === col) run++;
        else { if (run >= 5) score += 3 + (run - 5); col = grid[r][c]; run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        dark += grid[r][c];
        if (r < size - 1 && c < size - 1) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
        }
      }
    }
    score += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
    return score;
  }

  function encodeMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || ""));
    const [version, size, totalData, groups, alignCenters] = pickSpec(bytes.length);
    const dataCw = encodeData(bytes, version, totalData);
    const allCw = interleave(dataCw, groups);

    const base = createGrid(size);
    const isFunc = createGrid(size);
    placeFunctions(base, isFunc, version, size, alignCenters);
    placeData(base, isFunc, size, allCw);

    let bestGrid = null, bestScore = Infinity, bestMask = 0;
    for (let m = 0; m < 8; m++) {
      const g = createGrid(size);
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          g[r][c] = !isFunc[r][c] && maskBit(m, r, c) ? base[r][c] ^ 1 : base[r][c];
        }
      }
      drawFormat(g, size, m);
      const sc = penalty(g, size);
      if (sc < bestScore) { bestScore = sc; bestGrid = g; bestMask = m; }
    }
    return { version, size, mask: bestMask, grid: bestGrid };
  }

  function toSVG(text, opts = {}) {
    const qz = Number.isInteger(opts.quietZone) ? opts.quietZone : 4;
    const fg = opts.fg || "#111827";
    const bg = opts.bg || "#ffffff";
    const { size, grid } = encodeMatrix(text);
    const full = size + qz * 2;
    const parts = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c]) parts.push(`M${c + qz},${r + qz}h1v1h-1z`);
      }
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" role="img" shape-rendering="crispEdges">` +
      `<rect width="${full}" height="${full}" fill="${bg}"/>` +
      `<path d="${parts.join("")}" fill="${fg}"/></svg>`
    );
  }

  function mount(el, text, opts = {}) {
    if (!el) return false;
    if (!text) { el.innerHTML = ""; return false; }
    try {
      el.innerHTML = toSVG(text, opts);
      return true;
    } catch (err) {
      el.innerHTML = `<div style="font-size:11px;color:#5a6575;padding:8px;text-align:center;">${err.message}</div>`;
      return false;
    }
  }

  global.SudelojiQR = { encodeMatrix, toSVG, mount };
})(window);
