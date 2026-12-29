// Runs the code that the reader sees in a real page, line by line, and compares the tree with the picture.
export default async function ({ id, name, def, page, jq, harness, lines, ok, J }) {
  const pics = await harness.eval(`(async()=>{const m=await import('../engine/viz/dommodel.js'),d=(await import('../content/${id}.viz.js')).default[${J(name)}];return m.pictures(d,document.implementation.createHTMLDocument('')).map(p=>({body:p.body,vars:p.vars}))})()`);
  const { outline } = await import('../../engine/viz/dommodel.js');
  const shot = (i) => `{const c=document.body.cloneNode(true);c.querySelectorAll('script').forEach(s=>s.remove());const f=(x)=>x&&x.nodeType?outline(x):x&&typeof x==='object'?x.length:x;console.log(JSON.stringify({body:outline(c),vars:{${Object.keys(pics[i].vars).map((k) => `${k}:f(${k})`).join(',')}}}))}`;
  const js = `${outline}\n${shot(0)}\n` + def.steps.filter((s) => s.code).map((s, i) => s.code + '\n' + shot(i + 1)).join('\n');
  const got = lines((await page({ html: def.html, js, lib: await jq(def.lib) })).ev).map((l) => l.s);
  pics.forEach((p, i) => ok(got[i] === J(p), `step ${i}: page ${got[i]} but view ${J(p)}`)); ok(pics.length === def.steps.length, 'one sentence per picture is needed');
}
