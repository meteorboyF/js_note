// Runs each program of the view with the real IndexedDB of Chrome. Compares: the order of the lines, the transaction state and the waiting requests before each line,
// the console, and the rows that are saved in the end. Steps without a line (between two events) are not observed one by one.
import { serve } from '../serve.mjs';
export default async function ({ def, chrome, ok, J }) {
  const srv = await serve(), p = await chrome.page(srv.base + 'tools/harness.html');
  try {
    await p.until('window.ready');
    const real = (code, probe) => p.eval(`(async()=>{
      const { traceLines } = await import('../engine/instrument.js'), done = (r) => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
      const name = 'jsnote-check-idbflow'; await done(indexedDB.deleteDatabase(name)); const o = indexedDB.open(name, 1); o.onupgradeneeded = () => o.result.createObjectStore('notes', { keyPath: 'id' }).add({ id: 1, text: 'old' }); const db = await done(o);
      let tx = null, store = null, waiting = 0, ended = false; const steps = [], logs = [], P = IDBObjectStore.prototype, kept = {}; let probing = false;
      for (const k of ['get', 'put', 'add']) { kept[k] = P[k]; P[k] = function (...a) { store = this; const r = kept[k].apply(this, a); waiting++; const f = () => waiting--; r.addEventListener('success', f, true); r.addEventListener('error', f, true); return r; }; }
      const open = db.transaction.bind(db); db.transaction = (...a) => { tx = open(...a); store = tx.objectStore('notes'); tx.addEventListener('complete', () => { ended = true; }); tx.addEventListener('abort', () => { ended = true; }); return tx; };
      const __sb = { trace: { L(line) { const n = steps.length; let state = !tx ? 'none' : ended ? 'finished' : 'open'; if (n === ${probe} && tx) { try { store.count(); state = 'active'; } catch (e) { state = e.name === 'TransactionInactiveError' ? (ended ? 'finished' : 'inactive') : e.name; } } steps.push([line, state, waiting, logs.length]); }, in() {}, out() {} } };
      const log = { log: (...a) => logs.push(a.join(' ')) }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      try { const code = ${J(code)}, body = traceLines('(async () => {\\n' + code + '\\n})();'); await new Function('__sb', 'db', 'console', 'wait', 'return ' + body.slice(body.indexOf('(async')))(__sb, db, log, wait); while (!ended) await wait(5); await wait(60); } finally { Object.assign(P, kept); }
      const rows = await done(open('notes').objectStore('notes').getAll()); db.close(); await done(indexedDB.deleteDatabase(name)); return { steps, logs, rows: rows.map((r) => [r.id, r.text]) }; })()`);
    for (const c of def.cases) {
      const base = await real(c.code, -1), want = c.steps.filter((s) => s.line), lines = base.steps.slice(-want.length).map((s) => s[0] - 1); // the wrapper adds one line
      ok(J(lines) === J(want.map((s) => s.line)), `${c.label}: lines ${J(lines)} but view ${J(want.map((s) => s.line))}`);
      ok(J(base.logs) === J(c.steps.at(-1).logs), `${c.label}: console ${J(base.logs)} but view ${J(c.steps.at(-1).logs)}`); ok(J(base.rows) === J(c.steps.at(-1).disk), `${c.label}: saved ${J(base.rows)} but view ${J(c.steps.at(-1).disk)}`);
      const skip = base.steps.length - want.length;
      for (let i = 0; i < want.length; i++) {
        const r = (await real(c.code, i + skip)).steps[i + skip]; ok(r[1] === want[i].tx && r[2] === want[i].waiting, `${c.label} line ${want[i].line}: transaction ${r[1]}, ${r[2]} waiting, but view ${want[i].tx}, ${want[i].waiting}`);
        ok(r[3] === (want[i].logs?.length ?? 0), `${c.label} line ${want[i].line}: ${r[3]} console lines but view ${want[i].logs?.length ?? 0}`);
      }
    }
  } finally { await p.close(); srv.close(); }
}
