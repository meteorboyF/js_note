// Which rule decides `this`? The questions are asked in order for a chosen call, in sloppy or strict mode.
import { h, icon } from '../ui.js';
import { player } from './player.js';
import { RULES, ask } from './thismodel.js';
export function thisrule(def) {
  let c = def.cases[0], strict = false; const most = Math.max(...def.cases.map((x) => x.code.split('\n').length));
  const src = h('ol', { class: 'src thisrule-src', tabIndex: 0, 'aria-label': 'Program', style: `--thisrule-n:${most + 1}` }), list = h('ol', { class: 'thisrule-q' }), result = h('p', { class: 'thisrule-r' });
  const draw = () => { const l = [strict ? '"use strict";' : '// sloppy mode', ...c.code.split('\n')]; src.replaceChildren(...l.map((t, i) => h('li', { 'data-n': i + 1, class: t === c.line ? 'on' : '', 'aria-current': t === c.line ? 'step' : null }, t || ' '))); };
  const view = { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'Questions, in this order'), list, h('p', { class: 'lab' }, 'Result'), result)), show(s) {
    draw(); list.replaceChildren(...RULES.map((r, i) => { const asked = i <= s.upTo, won = asked && i === s.upTo && s.won; return h('li', { class: won ? 'won' : asked ? 'no' : 'wait' }, h('span', {}, r.q), h('span', { class: 'thisrule-a' }, won ? [icon('check'), 'Yes: ' + r.name] : asked ? 'No' : '\u00a0')); }));
    const cur = src.querySelector('.on'); src.scrollTop = Math.max(0, cur.offsetTop - src.clientHeight / 2);
    result.replaceChildren('this is ', h('code', { class: s.result ? 'known' : '' }, s.result ? (s.result.wrapped ? `Object(${s.result.value})` : s.result.value) : '?'));
  } };
  const again = () => p.set(ask(c, strict));
  const sel = h('select', { onchange: () => { c = def.cases[+sel.value]; again(); } }, def.cases.map((x, i) => h('option', { value: i }, x.name)));
  const p = player({ title: def.title, note: def.note, steps: ask(c, strict), view, controls: h('div', { class: 'row ctl' }, h('label', { class: 'grow1 thisrule-call' }, h('span', {}, 'Call'), sel), h('label', { class: 'chk thisrule-strict' }, h('input', { type: 'checkbox', onchange: (e) => { strict = e.target.checked; again(); } }), h('span', {}, 'Strict mode'))) });
  return p.el;
}
export const css = `.thisrule-src{min-height:min(var(--thisrule-n) * 1.7em + 1rem,24rem)}.thisrule-call select{width:100%}.ctl .thisrule-strict{flex:none;align-self:end}@media(max-width:600px){.thisrule-src{min-height:15rem}}.thisrule-q{margin:0;padding:0 0 0 1.4rem;font-size:.875rem;line-height:1.45}.thisrule-q li{margin:0;padding:.3rem .5rem;border-radius:4px}.thisrule-q li::marker{color:var(--dim)}.thisrule-q span{display:block}.thisrule-q .no{color:var(--dim)}.thisrule-q .won{background:var(--now);color:var(--now-ink)}.thisrule-a{font-weight:650;font-size:.8125rem;min-height:1.45em}.thisrule-q .thisrule-a .ico{display:inline-block;margin-right:.2rem;vertical-align:-.2em}.thisrule-r{margin:.2rem 0 0;padding:.5rem .7rem;border:1px solid var(--line);border-radius:6px;font-family:var(--mono);font-size:.9375rem}.thisrule-r code{font-weight:700;background:none}.thisrule-r code.known{background:var(--now);color:var(--now-ink)}`;
