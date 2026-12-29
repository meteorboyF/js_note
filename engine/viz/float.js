import { h } from '../ui.js';
import { player } from './player.js';
import { bitsOf, exact, sameAsTyped } from './floatmodel.js';
const short = (s) => (s.length > 70 ? s.slice(0, 70) + '…' : s);
function steps(text) {
  const x = Number(text), b = bitsOf(x), e = exact(x), out = [], add = (on, say, val) => out.push({ b, on, say, val });
  add('', `"${text}" is turned into a number. JavaScript stores it in 64 bits. The console shows ${Object.is(x, -0) ? '-0' : x}.`);
  if (b.kind !== 'nan') add('s', `The first bit is the sign. It is ${b.sign}, so the number is ${b.sign === '1' ? 'negative' : 'positive'}.`);
  if (b.kind === 'normal') {
    add('e', `The next 11 bits are the exponent. They hold ${b.raw}. Subtract 1023 and you get ${b.power}, so the scale is 2 to the power ${b.power}.`);
    add('f', 'The last 52 bits are the fraction. They are the digits after "1." in binary. There is no room for more, so anything longer is rounded here.');
    add('v', sameAsTyped(text, x) ? 'This is the exact value of these bits. It is the same as the number you typed.' : 'This is the exact value of these bits. It is the closest one to the number you typed, but it is not the same.', e);
  } else if (b.kind === 'zero') add('v', `All other bits are 0, so this is zero.${b.sign === '1' ? ' The sign bit is still 1. That is why JavaScript has a -0.' : ''}`, e);
  else if (b.kind === 'tiny') add('v', 'The exponent bits are all 0. This is a very small number, stored with less precision.', e);
  else if (b.kind === 'infinity') add('v', 'The exponent bits are all 1 and the fraction is 0. This pattern means Infinity: the number was too large.', e);
  else add('v', 'The exponent bits are all 1 and the fraction is not 0. This pattern means NaN. It is still a value of type number.', e);
  return out;
}
export function float(def) {
  const box = h('div', { class: 'fl' });
  const group = (k, name, bits, on) => h('div', { class: 'fb' + (on === k ? ' on' : '') }, h('span', {}, name), h('div', { class: 'bits' }, [...bits].map((c) => h('i', { class: c === '1' ? 'one' : '' }, c))));
  const view = { el: box, show(s) { box.replaceChildren(group('s', 'Sign', s.b.sign, s.on), group('e', 'Exponent', s.b.exponent, s.on), group('f', 'Fraction', s.b.fraction, s.on), h('div', { class: 'fb' + (s.on === 'v' ? ' on' : '') }, h('span', {}, 'Exact value'), h('code', {}, s.val === undefined ? '…' : short(s.val)))); } };
  const input = h('input', { type: 'text', inputMode: 'text', value: def.presets[0], 'aria-label': 'Number', oninput: () => { if (input.value.trim()) { const i = p.i; p.set(steps(input.value.trim())); p.go(i); } } });
  const p = player({ title: def.title, note: def.note, steps: steps(def.presets[0]), view, controls: h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, 'Examples'), h('select', { onchange: (e) => { input.value = e.target.value; input.dispatchEvent(new Event('input')); } }, def.presets.map((x) => h('option', { value: x }, x)))), h('label', { class: 'grow1' }, h('span', {}, 'Or type a number'), input)) });
  return p.el;
}
