// Gerador procedural de sprites: animais (quadrúpedes, aves, tartaruga, bichos do mar),
// pessoas (soldados, mergulhador, criança), veículos e itens. Tudo em pixel art.
import { PB, TG } from './pixel.js';
import { hx as hex, mix, hash2, TAU, rng } from './util.js';

const AS = [0.6, 0.8, 1], AH = [0.86, 0.93, 1], AL = [0.6, 0.82, 1];
const INK = 0x140c1c;
const dk = (c, t = 0.22) => mix(c, INK, t);

export const SP = {
  // quadrúpedes
  onca: { k: 'q', bl: 11, bh: 5, ll: 7, lw: 2.6, hr: 4.6, hx: 0.5, st: 'cat', sl: 2.2, sh: 1.7, ear: 'round', es: 1.5, tl: 12, tw: 2.2, tc: 1.0, tt: 'tip', haunch: 1, iris: 1, pat: 'ros', c: { b: '#e9a238', u: '#fbe9c6', p: '#3b2414', s: '#f8e2bb', n: '#6b3526', e: '#f2d34a', f: '#d6922f' } },
  leao: { k: 'q', bl: 12.5, bh: 5.6, ll: 8.5, lw: 2.8, hr: 4.8, hx: 0.5, hy: -0.5, st: 'cat', sl: 2.6, sh: 2, ear: 'round', es: 1.4, tl: 12, tw: 1.6, tc: 0.6, ta: -0.15, tt: 'tuft', haunch: 1, mane: 1, iris: 1, c: { b: '#d9a556', u: '#f1dcab', p: '#6b3a17', s: '#efdcb0', n: '#4a2a1c', e: '#c89a2a', f: '#c48f45', x: '#8a4a1c' } },
  bufalo: { k: 'q', bl: 13, bh: 7, ll: 7, lw: 3.6, hr: 4.4, hx: 0.5, hy: 3, st: 'bull', sl: 2.2, sh: 2.3, ear: 'side', es: 1.8, tl: 8, tw: 1.3, tc: 0.2, ta: -0.3, tt: 'tuft', hump: 1, horns: 1, hoof: '#1d1714', c: { b: '#4a3e38', u: '#554841', p: '#241d1a', s: '#2e2624', n: '#151010', e: '#110c0c', f: '#2e2624', x: '#c9bfae' } },
  zebra: { k: 'q', bl: 11, bh: 5.4, ll: 10, lw: 2.4, hr: 3.2, st: 'horse', sl: 3.6, sh: 1.9, ear: 'tall', es: 2.8, neck: { l: 7, w: 4.5, a: -1.0 }, tl: 8, tw: 1.2, tc: 0.1, ta: -0.4, tt: 'tuft', hoof: '#1d1d22', maneS: 1, pat: 'zebra', c: { b: '#f5f3ee', u: '#ffffff', p: '#1e1e26', s: '#2b2830', n: '#111111', e: '#111111', f: '#f5f3ee', x: '#1e1e26' } },
  elefante: { k: 'q', bl: 16, bh: 10, ll: 10, lw: 6, hr: 7, hx: -2, hy: -1, st: 'trunk', sl: 11, sh: 2, ear: 'ele', es: 7, tl: 7, tw: 1.2, tc: 0.1, ta: -0.5, tt: 'tuft', tusks: 1, hoof: '#6a666c', box: [120, 96], c: { b: '#918d94', u: '#827e86', p: '#5f5b62', s: '#918d94', n: '#444444', e: '#1c1a1e', f: '#7a767e', x: '#f3ead2' } },
  ursopolar: { k: 'q', bl: 13, bh: 7, ll: 7, lw: 4.4, hr: 5, hx: 1.5, hy: 1.2, st: 'bear', sl: 3.6, sh: 2.3, ear: 'round', es: 1.3, tl: 2, tw: 2, tt: 'none', hump: 0.6, c: { b: '#f2efe6', u: '#e2dccb', p: '#c9c1ad', s: '#eee8d8', n: '#1d1a1e', e: '#1d1a1e', f: '#d8d0bd' } },
  capivara: { k: 'q', bl: 10, bh: 6, ll: 4.5, lw: 3, hr: 4.4, hx: 2.4, hy: -0.4, st: 'blunt', sl: 2.6, sh: 3.2, ear: 'small', es: 1.3, tl: 0, pat: 'fur', c: { b: '#9c6b41', u: '#b98b5f', p: '#7a5232', s: '#7f5636', n: '#3b2616', e: '#22160e', f: '#6a4428' } },
  panda: { k: 'q', bl: 12, bh: 7, ll: 6, lw: 4.4, hr: 5.6, hx: 1.2, st: 'bear', sl: 2.4, sh: 2, ear: 'round', es: 2, tl: 2, tw: 2, tt: 'none', pat: 'panda', c: { b: '#f4f1ea', u: '#ebe6dc', p: '#232127', s: '#f4f1ea', n: '#232127', e: '#111111', f: '#232127' } },
  raposa: { k: 'q', bl: 8, bh: 4, ll: 5.5, lw: 2, hr: 3.5, st: 'fox', sl: 3, sh: 1.5, ear: 'pointy', es: 2.6, tl: 9, tw: 4.2, tc: 0.5, ta: 0.3, tt: 'bushy', haunch: 1, c: { b: '#f6f8fc', u: '#ffffff', p: '#d8dfe8', s: '#eef2f8', n: '#26222a', e: '#26222a', f: '#e3e8f0' } },
  rena: { k: 'q', bl: 11, bh: 5.4, ll: 11, lw: 2.4, hr: 3.4, st: 'deer', sl: 3.2, sh: 1.7, ear: 'tall', es: 2.4, neck: { l: 5, w: 4.8, a: -0.8 }, tl: 3, tw: 2, ta: 0.8, tt: 'none', antlers: 1, hoof: '#2a2420', c: { b: '#8b6a4b', u: '#e8e0d0', p: '#5a4230', s: '#6a5038', n: '#2a1e18', e: '#1a1410', f: '#8b6a4b', x: '#e0cfae' } },
  tamandua: { k: 'q', bl: 13, bh: 5.4, ll: 7, lw: 3, hr: 3.2, hx: 1, hy: 1.5, st: 'tube', sl: 9, sh: 1.3, ear: 'small', es: 1, tl: 12, tw: 7, tc: 0.25, ta: 0.25, tt: 'fan', pat: 'band', claws: 1, c: { b: '#7f6c5a', u: '#e3dacb', p: '#1f1b19', s: '#6a594a', n: '#1f1b19', e: '#111111', f: '#4a3e34' } },
  ariranha: { k: 'q', bl: 12, bh: 3.8, ll: 4, lw: 2.4, hr: 3.4, hx: 1, hy: 0.5, st: 'otter', sl: 2, sh: 1.6, ear: 'small', es: 0.8, tl: 11, tw: 3.4, tc: -0.1, ta: 0.55, tt: 'none', c: { b: '#4b3427', u: '#eadab9', p: '#3a271d', s: '#5a4233', n: '#1a120d', e: '#100a08', f: '#3d2a20' } },
  pandav: { k: 'q', bl: 8.5, bh: 4.5, ll: 5, lw: 2.6, hr: 4, st: 'fox', sl: 2, sh: 1.6, ear: 'pointy', es: 2, tl: 10, tw: 3.8, tc: 0.35, ta: 0.25, tt: 'ring', pat: 'redpanda', c: { b: '#c9562b', u: '#2a1a16', p: '#7a2e14', s: '#f6efe6', n: '#1a1010', e: '#1a1010', f: '#2a1a16', x: '#f6efe6' } },
  tigre: { k: 'q', bl: 12.5, bh: 5.6, ll: 8, lw: 2.8, hr: 5, st: 'cat', sl: 2.4, sh: 1.9, ear: 'round', es: 1.5, tl: 13, tw: 2.2, tc: 0.8, tt: 'tip', haunch: 1, iris: 1, pat: 'stripe', c: { b: '#ea7a2b', u: '#faf2e2', p: '#1d1512', s: '#faf2e2', n: '#5a2a22', e: '#e8c43a', f: '#d86a22' } },
  macaco: { k: 'q', bl: 6, bh: 4.4, ll: 6, lw: 2, hr: 3.6, hx: 1, hy: -1.5, st: 'ape', sl: 1.2, sh: 1.5, ear: 'side', es: 1.2, tl: 13, tw: 1.5, tc: 2.2, ta: 0.9, tt: 'none', tilt: -0.3, face: 1, cap: 1, c: { b: '#6b4a33', u: '#c8a06e', p: '#2a1a12', s: '#e7c8a0', n: '#5a3a28', e: '#140c08', f: '#4a3020', x: '#2a1a12' } },
  preguica: { k: 'q', bl: 8, bh: 5, ll: 7, lw: 2.4, hr: 3.8, hx: 1, hy: -0.5, st: 'ape', sl: 1.2, sh: 1.4, ear: 'none', tl: 0, mask: 1, claws: 1, tilt: -0.1, c: { b: '#9b8b73', u: '#b9a98f', p: '#3a2a1e', s: '#ead9bb', n: '#2a1e16', e: '#120c08', f: '#6a5a46', x: '#5a4a36' } },
  macacod: { k: 'q', bl: 6.5, bh: 4.8, ll: 6, lw: 2.2, hr: 3.7, hx: 1, hy: -1.5, st: 'ape', sl: 1.2, sh: 1.5, ear: 'side', es: 1, tl: 12, tw: 2.2, tc: 0.7, ta: 0.1, tt: 'none', tilt: -0.25, face: 1, c: { b: '#e7a03c', u: '#f3c878', p: '#b8701e', s: '#8ab6ea', n: '#4a6a9a', e: '#140c08', f: '#c8802a', x: '#f3c878' } },
  jacare: { k: 'q', bl: 13, bh: 3.4, ll: 3.4, lw: 2.3, hr: 3, hy: 0.8, st: 'croc', sl: 9, sh: 1.6, ear: 'none', tl: 16, tw: 5, tc: 0, ta: 0.95, tt: 'none', pat: 'scutes', splay: 1, c: { b: '#5b6b39', u: '#cbc38c', p: '#3a4424', s: '#5b6b39', n: '#2a3018', e: '#e8d040', f: '#4a5830' } },
  prea: { k: 'q', bl: 4, bh: 2.6, ll: 2.2, lw: 1.6, hr: 2.4, hx: 1, st: 'blunt', sl: 1, sh: 1.2, ear: 'small', es: 0.8, tl: 0, c: { b: '#8a6a4a', u: '#c8a880', p: '#6a4a30', s: '#7a5a3c', n: '#2a1a10', e: '#120a06', f: '#6a4a30' } },
  // aves
  arara: { k: 'b', rx: 5, ry: 3.8, hr: 3.3, beak: 'hook', bk: 3.2, tl: 12, tw: 2.6, wl: 9, leg: 2.6, ring: 1, c: { b: '#2e55dc', w: '#2443bc', t: '#1f3aa8', h: '#3560e6', k: '#1b1a22', k2: '#26252e', e: '#111111', r: '#ffd400', l: '#3a3a44', u: '#2a4fd0' } },
  tucano: { k: 'b', rx: 5, ry: 4, hr: 3.2, beak: 'big', bk: 8, tl: 5, tw: 2.6, wl: 8, leg: 2.4, throat: 1, c: { b: '#18181c', w: '#121216', t: '#121216', h: '#18181c', k: '#ff8a1e', k2: '#ffd23a', e: '#111111', r: '#4fa0e8', l: '#4a5a8a', u: '#ffffff' } },
  coruja: { k: 'b', rx: 5, ry: 5.4, hr: 4.2, beak: 'short', bk: 1.4, tl: 3, tw: 3, wl: 9, leg: 2, owl: 1, stand: -0.12, pat: 'specks', c: { b: '#f4f4ef', w: '#ecece4', t: '#e8e8e0', h: '#f4f4ef', k: '#3a3a3a', k2: '#3a3a3a', e: '#ffd23a', r: '#ffffff', l: '#f4f4ef', u: '#ffffff', p: '#2b2b32' } },
  tuiuiu: { k: 'b', rx: 6, ry: 4.4, hr: 2.7, beak: 'long', bk: 8, tl: 3, tw: 3, wl: 11, leg: 12, neck: 7, stand: -0.2, collar: 1, c: { b: '#ffffff', w: '#f2f2f2', t: '#202020', h: '#151515', k: '#151515', k2: '#151515', e: '#e8e8e8', r: '#d8282a', l: '#151515', u: '#ffffff', nk: '#151515' } },
  grou: { k: 'b', rx: 6, ry: 4.2, hr: 2.5, beak: 'long', bk: 5, tl: 5, tw: 4, wl: 11, leg: 11, neck: 7, stand: -0.2, crown: 1, bustle: 1, c: { b: '#fafafa', w: '#f0f0f0', t: '#1a1a1e', h: '#fafafa', k: '#8e8a62', k2: '#8e8a62', e: '#111111', r: '#e02a2a', l: '#2a2a2a', u: '#ffffff', nk: '#1a1a1e' } },
  // água
  tartaruga: { k: 't', rx: 9, ry: 5.5, hr: 2.8, fl: 9, c: { b: '#6b7d2f', p: '#3d4a1a', s: '#88b49a', u: '#e6d8a6', n: '#2a3a2a', e: '#111111', f: '#6e9e84' } },
  golfinho: { k: 's', L: 28, R: 4.8, prof: [[0, 0.25], [0.06, 0.35], [0.12, 0.85], [0.3, 1], [0.6, 0.8], [0.85, 0.3], [1, 0.22]], beak: 3.5, dorsal: 1, fluke: 1, pect: 1, amp: 1.6, c: { b: '#6c8aa8', u: '#e0e8ee', p: '#4e6c8a', e: '#111111', n: '#4e6c8a' } },
  boto: { k: 's', L: 26, R: 5, prof: [[0, 0.2], [0.08, 0.3], [0.16, 0.95], [0.32, 1], [0.6, 0.82], [0.85, 0.32], [1, 0.22]], beak: 6, dorsal: 0.5, fluke: 1, pect: 1.3, amp: 1.6, c: { b: '#f0a3b4', u: '#ffdbe3', p: '#d6869a', e: '#111111', n: '#d6869a' } },
  baleia: { k: 's', L: 72, R: 12, prof: [[0, 0.55], [0.08, 0.85], [0.25, 1], [0.55, 0.75], [0.85, 0.28], [1, 0.2]], beak: 0, dorsal: 0.35, fluke: 1, pect: 3.2, grooves: 1, amp: 2.2, box: [180, 90], c: { b: '#3b4b64', u: '#d6dce4', p: '#2b394e', e: '#111111', n: '#2b394e' } },
  foca: { k: 's', L: 20, R: 5, prof: [[0, 0.45], [0.08, 0.8], [0.18, 0.7], [0.4, 1], [0.7, 0.75], [0.9, 0.35], [1, 0.3]], seal: 1, amp: 1.2, pat: 'spots', whisk: 1, c: { b: '#8b8d93', u: '#babcc2', p: '#6a6c72', e: '#0c0c10', n: '#3a3a40' } },
  morsa: { k: 's', L: 26, R: 7, prof: [[0, 0.55], [0.1, 0.85], [0.22, 0.8], [0.45, 1], [0.75, 0.75], [0.92, 0.35], [1, 0.3]], seal: 1, tusks: 1, whisk: 1, amp: 1, c: { b: '#9c6a52', u: '#b98b72', p: '#7a4e3a', e: '#1a0e0a', n: '#5a3a2a', x: '#f4ecd8' } },
  peixe: { k: 's', L: 9, R: 2.6, prof: [[0, 0.4], [0.15, 0.9], [0.4, 1], [0.75, 0.5], [0.85, 0.35], [1, 0.3]], fish: 1, amp: 0.6, c: { b: '#f2b232', u: '#fff0b0', p: '#e07a20', e: '#111111', n: '#c86a10' } },
  polvo: { k: 'o', c: { b: '#d9505c', u: '#f39aa2', p: '#a8303c', e: '#111111' } },
  cavalo: { k: 'h2', c: { b: '#f2b233', u: '#ffd77a', p: '#c97f1a', e: '#111111' } },
  aguaviva: { k: 'j', c: { b: '#f7a6d8', u: '#ffd6ef', p: '#d77ab8' } },
  sacola: { k: 'bag', c: { b: '#e8eef2', u: '#ffffff', p: '#a8b4bc' } },
  gafanhoto: { k: 'i', c: { b: '#7cc242', p: '#4a8a22', e: '#111111' } },
  borboleta: { k: 'fly', c: { b: '#ff9a2a', p: '#1a1a1a', u: '#ffe08a' } },
  borboletaA: { k: 'fly', c: { b: '#3a8cff', p: '#10204a', u: '#9fe0ff' } },
  borboletaB: { k: 'fly', c: { b: '#ffffff', p: '#7a7a7a', u: '#ffe8f4' } },
  borboletaC: { k: 'fly', c: { b: '#ff5aa8', p: '#4a1030', u: '#ffd0e8' } },
  vagalume: { k: 'ff', c: { b: '#3a3020', p: '#fff06a' } },
  // pessoas
  sold: { k: 'man', skin: '#e0ac69', hat: 'helmet', gear: 'rifle', camo: 1, pack: 1, c: { shirt: '#5a6b3a', pants: '#4e5c32', boots: '#2a2018', hat: '#4a5530', pack: '#3e4628', c1: '#3e4a28', c2: '#7a7a4a', gun: '#33363a', belt: '#2a2a1e' } },
  soldB: { k: 'man', skin: '#8d5524', hat: 'helmet', gear: 'net', camo: 1, pack: 1, c: { shirt: '#5a6b3a', pants: '#4e5c32', boots: '#2a2018', hat: '#4a5530', pack: '#3e4628', c1: '#3e4a28', c2: '#7a7a4a', gun: '#33363a', belt: '#2a2a1e' } },
  soldC: { k: 'man', skin: '#f1c27d', hat: 'beret', gear: 'mega', camo: 1, c: { shirt: '#5a6b3a', pants: '#4e5c32', boots: '#2a2018', hat: '#9a1c1c', pack: '#3e4628', c1: '#3e4a28', c2: '#7a7a4a', gun: '#d8d8d8', belt: '#2a2a1e' } },
  soldN: { k: 'man', skin: '#c68642', hat: 'helmet', gear: 'rifle', camo: 1, pack: 1, c: { shirt: '#d8dde2', pants: '#c3c9d0', boots: '#3a3a40', hat: '#e8ecf0', pack: '#9aa2aa', c1: '#9aa2aa', c2: '#f4f6f8', gun: '#33363a', belt: '#5a5a60' } },
  soldNB: { k: 'man', skin: '#ffdbac', hat: 'helmet', gear: 'net', camo: 1, pack: 1, c: { shirt: '#d8dde2', pants: '#c3c9d0', boots: '#3a3a40', hat: '#e8ecf0', pack: '#9aa2aa', c1: '#9aa2aa', c2: '#f4f6f8', gun: '#33363a', belt: '#5a5a60' } },
  mergulhador: { k: 'diver', c: { suit: '#1e2228', tank: '#e8c030', mask: '#8fd8ff', fin: '#2a6ad8', gun: '#40444a', net: '#d8d0b8' } },
  kid0: { k: 'man', kid: 1, skin: '#f1c27d', hair: 'short', pack: 1, c: { shirt: '#3fae5a', pants: '#3b5ba8', boots: '#f4f4f4', hair: '#5a3416', pack: '#e8742a', belt: '#2a2a2a' } },
  kid1: { k: 'man', kid: 1, skin: '#8d5524', hair: 'puffs', pack: 1, c: { shirt: '#ffcf3a', pants: '#7a4ab8', boots: '#e85a7a', hair: '#1a1210', pack: '#3fae5a', belt: '#2a2a2a' } },
  kid2: { k: 'man', kid: 1, skin: '#c68642', hair: 'long', pack: 1, c: { shirt: '#ff7a3a', pants: '#2a6a7a', boots: '#2a2a2a', hair: '#1a1210', pack: '#4a7ad8', belt: '#2a2a2a' } },
  kid3: { k: 'man', kid: 1, skin: '#ffdbac', hair: 'cap', pack: 1, c: { shirt: '#4a8ae8', pants: '#5a4a3a', boots: '#d84a3a', hair: '#c8641e', pack: '#ffcf3a', belt: '#2a2a2a', hat: '#e8343c' } },
  // veículos
  jipe: { k: 'veh', v: 'jeep', box: [70, 40], c: { b: '#5a6b3a', p: '#3a4426', c1: '#3e4a28', c2: '#7a7a4a', skin: '#e0ac69', hat: '#4a5530' } },
  jipeN: { k: 'veh', v: 'jeep', box: [70, 40], c: { b: '#d0d6dc', p: '#6a7078', c1: '#9aa2aa', c2: '#f4f6f8', skin: '#c68642', hat: '#e8ecf0' } },
  heli: { k: 'veh', v: 'heli', box: [96, 44], c: { b: '#4a5a34', p: '#2e3820', c1: '#3a4628', c2: '#66724a' } },
  caminhao: { k: 'veh', v: 'truck', box: [96, 50], c: { b: '#5a6b3a', p: '#3a4426', c1: '#3e4a28', c2: '#7a7a4a', tarp: '#6e7a4e' } },
  barco: { k: 'veh', v: 'boat', box: [64, 34], c: { b: '#5f6670', p: '#3a3f46', skin: '#8d5524', hat: '#4a5530', c1: '#4a5058', c2: '#7a828c' } },
  drone: { k: 'veh', v: 'drone', box: [32, 20], c: { b: '#2a2e34', p: '#ff3030' } },
};

