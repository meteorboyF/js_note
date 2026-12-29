import { h } from '../ui.js';
import { player } from './player.js';
import { reduce, show } from './exprmodel.js';
export function expression(def) {
  const vars = def.vars || {}, trail = h('ol', { class: 'trail' }), msg = h('p', { class: 'verdict bad', hidden: true, role: 'alert' });
  const view = { el: trail, show(s, i, list) { trail.replaceChildren(...list.slice(0, i + 1).map((x, j) => h('li', { class: j === i ? 'on' : '' }, h('code', {}, x.parts.map((p) => (p.hot ? h('mark', {}, p.s) : p.s))))).slice(-7)); } };
  const input = h('input', { type: 'text', value: def.presets[0], spellcheck: false, autocapitalize: 'off', 'aria-label': 'Expression', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } } });
  const go = () => { const r = reduce(input.value, vars); msg.hidden = !r.error; msg.textContent = r.error || ''; if (!r.error) p.set(r.steps); };
  const names = Object.entries(vars), controls = h('div', {}, names.length > 0 && h('p', { class: 'small dim' }, 'Names you can use: ', names.map(([k, v], i) => [i ? ', ' : '', h('code', {}, `${k} = ${show(v)}`)])),
    h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, 'Examples'), h('select', { onchange: (e) => { input.value = e.target.value; go(); } }, def.presets.map((x) => h('option', { value: x }, x)))), h('label', { class: 'grow1' }, h('span', {}, 'Or type your own'), input), h('button', { type: 'button', class: 'btn', onclick: go }, 'Use it')), msg);
  const p = player({ title: def.title, note: def.note, steps: reduce(def.presets[0], vars).steps, view, controls }); return p.el;
}
