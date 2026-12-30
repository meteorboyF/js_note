// Minimal Chrome DevTools Protocol client. No dependencies: uses Node's built-in WebSocket.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export async function launchChrome() {
  const dir = await mkdtemp(join(tmpdir(), 'jsnote-'));
  const bin = process.env.CHROME || 'google-chrome';
  const p = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const stop = () => p.kill(); process.once('exit', stop); // never leave a browser behind if a check crashes
  const wsUrl = await new Promise((res, rej) => { let b = ''; const t = setTimeout(() => rej(new Error('Chrome did not start: ' + b)), 20000); p.stderr.on('data', (d) => { b += d; const m = /ws:\/\/\S+/.exec(b); if (m) { clearTimeout(t); res(m[0]); } }); p.on('error', rej); });
  const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map(), subs = new Map();
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); if (!w) return; /* answered after its time limit */ m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } else for (const f of subs.get(m.sessionId) || []) f(m); };
  // Chrome sometimes never answers. After LIMIT ms the command fails, and so does every later command to that page, so a check can never hang.
  const LIMIT = 90000, dead = new Set();
  const send = (method, params = {}, sessionId) => new Promise((a, b) => {
    if (dead.has(sessionId)) return b(new Error('Chrome stopped answering on this page'));
    const n = ++id, t = setTimeout(() => { wait.delete(n); if (sessionId) dead.add(sessionId); b(new Error(`Chrome did not answer ${method} in ${LIMIT / 1000} s: ${String(params.expression ?? '').slice(0, 160)}`)); }, LIMIT);
    wait.set(n, [(v) => { clearTimeout(t); a(v); }, (e) => { clearTimeout(t); b(e); }, sessionId]); ws.send(JSON.stringify({ id: n, method, params, sessionId }));
  });
  const lost = (sessionId, why) => { dead.add(sessionId); for (const [n, [, no, s]] of wait) if (s === sessionId) { wait.delete(n); no(new Error(why)); } };
  ws.onclose = () => { for (const [, no] of wait.values()) no(new Error('Chrome closed the connection')); wait.clear(); };
  const version = (await send('Browser.getVersion')).product;
  return {
    version,
    async page(url, { width = 1280, height = 900, mobile = false, dark = false, reduced = false } = {}) {
      const { targetId } = await send('Target.createTarget', { newWindow: true, url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const s = (m, a) => send(m, a, sessionId), errors = []; subs.set(sessionId, [(m) => {
        if (m.method === 'Inspector.targetCrashed') lost(sessionId, 'the tab crashed');
        if (m.method === 'Page.javascriptDialogOpening') { errors.push(`a ${m.params.type} dialog opened: ${m.params.message}`); s('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); } // an open dialog blocks every other command
        if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
        if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
      }]);
      await Promise.all([s('Runtime.enable'), s('Page.enable'), s('Log.enable'), s('Inspector.enable')]);
      await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
      if (mobile) await s('Emulation.setTouchEmulationEnabled', { enabled: true });
      await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
      const page = {
        errors, s,
        on(f) { subs.get(sessionId).push(f); }, // every protocol event of this page, for example trace data
        async eval(expr) { const r = await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
        async goto(u) { await s('Page.navigate', { url: u }); await page.until('document.readyState==="complete"'); },
        async until(expr, ms = 15000) { const t = Date.now(); for (;;) { try { if (await page.eval(`!!(${expr})`)) return; } catch (e) { if (!/context|navigat/i.test(e.message)) throw e; } if (Date.now() - t > ms) throw new Error('Timed out waiting for ' + expr); await new Promise((r) => setTimeout(r, 40)); } },
        async shot(file, full = false) { const { writeFile } = await import('node:fs/promises'); const r = await s('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full }); await writeFile(file, Buffer.from(r.data, 'base64')); },
        async key(key, o = {}) { const code = { Tab: 9, Enter: 13, ArrowRight: 39, ArrowLeft: 37, Escape: 27, ' ': 32 }[key]; const base = { key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: code, modifiers: o.mod || 0 }; await s('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: key === 'Enter' ? '\r' : key === ' ' ? ' ' : undefined }); await s('Input.dispatchKeyEvent', { type: 'keyUp', ...base }); },
        close: () => send('Target.closeTarget', { targetId }),
      };
      if (url) await page.goto(url);
      return page;
    },
    async close() { try { await Promise.race([send('Browser.close'), new Promise((r) => setTimeout(r, 1500))]); } catch { /* gone */ } ws.close(); p.kill(); process.off('exit', stop); await new Promise((r) => setTimeout(r, 300)); await rm(dir, { recursive: true, force: true, maxRetries: 5 }).catch(() => {}); },
  };
}
