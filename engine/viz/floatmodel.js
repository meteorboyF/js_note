// The 64 bits of a JavaScript number, and the exact decimal value they stand for.
// Pure: the check script rebuilds the number from these fields in a real browser.
function canon(text) {
  const m = /^\s*([+-]?)(\d*)\.?(\d*)(?:e([+-]?\d+))?\s*$/i.exec(text);
  if (!m || !(m[2] + m[3])) return null;
  let digits = m[2] + m[3], exp = Number(m[4] ?? 0) - m[3].length;
  digits = digits.replace(/^0+/, '');
  if (!digits) return '0';
  const cut = digits.replace(/0+$/, '');
  exp += digits.length - cut.length;
  return (m[1] === '-' ? '-' : '') + cut + 'e' + exp;
}
export function bitsOf(x) {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  const all = view.getBigUint64(0).toString(2).padStart(64, '0');
  const sign = all[0], exponent = all.slice(1, 12), fraction = all.slice(12), raw = parseInt(exponent, 2);
  const kind = raw === 2047 ? (Number.isNaN(x) ? 'nan' : 'infinity') : raw === 0 ? (x === 0 ? 'zero' : 'tiny') : 'normal';
  return { sign, exponent, fraction, raw, power: raw === 0 ? -1022 : raw - 1023, kind };
}
export function exact(x) {
  const b = bitsOf(x);
  if (b.kind === 'nan') return 'NaN';
  const minus = b.sign === '1' ? '-' : '';
  if (b.kind === 'infinity') return minus + 'Infinity';
  if (b.kind === 'zero') return minus + '0';
  let m = BigInt('0b' + (b.kind === 'normal' ? '1' : '0') + b.fraction), k = 52 - b.power;
  while (k > 0 && m % 2n === 0n) { m /= 2n; k--; }
  if (k <= 0) return minus + (m << BigInt(-k)).toString();
  const d = (m * 5n ** BigInt(k)).toString().padStart(k + 1, '0');
  return minus + d.slice(0, -k) + '.' + d.slice(-k);
}
export function sameAsTyped(text, x) { const a = canon(text); return a !== null && Number.isFinite(x) && a === canon(exact(x)); }
