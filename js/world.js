// Mundo: geração de cada fase (terreno, água, plataformas, capim, moedas, comida,
// estrelas, amigos e soldados) e a pintura das camadas fixas do cenário.
import { rng, clamp, lerp, mix, hi, hash2, fbm, css } from './util.js';
import * as D from './decor.js';
import { HABITATS, AMIGOS, ESTRELAS_CAP, RESGATADOS } from './data.js';
import { spriteSet, frameOf } from './creatures.js';

export const BASE = 158, Y0 = -64, FY0 = 72, WH = 192, SURF = 30;
const INK = 0x140c1c;

const PLAN = {
  1: ['start', 'flat', 'pond', 'trees', 'friendA', 'hills', 'grassTut', 'ledges', 'starMain', 'flat', 'exit'],
  2: ['start', 'flat', 'grassSoldier', 'hills', 'river', 'friendB', 'ledgesSoldier', 'treesBonus', 'jeep', 'grassSoldiers2', 'starMain', 'exit'],
  3: ['startSecret', 'baby', 'grassSoldier', 'drone', 'pond', 'friendD', 'ledgesSoldier', 'starMain', 'river', 'grassSoldiers2', 'parentC', 'exit'],
  4: ['start', 'flat', 'grassSoldier', 'pond', 'campIn', 'camp', 'campOut', 'starMain', 'grassSoldiers2', 'exit'],
  5: ['start', 'chase', 'ledges', 'grassSoldiers2', 'starMain', 'stampede', 'river', 'chase2', 'ledgesHigh', 'chase', 'portal'],
};
const SEGW = { start: 260, startSecret: 300, flat: 280, pond: 230, trees: 300, treesBonus: 300, friendA: 250, friendB: 250, friendD: 250, parentC: 260, baby: 240, hills: 320, grassTut: 360, grassSoldier: 320, grassSoldiers2: 400, ledges: 300, ledgesSoldier: 320, ledgesHigh: 330, starMain: 220, river: 330, jeep: 460, drone: 380, campIn: 150, camp: 960, campOut: 150, chase: 480, chase2: 430, stampede: 640, exit: 240, portal: 280 };
const SAFE = ['flat', 'pond', 'friendA', 'friendB', 'friendD', 'parentC', 'hills', 'starMain', 'trees', 'treesBonus', 'campIn', 'campOut', 'stampede', 'ledges', 'baby', 'exit', 'portal'];

export const gAt = (L, x) => L.gy[clamp(Math.round(x), 0, L.len)];
function flatten(L, x0, x1, y, blend = 24) {
  for (let i = Math.max(0, x0 - blend); i <= Math.min(L.len, x1 + blend); i++) {
    const d = i < x0 ? (x0 - i) / blend : i > x1 ? (i - x1) / blend : 0;
    const k = 1 - clamp(d, 0, 1), s = k * k * (3 - 2 * k);
    L.gy[i] = Math.round(lerp(L.gy[i], y, s));
  }
}
function hill(L, x0, w, h) { for (let i = 0; i <= w; i++) { const k = Math.sin((Math.PI * i) / w) ** 2; L.gy[x0 + i] -= Math.round(h * k); } }
function raise(L, x0, x1, dy) { for (let i = Math.round(x0); i < Math.round(x1); i++) L.gy[i] -= dy; }
function dig(L, x0, w, bottom, slope = 12) { for (let i = 0; i <= w; i++) { const e = Math.min(i, w - i), k = clamp(e / slope, 0, 1), s = k * k * (3 - 2 * k); L.gy[x0 + i] = Math.round(lerp(L.gy[x0 + i], bottom, s)); } }
function addWater(L, x0, w, y) {
  let a = x0, b = x0 + w;
  while (a < b && L.gy[a] <= y + 1) a++;
  while (b > a && L.gy[b] <= y + 1) b--;
  L.water.push({ x0: a - 1, x1: b + 1, y });
}
const coin = (L, x, y, big = false) => L.coins.push({ x: Math.round(x), y: Math.round(y), big, got: false });
function coinRow(L, x0, n, dx = 12, h = 12) { for (let i = 0; i < n; i++) { const x = x0 + i * dx; coin(L, x, (L.ocean ? 0 : gAt(L, x)) + (L.ocean ? 110 : -h)); } }
function coinArc(L, x0, x1, peak, n, yb) {
  const g0 = yb ?? gAt(L, x0) - 10, g1 = yb ?? gAt(L, x1) - 10;
  for (let i = 0; i < n; i++) { const t = i / (n - 1); coin(L, lerp(x0, x1, t), lerp(g0, g1, t) - peak * 4 * t * (1 - t)); }
}
function coinWave(L, x0, n, yc, amp = 14) { for (let i = 0; i < n; i++) coin(L, x0 + i * 13, yc + Math.sin(i * 0.7) * amp); }
const plat = (L, x, y, w, kind, flip = false) => L.plats.push({ x: Math.round(x), y: Math.round(y), w, kind, flip });
const hide = (L, x0, x1) => L.hides.push({ x0: Math.round(x0), x1: Math.round(x1) });
const enemy = (L, t, x, x0, x1, ex = {}) => L.enemies.push({ t, x: Math.round(x), x0: Math.round(x0), x1: Math.round(x1), ...ex });
const solT = (L, net) => (L.ocean ? 'diver' : L.hab === 'artico' ? (net ? 'soldNB' : 'soldN') : net ? 'soldB' : 'sold');
const star = (L, i, x, y) => L.stars.push({ i, x: Math.round(x), y: Math.round(y), got: false });
const deco = (L, k, x, y, ex = {}) => L.deco.push({ k, x: Math.round(x), y: Math.round(y), ...ex });

