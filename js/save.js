// Salvamento: documento do usuário no banco do Claude, com cópia no navegador.
// Regras: nada é gravado antes da primeira leitura responder; uma gravação por vez; só grava quando muda.
const LS_KEY = 'fuga-selvagem-save1', OPT_KEY = 'fuga-selvagem-opts';

function withTimeout(p, ms) {
  return new Promise((res, rej) => {
    const id = setTimeout(() => rej(new Error('timeout')), ms);
    p.then((v) => { clearTimeout(id); res(v); }, (e) => { clearTimeout(id); rej(e); });
  });
}
const valid = (s) => !!s && typeof s === 'object' && !s.wiped && typeof s.nome === 'string' && typeof s.animal === 'string';

export const Save = {
  ref: null, answered: false, writing: false, queued: null, last: '', cloud: false, timer: 0,
  lsGet(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (_) { return null; } },
  lsSet(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (_) {} },
  lsDel(k) { try { localStorage.removeItem(k); } catch (_) {} },
  loadOpts() { return { music: 1, sfx: 1, voice: 1, diff: 1, touch: 2, ...(this.lsGet(OPT_KEY) || {}) }; },
  saveOpts(o) { this.lsSet(OPT_KEY, o); },
  // devolve o progresso mais recente (nuvem ou navegador) ou null
  async load() {
    const local = this.lsGet(LS_KEY);
    let cloud = null;
    const use = window.claude && typeof window.claude.use === 'function' ? (n) => window.claude.use(n) : null;
    if (use) {
      try {
        const got = await withTimeout((async () => {
          const user = await use('user');
          const uid = user ? await user.id() : null;
          const db = await use('db');
          if (!db || !uid) return null;
          const ref = db.doc(`data/users/${uid}/save1`);
          const snap = await ref.get();
          return { ref, data: snap.exists ? JSON.parse(JSON.stringify(snap.data())) : null };
        })(), 10000);
        if (got) { this.ref = got.ref; cloud = got.data; this.cloud = true; }
      } catch (_) { /* sem nuvem: segue com o navegador */ }
    }
    this.answered = true;
    const list = [local, cloud].filter(valid).sort((a, b) => (b.t || 0) - (a.t || 0));
    const best = list[0] || null;
    if (best) this.last = JSON.stringify({ ...best, t: 0 });
    return best;
  },
  write(st) {
    if (!this.answered || !valid(st)) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.writeNow(st), 600);
  },
  writeNow(st) {
    if (!this.answered || !valid(st)) return;
    const cmp = JSON.stringify({ ...st, t: 0 });
    if (cmp === this.last) return;
    this.last = cmp;
    st.t = Date.now();
    const json = JSON.stringify(st);
    this.lsSet(LS_KEY, json);
    if (!this.ref) return;
    this.queued = json;
    this.flush();
  },
  async flush() {
    if (this.writing || !this.queued || !this.ref) return;
    const json = this.queued; this.queued = null; this.writing = true;
    try { await this.ref.set(JSON.parse(json)); } catch (_) { /* tenta de novo na próxima mudança */ this.last = ''; }
    this.writing = false;
    if (this.queued) this.flush();
  },
  async wipe() {
    clearTimeout(this.timer);
    this.lsDel(LS_KEY);
    this.last = '';
    if (this.ref && this.answered) { try { await this.ref.set({ wiped: true, t: Date.now() }); } catch (_) {} }
  },
};
