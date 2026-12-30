// Runs the real circuit breaker of the lesson (example def.lib, up to "// Try it") with a clock that we set, and compares each call.
import { readFile } from 'node:fs/promises';
import { parseModule, runnables } from '../../engine/md.js';
import { play } from '../../engine/viz/breakermodel.js';
export default async function ({ id, def, js, lines, ok, J }) {
  const m = parseModule(await readFile(new URL(`../../content/${id}.md`, import.meta.url), 'utf8')), text = runnables(m).find((r) => r.id === def.lib)?.fence.text ?? '', cut = text.indexOf('// Try it');
  ok(cut > 0, `the example ${def.lib} needs a line "// Try it"`);
  const code = `${text.slice(0, cut)}\n(async () => { let time = 0, up = true, reached = 0; const T = []; const service = async () => { reached++; if (!up) throw new Error("down"); return "fine"; };
const b = createBreaker(service, { limit: ${def.limit}, wait: ${def.wait}, now: () => time });
for (const c of ${J(def.calls)}) { time = c.t; up = c.up; const from = b.state, before = reached; let r; try { await b.call(); r = "ok"; } catch (e) { r = reached === before ? "refused" : "failed"; } T.push([c.t, r, from, b.state]); } console.log(JSON.stringify(T)); })();`;
  const got = lines((await js(code)).ev).at(-1)?.s; ok(got === J(play(def).trace), `the breaker did ${got} but the view shows ${J(play(def).trace)}`);
}
