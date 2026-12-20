// Cenários: céu, camadas de fundo (parallax), árvores e objetos de cada habitat,
// tocas de saída, acampamento dos soldados e construções do santuário.
import { PB, textCanvas } from './pixel.js';
import { rng, hash2, mix, hi, lo, css, clamp, TAU } from './util.js';

const INK = 0x140c1c;
const C = new Map();
const memo = (k, f) => { let v = C.get(k); if (v === undefined) { v = f(); C.set(k, v); } return v; };

// sprite com âncora no pé (centro da base)
function mk(w, h, draw, opt = {}) {
  const pb = new PB(w, h);
  const gx = opt.gx ?? Math.round(w / 2), gy = h - (opt.base ?? 2);
  draw(pb, gx, gy);
  if (opt.outline !== false) pb.outline(opt.ink ?? INK, opt.amt ?? 0.72);
  const bb = pb.bbox() || { x0: 0, y0: 0, x1: 0, y1: 0 };
  const cv = pb.toCanvas(bb);
  return { cv, ax: gx - bb.x0, ay: gy - bb.y0, w: cv.width, h: cv.height };
}
export function put(ctx, s, x, y, flip = false) {
  if (!s) return;
  if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(s.cv, -s.ax, Math.round(y) - s.ay); ctx.restore(); }
  else ctx.drawImage(s.cv, Math.round(x) - s.ax, Math.round(y) - s.ay);
}

// ---------- paletas ----------
export const PAL = {
  savana: { top: 0xe2cc6a, grass: 0xc4ac46, grass2: 0x9c8a34, dirt: 0xb06a3c, dirt2: 0x8a4c2c, deep: 0x5a2e1e, rock: 0xb88e6c, leaf: 0x7a9a36, bark: 0x5e3e2a, water: 0x3f8fd0, flower: 0xffe060 },
  amazonia: { top: 0x86d05a, grass: 0x4aa23a, grass2: 0x2e7a2e, dirt: 0x6e4a2e, dirt2: 0x4e321e, deep: 0x2a1c12, rock: 0x6e7e70, leaf: 0x2e8a3a, bark: 0x5a3e2a, water: 0x4e8a78, flower: 0xff5a7a },
  artico: { top: 0xffffff, grass: 0xeef4fc, grass2: 0xd2e2f2, dirt: 0xb4d0ec, dirt2: 0x8cb2da, deep: 0x5a82b2, rock: 0x8a96a8, leaf: 0x3a6a5a, bark: 0x5a4a3e, water: 0x2a68b0, flower: 0xd8f0ff },
  pantanal: { top: 0xb4da66, grass: 0x84b23c, grass2: 0x5e8c2e, dirt: 0x8a6a40, dirt2: 0x6a4a2a, deep: 0x3a2818, rock: 0x9a8a6a, leaf: 0x4a8a3a, bark: 0x5e4630, water: 0x4e8aa4, flower: 0xffd23a },
  bambu: { top: 0xa6dc78, grass: 0x6ab44c, grass2: 0x4a8a3a, dirt: 0x7a5e44, dirt2: 0x5a4230, deep: 0x302216, rock: 0x8e8e86, leaf: 0x5aa04a, bark: 0x6a8a3a, water: 0x5a9ab4, flower: 0xffa8d0 },
  oceano: { top: 0xfff0c0, grass: 0xe6d29a, grass2: 0xcab47a, dirt: 0xc4a46a, dirt2: 0xa4844a, deep: 0x6a5434, rock: 0x6a6a82, leaf: 0x3aa06a, bark: 0x6a5a4a, water: 0x2a7ac8, flower: 0xff8a6a },
};

const SKY = {
  aurora: [0x2c2c6c, 0xb05e8a, 0xffae6c],
  dia: [0x3a86e0, 0x7ec2f8, 0xd6f0ff],
  tarde: [0x3e48a6, 0xd8785a, 0xffd07a],
  noite: [0x03051a, 0x0e1840, 0x24366a],
  madrugada: [0x0c0a2a, 0x3c2c66, 0xb8647c],
};
const SEA = {
  aurora: [0x8ad8f0, 0x2a7ec0, 0x0a2a5e], dia: [0x6adcf8, 0x1e86cc, 0x0a3068], tarde: [0x8ad0d8, 0x2a72b0, 0x0c2a5a],
  noite: [0x1a4a7a, 0x0c2a52, 0x040c24], madrugada: [0x3a5a8a, 0x1a3466, 0x060e2a],
};
export function skyCols(hab, hora) {
  if (hab === 'oceano') return SEA[hora] || SEA.dia;
  const s = SKY[hora] || SKY.dia;
  if (hab === 'artico' && hora === 'dia') return [0x4a92e4, 0xa4d6fa, 0xf0f8ff];
  if (hab === 'bambu' && hora === 'dia') return [0x5a98d8, 0xa8d4ec, 0xe8f4ea];
  return s;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function skyCanvas(W, H, hab, hora, rain = false) {
  return memo(`sky|${W}|${H}|${hab}|${hora}|${rain}`, () => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'); const img = ctx.createImageData(W, H); const d = img.data;
    let [a, b, c] = skyCols(hab, hora);
    if (rain) { a = mix(a, 0x2a2e3a, 0.6); b = mix(b, 0x3a3e4a, 0.6); c = mix(c, 0x5a5e6a, 0.55); }
    const steps = 14;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const v = y / (H - 1);
        let q = Math.floor(v * steps + BAYER[(y & 3) * 4 + (x & 3)] / 16) / steps;
        q = clamp(q, 0, 1);
        const col = q < 0.55 ? mix(a, b, q / 0.55) : mix(b, c, (q - 0.55) / 0.45);
        const o = (y * W + x) * 4; d[o] = (col >> 16) & 255; d[o + 1] = (col >> 8) & 255; d[o + 2] = col & 255; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  });
}

// nuvens
export function cloud(seed, tint = 0xffffff) {
  return memo('cloud' + seed + '|' + tint, () => mk(64, 26, (pb, gx, gy) => {
    const r = rng(seed * 31 + 5);
    const n = 4 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) pb.ell(gx - 20 + (i / (n - 1)) * 40 + r() * 4, gy - 6 - r() * 6 - (i > 0 && i < n - 1 ? 4 : 0), 7 + r() * 6, 5 + r() * 3, tint, 1, { hiT: 0.2, loT: -0.55 });
    pb.ell(gx, gy - 4, 26, 4, tint, 1, { flat: true, lit: -1, under: true });
  }, { outline: false }));
}

// céu completo com sol, lua, estrelas, nuvens, aurora boreal ou raios de luz no mar
export function drawSky(ctx, W, H, hab, hora, t, camX, rain = false) {
  ctx.drawImage(skyCanvas(W, H, hab, hora, rain), 0, 0);
  const night = hora === 'noite' || hora === 'madrugada';
  if (hab === 'oceano') {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const x = ((i * 97 - camX * 0.1 + Math.sin(t * 0.3 + i) * 12) % (W + 120) + W + 120) % (W + 120) - 60;
      ctx.globalAlpha = 0.07 + 0.04 * Math.sin(t * 0.7 + i * 2);
      ctx.fillStyle = night ? '#8ab4ff' : '#e8fbff';
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 16, 0); ctx.lineTo(x + 60, H); ctx.lineTo(x + 30, H); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (night) {
    const fade = hora === 'madrugada' ? 0.6 : 1;
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(hash2(i, 1, 9) * W), y = Math.floor(hash2(i, 2, 9) * H * 0.62);
      const tw = 0.5 + 0.5 * Math.sin(t * (1 + hash2(i, 3, 9) * 3) + i);
      ctx.globalAlpha = fade * (0.35 + 0.65 * tw) * (1 - y / (H * 0.7));
      ctx.fillStyle = i % 9 === 0 ? '#ffe8a8' : '#ffffff';
      ctx.fillRect(x, y, 1, 1);
      if (i % 13 === 0 && tw > 0.8) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    }
    ctx.globalAlpha = 1;
    if (hab === 'artico' && hora === 'noite') aurora(ctx, W, H, t, camX);
    // lua
    const mx = Math.round(W * 0.18), my = Math.round(H * (hora === 'madrugada' ? 0.42 : 0.16));
    ctx.fillStyle = '#fff6d8'; disc(ctx, mx, my, 9);
    ctx.fillStyle = css(skyCols(hab, hora)[0]); disc(ctx, mx + 5, my - 3, 8);
  } else if (!rain) {
    const sun = hora === 'dia' ? [W * 0.8, H * 0.16, 9, '#fff6c0', '#ffe27a'] : hora === 'tarde' ? [W * 0.74, H * 0.5, 14, '#ffe0a0', '#ff9a4a'] : [W * 0.22, H * 0.58, 12, '#fff0d0', '#ffc080'];
    ctx.globalAlpha = 0.25; ctx.fillStyle = sun[3]; disc(ctx, Math.round(sun[0]), Math.round(sun[1]), sun[2] + 5);
    ctx.globalAlpha = 1; ctx.fillStyle = sun[4]; disc(ctx, Math.round(sun[0]), Math.round(sun[1]), sun[2]);
    ctx.fillStyle = sun[3]; disc(ctx, Math.round(sun[0] - 2), Math.round(sun[1] - 2), sun[2] - 3);
  }
  // nuvens
  const tint = rain ? 0x8a8e9a : night ? 0x4a4a7a : hora === 'tarde' ? 0xffd8c0 : hora === 'aurora' ? 0xffd0d8 : 0xffffff;
  const n = rain ? 9 : 5;
  for (let i = 0; i < n; i++) {
    const cw = W + 140;
    const x = ((i * 173 + t * (3 + (i % 3)) - camX * 0.06) % cw + cw) % cw - 70;
    const y = 12 + ((i * 37) % 50) + (rain ? -6 : 0);
    const cl = cloud(i % 4, tint);
    ctx.globalAlpha = night ? 0.6 : 0.95;
    ctx.drawImage(cl.cv, Math.round(x), y);
  }
  ctx.globalAlpha = 1;
}
function disc(ctx, cx, cy, r) {
  for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6)); ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1); }
}
function aurora(ctx, W, H, t, camX) {
  ctx.save();
  for (let x = 0; x < W; x += 2) {
    const wx = x + camX * 0.03;
    const y0 = 18 + Math.sin(wx * 0.02 + t * 0.4) * 10 + Math.sin(wx * 0.05 - t * 0.3) * 5;
    const h = 28 + Math.sin(wx * 0.03 + t * 0.6) * 12;
    const a = 0.12 + 0.1 * Math.sin(wx * 0.04 + t);
    ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = '#5affb0'; ctx.fillRect(x, Math.round(y0), 2, Math.round(h));
    ctx.globalAlpha = Math.max(0, a * 0.7); ctx.fillStyle = '#c06aff'; ctx.fillRect(x, Math.round(y0 - 6), 2, 6);
  }
  ctx.restore();
}

