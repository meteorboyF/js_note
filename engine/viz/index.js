// Loads a visualiser definition from content/NN.viz.js and mounts it when it scrolls near.
import { h } from '../ui.js';
const TYPES = { arraylab: () => import('./arraylab.js').then((m) => m.arraylab), float: () => import('./float.js').then((m) => m.float), text: () => import('./text.js').then((m) => m.text), expression: () => import('./expression.js').then((m) => m.expression), memory: () => import('./stepper.js').then((m) => m.stepper), stepper: () => import('./stepper.js').then((m) => m.stepper), scriptload: () => import('./scriptload.js').then((m) => m.scriptload) };
export const vizDefs = (mod) => import(`../../content/${mod}.viz.js`).then((m) => m.default);
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target._go(); } }), { rootMargin: '300px' });
export function mountViz(mod, id) {
  const box = h('div', { class: 'viz-slot', id: 'viz-' + id }, h('p', { class: 'dim' }, 'Loading visualiser…'));
  box._go = async () => { try { const d = (await vizDefs(mod))[id]; if (!d) throw new Error('Unknown visualiser ' + id); box.replaceChildren((await TYPES[d.type]())(d)); } catch (e) { box.replaceChildren(h('p', { class: 'verdict bad' }, 'This visualiser could not load: ' + e.message)); } };
  io.observe(box); return box;
}
