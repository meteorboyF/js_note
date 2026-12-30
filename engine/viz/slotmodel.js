// Which child goes into which slot? Simplified rules of the DOM standard for direct children, without nested slots.
/** shadow: [{ tag, text } | { slot: name, fallback }], light: [{ tag, slot, text }] */
export function distribute(shadow, light) {
  const used = new Set(), out = shadow.map((n) => {
    if (n.slot === undefined) return { tag: n.tag, text: n.text };
    if (used.has(n.slot)) return { slot: n.slot, kids: [], fallback: n.fallback }; // only the first slot with a name gets children
    used.add(n.slot); return { slot: n.slot, kids: light.filter((c) => (c.slot || '') === n.slot), fallback: n.fallback };
  });
  return { slots: out, lost: light.filter((c) => !used.has(c.slot || '')) };
}
/** Applies the steps one after another and returns the light children after each. */
export const states = (def) => def.steps.reduce((all, s) => [...all, s.run ? s.run(structuredClone(all[all.length - 1])) : all[all.length - 1]], [def.light]).slice(1);
export const lightHTML = (light) => light.map((c) => `<${c.tag}${c.slot ? ` slot="${c.slot}"` : ''}>${c.text}</${c.tag}>`).join('');
export const shadowHTML = (shadow) => shadow.map((n) => (n.slot === undefined ? `<${n.tag}>${n.text}</${n.tag}>` : `<slot${n.slot ? ` name="${n.slot}"` : ''}>${n.fallback || ''}</slot>`)).join('');
