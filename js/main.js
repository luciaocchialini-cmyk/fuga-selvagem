// Ponto de partida: telas de menu, opções, layout (computador e celular), laço principal e salvamento.
import { $, clamp, Input, R } from './util.js';
import { UI } from './ui.js';
import { Audio, Voice } from './audio.js';
import { G, VH } from './game.js';
import { Chat } from './chat.js';
import { Cut, sceneBG } from './cutscene.js';
import { Sanct, SLEN } from './sanctuary.js';
import { Save } from './save.js';
import { ANIMAIS, VISUAIS, ATTR_NOMES, HABITATS, ESTRELAS, AMIGOS } from './data.js';
import { spriteSet, drawSprite } from './creatures.js';
import { iconURL } from './pixel.js';
import { webDictation } from './webspeech.js';
import * as D from './decor.js';

const cv = $('cv'), ctx = cv.getContext('2d');
const opts = Save.loadOpts();
let loaded = null;                 // progresso encontrado (para "Continuar")
const draft = { nome: '', visual: 'kid0', animal: 'onca' };
const ORDER = ['onca', 'arara', 'ursopolar', 'capivara', 'panda', 'tartaruga'];
const CLOSABLE = new Set(['s-howto', 's-options', 's-stars', 's-msgs', 's-chat', 's-pause', 's-build', 's-creator', 's-select']);

function newSave(nome, visual, animal) {
  return { v: 1, t: 0, nome, visual, animal, cap: 1, capDone: 0, lives: 3, coins: 0, stars: [], friends: {}, hints: {}, phase: 'animal', diff: opts.diff,
    stats: { capturas: 0, comidas: 0, brincadeiras: 0, resgates: 0, tempo: 0 }, sanct: null, run: null, seed: (R() * 1e9) >>> 0 };
}

