// Reruns every example, drill, challenge and visualiser, and compares them with what the site shows.
//   node tools/check.mjs            check everything     node tools/check.mjs 01 02   only these modules
//   node tools/check.mjs --record   run everything and save the real output to content/outputs/
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { modules } from '../content/index.js';
import { parseModule, runnables, splitFiles, splitPage } from '../engine/md.js';
import { libCode } from '../engine/libs.js';
import { KINDS, simulate } from '../engine/viz/scriptmodel.js';
import { bitsOf, exact } from '../engine/viz/floatmodel.js';
import { runCase } from '../engine/viz/arraymodel.js';
import { dissect } from '../engine/viz/textmodel.js';
import { reduce } from '../engine/viz/exprmodel.js';
import { build } from './build.mjs';
import { serve } from './serve.mjs';
import { launchChrome } from './cdp.mjs';

const record = process.argv.includes('--record'), only = process.argv.slice(2).filter((a) => !a.startsWith('-')), draft = !!process.env.DRAFT; // DRAFT: check modules that are not in the course map yet, and leave shared files alone
const shard = /--shard=(\d+)\/(\d+)/.exec(process.argv.join(' '))?.slice(1).map(Number) ?? [1, 1];
const C = new URL('../content/', import.meta.url), fails = [], t0 = Date.now(); let count = 0;
const here = new AsyncLocalStorage(); // the failures of the job that is running
const fail = (where, msg) => (here.getStore() ?? fails).push(`${where}: ${msg}`), ok = (c, where, msg) => { count++; if (!c) fail(where, msg); };
const anyLine = (l) => (/Maximum call stack/.test(l.s) ? { ...l, line: 0 } : l); // the stack can overflow on any line
const pool = async (list, n, f) => { const q = [...list]; await Promise.all(Array.from({ length: Math.min(n, q.length) }, async () => { while (q.length) await f(q.shift()); })); };
const J = JSON.stringify;

