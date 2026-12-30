// Router and pages. Links look like #/m/01/drills so the site works under any sub-path.
import { h, btn, iconBtn, icon, plural, details, shuffle } from './ui.js';
import { parseModule, inline } from './md.js';
import { renderBlocks } from './render.js';
import { drill, quiz, challenge, interviewQ, memoryText } from './items.js';
import { store, BOXES } from './store.js';
import { parts, modules } from '../content/index.js';
import { vizDefs } from './viz/index.js';

const base = new URL('../content/', import.meta.url), cache = new Map();
const get = async (p, t = 'json') => { const r = await fetch(new URL(p, base), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${p} (${r.status})`); return r[t](); };
export function loadModule(id) {
  if (!cache.has(id)) cache.set(id, Promise.all([get(`${id}.md`, 'text'), get(`outputs/${id}.json`)]).then(([src, out]) => ({ ...parseModule(src), id, out })).catch((e) => { cache.delete(id); throw e; }));
  return cache.get(id);
}
const metaOf = (id) => modules.find((m) => m.id === id);
const TABS = [['learn', 'Learn'], ['visualise', 'Visualise'], ['drills', 'Drills'], ['challenges', 'Challenges'], ['interview', 'Interview'], ['summary', 'Summary']];

/* ---------- shell ---------- */
const main = h('main', { id: 'main', tabIndex: -1 }), nav = h('nav', { class: 'side-nav', 'aria-label': 'Course' });
const drawer = h('dialog', { class: 'drawer', 'aria-label': 'Course menu', onclick: (e) => { if (e.target === drawer || e.target.closest('a')) drawer.close(); } });
const badge = h('span', { class: 'badge', hidden: true });
const searchIn = h('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search the course', oninput: () => { clearTimeout(searchIn._t); searchIn._t = setTimeout(() => { if (searchIn.value.trim()) location.replace('#/search/' + encodeURIComponent(searchIn.value.trim())); }, 160); } });
const themeB = iconBtn('Theme', 'theme', () => { const o = ['', 'light', 'dark'], n = o[(o.indexOf(store.data.theme) + 1) % 3]; store.set('theme', n); theme(); });
function theme() { const t = store.data.theme; if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; themeB.title = 'Theme: ' + (t || 'same as system'); themeB.setAttribute('aria-label', themeB.title); }
const LINKS = [['#/', 'Home'], ['#/review', 'Review'], ['#/interview', 'Timed interview'], ['#/glossary', 'Glossary'], ['#/progress', 'Progress']];
function navList() {
  const here = location.hash || '#/', cur = /^#\/m\/(\w+)/.exec(here)?.[1];
  return [h('ul', { class: 'links' }, LINKS.map(([u, t]) => h('li', {}, h('a', { href: u, 'aria-current': here === u && 'page' }, t)))),
    parts.map((p) => h('details', { open: p.mods.some((m) => m.id === cur) || (!cur && p.id === 'A') }, h('summary', {}, `${p.id}. ${p.title}`), h('ul', {}, p.mods.map((m) => h('li', {}, m.ready
      ? h('a', { href: `#/m/${m.id}/learn`, 'aria-current': m.id === cur && 'page' }, h('span', { class: 'n' }, m.id), h('span', {}, m.title), store.data.done[m.id] && h('span', { class: 'okc' }, icon('check'), h('span', { class: 'vh' }, 'done')))
      : h('span', { class: 'off' }, h('span', { class: 'n' }, m.id), h('span', {}, m.title), h('span', { class: 'vh' }, '(not written yet)')))))))];
}
function chrome() { nav.replaceChildren(...navList().flat()); const n = store.due().length; badge.hidden = !n; badge.textContent = n; badge.title = plural(n, 'item') + ' to review'; }
document.getElementById('app').replaceChildren(
  h('header', { class: 'topbar' }, iconBtn('Open course menu', 'menu', () => { drawer.replaceChildren(h('div', { class: 'drawer-in' }, h('div', { class: 'row end' }, iconBtn('Close menu', 'close', () => drawer.close())), h('nav', { class: 'side-nav', 'aria-label': 'Course menu' }, navList()))); drawer.showModal(); }, { class: 'btn icon only-small' }),
    h('a', { class: 'brand', href: '#/', 'aria-label': 'js_note home' }, h('mark', {}, 'js'), h('span', {}, '_note')), h('div', { class: 'search' }, icon('search'), searchIn), h('a', { class: 'btn', href: '#/review' }, 'Review', badge), themeB),
  h('div', { class: 'cols' }, nav, main), drawer);
