// Runs the drills and examples in Firefox (WebDriver BiDi) and lists where it differs from the recorded Chrome output.
// Differences are information, not failures: engines word their error messages differently.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { modules } from '../content/index.js';
import { parseModule, runnables, splitPage } from '../engine/md.js';
import { serve } from './serve.mjs';
// The Ubuntu snap build of Firefox cannot read /tmp, so its profile goes in the snap's own folder.
const snap = join(homedir(), 'snap/firefox/common'), dir = await mkdtemp(join(existsSync(snap) ? snap : tmpdir(), 'jsnote-ff-')), srv = await serve();
const p = spawn(process.env.FIREFOX || 'firefox', ['--headless', '--no-remote', '--profile', dir, '--remote-debugging-port', '0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let ws, bad = 0;
try {
  const url = await new Promise((res, rej) => { let b = ''; const t = setTimeout(() => rej(new Error('Firefox did not start: ' + b.slice(-500))), 15000); p.once('exit', () => rej(new Error('Firefox exited early: ' + b.slice(-500)))); p.stderr.on('data', (d) => { b += d; if (/Could not find profile/.test(b)) rej(new Error(b)); const m = /WebDriver BiDi listening on (ws:\/\/\S+)/.exec(b); if (m) { clearTimeout(t); res(m[1]); } }); });
  ws = new WebSocket(url + '/session'); await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('BiDi connection failed')); });
  let id = 0; const wait = new Map(); ws.onmessage = ({ data }) => { const m = JSON.parse(data), w = wait.get(m.id); if (w) { wait.delete(m.id); m.type === 'error' ? w[1](new Error(m.message)) : w[0](m.result); } };
  const send = (method, params) => new Promise((a, b) => { wait.set(++id, [a, b]); ws.send(JSON.stringify({ id, method, params })); });
  const s = await send('session.new', { capabilities: {} }), ctx = (await send('browsingContext.getTree', {})).contexts[0].context;
  await send('browsingContext.navigate', { context: ctx, url: srv.base + 'tools/harness.html', wait: 'complete' });
  const ev = async (x) => { const r = await send('script.evaluate', { expression: `(async()=>JSON.stringify(await (${x})))()`, target: { context: ctx }, awaitPromise: true }); if (r.type === 'exception') throw new Error(r.exceptionDetails.text); return JSON.parse(r.result.value); };
  for (let i = 0; i < 50 && !(await ev('window.ready===true')); i++) await new Promise((r) => setTimeout(r, 100));
  console.log('Firefox', s.capabilities.browserVersion);
  for (const { id: mod } of modules.filter((m) => (process.argv.length < 3 ? m.ready : process.argv.includes(m.id) && (m.ready || process.env.DRAFT)))) {
    const C = new URL('../content/', import.meta.url), m = parseModule(await readFile(new URL(mod + '.md', C), 'utf8')), rec = JSON.parse(await readFile(new URL(`outputs/${mod}.json`, C), 'utf8')), list = runnables(m).filter((r) => r.fence.flags[0] !== 'node'); let same = 0;
    await Promise.all(list.map(async ({ id: ex, fence: f }) => {
      const lib = f.lib ? await readFile(new URL(`../vendor/jquery/${f.lib === 'jquery3' ? 'jquery-3.8.0' : 'jquery-4.1.0'}.min.js`, import.meta.url), 'utf8') : '';
      const o = JSON.stringify(f.flags[0] === 'play' ? { ...splitPage(f.text), lib, wait: +f.wait || 0 } : { mode: f.mode || 'script', wait: +f.wait || 0 });
      const r = await ev(f.flags[0] === 'play' ? `page(${o})` : `js(${JSON.stringify(f.text)},${o})`), shape = (t) => (f.flags.includes('vary') || f.vary !== undefined ? t.replace(/\d+/g, '#') : t), got = r.ev.filter((e) => e.k === 'log' || e.k === 'uncaught').map((e) => shape(e.text)), want = rec[ex].lines.map((l) => shape(l.s)); // random examples: compare the form only
      if (JSON.stringify(got) === JSON.stringify(want)) return same++;
      const type = (x) => (/^Uncaught/.test(x) ? /(\w*Error)/.exec(x)?.[1] || x : x), wording = JSON.stringify(got.map(type)) === JSON.stringify(want.map(type)); if (!wording) bad++;
      console.log(`${mod} ${ex}: ${wording ? 'only the error wording differs' : 'OUTPUT DIFFERS'}\n   Chrome:  ${want.join(' / ')}\n   Firefox: ${got.join(' / ')}`);
    }));
    console.log(`${mod}: ${same} of ${list.length} identical`);
  }
  await send('browser.close', {}).catch(() => {}); // a snap build cannot be stopped with a signal
} finally { ws?.close(); p.on('error', () => {}); try { p.kill(); } catch { /* already closed */ } srv.close(); if (p.exitCode === null) await Promise.race([new Promise((r) => p.once('close', r)), new Promise((r) => setTimeout(r, 5000))]); await rm(dir, { recursive: true, force: true, maxRetries: 5 }).catch(() => {}); }
process.exit(bad ? 1 : 0);
