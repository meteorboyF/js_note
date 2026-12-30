// Uses the real pages in Chrome like a visitor would, at desktop and phone width.
// Up to four separate browsers run in parallel, because background tabs are throttled.
import { cpus } from 'node:os';
import { modules } from '../content/index.js';
import { readFile } from 'node:fs/promises';
import { parseModule } from '../engine/md.js';
import { serve } from './serve.mjs';
import { launchChrome } from './cdp.mjs';
const arg = process.argv.find((a) => a.startsWith('--base=')), srv = arg ? null : await serve(), base = arg ? arg.slice(7) : srv.base, only = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const fails = []; let count = 0; const t0 = Date.now(), J = JSON.stringify, C = new URL('../content/', import.meta.url);
const HELP = `window.$$=(s,r=document)=>[...r.querySelectorAll(s)];window.sleep=(n)=>new Promise(r=>setTimeout(r,n));window.when=async(f,ms=12000)=>{const t=Date.now();while(!f()){if(Date.now()-t>ms)throw new Error('waited too long for '+f);await sleep(25)}return true};window.b=(t,r=document)=>$$('button',r).find(x=>!x.hidden&&x.textContent.trim().startsWith(t));
window.lines=(o)=>$$('.ln pre',o).map(x=>x.textContent);window.wide=()=>document.documentElement.scrollWidth-document.documentElement.clientWidth;`;
const shard = /--shard=(\d+)\/(\d+)/.exec(process.argv.join(' '))?.slice(1).map(Number) ?? [1, 1];
async function session(name, view, part, [g, of] = [0, 1]) { // g of: this session takes one group of the modules
  const fails = []; // of this session only
  const c = await launchChrome(), p = await c.page('about:blank', view), ok = (v, m) => { count++; if (!v) fails.push(`${name}: ${m}`); }, step = async (m, f) => { try { await f(); } catch (e) { count++; fails.push(`${name}: ${m}: ${e.message.split('\n')[0]}`); } };
  const open = async (h) => { await p.goto('about:blank'); await p.goto(base + h); await p.until(`document.querySelector('main h1')&&!document.querySelector('main').hasAttribute('aria-busy')`); await p.eval(HELP + '0'); };
  const layout = async (m) => { await p.eval(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=1200){scrollTo(0,y);await sleep(40)}for(let i=0;i<5;i++)for(const x of $$('.ed-static').filter(x=>x.checkVisibility())){x.scrollIntoView();await sleep(60)}await when(()=>!$$('.ed-static').some(x=>x.checkVisibility())&&!$$('.viz.loading').length&&!/Loading visualiser/.test(document.body.textContent))})()`); const stray = await p.eval(`(()=>{const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT),o=[];while(w.nextNode()){const n=w.currentNode;if(/^(false|undefined|null|NaN|\\[object .*)$/.test(n.data.trim())&&!n.parentElement.closest('pre,code,dl,option,strong,em,td,.cm-editor,.opts'))o.push(n.parentElement.className+': '+n.data)}return o})()`); ok(!stray.length, `${m} shows stray text: ${stray}`); ok((await p.eval('wide()')) <= 0, `${m} scrolls sideways by ${await p.eval('wide()')}px`); };
  try {
    for (const { id } of modules.filter((m) => (only.length ? only.includes(m.id) && (m.ready || process.env.DRAFT) : m.ready)).filter((m, i) => i % shard[1] === shard[0] - 1).filter((m, i) => i % of === g)) {
      const m = parseModule(await readFile(new URL(id + '.md', C), 'utf8')), rec = JSON.parse(await readFile(new URL(`outputs/${id}.json`, C), 'utf8'));
      if (part === 'learn') await step(id + ' learn', async () => {
        await open(`#/m/${id}/learn`); await p.eval(`$$('main details').forEach(d=>{d.open=true})`); await layout(id + ' learn');
        const r = await p.eval(`(async()=>{const bad=[];let n=0;for(const e of $$('.play')){const run=b('Run',e),t=e.querySelector('.play-t').textContent;if(!run)continue;n++;const o=e.querySelector('.out'),vary=/can differ/.test(e.textContent);const want=lines(o);run.click();e.querySelector('.preview')?.scrollIntoView({block:'center'}) /* a frame out of view gets no animation frames */;await sleep(20);e.querySelector('.preview')?.scrollIntoView({block:'center'});
          await when(()=>e.querySelector('.preview')?lines(o).length>=want.length:b('Run',e)).catch(()=>bad.push(t+': did not finish'));await sleep(120);if(JSON.stringify(lines(o))!==JSON.stringify(want)&&!vary&&!/can differ/.test(o.textContent))bad.push(t+': '+JSON.stringify(lines(o))+' instead of '+JSON.stringify(want));
          const st=b('Step',e);if(st){st.click();await when(()=>e.querySelector('.live').childElementCount);const crash=want.some(x=>/SyntaxError/.test(x));if(!crash&&!e.querySelector('.live .viz'))bad.push(t+': Step failed: '+e.querySelector('.live').textContent);if(wide()>0)bad.push(t+': Step makes the page too wide');st.click()}
          b('Reset',e).click();await sleep(10);if(JSON.stringify(lines(o))!==JSON.stringify(want)){await sleep(60);if(JSON.stringify(lines(o))!==JSON.stringify(want))bad.push(t+': Reset did not restore the output')}}return{n,bad}})()`);
        ok(r.n > 0, 'no runnable examples'); r.bad.forEach((x) => ok(false, `${id} ${x}`)); count += r.n;
      });
      if (part === 'practice') {
        await step(id + ' visualise', async () => {
          await open(`#/m/${id}/visualise`); await layout(id + ' visualise');
          const r = await p.eval(`(async()=>{const bad=[];for(const v of $$('.viz')){const t=v.querySelector('h4').textContent,pos=()=>v.querySelector('.num').textContent,[,n]=pos().split(' / ').map(Number);for(let i=1;i<n;i++){b('Next',v).click();if(!v.querySelector('.say').textContent)bad.push(t+' step '+i+' has no sentence');for(const c of $$('p.lab',v))if(c.offsetHeight>60)bad.push(t+' step '+i+': a caption is '+c.offsetHeight+'px high');for(const f of $$('.frame,.frames,.side',v))if(f.scrollHeight>f.clientHeight+3)bad.push(t+' step '+i+': content is cut off')}if(!pos().startsWith(n+' /'))bad.push(t+': Next stops early');if([...v.querySelectorAll('*')].some(e=>[...e.childNodes].some(c=>c.nodeType===3&&/^(false|undefined|null)$/.test(c.data)&&!e.closest('pre,dl,.src'))))bad.push(t+': stray text');b('Back',v).click();if(!pos().startsWith(n-1+' /'))bad.push(t+': Back failed');v.focus();v.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));if(!pos().startsWith(Math.max(1,n-2)+' /'))bad.push(t+': arrow key failed');const s=v.querySelector('[aria-label=Speed]');s.value='400';b('Play',v).click();await when(()=>pos().startsWith(n+' /'),4000).catch(()=>bad.push(t+': Play failed'))}
            for(const s of $$('.ctl select'))for(const o of s.options){s.value=o.value;s.dispatchEvent(new Event('change'));if(wide()>0)bad.push('too wide')}return bad})()`); r.forEach((x) => ok(false, id + ' ' + x)); count += 4;
        });
        await step(id + ' drills', async () => {
          await open(`#/m/${id}/drills`); await layout(id + ' drills');
          const ans = Object.fromEntries(m.drills.filter((d) => !d.opts.length).map((d) => [d.id, rec[d.id].lines.map((l) => l.s).join('\n') || 'nothing']));
          const r = await p.eval(`(async()=>{const bad=[],ans=${J(ans)};for(const[k,a]of Object.entries(ans)){const e=document.getElementById('drill-'+k);e.querySelector('textarea').value=a;b('Check answer',e).click();if(!/Correct/.test(e.querySelector('.verdict')?.textContent))bad.push(k+': the right answer was rejected');e.querySelector('textarea').value='zzz';b('Check answer',e).click();if(!/Not quite/.test(e.querySelector('.verdict').textContent))bad.push(k+': a wrong answer was accepted')}
            for(const q of $$('[id^=quiz-]')){const all=$$('.opt',q);for(const o of all)if(!o.disabled)o.click();if($$('.opt.ok',q).length!==1)bad.push(q.id+': no correct option');if($$('.opt-why',q).some(w=>w.hidden))bad.push(q.id+': a reason is hidden')}await sleep(100);if(wide()>0)bad.push('answers make the page too wide by '+wide());return bad})()`); r.forEach((x) => ok(false, id + ' ' + x)); count += m.drills.length + m.quiz.length;
        });
        await step(id + ' challenges', async () => {
          await open(`#/m/${id}/challenges`); await layout(id + ' challenges');
          const run = `async(k)=>{const e=document.getElementById('challenge-'+k);b('Run tests',e).click();await sleep(20);await when(()=>e.querySelector('.results .verdict'));return e.querySelector('.results .verdict').classList.contains('ok')}`;
          const s = await p.eval(`(async()=>{const r=${run},o={};for(const k of ${J(m.challenges.map((c) => c.id))}){o[k]=await r(k);const e=document.getElementById('challenge-'+k);let h;while(h=b('Show hint',e))h.click();e.querySelector(':scope>details>summary').click()}return o})()`); await layout(id + ' open solutions'); s.wide = 0;
          ok(s.wide <= 0, id + ' open solutions make the page too wide'); for (const c of m.challenges) ok(s[c.id] === false, `${id} starter ${c.id} passes in the page`);
          const { splitPage } = await import('../engine/md.js'); const code = Object.fromEntries(m.challenges.map((c) => [`${id}/challenge/${c.id}`, c.lang === 'html' ? splitPage(c.solution) : c.solution]));
          await p.eval(`(()=>{const d=JSON.parse(localStorage['js_note:v1']);d.code=${J(code)};localStorage['js_note:v1']=JSON.stringify(d)})()`); await open(`#/m/${id}/challenges`);
          const g = await p.eval(`(async()=>{const r=${run},o={};for(const k of ${J(m.challenges.map((c) => c.id))})o[k]=await r(k);return o})()`); for (const c of m.challenges) ok(g[c.id], `${id} solution ${c.id} fails in the page`);
        });
        const mem = m.challenges.filter((c) => c.memory !== undefined), { splitPage: cut } = await import('../engine/md.js');
        if (mem.length) await step(id + ' from memory', async () => {
          const c = mem[0], k = `${id}/challenge/${c.id}`, form = (t) => J(c.lang === 'html' ? cut(t) : t), E = `document.getElementById('challenge-${c.id}')`, data = () => p.eval(`JSON.parse(localStorage['js_note:v1']).memory?.[${J(k)}]`), set = (f) => p.eval(`(()=>{const d=JSON.parse(localStorage['js_note:v1']);(${f})(d.memory[${J(k)}]);localStorage['js_note:v1']=JSON.stringify(d)})()`);
          const page = `#/m/${id}/challenges`, test = `(async()=>{const e=${E};b('Run tests',e.querySelector('.mem')).click();await sleep(20);await when(()=>e.querySelector('.mem .results .verdict'));return e.querySelector('.mem .results .verdict').classList.contains('ok')})()`;
          await open(page); ok(await p.eval(`${J(mem.map((x) => x.id))}.every(x=>b('Write it from memory',document.getElementById('challenge-'+x)))`), 'a memory button is missing');
          await p.eval(`(async()=>{const x=b('Write it from memory',${E});x.scrollIntoView({block:'center'});x.focus();await sleep(50)})()`); await p.key('Enter'); await p.until(`!!${E}.querySelector('.mem select')`);
          ok(await p.eval(`document.activeElement===${E}.querySelector('.mem select')`), 'memory: the time limit does not get the focus'); ok(await p.eval(`['10','20','30','0'].every(v=>[...${E}.querySelector('.mem select').options].some(o=>o.value===v))`), 'memory: a time limit is missing');
          const hid = `(()=>{const e=${E};return !b('Show hint',e)?.checkVisibility()&&!e.querySelector(':scope>details').checkVisibility()&&!e.querySelector(':scope>.play').checkVisibility()})()`; ok(await p.eval(hid), 'memory: hints, solution or old code are visible before the start');
          await p.eval(`${E}.querySelector('.mem select').value='10'`); await p.key('Tab'); await p.key('Enter'); await p.until(`!!${E}.querySelector('.mem .clock')`); await layout(id + ' memory mode');
          ok(await p.eval(hid), 'memory: hints, solution or old code are visible during an attempt'); if (c.lang !== 'html') ok((await p.eval(`$$('.cm-line',${E}.querySelector('.mem')).map(x=>x.textContent).join('\\n')`)).trimEnd() === c.memory.trimEnd(), 'memory: the editor does not start with the given code');
          const t1 = await p.eval(`${E}.querySelector('.mem .clock').textContent`); await p.eval('sleep(2200)'); const t2 = await p.eval(`${E}.querySelector('.mem .clock').textContent`); ok(/^(9:|10:00)/.test(t1) && t1 !== t2, `memory: the clock does not run (${t1}, ${t2})`);
          ok(await p.eval(test) === false, 'memory: the empty code passes'); ok((await data()).n === 1 && !(await data()).passes, 'memory: the attempt was not counted once');
          await set(`(m)=>{m.run.at-=60000;m.run.code=${form(c.solution)}}`); await open(page); ok(await p.eval(`!!${E}.querySelector('.mem .clock')`), 'memory: an open attempt was lost after a reload'); ok(await p.eval(test), 'memory: the solution fails'); await layout(id + ' memory result');
          const d = await data(); ok(d.n === 1 && d.passes === 1 && d.best >= 60000 && d.best < 180000 && !d.run, 'memory: wrong saved result ' + J(d)); ok(await p.eval(`/Passed in 1:|Passed in 2:/.test(${E}.querySelector('.mem').textContent)`), 'memory: the time is not shown');
          await p.eval(`(async()=>{const e=${E};b('Try again',e).click();await sleep(20);e.querySelector('.mem select').value='10';b('Start',e).click();await sleep(50)})()`); await set(`(m)=>{m.run.at-=600000;m.run.code=${form(c.solution)}}`); await open(page); await p.until(`/Time is up/.test(${E}.querySelector('.mem').textContent)`); ok(await p.eval(test), 'memory: late code cannot be tested');
          const l = await data(); ok(l.n === 2 && l.passes === 1 && l.best === d.best, 'memory: a late attempt changed the results ' + J(l)); await p.eval(`b('Back to the challenge',${E}).click()`); ok(await p.eval(`${E}.querySelector('.mem').hidden&&${E}.querySelector(':scope>.play').checkVisibility()&&/2 attempts, 1 passed/.test(${E}.textContent)`), 'memory: the normal view did not come back');
        });
        await step(id + ' interview', async () => { await open(`#/m/${id}/interview`); await p.eval(`$$('details>summary').forEach(x=>x.click());$$('.item').forEach((e,i)=>b(i%2?'I missed':'I could',e).click())`); await layout(id + ' interview'); });
        await step(id + ' summary', async () => { await open(`#/m/${id}/summary`); await layout(id + ' summary'); await p.eval(`b('Mark module').click();$$('.check input')[0].click()`); await open(`#/m/${id}/summary`); ok(await p.eval(`!!b('Marked as done')&&$$('.check input')[0].checked`), id + ' done mark was not saved'); });
      }
    }
    if (part === 'site') {
      const first = modules.find((m) => m.ready).id; await open(`#/m/${first}/drills`); await p.eval(`b('I don’t know').click()`);
      for (const h of ['#/', '#/review', '#/interview', '#/glossary', '#/progress', '#/search/defer', '#/nope', '#/m/58b/learn']) await step(h, async () => { await open(h); await layout(h); });
      await step('search links', async () => {
        const idx = JSON.parse(await readFile(new URL('search.json', C), 'utf8')), byPage = Map.groupBy(idx.filter((e) => e.u.split('/').length > 4), (e) => e.u.split('/').slice(0, 4).join('/'));
        await open('#/');
        const go = (u) => p.eval(`(async()=>{for(const x of document.querySelector('main').children)x.dataset.old=1;location.hash=${J(u)};await when(()=>!document.querySelector('main>[data-old]')&&document.querySelector('main h1')&&!document.querySelector('main').hasAttribute('aria-busy'))})()`); // inside the app, as a reader clicks
        for (const [u, es] of byPage) { await go(u); const miss = await p.eval(`${J(es.map((e) => e.u.split('/')[4]))}.filter(x=>!document.getElementById(x))`); ok(!miss.length, `search results point to missing places: ${miss}`); }
        await open('#/'); await p.eval(`(async()=>{const s=document.querySelector('.search input');s.value='closures breakpoint'.split(' ')[1];s.dispatchEvent(new Event('input'));await when(()=>$$('.hits li').length>1)})()`); count++;
      });
      await step('review', async () => { await open('#/review'); ok(await p.eval(`!!document.querySelector('.item')&&!!b('Next item')`), 'missed items are not in Review'); });
      await step('timed interview', async () => {
        await open('#/interview'); await p.eval(`document.querySelector('form.setup button[type=submit]').click()`); await p.until(`!!document.querySelector('.clock')`);
        await p.eval(`(async()=>{for(let i=0;i<5;i++){const m=b('Show the model');if(m){m.click();await sleep(20);b('I could').click()}else b('I don’t know').click();const n=b('Next question')||b('Finish');n.click();await sleep(30)}await when(()=>/You got \\d of 5/.test(document.querySelector('main').textContent))})()`); count++;
      });
      await step('progress', async () => {
        await open('#/progress'); const r = await p.eval(`(async()=>{window.confirm=()=>true;const before=JSON.parse(localStorage['js_note:v1']);const text=JSON.stringify({app:'js_note',data:before});b('Erase').click();await sleep(80);const empty=!Object.keys(JSON.parse(localStorage['js_note:v1']).items).length;
          const put=async(t)=>{const i=document.getElementById('imp'),d=new DataTransfer();d.items.add(new File([t],'p.json'));i.files=d.files;i.dispatchEvent(new Event('change'));await sleep(200)};await put('{"x":1}');const refused=/Import failed/.test(document.querySelector('.imp-msg').textContent);await put(text);const back=JSON.stringify(JSON.parse(localStorage['js_note:v1']).items)===JSON.stringify(before.items);return{empty,refused,back}})()`); ok(r.empty, 'Erase failed'); ok(r.refused, 'a bad import file was accepted'); ok(r.back, 'import did not restore progress');
      });
      await step('endless loop', async () => {
        await open('#/m/01/learn'); const r = await p.eval(`(async()=>{const e=$$('.play').find(x=>b('Run',x));e.scrollIntoView();await when(()=>e.querySelector('.cm-content'));const c=e.querySelector('.cm-content');c.focus();await sleep(300);document.execCommand('selectAll');document.execCommand('insertText',false,'while(true){}');await sleep(100);b('Run',e).click();let ticks=0,max=0,l=performance.now();const t=setInterval(()=>{const n=performance.now();max=Math.max(max,n-l);l=n;ticks++},20);await when(()=>/Stopped/.test(e.querySelector('.out').textContent),6000);clearInterval(t);return{ticks,max,code:c.textContent}})()`); ok(/while/.test(r.code), 'could not type in the editor'); ok(r.max < 400, `the page froze for ${Math.round(r.max)} ms during an endless loop`);
      });
      await step('keyboard and theme', async () => {
        await open('#/'); await p.key('Tab'); ok(await p.eval(`document.activeElement.className==='skip'`), 'the first Tab stop is not the skip link'); await p.key('/'); 
        const t = await p.eval(`(()=>{const x=$$('button').find(q=>/^Theme/.test(q.ariaLabel));x.click();x.click();return document.documentElement.dataset.theme})()`); ok(t === 'dark', 'theme button failed');
        if (view.width < 900) { await p.eval(`$$('button').find(q=>q.ariaLabel==='Open course menu').click()`); ok(await p.eval(`document.querySelector('dialog').open`), 'the menu did not open'); await p.key('Escape'); ok(!(await p.eval(`document.querySelector('dialog').open`)), 'Escape did not close the menu'); }
        const low = await p.eval(`(()=>{const L=(c)=>{const x=document.createElement('canvas').getContext('2d',{willReadFrequently:true});x.fillStyle=c;x.fillRect(0,0,1,1);const[r,g,b]=[...x.getImageData(0,0,1,1).data].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};const out=[],s=document.createElement('span');document.body.append(s);const col=(v)=>{s.style.color='var('+v+')';return getComputedStyle(s).color};
          for(const th of['light','dark']){document.documentElement.dataset.theme=th;for(const[f,b]of[['--ink','--bg'],['--dim','--bg'],['--dim','--panel'],['--dim','--panel2'],['--dim','--now-soft'],['--link','--bg'],['--link','--panel'],['--now-ink','--now'],['--ok','--ok-bg'],['--bad','--bad-bg'],['--bad','--panel'],['--c-key','--bg'],['--c-str','--bg'],['--c-num','--bg'],['--c-com','--bg'],['--c-fn','--bg'],['--c-prop','--bg']]){const a=L(col(f)),c=L(col(b)),r=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);if(r<4.5)out.push(th+' '+f+' on '+b+' '+r.toFixed(2))}}return out})()`); ok(!low.length, 'low contrast: ' + low);
      });
    }
    for (const e of new Set(p.errors)) ok(false, 'page error: ' + e);
  } finally { await c.close(); }
  console.log(`${name}: done at ${((Date.now() - t0) / 1000).toFixed(1)} s`); return fails;
}
const D = { width: 1280, height: 900 }, M = { width: 375, height: 812, mobile: true, dark: true, reduced: true };
const all = fails, retry = [], run = async (...a) => { const f = await session(...a); if (f.length) retry.push([a, f]); };
const groups = { practice: only.length === 1 ? 1 : 2, learn: only.length === 1 ? 1 : 4, site: 1 }; // short sessions, still only a few browsers at once
const jobs = ['learn', 'practice', ...(process.env.DRAFT || shard[0] !== 1 ? [] : ['site'])].flatMap((x) => Array.from({ length: groups[x] }, (_, g) => ['desktop', 'phone'].map((v) => () => run(`${v} ${x}${groups[x] > 1 ? ' ' + (g + 1) : ''}`, v === 'phone' ? M : D, x, [g, groups[x]])))).flat();
await Promise.all(Array.from({ length: cpus().length >= 8 ? 6 : 4 }, async () => { while (jobs.length) await jobs.shift()(); })); // fewer browsers at once on small machines
 for (const [a, first] of retry) { const f = await session(...a); console.log(`${f.length ? 'failed twice' : 'passed on the second run, alone'}: ${first.join('; ').slice(0, 300)}`); all.push(...f); } // a real error fails twice
srv?.close();
console.log(`${count} interface checks in ${((Date.now() - t0) / 1000).toFixed(1)} s on ${base}`);
if (fails.length) { console.log(`${fails.length} FAILED`); fails.forEach((f) => console.log(' - ' + f)); process.exit(1); } console.log('All passed.'); process.exit(0); // do not wait for idle sockets
