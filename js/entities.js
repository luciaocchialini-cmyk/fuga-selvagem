// Personagens do jogo: o animal do jogador, soldados, veículos, presas, amigos,
// borboletas, projéteis e partículas.
import { clamp, lerp, R, TAU, Input } from './util.js';
import { spriteSet, drawSprite, item } from './creatures.js';
import { drawText } from './pixel.js';
import { ANIMAIS, AMIGOS, FALAS_SOLDADO } from './data.js';
import { gAt, waterAt, inHide, SURF } from './world.js';

const GRAV = 820;
const HB = { onca: [22, 15], arara: [12, 15], ursopolar: [28, 20], capivara: [22, 14], panda: [24, 19], tartaruga: [24, 12] };
const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
const pick = (a) => a[Math.floor(R() * a.length)];

// ---------- jogador ----------
export class Player {
  constructor(G, id, age) {
    const A = ANIMAIS[id];
    Object.assign(this, { G, A, id, age, x: 0, y: 0, vx: 0, vy: 0, dir: 1, onGround: false, plat: null, water: null, sub: false,
      st: 'normal', stT: 0, stDur: 0, pose: 'idle', pt: 0, flaps: 0, gliding: false, coyote: 0, jbuf: 0, cutDone: false,
      crouch: false, still: 0, hidden: false, inv: 0, dizzy: 0, netHP: 0, breath: 6, faint: 0, roarCD: 0, playCD: 0, huntCD: 0,
      dropT: 0, wj: 0, running: false, atSurface: false, boosting: false, weak: false });
    this.set = spriteSet(A.sp, age);
    this.bird = A.move === 'voo'; this.sea = A.move === 'mar'; this.diver = !!A.mergulha;
    const hb = HB[id], k = [0.62, 0.82, 1][age];
    this.hw = Math.max(5, Math.round((hb[0] * k) / 2)); this.hh = Math.max(8, Math.round(hb[1] * k));
    this.s = { fome: 85, sede: 85, energia: 100, alegria: 75 };
  }
  get cy() { return this.y - this.hh / 2; }
  helpless() { return this.st === 'net' || this.st === 'knock'; }
  setState(st, dur = 0) { this.st = st; this.stT = 0; this.stDur = dur; }
  wake() { if (this.st === 'lie' || this.st === 'sleep') this.setState('normal'); this.still = 0; }
  stats() {
    const at = this.A.attr, G = this.G, age = this.age;
    const walk = (46 + at.vel * 7) * [0.8, 0.9, 1][age] * (G.has('velocidade') ? 1.2 : 1);
    const runK = 1.75 * (G.has('liberdade') ? 1.25 : 1);
    const jumpH = (28 + at.pulo * 4.5) * [0.8, 0.92, 1][age] + (G.has('salto') ? 10 : 0);
    const eK = (G.has('folego') ? 0.6 : 1) * (G.has('liberdade') ? 0.55 : 1);
    const maxFlaps = [2, 3, 4][age] + (G.has('salto') ? 1 : 0);
    return { walk, runK, jumpH, eK, maxFlaps };
  }
  groundY(x = this.x) {
    const L = this.G.L, a = gAt(L, x - this.hw * 0.6), b = gAt(L, x), c = gAt(L, x + this.hw * 0.6);
    return Math.min(a, b, c);
  }
  update(dt) {
    const G = this.G, I = Input;
    const S = this.stats();
    this.inv = Math.max(0, this.inv - dt); this.roarCD -= dt; this.playCD -= dt; this.huntCD -= dt; this.stT += dt; this.dropT -= dt; this.wj -= dt;
    if (this.dizzy > 0) this.dizzy -= dt;
    if (this.st === 'captured' || this.st === 'gone' || this.st === 'exit') { this.pt += dt; return; }
    this.updateStats(dt, S);
    if (this.sea) return this.updateSea(dt, S);
    const L = G.L;
    // estados que travam o controle
    const busy = ['eat', 'play', 'roar', 'drink', 'pounce', 'net', 'knock', 'lie', 'sleep'].includes(this.st);
    if (this.st === 'net') {
      if (I.hit('jump') || I.hit('left') || I.hit('right') || I.hit('hunt') || I.hit('act')) {
        this.netHP -= 1; G.fx.burst(this.x, this.cy, 3, 0xd8d0b0, 50); G.sfx('net');
        if (this.netHP <= 0) { this.setState('normal'); this.inv = 1.4; G.toast('Você rasgou a rede!', 'good'); G.sfx('play'); }
      }
    } else if (this.st === 'knock') {
      if (this.stT > this.stDur) { this.setState('normal'); this.inv = 1.2; }
    } else if (this.st === 'lie' || this.st === 'sleep') {
      if (I.hit('left') || I.hit('right') || I.hit('jump') || I.hit('hunt') || I.hit('play') || I.hit('act') || I.hit('run')) this.wake();
      else if (this.st === 'lie' && this.stT > 3) { if (G.safeToSleep()) { this.setState('sleep'); G.toast('Zzz… dormindo para recuperar energia.', ''); } }
      if (this.st === 'sleep' && this.stT % 1.2 < dt) G.fx.zzz(this.x + this.dir * 4, this.y - this.hh);
    } else if (busy && this.stT > this.stDur && this.st !== 'pounce') this.setState('normal');
    const ctrl = this.st === 'normal';
    // movimento horizontal
    const left = I.down('left'), right = I.down('right'), down = I.down('down');
    const mx = ctrl ? (right ? 1 : 0) - (left ? 1 : 0) : 0;
    this.crouch = ctrl && down && this.onGround && !this.water;
    this.running = ctrl && I.down('run') && this.s.energia > 1 && !this.crouch && this.dizzy <= 0 && mx !== 0;
    let sp = S.walk;
    if (this.crouch) sp *= 0.45; else if (this.running) sp *= S.runK;
    if (this.dizzy > 0) sp *= 0.55;
    if (this.weak) sp *= 0.6; else if (this.s.fome < 22 || this.s.sede < 22) sp *= 0.85;
    if (this.s.energia <= 0) sp *= 0.7;
    if (this.water && !this.bird) sp *= this.id === 'onca' || this.diver ? 0.8 : 0.6;
    if (this.water && this.bird) sp *= 0.45;
    if (!this.onGround && this.bird && !this.water) sp *= 1.5;
    if (this.st === 'pounce') { /* mantém o impulso */ }
    else this.vx = approach(this.vx, mx * sp, (this.onGround ? 900 : 620) * dt);
    if (mx && ctrl) this.dir = mx;
    // descanso
    if (this.crouch && mx === 0 && !this.water) { this.still += dt; if (this.still > 1.6) { this.setState('lie'); G.hint('rest', 'Descansando… Fique parado para dormir quando não houver soldados por perto.'); } } else if (this.st !== 'lie' && this.st !== 'sleep') this.still = 0;
    // pulo
    if (I.hit('jump')) this.jbuf = 0.13;
    this.jbuf -= dt;
    this.coyote = this.onGround ? 0.1 : this.coyote - dt;
    const nearSurf = this.water && this.y - (this.water.y + this.hh * 0.45) < 5;
    if (ctrl && this.jbuf > 0) {
      if (down && this.plat && this.onGround) { this.dropT = 0.3; this.onGround = false; this.plat = null; this.jbuf = 0; }
      else if (this.water && nearSurf && !this.bird) { this.vy = -Math.sqrt(2 * GRAV * S.jumpH * 0.8); this.wj = 0.35; this.jbuf = 0; this.cutDone = false; G.sfx('splash'); G.fx.splash(this.x, this.water.y); this.useE(1.2 * S.eK); }
      else if (this.coyote > 0 && !this.water) {
        const k = this.s.energia <= 0 ? 0.7 : this.dizzy > 0 ? 0.6 : 1;
        this.vy = -Math.sqrt(2 * GRAV * S.jumpH * k); this.onGround = false; this.coyote = 0; this.jbuf = 0; this.cutDone = false; this.plat = null;
        this.useE(1.5 * S.eK); G.sfx('jump', [1.3, 1.12, 1][this.age]);
        if (this.bird) { this.flaps = 0; G.sfx('flap'); }
      } else if (this.bird && (this.flaps < S.maxFlaps || this.water) && this.s.energia > 1) {
        this.vy = Math.min(this.vy, -215); this.flaps += this.water ? 0 : 1; this.jbuf = 0; this.wj = 0.3; this.useE(2.4 * S.eK); G.sfx('flap'); G.fx.feather(this.x, this.cy);
      }
    }
    if (!I.down('jump') && this.vy < -60 && !this.cutDone && !this.water && !this.bird) { this.vy *= 0.55; this.cutDone = true; }
    this.gliding = this.bird && !this.onGround && !this.water && I.down('jump') && this.vy > 0 && this.s.energia > 0;
    // gravidade e água
    const wb = waterAt(L, this.x, this.y - 1);
    if (wb && !this.water) { if (this.vy > 120) { G.sfx('splash'); G.fx.splash(this.x, wb.y); } this.flaps = 0; }
    this.water = wb;
    if (wb && this.wj <= 0) {
      const float = wb.y + this.hh * 0.45;
      const diving = this.diver && down && ctrl && this.breath > 0;
      if (diving) { this.vy = approach(this.vy, 55, 400 * dt); }
      else { this.vy += (float - this.y) * 30 * dt; this.vy *= Math.pow(0.03, dt); }
      this.sub = this.y > wb.y + this.hh + 3;
      if (this.sub) { this.breath -= dt; if (this.breath <= 0) { this.vy = -80; } if (R() < dt * 3) G.fx.bubble(this.x + this.dir * 6, this.y - this.hh); }
      else this.breath = Math.min(6, this.breath + dt * 2);
      this.useE(1 * S.eK * dt);
    } else {
      this.sub = false; this.breath = Math.min(6, this.breath + dt * 2);
      this.vy += GRAV * dt;
      if (this.gliding) this.vy = Math.min(this.vy, 42);
      this.vy = Math.min(this.vy, 420);
    }
    // integração e colisões
    let nx = this.x + this.vx * dt;
    if (this.vx !== 0) {
      const lead = nx + Math.sign(this.vx) * this.hw * 0.7, gl = gAt(L, lead);
      if (gl < this.y - 9) { nx = this.x; if (this.st === 'pounce') this.vx = 0; else this.vx = 0; }
    }
    this.x = clamp(nx, 8, L.len - 8);
    const prevY = this.y;
    this.y += this.vy * dt;
    const g = this.groundY();
    let landed = false, onP = null;
    if (this.y >= g && (this.vy >= 0 || this.y - g < 10)) { this.y = g; landed = true; }
    if (!landed && this.vy >= 0 && this.dropT <= 0) {
      for (const p of L.plats) if (this.x >= p.x - 3 && this.x <= p.x + p.w + 3 && prevY <= p.y + 1.5 && this.y >= p.y) { this.y = p.y; landed = true; onP = p; break; }
    }
    if (!landed && this.onGround && !this.plat && this.vy >= 0 && !this.water && g - this.y < 7 && g - this.y > 0) { this.y = g; landed = true; }
    if (this.y < -110) { this.y = -110; this.vy = Math.max(this.vy, 0); }
    if (landed) {
      if (!this.onGround && this.vy > 230) { G.fx.dust(this.x, this.y, 5); G.sfx('land'); }
      if (this.st === 'pounce') this.setState('normal');
      this.vy = 0; this.flaps = 0;
    }
    this.onGround = landed; this.plat = onP;
    if (this.st === 'pounce' && this.stT > 0.7) this.setState('normal');
    if (this.running && this.onGround && R() < dt * 8) G.fx.dust(this.x - this.dir * this.hw, this.y, 1);
    // esconderijo
    this.hidden = ((this.crouch || this.st === 'lie' || this.st === 'sleep') && this.onGround && !!inHide(L, this.x)) || this.sub;
    // ações
    if (ctrl) this.actions(S);
    this.anim(dt, mx, S);
  }
  useE(v) { this.s.energia = Math.max(0, this.s.energia - v); }
  actions(S) {
    const G = this.G, I = Input;
    if (I.hit('hunt') && this.huntCD <= 0) {
      this.huntCD = 0.45;
      const f = G.nearFood(this);
      if (f) { G.eatFood(f, this); this.setState('eat', 0.6); return; }
      if (this.bird || (this.water && !this.sea && this.id !== 'ursopolar')) { this.setState('eat', 0.35); G.tryCatch(this, 16); return; }
      if (this.water) { this.setState('pounce', 0.35); this.vx = this.dir * 90; G.tryCatch(this, 22); return; }
      if (this.onGround && this.s.energia > 3) {
        this.vx = this.dir * S.walk * 2.5 * (this.id === 'onca' ? 1.2 : 1); this.vy = -Math.sqrt(2 * GRAV * 13); this.onGround = false;
        this.setState('pounce', 0.7); this.useE(3.5 * S.eK); G.sfx('pounce'); this.huntCD = 0.6;
      }
    }
    if (I.hit('play') && this.playCD <= 0) { this.playCD = 1.1; this.setState('play', 0.9); G.onPlay(this); }
    if (I.hit('act')) G.onAct(this);
    if (I.hit('roar') && this.roarCD <= 0) { this.roarCD = G.has('rugido') ? 7 : 1.5; this.setState('roar', 0.6); G.onRoar(this); }
  }
  updateStats(dt, S) {
    const G = this.G, d = [0.65, 1, 1.3][G.diff], s = this.s;
    if (G.calm) return;
    const sac = G.has('saciedade') ? 0.6 : 1;
    const sleepK = this.st === 'sleep' ? 0.5 : 1;
    s.fome -= 0.4 * d * sac * sleepK * dt;
    if (this.sea) { if (this.atSurface) s.sede = Math.min(100, s.sede + 45 * dt); else s.sede -= 1.45 * d * (1.25 - this.A.attr.resist * 0.07) * dt; }
    else s.sede -= 0.52 * d * sac * sleepK * dt;
    s.alegria -= 0.3 * d * (G.has('amizade') ? 0.6 : 1) * dt;
    const moving = Math.abs(this.vx) > 5;
    let de;
    if (this.st === 'sleep') de = 13; else if (this.st === 'lie') de = 7;
    else if (this.running || this.boosting) de = -5 * S.eK;
    else if (!moving && (this.onGround || this.sea)) de = 3;
    else de = 0.7;
    if (de > 0 && s.alegria < 20) de *= 0.5;
    this.weak = s.fome <= 0 || s.sede <= 0;
    if (this.weak && de > 0) de = 0;
    s.energia += de * dt;
    for (const k in s) s[k] = clamp(s[k], 0, 100);
    if (this.weak) {
      this.faint += dt;
      const lim = this.sea && s.sede <= 0 ? 7 : 15;
      if (this.faint > lim) { this.faint = 0; G.faint(s.fome <= 0 ? 'fome' : this.sea ? 'ar' : 'sede'); }
    } else this.faint = 0;
  }
  updateSea(dt, S) {
    const G = this.G, L = G.L, I = Input;
    const busy = ['eat', 'play', 'roar', 'pounce', 'net', 'knock'].includes(this.st);
    if (this.st === 'net') {
      if (I.hit('jump') || I.hit('left') || I.hit('right') || I.hit('down') || I.hit('hunt')) {
        this.netHP -= 1; G.fx.burst(this.x, this.cy, 3, 0xd8d0b0, 50); G.sfx('net');
        if (this.netHP <= 0) { this.setState('normal'); this.inv = 1.4; G.toast('Você se soltou da rede!', 'good'); }
      }
      this.vx *= 0.9; this.vy = approach(this.vy, 20, 60 * dt);
    } else if (this.st === 'knock') { if (this.stT > this.stDur) { this.setState('normal'); this.inv = 1.2; } }
    else if (busy && this.stT > this.stDur) this.setState('normal');
    const ctrl = this.st === 'normal' || this.st === 'pounce';
    const ax = ctrl ? (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0) : 0;
    const ay = ctrl ? (I.down('down') ? 1 : 0) - (I.down('jump') ? 1 : 0) : 0;
    this.boosting = ctrl && I.down('run') && this.s.energia > 1 && (ax || ay) && this.dizzy <= 0;
    let max = S.walk * (this.boosting ? 1.7 : 1) * (this.dizzy > 0 ? 0.55 : 1) * (this.weak ? 0.6 : 1) * (this.s.energia <= 0 ? 0.7 : 1);
    const n = Math.hypot(ax, ay) || 1;
    if (this.st !== 'pounce') { this.vx = approach(this.vx, (ax / n) * max, 520 * dt); this.vy = approach(this.vy, (ay / n) * max, 520 * dt); }
    else { this.vx *= Math.pow(0.2, dt); this.vy *= Math.pow(0.2, dt); }
    if (!ax && !ay && this.st === 'normal') this.vy += Math.sin(G.t * 2) * 6 * dt;
    if (ax && ctrl) this.dir = ax;
    let nx = this.x + this.vx * dt;
    const lead = nx + Math.sign(this.vx) * this.hw * 0.7;
    if (this.vx && gAt(L, lead) < this.y - 6) { nx = this.x; this.vx = 0; }
    this.x = clamp(nx, 8, L.len - 8);
    this.y += this.vy * dt;
    const top = SURF + this.hh * 0.35, bot = this.groundY() - 1;
    if (this.y < top) { this.y = top; this.vy = Math.max(0, this.vy); }
    if (this.y > bot) { this.y = bot; this.vy = Math.min(0, this.vy); }
    this.atSurface = this.y <= top + 3;
    if (this.atSurface && R() < dt * 2) G.fx.splash(this.x + this.dir * 8, SURF, 1);
    if (!this.atSurface && R() < dt * 1.5) G.fx.bubble(this.x + this.dir * this.hw, this.y - this.hh);
    this.onGround = false; this.water = L.water[0];
    this.hidden = !!inHide(L, this.x) && this.y > 96 && !this.boosting && Math.hypot(this.vx, this.vy) < S.walk * 0.7;
    if (ctrl && this.st === 'normal') {
      if (I.hit('hunt') && this.huntCD <= 0) {
        this.huntCD = 0.45;
        const f = G.nearFood(this);
        if (f) { G.eatFood(f, this); this.setState('eat', 0.6); }
        else { this.setState('pounce', 0.4); this.vx = this.dir * 150; G.sfx('pounce'); G.tryCatch(this, 26); }
      }
      if (I.hit('play') && this.playCD <= 0) { this.playCD = 1.1; this.setState('play', 0.9); G.onPlay(this); }
      if (I.hit('act')) G.onAct(this);
      if (I.hit('roar') && this.roarCD <= 0) { this.roarCD = G.has('rugido') ? 7 : 1.5; this.setState('roar', 0.6); G.onRoar(this); }
    }
    this.anim(dt, ax || ay, S);
  }
  anim(dt, moving, S) {
    let p = 'idle', rate = 1;
    const st = this.st;
    if (st === 'net' || st === 'knock') p = 'dizzy';
    else if (st === 'sleep') p = 'sleep';
    else if (st === 'lie') p = 'lie';
    else if (st === 'eat' || st === 'drink') p = 'eat';
    else if (st === 'play') p = 'happy';
    else if (st === 'roar') p = 'roar';
    else if (st === 'pounce') p = 'pounce';
    else if (this.sea) { p = moving ? 'swim' : 'idle'; rate = this.boosting ? 1.8 : 1; }
    else if (this.water) p = 'swim';
    else if (!this.onGround) p = this.bird ? (this.gliding ? 'glide' : this.vy < 0 ? 'fly' : 'fall') : this.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(this.vx) > S.walk * 1.25) p = 'run';
    else if (Math.abs(this.vx) > 6) { p = this.crouch ? 'crouch' : 'walk'; rate = Math.abs(this.vx) / S.walk; }
    else p = this.crouch ? 'crouch' : this.dizzy > 0 ? 'dizzy' : 'idle';
    if (this.crouch && Math.abs(this.vx) < 6) rate = 0;
    if (p !== this.pose) { this.pose = p; this.pt = 0; }
    this.pt += dt * clamp(rate, 0.5, 2);
  }
  draw(ctx, cx, cy) {
    const G = this.G;
    if (this.st === 'gone') return;
    let a = 1;
    if (this.inv > 0 && Math.floor(this.inv * 12) % 2) a = 0.35;
    if (this.hidden) a = Math.min(a, 0.8);
    const x = this.x - cx, y = this.y - cy + (this.sea ? 0 : 1);
    drawSprite(ctx, this.set, this.pose, this.pt, x, y, this.dir < 0, a);
    if (this.st === 'net') ctx.drawImage(item('net', Math.floor(G.t * 4)), Math.round(x - 9), Math.round(y - this.hh - 4));
    if (this.dizzy > 0 || this.st === 'knock') for (let k = 0; k < 3; k++) { const an = G.t * 5 + (k * TAU) / 3; ctx.fillStyle = '#fff07a'; ctx.fillRect(Math.round(x + Math.cos(an) * 7), Math.round(y - this.hh - 5 + Math.sin(an) * 2), 2, 2); }
    if (this.hidden) { const hx = Math.round(x), hy = Math.round(y - this.hh - 8); ctx.fillStyle = '#0b0806'; ctx.fillRect(hx - 4, hy - 1, 9, 4); ctx.fillStyle = '#8af08a'; ctx.fillRect(hx - 3, hy + 1, 7, 1); ctx.fillRect(hx - 3, hy, 1, 1); ctx.fillRect(hx + 3, hy, 1, 1); }
    if (this.sub && this.breath < 4) for (let k = 0; k < Math.ceil(this.breath / 1.5); k++) { ctx.fillStyle = '#bfefff'; ctx.fillRect(Math.round(x - 4 + k * 4), Math.round(y - this.hh - 6), 2, 2); }
  }
}

