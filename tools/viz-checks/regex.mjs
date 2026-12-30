// Compares the small matcher with the real engine: every preset, and many random patterns from the same subset.
import { match, parse } from '../../engine/viz/regexmodel.js';
let fuzz = null;
const rand = (() => { let s = 20261230; return (n) => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) % n; }; })(), pick = (a) => a[rand(a.length)];
function pattern(d = 0) {
  const atom = () => { const k = rand(d < 2 ? 14 : 8); return k < 4 ? pick(['a', 'b', 'c', '1']) : k < 7 ? pick(['.', '\\d', '\\w', '\\s', '[ab]', '[^a]', '[a-c1]', '\\W', '\\D']) : k === 7 ? pick(['^', '$', '\\b', '\\B']) : k < 11 ? `(${pattern(d + 1)})` : k === 11 ? `(?:${pattern(d + 1)})` : k === 12 ? `(?=${pattern(d + 1)})` : `(?!${pattern(d + 1)})`; };
  const seq = () => Array.from({ length: 1 + rand(3) }, () => { const a = atom(); return /^(\^|\$|\\[bB]|\(\?[=!])/.test(a) || rand(5) < 2 ? a : a + pick(['*', '+', '?', '{2}', '{1,2}', '{0,}', '*?', '+?', '??']); }).join('');
  return rand(4) ? seq() : `${seq()}|${seq()}`;
}
const real = (cases) => `console.log(JSON.stringify(${JSON.stringify(cases)}.map(([p,t])=>{const m=new RegExp(p,'d').exec(t);return m&&{index:m.index,end:m.indices[0][1],groups:m.indices.slice(1).map(g=>g?[...g]:null)}})))`;
export default async function ({ def, js, lines, ok, J }) {
  const check = async (cases) => { const got = JSON.parse(lines((await js(real(cases))).ev)[0].s); cases.forEach(([p, t], i) => { const r = match(p, t); ok(J(r.result) === J(got[i]), `/${p}/ on ${J(t)}: engine ${J(got[i])} but model ${J(r.result)}`); }); };
  const runs = def.presets.map(([p, t]) => [p, t, match(p, t)]); for (const [p, t, r] of runs) ok(!r.cut, `the preset /${p}/ on ${J(t)} is too long to show`);
  await check(def.presets.map(([p, t]) => [p, t]));
  fuzz ??= (async () => { const list = []; while (list.length < 1500) { let p = pattern(); if (rand(6) === 0 && /\((?!\?)/.test(p)) p += '\\1'; const t = Array.from({ length: rand(8) }, () => pick(['a', 'b', 'c', '1', ' '])).join(''); parse(p); if (!match(p, t).cut) list.push([p, t]); } for (let i = 0; i < list.length; i += 300) await check(list.slice(i, i + 300)); })();
  await fuzz;
}
