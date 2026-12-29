import { h } from '../ui.js';
import { player } from './player.js';
import * as M from './corsmodel.js';
const REASON = {
  'no-origin': () => 'the answer has no Access-Control-Allow-Origin header',
  'wrong-origin': () => 'Access-Control-Allow-Origin names another origin',
  'star-credentials': () => 'the value * is not accepted for a request with credentials: "include"',
  'no-credentials': () => 'a request with credentials: "include" also needs Access-Control-Allow-Credentials: true',
  method: (q) => (q.allowMethods === '*' ? `* does not count as a wildcard when credentials are included, so ${q.method} is not allowed` : `Access-Control-Allow-Methods does not allow ${q.method}`),
  header: (q) => { const n = M.HEADERS[q.header][0]; return q.allowHeaders !== '*' ? `Access-Control-Allow-Headers does not allow ${n}` : `* does not count as a wildcard when credentials are included, so ${n} is not allowed`; },
};
const url = (q) => (q.target === 'same' ? M.PAGE : M.OTHER) + '/items';
function steps(q) {
  const d = M.decide(q), hd = M.HEADERS[q.header], out = [], add = (say, show = {}) => out.push({ say, q, d, pre: 0, real: 0, end: false, ...show }), host = q.target === 'same' ? 'app.example' : 'api.example', cookie = d.cookie ? ' The cookies of this server are sent too.' : ' No cookies are sent.';
  add(`Your page has the origin ${M.PAGE}. It calls fetch for ${url(q)}.`);
  if (!d.cross) {
    add('Scheme, host and port are equal, so this is the same origin. CORS plays no role, whatever the server sends.'); add(`The request goes out.${cookie}`, { real: 1 });
    add('The server answers.', { real: 2 }); add('Allowed: a page can always read answers from its own origin.', { real: 2, end: true }); return out;
  }
  add('The host is different, so this is another origin. Now the browser looks at the method and at the headers that you set.');
  if (d.preflight) {
    const why = [d.badMethod && `the method is ${q.method}`, d.badHeader && `${hd[0]}: ${hd[1]} is not a safelisted header`].filter(Boolean).join(' and ');
    add(`A preflight is needed, because ${why}. The browser asks first with OPTIONS. It never sends cookies with this question.`, { pre: 1 }); add('The server answers the question. Your request has not been sent yet.', { pre: 2 });
    if (!d.sent) { add(`Blocked: ${REASON[d.why](q)}. The real request is never sent, and fetch rejects with a TypeError.`, { pre: 2, end: true }); return out; }
    add(`The answer allows it. Now the real request goes out.${cookie}${d.wildAuth ? ' Careful: by the standard, * does not cover Authorization. Chrome still accepts it, so name the header.' : ''}`, { pre: 2, real: 1 });
  } else add(`No preflight: the method is safelisted${hd ? ', and so is the header' : ', and there are no special headers'}. The request goes out at once.${cookie}`, { real: 1 });
  const pre = d.preflight ? 2 : 0; add(`The server has done its work and answers. Before your code can see the answer, the browser checks its headers.`, { pre, real: 2 });
  add(d.readable ? 'Allowed: the answer names your origin or everyone. fetch fulfils with a Response.' : `Blocked: ${REASON[d.why](q)}. The server has already done the work, but fetch rejects with a TypeError.`, { pre, real: 2, end: true }); return out;
}
const allow = (q, d, preflight) => [d.origin && `Access-Control-Allow-Origin: ${d.origin}`, q.allowCredentials === 'true' && 'Access-Control-Allow-Credentials: true', preflight && q.allowMethods !== 'none' && `Access-Control-Allow-Methods: ${q.allowMethods === 'list' ? M.METHOD_LIST : '*'}`, preflight && q.allowHeaders !== 'none' && `Access-Control-Allow-Headers: ${q.allowHeaders === 'list' ? M.HEADER_LIST : '*'}`].filter(Boolean);
export function cors(def) {
  const q = { target: 'other', method: 'PUT', header: 'json', credentials: 'same-origin', allowOrigin: 'exact', allowMethods: 'list', allowHeaders: 'list', allowCredentials: 'none', ...def.start };
  const code = h('pre', { class: 'cors-code' }), part = (t) => { const req = h('pre', {}), res = h('pre', {}); const title = h('p', { class: 'cors-t' }, t); return { title, req, res, el: h('div', { class: 'cors-x' }, title, h('p', { class: 'cors-dir' }, 'browser → server'), req, h('p', { class: 'cors-dir' }, 'server → browser'), res) }; };
  const pre = part('Preflight'), real = part('Your request'), verdict = h('p', { class: 'cors-v' });
  const put = (el, on, now, text) => { el.textContent = text; el.style.visibility = on ? '' : 'hidden'; el.classList.toggle('cors-now', on && now); }; // the text keeps its place before it appears, so nothing jumps
  const view = { el: h('div', {}, code, h('div', { class: 'cors-two' }, pre.el, real.el), verdict), show(s, i, list) {
    const { d } = s, hd = M.HEADERS[s.q.header], prev = list[i - 1] ?? { pre: 0, real: 0 }, path = '/items HTTP/1.1', host = 'Host: ' + (d.cross ? 'api.example' : 'app.example');
    code.textContent = `fetch("${url(s.q)}", {\n  method: "${s.q.method}",\n${hd ? `  headers: { "${hd[0]}": "${hd[1]}" },\n` : ''}  credentials: "${s.q.credentials}",\n});`;
    put(pre.req, s.pre > 0, prev.pre < 1, !d.preflight ? '' : ['OPTIONS ' + path, host, 'Origin: ' + M.PAGE, 'Access-Control-Request-Method: ' + s.q.method, d.badHeader && 'Access-Control-Request-Headers: ' + hd[0].toLowerCase()].filter(Boolean).join('\n'));
    put(pre.res, s.pre > 1, prev.pre < 2, !d.preflight ? '' : ['HTTP/1.1 204 No Content', ...allow(s.q, d, true)].join('\n'));
    const ownOrigin = d.cross || !['GET', 'HEAD'].includes(s.q.method);
    put(real.req, s.real > 0, prev.real < 1, [`${s.q.method} ${path}`, host, ownOrigin && 'Origin: ' + M.PAGE, hd && hd.join(': '), d.cookie && 'Cookie: session=42'].filter(Boolean).join('\n'));
    put(real.res, s.real > 1, prev.real < 2, ['HTTP/1.1 200 OK', ...(d.cross ? allow(s.q, d, false) : [])].join('\n'));
    pre.title.textContent = d.preflight ? 'Preflight' : 'Preflight: not needed'; real.title.textContent = d.sent ? 'Your request' : s.end ? 'Your request: never sent' : 'Your request'; pre.el.classList.toggle('cors-off', s.pre === 0); real.el.classList.toggle('cors-off', s.real === 0);
    verdict.className = 'cors-v' + (s.end ? (d.readable ? ' cors-ok' : ' cors-bad') : ''); verdict.textContent = s.end ? (d.readable ? 'Your code can read the answer' : 'Blocked by the browser') : 'Not decided yet';
  } };
  const sel = (label, key, opts) => h('label', {}, h('span', {}, label), h('select', { onchange: (e) => { q[key] = e.target.value; p.set(steps({ ...q })); } }, opts.map(([v, t]) => h('option', { value: v, selected: q[key] === v }, t ?? v)))), same = (l) => l.map((v) => [v]);
  const controls = h('div', { class: 'cors-ctl' }, h('fieldset', {}, h('legend', {}, 'Your request'), h('div', { class: 'row ctl' },
    sel('Goes to', 'target', [['other', 'another origin'], ['same', 'the same origin']]), sel('Method', 'method', same(M.METHODS)), sel('Header', 'header', Object.entries(M.HEADERS).map(([k, v]) => [k, v ? v.join(': ') : 'no own header'])), sel('credentials', 'credentials', same(M.CREDENTIALS)))),
  h('fieldset', {}, h('legend', {}, 'What the server allows'), h('div', { class: 'row ctl' },
    sel('Allow-Origin', 'allowOrigin', [['none', 'not sent'], ['exact', 'your origin'], ['*'], ['other', 'another site']]), sel('Allow-Methods', 'allowMethods', [['none', 'not sent'], ['list', M.METHOD_LIST], ['*']]), sel('Allow-Headers', 'allowHeaders', [['none', 'not sent'], ['list', 'all three, by name'], ['*']]), sel('Allow-Credentials', 'allowCredentials', [['none', 'not sent'], ['true']]))));
  const p = player({ title: def.title, note: def.note, steps: steps({ ...q }), view, controls }); return p.el;
}
export const css = `.cors-ctl{display:grid;gap:.6rem;margin:.8rem 0}.cors-ctl fieldset{border:1px solid var(--line);border-radius:6px;margin:0;padding:.3rem .8rem .7rem;min-width:0}.cors-ctl .ctl{margin:.3rem 0 0}.cors-ctl legend{font-size:.875rem;font-weight:600;padding:0 .3rem}.cors-code{background:var(--panel);border-radius:6px;padding:.6rem .8rem;margin:0 0 .8rem;overflow-x:auto;font:.8125rem/1.6 var(--mono);min-height:9.2em}.cors-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem}.cors-x{border:1px solid var(--line);border-radius:6px;padding:.5rem .8rem .7rem;min-width:0}.cors-t{margin:0;font-weight:600}.cors-dir{margin:.3rem 0 .1rem;font-size:.8125rem;color:var(--dim)}.cors-x pre{margin:0;padding:.4rem .5rem;border-radius:4px;font:.8125rem/1.6 var(--mono);white-space:pre-wrap;overflow-wrap:anywhere;min-height:9.6em}.cors-x pre.cors-now{background:var(--now-soft);box-shadow:inset 3px 0 var(--now)}.cors-off .cors-t{color:var(--dim)}.cors-v{margin:.8rem 0 0;font-weight:600;color:var(--dim)}.cors-v.cors-ok{color:var(--ok)}.cors-v.cors-bad{color:var(--bad)}@media(max-width:600px){.cors-two{grid-template-columns:minmax(0,1fr)}.cors-x pre{min-height:4.8em}.cors-ctl .ctl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end}.cors-ctl .ctl select{width:100%;padding-left:.5rem;padding-right:0;text-overflow:ellipsis}.cors-ctl .ctl label{font-size:.875rem}.cors-code{overflow-x:visible;white-space:pre-wrap;overflow-wrap:anywhere}}`;