function cc(q) {
  if (!q.cc) { q.cc = {}; for (const k in q.c) q.cc[k] = hex(q.c[k]); }
  return q.cc;
}

function posep(pose, ph) {
  const s = Math.sin(ph * TAU);
  const P = { bob: 0, tilt: 0, lower: 0, stretch: 1, headDx: 0, headDy: 0, tail: 0, tailA: 0, tailWag: 0.04, mouth: 0, blink: false, closed: false, legs: 'stand', stride: 0, liftH: 0, neckA: 0, earFlap: 0, dx: 0, eat: false, swim: false };
  switch (pose) {
    case 'idle': P.bob = ph >= 0.5 ? 0.5 : 0; P.tail = s * 0.6; P.blink = ph >= 0.75; P.earFlap = s; break;
    case 'walk': P.legs = 'walk'; P.bob = -Math.abs(Math.sin(ph * TAU * 2)) * 0.5 + 0.3; P.tail = s * 0.5; P.tailWag = 0.07; break;
    case 'run': P.legs = 'run'; P.bob = -Math.abs(Math.sin(ph * TAU)) * 1.3 + 0.4; P.tilt = Math.sin(ph * TAU) * 0.06; P.stretch = 1.05; P.tailA = 0.55; P.headDy = 0.7; P.headDx = 0.6; break;
    case 'jump': P.legs = 'jump'; P.tilt = -0.22; P.tailA = 0.5; P.headDy = -0.5; break;
    case 'fall': P.legs = 'fall'; P.tilt = 0.12; P.tailA = -0.25; break;
    case 'crouch': P.legs = 'walk'; P.lower = 0.42; P.headDy = 1.2; P.headDx = 1; P.tailA = 0.3; break;
    case 'lie': P.legs = 'lie'; P.bob = ph >= 0.5 ? 0.4 : 0; break;
    case 'sleep': P.legs = 'lie'; P.closed = true; P.bob = ph >= 0.5 ? 0.5 : 0; break;
    case 'pounce': P.legs = 'pounce'; P.stretch = 1.12; P.tilt = -0.1; P.mouth = 1; P.tailA = 0.7; break;
    case 'swim': P.legs = 'swim'; P.swim = true; P.headDy = -1.2; P.tailA = 0.5; break;
    case 'eat': P.eat = true; P.neckA = 1.55; P.mouth = ph >= 0.5 ? 1 : 0; break;
    case 'happy': P.bob = ph < 0.5 ? -1.6 : 0; P.mouth = 1; P.tailA = 0.8; P.tail = s; P.tailWag = 0.12; break;
    case 'dizzy': P.tilt = s * 0.07; P.closed = true; P.headDy = 0.6; break;
    case 'roar': P.mouth = 2; P.headDx = 1; P.tilt = -0.08; P.tailA = 0.4; break;
  }
  return P;
}

