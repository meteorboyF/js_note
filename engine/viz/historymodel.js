// The joint session history of one page, for pushState, replaceState, fragment links and traversal inside one document. Pure: also used by tools/viz-checks/historystack.mjs.
export const start = (url) => ({ entries: [{ url, state: null }], index: 0, events: [], done: true });
const noHash = (u) => u.split('#')[0];
/** op: {op:'push'|'replace', url, state} | {op:'hash', url} | {op:'go', n} */
export function apply(s, o) {
  const entries = s.entries.map((e) => ({ ...e })), now = entries[s.index];
  if (o.op === 'replace') { entries[s.index] = { url: o.url, state: o.state }; return { entries, index: s.index, events: [], done: true }; }
  if (o.op === 'push') return { entries: [...entries.slice(0, s.index + 1), { url: o.url, state: o.state }], index: s.index + 1, events: [], done: true };
  if (o.op === 'hash') { const url = noHash(now.url) + o.url, same = url === now.url; const list = same ? entries.map((e, i) => (i === s.index ? { url, state: null } : e)) : [...entries.slice(0, s.index + 1), { url, state: null }]; return { entries: list, index: same ? s.index : s.index + 1, events: same ? ['popstate'] : ['popstate', 'hashchange'], done: true }; }
  const to = s.index + o.n; if (to < 0 || to >= entries.length) return { entries, index: s.index, events: [], done: false };
  return { entries, index: to, events: ['popstate', ...(noHash(entries[to].url) === noHash(now.url) && entries[to].url !== now.url ? ['hashchange'] : [])], done: true };
}
export const code = (o) => (o.op === 'go' ? (o.n === -1 ? 'history.back();' : o.n === 1 ? 'history.forward();' : `history.go(${o.n});`) : o.op === 'hash' ? `click on <a href="${o.url}">` : `history.${o.op}State(${JSON.stringify(o.state).replace(/"(\w+)":/g, ' $1: ').replace('}', ' }')}, "", "${o.url}");`);
