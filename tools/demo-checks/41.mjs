// The lesson prints the code of mockFetch. It must be exactly the code that the sandbox really has.
import { readFile } from 'node:fs/promises';
import { parseModule, runnables } from '../../engine/md.js';
export default async function ({ id, ok }) {
  const at = (p) => readFile(new URL('../../' + p, import.meta.url), 'utf8');
  const real = /\/\/<mock>\n([\s\S]*?)\n\/\/<\/mock>/.exec(await at('engine/sandbox/common.js'))[1], shown = runnables(parseModule(await at(`content/${id}.md`))).find((r) => r.id === 'mock-code').fence.text;
  ok(shown.startsWith(real + '\n'), 'mockFetch in the lesson is not the code in engine/sandbox/common.js');
}
