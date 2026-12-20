// Cenas animadas: a abertura (a estrela cadente transforma a criança num filhote),
// o final da fuga e o encerramento no santuário.
import { $, clamp, lerp, TAU, Input } from './util.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { ANIMAIS, HABITATS, AMIGOS, RESGATADOS } from './data.js';
import * as D from './decor.js';
import { spriteSet, drawSprite, item, itemFrames } from './creatures.js';
import { drawText } from './pixel.js';

const GY = 160;
const hexc = (c) => '#' + c.toString(16).padStart(6, '0');

function ground(ctx, hab, W, H, gy = GY) {
  const P = D.PAL[hab];
  ctx.fillStyle = hexc(P.top); ctx.fillRect(0, gy, W, 1);
  ctx.fillStyle = hexc(P.grass); ctx.fillRect(0, gy + 1, W, 3);
  ctx.fillStyle = hexc(P.grass2); ctx.fillRect(0, gy + 4, W, 2);
  ctx.fillStyle = hexc(P.dirt); ctx.fillRect(0, gy + 6, W, H - gy - 6);
  ctx.fillStyle = hexc(P.dirt2);
  for (let y = gy + 9; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  if (hab !== 'artico' && hab !== 'oceano') { ctx.fillStyle = hexc(P.grass); for (let x = 0; x < W; x += 3) if ((x * 7) % 5 < 2) ctx.fillRect(x, gy - 1, 1, 1); }
}
function scene(ctx, hab, hora, t, W, H, camX = 0, gy = GY) {
  D.drawSky(ctx, W, H, hab, hora, t, camX);
  D.drawLayers(ctx, D.makeLayers(hab, hora), camX, 0, W);
  ground(ctx, hab, W, H, hab === 'oceano' ? 170 : gy);
}
function flash(ctx, W, H, a, col = '#ffffff') { if (a <= 0) return; ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
function shootingStar(ctx, x, y, len = 14) {
  for (let i = 0; i < len; i++) { ctx.globalAlpha = 1 - i / len; ctx.fillStyle = i < 3 ? '#ffffff' : '#ffe27a'; ctx.fillRect(Math.round(x + i * 2), Math.round(y - i * 0.7), 2, 1); }
  ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
}
function spark(ctx, x, y, s = 1, col = '#fff3a0') { ctx.fillStyle = col; x = Math.round(x); y = Math.round(y); ctx.fillRect(x - s, y, s * 2 + 1, 1); ctx.fillRect(x, y - s, 1, s * 2 + 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1); }
const solSp = (hab) => (hab === 'artico' ? ['soldN', 'soldNB'] : ['sold', 'soldB']);

export const Cut = {
  G: null, list: [], i: -1, t: 0, shown: 0, onDone: null, fired: null,
  init(G) {
    this.G = G;
    $('s-caption').dataset.nofocus = '1';
    $('s-caption').addEventListener('click', (e) => { if (e.target && e.target.id === 'skip') return; this.next(); });
    $('skip').addEventListener('click', (e) => { e.stopPropagation(); this.end(); });
  },
  play(list, onDone) {
    const G = this.G;
    G.mode = 'cut'; G.hideHUD(); Audio.stopLoops();
    this.list = list; this.i = -1; this.onDone = onDone;
    UI.replaceAll('s-caption');
    try { document.activeElement && document.activeElement.blur(); } catch (_) {}
    this.advance();
  },
  advance() {
    this.i++;
    if (this.i >= this.list.length) { this.end(); return; }
    const s = this.list[this.i];
    this.t = 0; this.shown = 0; this.fired = new Set();
    if (s.music !== undefined) Audio.music(s.music);
    $('captext').textContent = '';
  },
  next() {
    const s = this.list[this.i];
    if (!s) return;
    if (this.shown < s.text.length) { this.shown = s.text.length; $('captext').textContent = s.text; return; }
    Audio.sfx('ui');
    this.advance();
  },
  end() {
    if (!this.onDone) return;
    const f = this.onDone; this.onDone = null;
    UI.closeAll();
    f();
  },
  update(dt) {
    this.t += dt;
    const s = this.list[this.i];
    if (!s) return;
    if (this.shown < s.text.length) { this.shown = Math.min(s.text.length, this.shown + dt * 40); $('captext').textContent = s.text.slice(0, Math.floor(this.shown)); }
    if (s.at) for (const [tt, fn] of s.at) if (this.t >= tt && !this.fired.has(tt)) { this.fired.add(tt); fn(); }
    if (Input.hit('jump') || Input.hit('act')) this.next();
  },
  draw(ctx) {
    const s = this.list[this.i];
    if (s) { ctx.save(); s.draw(ctx, this.t, this.G.W, this.G.H); ctx.restore(); }
  },

  // ---------- abertura ----------
  intro(st) {
    const A = ANIMAIS[st.animal], H = HABITATS[A.hab], hab = A.hab, kid = spriteSet(st.visual, 2), cub = spriteSet(A.sp, 0);
    const um = A.art === 'a' ? 'uma' : 'um', fim = A.art === 'a' ? 'a' : 'o';
    const sea = hab === 'oceano';
    const yard = (ctx, t, W, H) => {
      scene(ctx, 'pantanal', 'noite', t, W, H);
      D.put(ctx, D.house(), Math.round(W * 0.28), GY + 1);
      D.put(ctx, D.fence(48), Math.round(W * 0.28) + 52, GY + 1);
      return { kx: Math.round(W * 0.58) };
    };
    const cubY = sea ? 120 : GY + 1;
    return [
      { text: `Era uma vez ${st.nome}, que adorava olhar as estrelas no quintal de casa.`, music: 'cena',
        draw: (ctx, t, W, Hh) => { const { kx } = yard(ctx, t, W, Hh); drawSprite(ctx, kid, 'idle', t, kx, GY + 1, false); } },
      { text: 'Numa noite, uma estrela cadente enorme riscou o céu…', at: [[0.2, () => Audio.sfx('star')]],
        draw: (ctx, t, W, Hh) => { const { kx } = yard(ctx, t, W, Hh); const p = clamp(t / 2.2, 0, 1); shootingStar(ctx, lerp(W * 0.95, W * 0.42, p), lerp(14, 40, p), 18); drawSprite(ctx, kid, 'wave', t, kx, GY + 1, false); } },
      { text: '…e se partiu em 10 pedacinhos brilhantes!', at: [[0.05, () => Audio.sfx('bigcoin')]],
        draw: (ctx, t, W, Hh) => {
          const { kx } = yard(ctx, t, W, Hh);
          const cx = W * 0.42, cy = 40;
          for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + 0.3, sp = 40 + (k % 3) * 14, tt = Math.min(t, 2.6); spark(ctx, cx + Math.cos(a) * sp * tt, cy + Math.sin(a) * sp * tt * 0.6 + 14 * tt * tt, 1 + (k % 2)); }
          flash(ctx, W, Hh, 0.6 - t * 1.2);
          drawSprite(ctx, kid, 'idle', t, kx, GY + 1, false);
        } },
      { text: `Um pedacinho caiu bem pertinho de ${st.nome}. Uma luz forte… e PUF!`, at: [[1.4, () => Audio.sfx('life')]],
        draw: (ctx, t, W, Hh) => {
          const { kx } = yard(ctx, t, W, Hh);
          const p = clamp(t / 1.4, 0, 1);
          drawSprite(ctx, kid, p < 1 ? 'idle' : 'stun', t, kx, GY + 1, false);
          if (p < 1) spark(ctx, lerp(W * 0.42, kx, p), lerp(30, GY - 20, p * p), 2);
          flash(ctx, W, Hh, (t - 1.4) * 1.2);
        } },
      { text: `Quando a luz sumiu, ${st.nome} tinha virado ${um} ${A.curto} pequenininh${fim}, ${H.na}!`, music: SONGS[hab],
        draw: (ctx, t, W, Hh) => {
          scene(ctx, hab, 'aurora', t, W, Hh);
          const pose = t > 1.6 ? (sea ? 'happy' : 'happy') : 'idle';
          drawSprite(ctx, cub, pose, t, W / 2, cubY, false);
          for (let k = 0; k < 6; k++) { const a = t * 1.5 + (k * TAU) / 6; if (t < 3) spark(ctx, W / 2 + Math.cos(a) * 16, cubY - 10 + Math.sin(a) * 8, 1); }
          flash(ctx, W, Hh, 1 - t * 0.9);
        } },
      { text: 'Mas ali perto, os Soldados da Guerra preparavam o Projeto Gaiola.', music: 'perigo',
        draw: (ctx, t, W, Hh) => {
          scene(ctx, hab, 'dia', t, W, Hh, t * 6);
          if (sea) {
            const boat = spriteSet('barco'), dv = spriteSet('mergulhador');
            drawSprite(ctx, boat, 'idle', t, W * 0.6 - t * 6, 34, true);
            drawSprite(ctx, dv, 'idle', t, W * 0.45, 110 + Math.sin(t) * 4, true); drawSprite(ctx, dv, 'idle', t + 1, W * 0.75, 130 + Math.sin(t + 2) * 4, true);
          } else {
            const [a, b] = solSp(hab), sA = spriteSet(a), sB = spriteSet(b), truck = spriteSet('caminhao');
            D.put(ctx, D.sign('PROJETO GAIOLA'), Math.round(W * 0.2), GY + 1);
            drawSprite(ctx, truck, 'idle', 0, W * 0.62, GY + 1, true);
            drawSprite(ctx, sA, 'walk', t, W + 20 - t * 22, GY + 1, true);
            drawSprite(ctx, sB, 'walk', t + 0.4, W + 50 - t * 22, GY + 1, true);
          }
        } },
      { text: 'Eles caçam animais para um tal de "experimento ecológico". E agora você também é um alvo!', at: [[0.6, () => Audio.sfx('alert')]],
        draw: (ctx, t, W, Hh) => {
          scene(ctx, hab, 'dia', t, W, Hh, 40);
          if (sea) {
            const dv = spriteSet('mergulhador');
            drawSprite(ctx, cub, 'idle', t, W * 0.3, 140, false);
            drawSprite(ctx, dv, 'aim', t, W * 0.68, 128, true);
            if (t > 0.6) drawText(ctx, '!', W * 0.68, 104, '#ff5050');
          } else {
            const [a] = solSp(hab), sA = spriteSet(a), heli = spriteSet('heli');
            drawSprite(ctx, cub, 'crouch', t, W * 0.3, GY + 1, false);
            D.put(ctx, D.bush(hab, 1, 26), Math.round(W * 0.34), GY + 2);
            drawSprite(ctx, sA, 'aim', t, W * 0.7, GY + 1, true);
            if (t > 0.6) drawText(ctx, '!', W * 0.7, GY - 34, '#ff5050');
            drawSprite(ctx, heli, 'idle', t * 2, W + 60 - t * 40, 48, true);
          }
        } },
      { text: 'Sobreviva, faça amigos, ache as 10 estrelas e fuja para a liberdade. Só assim você volta a ser gente!', music: SONGS[hab],
        draw: (ctx, t, W, Hh) => {
          scene(ctx, hab, 'dia', t, W, Hh, t * 70);
          drawSprite(ctx, cub, sea ? 'swim' : 'run', t, W * 0.45 + Math.sin(t) * 6, sea ? 120 : GY + 1, false);
        } },
    ];
  },

  // ---------- final ----------
  ending(st, coins, stars) {
    const A = ANIMAIS[st.animal], hab = A.hab, kid = spriteSet(st.visual, 2), ad = spriteSet(A.sp, 2), sea = hab === 'oceano';
    const H = HABITATS[hab];
    const fy = sea ? 130 : GY + 1;
    const friends = H.amigos.map((id) => spriteSet(id, 2));
    return [
      { text: 'O portal das estrelas se abriu…', music: 'final', at: [[0.1, () => Audio.sfx('star')]],
        draw: (ctx, t, W, Hh) => {
          scene(ctx, hab, 'madrugada', t, W, Hh);
          D.drawPortal(ctx, W * 0.7, sea ? 150 : GY + 1, t);
          const x = lerp(-20, W * 0.7, clamp(t / 2.4, 0, 1));
          if (t < 2.6) drawSprite(ctx, ad, sea ? 'swim' : 'run', t, x, fy, false, clamp(2.8 - t, 0, 1));
          flash(ctx, W, Hh, (t - 2.4) * 0.8);
        } },
      { text: `As ${stars} estrelas que você juntou brilharam todas juntas!`,
        draw: (ctx, t, W, Hh) => {
          D.drawSky(ctx, W, Hh, hab === 'oceano' ? 'savana' : hab, 'noite', t, 0);
          drawSprite(ctx, ad, 'happy', t, W / 2, Hh / 2 + 22, false);
          const sf = itemFrames('star');
          for (let k = 0; k < stars; k++) { const a = t * 0.9 + (k / Math.max(1, stars)) * TAU; const im = sf[Math.floor(t * 6 + k) % sf.length]; ctx.drawImage(im, Math.round(W / 2 + Math.cos(a) * 54 - 9), Math.round(Hh / 2 + Math.sin(a) * 30 - 9)); }
        } },
      { text: 'Lá atrás, os Soldados da Guerra ficaram sem entender nada. O Projeto Gaiola fracassou!',
        draw: (ctx, t, W, Hh) => {
          scene(ctx, hab, 'aurora', t, W, Hh);
          if (sea) { const boat = spriteSet('barco'); drawSprite(ctx, boat, 'idle', t, W * 0.6 + t * 30, 34, false); const dv = spriteSet('mergulhador'); drawSprite(ctx, dv, 'stun', t, W * 0.4, 120, true); drawText(ctx, '?', W * 0.4, 96, '#ffd23a'); }
          else {
            const [a, b] = solSp(hab);
            drawSprite(ctx, spriteSet('caminhao'), 'idle', t, W * 0.75 + t * 34, GY + 1, false);
            drawSprite(ctx, spriteSet(a), 'stun', t, W * 0.32, GY + 1, true); drawSprite(ctx, spriteSet(b), 'stun', t + 0.5, W * 0.48, GY + 1, false);
            drawText(ctx, '?', W * 0.32, GY - 34, '#ffd23a'); drawText(ctx, '?', W * 0.48, GY - 34, '#ffd23a');
          }
        } },
      { text: 'Seus amigos estão livres e seguros. E nenhum deles vai esquecer você.', music: 'santuario',
        draw: (ctx, t, W, Hh) => {
          scene(ctx, hab, 'dia', t, W, Hh);
          friends.forEach((s, k) => { const x = W * (0.18 + k * 0.19), y = sea ? 110 + (k % 2) * 24 : GY + 1; drawSprite(ctx, s, Math.floor(t * 2 + k) % 3 === 0 ? 'happy' : 'idle', t + k, x, y, k % 2 === 1); });
          for (let k = 0; k < 8; k++) { const x = (k * 53 + t * 20) % W, y = 60 + ((k * 31) % 40) - (t * 10) % 30; ctx.fillStyle = '#ff7a9a'; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); }
        } },
      { text: `Então, num clarão de luz, ${st.nome} voltou a ser gente!`, at: [[0.1, () => Audio.sfx('life')]],
        draw: (ctx, t, W, Hh) => {
          scene(ctx, sea ? 'pantanal' : hab, 'dia', t, W, Hh);
          if (t < 1) drawSprite(ctx, ad, 'idle', t, W / 2, sea ? GY + 1 : GY + 1, false, 1 - t);
          else drawSprite(ctx, kid, t > 2 ? 'wave' : 'idle', t, W / 2, GY + 1, false);
          for (let k = 0; k < 8; k++) { const a = t * 2 + (k * TAU) / 8; if (t < 2.5) spark(ctx, W / 2 + Math.cos(a) * (10 + t * 10), GY - 14 + Math.sin(a) * (8 + t * 6), 1); }
          flash(ctx, W, Hh, 1 - Math.abs(t - 0.9) * 2);
        } },
      { text: `Mas ${st.nome} nunca esqueceu os amigos. Com as ${coins} moedas da aventura, vai construir um santuário: um lar seguro para os animais!`,
        draw: (ctx, t, W, Hh) => {
          scene(ctx, 'pantanal', 'dia', t, W, Hh);
          D.put(ctx, D.house(), Math.round(W * 0.25), GY + 1);
          drawSprite(ctx, kid, 'build', t, W * 0.55, GY + 1, false);
          D.put(ctx, D.stake(), Math.round(W * 0.7), GY + 1);
          const cf = itemFrames('coin');
          for (let k = 0; k < 14; k++) { const x = W * 0.35 + ((k * 37) % (W * 0.45)), y = ((t * 50 + k * 23) % 150) - 10; ctx.drawImage(cf[Math.floor(t * 8 + k) % cf.length], Math.round(x), Math.round(y)); }
        } },
    ];
  },

  // ---------- encerramento (santuário completo) ----------
  finale(st, drawSanct, len) {
    const kid = spriteSet(st.visual, 2);
    return [
      { text: `O santuário de ${st.nome} ficou pronto!`, music: 'final', at: [[0.2, () => Audio.sfx('chapter')]],
        draw: (ctx, t, W, Hh) => { drawSanct(ctx, clamp(t * 30, 0, Math.max(0, len - W)), t, 'dia'); } },
      { text: 'Cada animal tem água, comida, sombra, um cantinho para brincar e proteção. Nenhum soldado entra aqui.',
        draw: (ctx, t, W, Hh) => { drawSanct(ctx, clamp(240 + t * 30, 0, Math.max(0, len - W)), t, 'tarde'); } },
      { text: `E sempre que uma estrela cadente risca o céu, ${st.nome} sorri e faz um pedido: que todo bicho possa viver livre.`, at: [[0.4, () => Audio.sfx('star')]],
        draw: (ctx, t, W, Hh) => {
          drawSanct(ctx, Math.max(0, len - W) / 2, t, 'noite');
          const p = clamp(t / 2.4, 0, 1);
          shootingStar(ctx, lerp(W * 0.95, W * 0.2, p), lerp(10, 44, p), 18);
          drawSprite(ctx, kid, 'wave', t, W / 2, GY + 1, false);
        } },
      { text: 'FIM. Obrigado por jogar Fuga Selvagem! Você pode continuar cuidando do santuário.',
        draw: (ctx, t, W, Hh) => {
          ctx.fillStyle = '#0c0806'; ctx.fillRect(0, 0, W, Hh);
          ctx.save(); ctx.translate(W / 2, 56); ctx.scale(5, 5); drawText(ctx, 'FIM', 0, 0, '#ffc93c', 'center', '#5a2a06'); ctx.restore();
          ctx.save(); ctx.translate(W / 2, 96); ctx.scale(2, 2); drawText(ctx, 'FUGA SELVAGEM', 0, 0, '#fff3da'); ctx.restore();
          const sf = itemFrames('star');
          for (let k = 0; k < 10; k++) { const a = t * 0.6 + (k / 10) * TAU; ctx.drawImage(sf[Math.floor(t * 6 + k) % sf.length], Math.round(W / 2 + Math.cos(a) * 110 - 9), Math.round(84 + Math.sin(a) * 50 - 9)); }
        } },
    ];
  },
};
const SONGS = { savana: 'savana', amazonia: 'amazonia', artico: 'artico', pantanal: 'pantanal', bambu: 'bambu', oceano: 'oceano' };
void AMIGOS; void RESGATADOS; void item;
export { scene as sceneBG, ground as groundBG };
