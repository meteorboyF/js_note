import { deleteDb, loadAll, resolveConflict, saveNote } from "./db.js";
import * as server from "./server.js";
import { sync } from "./sync.js";

const $ = (id) => document.getElementById(id);
const channel = new BroadcastChannel("jsnote-demo-42b");

// ---- URL state: ?note=ID&q=TEXT ----
function view() {
  const params = new URLSearchParams(location.search);
  return { id: params.get("note"), query: params.get("q") ?? "" };
}
function hrefFor(changes) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return url.href;
}
async function go(changes, { replace = false } = {}) {
  const href = hrefFor(changes);
  if (href !== location.href) history[replace ? "replaceState" : "pushState"](null, "", href);
  await render();
}

// ---- Draw everything from the database and the URL ----
let drawing = 0;
let edit = null; // what is typed, but not saved yet

function row(note, id) {
  const link = document.createElement("a");
  link.href = hrefFor({ note: note.id });
  link.textContent = note.title || "Untitled";
  if (note.id === id) link.setAttribute("aria-current", "true");
  if (note.conflict) {
    const hint = document.createElement("small");
    hint.textContent = "Changed on two devices";
    link.append(hint);
  }
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    save();
    go({ note: note.id });
  });
  const item = document.createElement("li");
  item.append(link);
  return item;
}

async function render() {
  const mine = ++drawing;
  const { notes, waiting } = await loadAll();
  if (mine !== drawing) return;
  const { id, query } = view();
  const wanted = query.toLowerCase();
  const found = notes
    .filter((note) => (note.title + "\n" + note.text).toLowerCase().includes(wanted))
    .sort((a, b) => b.updated - a.updated);
  $("list").replaceChildren(...found.map((note) => row(note, id)));
  $("empty").hidden = found.length > 0;
  if ($("search").value !== query) $("search").value = query;

  const note = notes.find((n) => n.id === id);
  $("editor").hidden = !note;
  $("other").disabled = !note;
  if (note) {
    const shown = edit?.id === id ? edit : note;
    if ($("title").value !== shown.title) $("title").value = shown.title;
    if ($("text").value !== shown.text) $("text").value = shown.text;
    $("conflict").hidden = !note.conflict;
    $("theirs").textContent = note.conflict?.deleted ? "It was deleted." : note.conflict ? note.conflict.title + "\n\n" + note.conflict.text : "";
  }
  document.title = note ? (note.title || "Untitled") + ", Offline notes" : "Offline notes";
  $("online").checked = server.isOnline();
  $("status").textContent = statusText(waiting, notes.filter((note) => note.conflict).length);
}

// ---- Save on this device, then sync ----
let timer = 0;
let retry = 0;
let delay = 1000;
let syncing = false;
let failed = false;

function statusText(waiting, conflicts) {
  if (conflicts > 0) return "Saved on this device. A note was changed on two devices. Please choose a version.";
  if (waiting === 0) return failed ? "Everything is sent. The server cannot be reached now." : "All changes are on the server.";
  const count = waiting === 1 ? "1 change waits" : `${waiting} changes wait`;
  return `Saved on this device. ${count} for the server.`;
}
function changed() {
  channel.postMessage("changed");
  return render();
}
async function save() {
  clearTimeout(timer);
  if (!edit) return;
  const mine = edit;
  await saveNote(mine.id, { title: mine.title, text: mine.text });
  if (edit === mine) edit = null;
  await changed();
  startSync();
}
async function startSync() {
  if (syncing) return;
  syncing = true;
  clearTimeout(retry);
  try {
    await sync(server.fetch);
    failed = false;
    delay = 1000;
  } catch {
    failed = true;
    delay = Math.min(delay * 2, 60_000);
  }
  syncing = false;
  await changed();
  const { waiting } = await loadAll();
  if (failed) retry = setTimeout(startSync, delay * (0.5 + Math.random() / 2));
  else if (waiting > 0) startSync();
}

// ---- Events ----
for (const field of [$("title"), $("text")]) {
  field.addEventListener("input", () => {
    edit = { id: view().id, title: $("title").value, text: $("text").value };
    clearTimeout(timer);
    timer = setTimeout(save, 300);
  });
}
$("search").addEventListener("input", () => go({ q: $("search").value }, { replace: true }));
$("new").addEventListener("click", async () => {
  await save();
  const id = crypto.randomUUID();
  await saveNote(id, { title: "New note", text: "" });
  await go({ note: id, q: "" });
  $("title").focus();
  $("title").select();
  startSync();
});
$("delete").addEventListener("click", async () => {
  const { id } = view();
  edit = null;
  await saveNote(id, { deleted: true });
  await go({ note: "" }, { replace: true });
  startSync();
});
$("conflict").addEventListener("click", async (event) => {
  const choice = event.target.closest("button")?.dataset.choice;
  if (!choice) return;
  await save();
  await resolveConflict(view().id, choice);
  await changed();
  startSync();
});

addEventListener("popstate", () => {
  save();
  render();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") save();
});
channel.addEventListener("message", render);
addEventListener("online", startSync);

// ---- The controls of the mock server ----
$("online").addEventListener("change", () => {
  server.setOnline($("online").checked);
  if ($("online").checked) startSync();
});
$("other").addEventListener("click", () => {
  if (server.changeOnOtherDevice(view().id)) startSync();
  else $("status").textContent = "The server does not know this note yet.";
});
$("lose").addEventListener("click", () => server.loseNextAnswer());
$("wipe").addEventListener("click", async () => {
  await deleteDb();
  server.wipe();
  location.href = location.pathname;
});

await render();
startSync();
