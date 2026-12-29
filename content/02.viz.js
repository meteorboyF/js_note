export default {
  copying: {
    type: 'memory', title: 'Copy a value, or copy an arrow?', note: 'A number inside a name is the value itself. An arrow such as → #1 points at an object. Two arrows with the same number point at the same object.',
    code: `let a = 5;
let b = a;
b = 6;

let first = { score: 1 };
let second = first;
second.score = 99;

second = { score: 7 };
console.log(a, b);
console.log(first.score, second.score);`,
    steps: [
      [1, 'Nothing has run yet. The names exist, but they are not ready to use.'],
      [2, 'a holds the number 5. Next, b gets a copy of what a holds.'],
      [3, 'a and b both hold 5, but nothing connects them.'],
      [5, 'Only b changed. Giving b a new value can never change a.'],
      [6, 'An object was created, and first points at it. Next, second gets a copy of what first holds, and that is an arrow.'],
      [7, 'There is still only one object. Both names point at it.'],
      [9, 'The change was made through second, but first sees it too, because the object is shared.'],
      [10, 'Now second points at a new object. This moved one arrow and did not touch the first object.'],
      [11, 'The two numbers were always independent, so this printed 5 and 6.'],
      [null, 'first still points at the changed object, so it prints 99. second prints 7.'],
    ],
  },
  unreachable: {
    type: 'memory', title: 'When no name points at an object', note: 'This shows which objects your code can still reach. It does not show when the engine frees the memory.',
    code: `let team = ["Ada", "Linus"];
let backup = team;
team = null;
backup.push("Grace");
backup = [];
console.log(backup.length);`,
    steps: [
      [1, 'Nothing has run yet.'],
      [2, 'team points at an array.'],
      [3, 'backup points at the same array.'],
      [4, 'team is null now, but the array is safe, because backup still points at it.'],
      [5, 'The array changed through backup. const or let on a name never protects the object.'],
      [6, 'backup points at a new empty array. No name reaches the old one, so the engine is allowed to free it.'],
      [null, 'It printed 0, the length of the new array.'],
    ],
  },
};
