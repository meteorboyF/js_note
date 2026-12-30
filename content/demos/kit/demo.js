// Small kit for the real demo pages. Each <script type="text/x-demo" data-title="..."> is shown as code with a Run button.
// The code that you see is exactly the code that runs. <script type="text/x-expect"> after it holds the output recorded in Chrome.
const AsyncFunction = (async () => {}).constructor;
const el = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const show = (v) => (typeof v === 'string' ? v : v === undefined ? 'undefined' : v instanceof Error || v instanceof DOMException ? `${v.name}: ${v.message}` : JSON.stringify(v));
const trim = (s) => s.replace(/^\n+|\s+$/g, '');
export const boxes = [];
export async function run(box) {
  box.button.disabled = true; box.lines = []; box.out.textContent = ''; box.label.textContent = 'Running…';
  const log = (...a) => { box.lines.push(a.map(show).join(' ')); box.out.textContent = box.lines.join('\n'); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try { await new AsyncFunction('log', 'wait', box.code)(log, wait); } catch (e) { log('Uncaught ' + show(e)); }
  box.label.textContent = 'Output in your browser'; box.button.disabled = false; return box.lines;
}
export function mount(clean) {
  for (const s of document.querySelectorAll('script[type="text/x-demo"]')) {
    const next = s.nextElementSibling, expect = next?.type === 'text/x-expect' ? trim(next.textContent) : '';
    const box = { title: s.dataset.title, vary: 'vary' in s.dataset, code: trim(s.textContent), expect, lines: [] };
    box.button = el('button', { type: 'button', className: 'demo-go', textContent: 'Run', onclick: () => run(box) });
    box.label = el('span', { className: 'demo-dim', textContent: box.vary ? 'Example output from Chrome. Yours can differ.' : 'Output from Chrome' });
    box.out = el('pre', { className: 'demo-out', textContent: expect, tabIndex: 0 }); box.out.setAttribute('aria-label', 'Output'); box.out.setAttribute('aria-live', 'polite');
    const code = el('pre', { textContent: box.code, tabIndex: 0 }); code.setAttribute('aria-label', 'Code');
    s.before(el('section', { className: 'demo-box' }, el('h2', { textContent: box.title }), el('p', { textContent: s.dataset.about ?? '' }), code, el('div', { className: 'demo-row' }, box.button, box.label), box.out)); boxes.push(box);
  }
  if (clean) { const msg = el('span', { className: 'demo-dim' }); document.body.append(el('div', { className: 'demo-row' }, el('button', { type: 'button', textContent: 'Delete all demo data', onclick: async () => { await clean(); msg.textContent = 'Deleted.'; } }), msg)); }
  window.demo = { boxes, run, clean, ready: true }; // used by the check script
}
