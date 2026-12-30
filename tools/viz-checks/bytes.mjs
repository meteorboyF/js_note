// Runs the shown code in a real browser and reads the buffer with real typed arrays after each line.
import { VIEWS, pictures, plainRead } from '../../engine/viz/bytesmodel.js';
export default async function ({ def, js, lines, ok, J }) {
  for (const c of def.cases) {
    const shot = `console.log([...new Uint8Array(buffer)].join(), JSON.stringify([${VIEWS.map(([t]) => `['${t}', ...new ${t}Array(buffer)]`)}].map((r) => r.map((x) => (Object.is(x, -0) ? '-0' : String(x))).join(' '))));`;
    const got = lines((await js(c.steps.map((s) => s.code + '\n' + shot).join('\n'))).ev).map((l) => l.s);
    pictures(c).forEach((b, i) => { const mine = b.join() + ' ' + J(plainRead(b)); ok(got[i] === mine, `${c.name}, step ${i}: browser ${got[i]} but view ${mine}`); });
  }
}
