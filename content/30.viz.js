export default {
  chain: {
    type: 'promisechain', title: 'One value on its way through a chain', note: 'Each line returns a new promise. Choose how the first promise ends, and predict every state before you press Next.',
    starts: [
      { label: 'It fulfils', code: 'Promise.resolve(5)', value: 5 },
      { label: 'It rejects', code: 'Promise.reject(new Error("offline"))', value: new Error('offline') },
    ],
    links: [
      { code: '.then((n) => n * 2)', ok: (n) => n * 2 },
      { code: '.catch((error) => 0)', bad: () => 0 },
      { code: '.then((n) => Promise.resolve(n + 1))', ok: (n) => ({ inner: n + 1 }) },
      { code: '.finally(() => "ignored")', both: () => 'ignored' },
    ],
  },
  recovery: {
    type: 'promisechain', title: 'An error looks for the next catch', note: 'A good value skips every catch. An error skips every then.',
    starts: [
      { label: 'Name is "Ada"', code: 'Promise.resolve("Ada")', value: 'Ada' },
      { label: 'Name is ""', code: 'Promise.resolve("")', value: '' },
      { label: 'Rejected', code: 'Promise.reject(new Error("no user"))', value: new Error('no user') },
    ],
    links: [
      { code: '.then((name) => {\n  if (!name) throw new Error("empty name");\n  return name.toUpperCase();\n})', ok: (name) => { if (!name) throw new Error('empty name'); return name.toUpperCase(); } },
      { code: '.then((name) => "Hello " + name)', ok: (name) => 'Hello ' + name },
      { code: '.catch((error) => {\n  if (error.message === "empty name") return "Hello guest";\n  throw error;\n})', bad: (e) => { if (e.message === 'empty name') return 'Hello guest'; throw e; } },
      { code: '.then((text) => text + "!")', ok: (t) => t + '!' },
      { code: '.catch((error) => "Please try again later")', bad: () => 'Please try again later' },
    ],
  },
  combine: {
    type: 'combinators', title: 'Three jobs, four ways to wait', note: 'Choose a method and a situation. The time is simulated here.',
    cases: [
      { label: 'All good', inputs: [{ name: 'user', ms: 200, ok: true }, { name: 'posts', ms: 300, ok: true }, { name: 'ads', ms: 100, ok: true }] },
      { label: 'First one fails', inputs: [{ name: 'user', ms: 200, ok: true }, { name: 'posts', ms: 300, ok: true }, { name: 'ads', ms: 100, ok: false }] },
      { label: 'All fail', inputs: [{ name: 'user', ms: 200, ok: false }, { name: 'posts', ms: 300, ok: false }, { name: 'ads', ms: 100, ok: false }] },
    ],
  },
};
