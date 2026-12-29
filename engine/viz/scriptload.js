import { h } from '../ui.js';
import { player } from './player.js';
import { simulate, KINDS } from './scriptmodel.js';
const ROWS = [['html', 'HTML parser'], ['dlA', 'A downloads'], ['runA', 'A runs'], ['dlB', 'B downloads'], ['runB', 'B runs']];
const tagOf = (n, k) => `<script${k === 'plain' ? '' : k === 'module' ? ' type="module"' : ' ' + k} src="${n.toLowerCase()}.js">`;
const say = (e) => ({
  found: () => `The browser finds the tag for ${e.s}.js and starts downloading it in the background.`, loaded: () => `${e.s}.js has finished downloading.` + (e.kind === 'defer' || e.kind === 'module' ? ' It must still wait until all the HTML is read.' : e.kind === 'async' ? ' async means it runs as soon as it can.' : ''),
  block: () => `${e.s}.js has no defer or async, so the parser stops here until ${e.s}.js has downloaded and run.`,
  run: () => `${e.s}.js runs now` + (e.kind === 'plain' ? ', and the parser is still waiting for it.' : e.kind === 'async' ? ', without waiting for other scripts or for the end of the HTML.' : ', after the HTML is read, and in page order.'),
  parsed: () => 'The parser has read all the HTML, so every element now exists.', dcl: () => 'DOMContentLoaded fires: the HTML is read and every plain, defer and module script has run.', load: () => 'The load event fires: async scripts are finished too.',
})[e.k]();
export function scriptload(def) {
  const st = { a: 'plain', b: 'defer', slow: false }; const make = () => { const m = simulate(st.a, st.b, st.slow ? 650 : 250); return m.events.map((e) => ({ ...e, m, say: say(e) })); };
  const tags = h('pre', { class: 'static' }), rows = ROWS.map(([id, name]) => ({ id, bar: h('div', { class: 'track' }), name })), legend = h('p', { class: 'dim small legend' }, h('i', { class: 'b parse' }), 'reading HTML', h('i', { class: 'b block' }), 'parser blocked', h('i', { class: 'b dl' }), 'downloading', h('i', { class: 'b run' }), 'running');
  const view = { el: h('div', {}, tags, h('div', { class: 'gantt' }, rows.map((r) => h('div', { class: 'grow' }, h('span', {}, r.name), r.bar))), legend), show(s) {
    const pc = (x) => (x / s.m.end) * 100; tags.textContent = `<p>top</p>\n${tagOf('A', st.a)}</script>\n<p>middle</p>\n${tagOf('B', st.b)}</script>\n<p>bottom</p>`;
    for (const r of rows) r.bar.replaceChildren(...s.m.bars.filter((b) => b.row === r.id && b.from <= s.t).map((b) => { const to = Math.min(b.to, Math.max(s.t, b.from)); return h('i', { class: 'b ' + b.c + (to === b.from ? ' start' : ''), style: `left:${pc(b.from)}%;width:${pc(to - b.from)}%` }); }), h('i', { class: 'now', style: `left:${pc(s.t)}%` }));
  } };
  const sel = (k, label) => h('label', {}, h('span', {}, label), h('select', { onchange: (e) => { st[k] = e.target.value; p.set(make()); } }, KINDS.map((x) => h('option', { value: x, selected: st[k] === x }, x === 'plain' ? 'no attribute' : x === 'module' ? 'type="module"' : x))));
  const controls = h('div', { class: 'row ctl' }, sel('a', 'a.js'), sel('b', 'b.js'), h('label', { class: 'chk' }, h('input', { type: 'checkbox', onchange: (e) => { st.slow = e.target.checked; p.set(make()); } }), h('span', {}, 'a.js is very slow')));
  const p = player({ title: def.title, note: def.note, steps: make(), view, controls }); return p.el;
}
