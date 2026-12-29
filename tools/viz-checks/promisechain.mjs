// Builds the shown chain for real, for every possible start, and compares the state of each promise and which functions ran.
import { follow, text } from '../../engine/viz/chainmodel.js';
export default async function ({ def, js, lines, ok, J }) {
  for (const s of def.starts) {
    const code = `const ran = [], f = (i, g) => g && ((...a) => { ran.push(i); return g(...a); });
const spy = (i, p) => ({ then: (a, b) => p.then(f(i, a), f(i, b)), catch: (b) => p.catch(f(i, b)), finally: (c) => p.finally(f(i, c)) });
const text = (v) => (v instanceof Error ? v.name + ": " + v.message : v === undefined ? "undefined" : JSON.stringify(v));
const p0 = ${s.code};
${def.links.map((l, i) => `const p${i + 1} = spy(${i + 1}, p${i})${l.code};`).join('\n')}
Promise.allSettled([${[...Array(def.links.length + 1)].map((_, i) => 'p' + i)}]).then((l) => console.log(JSON.stringify([l.map((r) => [r.status === "fulfilled", text(r.status === "fulfilled" ? r.value : r.reason)]), ran])));`;
    const got = lines((await js(code)).ev).map((l) => l.s).join('\n'), all = follow(def, s), want = J([all.map((r) => [r.ok, text(r.v)]), all.flatMap((r, i) => (r.ran ? [i] : []))]);
    ok(got === want, `start "${s.label}": browser ${got} but view ${want}`);
  }
}
