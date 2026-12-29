// Runs every case in a real page, once sloppy and once strict, and compares the real `this` with the view.
import { decide, isStrict } from '../../engine/viz/thismodel.js';
export default async function ({ def, page, lines, ok, J }) {
  for (const strict of [false, true]) {
    const js = (strict ? '"use strict";\n' : '') + `const tests = [];\n` + def.cases.map((c, i) => {
      const d = decide(c, strict), same = `Object.is(got[0], ${d.value})`;
      return `{ const got = [], report = (v) => { got.push(v); };\n${c.code}\ntests.push(() => [got.length, ${d.wrapped ? `typeof got[0] === "object" && got[0].valueOf() === ${d.value}` : same}, String(typeof got[0])]); }`;
    }).join('\n') + '\nsetTimeout(() => { console.log((function () { return this === undefined; })()); tests.forEach((t) => console.log(JSON.stringify(t()))); }, 60);';
    const got = lines((await page({ html: def.html ?? '', js, wait: 250 })).ev).map((l) => l.s);
    ok(got[0] === String(strict), `the test page has the wrong mode: ${got[0]}`);
    def.cases.forEach((c, i) => { const r = JSON.parse(got[i + 1] ?? '[]'), d = decide(c, strict);
      ok(r[0] === 1, `${c.name}: the function ran ${r[0]} times`); ok(r[1] === true, `${c.name} (${strict ? 'strict' : 'sloppy'}): the view says ${d.value}, but the browser has another value of type ${r[2]}`);
      ok(c.code.split('\n').filter((l) => l === c.line).length === 1, `${c.name}: the marked line must be in the code exactly once`); if (c.always) ok(isStrict(c, false), c.name); });
  }
}
