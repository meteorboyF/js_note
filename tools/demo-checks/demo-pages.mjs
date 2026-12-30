// Clicks every Run button of the demo pages that use content/demos/kit, and compares the output with the output that the page shows before.
// It also proves that the demos never touch the progress key of the course, and that their "delete" button removes everything.
import { serve } from '../serve.mjs';
const J = JSON.stringify, KEY = 'js_note:v1';
export async function demoPages({ chrome, ok, dir, files, left }) {
  const srv = await serve(), p = await chrome.page('about:blank', { width: 375, height: 800, mobile: true });
  try {
    for (const f of files) {
      await p.goto(srv.base + dir + f); await p.until('window.demo?.ready'); await p.eval(`localStorage.setItem('${KEY}','{"keep":1}');0`);
      for (const [i, b] of (await p.eval('demo.boxes.map(({title,expect,vary})=>({title,expect,vary}))')).entries()) {
        for (const turn of ['first', 'second']) { await p.eval(`demo.boxes[${i}].button.click();0`); await p.until(`!demo.boxes[${i}].button.disabled`).catch(() => {}); const got = await p.eval(`demo.boxes[${i}].out.textContent`), same = b.vary ? got.split('\n').length === b.expect.split('\n').length && !/Uncaught/.test(got) : got === b.expect; ok(same, `${f} "${b.title}" (${turn} run): ${J(got)} but the page shows ${J(b.expect)}`); }
      }
      const wide = await p.eval('document.documentElement.scrollWidth-document.documentElement.clientWidth'); ok(wide <= 0, `${f} is ${wide}px too wide on a phone`);
      ok((await p.eval(`localStorage.getItem('${KEY}')`)) === '{"keep":1}', `${f} changed the progress key`);
      await p.eval('(async()=>{await demo.clean?.()})()'); const rest = await p.eval(`(async()=>{${left}})()`); ok(!rest.length, `${f} leaves data behind: ${J(rest)}`);
    }
    const errors = p.errors.filter((e) => !/no-such-file/.test(e)); ok(!errors.length, 'page errors: ' + J(errors));
  } finally { await p.close(); srv.close(); }
}
/** The lesson shows the same code as the sandbox: from //<name> to //</name> in common.js. */
export async function sameCode({ id, ok, example, mark }) {
  const { readFile } = await import('node:fs/promises'), { parseModule, runnables } = await import('../../engine/md.js'), at = (p) => readFile(new URL('../../' + p, import.meta.url), 'utf8');
  const real = new RegExp(`//<${mark}>\\n([\\s\\S]*?)\\n//</${mark}>`).exec(await at('engine/sandbox/common.js'))[1], shown = runnables(parseModule(await at(`content/${id}.md`))).find((r) => r.id === example).fence.text;
  ok(shown.startsWith(real + '\n'), `${example} in the lesson is not the code in engine/sandbox/common.js`);
}
