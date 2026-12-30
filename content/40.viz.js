const klass = `class UserCard extends HTMLElement {
  static observedAttributes = ["name"];
  constructor() { super(); log.push("constructor"); }
  connectedCallback() { log.push("connected"); }
  disconnectedCallback() { log.push("disconnected"); }
  attributeChangedCallback(attr, old, now) { log.push(attr + ": " + old + " → " + now); }
}`;
const s = (code, fires, defined, connected, say) => ({ code, fires, defined, connected, say });
const none = { defined: null, connected: null };
const el = (id, tag, text, slot) => ({ id, tag, text, ...(slot ? { slot } : {}) });
export default {
  lifecycle: {
    type: 'lifecycle', title: 'When does each callback run?', klass,
    note: 'The class UserCard watches only the attribute name. The yellow line has just run, and the yellow callbacks ran because of it.',
    cases: [
      { label: 'Created with JavaScript', element: 'card', start: none, say: 'The class is written, but no element exists. Go through the lines and guess which callbacks run.', steps: [
        s('customElements.define("user-card", UserCard);', [], null, null, 'The browser now knows the name. There is no such element in the page, so nothing else happens.'),
        s('const card = document.createElement("user-card");', ['constructor'], true, false, 'The constructor runs. The element exists, but it is not in the page.'),
        s('card.setAttribute("name", "Ada");', ['name: null → Ada'], true, false, 'name is in observedAttributes. The callback runs, although the element is not in the page yet.'),
        s('card.setAttribute("title", "Hi");', [], true, false, 'title is not in the list, so there is no callback.'),
        s('document.body.append(card);', ['connected'], true, true, 'Now it is in the document. This is the place to start timers and listeners.'),
        s('card.remove();', ['disconnected'], true, false, 'It left the document. Clean up here. The object still exists, and it can come back.'),
      ] },
      { label: 'In the HTML first, defined later', element: 'document.querySelector("user-card")', html: '<user-card name="Ada"></user-card>', start: { defined: false, connected: true }, say: 'The HTML already has <user-card name="Ada">. The browser does not know this name, so it is a plain element without behaviour.', steps: [
        s('const card = document.querySelector("user-card");', [], false, true, 'You can find it and use it as a normal element.'),
        s('card.setAttribute("name", "Eve");', [], false, true, 'The attribute changes, but no class is listening.'),
        s('customElements.define("user-card", UserCard);', ['constructor', 'name: null → Eve', 'connected'], true, true, 'This is an upgrade. All waiting elements get the class: first the constructor, then one call for each watched attribute, then connected.'),
        s('card.setAttribute("name", "Eve");', ['name: Eve → Eve'], true, true, 'The same value again also calls the callback. Compare old and new yourself if this matters.'),
      ] },
      { label: 'Moved to another place', element: 'card', html: '<div id="a"></div><div id="b"></div>', start: none, say: 'Two empty boxes, a and b. What happens when an element moves from one to the other?', steps: [
        s('customElements.define("user-card", UserCard);', [], null, null, 'The name is known.'),
        s('const card = new UserCard();', ['constructor'], true, false, 'After define, new works too.'),
        s('document.getElementById("a").append(card);', ['connected'], true, true, 'It enters the document for the first time.'),
        s('document.getElementById("b").append(card);', ['disconnected', 'connected'], true, true, 'A move is a removal and an insertion. So connectedCallback can run many times for one element.'),
        s('document.getElementById("b").replaceChildren();', ['disconnected'], true, false, 'Removing it by emptying the parent also counts.'),
      ] },
      { label: 'Through innerHTML and a clone', element: 'document.querySelector("user-card")', html: '<div id="a"></div>', start: none, say: 'The element can also come from text or from a copy.', steps: [
        s('customElements.define("user-card", UserCard);', [], null, null, 'The name is known.'),
        s('const box = document.getElementById("a");', [], null, null, 'An empty box.'),
        s('box.innerHTML = \'<user-card name="Ada"></user-card>\';', ['constructor', 'name: null → Ada', 'connected'], true, true, 'One line, three callbacks, in the same order as in an upgrade.'),
        s('const copy = box.firstChild.cloneNode();', ['constructor', 'name: null → Ada'], true, true, 'A clone is a new element, so the constructor runs. The attribute is copied. The clone is not in the page. The panel shows the first element.'),
        s('box.append(copy);', ['connected'], true, true, 'Now the clone is connected too.'),
      ] },
    ],
  },
  slots: {
    type: 'slotmap', title: 'Which child goes into which slot?', host: 'my-card', name: 'card',
    note: 'The shadow tree has a slot "title", a heading line, and a slot without a name. The children never leave the light DOM. They are only shown in another place.',
    shadow: [{ slot: 'title', fallback: 'No title' }, { tag: 'hr', text: '' }, { slot: '', fallback: 'Nothing here yet' }],
    light: [],
    steps: [
      { say: 'The element has no children. Both slots show their own content. This is called fallback content.' },
      { code: 'card.append(Object.assign(document.createElement("p"), { textContent: "Hello" }));', run: (l) => [...l, el(1, 'p', 'Hello')], say: 'A child without a slot attribute goes into the slot without a name. The fallback disappears.' },
      { code: 'card.insertAdjacentHTML("beforeend", \'<b slot="title">Ada</b>\');', run: (l) => [...l, el(2, 'b', 'Ada', 'title')], say: 'The name in the slot attribute decides, not the order. The title is shown above, although it is the second child.' },
      { code: 'card.insertAdjacentHTML("beforeend", \'<i slot="footer">Bye</i>\');', run: (l) => [...l, el(3, 'i', 'Bye', 'footer')], say: 'There is no slot with the name footer. The element is in the DOM, but it is not shown.' },
      { code: 'card.lastElementChild.slot = "title";', run: (l) => l.map((c) => (c.id === 3 ? { ...c, slot: 'title' } : c)), say: 'A slot can take several children. They keep the order that they have in the light DOM.' },
      { code: 'card.querySelector("b").removeAttribute("slot");', run: (l) => l.map((c) => (c.id === 2 ? el(2, 'b', 'Ada') : c)), say: 'Without the attribute, Ada moves to the slot without a name. Nothing was moved in the light DOM.' },
      { code: 'card.replaceChildren();', run: () => [], say: 'No children, so the fallback content is back.' },
    ],
  },
};
