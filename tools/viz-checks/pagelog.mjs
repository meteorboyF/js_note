// Runs the shown program in a real page. console.log calls are replaced by a function that also reports the line and the watched values.
export default async function ({ def, page, jq, lines, ok, J }) {
  const names = Object.keys(def.watch || {}), print = `const __l=(n,...a)=>console.log(JSON.stringify([n,a.map(String).join(' ')${names.map((n) => `,String(${def.watch[n]})`).join('')}]));\n`;
  const code = def.code.split('\n').map((l, i) => l.replaceAll('console.log(', `__l(${i + 1}, `)).join('\n'), want = def.steps.filter((s) => s.log !== undefined).map((s) => J([s.line, s.log, ...names.map((n) => s.w?.[n] ?? '')]));
  for (const lib of def.lib ? ['jquery3', 'jquery4'] : [undefined]) {
    const got = lines((await page({ html: def.html || '', js: print + code, lib: await jq(lib), wait: def.wait || 0 })).ev).map((l) => l.s);
    ok(J(got) === J(want), `${lib || 'page'}:\n    real: ${got.join('\n          ')}\n    view: ${want.join('\n          ')}`);
  }
}
