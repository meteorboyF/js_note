const html = '<div id="b" class="box">Hello</div><p id="n">Next paragraph</p><div id="h" class="box own">Own layer</div>';
const css = 'body{font:16px sans-serif}.box{width:120px;height:60px;padding:8px;background:#ddd;position:relative;border:1px solid #333}.own{will-change:transform,opacity}.on{color:red}';
const ALL = 'style layout paint raster composite', LOOK = 'style paint raster composite';
const A = 'Change size or place', B = 'Change the look', C = 'Transform and opacity', D = 'Small or no work';
const c = (group, label, code, frame, say, o = {}) => ({ group, label, code, frame, say, ...o });
const W = 'b.style.width = "180px";', r = (group, label, more, script, frame, say, o = {}) => ({ group, label, code: more ? W + '\n' + more : W, script, frame, say, asked: 'First a write, then a read. Does the read need fresh numbers?', ...o });
export default {
  pipeline: {
    type: 'pipeline', title: 'What does this change cost?', html, css,
    note: 'b is a normal box. h is a box with its own layer (will-change). Every case was compared with trace events of Chrome. This is Chromium’s behaviour, and other browsers can differ.',
    cases: [
      c(A, 'width', 'b.style.width = "180px";', ALL, 'All stages run. Properties that change the geometry are the most expensive kind.'),
      c(A, 'font-size', 'b.style.fontSize = "24px";', ALL, 'Larger letters need new line breaks and new sizes, so all stages run.'),
      c(A, 'top', 'b.style.top = "20px";', ALL, 'top moves the box, and that is a job for layout. All stages run.'),
      c(A, 'textContent', 'b.textContent = "Other text";', ALL, 'New text can have another size. A change in the DOM costs the same stages as a change in the CSS.'),
      c(A, 'append', 'b.append(document.createElement("i"));', ALL, 'A new element needs styles, a place and drawing commands.'),
      c(A, 'display: none', 'b.style.display = "none";', ALL, 'The box leaves the render tree, and everything below it moves up.'),
      c(B, 'color', 'b.style.color = "red";', LOOK, 'The letters keep their size, so layout is skipped.'),
      c(B, 'background-color', 'b.style.backgroundColor = "gold";', LOOK, 'Only the look changes. Layout is skipped.'),
      c(B, 'box-shadow', 'b.style.boxShadow = "0 0 9px red";', LOOK, 'A shadow takes no space in the layout. It has to be painted, and large blurred shadows take long to draw.'),
      c(B, 'visibility: hidden', 'b.style.visibility = "hidden";', LOOK, 'The box is not drawn, but it keeps its place. So layout is skipped. Compare this with display: none.'),
      c(C, 'First transform', 'b.style.transform = "translateX(40px)";', ALL, 'A surprise: the first transform turns the box into a new kind of box, with its own stacking context. Chrome does layout and paint for that. The next change is cheaper.', { why: { layout: 'Layout runs. The box had no transform before, and now it must also hold any fixed or absolute boxes inside it.' } }),
      c(C, 'Next transform, no own layer', 'b.style.transform = "translateX(40px)";', 'style raster composite', 'No layout and no paint. But the box shares a layer with its neighbours, so the pixels of that layer had to be drawn again.', { setup: 'b.style.transform = "translateX(5px)";', why: { raster: 'Raster runs. The commands are the same, but the box is now at another place inside a shared layer.' } }),
      c(C, 'Next transform, own layer', 'h.style.transform = "translateX(40px)";', 'style composite', 'The cheapest visible change. The finished pixels of the layer are only moved.', { setup: 'h.style.transform = "translateX(5px)";' }),
      c(C, 'opacity, no own layer', 'b.style.opacity = 0.5;', 'style raster composite', 'The same picture as with transform: without an own layer, pixels have to be drawn again.', { setup: 'b.style.opacity = 0.9;' }),
      c(C, 'opacity, own layer', 'h.style.opacity = 0.5;', 'style composite', 'The compositor draws the finished layer with another opacity.', { setup: 'h.style.opacity = 0.9;' }),
      c(D, 'A class without rules', 'b.classList.add("unused");', '', 'No selector uses this class, so Chrome knows that nothing can change. No stage runs.'),
      c(D, 'The same value again', 'b.style.width = "120px";', 'style composite', 'The value is new in the style attribute, so style runs. The result is the same width, so the work stops there.'),
      c(D, 'cursor', 'b.style.cursor = "pointer";', 'style composite', 'The cursor is not part of the picture of the page. Nothing is painted.'),
      c(D, 'Element in memory', 'const d = document.createElement("div");\nd.append("text");', '', 'The element is not in the page. Work starts only when you insert it.'),
    ],
  },
  reads: {
    type: 'pipeline', lanes: true, title: 'Which reads force the browser to work now?', pick: 'Read after the write', html, css,
    note: 'Every case starts with a new width. Compared with trace events of Chrome. This is Chromium’s behaviour.',
    cases: [
      r('No read', 'nothing', '', '', ALL, 'The normal, good case: all work happens once, before the next frame.', { asked: 'Only a write. The script goes on immediately.' }),
      r('These force layout', 'offsetWidth', 'b.offsetWidth;', 'style layout', 'paint raster composite', 'The read needs the real width, so style and layout run inside your script. This is a forced synchronous layout.'),
      r('These force layout', 'getBoundingClientRect()', 'b.getBoundingClientRect();', 'style layout', 'paint raster composite', 'It returns a position and a size, so it needs layout.'),
      r('These force layout', 'getComputedStyle(b).width', 'getComputedStyle(b).width;', 'style layout', 'paint raster composite', 'The used width is a result of layout.'),
      r('These force layout', 'innerText', 'b.innerText;', 'style layout', 'paint raster composite', 'innerText returns the text as it is shown, so it needs layout. textContent does not.'),
      r('These force layout', 'focus()', 'b.focus();', 'style layout', 'paint raster composite', 'It is a method, not a read, but the browser must know if the element can get the focus and where it is.'),
      r('These force only style', 'getComputedStyle(b).color', 'getComputedStyle(b).color;', 'style', 'layout paint raster composite', 'A colour does not depend on geometry. Style runs now, and layout can wait.'),
      r('These force nothing', 'textContent', 'b.textContent;', '', ALL, 'textContent reads the DOM tree only. No calculation is needed.'),
      r('These force nothing', 'b.style.width', 'b.style.width;', '', ALL, 'This reads the text that you wrote into the style attribute, not the result.'),
      r('Loops', 'Write and read, 5 times', '', 'style:5 layout:5', 'paint raster composite', 'This is layout thrashing. Each read throws away the chance to do the work once.', { code: 'for (let i = 0; i < 5; i++) {\n  b.style.width = 130 + i + "px";\n  b.offsetWidth;\n}', asked: 'A write and a read in each turn of the loop. How many layouts?' }),
      r('Loops', 'Write 5 times, read once', '', 'style layout', 'paint raster composite', 'Five writes cost nothing extra. Only the read at the end forces the work, once.', { code: 'for (let i = 0; i < 5; i++) {\n  b.style.width = 130 + i + "px";\n}\nb.offsetWidth;', asked: 'Five writes, then one read. How many layouts?' }),
      r('Loops', 'Read 5 times, no write', '', '', '', 'Reading is free when nothing has changed. The browser returns the numbers it already has.', { code: 'for (let i = 0; i < 5; i++) {\n  b.offsetWidth;\n}', asked: 'Only reads. How many layouts?' }),
    ],
  },
};
