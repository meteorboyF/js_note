// Which listeners run for one event, in which order, following the dispatch steps of the DOM standard.
// Pure logic: tools/viz-checks/propagation.mjs compares every combination with a real page.
// o: { boxes: outer to inner, target, capture, bubbles, stop: id of the listener that stops the event, how: method name }
export const listeners = (o) => o.boxes.flatMap((box) => [
  { id: box + 'A', box, capture: false }, { id: box + 'B', box, capture: false },
  ...(o.capture ? [{ id: box + 'Capture', box, capture: true }] : []),
]);
export const typeOf = (o) => (o.bubbles ? 'click' : 'ping');
export const codeOf = (o, l) => `${l.box}.addEventListener("${typeOf(o)}", ${l.id}${l.capture ? ', { capture: true }' : ''});`;
export const PHASES = { 1: 'capturing', 2: 'at target', 3: 'bubbling' };
export function simulate(o) {
  const all = listeners(o), path = o.boxes.slice(0, o.boxes.indexOf(o.target) + 1), runs = []; let stopped = false;
  const visit = (box, capture) => {
    if (stopped) return; // the flag is read once for each element, not for each listener
    for (const l of all.filter((x) => x.box === box && x.capture === capture)) {
      runs.push({ ...l, phase: box === o.target ? 2 : capture ? 1 : 3 });
      if (l.id === o.stop) { stopped = true; if (o.how === 'stopImmediatePropagation') return; }
    }
  };
  path.forEach((b) => visit(b, true));
  [...path].reverse().forEach((b) => { if (o.bubbles || b === o.target) visit(b, false); });
  const ran = new Set(runs.map((r) => r.id));
  return { all, path, runs, stopped, skipped: all.filter((l) => path.includes(l.box) && !ran.has(l.id)) };
}
