const sig = (id, value) => ({ id, kind: 'signal', value }), com = (id, text, fn) => ({ id, kind: 'computed', text, fn }), eff = (id, text, fn) => ({ id, kind: 'effect', text, fn });
export default {
  glitch: {
    type: 'reactive', engine: 'naive', lib: 'naive-signals', title: 'The diamond problem in a simple push engine', note: 'Every value calls its readers at once. How often does the effect print, and is each line correct?',
    nodes: [sig('a', 1), com('b', 'a.value + 1', (g) => g('a') + 1), com('c', 'a.value * 10', (g) => g('a') * 10), com('sum', 'b.value + c.value', (g) => g('b') + g('c')), eff('log', 'sum.value', (g) => g('sum'))],
    changes: [['a', 2]], intro: 'a is 1, so b is 2, c is 10 and sum is 12. The arrows form a diamond: sum depends on a in two ways.',
    end: 'The last value is right, but sum ran twice, and the reader saw a wrong number.',
  },
  diamond: {
    type: 'reactive', lib: 'signals', title: 'The same diamond with marking', note: 'First everything below is marked. Then the effect pulls the values that it needs. Compare the number of runs.',
    nodes: [sig('a', 1), com('b', 'a.value + 1', (g) => g('a') + 1), com('c', 'a.value * 10', (g) => g('a') * 10), com('sum', 'b.value + c.value', (g) => g('b') + g('c')), eff('log', 'sum.value', (g) => g('sum'))],
    changes: [['a', 2]], intro: 'Everything is fresh. log has printed 12 once.',
    end: 'Each function ran once, and no wrong value was ever visible.',
  },
  skip: {
    type: 'reactive', lib: 'signals', title: 'A change that stops early', note: 'n changes, but even does not. Who runs and who is skipped?',
    nodes: [sig('n', 1), com('even', 'n.value % 2 === 0', (g) => g('n') % 2 === 0), com('label', 'even.value ? "even" : "odd"', (g) => (g('even') ? 'even' : 'odd')), eff('log', 'label.value', (g) => g('label'))],
    changes: [['n', 3], ['n', 4]], intro: 'n is 1, so even is false and label is "odd".',
    end: 'This time even changed, so everything below it had to run.',
  },
  dynamic: {
    type: 'reactive', lib: 'signals', title: 'Dependencies change while the program runs', note: 'Watch the arrow between name and text.',
    nodes: [sig('visible', true), sig('name', 'Ada'), com('text', 'visible.value ? name.value : "hidden"', (g) => (g('visible') ? g('name') : 'hidden')), eff('log', 'text.value', (g) => g('text'))],
    changes: [['visible', false], ['name', 'Bo'], ['visible', true]], intro: 'text has read both signals, so there are two arrows.',
    end: 'In this run, text has read name again, so the arrow is back.',
  },
};
