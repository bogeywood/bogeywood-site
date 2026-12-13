// Draws the Bogeywood Studios pixel art and writes it to img/.
// Plain Node, no packages: `node tools/make-art.mjs` (run from the site folder).
//
//   img/emblem.svg         the 32 x 32 studio emblem (v2: Bogey the dog beside an oak). Not written here: it is the
//                          source the PNG icons below are made from.
//   img/wordmark.svg       "BOGEYWOOD" / "STUDIOS" in a 5 x 7 pixel font
//   img/favicon-32.png     browser tab icon
//   img/apple-touch-icon.png  180 x 180 home-screen icon (opaque)
//
// Colours come from the Heartlands palette (the game's src/theme/colors.ts).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const C = {
  outline: '#0B1420',
  skyTop: '#101B2B',
  sky: '#14243A',
  gold: '#E5BD68',
  goldDeep: '#B8913F',
  goldBright: '#F5C445',
  leafLight: '#6FD49A',
  leaf: '#52BF92',
  leafDark: '#2F7A56',
  grass: '#3E8E5E',
  grassDark: '#2C6B47',
  trunk: '#8A5A34',
  trunkDark: '#5E3B22',
  ghost: '#F4F6FA',
  ghostShade: '#9CAEC4',
  eye: '#101B2B',
  text2: '#9CAEC4',
};

// ---------------------------------------------------------------- emblem (32 x 32)
// v2 (2026-12-13): the emblem is no longer drawn here. img/emblem.svg (Bogey the dog beside the oak) is the source:
// it is read back as a 32 x 32 grid (one <rect> per run) and the PNG icons are made from it.
const N = 32;
const px = Array.from({ length: N }, () => Array(N).fill(null));
for (const m of readFileSync('img/emblem.svg', 'utf8').matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9A-Fa-f]{6})"\/>/g)) {
  const [x, y, w, h] = m.slice(1, 5).map(Number);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i < N && j < N) px[j][i] = m[5];
}

// ---------------------------------------------------------------- 5 x 7 pixel font
const FONT = {
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
};
/** Pixels of a word: [x, y] cells, 1 column between letters. */
function word(text) {
  const out = [];
  [...text].forEach((ch, k) => FONT[ch].forEach((row, y) => [...row].forEach((b, x) => { if (b === '1') out.push([k * 6 + x, y]); })));
  return { cells: out, w: text.length * 6 - 1, h: 7 };
}

// ---------------------------------------------------------------- SVG writers (one rect per horizontal run)
function svgFromGrid(grid, w, h, label) {
  const rects = [];
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const c = grid[y][x];
      if (!c) { x++; continue; }
      let e = x;
      while (e + 1 < w && grid[y][e + 1] === c) e++;
      rects.push(`<rect x="${x}" y="${y}" width="${e - x + 1}" height="1" fill="${c}"/>`);
      x = e + 1;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 8}" height="${h * 8}" shape-rendering="crispEdges" role="img" aria-label="${label}">\n${rects.join('\n')}\n</svg>\n`;
}

// Wordmark: BOGEYWOOD (gold, brighter on top), STUDIOS centred below in grey.
const top = word('BOGEYWOOD');
const bottom = word('STUDIOS');
const WW = top.w + 1, WH = 7 + 1 + 3 + 7;
const wm = Array.from({ length: WH }, () => Array(WW).fill(null));
for (const [x, y] of top.cells) wm[y][x] = y < 3 ? C.goldBright : C.gold;
const off = Math.floor((top.w - bottom.w) / 2);
for (const [x, y] of bottom.cells) wm[y + 11][x + off] = C.text2;

// ---------------------------------------------------------------- tiny PNG encoder (RGBA, nearest-neighbour scale)
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
function png(grid, w, h, scale, size, background) {
  const pad = Math.floor((size - w * scale) / 2);
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x - pad) / scale), gy = Math.floor((y - pad) / scale);
      const c = gx >= 0 && gy >= 0 && gx < w && gy < h ? grid[gy][gx] : null;
      const o = y * (size * 4 + 1) + 1 + x * 4;
      const col = c ?? background;
      if (col) { const [r, g, b] = hex(col); raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = 255; }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function pngRect(grid, w, h, scale) {
  const W = w * scale, H = h * scale;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = grid[Math.floor(y / scale)][Math.floor(x / scale)];
    const o = y * (W * 4 + 1) + 1 + x * 4;
    if (c) { const [r, g, b] = hex(c); raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = 255; }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('img', { recursive: true });
writeFileSync('img/wordmark.png', pngRect(wm, WW, WH, 8));
writeFileSync('img/wordmark.svg', svgFromGrid(wm, WW, WH, 'Bogeywood Studios'));
writeFileSync('img/favicon-32.png', png(px, N, N, 1, 32, null));
writeFileSync('img/apple-touch-icon.png', png(px, N, N, 5, 180, C.skyTop)); // 160 px emblem on a 180 px opaque tile
writeFileSync('img/emblem-512.png', png(px, N, N, 16, 512, null));
console.log('wrote img/wordmark.svg, img/favicon-32.png, img/apple-touch-icon.png, img/emblem-512.png');
