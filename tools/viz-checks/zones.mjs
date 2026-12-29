// The view uses Intl.DateTimeFormat. Here the browser calculates the same clocks with Temporal, which is a separate implementation.
export default async function ({ def, js, harness, lines, ok, J }) {
  for (const c of def.cases) {
    const isos = c.steps.map((s) => s[0]), code = `if (typeof Temporal === 'undefined') console.log('no Temporal'); else for (const iso of ${J(isos)}) console.log(JSON.stringify(${J(c.zones)}.map((z) => { const t = Temporal.Instant.from(iso).toZonedDateTimeISO(z); return { zone: z, date: t.toPlainDate().toString(), time: t.toPlainTime().toString({ smallestUnit: 'minute' }), offset: t.offset }; })))`;
    const got = lines((await js(code)).ev).map((l) => l.s), mine = await harness.eval(`import('../engine/viz/zonesmodel.js').then((m) => ${J(isos)}.map((i) => JSON.stringify(${J(c.zones)}.map((z) => m.wall(i, z)))))`);
    isos.forEach((iso, i) => ok(got[i] === mine[i], `${iso}: Temporal says ${got[i]} but the view shows ${mine[i]}`));
  }
}
