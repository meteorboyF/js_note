export default {
  order: {
    type: 'stepper', title: 'In which order is an object built?', note: 'Fields are not lines in the constructor, but they run at a fixed moment. Each field here calls log, so that you can see it.',
    code: `function log(text) {
  console.log(text);
}
class Animal {
  legs = log("Animal field");
  constructor() {
    log("Animal constructor");
  }
}
class Dog extends Animal {
  tail = log("Dog field");
  constructor() {
    log("before super");
    super();
    log("after super");
  }
}
new Dog();`,
    steps: [
      [4, 'The class Animal is created. No object exists, and its field does not run now.'],
      [10, 'The class Dog is created and linked to Animal.'],
      [18, 'new Dog() starts the constructor of the child class.'],
      [13, 'The child constructor runs first. There is no this yet.'],
      [2, 'We may run normal code here, but we may not use this.'],
      [14, 'super() calls the constructor of Animal. Now the object is created.'],
      [2, 'Before the body of Animal runs, the fields of Animal are created.'],
      [7, 'Now the body of the Animal constructor runs.'],
      [2, 'At this moment, the object has no fields of Dog yet.'],
      [2, 'super() is about to finish. As its last act, the fields of Dog are created.'],
      [15, 'super() has returned. this is complete, with the fields of both classes.'],
      [2, 'The rest of the child constructor runs.'],
      [null, 'Parent fields, parent constructor, child fields, rest of the child constructor.'],
    ],
  },
  superCall: {
    type: 'stepper', title: 'super.describe() and this', note: 'super starts the search one class higher. this stays the same object.',
    code: `class Shape {
  describe() {
    return "area " + this.area();
  }
  area() {
    return 0;
  }
}
class Square extends Shape {
  side = 3;
  area() {
    return this.side ** 2;
  }
  describe() {
    const base = super.describe();
    return "square, " + base;
  }
}
console.log(new Square().describe());`,
    steps: [
      [1, 'The class Shape is created, with two methods on its prototype.'],
      [9, 'Square is created as a child of Shape. It replaces both methods.'],
      [19, 'We create a square and call describe on it.'],
      [15, 'The search finds describe in Square.prototype first. It asks the parent for its version.'],
      [3, 'This is the describe of Shape. But this is still the square. Which area will it call?'],
      [12, 'The search for area starts at the square again, so the version of Square wins.'],
      [16, 'The parent method has returned "area 9". The child adds its own part.'],
      [null, 'The parent called a method that the child had replaced. This is polymorphism.'],
    ],
  },
};
