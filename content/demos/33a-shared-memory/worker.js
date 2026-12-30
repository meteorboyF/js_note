// Adds 1 to the same shared number many times, with or without Atomics.
onmessage = ({ data: { buffer, times, safe } }) => {
  const cells = new Int32Array(buffer);
  Atomics.add(cells, 1, 1); // cell 1: how many workers are ready
  while (Atomics.load(cells, 1) < 2) { /* start together */ }
  if (safe) for (let i = 0; i < times; i++) Atomics.add(cells, 0, 1);
  else for (let i = 0; i < times; i++) cells[0]++;
  postMessage("done");
};