// ---------- utilidades de desenho ----------
function leafTex(pb, col, r, t = 1, dens = 0.12) {
  const pts = [];
  pb.each((x, y, i) => { if (pb.t[i] === t && pb.l[i] !== 2) pts.push(x, y); });
  const n = Math.floor((pts.length / 2) * dens);
  for (let k = 0; k < n; k++) {
    const j = Math.floor(r() * (pts.length / 2)) * 2; const x = pts[j], y = pts[j + 1];
    const i = y * pb.w + x;
    const L = pb.l[i];
    pb.set(x, y, col, L === 1 ? 0 : L === -1 ? 0 : (r() < 0.5 ? 1 : -1), t);
    if (r() < 0.5 && pb.tagAt(x + 1, y) === t) pb.set(x + 1, y, col, pb.l[i], t);
  }
}
function canopy(pb, cx, cy, rx, ry, col, r, n = 8, t = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.5, d = 0.35 + r() * 0.45;
    const k = 0.38 + r() * 0.22;
    pb.ell(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 0.75, rx * k, ry * k, col, t);
  }
  pb.ell(cx, cy, rx * 0.62, ry * 0.62, col, t);
}

// ---------- árvores e plantas ----------
export function acacia(seed) {
  return memo('acacia' + seed, () => mk(96, 72, (pb, gx, gy) => {
    const r = rng(seed * 7 + 1);
    const bark = 0x5e3e2a, leaf = 0x6e9234;
    const H = 46 + r() * 14, top = gy - H;
    pb.path([[gx, gy], [gx + 2, gy - H * 0.45], [gx - 1, gy - H * 0.66]], bark, 4.4, 2.8, 0, 3);
    const bx = gx - 1, by = gy - H * 0.62;
    pb.path([[bx, by], [gx - 14, top + 7], [gx - 24, top + 4]], bark, 2.4, 1.2, 0, 3);
    pb.path([[bx, by], [gx + 11, top + 8], [gx + 22, top + 5]], bark, 2.4, 1.2, 0, 3);
    pb.path([[bx, by - 3], [gx + 3, top + 4]], bark, 2, 1, 0, 3);
    const cw = 30 + r() * 8;
    for (let i = 0; i < 11; i++) pb.ell(gx + (r() * 2 - 1) * cw * 0.8, top + (r() * 2 - 1) * 2.5, 8 + r() * 7, 3.2 + r() * 1.6, leaf, 1);
    pb.ell(gx, top + 1, cw * 0.86, 3.6, leaf, 1, { under: true });
    leafTex(pb, leaf, r);
  }));
}
export function baobab(seed) {
  return memo('baobab' + seed, () => mk(70, 80, (pb, gx, gy) => {
    const r = rng(seed * 13 + 2);
    const bark = 0x9a7a62, leaf = 0x7a9a3a;
    pb.ell(gx, gy - 24, 12, 26, bark, 3, { clipY: gy });
    pb.rect(gx - 10, gy - 6, 20, 6, bark, 0, 3);
    const top = gy - 48;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.45; pb.path([[gx + (i - 2) * 3, top + 4], [gx + Math.cos(a) * 16, top + Math.sin(a) * 10 - 4]], bark, 2.4, 1.2, 0, 3); }
    for (let i = 0; i < 6; i++) pb.ell(gx + (r() * 2 - 1) * 18, top - 10 - r() * 6, 6 + r() * 4, 3.5 + r() * 2, leaf, 1);
    for (let i = 0; i < 5; i++) pb.line(gx - 6 + i * 3, gy - 40, gx - 7 + i * 3.4, gy - 4, mix(bark, INK, 0.15), 1, 1, 0, 3);
    leafTex(pb, leaf, r);
  }));
}
export function tuft(hab, seed) {
  return memo('tuft' + hab + seed, () => mk(12, 12, (pb, gx, gy) => {
    const r = rng(seed * 5 + 3), P = PAL[hab];
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) { const x = gx - 3 + r() * 6, h = 3 + r() * 5; pb.line(x, gy, x + (r() * 4 - 2), gy - h, i % 2 ? P.grass : P.grass2, 1, 1, 0, 1); }
    if (r() < 0.35) pb.set(gx + (r() * 4 - 2), gy - 6, P.flower, 3, 2);
  }, { outline: false }));
}
export function bush(hab, seed, w = 22) {
  return memo('bush' + hab + seed + w, () => mk(w + 12, Math.round(w * 0.75) + 8, (pb, gx, gy) => {
    const r = rng(seed * 17 + 9), P = PAL[hab];
    const leaf = hab === 'artico' ? 0x5a7a6a : mix(P.leaf, 0x2a5a2a, 0.15);
    canopy(pb, gx, gy - w * 0.32, w * 0.55, w * 0.38, leaf, r, 6);
    pb.rect(gx - w * 0.45, gy - 2, w * 0.9, 2, leaf, -1, 1);
    leafTex(pb, leaf, r);
    if (hab === 'artico') pb.ell(gx - 2, gy - w * 0.55, w * 0.42, 3, 0xffffff, 2, { flat: true, lit: 0 });
    if (r() < 0.5 && hab !== 'artico') for (let k = 0; k < 4; k++) pb.set(gx + (r() * 2 - 1) * w * 0.4, gy - w * 0.15 - r() * w * 0.35, P.flower, 3, 2);
  }));
}
export function rock(hab, seed, s = 1) {
  return memo('rock' + hab + seed + s, () => mk(Math.round(40 * s) + 6, Math.round(28 * s) + 6, (pb, gx, gy) => {
    const r = rng(seed * 19 + 4), P = PAL[hab];
    const col = P.rock;
    const w = (10 + r() * 6) * s, h = (7 + r() * 5) * s;
    pb.ell(gx, gy - h * 0.8, w, h, col, 1, { clipY: gy });
    pb.ell(gx + w * 0.5, gy - h * 0.5, w * 0.6, h * 0.65, col, 1, { clipY: gy });
    pb.line(gx - w * 0.2, gy - h * 1.3, gx, gy - h * 0.7, mix(col, INK, 0.35), 1, 1, 3, 1);
    if (hab === 'artico') pb.ell(gx - w * 0.15, gy - h * 1.55, w * 0.75, h * 0.35, 0xffffff, 2, { flat: true });
    if (hab === 'amazonia' || hab === 'bambu') for (let k = 0; k < 6; k++) pb.set(gx - w * 0.6 + r() * w * 1.2, gy - h * 1.2 - r() * h * 0.5, 0x4a8a3a, 0, 1);
  }));
}
export function termite(seed) {
  return memo('termite' + seed, () => mk(26, 36, (pb, gx, gy) => {
    const r = rng(seed + 77); const col = 0xb0703e;
    pb.ell(gx, gy - 10, 9, 11, col, 1, { clipY: gy });
    pb.ell(gx - 1, gy - 20, 5, 10, col, 1); pb.ell(gx + 4, gy - 14, 4, 7, col, 1);
    for (let k = 0; k < 8; k++) pb.set(gx - 6 + r() * 12, gy - 4 - r() * 24, mix(col, INK, 0.3), 3, 1);
  }));
}
export function palm(seed, h = 70, kind = 'buriti') {
  return memo('palm' + seed + h + kind, () => mk(64, h + 24, (pb, gx, gy) => {
    const r = rng(seed * 23 + 11);
    const bark = kind === 'buriti' ? 0x7a6a56 : 0x8a7458, leaf = kind === 'buriti' ? 0x4a9a3a : 0x5a9a42;
    const lean = (r() * 2 - 1) * 6;
    const pts = [[gx, gy], [gx + lean * 0.4, gy - h * 0.5], [gx + lean, gy - h]];
    pb.path(pts, bark, 3.4, 2.4, 0, 3);
    for (let y = 4; y < h - 2; y += 4) pb.line(gx + lean * (y / h) - 1.5, gy - y, gx + lean * (y / h) + 1.5, gy - y, mix(bark, INK, 0.25), 1, 1, 0, 3);
    const tx = gx + lean, ty = gy - h;
    const nL = kind === 'buriti' ? 11 : 8;
    for (let i = 0; i < nL; i++) {
      const a = Math.PI + (i / (nL - 1)) * Math.PI + (r() - 0.5) * 0.2;
      const L = 13 + r() * 6;
      const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.55 + (Math.abs(Math.cos(a)) > 0.6 ? 6 : 0);
      pb.path([[tx, ty], [tx + Math.cos(a) * L * 0.55, ty + Math.sin(a) * L * 0.5 - 2], [ex, ey]], leaf, 2.4, 1, 1, 1);
    }
    for (let i = 0; i < 4; i++) { const a = r() * Math.PI; pb.path([[tx, ty], [tx + Math.cos(a) * 12, ty + 10 + r() * 4]], mix(leaf, 0x6a5a2a, 0.5), 1.6, 0.8, -1, 1); }
    if (kind === 'buriti') for (let k = 0; k < 7; k++) pb.disc(tx - 3 + r() * 6, ty + 3 + r() * 4, 1.3, 0xa8502a, 0, 2);
  }));
}
export function bigTree(seed, hab, h = 120) {
  return memo('bigtree' + seed + hab + h, () => mk(110, h + 30, (pb, gx, gy) => {
    const r = rng(seed * 29 + 13), P = PAL[hab];
    const bark = hab === 'amazonia' ? 0x7a6a58 : P.bark, leaf = P.leaf;
    pb.path([[gx, gy], [gx + 1, gy - h * 0.5], [gx - 1, gy - h * 0.85]], bark, 7, 4.5, 0, 3);
    for (const s of [-1, 1]) { pb.poly([[gx + s * 3, gy - 22], [gx + s * 13, gy], [gx + s * 3, gy]], bark, 0, 3); pb.line(gx + s * 4, gy - 18, gx + s * 11, gy - 1, mix(bark, INK, 0.25), 1, 1, 0, 3); }
    for (let y = 8; y < h * 0.8; y += 7) pb.set(gx - 2 + r() * 4, gy - y, mix(bark, INK, 0.3), 3, 3);
    pb.path([[gx, gy - h * 0.7], [gx - 20, gy - h * 0.86]], bark, 3, 1.6, 0, 3);
    pb.path([[gx, gy - h * 0.66], [gx + 22, gy - h * 0.82]], bark, 3, 1.6, 0, 3);
    canopy(pb, gx - 18, gy - h * 0.9, 22, 13, leaf, r, 7);
    canopy(pb, gx + 18, gy - h * 0.88, 22, 13, leaf, r, 7);
    canopy(pb, gx, gy - h - 2, 26, 15, leaf, r, 8);
    leafTex(pb, leaf, r);
    if (hab === 'amazonia') for (let k = 0; k < 5; k++) { const x = gx - 30 + r() * 60, y0 = gy - h * 0.85; pb.line(x, y0, x + (r() - 0.5) * 4, y0 + 20 + r() * 30, 0x3a7a2a, 1, 1, 0, 2); }
  }));
}
export function fern(seed) {
  return memo('fern' + seed, () => mk(40, 28, (pb, gx, gy) => {
    const r = rng(seed * 3 + 41), leaf = 0x3a9a3e;
    for (let i = 0; i < 7; i++) {
      const s = i % 2 ? 1 : -1, a = 0.3 + r() * 1.1, L = 12 + r() * 6;
      const ex = gx + s * Math.cos(a) * L, ey = gy - Math.sin(a) * L * 0.9 - 4;
      pb.path([[gx, gy], [gx + s * Math.cos(a) * L * 0.5, ey - 4], [ex, ey + 3]], i % 3 ? leaf : mix(leaf, 0x1e5a2a, 0.4), 2.6, 1, 0, 1);
    }
    leafTex(pb, leaf, r, 1, 0.25);
  }));
}
export function ipe(seed, color = 0xff8ad0) {
  return memo('ipe' + seed + color, () => mk(80, 84, (pb, gx, gy) => {
    const r = rng(seed * 37 + 3), bark = 0x5a4230;
    const H = 52 + r() * 12;
    pb.path([[gx, gy], [gx - 1, gy - H * 0.5], [gx + 2, gy - H * 0.75]], bark, 4, 2.4, 0, 3);
    pb.path([[gx, gy - H * 0.55], [gx - 16, gy - H * 0.82]], bark, 2.2, 1, 0, 3);
    pb.path([[gx + 1, gy - H * 0.6], [gx + 15, gy - H * 0.86]], bark, 2.2, 1, 0, 3);
    canopy(pb, gx - 12, gy - H * 0.92, 16, 11, color, r, 6);
    canopy(pb, gx + 12, gy - H * 0.95, 16, 11, color, r, 6);
    canopy(pb, gx, gy - H - 4, 18, 12, color, r, 7);
    leafTex(pb, color, r, 1, 0.3);
    for (let k = 0; k < 30; k++) { const x = gx - 26 + r() * 52, y = gy - H - 14 + r() * 26; if (pb.tagAt(x, y) === 1) pb.set(x, y, 0x5a8a3a, 0, 1); }
  }));
}
export function bamboo(seed, h = 90) {
  return memo('bamboo' + seed + h, () => mk(44, h + 16, (pb, gx, gy) => {
    const r = rng(seed * 41 + 7);
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const x = gx - 12 + (i / (n - 1)) * 24 + (r() - 0.5) * 3, H = h * (0.65 + r() * 0.35), lean = (r() - 0.5) * 6;
      const col = i % 2 ? 0x8ac046 : 0x76ae3a;
      pb.line(x, gy, x + lean, gy - H, col, 2.6, 2.2, 0, 3);
      for (let y = 9 + r() * 4; y < H; y += 10 + r() * 3) { const k = y / H; pb.line(x + lean * k - 1.5, gy - y, x + lean * k + 1.5, gy - y, 0x4e7e26, 1, 1, 0, 3); }
      for (let k = 0; k < 3; k++) {
        const y = gy - H * (0.55 + k * 0.17), xx = x + lean * (0.55 + k * 0.17), s = (k + i) % 2 ? 1 : -1;
        pb.ell(xx + s * 5, y + 1, 5, 1.4, 0x5aa83e, 1, { ang: s * 0.4 });
        pb.ell(xx + s * 8, y + 3, 4, 1.2, 0x4a9a36, 1, { ang: s * 0.6 });
      }
    }
  }));
}
export function blossom(seed) { return ipe(seed + 500, 0xffb4d6); }
export function iceBlock(seed, w = 24, h = 18) {
  return memo('ice' + seed + w + h, () => mk(w + 10, h + 10, (pb, gx, gy) => {
    const r = rng(seed * 43 + 5);
    const pts = [[gx - w / 2, gy], [gx - w / 2 + r() * 3, gy - h * (0.7 + r() * 0.3)], [gx - w * 0.1, gy - h], [gx + w * 0.3, gy - h * (0.85 + r() * 0.15)], [gx + w / 2, gy - h * 0.5], [gx + w / 2, gy]];
    pb.poly(pts, 0xb4daf4, 0, 1);
    pb.poly([[gx - w / 2, gy], [gx - w / 2 + r() * 3, gy - h * 0.7], [gx - w * 0.1, gy - h], [gx - w * 0.05, gy]], 0xdcf0ff, 0, 1);
    pb.line(gx - w * 0.3, gy - h * 0.8, gx - w * 0.15, gy - h * 0.45, 0xffffff, 1, 1, 3, 1);
    pb.line(gx + w * 0.2, gy - h * 0.5, gx + w * 0.35, gy - h * 0.2, 0x8ab8e0, 1, 1, 3, 1);
  }, { ink: 0x1a2a4a, amt: 0.6 }));
}
export function snowMound(seed, w = 40) {
  return memo('snow' + seed + w, () => mk(w + 8, 30, (pb, gx, gy) => {
    const r = rng(seed * 47 + 1);
    for (let i = 0; i < 4; i++) pb.ell(gx - w * 0.35 + i * w * 0.23, gy - 6 - r() * 6, w * 0.22 + r() * 4, 9 + r() * 5, 0xf4f8ff, 1, { clipY: gy, hiT: 0.6, loT: -0.2 });
    pb.rect(gx - w / 2, gy - 3, w, 3, 0xdce8f6, 0, 1);
  }, { ink: 0x8aa8cc, amt: 0.5 }));
}
export function coral(seed) {
  return memo('coral' + seed, () => mk(36, 34, (pb, gx, gy) => {
    const r = rng(seed * 53 + 9);
    const cols = [0xff7a6a, 0xff9ad0, 0xffb04a, 0xb87aff, 0x5ad0c0];
    const col = cols[seed % cols.length];
    const kind = seed % 3;
    if (kind === 0) {
      const branch = (x, y, a, L, w, d) => { const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; pb.line(x, y, ex, ey, col, w, w * 0.8, 0, 1); if (d > 0) { branch(ex, ey, a - 0.5 - r() * 0.3, L * 0.7, w * 0.8, d - 1); branch(ex, ey, a + 0.5 + r() * 0.3, L * 0.7, w * 0.8, d - 1); } else pb.disc(ex, ey, w * 0.7, hi(col, 0.3), 0, 1); };
      branch(gx, gy, -Math.PI / 2, 9, 3, 3);
    } else if (kind === 1) {
      pb.ell(gx, gy - 8, 12, 9, col, 1, { clipY: gy });
      for (let k = -2; k <= 2; k++) pb.line(gx - 10, gy - 8 + k * 3, gx + 10, gy - 8 + k * 3 + (k % 2), mix(col, INK, 0.3), 1, 1, 0, 1);
    } else {
      for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.18; pb.line(gx, gy, gx + Math.cos(a) * 22, gy + Math.sin(a) * 22, col, 1, 1, 0, 1); }
      pb.ell(gx, gy - 14, 10, 9, col, 1, { only: [1] });
      for (let k = 0; k < 20; k++) { const x = gx - 10 + r() * 20, y = gy - 24 + r() * 20; if (pb.tagAt(x, y) === 1) pb.set(x, y, hi(col, 0.35), 3, 1); }
    }
  }));
}
export function kelp(seed, h = 60) {
  return memo('kelp' + seed + h, () => mk(26, h + 8, (pb, gx, gy) => {
    const r = rng(seed * 59 + 3);
    for (let s = 0; s < 2; s++) {
      const x0 = gx - 3 + s * 6, H = h * (0.75 + r() * 0.25), col = s ? 0x3a9a58 : 0x2e8a4c;
      const pts = []; for (let y = 0; y <= H; y += 6) pts.push([x0 + Math.sin(y * 0.12 + s * 2 + seed) * 3, gy - y]);
      pb.path(pts, col, 2, 1.4, 0, 1);
      for (let y = 8; y < H; y += 9) { const x = x0 + Math.sin(y * 0.12 + s * 2 + seed) * 3, sd = (y / 9 + s) % 2 ? 1 : -1; pb.ell(x + sd * 4, gy - y + 1, 4, 1.6, mix(col, 0x8ad070, 0.25), 1, { ang: sd * -0.6 }); }
    }
  }, { ink: 0x0e3a3a, amt: 0.55 }));
}
export function anemone(seed) {
  return memo('anem' + seed, () => mk(20, 16, (pb, gx, gy) => {
    const col = [0xff6a9a, 0xffa04a, 0xa07aff][seed % 3];
    pb.ell(gx, gy - 3, 5, 3, mix(col, INK, 0.2), 1, { clipY: gy });
    for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; pb.line(gx + Math.cos(a) * 3, gy - 5, gx + Math.cos(a) * 7, gy - 5 + Math.sin(a) * 6, col, 1.4, 1, 0, 1); }
  }));
}
export function reeds(seed) {
  return memo('reeds' + seed, () => mk(26, 40, (pb, gx, gy) => {
    const r = rng(seed * 61 + 2);
    for (let i = 0; i < 6; i++) { const x = gx - 8 + r() * 16, h = 18 + r() * 16, b = (r() - 0.5) * 4; pb.line(x, gy, x + b, gy - h, i % 2 ? 0x6a9a3a : 0x5a8a30, 1, 1, 0, 1); if (i % 2 === 0) pb.ell(x + b, gy - h + 3, 1.3, 3, 0x6a3e1e, 1); }
  }));
}
export function flowers(hab, seed) {
  return memo('flw' + hab + seed, () => mk(16, 12, (pb, gx, gy) => {
    const r = rng(seed * 67 + 1); const P = PAL[hab];
    const cols = [P.flower, 0xffffff, 0xff7ab0, 0xb08aff];
    for (let i = 0; i < 3; i++) { const x = gx - 5 + i * 5 + r() * 2, h = 4 + r() * 4; pb.line(x, gy, x, gy - h, 0x4a8a3a, 1, 1, 0, 1); pb.set(x, gy - h - 1, cols[(seed + i) % 4], 3, 2); pb.set(x - 1, gy - h, cols[(seed + i) % 4], 3, 2); pb.set(x + 1, gy - h, cols[(seed + i) % 4], 3, 2); }
  }, { outline: false }));
}
export function waterLily(seed) {
  return memo('wl' + seed, () => mk(18, 8, (pb, gx, gy) => {
    pb.ell(gx, gy - 2, 6, 2, 0x4a9a4a, 1, { flat: true }); pb.set(gx + 2, gy - 3, 0x2a6a2a, 3, 1);
    if (seed % 2) { pb.disc(gx - 1, gy - 4, 1.4, 0xffb0d8, 0, 2); pb.set(gx - 1, gy - 5, 0xffffff, 3, 2); }
  }));
}

