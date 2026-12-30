// Eight bytes and what each kind of view reads from them. The numbers are calculated here from the bits, by hand,
// and the check compares them with real typed arrays in a browser. Little-endian, like every computer you will meet.
const int = (b, at, n) => { let x = 0n; for (let i = n - 1; i >= 0; i--) x = x * 256n + BigInt(b[at + i]); return x; };
const signed = (x, bits) => (x >> BigInt(bits - 1) ? x - (1n << BigInt(bits)) : x);
function float(x, eBits, fBits) {
  const f = Number(x & ((1n << BigInt(fBits)) - 1n)), e = Number((x >> BigInt(fBits)) & ((1n << BigInt(eBits)) - 1n)), s = x >> BigInt(eBits + fBits) ? -1 : 1, bias = 2 ** (eBits - 1) - 1;
  if (e === 2 ** eBits - 1) return f ? NaN : s * Infinity;
  return e ? s * (1 + f / 2 ** fBits) * 2 ** (e - bias) : s * (f / 2 ** fBits) * 2 ** (1 - bias);
}
export const VIEWS = [['Uint8', 1, (x) => Number(x)], ['Int8', 1, (x) => Number(signed(x, 8))], ['Uint16', 2, (x) => Number(x)], ['Int16', 2, (x) => Number(signed(x, 16))], ['Float16', 2, (x) => float(x, 5, 10)], ['Uint32', 4, (x) => Number(x)], ['Float32', 4, (x) => float(x, 8, 23)], ['Float64', 8, (x) => float(x, 11, 52)]];
/** [{type, size, values}] for 8 byte values */
export const read = (bytes) => VIEWS.map(([type, size, f]) => ({ type, size, values: Array.from({ length: 8 / size }, (_, i) => f(int(bytes, i * size, size))) }));
const text = (v) => (Object.is(v, -0) ? '-0' : String(v));
export const plainRead = (bytes) => read(bytes).map((r) => [r.type, ...r.values.map(text)].join(' '));
/** The bytes after each step of a case */
export function pictures(c) {
  const buffer = new ArrayBuffer(8), v = { buffer, u8: new Uint8Array(buffer), u16: new Uint16Array(buffer), i16: new Int16Array(buffer), f32: new Float32Array(buffer), f64: new Float64Array(buffer), view: new DataView(buffer) };
  return c.steps.map((s) => { s.run?.(v); return [...v.u8]; });
}
export const short = (v) => (Object.is(v, -0) ? '-0' : Number.isInteger(v) && Math.abs(v) < 1e10 ? String(v) : Number.isFinite(v) ? (Math.abs(v) < 1e-3 ? v.toExponential(2) : String(Number(v.toPrecision(4)))) : v === Infinity ? '∞' : v === -Infinity ? '-∞' : 'NaN');
