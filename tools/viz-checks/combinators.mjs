// Runs every method with real timers for every situation. Compares the result and how many inputs had settled at that moment.
import { METHODS, combine } from '../../engine/viz/combomodel.js';
export default async function ({ def, js, lines, ok, J }) {
  for (const c of def.cases) for (const m of METHODS) {
    const got = lines((await js(`let settled = 0; const inputs = ${J(c.inputs)};
const start = (x) => new Promise((yes, no) => setTimeout(() => { settled++; x.ok ? yes(x.name) : no(x.name); }, x.ms));
const names = (v) => (Array.isArray(v) ? v.map((x, i) => (typeof x === "object" ? (x.value ?? x.reason) + " " + x.status : x)) : v);
Promise.${m}(inputs.map(start)).then((v) => [true, names(v)], (e) => [false, e instanceof AggregateError ? e.errors : e]).then((r) => console.log(JSON.stringify([settled, ...r])));`)).ev).map((l) => l.s).join('\n');
    const r = combine(m, c.inputs), want = J([r.at, r.ok, r.v]); ok(got === want, `${m}, ${c.label}: browser ${got} but view ${want}`);
  }
}
