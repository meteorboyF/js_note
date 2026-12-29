// Builds content/search.json and content/glossary.json from the module files.
// `node tools/build.mjs --check` only reports whether they are up to date.
import { readFile, writeFile } from 'node:fs/promises';
import { modules } from '../content/index.js';
import { parseModule, plain } from '../engine/md.js';
const C = new URL('../content/', import.meta.url);
const text = (bs) => bs.map((b) => (b.t === 'p' || b.t === 'h' ? plain(b.text) : b.t === 'list' ? b.items.map(plain).join(' ') : b.t === 'table' ? [b.head, ...b.rows].flat().map(plain).join(' ') : b.t === 'call' ? plain(b.title) + ' ' + text(b.body) : b.t === 'fence' ? b.text.replace(/\s+/g, ' ') : '')).join(' ');
export async function build() {
  const idx = [], gloss = [];
  for (const { id, title, ready } of modules) {
    if (!ready) continue; const m = parseModule(await readFile(new URL(id + '.md', C), 'utf8')), u = `#/m/${id}`;
    const add = (k, t, x, url) => idx.push({ m: id, k, t: plain(t), x: x.trim().slice(0, 1500), u: url });
    add('Module', title, text(m.intro), u + '/learn');
    m.learn.forEach((s) => add('Lesson', s.title, text(s.blocks), `${u}/learn/${s.id}`));
    m.drills.forEach((d) => add('Drill', d.title, d.code.text.replace(/\s+/g, ' '), `${u}/drills/drill-${d.id}`)); // no answers in search results
    m.quiz.forEach((q) => add('Quiz', q.q, '', `${u}/drills/quiz-${q.id}`));
    m.challenges.forEach((c) => add('Challenge', c.title, text(c.prompt), `${u}/challenges/challenge-${c.id}`));
    m.interview.forEach((q) => add('Interview question', q.q, text(q.answer), `${u}/interview/interview-${q.id}`));
    m.glossary.forEach((g) => { add('Glossary', g.term, plain(g.def), '#/glossary'); gloss.push({ ...g, m: id }); });
  }
  gloss.sort((a, b) => plain(a.term).localeCompare(plain(b.term), 'en'));
  return { 'search.json': JSON.stringify(idx), 'glossary.json': JSON.stringify(gloss) };
}
if (process.argv[1]?.endsWith('build.mjs')) { for (const [f, s] of Object.entries(await build())) { await writeFile(new URL(f, C), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB'); } }
