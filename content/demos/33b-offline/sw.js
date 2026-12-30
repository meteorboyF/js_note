// The service worker of the offline demo. Its scope is this folder, so it never controls the rest of the site.
const VERSION = "1";
const PREFIX = "js_note-33b-"; // caches belong to the whole origin, so every name starts with this
const SHELL = PREFIX + "shell-" + VERSION;
const PAGES = PREFIX + "pages";
const FILES = ["./", "app.js", "style.css", "offline.html"];

self.addEventListener("install", (event) => {
  // cache: "reload" skips the HTTP cache, so that an old copy cannot get into the new version
  const requests = FILES.map((file) => new Request(file, { cache: "reload" }));
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(requests)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(removeOldCaches().then(() => self.clients.claim()));
});

async function removeOldCaches() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== SHELL && name !== PAGES);
  await Promise.all(old.map((name) => caches.delete(name)));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return; // the browser handles it
  event.respondWith(request.mode === "navigate" ? networkFirst(request) : cacheFirst(request));
});

async function networkFirst(request) {
  const pages = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok) await pages.put(request, response.clone());
    return response;
  } catch { // no connection
    const shell = await caches.open(SHELL);
    return (await pages.match(request)) ?? (await shell.match(request)) ?? shell.match("offline.html");
  }
}

async function cacheFirst(request) {
  const shell = await caches.open(SHELL);
  return (await shell.match(request)) ?? fetch(request);
}

self.addEventListener("message", (event) => {
  if (event.data === "version") event.ports[0].postMessage(VERSION);
  if (event.data === "use-new-version") self.skipWaiting();
});
