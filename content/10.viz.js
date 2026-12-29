export default {
  unwind: {
    type: 'stepper', title: 'An error climbs up the call stack', note: 'Count the frames on the stack before and after the throw.',
    code: `function parse(text) {
  if (text === "") {
    throw new Error("empty");
  }
  return Number(text);
}
function load(text) {
  const n = parse(text);
  console.log("loaded", n);
}
try {
  load("");
  console.log("ok");
} catch (error) {
  console.log("caught", error.message);
}
console.log("still running");`,
    steps: [
      [11, 'The try block starts. Errors from inside it can be caught below.'],
      [12, 'load is called with an empty text.'],
      [8, 'load calls parse and waits for the result.'],
      [2, 'We are two calls deep. Is the text empty? Yes.'],
      [3, 'throw stops this function at once. parse has no try, so the error goes to load.'],
      [15, 'load has no try either, so its next line never ran. The first catch on the way up gets the error.'],
      [17, 'The error is handled, so the program goes on after the try statement.'],
      [null, 'The lines "loaded" and "ok" were never printed.'],
    ],
  },
  fin: {
    type: 'stepper', title: 'finally runs even after return', note: 'Watch when read() leaves the call stack.',
    code: `function read() {
  try {
    console.log("open");
    return "data";
  } finally {
    console.log("close");
  }
}
console.log(read());`,
    steps: [
      [9, 'read is called.'],
      [2, 'The try block starts.'],
      [3, 'First the resource is opened.'],
      [4, 'return prepares the value "data". But the function does not end yet.'],
      [6, 'finally always runs before the function ends.'],
      [null, 'Only then does the caller get "data".'],
    ],
  },
};
