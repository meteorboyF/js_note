// Code playgrounds: plain JS with a console, and HTML/CSS/JS with a live preview.
import { h, btn, icon, copy } from './ui.js';
import { editor } from './editor.js';
import { runJS, runHTML } from './runner.js';
import { splitFiles, splitPage } from './md.js';

export function outputPane() {
  const list = h('div', { class: 'out-list' }), label = h('span', { class: 'out-label' }, 'Console');
  const el = h('div', { class: 'out', role: 'region', 'aria-label': 'Console output', tabIndex: 0, hidden: true }, label, list);
  let queue = [], raf = 0, onLine = null;
  const flush = () => { raf = 0; const f = document.createDocumentFragment(); for (const d of queue) f.append(row(d)); queue = []; list.append(f); };
  const hint = (t) => (/(document|window|alert|prompt|confirm|localStorage) is not defined/.test(t) ? 'This console runs in a Web Worker, which has no page. Use an HTML playground for DOM code.' : /(require|process|__dirname) is not defined/.test(t) ? 'This name exists in Node, not in the browser.' : '');
  const row = (d) => {
    const lvl = d.k === 'uncaught' ? 'error' : d.level;
    const r = h('div', { class: 'ln ' + lvl }, lvl !== 'log' && lvl !== 'info' && icon(lvl === 'note' ? 'note' : 'trap'), h('pre', {}, d.text));
    if (d.line) r.append(onLine ? h('button', { type: 'button', class: 'link', onclick: () => onLine(d.line) }, 'line ' + d.line) : h('span', { class: 'dim' }, 'line ' + d.line));
    if (d.html) r.append(h('span', { class: 'dim' }, 'HTML line ' + d.html));
    const hn = d.k === 'uncaught' && hint(d.text); return hn ? h('div', {}, r, h('p', { class: 'dim small' }, hn)) : r;
  };
  return {
    el, set onLine(f) { onLine = f; },
    label(t) { label.textContent = t; }, clear() { queue = []; list.replaceChildren(); },
    add(d) { if (d.k === 'clear') return this.clear(); if (d.k !== 'log' && d.k !== 'uncaught') return; el.hidden = false; queue.push(d); raf ||= requestAnimationFrame(flush); },
    status(t) { el.hidden = false; label.textContent = t; },
  };
}
const envName = (rec) => (rec?.env ? rec.env.replace(/(\d+)\.[\d.]+/, '$1') : '');
export function showRecorded(out, rec) {
  if (!rec) return; out.clear(); out.status(rec.vary ? `Example output (${envName(rec)}). Yours can differ.` : `Output from ${envName(rec)}`);
  if (!rec.lines.length) return out.label(`No console output (${envName(rec)})`);
  rec.lines.forEach((l) => out.add({ k: l.l === 'uncaught' ? 'uncaught' : 'log', level: l.l, text: l.s, line: l.line, html: l.html }));
}

export function jsPlay({ code, title, mode = 'script', wait = 0, rec, node = false, step = true, onCode, saved }) {
  const out = outputPane(); let job = null; const all = code, parts = node ? splitFiles(code) : { code, files: {} }, more = Object.entries(parts.files); code = parts.code;
  const fig = (n, el) => h('figure', { class: 'codefig' }, h('figcaption', {}, n), el);
  const ed = editor({ code: saved ?? code, label: title || 'Code editor', onRun: () => run(), onChange: (v) => onCode?.(v), readOnly: node }); out.onLine = (n) => ed.goto(n);
  const live = h('div', { class: 'live' });
  const run = async () => {
    if (node) return; job?.stop(); out.clear(); out.status('Running…'); runB.hidden = true; stopB.hidden = false;
    const mine = (job = runJS(ed.value, { mode, wait: +wait, on: (d) => { if (job === mine) out.add(d); } })); let any = false;
    try { await mine.promise; } catch (e) { out.add({ k: 'uncaught', text: 'The runner failed to start: ' + e.message }); any = true; }
    if (job !== mine) return; job = null; out.label('Console'); runB.hidden = false; stopB.hidden = true; if (document.activeElement === document.body) runB.focus({ preventScroll: true });
    requestAnimationFrame(() => { if (!any && !out.el.querySelector('.ln')) out.label('Finished. Nothing was logged.'); });
  };
  const runB = btn('Run', 'play', run, 'go'), stopB = btn('Stop', 'stop', () => job?.stop(), 'go', { hidden: true });
  const stepB = step && !node && mode !== 'module' && btn('Step', 'step', async () => {
    if (live.childElementCount) { live.replaceChildren(); return; }
    const { liveStepper } = await import('./viz/stepper.js'); live.replaceChildren(await liveStepper(ed.value));
  }, '', { title: 'Step through this code line by line' });
  const copyB = btn('Copy', 'copy', () => copy(more.length ? all.replace(/^=== file (.*)$/gm, '// $1') : ed.value, copyB));
  const el = h('div', { class: 'play' }, h('div', { class: 'bar' }, h('span', { class: 'play-t' }, title || (node ? 'Node' : 'JavaScript')),
    node ? h('span', { class: 'tag' }, 'Run this in Node') : [runB, stopB, stepB], !node && btn('Reset', 'reset', () => { job?.stop(); ed.value = code; onCode?.(null); live.replaceChildren(); out.clear(); rec ? showRecorded(out, rec) : (out.el.hidden = true); }), copyB), more.length ? [fig(mode === 'module' ? 'main.mjs' : 'main.cjs', ed.el), more.map(([n, c]) => fig(n, editor({ code: c, label: n + ', read only', readOnly: true }).el))] : ed.el, out.el, live);
  if (rec) showRecorded(out, rec);
  return { el, ed, out, run };
}

