const $ = (id) => document.getElementById(id);
let frame, setup;

async function start() {
  const { ScramjetController } = $scramjetLoadController();
  const scramjet = new ScramjetController({
    files: {
      wasm: "/scram/scramjet.wasm.wasm",
      all: "/scram/scramjet.all.js",
      sync: "/scram/scramjet.sync.js",
    },
  });
  await scramjet.init();
  await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;

  const connection = new BareMux.BareMuxConnection("/baremux/worker.js");
  const ws = (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wisp/";
  await connection.setTransport("/epoxy/index.mjs", [{ wisp: ws }]);

  frame = scramjet.createFrame();
  frame.addEventListener("urlchange", (e) => ($("address").value = e.url));
}

function toUrl(text) {
  text = text.trim();
  if (/^https?:\/\//i.test(text)) return text;
  if (/^[^\s]+\.[^\s]{2,}$/.test(text)) return "https://" + text;
  return "https://duckduckgo.com/?q=" + encodeURIComponent(text);
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = toUrl($("address").value);
  try {
    await (setup ??= start());
    if (!frame.frame.isConnected) $("view").replaceChildren(frame.frame);
    frame.go(url);
  } catch (err) {
    setup = undefined;
    $("status").textContent = "Could not start: " + err.message + ". Use localhost or https.";
  }
});
$("back").onclick = () => frame?.back();
$("reload").onclick = () => frame?.reload();
