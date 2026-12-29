/* First script of the HTML playground's empty frame. It waits until the browser lays it out (not only until it has a width), then writes the real page into the frame. */
(function () {
  const put = (t) => { document.open(); document.write(t); document.close(); };
  addEventListener('message', (e) => {
    if (e.source !== parent || !e.data.plain) return;
    put('\n\n<script>__at = /:(\\d+):\\d+\\)?$/m.exec(new Error().stack)?.[1]</' + 'script>'); // does this browser restart line numbers per script?
    const restarts = window.__at === '1'; delete window.__at; put(restarts ? e.data.padded : e.data.plain);
  });
  (function look(n) { if ((innerWidth && document.body?.offsetWidth) || n > 400) parent.postMessage('sb-sized', '*'); else setTimeout(look, 5, n + 1); })(0);
})();
//# sourceURL=sb-boot
