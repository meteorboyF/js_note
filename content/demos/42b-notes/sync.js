import { promisify, transact } from "./db.js";

const API = "https://mock.example/notes";

// Our change was refused with 409. What does that mean?
export function judge(mine, theirs, sent) {
  if (sent.includes(theirs.change)) return "own";
  const same = (key) => (mine[key] ?? "") === (theirs[key] ?? "");
  const bothDeleted = Boolean(mine.deleted) && Boolean(theirs.deleted);
  if (bothDeleted || (same("title") && same("text") && !mine.deleted && !theirs.deleted)) return "same";
  return mine.deleted ? "theirs" : "conflict";
}

async function pushNote(fetch, id) {
  const job = await transact("readwrite", async ({ notes, outbox }) => {
    const entry = await promisify(outbox.get(id));
    if (!entry) return null;
    outbox.put({ ...entry, sent: [...entry.sent, entry.change] });
    return { entry, note: await promisify(notes.get(id)) };
  });
  if (!job) return;

  const { title, text, deleted = false } = job.note;
  const response = await fetch(`${API}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "If-Match": String(job.entry.base),
      "Idempotency-Key": job.entry.change,
    },
    body: JSON.stringify({ title, text, deleted }),
  });
  if (!response.ok && response.status !== 409) throw new Error("The server answered " + response.status);
  const { note: theirs } = await response.json();

  const again = await transact("readwrite", async ({ notes, outbox }) => {
    const entry = await promisify(outbox.get(id));
    const note = await promisify(notes.get(id));
    if (!entry || !note) return false;
    const verdict = response.ok ? "saved" : judge(note, theirs, job.entry.sent);
    if (verdict === "conflict") {
      const { title, text, deleted, version } = theirs;
      notes.put({ ...note, conflict: { title, text, deleted, version } });
      outbox.delete(id);
      return false;
    }
    const edited = entry.change !== job.entry.change;
    if (verdict === "own" || (verdict === "saved" && edited)) {
      notes.put({ ...note, version: theirs.version });
      outbox.put({ ...entry, base: theirs.version, sent: [] });
      return true;
    }
    if (theirs.deleted) notes.delete(id);
    else notes.put({ id, title: theirs.title, text: theirs.text, version: theirs.version, updated: note.updated });
    outbox.delete(id);
    return false;
  });
  if (again) await pushNote(fetch, id);
}

async function push(fetch) {
  const entries = await transact("readonly", ({ outbox }) => promisify(outbox.getAll()));
  entries.sort((a, b) => a.queued - b.queued);
  for (const { id } of entries) await pushNote(fetch, id);
}

async function pull(fetch) {
  const since = (await transact("readonly", ({ meta }) => promisify(meta.get("cursor")))) ?? 0;
  const response = await fetch(`${API}?since=${since}`);
  if (!response.ok) throw new Error("The server answered " + response.status);
  const { notes: changed, cursor } = await response.json();
  await transact("readwrite", async ({ notes, outbox, meta }) => {
    for (const { id, title, text, deleted, version } of changed) {
      if (await promisify(outbox.get(id))) continue;
      const mine = await promisify(notes.get(id));
      if (mine && mine.version >= version) continue;
      if (mine?.conflict) notes.put({ ...mine, conflict: { title, text, deleted, version } });
      else if (deleted) notes.delete(id);
      else notes.put({ id, title, text, version, updated: Date.now() });
    }
    meta.put(cursor, "cursor");
  });
}

// Only one tab at a time may sync.
export const sync = (fetch) => navigator.locks.request("jsnote-demo-42b-sync", async () => {
  await push(fetch);
  await pull(fetch);
});
