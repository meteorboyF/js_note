import { h } from '../ui.js';
import { player } from './player.js';
import { pictures } from './dommodel.js';
export function domtree(def) {
  const pics = pictures(def, document.implementation.createHTMLDocument('')), codes = def.steps.filter((s) => s.code).map((s) => s.code);
  const own = (n) => JSON.stringify([n.tag, n.attrs, n.text]), index = (p) => { const m = new Map(), walk = (n, parent) => { m.set(n.id, own(n) + parent); (n.kids || []).forEach((k) => walk(k, n.id)); }; p.tree.forEach((n) => walk(n, 0)); p.loose.forEach((n) => walk(n, -1)); return m; };
  const lines = codes.map((c, i) => h('li', { 'data-n': i + 1 }, c)), src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines);
  const tree = h('ul', { class: 'dom' }), loose = h('ul', { class: 'dom' }), looseBox = h('div', {}, h('p', { class: 'lab' }, 'In memory, not in the page'), loose), info = h('dl', { class: 'dominfo' });
  const node = (n, was) => h('li', {}, h('span', { class: 'nd' + (n.text !== undefined ? ' tx' : '') + (was && was.get(n.id) !== n.own ? ' new' : '') }, n.text !== undefined ? `"${n.text}"` : n.tag === 'fragment' ? 'fragment' : `<${n.tag}${n.attrs.map(([k, v]) => ` ${k}${v === '' ? '' : `="${v}"`}`).join('')}>`), n.names.map((x) => h('b', { class: 'nm' }, x)), n.kids?.length > 0 && h('ul', {}, n.kids.map((k) => node(k, was))));
  const mark = (p) => { const m = index(p), walk = (n) => { n.own = m.get(n.id); (n.kids || []).forEach(walk); }; p.tree.forEach(walk); p.loose.forEach(walk); return m; };
  const maps = pics.map(mark);
  const view = { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'The page (inside body)'), tree, looseBox, info)), show(s, i) {
    lines.forEach((l, j) => { l.classList.toggle('on', j === i); j === i ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
    const p = pics[i], was = i ? maps[i - 1] : null;
    tree.replaceChildren(...p.tree.map((n) => node(n, was))); loose.replaceChildren(...p.loose.map((n) => node(n, was))); looseBox.style.visibility = p.loose.length ? '' : 'hidden';
    info.replaceChildren(...p.info.map(([k, x]) => h('div', {}, h('dt', {}, k), h('dd', {}, x))));
  } };
  return player({ title: def.title, note: def.note, steps: def.steps.map((s) => ({ say: s.say })), view }).el;
}
export const css = `.dom,.dom ul{list-style:none;margin:0;padding-left:1.1rem;font:.8125rem/1.9 var(--mono)}.dom{padding-left:0;overflow-x:auto}.dom ul{border-left:1px solid var(--line)}.dom li{margin:0;white-space:nowrap}.nd{padding:.1em .4em;border-radius:3px;background:var(--panel);white-space:normal;box-decoration-break:clone;-webkit-box-decoration-break:clone}.nd.tx{background:none;color:var(--dim)}.nd.new{background:var(--now);color:var(--now-ink)}.nm{margin-left:.4rem;font-size:.75rem;border:1px solid var(--line);border-radius:3px;padding:0 .35em}.dominfo{margin:.4rem 0 0;font:.8125rem/1.6 var(--mono);min-height:2.6em}.dominfo div{display:flex;gap:.6rem}.dominfo dd{margin:0}`;
