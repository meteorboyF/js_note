import { h, btn } from '../ui.js';
import { player } from './player.js';
import { start, apply, code } from './historymodel.js';
const MAX = 12, NAMES = ['list', 'pen', 'bag', 'cart', 'help', 'about', 'news', 'team', 'map', 'faq', 'jobs', 'shop'];
function say(o, was, s) {
  if (!o) return 'The page has just been opened. The history of this tab has one entry.';
  if (o.op === 'push') { const lost = was.entries.length - 1 - was.index; return `A new entry comes after the current one${lost ? `, and the ${lost === 1 ? 'entry that was' : lost + ' entries that were'} in front of us ${lost === 1 ? 'is' : 'are'} gone` : ''}. The address changes, nothing is loaded, and no event fires. Your code must draw the new view.`; }
  if (o.op === 'replace') return 'The current entry gets a new address and state. The number of entries stays the same, and no event fires.';
  if (o.op === 'hash') return 'A link to a place in the same page also makes an entry. Its state is null, and the browser fires popstate and hashchange.';
  if (!s.done) return 'There is no entry in this direction, so nothing happens. No error, and no event.';
  return `We move to another entry. No entry is deleted. popstate fires${s.events.includes('hashchange') ? ', and hashchange too, because only the part after # differs' : ''}. event.state is the state of the entry where we arrive.`;
}
export function historystack(def) {
  let ops = [...def.ops];
  const build = () => { let s = start(def.url); const out = [{ s, o: null, was: null, say: say(null) }]; for (const o of ops) { const was = s; s = apply(s, o); out.push({ s, o, was, say: say(o, was, s) }); } return out; };
  const line = h('pre', { class: 'historystack-code' }), url = h('span', { class: 'historystack-url' }), list = h('ol', { class: 'historystack-list' }), info = h('dl', { class: 'historystack-info' });
  const view = { el: h('div', {}, h('div', { class: 'historystack-bar' }, h('span', { class: 'dim' }, 'Address'), url), line, list, info), show({ s, o, was }) {
    line.textContent = o ? code(o) : '// nothing has happened yet'; url.textContent = 'shop.example' + s.entries[s.index].url;
    list.replaceChildren(...Array.from({ length: Math.max(MAX - 6, s.entries.length) }, (_, i) => { const e = s.entries[i]; return h('li', { class: (e ? '' : 'historystack-empty') + (i === s.index ? ' historystack-on' : ''), ...(i === s.index ? { 'aria-current': 'true' } : {}) }, e ? [h('b', {}, e.url), h('span', {}, 'state: ' + (e.state ? JSON.stringify(e.state) : 'null'))] : ' '); }));
    info.replaceChildren(...[['history.length', String(s.entries.length)], ['Events', o ? s.events.join(', ') || 'none' : 'none'], ['Entries lost', String(was && o.op !== 'go' && s.index > was.index ? was.entries.length - 1 - was.index : 0)]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b))));
  } };
  const add = (make) => () => { if (ops.length >= MAX) { note.textContent = 'That is enough for one picture. Start again.'; return; } ops.push(make(NAMES[(ops.length + 1) % NAMES.length])); p.set(build()); p.go(ops.length); };
  const note = h('span', { class: 'dim small', role: 'status' });
  const acts = [['pushState', (n) => ({ op: 'push', url: '/' + n, state: { page: n } })], ['replaceState', (n) => ({ op: 'replace', url: '/' + n, state: { page: n } })], ['link to #top', () => ({ op: 'hash', url: '#top' })], ['back', () => ({ op: 'go', n: -1 })], ['forward', () => ({ op: 'go', n: 1 })], ['go(-2)', () => ({ op: 'go', n: -2 })]];
  const controls = h('div', { class: 'historystack-ctl', role: 'group', 'aria-label': 'Add a step' }, h('span', { class: 'dim small' }, 'Add a step at the end:'), acts.map(([t, f]) => btn(t, null, add(f))), btn('Start again', 'reset', () => { ops = []; note.textContent = ''; p.set(build()); }), note);
  const p = player({ title: def.title, note: def.note, steps: build(), view, controls }); return p.el;
}
export const css = `.historystack-ctl{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin:.8rem 0}.historystack-bar{display:flex;gap:.6rem;align-items:center;border:1px solid var(--line);border-radius:99px;padding:.3rem 1rem;font-size:.9375rem;overflow-wrap:anywhere}.historystack-url{font-family:var(--mono);font-size:.875rem}.historystack-code{background:var(--panel);border-radius:6px;padding:.5rem .8rem;margin:.6rem 0;font:.8125rem/1.6 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;min-height:2.6rem}.historystack-list{list-style:none;counter-reset:n -1;margin:0;padding:0;display:grid;gap:.3rem;max-width:none}.historystack-list li{counter-increment:n;margin:0;display:flex;flex-wrap:wrap;gap:0 1rem;border:1px solid var(--line);border-radius:6px;padding:.25rem .7rem;font:.8125rem/1.7 var(--mono);min-height:2.1rem}.historystack-list li::before{content:counter(n);color:var(--dim)}.historystack-list .historystack-empty{border-style:dashed;opacity:.5}.historystack-list .historystack-on{background:var(--now);color:var(--now-ink);border-color:var(--now)}.historystack-list .historystack-on::before{color:inherit}.historystack-info{display:flex;flex-wrap:wrap;gap:.2rem 1.5rem;margin:.7rem 0 0;font-size:.875rem}.historystack-info div{display:flex;gap:.5rem}.historystack-info dt{color:var(--dim)}.historystack-info dd{margin:0;font-family:var(--mono);font-size:.8125rem;line-height:1.7}`;
