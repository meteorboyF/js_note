// Opens the real demo pages of module 33a on a local server that, like GitHub Pages, sends no special headers.
import { serve } from '../serve.mjs';
export default async function ({ chrome, ok }) {
  const srv = await serve(), origin = `http://demo33a.localhost:${srv.port}`, root = origin + '/js_note/', memory = root + 'content/demos/33a-shared-memory/', shared = root + 'content/demos/33a-shared-worker/', pages = [];
  const open = async (u) => { const p = await chrome.page(u); pages.push(p); return p; };
  try {
    const p = await open(memory); await p.until('self.crossOriginIsolated&&!document.getElementById("safe").disabled');
    ok(await p.eval('typeof SharedArrayBuffer') === 'function', 'SharedArrayBuffer is missing after the reload');
    await p.eval('document.getElementById("safe").click()'); await p.until('document.querySelectorAll("#result li").length===1');
    ok(/^Atomics\.add: 2,000,000 of 2,000,000, lost: 0$/.test(await p.eval('document.querySelector("#result li").textContent')), 'Atomics.add lost updates');
    await p.eval('document.getElementById("unsafe").click()'); await p.until('document.querySelectorAll("#result li").length===2');
    const text = await p.eval('document.querySelectorAll("#result li")[1].textContent'); ok(/^cells\[0\]\+\+: [\d,]+ of 2,000,000, lost: [\d,]+$/.test(text), 'unexpected text: ' + text);
    ok(await p.eval('navigator.serviceWorker.getRegistrations().then(l=>l.map(r=>r.scope).join())') === memory, 'the scope is not the demo folder');
    const site = await open(root); ok(await site.eval('navigator.serviceWorker.controller===null&&!self.crossOriginIsolated'), 'the course site is controlled by the demo'); await site.close(); pages.pop();
    ok(await p.eval('caches.keys().then(k=>k.length)') === 0, 'the demo stores data');
    await p.eval('document.getElementById("remove").click()'); await p.until('/removed/.test(document.getElementById("status").textContent)'); ok(await p.eval('navigator.serviceWorker.getRegistrations().then(l=>l.length)') === 0, 'the service worker was not removed');
    const a = await open(shared), b = await open(shared); await a.until('/tabs: 2/.test(document.getElementById("status").textContent)');
    await a.eval('document.getElementById("add").click()'); await b.eval('document.getElementById("add").click()');
    for (const x of [a, b]) await x.until('document.getElementById("status").textContent==="Clicks: 2, tabs: 2"');
    ok(true, ''); for (const x of [p, a, b]) ok(!x.errors.length, 'page errors: ' + x.errors);
  } finally { await Promise.all(pages.map((p) => p.close().catch(() => {}))); srv.close(); }
}
