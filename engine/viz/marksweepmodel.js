// A small model of reachability and mark-and-sweep. Pure module.
// The check script runs the shown code in Node with a real, forced garbage collection and compares which objects survive.
// Operations of a step: ['new', id, expression], ['root', name, id | null], ['ref', from, property, to | null], ['weak', map, key, value]
export function run(c) {
  const roots = new Map((c.roots || []).map((r) => [r, null])), alive = new Set(), edges = [], weak = [], out = [], gcs = []; let line = -1;
  const label = (id) => c.nodes[id].label ?? id, list = (a) => a.map(label).join(', ');
  const snap = (say, o = {}) => out.push({ say, line, phase: o.phase || 'program', roots: [...roots].map(([name, to]) => ({ name, to })), nodes: [...alive].map((id) => ({ id, state: o.state?.(id) || 'plain' })), edges: [...edges.map((e) => ({ ...e })), ...weak.map(([m, k, v]) => ({ from: m, to: k, prop: 'key', weak: true, value: v }))] });
  const collect = () => {
    const marked = new Set(), queue = [], done = new Set(); let now = null;
    const st = (id) => (id === now ? 'now' : done.has(id) ? 'done' : marked.has(id) ? 'queue' : 'white'), mark = (id) => { if (id && !marked.has(id)) { marked.add(id); queue.push(id); return true; } return false; };
    snap('Garbage collection starts. No object is marked yet. The collector does not know which ones are needed.', { phase: 'mark', state: st });
    const first = [...roots].filter(([, to]) => to); first.forEach(([, to]) => mark(to));
    snap(first.length ? `Mark: the roots point to ${list([...marked])}. These objects are reachable, so they go on the to-do list.` : 'Mark: no root points to an object.', { phase: 'mark', state: st });
    for (;;) {
      while (queue.length) {
        now = queue.shift(); const next = edges.filter((e) => e.from === now).map((e) => e.to), fresh = next.filter((id) => mark(id));
        snap(`Mark: follow the references of ${label(now)}. ${!next.length ? 'It has none.' : fresh.length ? `Found ${list(fresh)}.` : `${list(next)} ${next.length === 1 ? 'was' : 'were'} already found, so a circle is no problem.`}`, { phase: 'mark', state: st }); done.add(now); now = null;
      }
      const e = weak.find(([m, k, v]) => marked.has(m) && marked.has(k) && !marked.has(v)); if (!e) break;
      mark(e[2]); snap(`Mark: the WeakMap and its key ${label(e[1])} are both reachable, so the value ${label(e[2])} counts too.`, { phase: 'mark', state: st });
    }
    const dead = [...alive].filter((id) => !marked.has(id));
    snap(dead.length ? `Sweep: ${list(dead)} ${dead.length === 1 ? 'was' : 'were'} never marked, so the memory is free again.` : 'Sweep: every object was marked. Nothing is removed.', { phase: 'sweep', state: (id) => (marked.has(id) ? 'done' : 'dead') });
    for (const id of dead) alive.delete(id);
    for (let i = edges.length - 1; i >= 0; i--) if (!alive.has(edges[i].from)) edges.splice(i, 1);
    for (let i = weak.length - 1; i >= 0; i--) if (!alive.has(weak[i][0]) || !alive.has(weak[i][1])) weak.splice(i, 1);
    gcs.push({ after: line, alive: [...alive] });
  };
  let n = -1; for (const s of c.steps) {
    if (s.gc) { collect(); continue; } line = ++n;
    for (const [op, a, b, d] of s.do) {
      if (op === 'new') alive.add(a); else if (op === 'root') roots.set(a, b);
      else if (op === 'ref') { const i = edges.findIndex((e) => e.from === a && e.prop === b); if (i >= 0) edges.splice(i, 1); if (d) edges.push({ from: a, prop: b, to: d }); } else if (op === 'weak') weak.push([a, b, d]);
    }
    snap(s.say);
  }
  snap(c.end, { phase: 'end' }); return { steps: out, gcs };
}
export const codeOf = (c) => c.steps.filter((s) => s.code).map((s) => s.code);
