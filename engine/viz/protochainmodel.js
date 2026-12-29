// Pure model of property lookup, assignment and `new` along a prototype chain. No page access, so that Node can import it.
// Simplified: plain objects only (no proxies, no exotic objects). tools/viz-checks/protochain.mjs compares it with real objects.
// def.objects: { name: { proto: 'other name' | null, props: { key: value }, more: true if only some keys are listed } }
// A value is { v: 'text' }, { v, ro: true } (read-only), or an accessor { get: 'result', set: { key, v } | true }.
export const chainOf = (def, start) => { const out = []; for (let n = start; n; n = def.objects[n].proto) out.push(n); return out; };
export const showProp = (p) => (p.get !== undefined || p.set ? [p.get !== undefined && 'getter', p.set && 'setter'].filter(Boolean).join(' and ') : p.v + (p.ro ? '  (read-only)' : ''));
export const labelOf = (c) => (c.op === 'set' ? `${c.on}.${c.key} = ${c.v}` : `${c.on}.${c.key}`);
export function walk(def, c) {
  const chain = chainOf(def, c.on), steps = [], set = c.op === 'set', expr = labelOf(c), visited = [];
  steps.push({ at: -1, visited: [], say: set ? `You write ${expr}. First, the engine looks for ${c.key} along the chain.` : `You read ${expr}. The search starts at the object itself.` });
  for (let i = 0; i < chain.length; i++) {
    const n = chain[i], p = Object.hasOwn(def.objects[n].props, c.key) ? def.objects[n].props[c.key] : null, next = chain[i + 1];
    if (!p) { visited.push(n); steps.push({ at: i, visited: [...visited], say: `${n} has no own property ${c.key}. ${next ? `Follow [[Prototype]] to ${next}.` : 'Its [[Prototype]] is null, so the chain ends here.'}` }); continue; }
    visited.push(n); const base = { at: i, visited: [...visited], found: n };
    if (!set) {
      const accessor = p.get !== undefined || p.set, result = accessor ? p.get ?? 'undefined' : p.v;
      steps.push({ ...base, result, end: true, say: accessor ? (p.get !== undefined ? `${n} has a getter for ${c.key}. It runs with this = ${c.on} and returns ${result}.` : `${n} has only a setter for ${c.key}, so reading gives undefined.`) : `Found in ${n}. The value is ${result}. The search stops, so later objects are not checked.` });
      return { chain, steps, result, found: n };
    }
    if (p.get !== undefined || p.set) { const made = p.set?.key ? { [p.set.key]: { v: p.set.v } } : {}; steps.push({ ...base, end: true, made, how: p.set ? 'setter' : 'refused', say: p.set ? `${n} has a setter for ${c.key}. It runs with this = ${c.on}. No own property ${c.key} is created.` + (p.set.key ? ` The setter stores the value in ${c.on}.${p.set.key}.` : '') : `${n} has a getter without a setter. The assignment is refused: silent in sloppy code, TypeError in strict code.` }); return { chain, steps, made, how: p.set ? 'setter' : 'refused' }; }
    if (p.ro) { steps.push({ ...base, end: true, made: {}, how: 'refused', say: `${n} has a read-only ${c.key}. This ${i ? 'also blocks objects below it, so nothing is created' : 'stops the assignment'}. Silent in sloppy code, TypeError in strict code.` }); return { chain, steps, made: {}, how: 'refused' }; }
    if (i) steps.push({ ...base, say: `${n} has a normal, writable ${c.key}. An assignment does not change it.` });
    const made = { [c.key]: { v: c.v } }; steps.push({ ...base, at: 0, end: true, made, how: 'own', say: i ? `${c.on} gets its own ${c.key}. From now on, it hides the one in ${n}.` : `${c.on} has its own ${c.key}, so its value changes. Nothing else is touched.` });
    return { chain, steps, made, how: 'own' };
  }
  if (!set) { steps.push({ at: chain.length, visited, result: 'undefined', end: true, say: `null is the end of the chain. The result is undefined, without an error.` }); return { chain, steps, result: 'undefined', found: null }; }
  const made = { [c.key]: { v: c.v } }; steps.push({ at: 0, visited, end: true, made, how: 'own', say: `Nobody in the chain has ${c.key}, so ${c.on} gets a new own property.` }); return { chain, steps, made, how: 'own' };
}
// call: { expr, fn, params: [[name, text]], body: [{ line, code, after: { key: text } | null, returns: text }], result: 'this' | 'object' }
export function construct(def, c) {
  const steps = [], proto = c.fn + '.prototype', st = (x) => steps.push({ props: {}, made: false, linked: false, line: c.line, ...x });
  st({ say: `You call ${c.expr}. The new keyword starts four steps.` });
  st({ made: true, phase: 0, say: 'Step 1: a new, empty object is created.' });
  st({ made: true, linked: true, phase: 1, say: `Step 2: its [[Prototype]] is set to the object in ${proto}. It can use the shared methods now.` });
  let props = {}, back = null;
  for (const b of c.body) {
    if (b.after) { st({ made: true, linked: true, phase: 2, line: b.line, props: b.after, changed: true, say: `Step 3: the function runs, and this is the new object. ${b.code} adds a property to it.` }); props = b.after; }
    else { back = b; st({ made: true, linked: true, phase: 2, line: b.line, props, say: `Step 3 goes on: the function reaches ${b.code}` }); }
  }
  const own = c.result === 'this';
  st({ made: true, linked: true, phase: 3, props, lost: !own, end: true, say: own ? (back ? 'Step 4: the function returned a primitive value. new ignores it and gives you the new object.' : 'Step 4: the function returned nothing, so new gives you the new object.') : `Step 4: the function returned another object, ${back.returns}. new gives you that one, and the new object is thrown away.` });
  return steps;
}
export const PHASES = ['Create an empty object', 'Set its [[Prototype]]', 'Run the function with this', 'Return the object'];
