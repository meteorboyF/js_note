export default {
  pause: {
    type: 'generator', title: 'A generator that pauses', note: 'The blue lines belong to the generator. The dashed line is where it is paused. The code outside continues while it waits.', gen: [1, 6],
    code: `function* countdown() {
  let n = 2;
  yield n;
  n = n - 1;
  yield n;
}
const g = countdown();
console.log("created");
console.log(g.next());
console.log("between");
console.log(g.next());
console.log(g.next());`,
    steps: [
      [7, 'We call countdown. This only creates a generator object.'],
      [8, 'No line of the function has run. The object exists and waits.'],
      [9, 'The first next() starts the body.'],
      [2, 'Now the first line of the body runs.'],
      [3, 'yield hands out the value of n and pauses here.'],
      [10, 'We are back outside. The local variable n stays alive in the paused generator.'],
      [11, 'The second next() continues directly after the first yield.'],
      [4, 'n was kept, so this makes it 1.'],
      [5, 'Another yield: hand out 1 and pause again.'],
      [12, 'The third next() continues after the last yield, where no lines are left.'],
      [null, 'The body has ended, so done is true and value is undefined.'],
    ],
  },
  talk: {
    type: 'generator', title: 'Values go in and out', note: 'The argument of next() becomes the result of the yield where the generator is paused.', gen: [1, 5],
    code: `function* interview() {
  const name = yield "Your name?";
  const age = yield "Your age?";
  return name + " is " + age;
}
const g = interview();
console.log(g.next("lost"));
console.log(g.next("Ada"));
console.log(g.next(36));`,
    steps: [
      [6, 'Create the generator.'],
      [7, 'The first next() starts the body. No yield is waiting yet, so its argument goes nowhere.'],
      [2, 'The right side runs first: yield hands out the question and pauses. name has no value yet.'],
      [8, 'We send "Ada" in. It becomes the result of the paused yield.'],
      [3, 'name is now "Ada". The next yield asks the second question.'],
      [9, 'We send 36 to the second yield.'],
      [4, 'age is 36. return ends the generator with a last value.'],
      [null, 'done is true, and the return value is in the same object.'],
    ],
  },
  close: {
    type: 'generator', title: 'throw() and return() from outside', note: 'throw() raises an error at the paused yield. return() finishes the generator there. When the generator ends, its finally block runs.', gen: [1, 13],
    code: `function* worker() {
  try {
    while (true) {
      try {
        yield "ready";
      } catch (e) {
        yield "caught " + e.message;
      }
    }
  } finally {
    console.log("clean up");
  }
}

const g = worker();
console.log(g.next());
console.log(g.throw(new Error("oops")));
console.log(g.next());
console.log(g.return("stopped"));
console.log(g.next());`,
    steps: [
      [15, 'Create the generator.'],
      [16, 'Start it with next().'],
      [2, 'The body begins with a try that has a finally.'],
      [3, 'The endless loop is no problem, because the body will pause.'],
      [3, 'The condition is true.'],
      [4, 'An inner try is there to catch errors from outside.'],
      [5, 'Hand out "ready" and pause here.'],
      [17, 'Now we throw an error into the paused generator.'],
      [7, 'The yield in line 5 has thrown it, so we are in catch. The next yield is the answer to throw().'],
      [18, 'The caller got "caught oops". The generator is still alive.'],
      [3, 'It continues with the next turn of the loop.'],
      [4, 'The inner try again.'],
      [5, 'Hand out "ready" and pause.'],
      [19, 'Now we finish it from outside.'],
      [11, 'return() leaves the endless loop, and finally runs.'],
      [20, 'The object has the value that we gave to return(). One more next() follows.'],
      [null, 'A finished generator stays finished. No line of the body ran.'],
    ],
  },
};