// ---------- soldados ----------
export class Soldier {
  constructor(G, e) {
    const sp = e.t === 'diver' ? 'mergulhador' : e.t;
    Object.assign(this, { G, t: e.t, set: spriteSet(sp), x: e.x, x0: Math.min(e.x0, e.x1), x1: Math.max(e.x0, e.x1), home: e.x, dir: R() < 0.5 ? -1 : 1,
      sea: e.t === 'diver', net: e.t === 'soldB' || e.t === 'soldNB' || (e.t === 'diver' && !!e.net), cap: e.t === 'soldC', tut: !!e.tut,
      st: 'patrol', sus: 0, stT: 0, shootCD: 1.2, talkT: 3 + R() * 10, lastX: e.x, lastY: 0, lost: 0, pause: 0, vx: 0, vy: 0, pose: 'walk', pt: R() * 3, stun: 0, act: 0, mega: 0 });
    this.y = this.sea ? e.y || 110 : gAt(G.L, e.x); this.y0 = this.y;
    this.hw = 6; this.hh = this.sea ? 12 : 22;
  }
  get cy() { return this.y - this.hh / 2; }
  setSt(s) { this.st = s; this.stT = 0; }
  canSee(P) {
    const G = this.G, L = G.L;
    if (P.st === 'gone' || P.st === 'captured') return 0;
    const dx = P.x - this.x, dy = P.cy - this.cy, d = Math.hypot(dx, dy);
    const lit = G.litAt(P.x, P.cy);
    let R0 = G.night ? (lit ? 150 : 100) : 135;
    if (this.cap) R0 *= 1.1;
    if (d > R0) return 0;
    if (Math.sign(dx) !== this.dir && Math.abs(dx) > 10) return 0;
    if (!this.sea && Math.abs(dy) > 46) return 0;
    if (this.sea && Math.abs(dy) > Math.abs(dx) * 0.9 + 20) return 0;
    if (P.hidden && !(d < 18 && Math.abs(P.vx) > 12)) return 0;
    for (let k = 1; k < 8; k++) { const sx = lerp(this.x, P.x, k / 8), sy = lerp(this.cy - 6, P.cy, k / 8); if (gAt(L, sx) < sy - 2) return 0; }
    return 1 - (d / R0) * 0.55;
  }
  alert(radio = true) {
    const G = this.G;
    if (this.st !== 'alert') { G.bubble(this, pick(FALAS_SOLDADO.alerta), 'so', 1.6); G.sfx('alert'); G.onSpotted(this); }
    this.sus = 1; this.setSt('alert'); this.lost = 0; this.lastX = G.P.x; this.lastY = G.P.y;
    if (radio) G.alertNear(this.x, this.cap ? 420 : 200, this);
  }
  scare(t = 3) { if (this.st === 'stun') return; this.setSt('scared'); this.scT = t; this.sus = 0; this.G.bubble(this, pick(FALAS_SOLDADO.susto), 'so', 1.2); }
  knock(dir) { this.setSt('stun'); this.stun = 3.5; this.vx = dir * 160; this.vy = -180; this.sus = 0; }
  update(dt) {
    const G = this.G, P = G.P, L = G.L, diffK = [0.75, 1, 1.25][G.diff];
    this.stT += dt; this.shootCD -= dt; this.talkT -= dt; this.act -= dt; this.mega -= dt;
    const seen = this.st === 'stun' || this.st === 'scared' ? 0 : this.canSee(P);
    const dx = P.x - this.x, dist = Math.hypot(dx, P.cy - this.cy);
    if (seen > 0 && this.st !== 'alert') {
      let rate = 1.5 * seen;
      if (P.running || P.boosting) rate *= 1.8;
      if (P.crouch) rate *= 0.55;
      rate *= 1.3 - P.A.attr.furt * 0.1;
      if (G.has('camuflagem')) rate *= 0.45;
      rate *= [0.6, 1, 1.35][G.diff];
      if (this.tut) rate *= 0.55;
      if (this.st === 'search') rate *= 1.6;
      this.sus += rate * dt;
      if (this.sus > 0.3 && this.st === 'patrol') { this.setSt('suspect'); G.bubble(this, pick(FALAS_SOLDADO.suspeita), 'so', 1.4); G.sfx('suspect'); }
      if (this.sus >= 1) this.alert();
    } else if (this.st !== 'alert') {
      if (!this.sea && (P.running) && Math.abs(dx) < 75 && Math.abs(P.y - this.y) < 40 && !P.hidden) { this.sus += 0.5 * dt; if (this.sus > 0.35 && Math.sign(dx) !== this.dir) this.dir = Math.sign(dx); }
      else this.sus = Math.max(0, this.sus - 0.35 * dt);
    }
    let want = 0, spd = 0;
    switch (this.st) {
      case 'patrol': {
        spd = this.cap ? 18 : 26;
        if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0 && R() < 0.5) this.dir *= -1; }
        else {
          want = this.dir;
          if ((this.dir > 0 && this.x >= this.x1) || (this.dir < 0 && this.x <= this.x0)) { this.dir *= -1; this.pause = 1 + R() * 1.5; want = 0; }
          else if (R() < dt * 0.15) this.pause = 1 + R() * 2;
        }
        if (this.talkT <= 0) { this.talkT = 8 + R() * 14; if (G.onScreen(this.x, 40)) G.bubble(this, pick(FALAS_SOLDADO.patrulha), 'so', 2.2); }
        if (this.sea) this.y = lerp(this.y, this.y0 + Math.sin(G.t * 0.8 + this.home) * 6, dt * 2);
        break;
      }
      case 'suspect':
        want = 0; if (Math.abs(dx) > 4) this.dir = Math.sign(dx) || this.dir;
        if (this.sus <= 0.05) this.setSt('patrol');
        break;
      case 'alert': {
        if (seen > 0 || (dist < 40 && !P.hidden)) { this.lastX = P.x; this.lastY = P.y; this.lost = 0; } else this.lost += dt;
        if (this.lost > 2.6 || this.x < this.x0 - 260 || this.x > this.x1 + 260) { this.setSt('search'); G.bubble(this, pick(FALAS_SOLDADO.perdeu), 'so', 1.6); G.onLost(this); break; }
        this.dir = Math.sign(this.lastX - this.x) || this.dir;
        const d = Math.abs(this.lastX - this.x);
        spd = (this.cap ? 34 : this.sea ? 48 : 62) * diffK;
        want = d > (this.cap ? 70 : this.net ? 30 : 14) ? this.dir : 0;
        if (this.cap && this.mega <= 0) { this.mega = 3; G.alertNear(this.x, 420, this); this.act = 0.6; }
        if (seen > 0 && this.shootCD <= 0 && !P.helpless()) {
          if (this.net && dist > 22 && dist < 105) { G.throwNet(this, P); this.shootCD = 2.6 / diffK; this.act = 0.4; }
          else if (!this.net && !this.cap && dist > 36 && dist < 150) { G.shootDart(this, P); this.shootCD = (this.sea ? 2.4 : 1.9) / diffK; this.act = 0.35; }
        }
        if (this.sea) this.vy = approach(this.vy, clamp((this.lastY - this.hh * 0.3) - this.y, -40, 40), 120 * dt);
        break;
      }
      case 'search':
        if (Math.abs(this.lastX - this.x) > 6 && this.stT < 4) { want = Math.sign(this.lastX - this.x); spd = 34; }
        else { want = 0; if (Math.floor(this.stT) % 2 === 0 && this.stT % 1 < dt) this.dir *= -1; }
        if (this.stT > 7) { this.setSt('return'); this.sus = 0; }
        break;
      case 'return':
        spd = 30; want = Math.sign(this.home - this.x);
        if (Math.abs(this.home - this.x) < 8 || (this.x > this.x0 && this.x < this.x1 && this.stT > 2)) this.setSt('patrol');
        break;
      case 'scared':
        spd = 80; want = -Math.sign(dx) || 1; this.scT -= dt;
        if (this.scT <= 0) this.setSt('search');
        break;
      case 'stun':
        this.stun -= dt; this.vx *= Math.pow(0.1, dt);
        if (!this.sea) { this.vy += GRAV * dt; this.y += this.vy * dt; const g = gAt(L, this.x); if (this.y >= g) { this.y = g; this.vy = 0; } }
        this.x += this.vx * dt;
        if (this.stun <= 0) { this.setSt('scared'); this.scT = 2.5; }
        break;
    }
    if (this.st !== 'stun') {
      if (want) this.dir = want;
      const tv = want * spd;
      this.vx = approach(this.vx, tv, 400 * dt);
      let nx = this.x + this.vx * dt;
      if (!this.sea) {
        const gl = gAt(L, nx + this.dir * 5);
        if (gl < this.y - 14 || this.inWater(nx)) { nx = this.x; this.vx = 0; if (this.st === 'patrol') { this.dir *= -1; this.pause = 0.5; } }
        this.x = clamp(nx, 6, L.len - 6);
        const g = gAt(L, this.x);
        this.y = g < this.y ? g : Math.min(g, this.y + 200 * dt);
      } else {
        this.x = clamp(nx, 6, L.len - 6);
        this.y = clamp(this.y + this.vy * dt, SURF + 16, gAt(L, this.x) - 4);
      }
    }
    // toque no jogador
    if (this.st !== 'stun' && this.st !== 'scared' && Math.abs(P.x - this.x) < this.hw + P.hw && Math.abs(P.cy - this.cy) < (this.hh + P.hh) / 2) {
      if (P.helpless()) G.capture(this);
      else if (this.st === 'alert' && P.inv <= 0) G.hitPlayer('contact', this);
    }
    // animação
    let p = 'idle';
    if (this.st === 'stun') p = 'stun';
    else if (this.act > 0) p = this.cap ? 'wave' : this.net ? 'throw' : 'shoot';
    else if (this.st === 'alert' && Math.abs(this.vx) < 5) p = this.cap ? 'wave' : 'aim';
    else if (Math.abs(this.vx) > 45) p = 'run';
    else if (Math.abs(this.vx) > 3) p = 'walk';
    if (p !== this.pose) { this.pose = p; this.pt = 0; }
    this.pt += dt;
  }
  inWater(x) { for (const w of this.G.L.water) if (!w.sea && x > w.x0 + 2 && x < w.x1 - 2) return true; return false; }
  draw(ctx, cx, cy) {
    const G = this.G, x = this.x - cx, y = this.y - cy + 1;
    drawSprite(ctx, this.set, this.pose, this.pt, x, y, this.dir < 0);
    const top = y - this.set.ay - 2;
    if (this.st === 'alert') drawText(ctx, '!', x, top - 6, '#ff5050');
    else if (this.st === 'suspect' || (this.sus > 0.15 && this.st === 'patrol') || this.st === 'search') {
      drawText(ctx, '?', x, top - 6, '#ffd23a');
      const w = 12; ctx.fillStyle = '#0b0806'; ctx.fillRect(Math.round(x - w / 2) - 1, Math.round(top - 10), w + 2, 3);
      ctx.fillStyle = this.sus > 0.7 ? '#ff5050' : '#ffd23a'; ctx.fillRect(Math.round(x - w / 2), Math.round(top - 9), Math.round(w * clamp(this.sus, 0, 1)), 1);
    } else if (this.st === 'stun' || this.st === 'scared') drawText(ctx, '*', x, top - 6, '#fff07a');
    void G;
  }
  lights(out) {
    if (!this.G.night || this.st === 'stun') return;
    out.push({ kind: 'cone', x: this.x + this.dir * 4, y: this.y - this.hh * 0.7, dir: this.dir, len: 100, spread: 0.32 });
  }
}