// ---------- opções ----------
function applyOpts() {
  Audio.setOn('music', !!opts.music); Audio.setOn('sfx', !!opts.sfx); Voice.on = !!opts.voice;
  G.diff = opts.diff; if (G.st) G.st.diff = opts.diff;
  document.querySelectorAll('.seg[data-o]').forEach((seg) => seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', String(opts[seg.dataset.o]) === b.dataset.v)));
  layoutKey = '';
}

// ---------- telas ----------
function updateCont() {
  const b = $('bCont'), info = $('contInfo');
  if (loaded) {
    b.disabled = false;
    const A = ANIMAIS[loaded.animal];
    info.textContent = `${loaded.nome} · ${A ? A.nome : ''} · ${loaded.phase === 'sanct' ? 'Santuário' : loaded.phase === 'ending' ? 'Final' : 'Capítulo ' + loaded.cap}`;
  } else {
    b.disabled = true;
    info.textContent = Save.answered ? 'Nenhuma aventura salva ainda.' : 'Procurando seu progresso…';
  }
}
function goTitle() {
  if (G.st) { G.save(); loaded = G.st; }
  G.hideHUD(); Sanct.stop(); Audio.stopLoops(); Voice.stop();
  G.mode = 'title'; titleT = 0;
  UI.replaceAll('s-title');
  Audio.music('titulo');
  updateCont();
}
function startFrom(st) {
  G.st = st; loaded = st;
  if (st.diff !== undefined) { opts.diff = st.diff; applyOpts(); }
  G.mode = 'loading';
  UI.closeAll();
  if (st.phase === 'sanct') Sanct.start();
  else if (st.phase === 'ending') playEnding();
  else G.startChapter(clamp(st.cap || 1, 1, 5), st.run);
}
function playEnding() {
  const st = G.st;
  Cut.play(Cut.ending(st, st.coins, st.stars.length), () => Sanct.start());
}
function playFinale() {
  const st = G.st;
  Cut.play(Cut.finale(st, (c, camX, t, hora) => Sanct.drawScene(c, camX, t, hora, false), SLEN), () => Sanct.start());
}
G.playFinale = playFinale;
function starsScreen() {
  const box = $('starsGrid'); box.replaceChildren();
  for (const E of ESTRELAS) {
    const got = G.has(E.id);
    const d = document.createElement('div'); d.className = 'sg' + (got ? '' : ' off');
    const im = document.createElement('img'); im.className = 'pi'; im.alt = ''; im.src = iconURL(got ? 'star' : 'star0', 4);
    const t = document.createElement('div'); const b = document.createElement('b'); b.textContent = got ? E.nome : 'Estrela ainda não encontrada';
    const s = document.createElement('span'); s.textContent = got ? E.desc : '???';
    t.append(b, s); d.append(im, t); box.append(d);
  }
  UI.show('s-stars');
}

// criador do personagem
const avCanvases = [];
function buildCreator() {
  const box = $('avs'); box.replaceChildren(); avCanvases.length = 0;
  for (const v of VISUAIS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'av' + (v.id === draft.visual ? ' sel' : '');
    b.setAttribute('aria-pressed', v.id === draft.visual ? 'true' : 'false');
    const c = document.createElement('canvas'); c.width = 48; c.height = 48; c.className = 'pi';
    const s = document.createElement('span'); s.textContent = v.nome;
    b.append(c, s); box.append(b);
    avCanvases.push({ c, set: spriteSet(v.id, 2), id: v.id });
    b.addEventListener('click', () => { draft.visual = v.id; Audio.sfx('ui'); box.querySelectorAll('.av').forEach((x, i) => { x.classList.toggle('sel', VISUAIS[i].id === v.id); x.setAttribute('aria-pressed', VISUAIS[i].id === v.id ? 'true' : 'false'); }); });
  }
  let w = $('newWarn');
  if (!w) { w = document.createElement('p'); w.id = 'newWarn'; w.className = 'mut'; $('fCreator').querySelector('p').after(w); }
  w.textContent = loaded ? `Atenção: começar de novo substitui a aventura salva de ${loaded.nome}.` : '';
  w.style.display = loaded ? '' : 'none';
}
function drawAvatars(t) {
  for (const a of avCanvases) {
    const c = a.c.getContext('2d'); c.imageSmoothingEnabled = false;
    c.fillStyle = '#1a130d'; c.fillRect(0, 0, 48, 48);
    c.fillStyle = '#3a2a1c'; c.fillRect(0, 40, 48, 8);
    drawSprite(c, a.set, a.id === draft.visual ? 'wave' : 'idle', t, 24, 41, false);
  }
}
// escolha do animal
const cardCanvases = [];
function buildSelect() {
  const box = $('cards'); box.replaceChildren(); cardCanvases.length = 0;
  for (const id of ORDER) {
    const A = ANIMAIS[id];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'card' + (id === draft.animal ? ' sel' : '');
    b.setAttribute('aria-pressed', id === draft.animal ? 'true' : 'false');
    const c = document.createElement('canvas'); c.width = 160; c.height = 90; c.className = 'pi';
    const nb = document.createElement('b'); nb.textContent = A.nome;
    const sp = document.createElement('span'); sp.textContent = HABITATS[A.hab].nome;
    b.append(c, nb, sp); box.append(b);
    cardCanvases.push({ c, id, set: spriteSet(A.sp, 1) });
    b.addEventListener('click', () => { draft.animal = id; Audio.sfx('ui'); box.querySelectorAll('.card').forEach((x, i) => { x.classList.toggle('sel', ORDER[i] === id); x.setAttribute('aria-pressed', ORDER[i] === id ? 'true' : 'false'); }); buildDetail(); });
  }
  buildDetail();
}
function buildDetail() {
  const A = ANIMAIS[draft.animal], H = HABITATS[A.hab];
  const box = $('detail'); box.replaceChildren();
  const l = document.createElement('div');
  const h = document.createElement('h3'); h.textContent = A.nome;
  const p1 = document.createElement('p'); p1.textContent = A.desc;
  const p2 = document.createElement('p'); const sb = document.createElement('b'); sb.textContent = 'Especial: '; p2.append(sb, A.especial);
  const p3 = document.createElement('p'); p3.className = 'mut'; p3.textContent = `Você vai viver ${H.na}, com amigos como ${H.amigos.slice(0, 3).map((id) => G_AM(id)).join(', ')}.`;
  l.append(h, p1, p2, p3);
  const r = document.createElement('div'); r.className = 'attrs';
  for (const k in ATTR_NOMES) {
    const row = document.createElement('div'); row.className = 'attr';
    const s = document.createElement('span'); s.textContent = ATTR_NOMES[k];
    const pips = document.createElement('div'); pips.className = 'pips'; pips.setAttribute('aria-label', `${A.attr[k]} de 5`);
    for (let i = 0; i < 5; i++) { const x = document.createElement('i'); if (i < A.attr[k]) x.className = 'on'; pips.append(x); }
    row.append(s, pips); r.append(row);
  }
  box.append(l, r);
}
const G_AM = (id) => `${AMIGOS[id].nome} (${AMIGOS[id].esp.toLowerCase()})`;
function drawCards(t) {
  for (const k of cardCanvases) {
    const c = k.c.getContext('2d'); c.imageSmoothingEnabled = false;
    const A = ANIMAIS[k.id], hab = A.hab, sea = hab === 'oceano';
    c.save(); c.translate(0, -84);
    D.drawSky(c, 160, 192, hab, 'dia', t, t * 12);
    D.drawLayers(c, D.makeLayers(hab, 'dia'), t * 12, 0, 160);
    const P = D.PAL[hab];
    c.fillStyle = '#' + P.top.toString(16).padStart(6, '0'); c.fillRect(0, 160, 160, 1);
    c.fillStyle = '#' + P.grass.toString(16).padStart(6, '0'); c.fillRect(0, 161, 160, 4);
    c.fillStyle = '#' + P.dirt.toString(16).padStart(6, '0'); c.fillRect(0, 165, 160, 20);
    c.restore();
    const sel = k.id === draft.animal;
    drawSprite(c, k.set, sea ? 'swim' : sel ? 'walk' : 'idle', t, 80, sea ? 56 + Math.sin(t * 2) * 3 : 77, false);
  }
}

// ---------- fundo animado do título ----------
let titleT = 0, titleHab = ORDER[Math.floor(R() * ORDER.length)];
const titleSets = {};
function drawTitle(c, t) {
  const W = G.W, H = G.H;
  const k = Math.floor(t / 14), id = ORDER[(ORDER.indexOf(titleHab) + k) % ORDER.length], A = ANIMAIS[id], hab = A.hab, sea = hab === 'oceano';
  sceneBG(c, hab, t % 28 < 14 ? 'tarde' : 'dia', t, W, H, t * 40);
  titleSets[id] ||= spriteSet(A.sp, 2);
  const ch = sea ? 'mergulhador' : hab === 'artico' ? 'soldN' : 'sold';
  titleSets[ch] ||= spriteSet(ch, 2);
  const x = W * 0.62 + Math.sin(t * 0.7) * 14, y = sea ? 128 : 161;
  drawSprite(c, titleSets[id], sea ? 'swim' : 'run', t, x, y + (sea ? Math.sin(t * 2) * 4 : 0), false);
  drawSprite(c, titleSets[ch], sea ? 'idle' : 'run', t, W * 0.18 + Math.sin(t * 0.9) * 10, sea ? 120 : 161, false);
  const f = (t % 14) / 14;
  if (f < 0.06 || f > 0.94) { c.globalAlpha = 1 - Math.abs(f < 0.5 ? f : 1 - f) / 0.06; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  c.globalAlpha = 0.35; c.fillStyle = '#0b0806'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
}

// ---------- layout ----------
let layoutKey = '';
function touchWanted() { return opts.touch === 1 || (opts.touch === 2 && (Input.usingTouch || matchMedia('(pointer: coarse)').matches)); }
function layout() {
  const vw = innerWidth, vh = innerHeight;
  const showTouch = touchWanted() && (G.mode === 'play' || G.mode === 'sanct');
  const key = `${vw}x${vh}|${showTouch}|${G.mode}`;
  if (key === layoutKey) return;
  layoutKey = key;
  const stage = $('stage'), touch = $('touch');
  const portrait = vh > vw * 1.05;
  let W, sw, sh, sx, sy;
  if (portrait) {
    W = 256; sw = vw; sh = Math.round((vw * VH) / W); sx = 0;
    sy = showTouch ? 0 : Math.max(0, Math.round((vh - sh) / 2));
  } else {
    W = clamp(Math.round((VH * vw) / vh), 240, 427);
    const sc = Math.min(vw / W, vh / VH);
    sw = Math.round(W * sc); sh = Math.round(VH * sc); sx = Math.round((vw - sw) / 2); sy = Math.round((vh - sh) / 2);
  }
  Object.assign(stage.style, { left: sx + 'px', top: sy + 'px', width: sw + 'px', height: sh + 'px' });
  if (cv.width !== W) { cv.width = W; cv.height = VH; }
  G.W = W; G.H = VH;
  touch.classList.toggle('on', showTouch);
  touch.classList.toggle('sanct', G.mode === 'sanct');
  touch.classList.toggle('port', portrait);
  if (!showTouch) return;
  let area, u;
  if (portrait) { area = { x: 0, y: sy + sh, w: vw, h: vh - sy - sh }; u = clamp(Math.min(area.w / 5.2, area.h / 3.9), 46, 88); }
  else { area = { x: 0, y: 0, w: vw, h: vh }; u = clamp(vh * 0.15, 44, 76); }
  Object.assign(touch.style, { left: area.x + 'px', top: area.y + 'px', width: area.w + 'px', height: area.h + 'px' });
  const pad = Math.max(12, Math.round(u * 0.22)), g = Math.round(u * 0.14), big = Math.round(u * 1.18);
  const set = (a, x, y, w) => { const b = touch.querySelector(`.tb[data-a="${a}"]`); Object.assign(b.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', width: Math.round(w) + 'px', height: Math.round(w) + 'px', fontSize: clamp(Math.round(w / 5.4), 10, 16) + 'px' }); };
  const by = area.h - pad - u;
  set('left', pad, by, u); set('right', pad + u + g, by, u); set('down', pad + (u + g) / 2, by - g - u, u);
  const rx = area.w - pad - big, jy = area.h - pad - big;
  if (G.mode === 'sanct') { set('act', rx, jy, big); return; }
  set('jump', rx, jy, big);
  set('run', rx - g - u, area.h - pad - u, u);
  set('hunt', rx + big - u, jy - g - u, u);
  set('play', rx - g - u, area.h - pad - u - g - u, u);
  set('act', rx + big - u, jy - 2 * (g + u), u);
  set('roar', rx - g - u, area.h - pad - u - 2 * (g + u), u);
}

// ---------- laço principal ----------
const STEP = 1 / 60;
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  layout();
  Input.pollPad();
  const blocked = (G.mode === 'play' || G.mode === 'sanct') && UI.isOpen();
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    acc -= STEP; steps++;
    if (!blocked) tick(STEP);
    Input.endFrame();
  }
  if (steps >= 5) acc = 0;
  ctx.imageSmoothingEnabled = false;
  try {
    if (G.mode === 'play') G.draw(ctx);
    else if (G.mode === 'cut') Cut.draw(ctx);
    else if (G.mode === 'sanct') Sanct.draw(ctx);
    else drawTitle(ctx, titleT);
  } catch (e) { reportErr(e); }
  const top = UI.top();
  if (top === 's-creator') drawAvatars(now / 1000);
  else if (top === 's-select') drawCards(now / 1000);
}
function tick(dt) {
  try {
    if (G.mode === 'play') G.update(dt);
    else if (G.mode === 'sanct') Sanct.update(dt);
    else if (G.mode === 'cut') Cut.update(dt);
    else titleT += dt;
  } catch (e) { reportErr(e); }
}
let errShown = 0;
function reportErr(e) { if (errShown++ < 3) console.error(e); }

// ---------- eventos ----------
function bind() {
  UI.onEmpty = () => { if (G.mode === 'title') UI.show('s-title'); };
  Input.capture = () => !UI.isOpen() || G.mode === 'cut';
  Input.init();
  Input.bindTouch($('touch'));
  const unlock = () => { Audio.init(); if (!Voice.ptVoice) Voice.pickVoice(); };
  addEventListener('pointerdown', unlock);
  addEventListener('keydown', (e) => {
    unlock();
    if (e.code !== 'Escape') return;
    const top = UI.top();
    if (!top || !CLOSABLE.has(top)) return;
    e.preventDefault();
    if (top === 's-chat') Chat.close();
    else if (top === 's-pause') UI.closeAll();
    else if (top === 's-build') { UI.back(); Sanct.afterBuild(); }
    else UI.back();
    Input.clear();
  });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !Input.usingTouch) { Input.usingTouch = true; layoutKey = ''; } });
  addEventListener('resize', () => { layoutKey = ''; });
  document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => UI.back()));
  // título
  $('bNew').addEventListener('click', () => { Audio.sfx('ui'); buildCreator(); $('nome').value = draft.nome; UI.show('s-creator'); });
  $('bCont').addEventListener('click', () => { if (loaded) { Audio.sfx('ui'); startFrom(loaded); } });
  $('bHow').addEventListener('click', () => UI.show('s-howto'));
  $('bOpt').addEventListener('click', () => UI.show('s-options'));
  // criador e escolha
  $('fCreator').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = $('nome').value.replace(/\s+/g, ' ').trim().slice(0, 12);
    if (!n) { $('nome').focus(); return; }
    draft.nome = n; Audio.sfx('ui'); buildSelect(); UI.show('s-select');
  });
  $('bCreBack').addEventListener('click', () => UI.back());
  $('bSelBack').addEventListener('click', () => UI.back());
  $('bStart').addEventListener('click', () => {
    Audio.init(); Audio.sfx('chapter');
    const st = newSave(draft.nome, draft.visual, draft.animal);
    G.st = st; loaded = st;
    G.save();
    Cut.play(Cut.intro(st), () => G.startChapter(1));
  });
  // opções
  document.querySelectorAll('.seg[data-o] button').forEach((b) => b.addEventListener('click', () => {
    const o = b.parentElement.dataset.o; opts[o] = +b.dataset.v; Save.saveOpts(opts); applyOpts(); Audio.sfx('ui');
    if (G.st) G.save();
  }));
  let wipeArm = false;
  $('bWipe').addEventListener('click', async () => {
    if (!wipeArm) { wipeArm = true; $('bWipe').textContent = 'Tem certeza? Clique de novo'; $('wipeMsg').textContent = 'Isso apaga a aventura e o santuário salvos.'; return; }
    wipeArm = false; $('bWipe').textContent = 'Apagar progresso';
    await Save.wipe();
    loaded = null;
    if (G.mode !== 'title') { G.st = null; goTitle(); } else G.st = null;
    $('wipeMsg').textContent = 'Progresso apagado.';
    updateCont();
  });
  // pausa
  $('bResume').addEventListener('click', () => UI.closeAll());
  $('bStars').addEventListener('click', starsScreen);
  $('bPMsgs').addEventListener('click', () => Chat.inbox());
  $('bPOpt').addEventListener('click', () => UI.show('s-options'));
  $('bPHow').addEventListener('click', () => UI.show('s-howto'));
  $('bQuit').addEventListener('click', goTitle);
  $('btnMsgs').addEventListener('click', () => { if (!UI.isOpen()) Chat.inbox(); });
  $('btnPause').addEventListener('click', () => { if (G.mode === 'sanct') Sanct.pause(); else G.pause(); });
  // fim de capítulo e derrota
  $('bNext').addEventListener('click', () => {
    UI.closeAll();
    if (G.n < 5) G.startChapter(G.n + 1); else playEnding();
  });
  $('bRetry').addEventListener('click', () => { UI.closeAll(); G.startChapter(G.n); });
  $('bGoTitle').addEventListener('click', goTitle);
}
function icons() {
  $('i-coin').src = iconURL('coin', 4); $('i-star').src = iconURL('star', 4); $('i-msg').src = iconURL('msg', 4); $('i-pause').src = iconURL('pause', 4);
  for (const k of ['fome', 'sede', 'energia', 'alegria']) $('b-' + k).querySelector('img').src = iconURL(k, 4);
  const tb = (a, ic) => { const b = document.querySelector(`#touch .tb[data-a="${a}"]`); const im = document.createElement('img'); im.className = 'pi'; im.alt = ''; im.src = iconURL(ic, 4); b.replaceChildren(im); };
  tb('left', 'left'); tb('right', 'right'); tb('down', 'down');
}

