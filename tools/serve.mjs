// Tiny static server that mimics GitHub Pages: the site lives under /js_note/.
// Usage: node tools/serve.mjs [port]     Also serves /__slow/ for the script-loading check.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8', '.svg': 'image/svg+xml' };
export function serve(port = 0, extra = null) {
  const srv = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (extra && (await extra(u, req, res))) return;
    if (u.pathname === '/') { res.writeHead(302, { location: '/js_note/' }); return res.end(); }
    let p = normalize(decodeURIComponent(u.pathname));
    if (!p.startsWith('/js_note/') || p.includes('..') || p.includes('/.')) { res.writeHead(404); return res.end('Not found'); }
    p = join(ROOT, p.slice('/js_note/'.length)); if (p.endsWith('/')) p += 'index.html';
    try { if (!(await stat(p)).isFile()) throw 0; let b = await readFile(p); if (process.env.DRAFT && p.endsWith('content/index.js')) b = process.env.DRAFT.split(' ').reduce((t, id) => t.replace(new RegExp(`(\\['${id}', '[^']+')\\]`), '$1, 1]'), String(b)); /* draft modules open too */ res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(b); }
    catch { res.writeHead(404); res.end('Not found'); }
  });
  return new Promise((r) => srv.listen(port, '127.0.0.1', () => r({ srv, port: srv.address().port, base: `http://127.0.0.1:${srv.address().port}/js_note/`, close: () => { srv.closeAllConnections(); srv.close(); } })));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = await serve(+process.argv[2] || 8080); console.log('Open ' + s.base.replace('127.0.0.1', 'localhost')); }