function food(L, x, y) {
  const H = HABITATS[L.hab];
  if (L.ocean) { L.foods.push({ k: 'alga', x: Math.round(x), y: gAt(L, x) - 2 }); return; }
  if (!H.comidas.length) return;
  const k = H.comidas[Math.floor(hash2(x, 3, L.seed) * H.comidas.length)];
  L.foods.push({ k, x: Math.round(x), y: Math.round(y ?? gAt(L, x) - (k === 'fruta' || k === 'acai' || k === 'frutinha' ? 10 : 2)), bush: y === undefined && (k === 'fruta' || k === 'acai' || k === 'frutinha') });
}
function prey(L, x) {
  const H = HABITATS[L.hab];
  if (L.ocean) { L.prey.push({ k: 'aguaviva', x: Math.round(x), y: 70 + hash2(x, 1, L.seed) * 60 }); return; }
  for (const k of H.presas) if (k !== 'peixe') L.prey.push({ k, x: Math.round(x + (k === 'gafanhoto' ? 40 : 0)) });
}
function bfly(L, x, n = 3) {
  for (let i = 0; i < n; i++) L.bflies.push({ x: Math.round(x + i * 26 - 26), y: L.ocean ? 100 + i * 8 : gAt(L, x) - 26 - i * 7 });
}
function friendSpot(L, x, w, idx, role) {
  const id = HABITATS[L.hab].amigos[idx];
  const A = AMIGOS[id];
  if (L.ocean) { L.friends.push({ id, idx, role, x: x + Math.round(w * 0.6), y: id === 'polvo' || id === 'cavalo' ? gAt(L, x + w * 0.6) - 6 : 96 }); return; }
  flatten(L, x + 10, x + w - 10, BASE - 2, 20);
  if (A.agua && role !== 'baby') {
    dig(L, x + 70, 140, BASE + 24, 14); addWater(L, x + 70, 140, BASE + 3);
    L.friends.push({ id, idx, role, x: x + 150, water: true });
    deco(L, 'reeds', x + 66, gAt(L, x + 66)); deco(L, 'reeds', x + 214, gAt(L, x + 214));
  } else L.friends.push({ id, idx, role, x: x + Math.round(w * 0.62) });
}

