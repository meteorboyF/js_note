// Follows one promise chain. Every link makes a new promise from the one before it. Pure, so that the check script can compare it with a real run.
// A link has `code` and the handlers `ok` (then), `bad` (catch, or the second argument of then) or `both` (finally). A handler that returns {inner: x} stands for one that returns a promise.
export const text = (v) => (v instanceof Error ? `${v.name}: ${v.message}` : v === undefined ? 'undefined' : JSON.stringify(v));
const settle = (f, v) => { try { const r = f(v); return r && typeof r === 'object' && 'inner' in r ? { ok: !(r.inner instanceof Error), v: r.inner, inner: true } : { ok: true, v: r }; } catch (e) { return { ok: false, v: e }; } };
export function follow(def, start) {
  const out = [{ ok: !(start.value instanceof Error), v: start.value, ran: null }];
  for (const l of def.links) {
    const p = out.at(-1), f = l.both || (p.ok ? l.ok : l.bad);
    if (!f) { out.push({ ok: p.ok, v: p.v, ran: false }); continue; }
    const r = settle(f, p.v); out.push(l.both && r.ok ? { ok: p.ok, v: p.v, ran: true, both: true } : { ...r, ran: true });
  }
  return out;
}
export function explain(def, start) {
  const all = follow(def, start), n = def.links.length, state = (r) => (r.ok ? `fulfilled with ${text(r.v)}` : `rejected with ${text(r.v)}`);
  const steps = [{ upTo: 0, say: `The first promise is ${state(all[0])}. The ${n} calls below it have already returned ${n} new promises. All of them are pending.` }];
  all.slice(1).forEach((r, i) => {
    const p = all[i], why = !r.ran ? `This link has no function for a ${p.ok ? 'fulfilled' : 'rejected'} promise. So the ${p.ok ? 'value' : 'error'} passes through, and the new promise is ${state(r)}.`
      : r.both ? `finally runs in both cases. Its result is ignored, so the new promise is ${state(r)}.`
        : r.inner ? `The function returned a promise. The chain waited for it. Now the new promise is ${state(r)}.`
          : r.ok ? `The function ran with ${text(p.v)} and returned ${text(r.v)}. So the new promise is ${state(r)}.` + (p.ok ? '' : ' The error is handled, and the chain continues normally.')
            : `The function ran and threw an error. So the new promise is ${state(r)}.`;
    steps.push({ upTo: i + 1, say: why });
  });
  return steps.map((s) => ({ ...s, all }));
}
