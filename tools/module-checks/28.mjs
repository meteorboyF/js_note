// Printing a proxy in the sandbox must not run its traps, and Proxy must behave as before.
// Every case runs in the worker sandbox and in the page sandbox. The expected text is what Node prints for the same code.
// Node itself still runs traps in a few cases (a proxy of a proxy, a proxy as the prototype, console.table). Here the count must always be 0.
const SPY = `const seen = [];
const spy = (t) => new Proxy(t, new Proxy({}, { get(_, trap) { return (...a) => { seen.push(trap); return Reflect[trap](...a); }; } }));
`;
const END = `\nconsole.log("traps:", seen.length);`;
const cases = {
  'plain object': SPY + 'console.log(spy({ a: 1, b: { c: [1, 2] } }));' + END,
  'array': SPY + 'console.log(spy([1, "x", , 3]));' + END,
  'function and class': SPY + 'console.log(spy(function add() {}), spy(() => {}), spy(class A {}), spy(class B extends Array {}));' + END,
  'class instance': SPY + 'class P { #s = 1; x = 1; get y() { return 2; } } console.log(spy(new P()));' + END,
  'map, set, date, regexp': SPY + 'console.log(spy(new Map([[{ a: 1 }, spy({ b: 2 })]])), spy(new Set([1])), spy(new Date(0)), spy(/a/g));' + END,
  'promise and boxed': SPY + 'console.log(spy(new WeakMap()), spy(Object(5)), spy(Object("s")));' + END,
  'nested in objects': SPY + 'console.log({ p: spy({ a: 1 }), list: [spy([1])] }, [spy({})]);' + END,
  'proxy of a proxy': SPY + 'console.log(spy(spy({ a: 1 })));' + END,
  'null prototype': SPY + 'console.log(spy(Object.create(null)));' + END,
  'getters are not run': SPY + 'let n = 0; console.log(spy({ get a() { n++; return 1; }, set b(v) {} }), n);' + END,
  'circle through a proxy': SPY + 'const o = { name: "o" }; o.self = spy(o); console.log(o); console.log(spy(o));' + END,
  'proxy as the prototype': SPY + 'const o = Object.create(spy({ inherited: 1 })); o.own = 1; seen.length = 0; console.log(o);' + END,
  'format codes': SPY + 'console.log("%O|%s|%d|%i", spy({ a: 1 }), spy({ a: { b: 1 } }), spy({}), spy({}));' + END,
  'the other methods': SPY + 'console.info(spy({ a: 1 })); console.dir(spy({ a: { b: 1 } })); console.group(spy({ g: 1 })); console.groupEnd(); console.table(spy([{ a: 1 }, spy({ a: 2 })]));' + END,
  'traps that throw': 'const angry = new Proxy({ a: 1 }, new Proxy({}, { get() { throw new Error("trap lookup"); } })); console.log(angry, [angry]);',
  'missing key trap': 'const strict = new Proxy({ a: 1 }, { get(t, k) { if (!(k in t)) throw new ReferenceError(String(k)); return t[k]; } }); console.log(strict); console.log(strict.a);',
  'lying traps': 'const liar = new Proxy({ a: 1 }, { get: () => 42, ownKeys: () => ["zzz"], getOwnPropertyDescriptor: () => ({ value: 1, configurable: true, enumerable: true }) }); console.log(liar, liar.a, Object.keys(liar));',
  'revoked': 'const { proxy, revoke } = Proxy.revocable({ a: 1 }, {}); console.log(proxy); revoke(); console.log(proxy, [proxy], { proxy }); try { proxy.a; } catch (e) { console.log(e.name); }',
  'log inside a trap': 'const p = new Proxy({ a: 1 }, { get(t, k, r) { console.log("get", k, r === p, r); return Reflect.get(t, k, r); } }); p.a;',
  'Proxy looks the same': `console.log(typeof Proxy, Proxy.name, Proxy.length, Proxy.prototype, "prototype" in Proxy, Object.getPrototypeOf(Proxy) === Function.prototype);
console.log(Object.getOwnPropertyNames(Proxy).sort().join(), Proxy.revocable.name, Proxy.revocable.length, Object.keys(Proxy).length, Proxy.revocable === Proxy.revocable);
const d = Object.getOwnPropertyDescriptor(globalThis, "Proxy"); console.log(d.writable, d.enumerable, d.configurable, d.value === Proxy); console.log(Proxy);`,
  'errors of Proxy': `for (const f of [() => Proxy({}, {}), () => new Proxy(1, {}), () => new Proxy({}), () => { class A extends Proxy {} }, () => Proxy.revocable(1, {}), () => new Proxy.revocable({}, {})]) { try { f(); console.log("ok"); } catch (e) { console.log(e.name, e instanceof TypeError); } }`,
  'behaviour': `const t = {}; const p = new Proxy(t, {}); p.x = 1; console.log(t.x, p === t, p !== new Proxy(t, {}), Array.isArray(new Proxy([], {})), typeof new Proxy(() => {}, {}));
console.log(Reflect.construct(Proxy, [{ q: 1 }, {}]).q, Object.keys(Proxy.revocable({}, {})).join()); const { revocable } = Proxy; console.log(revocable({ z: 1 }, {}).proxy.z);`,
  'broken built-in objects': 'console.log(typeof Object.create(Map.prototype)); console.log(new Proxy(new Map([[1, 2]]), {}));',
};
export default ({ js, page, lines, runNode, J, ok }) => Object.entries(cases).flatMap(([name, code]) => {
  const want = runNode(code), text = (l) => J(l.map((x) => x.s.replace(/^traps: \d+$/, 'traps')).join('\n').split('\n').map((s) => s.trimEnd())), crashed = (l) => l.some((x) => x.l === 'uncaught');
  return [['worker', () => js(code)], ['page', () => page({ html: '<p>x</p>', js: code })], ['worker, traced', () => js(code, { traced: true })], ['worker, memory view', () => js(code, { traced: 'mem' })]].map(([where, go]) => async () => {
    const w = await want, got = lines((await go()).ev); ok(!got.some((x) => /^traps: [^0]/.test(x.s)), `${name} (${where})`, 'printing ran traps: ' + text(got)); ok(!crashed(w) && !crashed(got) && text(w) === text(got), `${name} (${where})`, `Node ${text(w)}\n    sandbox ${text(got)}`);
  });
}).concat([
  // Node prints these differently, so the expected text is written here
  ['an uncaught proxy of an error', 'throw new Proxy(new TypeError("inside"), { get() { throw new Error("trap ran"); } });', 'Uncaught TypeError: inside'],
  ['an uncaught plain proxy', 'throw new Proxy({ code: 5 }, { get() { throw new Error("trap ran"); }, getPrototypeOf() { throw new Error("trap ran"); } });', 'Uncaught { code: 5 }'],
  ['a rejected proxy', 'Promise.reject(new Proxy({ code: 5 }, { get() { throw new Error("trap ran"); }, getPrototypeOf() { throw new Error("trap ran"); } }));', 'Uncaught (in promise) { code: 5 }'],
  ['a revoked proxy inside a proxy', 'const r = Proxy.revocable({ a: 1 }, {}); const outer = new Proxy(r.proxy, {}); r.revoke(); console.log(outer);', '<Revoked Proxy>'],
  ['%o', 'let n = 0; console.log("%o", new Proxy([1], { get(...a) { n++; return Reflect.get(...a); } }), n);', '[ 1 ] 0'],
  ['a map prototype object', 'console.log(Object.create(Map.prototype));', 'Map {}'],
].map(([name, code, want]) => async () => { const g = lines((await js(code)).ev).map((l) => l.s); ok(g.length === 1 && g[0] === want, name, `expected ${want} but got ${J(g)}`); }));
