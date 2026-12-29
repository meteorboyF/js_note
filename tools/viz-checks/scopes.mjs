// Runs the program of a `scopes` view in the browser with a probe before every line. Each probe asks for every declared
// name: its value, "TDZ" (exists, but reading it throws) or "missing" (not defined). The model must give the same answers,
// in the same order, with the same console lines between them. The steps in the definition must match the model.
import { run, picture, fmt } from '../../engine/viz/scopesmodel.js';
const isFn = (n) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const kids = (n) => Object.values(n).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v) => v && typeof v.type === 'string');
export function probed(code, ast, names) {
  const ins = [], P = (line) => `__p(${line},{${names.map((n) => `${n}:()=>${n}`).join(',')}})`, add = (at, s, pri) => ins.push({ at, s, pri, i: ins.length });
  const list = (l) => l.forEach((s) => { if (s.type === 'FunctionDeclaration' ? s.annexB : s.type !== 'EmptyStatement' && !s.directive) add(s.start, P(s.loc.start.line) + ';', 0); });
  (function walk(n) {
    if (n.type === 'Program' || n.type === 'BlockStatement') list(n.body); if (n.type === 'SwitchCase') list(n.consequent);
    if ((n.type === 'ForStatement' || n.type === 'WhileStatement') && n.test) { add(n.test.start, `(${P(n.test.loc.start.line)},(`, 0); add(n.test.end, '))', 0); }
    if (n.type === 'IfStatement' && n.alternate?.type === 'IfStatement') { add(n.alternate.start, `{${P(n.alternate.loc.start.line)};`, 0); add(n.alternate.end, '}', 0); }
    if (isFn(n) && n.body.type !== 'BlockStatement') { add(n.body.start, `(${P(n.body.loc.start.line)},(`, 0); add(n.body.end, '))', 0); }
    kids(n).forEach(walk);
  })(ast);
  ins.sort((a, b) => a.at - b.at || a.i - b.i); let out = '', p = 0; for (const x of ins) { out += code.slice(p, x.at) + x.s; p = x.at; }
  return out + code.slice(p) + `\nfunction __p(line,get){const f=${fmt},c=(v)=>/^class\\b/.test(Function.prototype.toString.call(v)),r={};for(const k in get){try{r[k]=f(get[k](),c)}catch(e){if(!(e instanceof ReferenceError))throw e;r[k]=/before initialization/.test(e.message)?'TDZ':'missing'}}console.log('\\u0001'+JSON.stringify([line,r]))}`;
}
export default async function ({ def, js, lines, ok, J }) {
  const m = run(def), o = { mode: def.mode || 'script' }, real = lines((await js(def.code, o)).ev).map((l) => l.s), got = lines((await js(probed(def.code, m.ast, m.names), o)).ev).map((l) => l.s);
  ok(J(real) === J(m.out), `console\n    real:  ${J(real)}\n    model: ${J(m.out)}`);
  const seen = []; let before = 0; for (const l of got) l[0] === '\u0001' ? seen.push([...JSON.parse(l.slice(1)), before]) : before++;
  const want = m.steps.filter((s) => s.probes).map((s) => [s.line, s.probes, s.out.length]); ok(seen.length === want.length && seen.length > 0, `lines\n    real:  ${J(seen.map((s) => s[0]))}\n    model: ${J(want.map((s) => s[0]))}`);
  want.forEach(([line, vals, n], i) => { const [l, r, k] = seen[i] ?? [0, {}, 0]; ok(l === line && k === n, `stop ${i + 1}: real line ${l} after ${k} outputs, model line ${line} after ${n}`); for (const x of Object.keys(vals)) if (vals[x] !== 'built-in') ok(r[x] === vals[x], `stop ${i + 1}, line ${line}, name ${x}: real ${r[x]}, model ${vals[x]}`); });
  for (const s of m.steps.filter((s) => s.look)) { const next = want.find(([l]) => l === s.line)?.[1][s.look.name]; ok(next !== undefined || s.look.hit === 'none' || s.look.hit === 'next', `the search for ${s.look.name} on line ${s.line} was not probed`); }
  try { picture(def); ok(true); } catch (e) { ok(false, `${e.message}\n    real tags: ${J(m.steps.map((s) => s.tag))}`); }
}