// ---------- veículos ----------
export class Jeep {
  constructor(G, e) {
    Object.assign(this, { G, t: e.t, set: spriteSet(e.t), x: e.x, x0: Math.min(e.x0, e.x1), x1: Math.max(e.x0, e.x1), dir: -1, vx: 0, st: 'patrol', stT: 0, pause: 0, sus: 0, honk: 0, pt: 0 });
    this.y = gAt(G.L, this.x); this.hw = 22; this.hh = 18;
  }
  get cy() { return this.y - this.hh / 2; }
  update(dt) {
    const G = this.G, P = G.P, L = G.L;
    this.stT += dt; this.honk -= dt; this.pt += dt;
    const dx = P.x - this.x;
    const see = !P.hidden && P.st !== 'gone' && Math.sign(dx) === this.dir && Math.abs(dx) < (G.night ? 130 : 170) && Math.abs(P.y - this.y) < 40;
    if (see) { this.sus += dt * (P.running ? 2.2 : 1.3) * (G.has('camuflagem') ? 0.5 : 1) * [0.7, 1, 1.3][G.diff]; } else this.sus = Math.max(0, this.sus - dt * 0.3);
    if (this.sus >= 1 && this.st !== 'alert') { this.st = 'alert'; this.stT = 0; G.sfx('alert'); G.alertNear(this.x, 300, this); G.bubble(this, 'BI-BI! Ali!', 'so', 1.5); G.onSpotted(this); }
    let tv = 0;
    if (this.st === 'patrol') {
      if (this.pause > 0) this.pause -= dt;
      else { tv = this.dir * 62; if ((this.dir > 0 && this.x > this.x1) || (this.dir < 0 && this.x < this.x0)) { this.dir *= -1; this.pause = 1.6; } }
    } else {
      if (Math.abs(dx) > 10) this.dir = Math.sign(dx);
      tv = this.dir * 108 * [0.8, 1, 1.15][G.diff];
      if (this.stT > 5 || this.x < this.x0 - 200 || this.x > this.x1 + 200) { this.st = 'patrol'; this.sus = 0; this.pause = 1; }
    }
    this.vx = approach(this.vx, tv, 160 * dt);
    let nx = this.x + this.vx * dt;
    if (gAt(L, nx + this.dir * 24) < this.y - 16) { nx = this.x; this.vx = 0; this.dir *= -1; }
    this.x = clamp(nx, 30, L.len - 30);
    this.y = gAt(L, this.x);
    if (Math.abs(this.vx) > 30 && R() < dt * 10) G.fx.dust(this.x - this.dir * 20, this.y, 1);
    if (Math.abs(P.x - this.x) < this.hw + P.hw && Math.abs(P.cy - this.cy) < (this.hh + P.hh) / 2 && Math.abs(this.vx) > 20) {
      if (P.helpless()) G.capture(this); else if (P.inv <= 0) G.hitPlayer('contact', this);
    }
  }
  draw(ctx, cx, cy) {
    drawSprite(ctx, this.set, 'idle', this.pt * (Math.abs(this.vx) > 5 ? 1 : 0), this.x - cx, this.y - cy + 1, this.dir < 0);
    if (this.st === 'alert') drawText(ctx, '!', this.x - cx, this.y - cy - this.set.ay - 8, '#ff5050');
  }
  lights(out) { if (this.G.night) out.push({ kind: 'cone', x: this.x + this.dir * 24, y: this.y - 10, dir: this.dir, len: 130, spread: 0.22 }); }
}
export class Drone {
  constructor(G, e) {
    Object.assign(this, { G, set: spriteSet('drone'), x: e.x, y: e.y || 70, x0: Math.min(e.x0, e.x1), x1: Math.max(e.x0, e.x1), dir: 1, st: 'patrol', stT: 0, beep: 0, pt: 0 });
    this.sea = G.L.ocean;
  }
  scanX() { return this.x + Math.sin(this.G.t * 1.6) * 14; }
  update(dt) {
    const G = this.G, P = G.P;
    this.stT += dt; this.pt += dt; this.beep -= dt;
    const sx = this.scanX();
    const below = P.cy > this.y;
    const half = 10 + (P.cy - this.y) * 0.28;
    const inCone = below && Math.abs(P.x - sx) < half && !P.hidden && P.st !== 'gone';
    if (inCone && this.st !== 'track') { this.st = 'track'; this.stT = 0; G.sfx('alert'); G.alertNear(P.x, 320, this); G.bubble(this, 'ALVO DETECTADO', 'so', 1.5); G.onSpotted(this); }
    if (this.st === 'track') {
      this.x = lerp(this.x, P.x, dt * 2.2); this.y = lerp(this.y, (this.sea ? P.y - 50 : 64), dt);
      if (this.beep <= 0) { this.beep = 0.5; G.sfx('suspect'); }
      if (this.stT > 3.5 && !inCone) { this.st = 'patrol'; }
    } else {
      this.x += this.dir * 36 * dt;
      if ((this.dir > 0 && this.x > this.x1) || (this.dir < 0 && this.x < this.x0)) this.dir *= -1;
      this.y = lerp(this.y, (this.sea ? 80 : 66) + Math.sin(G.t * 1.3) * 5, dt);
    }
  }
  draw(ctx, cx, cy) {
    const G = this.G, x = this.x - cx, y = this.y - cy;
    const sx = this.scanX() - cx, gy = (this.sea ? this.y + 90 : gAt(G.L, this.scanX())) - cy;
    ctx.save(); ctx.globalAlpha = this.st === 'track' ? 0.28 : 0.16; ctx.fillStyle = this.st === 'track' ? '#ff5050' : '#fff6b0';
    const half = 10 + (gy - y) * 0.28;
    ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(sx - half, gy); ctx.lineTo(sx + half, gy); ctx.closePath(); ctx.fill(); ctx.restore();
    drawSprite(ctx, this.set, 'idle', this.pt, x, y + 6, false);
    if (Math.floor(G.t * 3) % 2) { ctx.fillStyle = '#ff3030'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 2, 2, 2); }
  }
  lights(out) { if (this.G.night) out.push({ kind: 'spot', x: this.scanX(), y: this.sea ? this.y + 70 : gAt(this.G.L, this.scanX()) - 8, r: 22 }); }
}
export class Heli {
  constructor(G) { Object.assign(this, { G, set: spriteSet('heli'), x: G.P.x - 220, y: 30, netCD: 5, mark: null, pt: 0, on: true, lx: 0 }); }
  update(dt) {
    const G = this.G, P = G.P;
    if (!this.on) { this.x += 120 * dt; this.y -= 30 * dt; return; }
    this.pt += dt; this.netCD -= dt;
    const tx = P.x - 30 + Math.sin(G.t * 0.5) * 50;
    this.x = lerp(this.x, tx, dt * 0.8); this.y = lerp(this.y, 30 + Math.sin(G.t * 0.9) * 6, dt);
    this.lx = this.x + 24 + Math.sin(G.t * 1.1) * 46;
    const spotted = Math.abs(P.x - this.lx) < 24 && !P.hidden && P.st === 'normal';
    if (spotted && this.netCD <= 0 && !this.mark) { this.mark = { x: P.x + P.vx * 0.55, t: 1.1 }; G.sfx('alert'); G.alertNear(P.x, 220, this); }
    if (this.mark) {
      this.mark.t -= dt;
      if (this.mark.t <= 0) { G.dropNet(this.mark.x, this.y + 10); this.mark = null; this.netCD = [6, 4.6, 3.6][G.diff]; }
    }
    const d = Math.abs(this.x - P.x);
    G.audio.loop('heli', clamp(0.32 - d / 900, 0.04, 0.3));
  }
  draw(ctx, cx, cy) {
    const G = this.G, x = this.x - cx, y = this.y - cy;
    const gy = gAt(G.L, this.lx) - cy;
    ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = '#fff6c0';
    ctx.beginPath(); ctx.moveTo(x + 8, y + 10); ctx.lineTo(this.lx - cx - 24, gy); ctx.lineTo(this.lx - cx + 24, gy); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.22; ctx.beginPath(); ctx.ellipse(this.lx - cx, gy - 2, 24, 5, 0, 0, TAU); ctx.fill(); ctx.restore();
    if (this.mark) {
      const mx = this.mark.x - cx, my = gAt(G.L, this.mark.x) - cy;
      ctx.save(); ctx.strokeStyle = Math.floor(G.t * 8) % 2 ? '#ff5050' : '#ffd23a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(Math.round(mx) + 0.5, Math.round(my) - 1.5, 16, 4, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    drawSprite(ctx, this.set, 'idle', this.pt * 2, x, y + 16, true);
  }
  lights(out) { out.push({ kind: 'spot', x: this.lx, y: gAt(this.G.L, this.lx) - 6, r: 28 }); }
}
export class Boat {
  constructor(G, e) { Object.assign(this, { G, set: spriteSet('barco'), x: e.x, x0: Math.min(e.x0, e.x1), x1: Math.max(e.x0, e.x1), dir: 1, cd: 3, pt: 0, alertT: 0 }); this.y = SURF + 4; }
  update(dt) {
    const G = this.G, P = G.P;
    this.pt += dt; this.cd -= dt; this.alertT -= dt;
    const near = Math.abs(P.x - this.x) < 110 && (P.y < 96 || this.alertT > 0) && !P.hidden;
    if (near) { this.dir = Math.sign(P.x - this.x) || this.dir; this.x += this.dir * 46 * dt; if (this.cd <= 0) { this.cd = [5, 3.8, 3][G.diff]; G.dropNet(this.x, this.y + 4, true); } }
    else { this.x += this.dir * 30 * dt; if ((this.dir > 0 && this.x > this.x1) || (this.dir < 0 && this.x < this.x0)) this.dir *= -1; }
  }
  draw(ctx, cx, cy) { drawSprite(ctx, this.set, 'idle', this.pt, this.x - cx, this.y - cy + Math.sin(this.G.t * 2) * 1.2, this.dir < 0); }
  lights(out) { if (this.G.night) out.push({ kind: 'spot', x: this.x, y: this.y + 40, r: 34 }); }
}
export class GhostNet {
  constructor(G, e) { Object.assign(this, { G, x: e.x, y: e.y, w: e.w, h: e.h }); }
  update() {
    const P = this.G.P;
    if (P.st === 'normal' && P.inv <= 0 && Math.abs(P.x - this.x) < this.w / 2 + P.hw * 0.5 && Math.abs(P.cy - this.y) < this.h / 2 + 4) this.G.hitPlayer('net', this);
  }
  draw(ctx, cx, cy) {
    const x = Math.round(this.x - this.w / 2 - cx), y = Math.round(this.y - this.h / 2 - cy);
    ctx.fillStyle = '#d8d0b080';
    for (let i = 0; i <= this.w; i += 4) ctx.fillRect(x + i, y + (i % 8 ? 1 : 0), 1, this.h);
    for (let j = 0; j <= this.h; j += 4) ctx.fillRect(x, y + j, this.w, 1);
    ctx.fillStyle = '#e8402a'; ctx.fillRect(x + 2, y - 2, 3, 3); ctx.fillRect(x + this.w - 4, y - 2, 3, 3);
  }
}

// ---------- projéteis ----------
export class Proj {
  constructor(G, kind, x, y, vx, vy, grav = 0) { Object.assign(this, { G, kind, x, y, vx, vy, grav, life: 3, dead: false, stuck: 0 }); }
  update(dt) {
    const G = this.G, P = G.P, L = G.L;
    if (this.stuck > 0) { this.stuck -= dt; if (this.stuck <= 0) this.dead = true; return; }
    this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    this.vy += this.grav * dt; this.x += this.vx * dt; this.y += this.vy * dt;
    const g = gAt(L, this.x);
    if (this.y >= g - 1) { this.y = g - 1; this.stuck = this.kind === 'dart' ? 0.6 : 1.0; if (this.kind !== 'dart') G.fx.dust(this.x, g, 3); return; }
    const big = this.kind !== 'dart';
    const hx = big ? 12 : 3, hy = big ? 10 : 3;
    if (P.st !== 'gone' && P.inv <= 0 && !P.helpless() && Math.abs(P.x - this.x) < P.hw + hx && Math.abs(P.cy - this.y) < P.hh / 2 + hy) {
      this.dead = true; G.hitPlayer(this.kind === 'dart' ? 'dart' : 'net', this);
    }
  }
  draw(ctx, cx, cy) {
    const x = this.x - cx, y = this.y - cy;
    if (this.kind === 'dart') {
      const c = item('dart');
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.atan2(this.vy, this.vx) + Math.PI); ctx.drawImage(c, -5, -2); ctx.restore();
    } else ctx.drawImage(item('net', Math.floor(this.G.t * 6)), Math.round(x - 9), Math.round(y - 7));
  }
}

