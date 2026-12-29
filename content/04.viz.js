export default {
  forloop: {
    type: 'stepper', title: 'The parts of a for loop', note: 'The yellow line is about to run. The for line is shown each time its condition is tested.',
    code: `let sum = 0;
for (let i = 1; i <= 3; i++) {
  sum += i;
}
console.log(sum);`,
    steps: [
      [1, 'Nothing has run yet.'],
      [2, 'The loop starts. let i = 1 will run now, and it runs only once.'],
      [2, 'i is 1. Before each turn, the engine tests i <= 3. It is true.'],
      [3, 'The body runs for the first time.'],
      [2, 'i++ ran after the body, so i is 2. The test runs again.'],
      [3, 'Second turn.'],
      [2, 'i is 3, and 3 <= 3 is still true.'],
      [3, 'Third turn.'],
      [2, 'i is 4. The test 4 <= 3 is false, so the loop will end. The body does not run.'],
      [5, 'i no longer exists here, because let i belongs to the loop.'],
      [null, 'It printed 6. The test ran four times for three turns.'],
    ],
  },
  labels: {
    type: 'stepper', title: 'Leaving two loops at once', note: 'A plain break leaves only the inner loop. break with a label leaves the loop that has this label.',
    code: `const grid = [[1, 2], [3, 4]];
let steps = 0;
search:
for (const row of grid) {
  for (const cell of row) {
    steps++;
    if (cell === 3) {
      break search;
    }
  }
}
console.log(steps);`,
    steps: [
      [1, 'We look for the number 3 in a list of rows.'],
      [2, 'steps will count how many cells we visit.'],
      [3, 'The outer loop has the label search.'],
      [5, 'row is the first row, so the inner loop starts.'],
      [6, 'The first cell is 1.'],
      [7, 'Is it 3? No.'],
      [6, 'The next cell is 2.'],
      [7, 'No again, and the first row is finished.'],
      [5, 'The outer loop moves to the second row.'],
      [6, 'The cell is 3.'],
      [7, 'This time the test is true.'],
      [8, 'break search leaves both loops at once.'],
      [12, 'The cell 4 was never visited.'],
      [null, 'It printed 3: we visited three cells.'],
    ],
  },
  fallthrough: {
    type: 'stepper', title: 'A switch without break', note: 'case labels are only entry points. After the engine jumps in, it runs down until a break or the end.',
    code: `const size = "M";
let price = 0;
switch (size) {
  case "L":
    price += 5;
  case "M":
    price += 3;
  case "S":
    price += 2;
}
console.log(price);`,
    steps: [
      [1, 'The size is M.'],
      [2, 'The price starts at 0.'],
      [3, 'switch compares size with each case, using ===.'],
      [7, 'It skipped L and jumped in at M.'],
      [9, 'There is no break, so it falls into the code of case S.'],
      [11, 'The switch is finished, and price is 5.'],
      [null, 'It printed 5. If you wanted 3, a break was missing.'],
    ],
  },
};
