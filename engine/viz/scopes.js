// Execution contexts, environments and name lookup, step by step. The definition format is documented at the top of scopesmodel.js.
import { h } from '../ui.js';
import { player } from './player.js';
import { picture } from './scopesmodel.js';

const PHASE = { create: 'Creation phase', run: 'Execution phase', wait: 'Waiting', end: 'Finished' };
const HIT = { next: 'not here', found: 'found', tdz: 'found, but not initialised', none: 'not here, end of the chain' };
export function scopes(def) {
  const pics = picture(def), lines = def.code.split('\n').map((l, i) => h('li', { 'data-n': i + 1 }, l || ' ')), src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines);
  const phase = h('p', { class: 'scopes-phase' }), stack = h('ol', { class: 'scopes-stack' }), chain = h('div', {}), rest = h('div', {}), out = h('pre', { class: 'mini-out' });
  const side = h('div', { class: 'side' }, phase, h('p', { class: 'lab' }, 'Call stack, newest on top'), stack, h('p', { class: 'lab' }, 'Scope chain: current environment first'), chain, rest, h('p', { class: 'lab' }, 'Console'), out);
  const card = (s, id, prev, linked) => {
    const e = s.envs.find((x) => x.id === id), was = prev?.envs.find((x) => x.id === id), look = s.look?.id === id ? s.look : null;
    const row = (r) => { const o = was?.rows.find((x) => x.k === r.k), here = look?.name === r.k; return h('div', { class: (o && (o.v !== r.v || o.state !== r.state) ? 'scopes-new ' : '') + (here ? 'scopes-hit' : '') }, h('dt', {}, r.k, h('span', { class: 'scopes-kind' }, r.kind === 'this' || r.to !== null ? '' : r.kind)), h('dd', { class: 'scopes-' + r.state }, r.v, r.to !== null && h('span', { class: 'scopes-kind' }, `created in #${r.to}`))); };
    return h('div', { class: 'scopes-env' + (look ? ' scopes-look scopes-' + look.hit : '') + (s.fresh === id ? ' scopes-fresh' : '') },
      h('p', { class: 'scopes-name' }, h('b', {}, `#${id}`), ' ', e.label, look && h('span', { class: 'scopes-badge' }, `${look.name}: ${HIT[look.hit]}`)),
      e.rows.length > 0 ? h('dl', {}, e.rows.map(row)) : h('p', { class: 'scopes-none' }, e.kind === 'object' ? 'Only built-in names' : 'No names'),
      h('p', { class: 'scopes-out' }, e.outer === null ? 'outer: null' : linked ? `outer: #${e.outer} ↓` : `outer: #${e.outer}`));
  };
  let at = 0; const draw = (i) => {
    const s = pics[i], prev = pics[i - 1]; lines.forEach((l, j) => { const on = j + 1 === s.line; l.classList.toggle('on', on); on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
    phase.textContent = s.phase === 'look' ? `Looking for ${s.look.name}` : PHASE[s.phase]; phase.dataset.phase = s.phase;
    stack.replaceChildren(...(s.stack.length ? s.stack.map((c, d) => h('li', { class: d === s.stack.length - 1 ? 'scopes-top' : '' }, c.name, h('span', { class: 'scopes-kind' }, `in #${c.env}`))).reverse() : [h('li', { class: 'scopes-none' }, 'Empty')]));
    const ids = s.chain, others = s.envs.filter((e) => !ids.includes(e.id));
    chain.replaceChildren(...(ids.length ? ids.map((id) => card(s, id, prev, true)) : [h('p', { class: 'scopes-none' }, 'No code is running')]));
    rest.replaceChildren(...(others.length ? [h('p', { class: 'lab' }, 'Not in this chain, but still in use'), ...others.map((e) => card(s, e.id, prev, false))] : []));
    out.textContent = s.out.join('\n') || ' ';
  };
  const view = { el: h('div', { class: 'stepper' }, src, side), show(s, i) { at = i; draw(i); const cur = lines[pics[i].line - 1]; if (cur) src.scrollTop = Math.max(0, cur.offsetTop - src.clientHeight / 2); } };
  // The tallest step sets the height, so that the buttons below never move.
  let width = 0; new ResizeObserver(() => { const w = side.clientWidth; if (!w || w === width) return; width = w; side.style.minHeight = ''; let max = 0; pics.forEach((p, i) => { draw(i); max = Math.max(max, side.scrollHeight); }); side.style.minHeight = max + 'px'; draw(at); }).observe(side);
  return player({ title: def.title, note: def.note, steps: pics, view }).el;
}
export const css = `.scopes-phase{display:inline-block;margin:0 0 .3rem;padding:.1rem .55rem;border-radius:4px;border:1px solid var(--line);font-size:.8125rem;font-weight:600}.scopes-phase[data-phase=run]{background:var(--now);border-color:var(--now);color:var(--now-ink)}.scopes-phase[data-phase=create]{border-style:dashed;border-color:var(--ink)}.scopes-phase[data-phase=look]{border-color:var(--link);color:var(--link)}
.scopes-stack{list-style:none;margin:0 0 .5rem;padding:0;display:grid;gap:.2rem;font:.8125rem/1.6 var(--mono)}.scopes-stack li{margin:0;padding:.05rem .6rem;border:1px solid var(--line);border-radius:4px}.scopes-stack .scopes-top{border-color:var(--ink);font-weight:600}
.scopes-env{border:1px solid var(--line);border-radius:6px;padding:.3rem .6rem;margin:0 0 .35rem;min-width:0}.scopes-env p{margin:0}.scopes-fresh{border:1px dashed var(--ink)}.scopes-name{font-size:.8125rem}.scopes-out{font:.75rem/1.5 var(--mono);color:var(--dim)}.scopes-none{color:var(--dim);font-size:.8125rem;margin:.1rem 0}
.scopes-env dl{margin:.1rem 0;font:.8125rem/1.6 var(--mono)}.scopes-env dl div{display:flex;flex-wrap:wrap;gap:0 .6rem;padding:0 .3rem;border-radius:3px}.scopes-env dt{flex:none}.scopes-env dd{margin:0;min-width:0;overflow-wrap:anywhere}.scopes-kind{margin-left:.45rem;color:var(--dim);font-size:.75rem;font-weight:400}.scopes-tdz{color:var(--bad)}.scopes-undefined{color:var(--dim)}.scopes-env .scopes-new{background:var(--now-soft)}
.scopes-look{border-color:var(--link);box-shadow:inset 0 0 0 1px var(--link)}.scopes-badge{float:right;color:var(--link);font-weight:600}.scopes-look.scopes-tdz,.scopes-look.scopes-none{border-color:var(--bad);box-shadow:inset 0 0 0 1px var(--bad);color:inherit;margin:0 0 .35rem;font-size:inherit}.scopes-look.scopes-tdz .scopes-badge,.scopes-look.scopes-none .scopes-badge{color:var(--bad)}.scopes-look.scopes-found{border-color:var(--ok);box-shadow:inset 0 0 0 1px var(--ok)}.scopes-look.scopes-found .scopes-badge{color:var(--ok)}.scopes-hit{outline:1px solid currentColor}`;
