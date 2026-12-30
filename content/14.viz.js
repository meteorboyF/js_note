const s = (code, run, say) => ({ code, run, say });
export default {
  chain: {
    type: 'jqset', title: 'One chain, call by call', note: 'Yellow elements are in the current set. An underlined class has just changed. The yellow line runs next.',
    html: '<ul id="menu"><li id="a" class="on">Tea</li><li id="b">Milk</li><li id="c">Cake</li></ul>',
    steps: [
      s('$("#menu")', (set, d) => [d.getElementById('menu')], 'The chain starts with a search. The result is a jQuery object with one element.'),
      s('.find("li")', (set) => set.flatMap((e) => [...e.querySelectorAll('li')]), 'The set holds the list. find() searches inside it and gives a new set.'),
      s('.removeClass("on")', (set) => { set.forEach((e) => { e.classList.remove('on'); if (!e.className) e.setAttribute('class', ''); }); }, 'The new set has three items. The old set is remembered. The next call changes all three items.'),
      s('.last()', (set) => set.slice(-1), 'The class is gone. removeClass() returned the same set, so the chain can go on. last() makes a smaller set.'),
      s('.addClass("on")', (set) => { set.forEach((e) => e.classList.add('on')); }, 'Now only one item is in the set, so the next call touches only that one.'),
      { code: '.end()', pop: true, say: 'The last item got the class. end() goes back to the set before last().' },
      s('.addClass("item")', (set) => { set.forEach((e) => e.classList.add('item')); }, 'All three items are the current set again.'),
      { say: 'Every item has the class "item". One statement did two different jobs on two different sets.' },
    ],
  },
  build: {
    type: 'domtree', lib: 'jquery4', title: 'Create, insert, move, remove', note: 'A variable that holds a jQuery object shows how many elements are in it.',
    html: '<ul id="list"><li>Tea</li></ul>',
    steps: [
      s('const $list = $("#list");', (d, v) => { v.$list = d.querySelectorAll('#list'); }, 'The page has a list with one item.'),
      s('const $item = $("<li>").text("Milk");', (d, v) => { const li = d.createElement('li'); li.textContent = 'Milk'; v.$item = Object.assign([li]); }, '$list holds one element. A string that starts with a tag creates an element instead of searching.'),
      s('$list.append($item);', (d, v) => { v.$list[0].append(v.$item[0]); }, 'The new element is inside $item, but not in the page yet.'),
      s('$list.prepend($item);', (d, v) => { v.$list[0].prepend(v.$item[0]); }, 'append() put it at the end. The same element is inserted again, at the start.'),
      s('$item.addClass("new").attr("title", "Fresh");', (d, v) => { v.$item[0].className = 'new'; v.$item[0].title = 'Fresh'; }, 'It was moved, not copied, exactly as with the DOM methods from module 11.'),
      s('$item.remove();', (d, v) => { v.$item[0].remove(); }, 'Two changes in one chain. The next line takes the element out.'),
      { say: 'The element left the page, but $item still holds one element. jQuery objects do not follow the page.' },
    ],
  },
};
