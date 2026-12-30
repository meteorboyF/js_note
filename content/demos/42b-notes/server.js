// A mock. It plays a server and the network, and keeps its data in localStorage.
const KEY = "jsnote-demo-42b:server";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const read = () => JSON.parse(localStorage.getItem(KEY)) ?? { online: true, lose: false, counter: 0, notes: {} };
const write = (state) => localStorage.setItem(KEY, JSON.stringify(state));

export const isOnline = () => read().online;
export const setOnline = (online) => write({ ...read(), online });
export const loseNextAnswer = () => write({ ...read(), lose: true });
export const wipe = () => localStorage.removeItem(KEY);

function store(state, id, fields, change) {
  state.counter++;
  state.notes[id] = { ...fields, id, version: state.counter, change };
  write(state);
  return state.notes[id];
}

export function changeOnOtherDevice(id) {
  const state = read();
  const note = state.notes[id];
  if (!note) return false;
  store(state, id, { ...note, text: note.text + "\n(written on another device)" }, "other-" + state.counter);
  return true;
}

function answer(request, url, body) {
  const state = read();
  if (request.method === "GET" && url.pathname === "/notes") {
    const since = Number(url.searchParams.get("since"));
    const notes = Object.values(state.notes).filter((note) => note.version > since);
    return Response.json({ notes, cursor: state.counter });
  }
  if (request.method === "PUT") {
    const id = url.pathname.split("/").at(-1);
    const old = state.notes[id];
    const change = request.headers.get("idempotency-key");
    if (old?.change === change) return Response.json({ note: old });
    if ((old?.version ?? 0) !== Number(request.headers.get("if-match"))) {
      return Response.json({ note: old ?? { id, deleted: true, version: 0 } }, { status: 409 });
    }
    return Response.json({ note: store(state, id, body, change) });
  }
  return new Response("Not found", { status: 404 });
}

export async function fetch(input, init) {
  const request = new Request(input, init);
  const body = request.method === "PUT" ? await request.json() : null;
  await wait(60);
  if (!read().online) throw new TypeError("mock: no connection");
  const response = answer(request, new URL(request.url), body);
  await wait(60);
  const state = read();
  if (state.lose) {
    write({ ...state, lose: false });
    throw new TypeError("mock: the answer was lost");
  }
  return response;
}
