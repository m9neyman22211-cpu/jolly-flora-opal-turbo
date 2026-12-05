import { execFile } from "node:child_process";
import { createFileRoute } from "@tanstack/react-router";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_BYTES = 12_000_000;

function curlText(url: string) {
  return new Promise<string>((resolve, reject) => {
    execFile(
      "curl",
      ["-sS", "-L", "--compressed", "--max-time", "20", "-A", UA, url],
      { encoding: "utf8", maxBuffer: MAX_BYTES, timeout: 22000 },
      (error, stdout) => {
        if (error && !stdout) reject(error);
        else resolve(stdout || "");
      },
    );
  });
}

function hostAllowed(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return (
    host === "ttvnw.net" ||
    host.endsWith(".ttvnw.net") ||
    host === "jtvnw.net" ||
    host.endsWith(".jtvnw.net") ||
    host.endsWith(".live-video.net") ||
    host.endsWith(".cloudfront.net") ||
    host.endsWith(".akamaized.net")
  );
}

function publicHls(value: string, base?: string) {
  try {
    const next = new URL(value, base);
    if (next.protocol !== "https:" && next.protocol !== "http:") return null;
    if (!hostAllowed(next.hostname)) return null;
    return next;
  } catch {
    return null;
  }
}

function rewritePlaylist(body: string, pageUrl: string) {
  return body
    .split(/\r?\n/)
    .map((line) => {
      const uri = line.match(/URI="([^"]+)"/);
      if (uri) {
        const abs = publicHls(uri[1], pageUrl);
        if (!abs) return line;
        return line.replace(uri[0], `URI="/api/hls?u=${encodeURIComponent(abs.href)}"`);
      }
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return line;
      const abs = publicHls(trimmed, pageUrl);
      if (!abs) return line;
      return `/api/hls?u=${encodeURIComponent(abs.href)}`;
    })
    .join("\n");
}

function playlistResponse(body: string) {
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "application/vnd.apple.mpegurl",
      "cache-control": "no-store",
    },
  });
}

async function masterFor(login: string) {
  const raw = await new Promise<string>((resolve, reject) => {
    execFile(
      "curl",
      [
        "-sS",
        "--compressed",
        "--max-time",
        "20",
        "-A",
        UA,
        "-H",
        "content-type: application/json",
        "-H",
        "Client-ID: kimne78kx3ncx6brgo4mv6wki5h1ko",
        "--data-binary",
        JSON.stringify({
          query:
            'query($login:String!){streamPlaybackAccessToken(channelName:$login,params:{platform:"web",playerBackend:"mediaplayer",playerType:"site"}){value signature}}',
          variables: { login },
        }),
        "https://gql.twitch.tv/gql",
      ],
      { encoding: "utf8", maxBuffer: 2_000_000, timeout: 22000 },
      (error, stdout) => {
        if (error && !stdout) reject(error);
        else resolve(stdout || "");
      },
    );
  });
  const parsed = JSON.parse(raw) as {
    data?: { streamPlaybackAccessToken?: { value?: string; signature?: string } };
  };
  const token = parsed.data?.streamPlaybackAccessToken?.value;
  const sig = parsed.data?.streamPlaybackAccessToken?.signature;
  if (!token || !sig) return null;
  const master = new URL(`https://usher.ttvnw.net/api/channel/hls/${login}.m3u8`);
  master.searchParams.set("client_id", "kimne78kx3ncx6brgo4mv6wki5h1ko");
  master.searchParams.set("token", token);
  master.searchParams.set("sig", sig);
  master.searchParams.set("allow_source", "true");
  master.searchParams.set("allow_audio_only", "true");
  const body = await curlText(master.href);
  if (!body.includes("#EXTM3U")) return null;
  return playlistResponse(rewritePlaylist(body, master.href));
}

async function proxyUrl(target: URL) {
  const upstream = await fetch(target, {
    headers: { "user-agent": UA, accept: "*/*" },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  const type = (upstream.headers.get("content-type") || "").toLowerCase();
  if (!upstream.ok) return new Response("Stream unavailable", { status: 502 });
  if (type.includes("mpegurl") || type.includes("mpegURL") || target.pathname.endsWith(".m3u8")) {
    const text = await upstream.text();
    return playlistResponse(rewritePlaylist(text, target.href));
  }
  const length = Number(upstream.headers.get("content-length") || 0);
  if (length > MAX_BYTES) return new Response("Too large", { status: 413 });
  return new Response(upstream.body, {
    status: 200,
    headers: {
      "content-type": type || "application/octet-stream",
      "cache-control": "no-store",
    },
  });
}

async function handle(request: Request) {
  const params = new URL(request.url).searchParams;
  const channel = params.get("channel") || "";
  if (/^[a-zA-Z0-9_]{2,25}$/.test(channel)) {
    try {
      const playlist = await masterFor(channel.toLowerCase());
      if (playlist) return playlist;
    } catch {
      return new Response("Stream unavailable", { status: 502 });
    }
    return new Response("Stream unavailable", { status: 502 });
  }
  const raw = params.get("u");
  if (!raw) return new Response("Missing url", { status: 400 });
  const target = publicHls(raw);
  if (!target) return new Response("Blocked", { status: 400 });
  try {
    return await proxyUrl(target);
  } catch {
    return new Response("Stream unavailable", { status: 502 });
  }
}

export const Route = createFileRoute("/api/hls")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
    },
  },
});
