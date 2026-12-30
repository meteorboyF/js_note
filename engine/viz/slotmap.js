// Light DOM on one side, the slots of the shadow tree on the other. Checked by tools/viz-checks/slotmap.mjs.
import { h } from '../ui.js';
import { player } from './player.js';
import { distribute, states } from './slotmodel.js';
export function slotmap(def) {
  const all = states(def), box = h('div', { class: 'slotmap' }), key = (c) => c.id, tag = (c) => `<${c.tag}${c.slot ? ` slot="${c.slot}"` : ''}>`;
  const kid = (c, i, was) => h('li', { class: was && !was.some((o) => key(o) === key(c) && o.slot === c.slot) ? 'new' : '' }, h('code', {}, tag(c)), ' ' + c.text);
  const view = { el: box, show(s, i) {
    const light = all[i], was = i ? all[i - 1] : null, d = distribute(def.shadow, light);
    box.replaceChildren(h('pre', { class: 'slot-code' }, def.steps[i].code || 'The start'),
      h('div', { class: 'slot-cols' },
        h('div', {}, h('p', { class: 'lab' }, `Light DOM: children of <${def.host}>`), light.length ? h('ul', {}, light.map((c) => kid(c, i, was))) : h('p', { class: 'dim small' }, 'No children')),
        h('div', {}, h('p', { class: 'lab' }, 'What the user sees'), h('ul', { class: 'slot-out' }, d.slots.map((n) => (n.slot === undefined ? h('li', {}, h('code', {}, `<${n.tag}>`), ' ' + n.text) : h('li', { class: 'slot-box' }, h('span', {}, n.slot ? `slot "${n.slot}"` : 'slot without a name'), n.kids.length ? h('ul', {}, n.kids.map((c) => kid(c, i, was))) : h('p', { class: 'dim' }, n.fallback ? `Fallback: ${n.fallback}` : 'Empty'))))), h('p', { class: 'slot-lost' }, d.lost.length ? 'Not shown: ' + d.lost.map((c) => tag(c) + ' ' + c.text).join(', ') : '\u00a0'))));
  } };
  return player({ title: def.title, note: def.note, steps: def.steps.map((s) => ({ say: s.say })), view }).el;
}
export const css = `.slotmap{min-height:23rem}.slot-code{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:.875rem/1.6 var(--mono);background:var(--panel);border-radius:6px;padding:.5rem .8rem;min-height:4.2em}.slot-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin-top:.6rem}.slotmap ul{list-style:none;margin:0;padding:0;display:grid;gap:.35rem;max-width:none}.slotmap li{margin:0;padding:.3rem .55rem;border:1px solid var(--line);border-radius:5px;font-size:.875rem;overflow-wrap:anywhere}.slotmap li code{background:none;padding:0;font-size:.8125rem}.slotmap li.new{background:var(--now);color:var(--now-ink);border-color:var(--now)}.slotmap li.new code{color:inherit}.slotmap .slot-box{border-style:dashed;border-color:var(--dim)}.slot-box>span{font-size:.8125rem;color:var(--dim)}.slot-box p{margin:0;font-size:.875rem}.slot-lost{margin:.4rem 0 0;font-size:.875rem;color:var(--bad);overflow-wrap:anywhere}@media(max-width:600px){.slot-cols{grid-template-columns:minmax(0,1fr)}.slotmap{min-height:42rem}}`;
