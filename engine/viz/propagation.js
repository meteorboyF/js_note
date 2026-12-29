// Nested boxes to click. Shows which listener runs in which phase, with target and currentTarget.
import { h } from '../ui.js';
import { player } from './player.js';
import { simulate, codeOf, PHASES } from './propagationmodel.js';
export function propagation(def) {
  const o = { boxes: ['card', 'row', 'button'], target: 'button', capture: true, bubbles: true, stop: '', how: 'stopPropagation', ...def.start };
  let sim, items = [], p = null;
  const src = h('ol', { class: 'src prop-src', tabIndex: 0, 'aria-label': 'The listeners' }), tag = {}, box = {}, pick = {};
  const nest = (i) => {
    const b = o.boxes[i]; tag[b] = h('span', { class: 'prop-tag' });
    pick[b] = h('button', { type: 'button', class: 'prop-pick', 'aria-label': `Send an event to ${b}` }, b);
    return (box[b] = h('div', { class: 'prop-box', onclick: (e) => { e.stopPropagation(); o.target = b; restart(); } }, h('div', { class: 'prop-head' }, pick[b], tag[b]), i + 1 < o.boxes.length && nest(i + 1)));
  };
  const boxes = nest(0), info = h('dl', { class: 'prop-info' });
  const steps = () => {
    sim = simulate(o);
    const first = { say: `${o.bubbles ? `You click on ${o.target}` : `The code sends a "ping" event to ${o.target}. It does not bubble`}. First, the browser fixes the path: ${sim.path.join(', ')}.`, run: -1 };
    const mid = sim.runs.map((r, i) => {
      const where = r.phase === 2 ? `The event is at its target, ${r.box}` : r.phase === 1 ? `Capturing: the event goes down and is at ${r.box}` : `Bubbling: the event goes up and is at ${r.box}`;
      return { run: i, say: `${where}. ${r.id} runs.${r.id === o.stop ? ` It calls ${o.how}().` : ''}` };
    });
    const last = { run: sim.runs.length, say: sim.stopped ? (sim.skipped.length ? `The event was stopped. These did not run: ${sim.skipped.map((l) => l.id).join(', ')}.` : 'The event was stopped, but no other listener was waiting.') : sim.skipped.length ? `Finished. This event does not bubble, so these did not run: ${sim.skipped.map((l) => l.id).join(', ')}.` : 'Finished. Every listener on the path has run. Now the default action of the browser would follow.' };
    return [first, ...mid, last];
  };
  const draw = () => { items = sim.all.map((l) => h('li', {}, codeOf(o, l), l.id === o.stop && h('span', { class: 'prop-stop' }, ` // calls e.${o.how}()`))); src.replaceChildren(...items); };
  const show = (s) => {
    const r = sim.runs[s.run], end = s.run === sim.runs.length;
    sim.all.forEach((l, i) => {
      const at = sim.runs.findIndex((x) => x.id === l.id), done = at >= 0 && at <= s.run;
      items[i].dataset.n = done ? at + 1 : end ? '–' : '·'; items[i].classList.toggle('on', !!r && at === s.run); items[i].classList.toggle('prop-off', end && at < 0);
      r && at === s.run ? items[i].setAttribute('aria-current', 'step') : items[i].removeAttribute('aria-current');
    });
    const on = items.findIndex((x) => x.classList.contains('on')); if (on >= 0) src.scrollTop = Math.max(0, items[on].offsetTop - src.clientHeight / 2);
    for (const b of o.boxes) { const now = r?.box === b, t = o.target === b; box[b].classList.toggle('prop-now', now); box[b].classList.toggle('prop-target', t); pick[b].setAttribute('aria-pressed', String(t)); tag[b].textContent = [t && 'target', now && 'currentTarget'].filter(Boolean).join(', '); }
    const rows = [['listener', r ? r.id : 'none'], ['eventPhase', r ? `${r.phase} (${PHASES[r.phase]})` : 'none'], ['target', o.target], ['currentTarget', r ? r.box : 'null']];
    info.replaceChildren(...rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
  };
  const restart = () => { const s = steps(); draw(); p.set(s); };
  const stop = h('select', { onchange: () => { o.stop = stop.value; restart(); } });
  const fill = () => { const ids = simulate(o).all.map((l) => l.id); if (!ids.includes(o.stop)) o.stop = ''; stop.replaceChildren(h('option', { value: '' }, 'none'), ...ids.map((x) => h('option', { value: x, selected: x === o.stop }, x))); };
  const check = (label, key) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: o[key], onchange: (e) => { o[key] = e.target.checked; fill(); restart(); } }), h('span', {}, label));
  const how = h('select', { onchange: () => { o.how = how.value; restart(); } }, ['stopPropagation', 'stopImmediatePropagation'].map((x) => h('option', { value: x, selected: x === o.how }, x)));
  fill();
  const controls = h('div', { class: 'row ctl' }, check('Capture listeners', 'capture'), check('Event bubbles', 'bubbles'), h('label', {}, h('span', {}, 'Listener that stops it'), stop), h('label', {}, h('span', {}, 'It calls'), how));
  const first = steps(); draw();
  p = player({ title: def.title, note: def.note, steps: first, controls, view: { el: h('div', { class: 'prop' }, h('div', { class: 'prop-top' }, h('div', {}, h('p', { class: 'lab' }, 'Click a box, or choose its name'), boxes), h('div', {}, h('p', { class: 'lab' }, 'The event object now'), info)), h('p', { class: 'lab' }, 'Listeners, with the order in which they ran'), src), show } });
  return p.el;
}
export const css = `.prop-top{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:1rem}.prop-box{border:2px solid var(--line);border-radius:6px;padding:.5rem .7rem .7rem;background:var(--bg);cursor:pointer}.prop-box:hover{border-color:var(--dim)}.prop-head{display:flex;flex-wrap:wrap;gap:.2rem .6rem;align-items:center}.prop-pick{min-height:36px;min-width:4.4rem;padding:.1rem .6rem;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);font:600 .875rem var(--mono);cursor:pointer;text-align:left}.prop-tag{font:.75rem/1.4 var(--mono)}.prop-box .prop-box{margin-top:.5rem}.prop-target{border-color:var(--ink)}.prop-now{background:var(--now);color:var(--now-ink)}.prop-now>.prop-head .prop-pick{border-color:var(--now-ink)}.prop-now .prop-box:not(.prop-now){color:var(--ink)}.prop-info{margin:0;font:.8125rem/1.7 var(--mono)}.prop-info div{display:flex;flex-wrap:wrap;gap:0 .6rem;border-bottom:1px solid var(--line);padding:.2rem 0}.prop-info dt{color:var(--dim);min-width:7.2rem}.prop-info dd{margin:0}.prop-src{min-height:15rem;max-height:18rem}.prop-off{opacity:.65;text-decoration:line-through}.prop-stop{font-weight:600}
@media(max-width:600px){.prop-top{grid-template-columns:minmax(0,1fr);gap:.4rem}.prop-src{min-height:18rem;max-height:18rem;font-size:.8125rem}.prop-src li{white-space:pre-wrap;overflow-wrap:anywhere;min-width:0;padding-left:2.2rem;text-indent:-2.2rem}.prop-src li::before{text-indent:0}.viz:has(.prop) .say{min-height:8em}}`;