// ---------- quadrúpedes ----------
function quad(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q);
  const S = AS[age], HS = AH[age], LS = AL[age];
  const P = posep(pose, ph);
  let bl = q.bl * S * P.stretch;
  const bh = q.bh * S;
  const ll = q.ll * LS, lw = Math.max(1.6, q.lw * (0.55 + 0.45 * S)), hr = Math.max(2.2, q.hr * HS);
  let lower = P.lower * ll;
  if (P.legs === 'lie') lower = ll - bh * 0.25;
  if (P.swim) lower = ll + bh * 0.5;
  const bx = GX + P.dx, by = GY - ll - bh * 0.72 + lower + P.bob;
  const tilt = (q.tilt || 0) * (P.legs === 'lie' ? 0.3 : 1) + P.tilt;
  const ct = Math.cos(tilt), stl = Math.sin(tilt);
  const R = (x, y) => [bx + x * ct - y * stl, by + x * stl + y * ct];
  const hipY = bh * 0.3;
  const hips = [R(-bl * 0.58 + 1, hipY), R(bl * 0.55 - 1, hipY), R(-bl * 0.58, hipY), R(bl * 0.55, hipY)];
  const isFront = [false, true, false, true], far = [true, true, false, false];
  const legs = [0, 1, 2, 3].map((i) => {
    const [hpx, hpy] = hips[i];
    let dx = 0, lift = 0, fy = GY;
    if (P.legs === 'stand') dx = [1, -0.6, -0.6, 1][i] * 0.6;
    else if (P.legs === 'walk' || P.legs === 'run' || P.legs === 'swim') {
      const walk = P.legs !== 'run';
      const phs = walk ? [0.5, 0.75, 0, 0.25] : [0.1, 0.6, 0, 0.5];
      const sf = walk ? 0.56 : 0.42;
      const stride = ll * (P.legs === 'run' ? 0.72 : P.legs === 'swim' ? 0.45 : pose === 'crouch' ? 0.28 : 0.42);
      const liftH = Math.max(1, ll * (P.legs === 'run' ? 0.35 : 0.2));
      const a = (ph + phs[i]) % 1;
      if (a < sf) { const u = a / sf; dx = stride * (1 - 2 * u); }
      else { const u = (a - sf) / (1 - sf); dx = stride * (-1 + 2 * u); lift = Math.sin(u * Math.PI) * liftH; }
      if (P.legs === 'swim') fy = hpy + ll * 0.75 - lift;
    } else if (P.legs === 'jump') { dx = [-0.55, 0.55, -0.45, 0.68][i] * ll; lift = [0.3, 0.42, 0.22, 0.5][i] * ll; }
    else if (P.legs === 'fall') { dx = [-0.3, 0.38, -0.2, 0.5][i] * ll; lift = [0.18, 0.08, 0.12, 0.02][i] * ll; }
    else if (P.legs === 'pounce') { dx = [-0.95, 0.9, -0.85, 1.0][i] * ll; lift = [0.35, 0.55, 0.3, 0.5][i] * ll; }
    if (P.legs !== 'swim') fy = GY - lift;
    return { hip: [hpx, hpy], foot: [hpx + dx, fy], lift };
  });
  const drawLeg = (i) => {
    const { hip, foot, lift } = legs[i];
    const col = far[i] ? dk(C.b, 0.2) : C.b, lit = far[i] ? -1 : 0;
    const w0 = isFront[i] ? lw : lw * (q.thigh || 1.2), w1 = Math.max(1.2, lw * 0.72);
    const bend = (isFront[i] ? 0.5 : -0.9) * (1 + lift * 0.25) * (q.splay ? 1.6 : 1);
    const jx = (hip[0] + foot[0]) / 2 + bend, jy = (hip[1] + foot[1]) / 2;
    pb.line(hip[0], hip[1], jx, jy, col, w0, (w0 + w1) / 2, lit, TG.LEG);
    pb.line(jx, jy, foot[0], foot[1] - 0.5, col, (w0 + w1) / 2, w1, lit, TG.LEG);
    const pc = q.hoof ? hex(q.hoof) : far[i] ? dk(C.f, 0.2) : C.f;
    pb.rect(Math.round(foot[0] - w1 / 2), Math.round(foot[1] - 1), Math.max(1, Math.round(w1)) + (q.hoof ? 0 : 1), 1, pc, lit, TG.LEG);
    if (q.claws && isFront[i]) pb.set(Math.round(foot[0] + w1 / 2 + 1), Math.round(foot[1] - 1), 0xe8e0d0, 3, TG.LEG);
  };
  const lieLegs = (nearSide) => {
    const col = nearSide ? C.b : dk(C.b, 0.2), lit = nearSide ? 0 : -1, w = Math.max(1.6, lw * 0.85);
    const fxp = bx + bl * 0.45 + (nearSide ? 0 : -1);
    pb.line(fxp, GY - w / 2, fxp + ll * 0.55 + 1, GY - w / 2, col, w, w, lit, TG.LEG);
    pb.set(fxp + ll * 0.55 + 1.5, GY - 1, nearSide ? C.f : dk(C.f, 0.2), lit, TG.LEG);
    if (nearSide) pb.ell(bx - bl * 0.5, GY - bh * 0.6, lw * 1.2, bh * 0.55, C.b, TG.LEG);
  };
  // pernas de trás (lado longe)
  if (P.legs === 'lie') lieLegs(false); else { drawLeg(0); drawLeg(1); }
  // cauda
  if (q.tl > 0) {
    const tl = q.tl * (age === 0 ? 0.7 : S), tw = Math.max(1, q.tw * (0.6 + 0.4 * S));
    const [sx, sy] = R(-bl * 0.9, -bh * 0.25);
    let a = Math.PI - 0.95 + (q.ta || 0) + P.tailA + tilt;
    const curl = (q.tc || 0) + P.tail * 0.35, n = 7, seg = tl / n;
    const pts = [[sx, sy]]; let x = sx, y = sy;
    for (let i = 1; i <= n; i++) { a += curl / n + Math.sin(ph * TAU + i * 0.8) * P.tailWag; x += Math.cos(a) * seg; y += Math.sin(a) * seg; pts.push([x, y]); }
    if (q.tt === 'bushy' || q.tt === 'ring' || q.tt === 'fan') {
      pb.path(pts.slice(0, 4), C.b, tw * 0.55, tw, 0, TG.TAIL);
      pb.path(pts.slice(3), C.b, tw, tw * (q.tt === 'fan' ? 0.9 : 0.55), 0, TG.TAIL);
    } else pb.path(pts, C.b, tw, Math.max(1, tw * 0.5), 0, TG.TAIL, q.tt === 'tip' ? C.p : -1, 0.74);
    if (q.tt === 'tuft') pb.ell(x, y + 0.4, 1.2 * S + 0.5, 1.7 * S + 0.5, C.x ?? C.p, TG.TAIL);
  }
  // corpo
  pb.ell(bx, by, bl, bh, C.b, TG.BODY, { ang: tilt });
  if (C.u !== C.b) { const [ux, uy] = R(0, bh * 0.62); pb.ell(ux, uy, bl * 0.8, bh * 0.5, C.u, TG.BODY, { ang: tilt, only: [TG.BODY], recolor: true }); }
  if (q.hump) { const [hx2, hy2] = R(bl * 0.38, -bh * 0.55); pb.ell(hx2, hy2, bl * 0.42, bh * 0.5 * q.hump, C.b, TG.BODY, { ang: tilt }); }
  if (q.haunch && P.legs !== 'lie' && !P.swim) { const [tx, ty] = R(-bl * 0.55, bh * 0.05); pb.ell(tx, ty, lw * 1.25, bh * 0.62, C.b, TG.BODY, { ang: tilt }); }
  if (P.legs === 'lie') lieLegs(true); else { drawLeg(2); drawLeg(3); }
  // pescoço e cabeça
  let hcx, hcy, neckEnd = null;
  if (q.neck) {
    const nl = q.neck.l * (age === 0 ? 0.75 : S), nw = q.neck.w * (0.6 + 0.4 * S);
    const [nx0, ny0] = R(bl * 0.6, -bh * 0.35);
    const na = q.neck.a + tilt + P.neckA;
    const nx1 = nx0 + Math.cos(na) * nl, ny1 = ny0 + Math.sin(na) * nl;
    pb.line(nx0, ny0, nx1, ny1, C.b, nw, nw * 0.72, 0, TG.NECK);
    if (q.maneS) for (let k = 0.1; k <= 1.05; k += 0.12) {
      const mx = nx0 + (nx1 - nx0) * k, my = ny0 + (ny1 - ny0) * k, px = Math.sin(na), py = -Math.cos(na);
      pb.set(mx + px * nw * 0.55, my + py * nw * 0.55, (Math.round(k * 8) % 2) ? C.x : C.b, 0, TG.X);
    }
    hcx = nx1 + Math.cos(na) * hr * 0.25 + 0.5; hcy = ny1 - 0.5;
    neckEnd = [nx1, ny1, na];
  } else {
    [hcx, hcy] = R(bl * 0.86 + (q.hx || 0), -bh * 0.6 + (q.hy || 0));
    if (P.eat) { hcx += 1.5; hcy = GY - hr * 0.95; }
  }
  hcx += P.headDx; hcy += P.headDy;
  if (P.legs === 'lie') { hcx = bx + bl * 0.92 + (q.hx || 0) * 0.5; hcy = Math.max(GY - hr - bh * 0.35, Math.min(hcy, GY - hr * 0.95)); }
  if (q.mane) {
    const mr = hr * 1.5, mx = hcx - hr * 0.35, my = hcy + hr * 0.25;
    pb.ell(mx - hr * 0.6, my + hr * 1.0, hr * 0.95, hr * 1.15, C.x, TG.X);
    pb.ell(mx, my, mr, mr * 1.1, C.x, TG.X);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; const rr = mr * (1.02 + 0.16 * hash2(k, 3)); pb.disc(mx + Math.cos(a) * rr, my + Math.sin(a) * rr * 1.05, 1.1, dk(C.x, 0.12), 0, TG.X); }
  }
  // orelhas (atrás da cabeça)
  const earC = q.pat === 'panda' ? C.p : C.b, earIn = mix(C.b, 0xf0a0a0, 0.35);
  const es = (q.es || 1) * HS;
  switch (q.ear) {
    case 'round': pb.ell(hcx - hr * 0.38, hcy - hr * 0.8, es, es, earC, TG.EAR); if (es > 1.3 && q.pat !== 'panda') pb.set(hcx - hr * 0.38, hcy - hr * 0.8, earIn, 3, TG.EAR); break;
    case 'pointy': pb.poly([[hcx - hr * 0.8, hcy - hr * 0.42], [hcx, hcy - hr * 0.78], [hcx - hr * 0.5, hcy - hr * 0.7 - es * 1.35]], earC, 0, TG.EAR); if (q.pat === 'redpanda') pb.set(hcx - hr * 0.5, hcy - hr * 0.7 - es * 1.2, C.x, 3, TG.EAR); break;
    case 'tall': pb.ell(hcx - hr * 0.45, hcy - hr * 0.95 - es * 0.45, es * 0.42, es * 0.9, earC, TG.EAR, { ang: -0.35 + P.earFlap * 0.12 }); break;
    case 'small': pb.ell(hcx - hr * 0.45, hcy - hr * 0.82, es, es * 0.8, earC, TG.EAR); break;
    case 'side': pb.ell(hcx - hr * 0.62, hcy - hr * 0.3, es * 0.9, es * 0.7, mix(C.b, C.s, 0.3), TG.EAR); break;
  }
  // cabeça
  const headAng = q.st === 'horse' || q.st === 'deer' ? 0.55 + (P.eat ? 0.6 : 0) : 0;
  switch (q.st) {
    case 'horse': case 'deer': pb.ell(hcx + hr * 0.55, hcy + hr * 0.35, hr * 1.55, hr * 0.78, C.b, TG.HEAD, { ang: headAng }); break;
    case 'blunt': pb.ell(hcx + hr * 0.35, hcy + 0.2, hr * 1.35, hr * 0.98, C.b, TG.HEAD); break;
    case 'croc': pb.ell(hcx, hcy, hr * 1.2, hr * 0.85, C.b, TG.HEAD); break;
    case 'otter': pb.ell(hcx, hcy, hr * 1.12, hr * 0.85, C.b, TG.HEAD); break;
    case 'bull': pb.ell(hcx, hcy, hr * 0.95, hr * 1.05, C.b, TG.HEAD); break;
    default: pb.ell(hcx, hcy, hr, hr * 0.92, C.b, TG.HEAD);
  }
  if (q.face) pb.ell(hcx + hr * 0.38, hcy + hr * 0.08, hr * 0.62, hr * 0.74, C.s, TG.FACE);
  if (q.cap) pb.ell(hcx - hr * 0.1, hcy - hr * 0.75, hr * 0.95, hr * 0.45, C.x, TG.X, { only: [TG.HEAD], recolor: true });
  if (q.ear === 'ele') pb.ell(hcx - hr * 0.5, hcy + hr * 0.15, q.es * 0.8 * (1 + P.earFlap * 0.06), q.es * 1.02, dk(C.b, 0.1), TG.EAR);
  // focinho
  const mo = P.mouth, sl = q.sl * HS, sh = q.sh * HS;
  switch (q.st) {
    case 'cat': {
      const sx = hcx + hr * 0.72, sy = hcy + hr * 0.4;
      pb.ell(sx, sy, sl, sh, C.s, TG.SNOUT);
      pb.set(sx + sl - 0.8, sy - sh * 0.55, C.n, 3, TG.SNOUT);
      if (mo) { pb.rect(sx - 0.5, sy + sh * 0.4, sl + 0.6, mo, 0x3a1214, 3, TG.SNOUT); pb.set(sx + 0.5, sy + sh * 0.4 + mo, 0xe86a7a, 3, TG.SNOUT); }
      break;
    }
    case 'bear': {
      const sx = hcx + hr * 0.82, sy = hcy + hr * 0.32;
      pb.ell(sx, sy, sl, sh, C.s, TG.SNOUT);
      pb.ell(sx + sl - 0.8, sy - sh * 0.45, 1.1, 0.9, C.n, TG.SNOUT, { flat: true, lit: 3 });
      if (mo) pb.rect(sx - 0.5, sy + sh * 0.5, sl, mo, 0x3a1214, 3, TG.SNOUT);
      break;
    }
    case 'fox': {
      pb.poly([[hcx + hr * 0.35, hcy - hr * 0.15], [hcx + hr * 0.3, hcy + hr * 0.78], [hcx + hr + sl, hcy + hr * 0.42]], C.s, 0, TG.SNOUT);
      pb.set(hcx + hr + sl - 0.6, hcy + hr * 0.3, C.n, 3, TG.SNOUT);
      if (mo) pb.set(hcx + hr + sl - 2, hcy + hr * 0.7, 0x3a1214, 3, TG.SNOUT);
      break;
    }
    case 'horse': case 'deer': {
      const tx = hcx + hr * 0.55 + Math.cos(headAng) * hr * 1.3, ty = hcy + hr * 0.35 + Math.sin(headAng) * hr * 1.3;
      pb.ell(tx, ty, hr * 0.55, hr * 0.5, C.s, TG.SNOUT);
      pb.set(tx + hr * 0.2, ty - hr * 0.15, C.n, 3, TG.SNOUT);
      break;
    }
    case 'blunt': {
      pb.ell(hcx + hr * 1.25, hcy + hr * 0.25, sl * 0.7, sh * 0.75, C.s, TG.SNOUT);
      pb.set(hcx + hr * 1.25 + sl * 0.45, hcy - hr * 0.05, C.n, 3, TG.SNOUT);
      pb.set(hcx + hr * 1.1, hcy + hr * 0.75, dk(C.s, 0.3), 3, TG.SNOUT);
      break;
    }
    case 'bull': {
      pb.ell(hcx + hr * 0.55, hcy + hr * 0.62, sl, sh, C.s, TG.SNOUT);
      pb.set(hcx + hr * 0.55 + sl - 0.7, hcy + hr * 0.45, C.n, 3, TG.SNOUT);
      break;
    }
    case 'croc': {
      const tip = hcx + hr + q.sl;
      pb.poly([[hcx + hr * 0.3, hcy - hr * 0.55], [tip, hcy - hr * 0.1], [tip, hcy + hr * 0.4], [hcx + hr * 0.2, hcy + hr * 0.5]], C.b, 0, TG.SNOUT);
      pb.line(hcx - hr * 0.3, hcy + hr * 0.65, tip - 0.5, hcy + hr * 0.55 + mo, C.u, 1.6, 1.4, 0, TG.SNOUT);
      for (let x = hcx + hr; x < tip - 1; x += 2) pb.set(x, hcy + hr * 0.42, 0xffffff, 3, TG.SNOUT);
      pb.set(tip - 1, hcy - hr * 0.3, C.n, 3, TG.SNOUT);
      break;
    }
    case 'tube': {
      const ex = hcx + hr + q.sl * (age === 0 ? 0.6 : 1), ey = hcy + hr * 0.85 + (P.eat ? 2 : 0);
      pb.line(hcx + hr * 0.6, hcy + hr * 0.1, ex, ey, C.s, sh * 2, 1, 0, TG.SNOUT);
      pb.set(ex, ey, C.n, 3, TG.SNOUT);
      break;
    }
    case 'trunk': {
      const sw = Math.sin(ph * TAU) * 0.8, k = S;
      const b0 = [hcx + hr * 0.7, hcy + hr * 0.25];
      const pts = P.eat || pose === 'happy'
        ? [b0, [b0[0] + 3 * k, b0[1] - 1 * k], [b0[0] + 6 * k, b0[1] - 4 * k], [b0[0] + 7 * k, b0[1] - 8 * k]]
        : [b0, [b0[0] + 2.4 * k, b0[1] + 2.5 * k], [b0[0] + 3.2 * k + sw * 0.3, b0[1] + 6.5 * k], [b0[0] + 2.8 * k + sw, b0[1] + 10 * k], [b0[0] + 4 * k + sw, b0[1] + 11.4 * k]];
      pb.path(pts, C.b, 3.8 * S, 2, 0, TG.SNOUT);
      break;
    }
    case 'ape': {
      pb.ell(hcx + hr * 0.62, hcy + hr * 0.36, hr * 0.45, hr * 0.36, mix(C.s, C.n, 0.15), TG.SNOUT);
      pb.set(hcx + hr * 0.95, hcy + hr * 0.15, C.n, 3, TG.SNOUT);
      if (mo) pb.set(hcx + hr * 0.75, hcy + hr * 0.6, 0x3a1214, 3, TG.SNOUT);
      break;
    }
    case 'otter': {
      pb.ell(hcx + hr * 0.85, hcy + hr * 0.3, sl, sh, C.s, TG.SNOUT);
      pb.set(hcx + hr * 0.85 + sl - 0.7, hcy + hr * 0.05, C.n, 3, TG.SNOUT);
      pb.set(hcx + hr * 0.8, hcy + hr * 0.55, C.u, 3, TG.SNOUT);
      break;
    }
  }
  // olhos
  let ex, ey;
  if (q.st === 'horse' || q.st === 'deer') { ex = hcx + hr * 0.15; ey = hcy - hr * 0.15; }
  else if (q.st === 'croc') { ex = hcx + hr * 0.25; ey = hcy - hr * 0.8; pb.ell(ex, ey + 0.6, 1.3, 1, C.b, TG.HEAD); }
  else if (q.st === 'blunt') { ex = hcx + hr * 0.45; ey = hcy - hr * 0.35; }
  else if (q.ear === 'ele') { ex = hcx + hr * 0.45; ey = hcy - hr * 0.1; }
  else { ex = hcx + hr * 0.36; ey = hcy - hr * 0.18; }
  if (q.pat === 'panda') pb.ell(ex + 0.2, ey + 0.6, 1.8 * HS, 1.4 * HS, C.p, TG.FACE, { flat: true });
  if (q.mask) pb.line(ex - 2.2, ey - 0.2, ex + 1.8, ey + 0.6, C.p, 1.5, 1.2, 0, TG.FACE);
  if (q.pat === 'redpanda') { pb.set(ex, ey - 1.5, C.x, 3, TG.FACE); pb.ell(hcx + hr * 0.15, hcy + hr * 0.45, 1.2, 0.9, C.x, TG.FACE, { flat: true }); }
  eye(pb, ex, ey, age === 0 || q.bigEye, C, P, q, hr);
  // extras
  if (q.horns) {
    const x0 = hcx - hr * 0.05, y0 = hcy - hr * 0.88;
    pb.path([[x0 + 1.6, y0 + 0.4], [x0 - hr * 0.6, y0 - 0.4], [x0 - hr * 1.2, y0 + hr * 0.55], [x0 - hr * 1.0, y0 + hr * 1.1], [x0 - hr * 0.45, y0 + hr * 0.85]], C.x, 2.8 * S + 0.3, 1.1, 0, TG.X);
  }
  if (q.tusks) pb.path([[hcx + hr * 0.8, hcy + hr * 0.7], [hcx + hr * 1.45, hcy + hr * 1.05], [hcx + hr * 1.9, hcy + hr * 0.7]], C.x, 1.8 * S + 0.3, 1, 0, TG.X);
  if (q.antlers && age > 0) {
    for (const [off, f] of [[1.8, true], [0, false]]) {
      const col = f ? dk(C.x, 0.28) : C.x, lt = f ? -1 : 0, a0 = hcx - hr * 0.15 + off, b0 = hcy - hr * 0.75;
      const pts = [[a0, b0], [a0 - hr * 0.9, b0 - hr * 0.9], [a0 - hr * 1.35, b0 - hr * 2.1], [a0 - hr * 0.9, b0 - hr * 3.1], [a0 + hr * 0.1, b0 - hr * 3.5]];
      pb.path(pts, col, 1.5, 1, lt, TG.X);
      pb.line(a0 - hr * 0.35, b0 - hr * 0.35, a0 + hr * 0.75, b0 - hr * 0.95, col, 1, 1, lt, TG.X);
      pb.line(pts[2][0], pts[2][1], pts[2][0] + hr * 0.95, pts[2][1] - hr * 0.45, col, 1, 1, lt, TG.X);
      pb.line(pts[3][0], pts[3][1], pts[3][0] - hr * 0.6, pts[3][1] - hr * 0.7, col, 1, 1, lt, TG.X);
      pb.line(pts[1][0], pts[1][1], pts[1][0] - hr * 0.7, pts[1][1] - hr * 0.2, col, 1, 1, lt, TG.X);
    }
  }
  pattern(q, pb, { bx, by, bl, bh, hcx, hcy, hr, neckEnd, age, ll, GY });
}

