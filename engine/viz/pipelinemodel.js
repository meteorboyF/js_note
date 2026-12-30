// The rendering stages and the steps of one case. Pure data and functions, so Node can import them.
// `event` is the name of the trace event that Chrome writes when it does this work.
export const STAGES = [
  { id: 'style', name: 'Style', event: 'UpdateLayoutTree', ran: 'Style: Chrome finds the elements that this change can affect and works out their final CSS values.', skipped: 'Style is skipped. No CSS value can have changed.' },
  { id: 'layout', name: 'Layout', event: 'Layout', ran: 'Layout: sizes or positions may be different, so Chrome calculates the geometry again.', skipped: 'Layout is skipped. No box changes its size or its place in the layout.' },
  { id: 'paint', name: 'Paint', event: 'Paint', ran: 'Paint: Chrome writes a new list of drawing commands. There are no pixels yet.', skipped: 'Paint is skipped. The old list of drawing commands is still right.' },
  { id: 'raster', name: 'Raster', event: 'RasterTask', ran: 'Raster: drawing commands become pixels, one tile at a time.', skipped: 'Raster is skipped. The pixels of every layer can be used again.' },
  { id: 'composite', name: 'Composite', event: 'Commit', ran: 'Composite: the main thread hands the result to the compositor, which puts the layers together as one picture.', skipped: 'Composite is skipped. There is nothing new to show.' },
];
const list = (s) => (s || '').split(' ').filter(Boolean);
/** What runs: { script: {stage: times}, frame: [stage ids] }. "layout:5" means five times. */
export const plan = (c) => ({ script: Object.fromEntries(list(c.script).map((x) => { const [id, n = 1] = x.split(':'); return [id, +n]; })), frame: list(c.frame) });
/** One step before, one step for each stage, and one at the end. */
export function stepsOf(c) {
  const p = plan(c), forced = Object.keys(p.script), why = c.why || {}, out = [{ c, p, at: null, done: [], say: `This line changes the page. Which stages do you expect? ${c.ask || ''}`.trim() }], done = [];
  if (c.asked) out[0].say = c.asked;
  for (const s of STAGES.filter((x) => p.script[x.id])) {
    const n = p.script[s.id]; done.push('script ' + s.id);
    out.push({ c, p, at: 'script ' + s.id, done: [...done], say: why['script ' + s.id] || `${s.name} runs now, in the middle of your script${n > 1 ? `, ${n} times in total` : ''}. The script waits for the answer.` });
  }
  for (const s of STAGES) {
    const ran = p.frame.includes(s.id); done.push('frame ' + s.id);
    out.push({ c, p, at: 'frame ' + s.id, done: [...done], say: why[s.id] || (!ran && forced.includes(s.id) ? `${s.name} is skipped here, because the script has already forced it.` : ran ? s.ran : s.skipped) });
  }
  out.push({ c, p, at: null, done, say: c.say }); return out;
}
