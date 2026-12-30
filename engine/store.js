// All progress lives in localStorage under one key, because every project of this GitHub user shares one origin.
const KEY = 'js_note:v1', DAY = 864e5;
export const BOXES = [0, 1, 3, 7, 16, 35]; // days until the next review
const blank = () => ({ v: 1, items: {}, mistakes: {}, done: {}, check: {}, code: {}, memory: {}, interviews: [], theme: '', last: '' });
let data = blank(), saveOk = true; const subs = new Set();
try { const raw = localStorage.getItem(KEY); if (raw) data = { ...blank(), ...JSON.parse(raw) }; } catch { saveOk = false; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); saveOk = true; } catch { saveOk = false; } subs.forEach((f) => f()); };
export const store = {
  get data() { return data; }, get saveOk() { return saveOk; },
  subscribe(f) { subs.add(f); return () => subs.delete(f); },
  set(k, v) { data[k] = v; save(); },
  /** kind: drill | quiz | challenge | interview */
  record(key, ok, title) {
    const it = (data.items[key] ??= { n: 0, bad: 0 }); it.n++; if (!ok) it.bad++; it.ok = ok; it.at = Date.now();
    const m = data.mistakes[key];
    if (!ok) data.mistakes[key] = { title, box: 0, due: Date.now(), added: m?.added ?? Date.now() };
    else if (m && m.due <= Date.now()) { m.box++; if (m.box >= BOXES.length) delete data.mistakes[key]; else m.due = Date.now() + BOXES[m.box] * DAY; }
    save();
  },
  drop(key) { delete data.mistakes[key]; save(); },
  due() { return Object.entries(data.mistakes).filter(([, m]) => m.due <= Date.now()).sort((a, b) => a[1].due - b[1].due); },
  code(key, v) { if (v === undefined) return data.code[key]; if (v === null) delete data.code[key]; else data.code[key] = v; save(); },
  /** "Write it from memory": n attempts, passes, best time in ms, and `run` while an attempt is open. */
  memory(key, change) { if (change) { data.memory[key] = { n: 0, passes: 0, ...data.memory[key], ...change }; save(); } return data.memory[key]; },
  toggle(map, key, on) { if (on) data[map][key] = Date.now(); else delete data[map][key]; save(); },
  stats(mod) { let n = 0, bad = 0, solved = 0; for (const [k, i] of Object.entries(data.items)) if (k.startsWith(mod + '/')) { n += i.n; bad += i.bad; if (i.ok) solved++; } return { n, bad, solved, rate: n ? bad / n : 0 }; },
  export() { return JSON.stringify({ app: 'js_note', exported: new Date().toISOString(), data }, null, 1); },
  import(text) {
    let j; try { j = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
    const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
    if (j?.app !== 'js_note' || !obj(j.data) || j.data.v !== 1) throw new Error('This is not a js_note progress file.');
    for (const k of ['items', 'mistakes', 'done', 'check', 'code']) if (!obj(j.data[k])) throw new Error(`The file is damaged: "${k}" is missing.`);
    if ('memory' in j.data && !obj(j.data.memory)) throw new Error('The file is damaged: "memory" is not readable.');
    const c = blank(); for (const k of Object.keys(c)) if (k in j.data) c[k] = j.data[k]; if (!Array.isArray(c.interviews)) c.interviews = [];
    data = c; save();
  },
  reset() { data = { ...blank(), theme: data.theme }; save(); },
};
