// The shared step player: Next, Back, Play, speed, arrow keys, one sentence per step.
import { h, btn, iconBtn, icon } from '../ui.js';
export function player({ title, note, steps, view, controls = null }) {
  let i = 0, timer = 0, list = steps; const say = h('p', { class: 'say', 'aria-live': 'polite' }), pos = h('span', { class: 'dim num' });
  const speed = h('select', { 'aria-label': 'Speed' }, [['0.5×', 3200], ['1×', 1600], ['2×', 800], ['4×', 400]].map(([t, v]) => h('option', { value: v, selected: v === 1600 }, t)));
  const range = h('input', { type: 'range', min: 0, step: 1, 'aria-label': 'Step', oninput: () => { stop(); go(+range.value); } });
  const go = (n) => { i = Math.max(0, Math.min(list.length - 1, n)); view.show(list[i], i, list); say.textContent = list[i].say; pos.textContent = `${i + 1} / ${list.length}`; range.max = list.length - 1; range.value = i; back.disabled = i === 0; next.disabled = i === list.length - 1; };
  const stop = () => { clearTimeout(timer); timer = 0; playB.firstChild.replaceWith(icon('play')); playB.lastChild.textContent = 'Play'; say.setAttribute('aria-live', 'polite'); };
  const tick = () => { timer = setTimeout(() => { if (!el.isConnected) return stop(); go(i + 1); i < list.length - 1 ? tick() : stop(); }, +speed.value); };
  const toggle = () => { if (timer) return stop(); if (i === list.length - 1) go(0); playB.firstChild.replaceWith(icon('pause')); playB.lastChild.textContent = 'Pause'; tick(); };
  const back = btn('Back', 'back', () => { stop(); go(i - 1); }), next = btn('Next', 'next', () => { stop(); go(i + 1); }, 'go'), playB = btn('Play', 'play', toggle);
  const el = h('section', { class: 'viz', 'aria-label': 'Visualiser: ' + title, tabIndex: 0, onkeydown: (e) => {
    if (e.target.closest('input,select,textarea,.cm-editor')) return;
    if (e.key === 'ArrowRight') { stop(); go(i + 1); } else if (e.key === 'ArrowLeft') { stop(); go(i - 1); } else if (e.key === ' ' && e.target === el) toggle(); else return; e.preventDefault();
  } }, h('div', { class: 'viz-h' }, h('h4', {}, title), pos), note && h('p', { class: 'dim small' }, note), controls, h('div', { class: 'viz-body' }, view.el), say, range, h('div', { class: 'row viz-c' }, back, next, playB, h('label', { class: 'speed' }, h('span', { class: 'dim' }, 'Speed'), speed)));
  go(0);
  return { el, go, set(s) { stop(); list = s; go(0); }, get i() { return i; } };
}
export { iconBtn };
