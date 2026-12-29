// Works out an expression one operation at a time, in the order the spec requires.
// Pure module: the check script compares every preset with a real run.
import * as acorn from '../../vendor/acorn/acorn-8.19.2.mjs';
export const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : typeof v === 'bigint' ? v + 'n' : Object.is(v, -0) ? '-0' : Array.isArray(v) ? '[' + v.map(show).join(', ') + ']' : typeof v === 'function' ? 'function' : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, x]) => k + ': ' + show(x)).join(', ') + '}' : String(v));
const OPS = {
  '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b, '**': (a, b) => a ** b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b,
  '==': (a, b) => a == b, '!=': (a, b) => a != b, '===': (a, b) => a === b, '!==': (a, b) => a !== b, '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '<<': (a, b) => a << b, '>>': (a, b) => a >> b, '>>>': (a, b) => a >>> b, in: (a, b) => a in b,
};
const UN = { '!': (a) => !a, '-': (a) => -a, '+': (a) => +a, '~': (a) => ~a, typeof: (a) => typeof a, void: () => undefined };
const sp = (op) => (/[a-z]/.test(op) ? op + ' ' : op);
export function reduce(src, vars = {}) {
  let ast; try { ast = acorn.parseExpressionAt(src, 0, { ecmaVersion: 'latest', preserveParens: true }); } catch (e) { return { error: 'SyntaxError: ' + e.message.replace(/ \(\d+:\d+\)$/, ''), steps: [] }; }
  if (src.slice(ast.end).trim()) return { error: `SyntaxError: unexpected "${src.slice(ast.end).trim()}"`, steps: [] };
  const val = new Map(), steps = []; let hot = null, crash = null;
  const text = (n, group) => { // [text, isHot] pieces joined into plain segments
    const seg = (x) => (x === hot ? [{ hot: true, s: join(inner(x)) }] : inner(x)), join = (a) => a.map((p) => p.s).join(''), t = (s) => ({ s });
    const wrap = (x) => (group && /^(Binary|Logical|Conditional|Unary|Sequence)/.test(x.type) && !val.has(x) ? [t('('), ...seg(x), t(')')] : seg(x));
    const inner = (x) => {
      if (val.has(x)) return [t(show(val.get(x)))];
      switch (x.type) {
        case 'ParenthesizedExpression': return group ? seg(x.expression) : [t('('), ...seg(x.expression), t(')')];
        case 'BinaryExpression': case 'LogicalExpression': return [...wrap(strip(x.left)), t(` ${x.operator} `), ...wrap(strip(x.right))];
        case 'UnaryExpression': return [t(sp(x.operator)), ...wrap(strip(x.argument))];
        case 'ConditionalExpression': return [...wrap(strip(x.test)), t(' ? '), ...wrap(strip(x.consequent)), t(' : '), ...wrap(strip(x.alternate))];
        case 'SequenceExpression': return x.expressions.flatMap((e, i) => [...(i ? [t(', ')] : []), ...wrap(strip(e))]);
        case 'ChainExpression': return seg(x.expression);
        case 'MemberExpression': return [...seg(x.object), t((x.optional ? '?.' : x.computed ? '' : '.')), ...(x.computed ? [t('['), ...seg(x.property), t(']')] : [t(x.property.name)])];
        case 'CallExpression': return [...seg(x.callee), t((x.optional ? '?.' : '') + '('), ...x.arguments.flatMap((e, i) => [...(i ? [t(', ')] : []), ...seg(e)]), t(')')];
        default: return [t(src.slice(x.start, x.end))];
      }
    };
    return seg(n);
  };
  const strip = (x) => (x.type === 'ParenthesizedExpression' && steps.grouping ? strip(x.expression) : x);
  const snap = (say) => steps.push({ parts: text(ast), say });
  const BREAK = Symbol('chain');
  const done = (n, v, say) => { hot = n; snap(say); val.set(n, v); hot = n; return v; };
  const tf = (v) => `${show(v)} is ${v ? 'truthy' : 'falsy'}`;
  const ev = (n) => {
    switch (n.type) {
      case 'Literal': return n.regex ? new RegExp(n.regex.pattern, n.regex.flags) : n.bigint ? BigInt(n.bigint) : n.value;
      case 'TemplateLiteral': if (n.expressions.length) break; return n.quasis[0].value.cooked;
      case 'Identifier': {
        const C = { undefined: undefined, NaN: NaN, Infinity: Infinity }; if (n.name in C) return C[n.name];
        if (!Object.hasOwn(vars, n.name)) throw new ReferenceError(n.name + ' is not defined'); const v = vars[n.name]; return done(n, v, `${n.name} holds ${show(v)}.`);
      }
      case 'ArrayExpression': return n.elements.map(ev);
      case 'ObjectExpression': return Object.fromEntries(n.properties.map((p) => [p.key.name ?? p.key.value, ev(p.value)]));
      case 'ParenthesizedExpression': { const v = ev(n.expression); val.set(n, v); return v; }
      case 'SequenceExpression': { let v; for (const e of n.expressions) v = ev(e); return done(n, v, `The comma operator keeps only the last value, ${show(v)}.`); }
      case 'UnaryExpression': {
        if (n.operator === 'typeof' && n.argument.type === 'Identifier' && !Object.hasOwn(vars, n.argument.name) && !['undefined', 'NaN', 'Infinity'].includes(n.argument.name)) return done(n, 'undefined', `${n.argument.name} does not exist, and typeof allows that. The result is "undefined".`);
        if (!UN[n.operator]) break; const a = ev(n.argument), r = UN[n.operator](a); return done(n, r, n.operator === '!' ? `${tf(a)}, so ! gives ${show(r)}.` : `${sp(n.operator)}${show(a)} gives ${show(r)}.`);
      }
      case 'BinaryExpression': {
        if (!OPS[n.operator]) break; const a = ev(n.left), b = ev(n.right); let r; try { r = OPS[n.operator](a, b); } catch (e) { hot = n; throw e; }
        const p = (v) => v !== null && typeof v === 'object', kind = ['+', '-', '*', '/', '%', '**'].includes(n.operator);
        const why = n.operator === '+' && typeof r === 'string' ? (typeof a === 'string' && typeof b === 'string' ? ' (both sides are text, so + joins them)' : ' (one side becomes text, so + joins)') : (kind || ['<', '>', '<=', '>='].includes(n.operator)) && typeof a !== typeof b && !p(a) && !p(b) && typeof r !== 'string' ? ' (both sides are turned into numbers)' : '';
        return done(n, r, `${show(a)} ${n.operator} ${show(b)} gives ${show(r)}${why}.`);
      }
      case 'LogicalExpression': {
        const a = ev(n.left), o = n.operator, stop = o === '&&' ? !a : o === '||' ? !!a : a !== null && a !== undefined;
        const desc = o === '??' ? `${show(a)} is ${stop ? 'not null or undefined' : show(a)}` : tf(a);
        if (stop) return done(n, a, `${o === '??' ? desc : tf(a)}, so ${o} stops and returns it. The right side never runs.`);
        hot = n; snap(`${o === '??' ? `The left side is ${show(a)}` : tf(a)}, so ${o} moves on to the right side.`); const b = ev(n.right); return done(n, b, `${o} returns its right side, ${show(b)}.`);
      }
      case 'ConditionalExpression': { const t = ev(n.test); hot = n; snap(`${tf(t)}, so only the part ${t ? 'before' : 'after'} the colon runs.`); const v = ev(t ? n.consequent : n.alternate); val.set(n, v); hot = n; return v; }
      case 'ChainExpression': { let v; try { v = ev(n.expression); } catch (e) { if (e !== BREAK) throw e; v = undefined; val.set(n, v); return v; } val.set(n, v); return v; }
      case 'MemberExpression': {
        const o = ev(n.object); if (n.optional && (o === null || o === undefined)) { hot = n; snap(`${show(o)} is on the left of ?., so the whole chain stops and gives undefined.`); throw BREAK; }
        const k = n.computed ? ev(n.property) : n.property.name; hot = n; if (o === null || o === undefined) throw new TypeError(`Cannot read properties of ${o} (reading '${String(k)}')`);
        const v = o[k]; return done(n, v, `Reading ${show(k).replace(/"/g, '')} gives ${show(v)}.`);
      }
    }
    throw Object.assign(new Error(`This visualiser does not support "${src.slice(n.start, n.end)}". Use values, operators and the names listed above.`), { own: true });
  };
  steps.grouping = true; const g = text(ast, true).map((p) => p.s).join(''); steps.grouping = false;
  snap(g === src.trim() ? 'This is the expression. The engine will work it out from the left, one operation at a time.' : `Precedence decides the grouping before anything runs: ${g}`);
  let value; try { value = ev(ast); val.set(ast, value); hot = null; steps.push({ parts: [{ s: show(value) }], say: `The result is ${show(value)}, of type ${value === null ? 'null' : typeof value}.`, end: true }); } catch (e) { if (e.own) return { error: e.message, steps: [] }; crash = `${e.name}: ${e.message}`; snap(`This throws a ${crash}`); }
  return { steps: [...steps], value, crash, grouped: g };
}
