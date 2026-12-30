// Lets the files of a playground page import each other ("=== file a.js" parts). Pure: also used by Node.
// Each file becomes a data: URL. A data: URL has no folder, so "./b.js" inside a file cannot be resolved by the browser.
// So these specifiers get a private prefix, and an import map in the page connects the prefix to the data: URLs. This also works for circular imports.
import * as acorn from '../vendor/acorn/acorn-8.19.2.mjs';
export const PRE = 'sb-file:/';
const TYPES = { json: 'application/json', css: 'text/css', txt: 'text/plain' };
const resolve = (spec, from) => (/^(\.{0,2}\/)/.test(spec) ? decodeURIComponent(new URL(spec, 'http://x/' + from).pathname.slice(1)) : null);
/** Rewrite static imports, re-exports and import("literal") that name one of the files. Line numbers stay the same. */
export function rewriteImports(code, from, files) {
  let ast; for (const sourceType of ['module', 'script']) try { ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType }); break; } catch { /* the browser reports it */ }
  if (!ast) return code; const at = [];
  (function walk(n) {
    if (/^(ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration|ImportExpression)$/.test(n.type) && typeof n.source?.value === 'string') { const f = resolve(n.source.value, from); if (f !== null && f in files) at.push([n.source.start, n.source.end, JSON.stringify(PRE + f)]); }
    for (const v of Object.values(n)) for (const k of Array.isArray(v) ? v : [v]) if (k && typeof k.type === 'string') walk(k);
  })(ast);
  for (const [a, b, s] of at.sort((x, y) => y[0] - x[0])) code = code.slice(0, a) + s + code.slice(b); return code;
}
/** Returns {urls: {name: dataURL}, html (without its own import map), map (one-line script tag), clean(text)}. */
export function linkFiles(files, html, guard = (c) => c) {
  const urls = {}, imports = {};
  for (const [name, text] of Object.entries(files)) {
    const type = TYPES[name.split('.').pop()] ?? 'text/javascript';
    urls[name] = `data:${type};charset=utf-8,${encodeURIComponent(type === 'text/javascript' ? guard(rewriteImports(text, name, files)) : text)}`;
    imports['./' + name] = imports[PRE + name] = urls[name];
  }
  const extra = {}; // the page may have its own import map: its targets can be files too
  html = html.replace(/<script\b[^>]*\btype=(["']?)importmap\1[^>]*>([\s\S]*?)<\/script>/i, (m, q, json) => {
    let own; try { own = JSON.parse(json); } catch { return m; }
    const swap = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, urls[resolve(v, '')] ?? v]));
    Object.assign(imports, swap(own.imports)); if (own.scopes) extra.scopes = Object.fromEntries(Object.entries(own.scopes).map(([k, v]) => [k, swap(v)]));
    return '\n'.repeat(m.split('\n').length - 1);
  });
  const map = Object.keys(files).length ? `<script type="importmap">${JSON.stringify({ imports, ...extra }).replace(/</g, '\\u003c')}</script>` : '';
  const clean = (t) => { for (const [n, u] of Object.entries(urls)) t = t.split(u).join(n); return t.split(PRE).join('./'); };
  return { urls, html, map, clean };
}
