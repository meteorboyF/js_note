// CodeMirror wrapper. The library is loaded on first use; until then a plain <pre> is shown.
import { h } from './ui.js';
let cm; const load = () => (cm ??= import('../vendor/codemirror/codemirror-6.0.2.js'));
let hl;
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); e.target._up?.(); } }, { rootMargin: '600px' });
export function editor({ code, lang = 'js', label = 'Code editor', onRun = () => {}, onChange = () => {}, readOnly = false }) {
  const el = h('div', { class: 'ed' }, h('pre', { class: 'ed-static', tabIndex: 0 }, code)); let view = null, value = code, mark = null;
  const up = async () => {
    if (view) return; const C = await load(); if (view) return;
    hl ??= C.HighlightStyle.define([
      { tag: [C.tags.keyword, C.tags.modifier, C.tags.operatorKeyword], color: 'var(--c-key)' }, { tag: [C.tags.string, C.tags.special(C.tags.string), C.tags.regexp, C.tags.attributeValue], color: 'var(--c-str)' },
      { tag: [C.tags.number, C.tags.bool, C.tags.null, C.tags.atom], color: 'var(--c-num)' }, { tag: [C.tags.comment], color: 'var(--c-com)', fontStyle: 'italic' },
      { tag: [C.tags.function(C.tags.variableName), C.tags.function(C.tags.propertyName), C.tags.tagName, C.tags.className], color: 'var(--c-fn)' }, { tag: [C.tags.attributeName, C.tags.propertyName], color: 'var(--c-prop)' },
    ]);
    view = new C.EditorView({ state: C.EditorState.create({ doc: value, extensions: [
      C.lineNumbers(), C.history(), C.drawSelection(), C.indentOnInput(), C.bracketMatching(), C.closeBrackets(), C.syntaxHighlighting(hl), C.indentUnit.of('  '), C.EditorState.readOnly.of(readOnly),
      C.EditorView.contentAttributes.of({ 'aria-label': label + '. Press Escape, then Tab, to leave the editor.', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
      C.keymap.of([{ key: 'Mod-Enter', run: () => { onRun(); return true; } }, ...C.closeBracketsKeymap, ...C.defaultKeymap, ...C.historyKeymap, C.indentWithTab]),
      (lang === 'html' ? C.html() : lang === 'css' ? C.css() : C.javascript()), C.EditorView.updateListener.of((u) => { if (u.docChanged) { value = u.state.doc.toString(); onChange(value); } }),
    ] }), parent: el });
    el.querySelector('.ed-static')?.remove(); if (mark) goto(mark);
  };
  const goto = (n) => { mark = n; if (!view || n > view.state.doc.lines) return; const l = view.state.doc.line(n); view.dispatch({ selection: { anchor: l.from }, scrollIntoView: true }); view.focus(); };
  el._up = up; seen.observe(el);
  return { el, get value() { return value; }, set value(v) { value = v; if (view) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: v } }); else { const p = el.querySelector('pre'); if (p) p.textContent = v; } }, goto, up };
}
