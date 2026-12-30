const s = (line, tx, waiting, sees, disk, say, logs) => ({ line, tx, waiting, sees, disk, say, logs });
const OLD = [[1, 'old']], NEW = [[1, 'new']];
export default {
  transaction: {
    type: 'idbflow', title: 'The life of a transaction', note: 'The database has one note: id 1 with the text "old". The yellow line runs next. Watch when the transaction is active.',
    cases: [
      { label: 'Read, change, save', code: `const tx = db.transaction("notes", "readwrite");
const store = tx.objectStore("notes");
const request = store.get(1);
request.onsuccess = () => {
  const note = request.result;
  note.text = "new";
  store.put(note);
};
tx.oncomplete = () => {
  console.log("saved");
};
console.log("code finished");`, steps: [
        s(1, 'none', 0, null, OLD, 'We ask for a transaction that may read and write the store "notes".'),
        s(2, 'active', 0, OLD, OLD, 'The transaction exists and is active. It takes requests until this piece of code is finished.'),
        s(3, 'active', 0, OLD, OLD, 'get does not return the note. It returns a request, and the work happens later.'),
        s(4, 'active', 1, OLD, OLD, 'One request is waiting. We say what to do when it is finished.'),
        s(9, 'active', 1, OLD, OLD, 'We also say what to do when the whole transaction is complete.'),
        s(12, 'active', 1, OLD, OLD, 'The last line of the program. Nothing has been read yet.'),
        s(null, 'inactive', 1, OLD, OLD, 'The code has ended, so the transaction is inactive. It does not finish, because one request is still waiting.', ['code finished']),
        s(5, 'active', 0, OLD, OLD, 'The note has arrived. While this handler runs, the transaction is active again.', ['code finished']),
        s(6, 'active', 0, OLD, OLD, 'note is a copy. Changing it does not change the database.', ['code finished']),
        s(7, 'active', 0, OLD, OLD, 'Only put writes it back. The transaction is active, so this is allowed.', ['code finished']),
        s(null, 'inactive', 1, NEW, OLD, 'Inside the transaction, the new text is visible. Other transactions still cannot see it.', ['code finished']),
        s(10, 'finished', 0, null, NEW, 'No request was left, so the transaction committed by itself. Now complete fires.', ['code finished']),
        s(null, 'finished', 0, null, NEW, 'The note is saved. Report success to the user here, not in the success event of put.', ['code finished', 'saved']),
      ] },
      { label: 'Waiting for something else', code: `const tx = db.transaction("notes", "readwrite");
const store = tx.objectStore("notes");
store.put({ id: 1, text: "new" });
await wait(50);
try {
  store.put({ id: 2, text: "second" });
} catch (error) {
  console.log(error.name);
}`, steps: [
        s(1, 'none', 0, null, OLD, 'This program writes, waits 50 ms for something else, and wants to write again.'),
        s(2, 'active', 0, OLD, OLD, 'The transaction is active.'),
        s(3, 'active', 0, OLD, OLD, 'The first write starts.'),
        s(4, 'active', 1, OLD, OLD, 'Now we wait for a timer. It could also be a fetch.'),
        s(null, 'inactive', 1, NEW, OLD, 'The function is paused. The transaction has one request and nothing else to do.'),
        s(null, 'finished', 0, null, NEW, 'The request is done and no new one came. So the transaction has committed, long before the timer is ready.'),
        s(5, 'finished', 0, null, NEW, 'The 50 ms are over, and the program goes on.'),
        s(6, 'finished', 0, null, NEW, 'We try to use the old transaction.'),
        s(8, 'finished', 0, null, NEW, 'put throws, because the transaction is finished.'),
        s(null, 'finished', 0, null, NEW, 'The second note was never saved. Do the waiting before you open the transaction.', ['TransactionInactiveError']),
      ] },
      { label: 'One error undoes everything', code: `const tx = db.transaction("notes", "readwrite");
const store = tx.objectStore("notes");
store.put({ id: 2, text: "second" });
store.add({ id: 1, text: "again" });
tx.onabort = () => {
  console.log("undone:", tx.error.name);
};`, steps: [
        s(1, 'none', 0, null, OLD, 'Two writes in one transaction. The second one will fail.'),
        s(2, 'active', 0, OLD, OLD, 'The transaction is active.'),
        s(3, 'active', 0, OLD, OLD, 'put writes a new note with id 2.'),
        s(4, 'active', 1, OLD, OLD, 'add wants a new note with id 1. But id 1 exists already.'),
        s(5, 'active', 2, OLD, OLD, 'Two requests are waiting. We listen for an abort.'),
        s(null, 'inactive', 1, [...OLD, [2, 'second']], OLD, 'The first write worked. Inside the transaction, note 2 is visible.'),
        s(6, 'finished', 0, null, OLD, 'The second write failed with an error that nobody handled. So the whole transaction was aborted.'),
        s(null, 'finished', 0, null, OLD, 'Note 2 is gone too. A transaction is all or nothing.', ['undone: ConstraintError']),
      ] },
    ],
  },
};
