// Santuário: de volta a ser gente, a criança constrói um lar para os animais com as moedas da aventura.
import { $, clamp, lerp, R, Input } from './util.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { ANIMAIS, HABITATS, AMIGOS, RESGATADOS, NOME_ESP, CONSTRUCOES, NECESS, NECESS_NOME, NECESS_GERAIS } from './data.js';
import * as D from './decor.js';
import { spriteSet, drawSprite, portrait } from './creatures.js';
import { drawText } from './pixel.js';

const SLOTS = 15, SX0 = 170, SDX = 84, GY = 160;
export const SLEN = SX0 + SLOTS * SDX + 110;
const slotX = (i) => SX0 + i * SDX + SDX / 2;
const AQUA = new Set(['boto', 'foca', 'ariranha', 'golfinho', 'polvo', 'cavalo', 'baleia', 'tartaruga', 'morsa', 'jacare']);
const hexc = (c) => '#' + c.toString(16).padStart(6, '0');

export const Sanct = {
  G: null, kid: null, x: 90, dir: 1, pose: 'idle', pt: 0, camX: 0, mobs: [], donT: 20, sel: -1, fx: [], promptKey: '', moved: new Set(),
  init(G) {
    this.G = G;
    G.sanctInfo = () => ({ pct: this.pct(), mora: (id) => this.moved.has(id), precisa: (id) => this.needText(id) });
    $('bBuildClose').addEventListener('click', () => { UI.back(); this.afterBuild(); });
  },
  data() { return this.G.st.sanct; },
  residents() {
    const st = this.G.st, A = ANIMAIS[st.animal], H = HABITATS[A.hab];
    const list = [];
    for (const id of H.amigos) list.push({ id, sp: id, nome: AMIGOS[id].nome, esp: AMIGOS[id].esp, needs: NECESS[id], amigo: true });
    list.push({ id: 'fam', sp: A.sp, nome: `Família ${A.curto}`, esp: A.nome, needs: NECESS[st.animal] });
    for (const sp of RESGATADOS[A.hab]) list.push({ id: 'r_' + sp, sp, nome: AMIGOS[sp] ? AMIGOS[sp].esp : NOME_ESP[sp] || sp, esp: 'resgatado do Projeto Gaiola', needs: NECESS[sp] });
    return list;
  },
  have() { const s = new Set(); for (const id of this.data().slots) if (id) for (const n of CONSTRUCOES.find((c) => c.id === id).da) s.add(n); return s; },
  sat(r, have = this.have()) { return r.needs.filter((n) => have.has(n)).length; },
  movesIn(r, have = this.have()) { return have.has(r.needs[0]) && this.sat(r, have) / r.needs.length >= 0.5; },
  pct() {
    const have = this.have(); let a = 0, b = 0;
    for (const r of this.residents()) { a += this.sat(r, have); b += r.needs.length; }
    for (const n of NECESS_GERAIS) { b++; if (have.has(n)) a++; }
    return Math.round((a / b) * 100);
  },
  needText(id) {
    const r = this.residents().find((r) => r.id === id || r.sp === id);
    if (!r) return 'nada';
    const have = this.have(), miss = r.needs.filter((n) => !have.has(n));
    return miss.length ? miss.map((n) => NECESS_NOME[n]).join(', ') : 'nada, já tenho tudo';
  },
  start() {
    const G = this.G, st = G.st;
    G.mode = 'sanct'; st.phase = 'sanct';
    st.sanct ||= { slots: Array(SLOTS).fill(null), fim: false };
    this.kid = spriteSet(st.visual, 2);
    this.x = 90; this.dir = 1; this.camX = 0; this.donT = 20; this.fx = [];
    this.moved = new Set(this.residents().filter((r) => this.movesIn(r)).map((r) => r.id));
    this.rebuildMobs();
    G.hideHUD();
    $('hud').classList.add('on', 'sanct');
    $('lives').replaceChildren();
    $('map').replaceChildren();
    Audio.stopLoops(); Audio.music('santuario');
    G.hint('sanct', 'Ande até uma placa e aperte E (AÇÃO) para construir. Cada animal precisa de coisas diferentes!');
    G.save();
    this.hud();
  },
  stop() { $('hud').classList.remove('sanct'); },
  rebuildMobs() {
    const slots = this.data().slots, old = new Map(this.mobs.map((m) => [m.r.id, m]));
    this.mobs = [];
    let k = 0;
    for (const r of this.residents()) {
      if (!this.moved.has(r.id)) continue;
      const aqua = AQUA.has(r.sp);
      const want = aqua ? ['mar', 'agua', 'brejo', 'gelo'] : r.needs;
      let si = -1;
      for (const n of want) { si = slots.findIndex((id) => id && CONSTRUCOES.find((c) => c.id === id).da.includes(n)); if (si >= 0) break; }
      if (si < 0) si = slots.findIndex((id) => id);
      const home = si >= 0 ? slotX(si) + ((k % 3) - 1) * 14 : 300 + k * 40;
      const o = old.get(r.id);
      this.mobs.push(o ? Object.assign(o, { home, aqua }) : { r, home, x: home, tx: home, dir: R() < 0.5 ? -1 : 1, wT: R() * 3, set: spriteSet(r.sp, 2), pt: R() * 3, aqua, hop: 0 });
      k++;
    }
  },
  update(dt) {
    const G = this.G;
    G.t += dt;
    const I = Input;
    const mx = (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0);
    const sp = I.down('run') ? 120 : 72;
    if (mx) { this.dir = mx; this.x = clamp(this.x + mx * sp * dt, 30, SLEN - 30); }
    const pose = mx ? (I.down('run') ? 'run' : 'walk') : this.buildT > 0 ? 'build' : 'idle';
    if (pose !== this.pose) { this.pose = pose; this.pt = 0; }
    this.pt += dt; this.buildT = Math.max(0, (this.buildT || 0) - dt);
    const tx = clamp(this.x - G.W / 2 + this.dir * 20, 0, SLEN - G.W);
    this.camX = lerp(this.camX, tx, Math.min(1, dt * 5));
    for (const m of this.mobs) {
      m.pt += dt; m.wT -= dt; m.hop = Math.max(0, m.hop - dt);
      if (m.wT <= 0) { m.wT = 2 + R() * 4; m.tx = m.home + (R() * 2 - 1) * (m.aqua ? 14 : 26); }
      const d = m.tx - m.x;
      if (Math.abs(d) > 1) { m.x += Math.sign(d) * (m.aqua ? 10 : 16) * dt; m.dir = Math.sign(d); }
      if (Math.abs(this.x - m.x) < 50 && !m.aqua && Math.abs(d) <= 1) m.dir = Math.sign(this.x - m.x) || m.dir;
    }
    for (const p of this.fx) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; }
    this.fx = this.fx.filter((p) => p.t < p.life);
    // doações dos visitantes
    this.donT -= dt;
    if (this.donT <= 0) {
      this.donT = 18;
      const d = 3 + this.moved.size * 2;
      G.st.coins += d; Audio.sfx('coin');
      UI.toast(`Visitantes doaram ${d} moedas para o santuário!`, 'good', 2200);
      G.save();
    }
    if (I.hit('act')) this.act();
    if (I.hit('pause')) this.pause();
    else if (I.hit('msgs') && G.chat) G.chat.inbox();
    G.hudT -= dt;
    if (G.hudT <= 0) { G.hudT = 0.12; this.hud(); }
  },
  near() {
    let best = null, bd = 30;
    for (const m of this.mobs) if (m.r.amigo) { const d = Math.abs(m.x - this.x); if (d < bd) { bd = d; best = { kind: 'amigo', m }; } }
    for (let i = 0; i < SLOTS; i++) { const d = Math.abs(slotX(i) - this.x); if (d < Math.min(bd, 30)) { bd = d; best = { kind: 'slot', i }; } }
    return best;
  },
  act() {
    const n = this.near();
    if (!n) return;
    if (n.kind === 'amigo') { n.m.hop = 1.2; Audio.call(AMIGOS[n.m.r.id].call, 1, 0.6); if (this.G.chat) this.G.chat.open(n.m.r.id); return; }
    this.openBuild(n.i);
  },
  pause() {
    const G = this.G;
    if (UI.isOpen()) return;
    Input.clear();
    $('pTitle').textContent = `Santuário de ${G.st.nome}`;
    const ul = $('pObjs'); ul.replaceChildren();
    const li0 = document.createElement('li'); li0.textContent = `Santuário ${this.pct()}% pronto`; if (this.pct() >= 100) li0.classList.add('ok'); ul.append(li0);
    for (const r of this.residents()) {
      const li = document.createElement('li');
      li.textContent = this.moved.has(r.id) ? `${r.nome} mora aqui` : `${r.nome} precisa de: ${this.needText(r.id)}`;
      if (this.moved.has(r.id)) li.classList.add('ok');
      ul.append(li);
    }
    UI.show('s-pause');
  },
  hud() {
    const G = this.G;
    $('coins').textContent = String(G.st.coins);
    $('stars').textContent = `${G.st.stars.length}/10`;
    $('obj').textContent = `Santuário ${this.pct()}% pronto · ${this.moved.size} moradores`;
    const unread = Object.values(G.st.friends).reduce((a, f) => a + (f.unread || 0), 0);
    const bd = $('msgBadge'); bd.textContent = String(unread); bd.classList.toggle('on', unread > 0);
    const n = this.near(), el = $('prompt');
    if (n && !UI.isOpen()) {
      const id = this.data().slots[n.kind === 'slot' ? n.i : -1];
      const text = n.kind === 'amigo' ? `Conversar com ${n.m.r.nome}` : id ? `Ver ${CONSTRUCOES.find((c) => c.id === id).nome}` : 'Construir aqui';
      const key = Input.usingTouch ? 'AÇÃO' : 'E';
      if (this.promptKey !== text + key) { this.promptKey = text + key; const k = document.createElement('kbd'); k.textContent = key; el.replaceChildren(k, ' ' + text); }
      el.classList.add('on');
    } else el.classList.remove('on');
  },
  // ---------- menu de construção ----------
  openBuild(i) {
    this.sel = i;
    Input.clear();
    this.renderBuild();
    UI.show('s-build');
  },
  renderBuild() {
    const G = this.G, i = this.sel, slots = this.data().slots, cur = slots[i];
    const have = this.have(), res = this.residents();
    $('bTitle').textContent = cur ? CONSTRUCOES.find((c) => c.id === cur).nome : `Lote ${i + 1}`;
    $('bInfo').textContent = `Você tem ${G.st.coins} moedas. O santuário está ${this.pct()}% pronto.` + (cur ? ' Este lote já tem uma construção.' : ' Escolha o que construir aqui:');
    const box = $('bitems'); box.replaceChildren();
    const card = (id, title, lines, price, disabled, onClick) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'bi'; b.disabled = disabled;
      const c = document.createElement('canvas'); c.width = 52; c.height = 52; c.className = 'pi';
      const s = D.building(id), cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
      const k = Math.min(1, 50 / Math.max(s.cv.width, s.cv.height)); const w = s.cv.width * k, h = s.cv.height * k;
      cx.drawImage(s.cv, Math.round((52 - w) / 2), Math.round(52 - h), Math.round(w), Math.round(h));
      const d = document.createElement('div');
      const bb = document.createElement('b'); bb.textContent = title; d.append(bb);
      for (const l of lines) { const sp = document.createElement('span'); sp.textContent = l; d.append(sp); }
      if (price) { const em = document.createElement('em'); em.textContent = price; d.append(em); }
      b.append(c, d); b.addEventListener('click', onClick);
      box.append(b);
    };
    if (cur) {
      const C = CONSTRUCOES.find((c) => c.id === cur), back = Math.floor(C.preco / 2);
      const who = res.filter((r) => r.needs.some((n) => C.da.includes(n))).map((r) => r.nome);
      card(cur, `Desmontar ${C.nome}`, [C.desc, who.length ? `Quem usa: ${who.join(', ')}` : 'Ninguém usa ainda.'], `+${back} moedas`, false, () => {
        slots[i] = null; G.st.coins += back; Audio.sfx('build'); this.dust(slotX(i)); this.refreshMoves(); G.save(); this.renderBuild(); this.renderRes();
      });
    } else {
      for (const C of CONSTRUCOES) {
        const built = slots.includes(C.id);
        const helps = res.filter((r) => r.needs.some((n) => C.da.includes(n) && !have.has(n))).map((r) => r.nome);
        const general = NECESS_GERAIS.some((n) => C.da.includes(n) && !have.has(n));
        const lines = [C.desc, built ? 'Já construído.' : helps.length ? `Ajuda: ${helps.slice(0, 3).join(', ')}${helps.length > 3 ? '…' : ''}` : general ? 'Ajuda todos os moradores.' : 'Deixa tudo mais bonito.'];
        card(C.id, C.nome, lines, `${C.preco} moedas`, built || G.st.coins < C.preco, () => this.buy(C));
      }
    }
    this.renderRes();
  },
  renderRes() {
    const have = this.have(), box = $('resList'); box.replaceChildren();
    for (const r of this.residents()) {
      const d = document.createElement('div'); d.className = 'res';
      const c = document.createElement('canvas'); c.width = 44; c.height = 44; c.className = 'pi';
      c.getContext('2d').drawImage(portrait(r.sp, 44), 0, 0);
      const t = document.createElement('div');
      const b = document.createElement('b'); b.textContent = r.nome;
      const st = document.createElement('div'); st.className = 'mut'; st.style.fontSize = '13px'; st.textContent = this.moved.has(r.id) ? 'Mora no santuário' : 'Ainda não veio morar';
      t.append(b, st);
      for (const n of r.needs) { const s = document.createElement('span'); s.className = 'need' + (have.has(n) ? ' ok' : ''); s.textContent = NECESS_NOME[n]; t.append(s); }
      d.append(c, t); box.append(d);
    }
    const d = document.createElement('div'); d.className = 'res';
    const t = document.createElement('div'); const b = document.createElement('b'); b.textContent = 'Para todos';
    t.append(b);
    for (const n of NECESS_GERAIS) { const s = document.createElement('span'); s.className = 'need' + (have.has(n) ? ' ok' : ''); s.textContent = NECESS_NOME[n]; t.append(s); }
    const sp = document.createElement('span'); d.append(sp, t); box.append(d);
  },
  buy(C) {
    const G = this.G, slots = this.data().slots, i = this.sel;
    if (slots[i] || G.st.coins < C.preco || slots.includes(C.id)) return;
    G.st.coins -= C.preco; slots[i] = C.id;
    Audio.sfx('build'); setTimeout(() => Audio.sfx('buy'), 400);
    this.dust(slotX(i)); this.buildT = 1.2; this.x = clamp(slotX(i) - 26, 30, SLEN - 30); this.dir = 1;
    this.refreshMoves();
    G.save();
    UI.back(); this.afterBuild();
  },
  refreshMoves() {
    const now = new Set(this.residents().filter((r) => this.movesIn(r)).map((r) => r.id));
    for (const r of this.residents()) if (now.has(r.id) && !this.moved.has(r.id)) { UI.toast(`${r.nome} se mudou para o santuário!`, 'good'); Audio.sfx('friend'); }
    this.moved = now;
    this.rebuildMobs();
  },
  afterBuild() {
    const G = this.G;
    if (this.pct() >= 100 && !this.data().fim && !UI.isOpen()) {
      this.data().fim = true; G.save();
      setTimeout(() => { if (G.mode === 'sanct' && this.G.playFinale) this.G.playFinale(); }, 1600);
    }
  },
  dust(x) { for (let k = 0; k < 18; k++) this.fx.push({ x: x + (R() - 0.5) * 50, y: GY - R() * 10, vx: (R() - 0.5) * 50, vy: -40 - R() * 50, t: 0, life: 0.8 + R() * 0.4, c: R() < 0.5 ? '#e8d8b0' : '#ffffff' }); },
  // ---------- desenho ----------
  drawScene(ctx, camX, t, hora = 'dia', withKid = false) {
    const G = this.G, W = G.W, H = G.H, cx = Math.round(camX);
    D.drawSky(ctx, W, H, 'pantanal', hora, t, cx);
    D.drawLayers(ctx, D.makeLayers('pantanal', hora), cx, 0, W);
    const P = D.PAL.pantanal;
    ctx.fillStyle = hexc(P.top); ctx.fillRect(0, GY, W, 1);
    ctx.fillStyle = hexc(P.grass); ctx.fillRect(0, GY + 1, W, 3);
    ctx.fillStyle = hexc(P.grass2); ctx.fillRect(0, GY + 4, W, 2);
    ctx.fillStyle = hexc(P.dirt); ctx.fillRect(0, GY + 6, W, H - GY - 6);
    ctx.fillStyle = hexc(P.dirt2); for (let y = GY + 9; y < H; y += 6) ctx.fillRect(0, y, W, 2);
    ctx.fillStyle = hexc(P.grass); for (let x = 0; x < W; x += 3) if (((x + cx) * 7) % 5 < 2) ctx.fillRect(x, GY - 1, 1, 1);
    // caminho de terra
    ctx.fillStyle = hexc(P.dirt); ctx.fillRect(0, GY + 2, W, 2);
    D.put(ctx, D.house(), 70 - cx, GY + 1);
    D.put(ctx, D.sign('SANTUARIO'), 140 - cx, GY + 1);
    D.put(ctx, D.fence(48), 12 - cx, GY + 1);
    D.put(ctx, D.fence(48), SLEN - 30 - cx, GY + 1);
    const slots = this.G.st.sanct ? this.G.st.sanct.slots : [];
    for (let i = 0; i < SLOTS; i++) {
      const x = slotX(i) - cx;
      if (x < -60 || x > W + 60) continue;
      if (slots[i]) D.put(ctx, D.building(slots[i]), x, GY + 2);
      else { D.put(ctx, D.stake(), x, GY + 1); if (withKid) drawText(ctx, String(i + 1), x, GY - 20, '#5a3a1a', 'center', '#e8c88a'); }
    }
    for (const m of this.mobs) {
      const x = m.x - cx;
      if (x < -40 || x > W + 40) continue;
      const pose = m.hop > 0 ? 'happy' : m.aqua ? 'swim' : Math.abs(m.tx - m.x) > 1 ? 'walk' : 'idle';
      drawSprite(ctx, m.set, pose, m.pt, x, m.aqua ? GY - 6 : GY + 1, m.dir < 0);
      if (withKid && Math.abs(this.x - m.x) < 60) drawText(ctx, m.r.amigo ? AMIGOS[m.r.id].nome : m.r.nome, x, GY - m.set.ay - 8, '#ffd23a');
    }
    if (withKid) drawSprite(ctx, this.kid, this.pose, this.pt, this.x - cx, GY + 1, this.dir < 0);
    for (const p of this.fx) { ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x - cx), Math.round(p.y), 2, 2); }
    ctx.globalAlpha = 1;
    if (hora === 'noite') { ctx.globalAlpha = 0.35; ctx.fillStyle = '#0a0c2a'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  },
  draw(ctx) { this.drawScene(ctx, this.camX, this.G.t, 'dia', true); },
};
