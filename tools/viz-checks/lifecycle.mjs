// Runs each situation in a real page and compares the callbacks and the state after every line.
export default async function ({ def, page, lines, ok, J }) {
  for (const c of def.cases) {
    const state = `(()=>{let el;try{el=${c.element}}catch{}return el?[el.matches(':defined'),el.isConnected]:[null,null]})()`, shot = `console.log(JSON.stringify([log.splice(0),${state}]));`;
    const js = `const log=[];\n${def.klass}\n${shot}\n` + c.steps.map((s) => `${s.code}\n${shot}`).join('\n');
    const got = lines((await page({ html: c.html || '', js })).ev).map((l) => l.s), want = [{ fires: [], ...c.start }, ...c.steps].map((s) => J([s.fires, [s.defined, s.connected]]));
    want.forEach((w, i) => ok(got[i] === w, `"${c.label}" step ${i}: page ${got[i]} but view ${w}`)); ok(got.length === want.length, `"${c.label}": ${got.length} results for ${want.length} steps`);
  }
}
