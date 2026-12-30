// Every method for every pair of sets, compared with the real Set methods, including the order of the result.
import { OPS, setSteps } from '../../engine/viz/setmodel.js';
export default async function ({ def, js, lines, ok, J }) {
  const code = `console.log(JSON.stringify(${J(def.pairs)}.map(([a,b])=>${J(OPS)}.map(o=>{const r=new Set(a)[o](new Set(b));return r instanceof Set?[...r]:r}))))`, real = JSON.parse(lines((await js(code)).ev)[0].s);
  def.pairs.forEach(([a, b], i) => OPS.forEach((o, k) => { const r = setSteps(a, b, o), last = r.steps.at(-1); ok(J(r.result) === J(real[i][k]) && J(last.answer ?? last.out) === J(real[i][k]), `${o} for ${J([a, b])}: browser ${J(real[i][k])} but view ${J(r.result)}`); }));
}
