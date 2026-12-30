// Plays the steps of the view, and 12 random sequences, with the real History API of Chrome. Compares after every step: address, state, history.length, the events, and the whole list (navigation.entries()).
import { serve } from '../serve.mjs';
import { start, apply } from '../../engine/viz/historymodel.js';
export default async function ({ def, chrome, ok, J }) {
  const srv = await serve(0, (u, req, res) => (u.pathname.startsWith('/h/') ? (res.writeHead(200, { 'content-type': 'text/html' }), res.end('<!doctype html><title>h</title><p id="top">x</p>'), true) : false));
  let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n, runs = [def.ops];
  for (let k = 0; k < 12; k++) runs.push(Array.from({ length: 10 }, (_, i) => [() => ({ op: 'push', url: '/p' + i, state: { page: i } }), () => ({ op: 'replace', url: '/r' + i, state: { page: i } }), () => ({ op: 'hash', url: '#top' }), () => ({ op: 'go', n: -1 }), () => ({ op: 'go', n: 1 }), () => ({ op: 'go', n: -2 }), () => ({ op: 'push', url: '/q' + i, state: { page: i } })][rnd(7)]()));
  try {
    for (const [k, ops] of runs.entries()) {
      const p = await chrome.page(srv.base.replace('js_note/', 'h/x')); await p.s('Page.resetNavigationHistory'); /* forget about:blank */ try {
        let s = start('/x'); const model = ops.map((o) => { s = apply(s, o); return [s.entries[s.index].url, s.entries[s.index].state, s.entries.length, s.events, s.entries.map((e) => e.url), s.index]; });
        const real = await p.eval(`(async()=>{const ops=${J(ops)},want=${J(model.map((x) => J(x)))},out=[],sleep=(n)=>new Promise(r=>setTimeout(r,n)),first=history.length,own=(u)=>{const x=new URL(u);return x.pathname.replace(/^\\/h/,'')+x.search+x.hash};let ev=[];for(const t of['popstate','hashchange'])addEventListener(t,()=>ev.push(t));const base=navigation.currentEntry.index;
          for(const o of ops){ev=[];if(o.op==='push')history.pushState(o.state,'','/h'+o.url);if(o.op==='replace')history.replaceState(o.state,'','/h'+o.url);if(o.op==='hash'){const a=document.createElement('a');a.href=o.url;document.body.append(a);a.click();a.remove()}if(o.op==='go')history.go(o.n);const now=()=>[own(location.href),history.state,history.length-first+1,ev,navigation.entries().slice(base).map(e=>own(e.url)),navigation.currentEntry.index-base];await sleep(60);for(let i=0;i<40&&JSON.stringify(now())!==want[out.length];i++)await sleep(50) /* a busy computer needs longer; a real difference stays */;out.push(now())}return out})()`);
        ops.forEach((o, i) => ok(J(real[i]) === J(model[i]), `run ${k} step ${i + 1} ${J(o)}: Chrome ${J(real[i])} but view ${J(model[i])}`));
      } finally { await p.close(); }
    }
  } finally { srv.close(); }
}
