// The rules for `this`, in the order in which they are asked. The first one that fits wins.
// A case says what is true for one call; the value given there is the raw `this`. tools/viz-checks/thisrule.mjs compares every case with a browser.
export const RULES = [
  { id: 'arrow', name: 'Arrow function', q: 'Is the function an arrow?', no: 'No, so it has its own this. How it is called decides.' },
  { id: 'new', name: 'new binding', q: 'Is it called with new?', no: 'There is no new in this call.' },
  { id: 'bind', name: 'Bound function', q: 'Was it made with bind?', no: 'The function was not made with bind.' },
  { id: 'explicit', name: 'Explicit binding', q: 'Does the caller pass a this value?', no: 'Nobody passes a this value with call, apply or a thisArg.' },
  { id: 'dot', name: 'Implicit binding', q: 'Is it called on an object: obj.f()?', no: 'There is no object in the call itself.' },
  { id: 'default', name: 'Default binding', q: 'None of these: a plain call', no: '' },
];
export const isStrict = (c, strict) => strict || !!c.always;
/** What `this` really is: strict functions get the raw value, sloppy functions always get an object. */
export function decide(c, strict) {
  const rule = RULES.find((r) => c.is[r.id] !== undefined) ?? RULES.at(-1), raw = c.is[rule.id] ?? 'undefined', s = isStrict(c, strict);
  const empty = raw === 'undefined' || raw === 'null', prim = !empty && /^(\d+|"[^"]*"|true|false)$/.test(raw);
  const change = rule.id !== 'arrow' && !s && (empty || prim);
  return { rule, raw, strict: s, value: change && empty ? 'window' : raw, wrapped: change && prim, changed: change };
}
/** The steps for the player: each question until one fits, then the result. */
export function ask(c, strict) {
  const d = decide(c, strict), at = RULES.indexOf(d.rule), steps = [{ upTo: -1, say: `Look at the marked line. What is this inside ${c.fn}? Decide before you go on.` }];
  for (let i = 0; i <= at; i++) steps.push({ upTo: i, won: i === at, say: i === at ? c.why : RULES[i].no });
  const last = !d.changed ? (d.rule.id === 'arrow' ? 'An arrow only reads the this of the code around it.' : d.raw === 'undefined' || d.raw === 'null' ? `The function is strict${c.always && !strict ? ', because class bodies are always strict' : ''}. So this stays ${d.raw}.` : /^\d/.test(d.raw) ? 'The function is strict, so the plain value stays as it is.' : 'It is an object, so strict and sloppy mode give the same result.')
    : d.wrapped ? `The function is sloppy, so ${d.raw} is put into a wrapper object.` : `The function is sloppy, so ${d.raw} is replaced by the global object, window.`;
  steps.push({ upTo: at, won: true, result: d, say: last + (c.end ? ' ' + c.end : '') });
  return steps;
}
