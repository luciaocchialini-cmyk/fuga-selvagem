// Telas (menus sobrepostos), avisos e balões de fala.
import { $, Input } from './util.js';

export const UI = {
  stack: [],
  onEmpty: null,
  isOpen() { return this.stack.length > 0; },
  sync() { $('app').classList.toggle('ui', this.stack.length > 0); },
  top() { return this.stack[this.stack.length - 1]; },
  show(id, keep = false) {
    const cur = this.top();
    if (cur && !keep) $(cur).classList.remove('on');
    if (this.stack.includes(id)) this.stack.splice(this.stack.indexOf(id), 1);
    this.stack.push(id);
    const el = $(id); el.classList.add('on');
    el.scrollTop = 0;
    const f = el.dataset.nofocus ? null : el.querySelector('[autofocus]') || el.querySelector('.btn:not(:disabled), button:not(:disabled), input');
    if (f && !matchMedia('(pointer:coarse)').matches) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (_) {} }, 30);
    this.sync();
  },
  back() {
    Input.clear();
    const cur = this.stack.pop();
    if (cur) $(cur).classList.remove('on');
    const prev = this.top();
    if (prev) $(prev).classList.add('on');
    this.sync();
    if (!prev && this.onEmpty) this.onEmpty();
  },
  closeAll() {
    Input.clear();
    for (const id of this.stack) $(id).classList.remove('on');
    this.stack = [];
    this.sync();
    if (this.onEmpty) this.onEmpty();
  },
  replaceAll(id) { for (const s of this.stack) $(s).classList.remove('on'); this.stack = []; this.show(id); },
  toast(text, kind = '', ms = 3200) {
    const box = $('toasts');
    while (box.children.length > 2) box.firstChild.remove();
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = text;
    box.append(el);
    setTimeout(() => el.remove(), ms + Math.min(2500, text.length * 25));
  },
};
