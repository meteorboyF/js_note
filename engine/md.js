// Parses a module file (content/NN.md). Pure functions: used by the site and by the tools in Node.
const escH = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function inline(s) {
  const codes = [];
  s = s.replace(/(`+)(.+?)\1/g, (m, t, c) => { codes.push(`<code>${escH(t.length > 1 ? c.trim() : c)}</code>`); return `\u0001${codes.length - 1}\u0001`; });
  s = escH(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${u}"${/^(https?:|content\/demos\/)/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=$|[\s.,;:!?)])/g, '$1<em>$2</em>');
  return s.replace(/\u0001(\d+)\u0001/g, (m, i) => codes[i]);
}
export const plain = (s) => s.replace(/`+|\*\*|\*(?=\S)/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
export const slug = (s) => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function attrs(info) {
  const o = { flags: [] };
  for (const m of info.matchAll(/([\w-]+)=(?:"([^"]*)"|(\S+))|(\S+)/g)) { if (m[1]) o[m[1]] = m[2] ?? m[3]; else o.flags.push(m[4]); }
  o.lang = o.flags.shift() || ''; return o;
}
/** "=== css", "=== js", "=== file a.js" lines split one fence into parts; the first part is HTML. */
export function splitPage(text) {
  const out = { html: '', css: '', js: '', files: {} }; let cur = 'html', buf = [];
  const flush = () => { const t = buf.join('\n').replace(/^\n+|\s+$/g, ''); if (cur.startsWith('file ')) out.files[cur.slice(5)] = t; else out[cur] = t; buf = []; };
  for (const l of text.split('\n')) { const m = /^=== (css|js|html|file \S+)$/.exec(l); if (m) { flush(); cur = m[1]; } else buf.push(l); }
  flush(); return out;
}
/** A Node example can have files too: the main code, then "=== file a.cjs" parts. */
export function splitFiles(text) { if (!/^=== file \S+$/m.test(text)) return { code: text, files: {} }; const p = splitPage(text); return { code: p.html, files: p.files }; }
export function blocks(text) {
  const L = text.split('\n'), out = []; let i = 0;
  const isStart = (l) => /^(```|:::|#{3,4} |[-*] |\d+\. |\||---$)/.test(l);
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = /^(`{3,})(.*)$/.exec(l))) {
      const buf = []; i++; while (i < L.length && L[i].trimEnd() !== m[1]) buf.push(L[i++]);
      if (i >= L.length) throw new Error('Unclosed code fence: ' + l); i++;
      const a = attrs(m[2]); out.push({ t: 'fence', ...a, text: buf.join('\n') }); continue;
    }
    if ((m = /^::: ?(\w+)\s*(.*)$/.exec(l))) {
      if (m[1] === 'viz') { out.push({ t: 'viz', id: m[2].trim() }); i++; continue; }
      const buf = []; let d = 1; i++;
      while (i < L.length) { if (/^::: ?\w/.test(L[i]) && !/^::: ?viz/.test(L[i])) d++; else if (/^:::\s*$/.test(L[i]) && --d === 0) break; buf.push(L[i++]); }
      if (i >= L.length) throw new Error('Unclosed ::: block: ' + l); i++;
      out.push({ t: 'call', kind: m[1], title: m[2], body: blocks(buf.join('\n')) }); continue;
    }
    if ((m = /^(#{3,4}) (.*)$/.exec(l))) { out.push({ t: 'h', n: m[1].length, text: m[2], id: slug(m[2]) }); i++; continue; }
    if (/^---$/.test(l)) { out.push({ t: 'hr' }); i++; continue; }
    if (/^\|/.test(l)) {
      const rows = []; while (i < L.length && /^\|/.test(L[i])) rows.push(L[i++].replace(/^\||\|\s*$/g, '').replace(/\\\|/g, '\u0002').split('|').map((c) => c.trim().replace(/\u0002/g, '|')));
      out.push({ t: 'table', head: rows[0], rows: rows.slice(2) }); continue;
    }
    if ((m = /^([-*]|\d+\.) /.exec(l))) {
      const ord = /\d/.test(m[1]), items = [];
      while (i < L.length && (/^([-*]|\d+\.) /.test(L[i]) || /^ {2,}\S/.test(L[i]))) { if (/^([-*]|\d+\.) /.test(L[i])) items.push(L[i].replace(/^([-*]|\d+\.) /, '')); else items[items.length - 1] += ' ' + L[i].trim(); i++; }
      out.push({ t: 'list', ord, items }); continue;
    }
    const buf = [l]; i++; while (i < L.length && L[i].trim() && !isStart(L[i])) buf.push(L[i++]);
    out.push({ t: 'p', text: buf.join(' ') });
  }
  return out;
}
/** Split on headings of one level, ignoring headings inside code fences. */
function split(text, mark) {
  const out = []; let cur = { head: null, buf: [] }, fence = null;
  for (const l of text.split('\n')) {
    const f = /^(`{3,})/.exec(l); if (f) { if (!fence) fence = f[1]; else if (l.trimEnd() === fence) fence = null; }
    if (!fence && l.startsWith(mark + ' ')) { out.push(cur); cur = { head: l.slice(mark.length + 1).trim(), buf: [] }; } else cur.buf.push(l);
  }
  out.push(cur); return out.map((c) => ({ head: c.head, text: c.buf.join('\n').trim() }));
}
const cells = (s) => s.split(' | ').map((x) => x.trim());
const options = (text) => { const opts = [], rest = []; for (const l of text.split('\n')) { const m = /^- \[( |x)\] (.*?) :: (.*)$/.exec(l); if (m) opts.push({ ok: m[1] === 'x', text: m[2], why: m[3] }); else rest.push(l); } return { opts, rest: rest.join('\n').trim() }; };
export function parseModule(src) {
  const mod = { learn: [], drills: [], quiz: [], challenges: [], interview: [], project: [], summary: [], checklist: [], glossary: [], intro: [] };
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(src); if (!fm) throw new Error('Missing front matter');
  for (const l of fm[1].split('\n')) { const i = l.indexOf(':'); mod[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  for (const part of split(src.slice(fm[0].length), '#')) {
    if (!part.head) continue; const secs = split(part.text, '##'), body = secs.slice(1);
    switch (part.head) {
      case 'Learn': mod.intro = blocks(secs[0].text); mod.learn = body.map((s) => ({ title: s.head, id: slug(s.head), blocks: blocks(s.text) })); break;
      case 'Drills': mod.drills = body.map((s) => {
        const [id, title, level = 'easy'] = cells(s.head), { opts, rest } = options(s.text), b = blocks(rest), k = b.findIndex((x) => x.t === 'fence');
        if (k < 0) throw new Error('Drill without code: ' + id);
        return { id, title, level, before: b.slice(0, k), code: b[k], explain: b.slice(k + 1), opts };
      }); break;
      case 'Quiz': mod.quiz = body.map((s, i) => { const { opts, rest } = options(s.text); return { id: 'q' + (i + 1), q: s.head, body: blocks(rest), opts }; }); break;
      case 'Challenges': mod.challenges = body.map((s) => {
        const [id, title, level] = cells(s.head), c = { id, title, level, prompt: [], hints: [], explain: [] };
        for (const sub of split(s.text, '###')) {
          const b = blocks(sub.text);
          if (sub.head === null) { for (const x of b) { if (x.t === 'fence' && ['starter', 'solution', 'tests', 'memory'].includes(x.flags[0])) { c[x.flags[0]] = x.text; if (x.flags[0] === 'starter') { c.lang = x.lang; c.lib = x.lib; } if (x.fn) c.fn = x.fn; } else c.prompt.push(x); } }
          else if (/^Hint/.test(sub.head)) c.hints.push(b); else if (/^Explain/.test(sub.head)) c.explain = b; else throw new Error('Unknown challenge part: ' + sub.head);
        }
        for (const k of ['starter', 'solution', 'tests']) if (c[k] === undefined) throw new Error(`Challenge ${id} has no ${k}`);
        return c;
      }); break;
      case 'Interview': mod.interview = body.map((s, i) => {
        const [level, ...q] = cells(s.head), subs = split(s.text, '###');
        return { id: 'i' + (i + 1), level, q: q.join(' | '), answer: blocks(subs[0].text), follow: subs.slice(1).map((f) => ({ q: f.head, a: blocks(f.text) })) };
      }); break;
      case 'Project': mod.project = blocks(part.text); break;
      case 'Summary': mod.summary = blocks(part.text); break;
      case 'Checklist': mod.checklist = part.text.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)); break;
      case 'Glossary': mod.glossary = part.text.split('\n').filter((l) => l.includes(' :: ')).map((l) => { const [term, def] = l.replace(/^- /, '').split(' :: '); return { term, def }; }); break;
      default: throw new Error('Unknown part: ' + part.head);
    }
  }
  return mod;
}
/** Every runnable fence in a module: [{id, where, fence}] */
export function runnables(mod) {
  const out = []; const walk = (bs, where) => bs.forEach((b) => { if (b.t === 'fence' && ['run', 'node', 'play'].includes(b.flags[0])) out.push({ id: b.id, where, fence: b }); if (b.t === 'call') walk(b.body, where); });
  walk(mod.intro, 'learn'); mod.learn.forEach((s) => walk(s.blocks, 'learn')); walk(mod.project, 'project'); walk(mod.summary, 'summary');
  mod.quiz.forEach((q) => walk(q.body, 'quiz'));
  mod.drills.forEach((d) => { if (!d.code.flags.length) d.code.flags.push(d.code.lang === 'html' ? 'play' : 'run'); out.push({ id: d.id, where: 'drill', fence: d.code }); walk(d.explain, 'drill'); });
  mod.interview.forEach((q) => { walk(q.answer, 'interview'); q.follow.forEach((f) => walk(f.a, 'interview')); });
  mod.challenges.forEach((c) => { walk(c.prompt, 'challenge'); walk(c.explain, 'challenge'); });
  return out;
}
