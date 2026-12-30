// Practice items: drills, quiz questions, coding challenges, interview questions.
import { h, btn, icon, details, shuffle, plural } from './ui.js';
import { inline } from './md.js';
import { renderBlocks } from './render.js';
import { jsPlay, htmlPlay, outputPane, showRecorded } from './play.js';
import { runJS } from './runner.js';
import { splitFiles, splitPage } from './md.js';
import { editor } from './editor.js';
import { store } from './store.js';

const verdict = (ok, text) => h('p', { class: 'verdict ' + (ok ? 'ok' : 'bad'), role: 'status' }, icon(ok ? 'check' : 'cross'), h('span', { html: text }));
const norm = (s) => s.trim().replace(/["`]/g, "'").replace(/\s+/g, ' ').replace(/([[{(]) /g, '$1').replace(/ ([\]})])/g, '$1');
/** Compare a typed answer with recorded lines. A crash is accepted when its error type is named. */
export function matches(answer, lines) {
  const a = answer.split('\n').map(norm).filter(Boolean), w = lines.flatMap((l) => (l.l === 'uncaught' ? [{ err: /(\w*Error)/.exec(l.s)?.[1] || l.s }] : l.s.split('\n').map(norm).filter(Boolean)));
  if (!w.length) return !a.length || /^(nothing|no output|\(nothing\))$/i.test(a.join(' '));
  return a.length === w.length && w.every((x, i) => (x.err ? a[i].toLowerCase().includes(x.err.toLowerCase()) : a[i] === x || a[i].replace(/^'(.*)'$/, '$1') === x));
}
const keyOf = (ctx, kind, id) => `${ctx.id}/${kind}/${id}`;
const status = (key) => { const i = store.data.items[key]; return i ? h('span', { class: 'tag ' + (i.ok ? 'ok' : 'bad') }, i.ok ? 'Solved' : 'Try again') : null; };

export function drill(d, ctx, { onDone } = {}) {
  const key = keyOf(ctx, 'drill', d.id), rec = ctx.out?.[d.id], f = d.code, page = f.flags[0] === 'play', reveal = h('div', { class: 'reveal' }); let graded = false;
  const finish = (ok, msg) => {
    if (!graded) { graded = true; store.record(key, ok, d.title); onDone?.(ok); }
    const out = outputPane(); showRecorded(out, rec);
    reveal.replaceChildren(verdict(ok, msg), h('div', { hidden: !rec?.lines.length && d.opts.length > 0 }, out.el), h('div', { class: 'why' }, h('p', { class: 'why-t' }, 'Why'), renderBlocks(d.explain, ctx)),
      details('Change the code and run it again', page ? htmlPlay({ text: f.text, title: d.title, lib: f.lib }).el : jsPlay({ code: f.text, title: d.title, mode: f.mode, wait: f.wait, node: f.flags[0] === 'node' }).el));
  };
  let ask;
  if (d.opts.length) ask = choices(d.opts, (o) => finish(o.ok, o.ok ? 'Correct.' : 'Not quite.'));
  else {
    const ta = h('textarea', { rows: 3, spellcheck: false, autocapitalize: 'off', 'aria-label': 'Your predicted output', placeholder: 'One line per console.log' });
    ask = h('form', { class: 'ask', onsubmit: (e) => { e.preventDefault(); if (!rec) return; finish(matches(ta.value, rec.lines), matches(ta.value, rec.lines) ? 'Correct.' : 'Not quite. Compare your answer with the real output.'); } }, h('label', {}, h('span', {}, 'What does the console show?'), ta),
      h('p', { class: 'dim small' }, 'If it crashes, write the error type on its own line, for example TypeError. If nothing is logged, write "nothing".'), h('div', { class: 'row' }, h('button', { class: 'btn go', type: 'submit' }, 'Check answer'), btn('I don’t know, show me', null, () => finish(false, 'No problem. Read the reason, then try it again later in Review.'))));
  }
  return h('section', { class: 'item', id: 'drill-' + d.id }, h('h3', {}, h('span', {}, d.title), h('span', { class: 'tag' }, d.level), status(key)), renderBlocks(d.before, ctx), staticCode(f), ask, reveal);
}
function staticCode(f) {
  if (/^=== file /m.test(f.text) && f.flags[0] === 'node') { const { code, files } = splitFiles(f.text); return h('div', {}, Object.entries({ [f.mode === 'module' ? 'main.mjs' : 'main.cjs']: code, ...files }).map(([n, c]) => h('figure', { class: 'codefig' }, h('figcaption', {}, n), editor({ code: c, readOnly: true, label: n + ', read only' }).el))); }
  if (f.flags[0] !== 'play') return editor({ code: f.text, readOnly: true, label: 'Drill code, read only' }).el;
  const p = splitPage(f.text), parts = [['HTML', p.html, 'html'], ['CSS', p.css, 'css'], ['JS', p.js, 'js'], ...Object.entries(p.files).map(([n, c]) => [n, c, 'js'])].filter((x) => x[1]);
  return h('div', {}, parts.map(([n, c, l]) => h('figure', { class: 'codefig' }, h('figcaption', {}, n), editor({ code: c, lang: l, readOnly: true, label: n + ', read only' }).el)));
}
function choices(opts, done) {
  const box = h('div', { class: 'opts', role: 'group', 'aria-label': 'Answers' }); let first = true;
  box.append(...shuffle(opts).map((o) => {
    const why = h('p', { class: 'opt-why', hidden: true, html: inline(o.why) });
    const b = h('button', { type: 'button', class: 'opt', onclick: () => { b.classList.add(o.ok ? 'ok' : 'bad'); why.hidden = false; if (o.ok) box.querySelectorAll('.opt').forEach((x) => { x.disabled = true; }), box.querySelectorAll('.opt-why').forEach((x) => { x.hidden = false; }); if (first) { first = false; done(o); } } }, h('span', { html: inline(o.text) }));
    return h('div', {}, b, why);
  })); return box;
}
export function quiz(q, ctx, { onDone } = {}) {
  const key = keyOf(ctx, 'quiz', q.id), res = h('div', { role: 'status' });
  return h('section', { class: 'item', id: 'quiz-' + q.id }, h('h3', {}, h('span', { html: inline(q.q) }), status(key)), renderBlocks(q.body, ctx),
    choices(q.opts, (o) => { store.record(key, o.ok, q.q); res.replaceChildren(verdict(o.ok, o.ok ? 'Correct.' : 'Not this one. Read why, then pick again.')); onDone?.(o.ok); }), res);
}
export function challenge(c, ctx) {
  const key = keyOf(ctx, 'challenge', c.id), isPage = c.lang === 'html', results = h('div', { class: 'results', 'aria-live': 'polite' }); let play, shown = 0;
  const saved = store.code(key), onCode = (v) => store.code(key, v === null ? null : structuredClone(v));
  if (isPage) { const p = splitPage(c.starter); play = htmlPlay({ page: p, title: 'Your page', lib: c.lib, saved, onCode }); }
  else play = jsPlay({ code: c.starter, title: 'Your code', saved, onCode, step: false });
  const show = (rs) => {
    if (!rs) { store.record(key, false, c.title); return results.replaceChildren(verdict(false, 'Your code crashed before the tests could run. Fix the error in the console first.')); }
    const bad = rs.filter((r) => !r.pass), ok = !bad.length && rs.length > 0; store.record(key, ok, c.title);
    results.replaceChildren(verdict(ok, ok ? `All ${rs.length} tests pass.` : `${rs.length - bad.length} of ${rs.length} tests pass.`), h('ul', { class: 'tests' }, rs.map((r) => h('li', { class: r.pass ? 'ok' : 'bad' }, icon(r.pass ? 'check' : 'cross'), h('span', {}, (r.hidden ? 'Edge case: ' : '') + (r.hidden && !r.pass ? 'a hidden test failed. ' : r.name + (r.pass ? '' : '. ')), !r.pass && h('span', { class: 'dim' }, r.hidden ? 'It checks: ' + r.name : r.why))))));
  };
  const test = async () => {
    testB.disabled = true; results.replaceChildren(h('p', { class: 'dim' }, 'Running tests…'));
    try {
      if (isPage) { let got; const job = await play.run(c.tests, (d) => { if (d.k === 'tests') got = d.results; }); const why = await job.done; if (got) show(got); else if (why === 'idle' || why === 'blocked') show(null); }
      else { play.out.clear(); play.out.status('Console'); let got = null, slow = false; await runJS(play.ed.value, { tests: c.tests, on: (d) => { if (d.k === 'tests') got = d.results; else { if (d.timeout) slow = true; play.out.add(d); } } }).promise; if (slow && !got) { store.record(key, false, c.title); results.replaceChildren(verdict(false, 'Your code was stopped because it ran too long. Look for a loop that never ends.')); } else show(got); }
    } finally { testB.disabled = false; }
  };
  const testB = btn('Run tests', 'check', test, 'go'), hints = h('div', {});
  const hintB = c.hints.length ? btn(`Show hint 1 of ${c.hints.length}`, 'tip', () => {
    hints.append(h('div', { class: 'hint' }, h('p', { class: 'why-t' }, 'Hint ' + (shown + 1)), renderBlocks(c.hints[shown++], ctx)));
    if (shown === c.hints.length) hintB.remove(); else hintB.lastChild.textContent = `Show hint ${shown + 1} of ${c.hints.length}`;
  }) : null;
  const sol = h('details', { class: 'more' }, h('summary', {}, 'Show the solution')); sol.addEventListener('toggle', () => {
    if (sol.open && !sol.querySelector('.more-body')) sol.append(h('div', { class: 'more-body' }, isPage ? htmlPlay({ page: splitPage(c.solution), title: 'Solution', lib: c.lib }).el : jsPlay({ code: c.solution, title: 'Solution', step: false }).el, renderBlocks(c.explain, ctx)));
  });
  return h('section', { class: 'item', id: 'challenge-' + c.id }, h('h3', {}, h('span', {}, c.title), h('span', { class: 'tag' }, c.level), status(key)), renderBlocks(c.prompt, ctx), play.el, h('div', { class: 'row' }, testB, hintB), results, hints, sol);
}
export function interviewQ(q, ctx, { onDone, open = false } = {}) {
  const key = keyOf(ctx, 'interview', q.id), grade = h('div', { class: 'row', role: 'group', 'aria-label': 'How did you do?' });
  const set = (ok, t) => { store.record(key, ok, q.q); grade.replaceChildren(h('p', { class: 'dim', role: 'status' }, t)); onDone?.(ok); };
  grade.append(btn('I could explain it', 'check', () => set(true, 'Saved.')), btn('I missed something', 'cross', () => set(false, 'Added to your review list.')));
  const body = [renderBlocks(q.answer, ctx), q.follow.length > 0 && h('div', {}, h('p', { class: 'why-t' }, plural(q.follow.length, 'likely follow-up')), q.follow.map((f) => details(h('span', { html: inline(f.q) }), ...renderBlocks(f.a, ctx)))), grade];
  return h('section', { class: 'item q', id: 'interview-' + q.id }, h('h3', {}, h('span', { html: inline(q.q) }), h('span', { class: 'tag lv-' + q.level }, q.level), status(key)), open ? body : details('Show a model answer', ...body.flat()));
}
