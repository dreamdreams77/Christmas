// SLEIGHBYTE '96 - shared helpers: math, seeded random, pixel font, sprite builder.
'use strict';

const VW = 320, VH = 180, TILE = 16;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => (v > 0 ? 1 : v < 0 ? -1 : 0);

// Small, fast seeded random (mulberry32) so levels and art are the same every time.
function RNG(seed) {
  let s = seed >>> 0;
  const f = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.range = (a, b) => a + f() * (b - a);
  return f;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
}

// ---------------------------------------------------------------- pixel font (3x5)
const FONT_SRC = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010',
  8: '111101111101111', 9: '111101111001110',
  ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', '!': '010010010000010',
  '?': '110001010000010', ':': '000010000010000', '-': '000000111000000', '+': '000010111010000',
  '/': '001001010100100', "'": '010010000000000', '(': '010100100100010', ')': '010001001001010',
  '>': '100010001010100', '<': '001010100010001', '#': '101111101111101', '%': '101001010100101',
  '*': '000101010101000', '=': '000111000111000', '"': '101101000000000', '_': '000000000000111',
  '&': '010101010101011', '@': '000101111111010', '~': '000011110000000', '^': '010101000000000'
};
const FONT = {};
for (const k in FONT_SRC) {
  const bits = FONT_SRC[k], px = [];
  for (let i = 0; i < 15; i++) if (bits[i] === '1') px.push(i % 3, (i / 3) | 0);
  FONT[k] = px;
}

const Text = {
  width(str, s = 1) { return str.length ? (str.length * 4 - 1) * s : 0; },
  // Draws text with an optional 1px drop shadow. align: 'l' | 'c' | 'r'
  draw(ctx, str, x, y, color = '#fff', s = 1, align = 'l', shadow = 'rgba(0,0,0,.65)') {
    str = String(str).toUpperCase();
    const w = this.width(str, s);
    let ox = align === 'c' ? Math.round(x - w / 2) : align === 'r' ? Math.round(x - w) : Math.round(x);
    y = Math.round(y);
    if (shadow) this._raw(ctx, str, ox + s, y + s, shadow, s);
    this._raw(ctx, str, ox, y, color, s);
    return w;
  },
  _raw(ctx, str, x, y, color, s) {
    ctx.fillStyle = color;
    for (let i = 0; i < str.length; i++) {
      const px = FONT[str[i]] || FONT['?'];
      for (let j = 0; j < px.length; j += 2) ctx.fillRect(x + px[j] * s, y + px[j + 1] * s, s, s);
      x += 4 * s;
    }
  },
  // Big chrome-style logo text: vertical gradient fill, dark outline.
  chrome(ctx, str, x, y, s, stops, outline = '#12081f') {
    str = String(str).toUpperCase();
    const w = this.width(str, s);
    const ox = Math.round(x - w / 2);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2], [-1, -1], [1, -1], [-1, 1]])
      this._raw(ctx, str, ox + dx, y + dy, outline, s);
    const g = ctx.createLinearGradient(0, y, 0, y + 5 * s);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    this._raw(ctx, str, ox, y, g, s);
    // highlight line
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.rect(ox, y, w, s); ctx.clip();
    this._raw(ctx, str, ox, y, '#ffffff', s);
    ctx.restore();
  }
};

// ---------------------------------------------------------------- sprites from strings
// rows: array of strings, pal: { char: color }. '.' is transparent.
function buildSprite(rows, pal) {
  const h = rows.length, w = rows[0].length;
  const [c, x] = makeCanvas(w, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const ch = rows[j][i];
      if (ch === '.' || ch === undefined) continue;
      const col = pal[ch];
      if (!col) continue;
      x.fillStyle = col; x.fillRect(i, j, 1, 1);
    }
  return c;
}
function flipSprite(src) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
  return c;
}
// Make a solid-white silhouette (used for hit flashes).
function whiteSprite(src) {
  const [c, x] = makeCanvas(src.width, src.height);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// Each sprite entry gets {r: right-facing, l: left-facing, w: white flash}
function spriteSet(rows, pal) {
  const r = buildSprite(rows, pal);
  return { r, l: flipSprite(r), w: whiteSprite(r), wl: flipSprite(whiteSprite(r)) };
}

function fmtTime(frames) {
  const t = Math.floor(frames / 60);
  const m = Math.floor(t / 60), s = t % 60;
  const cs = Math.floor((frames % 60) / 6);
  return m + ':' + String(s).padStart(2, '0') + '.' + cs;
}
function pad(n, l) { return String(Math.floor(n)).padStart(l, '0'); }
