// Registers the listeners that the reader sees in a real page, dispatches real events, and compares the order,
// eventPhase, target and currentTarget. Every box, every switch and every stopping listener is tested.
import { simulate, listeners, codeOf, typeOf } from '../../engine/viz/propagationmodel.js';
export default async function ({ def, page, lines, ok, J }) {
  const base = { boxes: ['card', 'row', 'button'], target: 'button', capture: true, bubbles: true, stop: '', how: 'stopPropagation', ...def.start }, cases = [];
  ok(base.boxes.includes(base.target) && (!base.stop || listeners(base).some((l) => l.id === base.stop)), 'the start setting names an unknown box or listener');
  for (const target of base.boxes) for (const capture of [true, false]) for (const bubbles of [true, false]) {
    const o = { ...base, target, capture, bubbles, stop: '' }; cases.push(o);
    for (const l of listeners(o)) for (const how of ['stopPropagation', 'stopImmediatePropagation']) cases.push({ ...o, stop: l.id, how });
  }
  const html = base.boxes.map((b) => `<${b === 'button' ? 'button' : 'div'} id="${b}">`).join('') + base.boxes.map((b) => `</${b === 'button' ? 'button' : 'div'}>`).reverse().join('');
  const js = cases.map((o) => {
    const all = listeners(o), t = typeOf(o);
    return `{ document.querySelector("#${o.boxes[0]}")?.remove(); document.body.insertAdjacentHTML("afterbegin", ${J(html)}); const out = [];
const ${o.boxes.map((b) => `${b} = document.getElementById("${b}")`).join(', ')};
const make = (name) => (e) => { out.push([name, e.eventPhase, e.target.id, e.currentTarget.id].join(" ")); if (name === ${J(o.stop)}) e.${o.how}(); };
const ${all.map((l) => `${l.id} = make("${l.id}")`).join(', ')};
${all.map((l) => codeOf(o, l)).join('\n')}
${t === 'click' ? `${o.target}.click();` : `${o.target}.dispatchEvent(new Event("${t}"));`} console.log(out.join(", ")); }`;
  }).join('\n');
  const got = lines((await page({ html, js })).ev).map((l) => l.s);
  ok(got.length === cases.length, `the page ran ${got.length} of ${cases.length} cases: ${got.at(-1)}`);
  cases.forEach((o, i) => { const want = simulate(o).runs.map((r) => [r.id, r.phase, o.target, r.box].join(' ')).join(', '); ok(got[i] === want, `${J(o)}: page ran [${got[i]}] but the view shows [${want}]`); });
}
