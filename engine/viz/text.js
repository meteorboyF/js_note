import { h } from '../ui.js';
import { player } from './player.js';
import { dissect } from './textmodel.js';
const LV = [
  ['g', (c) => `A reader sees ${c.graphemes} character${c.graphemes === 1 ? '' : 's'}. The technical word for one of them is a grapheme.`],
  ['p', (c) => `Unicode gives every symbol a number, called a code point. Here there are ${c.points}. for...of and [...text] go through these.`],
  ['u', (c) => `JavaScript stores the text as 16-bit units. There are ${c.units}, and that is what text.length counts and what text[i] reads.`],
  ['b', (c) => `In a file or on the network, the usual encoding is UTF-8. There the text needs ${c.bytes} bytes.`],
];
export function text(def) {
  const make = (s) => { const d = dissect(s); return LV.map(([k, f], i) => ({ d, lv: i, say: f(d.counts) })); }, box = h('div', { class: 'uni', tabIndex: 0, role: 'region', 'aria-label': 'Parts of the text' });
  const name = (g) => (/^\s$/.test(g) ? '␠' : /^\p{M}$/u.test(g) ? '◌' + g : g === '\u200d' ? 'joiner' : g === '\ufe0f' ? 'style' : g);
  const view = { el: box, show(s) { box.replaceChildren(...s.d.rows.slice(0, 24).map((r) => h('div', { class: 'gr' }, h('div', { class: 'gl' }, name(r.g)), s.lv > 0 && h('div', { class: 'pts' }, r.points.map((p) => h('div', { class: 'pt' }, h('span', { class: 'ch' }, name(p.c)), h('code', {}, p.u), s.lv === 2 && h('span', { class: 'un' }, p.units.map((u) => h('i', {}, u))), s.lv === 3 && h('span', { class: 'un by' }, p.bytes.map((u) => h('i', {}, u))))))))); } };
  const input = h('input', { type: 'text', value: def.presets[0], 'aria-label': 'Text', oninput: () => { if (input.value) { const i = p.i; p.set(make(input.value)); p.go(i); } } });
  const p = player({ title: def.title, note: def.note, steps: make(def.presets[0]), view, controls: h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, 'Examples'), h('select', { onchange: (e) => { input.value = e.target.value; input.dispatchEvent(new Event('input')); } }, def.presets.map((x) => h('option', { value: x }, x)))), h('label', { class: 'grow1' }, h('span', {}, 'Or type your own'), input)) });
  return p.el;
}
