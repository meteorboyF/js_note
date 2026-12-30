// One program in several stages: from jQuery to the DOM, one small change at a time. tools/viz-checks/migrate.mjs runs every stage.
import { h } from '../ui.js';
import { player } from './player.js';
export const usesLeft = (code) => (code.match(/\$\(|\$\.|\$\w+\.|jQuery/g) || []).length;
export function migrate(def) {
  const tall = Math.max(...def.stages.map((s) => s.code.split('\n').length)), most = usesLeft(def.stages[0].code) || 1;
  const src = h('ol', { class: 'src', tabIndex: 0, 'aria-label': 'Program' }), bar = h('span', { class: 'migrate-f' }), left = h('p', { class: 'migrate-n' }), out = h('ol', { class: 'migrate-o' }, def.result.map((r) => h('li', {}, r)));
  const view = { el: h('div', { class: 'stepper' }, src, h('div', { class: 'side' }, h('p', { class: 'lab' }, 'jQuery calls left'), h('div', { class: 'migrate-b' }, bar), left, h('p', { class: 'lab' }, 'The test prints, in every stage'), out)), show(s, i) {
    const old = new Set(i ? def.stages[i - 1].code.split('\n') : s.code.split('\n')), now = s.code.split('\n'), n = usesLeft(s.code);
    src.replaceChildren(...Array.from({ length: tall }, (_, j) => h('li', { 'data-n': j + 1, class: now[j] !== undefined && !old.has(now[j]) ? 'on' : '' }, now[j] || ' ')));
    const first = src.querySelector('.on'); src.scrollTop = first ? Math.max(0, first.offsetTop - 40) : 0; // show the first changed line
    bar.style.width = (n / most) * 100 + '%'; left.textContent = n ? `${n}` : '0. The library can go.';
  } };
  return player({ title: def.title, note: def.note, steps: def.stages, view }).el;
}
export const css = `.migrate-b{height:.7rem;border:1px solid var(--line);border-radius:4px;overflow:hidden}.migrate-f{display:block;height:100%;background:var(--link)}.migrate-n{margin:.2rem 0 0;font:.8125rem/1.6 var(--mono)}.migrate-o{list-style:none;margin:0;padding:0;font:.8125rem/1.7 var(--mono)}.migrate-o li{margin:0;overflow-wrap:anywhere}`;