// ---------- presas ----------
export class Prey {
  constructor(G, e) {
    const L = G.L;
    Object.assign(this, { G, k: e.k, set: spriteSet(e.k), x: e.x, home: e.x, dir: R() < 0.5 ? -1 : 1, vx: 0, vy: 0, st: 'idle', stT: R() * 2, alive: true, respawn: 0, pt: R() * 3, pond: e.pond });
    this.y = e.y ?? gAt(L, e.x);
    if (this.k === 'peixe') { const w = L.water[e.pond]; this.w = w; this.y = w.y + 8; }
    this.y0 = this.y;
  }
  get cy() { return this.y - 4; }
  update(dt) {
    const G = this.G, P = G.P, L = G.L;
    if (!this.alive) {
      this.respawn -= dt;
      if (this.respawn <= 0 && !G.onScreen(this.home, 20)) { this.alive = true; this.x = this.home; this.y = this.k === 'peixe' ? this.w.y + 8 : this.k === 'aguaviva' || this.k === 'sacola' ? this.y0 : gAt(L, this.home); }
      return;
    }
    this.stT -= dt; this.pt += dt;
    const dx = P.x - this.x, near = Math.abs(dx) < 64 && Math.abs(P.y - this.y) < 40 && !P.hidden;
    switch (this.k) {
      case 'prea': {
        if (near) { this.dir = -Math.sign(dx) || 1; this.vx = approach(this.vx, this.dir * 92, 500 * dt); this.st = 'run'; }
        else { if (this.stT <= 0) { this.stT = 1 + R() * 2.5; this.st = R() < 0.5 ? 'idle' : 'walk'; this.dir = Math.abs(this.x - this.home) > 60 ? Math.sign(this.home - this.x) : R() < 0.5 ? -1 : 1; } this.vx = approach(this.vx, this.st === 'walk' ? this.dir * 24 : 0, 300 * dt); }
        let nx = this.x + this.vx * dt;
        if (gAt(L, nx + this.dir * 4) < this.y - 9 || inWaterX(L, nx)) { nx = this.x; this.dir *= -1; this.vx = 0; }
        this.x = clamp(nx, 4, L.len - 4);
        this.vy += GRAV * dt; this.y += this.vy * dt; const g = gAt(L, this.x); if (this.y >= g) { this.y = g; this.vy = 0; }
        break;
      }
      case 'gafanhoto': {
        this.vy += GRAV * dt; this.x += this.vx * dt; this.y += this.vy * dt;
        const g = gAt(L, this.x);
        if (this.y >= g) { this.y = g; this.vy = 0; this.vx = 0; if (this.stT <= 0 || near) { this.stT = 1 + R() * 2; this.dir = near ? -Math.sign(dx) || 1 : Math.abs(this.x - this.home) > 50 ? Math.sign(this.home - this.x) : R() < 0.5 ? -1 : 1; this.vx = this.dir * (near ? 90 : 50); this.vy = -170; } }
        break;
      }
      case 'peixe': {
        const w = this.w;
        if (this.vy !== 0 || this.y < w.y) { this.vy += GRAV * 0.7 * dt; this.y += this.vy * dt; this.x += this.vx * dt; if (this.y > w.y + 6 && this.vy > 0) { this.vy = 0; this.y = w.y + 6; this.G.fx.splash(this.x, w.y, 2); } }
        else {
          if (this.stT <= 0) { this.stT = 1 + R() * 2; this.dir = R() < 0.5 ? -1 : 1; if (R() < 0.3) { this.vy = -200; this.vx = this.dir * 30; G.fx.splash(this.x, w.y, 2); } }
          this.x += this.dir * 20 * dt; this.y = w.y + 8 + Math.sin(this.pt * 2) * 3;
        }
        if (this.x < w.x0 + 8) { this.x = w.x0 + 8; this.dir = 1; } if (this.x > w.x1 - 8) { this.x = w.x1 - 8; this.dir = -1; }
        break;
      }
      default: {
        if (near && this.k === 'aguaviva' && false) break;
        this.x += Math.sin(this.pt * 0.4 + this.home) * 6 * dt; this.y = this.y0 + Math.sin(this.pt * 0.9 + this.home) * 8;
      }
    }
  }
  draw(ctx, cx, cy) {
    if (!this.alive) return;
    const pose = this.k === 'gafanhoto' && this.vy !== 0 ? 'jump' : this.k === 'prea' ? (Math.abs(this.vx) > 40 ? 'run' : Math.abs(this.vx) > 3 ? 'walk' : 'idle') : this.k === 'peixe' ? 'swim' : 'idle';
    drawSprite(ctx, this.set, pose, this.pt, this.x - cx, this.y - cy + (this.k === 'aguaviva' || this.k === 'sacola' || this.k === 'peixe' ? 4 : 1), this.dir < 0, 1, this.k === 'peixe' && this.vy ? Math.atan2(this.vy, 60) * this.dir * 0.5 : 0);
  }
}
function inWaterX(L, x) { for (const w of L.water) if (!w.sea && x > w.x0 && x < w.x1) return true; return false; }

