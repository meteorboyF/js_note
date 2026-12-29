// Same format as 29.viz.js. "pause f" and "resume f" show an async function that waits.
export default {
  pause: {
    type: 'eventloop', title: 'An async function pauses and resumes', note: 'await stops only the function, not the program. Watch where load is after line 3.',
    code: `async function load() {
  console.log("load: start");
  const n = await 5;
  console.log("load: got", n);
  return n * 2;
}
console.log("script: start");
load().then((v) => console.log("result", v));
console.log("script: end");`,
    steps: [
      [7, 'The script starts. load exists, but nobody has called it.'],
      [8, 'Now load() is called.', 'log script: start'],
      [2, 'An async function starts like every other function: at once, on top of the caller.', 'call load'],
      [3, 'Still synchronous. The value after await is calculated now.', 'log load: start'],
      [9, 'await paused load. It left the stack, and its variables are kept. The caller got a pending promise and goes on. 5 is not a promise, so load may continue very soon: a microtask is ready.', 'pause load', 'micro continue load'],
      [null, 'The script is finished. Now the microtasks run.', 'log script: end', 'ret'],
      [4, 'load is back on the stack, behind the await. n is 5.', 'resume load'],
      [5, 'It continues like normal code.', 'log load: got 5'],
      [null, 'return fulfilled the promise of load with 10. This queued the callback of then.', 'ret', 'micro then callback'],
      [8, 'The callback runs in the next microtask.', 'run then callback'],
      [null, 'Done. There was no second thread, only a function in two parts.', 'log result 10', 'ret', 'wait'],
    ],
  },
  together: {
    type: 'eventloop', title: 'Two async calls at the same time', note: 'Both calls are paused at once. The shorter timer wins.',
    code: `const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function task(name, ms) {
  console.log(name, "start");
  await wait(ms);
  console.log(name, "end");
}
task("A", 200);
task("B", 50);
console.log("script end");`,
    steps: [
      [1, 'wait makes a promise that is fulfilled by a timer.'],
      [7, 'The first call. There is no await in front of it.'],
      [3, 'task A runs until its first await.', 'call task A'],
      [4, 'It must call wait(200) first.', 'log A start'],
      [1, 'wait is an ordinary function.', 'call wait'],
      [1, 'The executor runs at once and starts the timer.', 'call executor'],
      [8, 'The timer is running and task A is paused. The script goes on and starts B.', 'web timer 200', 'ret', 'ret', 'pause task A'],
      [3, 'A second call of the same function, with its own variables.', 'call task B'],
      [4, 'B needs a timer too.', 'log B start'],
      [1, 'wait(50) is called.', 'call wait'],
      [1, 'The second timer starts while the first one is still running.', 'call executor'],
      [9, 'Now both functions are paused, and both timers run at the same time. This is concurrency.', 'web timer 50', 'ret', 'ret', 'pause task B'],
      [null, 'The script is finished. No microtask is ready, so the loop waits.', 'log script end', 'ret', 'wait'],
      [null, 'After 50 ms, the shorter timer is due.', 'task timer 50'],
      [null, 'The task calls r, which fulfils the promise. That makes B ready to continue.', 'run timer 50', 'micro continue task B', 'ret'],
      [5, 'B continues behind its await, although A was started first.', 'resume task B'],
      [null, 'B has finished. A is still paused.', 'log B end', 'ret', 'wait'],
      [null, 'After 200 ms, the other timer is due.', 'task timer 200'],
      [null, 'Its promise is fulfilled.', 'run timer 200', 'micro continue task A', 'ret'],
      [5, 'A continues.', 'resume task A'],
      [null, 'Everything took about 200 ms, not 250.', 'log A end', 'ret', 'wait'],
    ],
  },
  error: {
    type: 'eventloop', title: 'A rejection arrives as a throw', note: 'await turns a rejected promise back into an error that try and catch understand.',
    code: `const fail = async () => {
  throw new Error("no data");
};
async function main() {
  try {
    await fail();
    console.log("never");
  } catch (error) {
    console.log("caught:", error.message);
  }
}
main();
console.log("script end");`,
    steps: [
      [1, 'fail is an async function that always throws.'],
      [12, 'main is called without await.'],
      [5, 'main starts at once.', 'call main'],
      [6, 'fail() is called first. await comes after it.'],
      [2, 'fail throws. But the error does not fly to main now.', 'call fail'],
      [13, 'The error became a rejected promise. await paused main. The promise is already settled, so main can continue in a microtask.', 'ret', 'pause main', 'micro continue main'],
      [null, 'The script ends. The rejection has a handler, because main waits for it.', 'log script end', 'ret'],
      [9, 'main continues with a throw at the await. So line 7 is skipped, and catch gets the error.', 'resume main'],
      [null, 'main ends normally. Its own promise is fulfilled.', 'log caught: no data', 'ret', 'wait'],
    ],
  },
};
