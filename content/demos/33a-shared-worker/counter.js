// One instance of this script serves all tabs that have opened the page.
let clicks = 0;
const ports = new Set();
const tell = () => { for (const port of ports) port.postMessage({ clicks, tabs: ports.size }); };

onconnect = (event) => {
  const port = event.ports[0];
  ports.add(port);
  port.onmessage = ({ data }) => {
    if (data === "click") clicks++;
    if (data === "bye") ports.delete(port); // there is no "tab closed" event for a port that works everywhere
    tell();
  };
  tell();
};