function structure(id, m, src, defs) {
  const w = id + ' structure', uniq = (l, k) => ok(new Set(l).size === l.length, w, `duplicate ${k} ids: ${l.filter((x, i) => l.indexOf(x) !== i)}`);
  ok(m.drills.length >= 8, w, `only ${m.drills.length} drills`); ok(m.interview.length >= 10, w, `only ${m.interview.length} interview questions`); ok(m.challenges.length >= 5, w, `only ${m.challenges.length} challenges`);
  ok(m.quiz.length >= 5, w, 'fewer than 5 quiz questions'); ok(m.summary.length >= 2 && m.checklist.length >= 5 && m.glossary.length > 0, w, 'summary, checklist or glossary is missing');
  for (const q of [...m.quiz, ...m.drills.filter((d) => d.opts.length)]) ok(q.opts.filter((o) => o.ok).length === 1 && q.opts.length >= 3 && q.opts.every((o) => o.why), w, `bad options in "${q.q || q.id}"`);
  for (const l of ['junior', 'mid', 'senior']) ok(m.interview.some((q) => q.level === l), w, `no ${l} question`);
  for (const q of m.interview) { ok(['junior', 'mid', 'senior'].includes(q.level), w, `unknown level in "${q.q}"`); ok(q.answer.length && q.follow.length, w, `"${q.q}" needs an answer and a follow-up`); }
  for (const c of m.challenges) { ok(c.hints.length >= 1 && c.explain.length, w, `${c.id} needs hints and an explanation`); ok(/\bhidden\(/.test(c.tests), w, `${c.id} has no hidden edge case`); if (/^5[2-7]/.test(id)) ok(c.memory !== undefined, w, `${c.id} has no "js memory" fence (see the end of AUTHORING.md)`); }
  const r = runnables(m); ok(r.every((x) => x.id), w, 'a runnable example has no id'); uniq(r.map((x) => x.id), 'example'); uniq(m.challenges.map((c) => c.id), 'challenge'); uniq(m.learn.map((s) => s.id), 'section');
  const used = [...src.matchAll(/^::: viz (\S+)/gm)].map((x) => x[1]); for (const v of used) ok(defs[v], w, `unknown visualiser ${v}`);
  for (const [, u] of src.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '').matchAll(/\]\(([^)\s]+)\)/g)) ok(/^(https:\/\/|#\/|content\/demos\/)/.test(u), w, `bad link ${u}`);
}
const lines = (ev) => ev.filter((e) => e.k === 'log' || e.k === 'uncaught').map((e) => (e.k === 'uncaught' ? { l: 'uncaught', s: e.text, ...(e.line ? { line: e.line } : {}), ...(e.html ? { html: e.html } : {}) } : { l: e.level, s: e.text }));
async function runNode(text, mode) {
  const { code, files } = splitFiles(text), many = Object.keys(files).length > 0;
  const d = await mkdtemp(join(tmpdir(), 'jsnote-node-')), f = join(d, (many ? 'main' : 'example') + (mode === 'module' ? '.mjs' : '.cjs')); await writeFile(f, code);
  for (const [n, c] of Object.entries(files)) { await mkdir(dirname(join(d, n)), { recursive: true }); await writeFile(join(d, n), c + '\n'); }
  try { return await new Promise((res) => execFile(process.execPath, [f], { cwd: d, timeout: 10000, env: { ...process.env, NO_COLOR: '1' } }, (e, out, err) => {
    const L = out.split('\n').slice(0, -1).map((s) => ({ l: 'log', s })); const m = e && /^(?:Uncaught )?(\w*Error.*)$/m.exec(err); if (e) L.push({ l: 'uncaught', s: 'Uncaught ' + (m ? m[1] : e.message) }); res(L); })); } finally { await rm(d, { recursive: true, force: true }); }
}
const slow = async (u, req, res) => {
  if (!u.pathname.startsWith('/__slow/')) return false; const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), q = u.searchParams, X = 2;
  if (u.pathname === '/__slow/s.js') { await sleep(+q.get('ms') * X); res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); res.end(`order.push(${J(q.get('n'))});{const t=performance.now();while(performance.now()-t<${40 * X});}`); return true; }
  const tag = (n, k, ms) => `<script ${k === 'plain' ? '' : k === 'module' ? 'type=module' : k} src="/__slow/s.js?n=${n}&ms=${ms}"></script>`;
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.write(`<!doctype html><script>var order=[];addEventListener('DOMContentLoaded',()=>order.push('dcl'));addEventListener('load',()=>{order.push('load');window.finished=1})</script><p>top</p>${' '.repeat(1200)}${tag('A', q.get('a'), q.get('ms'))}<p>x</p>`);
  await sleep(100 * X); res.write(`<p>middle</p>${tag('B', q.get('b'), 60)}<p>x</p>`); await sleep(300 * X); res.end('<p>bottom</p><script>order.push("parsed")</script>'); return true;
};

