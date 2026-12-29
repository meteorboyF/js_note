// Compares the coercion walk-through with the real operators in the browser: result, error type, and which conversion methods ran, in order.
import { run, OPS } from '../../engine/viz/coercemodel.js';
const VALUES = ['0', '-0', '1', '5', 'NaN', 'Infinity', '1n', '9007199254740993n', '9007199254740992', '""', '" "', '"0"', '"1"', '"1,2"', '"abc"', '"10"', '"0x10"', '"1.5"', '"[object Object]"', 'true', 'false', 'null', 'undefined', 'Symbol("s")', '[]', '[0]', '[1, 2]', '[null]', '[[], [[]]]', '[1, [2, { a: 1 }]]', '{}', '{ a: 1 }',
  '{ valueOf() { return 1; } }', '{ toString() { return "10"; } }', '{ valueOf() { return {}; }, toString: () => "x" }', '{ valueOf: 3, toString() { return 5; } }', '{ valueOf() { return []; }, toString() { return {}; } }', '{ [Symbol.toPrimitive](hint) { return hint; } }', '{ [Symbol.toPrimitive]: (h) => h === "number" ? 1 : "1" }', '{ [Symbol.toPrimitive]() { return {}; } }', '{ [Symbol.toPrimitive]: null, valueOf() { return 2n; } }', '{ [Symbol.toPrimitive]: 4 }', '[Symbol("in")]', '{ valueOf() { return Symbol("v"); } }', '[{ toString() { return "a"; }, valueOf() { return "b"; } }]', '{ toString: null }', '{ valueOf: null }'];
const text = (v) => typeof v + ' ' + (Object.is(v, -0) ? '-0' : String(v));
export default async function ({ def, js, lines, ok, J }) {
  const pairs = [...def.presets]; for (const a of VALUES) for (const b of VALUES) for (const op of OPS) pairs.push([a, op, b]);
  const size = 250, groups = []; for (let i = 0; i < pairs.length; i += size) groups.push(pairs.slice(i, i + size));
  for (const g of groups) {
    const code = `const calls = []; const OV = Object.prototype.valueOf, OT = Object.prototype.toString, AT = Array.prototype.toString;
const wrap = (o) => { if (o === null || typeof o !== 'object') return o; for (const k of Array.isArray(o) ? [] : Reflect.ownKeys(o)) { const f = o[k]; if (typeof f === 'function') o[k] = function (...a) { calls.push(k === Symbol.toPrimitive ? 'toPrimitive:' + a[0] : k); return f.apply(this, a); }; } if (Array.isArray(o)) o.forEach(wrap); return o; };
const run = (make, f) => { calls.length = 0; const [a, b] = make().map(wrap); let r; Object.prototype.valueOf = function () { calls.push('valueOf'); return OV.call(this); }; Object.prototype.toString = function () { calls.push('toString'); return OT.call(this); }; Array.prototype.toString = function () { calls.push('toString'); return AT.call(this); };
 try { const v = f(a, b); r = typeof v + ' ' + (Object.is(v, -0) ? '-0' : String(v)); } catch (e) { r = e.name; } Object.prototype.valueOf = OV; Object.prototype.toString = OT; Array.prototype.toString = AT; return r + ' | ' + calls.join(','); };
const out = [\n${g.map(([a, op, b]) => `run(() => [(${a}), (${b})], (a, b) => a ${op} b)`).join(',\n')}];
for (let i = 0; i < out.length; i += 50) console.log(JSON.stringify(out.slice(i, i + 50)));`;
    const L = lines((await js(code)).ev); let real; try { real = L.flatMap((l) => JSON.parse(l.s)); } catch { ok(false, 'the comparison run failed: ' + J(L).slice(0, 300)); continue; }
    g.forEach(([a, op, b], i) => { const m = run(a, op, b), mine = m.problem ? 'problem: ' + m.problem : (m.error ? 'TypeError' : text(m.value)) + ' | ' + m.calls.join(','); ok(mine === real[i], `${a} ${op} ${b}: browser ${real[i]} but model ${mine}`); });
  }
  for (const bad of ['alert(1)', 'x', '[...a]', '{ get a() { return 1; } }', '{ __proto__: null }', '1; 2', '`${1}`', '(() => 1)()', '{ valueOf() { alert(1); return 1; } }', '']) ok(!!run(bad, '==', '1').problem, `"${bad}" must be refused`);
}
