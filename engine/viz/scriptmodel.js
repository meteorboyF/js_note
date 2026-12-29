// Pure model of how a browser schedules two <script src> tags. Used by the view and by the check
// script, which compares it with a real browser loading a deliberately slow page.
export const KINDS = ['plain', 'defer', 'async', 'module'];
export const EXEC = 40, TAG_A = 0, TAG_B = 100, HTML_END = 400;
export function simulate(a, b, sizeA = 250, sizeB = 60) {
  const S = [{ n: 'A', kind: a, at: TAG_A, dl: TAG_A + sizeA }, { n: 'B', kind: b, at: TAG_B, dl: TAG_B + sizeB }], bars = [], ev = [], runs = []; let t = 0;
  for (const s of S) { bars.push({ row: 'dl' + s.n, from: s.at, to: s.dl, c: 'dl' }); ev.push({ t: s.at, k: 'found', s: s.n, kind: s.kind }, { t: s.dl, k: 'loaded', s: s.n, kind: s.kind }); }
  const parse = (to) => { if (to > t) bars.push({ row: 'html', from: t, to, c: 'parse' }); t = Math.max(t, to); };
  const run = (s, at) => { const from = Math.max(at, ...runs.map((r) => (r.from <= at && at < r.to ? r.to : 0))); const r = { n: s.n, from, to: from + EXEC }; runs.push(r); bars.push({ row: 'run' + s.n, from, to: r.to, c: 'run' }); ev.push({ t: from, k: 'run', s: s.n, kind: s.kind }); return r; };
  for (const s of S) {
    parse(Math.max(t, s.at));
    if (s.kind === 'async') run(s, Math.max(t, s.dl));
    if (s.kind === 'plain') { const from = t; const r = run(s, Math.max(t, s.dl)); bars.push({ row: 'html', from, to: r.to, c: 'block' }); ev.push({ t: from, k: 'block', s: s.n }); t = r.to; }
  }
  parse(HTML_END); ev.push({ t, k: 'parsed' });
  let d = t; for (const s of S) if (s.kind === 'defer' || s.kind === 'module') d = run(s, Math.max(d, s.dl)).to;
  ev.push({ t: d, k: 'dcl' }); const load = Math.max(d, ...runs.map((r) => r.to)); ev.push({ t: load, k: 'load' });
  const rank = { found: 0, loaded: 1, block: 2, parsed: 3, run: 4, dcl: 5, load: 6 }; ev.sort((x, y) => x.t - y.t || rank[x.k] - rank[y.k]);
  return { bars, events: ev, end: load, order: ev.filter((e) => ['run', 'parsed', 'dcl', 'load'].includes(e.k)).map((e) => (e.k === 'run' ? e.s : e.k)) };
}
