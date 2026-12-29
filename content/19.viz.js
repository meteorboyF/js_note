export default {
  coerce: {
    type: 'coerce', title: 'Every step of a coercion', note: 'Choose an example or type two values. The path under the values shows which operation of the specification is running. Your text is only parsed, never run.',
    presets: [
      ['[1, 2]', '==', '"1,2"'], ['[]', '==', 'false'], ['[]', '==', '""'], ['"0"', '==', 'false'], ['null', '==', '0'], ['null', '<', '1'], ['null', '==', 'undefined'], ['NaN', '==', 'NaN'], ['"1"', '===', '1'], ['[]', '+', '{}'], ['[1]', '-', '"0"'], ['true', '+', '"1"'], ['true', '+', 'null'], ['"10"', '<', '"9"'], ['"10"', '<', '9'], ['undefined', '+', '1'], ['1n', '==', '"1"'], ['1n', '+', '1'], ['Symbol("id")', '+', '"!"'],
      ['{ valueOf() { return 42; }, toString() { return "text"; } }', '+', '"!"'], ['{ valueOf() { return {}; }, toString() { return "7"; } }', '-', '2'], ['{ [Symbol.toPrimitive](hint) { return hint; } }', '+', '""'], ['{ [Symbol.toPrimitive](hint) { return hint === "number" ? 5 : "five"; } }', '<', '6'], ['[null, [1, 2]]', '==', '",1,2"'],
    ],
  },
  hooks: {
    type: 'stepper', title: 'The engine calls your methods', note: 'Look at the call stack. No line of this program calls valueOf or toString by name.',
    code: `const price = {
  cents: 500,
  valueOf() {
    return this.cents;
  },
  toString() {
    return "5.00";
  },
};
const higher = price + 1;
const label = \`Price: \${price}\`;
const joined = "Price: " + price;
console.log(higher, label, joined);`,
    steps: [
      [1, 'We create an object with both conversion methods.'],
      [10, 'price + 1 needs a primitive. The hint is "default", so valueOf comes first.'],
      [4, 'The engine has called valueOf. It returns the number 500, so toString is not needed.'],
      [11, 'higher is 501. A template literal asks for text. Its hint is "string", so toString comes first.'],
      [7, 'This time the engine has called toString.'],
      [12, 'Now the same text with +. Which method will run?'],
      [4, 'valueOf again. The operator + does not know yet that the other side is text. It always uses the hint "default".'],
      [13, 'joined is made from 500, not from 5.00.'],
      [null, 'So a template literal and + can give different texts for the same object.'],
    ],
  },
};
