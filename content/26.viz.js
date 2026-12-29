const objectProto = { proto: null, more: true, props: { toString: { v: 'ƒ toString' }, hasOwnProperty: { v: 'ƒ hasOwnProperty' } } };
const dogProto = { proto: 'Object.prototype', props: { constructor: { v: 'ƒ Dog' }, bark: { v: 'ƒ (anonymous)' } } };
export default {
  lookup: {
    type: 'protochain', title: 'Where does the value come from?', note: 'Choose a property and follow the search. Every result is checked against the real objects.',
    code: `const animal = {
  legs: 4,
  name: "animal",
  get label() {
    return this.name + "!";
  },
};
const dog = Object.create(animal);
dog.name = "Rex";
const puppy = Object.create(dog);
puppy.age = 1;`,
    objects: {
      puppy: { proto: 'dog', props: { age: { v: '1' } } },
      dog: { proto: 'animal', props: { name: { v: '"Rex"' } } },
      animal: { proto: 'Object.prototype', props: { legs: { v: '4' }, name: { v: '"animal"' }, label: { get: '"Rex!"' } } },
      'Object.prototype': objectProto,
    },
    lookups: [{ on: 'puppy', key: 'legs' }, { on: 'puppy', key: 'name' }, { on: 'puppy', key: 'age' }, { on: 'puppy', key: 'label' }, { on: 'puppy', key: 'toString' }, { on: 'puppy', key: 'wings' }],
  },
  write: {
    type: 'protochain', title: 'Where does an assignment go?', note: 'Reading and writing are different. Writing first asks the chain for permission.',
    code: `const base = {
  color: "red",
  set age(value) {
    this._age = value;
  },
  get size() {
    return 10;
  },
};
Object.defineProperty(base, "id", { value: 1 });
const item = Object.create(base);
item.note = "hi";`,
    objects: {
      item: { proto: 'base', props: { note: { v: '"hi"' } } },
      base: { proto: 'Object.prototype', props: { color: { v: '"red"' }, age: { set: { key: '_age', v: '5' } }, size: { get: '10' }, id: { v: '1', ro: true } } },
      'Object.prototype': objectProto,
    },
    lookups: [{ op: 'set', on: 'item', key: 'color', v: '"blue"' }, { op: 'set', on: 'item', key: 'note', v: '"new"' }, { op: 'set', on: 'item', key: 'extra', v: 'true' }, { op: 'set', on: 'item', key: 'age', v: '5' }, { op: 'set', on: 'item', key: 'id', v: '2' }, { op: 'set', on: 'item', key: 'size', v: '99' }],
  },
  construct: {
    type: 'protochain', title: 'What new does, in four steps', note: 'Choose a function. The return value matters only if it is an object.',
    objects: { 'Dog.prototype': dogProto, 'Object.prototype': objectProto },
    calls: [
      { label: 'a normal constructor', fn: 'Dog', expr: 'new Dog("Rex", 3)', line: 8, result: 'this',
        code: `function Dog(name, age) {
  this.name = name;
  this.age = age;
}
Dog.prototype.bark = function () {
  return this.name + " barks";
};
const rex = new Dog("Rex", 3);`,
        body: [{ line: 2, code: 'this.name = name;', after: { name: '"Rex"' } }, { line: 3, code: 'this.age = age;', after: { name: '"Rex"', age: '3' } }] },
      { label: 'it returns another object', fn: 'Dog', expr: 'new Dog("Rex")', line: 8, result: 'object',
        code: `function Dog(name) {
  this.name = name;
  return { fake: true };
}
Dog.prototype.bark = function () {
  return this.name + " barks";
};
const rex = new Dog("Rex");`,
        body: [{ line: 2, code: 'this.name = name;', after: { name: '"Rex"' } }, { line: 3, code: 'return { fake: true };', returns: '{"fake":true}' }] },
      { label: 'it returns a number', fn: 'Dog', expr: 'new Dog("Rex")', line: 8, result: 'this',
        code: `function Dog(name) {
  this.name = name;
  return 42;
}
Dog.prototype.bark = function () {
  return this.name + " barks";
};
const rex = new Dog("Rex");`,
        body: [{ line: 2, code: 'this.name = name;', after: { name: '"Rex"' } }, { line: 3, code: 'return 42;', returns: '42' }] },
    ],
  },
};
