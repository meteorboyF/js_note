// Runs the code of every case for real and compares each printed picture with the step that the reader sees.
// case.setup is code that helps to print the picture (it is not shown to the reader).
//   env 'js' (default): in the sandbox. env 'node': in Node, for real threads with shared memory. env 'browser': tools/demo-checks/NN.mjs drives a real page.
import { execFile } from 'node:child_process';
import { prelude } from '../../engine/viz/boxflowmodel.js';
const node = (code) => new Promise((res) => execFile(process.execPath, ['-e', code], { timeout: 15000 }, (e, out, err) => res(e ? [err || e.message] : out.trim().split('\n'))));
export default async function ({ id, name, def, js, lines, ok, J, chrome }) {
  for (const c of def.cases) {
    let got;
    if (def.env === 'browser') got = (await (await import(`../demo-checks/${id}.mjs`)).flows[name]({ chrome, case: c })).map((x) => J(x));
    else if (def.env === 'node') got = await node(prelude(def.boxes) + (c.setup || '') + c.code);
    else got = lines((await js(prelude(def.boxes) + (c.setup || '') + c.code, { wait: c.wait || 300 })).ev).map((l) => l.s);
    const key = (o) => J([o.on, ...def.boxes.map((b) => o[b])]), read = (s) => { try { return key(JSON.parse(s)); } catch { return s; } };
    const real = got.map(read), mine = c.steps.map(([s]) => key(s));
    if (process.env.SHOW_FLOW) console.log(`${name} / ${c.label}\n` + got.join('\n'));
    ok(J(real) === J(mine), `${c.label}: the picture differs from the real run\n${real.map((r, i) => (r === mine[i] ? `    ${i + 1} same` : `    ${i + 1} real ${r}\n      mine ${mine[i]}`)).join('\n')}`);
  }
}
