// Follows a jQuery chain on a separate document with plain DOM code. After each call it notes the current set, the older sets and the tree.
// tools/viz-checks/jqset.mjs runs the same chain with real jQuery and compares all three.
export function tree(node) { // must stay self-contained: it is also pasted into the test page
  return { id: node.id, tag: node.localName, cls: node.getAttribute('class') || '', text: [...node.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(''), kids: [...node.children].map(tree) };
}
export function chain(def, doc) {
  doc.body.innerHTML = def.html; let set = [], old = []; const root = doc.body.firstElementChild;
  const take = () => ({ tree: tree(root), set: set.map((e) => e.id), old: old.map((s) => s.map((e) => e.id)) }), out = [take()];
  for (const s of def.steps) {
    if (!s.code) continue;
    if (s.pop) set = old.pop() || []; else { const next = s.run(set, doc); if (next) { if (out.length > 1) old.push(set); set = next; } }
    out.push(take());
  }
  return out;
}
