// Núcleo do jogo: capítulos, câmera, interações, objetivos, HUD e desenho da fase.
import { clamp, lerp, R, TAU, Input, $ } from './util.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { ANIMAIS, HABITATS, AMIGOS, CAPITULOS, ESTRELAS, ESTRELAS_CAP } from './data.js';
import { buildLevel, gAt, inHide, nearWater, SURF, Y0, FY0 } from './world.js';
import * as D from './decor.js';
import { Player, Soldier, Jeep, Drone, Heli, Boat, GhostNet, Proj, Prey, Bfly, Friend, Cage, FX } from './entities.js';
import { item, itemFrames } from './creatures.js';
import { drawText, icon, iconURL } from './pixel.js';

export const VH = 192;
const FOOD_VAL = { fruta: 22, acai: 18, frutinha: 14, capim: 16, bambu: 20, alga: 16 };
const PREY_VAL = { prea: 35, gafanhoto: 12, peixe: 30, aguaviva: 28 };
const PCALL = { onca: 'roar', arara: 'squawk', ursopolar: 'roar', capivara: 'whistle', panda: 'bleat', tartaruga: 'bloop' };
const DUST = { savana: '#d8b878', amazonia: '#8a6a4a', artico: '#ffffff', pantanal: '#a88a5a', bambu: '#b8a080', oceano: '#e8d8a8' };
const SONG = { savana: 'savana', amazonia: 'amazonia', artico: 'artico', pantanal: 'pantanal', bambu: 'bambu', oceano: 'oceano' };
const DICAS = {
  2: 'Vi soldados patrulhando perto do rio. Fique agachado no esconderijo que eles não te veem.',
  3: 'Tem um filhote perdido por aí, chorando. Se você achar, leve ele até a família!',
  4: 'Os soldados prenderam nossos amigos no acampamento! À noite, fique longe das lanternas.',
  5: 'É hora da grande fuga! Corra até o portal das estrelas. Nós vamos ajudar você!',
};
const FIM_CAP = {
  1: 'Você aprendeu a comer, beber e brincar, e fez seu primeiro amigo. Você está crescendo!',
  2: 'Você atravessou o rio e escapou das patrulhas. Mas os soldados estão ficando mais espertos…',
  3: 'O filhote voltou para casa! Agora todos os bichos sabem o seu nome.',
  4: 'Você libertou seus amigos das jaulas! Agora não tem mais volta: é hora da grande fuga.',
  5: 'Você conseguiu! A liberdade chegou.',
};
const ao = (nome, g) => (g === 'a' ? 'à ' : 'ao ') + nome;

