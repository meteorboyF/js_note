export default {
  setops: {
    type: 'setlab', title: 'Set methods, value by value', note: 'Choose a method and two sets. Which values will be in the result, and in which order? The walk is simplified. The results are the real ones.',
    pairs: [[['js', 'css', 'html'], ['css', 'java', 'js', 'go']], [['js', 'css', 'html', 'php'], ['html', 'js']], [[1, 2], [1, 2, 3]], [[1, 2], [3, 4]], [[1, 2, 3], []]],
  },
  keys: {
    type: 'memory', title: 'The key is the object, not its content', note: 'The same number means the same object. Compare the keys of the Map with the names.',
    code: `const seats = new Map();
const ada = { name: "Ada" };
seats.set(ada, "1A");
const twin = { name: "Ada" };
console.log(seats.get(twin));
ada.name = "Ada L.";
console.log(seats.get(ada));
seats.set(twin, "2B");
console.log(seats.size);`,
    steps: [
      [1, 'Create an empty Map.'],
      [2, 'Create an object.'],
      [3, 'Use this object as a key.'],
      [4, 'The Map now holds a reference to the object. Next, we create a second object with the same content.'],
      [5, 'We ask for twin. It is a different object, so what comes back?'],
      [6, 'undefined. Now we change the content of the first object.'],
      [7, 'Is it still found under the same key?'],
      [8, 'Yes. Its content changed, but it is the same object. Now we add twin as a key too.'],
      [9, 'How many entries are there?'],
      [null, 'Two objects, two keys, two entries.'],
    ],
  },
};