function eye(pb, ex, ey, big, C, P, q, hr) {
  const ix = Math.round(ex), iy = Math.round(ey);
  if (P.closed || P.blink) {
    const lc = mix(C.b, INK, 0.6);
    pb.set(ix - (big ? 1 : 0), iy + (big ? 1 : 0), lc, 3, TG.EYE); pb.set(ix, iy + (big ? 1 : 0), lc, 3, TG.EYE);
    return;
  }
  if (big) { pb.rect(ix - 1, iy, 2, 2, 0x120c14, 3, TG.EYE); pb.set(ix - 1, iy, 0xffffff, 3, TG.EYE); }
  else { pb.set(ix, iy, 0x110a0a, 3, TG.EYE); if (q.iris && hr >= 4) pb.set(ix - 1, iy, C.e, 3, TG.EYE); }
}

function pattern(q, pb, k) {
  const C = q.cc; const { bx, by, bl, bh, hcx, hcy, hr, neckEnd, age } = k;
  const ok = (i) => pb.l[i] !== 2 && pb.l[i] !== 3;
  switch (q.pat) {
    case 'ros': {
      const r = rng(11), n = Math.round((bl * bh) / 5.2);
      for (let i = 0; i < n; i++) {
        const u = r() * 2 - 1, v = r() * 1.3 - 0.85;
        if (u * u + (v / 0.95) ** 2 > 0.82) continue;
        const x = Math.round(bx + u * bl), y = Math.round(by + v * bh);
        if (pb.tagAt(x, y) !== TG.BODY || y > by + bh * 0.3) continue;
        if (age === 0) { pb.recol(x, y, C.p); continue; }
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (pb.tagAt(x + dx, y + dy) === TG.BODY) pb.recol(x + dx, y + dy, C.p);
        pb.recol(x, y, mix(C.b, C.p, 0.3));
      }
      pb.each((x, y, i) => {
        if (!ok(i)) return; const t = pb.t[i];
        if (t === TG.HEAD && hash2(x, y, 3) < 0.13 && y < hcy + hr * 0.2) pb.m[i] = C.p;
        if (t === TG.LEG && hash2(x, y, 5) < 0.16 && y < k.GY - 2) pb.m[i] = C.p;
        if (t === TG.TAIL && x % 3 === 0) pb.m[i] = C.p;
      });
      break;
    }
    case 'stripe':
      pb.each((x, y, i) => {
        if (!ok(i)) return; const t = pb.t[i];
        if (t === TG.BODY && y < by + bh * 0.45) { const s = Math.round(x - bx + Math.sin((y - by) * 0.9) * 1.3); if (((s % 4) + 4) % 4 === 0) pb.m[i] = C.p; }
        else if (t === TG.HEAD && y < hcy - hr * 0.25 && ((Math.round(x - hcx) % 3) + 3) % 3 === 0) pb.m[i] = C.p;
        else if (t === TG.LEG && y % 3 === 0 && y < k.GY - k.ll * 0.4) pb.m[i] = C.p;
        else if (t === TG.TAIL && x % 3 === 0) pb.m[i] = C.p;
      });
      break;
    case 'zebra':
      pb.each((x, y, i) => {
        if (!ok(i)) return; const t = pb.t[i];
        if (t === TG.BODY) { if (y > by + bh * 0.55) return; const s = Math.round(x - bx + Math.sin((y - by) * 0.55) * 1.6); if (((s % 3) + 3) % 3 === 0) pb.m[i] = C.p; }
        else if (t === TG.NECK && neckEnd) { const ax = Math.cos(neckEnd[2]), ay = Math.sin(neckEnd[2]); const s = Math.floor((x * ax + y * ay) / 1.5); if (((s % 2) + 2) % 2 === 0) pb.m[i] = C.p; }
        else if (t === TG.LEG && y % 3 === 0) pb.m[i] = C.p;
        else if (t === TG.HEAD && y % 3 === 1 && x < hcx + hr * 1.2) pb.m[i] = C.p;
      });
      break;
    case 'panda':
      pb.each((x, y, i) => {
        if (!ok(i)) return; const t = pb.t[i];
        if (t === TG.LEG) pb.m[i] = C.p;
        else if (t === TG.BODY && x > bx + bl * 0.05 && x < bx + bl * 0.62) pb.m[i] = C.p;
      });
      break;
    case 'redpanda':
      pb.each((x, y, i) => {
        if (!ok(i)) return; const t = pb.t[i];
        if (t === TG.LEG) pb.m[i] = C.u;
        else if (t === TG.TAIL && Math.floor(x / 2) % 2 === 0) pb.m[i] = C.p;
      });
      break;
    case 'band': {
      const x1 = bx + bl * 0.85, y1 = by + bh * 0.85, x2 = bx - bl * 0.35, y2 = by - bh * 0.95, L = Math.hypot(x2 - x1, y2 - y1);
      pb.each((x, y, i) => {
        if (!ok(i)) return; const t = pb.t[i]; if (t !== TG.BODY) return;
        const d = ((x + 0.5 - x1) * (y2 - y1) - (y + 0.5 - y1) * (x2 - x1)) / L;
        if (Math.abs(d) < 1.4) pb.m[i] = C.p; else if (d >= 1.4 && d < 2.6) pb.m[i] = C.u;
      });
      break;
    }
    case 'scutes': {
      const tops = {};
      pb.each((x, y, i) => { const t = pb.t[i]; if ((t === TG.BODY || t === TG.TAIL) && ok(i) && (tops[x] === undefined || y < tops[x])) tops[x] = y; });
      for (const x in tops) if (x % 2 === 0) pb.set(+x, tops[x] - 1, dk(C.b, 0.25), 0, TG.BODY);
      pb.each((x, y, i) => { if (pb.t[i] === TG.BODY && ok(i) && ((Math.round(x - bx) % 4) + 4) % 4 === 0 && y < by) pb.m[i] = mix(C.b, C.p, 0.6); });
      break;
    }
    case 'fur': pb.each((x, y, i) => { if (pb.t[i] === TG.BODY && ok(i) && hash2(x, y, 9) < 0.1) pb.m[i] = mix(C.b, C.p, 0.6); }); break;
    case 'spots': pb.each((x, y, i) => { if (pb.t[i] === TG.BODY && ok(i) && hash2(x, y, 4) < 0.09) pb.m[i] = C.p; }); break;
    case 'specks': pb.each((x, y, i) => { const t = pb.t[i]; if ((t === TG.BODY || t === TG.WING) && ok(i) && hash2(x, y, 6) < 0.1) pb.m[i] = C.p; }); break;
  }
}

