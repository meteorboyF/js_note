// Adds the two headers that a page needs for SharedArrayBuffer. GitHub Pages cannot send them.
// This service worker lives in this folder, so its scope is this folder. It never sees the rest of the site.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(addHeaders(request));
});

async function addHeaders(request) {
  const response = await fetch(request);
  if (response.type !== "basic" || response.redirected) return response;
  const headers = new Headers(response.headers);
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "require-corp");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
