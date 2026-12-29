export default {
  trap: {
    type: 'stepper', title: 'An assignment goes through a trap', note: 'The line user.age = ... looks like a normal assignment. The call stack shows what really happens.',
    code: `const data = { age: 30 };
const user = new Proxy(data, {
  set(target, key, value, receiver) {
    if (typeof value !== "number") {
      throw new TypeError(key + " must be a number");
    }
    return Reflect.set(target, key, value, receiver);
  },
});
user.age = 31;
try {
  user.age = "old";
} catch (error) {
  console.log(error.message);
}
console.log(data.age);`,
    steps: [
      [1, 'This is the real object. It will be the target.'],
      [2, 'The proxy is created around it. The handler has one trap, set. Nothing runs now.'],
      [10, 'A normal assignment, but user is a proxy.'],
      [4, 'The engine calls the trap set. target is the real object, key is "age", value is 31.'],
      [7, 'The value is fine. Reflect.set does what the assignment would normally do.'],
      [11, 'The trap returned true, so the assignment is complete. Now a bad value.'],
      [12, 'The same syntax with a text.'],
      [4, 'The trap runs again. This time value is "old".'],
      [5, 'The trap throws. The assignment never reaches the target.'],
      [14, 'The error comes out of the line with the assignment, and we catch it.'],
      [16, 'We read the target directly, without the proxy.'],
      [null, 'Only the good value arrived. The trap decided about every assignment.'],
    ],
  },
  target: {
    type: 'memory', title: 'Proxy and target are two objects', note: 'The proxy has no data of its own. Everything ends in the target.',
    code: `const target = { n: 1 };
const proxy = new Proxy(target, {});
proxy.n = 2;
proxy.extra = "x";
const same = proxy === target;
target.n = 3;
console.log(proxy.n, same);`,
    steps: [
      [1, 'We create a normal object.'],
      [2, 'We put a proxy around it. The handler is empty, so every action is passed on.'],
      [3, 'The proxy is a second object. It holds only a reference to its target.'],
      [4, 'The assignment through the proxy changed the target.'],
      [5, 'A new property also lands in the target. Now we compare the two.'],
      [6, 'They are not equal, because they are two different objects. Now we change the target directly.'],
      [7, 'The proxy did not notice this change. No trap can run here.'],
      [null, 'Reading through the proxy gives the new value, 3. Code that has the target can always go around the proxy.'],
    ],
  },
};
