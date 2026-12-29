// The lines must be the lines that really ran; what goes in, what comes out and the state must match an untraced run that is watched from outside.
import { states, createdOn, callOn } from '../../engine/viz/generatormodel.js';
export default async function ({ def, js, lines, ok, J }) {
  const tr = await js(def.code, { traced: true }), plain = lines((await js(def.code)).ev).map((l) => l.s), logs = lines(tr.ev).map((l) => l.s), raw = tr.ev.find((e) => e.k === 'trace').data;
  ok(J(logs) === J(plain), 'the traced output differs from the real output');
  const got = [...raw.map((s) => s.line), null], want = def.steps.map((s) => s[0]); ok(J(got) === J(want), `lines differ\n    real:    ${J(got)}\n    written: ${J(want)}`);
  const steps = [...raw.map((s) => ({ ...s, out: logs.slice(0, s.logs) })), { line: null, stack: raw.at(-1).stack, out: logs }], view = states(def, steps);
  const L = def.code.split('\n'), n = createdOn(def) - 1; L[n] = L[n].replace(/= (.*);$/, '= __spy($1);');
  const spy = 'const __seen=[];const __spy=(g)=>{const w={};for(const k of ["next","return","throw"])w[k]=(...a)=>{const o={how:k,arg:a.length?__sb.inspect(a[0]).split("\\n")[0]:""};__seen.push(o);try{const r=g[k](...a);o.done=r.done;o.out=__sb.inspect(r);return r}catch(e){o.done=true;throw e}};return w};';
  const seen = JSON.parse(lines((await js(spy + L.join('\n') + '\nconsole.log(JSON.stringify(__seen));')).ev).at(-1).s);
  const mine = view.filter((s, i) => i && !s.inGen && callOn(def.code.split('\n')[(view.slice(0, i).findLast((x) => !x.inGen)?.line ?? 0) - 1] || '')); // the first step after each call came back
  ok(mine.length === seen.length, `${seen.length} calls happened but the view shows ${mine.length}`);
  seen.forEach((r, i) => { const s = mine[i]; if (!s) return; const arg = s.sent.arg.replace(/^"(.*)"$/, "'$1'").replace(/^new Error\("(.*)"\)$/, 'Error: $1');
    ok(s.sent.how === r.how && arg === r.arg && (s.gen.state === 'finished') === r.done && (r.out === undefined || s.got === r.out), `call ${i + 1}: real ${J(r)} but the view shows ${J({ ...s.sent, state: s.gen.state, out: s.got })}`);
    if (!r.done) ok(/\byield\b/.test(def.code.split('\n')[s.gen.at - 1]), `the view pauses in line ${s.gen.at}, which has no yield`); });
}
