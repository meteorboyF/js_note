// The course map. A module becomes clickable when `ready` is true.
const P = (id, title, project, mods) => ({ id, title, project, mods: mods.map(([mid, t, ready]) => ({ id: mid, title: t, ready: !!ready, part: id })) });
export const parts = [
  P('A', 'Basics from zero', 'Expense tracker in the console', [['01', 'Setup and tools', 1], ['02', 'Variables and types', 1], ['03', 'Operators and truthiness', 1], ['04', 'Conditions and loops', 1], ['05', 'Strings', 1], ['06', 'Numbers and Math', 1], ['07', 'Functions', 1], ['08', 'Arrays', 1], ['09', 'Objects', 1], ['10', 'Errors and debugging', 1]]),
  P('B', 'DOM and jQuery', 'Task board, in jQuery and then vanilla', [['11', 'DOM', 1], ['12', 'Events', 1], ['13', 'Forms and validation'], ['14', 'jQuery fundamentals', 1], ['15', 'jQuery events and effects', 1], ['16a', 'jQuery AJAX and plugins', 1], ['16b', 'jQuery to vanilla JS', 1]]),
  P('C', 'Engine internals', 'Tiny tokeniser and interpreter', [['17', 'Execution context and call stack', 1], ['18', 'Scope, hoisting and TDZ', 1], ['19', 'Coercion and equality', 1], ['20', 'Memory and garbage collection', 1], ['21', 'How engines run code', 1]]),
  P('D', 'Functions, closures, this', 'Mini utility library', [['22', 'Closures', 1], ['23', 'this', 1], ['24', 'Strict mode', 1]]),
  P('E', 'Objects, prototypes, OOP', 'Validating model layer', [['25', 'Property descriptors and copying', 1], ['26', 'Prototypes', 1], ['27', 'Classes', 1], ['28', 'Proxy, Reflect and symbols', 1]]),
  P('F', 'Async and concurrency', 'Cancellable download queue', [['29', 'Event loop', 1], ['30', 'Callbacks and promises', 1], ['31', 'async/await', 1], ['32', 'Cancellation and streams', 1], ['33a', 'Workers and shared memory', 1], ['33b', 'Service workers and offline', 1]]),
  P('G', 'Modern JavaScript', 'Log analyser', [['34', 'Iterators and generators', 1], ['35', 'Collections', 1], ['36', 'Regular expressions', 1], ['37a', 'Dates, Temporal and Intl', 1], ['37b', 'Binary data and tagged templates', 1], ['38', 'Modules', 1]]),
  P('H', 'Browser', 'Offline notes app', [['39', 'Rendering', 1], ['40', 'Observers and components', 1], ['41', 'Networking', 1], ['42a', 'Storage', 1], ['42b', 'Real time and navigation', 1]]),
  P('I', 'Architecture', 'Mini reactive framework', [['43', 'Functional programming', 1], ['44', 'Design patterns', 1], ['45', 'Reactivity', 1], ['46', 'Error architecture', 1]]),
  P('J', 'Production', 'Typed, tested package', [['47', 'Performance'], ['48', 'Security'], ['49', 'TypeScript'], ['50a', 'Tooling'], ['50b', 'Testing'], ['51', 'Node']]),
  P('K', 'Interview mastery', 'Full mock interview', [['52', 'Polyfills 1'], ['53', 'Polyfills 2: promises'], ['54a', 'Utilities 1'], ['54b', 'Utilities 2'], ['55a', 'Machine coding 1a'], ['55b', 'Machine coding 1b'], ['56', 'Machine coding 2'], ['57a', 'DSA 1: structures'], ['57b', 'DSA 2: patterns'], ['58a', 'Frontend system design'], ['58b', 'Final prep and mocks']]),
];
export const modules = parts.flatMap((p) => p.mods);
