import { h } from '../ui.js';
import { player } from './player.js';
import { METHODS, combine } from './combomodel.js';
const WHAT = { all: 'all needs every input to fulfil. One rejection is enough to reject.', allSettled: 'allSettled waits for every input and never rejects.', race: 'race takes the first input that settles, good or bad.', any: 'any takes the first input that fulfils. It rejects only if all of them reject.' };
const steps = (method, inputs) => {
  const r = combine(method, inputs), res = `The result is ${r.ok ? 'fulfilled' : 'rejected'}${method === 'any' && !r.ok ? ' with an AggregateError' : ''}.`;
  return [{ n: 0, r, say: `Three jobs have started at the same time. ${WHAT[method]}` }, ...r.events.map((e, i) => ({ n: i + 1, r, now: e, say: `After ${e.ms} ms, ${e.name} ${e.ok ? 'fulfils' : 'rejects'}. ` + (i + 1 < r.at ? 'The result is still pending.' : i + 1 === r.at ? res : 'The result does not change any more. But the job was not stopped: it ran to its end.') }))];
};
export function combinators(def) {
  let method = METHODS[0], k = 0; const max = () => Math.max(...def.cases[k].inputs.map((x) => x.ms));
  const list = h('ul', { class: 'cmb' }), res = h('p', { class: 'cmb-res' }), head = h('code', {});
  const view = { el: h('div', {}, list, h('div', { class: 'cmb-out' }, head, res)), show(s) {
    const t = s.now?.ms ?? 0;
    list.replaceChildren(...def.cases[k].inputs.map((x) => { const d = x.ms <= t, bar = h('i', { class: d ? (x.ok ? 'ok' : 'bad') : '' }); bar.style.width = (Math.min(t, x.ms) / max()) * 100 + '%'; return h('li', { class: x === s.now ? 'on' : '' }, h('span', {}, x.name), h('span', { class: 'cmb-bar' }, bar), h('span', { class: d ? (x.ok ? 'okt' : 'badt') : 'dim' }, d ? (x.ok ? 'fulfilled' : 'rejected') : 'pending')); }));
    const done = s.n >= s.r.at, v = Array.isArray(s.r.v) ? `[${s.r.v.join(', ')}]` : s.r.v;
    head.textContent = `Promise.${method}([${def.cases[k].inputs.map((x) => x.name).join(', ')}])`; res.className = 'cmb-res' + (done ? (s.r.ok ? ' okt' : ' badt') : ' dim');
    res.textContent = done ? `${s.r.ok ? 'fulfilled' : 'rejected'}: ${!s.r.ok && Array.isArray(s.r.v) ? 'AggregateError ' : ''}${v}` : 'pending';
  } };
  const group = (label, items, pick) => { const bs = items.map((t, i) => h('button', { type: 'button', class: 'btn cmb-b', 'aria-pressed': String(i === 0), onclick: () => { bs.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); pick(i); p.set(steps(method, def.cases[k].inputs)); } }, t)); return h('div', { class: 'row cmb-g', role: 'group', 'aria-label': label }, bs); };
  const p = player({ title: def.title, note: def.note, steps: steps(method, def.cases[k].inputs), view, controls: h('div', {}, group('Method', METHODS, (i) => { method = METHODS[i]; }), group('Situation', def.cases.map((c) => c.label), (i) => { k = i; })) });
  return p.el;
}
export const css = `.cmb-g{gap:.4rem;margin:.5rem 0}.cmb-b[aria-pressed=true]{background:var(--now-soft);border-color:var(--now)}.cmb{list-style:none;margin:.6rem 0;padding:0;max-width:none}.cmb li{display:grid;grid-template-columns:4.2rem minmax(0,1fr) 5rem;gap:.6rem;align-items:center;margin:0;padding:.35rem .5rem;border-radius:4px;font-size:.875rem}.cmb li.on{background:var(--now-soft)}.cmb-bar{height:.7rem;border-radius:3px;background:var(--panel2);overflow:hidden}.cmb-bar i{display:block;height:100%;background:var(--dim)}.cmb-bar i.ok{background:var(--ok)}.cmb-bar i.bad{background:var(--bad)}.okt{color:var(--ok)}.badt{color:var(--bad)}.cmb-out{border:1px solid var(--line);border-radius:6px;padding:.5rem .7rem}.cmb-out code{background:none;padding:0}.cmb-res{margin:.2rem 0 0;font:.8125rem/1.6 var(--mono);min-height:3.2em;overflow-wrap:anywhere}`;
