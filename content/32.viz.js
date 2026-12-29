const server = `const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const delays = { ja: 200, jav: 60 };
const open = new Set(); // the mock server's open requests
const list = () => [...open].join("\\n");
`;
const mock = `async function search(text) { // a mock, not a real request
  open.add(text);
  show("Requests", { Requests: list() });
  await wait(delays[text]);
  open.delete(text);
  show("Requests", { Requests: list() });
  return "results for " + text;
}
`;
const user = `
async function main() {
  show("Input", { Input: "ja" });
  onInput("ja");
  await wait(20);
  show("Input", { Input: "jav" });
  onInput("jav");
}
main();`;
const S = (on, Input, Requests, Screen, say) => [{ on, Input, Requests, Screen }, say];
const start = [
  S('Input', 'ja', '', '', 'The user types "ja". The handler starts.'),
  S('Requests', 'ja', 'ja', '', 'The first request is open. This mock server needs 200 ms for "ja".'),
  S('Input', 'jav', 'ja', '', 'The user types one more letter. The first request is still open.'),
];
const flow = (size) => `const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;

const source = new ReadableStream({
  pull(controller) {
    n++;
    if (n > 5) return controller.close();
    controller.enqueue(n);
    show("Source", { Source: "made " + n, ...queue(controller) });
  },
}, { highWaterMark: ${size} });

async function main() {
  await wait(40);
  show("Reader", { Reader: "starts" });
  for await (const chunk of source) {
    show("Reader", { Reader: "works on " + chunk, ...queue(undefined, chunk) });
    await wait(40);
  }
  show("Reader", { Reader: "finished", ...queue(undefined, 5) });
}
main();`;
// The picture of the queue is calculated from the real desiredSize.
const setup = (size) => `let ctl; const queue = (c = ctl, last = 0) => { ctl = c; if (last === 5 && n > 5) return { Queue: '', 'Free places': 'closed' }; const free = c.desiredSize, k = ${size} - free, made = Math.min(n, 5); return { Queue: Array.from({ length: k }, (_, i) => made - k + 1 + i).join(' '), 'Free places': String(free) }; };\n`;
const F = (on, Source, Queue, free, Reader, say) => [{ on, Source, Queue, 'Free places': free, Reader }, say];
export default {
  race: {
    type: 'boxflow', title: 'Two requests, and the first one answers last', note: 'The server is a mock with fixed waiting times. The order of the steps comes from a real run.', pick: 'Protection', boxes: ['Input', 'Requests', 'Screen'],
    cases: [
      { label: 'none', code: server + mock + `
async function onInput(text) {
  const result = await search(text);
  show("Screen", { Screen: result });
}
` + user, wait: 600, steps: [
      ...start,
      S('Requests', 'jav', 'ja\njav', '', 'Now two requests are open. The one for "jav" needs only 60 ms.'),
      S('Requests', 'jav', 'ja', '', 'The second request answers first.'),
      S('Screen', 'jav', 'ja', 'results for jav', 'The screen is correct. Most tests stop here.'),
      S('Requests', 'jav', '', 'results for jav', 'The old request for "ja" answers now.'),
      S('Screen', 'jav', '', 'results for ja', 'The old answer replaces the new one. The input says "jav", but the screen shows results for "ja". This is the bug.'),
    ] },
      { label: 'ignore old answers', code: server + mock + `
let latest = 0;
async function onInput(text) {
  const id = ++latest;
  const result = await search(text);
  if (id !== latest) return;
  show("Screen", { Screen: result });
}
` + user, wait: 600, steps: [
      ...start,
      S('Requests', 'jav', 'ja\njav', '', 'Now two requests are open. The one for "jav" needs only 60 ms.'),
      S('Requests', 'jav', 'ja', '', 'The second request answers first.'),
      S('Screen', 'jav', 'ja', 'results for jav', 'The screen is correct. Most tests stop here.'),
      S('Requests', 'jav', '', 'results for jav', 'The old request for "ja" answers now. Its id is not the latest one, so the handler returns and the screen stays correct.'),
    ] },
      { label: 'abort the old request', code: server + `
function search(text, signal) { // a mock, not a real request
  return new Promise((resolve, reject) => {
    open.add(text);
    show("Requests", { Requests: list() });
    const timer = setTimeout(() => {
      open.delete(text);
      show("Requests", { Requests: list() });
      resolve("results for " + text);
    }, delays[text]);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      open.delete(text);
      show("Requests", { Requests: list() });
      reject(signal.reason);
    }, { once: true });
  });
}

let controller;
async function onInput(text) {
  controller?.abort();
  controller = new AbortController();
  try {
    const result = await search(text, controller.signal);
    show("Screen", { Screen: result });
  } catch (error) {
    if (error.name !== "AbortError") throw error;
  }
}
` + user, wait: 600, steps: [
      ...start,
      S('Requests', 'jav', '', '', 'Before the new request starts, the handler aborts the old one. The server mock stops its timer.'),
      S('Requests', 'jav', 'jav', '', 'The new request starts. It is the only one that is open.'),
      S('Requests', 'jav', '', '', 'It answers.'),
      S('Screen', 'jav', '', 'results for jav', 'The screen is correct, and no work was done for an answer that nobody needs.'),
    ] },
    ],
  },
  pressure: {
    type: 'boxflow', title: 'A fast source and a slow reader', note: 'The source could make all five chunks at once. The queue tells it when to wait.', pick: 'highWaterMark', boxes: ['Source', 'Queue', 'Free places', 'Reader'],
    cases: [{ label: '2', setup: setup(2), code: flow(2), wait: 600, steps: [
      F('Source', 'made 1', '1', '1', '', 'Nobody reads yet, but the stream calls pull at once to fill its queue. One place is still free.'),
      F('Source', 'made 2', '1 2', '0', '', 'pull is called again. desiredSize is 0 now, so the stream stops asking. This is backpressure.'),
      F('Reader', 'made 2', '1 2', '0', 'starts', 'After 40 ms the reader starts. Nothing was made while it was away.'),
      F('Source', 'made 3', '2 3', '0', 'starts', 'The reader takes chunk 1, so one place is free. The stream calls pull, and chunk 3 fills the place.'),
      F('Reader', 'made 3', '2 3', '0', 'works on 1', 'The reader works on chunk 1 for 40 ms. The source waits.'),
      F('Source', 'made 4', '3 4', '0', 'works on 1', 'The reader takes chunk 2. Again the source may make exactly one more.'),
      F('Reader', 'made 4', '3 4', '0', 'works on 2', 'The slow reader now sets the speed of the fast source.'),
      F('Source', 'made 5', '4 5', '0', 'works on 2', 'The last chunk is made.'),
      F('Reader', 'made 5', '4 5', '0', 'works on 3', 'pull was called once more and closed the stream. The two chunks in the queue can still be read.'),
      F('Reader', 'made 5', '5', '1', 'works on 4', 'One chunk is left. A place is free, but a closing stream does not call pull again.'),
      F('Reader', 'made 5', '', 'closed', 'works on 5', 'The queue is empty, so the stream is closed now.'),
      F('Reader', 'made 5', '', 'closed', 'finished', 'The for await loop ends. There were never more than two chunks in the queue.'),
    ] }, { label: '0 (make nothing before it is needed)', setup: setup(0), code: flow(0), wait: 600, steps: [
      F('Reader', '', '', '', 'starts', 'With highWaterMark 0, nothing was made before the reader came.'),
      F('Source', 'made 1', '', '0', 'starts', 'The loop asks for a chunk, and only now pull is called. The chunk goes directly to the waiting reader, so the queue stays empty.'),
      F('Reader', 'made 1', '', '0', 'works on 1', 'The reader works. The source does nothing in this time.'),
      F('Source', 'made 2', '', '0', 'works on 1', 'When the reader is ready again, it asks for the next chunk.'),
      F('Reader', 'made 2', '', '0', 'works on 2', 'Every chunk is made as late as possible.'),
      F('Source', 'made 3', '', '0', 'works on 2', 'The same again: ask, make, use.'),
      F('Reader', 'made 3', '', '0', 'works on 3', 'This saves memory, but the reader has to wait for each chunk.'),
      F('Source', 'made 4', '', '0', 'works on 3', 'One chunk at a time.'),
      F('Reader', 'made 4', '', '0', 'works on 4', 'For slow sources, a small queue is usually better, because it hides the waiting time.'),
      F('Source', 'made 5', '', '0', 'works on 4', 'This is the last chunk.'),
      F('Reader', 'made 5', '', '0', 'works on 5', 'This time close has not been called yet. The next request for a chunk does it.'),
      F('Reader', 'made 5', '', 'closed', 'finished', 'pull was called a sixth time and closed the stream. The loop ends.'),
    ] }],
  },
};