const SEG = {
  start(L, x, w) {
    if (L.ocean) { L.spawn = { x: x + 70, y: 100 }; coinWave(L, x + 120, 6, 100); return; }
    flatten(L, x, x + w, BASE - 2, 20);
    L.spawn = { x: x + 80, y: BASE - 2 };
    if (L.cap > 1) deco(L, 'den', x + 34, gAt(L, x + 34));
    coinRow(L, x + 130, 5);
  },
  startSecret(L, x, w, r) {
    SEG.start(L, x + 40, w - 40, r);
    if (L.ocean) { deco(L, 'rock', x + 30, gAt(L, x + 30), { s: 1.6 }); star(L, ESTRELAS_CAP[L.cap - 1][1], x + 26, gAt(L, x + 26) - 40); return; }
    flatten(L, x, x + 60, BASE - 2, 10);
    raise(L, x + 6, x + 52, 30);
    star(L, ESTRELAS_CAP[L.cap - 1][1], x + 28, gAt(L, x + 28) - 16);
    coinArc(L, x + 60, x + 110, 20, 4);
  },
  flat(L, x, w, r) {
    if (L.ocean) { coinWave(L, x + 40, 8, 80 + r() * 50); prey(L, x + w * 0.5); food(L, x + w * 0.3); food(L, x + w * 0.8); bags(L, x + w * 0.7, r); return; }
    if (r() < 0.5) coinRow(L, x + 50, 6); else coinArc(L, x + 40, x + 130, 30, 7);
    prey(L, x + w * 0.55); food(L, x + w * 0.35); food(L, x + w * 0.8);
    if (L.cap === 1) bfly(L, x + w * 0.7, 2);
  },
  pond(L, x, w, r) {
    if (L.ocean) { for (let i = 0; i < 8; i++) coin(L, x + w / 2, 150 - i * 14); deco(L, 'vent', x + w / 2, gAt(L, x + w / 2)); prey(L, x + 40); food(L, x + w - 40); return; }
    flatten(L, x + 10, x + w - 10, BASE - 1, 16);
    dig(L, x + 55, 120, BASE + 18, 14); addWater(L, x + 55, 120, BASE + 3);
    deco(L, 'reeds', x + 50, gAt(L, x + 50)); deco(L, 'reeds', x + 180, gAt(L, x + 180));
    if (L.hab === 'pantanal' || L.hab === 'amazonia') { deco(L, 'lily', x + 95, BASE + 3, { s: 1 }); deco(L, 'lily', x + 140, BASE + 3, { s: 2 }); }
    coinArc(L, x + 50, x + 180, 36, 8);
    if (L.hab === 'artico') { L.prey.push({ k: 'peixe', x: x + 100, pond: L.water.length - 1 }); L.prey.push({ k: 'peixe', x: x + 140, pond: L.water.length - 1 }); }
    food(L, x + 24); food(L, x + w - 20);
    if (L.cap === 1) bfly(L, x + 115, 2);
  },
  river(L, x, w, r) {
    if (L.ocean) {
      dig(L, x + 40, w - 80, 188, 18);
      coinArc(L, x + 50, x + w - 50, -50, 9, 120);
      L.enemies.push({ t: 'ghostnet', x: x + w / 2, y: 150, w: 36, h: 26 });
      L.marks.river = x + w - 20; return;
    }
    flatten(L, x, x + w, BASE - 2, 18);
    const wx = x + 40, ww = w - 80;
    dig(L, wx, ww, 190, 10); addWater(L, wx, ww, BASE + 4);
    const kind = { savana: 'stone', amazonia: 'log', artico: 'floe', pantanal: 'lily', bambu: 'stone' }[L.hab] || 'log';
    const n = 4, gap = ww / (n + 1);
    for (let i = 1; i <= n; i++) { const pw = kind === 'log' ? 30 : 24; const px = wx + gap * i - pw / 2; plat(L, px, BASE + 2 - (i % 2) * 6, pw, kind); coin(L, px + pw / 2, BASE - 14 - (i % 2) * 6); }
    L.marks.river = x + w - 24;
    deco(L, 'reeds', wx - 4, gAt(L, wx - 4)); deco(L, 'reeds', wx + ww + 4, gAt(L, wx + ww + 4));
  },
  trees(L, x, w, r, bonus = false) {
    if (L.ocean) {
      for (let k = 0; k < 6; k++) deco(L, 'coral', x + 30 + k * 45, gAt(L, x + 30 + k * 45), { seed: k });
      raise(L, x + 100, x + 200, 30);
      coinWave(L, x + 60, 12, 100, 20);
      if (bonus || L.cap === 1) star(L, ESTRELAS_CAP[L.cap - 1][1], x + 150, 48);
      bfly(L, x + 200, 3); return;
    }
    flatten(L, x + 10, x + w - 10, BASE - 2, 20);
    const t1 = platTree(L, x + 100, 3, r), t2 = platTree(L, x + 230, 2, r, true);
    for (const b of [...t1, ...t2]) {
      if (L.hab === 'amazonia') food(L, b.x + b.w * 0.5, b.y - 6);
      else { coin(L, b.x + b.w * 0.3, b.y - 8); coin(L, b.x + b.w * 0.7, b.y - 8); }
    }
    const top = t1[t1.length - 1];
    if (bonus || L.cap === 1) star(L, ESTRELAS_CAP[L.cap - 1][1], top.x + top.w / 2, top.y - 14);
    if (L.cap === 1) bfly(L, x + 170, 3);
  },
  treesBonus(L, x, w, r) { SEG.trees(L, x, w, r, true); },
  friendA(L, x, w) { friendSpot(L, x, w, 0, 'meet'); coinRow(L, x + 20, 4); },
  friendB(L, x, w) { friendSpot(L, x, w, 1, 'meet'); coinRow(L, x + 20, 4); },
  friendD(L, x, w) { friendSpot(L, x, w, 3, 'meet'); coinRow(L, x + 20, 4); },
  parentC(L, x, w) { friendSpot(L, x, w, 2, 'parent'); L.marks.parent = x + w * 0.6; },
  baby(L, x, w) {
    const id = HABITATS[L.hab].amigos[2];
    if (!L.ocean) flatten(L, x + 10, x + w - 10, BASE - 2, 20);
    L.friends.push({ id, idx: 2, role: 'baby', x: x + 150, y: L.ocean ? 120 : undefined });
    deco(L, 'bush', x + 170, gAt(L, x + 170)); coinRow(L, x + 30, 4);
  },
  hills(L, x, w, r) {
    if (L.ocean) { raise(L, x + 60, x + w - 60, 0); hill(L, x + 40, w - 80, 40); coinArc(L, x + 40, x + w - 40, 30, 9, gAt(L, x + w / 2) - 20); prey(L, x + w / 2); return; }
    const h = 24 + Math.round(r() * 10);
    hill(L, x + 30, w - 60, h);
    coinArc(L, x + 80, x + w - 80, 18, 7);
    food(L, x + w * 0.5); prey(L, x + w * 0.8);
  },
  grassTut(L, x, w) {
    if (L.ocean) { hide(L, x + 100, x + 260); enemy(L, 'diver', x + w - 70, x + 50, x + w - 30, { tut: 1, y: 110 }); L.hints.push({ x: x + 30, id: 'hide', text: 'Um mergulhador! Entre nas algas, aperte ↓ e fique parado para ele não te ver.' }); coinWave(L, x + 110, 10, 130, 8); return; }
    flatten(L, x + 10, x + w - 10, BASE - 2, 20);
    hide(L, x + 110, x + 270);
    enemy(L, solT(L), x + w - 60, x + 60, x + w - 30, { tut: 1 });
    L.hints.push({ x: x + 40, id: 'hide', text: 'Um soldado! Entre no capim alto, aperte ↓ para agachar e fique parado.' });
    coinRow(L, x + 130, 9, 14, 8);
  },
  grassSoldier(L, x, w) {
    if (L.ocean) { hide(L, x + 80, x + 230); enemy(L, 'diver', x + w - 60, x + 40, x + w - 20, { y: 100 }); coinWave(L, x + 60, 10, 120); return; }
    flatten(L, x + 10, x + w - 10, BASE - 2, 20);
    hide(L, x + 80, x + 230);
    enemy(L, solT(L), x + w - 60, x + 40, x + w - 20);
    coinRow(L, x + 90, 8, 16, 8);
  },
  grassSoldiers2(L, x, w, r) {
    if (L.ocean) { hide(L, x + 60, x + 170); hide(L, x + 240, x + 340); enemy(L, 'diver', x + 150, x + 20, x + 210, { y: 90 }); enemy(L, 'diver', x + 320, x + 200, x + w - 10, { net: 1, y: 130 }); coinWave(L, x + 40, 20, 110); return; }
    flatten(L, x + 10, x + w - 10, BASE - 2, 20);
    hide(L, x + 60, x + 170); hide(L, x + 240, x + 345);
    enemy(L, solT(L), x + 150, x + 20, x + 210);
    enemy(L, solT(L, true), x + 320, x + 200, x + w - 10);
    coinRow(L, x + 70, 7, 14, 8); coinRow(L, x + 250, 7, 14, 8);
    food(L, x + 200);
  },
  ledges(L, x, w, r, opt = {}) {
    if (L.ocean) {
      for (let k = 0; k < 3; k++) { const px = x + 60 + k * 80; raise(L, px, px + 30, 40 + k * 18); }
      coinWave(L, x + 40, 16, 70, 20); deco(L, 'kelp', x + 40, gAt(L, x + 40), { h: 70 });
      if (opt.soldier) enemy(L, 'diver', x + w / 2, x + 30, x + w - 30, { y: 70 });
      if (opt.high) star(L, ESTRELAS_CAP[L.cap - 1][1], x + 220, 46);
      return;
    }
    flatten(L, x + 10, x + w - 10, BASE - 2, 16);
    const st = opt.high ? 3 : 2, sh = 16;
    for (let k = 0; k < st; k++) raise(L, x + 40 + k * 36, x + w - 40 - k * 36, sh);
    const px0 = x + 40 + st * 36, px1 = x + w - 40 - st * 36, top = gAt(L, (px0 + px1) / 2);
    coinRow(L, px0 + 6, Math.max(2, Math.floor((px1 - px0 - 8) / 12)), 12, 10);
    coin(L, (px0 + px1) / 2, top - 44, true);
    if (opt.soldier) enemy(L, solT(L), (px0 + px1) / 2, px0 - 30, px1 + 30);
    if (opt.high) { plat(L, (px0 + px1) / 2 - 20, top - 36, 40, 'ledge'); star(L, ESTRELAS_CAP[L.cap - 1][1], (px0 + px1) / 2, top - 52); }
  },
  ledgesSoldier(L, x, w, r) { SEG.ledges(L, x, w, r, { soldier: true }); },
  ledgesHigh(L, x, w, r) { SEG.ledges(L, x, w, r, { high: true }); },
  starMain(L, x, w) {
    const i = ESTRELAS_CAP[L.cap - 1][0];
    if (L.ocean) { raise(L, x + 70, x + 150, 50); deco(L, 'arch', x + 110, gAt(L, x + 110)); star(L, i, x + 110, gAt(L, x + 110) - 26); L.marks.star = x + 110; return; }
    flatten(L, x + 10, x + w - 10, BASE - 2, 16);
    raise(L, x + 90, x + 134, 22);
    star(L, i, x + 112, gAt(L, x + 112) - 18);
    L.marks.star = x + 112;
    coinArc(L, x + 40, x + 90, 20, 4);
  },
  jeep(L, x, w) {
    if (L.ocean) { enemy(L, 'boat', x + w / 2, x + 20, x + w - 20); hide(L, x + 120, x + 190); hide(L, x + 300, x + 370); coinWave(L, x + 30, 30, 120, 10); return; }
    flatten(L, x, x + w, BASE - 1, 20);
    enemy(L, L.hab === 'artico' ? 'jipeN' : 'jipe', x + w - 40, x + 20, x + w - 20);
    hide(L, x + 120, x + 185); hide(L, x + 300, x + 365);
    coinRow(L, x + 30, 30, 13, 10);
  },
  drone(L, x, w) {
    if (L.ocean) { enemy(L, 'drone', x + w / 2, x + 30, x + w - 30, { y: 70 }); hide(L, x + 100, x + 170); hide(L, x + 240, x + 310); coinWave(L, x + 40, 22, 120, 16); return; }
    flatten(L, x + 10, x + w - 10, BASE - 2, 20);
    enemy(L, 'drone', x + w / 2, x + 30, x + w - 30, { y: 70 });
    hide(L, x + 100, x + 170); hide(L, x + 240, x + 310);
    deco(L, 'tree', x + 135, gAt(L, x + 135)); deco(L, 'tree', x + 275, gAt(L, x + 275));
    coinRow(L, x + 40, 24, 13, 10);
  },
  campIn(L, x, w) {
    if (!L.ocean) flatten(L, x, x + w, BASE - 1, 20);
    deco(L, 'fence', x + 30, gAt(L, x + 30)); deco(L, 'warn', x + 90, gAt(L, x + 90));
    L.hints.push({ x: x + 20, id: 'camp', text: 'O acampamento do Projeto Gaiola! Abra as jaulas com AÇÃO (E) quando nenhum soldado estiver olhando.' });
    L.lamps.push({ x: x + 60, y: gAt(L, x + 60) - 48 });
  },
  camp(L, x, w, r) {
    const g = BASE - 1;
    if (!L.ocean) flatten(L, x, x + w, g, 10);
    const gyc = (px) => gAt(L, px);
    if (L.ocean) { for (const tx of [120, 520]) { deco(L, 'crates', x + tx, gyc(x + tx), { n: 2 }); deco(L, 'crates', x + tx + 26, gyc(x + tx + 26), { n: 1 }); } }
    else { deco(L, 'tent', x + 120, gyc(x + 120), { seed: 0 }); deco(L, 'tent', x + 520, gyc(x + 520), { seed: 1 }); deco(L, 'truck', x + 430, gyc(x + 430)); }
    deco(L, 'sign', x + 40, gyc(x + 40));
    for (const lx of [80, 340, 600, 880]) { deco(L, 'lamp', x + lx, gyc(x + lx)); L.lamps.push({ x: x + lx, y: gyc(x + lx) - 48 }); }
    for (const bx of [200, 640, 820]) deco(L, 'barrel', x + bx, gyc(x + bx));
    // pilha de caixas com a estrela bônus
    const cx = x + 700;
    deco(L, 'crates', cx, gyc(cx), { n: 2 }); deco(L, 'crates', cx + 26, gyc(cx + 26), { n: 3 });
    plat(L, cx - 8, gyc(cx) - 28, 16, 'crate'); plat(L, cx + 18, gyc(cx) - 42, 16, 'crate');
    star(L, ESTRELAS_CAP[L.cap - 1][1], cx + 26, gyc(cx) - 58);
    deco(L, 'crates', x + 268, gyc(x + 268), { n: 1 }); plat(L, x + 260, gyc(x + 268) - 14, 16, 'crate');
    const H = HABITATS[L.hab];
    L.cages.push({ x: x + 300, friend: H.amigos[0] }, { x: x + 770, friend: H.amigos[1] });
    const R = RESGATADOS[L.hab];
    L.cages.push({ x: x + 175, sp: R[0] }, { x: x + 590, sp: R[1] });
    hide(L, x + 228, x + 290); hide(L, x + 460, x + 505);
    enemy(L, solT(L), x + 60, x + 30, x + 330);
    enemy(L, solT(L, true), x + 400, x + 340, x + 600);
    enemy(L, solT(L), x + 800, x + 620, x + 930);
    enemy(L, L.ocean ? 'diver' : 'soldC', x + 480, x + 420, x + 580, { y: 120 });
    if (L.ocean) enemy(L, 'boat', x + 480, x + 100, x + 880);
    coinRow(L, x + 140, 6, 14, 8); coinRow(L, x + 540, 6, 14, 8);
    L.marks.camp = x + 300;
  },
  campOut(L, x, w) {
    if (!L.ocean) flatten(L, x, x + w, BASE - 1, 20);
    deco(L, 'fence', x + 90, gAt(L, x + 90));
    L.lamps.push({ x: x + 60, y: gAt(L, x + 60) - 48 });
    coinRow(L, x + 20, 4);
  },
  chase(L, x, w, r, two = false) {
    if (L.ocean) { coinWave(L, x + 20, 30, 110, 22); enemy(L, 'diver', x + w * 0.6, x + w * 0.3, x + w - 10, { y: 120 }); if (two) enemy(L, 'boat', x + w / 2, x + 20, x + w - 20); return; }
    for (let k = 0; k < 3; k++) { const px = x + 80 + k * 130 + Math.round(r() * 20); raise(L, px, px + 18 + Math.round(r() * 10), 12); coin(L, px + 12, gAt(L, px + 10) - 26); }
    coinRow(L, x + 20, 4);
    enemy(L, solT(L), x + w * 0.7, x + w * 0.4, x + w - 10);
    if (two) enemy(L, L.hab === 'artico' ? 'jipeN' : 'jipe', x + w - 40, x + 20, x + w - 20);
    hide(L, x + w * 0.45, x + w * 0.45 + 60);
  },
  chase2(L, x, w, r) { SEG.chase(L, x, w, r, true); },
  stampede(L, x, w) {
    if (!L.ocean) flatten(L, x, x + w, BASE - 2, 20);
    L.events.push({ x: x + 70, type: 'stampede' });
    enemy(L, solT(L), x + 300, x + 220, x + 380); enemy(L, solT(L, true), x + 430, x + 360, x + 520); enemy(L, solT(L), x + 560, x + 480, x + 620);
    coinRow(L, x + 100, 30, 16, 10);
  },
  exit(L, x, w) {
    if (!L.ocean) flatten(L, x, x + w, BASE - 2, 20);
    L.exit = { x: x + w - 90 };
    deco(L, 'den', x + w - 90, gAt(L, x + w - 90), { exit: 1 });
    coinRow(L, x + 30, 5);
  },
  portal(L, x, w) {
    if (!L.ocean) flatten(L, x, x + w, BASE - 2, 20);
    L.exit = { x: x + w - 110, portal: true };
    coinRow(L, x + 30, 8);
  },
};
function bags(L, x, r) { if (r() < 0.8) L.prey.push({ k: 'sacola', x: Math.round(x), y: 60 + r() * 70 }); }
function platTree(L, cx, n, r, flip = false) {
  const g = gAt(L, cx);
  const tops = [];
  for (let i = 0; i < n; i++) {
    const y = g - 30 * (i + 1);
    const side = (i + (flip ? 1 : 0)) % 2 ? 1 : -1;
    const w = 34 + Math.round(r() * 8);
    const px = side > 0 ? cx + 4 : cx - 4 - w;
    plat(L, px, y, w, 'limb', side < 0);
    tops.push({ x: px, y, w, side });
  }
  deco(L, 'trunk', cx, g, { h: g - tops[tops.length - 1].y + 14, seed: Math.round(r() * 9) });
  return tops;
}

