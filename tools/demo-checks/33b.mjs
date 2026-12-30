// The offline demo of module 33b in a real browser: install, control, offline (the server is really switched off), update, removal.
// flows.lifecycle records the states of real service workers for the visualiser.
import { serve } from '../serve.mjs';
const VERSION_ASK = `const ver=(w)=>w?new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=(e)=>r('version '+e.data);w.postMessage('version',[c.port2])}):Promise.resolve('')`;
export default async function ({ chrome, ok }) {
  let version = '1'; const extra = async (u, req, res) => { if (version === '1' || !u.pathname.endsWith('/33b-offline/sw.js')) return false; const { readFile } = await import('node:fs/promises'); const t = await readFile(new URL('../../content/demos/33b-offline/sw.js', import.meta.url), 'utf8'); res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); res.end(t.replace('const VERSION = "1"', `const VERSION = "${version}"`)); return true; };
  let srv = await serve(0, extra); const root = `http://demo33b.localhost:${srv.port}/js_note/`, demo = root + 'content/demos/33b-offline/', p = await chrome.page('about:blank');
  const h1 = () => p.eval('document.querySelector("h1").textContent'), state = (t) => p.until(`document.getElementById('state')?.textContent.includes(${JSON.stringify(t)})`);
  try {
    await p.goto(root); await p.eval(`caches.open('someone-else').then((c)=>c.put('x',new Response('keep')))`);
    await p.goto(demo); await state('controlled by service worker version 1');
    ok(await p.eval('navigator.serviceWorker.getRegistrations().then(l=>l.map(r=>r.scope).join())') === demo, 'the scope is not the demo folder');
    await p.goto(demo + 'first.html'); ok(await h1() === 'Page 1', 'page 1 does not open online');
    await p.goto(root); ok(await p.eval('navigator.serviceWorker.controller===null'), 'the demo controls the course site');
    const port = srv.port; srv.close(); await p.eval(`fetch('${root}icon.svg?'+Date.now()).then(()=>'online',()=>'offline')`).then((x) => ok(x === 'offline', 'the server still answers'));
    await p.goto(demo); ok(await h1() === 'This page works offline', 'the start page does not open offline'); await state('version 1');
    ok(await p.eval('getComputedStyle(document.getElementById("state")).fontWeight') === '600', 'the style sheet is missing offline');
    await p.goto(demo + 'first.html'); ok(await h1() === 'Page 1', 'a visited page does not open offline');
    await p.goto(demo + 'second.html'); ok(await h1() === 'You are offline', 'an unknown page does not show the offline page');
    srv = await serve(port, extra); await p.goto(demo + 'second.html'); ok(await h1() === 'Page 2', 'the network is not used after the connection is back');
    await p.goto(demo); await state('version 1'); version = '2'; await p.eval('document.getElementById("check").click()'); await p.until('!document.getElementById("update").hidden');
    await state('version 1'); ok(true, ''); await p.eval('document.getElementById("use").click()'); await state('controlled by service worker version 2');
    ok(await p.eval('caches.keys().then(k=>k.sort().join())') === 'js_note-33b-pages,js_note-33b-shell-2,someone-else', 'wrong caches after the update: ' + await p.eval('caches.keys().then(k=>k.join())'));
    await p.eval('document.getElementById("remove").click()'); await state('Removed');
    ok(await p.eval('Promise.all([caches.keys(),navigator.serviceWorker.getRegistrations()]).then(([k,r])=>k.join()+r.length)') === 'someone-else0', 'the demo leaves something behind, or removed foreign data');
    const bad = p.errors.filter((e) => !/ERR_CONNECTION|ERR_FAILED|Failed to load resource|Failed to fetch/.test(e)); ok(!bad.length, 'page errors: ' + bad); // failed requests are expected while the server is off
  } finally { await p.close(); srv.close(); }
}
export const flows = {
  async lifecycle({ chrome, case: c }) {
    let n = 1; const srv = await serve(0, (u, req, res) => { if (!u.pathname.startsWith('/js_note/__lc/')) return false; const sw = u.pathname.endsWith('sw.js'); res.writeHead(200, { 'content-type': sw ? 'text/javascript' : 'text/html', 'cache-control': 'no-store' }); res.end(sw ? `const V=${n};oninstall=(e)=>{${c.skip ? 'skipWaiting();' : ''}e.waitUntil(new Promise(r=>setTimeout(r,80)))};onactivate=(e)=>e.waitUntil(new Promise(r=>setTimeout(r,80)));onmessage=(e)=>e.ports[0].postMessage(V);onfetch=()=>{}` : `<!doctype html><link rel=icon href="data:,"><script>${VERSION_ASK};let reg;const log=[];const names=new Map();navigator.serviceWorker.addEventListener('controllerchange',()=>log.push([names.get(navigator.serviceWorker.controller),'controls']));const track=(w,v)=>names.set(w,v)&&w.addEventListener('statechange',()=>log.push([v,w.state]));const go=async(v,f)=>{const r=await f();const w=r.installing;log.push([v,w.state]);track(w,v);return 0};const look=async()=>{const r=await navigator.serviceWorker.getRegistration();return{Installing:await ver(r?.installing),Waiting:await ver(r?.waiting),Active:await ver(r?.active),Page:await ver(navigator.serviceWorker.controller)||'no service worker'}}</script>`); return true; });
    const url = `http://lc${c.skip ? 2 : 1}.localhost:${srv.port}/js_note/__lc/`, out = []; let p = await chrome.page(url); let box = { Installing: '', Waiting: '', Active: '', Page: 'no service worker' };
    const push = (on, now) => { box = { ...box, ...now }; out.push({ on, ...box }); }, ends = async (state, v) => { await p.until(`log.some(([a,b])=>a===${v}&&b==='${state}')`); };
    const play = async (v) => { for (const [w, s] of (await p.eval('log.splice(0)')).filter(([w]) => w === v)) if (s === 'installing') push('Installing', { Installing: 'version ' + w }); else if (s === 'installed') push('Waiting', { Installing: '', Waiting: 'version ' + w }); else if (s === 'activating') push('Active', { Waiting: '', Active: `version ${w}, activating` }); else if (s === 'activated') push('Active', { Active: 'version ' + w }); else if (s === 'controls') push('Page', { Page: 'version ' + w }); };
    const real = async () => { const r = await p.eval('look()'); if (JSON.stringify(r) !== JSON.stringify(box)) push('Page', r); };
    try {
      push('Page', await p.eval('look()')); await p.eval(`go(1,()=>navigator.serviceWorker.register('sw.js'))`); await ends('activated', 1); await play(1); await real();
      await p.goto(url); await real(); n = 2;
      await p.eval(`go(2,async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();return r})`); await ends(c.skip ? 'activated' : 'installed', 2); await play(2); await real();
      if (!c.skip) { await p.goto(url); push('Page', await p.eval('look()')); await p.close(); await new Promise((r) => setTimeout(r, 700)); p = await chrome.page(url); await p.until(`navigator.serviceWorker.controller&&navigator.serviceWorker.controller.state==='activated'`); push('Page', await p.eval('look()')); }
      return out;
    } finally { await p.close(); srv.close(); }
  },
};
