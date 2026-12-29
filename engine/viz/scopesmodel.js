/* The model behind the `scopes` visualiser. Pure logic: the site and the check script both import it.

   DEFINITION (in content/NN.viz.js)
     name: {
       type: 'scopes', title: '...', note: '...',
       code: `...`,                  // a small program
       look: ['x', 'y@7'],           // optional: show the search for these names, one hop per step. 'y@7' = only on line 7
       mode: 'module',               // optional: run as a module (default: a classic script)
       steps: [                      // optional: one entry per step. Without it, every sentence is generated
         ['create', 'sentence'],     //   an environment was created (global, function, block, loop, catch)
         [4, 'sentence'],            //   line 4 is about to run
         ['look x', 'sentence'],     //   one hop of the search for x
         ['wait', 'sentence'],       //   the stack is empty, a timer callback comes next
         [null, 'sentence'],         //   the end
       ],                            //   leave a sentence out ([4]) to use the generated one
     }
   Write the code first, then print the real tags and generated sentences with
     node -e "import('./engine/viz/scopesmodel.js').then(async m=>m.run((await import('./content/22.viz.js')).default.NAME).steps.forEach(s=>console.log(JSON.stringify([s.tag,s.auto]))))"

   HOW IT WORKS: a small interpreter runs the code and keeps the environments of the specification as real objects.
   tools/viz-checks/scopes.mjs runs the same code in the browser, asks for every name before every line, and compares.

   SUPPORTED: var, let, const, functions, arrows, simple classes (constructor and methods), blocks, if, for, for...of,
   while, switch, try, throw, return, break, continue, destructuring, defaults, rest, spread, templates, setTimeout,
   closures, sloppy and strict mode. Bodies of if and loops need braces. Anything else throws "not supported".

   SIMPLIFIED: empty block environments are left out; parameters and body share one card; `this` and `arguments`
   are shown only when the function uses them; an environment disappears when nothing on screen can reach it. */
import * as acorn from '../../vendor/acorn/acorn-8.19.2.mjs';

