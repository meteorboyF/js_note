// Steps of the Set methods. The order of the result follows the standard; which set is walked is simplified for difference and isSupersetOf.
export const OPS = ['union', 'intersection', 'difference', 'symmetricDifference', 'isSubsetOf', 'isSupersetOf', 'isDisjointFrom'];
const show = (x) => JSON.stringify(x);
export function setSteps(A, B, op) {
  const steps = [], out = []; let answer = null;
  const add = (from, i, say) => steps.push({ from, i, out: [...out], answer, say });
  const walk = (from, list, f) => { for (let i = 0; i < list.length; i++) if (f(list[i], i) === false) return false; return true; };
  add(null, -1, `Next: a.${op}(b). What will come out?`);
  if (op === 'union') {
    walk('a', A, (x, i) => { out.push(x); add('a', i, `Copy ${show(x)} from a.`); });
    walk('b', B, (x, i) => { const had = A.includes(x); if (!had) out.push(x); add('b', i, had ? `${show(x)} is already in the result. A Set holds each value once.` : `${show(x)} is new, so it goes to the end.`); });
  } else if (op === 'intersection') {
    const small = A.length <= B.length, [n, list, m, other] = small ? ['a', A, 'b', B] : ['b', B, 'a', A];
    walk(n, list, (x, i) => { const hit = other.includes(x); if (hit) out.push(x); add(n, i, `${i ? '' : `${small ? 'a is not larger, so we walk through a' : 'b is smaller, so we walk through b'}. `}${m}.has(${show(x)}) is ${hit}. ${hit ? 'Keep it.' : 'Leave it out.'}`); });
  } else if (op === 'difference') walk('a', A, (x, i) => { const hit = B.includes(x); if (!hit) out.push(x); add('a', i, `b.has(${show(x)}) is ${hit}. ${hit ? 'Leave it out.' : 'Keep it.'}`); });
  else if (op === 'symmetricDifference') {
    walk('a', A, (x, i) => { const hit = B.includes(x); if (!hit) out.push(x); add('a', i, hit ? `${show(x)} is in both sets. Leave it out.` : `${show(x)} is only in a. Keep it.`); });
    walk('b', B, (x, i) => { const hit = A.includes(x); if (!hit) out.push(x); add('b', i, hit ? `${show(x)} is in both sets. Leave it out.` : `${show(x)} is only in b. Keep it.`); });
  } else {
    const [n, list, m, other, want] = op === 'isSubsetOf' ? ['a', A, 'b', B, true] : op === 'isSupersetOf' ? ['b', B, 'a', A, true] : ['a', A, 'b', B, false], sizes = op !== 'isDisjointFrom' && list.length > other.length;
    if (sizes) answer = false, add(null, -1, `${n} has more values than ${m}, so the answer is already false.`);
    else if (walk(n, list, (x, i) => { const hit = other.includes(x), good = hit === want; if (!good) answer = false; add(n, i, `${m}.has(${show(x)}) is ${hit}. ${good ? 'Continue.' : 'One such value is enough: the answer is false.'}`); return good; })) answer = true, add(null, -1, 'Every value passed the test. The answer is true.');
  }
  const result = answer ?? out; if (answer === null) add(null, -1, out.length ? 'Finished. The result is a new Set. a and b did not change.' : 'Finished. The result is a new, empty Set. a and b did not change.');
  return { steps, result };
}
