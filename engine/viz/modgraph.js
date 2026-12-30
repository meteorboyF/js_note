import { h } from '../ui.js';
import { player } from './player.js';
import { simulate } from './modgraphmodel.js';
export const css = `.modgraph-ph{display:flex;flex-wrap:wrap;gap:.4rem;margin:0 0 .8rem;padding:0;list-style:none}.modgraph-ph li{padding:.15rem .7rem;border:1px solid var(--line);border-radius:var(--r);color:var(--dim);font-size:.875rem;margin:0}.modgraph-ph li.on{background:var(--now);color:var(--now-ink);font-weight:600}
.modgraph-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:.6rem}.modgraph-m{border:1px solid var(--line);border-radius:var(--r);padding:.55rem .7rem;min-width:0;background:var(--bg)}.modgraph-m.on{background:var(--now-soft);border-color:var(--now)}
.modgraph-t{display:flex;justify-content:space-between;gap:.5rem;font-size:.875rem}.modgraph-t b{font-family:var(--mono)}.modgraph-m pre{font:.78rem/1.5 var(--mono);margin:.35rem 0;padding:0;background:none;border:0;white-space:pre-wrap;overflow-wrap:anywhere}
.modgraph-x{display:flex;align-items:start;flex-wrap:wrap;gap:.3rem;min-height:1.6rem}.modgraph-x span{font:.75rem var(--mono);border:1px dashed var(--dim);border-radius:4px;padding:.05rem .4rem}.modgraph-x span.ready{border:1px solid var(--ok);color:var(--ok)}
.modgraph-o{margin:.7rem 0 0;background:var(--panel);border-radius:var(--r);padding:.5rem .7rem}.modgraph-o p{margin:0;font-size:.8rem;color:var(--dim)}.modgraph-o pre{margin:0;padding:0;background:none;border:0;font:.82rem/1.5 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;min-height:7.6em}`;
const WORD = { '': 'not loaded', loaded: 'loaded', linked: 'linked', started: 'started', running: 'running', paused: 'paused at await', waiting: 'waiting', done: 'finished', failed: 'failed' };
export function modgraph(def) {
  const make = (c) => simulate(c).map((s) => ({ ...s, c })), box = h('div', {});
  const view = { el: box, show(s) {
    box.replaceChildren(h('ol', { class: 'modgraph-ph' }, ['1. Load', '2. Link', '3. Evaluate'].map((t, i) => h('li', { class: s.phase === i + 1 ? 'on' : '' }, t))),
      h('div', { class: 'modgraph-g' }, Object.entries(s.c.files).map(([n, code]) => h('div', { class: 'modgraph-m' + (n === s.now ? ' on' : '') }, h('div', { class: 'modgraph-t' }, h('b', {}, n), h('span', { class: 'dim' }, WORD[s.state[n]])), h('pre', {}, code),
        h('div', { class: 'modgraph-x' }, Object.entries(s.boxes[n]).filter(([, v]) => v !== 'none').map(([x, v]) => h('span', { class: v }, `${x}: ${v}`)))))),
      h('div', { class: 'modgraph-o' }, h('p', {}, 'Console'), h('pre', {}, s.out.join('\n'))));
  } };
  const p = player({ title: def.title, note: def.note, steps: make(def.cases[0]), view, controls: h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, 'Show'), h('select', { onchange: (e) => p.set(make(def.cases[e.target.value])) }, def.cases.map((c, i) => h('option', { value: i }, c.name))))) });
  return p.el;
}
