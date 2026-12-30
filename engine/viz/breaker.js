// The states of a circuit breaker, and what happens to each call on a time line.
import { h } from '../ui.js';
import { player } from './player.js';
import { play } from './breakermodel.js';
const S = (t, a, ...k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); Object.entries(a).forEach(([x, v]) => e.setAttribute(x, v)); e.append(...k); return e; };
const BOX = { closed: [62, 26], open: [278, 26], 'half-open': [170, 150] }, HELP = { closed: 'calls go through', open: 'calls are refused', 'half-open': 'one test call' };
const EDGES = [['closed', 'open', 'M118 26H214', 'limit', 166, 18], ['open', 'half-open', 'M308 52C308 110 282 144 234 150', 'wait is over', 254, 114], ['half-open', 'open', 'M190 124C194 92 208 70 238 56', 'test fails', 186, 88], ['half-open', 'closed', 'M106 150C62 144 36 110 36 56', 'test works', 48, 98]];
export function breaker(def) {
  const { steps } = play(def), end = Math.max(...def.calls.map((c) => c.t)) * 1.06, X = (t) => 12 + (t / end) * 316;
  const pic = S('svg', { viewBox: '0 0 340 180', role: 'img', class: 'breaker-pic' }), line = S('svg', { viewBox: '0 0 340 62', role: 'img', class: 'breaker-pic' }), info = h('dl', { class: 'breaker-info' }), log = h('ol', { class: 'breaker-log' });
  log.style.minHeight = `${def.calls.length * 1.6}em`;
  const view = { el: h('div', { class: 'breaker-all' }, h('div', {}, pic, info), h('div', {}, h('p', { class: 'breaker-lab' }, 'Calls over time'), line, log)), show(s, i, all) {
    const was = i ? all[i - 1].state : s.state;
    pic.replaceChildren(S('defs', {}, S('marker', { id: 'breaker-tip', viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 9, markerHeight: 9, markerUnits: 'userSpaceOnUse', orient: 'auto' }, S('path', { d: 'M0 0L8 4L0 8z', class: 'breaker-tip' }))),
      ...EDGES.flatMap(([a, b, d, label, x, y]) => { const on = a === was && b === s.state; return [S('path', { d, class: 'breaker-edge' + (on ? ' breaker-on' : ''), 'marker-end': 'url(#breaker-tip)' }), S('text', { x, y, class: 'breaker-label' + (on ? ' breaker-bold' : '') }, label)]; }),
      ...Object.entries(BOX).map(([k, [x, y]]) => S('g', { class: 'breaker-state' + (k === s.state ? ' breaker-now' : '') }, S('rect', { x: x - 56, y: y - 22, width: 112, height: 46, rx: 6 }), S('text', { x, y: y - 3, class: 'breaker-bold' }, k), S('text', { x, y: y + 13, class: 'breaker-help' }, HELP[k]))));
    pic.setAttribute('aria-label', `The state is ${s.state}`);
    line.replaceChildren(S('path', { d: 'M8 34H332', class: 'breaker-edge' }), ...(s.openUntil ? [S('rect', { x: X(s.openUntil - def.wait), y: 26, width: Math.max(0, Math.min(332, X(s.openUntil)) - X(s.openUntil - def.wait)), height: 16, class: 'breaker-wait' })] : []),
      ...s.calls.map((c, j) => S('g', { class: 'breaker-' + c.result }, S('circle', { cx: X(c.t), cy: 34, r: 8 }), S('text', { x: X(c.t), y: 38 }, { ok: '✓', failed: '✕', refused: '–' }[c.result]), S('text', { x: X(c.t), y: j % 2 ? 58 : 16, class: 'breaker-help' }, String(c.t)))));
    line.setAttribute('aria-label', s.calls.map((c) => `${c.t} ms ${c.result}`).join(', ') || 'No calls yet');
    info.replaceChildren(...[['Failures in a row', `${s.failures} of ${def.limit}`], ['Open until', s.openUntil ? s.openUntil + ' ms' : 'not open']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    log.replaceChildren(...s.calls.map((c, j) => h('li', { class: j === s.calls.length - 1 && i && all[i - 1].calls.length < s.calls.length ? 'breaker-new' : '' }, `${c.t} ms: ${{ ok: 'answered', failed: 'failed', refused: 'refused, service not called' }[c.result]}`)));
  } };
  return player({ title: def.title, note: def.note, steps, view }).el;
}
export const css = `.breaker-all{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem;margin-top:.8rem}@media(max-width:600px){.breaker-all{grid-template-columns:minmax(0,1fr)}}.breaker-pic{display:block;width:100%;max-width:440px;margin:0 auto}.breaker-pic text{text-anchor:middle;fill:var(--ink);font:12px var(--mono)}.breaker-pic .breaker-bold{font-weight:700}.breaker-pic .breaker-help{font-size:10.5px}.breaker-pic .breaker-label{font-size:11px;stroke:var(--bg);stroke-width:5;paint-order:stroke}
.breaker-state rect{fill:var(--panel);stroke:var(--line);stroke-width:1.5}.breaker-now rect{fill:var(--now)}.breaker-pic .breaker-now text{fill:var(--now-ink)}.breaker-edge{fill:none;stroke:var(--dim);stroke-width:1.5}.breaker-on{stroke:var(--ink);stroke-width:3}.breaker-tip{fill:var(--dim)}.breaker-wait{fill:var(--now-soft);stroke:var(--now)}
.breaker-ok circle{fill:var(--ok)}.breaker-failed circle{fill:var(--bad)}.breaker-refused circle{fill:var(--bg);stroke:var(--ink);stroke-width:2}.breaker-pic .breaker-ok text:not(.breaker-help),.breaker-pic .breaker-failed text:not(.breaker-help){fill:var(--bg);font-weight:700}
.breaker-info{margin:.6rem 0 0;font:.8125rem/1.6 var(--mono)}.breaker-info div{display:flex;gap:.6rem}.breaker-info dt{color:var(--dim)}.breaker-info dd{margin:0}.breaker-lab{margin:0 0 .2rem;font-size:.8125rem;color:var(--dim)}.breaker-log{margin:.6rem 0 0;padding-left:1.6rem;font:.8125rem/1.6 var(--mono)}.breaker-log li{margin:0}.breaker-new{background:var(--now-soft)}@media(max-width:600px){.viz:has(.breaker-pic) .say{min-height:6.7em}}`;
