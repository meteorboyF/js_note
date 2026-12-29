// Runs the shown program in Node with a real garbage collection (--expose-gc) and compares the surviving objects with the model.
import { execFile } from 'node:child_process'; import { mkdtemp, writeFile, rm } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { run } from '../../engine/viz/marksweepmodel.js';
export default async function ({ def, ok, J }) {
  for (const c of def.cases) {
    const { gcs, steps } = run(c); ok(gcs.length > 0 && steps.every((s) => s.say), `${c.title}: needs a collection and a sentence for every step`);
    // Every reference in the picture must really exist, so the program is run step by step in the global scope (its names are true roots).
    const parts = c.steps.map((s) => (s.gc ? { gc: 1 } : { code: s.code + '\n;0', news: s.do.filter((d) => d[0] === 'new' && d[2]).map((d) => [d[1], d[2]]), refs: s.do.filter((d) => d[0] === 'ref' && d[3] && !c.nodes[d[1]].internal && !c.nodes[d[3]].internal && c.nodes[d[1]].props !== false).map((d) => [d[1], d[2], d[3]]) }));
    const js = `const vm = require('node:vm'), parts = ${J(parts)}, weak = {}, out = [], bad = [], tick = () => new Promise((r) => setTimeout(r, 1));
globalThis.setInterval = setInterval; globalThis.clearInterval = clearInterval;
const note = (p) => { for (const [id, e] of p.news) weak[id] = new WeakRef(vm.runInThisContext(e)); for (const [a, k, b] of p.refs) if (weak[a].deref()[k] !== weak[b].deref()) bad.push(a + '.' + k + ' is not ' + b); };
(async () => { for (const p of parts) { if (p.gc) { for (let i = 0; i < 3; i++) { await tick(); gc(); } out.push(Object.keys(weak).filter((k) => weak[k].deref() !== undefined)); await tick(); } else { vm.runInThisContext(p.code); note(p); await tick(); } } console.log(JSON.stringify({ out, bad })); process.exit(0); })();`;
    const d = await mkdtemp(join(tmpdir(), 'jsnote-gc-')), f = join(d, 'gc.cjs'); await writeFile(f, js);
    const res = await new Promise((r) => execFile(process.execPath, ['--expose-gc', f], { cwd: d, timeout: 20000 }, (e, o, err) => r(e ? { fail: err || e.message } : JSON.parse(o)))); await rm(d, { recursive: true, force: true });
    if (res.fail) { ok(false, `${c.title}: ${res.fail}`); continue; }
    ok(!res.bad.length, `${c.title}: ${res.bad.join(', ')}`);
    const seen = (ids) => ids.filter((id) => c.steps.some((s) => s.do?.some((d) => d[0] === 'new' && d[1] === id && d[2]))).sort();
    gcs.forEach((g, i) => ok(J(seen(g.alive)) === J([...(res.out[i] || [])].sort()), `${c.title}, collection ${i + 1}: V8 kept ${J(res.out[i])} but the picture keeps ${J(seen(g.alive))}`));
  }
}