export function buildLevel(hab, cap, seed) {
  const L = { hab, cap, seed, ocean: hab === 'oceano', plats: [], water: [], hides: [], checkpoints: [], coins: [], foods: [], stars: [], friends: [], enemies: [], prey: [], bflies: [], hints: [], events: [], lamps: [], deco: [], cages: [], marks: {}, segs: [] };
  const r = rng(seed * 2654435761 + cap * 97);
  let x = 0;
  for (const s of PLAN[cap]) { L.segs.push({ type: s, x, w: SEGW[s] }); x += SEGW[s]; }
  L.len = x;
  L.gy = new Int16Array(L.len + 2);
  for (let i = 0; i <= L.len + 1; i++) L.gy[i] = L.ocean ? Math.round(170 + (fbm(i / 70, seed) - 0.5) * 22) : Math.round(BASE - 1 + (fbm(i / 90, seed) - 0.5) * 9);
  if (L.ocean) L.water.push({ x0: -50, x1: L.len + 50, y: SURF, sea: true });
  let lastCP = 0;
  for (const s of L.segs) {
    if (s.x - lastCP > 640 && SAFE.includes(s.type)) { L.checkpoints.push({ x: s.x + 22, on: false }); lastCP = s.x; }
    SEG[s.type](L, s.x, s.w, r);
  }
  for (const c of L.checkpoints) c.y = L.ocean ? gAt(L, c.x) : gAt(L, c.x);
  // margens da água nunca abaixo da superfície
  if (!L.ocean) for (const wb of L.water) { for (const e of [wb.x0, wb.x1]) { const i = clamp(e, 0, L.len); if (L.gy[i] > wb.y) L.gy[i] = wb.y; } }
  scatter(L, r);
  paint(L);
  return L;
}

