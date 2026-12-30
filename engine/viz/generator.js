// A generator pausing and resuming, with the value that goes in and the value that comes out. Recorded from a real run.
import { h } from '../ui.js';
import { player } from './player.js';
import { record } from './stepper.js';
import { states } from './generatormodel.js';
const NAMES = { none: 'does not exist yet', new: 'created, no line has run', running: 'running', paused: 'paused', finished: 'finished' };
export function generatorView(def) {
  const lines = def.code.split('\n').map((l, i) => h('li', { 'data-n': i + 1, class: i + 1 >= def.gen[0] && i + 1 <= def.gen[1] ? 'gen-in' : '' }, l || ' '));
  const src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines), badge = h('b', { class: 'gen-st' }), vars = h('dl', {}), inn = h('code', {}), out = h('code', {}), con = h('pre', { class: 'mini-out gen-con' });
  const row = (label, el, cls) => h('div', { class: 'gen-way ' + cls }, h('span', {}, label), el);
  return { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'The generator'), h('div', { class: 'gen-box' }, badge, vars), row('In →', inn, 'to'), row('← Out', out, 'from'), h('p', { class: 'lab' }, 'Console'), con)),
    show(s, i, list) {
      lines.forEach((l, j) => { const n = j + 1, on = n === s.line, held = s.gen.state === 'paused' && n === s.gen.at; l.classList.toggle('on', on); l.classList.toggle('gen-held', held); l.title = held ? 'The generator is paused here' : ''; on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
      const cur = lines[s.line - 1], centre = () => { src.scrollTop = Math.max(0, cur.offsetTop - src.clientHeight / 2); }; if (cur) src.isConnected ? centre() : requestAnimationFrame(centre); // the first step is drawn before the view is in the page
      badge.textContent = NAMES[s.gen.state] + (s.gen.at ? ` in line ${s.gen.at}` : ''); badge.className = 'gen-st ' + s.gen.state;
      const old = list[i - 1]?.gen.vars || {}, v = Object.entries(s.gen.vars);
      vars.replaceChildren(...(v.length ? v.map(([k, x]) => h('div', { class: s.inGen && old[k] !== x ? 'new' : '' }, h('dt', {}, k), h('dd', { class: x[0] === '<' ? 'dim' : '' }, x.split('\n')[0]))) : [h('div', { class: 'dim' }, 'No variables seen yet')]));
      inn.textContent = s.sent ? `${s.sent.how}(${s.sent.arg})` : 'nothing yet'; inn.parentNode.classList.toggle('live', !!s.sent && s.got === null);
      out.textContent = s.got ?? (s.sent ? 'waiting' : 'nothing yet'); out.parentNode.classList.toggle('live', s.got !== null);
      con.textContent = s.out.join('\n') || ' '; con.scrollTop = con.scrollHeight;
    } };
}
export function generator(def) {
  const box = h('div', { class: 'viz loading' }, h('p', { class: 'dim' }, 'Recording a real run…'));
  record(def.code).then((t) => { const steps = states(def, t); steps.forEach((s, i) => { s.say = def.steps[i]?.[1] ?? ''; }); box.replaceWith(player({ title: def.title, note: def.note, steps, view: generatorView(def) }).el); })
    .catch((e) => box.replaceChildren(h('p', { class: 'verdict bad' }, 'This visualiser could not start: ' + e.message)));
  return box;
}
export const css = `.gen-con{height:7.4rem;box-sizing:border-box}.src li.gen-in:not(.on){background:light-dark(#e9effc,#1c2740)}.src li.gen-held{outline:2px dashed var(--ink);outline-offset:-2px}.gen-box{border:1px solid var(--ink);border-radius:6px;padding:.4rem .7rem;font:.8125rem/1.6 var(--mono);min-height:7.2rem}.gen-box dl{margin:.3rem 0 0}.gen-box dl div{display:flex;gap:.6rem;padding:0 .3rem;border-radius:3px}.gen-box dd{margin:0;min-width:0;overflow-wrap:anywhere}.gen-box .new{background:var(--now-soft)}.gen-st{border-radius:4px;padding:.1em .45em;border:1px solid var(--line)}.gen-st.running{background:var(--now);color:var(--now-ink);border-color:var(--now)}.gen-st.paused{border:1px dashed var(--ink)}.gen-way{display:grid;grid-template-columns:4rem minmax(0,1fr);gap:.4rem;align-items:center;margin:.4rem 0;padding:.35rem .5rem;border-radius:6px;background:var(--panel);font-size:.8125rem;min-height:3.2rem}.gen-way span{font-weight:600}.gen-way code{background:none;padding:0;overflow-wrap:anywhere}.gen-way.live{background:var(--now-soft)}`;
