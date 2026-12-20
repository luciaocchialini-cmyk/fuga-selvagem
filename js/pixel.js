// Motor de pixel art: buffer de pixels com sombreamento em 3 tons, contorno seletivo,
// fonte bitmap 3x5 e ícones da interface.
import { mix, hi, lo, hx } from './util.js';

export const TG = { BODY: 1, HEAD: 2, LEG: 3, TAIL: 4, NECK: 5, EAR: 6, SNOUT: 7, X: 8, EYE: 9, WING: 10, SHELL: 11, FIN: 12, FACE: 13, MISC: 14 };

export class PB {
  constructor(w, h) {
    this.w = w; this.h = h;
    const n = w * h;
    this.m = new Int32Array(n).fill(-1);
    this.l = new Int8Array(n);
    this.t = new Uint8Array(n);
  }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, c, l = 0, t = 0) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x; this.m[i] = c; this.l[i] = l; this.t[i] = t;
  }
  get(x, y) { x = Math.floor(x); y = Math.floor(y); return this.in(x, y) ? this.m[y * this.w + x] : -1; }
  tagAt(x, y) { x = Math.floor(x); y = Math.floor(y); return this.in(x, y) && this.m[y * this.w + x] >= 0 ? this.t[y * this.w + x] : 0; }
  recol(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (!this.in(x, y)) return; const i = y * this.w + x; if (this.m[i] >= 0) this.m[i] = c; }
  rect(x, y, w, h, c, l = 0, t = 0) {
    for (let j = Math.floor(y); j < Math.floor(y) + Math.round(h); j++) for (let i = Math.floor(x); i < Math.floor(x) + Math.round(w); i++) this.set(i, j, c, l, t);
  }
  // elipse preenchida com luz vinda de cima-esquerda
  ell(cx, cy, rx, ry, c, t = 0, o = {}) {
    if (rx <= 0 || ry <= 0) return;
    const ang = o.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang);
    const R = Math.max(rx, ry) + 1;
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++) {
      for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        const u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
        const nu = u / rx, nv = v / ry;
        if (nu * nu + nv * nv > 1) continue;
        if (o.only && !o.only.includes(this.tagAt(x, y))) continue;
        if (o.under && this.get(x, y) >= 0) continue;
        if (o.clipY !== undefined && y > o.clipY) continue;
        if (o.recolor) { const ii = y * this.w + x; if (x >= 0 && y >= 0 && x < this.w && y < this.h && this.m[ii] >= 0) this.m[ii] = c; continue; }
        let l = o.lit || 0;
        if (!o.flat) {
          const nx = nu * ca - nv * sa, ny = nu * sa + nv * ca;
          const L = -0.8 * ny - 0.34 * nx;
          l = L > (o.hiT ?? 0.52) ? 1 : L < (o.loT ?? -0.42) ? -1 : 0;
        }
        this.set(x, y, c, l, o.keepTag ? this.tagAt(x, y) : t);
      }
    }
  }
  disc(cx, cy, r, c, l = 0, t = 0) { this.ell(cx, cy, r, r, c, t, { flat: true, lit: l }); }
  stamp(x, y, w, c, l, t) {
    if (w <= 1.4) { this.set(x, y, c, l, t); return; }
    const r = w / 2;
    for (let dy = -r; dy < r; dy++) for (let dx = -r; dx < r; dx++) {
      if ((dx + 0.5) ** 2 + (dy + 0.5) ** 2 <= r * r + 0.3) this.set(x + dx + 0.5, y + dy + 0.5, c, l, t);
    }
  }
  line(x0, y0, x1, y1, c, w0 = 1, w1 = w0, l = 0, t = 0) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d * 2));
    for (let i = 0; i <= n; i++) { const k = i / n; this.stamp(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, w0 + (w1 - w0) * k, c, l, t); }
  }
  path(pts, c, w0 = 1, w1 = w0, l = 0, t = 0, tipCol = -1, tipFrom = 0.75) {
    let tot = 0; const seg = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = acc / tot, b = (acc + seg[i - 1]) / tot;
      const n = Math.max(1, Math.ceil(seg[i - 1] * 2));
      for (let j = 0; j <= n; j++) {
        const k = j / n, f = a + (b - a) * k;
        const col = tipCol >= 0 && f >= tipFrom ? tipCol : c;
        this.stamp(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, w0 + (w1 - w0) * f, col, l, t);
      }
      acc += seg[i - 1];
    }
  }
  poly(pts, c, l = 0, t = 0, o = {}) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      const px = x + 0.5, py = y + 0.5; let ins = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins;
      }
      if (!ins) continue;
      if (o.only && !o.only.includes(this.tagAt(x, y))) continue;
      if (o.under && this.get(x, y) >= 0) continue;
      this.set(x, y, c, l, o.keepTag ? this.tagAt(x, y) : t);
    }
  }
  each(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (this.m[i] >= 0) fn(x, y, i); } }
  outline(dark = 0x140c1c, amt = 0.72) {
    const { w, h, m, l } = this; const add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (m[i] >= 0) continue;
      let nb = -1;
      if (x > 0 && m[i - 1] >= 0 && l[i - 1] !== 2) nb = m[i - 1];
      else if (x < w - 1 && m[i + 1] >= 0 && l[i + 1] !== 2) nb = m[i + 1];
      else if (y > 0 && m[i - w] >= 0 && l[i - w] !== 2) nb = m[i - w];
      else if (y < h - 1 && m[i + w] >= 0 && l[i + w] !== 2) nb = m[i + w];
      if (nb >= 0) add.push(i, mix(nb, dark, amt));
    }
    for (let k = 0; k < add.length; k += 2) { m[add[k]] = add[k + 1]; l[add[k]] = 2; this.t[add[k]] = 0; }
    return this;
  }
  bbox() {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    this.each((x, y) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; });
    return x1 < 0 ? null : { x0, y0, x1, y1 };
  }
  toCanvas(bb, alpha = 255) {
    bb = bb || { x0: 0, y0: 0, x1: this.w - 1, y1: this.h - 1 };
    const w = bb.x1 - bb.x0 + 1, h = bb.y1 - bb.y0 + 1;
    const cv = document.createElement('canvas'); cv.width = Math.max(1, w); cv.height = Math.max(1, h);
    const ctx = cv.getContext('2d'); const img = ctx.createImageData(cv.width, cv.height); const d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sx = x + bb.x0, sy = y + bb.y0; if (sx < 0 || sy < 0 || sx >= this.w || sy >= this.h) continue;
      const i = sy * this.w + sx; let c = this.m[i]; if (c < 0) continue;
      const L = this.l[i]; if (L === 1) c = hi(c); else if (L === -1) c = lo(c);
      const o = (y * w + x) * 4; d[o] = (c >> 16) & 255; d[o + 1] = (c >> 8) & 255; d[o + 2] = c & 255; d[o + 3] = alpha;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
}

