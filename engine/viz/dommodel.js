// Runs the steps of a DOM demo on a separate document and takes a picture of the tree after each one.
// The check script runs the shown code in a real page and compares both with outline().
export function outline(node) { // must stay self-contained: it is also pasted into the test page
  if (node.nodeType === 3) return node.data.trim() ? JSON.stringify(node.data) : '';
  const name = node.nodeType === 11 ? '#fragment' : node.localName;
  const attrs = node.attributes ? [...node.attributes].map((a) => ' ' + a.name + '=' + JSON.stringify(a.value)).join('') : '';
  return '<' + name + attrs + '>[' + [...node.childNodes].map(outline).filter(Boolean).join(',') + ']';
}
export function pictures(def, doc) {
  doc.body.innerHTML = def.html;
  const v = {}, ids = new WeakMap(); let next = 1;
  const isNode = (x) => x && typeof x === 'object' && 'nodeType' in x;
  const snap = (n) => {
    if (n.nodeType === 3 && !n.data.trim()) return null;
    if (!ids.has(n)) ids.set(n, next++);
    const names = Object.keys(v).filter((k) => v[k] === n);
    if (n.nodeType === 3) return { id: ids.get(n), text: n.data, names };
    return { id: ids.get(n), tag: n.nodeType === 11 ? 'fragment' : n.localName, attrs: [...(n.attributes || [])].map((a) => [a.name, a.value]), names, kids: [...n.childNodes].map(snap).filter(Boolean) };
  };
  const take = () => {
    const loose = [...new Set(Object.values(v).filter((x) => isNode(x) && !doc.body.contains(x)).map((x) => { while (x.parentNode) x = x.parentNode; return x; }))];
    return { tree: [...doc.body.childNodes].map(snap).filter(Boolean), loose: loose.map(snap),
      info: Object.entries(v).filter(([, x]) => !isNode(x)).map(([k, x]) => [k, x && typeof x === 'object' && 'length' in x ? `${x.length} item${x.length === 1 ? '' : 's'}` : JSON.stringify(x)]),
      body: outline(doc.body), vars: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, isNode(x) ? outline(x) : x && typeof x === 'object' ? x.length : x])) };
  };
  const out = [take()];
  for (const s of def.steps) if (s.run) { s.run(doc, v); out.push(take()); }
  return out;
}
