// Small DOM helpers shared by every page.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // only used with this site's own content
    else if (k === 'class') el.className = v;
    else if (k in el && !k.includes('-') && !['list', 'form', 'role'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
const P = {
  play: '<path d="M7 5v14l11-7z" fill="currentColor"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  next: '<path d="M9 5l7 7-7 7"/>', back: '<path d="M15 5l-7 7 7 7"/>', reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  step: '<path d="M4 7h9M4 17h9"/><path d="M4 12h15M15 8l4 4-4 4"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>', check: '<path d="M5 13l4.5 4.5L19 7"/>', cross: '<path d="M7 7l10 10M17 7L7 17"/>', print: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>',
  trap: '<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>', tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.300 1 2.100h5c0-.8.4-1.600 1-2.100A6 6 0 0 0 12 3z"/>', java: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.500 2.500 0 0 1 0 5h-2M9 3v3M12 3v3"/>', note: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8v.5"/>',
};
export const icon = (n) => h('span', { class: 'ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>` });
export const btn = (label, ico, onclick, cls = '', props = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick, ...props }, ico && icon(ico), h('span', {}, label));
export const iconBtn = (label, ico, onclick, props = {}) => h('button', { type: 'button', class: 'btn icon', 'aria-label': label, title: label, onclick, ...props }, icon(ico));
export function flash(b, text) { const s = b.querySelector('span:last-child'), old = s.textContent; s.textContent = text; setTimeout(() => { s.textContent = old; }, 1400); }
export async function copy(text, b) {
  try { await navigator.clipboard.writeText(text); flash(b, 'Copied'); }
  catch { const t = h('textarea', { value: text }); document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); flash(b, ok ? 'Copied' : 'Copy failed'); }
}
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const details = (summary, ...body) => h('details', { class: 'more' }, h('summary', {}, summary), h('div', { class: 'more-body' }, ...body));
