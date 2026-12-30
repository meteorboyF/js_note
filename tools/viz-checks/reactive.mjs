// Runs the program of the view on the engine that module 45 teaches, and compares every mark, run, skip and printed line.
// The engine is taken from the lesson itself: the example named in def.lib, up to the line "// Try it".
import { readFile } from 'node:fs/promises';
import { parseModule, runnables } from '../../engine/md.js';
import { play, source } from '../../engine/viz/reactivemodel.js';
export default async function ({ id, def, js, lines, ok, J }) {
  const m = parseModule(await readFile(new URL(`../../content/${id}.md`, import.meta.url), 'utf8')), text = runnables(m).find((r) => r.id === def.lib)?.fence.text ?? '', cut = text.indexOf('// Try it');
  ok(cut > 0, `the example ${def.lib} needs a line "// Try it"`); const model = play(def), T = [], naive = def.engine === 'naive';
  // each function also reports its name and result. The engine's own functions mark, update and run are wrapped to report states.
  const program = source(def).map((l, i) => { const n = def.nodes[i]; if (!n) { const [k, v] = def.changes[i - def.nodes.length]; return `T.push("set ${k} " + show(${J(v)}));\n${l}`; } if (n.kind === 'signal') return l; const f = `named(${J(n.id)}, () => ${n.text})`; return n.kind === 'computed' ? `const ${n.id} = computed(${f});` : `effect(${f.replace('() => ', '() => print(').replace(/\)$/, '))')});`; });
  const hooks = naive ? '' : `const mark0 = mark, update0 = update; mark = (n, s) => { if (n.state < s) T.push("mark " + n.fn.id + " " + s); return mark0(n, s); }; update = (n) => { const was = n.state, runs = n.fn.runs; update0(n); if (was === 1 && n.fn.runs === runs) T.push("skip " + n.fn.id); };`;
  const code = `${text.slice(0, cut)}\nconst T = [], out = [], show = (v) => (typeof v === "string" ? JSON.stringify(v) : String(v)), print = (v) => { out.push(String(v)); return v; };\nconst named = (id, fn) => { const f = () => { f.runs++; const v = fn(); T.push("run " + id + " " + show(v)); return ${naive ? 'v' : 'f.effect ? undefined : v'}; }; f.id = id; f.runs = 0; f.effect = ${J(def.nodes.filter((n) => n.kind === 'effect').map((n) => n.id))}.includes(id); return f; };\n${hooks}\n${program.slice(0, def.nodes.length).join('\n')}\nT.length = 0;\n${program.slice(def.nodes.length).join('\n')}\nconsole.log(JSON.stringify([T, out]));`;
  const r = lines((await js(code)).ev), got = r.at(-1)?.s; ok(got === J([model.trace, model.out]), `the engine did\n    ${got}\n    but the view shows\n    ${J([model.trace, model.out])}\n    ${T}`);
}
