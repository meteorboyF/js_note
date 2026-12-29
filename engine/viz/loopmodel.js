// The event loop as plain data. A step is [line or null, sentence, ...changes since the last step].
// Changes: "call f", "ret", "web T", "task T" (T leaves the web API list), "micro M", "raf R", "run X" (the first entry of its queue),
// "log text", "dom text", "paint", "pause f" (an async function waits), "resume f" (its microtask continues it), "wait".
// It throws if a step breaks a rule of the loop, so a wrong picture cannot be shown.
export const PHASES = { task: 'Run one task', micro: 'Empty the microtask queue', render: 'Render, if a frame is due', wait: 'Wait' };
export function play(steps, { dom = null } = {}) {
  let s = { phase: 'task', stack: ['script'], web: [], tasks: [], micro: [], raf: [], paused: [], out: [], dom, screen: dom };
  const list = [];
  steps.forEach(([line, say, ...ops], n) => {
    s = structuredClone(s);
    const bad = (m) => { throw new Error(`Step ${n + 1}: ${m}`); }, need = (c, m) => c || bad(m);
    const take = (q, x) => { need(s[q].includes(x), `"${x}" is not in ${q}`); s[q].splice(s[q].indexOf(x), 1); };
    const free = () => { need(!s.stack.length, 'the call stack is not empty'); };
    for (const op of ops) {
      const [, k, x] = /^(\w+) ?([\s\S]*)$/.exec(op);
      if (k === 'call') s.stack.push(x);
      else if (k === 'ret') { need(s.stack.length, 'nothing to return from'); s.stack.pop(); }
      else if (k === 'web') s.web.push(x);
      else if (k === 'task') { if (s.web.includes(x)) take('web', x); s.tasks.push(x); }
      else if (k === 'cancel') take('web', x);
      else if (k === 'micro' || k === 'raf') s[k].push(x);
      else if (k === 'run') {
        free(); const q = ['micro', 'raf', 'tasks'].find((y) => s[y][0] === x); need(q, `"${x}" is not first in any queue`);
        if (q !== 'micro') need(!s.micro.length, 'microtasks must run first');
        s[q].shift(); s.stack.push(x); s.phase = q === 'tasks' ? 'task' : q === 'raf' ? 'render' : 'micro';
      } else if (k === 'pause') { need(s.stack.at(-1) === x, `${x} is not running`); s.stack.pop(); s.paused.push(x); }
      else if (k === 'resume') { free(); need(s.micro[0] === `continue ${x}`, `"continue ${x}" is not the first microtask`); s.micro.shift(); take('paused', x); s.stack.push(x); s.phase = 'micro'; }
      else if (k === 'log') s.out.push(x);
      else if (k === 'dom') s.dom = x;
      else if (k === 'paint') { free(); need(!s.micro.length, 'microtasks must run before painting'); s.screen = s.dom; s.phase = 'render'; }
      else if (k === 'wait') { free(); need(!s.micro.length && !s.tasks.length, 'there is still work in a queue'); s.phase = 'wait'; }
      else bad('unknown change ' + op);
    }
    list.push({ ...s, line, say });
  });
  return list;
}
