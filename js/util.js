// Utilidades gerais: matemática, aleatoriedade, cores e entrada (teclado, toque, controle).
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
export const TAU = Math.PI * 2;

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + f() * (hi - lo);
  f.int = (lo, hi) => Math.floor(lo + f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  return f;
}
export const R = rng((Date.now() ^ 0x5f3759df) >>> 0);

export function hash2(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, s = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash2(i, 0, s), hash2(i + 1, 0, s), u);
}
export function fbm(x, s = 0) {
  return vnoise(x, s) * 0.55 + vnoise(x * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, s + 13) * 0.15;
}

// cores como inteiros 0xRRGGBB
export const hx = (s) => parseInt(s.replace('#', ''), 16);
export function mix(a, b, t) {
  const r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t;
  const g = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t;
  const c = (a & 255) + ((b & 255) - (a & 255)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(c);
}
export const css = (c, a = 1) => (a >= 1 ? '#' + (c >>> 0).toString(16).padStart(6, '0') : `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`);
export const hi = (c, t = 0.22) => mix(c, 0xfff6d8, t);
export const lo = (c, t = 0.3) => mix(c, 0x24163f, t);

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
export const $ = (id) => document.getElementById(id);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Entrada ----------
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'run', ShiftRight: 'run', KeyJ: 'hunt', KeyX: 'hunt', KeyK: 'play', KeyC: 'play',
  KeyE: 'act', Enter: 'act', KeyR: 'roar', KeyV: 'roar', KeyM: 'msgs', Escape: 'pause', KeyP: 'pause',
};
export const Input = {
  held: new Set(), pressed: new Set(), touchHeld: new Set(), padHeld: new Set(), padPrev: new Set(),
  runToggle: false, anyKey: false, usingTouch: false, capture: () => true,
  down(a) { return this.held.has(a) || this.touchHeld.has(a) || this.padHeld.has(a) || (a === 'run' && this.runToggle); },
  hit(a) { return this.pressed.has(a); },
  consume(a) { const h = this.pressed.has(a); this.pressed.delete(a); return h; },
  endFrame() { this.pressed.clear(); },
  clear() { this.held.clear(); this.pressed.clear(); this.touchHeld.clear(); this.runToggle = false; document.querySelectorAll('#touch .tb.on').forEach((b) => b.classList.remove('on')); },
  typing() { const e = document.activeElement; return e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA'); },
  init(onAny) {
    addEventListener('keydown', (e) => {
      if (this.typing()) return;
      const a = KEYS[e.code];
      this.anyKey = true;
      if (onAny) onAny(e);
      if (!a) return;
      if (this.capture() && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(a);
      this.held.add(a);
    });
    addEventListener('keyup', (e) => { const a = KEYS[e.code]; if (a) this.held.delete(a); });
    addEventListener('blur', () => { this.held.clear(); this.touchHeld.clear(); });
  },
  bindTouch(root) {
    const btns = root.querySelectorAll('.tb');
    btns.forEach((b) => {
      const a = b.dataset.a;
      const on = (e) => {
        e.preventDefault();
        this.usingTouch = true;
        if (a === 'run') { this.runToggle = !this.runToggle; b.classList.toggle('on', this.runToggle); this.pressed.add(a); return; }
        this.touchHeld.add(a); this.pressed.add(a); b.classList.add('on');
        try { b.setPointerCapture(e.pointerId); } catch (_) {}
      };
      const off = (e) => { if (a === 'run') return; e.preventDefault(); this.touchHeld.delete(a); b.classList.remove('on'); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  },
  pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && [...pads].find((x) => x);
    this.padPrev = this.padHeld;
    this.padHeld = new Set();
    if (!p) return;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = (i) => p.buttons[i] && p.buttons[i].pressed;
    if (ax < -0.4 || b(14)) this.padHeld.add('left');
    if (ax > 0.4 || b(15)) this.padHeld.add('right');
    if (ay > 0.5 || b(13)) this.padHeld.add('down');
    if (b(0) || b(12)) this.padHeld.add('jump');
    if (b(2)) this.padHeld.add('hunt');
    if (b(3)) this.padHeld.add('play');
    if (b(1)) this.padHeld.add('act');
    if (b(7) || b(6) || b(5)) this.padHeld.add('run');
    if (b(4)) this.padHeld.add('roar');
    if (b(9)) this.padHeld.add('pause');
    if (b(8)) this.padHeld.add('msgs');
    for (const a of this.padHeld) if (!this.padPrev.has(a)) this.pressed.add(a);
  },
};
