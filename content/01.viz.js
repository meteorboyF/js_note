// steps: [line, sentence]. The check script confirms each line against a real run. null = finished.
export default {
  debugger: {
    type: 'stepper', title: 'Be the debugger', note: 'The yellow line is about to run. It has not run yet, exactly as in a real debugger. The loop line is shown once, when the loop starts.',
    code: `const prices = [5, 12];
let total = 0;

function addFee(amount) {
  const fee = 2;
  return amount + fee;
}

for (const price of prices) {
  total = total + addFee(price);
}
console.log(total);`,
    steps: [
      [1, 'We are paused before line 1. The names prices and total are known, but they have no usable value yet.'],
      [2, 'Line 1 has run, so prices now holds an array. Line 2 is next.'],
      [9, 'total is 0. The engine skips the function body, because creating a function does not run it.'],
      [10, 'The loop has put the first item, 5, into price. Line 10 is about to call addFee(5).'],
      [5, 'The call put a new frame on the stack. Inside it, amount is 5 and fee has no value yet.'],
      [6, 'fee is 2, so this line will return 7 and remove the addFee frame.'],
      [10, 'addFee has returned and its frame is gone. total is now 7, and the loop has moved on to price 12.'],
      [5, 'A second call gets its own new frame. This time amount is 12.'],
      [6, 'This call will return 14. Nothing is left over from the first call.'],
      [12, 'The loop is finished and total is 21. price no longer exists, because it belonged to the loop.'],
      [null, 'Line 12 printed 21 and the program ended.'],
    ],
  },
  scripts: { type: 'scriptload', title: 'When does each script run?', note: 'A page arrives in pieces and loads two scripts. Change the attributes and watch the order. Times are simplified, but the order is checked against real Chrome.' },
};
