import { h } from '../ui.js';
import { player } from './player.js';
import { explain, text } from './chainmodel.js';
export function promisechain(def) {
  const row = (code) => { const st = h('span', { class: 'pch-st' }), ran = h('span', { class: 'pch-ran' }), li = h('li', {}, h('code', {}, code), h('div', { class: 'pch-r' }, st, ran)); return { li, st, ran, code: li.firstChild }; };
  const rows = [row(def.starts[0].code), ...def.links.map((l) => row(l.code))];
  const view = { el: h('ol', { class: 'pch' }, rows.map((r) => r.li)), show(s) {
    rows.forEach((r, i) => {
      const p = s.all[i], done = i <= s.upTo;
      r.li.className = (i === s.upTo ? 'on' : '') + (done && p.ran === false ? ' pch-skip' : '');
      r.st.className = 'pch-st' + (done ? (p.ok ? ' ok' : ' bad') : ''); r.st.textContent = done ? `${p.ok ? 'fulfilled' : 'rejected'}: ${text(p.v)}` : 'pending';
      r.ran.textContent = done && i ? (p.ran ? 'function ran' : 'skipped') : '';
    });
  } };
  const use = (k) => { rows[0].code.textContent = def.starts[k].code; bs.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); };
  const bs = def.starts.map((s, k) => h('button', { type: 'button', class: 'btn pch-b', onclick: () => { use(k); p.set(explain(def, s)); } }, s.label));
  const p = player({ title: def.title, note: def.note, steps: explain(def, def.starts[0]), view, controls: bs.length > 1 && h('div', { class: 'row', role: 'group', 'aria-label': 'The first promise' }, bs) }); use(0);
  return p.el;
}
export const css = `.pch{list-style:none;margin:.4rem 0 0;padding:0;max-width:none}.pch li{margin:0 0 .4rem;padding:.45rem .7rem;border:1px solid var(--line);border-radius:6px}.pch li.on{border-color:var(--now);background:var(--now-soft)}.pch li.pch-skip>code{color:var(--dim)}.pch code{background:none;padding:0;font-size:.875rem;white-space:pre-wrap}.pch-r{display:flex;flex-wrap:wrap;gap:.2rem .8rem;font-size:.8125rem;color:var(--dim);min-height:1.5rem}.pch-st{font-family:var(--mono);overflow-wrap:anywhere}.pch-st.ok{color:var(--ok)}.pch-st.bad{color:var(--bad)}.pch-b[aria-pressed=true]{background:var(--now-soft);border-color:var(--now)}@media(max-width:600px){.viz:has(.pch) .say{min-height:6.4em}}`;
