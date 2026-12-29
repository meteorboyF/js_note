// What a string is made of. Pure: the check script compares these counts with a real browser.
const hex = (n, w = 4) => n.toString(16).toUpperCase().padStart(w, '0');
export function dissect(s) {
  const graphemes = typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : [...s];
  const rows = graphemes.map((g) => ({ g, points: [...g].map((c) => ({ c, u: 'U+' + hex(c.codePointAt(0)), units: Array.from({ length: c.length }, (_, i) => hex(c.charCodeAt(i))), bytes: [...new TextEncoder().encode(c)].map((b) => hex(b, 2)) })) }));
  return { rows, counts: { graphemes: graphemes.length, points: [...s].length, units: s.length, bytes: new TextEncoder().encode(s).length } };
}
