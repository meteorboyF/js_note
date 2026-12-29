// A page program that prints lines: which line printed, in which order, and some values at that moment.
// The steps are written by hand, and tools/viz-checks/pagelog.mjs compares every one with a real run.
import { h } from '../ui.js';
import { player } from './player.js';
export function pagelog(def) {
  const lines = def.code.split('\n').map((l, i) => h('li', { 'data-n': i + 1 }, l || ' ')), src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines);
  const names = Object.keys(def.watch || {}), out = h('ol', { class: 'pagelog-o' }), info = h('dl', { class: 'pagelog-w' }), total = def.steps.filter((s) => s.log !== undefined).length;
  const view = { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'Console, newest at the bottom'), out, names.length > 0 && h('p', { class: 'lab' }, 'Values at this moment'), names.length > 0 && info)), show(s, i, list) {
    lines.forEach((l, j) => { const on = j + 1 === s.line; l.classList.toggle('on', on); on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
    const cur = lines[s.line - 1]; if (cur) src.scrollTop = Math.max(0, cur.offsetTop - src.clientHeight / 2);
    const seen = list.slice(0, i + 1).filter((x) => x.log !== undefined); out.replaceChildren(...Array.from({ length: total }, (_, j) => h('li', { class: s.log !== undefined && j === seen.length - 1 ? 'on' : '' }, seen[j]?.log ?? '\u00a0')));
    info.replaceChildren(...names.map((n) => h('div', {}, h('dt', {}, n), h('dd', {}, s.w?.[n] || '\u2013'))));
  } };
  return player({ title: def.title, note: def.note, steps: def.steps, view }).el;
}
export const css = `.pagelog-o{list-style:none;margin:0;padding:0;font:.8125rem/1.7 var(--mono)}.pagelog-o li{margin:0;padding:0 .4rem;border-radius:3px;overflow-wrap:anywhere}.pagelog-o .on{background:var(--now);color:var(--now-ink)}.pagelog-w{margin:0;font:.8125rem/1.7 var(--mono)}.pagelog-w div{display:flex;gap:.8rem}.pagelog-w dt{color:var(--dim)}.pagelog-w dd{margin:0}`;
