// Runs the shown files as real ES modules in the page sandbox. The console must be exactly the one in the view, errors included.
import { simulate } from '../../engine/viz/modgraphmodel.js';
export default async function ({ def, page, lines, ok, J }) {
  for (const c of def.cases) {
    const real = lines((await page({ html: '<script type="module" src="main.js"></script>', files: c.files, wait: 500 })).ev).map((l) => l.s), mine = simulate(c).at(-1).out;
    ok(J(real) === J(mine), `${c.name}: browser ${J(real)} but view ${J(mine)}`);
  }
}
