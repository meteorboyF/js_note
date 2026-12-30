// Plays the two small signal engines of module 45 step by step, without running the page's code.
// tools/viz-checks/reactive.mjs runs the real code of the lesson and compares every mark, run and skip.
export const CLEAN = 0, CHECK = 1, DIRTY = 2;
const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
export function play(def) {
  const nodes = new Map(), steps = [], trace = [], queue = [], out = []; let running = null; const stack = []; let setup = true; const behind = new Set(), wrong = new Set(); // behind: not recalculated yet. wrong: calculated from old values
  const names = (l) => [...l].join(' and ');
  const step = (say, now, line = null, extra = {}) => steps.push({ say, now, line, ...extra, out: [...out], queue: queue.map((n) => n.id), nodes: [...nodes.values()].map((n) => ({ id: n.id, kind: n.kind, value: n.kind === 'effect' ? null : n.fresh ? show(n.value) : '?', tag: def.engine !== 'naive' && stack.includes(n) ? 'running' : def.engine !== 'naive' ? ['fresh', 'check', 'dirty'][n.state] : behind.has(n.id) ? 'old' : wrong.has(n.id) ? 'wrong' : '' })), edges: [...nodes.values()].flatMap((n) => [...n.sources].map((s) => [s, n.id])) });
  const get = (id) => {
    const s = nodes.get(id); if (def.engine !== 'naive' && s.kind === 'computed') update(s);
    if (running) { s.readers.add(running.id); running.sources.add(id); } return s.value;
  };
  function mark(n, state, from) {
    if (n.state >= state) return; const first = n.state === CLEAN; n.state = state; trace.push(`mark ${n.id} ${state}`);
    if (first && n.kind === 'effect') queue.push(n);
    step((state === DIRTY ? `${n.id} reads ${from} directly, so it is marked dirty: it must run again.` : `${n.id} depends on ${from}. It is marked "check": maybe it must run, maybe not.`) + (n.kind === 'effect' ? ' It is an effect, so it goes into the queue.' : ' Nothing is calculated yet.'), n.id);
    if (first && n.kind !== 'effect') for (const r of n.readers) mark(nodes.get(r), CHECK, n.id);
  }
  function update(n) {
    if (n.state === CHECK) {
      step(`${n.id} is marked "check". Before it runs, we ask its sources: did you really change?`, n.id);
      for (const s of [...n.sources]) { if (nodes.get(s).kind === 'computed') update(nodes.get(s)); if (n.state === DIRTY) break; }
      if (n.state === CHECK) { n.state = CLEAN; trace.push(`skip ${n.id}`); step(`No source of ${n.id} has a new value. ${n.id} is skipped, and its function does not run.`, n.id, null, { skipped: true }); }
    }
    if (n.state === DIRTY) run(n);
  }
  function run(n) {
    n.sources.forEach((s) => nodes.get(s).readers.delete(n.id)); n.sources.clear(); n.state = CLEAN;
    const outer = running, why = outer ? `${outer.id} is running and reads ${n.id}. ` : ''; running = n; stack.push(n); let value; try { value = n.fn(get); } finally { running = outer; stack.pop(); }
    trace.push(`run ${n.id} ${show(value)}`); const was = n.value, had = n.fresh, same = had && Object.is(was, value);
    if (n.kind === 'effect') { out.push(String(value)); n.fresh = true; return step(`The effect ${n.id} runs and prints ${value}.`, n.id, n.line); }
    if (same) return step(why + `${n.id} runs again and gives ${show(value)}, the same as before. So its readers are not told anything.`, n.id, n.line);
    n.value = value; n.fresh = true; const told = [...n.readers].filter((r) => nodes.get(r).state === CHECK); told.forEach((r) => { nodes.get(r).state = DIRTY; });
    if (!setup) step(why + `${n.id} runs: ${show(was)} becomes ${show(value)}.` + (told.length ? ` The value is new, so ${names(told)} must run too.` : ''), n.id, n.line);
  }
  // the naive engine: every change calls all readers at once
  function push(n) {
    if (n.kind !== 'signal') {
      const old = [...n.sources]; const outer = running; running = n; let value; try { value = n.fn(get); } finally { running = outer; }
      trace.push(`run ${n.id} ${show(value)}`); const stale = old.filter((s) => behind.has(s));
      if (n.kind === 'effect') { out.push(String(value)); if (!setup) step(`The effect ${n.id} runs and prints ${value}.` + (wrong.has(n.id) || old.some((s) => wrong.has(s)) ? ' This value should never exist. It is a glitch.' : ''), n.id, n.line); return; }
      behind.delete(n.id); stale.length ? wrong.add(n.id) : wrong.delete(n.id);
      const same = n.fresh && Object.is(n.value, value), was = n.value; n.value = value; n.fresh = true;
      if (!setup) step(`${n.id} runs: ${show(was)} becomes ${show(value)}.` + (stale.length ? ` But ${names(stale)} is still old, so this result mixes new and old values.` : same ? ' The same value, so nobody is told.' : ' It calls its readers at once.'), n.id, n.line);
      if (same) return;
    }
    for (const r of [...n.readers]) push(nodes.get(r));
  }
  def.nodes.forEach((d, line) => { const n = { ...d, line, value: d.value, fresh: d.kind === 'signal', state: d.kind === 'signal' ? CLEAN : DIRTY, sources: new Set(), readers: new Set() }; nodes.set(d.id, n); });
  // first run: computed values are lazy in the good engine, the effects pull them
  for (const n of nodes.values()) if (def.engine === 'naive' ? n.kind !== 'signal' : n.kind === 'effect') { steps.length = 0; def.engine === 'naive' ? push(n) : run(n); n.state = CLEAN; }
  if (def.engine === 'naive') nodes.forEach((n) => { n.state = CLEAN; });
  steps.length = 0; setup = false; const first = trace.length; step(def.intro, null);
  for (const [k, [id, value]] of def.changes.entries()) {
    const s = nodes.get(id), was = s.value; s.value = value; trace.push(`set ${id} ${show(value)}`);
    const below = (x) => nodes.get(x).readers.forEach((r) => { if (nodes.get(r).kind === 'computed') behind.add(r); below(r); }); if (def.engine === 'naive') below(id);
    const runs = trace.length; step(`${id}.value = ${show(value)}. It was ${show(was)}, so this is a real change.` + (s.readers.size ? '' : ` But nobody reads ${id} at the moment, so nothing happens.`), id, def.nodes.length + k);
    if (def.engine === 'naive') push(s); else { [...s.readers].forEach((r) => mark(nodes.get(r), DIRTY, id)); while (queue.length) { const e = queue.shift(); update(e); } }
    const done = trace.slice(runs), n = (w) => done.filter((t) => t.startsWith(w)).length;
    if (done.length) step(`Finished. Functions that ran: ${n('run')}. Skipped: ${n('skip')}.` + (k === def.changes.length - 1 && def.end ? ' ' + def.end : ''), null);
  }
  if (def.end && !steps.at(-1).say.endsWith(def.end)) steps.at(-1).say += ' ' + def.end;
  return { steps, trace: trace.slice(first), out };
}
/** The program that the reader sees and that the check runs. */
export const source = (def) => def.nodes.map((n) => (n.kind === 'signal' ? `const ${n.id} = signal(${show(n.value)});` : n.kind === 'computed' ? `const ${n.id} = computed(() => ${n.text});` : `effect(() => console.log(${n.text}));`)).concat(def.changes.map(([id, v]) => `${id}.value = ${show(v)};`));
/** Row of each node: signals on top, then one row deeper than the deepest source. */
export function rows(def, edges) {
  const depth = new Map(def.nodes.map((n) => [n.id, 0])); for (let i = 0; i < def.nodes.length; i++) for (const [a, b] of edges) depth.set(b, Math.max(depth.get(b), depth.get(a) + 1));
  const out = []; for (const n of def.nodes) (out[depth.get(n.id)] ??= []).push(n.id); return out;
}
