// Works out which scopes stay alive, from a real run. Pure text work, so Node can import it.
// It adds registration calls to the traced code: each scope with captured variables, and each function created in it.
// Supported: functions, arrows, methods, blocks and loops with braces. A loop body must not use break, continue or return.
import * as acorn from '../../vendor/acorn/acorn-8.19.2.mjs';
import { traceLines } from '../instrument.js';

export const MARK = '\u0001closures ';
const kids = (n) => Object.values(n).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v) => v && typeof v.type === 'string');
const isFn = (n) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const names = (p) => (!p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap((q) => names(q.value ?? q.argument)) : p.type === 'ArrayPattern' ? p.elements.flatMap(names) : names(p.left ?? p.argument));
const isTrace = (n, what) => n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'MemberExpression' && n.callee.object.object.name === '__sb' && (!what || n.callee.property.name === what);
const tracedBlock = (b) => (b?.type === 'BlockStatement' && b.body[0]?.type === 'ExpressionStatement' && isTrace(b.body[0].expression, 'in') ? b.body[1].block : null);
const inner = (n) => (n.type === 'CallExpression' && n.callee.type === 'ArrowFunctionExpression' && tracedBlock(n.callee.body)); // the helper around an arrow without braces

/** Find every scope that owns a variable used by an inner function, and return the inserted code. */
function analyse(code, gc) {
  const src = traceLines(code), ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true }), ins = [], uses = [], fns = [];
  const scope = (kind, name, at, up, fn, line) => ({ kind, name, at, up, fn, line, vars: new Map(), captured: new Set(), fnNames: [] });
  const add = (s, list) => list.forEach((v) => s.vars.set(v, 1));
  const varsOf = (n, s) => (function w(x, top) { if (!top && isFn(x)) return; if (x.type === 'VariableDeclaration' && x.kind === 'var') x.declarations.forEach((d) => add(s, names(d.id))); kids(x).forEach((k) => w(k)); })(n, true);
  const lexical = (list, s) => list.forEach((x) => { if (x.type === 'VariableDeclaration' && x.kind !== 'var') x.declarations.forEach((d) => add(s, names(d.id))); if (x.type === 'FunctionDeclaration') { add(s, [x.id.name]); s.fnNames.push(x); } });
  const top = scope('global', 'global', 0, null, null, 1);
  function fn(n, s, name, how) {
    const wrapped = n.body.type === 'BlockStatement' ? tracedBlock(n.body) : inner(n.body), me = scope('call', name, wrapped ? wrapped.start + 1 : 0, s, n, n.loc.start.line);
    fns.push({ n, s, name, how }); n.params.forEach((p) => add(me, names(p)));
    if (!wrapped) return; varsOf(wrapped, me); lexical(wrapped.body, me); wrapped.body.forEach((x) => walk(x, me));
  }
  function block(b, s, kind, head = []) { const me = scope(kind, kind, b.start + 1, s, s.fn, b.loc.start.line); me.end = b.end - 1; add(me, head); lexical(b.body, me); b.body.forEach((x) => walk(x, me)); }
  function walk(n, s, hint) {
    if (!n || isTrace(n)) return; const t = n.type;
    if (isFn(n)) return fn(n, s, n.id?.name ?? hint ?? '(anonymous)', t === 'FunctionDeclaration' ? 'decl' : 'expr');
    if (t === 'BlockStatement') return block(n, s, 'block');
    if (t === 'ForStatement' || t === 'ForOfStatement' || t === 'ForInStatement') {
      const d = t === 'ForStatement' ? n.init : n.left, let_ = d?.type === 'VariableDeclaration' && d.kind !== 'var', head = let_ ? d.declarations.flatMap((x) => names(x.id)) : [], tmp = scope('head', '', 0, s, s.fn, 0); add(tmp, head);
      if (d?.type === 'VariableDeclaration') d.declarations.forEach((x) => walk(x.init, s)); else walk(d, s);
      walk(n.right, s); walk(n.test, tmp); walk(n.update, tmp); return block(n.body, s, 'loop turn', head);
    }
    if (t === 'VariableDeclarator') return walk(n.init, s, n.id.name);
    if (t === 'MemberExpression') { walk(n.object, s); if (n.computed) walk(n.property, s); return; }
    if (t === 'Property') { if (n.computed) walk(n.key, s); if (isFn(n.value) && (n.method || n.kind !== 'init')) return fn(n.value, s, n.key.name ?? String(n.key.value), n.kind === 'init' ? 'method' : n.kind); return walk(n.value, s, n.key.name); }
    if (t === 'Identifier') { uses.push({ name: n.name, s }); return; }
    if (t === 'ObjectExpression') { const m = n.properties.filter((p) => p.value && isFn(p.value) && (p.method || p.kind !== 'init')); if (m.length) n.special = m; s.objs ??= []; s.objs.push(n); }
    kids(n).forEach((k) => walk(k, s));
  }
  varsOf(ast, top); lexical(ast.body, top); ast.body.forEach((x) => walk(x, top));
  for (const u of uses) { let s = u.s; while (s && !s.vars.has(u.name)) s = s.up; if (s && s !== top && s.fn !== u.s.fn) { s.captured.add(u.name); for (let f = u.s.fn; f && f !== s.fn; ) { (s.captors ??= new Set()).add(f); f = fns.find((x) => x.n === f).s.fn; } } }
  const all = new Set(); (function up(l) { for (const s of l) for (let x = s; x; x = x.up) all.add(x); })([...fns.map((f) => f.s), ...uses.map((u) => u.s)]);
  const owners = [...all].filter((s) => s.captured.size).sort((a, b) => a.at - b.at); owners.forEach((s, i) => { s.id = i + 1; });
  const held = (s) => { const o = []; for (let x = s; x; x = x.up) if (x.id) o.push('__e' + x.id); return `[${o}]`; }, q = JSON.stringify;
  for (const s of owners) {
    const get = [...s.vars.keys()].map((v) => `${q(v)}:()=>${v}`).join(',');
    ins.push({ at: s.at, p: 0, s: gc ? `const __e${s.id}=__cl.token(${s.id});` : `const __e${s.id}=__cl.env(${s.id},${q(s.kind)},${q(s.name)},{${get}},${q([...s.captured])});` });
    if (s.end) ins.push({ at: s.end, p: 9, s: `;__cl.leave(__e${s.id});` });
    if (gc) for (const f of s.captors) { const b = f.body.type === 'BlockStatement' ? tracedBlock(f.body) : inner(f.body); ins.push({ at: b.start + 1, p: 1, s: `void __e${s.id};` }); }
  }
  if (!gc) for (const { n, s, name, how } of fns) {
    if (how === 'expr') ins.push({ at: n.start, p: 3, s: `__cl.fn(` }, { at: n.end, p: -1, s: `,${held(s)},${q(name === '(anonymous)' ? '' : name)})` });
    if (how === 'decl') ins.push({ at: s.at, p: 1, s: `__cl.fn(${n.id.name},${held(s)});` });
  }
  if (!gc) for (const s of all) for (const o of s.objs ?? []) if (o.special) ins.push({ at: o.start, p: 2, s: '__cl.obj(' }, { at: o.end, p: -2, s: `,${held(s)})` });
  ins.sort((a, b) => a.at - b.at || a.p - b.p); let out = '', p = 0; for (const i of ins) { out += src.slice(p, i.at) + i.s; p = i.at; }
  return { code: out + src.slice(p), globals: [...top.vars.keys()] };
}

