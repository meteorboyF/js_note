// Follows the specification's steps for ==, ===, +, - and < on two typed values.
// Pure module. The typed text is only parsed, never run: objects are plain descriptions ({ $: 'array' | 'object' | 'fn' }).
// The check script compares results and method calls with a real run.
import * as acorn from '../../vendor/acorn/acorn-8.19.2.mjs';

export const OPS = ['==', '===', '+', '-', '<'];
const isObj = (v) => v !== null && typeof v === 'object';
export const type = (v) => (v === null ? 'null' : v === undefined ? 'undefined' : isObj(v) ? 'object' : typeof v);
const quote = (s) => JSON.stringify(s);
export const show = (v) => (isObj(v) ? v.src : typeof v === 'string' ? quote(v) : typeof v === 'bigint' ? v + 'n' : Object.is(v, -0) ? '-0' : String(v));
const own = (m) => Object.assign(new Error(m), { own: true });

/* ---------- typed text to a value ---------- */
export function parseValue(text) {
  if (text.length > 160) throw own('This value is too long. Use at most 160 characters.');
  let n; try { n = acorn.parseExpressionAt(text, 0, { ecmaVersion: 'latest' }); } catch (e) { throw own('This is not a value: ' + e.message.replace(/ \(\d+:\d+\)$/, '')); }
  if (text.slice(n.end).replace(/\s/g, '')) throw own(`Unexpected "${text.slice(n.end).trim()}" after the value.`);
  const src = (x) => text.slice(x.start, x.end).replace(/\s+/g, ' ');
  const no = (x) => own(`"${src(x)}" is not supported here. Use text, numbers, bigints, true, false, null, undefined, NaN, Symbol("x"), arrays and simple objects.`);
  const fn = (f, whole) => {
    const body = f.body.type === 'BlockStatement' ? (f.body.body.length === 1 && f.body.body[0].type === 'ReturnStatement' ? f.body.body[0].argument : null) : f.body;
    if (!body || f.async || f.generator || f.params.length > 1 || f.params.some((p) => p.type !== 'Identifier')) throw own(`A method here may only contain one return, for example valueOf() { return 7; }`);
    const param = f.params[0]?.name, get = (x) => {
      if (x.type === 'Identifier' && x.name === param) return (hint) => hint;
      if (x.type === 'ConditionalExpression' && x.test.type === 'BinaryExpression' && x.test.operator === '===' && x.test.left.name === param && param && typeof x.test.right.value === 'string') { const a = get(x.consequent), b = get(x.alternate); return (hint) => (hint === x.test.right.value ? a(hint) : b(hint)); }
      const v = ev(x); return () => v;
    };
    return { $: 'fn', call: get(body), src: src(whole) };
  };
  const ev = (x) => {
    switch (x.type) {
      case 'Literal': if (x.regex) throw no(x); return x.bigint ? BigInt(x.bigint) : x.value;
      case 'TemplateLiteral': if (x.expressions.length) throw no(x); return x.quasis[0].value.cooked;
      case 'Identifier': { const C = { undefined, NaN, Infinity }; if (!Object.hasOwn(C, x.name)) throw no(x); return C[x.name]; }
      case 'UnaryExpression': { const v = x.argument.type === 'Literal' || x.argument.name === 'Infinity' ? ev(x.argument) : null; if (x.operator === '-' && (typeof v === 'number' || typeof v === 'bigint')) return -v; if (x.operator === '+' && typeof v === 'number') return v; throw no(x); }
      case 'ArrayExpression': if (x.elements.some((e) => e?.type === 'SpreadElement')) throw no(x); return { $: 'array', items: x.elements.map((e) => (e ? ev(e) : undefined)), src: src(x) };
      case 'ObjectExpression': {
        const props = {}; for (const p of x.properties) {
          if (p.type !== 'Property' || p.kind !== 'init' || p.shorthand) throw no(p);
          const k = p.computed ? (src(p.key) === 'Symbol.toPrimitive' ? '@@toPrimitive' : null) : String(p.key.name ?? p.key.value); if (k === null || k === '__proto__') throw no(p);
          props['$' + k] = /Function/.test(p.value.type) ? fn(p.value, p) : ev(p.value);
        } return { $: 'object', props, src: src(x) };
      }
      case 'CallExpression': if (x.callee.name === 'Symbol' && x.arguments.length <= 1 && (!x.arguments.length || typeof x.arguments[0].value === 'string')) return Symbol(x.arguments[0]?.value); throw no(x);
      default: throw no(x);
    }
  };
  return ev(n);
}

