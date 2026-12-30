const down = (...t) => t.map((x) => ({ t: x, up: false })), up = (...t) => t.map((x) => ({ t: x, up: true }));
export default {
  wrap: {
    type: 'stepper', title: 'An error travels up through the layers', note: 'Each layer decides: handle it, add something, or let it pass.',
    code: `function query(id) {
  throw new Error("socket closed");
}
function loadUser(id) {
  try {
    return query(id);
  } catch (cause) {
    throw new Error("cannot load user " + id, { cause });
  }
}
function getName(id) {
  const user = loadUser(id);
  return user.name;
}
function showUser(id) {
  try {
    console.log(getName(id));
  } catch (error) {
    console.log("Please try again");
    console.log("log:", error.message);
    console.log("log:", error.cause.message);
  }
}
showUser(7);`,
    steps: [
      [24, 'Somebody opens the page of user 7.'],
      [16, 'showUser is a border: a task starts here. So it has a try block.'],
      [17, 'It asks for the name. getName has no try. It could not do anything useful with an error.'],
      [12, 'getName needs the user.'],
      [5, 'loadUser knows what the task means, so it prepares to add this information.'],
      [6, 'It asks the lowest layer.'],
      [2, 'Here the problem happens. This layer knows only that a socket closed.'],
      [8, 'The error arrives in loadUser. It throws a new one with a better message and keeps the old one as cause.'],
      [19, 'getName was skipped: it has no catch. Now we are at the border. The user gets a simple text.'],
      [20, 'The log gets the message of the upper layer: which task failed.'],
      [21, 'And the cause: why it failed.'],
      [null, 'One error, two texts, one log entry. The program is still running.'],
    ],
  },
  breaker: {
    type: 'breaker', lib: 'breaker', title: 'A circuit breaker at work', note: 'The service goes down and comes back later. Which calls reach it?',
    limit: 3, wait: 1000, calls: [...up(100), ...down(300, 500, 700), ...down(900, 1300), ...down(1750), ...up(2100, 2800, 3000)],
    intro: 'The circuit is closed. After 3 failures in a row it will open for 1000 ms.',
    end: 'Between 700 and 2800 ms, the broken service got only one call.',
  },
};
