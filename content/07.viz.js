export default {
  callback: {
    type: 'stepper', title: 'A function that receives a function', note: 'Watch the call stack. show is called by repeat, not by your last lines.',
    code: `function repeat(times, action) {
  for (let i = 0; i < times; i++) {
    action(i);
  }
}
function show(n) {
  console.log("turn", n);
}
repeat(2, show);
console.log("done");`,
    steps: [
      [9, 'Both functions exist. show is written without (), so it is passed, not called.'],
      [2, 'Inside repeat, times is 2 and action is the function show.'],
      [2, 'i is 0, and 0 < 2 is true.'],
      [3, 'action(i) calls the function that was passed in.'],
      [7, 'We are inside show now. It received 0 as n.'],
      [2, 'show has returned. i is 1, and the test is still true.'],
      [3, 'The same function is called again.'],
      [7, 'This time n is 1.'],
      [2, 'i is 2, so the loop ends.'],
      [10, 'repeat has returned, and the program continues after the call.'],
      [null, 'repeat decided when to call. show decided what to do.'],
    ],
  },
  recursion: {
    type: 'stepper', title: 'A function that calls itself', note: 'Each call gets its own n. The calls wait on the stack until the last one returns.',
    code: `function factorial(n) {
  if (n === 0) {
    return 1;
  }
  return n * factorial(n - 1);
}
console.log(factorial(2));`,
    steps: [
      [7, 'We want 2 * 1.'],
      [2, 'The first call has n equal to 2. Is it 0? No.'],
      [5, 'To finish, this call needs factorial(1). So it has to wait.'],
      [2, 'A second call starts with its own n, which is 1.'],
      [5, 'It needs factorial(0), so it waits too.'],
      [2, 'The third call has n equal to 0. Three calls are on the stack.'],
      [3, 'This is the base case. It returns 1 without another call.'],
      [null, 'Now the waiting calls finish: 1 * 1 is 1, then 2 * 1 is 2.'],
    ],
  },
};