export function htmlPlay({ text, page, title, rec, auto = false, lib = '', files: showFiles = true, onCode, saved }) {
  const start = page || splitPage(text), cur = structuredClone(saved || start), out = outputPane();
  const tabs = [['html', 'HTML', 'html'], ['css', 'CSS', 'css'], ['js', 'JS', 'js'], ...Object.keys(start.files).map((f) => ['file ' + f, f, 'js'])].filter(([k]) => k.startsWith('file ') || start[k] || k === 'html' || page);
  const get = (k, o) => (k.startsWith('file ') ? o.files[k.slice(5)] : o[k]) ?? '';
  const set = (k, v) => { if (k.startsWith('file ')) cur.files[k.slice(5)] = v; else cur[k] = v; onCode?.(cur); };
  const eds = tabs.map(([k, name, lang]) => editor({ code: get(k, cur), lang, label: name + ' editor', onRun: () => run(), onChange: (v) => set(k, v) }));
  const show = (i) => { eds.forEach((e, j) => { e.el.hidden = j !== i; }); tb.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); eds[i].up(); };
  const tb = tabs.map(([, name], i) => h('button', { type: 'button', class: 'ftab', onclick: () => show(i) }, name));
  const frame = h('div', { class: 'preview', hidden: true }); let job = null;
  const jsI = tabs.findIndex(([k]) => k === 'js'); out.onLine = jsI < 0 ? null : (n) => { show(jsI); eds[jsI].goto(n); };
  const libs = { jquery3: 'jquery-3.8.0.min.js', jquery4: 'jquery-4.1.0.min.js' };
  const run = async (tests = null, on = () => {}) => {
    job?.stop(); out.clear(); out.status('Console'); frame.hidden = false;
    const code = lib ? await (await fetch(new URL('../vendor/jquery/' + libs[lib], import.meta.url))).text() : '';
    job = runHTML(frame, { ...cur, lib: code, tests, title: (title || 'Example') + ' preview' }, (d) => { out.add(d); on(d); }); return job;
  };
  const copyB = btn('Copy', 'copy', () => copy(eds[tb.findIndex((b) => b.getAttribute('aria-pressed') === 'true')].value, copyB));
  const el = h('div', { class: 'play' }, h('div', { class: 'bar' }, h('span', { class: 'play-t' }, title || 'Web page'), btn('Run', 'play', () => run(), 'go'),
    btn('Reset', 'reset', () => { job?.stop(); tabs.forEach(([k], i) => { eds[i].value = get(k, start); set(k, get(k, start)); }); onCode?.(null); frame.replaceChildren(); frame.hidden = true; out.clear(); rec ? showRecorded(out, rec) : (out.el.hidden = true); }), copyB),
  tabs.length > 1 && h('div', { class: 'ftabs', role: 'group', 'aria-label': 'Files' }, tb), eds.map((e) => e.el), frame, out.el);
  show(0); if (rec) showRecorded(out, rec); if (auto) run();
  return { el, run, get cur() { return cur; }, stop: () => job?.stop() };
}
