export default {
  bits: { type: 'float', title: 'The 64 bits of a number', note: 'This is the real bit pattern, read from your browser. Try 0.1, then 0.5, then your own number.', presets: ['0.1', '0.5', '0.3', '1', '-2', '255', '9007199254740993', '-0', '1e400', 'NaN'] },
  split: {
    type: 'stepper', title: 'Splitting 10.00 between three people', note: 'The amounts are whole cents, so no cent is lost.',
    code: `const cents = 1000;
const people = 3;
const share = Math.floor(cents / people);
let left = cents - share * people;
for (let i = 1; i <= people; i++) {
  let pay = share;
  if (left > 0) {
    pay++;
    left--;
  }
  console.log(i, pay);
}`,
    steps: [
      [1, 'The amount is stored in cents, as a whole number.'],
      [2, 'Three people share it.'],
      [3, '1000 / 3 is 333.33..., so we round down.'],
      [4, 'share is 333. Three shares are 999, so something is left over.'],
      [5, 'left is 1. One person must pay one cent more.'],
      [5, 'The first turn starts, with i equal to 1.'],
      [6, 'Everybody pays at least the share.'],
      [7, 'Is there a cent left? Yes.'],
      [8, 'Person 1 pays one more.'],
      [9, 'That cent is now used.'],
      [11, 'pay is 334.'],
      [5, 'Person 1 is printed. Now person 2.'],
      [6, 'The normal share again.'],
      [7, 'left is 0, so nothing is added.'],
      [11, 'pay is 333.'],
      [5, 'Person 3 is next.'],
      [6, 'The normal share.'],
      [7, 'Nothing is left.'],
      [11, 'pay is 333.'],
      [5, 'i is 4, so the loop ends.'],
      [null, '334 + 333 + 333 is exactly 1000.'],
    ],
  },
};
