// Runs the code that the reader sees on a real element with a shadow tree and compares the slots with the picture.
import { distribute, states, lightHTML, shadowHTML } from '../../engine/viz/slotmodel.js';
export default async function ({ def, page, lines, ok, J }) {
  const shot = `console.log(JSON.stringify({slots:[...root.querySelectorAll('slot')].map(s=>[s.name,s.assignedElements().map(x=>x.outerHTML),s.assignedElements().length?'':s.textContent]),lost:[...${def.name}.children].filter(c=>!c.assignedSlot).map(x=>x.outerHTML)}))`;
  const js = `const ${def.name}=document.querySelector('${def.host}');const root=${def.name}.attachShadow({mode:'open'});root.innerHTML=${J(shadowHTML(def.shadow))};\n` + def.steps.map((s) => `${s.code || ''}\n${shot};`).join('\n');
  const got = lines((await page({ html: `<${def.host}>${lightHTML(def.light)}</${def.host}>`, js })).ev).map((l) => l.s);
  const one = (c) => lightHTML([c]);
  states(def).forEach((light, i) => { const d = distribute(def.shadow, light), want = J({ slots: d.slots.filter((s) => s.slot !== undefined).map((s) => [s.slot, s.kids.map(one), s.kids.length ? '' : s.fallback || '']), lost: d.lost.map(one) }); ok(got[i] === want, `step ${i}: page ${got[i]} but view ${want}`); });
  ok(got.length === def.steps.length, `${got.length} steps in the page, ${def.steps.length} in the view`);
}
