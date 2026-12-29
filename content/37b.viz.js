const s = (code, run, say) => ({ code, run, say });
export default {
  views: {
    type: 'bytes', title: 'The same 8 bytes through different views', note: 'The yellow line has just run. Yellow bytes have changed, and so has every number that uses them. Long numbers are shortened.',
    cases: [
      { name: 'Small whole numbers', steps: [
        s('const buffer = new ArrayBuffer(8);', () => {}, 'Eight bytes, all 0. The rows below are different ways to read them. There is only one block of memory.'),
        s('const u8 = new Uint8Array(buffer);', () => {}, 'A view is made. It does not copy anything.'),
        s('u8[0] = 1;', (v) => { v.u8[0] = 1; }, 'One byte changes, and each view sees it. All whole numbers at the start are now 1.'),
        s('u8[1] = 2;', (v) => { v.u8[1] = 2; }, 'The second byte is worth 256 times more in a 16-bit number. So Uint16Array reads 1 + 2 * 256, which is 513.'),
        s('u8[0] = 255;', (v) => { v.u8[0] = 255; }, 'Hex ff is 255 for Uint8Array and -1 for Int8Array. The byte is the same. Only the reading differs.'),
        s('u8[0] = 300;', (v) => { v.u8[0] = 300; }, '300 does not fit into one byte. Only the lowest 8 bits stay: 300 - 256 is 44, or 2c in hex.'),
      ] },
      { name: 'Byte order', steps: [
        s('const buffer = new ArrayBuffer(8);', () => {}, 'We write the number 258 in three ways. In hex it is 0102.'),
        s('new Uint16Array(buffer)[0] = 258;', (v) => { v.u16[0] = 258; }, 'A typed array uses the order of the computer. Here that is little-endian: the small part, 02, comes first.'),
        s('const view = new DataView(buffer);', () => {}, 'A DataView lets you choose the order in each call.'),
        s('view.setUint16(2, 258);', (v) => { v.view.setUint16(2, 258); }, 'Without a third argument, DataView is big-endian: 01, then 02. The Uint16Array now reads 513 at index 1.'),
        s('view.setUint16(4, 258, true);', (v) => { v.view.setUint16(4, 258, true); }, 'With true, it writes little-endian. This is the same as the typed array.'),
        s('view.setUint8(7, 128);', (v) => { v.view.setUint8(7, 128); }, 'One byte has no order. Hex 80 sets only the highest bit. This bit is the sign in signed and floating-point views.'),
      ] },
      { name: 'Bits of floating-point numbers', steps: [
        s('const buffer = new ArrayBuffer(8);', () => {}, 'Now we write numbers with a fraction.'),
        s('const f32 = new Float32Array(buffer);', () => {}, 'Each number in this view has 4 bytes.'),
        s('f32[0] = 1;', (v) => { v.f32[0] = 1; }, 'The number 1 is stored as sign, exponent and fraction. As a whole number, the same bytes are 1065353216.'),
        s('f32[1] = -2;', (v) => { v.f32[1] = -2; }, 'The second half changes. The last byte is c0, and its highest bit is the minus sign.'),
        s('f32[0] = 0.1;', (v) => { v.f32[0] = 0.1; }, '0.1 is rounded to 4 bytes. It is less exact than a normal JavaScript number.'),
        s('new Float64Array(buffer)[0] = 0.1;', (v) => { v.f64[0] = 0.1; }, 'The same number with 8 bytes. It uses the whole buffer, so both 4-byte numbers were overwritten.'),
      ] },
    ],
  },
};
