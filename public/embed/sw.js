self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (!url.pathname.startsWith("/embed/") || url.pathname === "/embed/sw.js") return;
  const target = url.searchParams.get("u");
  if (!target || event.request.method !== "GET") return;
  event.respondWith(
    fetch(`/api/frame?u=${encodeURIComponent(target)}`).then(async (res) => {
      const body = await res.arrayBuffer();
      const headers = new Headers();
      const type = res.headers.get("content-type") || "text/html; charset=utf-8";
      headers.set("content-type", type);
      return new Response(body, { status: res.status, headers });
    }),
  );
});
