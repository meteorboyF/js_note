// Runs every stage of the program with the same test. All stages must print def.result. A stage without jQuery calls also runs without the library.
import { readFile } from 'node:fs/promises';
const src = await readFile(new URL('../../engine/viz/migrate.js', import.meta.url), 'utf8'), pattern = /code\.match\(\/(.+?)\/g\)/.exec(src)[1];
export default async function ({ def, page, jq, lines, ok, J }) {
  for (const [i, s] of def.stages.entries()) {
    const left = (s.code.match(new RegExp(pattern, 'g')) || []).length;
    for (const lib of left ? ['jquery3', 'jquery4'] : [undefined, 'jquery4']) {
      const got = lines((await page({ html: def.html, js: s.code + '\n' + def.test, lib: await jq(lib) })).ev).map((l) => l.s);
      ok(J(got) === J(def.result), `stage ${i} with ${lib || 'no library'}: page ${J(got)} but view ${J(def.result)}`);
    }
    ok(i === 0 || s.code !== def.stages[i - 1].code, `stage ${i} changes nothing`);
  }
  ok(!def.stages.at(-1).code.match(new RegExp(pattern)), 'the last stage still uses jQuery');
}
