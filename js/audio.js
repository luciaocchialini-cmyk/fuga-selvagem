// Som: música chiptune gerada por regras (uma para cada habitat e momento),
// efeitos sonoros, chamados sintetizados dos animais e as vozes dos amigos.
import { rng, clamp } from './util.js';

const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);
const MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
const SONGS = {
  titulo: { bpm: 108, root: 62, mode: 'major', prog: [0, 4, 5, 3], lead: 'square', drums: 'march', bass: 'eighth', seed: 11, arp: 1 },
  savana: { bpm: 102, root: 60, mode: 'mixo', prog: [0, 6, 3, 0], lead: 'marimba', drums: 'shaker', bass: 'two', seed: 21 },
  amazonia: { bpm: 94, root: 62, mode: 'dorian', prog: [0, 3, 0, 6], lead: 'flute', drums: 'conga', bass: 'two', seed: 31 },
  artico: { bpm: 78, root: 64, mode: 'major', prog: [0, 5, 3, 4], lead: 'bell', drums: 'soft', bass: 'whole', seed: 41, arp: 1, pad: 1 },
  pantanal: { bpm: 100, root: 57, mode: 'major', prog: [0, 3, 4, 0], lead: 'pluck', drums: 'country', bass: 'country', seed: 51 },
  bambu: { bpm: 86, root: 62, mode: 'major', penta: 1, prog: [0, 5, 3, 4], lead: 'pluck', drums: 'wood', bass: 'two', seed: 61 },
  oceano: { bpm: 74, root: 60, mode: 'major', prog: [0, 2, 3, 4], lead: 'bell', drums: 'none', bass: 'whole', seed: 71, arp: 1, pad: 1 },
  noite: { bpm: 82, root: 57, mode: 'minor', prog: [0, 5, 3, 4], lead: 'flute', drums: 'heart', bass: 'whole', seed: 81, sparse: 1, pad: 1 },
  perigo: { bpm: 148, root: 57, mode: 'harm', prog: [0, 0, 5, 4], lead: 'square', drums: 'fast', bass: 'eighth', seed: 91 },
  santuario: { bpm: 98, root: 65, mode: 'major', prog: [0, 3, 4, 0, 5, 3, 4, 4], lead: 'marimba', drums: 'shaker', bass: 'two', seed: 101, arp: 1 },
  cena: { bpm: 70, root: 60, mode: 'major', prog: [0, 5, 3, 4], lead: 'flute', drums: 'none', bass: 'whole', seed: 111, pad: 1, sparse: 1 },
  final: { bpm: 116, root: 62, mode: 'major', prog: [0, 4, 5, 3, 0, 3, 4, 4], lead: 'square', drums: 'march', bass: 'eighth', seed: 121, arp: 1 },
};
const RHY = [[4, 4, 4, 4], [2, 2, 4, 2, 2, 4], [6, 2, 4, 4], [3, 3, 2, 4, 4], [8, 4, 4], [2, 2, 2, 2, 4, 4], [4, 2, 2, 8], [4, -2, 2, 4, 4], [6, 2, 8]];
const RHY_SLOW = [[8, 8], [12, 4], [8, 4, 4], [16], [4, 4, 8]];

function compose(S) {
  const r = rng(S.seed * 7919 + 1);
  const scale = MODES[S.mode];
  const deg2midi = (d) => { const o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return S.root + o * 12 + scale[i]; };
  const PENTA = [0, 1, 2, 4, 5];
  const okDeg = (d) => !S.penta || PENTA.includes(((d % 7) + 7) % 7);
  const phrase = (bars, startDeg) => {
    const ev = []; let deg = startDeg;
    for (let b = 0; b < bars; b++) {
      const chord = S.prog[b % S.prog.length];
      const pool = S.sparse ? RHY_SLOW : RHY;
      const rh = pool[Math.floor(r() * pool.length)];
      let st = 0;
      rh.forEach((d, k) => {
        const dur = Math.abs(d);
        if (d > 0) {
          if (st % 8 === 0) {
            const tones = [chord, chord + 2, chord + 4, chord + 7, chord - 3];
            let best = tones[0], bd = 99;
            for (const t of tones) { const dd = Math.abs(t - deg) + r() * 1.5; if (dd < bd && okDeg(t)) { bd = dd; best = t; } }
            deg = best;
          } else {
            let step = r() < 0.7 ? (r() < 0.5 ? 1 : -1) : (r() < 0.5 ? 2 : -2);
            if (deg > 8) step = -Math.abs(step); if (deg < 0) step = Math.abs(step);
            deg += step; if (!okDeg(deg)) deg += step > 0 ? 1 : -1;
          }
          if (b === bars - 1 && k === rh.length - 1) deg = chord + (r() < 0.5 ? 0 : 2);
          ev.push({ s: b * 16 + st, d: dur, m: deg2midi(deg) });
        }
        st += dur;
      });
    }
    return ev;
  };
  const A = phrase(4, 4), B = phrase(4, 2), A2 = phrase(4, 4);
  const bars = 16, mel = [];
  [A, B, A, A2].forEach((p, i) => p.forEach((e) => mel.push({ ...e, s: e.s + i * 64 })));
  return { mel, bars, deg2midi };
}

