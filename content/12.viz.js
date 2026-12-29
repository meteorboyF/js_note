export default {
  flow: {
    type: 'propagation', title: 'The way of an event', note: 'Click any box. Each box has two normal listeners (A and B), and one capture listener. window, document, html and body are also on the real path. They are left out here, because they have no listener.',
    start: { target: 'button', capture: true },
  },
  stop: {
    type: 'propagation', title: 'Stop an event', note: 'The listener rowA stops the event. Change the method, or let another listener stop it. Before each start, guess which listeners will not run.',
    start: { target: 'button', capture: true, stop: 'rowA', how: 'stopPropagation' },
  },
};