const srv = await serve(0, slow), chromes = await Promise.all([launchChrome(), launchChrome()]), chrome = chromes[0], harnesses = await Promise.all(['a', 'b', 'c', 'd'].map((n, i) => chromes[i % 2].page(srv.base.replace('127.0.0.1', n + '.localhost') + 'tools/harness.html'))); // own hostname each, so each gets its own process; two browsers, because one browser's main process is the limit
try {
  await Promise.all(harnesses.map((h) => h.until('window.ready'))); let turn = 0; const harness = { eval: (x) => harnesses[turn++ % harnesses.length].eval(x) };
  const js = (code, o = {}) => harness.eval(`js(${J(code)},${J(o)})`), page = (o) => harness.eval(`page(${J(o)})`), jq = (lib) => libCode(lib, (f) => readFile(new URL('../vendor/jquery/' + f, import.meta.url), 'utf8'));
  const todo = modules.filter((m) => (only.length ? only.includes(m.id) && (m.ready || draft) : m.ready)).filter((m, i) => i % shard[1] === shard[0] - 1);
  const jobs = [], pages = [], again = [], saves = []; // again: timing cases that a busy machine disturbed get one more run, alone
  for (const { id } of todo) {
    const src = await readFile(new URL(id + '.md', C), 'utf8'), m = parseModule(src), defs = await import(new URL(id + '.viz.js', C)).then((x) => x.default, () => ({}));
    structure(id, m, src, defs);
    const file = new URL(`outputs/${id}.json`, C), old = JSON.parse(await readFile(file, 'utf8').catch(() => '{}')), fresh = {};
    saves.push(async () => { const o = {}; for (const r of runnables(m)) o[r.id] = fresh[r.id]; await writeFile(file, J(o, null, 1) + '\n'); });
    for (const { id: ex, fence: f } of runnables(m)) jobs.push(async () => {
      const w = `${id} example ${ex}`, kind = f.flags[0], crash = f.flags.includes('crash'), vary = f.flags.includes('vary'); let L, end = 'done';
      if (kind === 'node') L = await runNode(f.text, f.mode);
      else { const r = kind === 'play' ? await page({ ...splitPage(f.text), lib: await jq(f.lib), wait: +f.wait || 0 }) : await js(f.text, { mode: f.mode || 'script', wait: +f.wait || 0 }); L = lines(r.ev); end = r.end; }
      const crashed = L.some((l) => l.l === 'uncaught'); ok(crashed === crash, w, crashed ? `crashed but is not marked as a crash: ${L.find((l) => l.l === 'uncaught').s}` : 'is marked as a crash but did not crash');
      if (!f.flags.includes('stops')) ok(['done', 'idle', 'tests'].includes(end), w, `did not finish (${end})`);
      if (!crash && !f.flags.includes('stops') && f.flags[0] !== 'node' && !f.flags.includes('traced-off') && kind === 'run' && f.mode !== 'module') { const t = await js(f.text, { traced: true, wait: +f.wait || 0 }); if (!vary) ok(J(lines(t.ev).map((x) => x.s.replace(/script\.js:\d+:\d+/g, ''))) === J(L.map((x) => x.s.replace(/script\.js:\d+:\d+/g, ''))), w, 'the Step button changes the output: ' + J(lines(t.ev).map((x) => x.s)).slice(0, 300)); }
      fresh[ex] = { env: kind === 'node' ? 'Node ' + process.versions.node : chrome.version.replace(/^Headless/, '').replace('/', ' '), ...(vary ? { vary: true } : {}), lines: L };
      if (record) return; const was = old[ex]; if (!was) return fail(w, 'has no recorded output. Run: npm run record');
      ok(vary ? was.lines.length === L.length : J(was.lines) === J(L) || J(was.lines.map(anyLine)) === J(L.map(anyLine)), w, `output changed\n    saved: ${J(was.lines)}\n    now:   ${J(L)}`);
    });
    if (!record) ok(Object.keys(old).length === runnables(m).length, id, 'the output file has extra or missing entries');
    for (const c of m.challenges) for (const k of ['solution', 'starter', ...(c.memory === undefined ? [] : ['memory'])]) jobs.push(async () => {
      const w = `${id} challenge ${c.id} ${k}`, r = c.lang === 'html' ? await page({ ...splitPage(c[k]), lib: await jq(c.lib), tests: c.tests }) : await js(c[k], { tests: c.tests }), t = r.ev.find((e) => e.k === 'tests')?.results;
      if (k === 'solution') ok(t?.length && t.every((x) => x.pass), w, 'fails: ' + J(t?.filter((x) => !x.pass) ?? lines(r.ev))); else ok(!t || t.some((x) => !x.pass), w, `the unfinished ${k} code passes every test`);
    });
    const extra = new URL(`./module-checks/${id}.mjs`, import.meta.url); // optional: checks that only this module needs
    if (existsSync(extra)) { const own = (await import(extra)).default; jobs.push(...own({ id, js, page, lines, runNode, J, ok: (c, name, msg) => ok(c, `${id} extra check "${name}"`, msg) })); }
    if (existsSync(new URL(`./demo-checks/${id}.mjs`, import.meta.url))) jobs.push(async () => (await import(`./demo-checks/${id}.mjs`)).default({ id, chrome, ok: (c, msg) => ok(c, `${id} demo`, msg) })); // real pages under content/demos/
    for (const [v, d] of Object.entries(defs)) {
      if (!['stepper', 'memory', 'expression', 'text', 'arraylab', 'float', 'scriptload'].includes(d.type)) { // tools/viz-checks/TYPE.mjs compares the view with real execution
        const own = await import(`./viz-checks/${d.type}.mjs`).catch((e) => ({ error: e })); if (own.error) { fail(`${id} visualiser ${v}`, `no check for type ${d.type}: ${own.error.message}`); continue; }
        jobs.push(() => own.default({ id, name: v, def: d, js, page, jq, harness, chrome, lines, J, ok: (c, msg) => ok(c, `${id} visualiser ${v}`, msg) })); continue;
      }
      if (['stepper', 'memory'].includes(d.type)) jobs.push(async () => {
        const w = `${id} visualiser ${v}`, tr = await js(d.code, { traced: d.type === 'memory' ? 'mem' : true }), real = await js(d.code), got = tr.ev.find((e) => e.k === 'trace').data.map((s) => s.line);
        ok(J(lines(tr.ev)) === J(lines(real.ev)), w, 'traced output differs from the real output'); ok(J([...got, null]) === J(d.steps.map((s) => s[0])), w, `lines differ\n    real:    ${J([...got, null])}\n    written: ${J(d.steps.map((s) => s[0]))}`);
      });
      if (d.type === 'expression') for (const x of d.presets) jobs.push(async () => {
        const decl = Object.entries(d.vars || {}).map(([k, v]) => `const ${k} = ${J(v) ?? 'undefined'};`).join(''), r = await js(`${decl}\nconst r = (${x}\n); console.log(typeof r, typeof r === 'object' ? JSON.stringify(r) : String(r), Object.is(r, -0));`), m2 = reduce(x, d.vars), real = lines(r.ev).map((l) => l.s).join(' ');
        const mine = m2.crash || m2.error ? 'Uncaught ' + (m2.crash || m2.error) : `${typeof m2.value} ${typeof m2.value === 'object' ? JSON.stringify(m2.value) : String(m2.value)} ${Object.is(m2.value, -0)}`;
        ok(m2.error?.startsWith('SyntaxError') ? /SyntaxError/.test(real) : real === mine, `${id} visualiser ${v} "${x}"`, `browser ${real} but model ${mine}`);
      });
      if (d.type === 'text') for (const x of d.presets) jobs.push(async () => { const r = lines((await js(`const s = ${J(x)}; console.log([...new Intl.Segmenter('en').segment(s)].length, [...s].length, s.length, new TextEncoder().encode(s).length)`)).ev)[0].s, c = dissect(x).counts; ok(r === Object.values(c).join(' '), `${id} visualiser ${v} "${x}"`, `browser ${r} but model ${Object.values(c)}`); });
      if (d.type === 'arraylab') for (const c of d.cases) jobs.push(async () => {
        const m = runCase(d, c), start = J(c.start ?? d.start), r = lines((await js(`const a = ${start}; const r = ${c.call}; console.log(JSON.stringify([r, a, JSON.stringify(a) !== ${J(start)}]))`)).ev)[0].s;
        ok(r === J([m.result, m.after, c.mutates]) && m.changed === c.mutates, `${id} visualiser ${v} ${c.call}`, `browser ${r} but view ${J([m.result, m.after, m.changed])}`);
      });
      if (d.type === 'float') for (const x of d.presets) jobs.push(async () => {
        const n = Number(x), b = bitsOf(n), e = exact(n), hidden = b.kind === 'normal' ? 1 : 0;
        const r = lines((await js(`const n = Number(${J(x)}); const f = ${hidden} + parseInt("${b.fraction}", 2) / 2 ** 52; const back = ${b.kind === 'nan' ? 'NaN' : b.kind === 'infinity' ? 'Infinity' : `f * 2 ** ${b.power}`} * ${b.sign === '1' ? -1 : 1}; const t = Number.isFinite(n) && Math.abs(n) < 1e21 ? n.toFixed(100).replace(/\\.?0+$/, "") : String(n); console.log(Object.is(back, n), (Object.is(n, -0) ? "-" : "") + t)`)).ev)[0].s;
        ok(r === 'true ' + e, `${id} visualiser ${v} "${x}"`, `browser ${r} but model ${e}`);
      });
      if (d.type === 'scriptload') for (const a of KINDS) for (const b of KINDS) for (const ms of [250, 650]) pages.push(async function load(last) {
        const p = await chrome.page('about:blank'); /* own hostname: Chrome allows only 6 connections per host */ try { await p.s('Page.navigate', { url: `http://${a}-${b}-${ms}.localhost:${srv.port}/__slow/page?a=${a}&b=${b}&ms=${ms}` }); await p.until('window.finished===1'); const real = await p.eval('order'), model = simulate(a, b, ms).order; if (J(real) !== J(model) && last !== true) again.push(() => load(true)); else ok(J(real) === J(model), `${id} visualiser ${v} (${a}, ${b}, ${ms})`, `browser ${real} but model ${model}`); } finally { await p.close(); }
      });
    }
  }
  const attempt = async (j) => { const mine = []; await here.run(mine, () => j().catch((e) => fail('check script', e.stack))); return mine; }, retry = [];
  // A busy computer can make a sandbox time out. A failed job gets one more run, alone, and its name is printed. A real error fails twice.
  const run = async (j) => { const f = await attempt(j); if (f.length) retry.push([j, f]); }, took = async (name, p) => { const t = Date.now(); await p; console.log(`${name}: ${((Date.now() - t) / 1000).toFixed(1)} s`); };
  await Promise.all([took(`${jobs.length} code jobs`, pool(jobs, 12, run)), took(`${pages.length} page loads`, pool(pages, 8, run))]);
  if (again.length) console.log(`${again.length} timing case(s) run once more, alone`); for (const j of again) await run(j);
  if (retry.length > 15) fails.push(...retry.flatMap((r) => r[1])); else for (const [j, first] of retry) { const f = await attempt(j); console.log(`${f.length ? 'failed twice' : 'passed on the second run, alone'}: ${first[0].split('\n')[0]}`); fails.push(...f); }
  if (record && !fails.length) for (const s of saves) await s();
  const b = draft ? {} : await build(); if (record) for (const [f, s] of Object.entries(b)) await writeFile(new URL(f, C), s); else for (const [f, s] of Object.entries(b)) ok((await readFile(new URL(f, C), 'utf8').catch(() => '')) === s, f, 'is out of date. Run: npm run record');
  const errs = harnesses.flatMap((h) => h.errors).filter((e) => !/favicon/.test(e)); ok(!errs.length, 'harness page', errs.join('\n'));
} finally { await Promise.all(chromes.map((c) => c.close())); srv.close(); }
console.log(`${count} checks in ${((Date.now() - t0) / 1000).toFixed(1)} s with ${chrome.version} and Node ${process.versions.node}`);
if (fails.length) { console.log(`\n${fails.length} FAILED`); fails.forEach((f) => console.log(' - ' + f)); process.exit(1); } console.log(record ? 'Recorded.' : 'All passed.'); process.exit(0);