// ---------- plataformas ----------
// âncora no topo-esquerdo da plataforma
function mkTL(w, h, draw, opt) { return mk(w + 8, h + 8, (pb) => draw(pb, 4, 4), { ...opt, gx: 4, base: h + 4 }); }
export function platSprite(kind, len, hab, seed = 0) {
  return memo('plat' + kind + len + hab + seed, () => {
    const r = rng(seed * 71 + len);
    switch (kind) {
      case 'limb': return mkTL(len, 14, (pb, x, y) => {
        const bark = hab === 'bambu' ? 0x6a5a3a : PAL[hab].bark;
        pb.path([[x - 2, y + 3], [x + len * 0.5, y + 2.4], [x + len, y + 2.6]], bark, 4.4, 3, 0, 3);
        const leaf = PAL[hab].leaf;
        for (let k = 0; k < 4; k++) pb.ell(x + len * (0.2 + k * 0.25), y + 6 + r() * 2, 4 + r() * 3, 2.4, leaf, 1);
        pb.ell(x + len + 2, y + 2, 6, 4.5, leaf, 1);
      }, {});
      case 'log': return mkTL(len, 10, (pb, x, y) => {
        pb.rect(x, y + 1, len, 6, 0x7a5232, 0, 3); pb.rect(x, y + 1, len, 1, 0x9a7048, 0, 3); pb.rect(x, y + 6, len, 1, 0x5a3a22, 0, 3);
        pb.ell(x + len - 1, y + 4, 2, 3, 0xc8a070, 3, { flat: true }); pb.set(x + len - 1, y + 4, 0x7a5232, 3, 3);
        for (let k = 6; k < len - 4; k += 7) pb.set(x + k, y + 3 + (k % 2), 0x5a3a22, 3, 3);
      }, {});
      case 'lily': return mkTL(len, 6, (pb, x, y) => {
        pb.ell(x + len / 2, y + 2.5, len / 2, 2.5, 0x4aa04a, 1, { flat: true });
        pb.rect(x + 1, y, len - 2, 1, 0x7ac86a, 0, 1); pb.rect(x, y + 1, 1, 2, 0xb04a3a, 0, 1); pb.rect(x + len - 1, y + 1, 1, 2, 0xb04a3a, 0, 1);
        for (let k = 3; k < len - 2; k += 4) pb.set(x + k, y + 2, 0x2e7a2e, 3, 1);
      }, {});
      case 'floe': return mkTL(len, 8, (pb, x, y) => {
        pb.poly([[x, y + 1], [x + 3, y], [x + len - 2, y], [x + len, y + 2], [x + len - 1, y + 6], [x + 1, y + 6]], 0xdcf0ff, 0, 1);
        pb.rect(x + 1, y + 4, len - 2, 2, 0x9ac8ec, 0, 1); pb.rect(x + 2, y, len - 5, 1, 0xffffff, 0, 1);
      }, { ink: 0x1a2a4a, amt: 0.6 });
      case 'stone': return mkTL(len, 10, (pb, x, y) => {
        pb.ell(x + len / 2, y + 4, len / 2, 4.5, PAL[hab].rock, 1);
        if (hab === 'artico') pb.rect(x + 2, y, len - 4, 2, 0xffffff, 0, 1);
      }, {});
      case 'ledge': return mkTL(len, 10, (pb, x, y) => {
        const P = PAL[hab];
        pb.rect(x, y + 1, len, 6, P.rock, 0, 1); pb.rect(x, y, len, 2, P.grass, 0, 1); pb.rect(x + 1, y, len - 2, 1, P.top, 0, 1);
        for (let k = 2; k < len; k += 5) pb.set(x + k, y + 4 + (k % 3), mix(P.rock, INK, 0.3), 3, 1);
      }, {});
      default: return mkTL(len, 6, (pb, x, y) => pb.rect(x, y, len, 4, 0x7a5232, 0, 1), {});
    }
  });
}
export function trunk(hab, h, seed = 0) {
  return memo('trunk' + hab + h + seed, () => mk(90, h + 40, (pb, gx, gy) => {
    const r = rng(seed * 73 + 5), P = PAL[hab];
    const bark = hab === 'bambu' ? 0x6a5a3a : hab === 'amazonia' ? 0x7a6450 : P.bark, leaf = P.leaf;
    pb.path([[gx, gy], [gx + 1, gy - h * 0.5], [gx, gy - h]], bark, 7, 5, 0, 3);
    for (const s of [-1, 1]) pb.poly([[gx + s * 3, gy - 16], [gx + s * 11, gy], [gx + s * 2, gy]], bark, 0, 3);
    for (let y = 6; y < h; y += 6) pb.set(gx - 2 + r() * 4, gy - y, mix(bark, INK, 0.3), 3, 3);
    const col = hab === 'pantanal' && seed % 2 ? 0xffc93a : leaf;
    canopy(pb, gx, gy - h - 6, 30, 16, col, r, 9);
    leafTex(pb, col, r);
    if (hab === 'amazonia') for (let k = 0; k < 4; k++) { const x = gx - 24 + r() * 48; pb.line(x, gy - h + 4, x + (r() - 0.5) * 3, gy - h + 18 + r() * 24, 0x3a7a2a, 1, 1, 0, 2); }
  }));
}

