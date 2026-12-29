// The CORS rules of the Fetch standard, reduced to the parts that the view shows. Pure: used by the view and by tools/viz-checks/cors.mjs.
export const PAGE = 'https://app.example', OTHER = 'https://api.example';
export const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
export const HEADERS = { none: null, accept: ['Accept', 'text/plain'], text: ['Content-Type', 'text/plain'], json: ['Content-Type', 'application/json'], auth: ['Authorization', 'Bearer abc'], custom: ['X-Trace', '1'] };
export const CREDENTIALS = ['same-origin', 'include', 'omit'];
export const ALLOW_ORIGIN = ['none', 'exact', '*', 'other'], ALLOW_METHODS = ['none', 'list', '*'], ALLOW_HEADERS = ['none', 'list', '*'], ALLOW_CREDENTIALS = ['none', 'true'];
export const METHOD_LIST = 'PUT, PATCH, DELETE', HEADER_LIST = 'content-type, authorization, x-trace';
const SAFE_METHODS = ['GET', 'HEAD', 'POST'], SAFE_TYPES = ['text/plain', 'multipart/form-data', 'application/x-www-form-urlencoded'];
export const unsafeHeader = (h) => !!h && !(h[0] === 'Accept' || (h[0] === 'Content-Type' && SAFE_TYPES.includes(h[1])));
/** q: {target:'same'|'other', method, header, credentials, allowOrigin, allowMethods, allowHeaders, allowCredentials} */
export function decide(q, page = PAGE) {
  const h = HEADERS[q.header], cross = q.target === 'other', include = q.credentials === 'include';
  const cookie = cross ? include : q.credentials !== 'omit';
  if (!cross) return { cross, preflight: false, sent: true, cookie, readable: true, why: 'same' };
  const badMethod = !SAFE_METHODS.includes(q.method), badHeader = unsafeHeader(h), preflight = badMethod || badHeader;
  const origin = { none: null, exact: page, '*': '*', other: 'https://other.example' }[q.allowOrigin];
  const check = () => (origin === null ? 'no-origin' : origin === '*' ? (include ? 'star-credentials' : null) : origin !== page ? 'wrong-origin' : include && q.allowCredentials !== 'true' ? 'no-credentials' : null);
  const base = { cross, preflight, badMethod, badHeader, origin, wildAuth: preflight && q.header === 'auth' && q.allowHeaders === '*' && !include };
  if (preflight) {
    let why = check();
    if (!why && badMethod && q.allowMethods !== 'list' && !(q.allowMethods === '*' && !include)) why = 'method';
    if (!why && badHeader && q.allowHeaders !== 'list' && !(q.allowHeaders === '*' && !include)) why = 'header'; // the standard also says that * does not cover Authorization, but Chrome still accepts it (see wildAuth)
    if (why) return { ...base, sent: false, cookie: false, readable: false, why, at: 'preflight' };
  }
  const why = check(); return { ...base, sent: true, cookie, readable: !why, why: why ?? 'ok', at: 'response' };
}
