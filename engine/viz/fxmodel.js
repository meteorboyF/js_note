// A small model of jQuery's effect queue ("fx") for one element with linear animations of left (px) and opacity.
// tools/viz-checks/fxqueue.mjs runs the same code with real jQuery and a controlled clock and compares every step.
export const START = { left: 0, opacity: 1 };
/** One line of a case: { code, ops: [[name, ...args], ...], at } . at: the code runs later, inside setTimeout. */
export function simulate(lines) {
  const s = { ...START }, log = [], steps = []; let q = [], run = null, t = 0;
  const r = (n) => Math.round(n * 1000) / 1000;
  const start = () => { // take the next item of the queue
    run = null; const it = q[0]; if (!it) return;
    if (it.kind === 'animate') run = { it, from: { ...s }, t0: t, end: t + it.ms };
    else if (it.kind === 'delay') run = { it, t0: t, end: t + it.ms };
    else { run = { it, t0: t, end: Infinity }; if (it.css) Object.assign(s, it.css); if (it.log) log.push(it.log); if (it.next !== false) next(); }
  };
  const next = () => { q.shift(); start(); };
  const add = (it) => { q.push(it); if (q.length === 1) start(); };
  const move = () => { if (run?.it.kind === 'animate') for (const k in run.it.to) s[k] = r(run.from[k] + (run.it.to[k] - run.from[k]) * Math.min(1, (t - run.t0) / run.it.ms)); };
  const jump = (it) => { if (it.kind === 'animate') { Object.assign(s, it.to); if (it.log) log.push(it.log); } };
  const OPS = {
    animate(to, ms, note) { const busy = q.length > 0; add({ kind: 'animate', to, ms, log: note, label: Object.entries(to).map(([k, v]) => `${k} to ${v}`).join(', ') }); return busy ? 'The queue is busy, so this animation waits.' : 'The queue was empty, so the animation started at once. The code does not wait for it.'; },
    delay(ms) { const busy = q.length > 0; add({ kind: 'delay', ms, label: `delay ${ms}` }); return busy ? 'The delay is an item in the queue, like an animation.' : 'The delay started.'; },
    queue(o) { const busy = q.length > 0; add({ kind: 'fn', ...o, label: 'function' }); return busy ? 'The function waits in the queue too.' : 'The queue was empty, so the function ran at once.'; },
    log(text) { log.push(text); return 'The console shows a line already, although no animation is complete.'; },
    css(o) { Object.assign(s, o); return 'css() is not an effect. It ran at once and did not wait for the queue.'; },
    stop(clear, end) {
      const had = run; if (!had) return 'Nothing was running, so nothing changed.'; if (clear) q = [q[0]];
      if (had.it.kind === 'animate' && end) jump(had.it); next();
      return end ? `The running animation jumped to its end.${clear ? ' The waiting items were deleted.' : ''}` : clear ? 'The animation stopped where it was, and the waiting items were deleted.' : `The animation stopped where it was.${run ? ' The next item started at once.' : ''}`;
    },
    finish() { const all = q; q = []; run = null; all.forEach(jump); return 'Every animation jumped to its end, and the queue is empty.'; },
  };
  const snap = (line, say) => steps.push({ line, t, left: s.left, opacity: s.opacity, log: [...log], queue: q.map((it, i) => ({ label: it.label, on: i === 0, part: i === 0 && run && run.end !== Infinity ? r((t - run.t0) / (run.end - run.t0)) : 0 })), say });
  const now = lines.map((l, i) => ({ ...l, n: i + 1 })), later = now.filter((l) => l.at).sort((a, b) => a.at - b.at);
  let say = 'The box is at the start, and its effect queue is empty.';
  for (const l of now) { snap(l.n, say); say = l.at ? `The browser will run this code after ${l.at} ms. Nothing has changed yet.` : l.ops.map(([k, ...a]) => OPS[k](...a)).join(' '); }
  snap(null, say + ' The script has ended. Now time passes.');
  for (let guard = 0; guard < 40; guard++) {
    const l = later[0], end = run ? run.end : Infinity, half = run && run.it.kind === 'animate' && t === run.t0 ? run.t0 + run.it.ms / 2 : Infinity, to = Math.min(l ? l.at : Infinity, end, half);
    if (to === Infinity) break; t = to; move();
    if (t === end) { const it = run.it, n = q.length; if (it.log) log.push(it.log); next(); const what = it.kind === 'delay' ? 'The delay is over.' : `The animation "${it.label}" is complete.`, went = n - 1 - q.length; if (!(l && l.at === t)) snap(null, `${what} ${went > 0 ? 'The function ran. ' : ''}${q.length ? (run?.it.kind === 'fn' ? 'The function runs, and jQuery waits until it says that it is finished.' : 'The next item starts.') : 'The queue is empty.'}`); }
    else if (!(l && l.at === t)) snap(null, 'The animation is half done.');
    if (l && l.at === t) { later.shift(); snap(l.n, `${t} ms have passed. The timer fires, and this line runs next.`); snap(null, l.ops.map(([k, ...a]) => OPS[k](...a)).join(' ')); }
  }
  steps[steps.length - 1].say += run?.end === Infinity ? ' Nothing calls next(), so the queue is stuck here for ever.' : ' Nothing more will happen.';
  return steps;
}
