export default {
  decorator: {
    type: 'stepper', title: 'A wrapper around a function', note: 'Watch the call stack. The original function does not know that it is wrapped.',
    code: `function withLog(fn) {
  return function wrapped(n) {
    console.log("before", n);
    const result = fn(n);
    console.log("after", result);
    return result;
  };
}
function square(n) {
  return n * n;
}
const loud = withLog(square);
console.log(loud(3));`,
    steps: [
      [12, 'withLog gets the function square itself, without calling it.'],
      [2, 'It creates a new function that remembers square as fn, and returns it.'],
      [13, 'loud looks like square: one number in, one number out. We call it.'],
      [3, 'We are in the wrapper. It can do something before the real work.'],
      [4, 'Now it calls the original function.'],
      [10, 'square does its job as always. Below it on the stack is the wrapper.'],
      [5, 'The original has returned, and the wrapper can do something after the work.'],
      [6, 'The result must be returned. A wrapper that forgets this line breaks the function.'],
      [null, 'The caller got 9, as from square. The behaviour was added from outside.'],
    ],
  },
  observer: {
    type: 'stepper', title: 'A subject calls its observers', note: 'The subject never names the two functions. It only knows its list.',
    code: `const observers = new Set();
function subscribe(fn) {
  observers.add(fn);
  return () => observers.delete(fn);
}
function notify(value) {
  for (const fn of [...observers]) {
    fn(value);
  }
}
function log(value) {
  console.log("log", value);
}
function draw(value) {
  console.log("draw", value);
}
const stop = subscribe(log);
subscribe(draw);
notify(1);
stop();
notify(2);`,
    steps: [
      [1, 'The list of observers is empty.'],
      [17, 'log wants to be informed.'],
      [3, 'The function goes into the list.'],
      [4, 'subscribe returns a function that can remove it again.'],
      [18, 'draw subscribes too.'],
      [3, 'The list will have two functions.'],
      [4, 'Here nobody keeps the returned function, so draw can never be removed.'],
      [19, 'Something happened. The subject informs everybody.'],
      [7, 'notify makes a copy of the list and goes through it.'],
      [8, 'It calls the first function, without knowing what it does.'],
      [12, 'log reacts.'],
      [8, 'Next function.'],
      [15, 'draw reacts to the same value.'],
      [20, 'log has seen enough. We call the function that subscribe returned.'],
      [4, 'It removes log from the list.'],
      [21, 'A second notification.'],
      [7, 'The list has only one function now.'],
      [8, 'It calls draw.'],
      [15, 'Only draw reacts.'],
      [null, 'The subject worked with zero, one or two observers, and its code never changed.'],
    ],
  },
};
