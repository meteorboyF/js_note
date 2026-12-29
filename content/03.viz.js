export default {
  precedence: {
    type: 'expression', title: 'Watch an expression being worked out', note: 'The yellow part is worked out next. The first step shows how the engine groups the expression.',
    vars: { a: 0, b: 5, text: '', none: null },
    presets: ['2 + 3 * 4 ** 2', '10 - 4 - 3', '2 ** 3 ** 2', '1 < 2 < 3', '3 > 2 > 1', '"5" + 1 - 1', '!a === true', '!(a === 1)', 'typeof 1 + 1', '-7 % 3', '(2 + 3) * 4', 'b > 3 ? "big" : "small"', '1n + 1'],
  },
  shortcircuit: {
    type: 'expression', title: 'Short-circuiting', note: 'See which part never runs, and which value comes out.',
    vars: { count: 0, name: '', user: { name: 'Ada', address: null }, guest: null },
    presets: ['count || 10', 'count ?? 10', 'name || "Anonymous"', 'name ?? "Anonymous"', 'user && user.name', 'guest && guest.name', 'guest?.name', 'guest?.name ?? "Guest"', 'user.address?.city.length', 'user.address.city', '0 || "" || null', '1 && 2 && 3', 'false || true && false', '(null || undefined) ?? "x"'],
  },
};