/* ---------- the algorithms ---------- */
export function coerce(left, op, right) {
  const cur = [left, right], steps = [], path = [], calls = [];
  const snap = (hot, say, o = {}) => steps.push({ l: show(cur[0]), op, r: show(cur[1]), hot, say, path: [...path], ...o });
  const fail = (hot, why) => { snap(hot, why + ' It throws a TypeError.', { error: true }); throw Object.assign(new TypeError(why), { model: true }); };
  const within = (label, f) => { path.push(label); try { return f(); } finally { path.pop(); } };

  const toPrimitive = (v, hint, hot) => (!isObj(v) ? v : within(`ToPrimitive(${v.$}, ${quote(hint)})`, () => {
    snap(hot, `${v.src} is an object, and a primitive is needed. The hint is "${hint}".`);
    const ex = v.props?.['$@@toPrimitive'];
    if (ex !== undefined && ex !== null) {
      if (ex.$ !== 'fn') fail(hot, 'Symbol.toPrimitive is there, but it is not a function.');
      calls.push('toPrimitive:' + hint); const r = ex.call(hint); if (isObj(r)) fail(hot, `The object has Symbol.toPrimitive. It was called with "${hint}" and returned an object. That is not allowed.`);
      snap(hot, `The object has a Symbol.toPrimitive method, so only that is used. Called with "${hint}", it returns ${show(r)}.`); return r;
    }
    const order = hint === 'string' ? ['toString', 'valueOf'] : ['valueOf', 'toString'];
    snap(hot, `It has no Symbol.toPrimitive method. ${hint === 'default' ? 'The hint "default" counts as "number"' : `The hint is "${hint}"`}, so ${order[0]} is tried first, then ${order[1]}.`);
    for (const [i, name] of order.entries()) {
      const mine = v.props && Object.hasOwn(v.props, '$' + name) ? v.props['$' + name] : null, last = i === 1;
      if (mine === null && v.props && Object.hasOwn(v.props, '$' + name) || (mine !== null && mine?.$ !== 'fn')) { snap(hot, `Its own ${name} is not a function, so it is skipped.`); continue; }
      calls.push(name); let r, how;
      if (mine) { r = mine.call(undefined); how = `Its own ${name}() returns ${show(r)}`; }
      else if (name === 'valueOf') { r = v; how = 'The inherited valueOf() returns the object itself'; }
      else if (v.$ === 'array') { r = within('Array.prototype.toString', () => joinArray(v, hot)); how = `The array's toString() joins the items with commas: ${show(r)}`; }
      else { r = '[object Object]'; how = 'The inherited toString() returns "[object Object]"'; }
      if (!isObj(r)) { snap(hot, how + '. That is a primitive, so it is the result.'); return r; }
      snap(hot, `${how}. That is not a primitive, so it is ignored${last ? '.' : ` and ${order[1]} is next.`}`);
    }
    return fail(hot, 'No method gave a primitive.');
  }));
  const joinArray = (v, hot) => v.items.map((x) => {
    if (x === null || x === undefined) { snap(hot, `The item ${x} becomes empty text. Only join has this rule.`); return ''; }
    return typeof x === 'string' ? x : within('ToString(item)', () => toString(x, hot, true));
  }).join(',');
  const toString = (v, hot, quiet) => {
    if (typeof v === 'symbol') fail(hot, 'A symbol is never turned into text without an explicit String(...).');
    const p = toPrimitive(v, 'string', hot); if (typeof p === 'symbol') fail(hot, 'A symbol is never turned into text without an explicit String(...).');
    const s = String(p); if (!quiet) snap(hot, `ToString(${show(p)}) is ${show(s)}.`); return s;
  };
  const toNumber = (v, hot) => { // v is a primitive
    if (typeof v === 'symbol') fail(hot, 'A symbol cannot become a number.');
    const n = Number(v), t = typeof v === 'string' ? v.trim() : null;
    snap(hot, `ToNumber(${show(v)}) is ${show(n)}.` + (t === '' ? ' Empty text counts as 0.' : v === undefined ? ' That is the rule for undefined.' : v === null ? ' That is the rule for null.' : typeof v === 'boolean' ? ` ${v} counts as ${n}.` : Number.isNaN(n) ? ' The text as a whole is not a number.' : '')); return n;
  };
  const toNumeric = (v, hot) => { const p = toPrimitive(v, 'number', hot); return typeof p === 'bigint' || typeof p === 'number' ? p : within('ToNumber', () => toNumber(p, hot)); };
  const set = (i, v) => { cur[i] = v; };
  const toBig = (s, i) => { let b; try { b = BigInt(s); } catch { /* not an integer */ } snap(i, b === undefined ? `StringToBigInt(${quote(s)}) fails, because the text is not a whole number.` : `StringToBigInt(${quote(s)}) is ${b}n. A bigint is compared with a bigint.`); return b; };

  const strict = (x, y) => {
    if (type(x) !== type(y)) { snap('both', `The types differ: ${type(x)} and ${type(y)}. === never converts, so the answer is false.`); return false; }
    const r = !isObj(x) && x === y;
    snap('both', isObj(x) ? 'Two objects are equal only if they are the same object. These are two different objects.' : typeof x === 'symbol' ? 'Two calls of Symbol() always give two different symbols.' : Number.isNaN(x) || Number.isNaN(y) ? 'NaN is not equal to anything, not even to itself.' : `Both have the type ${type(x)}. The values are ${r ? 'equal' : 'different'}.${x === 0 && y === 0 && !Object.is(x, y) ? ' 0 and -0 count as equal.' : ''}`);
    return r;
  };
  const loose = () => {
    for (;;) {
      const [x, y] = cur, tx = type(x), ty = type(y), is = (a, b) => (tx === a && ty === b) || (tx === b && ty === a), side = (t) => (tx === t ? 0 : 1);
      if (tx === ty) { snap('both', `Both sides have the type ${tx}, so == now does the same as ===.`); return within('IsStrictlyEqual', () => strict(x, y)); }
      if (is('null', 'undefined')) { snap('both', 'null and undefined are equal to each other. This is a special rule.'); return true; }
      if (is('number', 'string')) { const i = side('string'); snap(i, 'A number and a string: the string becomes a number.'); set(i, within('ToNumber', () => toNumber(cur[i], i))); continue; }
      if (is('bigint', 'string')) { const i = side('string'), b = toBig(cur[i], i); if (b === undefined) return false; set(i, b); continue; }
      if (tx === 'boolean' || ty === 'boolean') { const i = side('boolean'); snap(i, 'One side is a boolean. A boolean always becomes a number first.'); set(i, within('ToNumber', () => toNumber(cur[i], i))); continue; }
      if (['string', 'number', 'bigint', 'symbol'].includes(tx) && ty === 'object' || (['string', 'number', 'bigint', 'symbol'].includes(ty) && tx === 'object')) { const i = side('object'); snap(i, `An object and a ${i ? tx : ty}: the object becomes a primitive.`); set(i, toPrimitive(cur[i], 'default', i)); snap(i, 'The object is replaced by its primitive. Now the rules start again from the top.'); continue; }
      if (is('bigint', 'number')) { const r = x == y; snap('both', `A bigint and a number are compared by their mathematical value: ${r ? 'equal' : 'not equal'}.`); return r; } // eslint-disable-line eqeqeq
      snap('both', `No rule converts ${tx} and ${ty}${tx === 'null' || ty === 'null' || tx === 'undefined' || ty === 'undefined' ? '. null and undefined are only equal to each other' : ''}. So the answer is false.`); return false;
    }
  };
  const numeric = (word, f) => {
    set(0, toNumeric(cur[0], 0)); set(1, toNumeric(cur[1], 1));
    if (typeof cur[0] !== typeof cur[1]) fail('both', `One side is a bigint and the other is a number. They cannot be mixed in ${word}.`);
    const r = f(cur[0], cur[1]); snap('both', `Both sides are ${type(cur[0])}s now, so this is normal ${word}: ${show(r)}.`); return r;
  };
  const add = () => {
    for (const i of [0, 1]) if (isObj(cur[i])) set(i, toPrimitive(cur[i], 'default', i));
    if (typeof cur[0] === 'string' || typeof cur[1] === 'string') {
      snap('both', typeof cur[0] === typeof cur[1] ? 'Both sides are strings, so + joins them.' : 'At least one side is a string, so + joins text. The other side becomes a string.');
      for (const i of [0, 1]) if (typeof cur[i] !== 'string') set(i, within('ToString', () => toString(cur[i], i))); const r = cur[0] + cur[1]; snap('both', `The two strings are joined: ${show(r)}.`); return r;
    }
    snap('both', 'No side is a string, so + means addition. Both sides must be numeric.'); return numeric('addition', (a, b) => a + b);
  };
  const less = () => {
    for (const i of [0, 1]) if (isObj(cur[i])) set(i, toPrimitive(cur[i], 'number', i));
    const [x, y] = cur;
    if (typeof x === 'string' && typeof y === 'string') { const r = x < y; snap('both', `Both sides are strings, so they are compared as text, one code unit after the other. The answer is ${r}.`); return r; }
    snap('both', 'At least one side is not a string, so the values are compared as numbers.');
    for (const i of [0, 1]) if (typeof cur[i] === 'string' && typeof cur[1 - i] === 'bigint') { const b = toBig(cur[i], i); if (b === undefined) return false; set(i, b); const r = cur[0] < cur[1]; snap('both', `The answer is ${r}.`); return r; }
    set(0, toNumeric(cur[0], 0)); set(1, toNumeric(cur[1], 1)); const r = cur[0] < cur[1];
    snap('both', Number.isNaN(cur[0]) || Number.isNaN(cur[1]) ? 'One side is NaN. Every comparison with NaN is false.' : `${show(cur[0])} is ${r ? '' : 'not '}less than ${show(cur[1])}.`); return r;
  };

  let value, error = null; const top = { '==': 'IsLooselyEqual', '===': 'IsStrictlyEqual', '+': 'Addition', '-': 'Subtraction', '<': 'IsLessThan' }[op]; path.push(top);
  snap(null, `The left side has the type ${type(left)}, the right side has the type ${type(right)}.`);
  try {
    value = op === '==' ? loose() : op === '===' ? strict(left, right) : op === '+' ? add() : op === '-' ? (snap('both', 'Minus has only one meaning. Both sides must become numeric, first the left one, then the right one.'), numeric('subtraction', (a, b) => a - b)) : less();
    steps.push({ result: show(value), l: show(left), op, r: show(right), path: [top], say: `The result is ${show(value)}, of type ${typeof value}.` });
  } catch (e) { if (!e.model) throw e; error = e.message; }
  return { steps, value, error, calls };
}
export function run(l, op, r) {
  try { const a = parseValue(l), b = parseValue(r); return coerce(a, op, b); } catch (e) { if (e.own) return { problem: e.message, steps: [] }; throw e; }
}