const DRUMS = {
  march: { k: [0, 8], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] },
  shaker: { k: [0, 10], s: [], h: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], soft: 1 },
  conga: { lo: [0, 6, 10], hi: [3, 8, 12, 14], h: [2, 6, 10, 14] },
  country: { k: [0, 8], s: [4, 12], h: [2, 6, 10, 14] },
  wood: { k: [0, 8], wb: [0, 3, 6, 10, 12] },
  fast: { k: [0, 4, 8, 12], s: [4, 12], h: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  heart: { k: [0, 3] },
  soft: { k: [0], h: [8] },
  none: {},
};

export const Audio = {
  ctx: null, master: null, mus: null, sfxBus: null, noise: null,
  on: { music: true, sfx: true }, song: null, songName: '', songGain: null, step: 0, nextT: 0, timer: 0, loops: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (_) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.7;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = this.on.music ? 0.34 : 0; this.mus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.on.sfx ? 0.62 : 0; this.sfxBus.connect(this.master);
    // eco suave
    this.delay = c.createDelay(1); this.delay.delayTime.value = 0.23;
    const fb = c.createGain(); fb.gain.value = 0.28; const dl = c.createGain(); dl.gain.value = 0.22;
    this.delay.connect(fb); fb.connect(this.delay); this.delay.connect(dl); dl.connect(this.master);
    const len = c.sampleRate; const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.pulse = c.createPeriodicWave(...pulseWave(0.25));
    this.timer = setInterval(() => this.tick(), 25);
    if (this.pending) { const p = this.pending; this.pending = null; this.music(p); }
  },
  setOn(kind, v) {
    this.on[kind] = v;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (kind === 'music') this.mus.gain.setTargetAtTime(v ? 0.34 : 0, t, 0.1);
    if (kind === 'sfx') this.sfxBus.gain.setTargetAtTime(v ? 0.62 : 0, t, 0.05);
  },
  music(name) {
    if (!this.ctx) { this.pending = name; return; }
    if (name === this.songName) return;
    const c = this.ctx, t = c.currentTime;
    if (this.songGain) { const g = this.songGain; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.7); setTimeout(() => { try { g.disconnect(); } catch (_) {} }, 1500); }
    this.songName = name;
    if (!name || !SONGS[name]) { this.song = null; this.songGain = null; return; }
    const S = SONGS[name];
    if (!S.comp) S.comp = compose(S);
    this.song = S;
    this.songGain = c.createGain(); this.songGain.gain.setValueAtTime(0, t); this.songGain.gain.linearRampToValueAtTime(1, t + 0.6);
    this.songGain.connect(this.mus);
    this.step = 0; this.nextT = t + 0.08;
  },
  tick() {
    const c = this.ctx; if (!c || !this.song || c.state !== 'running') return;
    const S = this.song, spb = 60 / S.bpm / 4;
    while (this.nextT < c.currentTime + 0.14) {
      this.playStep(S, this.step, this.nextT, spb);
      this.step = (this.step + 1) % (S.comp.bars * 16);
      this.nextT += spb;
    }
  },
  playStep(S, step, t, spb) {
    const out = this.songGain, bar = Math.floor(step / 16), st = step % 16;
    const chord = S.prog[bar % S.prog.length];
    const dm = S.comp.deg2midi;
    for (const e of S.comp.mel) if (e.s === step) this.inst(S.lead, NOTE(e.m), t, e.d * spb, 0.17, out);
    // baixo
    const root = dm(chord) - 24, fifth = dm(chord + 4) - 24;
    const bp = S.bass;
    if (bp === 'whole' && st === 0) this.tone('triangle', NOTE(root), t, spb * 15, 0.3, out);
    if (bp === 'two' && (st === 0 || st === 8)) this.tone('triangle', NOTE(st ? fifth : root), t, spb * 7, 0.3, out);
    if (bp === 'eighth' && st % 2 === 0) this.tone('triangle', NOTE(st % 8 === 6 ? fifth : root), t, spb * 1.6, 0.26, out);
    if (bp === 'country' && st % 4 === 0) this.tone('triangle', NOTE(st % 8 ? fifth : root), t, spb * 3, 0.3, out);
    // arpejo
    if (S.arp && st % 2 === 0) { const k = (st / 2) % 4; const d = chord + [0, 2, 4, 2][k]; this.tone(this.pulse, NOTE(dm(d) + 12), t, spb * 1.2, 0.035, out); }
    if (S.pad && st === 0) for (const k of [0, 2, 4]) this.pad(NOTE(dm(chord + k) - 12), t, spb * 16, out);
    // bateria
    const D = DRUMS[S.drums] || {};
    if (D.k && D.k.includes(st)) this.kick(t, out, S.drums === 'heart' ? 0.35 : 0.6);
    if (D.s && D.s.includes(st)) this.snare(t, out);
    if (D.h && D.h.includes(st)) this.hat(t, out, D.soft ? (st % 4 === 2 ? 0.09 : 0.04) : (st % 4 === 0 ? 0.08 : 0.05));
    if (D.lo && D.lo.includes(st)) this.conga(t, out, 180);
    if (D.hi && D.hi.includes(st)) this.conga(t, out, 300);
    if (D.wb && D.wb.includes(st)) this.conga(t, out, 820, 0.05);
  },
  env(g, t, a, peak, dur, rel = 0.06) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(peak * 0.6, t + a, dur * 0.4);
    g.gain.setTargetAtTime(0.0001, t + dur, rel);
  },
  tone(type, f, t, dur, vol, out, bend = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type);
    o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * bend), t + dur);
    this.env(g, t, 0.006, vol, dur);
    o.connect(g); g.connect(out || this.sfxBus); o.start(t); o.stop(t + dur + 0.4);
    return o;
  },
  inst(kind, f, t, dur, vol, out) {
    const c = this.ctx;
    if (kind === 'square') { this.tone('square', f, t, dur * 0.9, vol * 0.5, out); return; }
    if (kind === 'pluck') { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(vol * 0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.5, dur + 0.15)); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.3); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + 0.6); return; }
    if (kind === 'marimba') { for (const [m, v] of [[1, 1], [4, 0.25]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + (m === 1 ? 0.45 : 0.12)); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5); } return; }
    if (kind === 'bell') { for (const [m, v, d] of [[1, 0.8, 1.4], [2.76, 0.2, 0.5], [5.4, 0.08, 0.25]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(out); g.connect(this.delay); o.start(t); o.stop(t + d + 0.05); } return; }
    if (kind === 'flute') {
      const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'triangle'; o.frequency.value = f; lfo.frequency.value = 5.2; lg.gain.value = f * 0.012;
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.9, t + 0.05); g.gain.setTargetAtTime(0.0001, t + dur * 0.92, 0.06);
      o.connect(g); g.connect(out); g.connect(this.delay); o.start(t); lfo.start(t); o.stop(t + dur + 0.4); lfo.stop(t + dur + 0.4);
    }
  },
  pad(f, t, dur, out) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + dur * 0.3); g.gain.setTargetAtTime(0.0001, t + dur * 0.85, 0.3);
    for (const det of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 1.5); }
    lp.connect(g); g.connect(out);
  },
  nz(t, dur, vol, out, type = 'highpass', freq = 6000, q = 1) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out || this.sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    return { s, f, g };
  },
  kick(t, out, v = 0.6) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2); },
  snare(t, out) { this.nz(t, 0.12, 0.22, out, 'bandpass', 2200, 0.8); this.tone('triangle', 190, t, 0.05, 0.12, out); },
  hat(t, out, v) { this.nz(t, 0.035, v, out, 'highpass', 7500); },
  conga(t, out, f, v = 0.16) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2); },

  // ---------- efeitos ----------
  sfx(name, k = 1) {
    const c = this.ctx; if (!c || !this.on.sfx || c.state !== 'running') return;
    const t = c.currentTime + 0.005, B = this.sfxBus;
    const seq = (notes, step, type = 'square', vol = 0.12, dur) => notes.forEach((m, i) => this.tone(type, NOTE(m), t + i * step, dur || step * 0.9, vol, B));
    switch (name) {
      case 'jump': this.tone('square', 300 * k, t, 0.12, 0.1, B, 2); break;
      case 'flap': this.nz(t, 0.09, 0.18, B, 'bandpass', 900, 1.2); break;
      case 'land': this.tone('sine', 140, t, 0.07, 0.18, B, 0.5); break;
      case 'coin': seq([83, 88], 0.06, 'square', 0.08); break;
      case 'bigcoin': seq([76, 80, 83, 88, 92], 0.05, 'square', 0.08); break;
      case 'eat': for (let i = 0; i < 3; i++) this.nz(t + i * 0.08, 0.05, 0.3, B, 'bandpass', 1500 + i * 300, 2); break;
      case 'drink': for (let i = 0; i < 2; i++) this.tone('sine', 400, t + i * 0.13, 0.09, 0.2, B, 2.2); break;
      case 'hurt': this.tone('square', 420, t, 0.25, 0.12, B, 0.3); break;
      case 'dizzy': for (let i = 0; i < 4; i++) this.tone('sine', 700 - i * 60, t + i * 0.09, 0.08, 0.08, B, 1.3); break;
      case 'star': seq([72, 76, 79, 83, 84, 88, 91, 96], 0.06, 'square', 0.07, 0.25); seq([96, 100], 0.12, 'sine', 0.06, 0.5); break;
      case 'pounce': this.nz(t, 0.16, 0.22, B, 'bandpass', 1200, 0.7); break;
      case 'play': seq([79, 83, 86], 0.08, 'triangle', 0.14); break;
      case 'alert': seq([81, 76, 81], 0.09, 'square', 0.1); break;
      case 'suspect': this.tone('square', 600, t, 0.08, 0.06, B, 1.3); break;
      case 'dart': this.nz(t, 0.08, 0.18, B, 'highpass', 4000); break;
      case 'net': this.nz(t, 0.25, 0.2, B, 'bandpass', 600, 0.8); break;
      case 'capture': seq([72, 67, 64, 60], 0.16, 'square', 0.1, 0.18); break;
      case 'life': seq([76, 79, 88, 84, 86, 91], 0.07, 'square', 0.08); break;
      case 'friend': seq([72, 76, 79, 84], 0.09, 'triangle', 0.16, 0.2); seq([84, 88], 0.15, 'square', 0.05); break;
      case 'goal': seq([84, 91], 0.1, 'square', 0.08, 0.2); break;
      case 'chapter': seq([67, 72, 76, 79, 76, 79, 84], 0.11, 'square', 0.09, 0.2); break;
      case 'ui': this.tone('square', 660, t, 0.04, 0.06, B); break;
      case 'build': for (let i = 0; i < 3; i++) { this.nz(t + i * 0.14, 0.06, 0.35, B, 'lowpass', 900); this.tone('sine', 180, t + i * 0.14, 0.05, 0.2, B, 0.6); } break;
      case 'buy': seq([79, 84, 88], 0.06, 'square', 0.08); break;
      case 'splash': this.nz(t, 0.35, 0.35, B, 'lowpass', 1400); break;
      case 'bubble': this.tone('sine', 500 * k, t, 0.08, 0.12, B, 2); break;
      case 'cage': this.nz(t, 0.08, 0.3, B, 'bandpass', 3000, 6); this.tone('square', 220, t + 0.08, 0.3, 0.05, B, 1.5); break;
      case 'msg': seq([88, 93], 0.07, 'sine', 0.12, 0.12); break;
      case 'error': this.tone('square', 160, t, 0.15, 0.08, B); break;
      case 'stamp': for (let i = 0; i < 6; i++) this.kick(t + i * 0.12, B, 0.5); break;
    }
  },
  // laço contínuo (helicóptero, chuva)
  loop(name, vol) {
    const c = this.ctx; if (!c) return;
    let L = this.loops[name];
    if (!L && vol > 0) {
      const buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
      if (name === 'heli') { for (let i = 0; i < d.length; i++) { const ph = (i / c.sampleRate) * 13 % 1; d[i] = (Math.random() * 2 - 1) * Math.exp(-ph * 9); } }
      else for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = name === 'heli' ? 'lowpass' : 'highpass'; f.frequency.value = name === 'heli' ? 700 : 1800;
      const g = c.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start();
      L = this.loops[name] = { s, g };
    }
    if (L) L.g.gain.setTargetAtTime(this.on.sfx ? vol : 0, c.currentTime, 0.2);
  },
  stopLoops() { for (const k in this.loops) this.loop(k, 0); },

  // ---------- chamados dos animais ----------
  call(type, p = 1, vol = 1) {
    const c = this.ctx; if (!c || !this.on.sfx || c.state !== 'running') return;
    const t = c.currentTime + 0.01, B = this.sfxBus;
    const osc = (tp, f0, pts, dur, v, filt) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = tp;
      o.frequency.setValueAtTime(f0 * p, t);
      for (const [dt, f] of pts) o.frequency.linearRampToValueAtTime(f * p, t + dt);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol, t + Math.min(0.08, dur * 0.2)); g.gain.setTargetAtTime(0.0001, t + dur * 0.8, dur * 0.12);
      let node = o;
      if (filt) { const f = c.createBiquadFilter(); f.type = filt[0]; f.frequency.value = filt[1]; f.Q.value = filt[2] || 1; o.connect(f); node = f; }
      node.connect(g); g.connect(B); o.start(t); o.stop(t + dur + 0.3);
      return o;
    };
    const at = (dt, fn) => { const save = t; fn(save + dt); };
    switch (type) {
      case 'roar': { osc('sawtooth', 120, [[0.15, 150], [0.7, 70]], 0.8, 0.3, ['lowpass', 700, 3]); const n = this.nz(t, 0.8, 0.25 * vol, B, 'bandpass', 500 * p, 1.5); n.g.gain.setValueAtTime(0.0001, t); n.g.gain.exponentialRampToValueAtTime(0.25 * vol, t + 0.15); n.g.gain.exponentialRampToValueAtTime(0.001, t + 0.8); break; }
      case 'whinny': { const o = osc('square', 900, [[0.6, 480]], 0.65, 0.08, ['lowpass', 2500]); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 14; lg.gain.value = 60 * p; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.8); break; }
      case 'moo': { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(115 * p, t); o.frequency.linearRampToValueAtTime(95 * p, t + 0.9); f.type = 'lowpass'; f.frequency.setValueAtTime(250, t); f.frequency.linearRampToValueAtTime(1100, t + 0.35); f.frequency.linearRampToValueAtTime(300, t + 0.9); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * vol, t + 0.1); g.gain.setTargetAtTime(0.0001, t + 0.8, 0.08); o.connect(f); f.connect(g); g.connect(B); o.start(t); o.stop(t + 1.2); break; }
      case 'trumpet': osc('sawtooth', 320, [[0.15, 520], [0.6, 440], [0.9, 380]], 1, 0.16, ['bandpass', 900, 1.2]); break;
      case 'squawk': for (let i = 0; i < 2; i++) { const s = t + i * 0.2; const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(1300 * p, s); o.frequency.linearRampToValueAtTime(850 * p, s + 0.15); g.gain.setValueAtTime(0.09 * vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.17); o.connect(g); g.connect(B); o.start(s); o.stop(s + 0.2); this.nz(s, 0.12, 0.08 * vol, B, 'bandpass', 2500, 2); } break;
      case 'monkey': for (let i = 0; i < 4; i++) { const s = t + i * 0.13; const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(320 * p, s); o.frequency.exponentialRampToValueAtTime((650 + i * 60) * p, s + 0.1); g.gain.setValueAtTime(0.2 * vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.12); o.connect(g); g.connect(B); o.start(s); o.stop(s + 0.15); } break;
      case 'sigh': osc('sine', 260, [[1.2, 190]], 1.3, 0.12); this.nz(t, 1.1, 0.05 * vol, B, 'lowpass', 900); break;
      case 'dolphin': { for (let i = 0; i < 6; i++) this.nz(t + i * 0.04, 0.01, 0.25 * vol, B, 'highpass', 3000); osc('sine', 1400, [[0.3, 2600], [0.5, 1800]], 0.55, 0.1); break; }
      case 'yip': for (let i = 0; i < 2; i++) { const s = t + i * 0.16; const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(800 * p, s); o.frequency.linearRampToValueAtTime(1150 * p, s + 0.07); g.gain.setValueAtTime(0.2 * vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.1); o.connect(g); g.connect(B); o.start(s); o.stop(s + 0.12); } break;
      case 'hoot': for (let i = 0; i < 2; i++) { const s = t + i * 0.35; const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(400 * p, s); o.frequency.linearRampToValueAtTime(360 * p, s + 0.25); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.25 * vol, s + 0.05); g.gain.exponentialRampToValueAtTime(0.001, s + 0.3); o.connect(g); g.connect(B); g.connect(this.delay); o.start(s); o.stop(s + 0.32); } break;
      case 'bark': for (let i = 0; i < 2; i++) { const s = t + i * 0.22; const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(330 * p, s); o.frequency.linearRampToValueAtTime(240 * p, s + 0.12); g.gain.setValueAtTime(0.1 * vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.14); o.connect(g); g.connect(B); o.start(s); o.stop(s + 0.16); this.nz(s, 0.1, 0.1 * vol, B, 'bandpass', 1200); } break;
      case 'grunt': for (let i = 0; i < 2; i++) { const s = t + i * 0.25; const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90 * p, s); o.frequency.linearRampToValueAtTime(70 * p, s + 0.2); f.type = 'lowpass'; f.frequency.value = 500; g.gain.setValueAtTime(0.3 * vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.22); o.connect(f); f.connect(g); g.connect(B); o.start(s); o.stop(s + 0.25); } break;
      case 'clack': for (let i = 0; i < 9; i++) this.conga(t + i * 0.035, B, 900 * p, 0.12 * vol); break;
      case 'squeak': for (let i = 0; i < 3; i++) { const s = t + i * 0.1; const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1500 * p, s); o.frequency.linearRampToValueAtTime(2200 * p, s + 0.06); g.gain.setValueAtTime(0.12 * vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.08); o.connect(g); g.connect(B); o.start(s); o.stop(s + 0.1); } break;
      case 'whistle': osc('sine', 900, [[0.12, 1500], [0.3, 1200]], 0.35, 0.14); break;
      case 'bleat': { const o = osc('sawtooth', 380, [[0.5, 340]], 0.55, 0.1, ['bandpass', 1200, 1]); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 9; lg.gain.value = 25 * p; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.7); break; }
      case 'croc': { osc('sawtooth', 58, [[0.7, 50]], 0.75, 0.3, ['lowpass', 260]); this.nz(t, 0.7, 0.08 * vol, B, 'lowpass', 300); break; }
      case 'sniff': for (let i = 0; i < 3; i++) this.nz(t + i * 0.12, 0.07, 0.15 * vol, B, 'highpass', 2500); break;
      case 'crane': osc('sawtooth', 620, [[0.12, 900], [0.45, 760]], 0.5, 0.08, ['bandpass', 1400, 2]); break;
      case 'bloop': for (let i = 0; i < 3; i++) { const s = t + i * 0.11; const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(300 * p, s); o.frequency.exponentialRampToValueAtTime(900 * p, s + 0.08); g.gain.setValueAtTime(0.18 * vol, s); g.gain.exponentialRampToValueAtTime(0.001, s + 0.1); o.connect(g); g.connect(B); o.start(s); o.stop(s + 0.12); } break;
      case 'whale': { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(210 * p, t); o.frequency.linearRampToValueAtTime(420 * p, t + 0.8); o.frequency.linearRampToValueAtTime(260 * p, t + 1.7); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * vol, t + 0.3); g.gain.setTargetAtTime(0.0001, t + 1.5, 0.2); o.connect(g); g.connect(B); g.connect(this.delay); o.start(t); o.stop(t + 2.4); break; }
      default: osc('square', 500, [[0.2, 700]], 0.25, 0.08);
    }
    void at;
  },
  // "fala" em sílabas (quando não há voz sintetizada)
  babble(text, base = 300, rate = 1) {
    const c = this.ctx; if (!c || c.state !== 'running') return 0;
    const syl = Math.min(28, Math.max(3, Math.round(text.length / 3.2)));
    const step = 0.085 / rate; let t = c.currentTime + 0.02;
    for (let i = 0; i < syl; i++) {
      const f = base * (1 + 0.25 * Math.sin(i * 1.7) + (Math.random() - 0.5) * 0.15);
      const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.1, t + step * 0.7);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + step * 0.85);
      o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + step);
      t += step * (i % 5 === 4 ? 1.8 : 1);
    }
    return t - c.currentTime;
  },
};
function pulseWave(duty) {
  const n = 32, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
  return [re, im];
}

