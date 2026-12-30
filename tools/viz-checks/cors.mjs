// Sends the requests of the view in real Chrome, between two real origins (two ports of 127.0.0.1), and compares:
// was there a preflight, did the real request arrive, did it carry the cookie, could the page read the answer.
import { createServer } from 'node:http';
import { METHODS, HEADERS, CREDENTIALS, ALLOW_ORIGIN, ALLOW_METHODS, ALLOW_HEADERS, ALLOW_CREDENTIALS, METHOD_LIST, HEADER_LIST, decide } from '../../engine/viz/corsmodel.js';
export default async function ({ chrome, ok, J }) {
  const seen = new Map(); let pageOrigin;
  const listen = () => new Promise((r) => { const s = createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), n = u.searchParams.get('n');
    if (!n) { res.writeHead(200, { 'content-type': 'text/html', 'set-cookie': 'sid=1; Path=/' }); return res.end('<!doctype html><title>x</title>'); }
    const [o, m, h, c] = u.searchParams.get('a').split('.'), head = { 'cache-control': 'no-store' }, log = seen.get(n) ?? seen.set(n, { preflight: false, sent: false, cookie: false }).get(n);
    if (o !== 'none') head['access-control-allow-origin'] = { exact: pageOrigin, star: '*', other: 'https://other.example' }[o];
    if (c === 'true') head['access-control-allow-credentials'] = 'true';
    if (req.method === 'OPTIONS') { log.preflight = true; log.asked = [req.headers['access-control-request-method'], req.headers['access-control-request-headers'] ?? null, req.headers.cookie ?? null]; if (m !== 'none') head['access-control-allow-methods'] = m === 'star' ? '*' : METHOD_LIST; if (h !== 'none') head['access-control-allow-headers'] = h === 'star' ? '*' : HEADER_LIST; res.writeHead(204, head); return res.end(); }
    log.sent = true; log.cookie = /sid=1/.test(req.headers.cookie ?? ''); res.writeHead(200, head); res.end(req.method === 'HEAD' ? undefined : 'ok');
  }); s.keepAliveTimeout = 60000; s.listen(0, '127.0.0.1', () => r(s)); });
  const [a, b] = await Promise.all([listen(), listen()]); pageOrigin = `http://127.0.0.1:${a.address().port}`; const other = `http://127.0.0.1:${b.address().port}`;
  const cases = [], w = (x) => (x === '*' ? 'star' : x);
  for (const method of METHODS) for (const header of Object.keys(HEADERS)) for (const credentials of CREDENTIALS) {
    for (const allowOrigin of ALLOW_ORIGIN) for (const allowCredentials of ALLOW_CREDENTIALS) for (const allowMethods of ALLOW_METHODS) for (const allowHeaders of ALLOW_HEADERS) {
      const q = { target: 'other', method, header, credentials, allowOrigin, allowMethods, allowHeaders, allowCredentials }; const d = decide(q); if ((!d.badMethod && allowMethods !== 'none') || (!d.badHeader && allowHeaders !== 'none')) continue; // an answer about something that was not asked changes nothing (this was tested once for all cases)
      cases.push(q);
    }
    cases.push({ target: 'same', method, header, credentials, allowOrigin: 'none', allowMethods: 'none', allowHeaders: 'none', allowCredentials: 'none' });
  }
  const p = await chrome.page(pageOrigin + '/');
  try {
    const jobs = cases.map((q, n) => ({ url: `${q.target === 'same' ? pageOrigin : other}/items?n=${n}&a=${[q.allowOrigin, q.allowMethods, q.allowHeaders, q.allowCredentials].map(w).join('.')}`, init: { method: q.method, credentials: q.credentials, headers: HEADERS[q.header] ? { [HEADERS[q.header][0]]: HEADERS[q.header][1] } : {} } }));
    const read = []; for (let i = 0; i < jobs.length; i += 400) read.push(...await p.eval(`(async()=>{const jobs=${J(jobs.slice(i, i + 400))},out=[];let k=0;await Promise.all(Array.from({length:12},async()=>{while(k<jobs.length){const i=k++;out[i]=await fetch(jobs[i].url,jobs[i].init).then(()=>true,(e)=>e instanceof TypeError?false:String(e))}}));return out})()`));
    cases.forEach((q, n) => {
      const d = decide(q), s = seen.get(String(n)) ?? { preflight: false, sent: false, cookie: false }, real = [s.preflight, s.sent, s.cookie, read[n]], model = [d.preflight, d.sent, d.cookie, d.readable];
      ok(J(real) === J(model), `${J(q)}: Chrome [preflight, sent, cookie, readable] ${J(real)} but view ${J(model)}`);
      if (s.asked) ok(J(s.asked) === J([q.method, d.badHeader ? HEADERS[q.header][0].toLowerCase() : null, null]), `${J(q)}: the preflight asked ${J(s.asked)}`);
    });
  } finally { await p.close(); for (const s of [a, b]) { s.closeAllConnections(); s.close(); } }
}
