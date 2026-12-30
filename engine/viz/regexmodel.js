// A small backtracking matcher that records every attempt. Pure functions, used by the view and by the check.
// Subset: literals, escaped punctuation, . \d \w \s \D \W \S \n \t, [classes], ^ $ \b \B, groups (also ?: and ?<name>), |, * + ? {n,m} and their lazy forms, (?= ) (?! ), \1 to \9. No flags.
export const LIMIT = 3000, MAX_TEXT = 40;
const no = (m) => { throw new SyntaxError(m); };
const SETS = { d: ['a digit', (c) => c >= '0' && c <= '9'], w: ['a word character', (c) => /\w/.test(c)], s: ['white space', (c) => /\s/.test(c)] };
const setOf = (e) => { const s = SETS[e.toLowerCase()]; return e === e.toLowerCase() ? s : [s[0].replace(/^an? /, 'no ').replace(/^white/, 'no white'), (c) => !s[1](c)]; };
export function parse(p) {
  let i = 0, groups = 0; const names = [];
  const node = (t, a, o) => ({ t, a, b: i, ...o });
  const escaped = (inClass) => { // after the backslash
    const c = p[i++]; if (c === undefined) no('A backslash at the end needs a character after it.');
    if (/[dwsDWS]/.test(c)) { const [need, ok] = setOf(c); return { need, ok }; }
    if (c === 'n' || c === 't') { const x = c === 'n' ? '\n' : '\t'; return { need: JSON.stringify(x), ok: (y) => y === x, x }; }
    if (/[A-Za-z0-9]/.test(c)) no(`\\${c} is not supported ${inClass ? 'inside [ ] ' : ''}in this small matcher.`);
    return { need: `"${c}"`, ok: (y) => y === c, x: c };
  };
  const cls = (a) => {
    const neg = p[i] === '^' && !!++i, items = [];
    const one = () => { if (p[i] === undefined) no('The [ is never closed.'); if (p[i] === '\\') { i++; return escaped(true); } const x = p[i++]; return { x, ok: (y) => y === x }; };
    while (p[i] !== ']') { const l = one(); if (p[i] === '-' && p[i + 1] !== ']' && p[i + 1] !== undefined) { i++; const r = one(); if (l.x === undefined || r.x === undefined) no('A range such as a-z needs one character on each side.'); if (l.x > r.x) no(`The range ${l.x}-${r.x} is in the wrong order.`); items.push((c) => c >= l.x && c <= r.x); } else items.push(l.ok); }
    i++; return node('ch', a, { need: 'a character that fits ' + p.slice(a, i), ok: (c) => items.some((f) => f(c)) !== neg });
  };
  const atom = () => {
    const a = i, c = p[i++];
    if (c === '^' || c === '$') return node('as', a, { kind: c });
    if (c === '.') return node('ch', a, { need: 'any character except a line break', ok: (x) => !/[\n\r\u2028\u2029]/.test(x) });
    if (c === '[') return cls(a);
    if (/[*+?]/.test(c)) no(`There is nothing before ${c} to repeat.`);
    if (c === '{') no('Write \\{ for a literal brace.');
    if (c === '\\') {
      if (/[bB]/.test(p[i] || '')) { const kind = p[i++]; return node('as', a, { kind }); }
      if (/[1-9]/.test(p[i] || '')) { const n = +p[i++]; if (/\d/.test(p[i] || '')) no('Only \\1 to \\9 are supported here.'); return node('ref', a, { n }); }
      const e = escaped(false); return node('ch', a, e);
    }
    if (c === '(') {
      let t = 'grp', n = 0, neg = false, m;
      if (p.startsWith('?:', i)) { t = 'non'; i += 2; } else if (p.startsWith('?=', i) || p.startsWith('?!', i)) { t = 'look'; neg = p[i + 1] === '!'; i += 2; }
      else if (p.startsWith('?<=', i) || p.startsWith('?<!', i)) no('Lookbehind is not supported in this small matcher.');
      else if ((m = /^\?<([A-Za-z_$][\w$]*)>/.exec(p.slice(i)))) { if (names.includes(m[1])) no(`The group name ${m[1]} is used twice.`); i += m[0].length; n = ++groups; names[n] = m[1]; }
      else if (p[i] === '?') no('This kind of group is not supported in this small matcher.'); else n = ++groups;
      const first = groups, body = alt(); if (p[i] !== ')') no('A ( is never closed.'); i++; return node(t, a, { n, neg, body, first });
    }
    return node('ch', a, { need: `"${c}"`, ok: (x) => x === c });
  };
  const seq = () => {
    const a = i, list = [];
    while (i < p.length && p[i] !== '|' && p[i] !== ')') {
      const s = i, was = groups; let x = atom(), min, max, m;
      if (/[*+?]/.test(p[i] || '')) { const q = p[i++]; min = q === '+' ? 1 : 0; max = q === '?' ? 1 : Infinity; }
      else if ((m = /^\{(\d+)(,(\d*))?\}/.exec(p.slice(i)))) { i += m[0].length; min = +m[1]; max = m[2] ? (m[3] ? +m[3] : Infinity) : min; if (max < min) no('The numbers in { } are in the wrong order.'); }
      if (min !== undefined) { if (x.t === 'as' || x.t === 'look') no('This part cannot be repeated.'); const lazy = p[i] === '?' && !!++i; x = node('rep', s, { body: x, min, max, lazy, from: was + 1, to: groups }); if (/[*+?]/.test(p[i] || '')) no(`There is nothing before ${p[i]} to repeat.`); }
      list.push(x);
    }
    return node('seq', a, { list });
  };
  const alt = () => { const a = i, list = [seq()]; while (p[i] === '|') { i++; list.push(seq()); } return list.length === 1 ? list[0] : node('alt', a, { list }); };
  const tree = alt(); if (i < p.length) no('There is a ) without a (.');
  (function refs(n) { if (n.t === 'ref' && n.n > groups) no(`\\${n.n} needs a group number ${n.n}, which does not exist.`); (n.list || (n.body ? [n.body] : [])).forEach(refs); })(tree);
  return { tree, groups, names };
}
const isWord = (c) => c !== undefined && /\w/.test(c), CUT = Symbol('cut');
/** All steps, and the result in the shape of exec(): index, end and groups as [start, end] pairs. */
export function match(p, text) {
  if (text.length > MAX_TEXT) no(`Please use a text of at most ${MAX_TEXT} characters.`);
  const { tree, groups, names } = parse(p), steps = []; let start = 0, backs = 0, tries = 0;
  const add = (kind, n, i, caps, say) => { if (steps.length >= LIMIT) throw CUT; if (kind === 'back') backs++; if (kind === 'yes' || kind === 'no') tries++; steps.push({ kind, a: n.a, b: n.b, i, start, caps, say, backs, tries }); };
  const src = (n) => p.slice(n.a, n.b), here = (i) => (i < text.length ? `position ${i} has ${JSON.stringify(text[i])}` : 'the text has ended');
  const m = (n, i, caps, c) => {
    switch (n.t) {
      case 'ch': { const ok = i < text.length && n.ok(text[i]); add(ok ? 'yes' : 'no', n, i, caps, ok ? `${src(n)} fits ${JSON.stringify(text[i])} at position ${i}.` : `${src(n)} needs ${n.need}, but ${here(i)}.`); return ok ? c(i + 1, caps) : null; }
      case 'as': {
        const w = isWord(text[i - 1]) !== isWord(text[i]), ok = n.kind === '^' ? i === 0 : n.kind === '$' ? i === text.length : n.kind === 'b' ? w : !w, what = { '^': 'the start of the text', $: 'the end of the text', b: 'a word border', B: 'a place without a word border' }[n.kind];
        add(ok ? 'yes' : 'no', n, i, caps, `${src(n)} needs ${what}. Position ${i} ${ok ? 'is right' : 'is not'}. No character is used.`); return ok ? c(i, caps) : null;
      }
      case 'ref': { const g = caps[n.n], s = g ? text.slice(g[0], g[1]) : '', ok = text.startsWith(s, i); add(ok ? 'yes' : 'no', n, i, caps, `${src(n)} needs the same text as group ${n.n}, which is ${JSON.stringify(s)}: ${ok ? 'it is here' : here(i)}.`); return ok ? c(i + s.length, caps) : null; }
      case 'seq': { const go = (k, j, cp) => (k === n.list.length ? c(j, cp) : m(n.list[k], j, cp, (x, y) => go(k + 1, x, y))); return go(0, i, caps); }
      case 'alt': for (let k = 0; k < n.list.length; k++) { if (k) add('back', n.list[k], i, caps, `Go back to position ${i} and try the next alternative${src(n.list[k]) ? ': ' + src(n.list[k]) : ', which is empty'}.`); const r = m(n.list[k], i, caps, c); if (r) return r; } return null;
      case 'non': return m(n.body, i, caps, c);
      case 'grp': return m(n.body, i, caps, (j, cp) => { const q = [...cp]; q[n.n] = [i, j]; return c(j, q); });
      case 'look': { const r = m(n.body, i, caps, (j, cp) => ({ cp })), ok = !!r !== n.neg; add(ok ? 'yes' : 'no', n, i, ok && r ? r.cp : caps, `The lookahead ${src(n)} ${ok ? 'is satisfied' : 'fails'}. The position is still ${i}.`); return ok ? c(i, r && !n.neg ? r.cp : caps) : null; }
      case 'rep': {
        const turn = (j, cp, k) => {
          const more = () => { if (k >= n.max) return null; const q = [...cp]; for (let g = n.from; g <= n.to; g++) q[g] = undefined; return m(n.body, j, q, (x, y) => (k >= n.min && x === j ? null : turn(x, y, k + 1))); };
          if (k < n.min) return more();
          if (n.lazy) { const r = c(j, cp); if (r || k >= n.max) return r; add('back', n, j, cp, `Go back to position ${j}. ${src(n)} is lazy, so only now it takes one more turn.`); return more(); }
          const r = more(); if (r || k >= n.max) return r || c(j, cp); add('back', n, j, cp, `Go back to position ${j}. ${src(n)} stops after ${k} turn${k === 1 ? '' : 's'}, and the rest of the pattern continues.`); return c(j, cp);
        }; return turn(i, caps, 0);
      }
    }
  };
  let found = null, cut = false; const none = Array(groups + 1).fill(undefined);
  try {
    for (start = 0; start <= text.length && !found; start++) { add('start', { a: 0, b: 0 }, start, none, start ? `Nothing fits from position ${start - 1}. Move on and start again at position ${start}.` : 'Start at position 0. The pattern is read from left to right.'); found = m(tree, start, none, (j, cp) => ({ end: j, cp })); if (found) break; }
  } catch (e) { if (e !== CUT) throw e; cut = true; }
  const last = steps[steps.length - 1], result = cut ? null : found ? { index: start, end: found.end, groups: found.cp.slice(1).map((g) => g ?? null) } : null;
  steps.push({ kind: cut ? 'cut' : found ? 'found' : 'none', a: 0, b: p.length, i: found ? found.end : last.i, start: found ? start : last.start, caps: found ? found.cp : none, backs, tries,
    say: cut ? `Stopped after ${LIMIT} steps. This pattern needs far too much work for this text.` : found ? `Match found: ${JSON.stringify(text.slice(start, found.end))}, from position ${start} to ${found.end}.` : 'Every start position failed. There is no match.' });
  return { steps, result, cut, names, groups };
}
