/* Worker side of the JS playground. Appended after common.js in one blob. */
(function () {
  'use strict';
  const sb = __sb, W = self;
  const nSetTimeout = W.setTimeout.bind(W), nClear = W.clearTimeout.bind(W), nSetInterval = W.setInterval.bind(W), nClearI = W.clearInterval.bind(W);
  const pending = new Set(); let port, done = false, extraWait = 0;
  const post = (m) => port.postMessage(m);
  W.setTimeout = function setTimeout(fn, ms, ...a) {
    const id = nSetTimeout(() => { pending.delete(id); try { typeof fn === 'function' ? fn.apply(W, a) : (0, eval)(String(fn)); } finally { settle(); } }, ms);
    pending.add(id); return id;
  };
  W.setInterval = function setInterval(fn, ms, ...a) { const id = nSetInterval(() => fn.apply(W, a), ms); pending.add(id); return id; };
  W.clearTimeout = function clearTimeout(id) { pending.delete(id); nClear(id); settle(); };
  W.clearInterval = function clearInterval(id) { pending.delete(id); nClearI(id); settle(); };
  // A worker that the example starts counts as "still running" until it is terminated or has been silent for 1.5 s.
  if (W.Worker) { const Native = W.Worker; W.Worker = class Worker extends Native {
    #quiet; #live = () => { nClear(this.#quiet); pending.add(this); this.#quiet = nSetTimeout(() => this.#end(), 1500); }; #end() { nClear(this.#quiet); pending.delete(this); settle(); }
    constructor(...a) { super(...a); this.#live(); super.addEventListener('message', this.#live); super.addEventListener('error', this.#live); }
    terminate() { super.terminate(); this.#end(); }
  }; }
  let ready = false, checking = false;
  const settle = () => { // finished once no timer is pending for a few turns
    if (!ready || checking || done) return; checking = true;
    let turns = 0; const look = () => {
      if (pending.size) { checking = false; return; }
      if (++turns < 3) return nSetTimeout(look, turns === 2 ? extraWait : 0);
      done = true; post({ k: 'done' });
    }; nSetTimeout(look, 0);
  };
  W.addEventListener('error', (e) => { e.preventDefault(); if (e.error !== undefined && e.error !== null) sb.uncaught(e.error, false, e.lineno); else sb.uncaught(e.message, false, e.lineno); });
  W.addEventListener('unhandledrejection', (e) => { e.preventDefault(); sb.uncaught(e.reason, true); });
  W.addEventListener('message', async (ev) => {
    const { code, tests, mode, wait, traced } = ev.data; port = ev.ports[0];
    port.onmessage = () => post({ k: 'pong' });
    extraWait = wait || 0;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    sb.init({ send: post, urls: [url], hideUrl: W.location.href });
    sb.T.source = code; sb.trace.mem = traced === 'mem'; let sent = false; sb.trace.full = () => { sent = true; post({ k: 'trace', data: sb.traceData, cut: true }); };
    post({ k: 'start' });
    let failed = false;
    try { if (mode === 'module') await import(url); else W.importScripts(url); } catch (e) { failed = true; sb.uncaught(e, false); }
    post({ k: 'sync-done' });
    if (traced && !sent) post({ k: 'trace', data: sb.traceData });
    if (tests) {
      if (failed) { post({ k: 'tests', results: null }); done = true; return post({ k: 'done' }); }
      const { test, hidden, eq, ok, throws, logs, wait: sleep } = sb.T;
      const src = '(function(test,hidden,eq,ok,throws,logs,wait,source){' + tests + '\n})';
      try { (0, eval)(src)(test, hidden, eq, ok, throws, logs, sleep, code); } catch (e) { sb.T.list.push({ name: 'Set up tests', fn() { throw e; }, hidden: false }); }
      post({ k: 'tests', results: await sb.T.run() });
      done = true; return post({ k: 'done' });
    }
    ready = true; settle();
  }, { once: true });
})();
