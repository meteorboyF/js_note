export default {
  counter: {
    type: 'closures', title: 'What stays alive after a function returns', note: 'Watch the state of each scope. Two calls create two scopes, and each has its own count.',
    code: `function makeCounter(start) {
  const label = "from " + start;
  console.log(label);
  let count = start;
  return function next() {
    count = count + 1;
    return count;
  };
}
let a = makeCounter(0);
const b = makeCounter(10);
a();
a();
b();
a = null;
console.log(b());`,
    steps: [
      [10, 'makeCounter exists. No scope with captured variables has been created yet.'],
      [2, 'The first call starts. It gets a new scope with start, label and count.'],
      [3, 'label is used only here, inside makeCounter.'],
      [4, 'count will be used by the inner function next.'],
      [5, 'The function next is created now. It keeps the scope of this call.'],
      [11, 'The call has returned, but its count is still alive: a holds the function next. start and label are not needed any more.'],
      [2, 'The second call creates a second scope. Nothing is shared with the first.'],
      [3, 'The second scope has its own label.'],
      [4, 'Its own count will start with 10.'],
      [5, 'A second function next is created. It keeps the second scope.'],
      [12, 'Now there are two living scopes, one held by a and one held by b.'],
      [6, 'a() runs. It uses the count of call 1.'],
      [7, 'count was changed in the scope, not in a copy. So the next call will see 1.'],
      [13, 'We call the same function again.'],
      [6, 'It finds count as the last call left it.'],
      [7, 'count is 2 now. The scope of call 2 did not change.'],
      [14, 'Now the other function.'],
      [6, 'b() uses the count of call 2, which is 10.'],
      [7, 'It is 11 now. The first scope still has 2.'],
      [15, 'a is the only name for the first function. This line drops it.'],
      [16, 'Nothing can reach the first count any more, so its scope can be removed. b is not affected.'],
      [6, 'b() still works with its own count.'],
      [7, 'count is 12.'],
      [null, 'At the end, one scope is alive, because b is still there. The time at which memory is really freed is up to the engine.'],
    ],
  },
  loop: {
    type: 'closures', title: 'One scope for each turn of the loop', note: 'let gives every turn its own i. Each function in the list holds the scope of its own turn.',
    code: `const tasks = [];
for (let i = 0; i < 3; i++) {
  tasks.push(() => i);
}
console.log(tasks[0](), tasks[2]());
tasks.shift();
console.log(tasks.length);`,
    steps: [
      [1, 'The list will hold three functions.'],
      [2, 'The loop starts. let creates i with the value 0.'],
      [2, '0 < 3 is true, so the first turn begins.'],
      [3, 'This turn has its own i. The new function will keep it.'],
      [2, 'The turn has ended, but tasks[0] holds its scope. For the next turn, a new i gets the value 0 and is then raised to 1.'],
      [3, 'Turn 2 has another i. The first one is still 0.'],
      [2, 'tasks[1] holds the second scope.'],
      [3, 'Turn 3 has a third i.'],
      [2, 'i is 3 in the last copy, so the loop ends. No function was created with that copy.'],
      [5, 'Three functions hold three separate scopes.'],
      [3, 'tasks[0] returns the i of turn 1.'],
      [3, 'tasks[2] returns the i of turn 3.'],
      [6, 'It printed 0 2. Now we remove the first function from the list.'],
      [7, 'Nobody holds the scope of turn 1 any more. The other two functions moved forward in the list.'],
      [null, 'Two functions are left, with two scopes. With var, there would be one shared i and no separate scopes.'],
    ],
  },
  shared: {
    type: 'closures', title: 'A stale copy next to a live variable', note: 'read uses the variable itself. message is a text that was built once.',
    code: `function createStore() {
  let value = "old";
  const message = "It is " + value;
  return {
    set(next) { value = next; },
    read: () => value,
    stale: () => message,
  };
}
const store = createStore();
store.set("new");
console.log(store.read());
console.log(store.stale());`,
    steps: [
      [10, 'We call the factory once.'],
      [2, 'A new scope with value and message.'],
      [3, 'message is calculated now, from the current value.'],
      [4, 'Three functions are created. All of them keep this one scope.'],
      [11, 'The scope has three holders. set will change value.'],
      [5, 'set runs and assigns to the shared variable.'],
      [12, 'value is new now. message is still the old text, because nobody calculated it again.'],
      [6, 'read looks at the variable now.'],
      [13, 'It printed new. Next, the function stale.'],
      [7, 'It returns the text that was built in the beginning.'],
      [null, 'The variable is live, but a value that was calculated from it is not. Calculate it inside the function if it must be fresh.'],
    ],
  },
  retained: {
    type: 'closures', title: 'A small function that keeps a big list', note: 'count needs only total. Look at what stays alive with it.',
    code: `function load() {
  const rows = ["row 1", "row 2", "row 3"];
  const total = rows.length;
  return {
    count: () => total,
    first: () => rows[0],
  };
}
let report = load();
const { count } = report;
report = null;
console.log(count());`,
    steps: [
      [9, 'load will return two functions.'],
      [2, 'Imagine that rows is very large.'],
      [3, 'total is only a number.'],
      [4, 'Two functions are created in the same scope. One uses total, the other uses rows.'],
      [10, 'Both functions hold the same scope.'],
      [11, 'We took count out of the object. Now the object is dropped, and the function first with it.'],
      [12, 'Only count is left. But rows is still alive, because the scope is kept as one piece.'],
      [5, 'count uses only total.'],
      [null, 'It printed 3. To let rows go, do not create another function in this scope that uses rows.'],
    ],
  },
};
