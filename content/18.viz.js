export default {
  chain: {
    type: 'scopes', title: 'How a name is found', note: 'The search starts in the current environment and follows the outer links.', look: ['rate@6', 'tip@6'],
    code: `const rate = 0.2;
function makeBill(price) {
  const tip = 5;
  if (price > 50) {
    const extra = 3;
    return price + price * rate + tip + extra;
  }
  return price;
}
console.log(makeBill(100));`,
    steps: [
      ['create', 'rate and makeBill are at the top level, so they belong to the global scope. It has two parts here: #2 and #1.'],
      [1],
      [10, 'rate is ready. This line calls makeBill.'],
      ['create', 'A call creates a function scope. Its outer link goes to #2, because makeBill was written there.'],
      [3],
      [4, '100 is more than 50, so the block will run.'],
      ['create', 'The block contains a const, so it gets its own environment. The call stack does not change.'],
      [5],
      [6, 'The chain has four parts now: block, function, script scope, global object. This line needs names from three of them.'],
      ['look rate', 'Is rate in the block? No. The outer link leads to the function.'],
      ['look rate', 'Is it in makeBill? No. The next link leads to the script scope.'],
      ['look rate', 'Found. The search stops at the first match.'],
      ['look tip', 'Every name starts its own search in the current environment. tip is not in the block.'],
      ['look tip', 'Found after one hop. The global scope was not asked.'],
      [null, 'A search only goes outwards. Code outside the block can never see extra.'],
    ],
  },
  lexical: {
    type: 'scopes', title: 'Where a function was written decides', note: 'run calls print. But look at the outer link of print.', look: ['word@3'],
    code: `const word = "outer";
function print() {
  console.log(word);
}
function run() {
  const word = "inner";
  print();
}
run();`,
    steps: [
      ['create', 'Both functions are created here. They remember #2 as their outer environment.'],
      [1],
      [9, 'word at the top level is outer.'],
      ['create', 'run has its own word. It is not initialised yet.'],
      [6],
      [7, 'The word of run is inner. Now run calls print.'],
      ['create', 'Look at the outer link of print. It goes to #2, not to #3. The caller is on the call stack, but it is not in the scope chain.'],
      [3, 'print needs word.'],
      ['look word', 'print has no word of its own. The outer link does not lead to run.'],
      ['look word', 'The search finds the word from the place where print was written.'],
      [null, 'The call stack says who called. The scope chain says where the code was written.'],
    ],
  },
  kinds: {
    type: 'scopes', title: 'Five declarations, before and after their lines', note: 'All five names exist in the first step. Their states are different.',
    code: `console.log(typeof greet, count);
var count = 1;
let level = 2;
const max = 3;
class User {}
function greet() {}
console.log(count, level, max);`,
    steps: [
      ['create', 'All five names exist. greet is complete, count is undefined, and the three others are in the temporal dead zone.'],
      [1, 'This line can use greet and count. With level, max or User it would throw.'],
      [2, 'var count = 1 has two halves. The name was created before, and the value is set now.'],
      [3],
      [4],
      [5, 'A class is like const and let: no value before its line.'],
      [7, 'Line 6 was skipped. A function declaration has nothing left to do when the lines run.'],
      [null, 'The lines never moved. Only the names were created early.'],
    ],
  },
  shadow: {
    type: 'scopes', title: 'The proof that let is hoisted', note: 'If the inner city did not exist yet, line 3 would print the outer one.', look: ['city@3'],
    code: `let city = "Oslo";
function show() {
  console.log(city);
  let city = "Rome";
}
try {
  show();
} catch (error) {
  console.log(error.message);
}
console.log(city);`,
    steps: [
      ['create', 'The outer city exists.'],
      [1],
      [6, 'The outer city is Oslo.'],
      [7],
      ['create', 'show gets its own city before its first line runs. It is there, but not initialised.'],
      [3, 'Which city will this line find?'],
      ['look city', 'The search finds the inner city first and stops. It does not continue to the outer one. The inner one has no value, so this is an error.'],
      [9, 'The message says: before initialization. It does not say: not defined.'],
      [11, 'The outer city was never touched.'],
      [null, 'let is hoisted. It is only not initialised.'],
    ],
  },
  blockfn: {
    type: 'scopes', title: 'One declaration, two bindings', note: 'Old rules for classic scripts. In strict mode there is no copy in the global object.',
    code: `console.log(typeof help);
if (true) {
  function help() {
    return "ok";
  }
}
console.log(typeof help, help());`,
    steps: [
      ['create', 'A var-like help exists in the global object, although the function is inside a block. It is undefined.'],
      [1],
      [2],
      ['create', 'The block starts and has its own help. This one is complete at once.'],
      [3, 'When the declaration line runs, the function is copied from the block to the outer help.'],
      [7, 'The outer help is the function now. If the block had not run, it would still be undefined.'],
      ['create', 'The outer link of help goes to #3, the block, because the function was created there.'],
      [4],
      [null, 'Do not depend on this. Use a const with a function, or strict mode.'],
    ],
  },
};
