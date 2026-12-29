// One moment, seen on the wall clocks of several time zones. Pure: the check compares it with Temporal in a real browser.
const cache = new Map();
const format = (zone) => { if (!cache.has(zone)) cache.set(zone, new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'longOffset' })); return cache.get(zone); };
export function wall(iso, zone) {
  const p = Object.fromEntries(format(zone).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { zone, date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, offset: p.timeZoneName.replace('GMT', '') || '+00:00' };
}
