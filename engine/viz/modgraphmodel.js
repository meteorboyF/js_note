// How a JavaScript engine loads, links and evaluates a graph of ES modules. A small model of the algorithm in the standard.
// It reads simple files: one import per line, exports with const or function, and code at the top level without indentation. The check runs the same files in a real browser.
export function facts(code) {
  const lines = code.split('\n'), imports = [], exports = {}, top = [];
  for (const l of lines) {
    let m; if ((m = /^import (?:\{ (.+?) \} from )?"\.\/(.+?)"/.exec(l))) { imports.push({ from: m[2], names: m[1]?.split(', ') ?? [] }); continue; }
    if ((m = /^export (const|function) (\w+)/.exec(l))) exports[m[2]] = m[1];
    if (/^\S/.test(l) && !/^(export )?function|^}/.test(l)) top.push(l);
  }
  return { imports, exports, top };
}
const logOf = (l) => /^console\.log\("(.*)"\)/.exec(l)?.[1], and = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
/** Every step: {phase, now, state: {file: word}, boxes: {file: {name: 'none'|'empty'|'ready'}}, out: [lines], say} */
export function simulate({ files, entry = 'main.js' }) {
  const F = Object.fromEntries(Object.entries(files).map(([n, c]) => [n, facts(c)])), steps = [], out = [];
  const state = Object.fromEntries(Object.keys(files).map((n) => [n, ''])), boxes = Object.fromEntries(Object.keys(files).map((n) => [n, Object.fromEntries(Object.keys(F[n].exports).map((x) => [x, 'none']))]));
  const add = (phase, now, say) => steps.push(structuredClone({ phase, now, state, boxes, out, say }));
  // 1. Load: breadth first, each file once
  const queue = [entry], known = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i], deps = F[n].imports.map((x) => x.from), fresh = deps.filter((d) => !known.has(d)), old = deps.filter((d) => known.has(d)); fresh.forEach((d) => { known.add(d); queue.push(d); }); state[n] = 'loaded';
    add(1, n, `${n} is downloaded and parsed. ` + (!deps.length ? 'It imports nothing.' : `It imports ${and(deps)}.` + (fresh.length ? ` ${fresh.length > 1 ? 'These files are' : fresh[0] + ' is'} requested now.` : '') + (old.length ? ` ${and(old)} ${old.length > 1 ? 'are' : 'is'} already known, so there is no second download.` : '')));
  }
  // 2. Link: depth first. Files in a circle are finished together.
  const seen = new Map(), low = new Map(), stack = []; let failed = null;
  const link = (n) => {
    seen.set(n, seen.size); low.set(n, seen.get(n)); stack.push(n);
    for (const { from } of F[n].imports) { if (!seen.has(from)) { link(from); if (failed) return; low.set(n, Math.min(low.get(n), low.get(from))); } else if (stack.includes(from)) low.set(n, Math.min(low.get(n), seen.get(from))); }
    for (const { from, names } of F[n].imports) for (const x of names) if (!(x in F[from].exports)) { failed = n; state[n] = 'failed'; out.push(`Uncaught SyntaxError: The requested module './${from}' does not provide an export named '${x}'`); add(2, n, `${n} wants the name ${x}, but ${from} has no such export. Linking stops with a SyntaxError. No line of any file has run.`); return; }
    for (const [x, kind] of Object.entries(F[n].exports)) boxes[n][x] = kind === 'function' ? 'ready' : 'empty';
    const names = F[n].imports.flatMap((x) => x.names), ex = F[n].exports, fn = Object.keys(ex).filter((x) => ex[x] === 'function'), va = Object.keys(ex).filter((x) => ex[x] === 'const'), closed = low.get(n) === seen.get(n);
    if (closed) while (stack.length) { const x = stack.pop(); state[x] = 'linked'; if (x === n) break; }
    add(2, n, `${n} is prepared, but its code does not run. ` + (names.length ? `The ${names.length > 1 ? 'names' : 'name'} ${and(names)} ${names.length > 1 ? 'are' : 'is'} connected to the other file. ` : '') + (va.length ? `${and(va)} ${va.length > 1 ? 'exist now and are' : 'exists now and is'} still empty. ` : '') + (fn.length ? `The function ${and(fn)} is ready already. ` : '') + (closed ? '' : 'It is part of a circle, so it waits for the rest of the circle.'));
  };
  link(entry); if (failed) return steps;
  // 3. Evaluate: depth first, dependencies before the file that needs them
  const started = new Set(), done = new Set(), paused = [], waiting = [];
  const run = (n, from = 0) => {
    const f = F[n], names = new Map(f.imports.flatMap((i) => i.names.map((x) => [x, i.from]))); state[n] = 'running';
    for (let i = from; i < f.top.length; i++) {
      const l = f.top[i], bad = [...names].find(([x, m]) => boxes[m][x] !== 'ready' && new RegExp(`\\b${x}\\b`).test(l.replace(/"[^"]*"/g, '')));
      if (bad) { failed = n; state[n] = 'failed'; out.push(`Uncaught ReferenceError: Cannot access '${bad[0]}' before initialization`); add(3, n, `${n} runs and reads ${bad[0]}. But ${bad[1]} has not run yet, so ${bad[0]} is still empty. This is a ReferenceError, and the whole graph fails.`); return; }
      if (logOf(l) !== undefined) out.push(logOf(l));
      const m = /^export const (\w+)/.exec(l);
      if (/\bawait\b/.test(l) && !(from && i === from)) { state[n] = 'paused'; paused.push([n, i]); add(3, n, `${n} runs until its await. It is paused now. Files that import it must wait. Other files can go on.`); return; }
      if (m) boxes[n][m[1]] = 'ready';
    }
    state[n] = 'done'; done.add(n); const ex = Object.keys(f.exports).filter((x) => f.exports[x] === 'const');
    add(3, n, from ? `The await in ${n} has finished, and the rest of the file runs. ${ex.length ? and(ex) + ' has its value now.' : ''}` : `${n} runs from top to bottom, once. ` + (ex.length ? `${and(ex)} ${ex.length > 1 ? 'have' : 'has'} a value now.` : n === entry ? 'It is the last one, because everything that it needs is ready.' : ''));
  };
  const visit = (n) => {
    started.add(n); state[n] = 'started';
    for (const { from } of F[n].imports) {
      if (!started.has(from)) { visit(from); if (failed) return; } else if (state[from] === 'started') add(3, n, `${n} imports ${from}. But ${from} has already started and is waiting for ${n}. So the engine does not go back. It goes on with ${n}.`);
    }
    const slow = F[n].imports.map((x) => x.from).filter((d) => ['paused', 'waiting'].includes(state[d]));
    if (slow.length) { state[n] = 'waiting'; waiting.push(n); add(3, n, `${n} needs ${and(slow)}, which is not finished. So ${n} has to wait.`); } else run(n);
  };
  visit(entry);
  while (!failed && paused.length) { const [n, i] = paused.shift(); run(n, i); for (const w of [...waiting]) if (!failed && F[w].imports.every((x) => done.has(x.from))) { waiting.splice(waiting.indexOf(w), 1); run(w); } }
  return steps;
}