/** Short text for a value. Self-contained, because the check also runs it inside the sandbox. */
export function fmt(v, isClass) {
  const f = (x, d) => {
    if (typeof x === 'string') return "'" + x + "'";
    if (typeof x === 'function') return (isClass(x) ? 'class ' : 'ƒ ') + (x.name || '(anonymous)');
    if (x === null || typeof x !== 'object') return typeof x === 'bigint' ? x + 'n' : Object.is(x, -0) ? '-0' : String(x);
    if (x === globalThis) return 'globalThis';
    if (x instanceof Error) return x.name + ': ' + x.message;
    if (d > 1) return Array.isArray(x) ? '[…]' : '{…}';
    if (Array.isArray(x)) return x.length ? '[ ' + x.map((y) => f(y, d + 1)).join(', ') + ' ]' : '[]';
    const k = Object.keys(x), c = x.constructor && x.constructor.name; return (c && c !== 'Object' ? c + ' ' : '') + (k.length ? '{ ' + k.map((n) => n + ': ' + f(x[n], d + 1)).join(', ') + ' }' : '{}');
  };
  return f(v, 0);
}
const logText = (v) => (typeof v === 'string' ? v : fmt(v, () => false).replace(/ƒ (\(anonymous\)|[\w$]+)/g, (m, n) => (n[0] === '(' ? '[Function (anonymous)]' : `[Function: ${n}]`)));
const kids = (n) => Object.values(n).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v) => v && typeof v.type === 'string');
const isFn = (n) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
export const names = (p) => (!p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap((q) => names(q.value ?? q.argument)) : p.type === 'ArrayPattern' ? p.elements.flatMap(names) : names(p.left ?? p.argument));
const uses = (body, name) => { let hit = false; (function w(n) { if (hit || (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression') && name !== null && /^(this|arguments)$/.test(name)) return; if (n.type === 'ThisExpression' ? name === 'this' : n.type === 'Identifier' && n.name === name) hit = true; else kids(n).forEach(w); })(body); return hit; };
const lexical = (list) => list.flatMap((s) => (s.type === 'VariableDeclaration' && s.kind !== 'var' ? s.declarations.flatMap((d) => names(d.id).map((n) => [n, s.kind])) : s.type === 'ClassDeclaration' ? [[s.id.name, 'class']] : []));
const varNames = (body) => { const out = []; (function w(n, top) { if (!top && (isFn(n) || n.type === 'ClassDeclaration')) return; if (n.type === 'VariableDeclaration' && n.kind === 'var') n.declarations.forEach((d) => out.push(...names(d.id))); kids(n).forEach((k) => w(k)); })(body, true); return [...new Set(out)]; };
const bodyOf = (n) => (n.type === 'SwitchStatement' ? n.cases.flatMap((c) => c.consequent) : n.body);
/** Functions declared inside blocks that also get a var binding in sloppy mode (Annex B of the specification). */
const blockFns = (list, blocked) => {
  const out = [], walk = (n, no) => {
    if (isFn(n) || n.type === 'ClassDeclaration') return;
    if (n.type === 'BlockStatement' || n.type === 'SwitchStatement') { const b = bodyOf(n), mine = new Set([...no, ...lexical(b).map((x) => x[0])]); for (const s of b) if (s.type === 'FunctionDeclaration') { if (!mine.has(s.id.name)) out.push(s); } else walk(s, mine); return; }
    let no2 = no; if (/^For/.test(n.type)) { const d = n.init ?? n.left; if (d?.type === 'VariableDeclaration' && d.kind !== 'var') no2 = new Set([...no, ...d.declarations.flatMap((x) => names(x.id))]); }
    kids(n).forEach((k) => walk(k, no2));
  };
  list.forEach((s) => walk(s, blocked)); return out;
};
const strictIn = (list) => list.some((s) => s.directive === 'use strict');
const BUILTIN = { setTimeout: 1, console: 1, undefined, NaN, Infinity, Math, JSON, String, Number, Boolean, Array, Object, Map, Set, Error, TypeError, RangeError, ReferenceError, Symbol };
class Jump { constructor(kind, value) { this.kind = kind; this.value = value; } }

export function parseProgram(def) { return acorn.parse(def.code, { ecmaVersion: 'latest', sourceType: def.mode === 'module' ? 'module' : 'script', locations: true }); }
/** Every name that the program declares, in order. */
export function declared(ast) { const out = new Set(); (function w(n) { if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => names(d.id).forEach((x) => out.add(x))); if (isFn(n) || n.type === 'ClassDeclaration') n.id && out.add(n.id.name); if (isFn(n)) n.params.forEach((p) => names(p).forEach((x) => out.add(x))); if (n.type === 'CatchClause') names(n.param).forEach((x) => out.add(x)); kids(n).forEach(w); })(ast); return [...out]; }

export function run(def) {
  const ast = parseProgram(def), src = def.code, all = declared(ast), steps = [], out = [], stack = [], meta = new WeakMap(), timers = [], look = def.look ?? [];
  let nextId = 1, crash = null, clock = 0, seq = 0; const isClass = (f) => !!meta.get(f)?.cls, show = (v) => fmt(v, isClass), top = () => stack[stack.length - 1];
  const no = (n) => { throw new SyntaxError(`${n.type} on line ${n.loc.start.line} is not supported by this view`); };
  const env = (kind, label, outer) => ({ id: nextId++, kind, label, outer, vars: new Map() });
  const put = (e, name, kind, init, val) => e.vars.set(name, { kind, init, val });
  const G = env('object', 'Global object', null);

  /* ---------- pictures ---------- */
  function snap(tag, phase, line, auto, more = {}) {
    if (steps.length > 400) throw new Error('too many steps for this view');
    const seen = new Set(), objs = new Set(), chain = [], visit = (e) => { for (; e && !seen.has(e); e = e.outer) { seen.add(e); for (const b of e.vars.values()) if (b.init) val(b.val); if (e.thisV !== undefined) val(e.thisV); } };
    const val = (v) => { if (v === null || (typeof v !== 'object' && typeof v !== 'function') || v === globalThis || objs.has(v)) return; objs.add(v); if (meta.has(v)) visit(meta.get(v).env); else if (typeof v === 'function') return; for (const k of Object.keys(v)) val(v[k]); };
    stack.forEach((c) => { visit(c.env); visit(c.varEnv); }); timers.forEach((t) => val(t.fn)); visit(S);
    for (let e = top()?.env; e; e = e.outer) chain.push(e.id);
    const target = (v) => (typeof v === 'function' && meta.has(v) ? meta.get(v).env.id : null);
    const before = steps.at(-1), changed = () => steps.at(-1).envs.flatMap((e) => e.rows.filter((r) => { const o = before?.envs.find((x) => x.id === e.id)?.rows.find((x) => x.k === r.k); return o && (o.v !== r.v || o.state !== r.state); }).map((r) => `${r.k} is now ${r.v}.`));
    steps.push({ tag, phase, line, auto, chain, out: [...out], look: more.look ?? null, fresh: more.fresh ?? null, end: !!more.end,
      stack: stack.map((c) => ({ name: c.name, env: c.env.id })), probes: tag === line && line !== null ? Object.fromEntries(all.map((n) => [n, probe(n)])) : null,
      envs: [...seen].sort((a, b) => a.id - b.id).map((e) => ({ id: e.id, kind: e.kind, label: e.label, outer: e.outer?.id ?? null, rows: [...(e.showThis ? [{ k: 'this', kind: 'this', state: 'set', v: show(e.thisV), to: null }] : []), ...[...e.vars].map(([k, b]) => ({ k, kind: b.kind, state: !b.init ? 'tdz' : b.val === undefined ? 'undefined' : 'set', v: b.init ? show(b.val) : 'not initialised', to: b.init ? target(b.val) : null }))] })) });
    if (phase === 'run') steps.at(-1).auto = [...changed(), auto].join(' ');
  }
  const probe = (name) => { for (let e = top().env; e; e = e.outer) { const b = e.vars.get(name); if (b) return b.init ? show(b.val) : 'TDZ'; } return Object.hasOwn(BUILTIN, name) ? 'built-in' : 'missing'; };
  const listOf = (e) => { const g = { a: [], u: [], t: [] }; for (const [k, b] of e.vars) (b.init ? (b.val === undefined ? g.u : g.a) : g.t).push(b.init && b.val !== undefined ? `${k} is ${meta.has(b.val) ? 'ready to use' : show(b.val)}` : k); const and = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1)), p = []; if (g.a.length) p.push(`${and(g.a)}.`); if (g.u.length) p.push(`${and(g.u)} ${g.u.length > 1 ? 'are' : 'is'} undefined.`); if (g.t.length) p.push(`${and(g.t)} ${g.t.length > 1 ? 'exist, but are' : 'exists, but is'} not initialised.`); return p.join(' '); };

  /* ---------- names ---------- */
  function find(name, node) {
    const line = node?.loc.start.line, shown = look.some((l) => l === name || l === `${name}@${line}`);
    for (let e = top().env; e; e = e.outer) {
      const b = e.vars.get(name), last = !e.outer, built = last && !b && Object.hasOwn(BUILTIN, name);
      if (shown) {
        const where = e.kind === 'object' ? 'the global object' : `#${e.id} ${e.label}`, hit = b ? (b.init ? 'found' : 'tdz') : built ? 'found' : last ? 'none' : 'next';
        snap(`look ${name}`, 'look', line, hit === 'found' ? `Looking for ${name}: found in ${where}${built ? ', as a built-in' : `. Its value is ${show(b.val)}`}. The search stops.` : hit === 'tdz' ? `Looking for ${name}: found in ${where}, but it is not initialised. The search stops here with an error.` : hit === 'none' ? `Looking for ${name}: it is not in ${where} either, and there is no outer link. The name does not exist.` : `Looking for ${name}: it is not in ${where}. Follow the outer link.`, { look: { name, id: e.id, hit } });
      }
      if (b) return { e, b }; if (built) return { e, b: { init: true, val: BUILTIN[name], kind: 'built-in' } };
    }
    return null;
  }
  const need = (r, name) => { if (!r) throw new ReferenceError(`${name} is not defined`); if (!r.b.init) throw new ReferenceError(`Cannot access '${name}' before initialization`); return r.b; };
  function assign(name, v, node) {
    const r = find(name, node); if (!r) { if (top().strict) throw new ReferenceError(`${name} is not defined`); return void put(G, name, 'implicit', true, v); }
    const b = need(r, name); if (b.kind === 'const') throw new TypeError('Assignment to constant variable.'); if (b.kind === 'own name') { if (top().strict) throw new TypeError('Assignment to constant variable.'); return; } b.val = v;
  }
  function bind(p, v, how) { // how: 'var' | 'init' | 'set'
    if (p.type === 'Identifier') { if (how === 'init') { const b = find1(p.name); b.val = v; b.init = true; } else if (how === 'var') find1(p.name).val = v; else assign(p.name, v, p); }
    else if (p.type === 'AssignmentPattern') bind(p.left, v === undefined ? value(p.right, p.left.name) : v, how);
    else if (p.type === 'ArrayPattern') { const it = [...v]; p.elements.forEach((q, i) => q && (q.type === 'RestElement' ? bind(q.argument, it.slice(i), how) : bind(q, it[i], how))); }
    else if (p.type === 'ObjectPattern') { const used = []; for (const q of p.properties) { if (q.type === 'RestElement') bind(q.argument, Object.fromEntries(Object.entries(v).filter(([k]) => !used.includes(k))), how); else { const k = keyOf(q); used.push(k); bind(q.value, v[k], how); } } }
    else if (p.type === 'MemberExpression') value(p.object)[prop(p)] = v; else no(p);
  }
  const find1 = (name) => { for (let e = top().env; e; e = e.outer) if (e.vars.has(name)) return e.vars.get(name); };

  /* ---------- functions ---------- */
  function make(n, given) {
    const name = n.id?.name ?? given ?? '', arrow = n.type === 'ArrowFunctionExpression'; if (n.async || n.generator) no(n);
    let where = top().env; const strict = top().strict || (n.body.type === 'BlockStatement' && strictIn(n.body.body)), outerThis = arrow ? top().thisV : undefined;
    if (n.type === 'FunctionExpression' && n.id && uses(n.body, name)) { where = env('function', `name of ${name}`, where); put(where, name, 'own name', false); }
    const f = arrow ? (...a) => call(n, name, where, a, outerThis, strict) : function (...a) { return call(n, name, where, a, this === undefined && !strict ? globalThis : this, strict); };
    Object.defineProperty(f, 'name', { value: name, configurable: true }); Object.defineProperty(f, 'length', { value: n.params.findIndex((p) => p.type !== 'Identifier') < 0 ? n.params.length : n.params.findIndex((p) => p.type !== 'Identifier') });
    meta.set(f, { env: where }); if (where !== top().env) Object.assign(where.vars.get(name), { val: f, init: true }); return f;
  }
  function call(n, name, where, args, thisV, strict) {
    const arrow = n.type === 'ArrowFunctionExpression', e = env('function', `${name || '(anonymous)'}()`, where), block = n.body.type === 'BlockStatement', list = block ? n.body.body : [], simple = n.params.every((p) => p.type === 'Identifier');
    e.thisV = thisV; e.showThis = !arrow && uses(n.body, 'this'); if (stack.length > 60) throw new RangeError('Maximum call stack size exceeded');
    stack.push({ name: (name || '(anonymous)') + '()', env: e, varEnv: e, thisV, strict });
    try {
      const ps = n.params.flatMap(names); ps.forEach((p) => put(e, p, 'parameter', simple, undefined));
      if (!arrow && !ps.includes('arguments') && uses(n.body, 'arguments')) put(e, 'arguments', 'arguments', true, args);
      if (!simple) n.params.forEach((p, i) => bind(p.type === 'RestElement' ? p.argument : p, p.type === 'RestElement' ? args.slice(i) : args[i], 'init')); else n.params.forEach((p, i) => { e.vars.get(p.name).val = args[i]; });
      hoist(e, list, ps); snap('create', 'create', n.loc.start.line, `${name || 'The function'}${name ? '()' : ''} was called: a new context is on the stack. Creation phase. ${listOf(e) || 'It has no names of its own.'} The outer link goes to #${where.id}, where the function was created.`, { fresh: e.id });
      if (!block) { line(n.body, n.body.loc.start.line); return value(n.body); }
      try { exec(list); } catch (j) { if (j instanceof Jump && j.kind === 'return') return j.value; throw j; }
    } finally { stack.pop(); }
  }
  /** Everything that happens before the first line: vars, functions, lexical names. */
  function hoist(e, list, params = [], varE = e) {
    const lex = lexical(list), ann = top().strict ? [] : blockFns(list, new Set([...params, ...lex.map((x) => x[0])]));
    for (const n of varNames({ type: 'Program', body: list })) if (!varE.vars.has(n)) put(varE, n, 'var', true, undefined);
    for (const f of ann) { f.annexB = true; if (!varE.vars.has(f.id.name)) put(varE, f.id.name, 'var', true, undefined); }
    lex.forEach(([n, k]) => put(e, n, k, false));
    for (const s of list) if (s.type === 'FunctionDeclaration') put(varE, s.id.name, 'function', true, make(s));
  }
  function makeClass(n) {
    const where = env('block', `class ${n.id.name}`, top().env); if (n.superClass || n.body.body.some((m) => m.type !== 'MethodDefinition' || m.kind === 'get' || m.kind === 'set' || m.static)) no(n);
    put(where, n.id.name, 'const', false); const was = top().env, strict = top().strict; top().env = uses(n.body, n.id.name) ? where : was; top().strict = true;
    const ctor = n.body.body.find((m) => m.kind === 'constructor'), init = ctor && make(ctor.value, n.id.name), C = function (...a) { if (!new.target) throw new TypeError(`Class constructor ${n.id.name} cannot be invoked without 'new'`); init?.apply(this, a); };
    Object.defineProperty(C, 'name', { value: n.id.name }); for (const m of n.body.body) if (m !== ctor) Object.defineProperty(C.prototype, m.key.name, { value: make(m.value, m.key.name), enumerable: false });
    meta.set(C, { env: top().env, cls: true }); Object.assign(where.vars.get(n.id.name), { val: C, init: true }); top().env = was; top().strict = strict; return C;
  }

  /* ---------- statements ---------- */
  const line = (n, at = n.loc.start.line) => snap(at, 'run', at, `Line ${at} is about to run.`);
  const inside = (e, f) => { const c = top(), was = c.env; c.env = e; try { return f(); } finally { c.env = was; } };
  function block(list, label, f, kind = 'block') {
    const lex = lexical(list), fns = list.filter((s) => s.type === 'FunctionDeclaration'); if (!lex.length && !fns.length) return f();
    const e = env(kind, label, top().env); lex.forEach(([n, k]) => put(e, n, k, false));
    return inside(e, () => { fns.forEach((s) => put(e, s.id.name, 'function', true, make(s))); snap('create', 'create', list[0].loc.start.line, `The block starts, so it gets its own environment. ${listOf(e)} No new context is created.`, { fresh: e.id }); return f(); });
  }
  function exec(list) { for (const s of list) stmt(s); }
  const body = (n) => { if (n.type !== 'BlockStatement') no(n); block(n.body, `block, line ${n.loc.start.line}`, () => exec(n.body)); };
  const loop = (f) => { try { f(); } catch (j) { if (j instanceof Jump && j.kind === 'break') return true; if (!(j instanceof Jump && j.kind === 'continue')) throw j; } };
  function stmt(s) {
    if (s.type === 'FunctionDeclaration') { if (s.annexB) { line(s); top().varEnv.vars.get(s.id.name).val = find1(s.id.name).val; } return; }
    if (s.type === 'EmptyStatement' || s.directive) return; line(s);
    switch (s.type) {
      case 'ExpressionStatement': value(s.expression); return;
      case 'VariableDeclaration': return decl(s);
      case 'ClassDeclaration': { const C = makeClass(s), b = find1(s.id.name); b.val = C; b.init = true; return; }
      case 'BlockStatement': return body(s);
      case 'IfStatement': if (value(s.test)) body(s.consequent); else if (s.alternate) s.alternate.type === 'IfStatement' ? stmt(s.alternate) : body(s.alternate); return;
      case 'ReturnStatement': throw new Jump('return', s.argument ? value(s.argument) : undefined);
      case 'BreakStatement': case 'ContinueStatement': if (s.label) no(s); throw new Jump(s.type === 'BreakStatement' ? 'break' : 'continue');
      case 'ThrowStatement': throw value(s.argument);
      case 'WhileStatement': for (;;) { line(s.test); if (!value(s.test)) return; if (loop(() => body(s.body))) return; }
      case 'ForStatement': return forLoop(s);
      case 'ForOfStatement': { const d = s.left; if (d.type !== 'VariableDeclaration') no(d); const vs = [...value(s.right)]; let i = 0;
        for (const v of vs) { i++; const turn = () => { bind(d.declarations[0].id, v, d.kind === 'var' ? 'var' : 'init'); body(s.body); }, e = d.kind === 'var' ? null : env('block', `loop, turn ${i}`, top().env); e && names(d.declarations[0].id).forEach((n) => put(e, n, d.kind, false)); if (loop(() => (e ? inside(e, turn) : turn()))) return; } return; }
      case 'SwitchStatement': { const v = value(s.discriminant), l = bodyOf(s); block(l, `switch, line ${s.loc.start.line}`, () => { let k = s.cases.findIndex((c) => c.test && value(c.test) === v); if (k < 0) k = s.cases.findIndex((c) => !c.test); if (k >= 0) loop(() => s.cases.slice(k).forEach((c) => exec(c.consequent))); }); return; }
      case 'TryStatement': try { body(s.block); } catch (x) { if (x instanceof Jump || !s.handler) throw x; const h = s.handler; if (!h.param) body(h.body); else { const e = env('block', `catch, line ${h.loc.start.line}`, top().env); names(h.param).forEach((n) => put(e, n, 'catch', false)); inside(e, () => { bind(h.param, x, 'init'); body(h.body); }); } } finally { if (s.finalizer) body(s.finalizer); } return;
      default: no(s);
    }
  }
  function decl(s) { for (const d of s.declarations) if (d.init) bind(d.id, value(d.init, d.id.name), s.kind === 'var' ? 'var' : 'init'); else if (s.kind !== 'var') bind(d.id, undefined, 'init'); }
  function forLoop(s) {
    const lex = s.init?.type === 'VariableDeclaration' && s.init.kind !== 'var', at = s.loc.start.line; let turn = 1, e = null;
    const go = () => { for (;;) {
      if (s.test) { line(s.test); if (!value(s.test)) return; } if (loop(() => body(s.body))) return;
      if (e) { const next = env('block', `loop, turn ${++turn}`, e.outer); for (const [k, b] of e.vars) next.vars.set(k, { ...b }); e = next; top().env = e; } if (s.update) value(s.update);
    } };
    if (!lex) { if (s.init) s.init.type === 'VariableDeclaration' ? decl(s.init) : value(s.init); return go(); }
    e = env('block', 'loop, turn 1', top().env); lexical([s.init]).forEach(([n, k]) => put(e, n, k, false)); inside(e, () => { snap('create', 'create', at, `The loop starts, so it gets its own environment. ${listOf(e)} Every turn will get a fresh copy.`, { fresh: e.id }); decl(s.init); go(); });
  }

  /* ---------- expressions ---------- */
  const SAFE = (k) => { if (/^(constructor|__proto__)$/.test(k)) throw new SyntaxError(`${k} is not supported by this view`); return k; };
  const prop = (n) => SAFE(n.computed ? value(n.property) : n.property.name), keyOf = (q) => SAFE(q.computed ? value(q.key) : q.key.name ?? String(q.key.value));
  const spread = (l) => l.flatMap((a) => (a.type === 'SpreadElement' ? [...value(a.argument)] : [value(a)]));
  const OPS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b, '**': (a, b) => a ** b, '===': (a, b) => a === b, '!==': (a, b) => a !== b, '==': (a, b) => a == b, '!=': (a, b) => a != b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, in: (a, b) => a in b, instanceof: (a, b) => a instanceof b };
  function value(n, given) {
    switch (n.type) {
      case 'Literal': return n.value;
      case 'Identifier': return n.name === 'undefined' ? undefined : n.name === 'setTimeout' ? timer : n.name === 'console' ? con : n.name === 'globalThis' ? globalThis : need(find(n.name, n), n.name).val;
      case 'ThisExpression': return top().thisV;
      case 'TemplateLiteral': return n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `${value(n.expressions[i])}` : '')).join('');
      case 'UnaryExpression': if (n.operator === 'typeof') { if (n.argument.type === 'Identifier' && !['undefined', 'console', 'setTimeout', 'globalThis'].includes(n.argument.name)) { const r = find(n.argument.name, n.argument); return r ? typeof need(r, n.argument.name).val : 'undefined'; } return typeof value(n.argument); } if (n.operator === 'delete') no(n); { const v = value(n.argument); return n.operator === '!' ? !v : n.operator === '-' ? -v : n.operator === '+' ? +v : n.operator === '~' ? ~v : undefined; }
      case 'BinaryExpression': return OPS[n.operator]?.(value(n.left), value(n.right)) ?? no(n);
      case 'LogicalExpression': { const l = value(n.left); return n.operator === '&&' ? l && value(n.right) : n.operator === '||' ? l || value(n.right) : l ?? value(n.right); }
      case 'ConditionalExpression': return value(n.test) ? value(n.consequent) : value(n.alternate);
      case 'SequenceExpression': return n.expressions.map((x) => value(x)).at(-1);
      case 'AssignmentExpression': { let v; if (n.operator === '=') v = value(n.right, n.left.name); else { if (!OPS[n.operator.slice(0, -1)]) no(n); v = OPS[n.operator.slice(0, -1)](value(n.left), value(n.right)); } bind(n.left, v, 'set'); return v; }
      case 'UpdateExpression': { const was = value(n.argument), v = n.operator === '++' ? was + 1 : was - 1; bind(n.argument, v, 'set'); return n.prefix ? v : was; }
      case 'ArrayExpression': return spread(n.elements);
      case 'ObjectExpression': { const o = {}; for (const p of n.properties) { if (p.type === 'SpreadElement') Object.assign(o, value(p.argument)); else { if (p.kind !== 'init') no(p); const k = keyOf(p); o[k] = value(p.value, k); } } return o; }
      case 'ArrowFunctionExpression': case 'FunctionExpression': return make(n, given);
      case 'MemberExpression': { const o = value(n.object); if (o === globalThis && !n.computed) return G.vars.get(n.property.name)?.val; return n.optional && o == null ? undefined : o[prop(n)]; }
      case 'ChainExpression': return value(n.expression);
      case 'CallExpression': {
        let self, f; if (n.callee.type === 'MemberExpression') { self = value(n.callee.object); f = self[prop(n.callee)]; } else f = value(n.callee);
        const a = spread(n.arguments); if (typeof f !== 'function') throw new TypeError(`${src.slice(n.callee.start, n.callee.end)} is not a function`); return f.apply(self, a);
      }
      case 'NewExpression': { const f = value(n.callee), a = spread(n.arguments); if (typeof f !== 'function') throw new TypeError(`${src.slice(n.callee.start, n.callee.end)} is not a constructor`); return new f(...a); }
      default: return no(n);
    }
  }
  const con = { log: (...a) => { out.push(a.map(logText).join(' ')); } };
  const timer = (fn, ms = 0, ...args) => { timers.push({ fn, args, at: clock + Math.max(ms, 0), n: ++seq }); return seq; };
  const guard = (f) => { try { f(); } catch (e) { if (e instanceof SyntaxError || /too many steps/.test(e?.message)) throw e; if (e instanceof RangeError && !/call stack/.test(e.message)) throw e; const t = e instanceof Error ? `${e.name}: ${e.message}` : logText(e); crash ??= t; out.push('Uncaught ' + t); } };

  /* ---------- the program ---------- */
  const mod = def.mode === 'module', S = env('declarative', mod ? 'Module scope' : 'Script scope', G);
  stack.push({ name: mod ? 'module' : 'global', env: S, varEnv: mod ? S : G, thisV: mod ? undefined : globalThis, strict: mod || strictIn(ast.body) });
  hoist(S, ast.body, [], mod ? S : G);
  snap('create', 'create', null, `Creation phase of the ${mod ? 'module' : 'global'} context. No line has run yet. ${[listOf(G), listOf(S)].filter(Boolean).join(' ')}`, { fresh: S.id });
  guard(() => exec(ast.body)); stack.pop();
  while (timers.length) { timers.sort((a, b) => a.at - b.at || a.n - b.n); const t = timers[0]; clock = t.at; snap('wait', 'wait', null, 'The call stack is empty. A timer is ready, so its callback can start on a new stack.'); timers.shift(); guard(() => t.fn(...t.args)); }
  snap(null, 'end', null, crash ? `The program stopped with an error: ${crash}` : 'The program has finished. The call stack is empty.', { end: true });
  return { steps, out, crash, ast, names: all };
}
/** The steps with the author's sentences. Throws if the definition does not match the program. */
export function picture(def) {
  const { steps } = run(def); if (def.steps && def.steps.length !== steps.length) throw new Error(`the definition has ${def.steps.length} steps, the program has ${steps.length}`);
  return steps.map((s, i) => { const d = def.steps?.[i]; if (d && d[0] !== s.tag) throw new Error(`step ${i + 1} is ${JSON.stringify(s.tag)}, not ${JSON.stringify(d[0])}`); return { ...s, say: d?.[1] ?? s.auto }; });
}
