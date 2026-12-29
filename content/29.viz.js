// Each step: [line that runs next or null, sentence, ...what changed since the last step]. See engine/viz/loopmodel.js.
export default {
  order: {
    type: 'eventloop', title: 'Script, microtask, timer', note: 'A simplified model of the browser. The yellow line runs next. Guess the console before you press Next.',
    code: `console.log("script start");
setTimeout(() => {
  console.log("timer");
}, 0);
Promise.resolve().then(() => {
  console.log("microtask");
});
console.log("script end");`,
    steps: [
      [1, 'The script itself is the first task. It is on the call stack.'],
      [2, 'console.log is an ordinary call. It ran at once.', 'log script start'],
      [5, 'setTimeout only gave the callback to the browser. The timer runs outside JavaScript.', 'web timer 0 ms'],
      [8, 'The promise is already fulfilled. Still, then does not call its callback now. It puts it in the microtask queue.', 'micro then callback'],
      [null, 'The last line printed. In the meantime the timer ended, so its callback moved to the task queue. It cannot interrupt the script.', 'log script end', 'task timer 0 ms'],
      [null, 'The script is finished and the call stack is empty. Before the next task, the loop must empty the microtask queue.', 'ret'],
      [6, 'The microtask goes first, although the timer was registered before it.', 'run then callback'],
      [null, 'The microtask queue is empty now. Only then does the loop take the next task.', 'log microtask', 'ret'],
      [3, 'The timer callback is a new task. It runs on an empty stack.', 'run timer 0 ms'],
      [null, 'Everything is done. The loop waits for new work, for example a click.', 'log timer', 'ret', 'wait'],
    ],
  },
  queues: {
    type: 'eventloop', title: 'Microtasks that create microtasks', note: 'The microtask queue is emptied completely after every task. The task queue gives one task at a time.',
    code: `setTimeout(function first() {
  console.log("task 1");
  queueMicrotask(function inner() {
    console.log("micro from task 1");
  });
}, 0);
setTimeout(function second() {
  console.log("task 2");
}, 0);
queueMicrotask(function early() {
  console.log("micro 1");
  queueMicrotask(function late() {
    console.log("micro 2");
  });
});`,
    steps: [
      [1, 'The script starts. Nothing is queued yet.'],
      [7, 'The first timer waits in the browser.', 'web first'],
      [10, 'The second timer waits too. Both have the same delay, so they will finish in the order of registration.', 'web second'],
      [null, 'A microtask is queued. That was the last statement of the script. Both timers have ended.', 'micro early', 'task first', 'task second'],
      [11, 'The script left the stack. The microtask runs before both tasks.', 'ret', 'run early'],
      [12, 'It printed, and now it queues another microtask.', 'log micro 1'],
      [null, 'early has finished. The microtask queue is not empty yet: late was added at the end.', 'micro late', 'ret'],
      [13, 'So late runs now too. The tasks still wait.', 'run late'],
      [null, 'Now the microtask queue is empty.', 'log micro 2', 'ret'],
      [2, 'The loop takes one task: the oldest timer callback.', 'run first'],
      [3, 'It printed. Next it queues a microtask.', 'log task 1'],
      [null, 'first has finished. There is a new microtask, and second waits in the task queue. Which one is next?', 'micro inner', 'ret'],
      [4, 'The microtask. The queue is emptied after every task, not only after the script.', 'run inner'],
      [null, 'No microtasks are left.', 'log micro from task 1', 'ret'],
      [8, 'Now the second task can run.', 'run second'],
      [null, 'All queues are empty.', 'log task 2', 'ret', 'wait'],
    ],
  },
  frame: {
    type: 'eventloop', title: 'What the user really sees', note: 'The page has <p id="box">old</p>. Watch the difference between the DOM text that the code reads and the text on the screen.',
    html: '<p id="box">old</p>', dom: 'old',
    code: `const box = document.querySelector("#box");
setTimeout(function work() {
  box.textContent = "loading";
  requestAnimationFrame(function frame() {
    box.textContent = "ready";
  });
  queueMicrotask(function micro() {
    console.log("micro:", box.textContent);
  });
  console.log("task:", box.textContent);
}, 0);`,
    steps: [
      [1, 'The page shows "old".'],
      [2, 'box is the element. Next we register a timer.'],
      [null, 'The script has ended and the timer is due.', 'web work', 'task work', 'ret'],
      [3, 'The task runs.', 'run work'],
      [4, 'The DOM says "loading" now. The screen still shows "old", because nobody has painted.', 'dom loading'],
      [7, 'frame will run just before the browser paints the next time.', 'raf frame'],
      [10, 'A microtask is queued.', 'micro micro'],
      [null, 'The code read "loading" from the DOM. Reading does not need a paint. The task is finished.', 'log task: loading', 'ret'],
      [8, 'Microtasks come before the browser can render.', 'run micro'],
      [null, 'The microtask queue is empty. When the screen is ready for a new picture, the loop starts the rendering step.', 'log micro: loading', 'ret'],
      [5, 'Rendering starts with the animation frame callbacks.', 'run frame'],
      [null, 'The DOM text is "ready". Still nothing was painted since "old".', 'dom ready', 'ret'],
      [null, 'Now styles, layout and paint happen. The user sees "ready". The text "loading" was never on the screen.', 'paint'],
    ],
  },
};
