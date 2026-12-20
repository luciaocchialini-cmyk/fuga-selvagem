// Mensagens com os amigos animais: conversa com o Claude (com plano simples quando não há IA),
// caixa de entrada, vozes diferentes e ditado por voz.
import { $, R, Input } from './util.js';
import { UI } from './ui.js';
import { Audio, Voice } from './audio.js';
import { AMIGOS, ANIMAIS, HABITATS, CAPITULOS } from './data.js';
import { portrait } from './creatures.js';
import { iconURL } from './pixel.js';

const CHIPS_PLAY = ['Onde tem água?', 'Tô com fome!', 'Cadê a estrela?', 'Onde me escondo?', 'Vamos brincar!', 'Me conta sobre você'];
const CHIPS_SANCT = ['Você gosta daqui?', 'Do que você precisa?', 'Lembra da nossa fuga?', 'Obrigado, amigo!'];
const AGE = ['filhote', 'jovem', 'adulto'];

function clean(s) {
  return String(s || '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\*\*|__|#+ |`/g, '')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\s{3,}/g, '  ')
    .trim();
}

export const Chat = {
  G: null, sample: null, dict: null, cur: null, busy: false, aiOff: false, coolUntil: 0, listening: false, base: '',
  init(G) {
    this.G = G;
    $('bChatClose').addEventListener('click', () => this.close());
    $('bMsgClose').addEventListener('click', () => UI.back());
    $('cform').addEventListener('submit', (e) => { e.preventDefault(); this.send($('msg').value); });
    $('bVoice').addEventListener('click', () => this.replay());
    $('mic').addEventListener('click', () => this.mic());
    $('i-spk').src = iconURL('spk', 3);
    const mi = $('msgIcon'); const ic = iconURL('msg', 4); const img = new Image(); img.onload = () => { const c = mi.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 16, 16); c.drawImage(img, 0, 2, 16, 12); }; img.src = ic;
    mi.width = 16; mi.height = 16;
  },
  setSample(s) { this.sample = s || null; },
  setDictation(d) {
    this.dict = d || null;
    $('mic').classList.toggle('on', !!d);
    if (!d) return;
    try {
      d.onPartial(({ text }) => { if (this.listening) $('msg').value = (this.base + ' ' + text).trim(); });
      d.onFinal(({ text }) => { this.base = (this.base + ' ' + text).trim(); $('msg').value = this.base; });
      d.onState(({ state, reason }) => {
        this.listening = state === 'listening';
        $('mic').classList.toggle('rec', this.listening);
        $('mic').textContent = this.listening ? 'Parar' : 'Falar';
        if (reason === 'not_granted') { this.dict = null; $('mic').classList.remove('on'); }
      });
    } catch (_) {}
  },
  mic() {
    const d = this.dict;
    if (!d) return;
    if (this.listening) { try { const p = d.stop(); if (p && p.catch) p.catch(() => {}); } catch (_) {} return; }
    this.base = $('msg').value.trim();
    try {
      const p = d.start();
      if (p && p.catch) p.catch((e) => { if (e && e.code === 'not_granted') { this.dict = null; $('mic').classList.remove('on'); } });
    } catch (_) {}
  },
  // ---------- caixa de entrada ----------
  inbox() {
    const G = this.G;
    if (!G.st) return;
    if (UI.top() === 's-msgs') return;
    Input.clear();
    this.renderInbox();
    UI.show('s-msgs');
  },
  renderInbox() {
    const G = this.G, st = G.st, H = HABITATS[ANIMAIS[st.animal].hab];
    const box = $('inbox'); box.replaceChildren();
    for (const id of H.amigos) {
      const A = AMIGOS[id], fr = st.friends[id];
      const b = document.createElement('button');
      b.className = 'ib' + (fr && fr.met ? '' : ' lock');
      const cv = portrait(id, 48);
      const c = document.createElement('canvas'); c.width = 48; c.height = 48; c.className = 'pi';
      const cx = c.getContext('2d'); cx.drawImage(cv, 0, 0);
      if (!(fr && fr.met)) { cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = '#1a120c'; cx.globalAlpha = 0.85; cx.fillRect(0, 0, 48, 48); }
      const mid = document.createElement('div');
      const nb = document.createElement('b'); nb.textContent = fr && fr.met ? `${A.nome} · ${A.esp}` : '???';
      const p = document.createElement('p');
      const last = fr && fr.hist && fr.hist[fr.hist.length - 1];
      p.textContent = fr && fr.met ? (last ? (last.r === 'u' ? 'Você: ' : '') + last.t : 'Diga oi!') : 'Você ainda não conheceu este amigo.';
      mid.append(nb, p);
      b.append(c, mid);
      if (fr && fr.unread) { const bd = document.createElement('span'); bd.className = 'badge'; bd.textContent = String(fr.unread); b.append(bd); }
      if (fr && fr.met) b.addEventListener('click', () => this.open(id));
      else b.disabled = true;
      box.append(b);
    }
  },
  refresh() {
    if (UI.top() === 's-msgs') this.renderInbox();
    if (UI.top() === 's-chat' && this.cur) this.renderLog();
  },
  // ---------- conversa ----------
  open(id, opt = {}) {
    const G = this.G, A = AMIGOS[id];
    const fr = (G.st.friends[id] ||= { met: true, hearts: 1, hist: [{ r: 'a', t: A.ola }], unread: 0 });
    this.cur = id; fr.unread = 0;
    Input.clear();
    const pc = $('cPortrait'), ctx = pc.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, 48, 48); ctx.drawImage(portrait(id, 48), 0, 0);
    $('cName').textContent = A.nome;
    $('cSub').textContent = `${A.esp} · ${HABITATS[ANIMAIS[G.st.animal].hab].nome}`;
    this.renderHearts();
    const chips = $('chips'); chips.replaceChildren();
    for (const t of G.mode === 'sanct' ? CHIPS_SANCT : CHIPS_PLAY) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t;
      b.addEventListener('click', () => this.send(t));
      chips.append(b);
    }
    $('msg').value = '';
    this.renderLog();
    UI.show('s-chat');
    if (opt.greet) this.speak(A.ola);
    G.save();
  },
  close() {
    if (this.listening && this.dict) { try { const p = this.dict.stop(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
    UI.back();
    if (UI.top() === 's-msgs') this.renderInbox();
  },
  renderHearts() {
    const fr = this.G.st.friends[this.cur], h = fr ? fr.hearts || 0 : 0;
    $('cHearts').textContent = '♥'.repeat(h) + '♡'.repeat(5 - h);
    $('cHearts').setAttribute('aria-label', `Amizade: ${h} de 5`);
  },
  renderLog() {
    const fr = this.G.st.friends[this.cur];
    const log = $('clog'); log.replaceChildren();
    for (const h of fr.hist) log.append(this.line(h.r === 'u' ? 'u' : h.r === 's' ? 'sys' : 'a', h.t));
    log.scrollTop = log.scrollHeight;
  },
  line(kind, text) { const d = document.createElement('div'); d.className = 'm ' + kind; d.textContent = text; return d; },
  speak(text) {
    const A = AMIGOS[this.cur];
    if (!A) return;
    Audio.call(A.call, 1, 0.35);
    Voice.say(text, { ...A.voz, g: A.g }, A.call);
  },
  replay() {
    const fr = this.G.st.friends[this.cur];
    if (!fr) return;
    const last = [...fr.hist].reverse().find((h) => h.r === 'a');
    if (last) this.speak(last.t);
  },
  async send(raw) {
    const G = this.G, id = this.cur;
    const text = String(raw || '').trim().slice(0, 240);
    if (!text || this.busy || !id) return;
    if (this.listening && this.dict) { try { const p = this.dict.stop(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
    const fr = G.st.friends[id], A = AMIGOS[id];
    fr.hist.push({ r: 'u', t: text });
    $('msg').value = ''; this.base = '';
    const log = $('clog');
    log.append(this.line('u', text));
    const el = this.line('a typing', `${A.nome} está escrevendo…`);
    log.append(el); log.scrollTop = log.scrollHeight;
    this.busy = true; $('bSend').disabled = true;
    let reply = null;
    if (this.sample && !this.aiOff && Date.now() > this.coolUntil) {
      try { reply = await this.ask(id, text, el); }
      catch (e) {
        const code = e && e.code;
        if (code === 'not_granted') { this.aiOff = true; fr.hist.push({ r: 's', t: 'A IA dos amigos está desligada. Eles vão responder do jeito simples.' }); }
        else if (code === 'rate_limited') this.coolUntil = Date.now() + 45000;
        else this.coolUntil = Date.now() + 8000;
        reply = e && e.text ? clean(e.text) : null;
      }
    }
    if (!reply) reply = this.offline(id, text);
    el.className = 'm a'; el.textContent = reply;
    fr.hist.push({ r: 'a', t: reply });
    if (fr.hist.length > 30) fr.hist.splice(0, fr.hist.length - 30);
    fr.talk = (fr.talk || 0) + 1;
    if (fr.talk % 4 === 0 && (fr.hearts || 0) < 5) { fr.hearts = (fr.hearts || 0) + 1; this.renderHearts(); }
    log.scrollTop = log.scrollHeight;
    this.busy = false; $('bSend').disabled = false;
    if (UI.top() === 's-chat' && this.cur === id) this.speak(reply);
    G.save();
  },
  async ask(id, text, el) {
    const G = this.G, fr = G.st.friends[id];
    const msgs = [];
    for (const h of fr.hist.slice(-13, -1)) {
      if (h.r === 's') continue;
      const role = h.r === 'u' ? 'user' : 'assistant';
      const last = msgs[msgs.length - 1];
      if (last && last.role === role) last.content += '\n' + h.t; else msgs.push({ role, content: h.t });
    }
    if (msgs.length && msgs[0].role === 'assistant') msgs.unshift({ role: 'user', content: '(O jogador chega perto de você.)' });
    const final = this.context(id) + '\n\nMensagem do jogador: ' + text;
    const lastM = msgs[msgs.length - 1];
    if (lastM && lastM.role === 'user') lastM.content += '\n\n' + final; else msgs.push({ role: 'user', content: final });
    const log = $('clog');
    const res = await this.sample(msgs, {
      cache: false, modelTier: 'quick', tools: this.tools(id),
      onText: ({ text: t }) => { const c = clean(t); if (c) { el.className = 'm a'; el.textContent = c; log.scrollTop = log.scrollHeight; } },
    });
    const out = clean(res && res.text);
    return out ? out.slice(0, 600) : null;
  },
  context(id) {
    const G = this.G, st = G.st, A = AMIGOS[id], An = ANIMAIS[st.animal], H = HABITATS[An.hab], fr = st.friends[id];
    const um = An.art === 'a' ? 'uma' : 'um';
    const linhas = [
      '[Instruções do jogo: não mostre isto ao jogador]',
      `Você é ${A.nome}, ${A.g === 'a' ? 'uma' : 'um'} ${A.esp.toLowerCase()} que mora ${H.na}, no jogo "Fuga Selvagem". Seu jeito: ${A.pers}`,
      `Você conversa com ${st.nome}, que agora é ${um} ${An.curto}. Na verdade é uma criança que virou bicho por causa de uma estrela cadente mágica, que se partiu em 10 pedaços. Para voltar a ser gente, precisa juntar estrelas e fugir dos Soldados da Guerra do Projeto Gaiola, que caçam animais para um "experimento ecológico". Vocês são amigos e aliados.`,
      `Amizade entre vocês: ${fr ? fr.hearts || 0 : 0} de 5 corações.`,
    ];
    if (G.mode === 'play' && G.P) {
      const P = G.P, o = G.curObj(), soldado = G.soldiers.some((s) => Math.abs(s.x - P.x) < 220);
      linhas.push(`Agora: capítulo ${G.n} de 5, "${CAPITULOS[G.n - 1].titulo}". ${st.nome} é ${AGE[P.age]}. Objetivo atual: ${o ? o.text : 'chegar ao fim do caminho'}.`);
      linhas.push(`Como ${st.nome} está: fome ${Math.round(P.s.fome)}% cheio, ${P.sea ? 'ar' : 'sede'} ${Math.round(P.s.sede)}%, energia ${Math.round(P.s.energia)}%, alegria ${Math.round(P.s.alegria)}%. Vidas: ${G.run.lives} de 3. Estrelas: ${G.starCount()} de 10. Soldados por perto: ${soldado ? 'sim, cuidado!' : 'não'}.`);
      linhas.push('Se perguntarem onde fica água, comida, a estrela, um esconderijo, a saída, um ponto de descanso ou um amigo, use a ferramenta apontar_caminho e diga a direção que ela devolver. Se o jogador estiver com fome, cansado ou triste e pedir ajuda, você pode usar dar_presente (só uma vez por capítulo).');
      linhas.push('Controles, se perguntarem: setas para andar, espaço para pular, shift para correr, seta para baixo para agachar e se esconder, J para caçar e comer, K para brincar, E para conversar, beber e abrir jaulas, R para rugir.');
    } else if (G.mode === 'sanct') {
      const S = G.sanctInfo ? G.sanctInfo() : null;
      linhas.push(`Agora: a aventura acabou bem. ${st.nome} voltou a ser gente e está construindo um santuário para os animais com as moedas da aventura.${S ? ` O santuário está ${S.pct}% pronto. Você ${S.mora(id) ? 'já mora lá' : 'ainda não mudou para lá'}. Você precisa de: ${S.precisa(id)}.` : ''}`);
    }
    linhas.push('Regras: responda em português do Brasil, com no máximo 3 frases curtas e simples, com carinho e bom humor, do jeito do seu personagem. Fale como o animal que você é e fique no personagem. Mas se o jogador perguntar a sério se está falando com uma IA, um robô ou uma pessoa, responda com sinceridade e carinho que você é um personagem do jogo e que quem te dá voz é uma inteligência artificial, e depois continue a brincadeira. Não use markdown, listas nem emojis. Assuntos sempre seguros e gentis para crianças. Se o jogador falar de algo triste ou perigoso na vida real, responda com carinho e sugira conversar com um adulto de confiança.');
    return linhas.join('\n');
  },
  tools(id) {
    const G = this.G;
    if (G.mode !== 'play') return undefined;
    return [
      {
        name: 'apontar_caminho',
        description: 'Mostra uma seta amarela no jogo apontando para um lugar e devolve a direção e a distância. Use quando o jogador perguntar onde fica alguma coisa.',
        inputSchema: { type: 'object', properties: { destino: { type: 'string', enum: ['agua', 'comida', 'estrela', 'esconderijo', 'saida', 'checkpoint', 'amigo'], description: 'Para onde apontar' } }, required: ['destino'] },
        execute: (inp) => G.pointTo(inp && inp.destino),
      },
      {
        name: 'dar_presente',
        description: 'Dá um presente ao jogador, no máximo uma vez por capítulo: comida (mata a fome e um pouco da sede), energia ou moedas.',
        inputSchema: { type: 'object', properties: { tipo: { type: 'string', enum: ['comida', 'energia', 'moedas'] } }, required: ['tipo'] },
        execute: (inp) => G.gift(id, (inp && inp.tipo) || 'comida'),
      },
    ];
  },
  // respostas simples quando a IA não está disponível
  offline(id, text) {
    const G = this.G, A = AMIGOS[id], nome = G.st.nome, play = G.mode === 'play';
    const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const pick = (a) => a[Math.floor(R() * a.length)];
    const has = (re) => re.test(t);
    const fr = pick(A.frases);
    const ponto = (dest, pre) => { if (!play) return null; const r = G.pointTo(dest); return r.ok ? `${pre} ${cap(r.texto)}. Olha a seta!` : null; };
    let r = null;
    if (has(/triste|chorar|chorando|sozinh|saudade|machuc/)) r = pick([`Ei, ${nome}, fica assim não. Eu tô aqui com você!`, 'Vem cá, encosta em mim um pouquinho. Vai ficar tudo bem.']) + ' E se for uma tristeza de verdade, conta pra um adulto que você confia, tá?';
    else if (has(/agua|sede|beber|respirar|\bar\b/)) r = ponto('agua', pick(['Água fresquinha?', 'Sede, é? Eu sei onde tem!']));
    else if (has(/fome|comida|comer|cacar|fruta|peixe|bambu|capim|alga|presa/)) r = ponto('comida', pick(['Barriga roncando, é?', 'Comida? Vem que eu te mostro!']));
    else if (has(/estrela/)) r = ponto('estrela', pick(['A estrela? Eu vi o brilho!', 'Estrela mágica? Ela tá brilhando logo ali.']));
    else if (has(/escond|soldado|perigo|socorro|cacador|\brede\b|dardo|helicoptero|medo/)) { r = ponto('esconderijo', pick(['Calma, eu te ajudo.', 'Shhh! Corre pro esconderijo.'])); if (r) r += ' Agache lá e fique quietinho.'; }
    else if (has(/filhote/)) r = ponto('amigo', 'O filhote? Eu ouvi um chorinho por ali.');
    else if (has(/saida|toca|casa|portal|caminho|onde|perdid|ir pra|ir para/)) r = ponto('saida', 'O caminho é por ali.');
    else if (has(/cansad|energia|dormir|sono|descans/)) r = pick(['Cansou? Agache e fique paradinho que a energia volta.', 'Dorme um pouco num lugar seguro, longe dos soldados. Eu fico de olho!']);
    else if (has(/o que (eu )?(faco|fazer)|missao|objetivo|ajuda|me ajud|dica/)) { const o = play && G.curObj(); r = o ? `Agora você precisa: ${o.text}. ${pick(['Você consegue!', 'Eu confio em você!'])}` : pick(['Explore, faça amigos e cuide da sua fome e da sua sede!', 'Siga em frente e fique longe dos soldados!']); }
    else if (has(/brinc|jogar|divert|pega-pega|esconde-esconde/)) r = play ? pick(['Oba! Chega bem pertinho de mim e aperte K para brincar!', 'Brincar? Agora! Encosta em mim e aperte K!']) : 'Aqui no santuário dá pra brincar o dia todo!';
    else if (has(/moeda|dinheiro|rico/)) r = play ? 'Junte muitas moedas! No fim elas viram um santuário para a gente morar.' : 'Com as moedas você constrói coisas novas aqui no santuário!';
    else if (has(/presente|me da |me de /)) {
      if (play) { const s = G.P.s, tipo = s.fome < 45 ? 'comida' : s.energia < 45 ? 'energia' : 'moedas'; r = G.gift(id, tipo).ok ? pick(['Toma, é pra você!', 'Um presentinho de amigo!']) : 'Já te dei um presente neste capítulo. No próximo tem mais!'; }
      else r = 'O melhor presente é esse santuário que você fez pra gente!';
    }
    else if (has(/rugi|rugido|grit|assobi/)) r = 'Aperte R para soltar sua voz! Com a Estrela do Rugido, os soldados fogem de medo.';
    else if (has(/quantas vidas|\bvidas\b|coracao|morri|morrer/)) r = 'Você tem 3 vidas. Se for pego, volta para a última pedra da estrela acesa. Cuidado!';
    else if (has(/piada|engracad|\brir\b|risada/)) r = pick(PIADAS);
    else if (has(/voce e (uma |um )?(ia|robo|maquina)|inteligencia artificial/)) r = `Sou ${A.nome}, um personagem do jogo! Minhas falas foram feitas pra te ajudar na aventura. ${fr}`;
    else if (has(/quem e voce|sobre voce|seu nome|te conhe|como voce e/)) r = A.ola;
    else if (has(/te amo|gosto de voce|melhor amig|\bamig[oa]s?\b/)) r = pick([`Eu também gosto muito de você, ${nome}!`, 'Amigos pra sempre! Pode contar comigo.']);
    else if (has(/obrigad|valeu/)) r = pick(['De nada! Amigo é pra essas coisas.', 'Imagina! Conta comigo sempre.']);
    else if (has(/tchau|ate logo|ate mais/)) r = pick(['Tchau! Cuidado com os soldados!', 'Até logo! Volta pra conversar, tá?']);
    else if (has(/como (voce )?(esta|ta|vai)|tudo bem|beleza/)) r = pick(['Tô ótimo, ainda mais com você aqui!', 'Tudo bem! E você, como tá a barriga?']);
    else if (has(/\b(oi|ola|e ai|eai|bom dia|boa tarde|boa noite)\b/)) r = `Oi, ${nome}! ${fr}`;
    else if (has(/gosta daqui|santuario/)) r = 'Aqui é o melhor lugar do mundo! Tem paz, comida e nenhum soldado.';
    else if (has(/precisa/) && G.sanctInfo) r = `Eu preciso de ${G.sanctInfo().precisa(id)}.`;
    return r || pick([`${fr} Conta mais, ${nome}!`, `Hmm… ${fr}`, `${fr} E você, o que acha?`]);
  },
};
const PIADAS = [
  'O que o pato disse para a pata? Vem quá!',
  'Qual é o animal mais antigo? A zebra, porque é em preto e branco!',
  'Por que o jacaré tirou o filho da escola? Porque ele réptil de ano!',
  'O que a vaca foi fazer no espaço? Procurar a Via Láctea!',
  'Qual é o peixe que caiu do décimo andar? Aaaaaatum!',
];
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
