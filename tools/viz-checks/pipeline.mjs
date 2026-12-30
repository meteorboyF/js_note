// Makes every change of the view in a real page and compares the stages with Chrome's own trace events.
// Set PIPE_PRINT=1 to print what the trace shows.
import { launchChrome } from '../cdp.mjs';
import { STAGES, plan } from '../../engine/viz/pipelinemodel.js';
let line = Promise.resolve(); // a trace covers the whole browser, so views are measured one after another
async function measure(p, def, cases) {
  const events = []; let ended; const all = new Promise((r) => { ended = r; });
  p.on((m) => { if (m.method === 'Tracing.dataCollected') events.push(...m.params.value); if (m.method === 'Tracing.tracingComplete') ended(); });
  await p.s('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.user_timing'] } });
  for (const [i, c] of cases) await p.eval(`(async()=>{const wait=(n)=>new Promise(r=>setTimeout(r,n));document.body.innerHTML=${JSON.stringify(def.html)};${c.setup || ''};
    await wait(130);performance.mark('from${i}');{${c.code}\n}performance.mark('mid${i}');await wait(130);performance.mark('to${i}')})()`);
  await p.s('Tracing.end'); await all;
  const at = (n) => events.find((e) => e.name === n && e.cat.includes('user_timing'));
  return cases.map(([i]) => {
    const a = at('from' + i), b = at('mid' + i), z = at('to' + i), count = (x, y) => Object.fromEntries(STAGES.map((s) => [s.id, events.filter((e) => e.pid === a.pid && e.name === s.event && ['X', 'B', 'I', 'i'].includes(e.ph) && e.ts >= x.ts && e.ts < y.ts).length]).filter(([, n]) => n));
    return { script: count(a, b), frame: Object.keys(count(b, z)) };
  });
}
export default async function ({ def, ok, J }) {
  const mine = line; let free; line = new Promise((r) => { free = r; }); await mine;
  const chrome = await launchChrome();
  try {
    const want = def.cases.map(plan), run = async (cases) => {
      const p = await chrome.page('about:blank', { width: 800, height: 600 }); try { await p.eval(`document.open();document.write('<!doctype html><meta charset=utf-8><style>'+${J(def.css)}+'</style><body>');document.close();0`); return await measure(p, def, cases); } finally { await p.close(); }
    };
    let todo = def.cases.map((c, i) => [i, c]);
    for (const last of [false, true]) { // a busy machine can put unrelated work into a slot, so a different result is measured once more
      const got = await run(todo), bad = todo.filter(([i], k) => J(got[k]) !== J(want[i]));
      if (process.env.PIPE_PRINT && !last) todo.forEach(([, c], k) => console.log(c.code.replace(/\n/g, ' '), J(got[k])));
      if (last) todo.forEach(([i, c], k) => ok(!bad.some(([x]) => x === i), `"${c.label}": trace ${J(got[k])} but view ${J(want[i])}`)); else todo.filter((x) => !bad.includes(x)).forEach(() => ok(true));
      todo = bad; if (!todo.length) break;
    }
    ok(STAGES.length === 5 && def.cases.every((c) => c.say), 'every case needs a last sentence');
  } finally { await chrome.close(); free(); }
}
