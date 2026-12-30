const $ = (id) => document.getElementById(id);
const PREFIX = "js_note-33b-";
const scope = new URL("./", location.href).href;
let userWantsUpdate = false;

const versionOf = (worker) => new Promise((resolve) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = (event) => resolve(event.data);
  worker.postMessage("version", [port2]);
});

async function showState() {
  const { controller } = navigator.serviceWorker;
  $("state").textContent = controller ? `This page is controlled by service worker version ${await versionOf(controller)}.` : "No service worker controls this page.";
  $("line").textContent = navigator.onLine ? "The browser says: connected." : "The browser says: not connected.";
}

function offerUpdate(worker) {
  $("update").hidden = false;
  $("use").onclick = () => { userWantsUpdate = true; worker.postMessage("use-new-version"); };
}

async function start() {
  if (!("serviceWorker" in navigator)) {
    $("state").textContent = "This browser gives no service worker here. Reasons can be a private window, or a page without HTTPS.";
    return;
  }
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (userWantsUpdate) location.reload(); // load the page again with the new files
    else showState();
  });
  const registration = await navigator.serviceWorker.register("sw.js");
  if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker.addEventListener("statechange", () => {
      if (worker.state === "installed" && navigator.serviceWorker.controller) offerUpdate(worker);
    });
  });
  $("check").onclick = () => registration.update().catch(() => { $("line").textContent = "The check for a new version failed. Are you offline?"; });
  await navigator.serviceWorker.ready;
  await showState();
}

$("remove").onclick = async () => {
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration?.scope === scope) await registration.unregister();
  for (const name of await caches.keys()) if (name.startsWith(PREFIX)) await caches.delete(name);
  $("state").textContent = "Removed: the service worker and its caches. Reload the page to install it again.";
};
addEventListener("online", showState);
addEventListener("offline", showState);
start().catch((error) => { $("state").textContent = "Setup failed: " + error.message; });
