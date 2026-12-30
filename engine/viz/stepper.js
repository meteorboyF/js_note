// Line stepper: code with a highlighted current line, the call stack, variables and console.
// Every state comes from a real run of the code in the sandbox.
import { h } from '../ui.js';
import { runJS } from '../runner.js';
import { traceLines } from '../instrument.js';
import { player } from './player.js';

export async function record(code, mem = false, wait = 0) {
  let trace = [], cut = false; const logs = []; let crash = null;
  let inst; try { inst = traceLines(code); } catch (e) { throw new Error(`Syntax error on line ${e.loc?.line ?? '?'}: ${e.message.replace(/ \(\d+:\d+\)$/, '')}`); }
  await runJS(inst, { traced: mem ? 'mem' : true, total: 3000, wait, on: (d) => { if (d.k === 'trace') { trace = d.data; cut = !!d.cut; } else if (d.k === 'log' && d.level !== 'note') logs.push(d.text); else if (d.k === 'log') crash = d.text; else if (d.k === 'uncaught') { logs.push(d.text); crash = d.text; } } }).promise;
  if (!trace.length) throw new Error(crash || 'There is nothing to step through. Add at least one statement.');
  const steps = trace.map((s) => ({ ...s, out: logs.slice(0, s.logs) }));
  const last = steps[steps.length - 1]; steps.push({ line: null, heap: last.heap, stack: [last.stack[0]], out: logs, end: true, crash, cut });
  return steps;
}
const short = (v) => v.replace(/\n\s+at .*?( \{)?(?=\n|$)/g, '$1'); // an error shows its message here, not its stack trace
const diff = (a, b) => { // variables that changed in the same frame since the previous step
  if (!a || a.stack.length !== b.stack.length) return []; const x = a.stack[a.stack.length - 1].vars, y = b.stack[b.stack.length - 1].vars;
  return Object.keys(y).filter((k) => x[k] !== y[k] && !(x[k] === undefined && y[k][0] === '<')).map((k) => `\`${k}\` is now ${short(y[k])}`.replaceAll('`', ''));
};
export const autoSay = (s, prev) => {
  if (s.cut) return 'Recording stopped here, because this program has too many steps to show. The program itself ran on. The console shows everything it printed.' + (s.crash ? ' ' + s.crash : '');
  if (s.end) return s.crash ? 'The program stopped: ' + s.crash : 'The program has finished.';
  const f = s.stack[s.stack.length - 1].name, parts = [];
  if (prev && s.stack.length > prev.stack.length) parts.push(`${f}() was called, so a new frame is on the stack.`);
  else if (prev && s.stack.length < prev.stack.length) parts.push(`${prev.stack[prev.stack.length - 1].name}() returned, so its frame is gone.`);
  const d = diff(prev, s); if (d.length) parts.push(d.join(', ') + '.'); parts.push(`Paused before line ${s.line}.`); return parts.join(' ');
};
/** Names on one side, objects on the other. The same number means the same object. */
export function memoryView(code) {
  const base = stepperView(code), side = base.el.querySelector('.side'), names = h('div', { class: 'frames' }), heap = h('div', { class: 'heap' }), out = h('pre', { class: 'mini-out' }), seen = {};
  side.replaceChildren(h('p', { class: 'lab' }, 'Names'), names, h('p', { class: 'lab' }, 'Objects'), heap, h('p', { class: 'lab' }, 'Console'), out);
  const chip = (c) => (c.ref ? h('span', { class: 'ref r' + (c.ref % 6) }, '→ #' + c.ref) : h('span', {}, c.v));
  return { el: base.el, show(s, i, list) {
    base.show(s, i, list); const prev = list[i - 1];
    names.replaceChildren(...s.stack.map((f, d) => h('div', { class: 'frame' }, h('p', { class: 'fn' }, f.name === 'global' ? 'global' : f.name + '()'), h('dl', {}, Object.entries(f.vars).map(([k, v]) => h('div', { class: prev && prev.stack.length === s.stack.length && JSON.stringify(prev.stack[d]?.cells?.[k]) !== JSON.stringify(f.cells?.[k]) ? 'new' : '' }, h('dt', {}, k), h('dd', {}, f.cells?.[k] ? chip(f.cells[k]) : h('span', { class: 'dim' }, v))))))).reverse());
    for (let j = 0; j <= i; j++) for (const [id, o] of Object.entries(list[j].heap || {})) seen[id] = o;
    const upTo = new Set(list.slice(0, i + 1).flatMap((x) => Object.keys(x.heap || {})));
    heap.replaceChildren(...[...upTo].map((id) => { const o = s.heap?.[id] || seen[id], lost = !s.heap?.[id], was = prev?.heap?.[id]; return h('div', { class: 'obj' + (lost ? ' lost' : '') + (!lost && was && JSON.stringify(was) !== JSON.stringify(o) ? ' changed' : '') }, h('p', {}, h('span', { class: 'ref r' + (id % 6) }, '#' + id), ' ', o.kind, lost && h('span', { class: 'dim' }, ' (no name reaches it)')), h('dl', {}, o.rows.map(([k, c]) => h('div', {}, h('dt', {}, k), h('dd', {}, chip(c)))))); }), ...(upTo.size ? [] : [h('p', { class: 'dim small' }, 'None yet')]));
    out.textContent = s.out.join('\n') || ' ';
  } };
}
export function stepperView(code) {
  const lines = code.split('\n').map((l, i) => h('li', { 'data-n': i + 1 }, l || ' ')), src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }, lines);
  const stack = h('div', { class: 'frames' }), out = h('pre', { class: 'mini-out' });
  return { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'Call stack, newest on top'), stack, h('p', { class: 'lab' }, 'Console'), out)),
    show(s, i, list) {
      lines.forEach((l, j) => { const on = j + 1 === s.line; l.classList.toggle('on', on); on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
      const cur = lines[s.line - 1]; if (cur) { const d = cur.offsetTop - src.clientHeight / 2; src.scrollTop = Math.max(0, d); }
      const p = list[i - 1], same = p && p.stack.length === s.stack.length;
      stack.replaceChildren(...s.stack.map((f, d) => h('div', { class: 'frame' + (d === s.stack.length - 1 ? ' top' : '') }, h('p', { class: 'fn' }, f.name === 'global' ? 'global' : f.name + '()'),
        h('dl', {}, Object.entries(f.vars).map(([k, v]) => h('div', { class: same && p.stack[d]?.vars[k] !== v ? 'new' : '' }, h('dt', {}, k), h('dd', { class: v[0] === '<' ? 'dim' : '' }, short(v))))), !Object.keys(f.vars).length && h('p', { class: 'dim small' }, 'No variables'))).reverse());
      out.textContent = s.out.join('\n') || ' ';
    } };
}
export async function liveStepper(code, wait = 0) {
  try { const steps = await record(code, false, wait); steps.forEach((s, i) => { s.say = autoSay(s, steps[i - 1]); });
    return player({ title: 'Step through your code', steps, view: stepperView(code), note: /\b(async|await|setTimeout|then)\b/.test(code) ? 'This shows lines in the order they ran. Waiting time and queues are not drawn here.' : null }).el; }
  catch (e) { return h('p', { class: 'verdict bad', role: 'alert' }, 'Cannot step through this code. ' + e.message); }
}
/** A prepared program: `say` texts are matched to real steps, and the check script verifies the lines. */
export function stepper(def) {
  const box = h('div', { class: 'viz loading' }, h('p', { class: 'dim' }, 'Recording a real run…'));
  const mem = def.type === 'memory';
  record(def.code, mem).then((steps) => { steps.forEach((s, i) => { s.say = def.steps[i]?.[1] ?? autoSay(s, steps[i - 1]); }); box.replaceWith(player({ title: def.title, note: def.note, steps, view: mem ? memoryView(def.code) : stepperView(def.code) }).el); })
    .catch((e) => box.replaceChildren(h('p', { class: 'verdict bad' }, 'This visualiser could not start: ' + e.message)));
  return box;
}
