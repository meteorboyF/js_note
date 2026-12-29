// A simplified model of V8's hidden classes ("maps") and of one inline cache. Pure module.
// Operations of a step: ['new', object, root, ...properties], ['add', object, property], ['delete', object, property], ['set', object], ['read', object]
// The check script runs the same program in Node and compares it with V8's own maps and its log of the inline cache.
export const LIMIT = 4;
export const STATES = { none: 'empty', mono: 'monomorphic', poly: 'polymorphic', mega: 'megamorphic' };
export function run(c) {
  const shapes = [], byKey = new Map(), objects = new Map(), steps = [], misses = [], cache = { state: 'none', list: [] }; let line = -1;
  const shape = (root, props, slow = '') => {
    const key = slow || [root, ...props].join('/'); if (byKey.has(key)) return byKey.get(key);
    const s = { id: 'M' + shapes.length, root, props: [...props], slow: !!slow, parent: slow || !props.length ? null : shape(root, props.slice(0, -1)).id, added: props.at(-1) }; if (!slow) s.id = 'M' + shapes.length;
    byKey.set(key, s); shapes.push(s); return s;
  };
  const snap = (say, now = null, o = {}) => steps.push({ say, line, now, shapes: shapes.map((s) => ({ ...s, objects: [...objects].filter(([, x]) => x === s).map(([n]) => n) })), cache: { state: cache.state, list: [...cache.list] }, ...o });
  const read = (n) => {
    const s = objects.get(n), was = cache.state, hit = cache.list.includes(s.id), at = s.props.indexOf(c.read), where = s.slow ? 'by a search in its dictionary' : `in slot ${at}`;
    if (was === 'mega') return snap(`${n} has the shape ${s.id}. This place has seen too many shapes, so it does not keep its own list any more. It uses a slower, general search.`, s.id, { hit: false });
    if (hit) return snap(`${n} has the shape ${s.id}. The cache knows it: ${c.read} is ${where}. No search is needed. This is a hit.`, s.id, { hit: true });
    cache.list.push(s.id); if (cache.list.length > LIMIT) { cache.list.length = 0; cache.state = 'mega'; } else cache.state = cache.list.length === 1 ? 'mono' : 'poly';
    misses.push([was, cache.state]);
    snap(`${n} has the shape ${s.id}. ` + (was === 'none' ? `The cache is empty, so the engine searches and finds ${c.read} ${where}. It remembers this.` : cache.state === 'mega' ? `That is shape number ${LIMIT + 1} at this place. The engine gives up the list. The place is megamorphic now.` : `The cache does not know it. That is a miss. The engine searches, finds ${c.read} ${where}, and adds a second entry.`.replace('a second entry', `entry number ${cache.list.length}`)), s.id, { hit: false });
  };
  for (const st of c.steps) {
    line++; const before = steps.length;
    for (const [op, n, a, ...rest] of st.do) {
      if (op === 'new') { let s = shape(a, []); rest.forEach((p, i) => { s = shape(a, rest.slice(0, i + 1)); }); objects.set(n, s); }
      else if (op === 'add') { const s = objects.get(n); objects.set(n, shape(s.root, [...s.props, a])); }
      else if (op === 'delete') { const s = objects.get(n); objects.set(n, shape(s.root, s.props.filter((p) => p !== a), 'slow:' + n)); }
      else if (op === 'read') read(n);
    }
    if (steps.length === before) snap(st.say, objects.get(st.do.at(-1)?.[1])?.id ?? null); else if (st.say) steps[before].say += ' ' + st.say;
  }
  line = null; snap(c.end); return { steps, misses, objects, shapes };
}
