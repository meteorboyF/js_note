const $ = (id) => document.getElementById(id);
const FLAG = "js_note:33a:reloaded"; // sessionStorage: prevents an endless reload
const TIMES = 1_000_000;

async function prepare() {
  if (self.crossOriginIsolated) {
    sessionStorage.removeItem(FLAG);
    $("status").textContent = "Ready: this page is cross-origin isolated, so SharedArrayBuffer is available.";
    $("unsafe").disabled = $("safe").disabled = false;
    return;
  }
  if (!("serviceWorker" in navigator)) {
    $("status").textContent = "This browser gives no service worker here (private window, or no HTTPS). Use the local server described below.";
    return;
  }
  await navigator.serviceWorker.register("sw.js"); // the scope is this folder
  await navigator.serviceWorker.ready;
  if (sessionStorage.getItem(FLAG)) {
    $("status").textContent = "The headers did not arrive. Close other tabs with this demo and reload the page.";
    return;
  }
  sessionStorage.setItem(FLAG, "1");
  location.reload(); // the second load goes through the service worker
}

function run(safe) {
  $("unsafe").disabled = $("safe").disabled = true;
  const buffer = new SharedArrayBuffer(8);
  let open = 2;
  for (let i = 0; i < 2; i++) {
    const worker = new Worker("worker.js");
    worker.onerror = () => { $("result").textContent = "A worker could not start."; };
    worker.onmessage = () => {
      worker.terminate();
      if (--open > 0) return;
      const count = new Int32Array(buffer)[0], lost = 2 * TIMES - count;
      const row = document.createElement("li");
      row.textContent = `${safe ? "Atomics.add" : "cells[0]++"}: ${count.toLocaleString("en")} of ${(2 * TIMES).toLocaleString("en")}, lost: ${lost.toLocaleString("en")}`;
      $("result").append(row);
      $("unsafe").disabled = $("safe").disabled = false;
    };
    worker.postMessage({ buffer, times: TIMES, safe });
  }
}

$("unsafe").onclick = () => run(false);
$("safe").onclick = () => run(true);
$("remove").onclick = async () => {
  const registration = await navigator.serviceWorker?.getRegistration();
  const removed = registration?.scope === new URL("./", location.href).href && (await registration.unregister());
  $("unsafe").disabled = $("safe").disabled = true;
  $("status").textContent = removed ? "The service worker of this demo is removed. Close this tab, or reload to install it again." : "There is no service worker of this demo.";
};
prepare().catch((error) => { $("status").textContent = "Setup failed: " + error.message; });