// ---------- tocas (saída de cada capítulo) ----------
export function den(hab) {
  return memo('den' + hab, () => mk(96, 76, (pb, gx, gy) => {
    const r = rng(hab.length * 97);
    const P = PAL[hab];
    if (hab === 'amazonia') {
      // buriti morto com oco (ninho de arara)
      pb.path([[gx, gy], [gx + 1, gy - 40], [gx - 1, gy - 66]], 0x7a6a56, 9, 7, 0, 3);
      for (let y = 4; y < 64; y += 5) pb.line(gx - 4, gy - y, gx + 4, gy - y, 0x5e5040, 1, 1, 0, 3);
      pb.ell(gx, gy - 42, 3.6, 5.6, 0x1a120c, 3, { flat: true }); pb.ell(gx, gy - 39, 2.4, 2.4, 0x0a0806, 3, { flat: true });
      for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI; pb.path([[gx - 1, gy - 66], [gx - 1 + Math.cos(a) * 14, gy - 64 + Math.sin(a) * 6 + 8]], 0x8a7a4a, 2, 1, 0, 1); }
      pb.ell(gx, gy - 3, 16, 4, 0x3a8a3a, 1, { clipY: gy });
    } else if (hab === 'artico') {
      for (let i = 0; i < 5; i++) pb.ell(gx - 28 + i * 14, gy - 16 - r() * 8, 16, 18, 0xf4f8ff, 1, { clipY: gy, hiT: 0.6, loT: -0.2 });
      pb.ell(gx, gy - 9, 11, 12, 0x6a9acc, 3, { flat: true, clipY: gy });
      pb.ell(gx, gy - 7, 8, 9, 0x2a4a7a, 3, { flat: true, clipY: gy });
      for (let k = 0; k < 6; k++) pb.line(gx - 14 + k * 5, gy - 21, gx - 13 + k * 5, gy - 16 - (k % 2) * 2, 0xc8ecff, 1, 1, 3, 1);
    } else if (hab === 'oceano') {
      const cols = [0xff7a6a, 0xff9ad0, 0xffb04a, 0xb87aff];
      pb.path([[gx - 30, gy], [gx - 26, gy - 34], [gx - 6, gy - 50], [gx + 14, gy - 46], [gx + 28, gy - 26], [gx + 30, gy]], 0x8a7a8a, 10, 8, 0, 1);
      for (let k = 0; k < 40; k++) { const a = Math.PI + r() * Math.PI, d = 26 + r() * 10; pb.disc(gx + Math.cos(a) * d * 1.05, gy - 6 + Math.sin(a) * d * 1.3, 1.6 + r() * 1.5, cols[k % 4], 0, 2); }
      pb.ell(gx, gy - 10, 12, 16, 0x0a2a4a, 3, { flat: true, clipY: gy, under: true });
    } else {
      const rc = hab === 'bambu' ? 0x8e8e86 : hab === 'pantanal' ? 0x8a7a5a : P.rock;
      const parts = [[-22, -12, 16, 13], [20, -14, 17, 15], [-4, -30, 20, 14], [8, -10, 14, 11], [-14, -36, 9, 7], [14, -32, 11, 9]];
      for (const [dx, dy, rx, ry] of parts) pb.ell(gx + dx, gy + dy, rx, ry, rc, 1, { clipY: gy });
      pb.ell(gx - 1, gy - 9, 10, 11, 0x1e140e, 3, { flat: true, clipY: gy });
      pb.ell(gx - 1, gy - 7, 7, 8, 0x0e0a06, 3, { flat: true, clipY: gy });
      for (let k = 0; k < 10; k++) pb.set(gx - 30 + r() * 60, gy - 4 - r() * 40, mix(rc, INK, 0.3), 3, 1);
      if (hab === 'pantanal') { const ip = 0xffc93a; pb.path([[gx + 20, gy - 26], [gx + 24, gy - 50]], 0x5a4230, 3, 2, 0, 3); canopy(pb, gx + 24, gy - 58, 18, 11, ip, r, 7); }
      if (hab === 'bambu') for (let k = 0; k < 3; k++) pb.line(gx + 30 + k * 4, gy, gx + 31 + k * 4, gy - 50 - k * 6, 0x8ac046, 2.4, 2, 0, 3);
      if (hab === 'savana') pb.ell(gx - 20, gy - 2, 14, 3, 0xc4ac46, 1, { clipY: gy });
      for (let k = 0; k < 8; k++) { const x = gx - 26 + r() * 52, y = gy - r() * 10; if (pb.get(x, y) >= 0) pb.set(x, y, 0x5a8a3a, 0, 2); }
    }
  }));
}