// ---------- borboletas / peixinhos para brincar ----------
export class Bfly {
  constructor(G, e, kind) { Object.assign(this, { G, ax: e.x, ay: e.y, x: e.x, y: e.y, ph: R() * TAU, set: spriteSet(kind), done: false, away: 0, sea: kind === 'peixe' }); }
  update(dt) {
    const t = this.G.t;
    if (this.done) { this.away += dt; this.x += (this.sea ? 40 : 18) * dt * (this.ph > 3 ? 1 : -1); this.y -= (this.sea ? 4 : 26) * dt; return; }
    this.x = this.ax + Math.sin(t * 1.2 + this.ph) * 14 + Math.sin(t * 2.7 + this.ph) * 4;
    this.y = this.ay + Math.sin(t * 2.1 + this.ph) * 6;
  }
  draw(ctx, cx, cy) {
    if (this.away > 6) return;
    const t = this.G.t;
    drawSprite(ctx, this.set, this.sea ? 'swim' : 'idle', t * (this.sea ? 1 : 2.4) + this.ph, this.x - cx, this.y - cy, Math.cos(t * 1.2 + this.ph) < 0, this.done ? Math.max(0, 1 - this.away / 6) : 1);
  }
}

// ---------- amigos ----------
export class Friend {
  constructor(G, e) {
    const A = AMIGOS[e.id];
    const baby = e.role === 'baby';
    Object.assign(this, { G, e, id: e.id, A, role: e.role, baby, set: spriteSet(e.id, baby ? 0 : 2), x: e.x, dir: -1, pt: R() * 4, pose: 'idle', st: e.role === 'cage' ? 'caged' : baby ? 'lost' : 'idle', wT: 2 + R() * 3, tx: e.x, home: e.x, met: false, vx: 0, cryT: 2, hop: 0 });
    const L = G.L;
    this.water = e.water ? L.water.find((w) => e.x >= w.x0 && e.x <= w.x1) : null;
    this.sea = L.ocean;
    this.y = e.y ?? (this.water ? this.water.y + 6 : gAt(L, e.x));
    this.y0 = this.y;
    this.hh = Math.min(30, this.set.h * 0.7);
  }
  get cy() { return this.y - this.hh / 2; }
  update(dt) {
    const G = this.G, P = G.P, L = G.L;
    this.pt += dt; this.wT -= dt; this.hop = Math.max(0, this.hop - dt);
    const dx = P.x - this.x;
    let pose = 'idle';
    if (this.st === 'caged') { if (Math.abs(dx) < 120 && R() < dt * 0.25) G.bubble(this, pick(['Socorro!', 'Me tira daqui!', 'Psiu! Aqui!']), '', 1.4); }
    else if (this.st === 'free') { this.x += 70 * dt; pose = 'run'; this.dir = 1; this.y = gAt(L, this.x); if (this.x > this.home + 260) this.st = 'away'; }
    else if (this.st === 'away') return;
    else if (this.st === 'stampede') {
      const fly = this.set.kind === 'b';
      this.x += this.spd * dt; this.dir = 1; pose = fly ? 'fly' : 'run'; this.y = this.sea ? this.y0 + Math.sin(G.t * 3 + this.home) * 8 : gAt(L, this.x) - (fly ? 30 + Math.sin(G.t * 4 + this.home) * 4 : 0);
      if (!this.sea && !fly && R() < dt * 12) G.fx.dust(this.x - 10, this.y, 2);
      if (this.x > this.stopX) { this.st = 'idle'; this.home = this.x; this.tx = this.x; this.y0 = this.y; this.wT = 2; }
      for (const s of G.soldiers) if (s.st !== 'stun' && Math.abs(s.x - this.x) < 20 && Math.abs(s.cy - this.cy) < 30) { s.knock(1); G.shake(3); G.sfx('hurt'); }
      for (const j of G.vehicles) if (j instanceof Jeep && Math.abs(j.x - this.x) < 26) { j.st = 'patrol'; j.sus = 0; j.vx = 120; j.dir = 1; }
    } else if (this.st === 'follow') {
      const tx = P.x - P.dir * 22, d = tx - this.x;
      const far = Math.abs(P.x - this.x) > 230;
      if (far) { pose = 'idle'; if (this.cryT <= 0) { this.cryT = 4; G.bubble(this, 'Me espera!', '', 1.4); } }
      else if (Math.abs(d) > 6) { const sp = clamp(Math.abs(d) * 2.5, 20, 150); this.x += Math.sign(d) * sp * dt; this.dir = Math.sign(d); pose = sp > 80 ? 'run' : 'walk'; }
      this.cryT -= dt;
      if (this.sea) this.y = lerp(this.y, P.y + 4, dt * 3);
      else { const wb = waterAt(L, this.x, gAt(L, this.x) - 1); this.y = wb ? wb.y + 4 : gAt(L, this.x); }
      if (G.soldiers.some((s) => s.st === 'alert' && Math.abs(s.x - this.x) < 160)) pose = 'idle';
    } else {
      // parado, olha para o jogador e passeia um pouco
      if (this.baby && this.st === 'lost') { this.cryT -= dt; if (this.cryT <= 0 && Math.abs(dx) < 220) { this.cryT = 5; G.bubble(this, pick(['Mamãe? Papai?', 'Buá… me perdi!', 'Alguém me ajuda?']), '', 1.6); } }
      if (Math.abs(dx) < 90) { this.dir = Math.sign(dx) || this.dir; this.tx = this.x; }
      else if (this.wT <= 0) { this.wT = 3 + R() * 4; this.tx = this.home + (R() * 2 - 1) * (this.water ? 30 : 24); }
      const d = this.tx - this.x;
      if (Math.abs(d) > 2) { this.x += Math.sign(d) * 18 * dt; this.dir = Math.sign(d); pose = 'walk'; }
      if (this.water) { this.x = clamp(this.x, this.water.x0 + 14, this.water.x1 - 14); this.y = this.water.y + 6 + Math.sin(G.t * 1.6 + this.home) * 1.5; pose = 'swim'; }
      else if (this.sea) this.y = this.y0 + Math.sin(G.t * 1.2 + this.home) * 5;
      else this.y = gAt(L, this.x);
      if (this.hop > 0) pose = 'happy';
    }
    if (this.st !== 'caged' && this.hop > 0 && this.st !== 'stampede') pose = 'happy';
    if (pose !== this.pose) { this.pose = pose; this.pt = 0; }
  }
  draw(ctx, cx, cy) {
    if (this.st === 'away') return;
    const G = this.G, x = this.x - cx, y = this.y - cy + 1;
    if (this.st === 'caged') {
      drawSprite(ctx, this.set, 'idle', this.pt, x, y - 1, this.dir < 0);
      const c = item('cage'); ctx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height + 1));
    } else drawSprite(ctx, this.set, this.pose, this.pt, x, y, this.dir < 0);
    const P = G.P;
    if (Math.abs(P.x - this.x) < 70 && this.st !== 'stampede') drawText(ctx, this.baby ? AMIGOS[this.id].filhote : this.A.nome, x, y - this.set.ay - 9, this.met || this.baby ? '#ffd23a' : '#fff3da');
    if (!this.met && !this.baby && this.st !== 'caged' && Math.floor(G.t * 2) % 2) drawText(ctx, '!', x, y - this.set.ay - 16, '#4fd6c4');
  }
}