// ---------- aves ----------
function bird(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const S = AS[age], HS = AH[age], LS = AL[age];
  const chick = age === 0;
  const rx = q.rx * S * (chick ? 1.1 : 1), ry = q.ry * S * (chick ? 1.15 : 1), hr = q.hr * HS * (chick ? 1.05 : 1);
  const legL = q.leg * LS, tl = q.tl * S * (chick ? 0.45 : 1), wl = q.wl * S;
  const air = ['fly', 'glide', 'jump', 'fall', 'pounce'].includes(pose);
  const sit = pose === 'lie' || pose === 'sleep' || pose === 'swim';
  const s = Math.sin(ph * TAU);
  let ang = air ? -0.1 : q.stand ?? -0.55;
  let bob = 0, headDy = 0;
  if (pose === 'walk') bob = -Math.abs(Math.sin(ph * TAU)) * 1.6;
  if (pose === 'idle') bob = ph >= 0.5 ? 0.5 : 0;
  if (pose === 'happy') bob = ph < 0.5 ? -2 : 0;
  if (pose === 'eat') { ang = 0.3; headDy = 2; }
  if (pose === 'pounce') ang = 0.28;
  if (pose === 'dizzy') ang += s * 0.1;
  const bx = GX;
  const by = air ? GY - legL - ry - 2 : sit ? GY - ry * 0.95 : GY - legL - ry * 0.78 + bob;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const R = (x, y) => [bx + x * ca - y * sa, by + x * sa + y * ca];
  const wingPose = () => {
    if (pose === 'fly') return [-1.9, -2.9, 2.15, 2.9][Math.floor(ph * 4) % 4];
    if (pose === 'glide' || pose === 'fall') return -2.95;
    if (pose === 'jump') return -1.9;
    if (pose === 'pounce') return 3.05;
    return null;
  };
  const wa = wingPose();
  const wing = (theta, far) => {
    const [sx, sy] = R(rx * 0.12, -ry * 0.45);
    const L = pose === 'pounce' ? wl * 0.7 : wl;
    const tx = sx + Math.cos(theta) * L, ty = sy + Math.sin(theta) * L;
    const col = far ? dk(C.w, 0.25) : C.w, lit = far ? -1 : 0;
    const [b2x, b2y] = R(-rx * 0.75, ry * 0.15);
    pb.poly([[sx, sy], [tx, ty], [b2x, b2y]], col, lit, TG.WING);
    pb.path([[sx, sy], [sx + (tx - sx) * 0.55 + Math.cos(theta - 1.57) * 1.2, sy + (ty - sy) * 0.55 + Math.sin(theta - 1.57) * 1.2], [tx, ty]], col, ry * 0.9, 1.3, lit, TG.WING, dk(C.w, 0.38), 0.68);
  };
  // asa de longe e pernas
  if (wa !== null) wing(wa - 0.3, true);
  if (!air && !sit) {
    for (const [k, far] of [[-1.2, true], [1, false]]) {
      const [lx, ly] = R(k, ry * 0.75);
      const sw = pose === 'walk' ? Math.sin(ph * TAU + (far ? Math.PI : 0)) : 0;
      const lift = Math.max(0, sw) * 1.5;
      const fx = lx + sw * 1.2, fy = GY - lift;
      const col = far ? dk(C.l, 0.25) : C.l;
      if (q.leg > 6) pb.path([[lx, ly], [lx - 1, (ly + fy) / 2], [fx, fy - 0.5]], col, 1.3, 1, far ? -1 : 0, TG.LEG);
      else pb.line(lx, ly, fx, fy - 0.5, col, 1.2, 1, far ? -1 : 0, TG.LEG);
      pb.rect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 1, col, 0, TG.LEG);
    }
  }
  // cauda
  const [tx0, ty0] = R(-rx * 0.8, ry * 0.15);
  const ta = Math.PI + ang * 0.85 + (air ? 0 : 0.15) + (pose === 'happy' ? -0.3 : 0) + (sit ? -0.35 : 0);
  if (q.bustle) pb.ell(tx0 - 1, ty0 - 0.5, rx * 0.6, ry * 0.75, C.t, TG.TAIL);
  else pb.path([[tx0, ty0], [tx0 + Math.cos(ta) * tl, ty0 + Math.sin(ta) * tl]], C.t, q.tw * S + 0.6, 1, 0, TG.TAIL, q.c.t2 ? hex(q.c.t2) : -1, 0.65);
  // corpo
  pb.ell(bx, by, rx, ry, C.b, TG.BODY, { ang });
  if (C.u !== C.b) { const [ux, uy] = R(rx * 0.2, ry * 0.55); pb.ell(ux, uy, rx * 0.7, ry * 0.5, C.u, TG.BODY, { ang, only: [TG.BODY], recolor: true }); }
  if (q.throat) { const [ux, uy] = R(rx * 0.75, -ry * 0.45); pb.ell(ux, uy, rx * 0.35, ry * 0.45, C.u, TG.BODY, { only: [TG.BODY], recolor: true }); }
  // asa perto
  if (wa !== null) wing(wa, false);
  else {
    const [fx, fy] = R(-rx * 0.1, 0.2);
    pb.ell(fx, fy, rx * 0.92, ry * 0.68, C.w, TG.WING, { ang });
    const [p0x, p0y] = R(-rx * 0.55, ry * 0.2), [p1x, p1y] = R(-rx * 1.45, ry * 0.45);
    pb.line(p0x, p0y, p1x, p1y, dk(C.w, 0.3), 2, 1, 0, TG.WING);
  }
  // pescoço/cabeça
  let hcx, hcy;
  if (q.neck) {
    const nl = q.neck * (chick ? 0.6 : S);
    const [n0x, n0y] = R(rx * 0.65, -ry * 0.55);
    const na = pose === 'eat' ? 0.9 : air ? -0.25 : -1.25;
    const n1x = n0x + Math.cos(na) * nl, n1y = n0y + Math.sin(na) * nl;
    pb.line(n0x, n0y, n1x, n1y, C.nk ?? C.b, 2.4 * S + 0.5, 1.8, 0, TG.NECK);
    if (q.collar) pb.line(n0x, n0y, n0x + Math.cos(na) * 2.2, n0y + Math.sin(na) * 2.2, C.r, 2.9, 2.7, 0, TG.NECK);
    hcx = n1x + 0.5; hcy = n1y - 0.5;
  } else {
    [hcx, hcy] = air ? R(rx * 0.95, -ry * 0.55) : R(rx * 0.72, -ry * 0.95);
    hcy += headDy;
  }
  pb.ell(hcx, hcy, hr, hr * 0.95, C.h, TG.HEAD);
  if (q.owl) pb.ell(hcx + hr * 0.25, hcy + 0.3, hr * 0.78, hr * 0.72, C.u, TG.FACE, { flat: true });
  if (q.crown) pb.ell(hcx - 0.3, hcy - hr * 0.7, hr * 0.6, hr * 0.35, C.r, TG.X, { flat: true });
  // bico
  const bk = q.bk * HS;
  switch (q.beak) {
    case 'hook':
      pb.ell(hcx + hr * 0.8, hcy + hr * 0.5, bk * 0.42, hr * 0.32, C.k2, TG.SNOUT, { flat: true });
      pb.path([[hcx + hr * 0.55, hcy - hr * 0.35], [hcx + hr + bk * 0.55, hcy - hr * 0.12], [hcx + hr + bk * 0.7, hcy + hr * 0.45], [hcx + hr + bk * 0.42, hcy + hr * 0.85]], C.k, 2.6 * HS, 1.1, 0, TG.SNOUT);
      break;
    case 'big': {
      const cx = hcx + hr + bk * 0.45 - 1, cy = hcy + hr * 0.1;
      pb.ell(cx, cy, bk * 0.62, hr * 0.55, C.k, TG.SNOUT, { ang: 0.12 });
      pb.ell(cx, cy + hr * 0.3, bk * 0.6, hr * 0.32, C.k2, TG.SNOUT, { ang: 0.12, only: [TG.SNOUT], recolor: true });
      pb.set(cx + bk * 0.55, cy + 0.5, 0x2a1a10, 3, TG.SNOUT);
      break;
    }
    case 'long': pb.line(hcx + hr * 0.6, hcy, hcx + hr + bk * (chick ? 0.6 : 1), hcy + hr * 0.55, C.k, 2, 1, 0, TG.SNOUT); break;
    default: pb.poly([[hcx + hr * 0.55, hcy - hr * 0.1], [hcx + hr * 0.6, hcy + hr * 0.6], [hcx + hr + bk, hcy + hr * 0.35]], C.k, 0, TG.SNOUT);
  }
  // olho
  if (q.owl) {
    for (const ox of [-hr * 0.15, hr * 0.6]) { const ix = Math.round(hcx + ox), iy = Math.round(hcy - 0.5); if (pose === 'sleep' || pose === 'dizzy') { pb.rect(ix, iy + 1, 2, 1, 0x3a3a3a, 3, TG.EYE); continue; } pb.rect(ix, iy, 2, 2, C.e, 3, TG.EYE); pb.set(ix + 1, iy + 1, 0x111111, 3, TG.EYE); }
  } else {
    const ix = Math.round(hcx + hr * 0.15), iy = Math.round(hcy - hr * 0.2);
    if (q.ring) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pb.set(ix + dx, iy + dy, C.r, 3, TG.FACE); pb.ell(hcx + hr * 0.7, hcy + hr * 0.65, 1.2, 0.8, C.r, TG.FACE, { flat: true }); }
    if (q.beak === 'big') for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pb.set(ix + dx, iy + dy, C.r, 3, TG.FACE);
    if (pose === 'sleep' || pose === 'dizzy') pb.set(ix, iy + 0.5, dk(C.h, 0.6), 3, TG.EYE);
    else if (chick) { pb.rect(ix - 1, iy, 2, 2, 0x111111, 3, TG.EYE); pb.set(ix - 1, iy, 0xffffff, 3, TG.EYE); }
    else pb.set(ix, iy, C.e, 3, TG.EYE);
  }
  if (q.pat === 'specks') pattern(q, pb, { bx, by, bl: rx, bh: ry, hcx, hcy, hr, age, ll: legL, GY });
}

// ---------- tartaruga ----------
function turtle(q, pose, ph, age, pb, GX, GY) {
  const C0 = cc(q);
  const C = age === 0 ? { ...C0, b: 0x4a3c2c, p: 0x2a2018, s: 0x5e5244, f: 0x4e4436, u: 0x8a7a62 } : C0;
  const S = AS[age], HS = AH[age];
  const rx = q.rx * S, ry = q.ry * S, hr = q.hr * HS * (age === 0 ? 1.15 : 1), fl = q.fl * S;
  const s = Math.sin(ph * TAU);
  const act = ['swim', 'walk', 'run', 'pounce'].includes(pose) ? 1 : pose === 'happy' ? 0.8 : 0.35;
  const bx = GX, by = GY - ry - 2 + (pose === 'idle' && ph >= 0.5 ? 0.5 : 0);
  const flip = (ang, far, back) => {
    const [x0, y0] = back ? [bx - rx * 0.75, by + ry * 0.3] : [bx + rx * 0.5 + (far ? 1 : 0), by + ry * 0.25];
    const L = back ? fl * 0.42 : fl;
    const col = far ? dk(C.f, 0.25) : C.f;
    pb.ell(x0 + Math.cos(ang) * L * 0.5, y0 + Math.sin(ang) * L * 0.5, L * 0.55, back ? 1.4 : 1.9 * S + 0.4, col, TG.FIN, { ang, flat: true, lit: far ? -1 : 0 });
  };
  const fa = Math.PI - 0.3 + 0.95 * s * act;
  flip(fa - 0.35, true, false);
  flip(Math.PI - 0.5 + 0.3 * s * act, true, true);
  pb.poly([[bx - rx * 0.9, by + ry * 0.1], [bx - rx * 1.25, by + ry * 0.35], [bx - rx * 0.8, by + ry * 0.4]], C.s, 0, TG.TAIL);
  // cabeça
  const hcx = bx + rx + hr * 0.45, hcy = by + 0.4 + (pose === 'eat' ? 1.5 : 0);
  pb.line(bx + rx * 0.7, by + 0.6, hcx, hcy, C.s, hr * 1.4, hr * 1.2, 0, TG.NECK);
  pb.ell(hcx, hcy, hr * 1.25, hr * 0.92, C.s, TG.HEAD);
  pb.set(hcx + hr * 1.15, hcy + hr * 0.2, C.n, 3, TG.SNOUT);
  // casco
  pb.ell(bx, by, rx, ry, C.b, TG.SHELL, { clipY: by + ry * 0.35 });
  pb.ell(bx + 0.5, by + ry * 0.32, rx * 0.92, ry * 0.32, C.u, TG.BODY, { flat: true });
  for (const k of [-0.45, 0.05, 0.52]) pb.line(bx + k * rx, by - ry * 0.95, bx + k * rx - 0.6, by + ry * 0.3, C.p, 1, 1, 0, TG.MISC);
  pb.each((x, y, i) => { if (pb.t[i] === TG.MISC) { pb.t[i] = TG.SHELL; } });
  const midY = Math.round(by - ry * 0.2);
  for (let x = Math.floor(bx - rx); x <= bx + rx; x++) if (pb.tagAt(x, midY) === TG.SHELL) pb.recol(x, midY, C.p);
  pb.each((x, y, i) => { if (pb.t[i] === TG.SHELL && pb.tagAt(x, y + 1) === TG.BODY && x % 2 === 0) pb.m[i] = C.p; });
  pb.each((x, y, i) => { if ((pb.t[i] === TG.HEAD || pb.t[i] === TG.NECK) && hash2(x, y, 2) < 0.18) pb.m[i] = mix(C.s, C.p, 0.45); });
  // nadadeira da frente (perto)
  flip(fa, false, false);
  flip(Math.PI - 0.5 + 0.3 * Math.sin(ph * TAU + 0.6) * act, false, true);
  const ix = Math.round(hcx + hr * 0.4), iy = Math.round(hcy - hr * 0.3);
  if (pose === 'sleep' || pose === 'dizzy') pb.set(ix, iy + 0.5, 0x2a2a2a, 3, TG.EYE);
  else if (age === 0) { pb.rect(ix - 1, iy, 2, 2, 0x111111, 3, TG.EYE); pb.set(ix - 1, iy, 0xffffff, 3, TG.EYE); }
  else pb.set(ix, iy, 0x111111, 3, TG.EYE);
  if (pose === 'happy' || pose === 'pounce') pb.set(hcx + hr * 0.7, hcy + hr * 0.5, 0x3a1214, 3, TG.SNOUT);
}

