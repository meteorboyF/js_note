// A circuit breaker, step by step. tools/viz-checks/breaker.mjs runs the real breaker of module 46 with the same calls and compares.
export function play(def) {
  const { limit, wait } = def; let state = 'closed', failures = 0, openedAt = 0; const steps = [], trace = [], calls = [];
  const push = (say, t, now) => steps.push({ say, t, now, state, failures, openUntil: state === 'open' ? openedAt + wait : null, calls: calls.map((c) => ({ ...c })) });
  push(def.intro, 0, null);
  def.calls.forEach(({ t, up }, i) => {
    const from = state; let result;
    if (state === 'open' && t - openedAt < wait) {
      result = 'refused'; calls.push({ t, result }); push(`${t} ms, call ${i + 1}: the circuit is open, so the breaker refuses at once. The service is not called.`, t, 'open');
    } else {
      if (state === 'open') { state = 'half-open'; push(`${t} ms, call ${i + 1}: the wait time of ${wait} ms is over. This one call may go through as a test.`, t, 'half-open'); }
      const trial = state === 'half-open'; result = up ? 'ok' : 'failed'; calls.push({ t, result });
      if (up) { const had = failures; failures = 0; state = 'closed'; push(trial ? 'The test worked. The circuit closes, and all calls go through again.' : `${t} ms, call ${i + 1}: the service answers.` + (had ? ' A success sets the counter back to 0.' : ''), t, 'closed'); }
      else if (trial) { state = 'open'; openedAt = t; push('The test failed. The circuit opens again, and a new wait time begins.', t, 'open'); }
      else { failures++; if (failures >= limit) { state = 'open'; openedAt = t; push(`${t} ms, call ${i + 1}: the service fails for the ${['', 'first', 'second', 'third', 'fourth'][failures]} time in a row. That is the limit, so the circuit opens.`, t, 'open'); } else push(`${t} ms, call ${i + 1}: the service fails. The breaker counts ${failures} of ${limit}, and the caller gets the error.`, t, 'closed'); }
    }
    trace.push([t, result, from, state]);
  });
  steps.at(-1).say += ' ' + def.end; return { steps, trace };
}
