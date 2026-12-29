// The effect queue of one box: what runs, what waits, and what each kind of stop does.
import { h } from '../ui.js';
import { player } from './player.js';
import { simulate } from './fxmodel.js';
export function fxqueue(def) {
  const src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }), box = h('div', { class: 'fxqueue-b' }, 'box'), time = h('span', { class: 'num' }), items = h('ol', { class: 'fxqueue-q' }), pos = h('p', { class: 'fxqueue-p' }), log = h('pre', { class: 'mini-out' });
  let lines = [], tall = 1;
  const load = (i) => { const c = def.cases[i], steps = simulate(c.lines); lines = c.lines.map((l, j) => h('li', { 'data-n': j + 1 }, l.code)); src.replaceChildren(...lines); tall = Math.max(1, ...steps.map((s) => s.queue.length)); return steps; };
  const view = { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'The page, after ', time), h('div', { class: 'fxqueue-t' }, box), pos, h('p', { class: 'lab' }, 'Effect queue, first item runs'), items, h('p', { class: 'lab' }, 'Console'), log)), show(s) {
    lines.forEach((l, j) => { const on = j + 1 === s.line; l.classList.toggle('on', on); on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
    box.style.left = s.left + 'px'; box.style.opacity = s.opacity; time.textContent = s.t + ' ms'; pos.textContent = `left ${s.left}px, opacity ${s.opacity}`; log.textContent = s.log.join('\n') || ' ';
    items.replaceChildren(...Array.from({ length: tall }, (_, i) => { const q = s.queue[i]; return h('li', { class: q ? (q.on ? 'on' : '') : 'no' }, q ? q.label : i ? '\u00a0' : 'empty', q && h('span', { class: 'fxqueue-s' }, q.on ? (q.part ? `running, ${Math.round(q.part * 100)}%` : 'running') : 'waiting')); }));
  } };
  const pick = h('select', { onchange: () => p.set(load(+pick.value)) }, def.cases.map((c, i) => h('option', { value: i }, c.name)));
  const p = player({ title: def.title, note: def.note, steps: load(0), view, controls: h('label', { class: 'fxqueue-c' }, 'Program ', pick) });
  return p.el;
}
export const css = `.fxqueue-c{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}.fxqueue-c select{max-width:100%}.fxqueue-t{position:relative;height:2.6rem;width:150px;border-bottom:2px solid var(--line)}.fxqueue-b{position:absolute;top:.4rem;width:50px;height:2.1rem;border-radius:4px;background:var(--link);color:var(--bg);font:600 .8125rem/2.1rem var(--mono);text-align:center}.fxqueue-p{margin:.3rem 0 0;font:.8125rem/1.6 var(--mono)}.fxqueue-q{list-style:none;margin:0;padding:0;font:.8125rem/1.6 var(--mono)}.fxqueue-q li{display:flex;justify-content:space-between;gap:.6rem;margin:0 0 .25rem;padding:.1rem .5rem;border-radius:4px;border:1px solid var(--line)}.fxqueue-q .on{background:var(--now);color:var(--now-ink);border-color:var(--now)}.fxqueue-q .no{border-style:dashed;color:var(--dim)}`;
