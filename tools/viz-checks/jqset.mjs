// Runs the shown chain call by call with real jQuery 3 and 4 and compares the set, the older sets and the tree with the picture.
import { tree } from '../../engine/viz/jqsetmodel.js';
export default async function ({ id, name, def, page, jq, harness, lines, ok, J }) {
  const pics = await harness.eval(`(async()=>{const m=await import('../engine/viz/jqsetmodel.js'),d=(await import('../content/${id}.viz.js')).default[${J(name)}];return m.chain(d,document.implementation.createHTMLDocument(''))})()`);
  const codes = def.steps.filter((s) => s.code).map((s) => s.code);
  const js = `${tree}\nconst ids=(c)=>c.toArray().map(e=>e.nodeType===9?'document':e.id),shot=()=>{const old=[];for(let p=c&&c.prevObject;p;p=p.prevObject)if(ids(p)[0]!=='document')old.unshift(ids(p));console.log(JSON.stringify({tree:tree(document.body.firstElementChild),set:c?ids(c):[],old}))};let c=null;shot();\n` + codes.map((x, i) => `c=${i ? 'c' : ''}${x};shot();`).join('\n');
  for (const lib of ['jquery3', 'jquery4']) {
    const got = lines((await page({ html: def.html, js, lib: await jq(lib) })).ev).map((l) => l.s);
    pics.forEach((p, i) => ok(got[i] === J(p), `${lib} step ${i}: page ${got[i]} but view ${J(p)}`));
  }
  ok(pics.length === def.steps.length, 'one sentence per picture is needed');
}
