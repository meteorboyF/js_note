// Which variables stay alive after a call, and which function holds them. Every picture comes from a real run in the sandbox.
import { h } from '../ui.js';
import { runJS } from '../runner.js';
import { player } from './player.js';
import { instrument, toSteps } from './closuremodel.js';

const STATE = { running: 'running now', kept: 'returned, still alive', released: 'nothing holds it', none: 'not created yet' };
export function closures(def) {
  const box = h('div', { class: 'viz loading' }, h('p', { class: 'dim' }, 'Recording a real run…')), printed = [];
  runJS(instrument(def.code), { on: (d) => { if (d.k === 'log' || d.k === 'uncaught') printed.push(d.text); } }).promise.then(() => {
    const { steps } = toSteps(printed); if (!steps.length) throw new Error(printed[0] || 'nothing was recorded');
    steps.forEach((s, i) => { s.say = def.steps[i]?.[1] ?? ''; });
    const all = steps.at(-1).envs, lines = def.code.split('\n').map((l, i) => h('li', { 'data-n': i + 1 }, l || ' ')), src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines), cards = h('div', { class: 'closures-cards' }), out = h('pre', { class: 'mini-out' });
    const card = (last, s, prev) => {
      const e = s.envs.find((x) => x.n === last.n), was = prev?.envs.find((x) => x.n === last.n), state = e?.state ?? 'none', ended = !last.label.includes('()');
      return h('div', { class: `closures-card ${state}${e && was?.state !== state ? ' turned' : ''}` },
        h('p', { class: 'closures-top' }, h('b', {}, last.label), h('span', { class: 'closures-state' }, state === 'kept' && ended ? 'ended, still alive' : STATE[state])),
        h('dl', {}, last.vars.map(([k, , used]) => { const v = e?.vars.find((x) => x[0] === k), gone = e && (state === 'released' || (state === 'kept' && !used)), old = was?.vars.find((x) => x[0] === k);
          return h('div', { class: (gone ? 'gone' : '') + (v && !gone && old && old[1] !== v[1] ? ' new' : '') }, h('dt', {}, k), h('dd', {}, !e ? '\u00a0' : gone ? (state === 'released' ? 'can be removed' : 'not needed, can go') : v[1])); })),
        h('p', { class: 'closures-by' + (last.held.length > 2 ? ' two' : '') }, e?.held.length ? ['Held by ', e.held.map((x, i) => [i > 0 && ', ', h('code', {}, x)])] : '\u00a0'));
    };
    const view = { el: h('div', { class: 'stepper closures' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'Scopes used by inner functions'), cards, h('p', { class: 'lab' }, 'Console'), out)), show(s, i, list) {
      lines.forEach((l, j) => { const on = j + 1 === s.line; l.classList.toggle('on', on); on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
      const cur = lines[s.line - 1]; if (cur) src.scrollTop = Math.max(0, cur.offsetTop - src.clientHeight / 2);
      cards.replaceChildren(...(all.length ? all.map((e) => card(e, s, list[i - 1])) : [h('p', { class: 'dim small' }, 'None')])); out.textContent = s.out.join('\n') + '\n'.repeat(Math.max(0, list.at(-1).out.length - s.out.length)) || ' ';
    } };
    box.replaceWith(player({ title: def.title, note: def.note, steps, view }).el);
  }).catch((e) => box.replaceChildren(h('p', { class: 'verdict bad' }, 'This visualiser could not start: ' + e.message)));
  return box;
}
export const css = `.closures-cards{display:grid;gap:.5rem}.closures-card{border:1px solid var(--line);border-left:4px solid var(--line);border-radius:6px;padding:.4rem .7rem;min-width:0}.closures-card p{margin:0}.closures-card.running{border-color:var(--ink)}.closures-card.kept{border-color:var(--ok)}.closures-card.released{border-style:dashed}.closures-card.none{color:var(--dim)}.closures-top{display:grid;justify-items:start;font:.8125rem/1.6 var(--mono)}.closures-state{margin-left:-.35em;font-family:system-ui,sans-serif;color:var(--dim);border-radius:3px;padding:0 .35em}.closures-card.kept .closures-state{color:var(--ok)}.closures-card.turned .closures-state{background:var(--now);color:var(--now-ink)}.closures-card dl{margin:.2rem 0;font:.8125rem/1.6 var(--mono)}.closures-card dl div{display:flex;gap:.6rem;padding:0 .3rem;border-radius:3px}.closures-card dt{flex:none}.closures-card dd{margin:0;min-width:0;overflow-wrap:anywhere}.closures-card .new{background:var(--now);color:var(--now-ink)}.closures-card .gone{color:var(--dim)}.closures-card .gone dt{text-decoration:line-through}.closures-by{font-size:.8125rem;line-height:1.6;min-height:1.6em}.closures-by.two{min-height:3.2em}.closures-by code{font-size:.8125rem}`;
