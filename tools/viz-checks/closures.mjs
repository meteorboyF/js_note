// Three independent tests for the closure view: the lines and variables of the normal tracer, the plain output,
// and the garbage collector of V8, which says after every step which scopes really still exist.
import { spawn } from 'node:child_process';
import { instrument, tokens, toSteps } from '../../engine/viz/closuremodel.js';

const NODE = (code) => `
const v8 = require('node:v8'), kinds = {}, turns = {}, made = [], out = [];
globalThis.__sb = { trace: { in() {}, out() {}, L(line) { out.push({ line, alive: made.map(([k, i]) => v8.queryObjects(k, { format: 'count' }) > 0) }); } } };
globalThis.__cl = { token(id) { const K = class {}; made.push([K]); return new K(); }, leave() {} };
const log = console.log; console.log = () => {};
require('node:vm').runInThisContext(${JSON.stringify(code)}, 'program.js');
log(JSON.stringify(out));`;
const collect = (code) => new Promise((res, rej) => { const p = spawn(process.execPath, ['-'], { stdio: 'pipe' }); let o = '', e = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { e += d; }); p.on('close', () => { try { res(JSON.parse(o)); } catch { rej(new Error('GC test failed: ' + (e || o).slice(0, 600))); } }); p.stdin.end(NODE(code)); });

export default async function ({ def, js, lines, ok, J }) {
  const plain = lines((await js(def.code)).ev).map((l) => l.s), { steps, out } = toSteps(lines((await js(instrument(def.code))).ev).map((l) => l.s));
  ok(J(out) === J(plain), `the program prints ${J(plain)} but with the view it prints ${J(out)}`);
  ok(J(steps.map((s) => s.line)) === J(def.steps.map((s) => s[0])), `lines differ\n    real:    ${J(steps.map((s) => s.line))}\n    written: ${J(def.steps.map((s) => s[0]))}`);
  const trace = (await js(def.code, { traced: true })).ev.find((e) => e.k === 'trace').data; ok(J(trace.map((t) => t.line)) === J(steps.slice(0, -1).map((s) => s.line)), 'the normal tracer sees other lines');
  trace.forEach((t, i) => { const f = t.stack.at(-1), e = steps[i]?.envs.findLast((x) => x.state === 'running' && x.label.startsWith(f.name + '() call')); if (e) for (const [k, v] of e.vars) if (f.vars[k] && f.vars[k][0] !== '<') ok(f.vars[k] === v, `step ${i + 1}: ${k} is ${f.vars[k]} but the view shows ${v}`); });
  const real = await collect(tokens(def.code)); ok(real.length === steps.length, `the garbage collector test has ${real.length} steps, the view has ${steps.length}`);
  steps.forEach((s, i) => { const view = s.envs.map((e) => e.state !== 'released'); ok(J(view) === J(real[i]?.alive), `step ${i + 1} (line ${s.line}): the garbage collector says alive=${J(real[i]?.alive)} but the view says ${J(view)}`); });
  ok(steps.some((s) => s.envs.some((e) => e.state === 'kept')), 'no scope is ever kept, so this program does not show a closure');
}
