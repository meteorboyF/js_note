import { h } from '../ui.js';
import { player } from './player.js';
import { show, runCase } from './arraymodel.js';
export function arraylab(def) {
  const box = h('div', { class: 'alab' }), pick = (i) => def.cases[i];
  const row = (name, v, old) => h('div', { class: 'lr' }, h('span', {}, name), Array.isArray(v) ? h('div', { class: 'cells' }, v.length ? v.map((x, i) => h('div', { class: 'cell' + (old && (i >= old.length || show(old[i]) !== show(x)) ? ' new' : '') }, h('small', {}, i), h('code', {}, show(x)))) : h('em', {}, 'an empty array')) : h('code', { class: 'val' }, show(v)));
  const steps = (c) => { const r = runCase(def, c); return [
    { c, a: r.before, say: `This is the array a. Next, ${c.call} will run. Will a change? What comes back?` },
    { c, a: r.after, old: r.before, r, say: `${c.say} ${r.changed ? 'The original array changed.' : 'The original array did not change.'}${r.same ? ' The result is the same array, not a copy.' : ''}` },
  ]; };
  const view = { el: box, show(s) { box.replaceChildren(row('a', s.a, s.old), h('pre', { class: 'call' }, s.c.call), s.r ? row('Result', s.r.result) : h('div', { class: 'lr' }, h('span', {}, 'Result'), h('code', { class: 'val' }, '?')), h('p', { class: 'mut' + (s.r?.changed ? ' yes' : '') }, s.r ? (s.r.changed ? 'Changes a' : 'Leaves a alone') : '\u00a0')); } };
  const sel = h('select', { onchange: () => p.set(steps(pick(sel.value))) }, def.cases.map((c, i) => h('option', { value: i }, c.call)));
  const p = player({ title: def.title, note: def.note, steps: steps(def.cases[0]), view, controls: h('div', { class: 'row ctl' }, h('label', { class: 'grow1' }, h('span', {}, 'Method'), sel)) });
  return p.el;
}
