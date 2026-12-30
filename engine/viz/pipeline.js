// Pick a change and see which rendering stages it needs. tools/viz-checks/pipeline.mjs compares every case with a real trace.
import { h } from '../ui.js';
import { player } from './player.js';
import { STAGES, stepsOf } from './pipelinemodel.js';
export function pipeline(def) {
  const box = h('div', { class: 'pipe' }), lanes = def.lanes ? [['script', 'During your script'], ['frame', 'In the next frame']] : [['frame', 'In the next frame']];
  const cell = (s, lane, x) => {
    const id = `${lane} ${s.id}`, n = lane === 'script' ? x.p.script[s.id] || 0 : +x.p.frame.includes(s.id), known = lane === 'script' && !n ? x.at !== null || x.done.length : x.done.includes(id);
    const text = !known ? '?' : n > 1 ? `runs ${n} times` : n ? 'runs' : 'skipped';
    return h('li', { class: (x.at === id ? 'at ' : '') + (known ? (n ? 'ran' : 'no') : '') }, h('b', {}, s.name), h('span', {}, text));
  };
  const view = { el: box, show(x) {
    box.replaceChildren(h('pre', { class: 'pipe-code' }, (x.c.setup ? `// before: ${x.c.setup}\n` : '') + x.c.code), ...lanes.map(([k, t]) => h('div', {}, h('p', { class: 'lab' }, t), h('ol', {}, STAGES.map((s) => cell(s, k, x))))));
  } };
  const groups = [...new Set(def.cases.map((c) => c.group))];
  const sel = h('select', { onchange: () => p.set(stepsOf(def.cases[sel.value])) }, groups.map((g) => h('optgroup', { label: g }, def.cases.map((c, i) => c.group === g && h('option', { value: i }, c.label)))));
  const p = player({ title: def.title, note: def.note, steps: stepsOf(def.cases[0]), view, controls: h('div', { class: 'row ctl' }, h('label', { class: 'grow1' }, h('span', {}, def.pick || 'Change'), sel)) });
  return p.el;
}
export const css = `.pipe{display:grid;gap:.7rem;align-content:start}.pipe-code{margin:0;min-height:6.4em;white-space:pre-wrap;overflow-wrap:anywhere;font:.875rem/1.6 var(--mono);background:var(--panel);border-radius:6px;padding:.5rem .8rem}.pipe ol{list-style:none;margin:0;padding:0;max-width:none;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.4rem}.pipe li{margin:0;border:1px solid var(--line);border-radius:6px;padding:.45rem .6rem;display:grid;font-size:.875rem;line-height:1.4;align-content:start}.pipe li span{color:var(--dim)}.pipe li.ran{border-color:var(--ink);background:var(--panel)}.pipe li.no{border-style:dashed}.pipe li.no b{font-weight:400;color:var(--dim)}.pipe li.at{outline:3px solid var(--now);outline-offset:1px}.pipe li.ran.at{background:var(--now);color:var(--now-ink)}.pipe li.ran.at span{color:inherit}@media(max-width:600px){.pipe ol{grid-template-columns:minmax(0,1fr)}.pipe li{display:flex;justify-content:space-between;padding:.25rem .6rem}}`;
