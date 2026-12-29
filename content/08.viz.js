const c = (call, fn, mutates, say, start) => ({ call, fn, mutates, say, start });
export default {
  lab: {
    type: 'arraylab', title: 'Does it change the array?', note: 'Choose a method and guess first. Every result comes from really running the call.', start: [30, 10, 20],
    cases: [
      c('a.push(40)', (a) => a.push(40), true, 'push adds to the end and returns the new length.'),
      c('a.pop()', (a) => a.pop(), true, 'pop removes the last item and returns it.'),
      c('a.unshift(5)', (a) => a.unshift(5), true, 'unshift adds to the front, so all other items move. It returns the new length.'),
      c('a.shift()', (a) => a.shift(), true, 'shift removes the first item and returns it. All other items move.'),
      c('a.splice(1, 1)', (a) => a.splice(1, 1), true, 'splice removes 1 item at index 1. It returns the removed items.'),
      c('a.splice(1, 0, 15)', (a) => a.splice(1, 0, 15), true, 'splice removes nothing here and inserts 15 at index 1. No item was removed, so the result is empty.'),
      c('a.toSpliced(1, 1)', (a) => a.toSpliced(1, 1), false, 'toSpliced returns a changed copy.'),
      c('a.slice(1)', (a) => a.slice(1), false, 'slice copies a part, here from index 1 to the end.'),
      c('a.sort((x, y) => x - y)', (a) => a.sort((x, y) => x - y), true, 'sort changes the order in place.'),
      c('a.toSorted((x, y) => x - y)', (a) => a.toSorted((x, y) => x - y), false, 'toSorted returns a sorted copy.'),
      c('a.reverse()', (a) => a.reverse(), true, 'reverse turns the array around in place.'),
      c('a.toReversed()', (a) => a.toReversed(), false, 'toReversed returns a reversed copy.'),
      c('a.with(0, 99)', (a) => a.with(0, 99), false, 'with returns a copy in which one index has a new value.'),
      c('a.fill(0)', (a) => a.fill(0), true, 'fill overwrites the items with one value.'),
      c('a.concat([40, 50])', (a) => a.concat([40, 50]), false, 'concat returns a new, longer array.'),
      c('a.map((x) => x * 2)', (a) => a.map((x) => x * 2), false, 'map builds a new array with one result for each item.'),
      c('a.filter((x) => x > 15)', (a) => a.filter((x) => x > 15), false, 'filter builds a new array with the items that pass the test.'),
      c('a.reduce((sum, x) => sum + x, 0)', (a) => a.reduce((s, x) => s + x, 0), false, 'reduce combines all items into one value.'),
      c('a.join("-")', (a) => a.join('-'), false, 'join returns text.'),
      c('a.flat()', (a) => a.flat(), false, 'flat opens one level of inner arrays.', [1, [2, 3], [[4]]]),
    ],
  },
  reduce: {
    type: 'stepper', title: 'How reduce collects a result', note: 'Look at sum in the variables. It carries the result from one call to the next.',
    code: `const prices = [5, 10, 20];
const total = prices.reduce((sum, price) => {
  return sum + price;
}, 0);
console.log(total);`,
    steps: [
      [1, 'We want one number from three prices.'],
      [2, 'reduce starts. The 0 at the end is the start value.'],
      [3, 'First call: sum is the start value 0, and price is 5.'],
      [3, 'Second call: sum is 5, the result of the first call. price is 10.'],
      [3, 'Third call: sum is 15, and price is 20.'],
      [5, 'The last returned value, 35, is the result of reduce.'],
      [null, 'It printed 35.'],
    ],
  },
  fill: {
    type: 'memory', title: 'fill puts the same array into each place', note: 'Follow the arrows: how many inner arrays exist?',
    code: `const rows = new Array(2).fill([]);
rows[0].push("x");
console.log(rows[1].length);`,
    steps: [
      [1, 'We want two empty rows.'],
      [2, 'The [] was created only once. Both places point to the same inner array.'],
      [3, 'We added "x" to row 0. But row 1 is the same array.'],
      [null, 'It printed 1. Use Array.from({ length: 2 }, () => []) to get two arrays.'],
    ],
  },
};
