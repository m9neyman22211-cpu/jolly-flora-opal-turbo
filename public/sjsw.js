importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function decodedTarget(pathname) {
  const raw = pathname.slice("/scramjet/".length);
  try {
    const decoded = decodeURIComponent(raw);
    if (/^https?:\/\//i.test(decoded)) return decoded;
  } catch {
    /* not a plain url */
  }
  return "";
}

self.addEventListener("fetch", (event) => {
  const path = new URL(event.request.url).pathname;
  if (!path.startsWith("/scramjet/")) return;

  event.respondWith(
    (async () => {
      try {
        await scramjet.loadConfig();
        if (scramjet.route(event)) return await scramjet.fetch(event);
      } catch {
        const target = decodedTarget(path);
        if ((event.request.mode === "navigate" || event.request.destination === "iframe" || event.request.destination === "document") && target) {
          return Response.redirect(`/api/frame?u=${encodeURIComponent(target)}`, 302);
        }
      }
      return fetch(event.request);
    })(),
  );
});
