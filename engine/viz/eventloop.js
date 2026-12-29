// Call stack, web APIs, queues, frame callbacks, screen and console. The rules are in loopmodel.js.
import { h } from '../ui.js';
import { player } from './player.js';
import { play, PHASES } from './loopmodel.js';
const PANES = [['stack', 'Call stack, newest on top'], ['paused', 'Paused async functions'], ['web', 'Web APIs, waiting'], ['micro', 'Microtask queue'], ['tasks', 'Task queue'], ['raf', 'Animation frame callbacks']];
export function eventloop(def) {
  const steps = play(def.steps, def), max = (k) => Math.max(...steps.map((s) => s[k].length));
  const lines = def.code.split('\n').map((l, i) => h('li', { 'data-n': i + 1 }, l || ' ')), src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines);
  const phases = Object.entries(PHASES).filter(([k]) => steps.some((s) => s.phase === k) || k === 'micro').map(([k, t]) => [k, h('li', {}, t)]);
  const panes = PANES.filter(([k]) => max(k)).map(([k, t]) => { const ul = h('ol', { class: 'evl-q' }); ul.style.minHeight = max(k) * 2.05 + 'rem'; return { k, ul, el: h('div', { class: 'evl-p evl-' + k }, h('p', { class: 'lab' }, t), ul) }; });
  const screen = h('p', { class: 'evl-s' }), screenBox = def.dom != null && h('div', { class: 'evl-p' }, h('p', { class: 'lab' }, 'On the screen'), screen), out = h('pre', { class: 'mini-out' });
  out.style.minHeight = max('out') * 1.6 + 1 + 'em';
  const view = {
    el: h('div', { class: 'evl' }, h('ol', { class: 'evl-ph', 'aria-label': 'What the event loop does now' }, phases.map(([, e]) => e)), h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('div', { class: 'evl-g' }, panes.map((p) => p.el), screenBox), h('p', { class: 'lab' }, 'Console'), out))),
    show(s, i, list) {
      const p = list[i - 1];
      lines.forEach((l, j) => { const on = j + 1 === s.line; l.classList.toggle('on', on); on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
      const cur = lines[s.line - 1]; if (cur) src.scrollTop = Math.max(0, cur.offsetTop - src.clientHeight / 2);
      phases.forEach(([k, e]) => { const on = s.phase === k; e.classList.toggle('on', on); on ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'); });
      for (const { k, ul } of panes) {
        const old = [...(p?.[k] ?? [])], items = s[k].map((x) => { const at = old.indexOf(x); if (at >= 0) old.splice(at, 1); return h('li', { class: at < 0 && p ? 'new' : '' }, x); });
        ul.replaceChildren(...(k === 'stack' ? items.reverse() : items), ...(items.length ? [] : [h('li', { class: 'none' }, 'empty')]));
      }
      if (screenBox) { screen.textContent = s.screen || ' '; screen.classList.toggle('new', !!p && p.screen !== s.screen); }
      out.textContent = s.out.join('\n') || ' ';
    },
  };
  return player({ title: def.title, note: def.note, steps, view }).el;
}
export const css = `.evl-ph{list-style:none;display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 .7rem;padding:0;max-width:none}.evl-ph li{margin:0;padding:.2rem .6rem;border:1px solid var(--line);border-radius:4px;font-size:.8125rem;color:var(--dim)}.evl-ph li.on{background:var(--now-soft);color:var(--ink);border-color:var(--now)}.evl-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem .7rem;align-items:start}.evl-p{min-width:0}.evl-q{list-style:none;margin:0;padding:0}.evl-q li{margin:0 0 .25rem;padding:.15rem .5rem;border-radius:4px;background:var(--panel);font:.8125rem/1.5rem var(--mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.evl-q li.new,.evl-stack li:first-child:not(.none){background:var(--now);color:var(--now-ink)}.evl-q li.none{background:none;color:var(--dim);padding-left:0;font-family:inherit}.evl-s{margin:0;padding:.3rem .6rem;border:1px solid var(--line);border-radius:4px;min-height:2.2rem;overflow-wrap:anywhere}.evl-s.new{background:var(--now);color:var(--now-ink)}`;