// ---------- criaturas marinhas (golfinho, boto, baleia, foca, morsa, peixe) ----------
function interp(pts, s) {
  for (let i = 1; i < pts.length; i++) if (s <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + ((vb - va) * (s - a)) / (b - a); }
  return pts[pts.length - 1][1];
}
function sea(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const S = AS[age];
  const L = q.L * S, Rr = q.R * S;
  const bx = GX, by = GY - Rr * 1.4 - 3;
  const amp = q.amp * (pose === 'idle' ? 0.5 : pose === 'happy' ? 1.6 : 1) * (0.6 + 0.4 * S);
  const sy = (s) => by + Math.sin(ph * TAU - s * 3.4) * amp * s * s - (pose === 'happy' ? Math.sin(s * Math.PI) * 1.5 : 0);
  const xs = (s) => bx + L * (0.45 - s);
  const r = (s) => Math.max(0.6, Rr * interp(q.prof, s));
  // nadadeira peitoral de longe
  if (q.pect || q.seal) pb.ell(xs(0.24) + 1, sy(0.24) + r(0.24) * 0.6, Rr * 0.6 * (q.pect || 1), 1.2 * S + 0.4, dk(C.p, 0.2), TG.FIN, { ang: 0.7 + Math.sin(ph * TAU) * 0.3, flat: true, lit: -1 });
  // cauda
  const ts = 1, tx = xs(ts), ty = sy(ts);
  const slope = Math.atan2(sy(1) - sy(0.92), xs(1) - xs(0.92));
  if (q.fish) {
    pb.poly([[xs(0.82), sy(0.82)], [tx - 2, ty - Rr * 1.25], [tx, ty], [tx - 2, ty + Rr * 1.25]], C.p, 0, TG.FIN);
  } else if (q.seal) {
    pb.poly([[tx + 2, ty], [tx - Rr * 0.8, ty - Rr * 0.7], [tx - Rr * 0.4, ty]], dk(C.b, 0.1), 0, TG.FIN);
    pb.poly([[tx + 2, ty], [tx - Rr * 0.8, ty + Rr * 0.7], [tx - Rr * 0.4, ty]], dk(C.b, 0.2), 0, TG.FIN);
  } else if (q.fluke) {
    const ca = Math.cos(slope), sa = Math.sin(slope), F = Rr * 1.0;
    const P = (u, v) => [tx + u * ca - v * sa, ty + u * sa + v * ca];
    pb.poly([P(1, 0), P(-F, -F * 1.1), P(-F * 0.6, 0)], C.p, 0, TG.FIN);
    pb.poly([P(1, 0), P(-F, F * 1.1), P(-F * 0.6, 0)], dk(C.p, 0.15), 0, TG.FIN);
  }
  // corpo
  const n = Math.ceil(L * 1.4);
  for (let i = 0; i <= n; i++) { const s = i / n; pb.ell(xs(s), sy(s), r(s), r(s), C.b, TG.BODY); }
  pb.each((x, y, i) => {
    if (pb.t[i] !== TG.BODY || pb.l[i] === 3) return;
    const s = Math.min(1, Math.max(0, (bx + L * 0.45 - x) / L));
    if (y + 0.5 > sy(s) + r(s) * 0.18) pb.m[i] = C.u;
  });
  if (q.beak) pb.line(xs(0) - 1, sy(0) + r(0) * 0.3, xs(0) + q.beak * S, sy(0) + r(0) * 0.5 + 0.3, C.b, Math.max(1.4, Rr * 0.42), Math.max(1.2, Rr * 0.3), 0, TG.SNOUT);
  if (q.dorsal) {
    const a = xs(0.36), b = xs(0.52), ta2 = sy(0.36) - r(0.36) * 0.85, tb = sy(0.52) - r(0.52) * 0.85;
    pb.poly([[a, ta2 + 1], [b - 1, tb - Rr * q.dorsal * 1.15], [b, tb + 1]], C.p, 0, TG.FIN);
  }
  if (q.fish) pb.poly([[xs(0.3), sy(0.3) - r(0.3) + 0.5], [xs(0.55), sy(0.55) - r(0.55) - Rr * 0.6], [xs(0.6), sy(0.6) - r(0.6) + 0.5]], C.p, 0, TG.FIN);
  if (q.grooves) for (const k of [0.45, 0.6, 0.75]) pb.line(xs(0.03), sy(0.03) + r(0.03) * k, xs(0.42), sy(0.42) + r(0.42) * k, mix(C.u, C.p, 0.35), 1, 1, 0, TG.MISC);
  if (q.grooves) for (let k = 0; k < 7; k++) pb.set(xs(0.05 + hash2(k, 1) * 0.15), sy(0.1) - r(0.1) * (0.4 + hash2(k, 2) * 0.4), 0xd8d8d0, 3, TG.MISC);
  if (q.fish) for (let y = -Rr; y <= Rr; y++) { if (pb.tagAt(xs(0.42), sy(0.42) + y) === TG.BODY) pb.recol(xs(0.42), sy(0.42) + y, 0xffffff); if (pb.tagAt(xs(0.43) + 1, sy(0.43) + y) === TG.BODY) pb.recol(xs(0.43) + 1, sy(0.43) + y, 0xffffff); }
  if (q.pat === 'spots') pb.each((x, y, i) => { if (pb.t[i] === TG.BODY && hash2(x, y, 4) < 0.09 && pb.m[i] === C.b) pb.m[i] = C.p; });
  // peitoral perto
  if (q.pect || q.seal) pb.ell(xs(0.24), sy(0.24) + r(0.24) * 0.65, Rr * 0.65 * (q.pect || 1), 1.3 * S + 0.5, C.p, TG.FIN, { ang: 0.6 + Math.sin(ph * TAU) * 0.3 });
  // rosto
  const ex = xs(q.seal ? 0.09 : 0.1), ey = sy(0.1) - r(0.1) * (q.seal ? 0.25 : 0.1);
  if (pose === 'sleep' || pose === 'dizzy') pb.set(ex, ey + 0.5, 0x222222, 3, TG.EYE);
  else if (q.seal || age === 0 || q.fish) { pb.rect(Math.round(ex) - 1, Math.round(ey), 2, 2, C.e, 3, TG.EYE); pb.set(Math.round(ex) - 1, Math.round(ey), 0xffffff, 3, TG.EYE); }
  else pb.set(ex, ey, C.e, 3, TG.EYE);
  if (q.beak && !q.seal) for (let k = 0; k < 3; k++) pb.set(xs(0) + q.beak * S * 0.3 - k * 1.2, sy(0) + r(0) * 0.6 + 0.6 + (k === 2 ? -0.6 : 0), mix(C.u, C.p, 0.6), 3, TG.MISC);
  if (q.tusks) for (const o of [0, 1.5]) pb.line(xs(0.03) - o, sy(0.03) + r(0.03) * 0.5, xs(0.04) - o - 0.5, sy(0.03) + r(0.03) * 0.5 + 6 * S, C.x, 1.3, 1, 0, TG.X);
  if (q.whisk) { const wx = xs(0.02), wy = sy(0.02) + r(0.02) * 0.2; pb.ell(wx, wy, 1.6 * S + 0.4, 1.2 * S + 0.3, mix(C.u, 0xffffff, 0.4), TG.SNOUT, { flat: true }); pb.set(wx + 2, wy - 0.5, 0xf0f0f0, 3, TG.MISC); pb.set(wx + 2, wy + 1, 0xf0f0f0, 3, TG.MISC); pb.set(wx + 1, wy - 1.5, C.n, 3, TG.MISC); }
}

// ---------- polvo, cavalo-marinho, água-viva, sacola, insetos ----------
function octo(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const S = AS[age] + 0.15;
  const mx = GX, my = GY - 16 * S;
  for (let k = 0; k < 6; k++) {
    const far = k % 2 === 0, col = far ? dk(C.b, 0.25) : C.b;
    let x = mx - 3 * S + k * 1.4 * S, y = my + 4 * S; const pts = [[x, y]];
    for (let j = 1; j <= 6; j++) { x += (-0.6 + Math.sin(ph * TAU + k * 1.3 + j * 0.8) * 0.9) * S; y += 1.7 * S; pts.push([x, y]); }
    pb.path(pts, col, 2.6 * S, 1, far ? -1 : 0, TG.LEG);
    if (!far) for (let j = 2; j < 6; j += 2) pb.set(pts[j][0] + 1, pts[j][1], C.u, 3, TG.MISC);
  }
  pb.ell(mx - 1 * S, my - 2 * S, 6 * S, 7.5 * S, C.b, TG.BODY, { ang: -0.45 + Math.sin(ph * TAU) * 0.08 });
  pb.ell(mx + 1 * S, my + 2.5 * S, 4.6 * S, 3.4 * S, C.b, TG.HEAD);
  pb.each((x, y, i) => { if (pb.t[i] === TG.BODY && hash2(x, y, 8) < 0.12 && pb.l[i] !== 3) pb.m[i] = C.u; });
  for (const ox of [-1.2, 2.6]) { const ix = Math.round(mx + ox * S), iy = Math.round(my + 1.5 * S); pb.rect(ix, iy, 2, 2, 0xfff4c0, 3, TG.EYE); pb.rect(ix, iy + 1, 2, 1, 0x111111, 3, TG.EYE); }
}
function seahorse(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const S = AS[age] + 0.1; const b = Math.sin(ph * TAU) * 0.6;
  const x0 = GX, y0 = GY - 20 * S + b;
  const pts = [];
  for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([x0 + Math.sin(t * 2.6 + 0.4) * 2.4 * S - t * 1.5 * S, y0 + t * 13 * S]); }
  const cx = x0 - 2.4 * S, cy = y0 + 15 * S;
  for (let k = 0; k <= 8; k++) { const a = Math.PI * 0.1 + k * 0.5, rr = 3.2 * S * (1 - k * 0.09); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  pb.path(pts, C.b, 4.6 * S, 1.2, 0, TG.BODY);
  pb.ell(x0 - 1 * S, y0 + 5 * S, 3.2 * S, 4.2 * S, C.b, TG.BODY);
  pb.ell(x0 - 3.6 * S, y0 + 4.5 * S, 1.3, 2.4 * S, C.u, TG.FIN, { ang: Math.sin(ph * TAU * 3) * 0.5, flat: true });
  pb.ell(x0 + 0.5 * S, y0 - 2 * S, 2.6 * S, 2.3 * S, C.b, TG.HEAD);
  pb.line(x0 + 2 * S, y0 - 1.5 * S, x0 + 6 * S, y0 - 0.5 * S, C.b, 1.8 * S, 1.4, 0, TG.SNOUT);
  pb.set(x0 - 0.5 * S, y0 - 4.6 * S, C.p, 0, TG.X); pb.set(x0 + 0.5 * S, y0 - 4.8 * S, C.p, 0, TG.X);
  pb.each((x, y, i) => { if (pb.t[i] === TG.BODY && y % 2 === 0 && pb.l[i] !== 3) pb.m[i] = mix(C.b, C.p, 0.5); });
  pb.set(x0 + 1.2 * S, y0 - 2.5 * S, 0x111111, 3, TG.EYE);
}
function jelly(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const p = Math.sin(ph * TAU);
  const cx = GX, cy = GY - 14, w = 5.5 + p * 0.8, h = 4.5 - p * 0.5;
  for (let k = 0; k < 5; k++) { let x = cx - 3.5 + k * 1.8, y = cy + 1; const pts = [[x, y]]; for (let j = 1; j <= 5; j++) { x += Math.sin(ph * TAU + k + j) * 0.7; y += 2; pts.push([x, y]); } pb.path(pts, k % 2 ? C.p : C.u, 1, 1, 0, TG.LEG); }
  pb.ell(cx, cy, w, h, C.b, TG.BODY, { clipY: cy + 0.5 });
  pb.ell(cx, cy - 1, w * 0.5, h * 0.45, C.u, TG.BODY, { flat: true, lit: 3 });
}
function bag(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const p = Math.sin(ph * TAU);
  const cx = GX, cy = GY - 12;
  pb.poly([[cx - 5, cy - 4], [cx + 5 + p, cy - 4], [cx + 6, cy + 5], [cx + 2, cy + 7 + p], [cx - 2, cy + 6], [cx - 6 - p, cy + 4]], C.b, 0, TG.BODY);
  pb.line(cx - 4, cy - 4, cx - 3, cy - 8, C.b, 1.5, 1.2, 0, TG.X); pb.line(cx + 3, cy - 4, cx + 4, cy - 8, C.b, 1.5, 1.2, 0, TG.X);
  pb.each((x, y, i) => { if (pb.t[i] === TG.BODY && hash2(x, y, 3) < 0.15) pb.m[i] = C.p; });
}
function insect(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const up = pose === 'jump';
  const y = GY - 3 - (up ? 2 : 0);
  pb.ell(GX, y, 3, 1.3, C.b, TG.BODY);
  pb.ell(GX + 3, y - 0.5, 1.4, 1.2, C.b, TG.HEAD);
  pb.line(GX - 1, y, up ? GX - 4 : GX - 3, up ? y + 3 : y - 2, C.p, 1, 1, 0, TG.LEG);
  if (!up) pb.line(GX - 3, y - 2, GX - 4, y + 2, C.p, 1, 1, 0, TG.LEG);
  pb.line(GX + 1, y + 1, GX + 1, GY - 0.5, C.p, 1, 1, 0, TG.LEG);
  pb.line(GX + 4, y - 1, GX + 6, y - 4, C.p, 1, 1, 0, TG.X);
  pb.set(GX + 3.5, y - 1, 0x111111, 3, TG.EYE);
}
function butterfly(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const f = Math.floor(ph * 3) % 3;
  const cx = GX, cy = GY - 8;
  const h = [4, 2.2, 0.8][f];
  pb.ell(cx - 1.2, cy - h * 0.6, 2.4, h, C.b, TG.WING, { flat: true });
  pb.ell(cx + 1.2, cy - h * 0.5, 2.0, h * 0.85, C.b, TG.WING, { flat: true });
  if (h > 1) { pb.set(cx - 1.2, cy - h * 0.7, C.u, 3, TG.MISC); pb.set(cx + 1.4, cy - h * 0.6, C.u, 3, TG.MISC); }
  pb.line(cx, cy - 2, cx, cy + 2, C.p, 1, 1, 0, TG.BODY);
}
function firefly(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); pb.set(GX, GY - 3, C.b, 0, TG.BODY); pb.set(GX - 1, GY - 3, C.p, 3, TG.BODY); pb.set(GX, GY - 4, 0xc8d8ff, 3, TG.WING);
}

