// Parses code with Acorn: syntax-error lines, loop guards, and line tracing for the stepper.
import * as acorn from '../vendor/acorn/acorn-8.19.2.mjs';

const parse = (code, mode) => acorn.parse(code, { ecmaVersion: 'latest', sourceType: mode === 'module' ? 'module' : 'script', locations: true, allowHashBang: true });

export function syntaxCheck(code, mode = 'script') {
  try { parse(code, mode); return null; } catch (e) { return { line: e.loc?.line ?? null, message: e.message }; }
}
const kids = (n) => Object.values(n).flatMap((v) => (Array.isArray(v) ? v : [v])).filter((v) => v && typeof v.type === 'string');
const apply = (code, ins) => {
  ins.sort((a, b) => a.at - b.at || (a.from !== undefined && b.from !== undefined ? b.from - a.from : 0) || a.pri - b.pri); // from: where the closed part starts. Inner parts close first, as in (a) => (b) => a + b
  let out = '', p = 0;
  for (const i of ins) { out += code.slice(p, i.at) + i.s; p = i.at; } return out + code.slice(p);
};
const LOOPS = new Set(['ForStatement', 'WhileStatement', 'DoWhileStatement', 'ForInStatement', 'ForOfStatement']);

/** Add a time check to every loop. Never changes line numbers. Unparseable code is returned unchanged. */
export function guardLoops(code) {
  let ast; try { ast = parse(code, 'script'); } catch { try { ast = parse(code, 'module'); } catch { return code; } }
  const ins = [];
  (function walk(n) {
    if (LOOPS.has(n.type)) {
      const b = n.body;
      if (b.type === 'BlockStatement') ins.push({ at: b.start + 1, s: '__sb.guard();', pri: 0 });
      else { ins.push({ at: b.start, s: '{__sb.guard();', pri: 0 }, { at: b.end, s: '}', pri: 1 }); }
    }
    kids(n).forEach(walk);
  })(ast);
  return apply(code, ins);
}

const names = (p, out = []) => {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach((q) => names(q.value ?? q.argument, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach((q) => names(q, out));
  else if (p.type === 'AssignmentPattern') names(p.left, out);
  else if (p.type === 'RestElement') names(p.argument, out);
  return out;
};
const isFn = (n) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);

/** Insert __sb.trace calls so a real run reports each line, the call stack and local variables. */
export function traceLines(code) {
  const ast = parse(code, 'script'), ins = [];
  const varsIn = (body) => { const out = []; (function w(n, top) { if (!top && isFn(n)) return; if (n.type === 'VariableDeclaration' && n.kind === 'var') n.declarations.forEach((d) => names(d.id, out)); kids(n).forEach((k) => w(k)); })(body, true); return out; };
  const lexical = (stmts) => stmts.flatMap((s) => (s.type === 'VariableDeclaration' && s.kind !== 'var' ? s.declarations.flatMap((d) => names(d.id)) : s.type === 'ClassDeclaration' ? [s.id.name] : []));
  const call = (line, vars) => `__sb.trace.L(${line},{${[...new Set(vars)].map((v) => `${JSON.stringify(v)}:()=>${v}`).join(',')}})`;
  const stmts = (list, vars) => {
    const v = [...vars, ...lexical(list)];
    for (const s of list) {
      if (s.type !== 'FunctionDeclaration' && s.type !== 'EmptyStatement' && !(s.directive)) ins.push({ at: s.start, s: call(s.loc.start.line, v) + ';', pri: 2 });
      walk(s, v);
    }
  };
  const single = (s, vars) => { // body without braces
    if (s.type === 'BlockStatement') return stmts(s.body, vars);
    ins.push({ at: s.start, s: '{' + call(s.loc.start.line, vars) + ';', pri: 2 }); walk(s, vars); ins.push({ at: s.end, s: '}', pri: -1, from: s.start });
  };
  const expr = (e, vars) => { ins.push({ at: e.start, s: `(${call(e.loc.start.line, vars)},(`, pri: 2 }, { at: e.end, s: '))', pri: -1, from: e.start }); walk(e, vars); };
  function fn(n, nameHint) {
    const params = n.params.flatMap((p) => names(p)), nm = JSON.stringify(n.id?.name ?? nameHint ?? '(anonymous)');
    n.params.forEach((p) => walk(p, []));
    if (n.body.type === 'BlockStatement') {
      const v = [...params, ...varsIn(n.body)], first = n.body.body.find((s) => !s.directive);
      if (!n.async && !n.generator && first) { ins.push({ at: first.start, s: `__sb.trace.in(${nm});try{`, pri: 1 }, { at: n.body.end - 1, s: '}finally{__sb.trace.out()}', pri: 3 }); }
      stmts(n.body.body, v);
    } else if (!n.async) {
      ins.push({ at: n.body.start, s: `(()=>{__sb.trace.in(${nm});try{return `, pri: 1 }, { at: n.body.end, s: '}finally{__sb.trace.out()}})()', pri: 0, from: n.body.start }); expr(n.body, params);
    } else expr(n.body, params);
  }
  function walk(n, vars) {
    if (!n) return;
    if (isFn(n)) return fn(n);
    switch (n.type) {
      case 'BlockStatement': return stmts(n.body, vars);
      case 'IfStatement': walk(n.test, vars); single(n.consequent, vars); if (n.alternate) single(n.alternate, vars); return;
      case 'ForStatement': { const v = n.init?.type === 'VariableDeclaration' ? [...vars, ...n.init.declarations.flatMap((d) => names(d.id))] : vars;
        walk(n.init, vars); if (n.test) expr(n.test, v); walk(n.update, v); return single(n.body, v); }
      case 'ForOfStatement': case 'ForInStatement': { const v = n.left.type === 'VariableDeclaration' ? [...vars, ...names(n.left.declarations[0].id)] : vars; walk(n.right, vars); return single(n.body, v); }
      case 'WhileStatement': expr(n.test, vars); return single(n.body, vars);
      case 'DoWhileStatement': single(n.body, vars); return expr(n.test, vars);
      case 'SwitchStatement': walk(n.discriminant, vars); n.cases.forEach((c) => stmts(c.consequent, vars)); return;
      case 'LabeledStatement': return walk(n.body, vars);
      case 'CatchClause': return stmts(n.body.body, [...vars, ...names(n.param)]);
      case 'VariableDeclarator': if (n.init && isFn(n.init) && n.id.type === 'Identifier') return fn(n.init, n.id.name); return walk(n.init, vars);
      case 'Property': case 'MethodDefinition': case 'PropertyDefinition': if (n.value && isFn(n.value)) return fn(n.value, n.key.name ?? String(n.key.value)); break;
    }
    kids(n).forEach((k) => walk(k, vars));
  }
  stmts(ast.body, varsIn(ast));
  return apply(code, ins);
}
