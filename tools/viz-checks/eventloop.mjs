// Runs the shown code in a real page, twice: plain (the printed order) and traced (the order of the lines, and what was printed before each line).
import { play } from '../../engine/viz/loopmodel.js';
import { traceLines } from '../../engine/instrument.js';
export default async function ({ def, page, lines, ok, J }) {
  const steps = play(def.steps, def), html = def.html || '', wait = def.wait || 700, last = steps.at(-1);
  const plain = lines((await page({ html, js: def.code, wait })).ev).map((l) => l.s);
  ok(J(plain) === J(last.out), `the page printed ${J(plain)} but the view shows ${J(last.out)}`);
  const ev = lines((await page({ html, js: `${traceLines(def.code)}\nsetTimeout(()=>console.log('@@'+JSON.stringify(__sb.traceData.map((t)=>[t.line,t.logs,t.stack.length-1]))),${wait - 200})`, wait })).ev).map((l) => l.s);
  const at = ev.findIndex((s) => s.startsWith('@@')), real = JSON.parse(ev[at]?.slice(2) ?? '[]'), deep = !/\basync\b/.test(def.code); // the tracer does not follow the frames of async functions
  const mine = steps.filter((s) => s.line).map((s) => [s.line, s.out.length, s.stack.filter((f) => f !== 'script').length]), cut = (l) => J(l.map((x) => (deep ? x : x.slice(0, 2))));
  ok(J(ev.slice(0, at)) === J(plain), 'the traced run printed something else');
  ok(cut(real) === cut(mine), `[line, lines printed before it${deep ? ', depth of the stack' : ''}] differ\n    real: ${cut(real)}\n    view: ${cut(mine)}`);
  ok(!last.stack.length && !last.micro.length && !last.tasks.length && !last.raf.length && !last.paused.length, 'the view ends with unfinished work');
}