// Runs inside the sandbox. It is turned into text, so it can only use its own names and __sb.
function runtime(MARK) {
  const envs = [], frames = [{ get: {} }], of = new WeakMap(), turns = {}, show = (v) => __sb.inspect(v, { depth: 1 }), log = console.log;
  const read = (f) => { try { return [f()]; } catch { return null; } };
  const snap = (line) => {
    const holders = new Map(), seen = new Set(), todo = frames.flatMap((f) => Object.entries(f.get).map(([k, f2]) => [k, read(f2)]).filter((x) => x[1]).map(([k, v]) => [k, v[0]])), kept = new Set();
    while (todo.length) {
      const [path, v] = todo.shift(); if (v === null || (typeof v !== 'object' && typeof v !== 'function') || seen.has(v)) continue; seen.add(v);
      for (const e of of.get(v) ?? []) { if (!holders.has(e)) holders.set(e, []); holders.get(e).push(path); if (!kept.has(e)) { kept.add(e); for (const k of e.captured) { const x = read(e.get[k]); if (x) todo.push([k + ' in ' + e.label, x[0]]); } } }
      if (v instanceof Map) for (const [k, x] of v) todo.push([`${path}.get(${show(k)})`, x]);
      for (const k of Object.keys(v)) { const d = Object.getOwnPropertyDescriptor(v, k); for (const x of [d.value, d.get, d.set]) if (x) todo.push([Array.isArray(v) ? `${path}[${k}]` : `${path}.${k}`, x]); }
    }
    log(MARK + JSON.stringify({ line, envs: envs.map((e) => ({ n: e.n, label: e.label, state: e.on ? 'running' : kept.has(e) ? 'kept' : 'released', held: holders.get(e) ?? [], vars: Object.keys(e.get).map((k) => { const v = read(e.get[k]); return [k, v ? show(v[0]) : 'not ready yet', e.captured.includes(k)]; }) })) }));
  };
  __sb.trace.in = () => { frames.push({ get: {} }); };
  __sb.trace.out = () => { const f = frames.pop(); envs.forEach((e) => { if (e.frame === f) e.on = false; }); };
  __sb.trace.L = (line, get) => { frames.at(-1).get = get; snap(line); };
  return {
    env(id, kind, name, get, captured) { turns[id] = (turns[id] ?? 0) + 1; const e = { n: envs.length + 1, id, get, captured, on: true, frame: frames.at(-1), label: kind === 'call' ? `${name}() call ${turns[id]}` : `${kind} ${turns[id]}` }; envs.push(e); return e; },
    leave(e) { e.on = false; },
    fn(f, held, name) { of.set(f, held); if (name) Object.defineProperty(f, 'name', { value: name, configurable: true }); return f; },
    obj(o, held) { for (const k of Object.keys(o)) { const d = Object.getOwnPropertyDescriptor(o, k); for (const f of [d.value, d.get, d.set]) if (typeof f === 'function' && !of.has(f)) of.set(f, held); } return o; },
    end(get) { frames[0].get = get; snap(null); },
  };
}
/** Code that prints one marked line for each step. The line numbers stay the same. */
export function instrument(code) {
  const a = analyse(code, false);
  return `const __cl=(${runtime})(${JSON.stringify(MARK)});${a.code}\n;__cl.end({${a.globals.map((v) => `${JSON.stringify(v)}:()=>${v}`).join(',')}});`;
}
/** The same program for a garbage collector test in Node: one token object for each scope, and nothing else that holds it. */
export const tokens = (code) => analyse(code, true).code + '\n;__sb.trace.L(null);';
/** Printed lines to steps: what the program itself printed stays in `out`. */
export function toSteps(printed) {
  const out = [], steps = []; for (const s of printed) if (s.startsWith(MARK)) steps.push({ ...JSON.parse(s.slice(MARK.length)), out: [...out] }); else out.push(s);
  return { steps, out };
}
