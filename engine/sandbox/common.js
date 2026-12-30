/* Runs INSIDE the sandbox (worker or iframe), before the learner's code.
   Classic script text: it is fetched and pasted into a blob or srcdoc.
   Defines one global, __sb, which is locked and hidden from enumeration. */
(function (root) {
  'use strict';
  const MAX_LINES = 500, WIDTH = 72;
  let send = () => {}, count = 0, urls = [], hideUrl = null, lineBase = 0;
  const captured = [];
  const { keys, getOwnPropertyDescriptor: gopd, getPrototypeOf, getOwnPropertySymbols } = Object;
  const toStr = Object.prototype.toString;

  /* ---------- proxies ----------
     Printing must never run the learner's traps. The page cannot ask "is this a proxy?", so every proxy is
     registered when it is created. Proxy itself is wrapped in a native proxy, so it behaves as before:
     same name, length, errors, and no `prototype`. (Only String(Proxy) differs a little.) */
  const NProxy = root.Proxy, NReflect = { apply: Reflect.apply, construct: Reflect.construct }, targets = new WeakMap();
  const targetOf = WeakMap.prototype.get.bind(targets), isProxy = WeakMap.prototype.has.bind(targets), remember = WeakMap.prototype.set.bind(targets), isArray = Array.isArray;
  const REVOKED = Object.freeze(Object.create(null));
  const SafeProxy = new NProxy(NProxy, { construct(t, a, nt) { const p = NReflect.construct(t, a, nt); remember(p, a[0]); return p; } });
  Object.defineProperty(NProxy, 'revocable', { writable: true, enumerable: false, configurable: true, value: new NProxy(NProxy.revocable, { apply(t, self, a) { const r = NReflect.apply(t, NProxy, a); remember(r.proxy, a[0]); return r; } }) });
  remember(SafeProxy, NProxy); remember(NProxy.revocable, function revocable() {});
  Object.defineProperty(root, 'Proxy', { value: SafeProxy, writable: true, enumerable: false, configurable: true });
  /** The object behind a proxy (also behind several), without running a trap. Array.isArray throws for a revoked proxy and calls no trap. */
  const peel = (v) => {
    if (v === null || (typeof v !== 'object' && typeof v !== 'function') || !isProxy(v)) return v;
    try { isArray(v); } catch { return REVOKED; }
    while (isProxy(v)) v = targetOf(v);
    return v;
  };
  const protoOf = (o) => peel(getPrototypeOf(o));
  const inst = (v, C) => { // instanceof for values that are already peeled; a proxy in the prototype chain stays silent too
    if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return false;
    for (let p = protoOf(v); p !== null; p = protoOf(p)) if (p === C.prototype) return true;
    return false;
  };
  const viaProxy = (o) => { for (let p = o; p !== null; p = getPrototypeOf(p)) if (isProxy(p)) return true; return false; }; // is there a proxy in the chain of o?

  /* ---------- value formatting (follows Node's console style) ---------- */
  const quote = (s) => {
    const q = !s.includes("'") ? "'" : !s.includes('"') ? '"' : !s.includes('`') ? '`' : "'";
    let out = '';
    for (const c of s) {
      if (c === '\n') out += '\\n'; else if (c === '\t') out += '\\t'; else if (c === '\r') out += '\\r';
      else if (c === '\\') out += '\\\\'; else if (c === q && q === "'") out += "\\'"; else out += c;
    }
    return q + out + q;
  };
  const isIdent = (k) => /^[A-Za-z_$][\w$]*$/.test(k);
  const prim = (v, top) => {
    if (typeof v === 'string') return top ? v : quote(v);
    if (typeof v === 'bigint') return v + 'n';
    if (Object.is(v, -0)) return '-0';
    return String(v);
  };
  const ctorName = (o) => {
    let p = o;
    while (p) {
      const d = gopd(p, 'constructor');
      if (d && typeof d.value === 'function' && d.value.name) return d.value.name;
      p = protoOf(p);
    }
    return null;
  };
  const is = (v, name) => typeof root[name] === 'function' && inst(v, root[name]);
  const at = (l, u) => { const i = l.indexOf(u + ':'); const m = i < 0 ? null : /^\d+/.exec(l.slice(i + u.length + 1)); return m ? +m[0] : 0; };
  const errText = (e) => {
    const head = (e.name || 'Error') + (e.message ? ': ' + e.message : '');
    const frames = String(e.stack || '').split('\n').filter((l) => urls.some((u) => at(l, u) > lineBase))
      .map((l) => '    at ' + l.trim().replace(/^at /, '').replace(/^(.*?)@(.*)$/, (m, f, u) => (f ? f + ' (' + u + ')' : u)));
    return head + (frames.length ? '\n' + frames.join('\n') : '');
  };
  function inspect(v, opts) {
    const maxDepth = opts && opts.depth !== undefined ? (opts.depth === null ? Infinity : opts.depth) : 2;
    const path = [], circ = new Map();
    const show = (val, depth, ind) => {
      val = peel(val); if (val === REVOKED) return '<Revoked Proxy>';
      if (val === null || (typeof val !== 'object' && typeof val !== 'function')) return prim(val, false);
      if (path.includes(val)) { if (!circ.has(val)) circ.set(val, circ.size + 1); return '[Circular *' + circ.get(val) + ']'; }
      path.push(val);
      let s;
      try { s = body(val, depth, ind); } catch (e) { if (e instanceof RangeError) throw e; s = (ctorName(val) || 'Object') + ' {}'; /* for example Object.create(Map.prototype), which is not a real Map */ } finally { path.pop(); }
      return circ.has(val) ? '<ref *' + circ.get(val) + '> ' + s : s;
    };
    const body = (o, depth, ind) => {
      const quiet = viaProxy(o), tag = quiet ? (typeof o === 'function' ? 'Function' : 'Object') : toStr.call(o).slice(8, -1), name = ctorName(o);
      if (o === root) return '[' + (tag || 'global') + ']';
      if (is(o, 'Document')) return '[Document]';
      if (is(o, 'Element')) { const h = o.outerHTML; return h.length > 90 ? o.cloneNode(false).outerHTML.replace(/<\/[^>]+>$/, '…$&') : h; }
      if (is(o, 'Text') || is(o, 'Comment')) return '#' + (is(o, 'Text') ? 'text' : 'comment') + ' ' + quote(o.data);
      const parts = []; let open = '{', close = '}', prefix = '', skip = null;
      const next = (x) => show(x, depth + 1, ind + 2);
      if (typeof o === 'function') {
        const src = Function.prototype.toString.call(o);
        if (/^class\b/.test(src)) { const ex = protoOf(o); prefix = '[class ' + (o.name || '(anonymous)') + (ex && ex !== Function.prototype && ex.name ? ' extends ' + ex.name : '') + ']'; }
        else { const kind = tag === 'Function' ? 'Function' : tag; prefix = '[' + kind + (o.name ? ': ' + o.name : ' (anonymous)') + ']'; }
        if (!keys(o).length) return prefix;
      } else if (Array.isArray(o)) {
        open = '['; close = ']'; if (name !== 'Array') prefix = (name || '[Array: null prototype]') + '(' + o.length + ')';
      } else if (inst(o, Error) || tag === 'Error') {
        prefix = errText(o); const extra = keys(o); const hasCause = gopd(o, 'cause');
        if (is(o, 'AggregateError')) parts.push('[errors]: ' + next(o.errors));
        if (hasCause) parts.push('[cause]: ' + next(o.cause));
        if (!extra.length && !parts.length) return prefix.includes('\n') || depth === 0 ? prefix : '[' + prefix + ']';
      } else if (tag === 'Date' && is(o, 'Date')) return isNaN(o) ? 'Invalid Date' : o.toISOString();
      else if (is(o, 'RegExp')) return String(o);
      else if (is(o, 'Promise')) prefix = 'Promise';
      else if (is(o, 'WeakMap') || is(o, 'WeakSet')) return name + ' { <items unknown> }';
      else if (is(o, 'WeakRef')) return 'WeakRef { <target> }';
      else if (is(o, 'ArrayBuffer')) return 'ArrayBuffer { byteLength: ' + o.byteLength + ' }';
      else if (is(o, 'Number') || is(o, 'String') || is(o, 'Boolean') || is(o, 'Symbol') || is(o, 'BigInt')) { return '[' + tag + ': ' + prim(o.valueOf(), false) + ']'; }
      else if (is(o, 'Map') || is(o, 'Set')) prefix = name + '(' + o.size + ')';
      else if (ArrayBuffer.isView(o) && !is(o, 'DataView')) { prefix = name + '(' + o.length + ')'; open = '['; close = ']'; }
      else if (is(o, 'NodeList') || is(o, 'HTMLCollection')) { prefix = name + '(' + o.length + ')'; open = '['; close = ']'; }
      else if (tag === 'Arguments') { prefix = '[Arguments]'; open = '['; close = ']'; }
      else if (name === null) prefix = '[Object: null prototype]';
      else if (name !== 'Object') prefix = name;
      if (!quiet && getPrototypeOf(o) !== null && typeof o === 'object' && !inst(o, Error)) {
        let tg; try { tg = o[Symbol.toStringTag]; } catch { /* getter threw */ }
        if (typeof tg === 'string' && tg && tg !== name) prefix = (name || 'Object') + ' [' + tg + ']';
      }
      const listLike = open === '[';
      if (depth > maxDepth) return '[' + (Array.isArray(o) ? 'Array' : prefix || 'Object') + ']';
      if (listLike) {
        let holes = 0; const len = o.length, lim = Math.min(len, 100);
        const flush = () => { if (holes) parts.push('<' + holes + ' empty item' + (holes > 1 ? 's' : '') + '>'); holes = 0; };
        for (let i = 0; i < lim; i++) { if (!(i in o)) { holes++; continue; } flush(); parts.push(next(o[i])); }
        flush(); if (len > lim) parts.push('... ' + (len - lim) + ' more items');
        skip = (k) => /^\d+$/.test(k);
      } else if (is(o, 'Map')) { let n = 0; for (const [k, x] of Map.prototype.entries.call(o)) { if (n++ >= 100) { parts.push('... more items'); break; } parts.push(next(k) + ' => ' + next(x)); } }
      else if (is(o, 'Set')) { let n = 0; for (const x of Set.prototype.values.call(o)) { if (n++ >= 100) { parts.push('... more items'); break; } parts.push(next(x)); } }
      const ks = keys(o).filter((k) => !(skip && skip(k)));
      const syms = getOwnPropertySymbols(o).filter((k) => { const d = gopd(o, k); return d && d.enumerable; });
      for (const k of ks.slice(0, 100).concat(syms)) {
        const d = gopd(o, k); if (!d) continue;
        const label = typeof k === 'symbol' ? '[' + String(k) + ']' : isIdent(k) ? k : quote(k);
        parts.push(label + ': ' + (d.get ? (d.set ? '[Getter/Setter]' : '[Getter]') : d.set ? '[Setter]' : next(d.value)));
      }
      const pre = prefix ? prefix + ' ' : '';
      if (!parts.length) return pre + open + close;
      const one = pre + open + ' ' + parts.join(', ') + ' ' + close;
      if (one.length + ind <= WIDTH && !parts.join('').includes('\n')) return one;
      const pad = ' '.repeat(ind + 2);
      if (listLike && parts.length > 6 && parts.every((p) => p.length < 12)) {
        const rows = []; let row = '';
        for (const p of parts) { if (row && (row + p).length > WIDTH - ind - 4) { rows.push(row.trimEnd()); row = ''; } row += p + ', '; }
        rows.push(row.replace(/, $/, '')); return pre + open + '\n' + pad + rows.join('\n' + pad) + '\n' + ' '.repeat(ind) + close;
      }
      return pre + open + '\n' + pad + parts.join(',\n' + pad) + '\n' + ' '.repeat(ind) + close;
    };
    return show(v, 0, 0);
  }
  const fmtOne = (v) => (typeof v === 'string' ? v : inspect(v));
  function format(args) {
    const a = [...args];
    let out = '';
    if (typeof a[0] === 'string' && a.length > 1 && a[0].includes('%')) {
      out = a.shift().replace(/%([sdifoOc%])/g, (m, c) => {
        if (c === '%') return '%';
        if (!a.length) return m;
        const v = peel(a.shift());
        if (c === 's') return typeof v === 'object' && v !== null ? inspect(v, { depth: 0 }) : prim(v, true);
        if (c === 'd') return typeof v === 'object' ? 'NaN' : prim(typeof v === 'bigint' ? v : Number(v), true);
        if (c === 'i') return typeof v === 'object' ? 'NaN' : String(parseInt(v, 10));
        if (c === 'f') return typeof v === 'symbol' ? 'NaN' : String(parseFloat(v));
        if (c === 'c') return '';
        return inspect(v, { depth: 4 });
      });
      if (a.length) out += ' ';
    }
    return out + a.map(fmtOne).join(' ');
  }
  const clean = (s) => {
    if (hideUrl) s = s.split('\n').filter((l) => !l.includes(hideUrl)).join('\n');
    for (const u of urls) s = s.split(u).join('script.js');
    if (lineBase) s = s.replace(/script\.js:(\d+)/g, (m, n) => 'script.js:' + Math.max(1, n - lineBase));
    return s;
  };

  /* ---------- console ---------- */
  let indent = '';
  const emit = (level, text) => {
    text = clean(text);
    if (indent) text = text.split('\n').map((l) => indent + l).join('\n');
    captured.push(text);
    count++;
    if (count === MAX_LINES + 1) send({ k: 'log', level: 'note', text: 'Output limit reached (' + MAX_LINES + ' lines). Later lines are hidden.' });
    if (count <= MAX_LINES) send({ k: 'log', level, text: text.length > 20000 ? text.slice(0, 20000) + '…' : text });
  };
  const timers = new Map(), counts = new Map();
  const table = (data, cols) => {
    data = peel(data); if (data === null || typeof data !== 'object') return emit('log', fmtOne(data));
    const rows = is(data, 'Map') ? [...data].map(([k, v], i) => [String(i), { Key: k, Values: v }]) : is(data, 'Set') ? [...data].map((v, i) => [String(i), v]) : keys(data).map((k) => [k, data[k]]);
    for (const r of rows) r[1] = peel(r[1]);
    const head = ['(index)']; let hasVal = false;
    for (const [, r] of rows) { if (r !== null && typeof r === 'object') { for (const k of keys(r)) if (!head.includes(k)) head.push(k); } else hasVal = true; }
    let use = head; if (cols) use = ['(index)', ...cols];
    if (hasVal) use = [...use, 'Values'];
    const grid = [use, ...rows.map(([k, r]) => use.map((h, i) => i === 0 ? k : r !== null && typeof r === 'object' ? (Object.hasOwn(r, h) ? inspect(r[h], { depth: 0 }) : '') : h === 'Values' && i === use.length - 1 ? inspect(r) : ''))];
    const w = use.map((_, i) => Math.max(...grid.map((g) => g[i].length)));
    const line = (l, m, r) => l + w.map((n) => '─'.repeat(n + 2)).join(m) + r;
    const row = (g) => '│' + g.map((c, i) => ' ' + c.padEnd(w[i]) + ' ').join('│') + '│';
    emit('log', [line('┌', '┬', '┐'), row(grid[0]), line('├', '┼', '┤'), ...grid.slice(1).map(row), line('└', '┴', '┘')].join('\n'));
  };
  const now = () => performance.now();
  const con = {
    log: (...a) => emit('log', format(a)), info: (...a) => emit('info', format(a)), debug: (...a) => emit('log', format(a)),
    warn: (...a) => emit('warn', format(a)), error: (...a) => emit('error', format(a)),
    dir: (v, o) => emit('log', inspect(v, o)), dirxml: (...a) => emit('log', format(a)), table,
    assert: (c, ...a) => { if (!c) emit('error', 'Assertion failed' + (a.length ? ': ' + format(a) : '')); },
    group: (...a) => { if (a.length) emit('log', format(a)); indent += '  '; }, groupCollapsed: (...a) => con.group(...a),
    groupEnd: () => { indent = indent.slice(2); },
    count: (l = 'default') => { counts.set(l, (counts.get(l) || 0) + 1); emit('log', l + ': ' + counts.get(l)); },
    countReset: (l = 'default') => { counts.delete(l); },
    time: (l = 'default') => { timers.set(l, now()); },
    timeLog: (l = 'default', ...a) => { if (timers.has(l)) emit('log', l + ': ' + (now() - timers.get(l)).toFixed(3) + 'ms' + (a.length ? ' ' + format(a) : '')); },
    timeEnd: (l = 'default') => { con.timeLog(l); timers.delete(l); },
    trace: (...a) => { const s = errText(new Error('x')).split('\n').slice(1).join('\n'); emit('log', 'Trace' + (a.length ? ': ' + format(a) : '') + (s ? '\n' + s : '')); },
    clear: () => { captured.length = 0; count = 0; send({ k: 'clear' }); },
  };
  for (const k of keys(con)) try { root.console[k] = con[k]; } catch { /* keep native */ }

  /* ---------- uncaught errors ---------- */
  const lineOf = (e) => {
    e = peel(e);
    for (const l of String((e && e.stack) || '').split('\n')) for (const u of urls) {
      const n = at(l, u); if (n > lineBase) return n - lineBase;
    }
    return null;
  };
  const uncaught = (e, inPromise, line, html) => {
    let text; e = peel(e);
    if (inst(e, Error)) text = clean((e.name || 'Error') + (e.message ? ': ' + e.message : ''));
    else text = fmtOne(e);
    const ln = html ? null : lineOf(e) || line || null;
    captured.push('Uncaught ' + text);
    send({ k: 'uncaught', text: 'Uncaught ' + (inPromise ? '(in promise) ' : '') + text, line: ln, ...(html ? { html } : {}) });
  };

  /* ---------- tests for challenges ---------- */
  const equal = (a, b, seen = new Map()) => {
    if (Object.is(a, b)) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
    if (getPrototypeOf(a) !== getPrototypeOf(b)) return false;
    if (seen.get(a) === b) return true; seen.set(a, b);
    if (is(a, 'Date')) return Object.is(+a, +b);
    if (is(a, 'RegExp')) return String(a) === String(b);
    if (a instanceof Error) return a.name === b.name && a.message === b.message;
    if (is(a, 'Map')) return a.size === b.size && [...a].every(([k, v]) => b.has(k) && equal(v, b.get(k), seen));
    if (is(a, 'Set')) return a.size === b.size && [...a].every((v) => b.has(v) || [...b].some((w) => equal(v, w, seen)));
    if (Array.isArray(a) && a.length !== b.length) return false;
    const ka = Reflect.ownKeys(a), kb = Reflect.ownKeys(b);
    return ka.length === kb.length && ka.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k], seen));
  };
  class TestError extends Error {}
  const T = {
    list: [],
    test: (name, fn) => T.list.push({ name, fn, hidden: false }),
    hidden: (name, fn) => T.list.push({ name, fn, hidden: true }),
    eq: (got, want, note) => { if (!equal(got, want)) throw new TestError((note ? note + ': ' : '') + 'expected ' + inspect(want) + ' but got ' + inspect(got)); },
    ok: (v, note) => { if (!v) throw new TestError(note || 'expected a truthy value but got ' + inspect(v)); },
    throws: (fn, type, note) => { let e, threw = false; try { fn(); } catch (x) { e = x; threw = true; } if (!threw) throw new TestError(note || 'expected an error, but nothing was thrown'); if (type && !(e instanceof type)) throw new TestError('expected a ' + type.name + ' but got ' + inspect(e)); return e; },
    logs: () => captured.slice(),
    wait: (ms) => new Promise((r) => root.setTimeout(r, ms)),
    source: '',
    async run() {
      const out = [];
      for (const t of T.list) {
        try {
          const race = await Promise.race([Promise.resolve().then(t.fn).then(() => 1), T.wait(3000).then(() => 0)]);
          if (!race) throw new TestError('this test did not finish within 3 seconds');
          out.push({ name: t.name, hidden: t.hidden, pass: true });
        } catch (e) { out.push({ name: t.name, hidden: t.hidden, pass: false, why: clean(e instanceof TestError ? e.message : e instanceof Error ? e.name + ': ' + e.message : 'threw ' + inspect(e)) }); }
      }
      return out;
    },
  };
  /* line tracer used by the visualiser and the check script */
  const trace = []; let depthNow = 0, copied = 0; // copied: stack frames saved so far, so that deep recursion stays fast
  const frames = [];
  const ids = new WeakMap(); let nextId = 1;
  const isObj = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const cell = (v) => { if (!isObj(v)) return { v: prim(v, false) }; if (!ids.has(v)) ids.set(v, nextId++); return { ref: ids.get(v) }; };
  const heapOf = () => { // every object reachable from the visible variables, one card each
    const out = {}, todo = frames.flatMap((f) => Object.values(f.raw || {})).filter(isObj);
    while (todo.length && Object.keys(out).length < 14) {
      const raw = todo.shift(), id = cell(raw).ref; if (out[id]) continue;
      if (isProxy(raw)) { const t = targetOf(raw); out[id] = { kind: 'Proxy', rows: [['target', cell(t)]] }; todo.push(t); continue; } const o = raw;
      const fn = typeof o === 'function', rows = is(o, 'Map') ? [...o].map(([k, v]) => [inspect(k, { depth: 0 }), v]) : is(o, 'Set') ? [...o].map((v) => ['', v]) : keys(o).slice(0, 10).map((k) => [k, gopd(o, k)?.value]);
      out[id] = { kind: fn ? 'function ' + (o.name || '') : ctorName(o) || 'null prototype', rows: rows.map(([k, v]) => [k, cell(v)]) };
      rows.forEach(([, v]) => isObj(v) && todo.push(v));
    } return out;
  };
  const tr = {
    mem: false, full: null,
    L(line, get) {
      if (trace.length >= 2000 || (copied += frames.length) > 40000) { if (tr.full) { tr.full(); tr.full = null; } return; }
      let vars = {}; const raw = {}, cells = {};
      if (get) for (const [k, f] of Object.entries(get)) { try { const v = f(); vars[k] = inspect(v, { depth: 1 }); if (tr.mem) { raw[k] = v; cells[k] = cell(v); } } catch (e) { vars[k] = e instanceof ReferenceError ? '<not initialised yet>' : '<error>'; } }
      if (!frames.length) frames.push({ name: 'global', vars: {} });
      Object.assign(frames[frames.length - 1], { vars, raw, cells });
      trace.push({ line, logs: captured.length, stack: frames.map((f) => ({ name: f.name, vars: f.vars, ...(tr.mem ? { cells: f.cells } : {}) })), ...(tr.mem ? { heap: heapOf() } : {}) });
    },
    in(name) { depthNow++; if (!frames.length) frames.push({ name: 'global', vars: {} }); frames.push({ name, vars: {} }); },
    out() { depthNow--; frames.pop(); },
  };
  /* loop guard used by the HTML playground */
  let gStart = 0, gN = 0;
  const guard = () => {
    if (!gStart) { gStart = now(); gN = 0; const c = new MessageChannel(); c.port1.onmessage = () => { gStart = 0; c.port1.close(); }; c.port2.postMessage(0); return; }
    if ((++gN & 255) === 0 && now() - gStart > 1500) { gStart = 0; throw new RangeError('Stopped: this loop ran for more than 1.5 seconds without finishing'); }
  };
  Object.defineProperty(root, '__sb', { value: { inspect, format, uncaught, T, trace: tr, traceData: trace, guard, captured,
    init(o) { send = o.send; urls = o.urls || []; hideUrl = o.hideUrl || null; lineBase = o.lineBase || 0; } } });
})(typeof self !== 'undefined' ? self : globalThis);
/* A mock of fetch for the lessons (module 41 shows exactly this code; tools/demo-checks/41.mjs compares them). It never uses the network. */
(function (root) {
//<mock>
function mockFetch(routes, { delay = 5 } = {}) {
  return async function fetch(input, init) {
    const request = new Request(input, init);
    const { signal } = request;
    signal.throwIfAborted();
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, delay);
      signal.addEventListener("abort", () => {
        clearTimeout(timer);
        reject(signal.reason);
      });
    });
    const url = new URL(request.url);
    const handler = routes[request.method + " " + url.pathname];
    if (!handler) return new Response("Not found", { status: 404 });
    return handler(request, url);
  };
}
//</mock>
Object.defineProperty(root, 'mockFetch', { value: mockFetch, writable: true, configurable: true });
})(typeof self !== 'undefined' ? self : globalThis);
/* A model of localStorage in memory for the lessons (module 42a shows exactly this code; tools/demo-checks/42a.mjs compares them). */
(function (root) {
//<storage>
function memoryStorage({ quota = 5_000_000 } = {}) {
  const data = new Map();
  return {
    get length() {
      return data.size;
    },
    key(index) {
      return [...data.keys()][index] ?? null;
    },
    getItem(key) {
      return data.get(String(key)) ?? null;
    },
    setItem(key, value) {
      const [name, text] = [String(key), String(value)];
      let size = name.length + text.length;
      for (const [k, v] of data) if (k !== name) size += k.length + v.length;
      if (size > quota) throw new DOMException("Storage is full", "QuotaExceededError");
      data.set(name, text);
    },
    removeItem(key) {
      data.delete(String(key));
    },
    clear() {
      data.clear();
    },
  };
}
//</storage>
Object.defineProperty(root, 'memoryStorage', { value: memoryStorage, writable: true, configurable: true });
})(typeof self !== 'undefined' ? self : globalThis);
/* A mock of WebSocket for the lessons (module 42b shows exactly this code; tools/demo-checks/42b.mjs compares the code, and its behaviour with a real server). */
(function (root) {
//<socket>
function mockWebSocket(server, { delay = 5 } = {}) {
  return class WebSocket extends EventTarget {
    readyState = 0;
    #peer = {
      send: (data) => this.#later(() => {
        if (this.readyState === 1) this.dispatchEvent(new MessageEvent("message", { data }));
      }),
      close: (code = 1000, reason = "") => this.#end(code, reason),
      onmessage: null,
    };
    constructor(url) {
      super();
      this.url = url;
      this.#later(() => {
        if (this.readyState !== 0) return;
        this.readyState = 1;
        this.dispatchEvent(new Event("open"));
        server(this.#peer);
      });
    }
    #later(work) {
      setTimeout(work, delay);
    }
    #end(code, reason) {
      if (this.readyState >= 2) return;
      this.readyState = 2;
      this.#later(() => {
        this.readyState = 3;
        const wasClean = code !== 1006;
        this.dispatchEvent(new CloseEvent("close", { code, reason, wasClean }));
      });
    }
    send(data) {
      if (this.readyState === 0) {
        throw new DOMException("Still connecting", "InvalidStateError");
      }
      if (this.readyState === 1) this.#later(() => this.#peer.onmessage?.(data));
    }
    close(code = 1000, reason = "") {
      this.#end(code, reason);
    }
  };
}
//</socket>
Object.defineProperty(root, 'mockWebSocket', { value: mockWebSocket, writable: true, configurable: true });
})(typeof self !== 'undefined' ? self : globalThis);