// ---------- acampamento dos soldados ----------
export function tent(seed = 0) {
  return memo('tent' + seed, () => mk(60, 40, (pb, gx, gy) => {
    const c = seed % 2 ? 0x6a7a4a : 0x5a6a3a;
    pb.poly([[gx - 26, gy], [gx - 4, gy - 30], [gx + 4, gy - 30], [gx + 26, gy]], c, 0, 1);
    pb.poly([[gx - 26, gy], [gx - 4, gy - 30], [gx - 2, gy - 30], [gx - 12, gy]], hi(c, 0.15), 0, 1);
    pb.poly([[gx - 6, gy], [gx, gy - 20], [gx + 6, gy]], 0x1e2016, 3, 1);
    pb.line(gx - 4, gy - 30, gx + 4, gy - 30, mix(c, INK, 0.3), 1, 1, 0, 1);
    for (let k = 0; k < 5; k++) pb.set(gx - 18 + k * 8, gy - 6 - (k % 2) * 7, mix(c, INK, 0.25), 3, 1);
  }));
}
export function crate(seed = 0) {
  return memo('crate' + seed, () => mk(22, 20, (pb, gx, gy) => {
    pb.rect(gx - 8, gy - 14, 16, 14, 0x8a6a3e, 0, 1); pb.rect(gx - 8, gy - 14, 16, 1, 0xb08a52, 0, 1);
    pb.line(gx - 8, gy - 14, gx + 7, gy - 1, 0x6a4a2a, 1, 1, 0, 1); pb.line(gx - 8, gy - 1, gx + 7, gy - 14, 0x6a4a2a, 1, 1, 0, 1);
    pb.rect(gx - 4, gy - 9, 8, 4, 0x2a2a2a, 3, 1);
  }));
}
export function barrel() {
  return memo('barrel', () => mk(16, 22, (pb, gx, gy) => {
    pb.ell(gx, gy - 8, 5.5, 8, 0x4a6a3a, 1, { clipY: gy });
    pb.rect(gx - 5, gy - 12, 11, 1, 0x2a3a22, 3, 1); pb.rect(gx - 5, gy - 5, 11, 1, 0x2a3a22, 3, 1);
  }));
}
export function lamp() {
  return memo('lamp', () => mk(16, 54, (pb, gx, gy) => {
    pb.rect(gx - 1, gy - 46, 2, 46, 0x4a4a50, 0, 1); pb.rect(gx - 3, gy - 2, 6, 2, 0x3a3a40, 0, 1);
    pb.rect(gx - 4, gy - 50, 8, 4, 0x3a3a40, 0, 1); pb.rect(gx - 3, gy - 46, 6, 2, 0xfff0a0, 3, 2);
  }));
}
export function fence(len = 32) {
  return memo('fence' + len, () => mk(len + 6, 30, (pb, gx, gy) => {
    const x0 = gx - len / 2;
    for (let x = x0; x <= x0 + len; x += 16) pb.rect(x, gy - 24, 2, 24, 0x5a4a3a, 0, 1);
    for (const y of [gy - 22, gy - 15, gy - 8]) for (let x = x0; x <= x0 + len; x++) pb.set(x, y + ((x >> 1) % 2 ? 0 : -1) * 0, 0x8a8a94, 3, 2);
    for (let x = x0 + 2; x < x0 + len; x += 4) for (const y of [gy - 22, gy - 15, gy - 8]) pb.set(x, y - 1, 0xb0b0ba, 3, 2);
  }));
}
export function sign(text, wood = 0x8a6a3e, ink = '#2a1a0a') {
  return memo('sign' + text, () => {
    const tc = textCanvas(text, ink, null);
    const w = tc.width + 8;
    const s = mk(w + 8, 30, (pb, gx, gy) => {
      pb.rect(gx - w / 2 + 3, gy - 12, 2, 12, 0x5a4a3a, 0, 1); pb.rect(gx + w / 2 - 5, gy - 12, 2, 12, 0x5a4a3a, 0, 1);
      pb.rect(gx - w / 2, gy - 24, w, 12, wood, 0, 1); pb.rect(gx - w / 2, gy - 24, w, 1, hi(wood, 0.25), 0, 1);
    });
    const ctx = s.cv.getContext('2d'); ctx.drawImage(tc, Math.round((s.cv.width - tc.width) / 2), s.ay - 21);
    return s;
  });
}
export function warnSign() {
  return memo('warn', () => {
    const s = mk(40, 34, (pb, gx, gy) => {
      pb.rect(gx - 1, gy - 14, 2, 14, 0x5a4a3a, 0, 1);
      pb.rect(gx - 15, gy - 28, 30, 14, 0xe8c030, 0, 1);
      for (let x = -15; x < 15; x += 4) pb.line(gx + x, gy - 15, gx + x + 2, gy - 15, 0x2a2a2a, 1, 1, 3, 1);
    });
    const tc = textCanvas('GAIOLA', '#2a1a0a', null);
    s.cv.getContext('2d').drawImage(tc, Math.round((s.cv.width - tc.width) / 2), s.ay - 26);
    return s;
  });
}

