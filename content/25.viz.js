export default {
  descriptors: {
    type: 'stepper', title: 'One property loses its freedom', note: 'This is sloppy code, so forbidden changes are ignored without an error.',
    code: `const o = { x: 1 };
o.x = 2;
Object.defineProperty(o, "x", { writable: false });
o.x = 3;
Object.defineProperty(o, "x", { enumerable: false });
const listed = Object.keys(o).length;
Object.defineProperty(o, "x", { configurable: false });
const deleted = delete o.x;
console.log(o.x, listed, deleted);`,
    steps: [
      [1, 'The literal creates x with writable, enumerable and configurable all set to true.'],
      [2, 'writable is true, so the assignment works.'],
      [3, 'x exists already. Only writable changes to false. The other two settings stay true.'],
      [4, 'This assignment is not allowed any more. Nothing happens, and there is no message.'],
      [5, 'Now x is hidden from lists. This is still allowed, because configurable is true.'],
      [6, 'Look at o: the console style shows only listed keys, so o looks empty. The property still exists.'],
      [7, 'The last door closes. After this line, the settings are final.'],
      [8, 'Deleting needs configurable: true. In sloppy code, delete answers false.'],
      [9, 'x is still 2, no key was listed, and nothing was deleted.'],
      [null, 'Each setting controls one thing: change, list, or delete and reconfigure.'],
    ],
  },
  copies: {
    type: 'memory', title: 'Shallow copy and deep copy', note: 'The same number means the same object.',
    code: `const a = { n: 1, inner: { v: 1 } };
const shallow = { ...a };
const deep = structuredClone(a);
shallow.n = 2;
shallow.inner.v = 5;
deep.inner.v = 9;
console.log(a.n, a.inner.v);`,
    steps: [
      [1, 'We create an object with a number and an inner object.'],
      [2, 'Spread makes a new outer object and copies the values into it.'],
      [3, 'shallow is new, but its inner points to the same object as a.inner. Now we make a deep copy.'],
      [4, 'deep has its own inner object. Next, we change the number in the shallow copy.'],
      [5, 'a.n is still 1. Now we change something inside the shared inner object.'],
      [6, 'Both a and shallow see the 5, because there is only one inner object. The deep copy is separate.'],
      [7, 'The 9 is only in the deep copy.'],
      [null, 'The shallow copy protected n, but not inner.v. The deep copy protected both.'],
    ],
  },
};
