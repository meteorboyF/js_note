// Named boxes whose content changes step by step: a queue, a cache, two workers and their memory.
// Every step is [{ on: 'Box', Box: 'text', ... }, sentence]. tools/viz-checks/boxflow.mjs runs def.code for real and compares every box of every step.
import { h } from '../ui.js';
import { player } from './player.js';
import { shown } from './boxflowmodel.js';
export function boxflow(def) {
  let cur = def.cases[0]; const names = def.boxes;
  const steps = (c) => c.steps.map(([s, say]) => ({ s, say }));
  const vals = names.map(() => h('pre', {})), boxes = names.map((n, i) => h('div', { class: 'boxflow-b' }, h('p', {}, n), vals[i]));
  const code = h('pre', { class: 'static' }), detail = h('details', { class: 'boxflow-d' }, h('summary', {}, 'The code of this case'), code);
  const most = Object.fromEntries(names.map((n) => [n, Math.max(1, ...def.cases.flatMap((c) => c.steps.map(([s]) => String(s[n]).split('\n').length)))]));
  vals.forEach((v, i) => { v.style.minHeight = most[names[i]] * 1.5 + 'em'; });
  const view = { el: h('div', {}, h('div', { class: 'boxflow', style: `--n:${names.length}` }, boxes), detail), show({ s }, i, list) {
    code.textContent = cur.show ?? shown(cur.code); const was = list[i - 1]?.s;
    names.forEach((n, j) => { const v = String(s[n]); vals[j].textContent = v || ' '; vals[j].className = was && String(was[n]) !== v ? 'new' : ''; boxes[j].classList.toggle('on', s.on === n); s.on === n ? boxes[j].setAttribute('aria-current', 'step') : boxes[j].removeAttribute('aria-current'); });
  } };
  const controls = def.cases.length > 1 && h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, def.pick || 'Case'), h('select', { onchange: (e) => { cur = def.cases[+e.target.value]; p.set(steps(cur)); } }, def.cases.map((c, i) => h('option', { value: i }, c.label)))));
  const p = player({ title: def.title, note: def.note, steps: steps(cur), view, controls }); return p.el;
}
export const css = `.boxflow{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:.6rem;margin-top:.8rem}.boxflow-b{border:1px solid var(--line);border-radius:6px;min-width:0;overflow:hidden}.boxflow-b p{margin:0;padding:.35rem .7rem;font:600 .875rem var(--mono);background:var(--panel)}.boxflow-b.on{border-color:var(--ink)}.boxflow-b.on p{background:var(--now);color:var(--now-ink)}.boxflow-b pre{margin:0;padding:.5rem .7rem;font:.8125rem/1.5 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;box-sizing:content-box}.boxflow-b pre.new{background:var(--now-soft)}.boxflow-d{margin-top:.8rem}.boxflow-d pre{overflow:auto;max-height:22rem}@media(max-width:600px){.boxflow{grid-template-columns:minmax(0,1fr)}.viz:has(.boxflow) .say{min-height:8.2em}}`;
