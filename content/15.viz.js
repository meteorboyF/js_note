const move = (left, ms = 400) => ({ code: `$box.animate({ left: ${left} }, ${ms}, "linear");`, ops: [['animate', { left }, ms]] });
const fade = (opacity, ms = 200) => ({ code: `$box.animate({ opacity: ${opacity} }, ${ms}, "linear");`, ops: [['animate', { opacity }, ms]] });
const later = (call, ops, at) => ({ code: `setTimeout(() => ${call}, ${at});`, ops, at });
export default {
  queue: {
    type: 'fxqueue', title: 'The effect queue, step by step', note: 'Choose a program. Before each step, say where the box is and what waits. The yellow line runs next.',
    cases: [
      { name: 'Two animations', lines: [move(100), fade(0.2), { code: 'console.log("end of the script");', ops: [['log', 'end of the script']] }] },
      { name: 'css() does not wait', lines: [move(100), { code: '$box.css("opacity", 0.5);', ops: [['css', { opacity: 0.5 }]] }] },
      { name: 'A function in the queue', lines: [move(100), { code: '$box.queue(function (next) { $box.css("opacity", 0.5); next(); });', ops: [['queue', { css: { opacity: 0.5 } }]] }, move(0)] },
      { name: 'A function that forgets next()', lines: [move(100), { code: '$box.queue(function () { $box.css("opacity", 0.5); });', ops: [['queue', { css: { opacity: 0.5 }, next: false }]] }, move(0)] },
      { name: 'delay()', lines: [move(100), { code: '$box.delay(200);', ops: [['delay', 200]] }, fade(0.2)] },
      { name: 'stop()', lines: [move(100), fade(0.2), later('$box.stop()', [['stop']], 100)] },
      { name: 'stop(true)', lines: [move(100), fade(0.2), later('$box.stop(true)', [['stop', true]], 100)] },
      { name: 'stop(true, true)', lines: [move(100), fade(0.2), later('$box.stop(true, true)', [['stop', true, true]], 100)] },
      { name: 'finish()', lines: [move(100), fade(0.2), later('$box.finish()', [['finish']], 100)] },
      { name: 'Fast clicks without stop()', lines: [move(100), later('$box.animate({ left: 0 }, 400, "linear")', [['animate', { left: 0 }, 400]], 100), later('$box.animate({ left: 100 }, 400, "linear")', [['animate', { left: 100 }, 400]], 160)] },
      { name: 'Fast clicks with stop(true)', lines: [move(100), later('$box.stop(true).animate({ left: 0 }, 400, "linear")', [['stop', true], ['animate', { left: 0 }, 400]], 100), later('$box.stop(true).animate({ left: 100 }, 400, "linear")', [['stop', true], ['animate', { left: 100 }, 400]], 160)] },
    ],
  },
  delegate: {
    type: 'pagelog', lib: 'jquery4', title: 'One click, three handlers', note: 'The page has one item when the handlers are added. A second item comes later, and its button gets the click. The yellow line has just printed.',
    html: '<ul id="list"><li>Old <button>x</button></li></ul>', watch: { this: 'typeof me === "undefined" ? "" : me.nodeName', target: 'typeof me === "undefined" ? "" : at.nodeName' },
    code: `let me, at;
const $list = $("#list");
$list.on("click", function (event) {
  me = this; at = event.target;
  console.log("handler of the list");
});
$list.on("click", "li", function (event) {
  me = this; at = event.target;
  console.log("handler for li");
});
$list.on("click", "button", function (event) {
  me = this; at = event.target;
  console.log("handler for button");
});
$list.append("<li>New <button>x</button></li>");
$("button").last()[0].click();`,
    steps: [
      { line: null, say: 'All three handlers are on the ul. Neither the items nor the buttons have a handler of their own.' },
      { line: 13, log: 'handler for button', w: { this: 'BUTTON', target: 'BUTTON' }, say: 'The click bubbled up to the ul. jQuery looks from the clicked element upwards, so the deepest match runs first.' },
      { line: 9, log: 'handler for li', w: { this: 'LI', target: 'BUTTON' }, say: 'The li around the button matches too. this is the li, but event.target is still the button.' },
      { line: 5, log: 'handler of the list', w: { this: 'UL', target: 'BUTTON' }, say: 'Handlers without a selector run last, although this one was added first. The new item worked without a new handler.' },
    ],
  },
};
