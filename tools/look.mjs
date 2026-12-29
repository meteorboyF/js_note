// node tools/look.mjs NN tab [nextClicks] [height] [scrollToSelector]   screenshots at 1280px dark and 375px light, into .shots/
import { mkdir } from 'node:fs/promises'; import { serve } from './serve.mjs'; import { launchChrome } from './cdp.mjs';
const [, , id, tab = 'learn', n = '0', height = '1300', sel = ''] = process.argv; process.env.DRAFT ||= id;
const s = await serve(), dir = new URL('../.shots/', import.meta.url).pathname, sleep = (ms) => new Promise((r) => setTimeout(r, ms)); await mkdir(decodeURIComponent(dir), { recursive: true });
await Promise.all([['desktop', 1280, true], ['phone', 375, false]].map(async ([name, width, dark]) => { const c = await launchChrome(); try {
  const p = await c.page(`${s.base}#/m/${id}/${tab}`, { width, height: +height, mobile: width < 500, dark }); await sleep(1500);
  if (sel) await p.eval(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView();0`), await sleep(900);
  await p.eval(`for(let i=0;i<${+n};i++)[...document.querySelectorAll('.viz button')].filter(b=>/Next/.test(b.textContent)).forEach(b=>b.click());0`); await sleep(400);
  const f = `${decodeURIComponent(dir)}${id}-${tab}-${name}.png`; await p.shot(f); console.log(f); if (p.errors.length) console.log(p.errors);
} finally { await c.close(); } })); process.exit(0);
