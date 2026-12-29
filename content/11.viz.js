const s = (code, run, say) => ({ code, run, say });
export default {
  build: {
    type: 'domtree', title: 'Create, insert, move, remove', note: 'The yellow line runs next. Yellow nodes are new or have changed. A small label shows which variable holds a node.',
    html: '<ul id="list"><li>Tea</li></ul>',
    steps: [
      s('const list = document.querySelector("#list");', (d, v) => { v.list = d.querySelector('#list'); }, 'The page has a list with one item. The text "Tea" is a node of its own.'),
      s('const item = document.createElement("li");', (d, v) => { v.item = d.createElement('li'); }, 'The variable list now points to the element in the page.'),
      s('item.textContent = "Milk";', (d, v) => { v.item.textContent = 'Milk'; }, 'The new element exists only in memory. A user cannot see it.'),
      s('list.append(item);', (d, v) => { v.list.append(v.item); }, 'It has text now, but it is still not in the page.'),
      s('list.prepend(item);', (d, v) => { v.list.prepend(v.item); }, 'append put it at the end of the list. Next we insert the same node at the start.'),
      s('item.remove();', (d, v) => { v.item.remove(); }, 'It was moved, not copied. A node can be in only one place.'),
      { say: 'The node left the page, but the variable still holds it. You could insert it again.' },
    ],
  },
  live: {
    type: 'domtree', title: 'A live collection and a static list', note: 'Compare the two counts after each change.',
    html: '<ul><li>A</li><li>B</li></ul>',
    steps: [
      s('const live = document.getElementsByTagName("li");', (d, v) => { v.live = d.getElementsByTagName('li'); }, 'The page has two items.'),
      s('const fixed = document.querySelectorAll("li");', (d, v) => { v.fixed = d.querySelectorAll('li'); }, 'live is an HTMLCollection. It always shows the current page.'),
      s('document.querySelector("ul").append(document.createElement("li"));', (d) => { d.querySelector('ul').append(d.createElement('li')); }, 'fixed is a NodeList. It is a list of what was found at that moment.'),
      s('live[0].remove();', (d, v) => { v.live[0].remove(); }, 'An item was added. live has 3 items now, and fixed still has 2.'),
      { say: 'After removing the first item, live has 2. fixed did not change. It still holds the removed item A.' },
    ],
  },
  fragment: {
    type: 'domtree', title: 'A fragment is a box that disappears', note: 'Where are the items before and after the last line?',
    html: '<ul></ul>',
    steps: [
      s('const box = document.createDocumentFragment();', (d, v) => { v.box = d.createDocumentFragment(); }, 'The list in the page is empty.'),
      s('box.append(document.createElement("li"));', (d, v) => { v.box.append(d.createElement('li')); }, 'The fragment is a container that is not part of the page.'),
      s('box.append(document.createElement("li"));', (d, v) => { v.box.append(d.createElement('li')); }, 'It works like an element: we can add nodes to it.'),
      s('document.querySelector("ul").append(box);', (d, v) => { d.querySelector('ul').append(v.box); }, 'Two items are ready, and the page has not changed yet.'),
      { say: 'Only the content was inserted. The fragment is empty now, and there is no extra element in the page.' },
    ],
  },
};
