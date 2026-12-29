// Runs each method for real, on a copy, and reports whether the original changed.
export const show = (v) => (typeof v === 'string' ? `"${v}"` : Array.isArray(v) ? `[${v.map(show).join(', ')}]` : String(v));
export function runCase(def, c) {
  const a = structuredClone(c.start ?? def.start), before = [...a], result = c.fn(a);
  return { before, after: [...a], result, same: result === a, changed: a.length !== before.length || a.some((x, i) => !Object.is(x, before[i]) && show(x) !== show(before[i])) };
}
