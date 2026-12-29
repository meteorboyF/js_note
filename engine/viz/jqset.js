// A jQuery chain, call by call: which elements are in the current set, and which older sets end() can bring back.
import { h } from '../ui.js';
import { player } from './player.js';
import { chain } from './jqsetmodel.js';
export function jqset(def) {
  const pics = chain(def, document.implementation.createHTMLDocument('')), codes = def.steps.filter((s) => s.code).map((s) => s.code);
  const lines = codes.map((c, i) => h('li', { 'data-n': i + 1 }, (i ? '  ' : '') + c)), src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Chain' }, lines);
  const page = h('ul', { class: 'jqset-t' }), sets = h('div', { class: 'jqset-s' }), size = Math.max(...pics.map((p) => p.old.length)) + 1;
  const node = (n, p, was) => { const on = p.set.includes(n.id), before = was && find(was.tree, n.id); return h('li', {}, h('span', { class: 'jqset-n' + (on ? ' in' : '') }, `<${n.tag} id="${n.id}"`, n.cls && h('span', { class: before && before.cls !== n.cls ? 'chg' : '' }, ` class="${n.cls}"`), '>', n.text && ' ' + n.text), on && h('span', { class: 'jqset-m' }, 'in set'), n.kids.length > 0 && h('ul', {}, n.kids.map((k) => node(k, p, was)))); };
  const row = (label, ids, cur) => h('p', { class: cur ? 'cur' : '' }, h('span', { class: 'dim' }, label), ' ', ids ? `[${ids.join(', ')}]` : '');
  const view = { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'The page'), page, h('p', { class: 'lab' }, 'Sets, newest on top'), sets)), show(s, i) {
    lines.forEach((l, j) => { l.classList.toggle('on', j === i); j === i ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
    const p = pics[i]; page.replaceChildren(node(p.tree, p, i ? pics[i - 1] : null));
    const all = i ? [row('current', p.set, true), ...p.old.map((o) => row('older', o)).reverse()] : [row('no set yet', null)]; while (all.length < size) all.push(h('p', {}, '\u00a0')); sets.replaceChildren(...all);
  } };
  return player({ title: def.title, note: def.note, steps: def.steps.map((s) => ({ say: s.say })), view }).el;
}
const find = (n, id) => (n.id === id ? n : n.kids.map((k) => find(k, id)).find(Boolean));
export const css = `.jqset-t,.jqset-t ul{list-style:none;margin:0;padding-left:1.1rem;font:.8125rem/1.9 var(--mono)}.jqset-t{padding-left:0;overflow-x:auto}.jqset-t ul{border-left:1px solid var(--line)}.jqset-t li{margin:0;white-space:nowrap}.jqset-n{padding:.1em .4em;border-radius:3px;background:var(--panel)}.jqset-n.in{background:var(--now);color:var(--now-ink)}.jqset-n .chg{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px}.jqset-m{margin-left:.4rem;font-size:.75rem;color:var(--dim)}.jqset-s p{margin:0;font:.8125rem/1.7 var(--mono)}.jqset-s .cur{font-weight:600}`;
