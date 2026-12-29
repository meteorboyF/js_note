// Real threads in Node. The main thread gives the turns, so that the unlucky order happens every time.
const threads = (body, order) => `const { Worker } = require("worker_threads");
const cells = new Int32Array(new SharedArrayBuffer(16)); // 0: the counter, 1: whose turn, 2 and 3: what each worker holds
cells[0] = 5;
const body = \`
  const { workerData: { cells, id } } = require("worker_threads");
  const turn = (work) => {
    for (let t; (t = Atomics.load(cells, 1)) !== id;) Atomics.wait(cells, 1, t);
    work();
    Atomics.store(cells, 1, 0); Atomics.notify(cells, 1);
  };
  let mine;
  const keep = () => { cells[1 + id] = mine; };
  ${body}
\`;
for (const id of [1, 2]) new Worker(body, { eval: true, workerData: { cells, id } });
const say = ${order};
show("Memory", { Memory: "count: " + cells[0] });
for (const [id, text] of say) {
  Atomics.store(cells, 1, id); Atomics.notify(cells, 1);
  while (Atomics.load(cells, 1) === id) Atomics.wait(cells, 1, id);
  const name = id === 1 ? "Worker A" : "Worker B";
  show(name, { Memory: "count: " + cells[0], [name]: text + " " + cells[1 + id] });
}`;
const S = (on, A, Memory, B, say) => [{ on, 'Worker A': A, Memory: 'count: ' + Memory, 'Worker B': B }, say];
export default {
  lost: {
    type: 'boxflow', env: 'node', title: 'Two workers add 1 to the same number', note: 'Real threads can do these steps in any order. This is one unlucky order. The check forces it with two real threads in Node.', pick: 'Code', boxes: ['Worker A', 'Memory', 'Worker B'],
    cases: [
      { label: 'cells[0]++', show: `// This line runs in both workers:
cells[0]++;

// The machine does three things:
let mine = cells[0]; // 1. read
mine = mine + 1;     // 2. add
cells[0] = mine;     // 3. write`, code: threads('turn(() => { mine = cells[0]; keep(); }); turn(() => { mine = mine + 1; keep(); }); turn(() => { cells[0] = mine; keep(); });', '[[1, "read"], [2, "read"], [1, "added, holds"], [1, "wrote"], [2, "added, holds"], [2, "wrote"]]'), steps: [
        S('Memory', '', 5, '', 'The counter is 5. Both workers want to add 1, so the result should be 7.'),
        S('Worker A', 'read 5', 5, '', 'cells[0]++ looks like one step, but it is three: read, add, write. A reads 5.'),
        S('Worker B', 'read 5', 5, 'read 5', 'B reads too, before A has written. It also gets 5.'),
        S('Worker A', 'added, holds 6', 5, 'read 5', 'A adds 1 to its own copy. The memory still says 5.'),
        S('Worker A', 'wrote 6', 6, 'read 5', 'A writes 6. B does not know that its 5 is old.'),
        S('Worker B', 'wrote 6', 6, 'added, holds 6', 'B adds 1 to its old copy.'),
        S('Worker B', 'wrote 6', 6, 'wrote 6', 'B writes 6 again. Two additions happened, but the counter grew by 1. One update is lost.'),
      ] },
      { label: 'Atomics.add(cells, 0, 1)', show: `// This line runs in both workers:
const before = Atomics.add(cells, 0, 1);`, code: threads('turn(() => { mine = Atomics.add(cells, 0, 1); keep(); });', '[[2, "added 1, before it was"], [1, "added 1, before it was"]]'), steps: [
        S('Memory', '', 5, '', 'The counter is 5 again.'),
        S('Worker B', '', 6, 'added 1, before it was 5', 'B comes first this time. Read, add and write are one step. Nobody can come in between.'),
        S('Worker A', 'added 1, before it was 6', 7, 'added 1, before it was 5', 'A comes next and sees 6, not the old 5. The result is 7, in every possible order.'),
      ] },
    ],
  },
  clone: {
    type: 'memory', title: 'What a message contains', note: 'postMessage copies data in the same way as structuredClone. The # numbers are object identities.',
    code: `const settings = { size: 3 };
const task = { name: "resize", settings, same: settings };
const received = structuredClone(task);
received.settings.size = 99;
console.log(task.settings.size);
console.log(received.same.size);`,
    steps: [
      [1, 'First an ordinary object is made.'],
      [2, 'task points to settings twice.'],
      [3, 'Now the clone. postMessage does the same with everything that you send.'],
      [4, 'received is a new object with a new inner object. There is one inner copy, not two: the clone keeps the shape of the connections.'],
      [5, 'We changed the copy. The original does not notice it.'],
      [6, 'same and settings are still one object, also in the copy.'],
      [null, 'Sender and receiver never share an ordinary object. So they cannot disturb each other.'],
    ],
  },
};
