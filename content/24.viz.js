export default {
  typo: {
    type: 'stepper', title: 'A typing mistake in sloppy mode', note: 'Look at the variables. Which name is changed, and which one is returned?',
    code: `function sum(list) {
  let total = 0;
  for (const n of list) {
    totl = total + n;
  }
  return total;
}
console.log(sum([5, 7]));
console.log(totl);`,
    steps: [
      [8, 'We expect 12.'],
      [2, 'total starts at 0.'],
      [3, 'The loop will go through 5 and 7.'],
      [4, 'Look at the name on the left: totl. It should be total.'],
      [4, 'No error. JavaScript created a global variable totl with the value 5. total is still 0.'],
      [6, 'totl was overwritten with 0 + 7. total never changed.'],
      [9, 'The function returned 0. The wrong name still exists in the whole program.'],
      [null, 'It printed 0 and 7. The program is wrong, and nothing told you.'],
    ],
  },
  strictTypo: {
    type: 'stepper', title: 'The same mistake in strict mode', note: 'The first wrong assignment stops the function.',
    code: `"use strict";
function sum(list) {
  let total = 0;
  for (const n of list) {
    totl = total + n;
  }
  return total;
}
try {
  console.log(sum([5, 7]));
} catch (error) {
  console.log(error.name);
}`,
    steps: [
      [9, 'The function is the same. New are "use strict" in the first line and a try block around the call.'],
      [10, 'We call sum in a try block.'],
      [3, 'total starts at 0.'],
      [4, 'The loop begins.'],
      [5, 'There is no variable totl. In strict mode, an assignment does not create one.'],
      [12, 'The assignment threw a ReferenceError, and we are in the catch block.'],
      [null, 'The mistake was found at its first use, on the right line.'],
    ],
  },
  linked: {
    type: 'stepper', title: 'arguments and the parameters', note: 'Both functions change a. Only the sloppy one changes arguments[0] with it.',
    code: `function sloppy(a) {
  a = "new";
  return arguments[0];
}
function strict(a) {
  "use strict";
  a = "new";
  return arguments[0];
}
console.log(sloppy("old"));
console.log(strict("old"));`,
    steps: [
      [10, 'We call the sloppy function with "old".'],
      [2, 'a and arguments[0] both hold "old".'],
      [3, 'Only a was assigned. But in this function, arguments[0] is linked to a.'],
      [11, 'It printed new: the original argument is lost.'],
      [7, 'Now the strict function, with the same call.'],
      [8, 'a has changed. arguments is a separate object here.'],
      [null, 'It printed old. In strict mode, arguments keeps the values of the call.'],
    ],
  },
};
