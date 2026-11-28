/**
 * Lightweight, zero-dependency QR Code SVG Generator (Byte mode, EC Level L)
 * Supports strings up to ~270 bytes (Table URLs, Wi-Fi strings, UPI URIs).
 */
(function (global) {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = new Uint8Array(data.length + ecCount);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version 1..10 EC Level L: [totalDataCodewords, ecPerBlock, blocks]
  const VERSIONS_L = [
    null,
    [19, 7, 1],
    [34, 10, 1],
    [55, 15, 1],
    [80, 20, 1],
    [108, 26, 1],
    [136, 18, 2],
    [156, 20, 2],
    [194, 24, 2],
    [232, 30, 2],
    [274, 18, 4]
  ];

  const ALIGN_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  function encodeQR(text) {
    const bytes = new TextEncoder().encode(text);
    let version = 1;
    for (; version < VERSIONS_L.length; version++) {
      const cap = VERSIONS_L[version][0];
      const headerBits = version < 10 ? 12 : 20;
      if (bytes.length * 8 + headerBits + 4 <= cap * 8) break;
    }
    if (version >= VERSIONS_L.length) version = VERSIONS_L.length - 1;

    const [totalData, ecPerBlock, blocks] = VERSIONS_L[version];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, version < 10 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);
    pushBits(0, Math.min(4, totalData * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      dataBytes.push(byte);
    }
    const padBytes = [0xec, 0x11];
    let p = 0;
    while (dataBytes.length < totalData) {
      dataBytes.push(padBytes[p % 2]);
      p++;
    }

    // Split into blocks & compute RS
    const baseLen = Math.floor(totalData / blocks);
    const extra = totalData % blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < blocks; b++) {
      const len = baseLen + (b >= blocks - extra ? 1 : 0);
      const slice = dataBytes.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(Array.from(rsEncode(slice, ecPerBlock)));
    }

    const interleaved = [];
    const maxDataLen = baseLen + (extra > 0 ? 1 : 0);
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < blocks; b++) {
        if (i < dataBlocks[b].length) interleaved.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < blocks; b++) {
        interleaved.push(ecBlocks[b][i]);
      }
    }

    const size = version * 4 + 17;
    const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const reserved = Array.from({ length: size }, () => new Uint8Array(size));

    function setMod(r, c, val, isReserved = true) {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      grid[r][c] = val ? 1 : 0;
      if (isReserved) reserved[r][c] = 1;
    }

    function drawFinder(r, c) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setMod(rr, cc, inOuter && (onBorder || inInner), true);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const pos = ALIGN_POS[version];
    for (const r of pos) {
      for (const c of pos) {
        if (reserved[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const onEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
            const center = dr === 0 && dc === 0;
            setMod(r + dr, c + dc, onEdge || center, true);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!reserved[6][i]) setMod(6, i, i % 2 === 0, true);
      if (!reserved[i][6]) setMod(i, 6, i % 2 === 0, true);
    }

    // Dark module & reserve format info
    setMod(size - 8, 8, 1, true);
    for (let i = 0; i < 9; i++) {
      if (!reserved[8][i]) reserved[8][i] = 1;
      if (!reserved[i][8]) reserved[i][8] = 1;
    }
    for (let i = 0; i < 8; i++) {
      reserved[8][size - 1 - i] = 1;
      reserved[size - 1 - i][8] = 1;
    }

    // Place data bits
    const bitStream = [];
    for (const b of interleaved) {
      for (let i = 7; i >= 0; i--) bitStream.push((b >> i) & 1);
    }

    let bitIdx = 0;
    let up = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < size; i++) {
        const r = up ? size - 1 - i : i;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!reserved[r][c]) {
            const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
            // Apply Mask 0: (r + c) % 2 === 0
            const masked = ((r + c) % 2 === 0) ? (bit ^ 1) : bit;
            grid[r][c] = masked;
          }
        }
      }
      up = !up;
    }

    // Format info for EC Level L (01) + Mask 0 (000) -> 01000 -> BCH + mask = 111011111000100 (0x77C4)
    const formatBits = 0b111011111000100;
    for (let i = 0; i < 6; i++) {
      const bit = (formatBits >> (14 - i)) & 1;
      grid[8][i] = bit;
      grid[size - 1 - i][8] = bit;
    }
    grid[8][7] = (formatBits >> 8) & 1;
    grid[size - 7][8] = (formatBits >> 8) & 1;
    grid[8][8] = (formatBits >> 7) & 1;
    grid[7][8] = (formatBits >> 6) & 1;
    for (let i = 0; i < 6; i++) {
      const bit = (formatBits >> (5 - i)) & 1;
      grid[5 - i][8] = bit;
      grid[8][size - 6 + i] = bit;
    }
    // Correction for top-right & bottom-left format positions
    const fmt = [
      (formatBits >> 14) & 1, (formatBits >> 13) & 1, (formatBits >> 12) & 1,
      (formatBits >> 11) & 1, (formatBits >> 10) & 1, (formatBits >> 9) & 1,
      (formatBits >> 8) & 1, (formatBits >> 7) & 1, (formatBits >> 6) & 1,
      (formatBits >> 5) & 1, (formatBits >> 4) & 1, (formatBits >> 3) & 1,
      (formatBits >> 2) & 1, (formatBits >> 1) & 1, formatBits & 1
    ];
    // Horizontal
    const hCols = [0, 1, 2, 3, 4, 5, 7, 8, size - 8, size - 7, size - 6, size - 5, size - 4, size - 3, size - 2, size - 1];
    // Standard placement
    const topLeftH = [0, 1, 2, 3, 4, 5, 7, 8];
    topLeftH.forEach((c, idx) => { grid[8][c] = fmt[idx]; });
    const topLeftV = [7, 5, 4, 3, 2, 1, 0];
    topLeftV.forEach((r, idx) => { grid[r][8] = fmt[8 + idx]; });
    for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = fmt[i];
    for (let i = 0; i < 8; i++) grid[8][size - 8 + i] = fmt[7 + i];

    return { size, grid };
  }

  function renderQRCodeSVG(text, pixelSize = 180) {
    const { size, grid } = encodeQR(text);
    const margin = 2;
    const viewSize = size + margin * 2;
    let paths = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 1) {
          paths += `M${c + margin},${r + margin}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges">
      <rect width="${viewSize}" height="${viewSize}" fill="#ffffff" rx="2"/>
      <path d="${paths}" fill="#14110f"/>
    </svg>`;
  }

  global.renderQRCodeSVG = renderQRCodeSVG;
  global.QRGen = { toSVG: renderQRCodeSVG };
})(window);
