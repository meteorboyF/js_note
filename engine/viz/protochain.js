// The prototype chain: a lookup or an assignment walks up object by object, or `new` builds an object in steps.
import { h } from '../ui.js';
import { player } from './player.js';
import { walk, construct, showProp, labelOf, PHASES } from './protochainmodel.js';
const rows = (props, more, hot) => h('dl', {}, Object.entries(props).map(([k, p]) => h('div', { class: hot === k ? 'hot' : '' }, h('dt', {}, k), h('dd', {}, showProp(p)))), more && h('p', { class: 'dim small' }, 'and more'), !Object.keys(props).length && !more && h('p', { class: 'dim small' }, 'no own properties'));
const link = (on) => h('p', { class: 'pc-link' + (on ? ' on' : '') }, '↓ [[Prototype]]');
const source = (code) => { const lines = code.split('\n').map((l, i) => h('li', { 'data-n': i + 1 }, l || ' ')); return { lines, el: h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines) }; };
export function protochain(def) {
  const calls = def.calls, list = calls || def.lookups; let cur = list[0], model;
  const src = source(calls ? cur.code : def.code), side = h('div', { class: 'side' }), holder = h('div', { class: 'stepper pc' }, src.el, side);
  const make = () => (calls ? construct(def, cur) : (model = walk(def, cur)).steps);
  const card = (name, props, more, cls, hot, tag) => h('div', { class: 'pc-card ' + cls }, h('p', { class: 'pc-name' }, name, tag && h('span', { class: 'pc-tag' }, tag)), rows(props, more, hot));
  const showWalk = (s) => {
    const out = [h('p', { class: 'pc-expr' }, labelOf(cur))];
    model.chain.forEach((n, i) => {
      const o = def.objects[n], here = s.at === i, seen = s.visited.includes(n), made = i === 0 && s.made ? s.made : {}, props = { ...o.props, ...made };
      const tag = here && s.end ? (cur.op === 'set' ? (s.how === 'refused' ? 'refused' : s.how === 'setter' ? 'setter runs' : 'written here') : 'found') : here && s.found ? 'found, not changed' : seen ? (s.found === n ? 'found' : 'not here') : '';
      out.push(card(n, props, o.more, here ? 'on' : seen ? 'seen' : '', s.found === n || Object.keys(made).length ? (i === 0 && Object.keys(made)[0]) || (s.found === n ? cur.key : '') : '', tag), link(s.visited.includes(model.chain[i + 1]) || (s.at === i + 1 && i + 1 === model.chain.length)));
      if (!i && cur.op === 'set') out[1].style.minHeight = 2.2 + 1.22 * (Object.keys(o.props).length + 1) + 'rem'; // room for the property that may be written
    });
    out.push(h('p', { class: 'pc-null' + (s.at === model.chain.length ? ' on' : '') }, 'null, the end'), h('p', { class: 'pc-res' }, cur.op === 'set' ? (s.end ? 'Result: ' + { own: `${cur.on} has its own ${cur.key}`, setter: 'the setter handled it', refused: 'nothing changed' }[s.how] : 'Result: …') : 'Result: ' + (s.end ? s.result : '…')));
    side.replaceChildren(...out);
  };
  const showNew = (s) => {
    cur.code.split('\n').forEach((l, i) => { const li = src.lines[i], on = i + 1 === s.line; li.textContent = l || ' '; li.classList.toggle('on', on); on ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); });
    const props = Object.fromEntries(Object.entries(s.props).map(([k, v]) => [k, { v }])), pn = cur.fn + '.prototype', obj = card('the new object', props, false, s.made ? (s.lost ? 'gone' : s.phase !== 1 ? 'on' : 'seen') : 'hid', s.changed ? Object.keys(props).at(-1) : '', s.lost ? 'thrown away' : '');
    obj.style.minHeight = 2.8 + 1.5 * Math.max(1, ...cur.body.map((b) => Object.keys(b.after || {}).length)) + 'rem';
    const arrow = link(s.phase === 1); if (!s.linked) arrow.style.visibility = 'hidden';
    side.replaceChildren(h('ol', { class: 'pc-phases' }, PHASES.map((p, i) => h('li', { class: s.phase === i ? 'on' : s.phase > i ? 'done' : '' }, p))), obj, arrow, card(pn, def.objects[pn].props, false, s.phase === 1 ? 'on' : '', ''), h('p', { class: 'pc-res' }, 'Result: ' + (s.end ? (s.lost ? cur.body.at(-1).returns : 'the new object') : '…')));
  };
  const controls = list.length > 1 && h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, calls ? 'Function' : 'Try'), h('select', { onchange: (e) => { cur = list[+e.target.value]; if (calls) { const n = source(cur.code); src.el.replaceWith(n.el); src.el = n.el; src.lines = n.lines; } p.set(make()); } }, list.map((c, i) => h('option', { value: i }, calls ? c.label : labelOf(c))))));
  const p = player({ title: def.title, note: def.note, steps: make(), controls, view: { el: holder, show: calls ? showNew : showWalk } }); return p.el;
}
export const css = `.pc .pc-expr,.pc .pc-res{font:600 .875rem/1.6 var(--mono);margin:.2rem 0 .4rem;overflow-wrap:anywhere}.pc-card{border:1px solid var(--line);border-radius:6px;padding:.4rem .6rem;font:.8125rem/1.5 var(--mono)}.pc-card.on{border-color:var(--ink);background:var(--now-soft)}.pc-card.seen{border-style:dashed}.pc-card.gone{border-style:dashed;opacity:.65}.pc-card.hid{visibility:hidden}.pc-card p{margin:0}.pc-name{display:flex;flex-wrap:wrap;gap:.2rem .6rem;justify-content:space-between;font-weight:700}.pc-tag{font-weight:400;color:var(--dim)}.pc-card dl{margin:.1rem 0 0}.pc-card dl div{display:flex;gap:.7rem;padding:0 .3rem;margin:0 -.3rem;border-radius:3px}.pc-card dl .hot{background:var(--now);color:var(--now-ink)}.pc-card dt{flex:none}.pc-card dd{margin:0;overflow-wrap:anywhere}.pc-link{margin:.1rem 0 .1rem .8rem;color:var(--dim);font:.75rem/1.6 var(--mono)}.pc-link.on{color:var(--ink);font-weight:700}.pc-null{display:inline-block;margin:0 0 .3rem;padding:.1rem .6rem;border:1px dashed var(--line);border-radius:6px;font:.8125rem/1.6 var(--mono)}.pc-null.on{background:var(--now);color:var(--now-ink)}.pc-phases{margin:0 0 .6rem;padding-left:1.4rem;font-size:.875rem}.pc-phases li{margin:0;padding:0 .3rem}.pc-phases .on{background:var(--now);color:var(--now-ink);border-radius:3px}.pc-phases .on::marker{color:var(--ink)}.pc-phases .done{color:var(--dim)}`;
