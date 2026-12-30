// Shows how a backtracking matcher tries a pattern against a text. The matcher is a small model (regexmodel.js), checked against the real engine.
import { h } from '../ui.js';
import { player } from './player.js';
import { match, MAX_TEXT } from './regexmodel.js';
const seen = (c) => ({ ' ': '␣', '\n': '↵', '\t': '⇥' }[c] ?? c);
export function regex(def) {
  let pat = def.presets[0][0], text = def.presets[0][1], run = match(pat, text);
  const pr = h('code', { class: 'rx-pat' }), tr = h('div', { class: 'rx-text', tabIndex: 0, 'aria-label': 'Text' }), groups = h('dl', { class: 'rx-g' }), count = h('p', { class: 'rx-n num' }), verdict = h('span', { class: 'rx-v' });
  const view = { el: h('div', { class: 'rx' }, h('div', {}, h('p', { class: 'lab' }, 'Pattern'), pr), h('div', {}, h('p', { class: 'lab' }, 'Text'), tr), h('p', { class: 'rx-line' }, verdict, count), h('div', {}, h('p', { class: 'lab' }, 'Groups so far'), groups)), show(s) {
    const end = s.kind === 'found' || s.kind === 'none' || s.kind === 'cut';
    pr.replaceChildren(...[...Array(pat.length).keys()].map((k) => h('span', { class: !end && k >= s.a && k < s.b ? 'on ' + s.kind : '' }, pat[k])));
    tr.replaceChildren(...[...Array(text.length + 1).keys()].map((k) => h('span', { class: (k >= s.start && k < s.i && s.kind !== 'none' && s.kind !== 'cut' ? 'in ' : '') + (k === s.i && !end ? 'on ' + s.kind : '') }, h('small', {}, k), h('code', {}, k < text.length ? seen(text[k]) : 'end'))));
    const cur = tr.children[s.i]; if (cur) tr.scrollLeft = Math.max(0, cur.offsetLeft - tr.clientWidth / 2);
    verdict.textContent = { yes: 'fits', no: 'does not fit', back: 'go back', start: 'start', found: 'match', none: 'no match', cut: 'stopped' }[s.kind]; verdict.className = 'rx-v ' + s.kind;
    count.textContent = `${s.tries} comparisons, went back ${s.backs} times`;
    groups.replaceChildren(...(run.groups ? [...Array(run.groups).keys()].map((g) => { const c = s.caps[g + 1]; return h('div', {}, h('dt', {}, g + 1 + (run.names[g + 1] ? ` (${run.names[g + 1]})` : '')), h('dd', { class: c ? '' : 'dim' }, c ? JSON.stringify(text.slice(c[0], c[1])) : 'undefined')); }) : [h('div', { class: 'dim' }, 'This pattern has no groups')]));
  } };
  const field = (label, v, max) => h('input', { type: 'text', value: v, maxLength: max, spellcheck: false, autocapitalize: 'off', 'aria-label': label, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } } });
  const a = field('Pattern', pat, 60), b = field('Text', text, MAX_TEXT), msg = h('p', { class: 'verdict bad', hidden: true, role: 'alert' });
  const go = () => { try { const r = match(a.value, b.value); pat = a.value; text = b.value; run = r; msg.hidden = true; p.set(r.steps); } catch (e) { msg.hidden = false; msg.textContent = e.message; } };
  const sel = h('select', { onchange: () => { [a.value, b.value] = def.presets[+sel.value]; go(); } }, def.presets.map(([x, t, name], i) => h('option', { value: i }, name || `${x} on "${t}"`)));
  const controls = h('div', { class: 'rx-ctl' }, h('div', { class: 'row ctl' }, h('label', { class: 'grow1' }, h('span', {}, 'Examples'), sel)), h('div', { class: 'row ctl' }, h('label', { class: 'grow1' }, h('span', {}, 'Pattern (no slashes, no flags)'), a), h('label', { class: 'grow1' }, h('span', {}, 'Text'), b), h('button', { type: 'button', class: 'btn', onclick: go }, 'Use it')), msg);
  const p = player({ title: def.title, note: def.note, steps: run.steps, view, controls }); return p.el;
}
export const css = `.rx-ctl{display:grid;gap:.6rem}.rx-ctl .row{margin:0}.rx-ctl label{grid-template-columns:minmax(0,1fr)}.rx{display:grid;gap:.5rem;margin-top:.8rem;min-height:19rem;align-content:start}.rx>div{min-width:0}.rx-pat{display:block;background:var(--panel);border-radius:6px;padding:.5rem .7rem;font-size:1.06rem;overflow-x:auto;white-space:pre}.rx .on{background:var(--now);color:var(--now-ink)}.rx .on.no{background:var(--bad);color:var(--bg)}.rx .on.back{background:none;color:inherit;box-shadow:inset 0 0 0 2px var(--ink)}.rx-text{display:flex;overflow-x:auto;padding-bottom:.4rem;position:relative}.rx-text span{flex:none;min-width:1.9rem;border:1px solid var(--line);border-right-width:0;display:grid;text-align:center;padding:.1rem .15rem}.rx-text span:last-child{border-right-width:1px;border-style:dashed}.rx-text small{color:var(--dim);font-size:.6875rem}.rx-text .on small{color:inherit}.rx-text code{background:none;padding:0}.rx-text .in{background:var(--now-soft)}.rx-line{display:flex;gap:.8rem;align-items:center;margin:0;min-height:3.2rem}.rx-n{margin:0;font-size:.875rem;color:var(--dim)}.rx-v{flex:none;font-weight:650;border:1px solid var(--line);border-radius:4px;padding:.05em .5em}.rx-v.yes,.rx-v.found{color:var(--ok)}.rx-v.no,.rx-v.none,.rx-v.cut{color:var(--bad)}.rx-g{margin:0;font:.8125rem/1.6 var(--mono);min-height:3.4em}.rx-g div{display:flex;gap:.8rem}.rx-g dd{margin:0;overflow-wrap:anywhere}`;
