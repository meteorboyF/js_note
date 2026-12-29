export default {
  unicode: { type: 'text', title: 'What is a string made of?', note: 'Four ways to count the same text. Step through them, then type your own text or an emoji.', presets: ['a😀é', 'café', 'cafe\u0301', '👨‍👩‍👧', 'বাংলা', '🇧🇩', '👍🏽', 'Hello'] },
  reverse: {
    type: 'stepper', title: 'Building a string in a loop', note: 'The old string is never changed. Each turn creates a new one, and the name moves to it.',
    code: `function reverse(text) {
  let out = "";
  for (const ch of text) {
    out = ch + out;
  }
  return out;
}
console.log(reverse("abc"));`,
    steps: [
      [8, 'The function exists, but its body has not run.'],
      [2, 'reverse was called with "abc".'],
      [3, 'out is an empty string. The loop will take one character at a time.'],
      [4, 'ch is "a". It is put in front of out.'],
      [4, 'out is "a", and ch is now "b".'],
      [4, 'out is "ba", because "b" went to the front. The last character is "c".'],
      [6, 'The loop has finished with out equal to "cba".'],
      [null, 'It printed cba.'],
    ],
  },
};