// ---------- capacidades do Claude (IA, voz, ditado) ----------
function caps() {
  const use = window.claude && typeof window.claude.use === 'function' ? (n) => window.claude.use(n) : null;
  if (!use) { Chat.setDictation(webDictation()); return; }
  use('sample').then((s) => Chat.setSample(s)).catch(() => {});
  use('tts').then((t) => { if (t) Voice.setTTS(t); }).catch(() => {});
  use('dictation').then((d) => Chat.setDictation(d)).catch(() => {});
}

// ---------- app instalável (fora do Claude) ----------
function setupApp() {
  if (window.claude || /claude|anthropic/.test(location.hostname)) return;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    try { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}); } catch (_) {}
  }
  const bi = $('bInstall');
  let ask = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; bi.hidden = false; });
  addEventListener('appinstalled', () => { ask = null; bi.hidden = true; UI.toast('App instalado! Procure o ícone do Fuga Selvagem.', 'good'); });
  bi.addEventListener('click', async () => {
    if (!ask) return;
    const e = ask; ask = null; bi.hidden = true;
    try { await e.prompt(); await e.userChoice; } catch (_) {}
  });
  const solo = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !solo) $('iosHint').hidden = false;
}

// ---------- início ----------
function boot(data) {
  $('app').append($('touch'));
  icons(); bind(); applyOpts();
  Chat.init(G); Cut.init(G); Sanct.init(G);
  G.chat = Chat;
  G.saveFn = () => { if (G.st) Save.write(G.st); };
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') { try { hot.snapshot(() => ({ st: G.st || loaded })); } catch (_) {} }
  if (data && data.st && data.st.nome) loaded = data.st;
  Save.load().then((s) => { if (!loaded && s) loaded = s; updateCont(); }).catch(() => updateCont());
  caps();
  setupApp();
  const ld = $('loading'); if (ld) ld.remove();
  UI.replaceAll('s-title');
  Audio.music('titulo');
  updateCont();
  layout();
  requestAnimationFrame(frame);
}
if (location.hash === '#dev') window.__fuga = { G, Sanct, Cut, Chat, UI, Input };
const hot = window.claude && window.claude.hot;
if (hot && typeof hot.ready === 'function') hot.ready(boot);
else boot((hot && hot.data) || {});
