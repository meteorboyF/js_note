export default {
  steps: {
    type: 'regex', title: 'How a pattern is tried', note: 'A small matcher for a part of the syntax. It has no flags, no lookbehind and no \\p. Real engines skip many of these steps, but the result is the same.',
    presets: [
      ['\\d+-\\d', 'on 12-7', 'Digits, a hyphen, a digit'],
      ['cat|car', 'a car', 'Two alternatives'],
      ['<.+>', '<b>x</b>', 'Greedy: as much as possible'],
      ['<.+?>', '<b>x</b>', 'Lazy: as little as possible'],
      ['(\\w)\\1', 'hello', 'The same letter twice'],
      ['(?<y>\\d{4})-(?<m>\\d\\d)', 'in 2026-12', 'Named groups'],
      ['\\bon\\b', 'long on', 'A whole word'],
      ['\\w+(?=!)', 'hi you!', 'Lookahead'],
      ['a(?!b)', 'abac', 'Negative lookahead'],
      ['^\\d+$', '12a', 'No match'],
    ],
  },
  redos: {
    type: 'regex', title: 'Count the comparisons', note: 'Compare the last step of each example. One more letter roughly doubles the work of the first pattern. You can type more letters yourself.',
    presets: [
      ['^(a+)+$', 'aaaa!', 'Dangerous pattern, 4 letters'],
      ['^(a+)+$', 'aaaaa!', 'Dangerous pattern, 5 letters'],
      ['^(a+)+$', 'aaaaaa!', 'Dangerous pattern, 6 letters'],
      ['^a+$', 'aaaaaa!', 'Safe pattern, 6 letters'],
    ],
  },
};
