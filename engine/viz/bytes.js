import { h } from '../ui.js';
import { player } from './player.js';
import { pictures, read, short } from './bytesmodel.js';
export const css = `.bytes-code{margin:0 0 .8rem;min-height:3.2em;font:.85rem/1.6 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere}.bytes-code b{display:block;font-weight:400;padding:0 .4rem;color:var(--dim)}.bytes-code b.on{background:var(--now);color:var(--now-ink)}
.bytes-row{margin:0 0 .35rem}.bytes-row>span{font:.75rem var(--mono);color:var(--dim)}.bytes-cells{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px}.bytes-cells i{font:normal .78rem var(--mono);text-align:center;border:1px solid var(--line);border-radius:4px;padding:.18rem 0;overflow:hidden;white-space:nowrap;background:var(--bg)}
.bytes-cells i.on{background:var(--now-soft);border-color:var(--now)}.bytes-raw i{background:var(--panel);font-weight:700}.bytes-raw i.on{background:var(--now);color:var(--now-ink)}`;
const hex = (b) => b.toString(16).padStart(2, '0');
export function bytes(def) {
  const make = (c) => pictures(c).map((b, i, all) => ({ say: c.steps[i].say, c, b, old: all[i - 1] ?? b }));
  const box = h('div', {});
  const view = { el: box, show(s, i) {
    const row = (name, size, texts, cls = '') => h('div', { class: 'bytes-row' }, h('span', {}, name), h('div', { class: 'bytes-cells ' + cls }, texts.map((t, k) => { const on = s.b.slice(k * size, k * size + size).some((x, j) => x !== s.old[k * size + j]); return h('i', { class: on ? 'on' : '', style: `grid-column:span ${size}` }, t); })));
    box.replaceChildren(h('div', { class: 'bytes-code' }, s.c.steps.map((x, k) => h('b', { class: k === i ? 'on' : '' }, x.code))),
      row('bytes 0 to 7 in memory (hex)', 1, s.b.map(hex), 'bytes-raw'), ...read(s.b).map((r) => row(r.type + 'Array', r.size, r.values.map(short))));
  } };
  const p = player({ title: def.title, note: def.note, steps: make(def.cases[0]), view, controls: h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, 'Show'), h('select', { onchange: (e) => p.set(make(def.cases[e.target.value])) }, def.cases.map((c, i) => h('option', { value: i }, c.name))))) });
  return p.el;
}