// ---------- vozes dos amigos ----------
const VOZ_M = /daniel|felipe|ricardo|ant[oô]nio|f[aá]bio|humberto|j[uú]lio|nicolau|donato|val[eé]rio|duarte|cristiano|reed|eddy|rocko|grandpa|\bmale\b|masculin/i;
const VOZ_F = /maria|luciana|francisca|thalita|fernanda|vit[oó]ria|joana|leila|let[ií]cia|manuela|brenda|elza|giovanna|yara|raquel|camila|catarina|flo|sandy|shelley|grandma|female|feminin/i;
export const Voice = {
  tts: null, on: true, ptVoice: null, ptVoices: null, onState: null, cur: null,
  setTTS(t) {
    this.tts = t;
    if (t && t.onState) { try { t.onState((s) => { this.speaking = s && (s.state === 'speaking' || s === 'speaking'); }); } catch (_) {} }
  },
  pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = speechSynthesis.getVoices();
    const br = vs.filter((v) => /pt[-_]BR/i.test(v.lang));
    this.ptVoices = br.length ? br : vs.filter((v) => /^pt/i.test(v.lang));
    this.ptVoice = this.ptVoices[0] || null;
    return this.ptVoice;
  },
  // escolhe uma voz do aparelho combinando com o amigo (voz de homem ou de mulher, quando houver)
  voiceFor(voz) {
    if (!this.ptVoices || !this.ptVoices.length) this.pickVoice();
    const list = this.ptVoices || [];
    if (!list.length) return null;
    if (voz.g) {
      const re = voz.g === 'a' ? VOZ_F : VOZ_M;
      const m = list.filter((v) => re.test(v.name));
      if (m.length) return m[Math.abs(Math.round((voz.pitch || 1) * 7)) % m.length];
    }
    return this.ptVoice;
  },
  async say(text, voz = {}, call = null) {
    if (!this.on || !text) return;
    const clean = text.replace(/\*[^*]*\*/g, ' ').replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();
    if (!clean) return;
    if (this.tts) {
      try { await this.tts.speak(clean, { voice: voz.voice || 'rounded', rate: clamp(voz.rate || 1, 0.7, 1.5), language: 'pt-BR' }); return; }
      catch (e) { if (e && e.code === 'not_granted') this.tts = null; else if (e && (e.code === 'busy' || e.code === 'rate_limited')) return; }
    }
    if ('speechSynthesis' in window) {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = 'pt-BR'; const v = this.voiceFor(voz); if (v) u.voice = v;
        u.pitch = clamp(voz.pitch ?? 1, 0.1, 2); u.rate = clamp((voz.rate || 1) * 1.05, 0.6, 1.6);
        speechSynthesis.speak(u);
        return;
      } catch (_) {}
    }
    Audio.babble(clean, 160 + (voz.pitch ?? 1) * 180, voz.rate || 1);
    void call;
  },
  stop() {
    try { if (this.tts && this.tts.stop) this.tts.stop(); } catch (_) {}
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (_) {}
  },
};
if ('speechSynthesis' in window) { try { speechSynthesis.onvoiceschanged = () => Voice.pickVoice(); } catch (_) {} }