// cria um canvas a partir de linhas de texto + paleta
export function fromRows(rows, pal, scale = 1) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const cv = document.createElement('canvas'); cv.width = w * scale; cv.height = h * scale;
  const ctx = cv.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { const c = pal[ch]; if (c) { ctx.fillStyle = c; ctx.fillRect(x * scale, y * scale, scale, scale); } }));
  return cv;
}

// ---------- fonte bitmap 3x5 ----------
const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111101101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101101111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '!': '010010010000010', '?': '110001010000010', '.': '000000000000010', ',': '000000000010100',
  ':': '000010000010000', '-': '000000111000000', '+': '000010111010000', '/': '001001010100100', "'": '010010000000000',
  '(': '010100100100010', ')': '010001001001010', '%': '101001010100101', '*': '000101010101000', '=': '000111000111000',
  '>': '100010001010100', '<': '001010100010001', ' ': '000000000000000', '♥': '000101111111010',
};
const ACC = { 'Á': ['A', 'a'], 'À': ['A', 'g'], 'Â': ['A', 'c'], 'Ã': ['A', 't'], 'É': ['E', 'a'], 'Ê': ['E', 'c'], 'Í': ['I', 'a'], 'Ó': ['O', 'a'], 'Ô': ['O', 'c'], 'Õ': ['O', 't'], 'Ú': ['U', 'a'], 'Ç': ['C', 'd'], 'Ü': ['U', 'u'] };
const MARK = { a: [[2, -2], [1, -1]], g: [[0, -2], [1, -1]], c: [[0, -1], [1, -2], [2, -1]], t: [[0, -1], [1, -2], [2, -2]], d: [[1, 5]], u: [[0, -2], [2, -2]] };
const textCache = new Map();
export function textCanvas(str, color = '#fff', shadow = '#000') {
  const key = str + '|' + color + '|' + shadow;
  if (textCache.has(key)) return textCache.get(key);
  const s = String(str).toUpperCase();
  const w = s.length * 4 + 1, h = 9;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const draw = (col, ox, oy) => {
    ctx.fillStyle = col;
    [...s].forEach((ch, i) => {
      let g = G[ch], mk = null;
      if (!g && ACC[ch]) { g = G[ACC[ch][0]]; mk = MARK[ACC[ch][1]]; }
      if (!g) g = G['?'];
      const bx = i * 4 + ox, by = 2 + oy;
      for (let k = 0; k < 15; k++) if (g[k] === '1') ctx.fillRect(bx + (k % 3), by + Math.floor(k / 3), 1, 1);
      if (mk) for (const [mx, my] of mk) ctx.fillRect(bx + mx, by + my, 1, 1);
    });
  };
  if (shadow) draw(shadow, 1, 1);
  draw(color, 0, 0);
  if (textCache.size > 400) textCache.clear();
  textCache.set(key, cv);
  return cv;
}
export function drawText(ctx, str, x, y, color = '#fff', align = 'center', shadow = '#000') {
  const cv = textCanvas(str, color, shadow);
  const ox = align === 'center' ? Math.round(cv.width / 2) : align === 'right' ? cv.width : 0;
  ctx.drawImage(cv, Math.round(x - ox), Math.round(y - 2));
}

