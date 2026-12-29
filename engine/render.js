// Turns parsed blocks into DOM.
import { h, icon, details } from './ui.js';
import { inline } from './md.js';
import { jsPlay, htmlPlay } from './play.js';
import { mountViz } from './viz/index.js';
const CALL = { trap: ['trap', 'Trap'], tip: ['tip', 'Tip'], java: ['java', 'JS vs Java'], note: ['note', 'Note'], spec: ['note', 'Spec vs engine'], model: ['tip', 'Mental model'], use: ['check', 'When to use it'] };
export function renderBlocks(bs, ctx) { return bs.map((b) => one(b, ctx)); }
function one(b, ctx) {
  switch (b.t) {
    case 'p': return h('p', { html: inline(b.text) });
    case 'h': return h('h' + b.n, { id: b.id, html: inline(b.text) });
    case 'hr': return h('hr');
    case 'list': return h(b.ord ? 'ol' : 'ul', {}, b.items.map((i) => h('li', { html: inline(i) })));
    case 'table': return h('div', { class: 'scroll', tabIndex: 0, role: 'region', 'aria-label': 'Table' }, h('table', {}, h('thead', {}, h('tr', {}, b.head.map((c) => h('th', { scope: 'col', html: inline(c) })))), h('tbody', {}, b.rows.map((r) => h('tr', {}, r.map((c) => h('td', { html: inline(c) })))))));
    case 'viz': return mountViz(ctx.id, b.id);
    case 'call': {
      if (b.kind === 'details') return details(b.title || 'More detail', ...renderBlocks(b.body, ctx));
      const [ic, name] = CALL[b.kind] || CALL.note;
      return h('aside', { class: 'call ' + b.kind }, h('p', { class: 'call-t' }, icon(ic), h('span', { html: inline(b.title ? `${name}: ${b.title}` : name) })), renderBlocks(b.body, ctx));
    }
    case 'fence': {
      const kind = b.flags[0], rec = ctx.out?.[b.id];
      if (kind === 'run' || kind === 'node') return jsPlay({ code: b.text, title: b.title, mode: b.mode, wait: b.wait, rec, node: kind === 'node' }).el;
      if (kind === 'play') return htmlPlay({ text: b.text, title: b.title, rec, lib: b.lib, auto: b.flags.includes('auto') }).el;
      return h('pre', { class: 'static', tabIndex: 0 }, h('code', {}, b.text));
    }
  }
}
