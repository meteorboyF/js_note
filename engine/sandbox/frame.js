/* Iframe side of the HTML playground. Pasted after common.js in the page head. */
(function () {
  'use strict';
  const sb = __sb, up = window.parent, post = (m) => up.postMessage({ sb: 1, m }, '*');
  let base = 0, htmlAt = 0;
  const self0 = location.href;
  sb.init({ send: post, urls: [self0], hideUrl: 'sb-boot' });
  const htmlLine = (e, own) => (own && htmlAt && (!base || e.lineno <= base) && e.lineno >= htmlAt ? e.lineno - htmlAt + 1 : null);
  addEventListener('error', (e) => {
    if (!(e instanceof ErrorEvent)) return; e.preventDefault();
    const own = e.filename === self0 || e.filename === 'about:srcdoc';
    const n = own && base && e.lineno > base ? e.lineno - base : null;
    if (e.error !== undefined && e.error !== null) sb.uncaught(e.error, false, n, htmlLine(e, own));
    else sb.uncaught(e.message.replace(/^Uncaught /, ''), false, n, htmlLine(e, own));
  });
  addEventListener('unhandledrejection', (e) => { e.preventDefault(); sb.uncaught(e.reason, true); });
  addEventListener('message', (e) => { if (e.source === up && e.data === 'sb-ping') post({ k: 'pong' }); });
  post({ k: 'start' });
  Object.defineProperty(window, '__sbf', { value: {
    html(n) { htmlAt = n; },
    base(n) { base = n; sb.init({ send: post, urls: [self0], hideUrl: 'sb-boot', lineBase: n }); },
    end(tests, source) {
      const go = async () => {
        await new Promise((r) => setTimeout(r, 30));
        if (tests !== null) {
          const { test, hidden, eq, ok, throws, logs, wait } = sb.T;
          try { (0, eval)('(function(test,hidden,eq,ok,throws,logs,wait,source){' + tests + '\n})')(test, hidden, eq, ok, throws, logs, wait, source); } catch (e) { sb.T.list.push({ name: 'Set up tests', fn() { throw e; }, hidden: false }); }
          post({ k: 'tests', results: await sb.T.run() });
        }
        post({ k: 'idle' });
      };
      if (document.readyState === 'complete') go(); else addEventListener('load', go);
    } } });
})();