// ---------- pessoas ----------
function man(p, pose, ph, age, pb, GX, GY) {
  const C = cc(p); const kid = !!p.kid, K = kid ? 0.82 : 1;
  const skin = hex(p.skin);
  const legL = 7 * K, tor = 7 * K, hr = 3.2 * (kid ? 1.02 : 1);
  const s = Math.sin(ph * TAU);
  let bob = 0, lean = 0, legA = 0, armA = 0.15, aim = false, recoil = 0, armUp = 0, stun = false, jump = false;
  switch (pose) {
    case 'idle': bob = ph >= 0.5 ? 0.5 : 0; break;
    case 'walk': legA = s * 0.5; armA = -s * 0.45; bob = Math.abs(s) * -0.6 + 0.3; break;
    case 'run': legA = s * 0.85; armA = -s * 0.9; lean = 0.12; bob = Math.abs(s) * -1.2 + 0.5; break;
    case 'aim': aim = true; break;
    case 'shoot': aim = true; recoil = 1; break;
    case 'throw': armUp = 1; break;
    case 'stun': stun = true; lean = s * 0.08; break;
    case 'jump': jump = true; legA = 0.5; armA = -0.7; break;
    case 'wave': armUp = ph < 0.5 ? 1 : 0.65; break;
    case 'build': armUp = ph < 0.5 ? 1 : 0.15; break;
  }
  const hipX = GX, hipY = GY - legL + bob;
  for (const side of [-1, 1]) {
    const far = side < 0, a = legA * side;
    let lift = 0;
    if (pose === 'walk' || pose === 'run') lift = Math.max(0, Math.sin(ph * TAU + (far ? Math.PI : 0) + Math.PI / 2)) * (pose === 'run' ? 2.2 : 1.2);
    if (jump) lift = far ? 1.5 : 2.6;
    const fx = hipX + Math.sin(a) * legL * 0.9, fy = GY - lift;
    const kx = (hipX + fx) / 2 + (lift > 0.3 ? 1.2 : 0.3), ky = (hipY + fy) / 2;
    const col = far ? dk(C.pants, 0.25) : C.pants, lit = far ? -1 : 0;
    const shin = kid ? (far ? dk(skin, 0.2) : skin) : col;
    pb.line(hipX + (far ? -0.5 : 0.5), hipY, kx, ky, col, 2.3 * K + 0.2, 2, lit, TG.LEG);
    pb.line(kx, ky, fx, fy - 1, shin, 2, 1.8, lit, TG.LEG);
    pb.rect(Math.round(fx) - 1, Math.round(fy) - 2, 3, 2, far ? dk(C.boots, 0.25) : C.boots, lit, TG.LEG);
  }
  const shX = hipX + lean * tor, shY = hipY - tor;
  const armL = 5.6 * K;
  const arm = (far) => {
    const ax = shX + 0.5, ay = shY + 1.5;
    let hxp, hyp;
    if (aim && !far) { hxp = ax + 5 - recoil; hyp = ay + 1.5; }
    else if (armUp && !far) { hxp = ax + 1.5 + (1 - armUp) * 2; hyp = ay - armL * armUp + (1 - armUp) * 3; }
    else if (stun) { hxp = ax + (far ? -3 : 3); hyp = ay - 2; }
    else { const a = armA * (far ? -1 : 1); hxp = ax + Math.sin(a) * armL; hyp = ay + Math.cos(a) * armL; }
    const col = far ? dk(C.shirt, 0.25) : C.shirt;
    pb.line(ax, ay, hxp, hyp, col, 2, 1.8, far ? -1 : 0, TG.BODY);
    pb.set(hxp, hyp, far ? dk(skin, 0.2) : skin, 0, TG.HEAD);
    return [hxp, hyp];
  };
  arm(true);
  if (p.pack) pb.ell(shX - 3.2 * K, shY + tor * 0.42, 1.9 * K, tor * 0.4, C.pack, TG.X);
  pb.ell(shX + 0.3, shY + tor / 2, 2.8 * K, tor / 2 + 0.4, C.shirt, TG.BODY);
  pb.rect(shX - 2.4 * K, hipY - 1, 5 * K, 1, C.belt ?? 0x2a2a2a, 0, TG.BODY);
  // cabeça
  const hcx = shX + 0.8 + lean * 2, hcy = shY - hr + 0.6;
  pb.ell(hcx, hcy, hr * 0.95, hr, skin, TG.HEAD);
  pb.set(hcx + hr * 0.95, hcy + 0.4, dk(skin, 0.12), 0, TG.HEAD);
  const hat = p.hat || p.hair;
  if (hat === 'helmet') { pb.ell(hcx - 0.3, hcy - hr * 0.35, hr * 1.15, hr * 0.88, C.hat, TG.X, { clipY: Math.floor(hcy - 0.2) }); pb.rect(hcx - hr * 1.1, hcy - 0.6, hr * 2.4, 1, dk(C.hat, 0.2), 0, TG.X); }
  else if (hat === 'beret') { pb.ell(hcx - 0.8, hcy - hr * 0.72, hr * 1.1, hr * 0.5, C.hat, TG.X); }
  else {
    const hc = C.hair;
    if (hat === 'long' || hat === 'puffs') pb.ell(hcx - hr * 0.5, hcy + hr * 0.6, hr * 0.7, hr * 1.25, hc, TG.X);
    pb.ell(hcx - 0.3, hcy - hr * 0.35, hr * 1.05, hr * 0.78, hc, TG.X, { clipY: Math.floor(hcy - 0.5) });
    pb.ell(hcx - hr * 0.5, hcy + 0.2, hr * 0.55, hr * 0.9, hc, TG.X);
    if (hat === 'puffs') { pb.disc(hcx - hr * 0.6, hcy - hr * 1.15, 2.2, hc, 0, TG.X); pb.disc(hcx - hr * 1.35, hcy - hr * 0.35, 2.1, hc, 0, TG.X); }
    if (hat === 'cap') { pb.ell(hcx - 0.2, hcy - hr * 0.55, hr * 1.05, hr * 0.6, C.hat, TG.X, { clipY: Math.floor(hcy - 0.6) }); pb.rect(hcx + 0.5, hcy - hr * 0.6, 3.5, 1, dk(C.hat, 0.15), 0, TG.X); }
  }
  const ix = Math.round(hcx + hr * 0.45), iy = Math.round(hcy - 0.2);
  if (stun) { pb.set(ix, iy, 0x2a1010, 3, TG.EYE); pb.set(ix - 1, iy - 1, 0x2a1010, 3, TG.EYE); }
  else pb.set(ix, iy, 0x1a1010, 3, TG.EYE);
  if (kid && pose !== 'stun') pb.set(ix - 0.5, iy + 2, dk(skin, 0.3), 3, TG.EYE);
  // equipamento
  const gun = C.gun;
  if (p.gear === 'rifle' || p.gear === 'net') {
    const net = p.gear === 'net';
    if (aim) {
      pb.rect(shX - 1, shY + 2.4 + (net ? -0.5 : 0), 10 - recoil, net ? 3 : 2, gun, 0, TG.X);
      if (net) pb.ell(shX + 9.5 - recoil, shY + 3, 1.6, 2, 0xd8d0b0, TG.X, { flat: true });
      else pb.set(shX + 9 - recoil, shY + 2.4, 0xd83030, 3, TG.X);
      if (recoil) { pb.set(shX + 10, shY + 2, 0xfff0a0, 3, TG.X); pb.set(shX + 11, shY + 3, 0xffd060, 3, TG.X); }
    } else {
      pb.line(shX - 2, hipY - 1, shX + 4, shY + 1.5, gun, net ? 2.6 : 2, 2, 0, TG.X);
      if (net) pb.disc(shX + 4.5, shY + 1, 1.4, 0xd8d0b0, 0, TG.X);
    }
  }
  if (p.gear === 'mega') {
    if (aim) pb.poly([[shX + 4, shY + 2], [shX + 8, shY + 0.5], [shX + 8, shY + 5], [shX + 4, shY + 3.5]], C.gun, 0, TG.X);
    else pb.rect(shX + 2.5, hipY - 3, 2, 3, C.gun, 0, TG.X);
  }
  arm(false);
  if (pose === 'build') pb.line(shX + 2, shY - armL * 0.7, shX + 5, shY - armL * 0.9, 0x8a5a2a, 1.2, 1.2, 0, TG.X), pb.rect(shX + 4, shY - armL * 1.1, 3, 2, 0x6a6a72, 0, TG.X);
  if (p.camo) pb.each((x, y, i) => {
    const t = pb.t[i]; if ((t !== TG.BODY && t !== TG.LEG) || pb.l[i] === 3) return;
    if (pb.m[i] !== C.shirt && pb.m[i] !== C.pants && pb.m[i] !== dk(C.shirt, 0.25) && pb.m[i] !== dk(C.pants, 0.25)) return;
    const h = hash2(Math.floor(x / 2), Math.floor(y / 2), 17);
    if (h < 0.28) pb.m[i] = C.c1; else if (h > 0.8) pb.m[i] = C.c2;
  });
}
function diver(p, pose, ph, age, pb, GX, GY) {
  const C = cc(p); const s = Math.sin(ph * TAU);
  const bx = GX, by = GY - 7;
  for (const side of [-1, 1]) {
    const far = side < 0, k = s * (far ? -1 : 1) * 2.2;
    const col = far ? dk(C.suit, 0.2) : C.suit;
    pb.line(bx - 5, by + 0.5, bx - 10, by + k * 0.6, col, 2.2, 2, far ? -1 : 0, TG.LEG);
    pb.line(bx - 10, by + k * 0.6, bx - 15, by + k * 1.3, far ? dk(C.fin, 0.25) : C.fin, 2.6, 1.2, 0, TG.LEG);
  }
  pb.rect(bx - 5, by - 4.6, 8, 2.2, C.tank, 0, TG.X);
  pb.ell(bx, by, 6.5, 2.7, C.suit, TG.BODY);
  pb.ell(bx + 7.2, by - 1.2, 2.7, 2.6, C.suit, TG.HEAD);
  pb.rect(bx + 8, by - 2.4, 2, 2, C.mask, 3, TG.EYE);
  const st = pose === 'stun';
  pb.line(bx + 3, by + 0.5, bx + 9, by + (st ? -3 : 2), C.suit, 2, 1.8, 0, TG.BODY);
  if (!st) { pb.rect(bx + 8, by + 1.5, 6, 2, C.gun, 0, TG.X); pb.disc(bx + 14.5, by + 2.5, 1.3, C.net, 0, TG.X); }
  if (st) { pb.set(bx + 11, by - 5, 0xbfe8ff, 3, TG.MISC); pb.set(bx + 12, by - 7, 0xbfe8ff, 3, TG.MISC); }
}

// ---------- veículos ----------
function vehicle(q, pose, ph, age, pb, GX, GY) {
  const C = cc(q); const f = Math.floor(ph * 2) % 2;
  const camo = () => pb.each((x, y, i) => { if (pb.t[i] !== TG.BODY || pb.l[i] === 3) return; const h = hash2(Math.floor(x / 3), Math.floor(y / 2), 23); if (h < 0.3) pb.m[i] = C.c1; else if (h > 0.78) pb.m[i] = C.c2; });
  const wheel = (wx, wy, r) => { pb.disc(wx, wy, r, 0x1c1a1a, 0, TG.MISC); pb.disc(wx, wy, r * 0.45, 0x8a8a8a, 0, TG.MISC); if (f) { pb.set(wx - r * 0.75, wy, 0x5a5a5a, 3, TG.MISC); pb.set(wx + r * 0.6, wy, 0x5a5a5a, 3, TG.MISC); } else { pb.set(wx, wy - r * 0.75, 0x5a5a5a, 3, TG.MISC); pb.set(wx, wy + r * 0.6, 0x5a5a5a, 3, TG.MISC); } };
  const helmetHead = (x, y, skin, hat) => { pb.ell(x, y, 2.6, 2.8, skin, TG.HEAD); pb.ell(x - 0.3, y - 1, 3, 2.3, hat, TG.X, { clipY: Math.floor(y - 0.3) }); pb.set(x + 1.6, y, 0x1a1010, 3, TG.EYE); };
  switch (q.v) {
    case 'jeep': {
      pb.line(GX - 15, GY - 13, GX - 15, GY - 22, C.p, 1.6, 1.6, 0, TG.X);
      pb.line(GX - 15, GY - 22, GX + 3, GY - 22, C.p, 1.6, 1.6, 0, TG.X);
      helmetHead(GX - 4, GY - 16, C.skin, C.hat);
      pb.rect(GX - 20, GY - 13, 36, 7, C.b, 0, TG.BODY);
      pb.poly([[GX + 15, GY - 13], [GX + 22, GY - 11], [GX + 22, GY - 6], [GX + 15, GY - 6]], C.b, 0, TG.BODY);
      pb.rect(GX - 20, GY - 13, 37, 1, mix(C.b, 0xffffff, 0.25), 3, TG.BODY);
      pb.line(GX + 8, GY - 13, GX + 5, GY - 20, C.p, 1.2, 1.2, 0, TG.X);
      pb.line(GX + 6.5, GY - 14, GX + 4.5, GY - 18.5, 0x9fd8f0, 1.4, 1.4, 3, TG.X);
      pb.disc(GX - 21, GY - 10, 2.6, 0x1c1a1a, 0, TG.MISC);
      camo();
      for (const wx of [GX - 11, GX + 12]) { pb.ell(wx, GY - 6, 5.2, 3, dk(C.b, 0.4), TG.MISC, { clipY: GY - 6 }); wheel(wx, GY - 4.2, 4.2); }
      pb.rect(GX + 20, GY - 11, 2, 2, 0xfff2a0, 3, TG.X);
      break;
    }
    case 'heli': {
      pb.line(GX - 4, GY - 14, GX - 34, GY - 17, C.b, 5, 2.2, 0, TG.BODY);
      pb.poly([[GX - 31, GY - 17], [GX - 37, GY - 26], [GX - 34, GY - 16]], C.b, 0, TG.BODY);
      pb.ell(GX + 6, GY - 13, 14, 8, C.b, TG.BODY);
      camo();
      pb.ell(GX + 13, GY - 14.5, 6, 4.4, 0x9fd8f0, TG.X, { only: [TG.BODY], recolor: true });
      pb.set(GX + 11, GY - 16, 0xe8fbff, 3, TG.X);
      pb.rect(GX + 4, GY - 23, 2, 3, 0x2a2a2a, 0, TG.X);
      if (f) pb.line(GX - 22, GY - 24, GX + 32, GY - 24, 0x2a2a2a, 1.3, 1.3, 0, TG.X); else pb.line(GX - 6, GY - 24, GX + 16, GY - 24, 0x3a3a3a, 1.3, 1.3, 0, TG.X);
      if (f) pb.line(GX - 36, GY - 22, GX - 36, GY - 12, 0x3a3a3a, 1, 1, 0, TG.X); else pb.line(GX - 40, GY - 17, GX - 32, GY - 17, 0x3a3a3a, 1, 1, 0, TG.X);
      pb.line(GX - 6, GY - 1.5, GX + 19, GY - 1.5, 0x2a2a2a, 1.4, 1.4, 0, TG.MISC);
      pb.line(GX - 2, GY - 6, GX - 3, GY - 2, 0x2a2a2a, 1.2, 1.2, 0, TG.MISC);
      pb.line(GX + 13, GY - 6, GX + 14, GY - 2, 0x2a2a2a, 1.2, 1.2, 0, TG.MISC);
      pb.rect(GX + 16, GY - 7, 3, 2, 0xe0e0e0, 3, TG.X);
      break;
    }
    case 'truck': {
      pb.rect(GX - 30, GY - 30, 40, 20, C.tarp, 0, TG.BODY);
      pb.rect(GX - 30, GY - 31, 40, 2, dk(C.tarp, 0.2), 0, TG.BODY);
      pb.rect(GX - 22, GY - 26, 22, 12, 0xeeeae0, 3, TG.X);
      for (let x = GX - 20; x < GX - 2; x += 3) pb.rect(x, GY - 25, 1, 10, 0x4a4a4a, 3, TG.X);
      pb.rect(GX - 21, GY - 25, 20, 1, 0x4a4a4a, 3, TG.X); pb.rect(GX - 21, GY - 16, 20, 1, 0x4a4a4a, 3, TG.X);
      pb.rect(GX - 31, GY - 11, 54, 4, dk(C.b, 0.3), 0, TG.MISC);
      pb.poly([[GX + 11, GY - 25], [GX + 20, GY - 25], [GX + 25, GY - 17], [GX + 25, GY - 9], [GX + 11, GY - 9]], C.b, 0, TG.BODY);
      pb.poly([[GX + 13, GY - 23], [GX + 19, GY - 23], [GX + 22, GY - 18], [GX + 13, GY - 18]], 0x9fd8f0, 3, TG.X);
      camo();
      for (const wx of [GX - 22, GX - 12, GX + 16]) wheel(wx, GY - 5, 5);
      pb.rect(GX + 24, GY - 14, 2, 2, 0xfff2a0, 3, TG.X);
      break;
    }
    case 'boat': {
      pb.rect(GX - 16, GY - 12, 4, 7, 0x2a2a2a, 0, TG.X);
      helmetHead(GX - 1, GY - 12, C.skin, C.hat);
      pb.ell(GX + 0, GY - 6, 7, 3.5, 0x5a6b3a, TG.BODY, { clipY: GY - 6 });
      pb.ell(GX, GY - 4, 17, 4.2, C.b, TG.BODY);
      pb.rect(GX - 16, GY - 6, 33, 1, mix(C.b, 0xffffff, 0.3), 3, TG.MISC);
      pb.rect(GX - 19, GY - 9, 3, 7, 0x3a3a3a, 0, TG.X);
      break;
    }
    case 'drone': {
      pb.rect(GX - 4, GY - 8, 8, 3, C.b, 0, TG.BODY);
      pb.line(GX - 7, GY - 9, GX + 7, GY - 9, C.b, 1, 1, 0, TG.X);
      if (f) { pb.line(GX - 10, GY - 10, GX - 4, GY - 10, 0x8a8a8a, 1, 1, 3, TG.X); pb.line(GX + 4, GY - 10, GX + 10, GY - 10, 0x8a8a8a, 1, 1, 3, TG.X); }
      else { pb.line(GX - 9, GY - 10, GX - 5, GY - 10, 0x5a5a5a, 1, 1, 3, TG.X); pb.line(GX + 5, GY - 10, GX + 9, GY - 10, 0x5a5a5a, 1, 1, 3, TG.X); }
      pb.set(GX + 3, GY - 6, C.p, 3, TG.X);
      pb.set(GX - 1, GY - 5, 0x5a5a5a, 0, TG.X);
      break;
    }
  }
}