// ---------- santuário ----------
export function building(id) {
  if (id === 'acacia') return acacia(3);
  return memo('bld' + id, () => {
    const W = 72, H = 76;
    return mk(W, H, (pb, gx, gy) => {
      const r = rng(id.length * 131 + id.charCodeAt(0));
      switch (id) {
        case 'lago':
          pb.ell(gx, gy - 4, 28, 6, 0x8a8478, 1, { flat: true });
          pb.ell(gx, gy - 4, 25, 4.5, 0x3a90d8, 3, { flat: true });
          pb.ell(gx - 6, gy - 5, 10, 1.5, 0x8ad0ff, 3, { flat: true });
          for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; pb.ell(gx + Math.cos(a) * 26, gy - 4 + Math.sin(a) * 5.5, 2.6, 2, 0x9a9488, 1); }
          for (let k = 0; k < 3; k++) pb.line(gx + 20 + k * 2, gy - 6, gx + 21 + k * 2, gy - 16 - k * 3, 0x5a8a30, 1, 1, 0, 2);
          pb.ell(gx + 22, gy - 15, 1, 2.4, 0x6a3e1e, 2);
          break;
        case 'arvore': {
          pb.path([[gx, gy], [gx, gy - 26]], 0x6a4a30, 5, 3.5, 0, 3);
          canopy(pb, gx, gy - 38, 22, 16, 0x4a9a3a, r, 8); leafTex(pb, 0x4a9a3a, r);
          for (let k = 0; k < 9; k++) { const x = gx - 16 + r() * 32, y = gy - 46 + r() * 18; if (pb.tagAt(x, y) === 1) pb.disc(x, y, 1.6, k % 3 ? 0xe8402a : 0xffa030, 0, 2); }
          break;
        }
        case 'bambuzal':
          for (let i = 0; i < 6; i++) { const x = gx - 18 + i * 7, H2 = 40 + r() * 24; pb.line(x, gy, x + (r() - 0.5) * 4, gy - H2, i % 2 ? 0x8ac046 : 0x76ae3a, 2.6, 2.2, 0, 3); for (let y = 8; y < H2; y += 9) pb.line(x - 1.5, gy - y, x + 1.5, gy - y, 0x4e7e26, 1, 1, 0, 3); pb.ell(x + 4, gy - H2 + 6, 5, 1.6, 0x5aa83e, 1, { ang: -0.4 }); pb.ell(x - 4, gy - H2 + 12, 5, 1.6, 0x4a9a36, 1, { ang: 0.4 }); }
          break;
        case 'capinzal':
          for (let i = 0; i < 26; i++) { const x = gx - 26 + r() * 52, h = 12 + r() * 14; pb.line(x, gy, x + (r() - 0.5) * 8, gy - h, i % 3 ? 0xc4ac46 : 0x9cba44, 1.4, 1, 0, 1); }
          for (let k = 0; k < 4; k++) pb.ell(gx - 20 + k * 13, gy - 20 - r() * 6, 1.4, 3, 0xd8c060, 1);
          break;
        case 'toca':
          for (const [dx, dy, rx, ry] of [[-16, -10, 14, 11], [14, -12, 14, 13], [-2, -24, 17, 12], [-10, -30, 8, 6]]) pb.ell(gx + dx, gy + dy, rx, ry, 0xa89a88, 1, { clipY: gy });
          pb.ell(gx - 1, gy - 8, 9, 9, 0x2a1e16, 3, { flat: true, clipY: gy }); pb.ell(gx - 1, gy - 6, 6, 6, 0x140e0a, 3, { flat: true, clipY: gy });
          for (let k = 0; k < 6; k++) pb.set(gx - 24 + r() * 48, gy - 2 - r() * 30, 0x6a9a4a, 0, 2);
          break;
        case 'ninho':
          pb.rect(gx - 1, gy - 54, 3, 54, 0x7a5a3a, 0, 3);
          for (const [y, s] of [[-24, -1], [-38, 1], [-52, -1]]) { pb.rect(gx + (s < 0 ? -18 : 1), gy + y, 18, 2, 0x8a6a42, 0, 3); pb.ell(gx + s * 10, gy + y - 2, 6, 3, 0xb08a52, 1, { clipY: gy + y }); pb.ell(gx + s * 10, gy + y - 3, 3.5, 1.2, 0x5a3e22, 3, { flat: true }); }
          pb.rect(gx - 6, gy - 2, 13, 2, 0x5a4a3a, 0, 3);
          break;
        case 'gelo':
          pb.ell(gx, gy - 4, 28, 6, 0xdcf0ff, 1, { flat: true });
          pb.ell(gx, gy - 4, 24, 4.2, 0x3a7ac8, 3, { flat: true });
          for (const [dx, w, h] of [[-22, 14, 16], [18, 12, 22], [-8, 9, 10]]) pb.poly([[gx + dx - w / 2, gy - 5], [gx + dx - w / 2 + 2, gy - 5 - h], [gx + dx + w / 2 - 3, gy - 5 - h + 3], [gx + dx + w / 2, gy - 5]], 0xc8e8ff, 0, 1);
          pb.ell(gx + 6, gy - 5, 6, 1.4, 0xf4fbff, 3, { flat: true });
          break;
        case 'baia':
          pb.ell(gx, gy - 4, 32, 7, 0xe8d49a, 1, { flat: true });
          pb.ell(gx, gy - 4, 29, 5, 0x1a6ac0, 3, { flat: true });
          pb.ell(gx - 8, gy - 5, 12, 1.6, 0x4aa8f0, 3, { flat: true });
          for (let k = 0; k < 7; k++) { const x = gx - 26 + k * 8.6; pb.disc(x, gy - 9 + Math.sin(k) * 1.5, 1.8, k % 2 ? 0xffffff : 0xe83a3a, 0, 2); }
          pb.line(gx - 26, gy - 9, gx + 26, gy - 9, 0xd8c8a0, 1, 1, 3, 2);
          break;
        case 'brejo':
          pb.ell(gx, gy - 3, 28, 5, 0x6a5a3a, 1, { flat: true });
          pb.ell(gx, gy - 3, 24, 3.5, 0x4a7a6a, 3, { flat: true });
          for (let k = 0; k < 6; k++) { const x = gx - 18 + k * 7; pb.ell(x, gy - 4, 2.6, 1.2, 0x4aa04a, 1, { flat: true }); if (k % 2) pb.disc(x, gy - 6, 1.2, 0xb08aff, 0, 2); }
          for (let k = 0; k < 5; k++) pb.line(gx + 22 + k * 2, gy - 4, gx + 23 + k * 2, gy - 18 - (k % 2) * 6, 0x6a9a3a, 1, 1, 0, 1);
          break;
        case 'comedouro':
          pb.rect(gx - 18, gy - 12, 36, 8, 0x8a6a3e, 0, 1); pb.rect(gx - 18, gy - 12, 36, 2, 0xb08a52, 0, 1);
          pb.rect(gx - 16, gy - 4, 3, 4, 0x6a4a2a, 0, 1); pb.rect(gx + 13, gy - 4, 3, 4, 0x6a4a2a, 0, 1);
          for (let k = 0; k < 9; k++) pb.disc(gx - 14 + k * 3.5, gy - 13 - (k % 2), 1.6, [0xe8402a, 0xffc030, 0x8ac046][k % 3], 0, 2);
          for (let k = 0; k < 8; k++) pb.line(gx - 12 + k * 3, gy - 13, gx - 10 + k * 3, gy - 17, 0xd8c060, 1, 1, 0, 2);
          break;
        case 'clinica':
          pb.rect(gx - 24, gy - 30, 48, 30, 0xf2ece0, 0, 1);
          pb.poly([[gx - 28, gy - 30], [gx, gy - 46], [gx + 28, gy - 30]], 0x3aa06a, 0, 1);
          pb.rect(gx - 5, gy - 16, 10, 16, 0x6a4a2a, 0, 1); pb.set(gx + 3, gy - 8, 0xffd040, 3, 1);
          pb.rect(gx - 19, gy - 22, 8, 7, 0x8ad0ff, 0, 1); pb.rect(gx + 11, gy - 22, 8, 7, 0x8ad0ff, 0, 1);
          pb.disc(gx, gy - 36, 4.2, 0xffffff, 0, 2);
          pb.disc(gx, gy - 35, 1.8, 0x2a9a5a, 3, 2); for (const [dx, dy] of [[-2, -3], [0, -4], [2, -3]]) pb.set(gx + dx, gy - 35 + dy, 0x2a9a5a, 3, 2);
          break;
        case 'torre':
          pb.line(gx - 14, gy, gx - 8, gy - 40, 0x7a5a3a, 2.2, 2, 0, 3); pb.line(gx + 14, gy, gx + 8, gy - 40, 0x7a5a3a, 2.2, 2, 0, 3);
          for (const y of [-12, -26]) pb.line(gx - 13, gy + y, gx + 13, gy + y, 0x6a4a2a, 1.4, 1.4, 0, 3);
          pb.line(gx - 12, gy - 2, gx + 10, gy - 26, 0x6a4a2a, 1.2, 1.2, 0, 3);
          pb.rect(gx - 13, gy - 50, 26, 10, 0x8a6a42, 0, 1); pb.poly([[gx - 16, gy - 50], [gx, gy - 60], [gx + 16, gy - 50]], 0x3a7a4a, 0, 1);
          pb.rect(gx - 8, gy - 48, 6, 5, 0x2a2a2a, 3, 1); pb.rect(gx + 2, gy - 48, 6, 5, 0x2a2a2a, 3, 1);
          pb.line(gx + 13, gy - 58, gx + 13, gy - 72, 0x5a4a3a, 1, 1, 0, 3); pb.poly([[gx + 13, gy - 72], [gx + 24, gy - 69], [gx + 13, gy - 66]], 0x4ac06a, 0, 2);
          break;
        case 'flores':
          for (let i = 0; i < 18; i++) { const x = gx - 26 + r() * 52, h = 4 + r() * 8; pb.line(x, gy, x, gy - h, 0x4a8a3a, 1, 1, 0, 1); const c = [0xff8ad8, 0xffe040, 0xffffff, 0xff6a4a, 0xa88aff][i % 5]; pb.disc(x, gy - h - 1, 1.4, c, 0, 2); }
          pb.rect(gx - 28, gy - 2, 56, 2, 0x6a4a2a, 0, 1);
          break;
        case 'parquinho':
          pb.rect(gx - 26, gy - 8, 30, 8, 0x7a5232, 0, 3); pb.rect(gx - 22, gy - 16, 22, 8, 0x8a6240, 0, 3); pb.rect(gx - 18, gy - 24, 14, 8, 0x7a5232, 0, 3);
          for (const [x, y] of [[4, -4], [0, -12], [-4, -20]]) pb.ell(gx + x, gy + y, 2, 3.6, 0xc8a070, 3, { flat: true });
          pb.line(gx + 8, gy, gx + 26, gy - 18, 0x6a4a2a, 2, 2, 0, 3); pb.line(gx + 26, gy - 18, gx + 26, gy, 0x6a4a2a, 2, 2, 0, 3);
          pb.ell(gx + 18, gy - 6, 4, 4, 0x2a2a2a, 3, { flat: true }); pb.ell(gx + 18, gy - 6, 2, 2, 0x9a9a9a, 3, { flat: true });
          pb.line(gx + 18, gy - 10, gx + 20, gy - 17, 0xc8b890, 1, 1, 3, 2);
          break;
      }
    });
  });
}
export const buildingSprite = building;
export function stake() {
  return memo('stake', () => {
    const s = mk(30, 30, (pb, gx, gy) => {
      pb.rect(gx - 1, gy - 14, 2, 14, 0x6a4a2a, 0, 1);
      pb.rect(gx - 9, gy - 24, 18, 11, 0xc8a46a, 0, 1); pb.rect(gx - 9, gy - 24, 18, 1, 0xe8c88a, 0, 1);
      pb.rect(gx - 1, gy - 22, 2, 7, 0x3a8a3a, 3, 2); pb.rect(gx - 4, gy - 19, 8, 2, 0x3a8a3a, 3, 2);
      for (let k = -12; k <= 12; k += 4) pb.set(gx + k, gy - 1, 0xd8c8a0, 3, 2);
    });
    return s;
  });
}
export function house() {
  return memo('house', () => mk(80, 70, (pb, gx, gy) => {
    pb.rect(gx - 26, gy - 30, 52, 30, 0xd8b888, 0, 1);
    for (let y = gy - 28; y < gy; y += 4) pb.line(gx - 26, y, gx + 25, y, 0xc0a070, 1, 1, 0, 1);
    pb.poly([[gx - 32, gy - 30], [gx, gy - 52], [gx + 32, gy - 30]], 0xb8503a, 0, 1);
    pb.rect(gx - 6, gy - 18, 12, 18, 0x6a4a2a, 0, 1); pb.set(gx + 4, gy - 9, 0xffd040, 3, 1);
    pb.rect(gx - 20, gy - 22, 9, 8, 0xffe8a0, 0, 2); pb.rect(gx + 11, gy - 22, 9, 8, 0xffe8a0, 0, 2);
    pb.rect(gx + 14, gy - 50, 6, 12, 0x8a4a3a, 0, 1);
  }));
}

