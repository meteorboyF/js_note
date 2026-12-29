import { h } from '../ui.js';
import { player } from './player.js';
import { OPS, setSteps } from './setmodel.js';
export function setlab(def) {
  let [A, B] = def.pairs[0], op = OPS[0]; const box = h('div', { class: 'sl' });
  const row = (name, list, s, key) => h('div', {}, h('p', { class: 'lab' }, name), h('div', { class: 'sl-row' }, list.length ? list.map((x, i) => h('code', { class: s.from === key && s.i === i ? 'on' : '' }, JSON.stringify(x))) : h('span', { class: 'dim' }, 'empty')));
  const view = { el: box, show(s, i, list) { const old = list[i - 1]?.out.length ?? 0; box.replaceChildren(row('a', A, s, 'a'), row('b', B, s, 'b'), op.startsWith('is') ? h('div', {}, h('p', { class: 'lab' }, 'Answer'), h('div', { class: 'sl-row' }, h('code', { class: s.answer === null ? 'dim' : 'new' }, s.answer === null ? '?' : String(s.answer)))) : row('Result', s.out, { from: s.out.length > old ? 'r' : null, i: s.out.length - 1 }, 'r')); } };
  const fresh = () => p.set(setSteps(A, B, op).steps);
  const ops = h('select', { onchange: () => { op = ops.value; fresh(); } }, OPS.map((x) => h('option', { value: x }, `a.${x}(b)`))), str = (l) => `{${l.join(', ')}}`;
  const pairs = h('select', { onchange: () => { [A, B] = def.pairs[+pairs.value]; fresh(); } }, def.pairs.map(([x, y], i) => h('option', { value: i }, `a = ${str(x)}, b = ${str(y)}`)));
  const p = player({ title: def.title, note: def.note, steps: setSteps(A, B, op).steps, view, controls: h('div', { class: 'row ctl sl-ctl' }, h('label', { class: 'grow1' }, h('span', {}, 'Method'), ops), h('label', { class: 'grow1' }, h('span', {}, 'Sets'), pairs)) });
  return p.el;
}
export const css = `.sl-ctl label{grid-template-columns:minmax(0,1fr)}.sl{display:grid;gap:.6rem;min-height:14rem;align-content:start;margin-top:.6rem}.sl-row{display:flex;flex-wrap:wrap;gap:.4rem;min-height:2.4rem;align-items:center;border:1px solid var(--line);border-radius:6px;padding:.35rem .5rem}.sl-row code{border:1px solid var(--line);border-radius:4px;padding:.1em .5em;background:none}.sl-row .on{background:var(--now);color:var(--now-ink);border-color:var(--now)}.sl-row .new{background:var(--now-soft)}`;
