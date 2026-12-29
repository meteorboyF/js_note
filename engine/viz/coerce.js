import { h } from '../ui.js';
import { player } from './player.js';
import { run, OPS } from './coercemodel.js';
export function coerce(def) {
  const line = h('p', { class: 'coerce-now' }), path = h('ol', { class: 'coerce-path' }), trail = h('ol', { class: 'coerce-trail' });
  const msg = h('p', { class: 'verdict bad', hidden: true, role: 'alert' });
  const parts = (s) => (s.result !== undefined ? [h('code', { class: 'coerce-res' }, s.result)] : [0, 1].flatMap((i) => [i ? h('b', {}, s.op) : null, h('code', { class: s.hot === i || s.hot === 'both' ? 'hot' : '' }, i ? s.r : s.l)]));
  const view = { el: h('div', { class: 'coerce' }, line, h('div', { class: 'coerce-two' }, h('div', {}, h('p', { class: 'lab' }, 'Operation in the specification'), path), h('div', {}, h('p', { class: 'lab' }, 'Values so far'), trail))), show(s, i, list) {
    line.replaceChildren(...parts(s).filter(Boolean)); line.classList.toggle('bad', !!s.error);
    path.replaceChildren(...s.path.map((p, j) => h('li', { class: j === s.path.length - 1 ? 'on' : '' }, h('code', {}, p))));
    const seen = []; for (const x of list.slice(0, i + 1)) { const t = x.result !== undefined ? '→ ' + x.result : `${x.l} ${x.op} ${x.r}`; if (seen.at(-1) !== t) seen.push(t); }
    trail.replaceChildren(...seen.slice(-6).map((t) => h('li', {}, h('code', {}, t))));
  } };
  const box = (label, v) => h('input', { type: 'text', value: v, spellcheck: false, autocapitalize: 'off', 'aria-label': label, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } } });
  const [l0, op0, r0] = def.presets[0], L = box('Left value', l0), R = box('Right value', r0), O = h('select', { 'aria-label': 'Operator', onchange: () => go() }, OPS.map((o) => h('option', { value: o, selected: o === op0 }, o)));
  const go = () => { const r = run(L.value, O.value, R.value); msg.hidden = !r.problem; msg.textContent = r.problem || ''; if (!r.problem) p.set(r.steps); };
  const pick = h('select', { onchange: (e) => { [L.value, O.value, R.value] = def.presets[+e.target.value]; go(); } }, def.presets.map((x, i) => h('option', { value: i }, x.join(' '))));
  const controls = h('div', {}, h('div', { class: 'row ctl' }, h('label', { class: 'grow1 coerce-pick' }, h('span', {}, 'Examples'), pick)), h('div', { class: 'row ctl coerce-in' }, h('label', { class: 'grow1' }, h('span', {}, 'Left'), L), h('label', {}, h('span', {}, 'Operator'), O), h('label', { class: 'grow1' }, h('span', {}, 'Right'), R), h('button', { type: 'button', class: 'btn', onclick: go }, 'Use it')), msg);
  const p = player({ title: def.title, note: def.note, steps: run(l0, op0, r0).steps, view, controls }); return p.el;
}
export const css = `.coerce-pick{grid-template-columns:minmax(0,1fr);max-width:36rem}.coerce-pick select{width:100%}.coerce{min-height:17rem}.coerce-in{margin-top:.5rem}.coerce-now{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;font:600 1.06rem/1.5 var(--mono);min-height:4.2rem;margin:.6rem 0;max-width:none}.coerce-now code{background:var(--panel);padding:.25em .55em;border-radius:4px;overflow-wrap:anywhere;min-width:0}.coerce-now .hot{background:var(--now);color:var(--now-ink)}.coerce-now .coerce-res{background:var(--ok-bg);color:var(--ok)}.coerce-now.bad code{background:var(--bad-bg);color:var(--bad)}.coerce-two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.coerce-two>div{min-width:0}.coerce ol{list-style:none;margin:0;padding:0;font:.8125rem/1.7 var(--mono)}.coerce li{margin:0;overflow-wrap:anywhere}.coerce li code{background:none;padding:0}.coerce-path li{border-left:2px solid var(--line);padding-left:.6rem;color:var(--dim)}.coerce-path .on{border-color:var(--now);color:var(--ink);font-weight:600}.coerce-trail li:last-child{font-weight:600}.coerce-trail li:not(:last-child){color:var(--dim)}@media(max-width:560px){.viz:has(.coerce) .say{min-height:6.6em}.coerce{min-height:21rem}.coerce-two{grid-template-columns:1fr}}`;
