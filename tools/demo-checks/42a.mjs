import { demoPages, sameCode } from './demo-pages.mjs';
export default async function ({ id, chrome, ok }) {
  await sameCode({ id, ok, example: 'memory-storage', mark: 'storage' });
  await demoPages({ chrome, ok, dir: 'content/demos/42a-storage/', files: ['index.html', 'cookies.html', 'indexeddb.html', 'cache.html'],
    left: `return [...Object.keys(localStorage),...Object.keys(sessionStorage),...document.cookie.split('; '),...(await indexedDB.databases()).map(d=>d.name),...await caches.keys()].filter(k=>/jsnote.demo/.test(k))` });
}
