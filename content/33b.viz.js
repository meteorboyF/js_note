// The strategies run with a mock cache and a mock network. show(...) lines print the picture and are hidden from the reader.
const mocks = (stored, online) => `const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = new Map(${stored ? '[["/news", "old news"]]' : ''});
const online = ${online};
const text = () => [...store.values()].join() || "empty";

const cache = { // a mock of a Cache object
  async match(url) {
    const found = store.get(url);
    show("Cache", { Cache: found ? "has " + found : "has nothing" });
    return found;
  },
  async put(url, response) {
    store.set(url, response);
    show("Cache", { Cache: "stores " + response });
  },
};
async function network(url) { // a mock of fetch
  show("Network", { Network: "asked" });
  await wait(50);
  show("Network", { Network: online ? "answers: new news" : "no connection" });
  if (!online) throw new TypeError("Failed to fetch");
  return "new news";
}
`;
const end = `
async function main() {
  show("Page", { Page: "asks for /news", Cache: text() });
  try {
    const response = await strategy("/news");
    show("Page", { Page: "gets " + response });
  } catch {
    show("Page", { Page: "gets an error" });
  }
}
main();`;
const cacheFirst = `
async function strategy(url) { // cache first
  const stored = await cache.match(url);
  if (stored) return stored;
  const response = await network(url);
  await cache.put(url, response);
  return response;
}
`, networkFirst = `
async function strategy(url) { // network first
  try {
    const response = await network(url);
    await cache.put(url, response);
    return response;
  } catch (error) {
    const stored = await cache.match(url);
    if (stored) return stored;
    throw error;
  }
}
`, stale = `
async function strategy(url) { // stale while revalidate
  const stored = await cache.match(url);
  const update = network(url).then(async (response) => {
    await cache.put(url, response);
    return response;
  });
  update.catch(() => {}); // offline: the stored copy is enough
  return stored ?? update;
}
`;
const S = (on, Page, Cache, Network, say) => [{ on, Page, Cache, Network }, say];
const L = (on, Installing, Waiting, Active, Page, say) => [{ on, Installing, Waiting, Active, Page }, say];
const first = [
  L('Page', '', '', '', 'no service worker', 'The first visit. The page was loaded from the network. Now it calls register().'),
  L('Installing', 'version 1', '', '', 'no service worker', 'The browser has loaded sw.js and runs its install event. This is the time to fill the cache.'),
  L('Waiting', '', 'version 1', '', 'no service worker', 'The installation is finished. There is no older version, so it does not have to wait long.'),
  L('Active', '', '', 'version 1, activating', 'no service worker', 'The activate event runs. This is the time to delete old caches.'),
  L('Active', '', '', 'version 1', 'no service worker', 'Version 1 is active. But this page was loaded without it, so it is still not controlled.'),
  L('Page', '', '', 'version 1', 'version 1', 'The page was loaded again. Now its requests go through version 1.'),
];
export default {
  strategies: {
    type: 'boxflow', title: 'Who answers the request?', note: 'The cache and the network are mocks. The service worker code of each strategy is real and was run to get these steps.', pick: 'Strategy and situation', boxes: ['Page', 'Cache', 'Network'],
    cases: [
      { label: 'Cache first, copy exists', code: mocks(true, true) + cacheFirst + end, steps: [
        S('Page', 'asks for /news', 'old news', '', 'The page makes a request. The service worker gets it as a fetch event.'),
        S('Cache', 'asks for /news', 'has old news', '', 'The service worker looks in the cache first, and there is a copy.'),
        S('Page', 'gets old news', 'has old news', '', 'The answer is there at once. But the network has newer news, and nobody will notice. Use this only for files that never change under the same address.'),
      ] },
      { label: 'Cache first, no copy', code: mocks(false, true) + cacheFirst + end, steps: [
        S('Page', 'asks for /news', 'empty', '', 'The same request, but nothing is stored yet.'),
        S('Cache', 'asks for /news', 'has nothing', '', 'The cache does not know this address.'),
        S('Network', 'asks for /news', 'has nothing', 'asked', 'So the service worker asks the network.'),
        S('Network', 'asks for /news', 'has nothing', 'answers: new news', 'The answer arrives.'),
        S('Cache', 'asks for /news', 'stores new news', 'answers: new news', 'A copy goes into the cache for the next time.'),
        S('Page', 'gets new news', 'stores new news', 'answers: new news', 'The first visit was slow. From now on, it is fast.'),
      ] },
      { label: 'Network first, online', code: mocks(true, true) + networkFirst + end, steps: [
        S('Page', 'asks for /news', 'old news', '', 'A copy exists, but this strategy prefers fresh data.'),
        S('Network', 'asks for /news', 'old news', 'asked', 'The network is asked first. The page has to wait for it.'),
        S('Network', 'asks for /news', 'old news', 'answers: new news', 'The answer arrives.'),
        S('Cache', 'asks for /news', 'stores new news', 'answers: new news', 'The copy is replaced, so it is as fresh as possible if the connection breaks later.'),
        S('Page', 'gets new news', 'stores new news', 'answers: new news', 'The page gets the newest data.'),
      ] },
      { label: 'Network first, offline', code: mocks(true, false) + networkFirst + end, steps: [
        S('Page', 'asks for /news', 'old news', '', 'Now there is no connection.'),
        S('Network', 'asks for /news', 'old news', 'asked', 'The service worker still tries the network first.'),
        S('Network', 'asks for /news', 'old news', 'no connection', 'fetch rejects. On a very bad connection, this can take a long time. A time limit helps.'),
        S('Cache', 'asks for /news', 'has old news', 'no connection', 'In the catch block, the stored copy is the second choice.'),
        S('Page', 'gets old news', 'has old news', 'no connection', 'The user sees old news, which is much better than an error page.'),
      ] },
      { label: 'Network first, offline, no copy', code: mocks(false, false) + networkFirst + end, steps: [
        S('Page', 'asks for /news', 'empty', '', 'No connection, and no copy.'),
        S('Network', 'asks for /news', 'empty', 'asked', 'The network is tried.'),
        S('Network', 'asks for /news', 'empty', 'no connection', 'It fails.'),
        S('Cache', 'asks for /news', 'has nothing', 'no connection', 'The cache cannot help.'),
        S('Page', 'gets an error', 'has nothing', 'no connection', 'For a page, you would now answer with a stored offline page.'),
      ] },
      { label: 'Stale while revalidate, online', code: mocks(true, true) + stale + end, steps: [
        S('Page', 'asks for /news', 'old news', '', 'The third strategy uses both.'),
        S('Cache', 'asks for /news', 'has old news', '', 'There is a copy.'),
        S('Network', 'asks for /news', 'has old news', 'asked', 'The network is asked too, but nobody waits for it.'),
        S('Page', 'gets old news', 'has old news', 'asked', 'The page gets the stored copy at once.'),
        S('Network', 'gets old news', 'has old news', 'answers: new news', 'Later, the new answer arrives. The page already has the old one.'),
        S('Cache', 'gets old news', 'stores new news', 'answers: new news', 'The new answer is stored. The next visit will show it. So you are always one visit behind.'),
      ] },
      { label: 'Stale while revalidate, offline', code: mocks(true, false) + stale + end, steps: [
        S('Page', 'asks for /news', 'old news', '', 'The same without a connection.'),
        S('Cache', 'asks for /news', 'has old news', '', 'There is a copy.'),
        S('Network', 'asks for /news', 'has old news', 'asked', 'The update starts.'),
        S('Page', 'gets old news', 'has old news', 'asked', 'The page does not notice any problem.'),
        S('Network', 'gets old news', 'has old news', 'no connection', 'The update fails quietly. The old copy stays.'),
      ] },
    ],
  },
  lifecycle: {
    type: 'boxflow', env: 'browser', title: 'From one version to the next', note: 'These states were recorded from real service workers in Chrome.', pick: 'Version 2', boxes: ['Installing', 'Waiting', 'Active', 'Page'],
    cases: [
      { label: 'normal update', show: `// in the page
const registration = await navigator.serviceWorker.register("sw.js");
// later, when sw.js on the server has changed
await registration.update();`, steps: [...first,
        L('Installing', 'version 2', '', 'version 1', 'version 1', 'sw.js has changed on the server. The browser compares the file, and installs the new version next to the old one.'),
        L('Waiting', '', 'version 2', 'version 1', 'version 1', 'Version 2 is ready, but it has to wait. A page still uses version 1.'),
        L('Page', '', 'version 2', 'version 1', 'version 1', 'The page was loaded again, and version 2 is still waiting! During a reload, the old page is not gone before the new one arrives.'),
        L('Page', '', '', 'version 2', 'version 2', 'The last tab was closed and the page was opened again. Now version 2 is in charge.'),
      ] },
      { label: 'with skipWaiting()', skip: true, show: `// in sw.js, version 2
self.addEventListener("install", () => self.skipWaiting());`, steps: [...first,
        L('Installing', 'version 2', '', 'version 1', 'version 1', 'Version 2 is installed next to version 1. In its install event, it calls skipWaiting().'),
        L('Waiting', '', 'version 2', 'version 1', 'version 1', 'It is ready, and it is not going to wait for the open page.'),
        L('Active', '', '', 'version 2, activating', 'version 1', 'Version 2 becomes the active one while the page is open.'),
        L('Page', '', '', 'version 2, activating', 'version 2', 'The page gets the event controllerchange. The next requests of this open page go to version 2.'),
        L('Active', '', '', 'version 2', 'version 2', 'The page still shows HTML and scripts from version 1, but gets files from version 2. If they do not fit together, the page breaks.'),
      ] },
    ],
  },
};
