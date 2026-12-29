export default {
  sharing: {
    type: 'memory', title: 'Changing an object, or changing a name', note: 'The same number means the same object. Watch the arrows of the parameter p.',
    code: `const user = { name: "Ada", score: 7 };
function update(p) {
  p.score = 10;
  p = { name: "Grace", score: 0 };
  p.score = 99;
  return p.score;
}
update(user);
console.log(user.name, user.score);`,
    steps: [
      [1, 'The program starts. There is no user object yet.'],
      [8, 'user holds a reference to the object. The number is only a label for you, not an address.'],
      [3, 'The call copied the reference. user and p now point to the same object.'],
      [4, 'The change is visible through both names, because there is only one object.'],
      [5, 'p now points to a new object. This changed the name p, not the first object and not user.'],
      [6, 'The new object has the score 99. The first one still has 10.'],
      [9, 'The function has returned. Its name p is gone, so nothing reaches the second object any more.'],
      [null, 'It printed Ada 10. The change went through. The assignment did not.'],
    ],
  },
  lost: {
    type: 'memory', title: 'When does an object become garbage?', note: 'An object is struck through when no name in the picture reaches it. The engine frees the memory later, at a time that it chooses.',
    code: `let team = { lead: { name: "Ada" } };
const lead = team.lead;
team = null;
const list = [lead, { name: "Bob" }];
list.length = 1;
console.log(list.length, lead.name);`,
    steps: [
      [1, 'We create one object inside another.'],
      [2, 'team reaches the outer object, and through it the inner one.'],
      [3, 'The inner object now has two references: team.lead and the name lead.'],
      [4, 'The outer object is lost. The inner one lives on, because lead still reaches it.'],
      [5, 'The array holds two references.'],
      [6, 'Making the array shorter removed the reference to Bob, so that object is lost as well.'],
      [null, 'No line said "delete this object". We only removed references.'],
    ],
  },
  gc: {
    type: 'marksweep', title: 'Mark and sweep', note: 'Rounded boxes are roots: places where the collector starts. This is a simplified model of one full collection. Real engines do the same work in many small parts, and at times that you cannot predict.',
    cases: [
      { title: 'Two objects in a circle', roots: ['a', 'b', 'c'], nodes: { A: { at: [0, 0] }, B: { at: [0, 1] }, C: { at: [0, 2] }, D: { at: [1, 2] } }, steps: [
        { code: 'let a = { id: "A" };', do: [['new', 'A', 'a'], ['root', 'a', 'A']], say: 'A new object. The name a refers to it.' },
        { code: 'let b = { id: "B", next: a };', do: [['new', 'B', 'b'], ['root', 'b', 'B'], ['ref', 'B', 'next', 'A']], say: 'B has a reference to A.' },
        { code: 'a.next = b;', do: [['ref', 'A', 'next', 'B']], say: 'And A has a reference to B. That is a circle.' },
        { code: 'let c = { id: "C", child: { id: "D" } };', do: [['new', 'C', 'c'], ['new', 'D', 'c.child'], ['root', 'c', 'C'], ['ref', 'C', 'child', 'D']], say: 'Two more objects, which we keep.' },
        { code: 'a = null;', do: [['root', 'a', null]], say: 'The name a is empty now. Is A garbage?' },
        { gc: true },
        { code: 'b = null;', do: [['root', 'b', null]], say: 'A was still reachable through B. Now b is empty too. A and B only have each other.' },
        { gc: true },
      ], end: 'A and B still referred to each other, but no root could reach them. Counting references would have kept them forever.' },
      { title: 'A closure keeps data', roots: ['big', 'handler'], nodes: { DATA: { at: [1, 0] }, F: { at: [0, 1], label: 'function', props: false }, S: { at: [1, 1], label: 'scope', internal: true } }, steps: [
        { code: 'function watch(data) {\n  return () => data.id;\n}', do: [], say: 'watch returns a function that uses the parameter data.' },
        { code: 'let big = { id: "DATA" };', do: [['new', 'DATA', 'big'], ['root', 'big', 'DATA']], say: 'Imagine that this object is very large.' },
        { code: 'let handler = watch(big);', do: [['new', 'F', 'handler'], ['new', 'S'], ['root', 'handler', 'F'], ['ref', 'F', 'scope', 'S'], ['ref', 'S', 'data', 'DATA']], say: 'The inner function remembers the scope where it was made, and data is in that scope.' },
        { code: 'big = null;', do: [['root', 'big', null]], say: 'We think that we have released the data.' },
        { gc: true },
        { code: 'handler = null;', do: [['root', 'handler', null]], say: 'The data stayed, because the function could still use it. Now we drop the function.' },
        { gc: true },
      ], end: 'A function keeps everything alive that it can still use. Drop the function, and the data goes with it.' },
      { title: 'A forgotten timer', roots: ['user', 'timers'], nodes: { USER: { at: [1, 0] }, F: { at: [0, 1], label: 'callback', internal: true }, S: { at: [1, 1], label: 'scope', internal: true } }, steps: [
        { code: 'function poll(target) {\n  return setInterval(() => target.id, 1000);\n}', do: [], say: 'poll starts a timer. Its callback uses target.' },
        { code: 'let user = { id: "USER" };', do: [['new', 'USER', 'user'], ['root', 'user', 'USER']], say: 'A user object.' },
        { code: 'const timer = poll(user);', do: [['new', 'F'], ['new', 'S'], ['root', 'timers', 'F'], ['ref', 'F', 'scope', 'S'], ['ref', 'S', 'target', 'USER']], say: 'The list of active timers is a root. It must keep the callback, because the callback will be called again. The variable timer holds only the ticket for clearInterval.' },
        { code: 'user = null;', do: [['root', 'user', null]], say: 'The user logs out, and we drop our reference.' },
        { gc: true },
        { code: 'clearInterval(timer);', do: [['root', 'timers', null]], say: 'The object was still there. A timer that you do not stop is a leak. Now we stop it.' },
        { gc: true },
      ], end: 'Every setInterval needs a clearInterval, and every subscription needs an unsubscribe.' },
      { title: 'A WeakMap', roots: ['user', 'notes'], nodes: { USER: { at: [0, 0] }, MAP: { at: [0, 1], label: 'WeakMap', props: false }, NOTE: { at: [1, 0] } }, steps: [
        { code: 'let user = { id: "USER" };', do: [['new', 'USER', 'user'], ['root', 'user', 'USER']], say: 'An object that somebody else owns.' },
        { code: 'const notes = new WeakMap();', do: [['new', 'MAP', 'notes'], ['root', 'notes', 'MAP']], say: 'We want to store extra data about it, without owning it.' },
        { code: 'notes.set(user, { id: "NOTE" });', do: [['new', 'NOTE', 'notes.get(user)'], ['weak', 'MAP', 'USER', 'NOTE']], say: 'The dashed arrows are weak. They do not keep USER alive.' },
        { gc: true },
        { code: 'user = null;', do: [['root', 'user', null]], say: 'Everything survived, because user still reached the key. Now the last strong reference is gone.' },
        { gc: true },
      ], end: 'The key and its value are both gone, although the WeakMap still exists. With a normal Map, both would have stayed.' },
    ],
  },
};