theme(); store.subscribe(chrome);
addEventListener('keydown', (e) => { if (((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !e.target.closest('input,textarea,select,.cm-editor')))) { e.preventDefault(); searchIn.focus(); searchIn.select(); } });

/* ---------- pages ---------- */
const page = (title, ...body) => { document.title = title + ' · js_note'; return h('div', { class: 'page' }, h('h1', {}, title), ...body); };
function home() {
  const d = store.data, ready = modules.filter((m) => m.ready), last = metaOf(d.last) || ready[0], due = store.due().length, done = ready.filter((m) => d.done[m.id]).length;
  return page('Learn JavaScript by running it', h('p', { class: 'lead' }, 'Read a little, run the code, predict what it prints, then write it yourself. Start at module 01 if JavaScript is new to you.'),
    h('div', { class: 'row' }, h('a', { class: 'btn go big', href: `#/m/${last.id}/learn` }, (d.last ? 'Continue: ' : 'Start: ') + last.title), due > 0 && h('a', { class: 'btn big', href: '#/review' }, `Review ${plural(due, 'item')}`)),
    h('p', { class: 'dim' }, `${done} of ${plural(ready.length, 'available module')} done. ${modules.length} planned in total.`),
    h('div', { class: 'map' }, parts.map((p) => h('section', {}, h('h2', {}, `${p.id}. ${p.title}`), h('ol', { class: 'mods' }, p.mods.map((m) => h('li', {}, m.ready ? h('a', { href: `#/m/${m.id}/learn` }, h('span', { class: 'n' }, m.id), h('span', {}, m.title), d.done[m.id] && h('span', { class: 'okc' }, icon('check'), h('span', { class: 'vh' }, 'done'))) : h('span', { class: 'off' }, h('span', { class: 'n' }, m.id), h('span', {}, m.title))))), h('p', { class: 'dim small' }, 'Part project: ' + p.project)))));
}
async function modulePage(id, tab = 'learn', anchor) {
  const meta = metaOf(id); if (!meta?.ready) return page('This module is not written yet', h('p', {}, 'It is on the course map and will appear here when it passes all checks.'), h('a', { class: 'btn go', href: '#/' }, 'Back to the course map'));
  const m = await loadModule(id); if (store.data.last !== id) store.set('last', id);
  document.title = `${meta.title} · js_note`; const i = modules.indexOf(meta), nextM = modules.slice(i + 1).find((x) => x.ready), prevM = modules.slice(0, i).reverse().find((x) => x.ready);
  const body = h('div', { class: 'tab-body' }), done = (kind, list) => list.filter((x) => store.data.items[`${id}/${kind}/${x.id}`]?.ok).length;
  const count = (kind, list) => h('p', { class: 'dim' }, `${done(kind, list)} of ${list.length} solved`);
  if (tab === 'visualise') { const defs = await vizDefs(id).catch(() => ({})); const { mountViz } = await import('./viz/index.js'); body.append(h('p', { class: 'lead' }, 'Use Next and Back, or the arrow keys. Say what will happen before each step.'), ...Object.keys(defs).map((k) => mountViz(id, k))); }
  else if (tab === 'drills') body.append(h('h2', {}, 'Predict the output'), h('p', {}, 'Read the code and decide what it prints before you check. Wrong answers go to your review list.'), count('drill', m.drills), ...m.drills.map((d) => drill(d, m)), h('h2', {}, 'Quiz'), count('quiz', m.quiz), ...m.quiz.map((q) => quiz(q, m)));
  else if (tab === 'challenges') body.append(h('h2', {}, 'Coding challenges'), h('p', {}, 'Your code is saved in this browser as you type. Try all the hints before you open a solution.'), count('challenge', m.challenges), ...m.challenges.map((c) => challenge(c, m)), ...(m.project.length ? [h('h2', {}, 'Part project'), ...renderBlocks(m.project, m)] : []));
  else if (tab === 'interview') body.append(h('h2', {}, 'Interview questions'), h('p', {}, 'Answer out loud first. Then open the model answer and mark yourself honestly.'), ...m.interview.map((q) => interviewQ(q, m)));
  else if (tab === 'summary') { const ck = store.data.check[id] || []; const doneB = btn(store.data.done[id] ? 'Marked as done' : 'Mark module as done', 'check', () => { const on = !store.data.done[id]; store.toggle('done', id, on); doneB.lastChild.textContent = on ? 'Marked as done' : 'Mark module as done'; }, 'go');
    body.append(h('div', { class: 'row np' }, btn('Print cheat sheet', 'print', () => print()), doneB), h('div', { class: 'sheet' }, h('h2', {}, 'One-page summary'), ...renderBlocks(m.summary, m)), h('div', { class: 'np' }, h('h2', {}, 'Can you do this without looking?'), h('ul', { class: 'check' }, m.checklist.map((c, n) => h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: ck.includes(n), onchange: (e) => { const s = new Set(store.data.check[id] || []); e.target.checked ? s.add(n) : s.delete(n); store.data.check[id] = [...s]; store.set('check', store.data.check); } }), h('span', { html: inline(c) }))))))); }
  else body.append(...renderBlocks(m.intro, m), details('On this page', h('ol', { class: 'toc' }, m.learn.map((s) => h('li', {}, h('a', { href: `#/m/${id}/learn/${s.id}` }, h('span', { html: inline(s.title) })))))), ...m.learn.map((s) => h('section', { id: s.id, class: 'sec' }, h('h2', { html: inline(s.title) }), renderBlocks(s.blocks, m))), h('div', { class: 'row' }, h('a', { class: 'btn go', href: `#/m/${id}/drills` }, 'Practise with drills')));
  return h('article', { class: 'page' }, h('h1', {}, h('span', { class: 'n' }, id), ' ', meta.title), h('nav', { class: 'tabs', 'aria-label': 'Module sections' }, TABS.map(([k, t]) => h('a', { href: `#/m/${id}/${k}`, 'aria-current': k === tab && 'page' }, t))), body,
    h('nav', { class: 'pn np', 'aria-label': 'Other modules' }, prevM ? h('a', { href: `#/m/${prevM.id}/learn` }, `Previous: ${prevM.title}`) : h('span'), nextM ? h('a', { href: `#/m/${nextM.id}/learn` }, `Next: ${nextM.title}`) : h('span', { class: 'dim' }, 'The next module is not written yet.')));
}
async function itemFor(key, opts) {
  const [mod, kind, id] = key.split('/'); if (!metaOf(mod)?.ready) return null; const m = await loadModule(mod);
  const list = { drill: m.drills, quiz: m.quiz, challenge: m.challenges, interview: m.interview }[kind], x = list?.find((y) => y.id === id); if (!x) return null;
  return { drill, quiz, challenge, interview: interviewQ }[kind](x, m, opts);
}
async function reviewPage() {
  const due = store.due(), all = Object.keys(store.data.mistakes).length, box = h('div', {}); let i = 0;
  const show = async () => {
    if (i >= due.length) return box.replaceChildren(h('p', { class: 'lead' }, 'Review finished for now.'), h('a', { class: 'btn go', href: '#/' }, 'Back to the course map'));
    const [key] = due[i], el = await itemFor(key, {}).catch(() => null);
    if (!el) { store.drop(key); i++; return show(); }
    box.replaceChildren(h('p', { class: 'dim' }, `Item ${i + 1} of ${due.length}, from module ${key.split('/')[0]}`), el, h('div', { class: 'row' }, btn('Next item', 'next', () => { i++; show(); }), btn('Remove from review', 'cross', () => { store.drop(key); i++; show(); })));
  };
  if (due.length) await show(); else box.append(h('p', { class: 'lead' }, all ? `Nothing is due today. ${plural(all, 'item')} will come back later.` : 'Nothing here yet. When you miss a drill, quiz or question, it is added to this list.'), h('a', { class: 'btn go', href: '#/m/01/drills' }, 'Practise some drills'));
  return page('Review', h('p', {}, `Items you missed come back after ${BOXES.slice(1).join(', ')} days. Each correct answer moves an item to the next gap. A wrong answer starts it again.`), box);
}
let index; const loadIndex = () => (index ??= get('search.json').catch((e) => { index = null; throw e; }));
async function searchPage(q) {
  const idx = await loadIndex(), words = q.toLowerCase().split(/\s+/).filter(Boolean); if (document.activeElement !== searchIn) searchIn.value = q;
  const hits = idx.map((e) => { const t = e.t.toLowerCase(), x = e.x.toLowerCase(); let s = 0; for (const w of words) { const a = t.includes(w), b = x.includes(w); if (!a && !b) return null; s += a ? (t.startsWith(w) ? 6 : 4) : 1; } return { e, s }; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 60);
  const snip = (x) => { const p = Math.max(0, x.toLowerCase().indexOf(words[0]) - 50); return (p ? '…' : '') + x.slice(p, p + 170) + (x.length > p + 170 ? '…' : ''); };
  return page('Search', h('p', { class: 'dim', role: 'status' }, hits.length ? `${plural(hits.length, 'result')} for “${q}”` : `Nothing found for “${q}”. Try one shorter word.`), h('ul', { class: 'hits' }, hits.map(({ e }) => h('li', {}, h('a', { href: e.u }, e.t), h('span', { class: 'dim small' }, ` ${e.k}, module ${e.m}`), h('p', {}, snip(e.x))))));
}
async function glossaryPage() {
  const g = await get('glossary.json'), list = h('dl', { class: 'gloss' }); const draw = (f = '') => list.replaceChildren(...g.filter((x) => (x.term + x.def).toLowerCase().includes(f.toLowerCase())).map((x) => h('div', {}, h('dt', { html: inline(x.term) }), h('dd', {}, h('span', { html: inline(x.def) }), ' ', h('a', { class: 'small', href: `#/m/${x.m}/learn` }, 'Module ' + x.m))))); draw();
  return page('Glossary', h('input', { type: 'search', class: 'wide', placeholder: 'Filter terms', 'aria-label': 'Filter terms', oninput: (e) => draw(e.target.value) }), list);
}
function progressPage() {
  const d = store.data, ready = modules.filter((m) => m.ready), msg = h('p', { role: 'status' });
  const weak = ready.map((m) => ({ m, s: store.stats(m.id) })).filter((x) => x.s.n >= 3 && x.s.rate >= 0.3).sort((a, b) => b.s.rate - a.s.rate), mist = Object.entries(d.mistakes);
  const file = h('input', { type: 'file', accept: '.json,application/json', class: 'vh', id: 'imp', onchange: async () => { const f = file.files[0]; if (!f) return; try { const t = await f.text(); if (Object.keys(d.items).length && !confirm('Replace the progress in this browser with the file?')) return; store.import(t); theme(); await route(); document.querySelector('.imp-msg').textContent = 'Progress imported.'; } catch (e) { msg.textContent = 'Import failed. ' + e.message; } } });
  msg.className = 'imp-msg';
  return page('Progress', !store.saveOk && h('p', { class: 'verdict bad' }, 'This browser is blocking storage, so progress will be lost when you close the page.'),
    h('div', { class: 'scroll', tabIndex: 0, role: 'region', 'aria-label': 'Progress by module' }, h('table', {}, h('thead', {}, h('tr', {}, ['Module', 'Solved', 'Attempts', 'Wrong', 'Done'].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', {}, ready.map((m) => { const s = store.stats(m.id); return h('tr', {}, h('td', {}, h('a', { href: `#/m/${m.id}/learn` }, `${m.id} ${m.title}`)), h('td', {}, s.solved), h('td', {}, s.n), h('td', {}, s.bad), h('td', {}, d.done[m.id] ? 'Yes' : 'No')); })))),
    h('h2', {}, 'Weak topics'), weak.length ? h('ul', {}, weak.map((x) => h('li', {}, h('a', { href: `#/m/${x.m.id}/learn` }, x.m.title), `: ${Math.round(x.s.rate * 100)}% of attempts wrong`))) : h('p', { class: 'dim' }, 'A module appears here after 3 attempts, if 30% or more were wrong.'),
    h('h2', {}, 'Mistakes list'), mist.length ? h('ul', { class: 'mist' }, mist.map(([k, m]) => h('li', {}, h('span', { html: inline(m.title) }), h('span', { class: 'dim small' }, ` module ${k.split('/')[0]}, ${k.split('/')[1]}, ${m.due <= Date.now() ? 'due now' : 'due ' + new Date(m.due).toLocaleDateString()}`)))) : h('p', { class: 'dim' }, 'No mistakes waiting.'),
    h('h2', {}, 'Timed interviews'), d.interviews.length ? h('ul', {}, d.interviews.slice(-10).reverse().map((x) => h('li', {}, `${new Date(x.at).toLocaleDateString()}: ${x.good} of ${x.n}`))) : h('p', { class: 'dim' }, 'You have not finished one yet.'),
    h('h2', {}, 'Written from memory'), Object.values(d.memory).some((m) => m.n) ? h('ul', {}, Object.entries(d.memory).filter(([, m]) => m.n).map(([k, m]) => h('li', {}, h('a', { href: `#/m/${k.split('/')[0]}/challenges` }, m.title), ': ' + memoryText(m)))) : h('p', { class: 'dim' }, 'The challenges of modules 52 to 57 have a timed mode without hints. Your attempts and best times appear here.'),
    h('h2', {}, 'Back up or move your progress'), h('p', {}, 'Progress is stored only in this browser. Export a file to keep it safe or to use another device.'),
    h('div', { class: 'row' }, btn('Export progress', 'copy', () => { const u = URL.createObjectURL(new Blob([store.export()], { type: 'application/json' })), a = h('a', { href: u, download: 'js_note-progress.json' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); msg.textContent = 'Progress file created.'; }), file, h('label', { class: 'btn', htmlFor: 'imp' }, 'Import progress'), btn('Erase progress', 'cross', () => { if (confirm('Erase all progress in this browser? This cannot be undone.')) { store.reset(); route(); } })), msg);
}
let clock = 0;
function interviewPage() {
  const ready = modules.filter((m) => m.ready), box = h('div', {}); const sel = (n, o, v) => h('select', { name: n }, o.map(([x, t]) => h('option', { value: x, selected: x === v }, t)));
  const form = h('form', { class: 'setup', onsubmit: (e) => { e.preventDefault(); start(new FormData(form)); } }, h('fieldset', {}, h('legend', {}, 'Modules'), ready.map((m) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', name: 'mod', value: m.id, checked: true }), h('span', {}, `${m.id} ${m.title}`)))),
    h('div', { class: 'row' }, h('label', {}, h('span', {}, 'Level'), sel('level', [['all', 'All levels'], ['junior', 'Junior'], ['mid', 'Mid'], ['senior', 'Senior']], 'all')), h('label', {}, h('span', {}, 'Questions'), sel('n', [['5', '5'], ['10', '10'], ['20', '20']], '5')), h('label', {}, h('span', {}, 'Time for each'), sel('t', [['60', '1 minute'], ['120', '2 minutes'], ['180', '3 minutes'], ['300', '5 minutes']], '120'))),
    h('label', { class: 'chk' }, h('input', { type: 'checkbox', name: 'drills', checked: true }), h('span', {}, 'Mix in predict-the-output drills')), h('p', { class: 'verdict bad', hidden: true, role: 'alert' }), h('button', { class: 'btn go big', type: 'submit' }, 'Start interview'));
  const start = async (f) => {
    const mods = await Promise.all(f.getAll('mod').map(loadModule)), lv = f.get('level'), secs = +f.get('t');
    let pool = mods.flatMap((m) => m.interview.filter((q) => lv === 'all' || q.level === lv).map((q) => ({ m, q, kind: 'q' }))); if (f.get('drills')) pool.push(...shuffle(mods.flatMap((m) => m.drills.map((q) => ({ m, q, kind: 'd' })))).slice(0, Math.max(1, Math.round(+f.get('n') / 3))));
    pool = shuffle(pool).slice(0, +f.get('n')); const warn = form.querySelector('.verdict'); warn.hidden = pool.length > 0; warn.textContent = 'Choose at least one module.'; if (!pool.length) return;
    let i = 0, good = 0; const missed = [];
    const ask = () => {
      clearInterval(clock);
      if (i >= pool.length) { store.set('interviews', [...store.data.interviews, { at: Date.now(), n: pool.length, good }]); return box.replaceChildren(h('h2', {}, `You got ${good} of ${pool.length}`), missed.length ? h('div', {}, h('p', {}, 'Go over these again. They are on your review list:'), h('ul', {}, missed.map((x) => h('li', { html: inline(x.q.q || x.q.title) })))) : h('p', {}, 'Nothing missed in this round.'), h('div', { class: 'row' }, btn('New interview', 'reset', () => box.replaceChildren(form), 'go'))); }
      const { m, q, kind } = pool[i], end = Date.now() + secs * 1000, clockEl = h('span', { class: 'clock num', role: 'timer' }), slot = h('div', {}), next = btn(i === pool.length - 1 ? 'Finish' : 'Next question', 'next', () => { i++; ask(); }, 'go', { hidden: true });
      const onDone = (ok) => { clearInterval(clock); if (ok) good++; else missed.push(pool[i]); next.hidden = false; next.focus({ preventScroll: true }); };
      const draw = () => { const s = Math.ceil((end - Date.now()) / 1000); clockEl.textContent = s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Time is up'; clockEl.classList.toggle('bad', s <= 10); if (s <= 0) clearInterval(clock); };
      if (kind === 'd') slot.append(drill(q, m, { onDone })); else slot.append(h('section', { class: 'item' }, h('h3', {}, h('span', { html: inline(q.q) }), h('span', { class: 'tag' }, q.level)), h('label', {}, h('span', {}, 'Your notes (not saved)'), h('textarea', { rows: 5 })), btn('Show the model answer', null, () => slot.replaceChildren(interviewQ(q, m, { onDone, open: true })), 'go')));
      box.replaceChildren(h('div', { class: 'row spread' }, h('span', { class: 'dim' }, `Question ${i + 1} of ${pool.length}`), clockEl), slot, h('div', { class: 'row' }, next)); draw(); clock = setInterval(() => (clockEl.isConnected ? draw() : clearInterval(clock)), 250);
    }; ask();
  };
  box.append(form); return page('Timed interview', h('p', {}, 'Random questions with a clock. Answer out loud or in the notes box, then mark yourself.'), box);
}

/* ---------- router ---------- */
let seq = 0;
async function route() {
  const me = ++seq, [, p = '', a, b, c] = location.hash.split('/'), same = main.dataset.at === `${p}/${a}/${b || 'learn'}`; clearInterval(clock); chrome();
  if (p === 'm' && same && c) return jump(c);
  main.setAttribute('aria-busy', 'true'); let el;
  try { el = p === '' ? home() : p === 'm' ? await modulePage(a, b, c) : p === 'review' ? await reviewPage() : p === 'search' ? await searchPage(decodeURIComponent(a || '')) : p === 'glossary' ? await glossaryPage() : p === 'progress' ? progressPage() : p === 'interview' ? interviewPage() : page('Page not found', h('a', { class: 'btn go', href: '#/' }, 'Back to the course map')); }
  catch (e) { console.error(e); el = page('This page could not load', h('p', {}, `${e.message}. Check your connection and try again.`), btn('Try again', 'reset', route, 'go')); }
  if (me !== seq) return; main.replaceChildren(el); main.removeAttribute('aria-busy'); main.dataset.at = `${p}/${a}/${b || 'learn'}`;
  if (c) jump(c); else if (p !== 'search') { scrollTo(0, 0); if (route.ran) main.focus({ preventScroll: true }); } route.ran = true;
}
function jump(id) { const t = document.getElementById(decodeURIComponent(id)); if (!t) return; for (let d = t.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; const go = () => t.scrollIntoView({ block: 'start' }); go(); setTimeout(go, 350); }
addEventListener('hashchange', route); route();