// ---------- decoração espalhada ----------
function inWater(L, x) { for (const w of L.water) if (!w.sea && x > w.x0 - 6 && x < w.x1 + 6) return true; return false; }
function scatter(L, r) {
  const h = L.hab;
  const big = { savana: 300, amazonia: 150, artico: 230, pantanal: 220, bambu: 120, oceano: 110 }[h];
  for (let x = 40 + r() * 80; x < L.len - 20; x += big * (0.6 + r() * 0.8)) {
    if (inWater(L, x)) continue;
    const g = gAt(L, x);
    const k = r();
    if (h === 'savana') deco(L, k < 0.75 ? 'acacia' : 'termite', x, g, { seed: Math.floor(r() * 6), back: 1 });
    else if (h === 'amazonia') deco(L, k < 0.6 ? 'bigtree' : 'palm', x, g, { seed: Math.floor(r() * 6), back: 1 });
    else if (h === 'artico') deco(L, k < 0.6 ? 'ice' : 'snow', x, g, { seed: Math.floor(r() * 6), back: 1 });
    else if (h === 'pantanal') deco(L, k < 0.45 ? 'ipe' : k < 0.8 ? 'caranda' : 'termite', x, g, { seed: Math.floor(r() * 6), back: 1 });
    else if (h === 'bambu') deco(L, k < 0.7 ? 'bamboo' : 'blossom', x, g, { seed: Math.floor(r() * 6), back: 1 });
    else deco(L, k < 0.5 ? 'kelp' : 'coral', x, g, { seed: Math.floor(r() * 8), back: 1, h: 50 + r() * 50 });
  }
  for (let x = 20 + r() * 40; x < L.len - 10; x += 26 + r() * 60) {
    if (inWater(L, x)) continue;
    const g = gAt(L, x), k = r();
    if (h === 'oceano') deco(L, k < 0.4 ? 'anemone' : k < 0.7 ? 'rock' : 'coral', x, g, { seed: Math.floor(r() * 9), s: 0.6 + r() * 0.5 });
    else deco(L, k < 0.45 ? 'tuft' : k < 0.65 ? 'flowers' : k < 0.85 ? 'bush' : 'rock', x, g, { seed: Math.floor(r() * 9), s: 0.5 + r() * 0.5 });
  }
  for (const f of L.foods) if (f.bush) deco(L, 'bush', f.x, gAt(L, f.x), { seed: 3, w: 20, first: 1 });
}

