// Runs each program in Node and asks V8 itself: which objects share a map (%HaveSameMap), which are slow (%HasFastProperties),
// and how the inline cache of the read changed (--log-ic). The model must say the same.
import { execFile } from 'node:child_process'; import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { run } from '../../engine/viz/shapesmodel.js';
const LINE = 9001, CODE = { 0: 'none', 1: 'mono', P: 'poly', N: 'mega' };
export default async function ({ def, ok, J }) {
  for (const c of def.cases) {
    const m = run(c), names = [], body = []; ok(m.steps.every((s) => s.say), `${c.title}: every step needs a sentence`);
    c.steps.forEach((s, i) => { // the code runs as shown; the function with the read gets a line of its own, so that its log entries can be found
      s.do.forEach((d) => d[0] === 'new' && names.push(d[1])); const last = m.steps.filter((x) => x.line === i).at(-1), at = (n) => last.shapes.find((x) => x.objects.includes(n));
      const want = []; for (const a of names) for (const b of names) if (a < b) want.push([a, b, at(a) === at(b)]);
      body.push(s.code, ...want.map(([a, b, v]) => `same(${J(a)}, ${J(b)}, %HaveSameMap(${a}, ${b}), ${v}, ${i + 1});`), ...names.map((n) => `slow(${J(n)}, %HasFastProperties(${n}), ${!at(n).slow}, ${i + 1});`), ...names.filter((n) => !at(n).slow).map((n) => `keys(${J(n)}, Object.keys(${n}).join(), ${J(at(n).props.join())}, ${i + 1});`));
    });
    const first = body.shift(); if (!first.includes('o.' + c.read)) { ok(false, `${c.title}: the first line must be the function that reads o.${c.read}`); continue; }
    const js = '\n'.repeat(LINE - 1) + first + `\nconst bad = []; const same = (a, b, real, want, l) => real === want || bad.push(\`line \${l}: \${a} and \${b} share a map: V8 \${real}, model \${want}\`), slow = (n, real, want, l) => real === want || bad.push(\`line \${l}: \${n} is fast: V8 \${real}, model \${want}\`), keys = (n, real, want, l) => real === want || bad.push(\`line \${l}: \${n} has \${real}, model \${want}\`);\n` + body.join('\n') + '\nconsole.log(JSON.stringify(bad));';
    const d = await mkdtemp(join(tmpdir(), 'jsnote-ic-')), f = join(d, 'p.cjs'), log = join(d, 'ic.log'); await writeFile(f, js);
    const out = await new Promise((r) => execFile(process.execPath, ['--allow-natives-syntax', '--log-ic', '--no-lazy-feedback-allocation', '--logfile=' + log, '--no-logfile-per-isolate', f], { cwd: d, timeout: 20000 }, (e, o, err) => r(e ? { fail: err || e.message } : JSON.parse(o))));
    const L = (await readFile(log, 'utf8').catch(() => '')).split('\n').map((l) => l.split(',')).filter((l) => l[0] === 'LoadIC' && +l[3] === LINE && l[8] === c.read).map((l) => [CODE[l[5]] ?? l[5], CODE[l[6]] ?? l[6]]).filter(([a, b]) => !(a === 'mega' && b === 'mega')); await rm(d, { recursive: true, force: true });
    if (out.fail) { ok(false, `${c.title}: ${out.fail.slice(0, 400)}`); continue; }
    ok(!out.length, `${c.title}: ${out.join('; ')}`); ok(m.misses.length > 0 && J(L) === J(m.misses), `${c.title}: V8's inline cache went ${J(L)} but the model says ${J(m.misses)}`);
  }
}