export const G = {
  W: 320, H: VH, t: 0, mode: 'title', st: null, run: null, L: null, P: null, audio: Audio,
  camX: 0, camY: 0, look: 0, shakeA: 0, flash: 0, freeze: 0, deathT: 0, dangerT: 0, hudT: 0, exitT: 0,
  soldiers: [], vehicles: [], hazards: [], proj: [], prey: [], bflies: [], friends: [], cages: [], flies: [], drops: [],
  bubs: [], guide: null, chat: null, saveFn: null, diff: 1, calm: false, onChapterDone: null, onGameOver: null,

  sfx(n, k) { Audio.sfx(n, k); },
  has(id) { const st = this.st; return !!st && (st.stars.includes(id) || (!!this.run && this.run.stars.includes(id))); },
  coins() { return (this.st ? this.st.coins : 0) + (this.mode === 'play' && this.run ? this.run.coins : 0); },
  starCount() { const s = new Set(this.st.stars); if (this.run && this.mode === 'play') for (const x of this.run.stars) s.add(x); return s.size; },
  onScreen(x, m = 0) { return x > this.camX - m && x < this.camX + this.W + m; },
  shake(a) { this.shakeA = Math.max(this.shakeA, a); },
  toast(t, k) { UI.toast(t, k); },
  hint(id, text) { if (!this.st || this.st.hints[id]) return; this.st.hints[id] = 1; UI.toast(text, 'msg', 5200); },
  save() { if (this.saveFn) this.saveFn(); },

  // ---------- início de capítulo ----------
  startChapter(n, resume = null) {
    const st = this.st, A = ANIMAIS[st.animal], cap = CAPITULOS[n - 1], H = HABITATS[A.hab];
    this.mode = 'play'; this.n = n; this.cap = cap; this.A = A; this.HB = H; this.hab = A.hab;
    this.hora = cap.hora; this.night = cap.hora === 'noite' || cap.hora === 'madrugada';
    this.rain = cap.clima === 'chuva' && A.hab !== 'oceano';
    this.diff = st.diff ?? 1;
    const L = (this.L = buildLevel(A.hab, n, (st.seed + n * 1000) >>> 0));
    this.layers = D.makeLayers(A.hab, cap.hora);
    this.dustCol = DUST[A.hab]; this.featherCol = st.animal === 'arara' ? '#3560e6' : '#ffffff';
    this.run = { cap: n, coins: 0, stars: [], obj: {}, cnt: { comer: 0, brincar: 0, resgate: 0 }, lives: clamp(st.lives || 3, 1, 3), cp: -1, t: 0, caps: 0, met: 0, gifts: {}, tips: {} };
    if (resume && resume.cap === n) Object.assign(this.run, JSON.parse(JSON.stringify(resume)));
    this.fx = new FX(this);
    const P = (this.P = new Player(this, st.animal, cap.age));
    const cp = this.run.cp >= 0 ? L.checkpoints[this.run.cp] : null;
    if (cp) for (let i = 0; i <= this.run.cp; i++) L.checkpoints[i].on = true;
    P.x = cp ? cp.x : L.spawn.x; P.y = cp ? (L.ocean ? 100 : cp.y) : L.spawn.y; P.dir = 1;
    this.soldiers = []; this.vehicles = []; this.hazards = []; this.proj = []; this.prey = []; this.bflies = []; this.friends = []; this.cages = []; this.heli = null;
    for (const e of L.enemies) {
      if (['sold', 'soldB', 'soldC', 'soldN', 'soldNB', 'diver'].includes(e.t)) this.soldiers.push(new Soldier(this, e));
      else if (e.t === 'jipe' || e.t === 'jipeN') this.vehicles.push(new Jeep(this, e));
      else if (e.t === 'drone') this.vehicles.push(new Drone(this, e));
      else if (e.t === 'boat') this.vehicles.push(new Boat(this, e));
      else if (e.t === 'ghostnet') this.hazards.push(new GhostNet(this, e));
    }
    for (const e of L.prey) this.prey.push(new Prey(this, e));
    const bk = L.ocean ? 'peixe' : H.borb;
    if (bk) for (const e of L.bflies) this.bflies.push(new Bfly(this, e, bk));
    for (const e of L.friends) { const f = new Friend(this, e); f.met = !!st.friends[e.id]?.met; this.friends.push(f); }
    for (const c of L.cages) {
      if (c.friend) { const f = new Friend(this, { id: c.friend, role: 'cage', x: c.x }); f.met = true; f.cageKey = c.friend === H.amigos[0] ? 'jaulaA' : 'jaulaB'; this.friends.push(f); }
      else this.cages.push(new Cage(this, c));
    }
    for (const f of L.foods) { f.got = false; f.re = 0; }
    // estado salvo no ponto de descanso
    const ro = this.run.obj;
    if (cp) for (const c of L.coins) if (c.x < cp.x) c.got = true;
    for (const s of L.stars) if (this.run.stars.includes(ESTRELAS[s.i].id) || st.stars.includes(ESTRELAS[s.i].id)) s.got = true;
    const baby = this.friends.find((f) => f.role === 'baby'), parent = this.friends.find((f) => f.role === 'parent');
    if (baby && ro.levar && parent) { baby.st = 'home'; baby.x = parent.x - 20; baby.home = baby.x; }
    else if (baby && ro.filhote) { baby.st = 'follow'; baby.x = P.x - 20; }
    for (const f of this.friends) if (f.cageKey && ro[f.cageKey]) f.st = 'away';
    if (ro.resgate) { let k = this.run.cnt.resgate; for (const c of this.cages) if (k-- > 0) { c.open = true; c.gone = 9; } }
    // vaga-lumes na noite
    this.flies = [];
    if (this.night && !L.ocean) for (let i = 0; i < 26; i++) { const x = 60 + R() * (L.len - 120); this.flies.push({ x, y: gAt(L, x) - 8 - R() * 30, ph: R() * TAU }); }
    this.drops = [];
    if (this.rain) for (let i = 0; i < 90; i++) this.drops.push({ x: R() * 420, y: R() * VH, s: 0.6 + R() * 0.6 });
    this.objs = makeObjs(this, n);
    this.song = n === 5 ? 'perigo' : n === 4 ? 'noite' : SONG[A.hab];
    Audio.stopLoops(); Audio.music(this.song);
    if (this.rain) Audio.loop('rain', 0.07);
    this.t = 0; this.camX = clamp(P.x - this.W / 2, 0, Math.max(0, L.len - this.W)); this.camY = 0; this.look = 0;
    this.dangerT = 0; this.deathT = 0; this.freeze = 1.4; this.guide = null; this.flash = 0; this.exitT = 0; this.lightT = 6 + R() * 8;
    this.clearBubbles();
    this.setupHUD();
    this.card(`Capítulo ${n}`, cap.titulo, cap.texto, 3.4);
    this.sfx('chapter');
    if (n === 1 && !resume) this.hint('mover', 'Use ← → para andar, ESPAÇO para pular e SHIFT para correr. Siga a seta amarela!');
    // dica de um amigo no começo do capítulo
    if (n >= 2 && !resume) {
      const ids = H.amigos.filter((id) => st.friends[id]?.met && !(n === 4 && (id === H.amigos[0] || id === H.amigos[1])));
      if (ids.length) setTimeout(() => { if (this.mode === 'play' && this.n === n) this.pushMsg(ids[Math.floor(R() * ids.length)], DICAS[n]); }, 6000);
    }
    st.cap = n; st.phase = 'animal';
    if (!resume) { st.run = null; this.save(); }
  },

  // ---------- atualização ----------
  update(dt) {
    if (!this.P) return;
    this.t += dt;
    if (this.freeze > 0) { this.freeze -= dt; this.fx.update(dt); this.camera(dt); this.bubblesUpdate(dt); this.hudTick(dt); return; }
    const P = this.P, L = this.L;
    this.run.t += dt;
    if (this.deathT > 0) {
      this.deathT -= dt;
      if (this.deathT <= 0) { if (this.run.lives > 0) this.respawn(); else { this.gameOver(); return; } }
    }
    P.update(dt);
    if (P.st === 'pounce' && !P.water && !P.sea && P.stT > 0.08) this.tryCatch(P, 4, true);
    for (const s of this.soldiers) s.update(dt);
    for (const v of this.vehicles) v.update(dt);
    for (const h of this.hazards) h.update(dt);
    for (const p of this.proj) p.update(dt);
    this.proj = this.proj.filter((p) => !p.dead);
    for (const p of this.prey) if (Math.abs(p.x - P.x) < 700) p.update(dt);
    for (const b of this.bflies) b.update(dt);
    for (const f of this.friends) f.update(dt);
    for (const c of this.cages) c.update(dt);
    this.fx.update(dt);
    if (P.st !== 'captured') { this.pickups(dt); this.checkCPs(); this.levelHints(); this.events(); this.exitCheck(dt); this.statusTips(); }
    this.objsUpdate();
    this.danger(dt);
    this.camera(dt);
    this.weather(dt);
    if (this.guide) { this.guide.t -= dt; if (this.guide.t <= 0 || Math.abs(this.guide.x - P.x) < 16) this.guide = null; }
    this.bubblesUpdate(dt);
    this.hudTick(dt);
    if (Input.hit('pause')) this.pause();
    else if (Input.hit('msgs') && this.chat) this.chat.inbox();
  },
  hudTick(dt) { this.hudT -= dt; if (this.hudT <= 0) { this.hudT = 0.1; this.hud(); } },

  pickups(dt) {
    const P = this.P, L = this.L;
    const near = (x, y, rx, ry) => Math.abs(x - P.x) < P.hw + rx && Math.abs(y - P.cy) < P.hh / 2 + ry;
    for (const c of L.coins) if (!c.got && Math.abs(c.x - P.x) < 40 && near(c.x, c.y, 5, 7)) { c.got = true; this.addCoins(c.big ? 5 : 1, c.x, c.y); }
    for (const s of L.stars) if (!s.got && near(s.x, s.y, 8, 10)) this.gotStar(s);
    for (const f of L.foods) if (f.got) { f.re -= dt; if (f.re <= 0 && !this.onScreen(f.x, 20)) f.got = false; }
  },
  addCoins(v, x, y, silent = false) {
    this.run.coins += v;
    if (x !== undefined) this.fx.text(x, y - 6, '+' + v);
    if (!silent) this.sfx(v >= 5 ? 'bigcoin' : 'coin');
  },
  gotStar(s) {
    s.got = true;
    const E = ESTRELAS[s.i];
    if (!this.run.stars.includes(E.id)) this.run.stars.push(E.id);
    this.sfx('star'); this.fx.sparkle(s.x, s.y, 18); this.shake(2); this.flash = 0.5; this.freeze = 0.5;
    this.card('Você encontrou a', E.nome, E.desc, 3.6);
    if (E.id === 'vida') { this.run.lives = 3; setTimeout(() => this.sfx('life'), 500); }
    const main = s.i === ESTRELAS_CAP[this.n - 1][0];
    this.done(main ? 'estrela' : 'bonus');
    if (E.id === 'rugido') this.hint('rugido', 'Agora aperte R (ou RUGIR) para assustar os soldados por perto!');
    this.saveRun();
  },
  checkCPs() {
    const P = this.P, L = this.L;
    let lit = null;
    L.checkpoints.forEach((c, i) => {
      if (!c.on && P.x > c.x - 6 && i > this.run.cp) { c.on = true; this.run.cp = i; lit = c; }
    });
    if (lit) {
      this.sfx('goal'); this.fx.sparkle(lit.x, (L.ocean ? gAt(L, lit.x) : lit.y) - 10, 10);
      UI.toast('Pedra da estrela acesa: se for pego, você volta para cá.', 'good');
      this.saveRun();
    }
  },
  levelHints() {
    const P = this.P;
    for (const h of this.L.hints) if (!h.done && P.x > h.x) { h.done = true; this.hint(h.id + this.n, h.text); }
  },
  events() {
    const P = this.P, L = this.L;
    for (const ev of L.events) if (!ev.done && P.x > ev.x && ev.type === 'stampede') { ev.done = true; this.stampede(ev); }
    if (this.n === 5) {
      if (!this.heli && P.x > 520 && P.x < L.exit.x - 400) { this.heli = new Heli(this); this.vehicles.push(this.heli); UI.toast('Um helicóptero! Fique no esconderijo quando a luz chegar perto.', 'bad'); }
      if (this.heli && this.heli.on && P.x > L.exit.x - 300) { this.heli.on = false; Audio.loop('heli', 0); }
    }
  },
  stampede(ev) {
    const L = this.L, H = this.HB;
    const ids = H.amigos.filter((id) => L.ocean || !AMIGOS[id].agua);
    ids.forEach((id, k) => {
      const f = new Friend(this, { id, role: 'stampede', x: this.camX - 40 - k * 38, y: L.ocean ? 70 + k * 24 : undefined });
      f.st = 'stampede'; f.spd = 165 + k * 12; f.stopX = ev.x + 600 + k * 26; f.met = true;
      this.friends.push(f);
    });
    this.sfx('stamp'); this.shake(4);
    UI.toast('Seus amigos vieram ajudar! Corra com a manada!', 'good');
  },
  exitCheck(dt) {
    const P = this.P, L = this.L;
    this.exitT -= dt;
    if (!L.exit || Math.abs(P.x - L.exit.x) > 14) return;
    const miss = this.objs.filter((o) => !o.bonus && !o.last && !this.isDone(o));
    if (!miss.length) { this.done(L.exit.portal ? 'fuga' : 'saida'); this.finishChapter(); }
    else if (this.exitT <= 0) { this.exitT = 5; UI.toast('Ainda falta: ' + miss[0].text + '.', 'bad'); this.sfx('error'); }
  },
  statusTips() {
    const P = this.P, s = P.s, run = this.run;
    if (s.fome < 25) this.hint('fome', P.sea ? 'Fome! Coma algas (J perto delas) ou águas-vivas. Cuidado: sacola de plástico não é comida!' : 'Você está com fome! Aperte J (CAÇAR) perto de comida ou dê um bote nas presas.');
    if (s.sede < 25) this.hint(P.sea ? 'ar' : 'sede', P.sea ? 'Falta ar! Nade para cima até a superfície para respirar.' : 'Você está com sede! Vá até a água e aperte E (AÇÃO) para beber.');
    if (s.energia < 15) this.hint('energia', 'Sem energia! Agache (↓) e fique parado para descansar, ou durma num lugar seguro.');
    if (s.alegria < 25) this.hint('alegria', 'Você está triste. Brinque (K) com amigos ou borboletas para ficar feliz!');
    // amigos mandam dicas quando a coisa aperta
    const met = this.HB.amigos.filter((id) => this.st.friends[id]?.met);
    if (!met.length) return;
    const from = met[Math.floor(this.t * 7) % met.length];
    if (!P.sea && s.sede < 22 && !run.tips.sede) { run.tips.sede = 1; const w = this.nearestWater(); if (w) this.pushMsg(from, `Psiu! Tem água ${dirTxt(w.x - P.x)}. Beba logo!`); }
    if (s.fome < 22 && !run.tips.fome) { run.tips.fome = 1; const f = this.nearestFood(); if (f) this.pushMsg(from, `Ouvi sua barriga roncar daqui! Tem comida ${dirTxt(f.x - P.x)}.`); }
  },
  danger(dt) {
    const alert = this.soldiers.some((s) => s.st === 'alert') || this.vehicles.some((v) => v.st === 'alert' || v.st === 'track');
    if (alert) this.dangerT = 3.5; else this.dangerT -= dt;
    Audio.music(this.dangerT > 0 ? 'perigo' : this.song);
  },
  camera(dt) {
    const P = this.P, L = this.L, W = this.W;
    this.look = lerp(this.look, P.dir * 26 + clamp(P.vx * 0.18, -30, 30), Math.min(1, dt * 2));
    const tx = clamp(P.x - W / 2 + this.look, 0, Math.max(0, L.len - W));
    this.camX = Math.abs(tx - this.camX) > W ? tx : lerp(this.camX, tx, Math.min(1, dt * 6));
    const ty = L.ocean ? 0 : clamp(P.y - 124, -110, 0);
    this.camY = lerp(this.camY, ty, Math.min(1, dt * 4));
    this.shakeA = Math.max(0, this.shakeA - dt * 10);
    this.flash = Math.max(0, this.flash - dt * 2);
  },
  weather(dt) {
    if (this.rain) {
      const snow = this.hab === 'artico';
      for (const d of this.drops) {
        if (snow) { d.y += 22 * d.s * dt; d.x += Math.sin(this.t + d.s * 9) * 8 * dt - 6 * dt; }
        else { d.y += 250 * d.s * dt; d.x -= 70 * d.s * dt; }
        if (d.y > VH) { d.y -= VH + 6; d.x = R() * (this.W + 80); }
        if (d.x < -10) d.x += this.W + 40;
      }
      if (!snow) { this.lightT -= dt; if (this.lightT <= 0) { this.lightT = 9 + R() * 12; this.flash = 0.45; this.sfx('stamp'); } }
    }
    for (const f of this.flies) { f.ph += dt; }
  },

  // ---------- interações (chamadas pelo jogador) ----------
  nearFood(P) {
    let best = null, bd = 1e9;
    for (const f of this.L.foods) {
      if (f.got) continue;
      const dx = Math.abs(f.x - P.x), dy = Math.abs(f.y - P.cy);
      if (dx < P.hw + 10 && dy < P.hh / 2 + 16 && dx + dy < bd) { best = f; bd = dx + dy; }
    }
    return best;
  },
  eatFood(f, P) {
    let v = FOOD_VAL[f.k] || 15;
    if (f.k === 'bambu' && P.id === 'panda') v *= 1.6;
    f.got = true; f.re = 30;
    this.feed(P, v, f.x, f.y);
  },
  feed(P, v, x, y) {
    P.s.fome = Math.min(100, P.s.fome + v);
    P.s.energia = Math.min(100, P.s.energia + v * 0.15);
    this.sfx('eat'); this.fx.burst(x, y, 6, '#f8e8a0', 50); this.fx.text(x, y - 8, '+' + Math.round(v), '#ffb060');
    this.run.cnt.comer++;
    if (this.st) this.st.stats.comidas = (this.st.stats.comidas || 0) + 1;
  },
  tryCatch(P, reach, quiet = false) {
    for (const p of this.prey) {
      if (!p.alive) continue;
      const dx = Math.abs(p.x - P.x), dy = Math.abs(p.cy - P.cy);
      if (dx < P.hw + reach + (this.n === 1 ? 4 : 0) && dy < P.hh / 2 + 12) {
        p.alive = false; p.respawn = 20;
        if (p.k === 'sacola') {
          P.s.fome = Math.max(0, P.s.fome - 8); P.s.alegria = Math.max(0, P.s.alegria - 15);
          this.sfx('error'); UI.toast('Eca! Era uma sacola de plástico! Plástico não é comida.', 'bad');
          this.fx.burst(p.x, p.y, 5, '#e8e8f0', 40);
          return true;
        }
        this.feed(P, PREY_VAL[p.k] || 15, p.x, p.y - 4);
        if (P.st === 'pounce' && !P.sea) P.setState('eat', 0.5);
        return true;
      }
    }
    if (!quiet) this.sfx('pounce');
    return false;
  },
  onPlay(P) {
    const run = this.run;
    const f = this.friends.find((f) => f.met && !f.baby && (f.st === 'idle' || f.st === 'home') && Math.abs(f.x - P.x) < 46 && Math.abs(f.y - P.y) < 40);
    if (f) {
      const now = this.t, last = run.gifts['play' + f.id] || -99;
      P.s.alegria = Math.min(100, P.s.alegria + 25); f.hop = 1.4; f.dir = Math.sign(P.x - f.x) || 1;
      this.fx.hearts(f.x, f.y - 20, 5); Audio.call(AMIGOS[f.id].call, 1, 0.7); this.sfx('play');
      this.bubble(f, AMIGOS[f.id].frases[Math.floor(R() * 3)], '', 2.2);
      if (now - last > 20) { run.gifts['play' + f.id] = now; this.addHeart(f.id); this.addCoins(2, f.x, f.y - 24, true); }
      run.cnt.brincar++;
      this.st.stats.brincadeiras = (this.st.stats.brincadeiras || 0) + 1;
      return;
    }
    const b = this.bflies.find((b) => !b.done && Math.abs(b.x - P.x) < 46 && Math.abs(b.y - P.cy) < 50);
    if (b) {
      b.done = true; P.s.alegria = Math.min(100, P.s.alegria + 18);
      this.fx.sparkle(b.x, b.y, 8); this.sfx('play'); this.addCoins(3, b.x, b.y, true);
      UI.toast(P.sea ? 'Você brincou de pega-pega com os peixinhos!' : 'Você brincou com as borboletas!', 'good');
      run.cnt.brincar++; this.st.stats.brincadeiras = (this.st.stats.brincadeiras || 0) + 1;
      return;
    }
    P.s.alegria = Math.min(100, P.s.alegria + 6);
    this.fx.hearts(P.x, P.y - P.hh, 2); this.sfx('play');
    run.cnt.brincar++;
  },
  onAct(P) {
    const L = this.L;
    // amigos
    const f = this.friendNear(P);
    if (f) {
      if (f.st === 'caged') return this.openFriendCage(f);
      if (f.baby && f.st === 'lost') {
        f.st = 'follow'; this.done('filhote'); this.sfx('friend'); Audio.call(AMIGOS[f.id].call, 1.6, 0.7);
        this.bubble(f, 'Você me leva pra casa? Eba!', '', 2.4); this.fx.hearts(f.x, f.y - 14, 4);
        return;
      }
      if (f.baby) { this.bubble(f, f.st === 'follow' ? 'Tô com você!' : 'Obrigado!', '', 1.6); return; }
      if (!f.met) return this.meet(f);
      if (this.chat) this.chat.open(f.id);
      return;
    }
    const c = this.cages.find((c) => !c.open && Math.abs(c.x - P.x) < 26);
    if (c) {
      if (this.watched(c.x)) { UI.toast('Cuidado! Tem soldado olhando. Espere ele virar de costas.', 'bad'); this.sfx('error'); return; }
      c.open = true; this.sfx('cage'); this.fx.sparkle(c.x, c.y - 12, 10); this.addCoins(5, c.x, c.y - 26);
      this.run.cnt.resgate++; this.st.stats.resgates = (this.st.stats.resgates || 0) + 1;
      UI.toast('Você libertou um animal! Ele vai morar no seu santuário um dia.', 'good');
      return;
    }
    // beber
    if (!P.sea) {
      const w = nearWater(L, P.x, P.y, 16);
      if (w && !w.sea) {
        P.setState('drink', 0.8); P.s.sede = Math.min(100, P.s.sede + 34); this.sfx('drink'); this.fx.splash(P.x + P.dir * 8, w.y, 3);
        this.fx.text(P.x, P.y - P.hh - 4, '+34', '#7fd8ff'); this.done('beber');
        return;
      }
    }
  },
  friendNear(P) {
    let best = null, bd = 40;
    for (const f of this.friends) {
      if (f.st === 'away' || f.st === 'free' || f.st === 'stampede') continue;
      const d = Math.abs(f.x - P.x) + Math.abs(f.cy - P.cy) * 0.5;
      if (d < bd) { best = f; bd = d; }
    }
    return best;
  },
  watched(x) { return this.soldiers.some((s) => (s.st === 'alert' && Math.abs(s.x - x) < 170) || (s.st !== 'stun' && s.st !== 'scared' && Math.abs(s.x - x) < 120 && Math.sign(x - s.x) === s.dir)); },
  openFriendCage(f) {
    if (this.watched(f.x)) { UI.toast('Cuidado! Tem soldado olhando. Espere ele virar de costas.', 'bad'); this.sfx('error'); return; }
    f.st = 'free'; f.home = f.x; this.sfx('cage'); this.sfx('friend'); Audio.call(AMIGOS[f.id].call, 1, 0.8);
    this.fx.sparkle(f.x, f.y - 14, 14); this.fx.hearts(f.x, f.y - 20, 4);
    this.bubble(f, 'Obrigado! Vou te esperar lá fora!', '', 2.4);
    this.done(f.cageKey); this.addHeart(f.id, 2); this.addCoins(10, f.x, f.y - 30);
    const id = f.id;
    setTimeout(() => { if (this.mode === 'play') this.pushMsg(id, 'Você me salvou! Nunca vou esquecer. Agora corre que eu te encontro depois!'); }, 4000);
  },
  meet(f) {
    const A = AMIGOS[f.id];
    f.met = true; f.hop = 1.5;
    const fr = (this.st.friends[f.id] ||= { met: true, hearts: 1, hist: [], unread: 0 });
    fr.met = true;
    if (!fr.hist.length) fr.hist.push({ r: 'a', t: A.ola });
    this.run.met++;
    this.sfx('friend'); Audio.call(A.call, 1, 0.8); this.fx.hearts(f.x, f.y - 20, 6);
    this.addCoins(10, f.x, f.y - 30, true);
    UI.toast(`Agora ${A.nome} é seu amigo! Aperte M para mandar mensagens.`, 'good');
    this.done('amigo');
    this.save();
    if (this.chat) this.chat.open(f.id, { greet: true });
  },
  addHeart(id, n = 1) {
    const fr = this.st.friends[id];
    if (!fr) return;
    const k = this.has('amizade') ? n + 1 : n;
    fr.hearts = clamp((fr.hearts || 0) + k, 0, 5);
  },
  pushMsg(id, text) {
    const fr = this.st.friends[id];
    if (!fr) return;
    fr.hist.push({ r: 'a', t: text }); if (fr.hist.length > 40) fr.hist.splice(0, fr.hist.length - 40);
    this.sfx('msg');
    if (!(this.chat && this.chat.cur === id && UI.top() === 's-chat')) {
      fr.unread = (fr.unread || 0) + 1;
      UI.toast(`${AMIGOS[id].nome}: ${text}`, 'msg', 4200);
    }
    if (this.chat) this.chat.refresh();
    this.save();
  },
  onRoar(P) {
    const age = P.age;
    Audio.call(PCALL[P.id] || 'roar', [1.6, 1.25, 1][age] * (P.id === 'ursopolar' ? 0.8 : 1), 1);
    this.fx.burst(P.x + P.dir * 10, P.cy, 6, '#ffffff', 60); this.shake(this.has('rugido') ? 3 : 1);
    if (this.has('rugido')) {
      let n = 0;
      for (const s of this.soldiers) if (Math.abs(s.x - P.x) < 130 && s.st !== 'stun') { s.scare(3.5); n++; }
      for (const v of this.vehicles) if (v instanceof Jeep && Math.abs(v.x - P.x) < 150) { v.st = 'patrol'; v.sus = 0; v.pause = 2; }
      if (n) UI.toast('ROAAAR! Os soldados fugiram de medo!', 'good');
    } else {
      for (const s of this.soldiers) if (Math.abs(s.x - P.x) < 150 && s.st === 'patrol') { s.sus = Math.max(s.sus, 0.55); s.dir = Math.sign(P.x - s.x) || s.dir; s.setSt('suspect'); }
      this.hint('roar0', 'Seu grito chama a atenção dos soldados! Com a Estrela do Rugido, ele vai assustá-los.');
    }
    P.s.alegria = Math.min(100, P.s.alegria + 2);
  },
  safeToSleep() { const P = this.P; return !this.soldiers.some((s) => Math.abs(s.x - P.x) < 180 && s.st !== 'stun') && this.dangerT <= 0 && !(this.heli && this.heli.on); },
  litAt(x, y) {
    for (const l of this.lightList || []) {
      if (l.kind === 'spot' || l.kind === 'lamp') { if (Math.hypot(l.x - x, l.y - y) < l.r * 0.8) return true; }
      else if (l.kind === 'cone') { const dx = x - l.x, dy = y - l.y; if (Math.sign(dx) === l.dir && Math.abs(dx) < l.len && Math.abs(dy) < Math.abs(dx) * l.spread + 6) return true; }
    }
    return false;
  },
  alertNear(x, r, src) {
    const P = this.P;
    for (const s of this.soldiers) {
      if (s === src || s.st === 'alert' || s.st === 'stun' || s.st === 'scared' || Math.abs(s.x - x) > r) continue;
      s.sus = Math.max(s.sus, 0.9); s.lastX = P.x; s.lastY = P.y; s.setSt('search');
    }
    for (const v of this.vehicles) if (v !== src && v instanceof Jeep && Math.abs(v.x - x) < r && v.st !== 'alert') v.sus = Math.max(v.sus, 0.8);
  },
  onSpotted() { this.hint('visto', 'Você foi visto! Fuja e se esconda: agache no esconderijo e fique parado.'); },
  onLost() {},
  hitPlayer(kind, src) {
    const P = this.P;
    if (P.st === 'captured' || P.st === 'exit') return;
    if (kind === 'net') {
      if (P.st === 'net') return;
      P.setState('net'); P.vx *= 0.2; P.netHP = 4 + Math.round((5 - P.A.attr.forca) * 1.2) + this.diff;
      this.sfx('net'); this.shake(2);
      UI.toast('Preso na rede! Aperte os botões bem rápido para rasgar!', 'bad');
      return;
    }
    if (P.inv > 0 || P.helpless()) return;
    if (kind === 'dart') {
      this.sfx('dart');
      if (P.dizzy > 0) { P.setState('knock', 2.2); P.dizzy = 0; this.sfx('dizzy'); UI.toast('Outro dardo! Você caiu no sono… fuja quando acordar!', 'bad'); }
      else { P.dizzy = 3.2; P.inv = 0.5; this.sfx('dizzy'); this.hint('dardo', 'Dardo de sono! Você ficou tonto. Se levar outro, apaga!'); }
      return;
    }
    // encostão de soldado ou veículo
    if (P.dizzy > 0) return this.capture(src);
    const d = Math.sign(P.x - src.x) || -src.dir || 1;
    P.vx = d * 170; P.vy = P.sea ? -60 : -170; P.onGround = false; P.dizzy = 2; P.inv = 1.2;
    P.s.energia = Math.max(0, P.s.energia - 10);
    this.sfx('hurt'); this.shake(3);
    this.hint('encostao', 'Cuidado! Se um soldado te pegar enquanto você está tonto, você perde uma vida.');
  },
  throwNet(src, P) {
    const x = src.x + src.dir * 6, y = src.y - (src.sea ? 6 : 18);
    if (src.sea) { const a = Math.atan2(P.cy - y, P.x - x); this.proj.push(new Proj(this, 'net', x, y, Math.cos(a) * 110, Math.sin(a) * 110, 0)); }
    else { const g = 420, T = clamp(Math.abs(P.x - x) / 120, 0.35, 0.9); this.proj.push(new Proj(this, 'net', x, y, (P.x + P.vx * 0.3 - x) / T, (P.cy - y) / T - 0.5 * g * T, g)); }
    this.sfx('net');
  },
  shootDart(src, P) {
    const x = src.x + src.dir * 10, y = src.y - (src.sea ? 6 : 15);
    const tx = P.x + P.vx * 0.15, ty = P.cy, a = Math.atan2(ty - y, tx - x), sp = 240;
    this.proj.push(new Proj(this, 'dart', x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0));
    this.sfx('dart');
  },
  dropNet(x, y) { this.proj.push(new Proj(this, 'net', x, y, 0, 40, this.L.ocean ? 60 : 300)); this.sfx('net'); },
  capture(src) {
    const P = this.P;
    if (P.st === 'captured' || this.deathT > 0) return;
    this.st.stats.capturas = (this.st.stats.capturas || 0) + 1;
    this.loseLife('capture');
    void src;
  },
  faint(reason) { this.loseLife(reason); },
  loseLife(reason) {
    const P = this.P;
    P.setState('captured'); P.vx = 0; P.vy = 0; P.capBy = reason;
    if (reason !== 'capture') { P.pose = P.sea ? 'idle' : 'sleep'; P.pt = 0; }
    this.run.lives--; this.run.caps++;
    this.deathT = 2.4; this.sfx('capture'); this.shake(4);
    const msg = { capture: 'Os soldados pegaram você!', fome: 'Você desmaiou de fome…', sede: 'Você desmaiou de sede…', ar: 'Faltou ar! Você desmaiou…' }[reason] || 'Ai!';
    UI.toast(this.run.lives > 0 ? `${msg} Mas a estrela te ajudou a escapar.` : msg, 'bad', 2600);
  },
  respawn() {
    const P = this.P, L = this.L;
    const cp = this.run.cp >= 0 ? L.checkpoints[this.run.cp] : null;
    P.x = cp ? cp.x : L.spawn.x; P.y = cp ? (L.ocean ? 100 : cp.y) : L.spawn.y;
    P.vx = 0; P.vy = 0; P.setState('normal'); P.inv = 2.5; P.dizzy = 0; P.netHP = 0; P.faint = 0; P.breath = 6;
    const s = P.s; s.fome = Math.max(s.fome, 60); s.sede = Math.max(s.sede, 60); s.energia = Math.max(s.energia, 70); s.alegria = Math.max(s.alegria, 45);
    for (const so of this.soldiers) { so.x = so.home; so.st = 'patrol'; so.sus = 0; so.vx = 0; so.stT = 0; so.y = so.sea ? so.y0 : gAt(L, so.x); }
    for (const v of this.vehicles) { if (v instanceof Jeep) { v.st = 'patrol'; v.sus = 0; v.vx = 0; v.x = clamp(v.x, v.x0, v.x1); } else if (v instanceof Drone) v.st = 'patrol'; else if (v instanceof Heli) { v.x = P.x - 240; v.mark = null; v.netCD = 5; } }
    this.proj = [];
    for (const f of this.friends) if (f.st === 'follow') { f.x = P.x - 20; f.y = L.ocean ? P.y : gAt(L, f.x); }
    this.camX = clamp(P.x - this.W / 2, 0, Math.max(0, L.len - this.W));
    this.dangerT = 0; this.flash = 0.4;
    this.sfx('life');
  },
  gameOver() {
    Audio.stopLoops(); Audio.music(null);
    this.st.lives = 3; this.st.run = null; this.save();
    $('goText').textContent = `Os Soldados da Guerra levaram ${this.A.art === 'a' ? 'a' : 'o'} ${this.A.curto} para a jaula… Mas um pedaço de estrela ainda brilha: tente o capítulo ${this.n} de novo, com 3 vidas!`;
    UI.replaceAll('s-gameover');
    if (this.onGameOver) this.onGameOver();
  },
  finishChapter() {
    const P = this.P, st = this.st, run = this.run, n = this.n;
    if (P.st === 'exit') return;
    P.setState('exit'); this.sfx('chapter'); this.fx.sparkle(P.x, P.cy, 20);
    Audio.stopLoops();
    const capStars = ESTRELAS_CAP[n - 1].map((i) => ESTRELAS[i].id);
    const got = capStars.filter((id) => run.stars.includes(id) || st.stars.includes(id)).length;
    st.coins += run.coins; run.coinsDone = run.coins;
    for (const id of run.stars) if (!st.stars.includes(id)) st.stars.push(id);
    st.lives = run.lives; st.capDone = Math.max(st.capDone || 0, n); st.run = null;
    st.stats.tempo = (st.stats.tempo || 0) + Math.round(run.t);
    if (n < 5) st.cap = n + 1; else st.phase = 'ending';
    this.save();
    setTimeout(() => {
      Audio.music('cena');
      $('sumTitle').textContent = `Capítulo ${n} concluído!`;
      $('sumText').textContent = FIM_CAP[n];
      const box = $('sumStats'); box.replaceChildren();
      const mm = Math.floor(run.t / 60), ss = String(Math.floor(run.t % 60)).padStart(2, '0');
      for (const [b, s] of [[`+${run.coins}`, 'moedas neste capítulo'], [`${got}/2`, 'estrelas do capítulo'], [`${this.starCount()}/10`, 'estrelas no total'], [`${mm}:${ss}`, 'tempo'], [String(run.caps), run.caps === 1 ? 'vez pego' : 'vezes pego']]) {
        const d = document.createElement('div'); d.className = 'stat';
        const bb = document.createElement('b'); bb.textContent = b; const sp = document.createElement('span'); sp.textContent = s;
        d.append(bb, sp); box.append(d);
      }
      $('bNext').textContent = n < 5 ? 'Próximo capítulo' : 'Ver o final';
      UI.replaceAll('s-summary');
      if (this.onChapterDone) this.onChapterDone(n);
    }, 1400);
  },
  saveRun() {
    const r = this.run;
    this.st.run = { cap: r.cap, cp: r.cp, coins: r.coins, stars: r.stars.slice(), obj: { ...r.obj }, cnt: { ...r.cnt }, lives: r.lives, t: Math.round(r.t), caps: r.caps, met: r.met, gifts: {}, tips: {} };
    this.save();
  },
  pause() {
    if (this.mode !== 'play' || UI.isOpen()) return;
    Input.clear();
    $('pTitle').textContent = `Capítulo ${this.n}: ${this.cap.titulo}`;
    const ul = $('pObjs'); ul.replaceChildren();
    for (const o of this.objs) {
      const li = document.createElement('li');
      li.textContent = this.objText(o);
      if (this.isDone(o)) li.classList.add('ok');
      if (o.bonus) li.classList.add('bonus');
      ul.append(li);
    }
    UI.show('s-pause');
  },

  // ---------- objetivos ----------
  isDone(o) { return !!this.run.obj[o.id]; },
  done(id) {
    const o = this.objs.find((o) => o.id === id);
    if (!o || this.run.obj[id]) return;
    this.run.obj[id] = true;
    if (o.last) return;
    this.sfx('goal');
    UI.toast((o.bonus ? 'Bônus: ' : 'Feito: ') + this.objText(o, true), 'good');
    this.addCoins(o.bonus ? 10 : 5, this.P.x, this.P.y - this.P.hh - 6, true);
  },
  objText(o, plain = false) { return o.n && !plain ? `${o.text} (${Math.min(this.run.cnt[o.cnt] || 0, o.n)}/${o.n})` : o.text; },
  objsUpdate() {
    for (const o of this.objs) if (o.n && !this.run.obj[o.id] && (this.run.cnt[o.cnt] || 0) >= o.n) this.done(o.id);
    if (this.P.sea && this.P.atSurface) this.done('beber');
    // filhote chegando na família
    const baby = this.friends.find((f) => f.role === 'baby' && f.st === 'follow');
    const parent = this.friends.find((f) => f.role === 'parent');
    if (baby && parent && Math.abs(baby.x - parent.x) < 56) {
      baby.st = 'home'; baby.home = parent.x - 18; baby.tx = baby.home; parent.hop = 2; baby.hop = 2; parent.met = true;
      const A = AMIGOS[parent.id];
      const fr = (this.st.friends[parent.id] ||= { met: true, hearts: 2, hist: [{ r: 'a', t: A.ola }], unread: 0 });
      fr.met = true; fr.hearts = Math.max(fr.hearts || 0, 3);
      this.fx.hearts(parent.x, parent.y - 24, 8); this.sfx('friend'); Audio.call(A.call, 1, 0.9);
      this.bubble(parent, `${A.filhote}! Meu filhote! Obrigado, obrigado!`, '', 3);
      this.addCoins(15, parent.x, parent.y - 34);
      this.done('levar');
      setTimeout(() => { if (this.mode === 'play') this.pushMsg(parent.id, `Você trouxe ${A.filhote} de volta! Agora você é da família. Pode contar comigo pra tudo.`); }, 3500);
    }
  },
  curObj() {
    const req = this.objs.filter((o) => !o.bonus && !this.isDone(o));
    return req.find((o) => !o.last) || req[0] || null;
  },
  target() {
    if (this.guide) return this.guide;
    const o = this.curObj();
    return o && o.tgt ? o.tgt() : null;
  },
  nearestWater() {
    const P = this.P;
    let best = null, bd = 1e9;
    for (const w of this.L.water) { if (w.sea) continue; const x = clamp(P.x, w.x0 + 6, w.x1 - 6), d = Math.abs(x - P.x); if (d < bd) { bd = d; best = { x, y: w.y - 6 }; } }
    return best;
  },
  nearestFood() {
    const P = this.P;
    let best = null, bd = 1e9;
    for (const f of this.L.foods) if (!f.got) { const d = Math.abs(f.x - P.x); if (d < bd) { bd = d; best = { x: f.x, y: f.y - 6 }; } }
    for (const p of this.prey) if (p.alive && p.k !== 'sacola') { const d = Math.abs(p.x - P.x); if (d < bd) { bd = d; best = { x: p.x, y: p.y - 10 }; } }
    return best;
  },
  nearestHide() {
    const P = this.P;
    let best = null, bd = 1e9;
    for (const h of this.L.hides) { const x = clamp(P.x, h.x0 + 10, h.x1 - 10), d = Math.abs(x - P.x); if (d < bd) { bd = d; best = { x, y: (this.L.ocean ? 150 : gAt(this.L, x)) - 20 }; } }
    return best;
  },
  // usado pelos amigos (IA) para apontar o caminho
  pointTo(dest) {
    const P = this.P, L = this.L;
    let t = null, label = '';
    if (dest === 'agua') { t = P.sea ? { x: P.x, y: SURF } : this.nearestWater(); label = P.sea ? 'a superfície' : 'a água'; }
    else if (dest === 'comida') { t = this.nearestFood(); label = 'a comida'; }
    else if (dest === 'estrela') { const s = L.stars.filter((s) => !s.got).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))[0]; if (s) t = { x: s.x, y: s.y }; label = 'a estrela'; }
    else if (dest === 'esconderijo') { t = this.nearestHide(); label = 'o esconderijo'; }
    else if (dest === 'saida') { if (L.exit) t = { x: L.exit.x, y: gAt(L, L.exit.x) - 30 }; label = L.exit && L.exit.portal ? 'o portal' : 'a toca'; }
    else if (dest === 'checkpoint') { const c = L.checkpoints.find((c) => !c.on && c.x > P.x); if (c) t = { x: c.x, y: c.y - 20 }; label = 'a pedra da estrela'; }
    else if (dest === 'amigo') { const f = this.friends.find((f) => !f.met && f.st !== 'away') || this.friends.find((f) => f.st === 'caged' || (f.baby && f.st === 'lost')); if (f) t = { x: f.x, y: f.y - 30 }; label = 'quem precisa de você'; }
    if (!t) return { ok: false, texto: 'Não há ' + dest + ' por perto.' };
    this.guide = { x: t.x, y: t.y, t: 25, label };
    const dx = t.x - P.x;
    return { ok: true, texto: `${label} fica ${dirTxt(dx)}`, direcao: Math.abs(dx) < 30 ? 'aqui perto' : dx > 0 ? 'direita' : 'esquerda', distancia_passos: Math.round(Math.abs(dx) / 10) };
  },
  gift(id, tipo) {
    const run = this.run, P = this.P;
    if (this.mode !== 'play' || !P) return { ok: false, texto: 'Agora não dá para dar presentes.' };
    if (run.gifts[id]) return { ok: false, texto: 'Você já deu um presente neste capítulo.' };
    run.gifts[id] = true;
    const extra = this.has('amizade') ? 1.4 : 1;
    if (tipo === 'comida') { P.s.fome = Math.min(100, P.s.fome + 40 * extra); P.s.sede = Math.min(100, P.s.sede + 20 * extra); }
    else if (tipo === 'energia') P.s.energia = Math.min(100, P.s.energia + 50 * extra);
    else this.addCoins(Math.round(12 * extra), P.x, P.y - P.hh - 4, true);
    this.sfx('life'); this.fx.hearts(P.x, P.y - P.hh, 5);
    UI.toast(`${AMIGOS[id].nome} mandou um presente: ${tipo === 'moedas' ? 'moedas' : tipo}!`, 'good');
    return { ok: true, texto: 'Presente entregue: ' + tipo };
  },

  // ---------- balões ----------
  bubble(ent, text, kind = '', dur = 2) {
    if (!ent || !this.onScreen(ent.x, 20)) return;
    let b = this.bubs.find((b) => b.ent === ent);
    if (!b) {
      if (this.bubs.length >= 4) { const o = this.bubs.shift(); o.el.remove(); }
      const el = document.createElement('div');
      $('bubbles').append(el);
      b = { el, ent, t: 0 };
      this.bubs.push(b);
    }
    b.el.className = 'bub' + (kind ? ' ' + kind : '');
    b.el.textContent = text;
    b.t = dur + text.length * 0.03;
    this.placeBubble(b);
  },
  placeBubble(b) {
    const e = b.ent, top = e.y - (e.set ? e.set.ay : 20) - 6 - this.camY;
    b.el.style.left = clamp(((e.x - this.camX) / this.W) * 100, 8, 92) + '%';
    b.el.style.top = clamp((top / this.H) * 100, 12, 96) + '%';
  },
  bubblesUpdate(dt) {
    for (const b of this.bubs) { b.t -= dt; this.placeBubble(b); if (b.t <= 0 || !this.onScreen(b.ent.x, 40)) b.el.remove(); }
    this.bubs = this.bubs.filter((b) => b.t > 0 && b.el.isConnected);
  },
  clearBubbles() { for (const b of this.bubs) b.el.remove(); this.bubs = []; $('bubbles').replaceChildren(); },
  card(sup, title, text, dur = 3) {
    $('cardSup').textContent = sup; $('cardTitle').textContent = title; $('cardText').textContent = text;
    const el = $('s-card'); el.classList.add('on');
    clearTimeout(this.cardTimer); this.cardTimer = setTimeout(() => el.classList.remove('on'), dur * 1000);
  },
  hideCard() { clearTimeout(this.cardTimer); $('s-card').classList.remove('on'); },

  // ---------- HUD ----------
  setupHUD() {
    const P = this.P;
    $('hud').classList.add('on');
    const sede = $('b-sede').querySelector('img');
    sede.src = iconURL(P.sea ? 'ar' : 'sede'); sede.alt = P.sea ? 'Ar' : 'Sede';
    this.livesShown = -1;
    const map = $('map'); map.replaceChildren();
    const mk = (cls) => { const e = document.createElement('i'); e.className = cls; map.append(e); return e; };
    this.mm = { pl: mk('pl'), ob: mk('ob'), ex: this.L.exit ? mk('ex') : null, st: this.L.stars.map(() => mk('st')), so: this.soldiers.map(() => mk('so')), fd: [], wt: [] };
    if (this.L.exit) this.mm.ex.style.left = (this.L.exit.x / this.L.len) * 100 + '%';
    this.hudEls = {};
    for (const k of ['fome', 'sede', 'energia', 'alegria']) this.hudEls[k] = { bar: $('b-' + k), b: $('b-' + k).querySelector('b') };
    this.hud();
  },
  hideHUD() { $('hud').classList.remove('on'); $('prompt').classList.remove('on'); this.clearBubbles(); this.hideCard(); },
  hud() {
    const P = this.P, L = this.L, run = this.run;
    if (!P || !this.hudEls) return;
    for (const k in this.hudEls) { const v = P.s[k], h = this.hudEls[k]; h.b.style.width = `calc(${v}% - 2px)`; h.bar.classList.toggle('low', v < 25); }
    if (this.livesShown !== run.lives) {
      this.livesShown = run.lives;
      const box = $('lives'); box.replaceChildren();
      for (let i = 0; i < 3; i++) { const im = document.createElement('img'); im.className = 'pi'; im.src = iconURL(i < run.lives ? 'heart' : 'heart0'); im.alt = i < run.lives ? 'vida' : ''; box.append(im); }
      box.setAttribute('aria-label', `${run.lives} de 3 vidas`);
    }
    $('coins').textContent = String(this.coins());
    $('stars').textContent = `${this.starCount()}/10`;
    const o = this.curObj();
    $('obj').textContent = this.guide ? `Seu amigo apontou ${this.guide.label}` : o ? this.objText(o) : '';
    // mapa
    const pct = (x) => clamp((x / L.len) * 100, 0, 100) + '%';
    this.mm.pl.style.left = pct(P.x);
    const tg = this.target();
    this.mm.ob.style.display = tg ? '' : 'none'; if (tg) this.mm.ob.style.left = pct(tg.x);
    L.stars.forEach((s, i) => { const e = this.mm.st[i]; const bonus = s.i !== ESTRELAS_CAP[this.n - 1][0]; e.style.display = s.got || (bonus && !this.has('faro')) ? 'none' : ''; e.style.left = pct(s.x); });
    this.soldiers.forEach((s, i) => { const e = this.mm.so[i]; e.style.left = pct(s.x); e.style.opacity = s.st === 'alert' ? '1' : '0.65'; });
    if (this.has('faro')) {
      const foods = L.foods.filter((f) => !f.got).slice(0, 40);
      const map = $('map');
      while (this.mm.fd.length < foods.length) { const e = document.createElement('i'); e.className = 'fd'; map.append(e); this.mm.fd.push(e); }
      this.mm.fd.forEach((e, i) => { e.style.display = i < foods.length ? '' : 'none'; if (i < foods.length) e.style.left = pct(foods[i].x); });
      if (!this.mm.wt.length) for (const w of L.water) if (!w.sea) { const e = document.createElement('i'); e.className = 'wt'; e.style.left = pct(w.x0); e.style.width = Math.max(1, ((w.x1 - w.x0) / L.len) * 100) + '%'; map.append(e); this.mm.wt.push(e); }
    }
    // dica de ação
    const pr = this.promptInfo();
    const el = $('prompt');
    if (pr) {
      const touch = Input.usingTouch;
      const key = touch ? { act: 'AÇÃO', hunt: 'CAÇAR', play: 'BRINCAR' }[pr.k] : { act: 'E', hunt: 'J', play: 'K' }[pr.k];
      const kk = this.promptKey;
      if (kk !== pr.k + pr.text + key) {
        this.promptKey = pr.k + pr.text + key;
        const kbd = document.createElement('kbd'); kbd.textContent = key;
        el.replaceChildren(kbd, ' ' + pr.text);
      }
      el.classList.add('on');
    } else el.classList.remove('on');
    const unread = Object.values(this.st.friends).reduce((a, f) => a + (f.unread || 0), 0);
    const bd = $('msgBadge'); bd.textContent = String(unread); bd.classList.toggle('on', unread > 0);
  },
  promptInfo() {
    const P = this.P, L = this.L;
    if (!P || P.st !== 'normal') return null;
    const f = this.friendNear(P);
    if (f) {
      if (f.st === 'caged') return { k: 'act', text: `Abrir a jaula de ${AMIGOS[f.id].nome}` };
      if (f.baby) return f.st === 'lost' ? { k: 'act', text: `Ajudar ${AMIGOS[f.id].filhote}` } : null;
      return { k: 'act', text: f.met ? `Conversar com ${AMIGOS[f.id].nome}` : `Falar com ${AMIGOS[f.id].nome}` };
    }
    if (this.cages.some((c) => !c.open && Math.abs(c.x - P.x) < 26)) return { k: 'act', text: 'Abrir a jaula' };
    if (!P.sea) { const w = nearWater(L, P.x, P.y, 16); if (w && !w.sea && P.s.sede < 96) return { k: 'act', text: 'Beber água' }; }
    if (this.nearFood(P)) return { k: 'hunt', text: 'Comer' };
    if (this.bflies.some((b) => !b.done && Math.abs(b.x - P.x) < 46 && Math.abs(b.y - P.cy) < 50)) return { k: 'play', text: P.sea ? 'Brincar com os peixinhos' : 'Brincar com as borboletas' };
    return null;
  },

  // ---------- desenho ----------
  draw(ctx) {
    const W = this.W, H = this.H, L = this.L, P = this.P;
    if (!L || !P) return;
    const sh = this.shakeA > 0.2 ? (R() - 0.5) * this.shakeA * 2 : 0;
    const cx = Math.round(this.camX + sh), cy = Math.round(this.camY + (this.shakeA > 0.2 ? (R() - 0.5) * this.shakeA : 0));
    const t = this.t;
    D.drawSky(ctx, W, H, this.hab, this.hora, t, cx, this.rain);
    if (L.ocean) this.drawSurfaceBand(ctx, cy);
    D.drawLayers(ctx, this.layers, cx, cy, W);
    blit(ctx, L.back, cx, cy - Y0, W, H, 0, 0);
    const vis = (x, m = 50) => x > cx - m && x < cx + W + m;
    // objetos fixos
    for (const c of L.checkpoints) if (vis(c.x)) { const im = item(c.on ? 'stoneOn' : 'stone'); const gy = gAt(L, c.x); ctx.drawImage(im, Math.round(c.x - cx - im.width / 2), Math.round(gy - cy - im.height + 3)); }
    if (L.exit && L.exit.portal && vis(L.exit.x, 80)) D.drawPortal(ctx, L.exit.x - cx, gAt(L, L.exit.x) - cy, t);
    for (const f of L.foods) if (!f.got && vis(f.x)) { const im = item(f.k, Math.floor(t * 2 + f.x) % 2); ctx.drawImage(im, Math.round(f.x - cx - im.width / 2), Math.round(f.y + 2 - cy - im.height)); }
    const cf = itemFrames('coin'), bf = itemFrames('bigcoin');
    for (const c of L.coins) if (!c.got && vis(c.x, 10)) { const fr = c.big ? bf : cf; const im = fr[Math.floor(t * 9 + c.x * 0.05) % fr.length]; ctx.drawImage(im, Math.round(c.x - cx - im.width / 2), Math.round(c.y - cy - im.height / 2)); }
    const sf = itemFrames('star');
    for (const s of L.stars) if (!s.got && vis(s.x)) {
      const by = Math.sin(t * 3 + s.x) * 2, im = sf[Math.floor(t * 6) % sf.length];
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 4); ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(s.x - cx, s.y - cy + by, 13, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.drawImage(im, Math.round(s.x - cx - im.width / 2), Math.round(s.y - cy - im.height / 2 + by));
      if (R() < 0.08) this.fx.sparkle(s.x + (R() - 0.5) * 16, s.y + (R() - 0.5) * 16, 1);
    }
    // personagens
    for (const c of this.cages) if (vis(c.x)) c.draw(ctx, cx, cy);
    for (const p of this.prey) if (vis(p.x)) p.draw(ctx, cx, cy);
    for (const b of this.bflies) if (vis(b.x)) b.draw(ctx, cx, cy);
    for (const f of this.friends) if (vis(f.x, 70)) f.draw(ctx, cx, cy);
    for (const v of this.vehicles) if (!(v instanceof Drone) && !(v instanceof Heli) && vis(v.x, 70)) v.draw(ctx, cx, cy);
    for (const s of this.soldiers) if (vis(s.x)) s.draw(ctx, cx, cy);
    for (const h of this.hazards) if (vis(h.x, 40)) h.draw(ctx, cx, cy);
    P.draw(ctx, cx, cy);
    if (P.st === 'captured' && P.capBy === 'capture') { const c = item('cage'); ctx.drawImage(c, Math.round(P.x - cx - c.width / 2), Math.round(P.y - cy - c.height + 2)); }
    for (const p of this.proj) p.draw(ctx, cx, cy);
    this.drawWater(ctx, cx, cy);
    blit(ctx, L.front, cx, cy - FY0, W, H, 0, 0);
    for (const v of this.vehicles) if ((v instanceof Drone || v instanceof Heli) && vis(v.x, 120)) v.draw(ctx, cx, cy);
    this.fx.draw(ctx, cx, cy);
    if (L.ocean) this.drawSurfaceLine(ctx, cx, cy);
    if (this.rain) this.drawRain(ctx);
    if (this.night) this.drawDark(ctx, cx, cy);
    else this.lightList = [];
    this.drawGuide(ctx, cx, cy);
    if (this.flash > 0) { ctx.globalAlpha = Math.min(0.8, this.flash); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    if (P.st === 'exit') { ctx.globalAlpha = 0.5; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  },
  drawSurfaceBand(ctx, cy) {
    const sy = SURF - cy;
    if (sy <= 0) return;
    const [a, b] = D.skyCols('pantanal', this.hora);
    const g = ctx.createLinearGradient(0, 0, 0, sy); g.addColorStop(0, '#' + a.toString(16).padStart(6, '0')); g.addColorStop(1, '#' + b.toString(16).padStart(6, '0'));
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.W, sy);
  },
  drawSurfaceLine(ctx, cx, cy) {
    const sy = SURF - cy, t = this.t;
    ctx.fillStyle = this.night ? '#8ab0e0' : '#e8fbff';
    for (let x = 0; x < this.W; x += 1) { const h = Math.round(Math.sin((x + cx) * 0.09 + t * 2.2) * 1.4); ctx.fillRect(x, sy + h, 1, 1); }
    ctx.globalAlpha = 0.35;
    for (let x = 0; x < this.W; x += 1) { const h = Math.round(Math.sin((x + cx) * 0.09 + t * 2.2) * 1.4); ctx.fillRect(x, sy + h + 2, 1, 1); }
    ctx.globalAlpha = 1;
  },
  drawWater(ctx, cx, cy) {
    const L = this.L, t = this.t, col = D.PAL[this.hab].water;
    for (const w of L.water) {
      if (w.sea || w.x1 < cx || w.x0 > cx + this.W) continue;
      const x0 = Math.round(w.x0 - cx), x1 = Math.round(w.x1 - cx), y = Math.round(w.y - cy);
      ctx.globalAlpha = 0.55; ctx.fillStyle = '#' + col.toString(16).padStart(6, '0'); ctx.fillRect(x0, y, x1 - x0, this.H - y);
      ctx.globalAlpha = 0.85; ctx.fillStyle = '#d8f4ff'; ctx.fillRect(x0, y, x1 - x0, 1);
      ctx.globalAlpha = 0.6;
      for (let x = x0; x < x1; x += 2) if ((((x + cx) >> 1) + Math.floor(t * 5)) % 9 === 0) ctx.fillRect(x, y + 2 + ((x >> 3) % 2), 3, 1);
      ctx.globalAlpha = 1;
    }
  },
  drawRain(ctx) {
    const snow = this.hab === 'artico';
    ctx.fillStyle = snow ? '#ffffff' : '#bcd4ff';
    ctx.globalAlpha = snow ? 0.85 : 0.45;
    for (const d of this.drops) {
      if (d.x > this.W + 4) continue;
      if (snow) ctx.fillRect(Math.round(d.x), Math.round(d.y), d.s > 0.9 ? 2 : 1, d.s > 0.9 ? 2 : 1);
      else { ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 3); ctx.fillRect(Math.round(d.x) - 1, Math.round(d.y) + 3, 1, 2); }
    }
    ctx.globalAlpha = 1;
  },
  drawDark(ctx, cx, cy) {
    const W = this.W, H = this.H, L = this.L, P = this.P;
    const lw = Math.ceil(W / 2), lh = Math.ceil(H / 2);
    if (!this.darkCv || this.darkCv.width !== lw) { this.darkCv = document.createElement('canvas'); this.darkCv.width = lw; this.darkCv.height = lh; }
    const dc = this.darkCv, d = dc.getContext('2d');
    const lights = (this.lightList = []);
    for (const l of L.lamps) lights.push({ kind: 'lamp', x: l.x, y: l.y + 12, r: 54 });
    for (const s of this.soldiers) s.lights(lights);
    for (const v of this.vehicles) if (v.lights) v.lights(lights);
    const glow = [];
    glow.push({ x: P.x, y: P.cy, r: 44, a: 0.75 });
    if (L.exit && L.exit.portal) glow.push({ x: L.exit.x, y: gAt(L, L.exit.x) - 30, r: 80, a: 1 });
    for (const s of L.stars) if (!s.got) glow.push({ x: s.x, y: s.y, r: 22, a: 0.9 });
    for (const c of L.checkpoints) if (c.on) glow.push({ x: c.x, y: gAt(L, c.x) - 8, r: 20, a: 0.8 });
    for (const f of this.flies) glow.push({ x: f.x + Math.sin(f.ph * 0.7) * 20, y: f.y + Math.sin(f.ph * 1.3) * 8, r: 9, a: 0.6 * (0.5 + 0.5 * Math.sin(f.ph * 3)) });
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, lw, lh);
    d.fillStyle = this.hora === 'noite' ? 'rgba(6,8,30,0.66)' : 'rgba(14,10,40,0.46)';
    d.fillRect(0, 0, lw, lh);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => {
      const X = (x - cx) / 2, Y = (y - cy) / 2, Rr = r / 2;
      if (X < -Rr || X > lw + Rr || Y < -Rr || Y > lh + Rr) return;
      const g = d.createRadialGradient(X, Y, 0, X, Y, Rr);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.6, `rgba(0,0,0,${a * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.fillRect(X - Rr, Y - Rr, Rr * 2, Rr * 2);
    };
    for (const l of lights) {
      if (l.kind === 'lamp' || l.kind === 'spot') hole(l.x, l.y, l.r * 1.6, 0.95);
      else if (l.kind === 'cone') {
        const X = (l.x - cx) / 2, Y = (l.y - cy) / 2, len = l.len / 2;
        d.fillStyle = 'rgba(0,0,0,0.8)';
        d.beginPath(); d.moveTo(X, Y); d.lineTo(X + l.dir * len, Y - len * l.spread); d.lineTo(X + l.dir * len, Y + len * l.spread); d.closePath(); d.fill();
      }
    }
    for (const g of glow) hole(g.x, g.y, g.r, g.a);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(dc, 0, 0, lw * 2, lh * 2);
    // luzes quentes por cima
    ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) if (l.kind === 'lamp') { ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffb040'; ctx.beginPath(); ctx.arc(l.x - cx, l.y - cy - 6, 16, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (const f of this.flies) { const x = Math.round(f.x + Math.sin(f.ph * 0.7) * 20 - cx), y = Math.round(f.y + Math.sin(f.ph * 1.3) * 8 - cy); if (x < 0 || x > W) continue; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(f.ph * 3); ctx.fillStyle = '#d8ff6a'; ctx.fillRect(x, y, 1, 1); }
    ctx.globalAlpha = 1;
  },
  drawGuide(ctx, cx, cy) {
    const tg = this.target(), P = this.P;
    if (!tg || P.st !== 'normal' && P.st !== 'eat' && P.st !== 'play') return;
    const W = this.W, sx = tg.x - cx;
    const ty = tg.y ?? (this.L.ocean ? 100 : gAt(this.L, tg.x) - 28);
    if (sx < 10 || sx > W - 10) {
      const left = sx < 10, ic = icon('arrow', 1);
      const ax = left ? 4 : W - 4 - ic.width, ay = clamp(Math.round(ty - cy), 44, this.H - 40) + Math.round(Math.sin(this.t * 6) * 1.5);
      ctx.save(); ctx.translate(left ? ax + ic.width : ax, ay); if (left) ctx.scale(-1, 1); ctx.drawImage(ic, Math.round(Math.sin(this.t * 6) * 1.5), -5); ctx.restore();
      drawText(ctx, `${Math.max(1, Math.round(Math.abs(tg.x - P.x) / 10))}m`, left ? ax + 6 : ax + 5, ay + 9, '#ffe27a');
    } else if (Math.abs(tg.x - P.x) > 22 || Math.abs(ty - P.y) > 40) {
      const ic = icon('down', 1), y = Math.round(ty - cy - 10 + Math.sin(this.t * 5) * 2.5);
      ctx.drawImage(ic, Math.round(sx - ic.width / 2), clamp(y, 2, this.H - 12));
    }
  },
};

function dirTxt(dx) {
  const m = Math.round(Math.abs(dx) / 10);
  if (m < 4) return 'bem aqui pertinho';
  return `${dx > 0 ? 'para a direita' : 'para a esquerda'}, a uns ${m} passos`;
}
// desenha parte de uma imagem, cortando o que sai dela (evita bordas transparentes erradas)
function blit(ctx, img, sx, sy, sw, sh, dx, dy) {
  if (sh <= 0 || sw <= 0) return;
  let x0 = sx, y0 = sy, x1 = sx + sw, y1 = sy + sh;
  if (x0 < 0) { dx -= x0; x0 = 0; } if (y0 < 0) { dy -= y0; y0 = 0; }
  x1 = Math.min(x1, img.width); y1 = Math.min(y1, img.height);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, dx, dy, x1 - x0, y1 - y0);
}

// objetivos de cada capítulo
function makeObjs(G, n) {
  const L = G.L, H = G.HB, A = G.A, P = G.P, st = G.st;
  const E = (i) => ESTRELAS[ESTRELAS_CAP[n - 1][i]];
  const friend = (pred) => () => { const f = G.friends.find(pred); return f ? { x: f.x, y: f.y - (f.set.ay || 20) - 6 } : null; };
  const starT = (k) => () => { const s = L.stars.find((s) => s.i === ESTRELAS_CAP[n - 1][k] && !s.got); return s ? { x: s.x, y: s.y } : null; };
  const exitT = () => (L.exit ? { x: L.exit.x, y: (L.ocean ? 140 : gAt(L, L.exit.x)) - 34 } : null);
  const nome = (i) => AMIGOS[H.amigos[i]];
  const meetObj = (i) => ({ id: 'amigo', text: `Conheça ${nome(i).nome}, ${nome(i).g === 'a' ? 'a' : 'o'} ${nome(i).esp.toLowerCase()}`, tgt: friend((f) => f.id === H.amigos[i] && f.role === 'meet') });
  const star = { id: 'estrela', text: `Pegue a ${E(0).nome}`, tgt: starT(0) };
  const bonus = { id: 'bonus', text: 'Ache a estrela escondida', bonus: true };
  const saida = { id: 'saida', text: `Vá até ${H.toca}`, tgt: exitT, last: true };
  const sea = P.sea;
  void A; void st;
  switch (n) {
    case 1: return [
      { id: 'comer', text: 'Coma 3 vezes', n: 3, cnt: 'comer', tgt: () => G.nearestFood() },
      { id: 'beber', text: sea ? 'Suba até a superfície para respirar' : 'Beba água', tgt: () => (sea ? { x: G.P.x, y: SURF + 4 } : G.nearestWater()) },
      { id: 'brincar', text: 'Brinque 3 vezes', n: 3, cnt: 'brincar', tgt: () => { const b = G.bflies.find((b) => !b.done); return b ? { x: b.x, y: b.y - 12 } : null; } },
      meetObj(0), star, saida, bonus,
    ];
    case 2: return [meetObj(1), { id: 'rio', text: sea ? 'Atravesse a fossa do oceano' : 'Atravesse o rio', tgt: () => (L.marks.river ? { x: L.marks.river } : null) }, star, saida, bonus];
    case 3: {
      const pai = nome(2);
      return [
        { id: 'filhote', text: `Encontre ${pai.filhote}, o filhote perdido`, tgt: friend((f) => f.role === 'baby') },
        { id: 'levar', text: `Leve ${pai.filhote} até ${pai.nome}`, tgt: friend((f) => f.role === 'parent') },
        meetObj(3), star, saida, bonus,
      ];
    }
    case 4: return [
      { id: 'jaulaA', text: `Liberte ${nome(0).nome} da jaula`, tgt: friend((f) => f.cageKey === 'jaulaA' && f.st === 'caged') },
      { id: 'jaulaB', text: `Liberte ${nome(1).nome} da jaula`, tgt: friend((f) => f.cageKey === 'jaulaB' && f.st === 'caged') },
      star, saida, bonus,
      { id: 'resgate', text: 'Liberte os outros animais presos', n: 2, cnt: 'resgate', bonus: true },
    ];
    default: return [star, { id: 'fuga', text: 'Fuja pelo portal das estrelas', tgt: exitT, last: true }, bonus];
  }
}
export { ao };
