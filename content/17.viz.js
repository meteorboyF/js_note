export default {
  first: {
    type: 'scopes', title: 'Creation phase, then execution phase', note: 'Dashed border: this environment was just created. Red: the name exists, but it has no value yet.',
    code: `var city = "Oslo";
const limit = 2;
function double(n) {
  var result = n * limit;
  return result;
}
let total = double(5);
console.log(city, total);`,
    steps: [
      ['create', 'Before line 1, the engine has already read the whole script. double is ready to use, city is undefined, and limit and total have no value yet.'],
      [1, 'Now the lines run. Line 1 gives city its value.'],
      [2, 'limit gets its value here. Until this line has finished, reading it is an error.'],
      [7, 'The right side runs first, and it is a call.'],
      ['create', 'The call creates a new context. Its creation phase is already over: n has the argument 5, and result is undefined.'],
      [4, 'The function runs. n is found in #3. limit is not there, so the outer link leads to the script scope.'],
      [5, 'result is 10. return ends the function and gives 10 back.'],
      [8, 'The context of double is gone, and so are n and result. total is 10.'],
      [null, 'Two contexts were created, and each one had a creation phase and an execution phase.'],
    ],
  },
  unwind: {
    type: 'scopes', title: 'An error removes contexts from the stack', note: 'Watch the call stack between the throw and the catch.',
    code: `function check(n) {
  if (n < 0) {
    throw new Error("negative");
  }
  return n;
}
function load(n) {
  const value = check(n);
  return value * 2;
}
try {
  load(-1);
} catch (error) {
  console.log(error.message);
}`,
    steps: [
      ['create', 'Both functions are ready. The global context is the only one on the stack.'],
      [11, 'The try block starts. It is part of the global context, so nothing is added to the stack.'],
      [12, 'This line calls load.'],
      ['create', 'load has a context now. value exists in it, but it has no value yet.'],
      [8, 'To calculate value, load must call check and wait.'],
      ['create', 'Three contexts are on the stack. check has its own n, separate from the n of load.'],
      [2, 'Only the top context runs. The two below it wait.'],
      [3, 'throw ends check at once. load has no try, so it ends too, in the middle of line 8.'],
      [14, 'Both contexts are gone. The catch belongs to the global context, and error lives in its own small environment.'],
      [null, 'value never got a value, and line 9 never ran.'],
    ],
  },
  timer: {
    type: 'scopes', title: 'A callback gets a new stack', note: 'Simplified: the queue of waiting callbacks is not drawn here. Module 29 shows it.',
    code: `function start(id) {
  setTimeout(() => {
    console.log("later", id);
  }, 10);
  console.log("started", id);
}
start(7);
console.log("end of script");`,
    steps: [
      ['create', 'start is ready.'],
      [7, 'The script calls start.'],
      ['create', 'The context of start holds id.'],
      [2, 'setTimeout only registers the arrow function and returns. The arrow does not run now.'],
      [5, 'start continues. The callback remembers environment #3, where it was created.'],
      [8, 'start has returned, and its context is gone. Its environment #3 stays, because the waiting callback still needs it.'],
      ['wait', 'The script is finished and the stack is empty. Only now can the timer callback start.'],
      ['create', 'The callback gets a new stack. start is not below it, because start returned long ago.'],
      [3, 'id is not in #4. The outer link leads to #3, where it is 7.'],
      [null, 'A stack tells you who is waiting for whom. Nobody was waiting for this callback.'],
    ],
  },
};
