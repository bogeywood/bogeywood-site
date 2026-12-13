// Draws the Bogeywood Studios pixel art and writes it to img/.
// Plain Node, no packages: `node tools/make-art.mjs` (run from the site folder).
//
//   img/emblem.svg         the 32 x 32 studio emblem (an oak in a gold ring, a small friendly ghost: the "bogey" of the wood)
//   img/wordmark.svg       "BOGEYWOOD" / "STUDIOS" in a 5 x 7 pixel font
//   img/favicon-32.png     browser tab icon
//   img/apple-touch-icon.png  180 x 180 home-screen icon (opaque)
//
// Colours come from the Heartlands palette (the game's src/theme/colors.ts).

import { writeFileSync, mkdirSync } from 'node:fs';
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
const N = 32;
const px = Array.from({ length: N }, () => Array(N).fill(null));
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) px[y][x] = c; };
const get = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? px[y][x] : null);
const cx = 15.5, cy = 15.5;
const dist = (x, y) => Math.hypot(x - cx, y - cy);

// Disc: outline, gold ring (darker on the lower right), night sky, grass.
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const d = dist(x, y);
  if (d > 15.6) continue;
  if (d > 14.6) set(x, y, C.outline);
  else if (d > 13.0) set(x, y, x + y > 32 ? C.goldDeep : C.gold);
  else if (d > 12.2) set(x, y, C.outline);
  else if (y >= 24) set(x, y, y === 24 ? C.grass : C.grassDark);
  else set(x, y, y < 12 ? C.skyTop : C.sky);
}
const inside = (x, y) => dist(x, y) <= 12.2;
// A few fireflies in the sky.
for (const [x, y] of [[7, 10], [24, 8], [9, 18], [26, 17], [20, 5]]) if (inside(x, y)) set(x, y, C.goldBright);

// Trunk with roots.
for (let y = 16; y <= 24; y++) for (let x = 14; x <= 17; x++) set(x, y, x === 17 ? C.trunkDark : C.trunk);
set(13, 24, C.trunk); set(18, 24, C.trunkDark); set(12, 24, C.trunkDark); set(19, 24, C.trunkDark);
set(15, 19, C.trunkDark); set(16, 21, C.trunkDark); // bark knots

// Canopy: overlapping circles, lit from the top left, outlined in dark leaf.
const blobs = [[15.5, 9.5, 5.2], [10, 12.5, 3.6], [21, 12.5, 3.6], [11.8, 7, 3.1], [19.2, 7, 3.1], [15.5, 13.2, 3.6], [15.5, 4.8, 2.6]];
const inCanopy = (x, y) => inside(x, y) && blobs.some(([bx, by, r]) => Math.hypot(x - bx, y - by) <= r);
const canopy = [];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inCanopy(x, y)) canopy.push([x, y]);
for (const [x, y] of canopy) {
  const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inCanopy(x + dx, y + dy));
  const lit = (x - 15.5) + (y - 10) < -4;
  const shade = (x - 15.5) + (y - 10) > 5 || !inCanopy(x, y + 2);
  set(x, y, edge ? C.outline : lit ? C.leafLight : shade ? C.leafDark : C.leaf);
}
// Leaf texture: a few light and dark flecks.
for (const [x, y] of [[13, 9], [17, 11], [11, 13], [20, 12], [15, 13], [18, 8]]) if (inCanopy(x, y) && get(x, y) !== C.leafDark) set(x, y, x + y < 24 ? C.leaf : C.leafLight);
for (const [x, y] of [[12, 15], [19, 15], [16, 15]]) if (inCanopy(x, y)) set(x, y, C.leafDark);

// The friendly ghost, peeking out from behind the trunk on the right.
const ghost = [
  '..WWW.',
  '.WWWWw',
  'WEWWEw',
  'WWWWWw',
  'WWOWWw',
  'WWWWWw',
  'W.WW.w',
];
ghost.forEach((row, j) => [...row].forEach((ch, i) => {
  const c = { W: C.ghost, w: C.ghostShade, E: C.eye, O: C.ghostShade }[ch];
  if (c) set(19 + i, 17 + j, c);
}));
// Outline the ghost so it reads on the grass and the canopy.
const isGhost = (x, y) => x >= 19 && x <= 24 && y >= 17 && y <= 23 && ghost[y - 17][x - 19] !== '.';
for (let y = 16; y <= 24; y++) for (let x = 18; x <= 25; x++) {
  if (isGhost(x, y) || !inside(x, y)) continue;
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isGhost(x + dx, y + dy))) set(x, y, C.outline);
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
writeFileSync('img/emblem.svg', svgFromGrid(px, N, N, 'Bogeywood Studios emblem: an oak tree with a friendly ghost'));
writeFileSync('img/wordmark.svg', svgFromGrid(wm, WW, WH, 'Bogeywood Studios'));
writeFileSync('img/favicon-32.png', png(px, N, N, 1, 32, null));
writeFileSync('img/apple-touch-icon.png', png(px, N, N, 5, 180, C.skyTop)); // 160 px emblem on a 180 px opaque tile
writeFileSync('img/emblem-512.png', png(px, N, N, 16, 512, null));
console.log('wrote img/emblem.svg, img/wordmark.svg, img/favicon-32.png, img/apple-touch-icon.png, img/emblem-512.png');
