import { h } from '../ui.js';
import { player } from './player.js';
import { wall } from './zonesmodel.js';
export const css = `.zones-top{display:flex;flex-wrap:wrap;gap:.3rem 1.4rem;margin:0 0 .8rem}.zones-top b{font:600 .95rem var(--mono)}.zones-row{border-top:1px solid var(--line);padding:.55rem .4rem;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.15rem .8rem}
.zones-row.on{background:var(--now-soft)}.zones-row b{font:600 1.1rem var(--mono);text-align:right}.zones-row span:nth-child(3n){text-align:right}.zones-off{font-family:var(--mono)}.zones-off.on{background:var(--now);color:var(--now-ink);padding:0 .3rem;border-radius:3px}
.zones-day{grid-column:1/-1;height:12px;border:1px solid var(--line);border-radius:6px;position:relative;margin:.25rem 0;background:linear-gradient(90deg,var(--panel) 25%,var(--bg) 25% 75%,var(--panel) 75%)}.zones-day i{position:absolute;top:-3px;width:4px;height:16px;margin-left:-2px;border-radius:2px;background:var(--ink)}`;
export function zones(def) {
  const steps = (c) => c.steps.map(([iso, say]) => ({ iso, say, rows: c.zones.map((z) => wall(iso, z)) }));
  const box = h('div', {});
  const view = { el: box, show(s, i, list) {
    const old = list[i - 1]?.rows;
    box.replaceChildren(h('div', { class: 'zones-top' }, h('span', {}, 'The moment (UTC): ', h('b', {}, s.iso)), h('span', {}, 'getTime(): ', h('b', {}, String(Date.parse(s.iso))))),
      ...s.rows.map((r, k) => { const jump = old && old[k].offset !== r.offset, [H, M] = r.time.split(':').map(Number); return h('div', { class: 'zones-row' + (jump ? ' on' : '') }, h('span', {}, r.zone), h('b', {}, r.time), h('div', { class: 'zones-day', 'aria-hidden': 'true' }, h('i', { style: `left:${((H * 60 + M) / 14.4).toFixed(2)}%` })), h('span', { class: 'dim small' }, r.date), h('span', { class: 'small zones-off' + (jump ? ' on' : '') }, 'UTC' + r.offset)); }));
  } };
  const p = player({ title: def.title, note: def.note, steps: steps(def.cases[0]), view, controls: h('div', { class: 'row ctl' }, h('label', {}, h('span', {}, 'Show'), h('select', { onchange: (e) => p.set(steps(def.cases[e.target.value])) }, def.cases.map((c, i) => h('option', { value: i }, c.name))))) });
  return p.el;
}