// ---------- ícones da interface ----------
const IP = { k: '#1a0f0a', r: '#e8343c', R: '#ff8a8a', W: '#ffffff', y: '#ffcc22', Y: '#fff3a0', o: '#c97a10', b: '#3aa8f0', B: '#bfe8ff', d: '#1e6fb8', g: '#9a9a9a', G: '#d8d8d8', p: '#ff6ac1', P: '#ffc0e6', w: '#f4e6c8', m: '#b8552a', n: '#7a3a18', e: '#7ee07e', c: '#2b2b2b' };
const ICONS = {
  heart: ['.kk...kk.', 'krrk.krrk', 'kWrrrrrrk', 'kRrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....'],
  heart0: ['.kk...kk.', 'kcck.kcck', 'kccccccck', 'kccccccck', '.kccccck.', '..kccck..', '...kck...', '....k....'],
  coin: ['..kkkk..', '.kYYyyk.', 'kYyyyyok', 'kYyoyyok', 'kYyoyyok', 'kyyyyook', '.kyoook.', '..kkkk..'],
  star: ['....k....', '...kYk...', '...kyk...', 'kkkkyykkk', 'kYyyyyyok', '.kyyyyok.', '..kyyyk..', '.kyyoyyk.', '.kyk.kok.', '.kk...kk.'],
  star0: ['....k....', '...kgk...', '...kgk...', 'kkkkggkkk', 'kGggggggk', '.kggggck.', '..kgggk..', '.kggcggk.', '.kgk.kck.', '.kk...kk.'],
  fome: ['....kkk..', '...kmmmk.', '..kmRmmmk', '..kmmmmnk', '..kmmmnk.', '.kwkkkk..', 'kwwk.....', 'kwk......', '.k.......'],
  sede: ['...k...', '..kbk..', '..kbk..', '.kbBbk.', 'kbBbbbk', 'kbBbbbk', 'kbbbbdk', '.kbddk.', '..kkk..'],
  energia: ['...kkk.', '..kYyk.', '..kyk..', '.kyykk.', '.kyyyyk', '.kkyyk.', '..kyk..', '..kk...', '..k....'],
  alegria: ['..kkkkk..', '.kPPpppk.', 'kPkpppkpk', 'kPkpppkpk', 'kpppppppk', 'kpkpppkpk', 'kppkkkppk', '.kpppppk.', '..kkkkk..'],
  ar: ['..kkkk..', '.kBBbbk.', 'kBWbbbbk', 'kBbbbbbk', 'kbbbbbbk', 'kbbbbbdk', '.kbbddk.', '..kkkk..'],
  msg: ['kkkkkkkkkkk', 'kWkGGGGGkWk', 'kGWkGGGkWGk', 'kGGWkGkWGGk', 'kGGGWkWGGGk', 'kGGGGWGGGGk', 'kGGGGGGGGGk', 'kkkkkkkkkkk'],
  pause: ['kkk..kkk', 'kWk..kWk', 'kWk..kWk', 'kWk..kWk', 'kWk..kWk', 'kWk..kWk', 'kWk..kWk', 'kkk..kkk'],
  spk: ['....k....', '...kWk.k.', 'kkkWWk..k', 'kWWWWk.k.', 'kWWWWk.k.', 'kkkWWk..k', '...kWk.k.', '....k....'],
  arrow: ['...kk......', '...kyk.....', '...kyyk....', 'kkkkyyyk...', 'kYYYyyyyk..', 'kyyyyyyyyk.', 'kyyyyyyyok.', 'kkkkyyook..', '...kyook...', '...kook....', '...kk......'],
  paw: ['.kk..kk.', 'kwwkkwwk', '.kk..kk.', 'k.kkkk.k', '.kwwwwk.', 'kwwwwwwk', 'kwwwwwwk', '.kkkkkk.'],
  left: ['....kk', '...kWk', '..kWWk', '.kWWWk', 'kWWWWk', '.kWWWk', '..kWWk', '...kWk', '....kk'],
  right: ['kk....', 'kWk...', 'kWWk..', 'kWWWk.', 'kWWWWk', 'kWWWk.', 'kWWk..', 'kWk...', 'kk....'],
  down: ['kkkkkkkkk', 'kWWWWWWWk', '.kWWWWWk.', '..kWWWk..', '...kWk...', '....k....'],
};
const iconCache = {};
export function icon(name, scale = 1) {
  const k = name + scale;
  if (!iconCache[k]) iconCache[k] = fromRows(ICONS[name], IP, scale);
  return iconCache[k];
}
export function iconURL(name, scale = 4) { return icon(name, scale).toDataURL(); }
export { hx };
