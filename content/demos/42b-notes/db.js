const NAME = "jsnote-demo-42b-notes";
let opening = null;

export const promisify = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

function openDb() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("notes", { keyPath: "id" });
      db.createObjectStore("outbox", { keyPath: "id" });
      db.createObjectStore("meta");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      resolve(db);
    };
  });
  return opening;
}

// Runs work({ notes, outbox, meta }) in one transaction: all or nothing.
export async function transact(mode, work) {
  const db = await openDb();
  const tx = db.transaction(["notes", "outbox", "meta"], mode);
  const done = new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException("Aborted", "AbortError"));
  });
  const stores = Object.fromEntries([...tx.objectStoreNames].map((name) => [name, tx.objectStore(name)]));
  let result;
  try {
    result = await work(stores);
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // a failed request has already aborted it
    }
    await done.catch(() => {});
    throw error;
  }
  await done;
  return result;
}

export const loadAll = () => transact("readonly", async ({ notes, outbox }) => {
  const [all, waiting] = await Promise.all([promisify(notes.getAll()), promisify(outbox.count())]);
  return { notes: all.filter((note) => !note.deleted), waiting };
});

// Puts the change of a note into the outbox. One entry per note, with a new change id.
async function enqueue(outbox, note) {
  const entry = await promisify(outbox.get(note.id));
  outbox.put({
    id: note.id,
    base: entry?.base ?? note.version,
    queued: entry?.queued ?? Date.now(),
    sent: entry?.sent ?? [],
    change: crypto.randomUUID(),
  });
}

// The note and its outbox entry are written in the same transaction.
export const saveNote = (id, fields) => transact("readwrite", async ({ notes, outbox }) => {
  const old = (await promisify(notes.get(id))) ?? { id, title: "", text: "", version: 0 };
  const note = { ...old, ...fields, updated: Date.now() };
  notes.put(note);
  if (!note.conflict) await enqueue(outbox, note);
});

export const resolveConflict = (id, choice) => transact("readwrite", async ({ notes, outbox }) => {
  const { conflict, ...mine } = await promisify(notes.get(id));
  const { version, ...theirs } = conflict;
  if (choice === "mine") {
    const note = { ...mine, version, updated: Date.now() };
    notes.put(note);
    await enqueue(outbox, note);
    return;
  }
  if (choice === "both") {
    const copy = { ...mine, id: crypto.randomUUID(), title: mine.title + " (my copy)", version: 0, updated: Date.now() };
    notes.put(copy);
    await enqueue(outbox, copy);
  }
  if (theirs.deleted) notes.delete(id);
  else notes.put({ ...mine, ...theirs, version });
});

export async function deleteDb() {
  if (opening) (await opening).close();
  opening = null;
  await promisify(indexedDB.deleteDatabase(NAME));
}
