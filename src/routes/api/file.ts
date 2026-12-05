import { createFileRoute } from "@tanstack/react-router";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_BYTES = 30_000_000;

function allowed(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return (
    host.endsWith(".tiktokcdn.com") ||
    host.endsWith(".tiktokcdn-us.com") ||
    host.endsWith(".tiktokv.com") ||
    host.endsWith(".muscdn.com") ||
    host.endsWith(".ibyteimg.com") ||
    host === "tikwm.com" ||
    host.endsWith(".tikwm.com")
  );
}

async function handle(request: Request) {
  const raw = new URL(request.url).searchParams.get("u");
  if (!raw) return new Response("Missing url", { status: 400 });
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("Blocked", { status: 400 });
  }
  if ((target.protocol !== "https:" && target.protocol !== "http:") || !allowed(target.hostname)) {
    return new Response("Blocked", { status: 400 });
  }
  try {
    const upstream = await fetch(target, {
      headers: {
        "user-agent": UA,
        referer: "https://www.tiktok.com/",
        accept: "*/*",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
    });
    const type = (upstream.headers.get("content-type") || "").toLowerCase();
    if (!upstream.ok || type.includes("text/html")) {
      return new Response("Could not load media", { status: 502 });
    }
    const length = Number(upstream.headers.get("content-length") || 0);
    if (length > MAX_BYTES) return new Response("Too large", { status: 413 });
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "content-type": type || "application/octet-stream",
        "cache-control": "private, max-age=300",
      },
    });
  } catch {
    return new Response("Could not load media", { status: 502 });
  }
}

export const Route = createFileRoute("/api/file")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
    },
  },
});