const DRAW = { q: quad, b: bird, t: turtle, s: sea, o: octo, h2: seahorse, j: jelly, bag, i: insect, fly: butterfly, ff: firefly, man, diver, veh: vehicle };
const POSES = {
  q: { idle: 4, walk: 6, run: 6, jump: 1, fall: 1, crouch: 4, lie: 2, sleep: 2, pounce: 1, swim: 4, eat: 2, happy: 2, dizzy: 2, roar: 1 },
  b: { idle: 4, walk: 4, fly: 4, glide: 1, jump: 1, fall: 1, eat: 2, happy: 2, dizzy: 2, lie: 2, sleep: 2, pounce: 1 },
  t: { idle: 4, swim: 6, eat: 2, happy: 2, dizzy: 2, pounce: 1, sleep: 2 },
  s: { idle: 4, swim: 6, happy: 2, dizzy: 2, pounce: 1, sleep: 2 },
  o: { idle: 4 }, h2: { idle: 4 }, j: { idle: 4 }, bag: { idle: 2 }, i: { idle: 1, jump: 1 }, fly: { idle: 3 }, ff: { idle: 1 },
  man: { idle: 2, walk: 6, run: 6, aim: 1, shoot: 1, throw: 1, stun: 2, jump: 1, wave: 2, build: 2 },
  diver: { idle: 4, aim: 1, stun: 2 },
  veh: { idle: 2 },
};
export const FPS = { idle: 3, walk: 9, run: 14, jump: 1, fall: 1, crouch: 6, lie: 1.2, sleep: 0.8, pounce: 1, swim: 7, eat: 4, happy: 8, dizzy: 4, roar: 1, fly: 12, glide: 1, aim: 1, shoot: 1, throw: 1, stun: 4, wave: 4, build: 5 };
const CHAIN = {
  run: ['walk', 'swim', 'idle'], walk: ['swim', 'idle'], crouch: ['walk', 'swim', 'idle'], lie: ['sleep', 'idle'], sleep: ['lie', 'idle'],
  fly: ['jump', 'swim', 'idle'], glide: ['fall', 'swim', 'idle'], jump: ['fly', 'fall', 'swim', 'idle'], fall: ['glide', 'jump', 'swim', 'idle'],
  pounce: ['jump', 'run', 'swim', 'idle'], eat: ['idle'], happy: ['idle'], dizzy: ['stun', 'idle'], roar: ['happy', 'idle'], swim: ['walk', 'idle'],
  aim: ['idle'], shoot: ['aim', 'idle'], throw: ['aim', 'idle'], stun: ['dizzy', 'idle'], wave: ['happy', 'idle'], build: ['idle'],
};

const CACHE = new Map();
export function spriteSet(id, age = 2) {
  const key = id + ':' + age;
  if (CACHE.has(key)) return CACHE.get(key);
  const q = SP[id];
  if (!q) throw new Error('espécie desconhecida ' + id);
  const box = q.box || (q.k === 's' ? [100, 60] : [96, 84]);
  const GX = Math.round(box[0] / 2), GY = box[1] - 12;
  const raw = {}; let bb = null;
  for (const [pose, n] of Object.entries(POSES[q.k])) {
    raw[pose] = [];
    for (let f = 0; f < n; f++) {
      const pb = new PB(box[0], box[1]);
      DRAW[q.k](q, pose, f / n, age, pb, GX, GY);
      pb.outline();
      const b = pb.bbox();
      if (b) bb = bb ? { x0: Math.min(bb.x0, b.x0), y0: Math.min(bb.y0, b.y0), x1: Math.max(bb.x1, b.x1), y1: Math.max(bb.y1, b.y1) } : b;
      raw[pose].push(pb);
    }
  }
  const poses = {};
  for (const [pose, arr] of Object.entries(raw)) poses[pose] = { fps: FPS[pose] || 4, frames: arr.map((pb) => pb.toCanvas(bb)) };
  const set = { id, kind: q.k, poses, w: bb.x1 - bb.x0 + 1, h: bb.y1 - bb.y0 + 1, ax: GX - bb.x0, ay: GY - bb.y0 };
  CACHE.set(key, set);
  return set;
}
export function frameOf(set, pose, t) {
  let a = set.poses[pose];
  if (!a) { for (const alt of CHAIN[pose] || []) if (set.poses[alt]) { a = set.poses[alt]; break; } }
  if (!a) a = set.poses.idle || Object.values(set.poses)[0];
  return a.frames[Math.floor(Math.max(0, t) * a.fps) % a.frames.length];
}
export function drawSprite(ctx, set, pose, t, x, y, flip = false, alpha = 1, rot = 0) {
  const cv = frameOf(set, pose, t);
  const X = Math.round(x), Y = Math.round(y);
  if (alpha !== 1) ctx.globalAlpha = alpha;
  if (flip || rot) {
    ctx.save(); ctx.translate(X, Y - (rot ? set.h * 0.4 : 0));
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(cv, -set.ax, -set.ay + (rot ? set.h * 0.4 : 0));
    ctx.restore();
  } else ctx.drawImage(cv, X - set.ax, Y - set.ay);
  if (alpha !== 1) ctx.globalAlpha = 1;
}
// retrato (cabeça) para chat e menus
const PORT = new Map();
export function portrait(id, size = 48, bg = '#2a2119') {
  const k = id + size + bg;
  if (PORT.has(k)) return PORT.get(k);
  const set = spriteSet(id, 2);
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
  const fr = frameOf(set, 'idle', 0);
  const sc = Math.max(1, Math.floor((size * 0.9) / Math.max(fr.width, fr.height)));
  ctx.drawImage(fr, Math.round((size - fr.width * sc) / 2), Math.round((size - fr.height * sc) / 2), fr.width * sc, fr.height * sc);
  PORT.set(k, cv);
  return cv;
}

// ---------- itens ----------
const ITEMS = {};
export function item(name, f = 0) {
  if (!ITEMS[name]) ITEMS[name] = makeItem(name);
  const a = ITEMS[name];
  return a[f % a.length];
}
export function itemFrames(name) { if (!ITEMS[name]) ITEMS[name] = makeItem(name); return ITEMS[name]; }
function finish(pb) { pb.outline(); return pb.toCanvas(pb.bbox() || undefined); }
function makeItem(name) {
  const out = [];
  const G = 0xffc928, GD = 0xc98612, GL = 0xfff3a0;
  switch (name) {
    case 'coin':
      for (const w of [3.5, 3, 2, 0.9, 2, 3]) { const pb = new PB(11, 11); pb.ell(5.5, 5.5, w, 3.5, G, TG.BODY); if (w > 1.5) { pb.ell(5.5, 5.5, w * 0.5, 1.8, GD, TG.MISC, { flat: true }); pb.set(5.5 - w * 0.4, 3.5, GL, 3, TG.MISC); } out.push(finish(pb)); }
      break;
    case 'bigcoin':
      for (const w of [5.5, 4.6, 3, 1.2, 3, 4.6]) { const pb = new PB(15, 15); pb.ell(7.5, 7.5, w, 5.5, G, TG.BODY); if (w > 2.5) { star(pb, 7.5, 7.5, Math.min(w, 5.5) * 0.62, GL); } out.push(finish(pb)); }
      break;
    case 'star':
      for (let k = 0; k < 4; k++) { const pb = new PB(19, 19); star(pb, 9.5, 9.5, 6.2, G, k * 0.12); star(pb, 9.5, 9.5, 3.4, GL, k * 0.12); out.push(finish(pb)); }
      break;
    case 'dart': { const pb = new PB(10, 5); pb.rect(1, 2, 5, 1, 0xc8c8d0, 0, 1); pb.rect(6, 2, 2, 1, 0x707078, 0, 1); pb.rect(0, 1, 2, 3, 0xe83030, 3, 1); out.push(finish(pb)); break; }
    case 'net':
      for (let k = 0; k < 2; k++) { const pb = new PB(18, 14); for (let x = 2; x <= 15; x += 3) pb.line(x, 2 + k, x + (k ? 1 : -1), 12, 0xd8d0b0, 1, 1, 3, 1); for (let y = 2; y <= 12; y += 3) pb.line(2, y, 15, y + (k ? -1 : 1), 0xd8d0b0, 1, 1, 3, 1); out.push(finish(pb)); }
      break;
    case 'cage': case 'cageOpen': {
      const pb = new PB(30, 26); const open = name === 'cageOpen';
      pb.rect(2, 22, 26, 3, 0x3a3a40, 0, 1); pb.rect(2, 3, 26, 2, 0x5a5a62, 0, 1);
      for (let x = 3; x <= 27; x += 3) { if (open && x > 18) continue; pb.rect(x, 5, 1, 17, 0x8a8a94, 0, 1); }
      if (open) pb.line(19, 5, 27, 9, 0x8a8a94, 1, 1, 0, 1);
      pb.rect(13, 12, 3, 3, 0xd8b040, 3, 1);
      out.push(finish(pb)); break;
    }
    case 'stone': case 'stoneOn': {
      const on = name === 'stoneOn'; const pb = new PB(20, 18);
      pb.ell(10, 11, 8, 6.5, 0x8a8478, TG.BODY); pb.ell(10, 16, 8, 2, 0x6a6458, TG.BODY, { flat: true, lit: -1 });
      const pc = on ? 0x7ff0e0 : 0x4a453e;
      pb.disc(10, 12, 2, pc, 3, 1); for (const [dx, dy] of [[-2.6, -2.4], [-0.8, -3.6], [1.2, -3.6], [2.8, -2.2]]) pb.set(10 + dx, 12 + dy, pc, 3, 1);
      out.push(finish(pb)); break;
    }
    case 'fruta': { const pb = new PB(10, 11); pb.line(5, 1, 5, 3, 0x5a3a1a, 1, 1, 0, 1); pb.ell(6.5, 2, 1.6, 0.8, 0x4aa040, 1, { flat: true }); pb.ell(5, 6.5, 3.4, 3.6, 0xe8402a, 1); out.push(finish(pb)); break; }
    case 'acai': { const pb = new PB(12, 12); for (const [x, y] of [[4, 4], [7, 4], [5.5, 6.5], [3, 7], [8, 7], [5.5, 9]]) pb.disc(x, y, 1.6, 0x4a1a5a, 0, 1); pb.line(5.5, 1, 5.5, 4, 0x6a4a20, 1, 1, 0, 1); out.push(finish(pb)); break; }
    case 'frutinha': { const pb = new PB(12, 10); pb.line(2, 3, 10, 3, 0x4a3a2a, 1, 1, 0, 1); for (const [x, y] of [[3, 6], [6, 6.5], [9, 6]]) pb.disc(x, y, 1.6, 0xc8284a, 0, 1); pb.ell(6, 2, 2, 1, 0x3a8a3a, 1, { flat: true }); out.push(finish(pb)); break; }
    case 'capim': { const pb = new PB(12, 12); for (let k = 0; k < 5; k++) pb.line(3 + k * 1.5, 11, 1 + k * 2.4, 3 + (k % 2) * 2, k % 2 ? 0x7ac03a : 0x5aa02a, 1, 1, 0, 1); pb.ell(6, 4, 1.4, 2, 0xd8c040, 1); out.push(finish(pb)); break; }
    case 'bambu': { const pb = new PB(10, 16); pb.rect(4, 3, 3, 12, 0x8ac040, 0, 1); pb.rect(4, 8, 3, 1, 0x5a8a2a, 0, 1); pb.ell(7.5, 4, 2.6, 1, 0x5ab040, 1, { ang: -0.5, flat: true }); pb.ell(3, 5, 2.4, 1, 0x4a9a30, 1, { ang: 0.5, flat: true }); out.push(finish(pb)); break; }
    case 'alga': for (let k = 0; k < 2; k++) { const pb = new PB(10, 16); pb.path([[5, 15], [4 + k, 11], [6 - k, 7], [5, 2]], 0x3aa060, 2.2, 1.2, 0, 1); pb.ell(7, 9, 1.6, 1, 0x58c078, 1, { flat: true }); out.push(finish(pb)); } break;
    case 'peixeItem': { const pb = new PB(14, 9); pb.ell(6, 4.5, 4.5, 2.4, 0x9ab8d0, 1); pb.poly([[10, 4.5], [13, 2], [13, 7]], 0x7a98b0, 0, 1); pb.set(3, 4, 0x111111, 3, 1); out.push(finish(pb)); break; }
    case 'flor': { const pb = new PB(9, 12); pb.line(4.5, 11, 4.5, 5, 0x4a9a3a, 1, 1, 0, 1); for (const [dx, dy] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]]) pb.disc(4.5 + dx, 4 + dy, 1.2, 0xff8ad8, 0, 1); pb.set(4.5, 4, 0xffe040, 3, 1); out.push(finish(pb)); break; }
    case 'heartItem': { const pb = new PB(11, 11); pb.disc(3.8, 4.5, 2.4, 0xff4a6a, 0, 1); pb.disc(7.2, 4.5, 2.4, 0xff4a6a, 0, 1); pb.poly([[1.4, 5], [9.6, 5], [5.5, 9.6]], 0xff4a6a, 0, 1); pb.set(3, 3.5, 0xffd0d8, 3, 1); out.push(finish(pb)); break; }
  }
  return out;
}
function star(pb, cx, cy, r, c, rot = 0) {
  const pts = [];
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5 + rot; const rr = k % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  pb.poly(pts, c, 0, TG.BODY);
}