// ---------- jaulas de outros animais ----------
export class Cage {
  constructor(G, e) { Object.assign(this, { G, x: e.x, sp: e.sp, open: false, set: spriteSet(e.sp, 1), pt: R() * 3, gone: 0 }); this.y = gAt(G.L, e.x); }
  update(dt) { this.pt += dt; if (this.open) this.gone += dt; }
  draw(ctx, cx, cy) {
    const x = this.x - cx, y = this.y - cy + 1;
    if (!this.open) drawSprite(ctx, this.set, 'idle', this.pt, x, y - 1, true);
    else if (this.gone < 3) drawSprite(ctx, this.set, 'run', this.pt, x + this.gone * 60, y, false, Math.max(0, 1 - this.gone / 3));
    const c = item(this.open ? 'cageOpen' : 'cage'); ctx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height + 1));
  }
}

// ---------- partículas ----------
export class FX {
  constructor(G) { this.G = G; this.p = []; this.txt = []; }
  add(o) { if (this.p.length < 400) this.p.push({ g: 300, life: 0.6, s: 1, a: 1, ...o, t: 0 }); }
  dust(x, y, n = 3) { for (let i = 0; i < n; i++) this.add({ x: x + (R() - 0.5) * 6, y: y - 1, vx: (R() - 0.5) * 40, vy: -R() * 30, c: this.G.dustCol || '#d8c8a0', g: 60, life: 0.4 + R() * 0.3 }); }
  splash(x, y, n = 6) { for (let i = 0; i < n; i++) this.add({ x: x + (R() - 0.5) * 8, y, vx: (R() - 0.5) * 70, vy: -60 - R() * 90, c: R() < 0.5 ? '#bfefff' : '#ffffff', g: 500, life: 0.6 }); }
  bubble(x, y) { this.add({ x, y, vx: (R() - 0.5) * 6, vy: -25 - R() * 15, c: '#bfefff', g: 0, life: 1.2, kind: 'bub' }); }
  burst(x, y, n, col, sp = 80) { for (let i = 0; i < n; i++) { const a = R() * TAU, s = sp * (0.4 + R() * 0.6); this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, c: typeof col === 'number' ? '#' + col.toString(16).padStart(6, '0') : col, g: 200, life: 0.5 + R() * 0.4 }); } }
  sparkle(x, y, n = 8) { for (let i = 0; i < n; i++) { const a = R() * TAU, s = 30 + R() * 60; this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: R() < 0.5 ? '#fff3a0' : '#ffffff', g: 0, life: 0.6 + R() * 0.4, kind: 'star' }); } }
  hearts(x, y, n = 4) { for (let i = 0; i < n; i++) this.add({ x: x + (R() - 0.5) * 16, y, vx: (R() - 0.5) * 16, vy: -30 - R() * 20, c: '#ff7a9a', g: -10, life: 1.2, kind: 'heart' }); }
  feather(x, y) { this.add({ x, y, vx: (R() - 0.5) * 30, vy: 10, c: this.G.featherCol || '#3560e6', g: 20, life: 0.8 }); }
  zzz(x, y) { this.add({ x, y, vx: 8, vy: -14, c: '#ffffff', g: 0, life: 1.4, kind: 'z' }); }
  text(x, y, s, c = '#ffd23a') { this.txt.push({ x, y, s, c, t: 0 }); }
  update(dt) {
    for (const p of this.p) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.p = this.p.filter((p) => p.t < p.life);
    for (const t of this.txt) t.t += dt;
    this.txt = this.txt.filter((t) => t.t < 1.1);
  }
  draw(ctx, cx, cy) {
    for (const p of this.p) {
      const x = Math.round(p.x - cx), y = Math.round(p.y - cy);
      ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1) * p.a;
      ctx.fillStyle = p.c;
      if (p.kind === 'heart') { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x - 1, y + 1, 3, 1); ctx.fillRect(x, y + 2, 1, 1); }
      else if (p.kind === 'star') { ctx.fillRect(x, y - 1, 1, 3); ctx.fillRect(x - 1, y, 3, 1); }
      else if (p.kind === 'z') drawText(ctx, 'Z', x, y, '#ffffff');
      else if (p.kind === 'bub') { ctx.fillRect(x, y, 2, 2); }
      else ctx.fillRect(x, y, 1 + (p.s > 1 ? 1 : 0), 1);
    }
    ctx.globalAlpha = 1;
    for (const t of this.txt) drawText(ctx, t.s, t.x - cx, t.y - cy - t.t * 18, t.c);
  }
}
