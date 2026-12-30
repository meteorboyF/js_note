const mock = `<script>
$.ajaxTransport("+*", (options) => ({ send(headers, done) { setTimeout(() => done(200, "OK", { text: '{"name":"Ada"}' }, "content-type: application/json"), 20); }, abort() {} }));
<\/script>`;
export default {
  ajax: {
    type: 'pagelog', lib: 'jquery4', wait: 200, title: 'The life of one request', note: 'A mock answers after 20 ms. The yellow line has just printed. Say which line comes next.', html: mock,
    code: `$(document).on("ajaxStart", () => console.log("ajaxStart"));
$(document).on("ajaxStop", () => console.log("ajaxStop"));

$.ajax("/api/user", {
  beforeSend() { console.log("beforeSend"); },
  success(user) { console.log("success", user.name); },
  complete() { console.log("complete"); },
})
  .then((user) => { console.log("then", user.name); })
  .done((x) => { console.log("done after then"); });
console.log("end of the script");`,
    steps: [
      { line: null, say: 'Four callbacks are in the options or the chain, and two global events watch all requests of the page.' },
      { line: 1, log: 'ajaxStart', say: 'No other request was running, so the global event ajaxStart comes first. Show a loading indicator here.' },
      { line: 5, log: 'beforeSend', say: 'beforeSend can still add a header, or cancel the request with return false.' },
      { line: 11, log: 'end of the script', say: 'The request is on its way. The script does not wait for it.' },
      { line: 6, log: 'success Ada', say: 'The answer has arrived, and jQuery has turned the JSON text into an object.' },
      { line: 7, log: 'complete', say: 'complete runs after success or error. It runs in both cases.' },
      { line: 2, log: 'ajaxStop', say: 'No request is running any more. Hide the loading indicator here.' },
      { line: 9, log: 'then Ada', say: 'then is asynchronous, as in a real promise. It comes after all direct callbacks.' },
      { line: 10, log: 'done after then', say: 'This done belongs to the new object that then returned, so it is the last one.' },
    ],
  },
  deferred: {
    type: 'pagelog', lib: 'jquery4', wait: 100, title: 'done runs now, then runs later', note: 'Two objects, resolved in the same way. Compare the moments.', html: '', watch: { 'state of d': 'd.state()' },
    code: `const d = $.Deferred();
d.then(() => console.log("jQuery then"));
d.done(() => console.log("jQuery done"));

const { promise, resolve } = Promise.withResolvers();
promise.then(() => console.log("Promise then"));

console.log("before resolve");
d.resolve();
console.log("after d.resolve()");
resolve();
console.log("after resolve()");`,
    steps: [
      { line: null, say: 'A jQuery Deferred and a real promise. Both have a callback and wait.' },
      { line: 8, log: 'before resolve', w: { 'state of d': 'pending' }, say: 'Nothing is decided yet, so no callback has run.' },
      { line: 3, log: 'jQuery done', w: { 'state of d': 'resolved' }, say: 'We are still inside d.resolve() on line 9. done callbacks run immediately, before the next line.' },
      { line: 10, log: 'after d.resolve()', w: { 'state of d': 'resolved' }, say: 'The then callback of the Deferred was added first, but it has not run yet.' },
      { line: 12, log: 'after resolve()', w: { 'state of d': 'resolved' }, say: 'The real promise is resolved too. Its callback waits until the script has ended.' },
      { line: 6, log: 'Promise then', w: { 'state of d': 'resolved' }, say: 'Promise callbacks run as soon as the current code is finished (module 29).' },
      { line: 2, log: 'jQuery then', w: { 'state of d': 'resolved' }, say: 'jQuery uses a timer for its then, so it comes last. Never write code that depends on this order.' },
    ],
  },
};
