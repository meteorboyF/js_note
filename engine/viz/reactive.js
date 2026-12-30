// The dependency graph of signals, computed values and effects, step by step after each change.
import { h } from '../ui.js';
import { player } from './player.js';
import { play, source, rows } from './reactivemodel.js';
const S = (t, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); Object.entries(a).forEach(([x, v]) => e.setAttribute(x, v)); e.append(...k); return e; };
export function reactive(def) {
  const { steps } = play(def), all = steps.flatMap((s) => s.edges), W = 340, RH = 92, BW = 100, BH = 58, layout = rows(def, all), at = new Map();
  layout.forEach((row, y) => row.forEach((id, i) => at.set(id, { x: ((i + 0.5) * W) / row.length, y: y * RH + 4 })));
  const lines = source(def).map((c, i) => h('li', { 'data-n': i + 1 }, c)), code = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines);
  const pic = S('svg', { viewBox: `0 0 ${W} ${(layout.length - 1) * RH + BH + 8}`, role: 'img', class: 'reactive-pic' }), queue = h('p', { class: 'reactive-box' }), out = h('pre', { class: 'reactive-box' });
  const outH = Math.max(1, ...steps.map((s) => s.out.length)); out.style.minHeight = `calc(${outH * 1.6}em + .8rem)`;
  const naive = def.engine === 'naive', view = {
    el: h('div', { class: 'stepper' }, code, h('div', { class: 'reactive-side' }, pic, !naive && h('p', { class: 'reactive-lab' }, 'Effects in the queue'), !naive && queue, h('p', { class: 'reactive-lab' }, 'Console'), out)),
    show(s) {
      lines.forEach((l, i) => { l.classList.toggle('on', i === s.line); i === s.line ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
      const edge = ([a, b]) => { const p = at.get(a), q = at.get(b), y1 = p.y + BH, y2 = q.y, m = (y1 + y2) / 2; return S('path', { d: `M${p.x} ${y1}C${p.x} ${m} ${q.x} ${m} ${q.x} ${y2}`, class: 'reactive-edge' }); };
      const box = (n) => { const { x, y } = at.get(n.id), on = n.id === s.now; return S('g', { class: `reactive-node reactive-${n.tag || 'plain'}${on ? ' reactive-now' : ''}` }, S('rect', { x: x - BW / 2, y, width: BW, height: BH, rx: n.kind === 'effect' ? 14 : 5 }),
        S('text', { x, y: y + 17, class: 'reactive-name' }, n.id), S('text', { x, y: y + 34, class: 'reactive-val' }, n.value === null ? 'effect' : '= ' + n.value), S('text', { x, y: y + 50, class: 'reactive-tag' }, on && s.skipped ? 'skipped' : n.kind === 'signal' ? 'signal' : n.tag)); };
      pic.replaceChildren(...s.edges.map(edge), ...s.nodes.map(box));
      pic.setAttribute('aria-label', s.nodes.map((n) => `${n.id}: ${[n.kind, n.value, n.kind !== 'signal' && n.tag].filter(Boolean).join(', ')}`).join('. ') + '. Arrows: ' + s.edges.map(([a, b]) => `${a} to ${b}`).join(', '));
      queue.textContent = s.queue.join(', ') || 'empty'; out.textContent = s.out.join('\n');
    } };
  return player({ title: def.title, note: def.note, steps, view }).el;
}
export const css = `.reactive-side{min-width:0}.reactive-pic{display:block;width:100%;max-width:420px;margin:0 auto}.reactive-pic text{text-anchor:middle;fill:var(--ink);font:13px var(--mono)}.reactive-pic .reactive-name{font-weight:700}.reactive-pic .reactive-tag{font-size:11.5px;fill:var(--dim)}
.reactive-node rect{fill:var(--panel);stroke:var(--line);stroke-width:1.5}.reactive-edge{fill:none;stroke:var(--dim);stroke-width:1.5}.reactive-dirty rect,.reactive-wrong rect{stroke:var(--bad);stroke-width:3}.reactive-running rect{fill:var(--now-soft);stroke:var(--now);stroke-width:3}.reactive-check rect,.reactive-old rect{stroke:var(--ink);stroke-width:2;stroke-dasharray:5 4}
.reactive-pic .reactive-dirty .reactive-tag,.reactive-pic .reactive-wrong .reactive-tag{fill:var(--bad);font-weight:700}.reactive-pic .reactive-check .reactive-tag,.reactive-pic .reactive-old .reactive-tag{fill:var(--ink);font-weight:700}
.reactive-now rect{fill:var(--now)}.reactive-pic .reactive-now text{fill:var(--now-ink)}.reactive-lab{margin:.6rem 0 .2rem;font-size:.8125rem;color:var(--dim)}.reactive-box{margin:0;padding:.4rem .6rem;border-radius:6px;background:var(--panel);font:.8125rem/1.6 var(--mono);min-height:2.1rem;white-space:pre-wrap}@media(max-width:600px){.viz:has(.reactive-pic) .say{min-height:6.7em}}`;
