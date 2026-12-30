// Custom element callbacks, line by line. Every callback in the list was compared with a real page (tools/viz-checks/lifecycle.mjs).
import { h } from '../ui.js';
import { player } from './player.js';
export function lifecycle(def) {
  const box = h('div', { class: 'life' });
  const steps = (c) => [{ c, i: -1, say: c.say }, ...c.steps.map((s, i) => ({ c, i, say: s.say }))];
  const yes = (v) => (v === null ? 'not created yet' : v ? 'yes' : 'no');
  const view = { el: box, show({ c, i }) {
    const st = i < 0 ? c.start : c.steps[i], log = c.steps.slice(0, i + 1).flatMap((s, j) => s.fires.map((t) => h('li', { class: j === i ? 'new' : '' }, t)));
    box.replaceChildren(h('div', {}, h('p', { class: 'lab' }, 'Program'), h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, c.steps.map((s, j) => h('li', { class: j === i ? 'on' : '', 'data-n': j + 1, 'aria-current': j === i && 'step' }, s.code)))),
      h('div', {}, h('p', { class: 'lab' }, 'The element'), h('dl', {}, h('div', {}, h('dt', {}, 'Upgraded to the class'), h('dd', {}, yes(st.defined))), h('div', {}, h('dt', {}, 'In the document'), h('dd', {}, yes(st.connected)))),
        h('p', { class: 'lab' }, 'Callbacks so far'), log.length ? h('ol', { class: 'life-log' }, log) : h('p', { class: 'dim small' }, 'None')));
  } };
  const sel = h('select', { onchange: () => p.set(steps(def.cases[sel.value])) }, def.cases.map((c, i) => h('option', { value: i }, c.label)));
  const p = player({ title: def.title, note: def.note, steps: steps(def.cases[0]), view, controls: h('div', { class: 'row ctl' }, h('label', { class: 'grow1' }, h('span', {}, 'Situation'), sel)) });
  return p.el;
}
export const css = `.life{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:1rem;min-height:21rem;align-content:start}.life dl{margin:0;font-size:.875rem}.life dl div{display:flex;gap:.6rem;justify-content:space-between;padding:.15rem 0;border-bottom:1px solid var(--line)}.life dd{margin:0;font-weight:600}.life-log{list-style:none;margin:0;padding:0;max-width:none;font:.8125rem/1.6 var(--mono)}.life-log li{margin:0 0 2px;padding:.05rem .5rem;border-radius:3px;overflow-wrap:anywhere}.life-log .new{background:var(--now);color:var(--now-ink)}@media(max-width:600px){.life{grid-template-columns:minmax(0,1fr);min-height:34rem}}`;
