export default {
  history: {
    type: 'historystack', title: 'The history of one tab', note: 'Step through the example, or add your own steps with the buttons. The yellow entry is the current one.', url: '/list',
    ops: [{ op: 'push', url: '/pen', state: { page: 'pen' } }, { op: 'push', url: '/bag', state: { page: 'bag' } }, { op: 'go', n: -1 }, { op: 'go', n: -1 }, { op: 'go', n: 1 }, { op: 'push', url: '/cart', state: { page: 'cart' } }, { op: 'replace', url: '/cart?open=1', state: { page: 'cart', open: 1 } }, { op: 'go', n: 1 }],
  },
};