// ---------- pintura ----------
function paint(L) {
  const W = L.len + 1, H = WH - Y0, P = D.PAL[L.hab];
  const back = document.createElement('canvas'); back.width = W; back.height = H;
  const bx = back.getContext('2d');
  const front = document.createElement('canvas'); front.width = W; front.height = WH - FY0;
  const fx = front.getContext('2d');
  const put = (s, x, y, flip) => D.put(bx, s, x, y - Y0, flip);
  // 1. decoração de fundo (atrás do chão)
  const spr = (d) => {
    const s = d.seed || 0;
    switch (d.k) {
      case 'acacia': return D.acacia(s % 3);
      case 'termite': return D.termite(s);
      case 'bigtree': return D.bigTree(s % 3, L.hab, 96 + (s % 3) * 14);
      case 'palm': return D.palm(s % 3, 64 + (s % 3) * 8);
      case 'caranda': return D.palm(s % 3 + 5, 50 + (s % 2) * 10, 'caranda');
      case 'ice': return D.iceBlock(s % 4, 22 + (s % 3) * 8, 16 + (s % 2) * 10);
      case 'snow': return D.snowMound(s % 3, 36 + (s % 3) * 8);
      case 'ipe': return D.ipe(s % 3, s % 2 ? 0xffc93a : 0xff8ad0);
      case 'bamboo': return D.bamboo(s % 4, 80 + (s % 3) * 20);
      case 'blossom': return D.blossom(s % 3);
      case 'kelp': return D.kelp(s % 5, Math.round((d.h || 60) / 10) * 10);
      case 'coral': return D.coral(s % 6);
      case 'anemone': return D.anemone(s % 3);
      case 'tuft': return D.tuft(L.hab, s % 5);
      case 'flowers': return D.flowers(L.hab, s % 5);
      case 'bush': return D.bush(L.hab, s % 4, d.w || 16 + (s % 3) * 4);
      case 'rock': return D.rock(L.hab, s % 4, Math.round((d.s || 1) * 4) / 4);
      case 'reeds': return D.reeds(s % 3);
      case 'trunk': return D.trunk(L.hab, Math.round(d.h), s);
      case 'tree': return L.hab === 'savana' ? D.acacia(1) : L.hab === 'bambu' ? D.blossom(1) : L.hab === 'pantanal' ? D.ipe(1) : L.hab === 'artico' ? D.iceBlock(2, 30, 28) : D.bigTree(1, L.hab, 90);
      case 'den': return d.exit && L.cap === 5 ? null : D.den(L.hab);
      case 'tent': return D.tent(s);
      case 'lamp': return D.lamp();
      case 'barrel': return D.barrel();
      case 'fence': return D.fence(48);
      case 'warn': return D.warnSign();
      case 'sign': return D.sign('PROJETO GAIOLA');
      case 'arch': return D.den('oceano');
      case 'vent': return D.rock('oceano', 1, 1);
      default: return null;
    }
  };
  const backs = L.deco.filter((d) => d.back), mids = L.deco.filter((d) => !d.back && d.k !== 'lily' && d.k !== 'crates' && d.k !== 'truck');
  for (const d of backs) { const s = spr(d); if (s) put(s, d.x, d.y + 2); }
  for (const d of mids.filter((d) => d.k === 'trunk')) { const s = spr(d); if (s) put(s, d.x, d.y + 2); }
  // 2. chão
  const gcv = document.createElement('canvas'); gcv.width = W; gcv.height = H;
  const gctx = gcv.getContext('2d'); const img = gctx.createImageData(W, H); const px = img.data;
  const set = (x, y, c) => { const o = ((y - Y0) * W + x) * 4; px[o] = (c >> 16) & 255; px[o + 1] = (c >> 8) & 255; px[o + 2] = c & 255; px[o + 3] = 255; };
  const snow = L.hab === 'artico', sand = L.ocean;
  const faceCol = snow ? 0x9ac0e4 : sand ? 0x8a7a8a : mix(P.rock, P.dirt, 0.35);
  const wAt = (x) => { for (const w of L.water) if (!w.sea && x >= w.x0 && x <= w.x1) return w; return null; };
  for (let x = 0; x < W; x++) {
    const top = L.gy[x], wb = wAt(x);
    for (let y = Math.max(Y0, top); y < WH; y++) {
      const d = y - top;
      let fd = 9;
      for (let k = 1; k <= 4 && fd === 9; k++) if ((x - k >= 0 && L.gy[x - k] > y) || (x + k < W && L.gy[x + k] > y)) fd = k;
      let c;
      if (wb && top > wb.y) c = d < 2 ? mix(P.dirt2, 0x3a5a4a, 0.4) : mix(P.deep, 0x1a2a2a, 0.3);
      else if (fd <= 4 && d > 0) {
        c = fd === 1 ? mix(faceCol, INK, 0.5) : fd === 2 ? hi(faceCol, 0.12) : faceCol;
        if (hash2(x, y, 5) < 0.1) c = mix(c, INK, 0.18);
      } else if (d === 0) c = P.top;
      else if (d < 3) c = P.grass;
      else if (d === 3) c = (x + y) & 1 ? P.grass2 : P.grass;
      else if (d === 4) c = P.grass2;
      else if (d === 5) c = (x + y) & 1 ? P.dirt : P.grass2;
      else if (y < BASE + 24 || d < 8) {
        const band = Math.floor((y + fbm(x / 23, 4) * 8) / 6) % 4;
        c = band === 0 ? P.dirt2 : P.dirt;
        if (hash2(x, y, 7) < 0.018) c = mix(P.rock, 0xffffff, 0.1);
        else if (hash2(x, y, 8) < 0.02) c = P.dirt2;
      } else c = y < BASE + 28 && (x + y) & 1 ? P.dirt2 : P.deep;
      if (snow && d > 0 && d < 3 && fd > 4) c = mix(P.grass, 0xd8e8f8, 0.3);
      set(x, y, c);
    }
    // folhinhas e detalhes acima do chão
    if (!wb || top <= wb.y) {
      const hsh = hash2(x, 1, L.seed);
      if (!sand && !snow && hsh < 0.4 && top - 1 >= Y0) { set(x, top - 1, hsh < 0.2 ? P.grass : P.top); if (hsh < 0.08 && top - 2 >= Y0) set(x, top - 2, P.grass); }
      if (snow && hsh < 0.05 && top - 1 >= Y0) set(x, top - 1, 0xffffff);
      if (sand && hsh < 0.03) set(x, top, 0xf4b0a0);
    }
  }
  gctx.putImageData(img, 0, 0);
  bx.drawImage(gcv, 0, 0);
  // 3. plataformas
  for (const p of L.plats) {
    if (p.kind === 'crate') continue;
    const s = D.platSprite(p.kind, p.w, L.hab, p.x % 7);
    if (p.flip) D.put(bx, s, p.x + p.w, p.y - Y0, true); else D.put(bx, s, p.x, p.y - Y0);
  }
  // 4. objetos do meio
  for (const d of mids.filter((d) => d.k !== 'trunk')) { const s = spr(d); if (s) put(s, d.x, d.y + (d.k === 'den' || d.k === 'arch' ? 1 : 2)); }
  for (const d of L.deco.filter((d) => d.k === 'crates')) for (let i = 0; i < d.n; i++) put(D.crate(i), d.x, d.y + 2 - i * 14);
  for (const d of L.deco.filter((d) => d.k === 'lily')) put(D.waterLily(d.s), d.x, d.y + 1);
  for (const d of L.deco.filter((d) => d.k === 'truck')) { const st = spriteSet('caminhao'); bx.drawImage(frameOf(st, 'idle', 0), d.x - st.ax, d.y + 1 - Y0 - st.ay); }
  for (const f of L.foods) if (f.bush) { /* arbusto já desenhado */ }
  // 5. camada da frente: esconderijos
  for (const hz of L.hides) paintHide(L, fx, hz);
  L.back = back; L.front = front;
}
function paintHide(L, fx, hz) {
  const P = D.PAL[L.hab];
  const r = rng(hz.x0 * 13 + 7);
  const toF = (y) => y - FY0;
  if (L.hab === 'savana' || L.hab === 'pantanal') {
    const cols = L.hab === 'savana' ? [0xd8c056, 0xc4ac46, 0xa8943a, 0xe8d47a] : [0x8ac046, 0x6aa03a, 0x5a8a30, 0xb4da66];
    for (let x = hz.x0 - 6; x <= hz.x1 + 6; x += 1) {
      const edge = Math.min(x - (hz.x0 - 6), hz.x1 + 6 - x);
      const n = edge < 10 ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const g = gAt(L, x), h = (edge < 10 ? 10 + edge : 20) + r() * 8, lean = (r() - 0.5) * 6;
        const c = cols[Math.floor(r() * 3)];
        for (let i = 0; i < h; i++) { const yy = g - i, xx = Math.round(x + lean * (i / h) * (i / h)); fx.fillStyle = css(i > h - 3 ? cols[3] : c); fx.fillRect(xx, toF(yy), 1, 1); }
      }
    }
  } else if (L.hab === 'amazonia') {
    for (let x = hz.x0; x <= hz.x1; x += 9 + r() * 5) D.put(fx, D.fern(Math.floor(r() * 4)), x, toF(gAt(L, x) + 3));
    for (let x = hz.x0 + 5; x <= hz.x1; x += 14) D.put(fx, D.bush('amazonia', Math.floor(r() * 4), 18), x, toF(gAt(L, x) + 2));
  } else if (L.hab === 'artico') {
    for (let x = hz.x0 + 6; x <= hz.x1 - 4; x += 16 + r() * 6) D.put(fx, D.snowMound(Math.floor(r() * 3), 30), x, toF(gAt(L, x) + 3));
  } else if (L.hab === 'bambu') {
    for (let x = hz.x0 + 4; x <= hz.x1; x += 10 + r() * 4) D.put(fx, D.bush('bambu', Math.floor(r() * 4), 22 + Math.floor(r() * 3) * 2), x, toF(gAt(L, x) + 3));
  } else if (L.ocean) {
    for (let x = hz.x0 + 3; x <= hz.x1; x += 7 + r() * 5) D.put(fx, D.kelp(Math.floor(r() * 5), 60 + Math.floor(r() * 4) * 10), x, toF(gAt(L, x) + 3));
  }
  void P;
}

// ---------- consultas ----------
export function waterAt(L, x, y) {
  for (const w of L.water) if (x >= w.x0 && x <= w.x1 && y > w.y) return w;
  return null;
}
export function waterBody(L, x) { for (const w of L.water) if (x >= w.x0 && x <= w.x1) return w; return null; }
export function inHide(L, x) { for (const h of L.hides) if (x >= h.x0 && x <= h.x1) return h; return null; }
export function nearWater(L, x, y, d = 14) {
  for (const w of L.water) if (x >= w.x0 - d && x <= w.x1 + d && Math.abs(y - w.y) < 26) return w;
  return null;
}
export function hiT(c) { return hi(c, 0.2); }