// ---------- camadas de fundo (parallax) ----------
const TW = 480;
function pnoise(x, P, s) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  const a = hash2(((i % P) + P) % P, 0, s), b = hash2((((i + 1) % P) + P) % P, 0, s);
  return a + (b - a) * u;
}
function fillHF(d, LH, hf, colFn) {
  for (let x = 0; x < TW; x++) {
    const top = Math.round(LH - hf(x));
    for (let y = Math.max(0, top); y < LH; y++) {
      const c = colFn(x, y, y - top);
      if (c < 0) continue;
      const o = (y * TW + x) * 4; d[o] = (c >> 16) & 255; d[o + 1] = (c >> 8) & 255; d[o + 2] = c & 255; d[o + 3] = 255;
    }
  }
}
function bumps(seed, n, rmin, rmax, base) {
  const rr = rng(seed * 101 + 3), B = [];
  for (let i = 0; i < n; i++) B.push([rr() * TW, rmin + rr() * (rmax - rmin), base + rr() * 12]);
  return (x) => { let h = base * 0.7; for (const [c, rad, b] of B) { let dx = Math.abs(x - c); dx = Math.min(dx, TW - dx); if (dx < rad) h = Math.max(h, b + Math.sqrt(rad * rad - dx * dx) * 0.8); } return h; };
}
function wrapPut(ctx, s, x, y, flip) { put(ctx, s, x, y, flip); if (x - s.ax < 0) put(ctx, s, x + TW, y, flip); if (x + s.cv.width - s.ax > TW) put(ctx, s, x - TW, y, flip); }
function tintCanvas(cv, col, a) {
  const ctx = cv.getContext('2d'); ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = a; ctx.fillStyle = css(col); ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore();
}
export function makeLayers(hab, hora) {
  return memo('layers' + hab + hora, () => {
    const sky = skyCols(hab, hora), haze = sky[2];
    const mkL = (LH) => { const cv = document.createElement('canvas'); cv.width = TW; cv.height = LH; return cv; };
    const far = mkL(120), mid = mkL(130);
    const fctx = far.getContext('2d'), mctx = mid.getContext('2d');
    const fi = fctx.createImageData(TW, 120), mi = mctx.createImageData(TW, 130);
    const r = rng(hab.length * 1009 + 7);
    const P = PAL[hab];
    let farObjs = [], midObjs = [];
    const bandCol = (base, depthMix) => (x, y, dy) => (dy === 0 ? hi(base, 0.18) : ((x + y) & 1) && dy > 30 ? mix(base, haze, depthMix + 0.08) : base);
    switch (hab) {
      case 'savana': {
        const mesa = (x) => { const v = pnoise(x / 70, TW / 70, 3); const k = clamp((v - 0.45) / 0.14, 0, 1), sm = k * k * (3 - 2 * k); return 14 + v * 10 + sm * 36 + (sm > 0.9 ? pnoise(x / 9, TW / 9, 4) * 2 : 0); };
        fillHF(fi.data, 120, mesa, (x, y, dy) => { const base = mix(0xc4825a, haze, 0.36); if (dy === 0) return hi(base, 0.18); return ((y >> 2) % 3 === 0) ? mix(base, 0x8a4a3a, 0.16) : base; });
        fillHF(mi.data, 130, (x) => 26 + pnoise(x / 70, TW / 70, 8) * 22, bandCol(mix(0xa89a4a, haze, 0.22), 0.05));
        for (let i = 0; i < 5; i++) midObjs.push([acacia(i % 3), r() * TW, 130 - 18 - r() * 10]);
        break;
      }
      case 'amazonia': {
        const far1 = bumps(5, 46, 8, 15, 50), mid1 = bumps(9, 44, 10, 19, 64);
        fillHF(fi.data, 120, far1, (x, y, dy) => { const base = mix(0x3a8a5a, haze, 0.5); return dy < 2 ? hi(base, 0.2) : hash2(x, y, 1) < 0.07 ? mix(base, haze, 0.3) : base; });
        fillHF(mi.data, 130, mid1, (x, y, dy) => { const base = mix(0x1e6a32, haze, 0.16); return dy < 2 ? hi(base, 0.22) : hash2(x, y, 2) < 0.08 ? lo(base, 0.25) : hash2(x, y, 3) < 0.04 ? hi(base, 0.15) : base; });
        for (let i = 0; i < 4; i++) midObjs.push([bigTree(i, 'amazonia', 100), r() * TW, 130]);
        for (let i = 0; i < 4; i++) farObjs.push([palm(i, 64), r() * TW, 120 - 40, 0.55]);
        break;
      }
      case 'artico': {
        const mount = (x) => { let h = 0; for (let k = 0; k < 5; k++) { const c = (k * 97 + 40) % TW; const dx = Math.min(Math.abs(x - c), TW - Math.abs(x - c)); h = Math.max(h, 92 - k * 7 - dx * (0.7 + (k % 2) * 0.3)); } return Math.max(18, h); };
        fillHF(fi.data, 120, mount, (x, y, dy) => { const h0 = mount(x), h1 = mount((x + 1) % TW); const base = mix(0xa8bcd8, haze, 0.4); const snow = dy < 9 + Math.floor(hash2(x, 0, 3) * 4); const shade = h1 < h0 - 0.05; return snow ? (shade ? 0xd4e2f4 : 0xffffff) : shade ? mix(base, 0x5a7aa8, 0.35) : base; });
        fillHF(mi.data, 130, (x) => 24 + pnoise(x / 40, TW / 40, 2) * 16, (x, y, dy) => dy < 2 ? 0xffffff : mix(0xd8e8f8, haze, 0.1));
        for (let i = 0; i < 6; i++) midObjs.push([iceBlock(i, 26 + (i % 3) * 8, 18 + (i % 2) * 10), r() * TW, 130 - 22]);
        break;
      }
      case 'pantanal': {
        fillHF(fi.data, 120, (x) => 20 + pnoise(x / 80, TW / 80, 7) * 6, bandCol(mix(0x6a9a4a, haze, 0.5), 0.1));
        fillHF(mi.data, 130, (x) => 22 + pnoise(x / 60, TW / 60, 12) * 14, bandCol(mix(0x5e9a3a, haze, 0.2), 0.05));
        for (let i = 0; i < 9; i++) farObjs.push([palm(i + 10, 40 + (i % 3) * 8, 'caranda'), r() * TW, 120 - 18, 0.5]);
        for (let i = 0; i < 4; i++) midObjs.push([ipe(i, i % 2 ? 0xffc93a : 0xff8ad0), r() * TW, 130 - 20]);
        break;
      }
      case 'bambu': {
        const peaks = (x) => { let h = 0; for (let k = 0; k < 7; k++) { const c = (k * 71 + 20) % TW, w = 12 + (k % 3) * 6; const dx = Math.min(Math.abs(x - c), TW - Math.abs(x - c)); if (dx < w) h = Math.max(h, (60 + (k * 37) % 46) * Math.sqrt(1 - (dx / w) ** 2)); } return Math.max(14, h); };
        fillHF(fi.data, 120, peaks, (x, y, dy) => { const base = mix(0x6a9a8a, haze, 0.5); return dy < 3 ? mix(base, 0x5aa06a, 0.4) : (y % 7 === 0 && x % 3) ? mix(base, haze, 0.2) : base; });
        fillHF(mi.data, 130, (x) => 20 + pnoise(x / 50, TW / 50, 14) * 10, bandCol(mix(0x4a8a4a, haze, 0.2), 0.05));
        for (let i = 0; i < 8; i++) midObjs.push([bamboo(i + 20, 80 + (i % 3) * 14), r() * TW, 130 - 14]);
        break;
      }
      case 'oceano': {
        fillHF(fi.data, 120, (x) => 30 + pnoise(x / 30, TW / 30, 3) * 40, (x, y, dy) => { const base = mix(0x2a5a8a, haze, 0.35); return dy < 2 ? hi(base, 0.12) : base; });
        fillHF(mi.data, 130, (x) => 18 + pnoise(x / 26, TW / 26, 5) * 24, (x, y, dy) => { const base = mix(0x3a5a7a, haze, 0.15); return dy < 2 ? hi(base, 0.15) : (x * 5 + y) % 13 === 0 ? lo(base, 0.2) : base; });
        for (let i = 0; i < 7; i++) midObjs.push([kelp(i + 30, 50 + (i % 3) * 20), r() * TW, 130 - 10]);
        for (let i = 0; i < 6; i++) midObjs.push([coral(i + 40), r() * TW, 130 - 12]);
        break;
      }
    }
    fctx.putImageData(fi, 0, 0); mctx.putImageData(mi, 0, 0);
    for (const [s, x, y, a] of farObjs) { const tmp = s; fctx.globalAlpha = 1; wrapPut(fctx, tmp, x, y); }
    tintCanvas(far, haze, 0.38);
    for (const [s, x, y] of midObjs) wrapPut(mctx, s, x, y);
    tintCanvas(mid, haze, 0.14);
    // camada de névoa
    if (hab === 'amazonia' || hab === 'bambu') {
      const g = fctx.createLinearGradient(0, 70, 0, 120); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, css(haze, 0.7));
      fctx.fillStyle = g; fctx.globalCompositeOperation = 'source-atop'; fctx.fillRect(0, 0, TW, 120); fctx.globalCompositeOperation = 'source-over';
    }
    return [{ cv: far, f: 0.18, by: 168 }, { cv: mid, f: 0.42, by: 176 }];
  });
}
export function drawLayers(ctx, layers, camX, camY, W) {
  for (const L of layers) {
    const y = Math.round(L.by - L.cv.height - camY * L.f * 0.8);
    let x = -Math.round(((camX * L.f) % TW + TW) % TW);
    for (; x < W; x += TW) ctx.drawImage(L.cv, x, y);
  }
}

// ---------- portal das estrelas (fim do capítulo 5) ----------
export function drawPortal(ctx, x, y, t) {
  x = Math.round(x); y = Math.round(y);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.18 + 0.08 * Math.sin(t * 3 + i);
    ctx.fillStyle = ['#ffe680', '#ffffff', '#8ae0ff'][i];
    const rx = 18 - i * 4 + Math.sin(t * 2 + i) * 1.5, ry = 28 - i * 6;
    ctx.beginPath(); ctx.ellipse(x, y - 30, rx, ry, 0, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let k = 0; k < 10; k++) {
    const a = t * 1.4 + (k / 10) * TAU;
    const px = x + Math.cos(a) * 22, py = y - 30 + Math.sin(a) * 32;
    ctx.fillStyle = k % 2 ? '#fff3a0' : '#ffffff';
    ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); ctx.fillRect(Math.round(px), Math.round(py) - 1, 1, 3);
  }
  ctx.restore();
}
