export default {
  sharing: {
    type: 'memory', title: 'Copy the path, share the rest', note: 'Which objects do both states use at the end?',
    code: `const state = { user: { name: "Ada" }, settings: { dark: true } };
const user = { ...state.user, name: "Grace" };
const next = { ...state, user: user };
console.log(next.settings === state.settings);
console.log(next.user === state.user);
console.log(state.user.name, next.user.name);`,
    steps: [
      [1, 'We create a state with two objects inside.'],
      [2, 'The name has to change. First we copy only the user object, with a new name.'],
      [3, 'Then we copy the outer object. Its user is the new one. Its settings come from the spread.'],
      [4, 'Both states point to the same settings object. It was not copied.'],
      [5, 'user is on the path to the change, so there are two of them.'],
      [6, 'The old state still has the old name.'],
      [null, 'Two versions exist, and the unchanged part exists only once. This is structural sharing.'],
    ],
  },
  pipe: {
    type: 'stepper', title: 'A value travels through a pipe', note: 'Watch value. Each function takes it and gives back a new one.',
    code: `function trim(s) {
  return s.trim();
}
function shout(s) {
  return s.toUpperCase() + "!";
}
function run(fns, value) {
  for (const fn of fns) {
    value = fn(value);
  }
  return value;
}
console.log(run([trim, shout], " hi "));`,
    steps: [
      [13, 'We pass a list of two functions and the start value " hi ".'],
      [8, 'The loop takes one function after the other. value is still the start value.'],
      [9, 'The first function is trim. It gets the current value.'],
      [2, 'trim returns a new text without the spaces.'],
      [9, 'value is "hi" now, and it goes into the second function.'],
      [5, 'shout does not know where its input came from.'],
      [11, 'No function is left, so the last value is the result.'],
      [null, 'This loop is what pipe does. pipe only returns it as a function, so that you can call it later.'],
    ],
  },
  trampoline: {
    type: 'stepper', title: 'Jump, fall back, jump again', note: 'Watch the call stack. It never grows, however large n is.',
    code: `function sum(n, total) {
  if (n === 0) {
    return total;
  }
  return () => sum(n - 1, total + n);
}
function run(result) {
  while (typeof result === "function") {
    result = result();
  }
  return result;
}
console.log(run(sum(2, 0)));`,
    steps: [
      [13, 'We want 2 + 1. First, sum is called once.'],
      [2, 'n is 2, so this is not the end.'],
      [5, 'sum does not call itself. It returns a function that would do the next step.'],
      [8, 'sum has returned, and its frame is gone. run starts its loop.'],
      [8, 'run looks at the result: it is a function.'],
      [9, 'run calls the function. This makes the next step.'],
      [5, 'The small function calls sum with n equal to 1 and total equal to 2.'],
      [2, 'n is 1, so this is still not the end.'],
      [5, 'Again, sum returns a function and does not call itself.'],
      [8, 'We are back in the loop. The frames of the last step are gone.'],
      [9, 'The result is a function again, so run calls it.'],
      [5, 'This calls sum with n equal to 0 and total equal to 3.'],
      [2, 'Now n is 0.'],
      [3, 'The total is returned as a number, not as a function.'],
      [8, 'The result is a number, so the loop ends.'],
      [11, 'run returns the number.'],
      [null, 'With n equal to 100,000 the stack would be just as small. A direct recursion would add one frame for each step.'],
    ],
  },
};
