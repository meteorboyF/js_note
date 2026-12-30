// Runs learner code away from the page. JS: Web Worker inside a sandboxed iframe
// (opaque origin, no network). HTML: sandboxed iframe with loop guards.
import { guardLoops, syntaxCheck } from './instrument.js';
import { linkFiles, rewriteImports } from './modfiles.js';

const here = new URL('.', import.meta.url);
let parts;
const load = () => (parts ??= Promise.all(['sandbox/common.js', 'sandbox/worker.js', 'sandbox/frame.js', 'sandbox/boot.js'].map(async (p) => {
  const r = await fetch(new URL(p, here)); if (!r.ok) throw new Error('Could not load ' + p); return r.text();
})).catch((e) => { parts = null; throw e; }));

const CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: data:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:";
const esc = (s) => JSON.stringify(s).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');

export const BLOCK_MS = 2000, TOTAL_MS = 10000;

/** Run plain JS. on({k,...}) receives log, uncaught, note, tests, trace. Resolves when finished. */
export function runJS(code, { tests = null, mode = 'script', wait = 0, on = () => {}, traced = false, total = TOTAL_MS } = {}) {
  let stop = () => {};
  const promise = (async () => {
    const bad = syntaxCheck(traced ? '' : code, mode);
    const [common, worker] = await load();
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts'); f.hidden = true; f.title = 'Code sandbox';
    f.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>
const src=${esc(common + '\n' + worker)};
addEventListener('message',(e)=>{ if(e.source!==parent) return;
 if(e.data==='kill'){ w&&w.terminate(); return; }
 w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'}))); w.postMessage(e.data,[e.ports[0]]);});
let w; parent.postMessage('sb-ready','*');
<\/script>`;
    return new Promise((resolve) => {
      const ch = new MessageChannel(); let last = performance.now(), started = false, over = false, beat, cap;
      const finish = (why) => {
        if (over) return; over = true; clearInterval(beat); clearTimeout(cap); removeEventListener('message', ready);
        f.contentWindow?.postMessage('kill', '*'); setTimeout(() => f.remove(), 50); ch.port1.close(); resolve(why);
      };
      stop = () => { on({ k: 'log', level: 'note', text: 'Stopped by you.' }); finish('stopped'); };
      const ready = (e) => { if (e.source !== f.contentWindow || e.data !== 'sb-ready') return; e.source.postMessage({ code, tests, mode, wait, traced }, '*', [ch.port2]); };
      addEventListener('message', ready);
      ch.port1.onmessage = ({ data }) => {
        if (over) return; last = performance.now();
        if (data.k === 'start') { started = true; return; }
        if (data.k === 'pong' || data.k === 'sync-done') return;
        if (data.k === 'done') return finish('done');
        if (data.k === 'uncaught' && bad && data.line == null && /SyntaxError/.test(data.text)) data.line = bad.line;
        if (data.k === 'uncaught') data.text = data.text.replace("Failed to execute 'importScripts' on 'WorkerGlobalScope': ", '');
        on(data);
      };
      beat = setInterval(() => {
        const quiet = performance.now() - last;
        if (started && quiet > BLOCK_MS) { on({ k: 'log', level: 'note', timeout: true, text: `Stopped: the code blocked its thread for ${BLOCK_MS / 1000} seconds. This is usually an infinite loop.` }); return finish('blocked'); }
        if (!started && quiet > 8000) { on({ k: 'log', level: 'note', text: 'The sandbox did not start. Reload the page and try again.' }); return finish('nostart'); }
        if (started) ch.port1.postMessage('ping');
      }, 200);
      cap = setTimeout(() => { on({ k: 'log', level: 'note', timeout: true, text: `Stopped after ${total / 1000} seconds. Something, such as setInterval, was still running.` }); finish('cap'); }, total + 300);
      document.body.append(f);
    });
  })();
  return { promise, stop: () => stop() };
}

/** Build and run an HTML/CSS/JS page inside `holder`. files: {'a.js': code} are served to <script src>. */
export function runHTML(holder, { html = '', css = '', js = '', files = {}, tests = null, title = 'Live preview', lib = '' }, on = () => {}) {
  let over = false, beat, cap, f, resolveDone; const done = new Promise((r) => { resolveDone = r; });
  const end = (why) => { if (over) return; over = true; clearInterval(beat); clearTimeout(cap); removeEventListener('message', onMsg); resolveDone(why); };
  let last = performance.now(), started = false;
  const onMsg = (e) => {
    if (!f || e.source !== f.contentWindow || !e.data || !e.data.sb) return; last = performance.now(); const d = e.data.m;
    if (d.k === 'start') { started = true; return; } if (d.k === 'pong') return;
    on(d); if (d.k === 'tests' || d.k === 'idle') resolveDone(d.k);
  };
  (async () => {
    const [common, , frame, boot] = await load(); if (over) return;
    const bad = syntaxCheck(js, 'script');
    const guarded = guardLoops(js);
    const links = linkFiles(files, html, guardLoops);
    let body = links.html.replace(/(<script\b[^>]*?\ssrc=)(["'])(?:\.\/)?([^"']+)\2/gi, (m, a, q, name) => (name in files ? `${a}${q}${links.urls[name]}${q}` : m));
    // Chrome counts lines from the start of each script in a page made with document.write. `padded` moves each script down to its true line.
    const nl = (t) => t.split('\n').length - 1, SRC = '\n//# sourceURL=about:srcdoc';
    const head = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="${CSP}">`
      + `<script>${(common + '\n' + frame).replace(/<\/script/gi, '<\\/script')}<\/script><style>body{font:16px/1.5 system-ui,sans-serif;margin:12px;color:#1c1b18;background:#fff}${css.replace(/<\/style/gi, '')}</style>${lib ? `<script>${lib}<\/script>` : ''}${links.map}<script>__sbf.html(HTML_AT)<\/script></head><body>\n`;
    const headLines = nl(head);
    const build = (pad) => {
      const down = (n, code) => (pad ? '\n'.repeat(n) + code + SRC : code);
      const inner = body.replace(/(<script\b(?![^>]*\ssrc=)([^>]*)>)([\s\S]*?)(<\/script>)/gi, (m, a, at, c, z, i) => (/\stype=(["']?)(?!module\b|text\/javascript\b)[^\s>]/i.test(at) ? m : a + down(headLines + nl(body.slice(0, i) + a), guardLoops(c)) + z));
      const top = headLines + nl(body) + 2; // JS starts on the line after this one
      return head.replace('HTML_AT', headLines + 1) + inner + `\n<script>__sbf.base(${top},${js ? 1 : 0})<\/script><script>${down(top - 1, '\n' + guarded.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'))}\n<\/script><script>__sbf.end(${tests ? esc(rewriteImports(tests, '', files)) : 'null'},${esc(js)})<\/script></body></html>`;
    };
    f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts allow-forms'); f.title = title;
    addEventListener('message', (onMsg)); 
    beat = setInterval(() => {
      if (started && performance.now() - last > 4000) { on({ k: 'log', level: 'note', timeout: true, text: 'Stopped: the page stopped responding.' }); f.remove(); return end('blocked'); }
      if (!f.isConnected) return end('gone');
      f.contentWindow?.postMessage('sb-ping', '*');
    }, 500);
    const wrap = on; on = (d) => { if (d.text) d.text = links.clean(d.text); if (d.k === 'uncaught' && bad && /SyntaxError/.test(d.text)) d.line = bad.line; if (d.k === 'uncaught') d.text = d.text.replace("Failed to execute 'write' on 'Document': ", ''); /* the sandbox writes the page, the reader's code does not */ wrap(d); };
    // Chrome can run a new page's scripts before the page has a size: offsetHeight is 0 and innerText shows hidden text.
    // So an empty frame loads first (sandbox/boot.js), reports when it has a size, and then writes the page into itself.
    const sized = (e) => { if (e.source !== f.contentWindow || e.data !== 'sb-sized') return; removeEventListener('message', sized); if (!over) f.contentWindow.postMessage({ plain: build(false), padded: build(true) }, '*'); };
    addEventListener('message', sized); done.then(() => removeEventListener('message', sized));
    f.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>${boot.replace(/<\/script/gi, '<\\/script')}<\/script>`;
    holder.replaceChildren(f);
  })();
  return { done, stop: () => { f?.remove(); end('stopped'); } };
}
