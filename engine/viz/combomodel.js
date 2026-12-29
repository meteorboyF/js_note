// When does Promise.all, allSettled, race or any settle, and with what? `inputs`: [{name, ms, ok}], different ms each.
export const METHODS = ['all', 'allSettled', 'race', 'any'];
export function combine(method, inputs) { // returns the events in time order, and the event that settles the result
  const events = [...inputs].sort((a, b) => a.ms - b.ms), done = [];
  for (const e of events) {
    done.push(e); const last = done.length === inputs.length, by = (f) => inputs.map(f);
    const r = method === 'race' ? { ok: e.ok, v: e.name }
      : method === 'all' ? (!e.ok ? { ok: false, v: e.name } : last ? { ok: true, v: by((x) => x.name) } : null)
        : method === 'any' ? (e.ok ? { ok: true, v: e.name } : last ? { ok: false, v: by((x) => x.name) } : null)
          : last ? { ok: true, v: by((x) => `${x.name} ${x.ok ? 'fulfilled' : 'rejected'}`) } : null;
    if (r) return { events, at: done.length, ...r };
  }
}
