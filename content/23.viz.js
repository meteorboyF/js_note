const greet = `function greet() {
  report(this);
}`;
const user = `const user = {
  greet() {
    report(this);
  },
};`;
export default {
  rules: {
    type: 'thisrule', title: 'Which rule decides this?', note: 'Choose a call, decide for yourself, then press Next. report(this) only saves the value.', html: '<button>Go</button>',
    cases: [
      { name: 'user.greet()', fn: 'greet', code: `${user}\nuser.greet();`, line: 'user.greet();', is: { dot: 'user' }, why: 'The call has an object before the dot: user.' },
      { name: 'team.lead.greet()', fn: 'greet', code: `const team = {\n  lead: {\n    greet() {\n      report(this);\n    },\n  },\n};\nteam.lead.greet();`, line: 'team.lead.greet();', is: { dot: 'team.lead' }, why: 'Only the part directly before the last dot counts. That is team.lead, not team.' },
      { name: 'const f = user.greet; f()', fn: 'greet', code: `${user}\nconst f = user.greet;\nf();`, line: 'f();', is: { default: 'undefined' }, why: 'f() is a plain call. That the function was once read from user does not matter.' },
      { name: 'list[0]()', fn: 'greet', code: `${greet}\nconst list = [greet];\nlist[0]();`, line: 'list[0]();', is: { dot: 'list' }, why: 'Brackets work like a dot. The object is the array.' },
      { name: 'child.greet(), inherited', fn: 'greet', code: `${user}\nconst child = Object.create(user);\nchild.greet();`, line: 'child.greet();', is: { dot: 'child' }, why: 'The method was found on user, but it was called on child.', end: 'Where a method is found does not matter.' },
      { name: 'new User()', fn: 'User', code: `function User() {\n  report(this);\n}\nconst ada = new User();`, line: 'const ada = new User();', is: { new: 'ada' }, why: 'new creates an object and calls the function with it.', end: 'The new object is stored in ada afterwards.' },
      { name: 'greet.call(ada)', fn: 'greet', code: `${greet}\nconst ada = { name: "Ada" };\ngreet.call(ada);`, line: 'greet.call(ada);', is: { explicit: 'ada' }, why: 'call passes its first argument as this.' },
      { name: 'user.greet.call(ada)', fn: 'greet', code: `${user}\nconst ada = { name: "Ada" };\nuser.greet.call(ada);`, line: 'user.greet.call(ada);', is: { explicit: 'ada', dot: 'user' }, why: 'call passes ada. It is stronger than the object before the dot.' },
      { name: 'greet.call(null)', fn: 'greet', code: `${greet}\ngreet.call(null);`, line: 'greet.call(null);', is: { explicit: 'null' }, why: 'call passes null.' },
      { name: 'greet.call(5)', fn: 'greet', code: `${greet}\ngreet.call(5);`, line: 'greet.call(5);', is: { explicit: '5' }, why: 'call passes the number 5.' },
      { name: 'bound.call(linus)', fn: 'greet', code: `${greet}\nconst ada = { name: "Ada" };\nconst linus = { name: "Linus" };\nconst bound = greet.bind(ada);\nbound.call(linus);`, line: 'bound.call(linus);', is: { bind: 'ada', explicit: 'linus' }, why: 'A bound function has a fixed this. The value from call is ignored.' },
      { name: 'new Bound()', fn: 'User', code: `function User() {\n  report(this);\n}\nconst box = {};\nconst Bound = User.bind(box);\nconst ada = new Bound();`, line: 'const ada = new Bound();', is: { new: 'ada', bind: 'box' }, why: 'new is the only thing that is stronger than bind. The bound box is ignored.' },
      { name: 'an arrow as a method', fn: 'greet', code: `const user = {\n  greet: () => {\n    report(this);\n  },\n};\nuser.greet();`, line: 'user.greet();', is: { arrow: 'window', dot: 'user' }, why: 'It is an arrow. The code around it is the script itself, because an object literal is not a scope for this.', end: 'At the top level of a classic script, that is window, also in strict mode.' },
      { name: 'an arrow inside a method', fn: 'the arrow', code: `const user = {\n  greet() {\n    const show = () => report(this);\n    show();\n  },\n};\nuser.greet();`, line: '    show();', is: { arrow: 'user', default: 'undefined' }, why: 'It is an arrow. The code around it is greet, and there this is user.' },
      { name: 'arrow.call(ada)', fn: 'show', code: `const user = {\n  make() {\n    return () => report(this);\n  },\n};\nconst ada = { name: "Ada" };\nconst show = user.make();\nshow.call(ada);`, line: 'show.call(ada);', is: { arrow: 'user', explicit: 'ada' }, why: 'It is an arrow, so call cannot change its this. It was created in make, where this was user.' },
      { name: '[1].forEach(user.greet)', fn: 'greet', code: `${user}\n[1].forEach(user.greet);`, line: '[1].forEach(user.greet);', is: { default: 'undefined' }, why: 'Only the function is passed. forEach calls it as a plain function.' },
      { name: '[1].forEach(greet, ada)', fn: 'greet', code: `${greet}\nconst ada = { name: "Ada" };\n[1].forEach(greet, ada);`, line: '[1].forEach(greet, ada);', is: { explicit: 'ada' }, why: 'The second argument of forEach is a thisArg. forEach passes it on.' },
      { name: 'setTimeout(user.greet)', fn: 'greet', code: `${user}\nsetTimeout(user.greet);`, line: 'setTimeout(user.greet);', is: { explicit: 'window' }, why: 'The browser calls timer callbacks with window as this, also strict ones.' },
      { name: 'an event listener', fn: 'onClick', code: `const button = document.querySelector("button");\nfunction onClick() {\n  report(this);\n}\nbutton.addEventListener("click", onClick);\nbutton.click();\nbutton.removeEventListener("click", onClick);`, line: 'button.click();', is: { explicit: 'button' }, why: 'The browser calls a listener with the element it was added to.', end: 'It is the same as event.currentTarget.' },
      { name: 'a getter', fn: 'the getter', code: `const user = {\n  get me() {\n    report(this);\n    return "me";\n  },\n};\nuser.me;`, line: 'user.me;', is: { dot: 'user' }, why: 'Reading user.me calls the getter on user. It works like a method call.' },
      { name: 'a class method, taken out', fn: 'greet', always: true, code: `class User {\n  greet() {\n    report(this);\n  }\n}\nconst { greet } = new User();\ngreet();`, line: 'greet();', is: { default: 'undefined' }, why: 'greet() is a plain call.' },
      { name: 'super.greet()', fn: 'greet of Base', always: true, code: `class Base {\n  greet() {\n    report(this);\n  }\n}\nclass Admin extends Base {\n  greet() {\n    super.greet();\n  }\n}\nconst ada = new Admin();\nada.greet();`, line: '    super.greet();', is: { explicit: 'ada' }, why: 'super.greet() finds the method in Base, but passes on the this of the current method.' },
    ],
  },
};
