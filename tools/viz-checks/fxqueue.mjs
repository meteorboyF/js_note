// Runs the shown code with real jQuery 3 and 4. Time is replaced by a clock that the test moves in steps of 10 ms, so positions are exact.
import { simulate } from '../../engine/viz/fxmodel.js';
const clock = `const own=[Date.now,window.requestAnimationFrame,window.setTimeout,window.clearTimeout];let now=1000,raf=[],timers=[],id=1;Date.now=()=>now;window.requestAnimationFrame=(f)=>{raf.push(f);return id++};window.setTimeout=(f,d=0)=>{timers.push({f,at:now+d,id});return id++};window.clearTimeout=(i)=>{timers=timers.filter(t=>t.id!==i)};
const go=(t)=>{while(now<1000+t){now+=10;const r=raf;raf=[];r.forEach(f=>f(now));for(;;){const d=timers.filter(x=>x.at<=now).sort((a,b)=>a.at-b.at)[0];if(!d)break;timers=timers.filter(x=>x!==d);d.f()}}};
const real=console.log,out=[];console.log=(...a)=>out.push(a.join(' '));const $box=$('#box'),snap=()=>real(JSON.stringify([now-1000,parseFloat($box[0].style.left),Math.round($box[0].style.opacity*1000)/1000,$box.queue().length,out]));`;
export default async function ({ def, page, jq, lines, ok, J }) {
  for (const c of def.cases) {
    const steps = simulate(c.lines), times = [...new Set(steps.map((s) => s.t))].filter((t) => t && !c.lines.some((l) => l.at === t));
    const body = c.lines.map((l) => 'snap();' + (l.at ? l.code.replace(/^setTimeout\(\(\) => (.*), (\d+)\);$/, (m, x, t) => `setTimeout(()=>{snap();${x};snap()},${t});`) : l.code)).join('\n');
    const all = [...new Set(steps.map((s) => s.t))].filter(Boolean), js = `${clock}\n${body}\nsnap();\n` + all.map((t) => `go(${t});${times.includes(t) ? 'snap();' : ''}`).join('') + `go(${all.at(-1) + 3000});real(JSON.stringify([parseFloat($box[0].style.left),$box.queue().length,out]));[Date.now,window.requestAnimationFrame,window.setTimeout,window.clearTimeout]=own;`;
    for (const lib of ['jquery3', 'jquery4']) {
      const got = lines((await page({ html: '<div id="box" style="position:absolute;left:0px;opacity:1">box</div>', js, lib: await jq(lib) })).ev).map((l) => l.s), last = steps.at(-1);
      steps.forEach((s, i) => { const want = J([s.t, s.left, s.opacity, s.queue.length, s.log]); ok(got[i] === want, `"${c.name}" ${lib} step ${i}: jQuery ${got[i]} but view ${want}`); });
      ok(got.length === steps.length + 1 && got.at(-1) === J([last.left, last.queue.length, last.log]), `"${c.name}" ${lib}: jQuery ends with ${got.at(-1)}, and there are ${got.length - 1} steps instead of ${steps.length}`);
    }
  }
}
