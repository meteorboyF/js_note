// Builds the real objects in the sandbox and compares them with the picture: own properties, links, every lookup, every assignment, and `new`.
import { walk, construct, chainOf } from '../../engine/viz/protochainmodel.js';
const HELP = `const show=(x)=>typeof x==='function'?'ƒ '+(x.name||'(anonymous)'):x===undefined?'undefined':JSON.stringify(x);
const own=(o)=>{const r={};for(const k of Reflect.ownKeys(o)){const d=Object.getOwnPropertyDescriptor(o,k);r[String(k)]='value' in d?{v:show(d.value),ro:!d.writable}:{get:!!d.get,set:!!d.set}}return r};`;
export default async function ({ def, js, lines, ok, J }) {
  const run = async (code) => { const l = lines((await js(code)).ev); if (l.length !== 1 || l[0].l !== 'log') throw new Error('unexpected output ' + J(l)); return JSON.parse(l[0].s); };
  const flat = (p) => (p.get !== undefined || p.set ? { get: p.get !== undefined, set: !!p.set } : { v: p.v, ro: !!p.ro }), byKey = (o) => J(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  const objects = async (code, names) => {
    for (const n of names) {
      const o = def.objects[n], real = await run(`${code}\n${HELP}console.log(JSON.stringify({own:own(${n}),proto:Object.getPrototypeOf(${n})===${o.proto}}))`), mine = Object.fromEntries(Object.entries(o.props).map(([k, p]) => [k, flat(p)]));
      ok(real.proto, `${n}: its prototype is not ${o.proto}`);
      const seen = o.more ? Object.fromEntries(Object.entries(real.own).filter(([k]) => Object.hasOwn(mine, k))) : real.own; ok(byKey(seen) === byKey(mine), `${n}: real ${byKey(seen)} but view ${byKey(mine)}`);
    }
  };
  if (def.lookups) {
    await objects(def.code, Object.keys(def.objects));
    for (const c of def.lookups) {
      const m = walk(def, c), what = `${c.on}.${c.key} (${c.op || 'get'})`;
      const real = await run(`${def.code}\n${HELP}const names=[${chainOf(def, c.on).map((n) => `[${J(n)},${n}]`).join(',')}];const path=[];let found=null;for(let o=${c.on};o!==null;o=Object.getPrototypeOf(o)){const n=names.find((x)=>x[1]===o)?.[0]??'?';path.push(n);if(Object.hasOwn(o,${J(c.key)})){found=n;break}}
${c.op === 'set' ? `const before=own(${c.on});let strict='ok';${c.on}.${c.key}=${c.v};const after=own(${c.on});(function(){'use strict';try{${c.on}.${c.key}=${c.v}}catch(e){strict=e.name}})();console.log(JSON.stringify({path,after,strict}))` : `console.log(JSON.stringify({path,found,value:show(${c.on}.${c.key})}))`}`);
      const path = m.steps.at(-1).visited; ok(J(real.path) === J(path), `${what}: real path ${real.path} but view ${path}`);
      if (c.op === 'set') { const want = Object.fromEntries(Object.entries({ ...def.objects[c.on].props, ...m.made }).map(([k, p]) => [k, flat(p)])); ok(byKey(real.after) === byKey(want), `${what}: real ${byKey(real.after)} but view ${byKey(want)}`); ok((real.strict === 'TypeError') === (m.how === 'refused'), `${what}: strict mode gives ${real.strict}, view says ${m.how}`); }
      else ok(real.value === m.result && real.found === m.found, `${what}: real ${real.value} in ${real.found} but view ${m.result} in ${m.found}`);
    }
  }
  for (const c of def.calls || []) { // the same function, with a snapshot of `this` before the body and after every statement
    const src = c.code.split('\n'), steps = construct(def, c), pn = c.fn + '.prototype'; await objects(c.code, [pn]);
    c.body.forEach((b) => ok(src[b.line - 1].trim() === b.code, `line ${b.line} is not ${b.code}`)); ok(src[c.line - 1].includes(c.expr), `line ${c.line} does not contain ${c.expr}`);
    const snapped = src.map((l, i) => { const b = c.body.findIndex((x) => x.line === i + 1); return b < 0 ? l : (b === 0 ? 'snap(this);' : '') + (c.body[b].after ? l + 'snap(this);' : 'snap(this);' + l); }).join('\n');
    const real = await run(`const shots=[];let me;function snap(t){me=t;shots.push({own:Object.fromEntries(Object.entries(t).map(([k,v])=>[k,JSON.stringify(v)])),linked:Object.getPrototypeOf(t)===${pn}})}\n${snapped}\n${HELP}const r=${c.expr};shots.splice(0,shots.length/2);console.log(JSON.stringify({shots,same:r===me,value:show(r)}))`);
    const want = [steps[2], ...steps.filter((s) => s.phase === 2)].map((s) => ({ own: s.props, linked: s.linked })); ok(J(real.shots) === J(want), `${c.expr}: real ${J(real.shots)} but view ${J(want)}`);
    ok(real.same === (c.result === 'this'), `${c.expr}: new ${real.same ? 'returned' : 'did not return'} the new object`); if (!real.same) ok(real.value === c.body.at(-1).returns, `${c.expr}: real ${real.value} but view ${c.body.at(-1).returns}`);
  }
}
