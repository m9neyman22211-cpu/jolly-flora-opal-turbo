import { execFile } from "node:child_process";
import { createFileRoute } from "@tanstack/react-router";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function curlText(url: string, opts?: { body?: string; headers?: string[] }) {
  const args = ["-sS", "-L", "--compressed", "--max-time", "20", "-A", UA];
  for (const header of opts?.headers ?? []) args.push("-H", header);
  if (opts?.body != null) args.push("-X", "POST", "--data-binary", opts.body);
  args.push(url);
  return new Promise<string>((resolve, reject) => {
    execFile(
      "curl",
      args,
      { encoding: "utf8", maxBuffer: 6_000_000, timeout: 22000 },
      (error, stdout) => {
        if (error && !stdout) reject(error);
        else resolve(stdout || "");
      },
    );
  });
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, max-age=30" },
  });
}

function textOf(node: unknown): string {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (typeof node !== "object") return "";
  const record = node as { simpleText?: string; runs?: { text?: string }[]; content?: string };
  if (typeof record.simpleText === "string") return record.simpleText;
  if (typeof record.content === "string") return record.content;
  if (Array.isArray(record.runs)) return record.runs.map((run) => run?.text || "").join("");
  return "";
}

type Video = {
  id: string;
  title: string;
  author: string;
  thumbnail: string;
  views: string;
  length: string;
};

function collectVideos(node: unknown, out: Video[], seen: Set<string>) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) collectVideos(child, out, seen);
    return;
  }
  const record = node as Record<string, unknown>;
  const nested = record.videoRenderer || record.compactVideoRenderer || record.gridVideoRenderer;
  const source = (nested && typeof nested === "object" ? nested : record) as Record<string, unknown>;
  const id = typeof source.videoId === "string" ? source.videoId : "";
  if (/^[\w-]{11}$/.test(id) && !seen.has(id)) {
    const title = textOf(source.title) || textOf(source.headline);
    if (title) {
      seen.add(id);
      const thumbs = (source.thumbnail as { thumbnails?: { url?: string }[] } | undefined)?.thumbnails;
      const thumb = thumbs?.[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      out.push({
        id,
        title,
        author: textOf(source.ownerText) || textOf(source.shortBylineText) || textOf(source.longBylineText),
        thumbnail: thumb.startsWith("//") ? `https:${thumb}` : thumb,
        views: textOf(source.viewCountText) || textOf(source.shortViewCountText),
        length: textOf(source.lengthText),
      });
    }
  }
  for (const value of Object.values(record)) collectVideos(value, out, seen);
}

async function youtube(query: string) {
  const q = query.trim() || "trending";
  const body = JSON.stringify({
    context: {
      client: { clientName: "WEB", clientVersion: "2.20251204.01.00", hl: "en", gl: "US" },
    },
    query: q,
  });
  const raw = await curlText("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
    body,
    headers: ["content-type: application/json"],
  });
  const parsed = JSON.parse(raw) as unknown;
  const videos: Video[] = [];
  collectVideos(parsed, videos, new Set());
  return json({ videos: videos.slice(0, 24) });
}

async function twitch() {
  const raw = await curlText("https://gql.twitch.tv/gql", {
    body: JSON.stringify({
      query:
        "query { streams(first: 24) { edges { node { title viewersCount broadcaster { login displayName } previewImageURL(width: 440, height: 248) } } } }",
    }),
    headers: ["content-type: application/json", "Client-ID: kimne78kx3ncx6brgo4mv6wki5h1ko"],
  });
  const parsed = JSON.parse(raw) as {
    data?: {
      streams?: {
        edges?: {
          node?: {
            title?: string;
            viewersCount?: number;
            broadcaster?: { login?: string; displayName?: string };
            previewImageURL?: string;
          };
        }[];
      };
    };
  };
  const streams = (parsed.data?.streams?.edges || [])
    .map((edge) => edge.node)
    .filter((node) => node?.broadcaster?.login)
    .map((node) => ({
      login: node!.broadcaster!.login,
      name: node!.broadcaster!.displayName || node!.broadcaster!.login,
      title: node!.title || "Live",
      viewers: node!.viewersCount || 0,
      thumbnail: node!.previewImageURL || "",
    }));
  return json({ streams });
}

type TikTokItem = {
  id: string;
  caption: string;
  author: string;
  cover: string;
  video: string;
  views: string;
};

function collectTikTok(node: unknown, out: TikTokItem[], seen: Set<string>) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const child of node) collectTikTok(child, out, seen);
    return;
  }
  const record = node as Record<string, unknown>;
  const video = record.video as { playAddr?: string; cover?: string; originCover?: string } | undefined;
  const author = record.author as { uniqueId?: string; nickname?: string } | undefined;
  const id = typeof record.id === "string" ? record.id : "";
  if (id && video?.playAddr && author?.uniqueId && !seen.has(id)) {
    seen.add(id);
    const stats = record.stats as { playCount?: number } | undefined;
    const cover = video.cover || video.originCover || "";
    out.push({
      id,
      caption: typeof record.desc === "string" && record.desc ? record.desc : `@${author.uniqueId}`,
      author: author.nickname || author.uniqueId,
      cover: cover ? `/api/file?u=${encodeURIComponent(cover)}` : "",
      video: `/api/file?u=${encodeURIComponent(video.playAddr)}`,
      views: stats?.playCount ? String(stats.playCount) : "",
    });
  }
  for (const value of Object.values(record)) {
    if (value && typeof value === "object") collectTikTok(value, out, seen);
  }
}

async function tiktok(query: string) {
  const q = query.trim();
  const pages = q
    ? [
        `https://www.tiktok.com/search/video?q=${encodeURIComponent(q)}`,
        "https://www.tiktok.com/foryou",
      ]
    : ["https://www.tiktok.com/foryou", "https://www.tiktok.com/explore", "https://www.tiktok.com/@tiktok"];
  const htmls = await Promise.all(pages.map((page) => curlText(page).catch(() => "")));
  const items: TikTokItem[] = [];
  const seen = new Set<string>();
  for (const html of htmls) {
    const match = html.match(
      /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/,
    );
    if (!match) continue;
    try {
      collectTikTok(JSON.parse(match[1]) as unknown, items, seen);
    } catch {
      /* ignore a bad page */
    }
  }
  if (q && items.length < 4) {
    try {
      const extra = await curlText(
        `https://www.tikwm.com/api/feed/search?keywords=${encodeURIComponent(q)}&count=12&region=US`,
        { headers: ["accept: application/json"] },
      );
      const parsed = JSON.parse(extra) as {
        data?: { videos?: { video_id?: string; title?: string; play?: string; cover?: string; author?: { unique_id?: string; nickname?: string }; play_count?: number }[] };
      };
      for (const video of parsed.data?.videos || []) {
        if (!video.video_id || !video.play || seen.has(video.video_id)) continue;
        seen.add(video.video_id);
        items.push({
          id: video.video_id,
          caption: video.title || "TikTok",
          author: video.author?.nickname || video.author?.unique_id || "",
          cover: video.cover ? `/api/file?u=${encodeURIComponent(video.cover)}` : "",
          video: `/api/file?u=${encodeURIComponent(video.play)}`,
          views: video.play_count ? String(video.play_count) : "",
        });
      }
    } catch {
      /* search extra is optional */
    }
  }
  return json({ items: items.slice(0, 24) });
}

function decodeEntities(value: string) {
  const amp = "&" + "amp;";
  const quot = "&" + "quot;";
  const apos = "&" + "apos;";
  const lt = "&" + "lt;";
  const gt = "&" + "gt;";
  const num = new RegExp("&" + "#(\\d+);", "g");
  return value
    .replace(/<[^>]+>/g, "")
    .replaceAll(amp, "&")
    .replaceAll(quot, '"')
    .replaceAll(apos, "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&" + "nbsp;", " ")
    .replaceAll(lt, "<")
    .replaceAll(gt, ">")
    .replace(num, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

function decodeBing(href: string) {
  try {
    const parsed = new URL(href, "https://www.bing.com");
    const packed = parsed.searchParams.get("u");
    if (packed?.startsWith("a1")) {
      const b64 = packed.slice(2).replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      const real = Buffer.from(pad, "base64").toString("utf8");
      if (real.startsWith("http")) return real;
    }
  } catch {
    /* keep the original link */
  }
  return href;
}

async function search(query: string) {
  const q = query.trim();
  if (!q) return json({ results: [] });
  const page = await curlText(`https://www.bing.com/search?q=${encodeURIComponent(q)}&count=10&setlang=en`);
  const blocks = page.match(/<li class="b_algo"[\s\S]*?<\/li>/g) || [];
  const results: { title: string; url: string; snippet: string }[] = [];
  for (const block of blocks) {
    const link = block.match(/<h2>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!link) continue;
    const title = decodeEntities(link[2]);
    const url = decodeBing(decodeEntities(link[1]));
    const snippet = decodeEntities((block.match(/<p[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "");
    if (!title || !/^https?:/i.test(url)) continue;
    results.push({ title, url, snippet });
    if (results.length >= 8) break;
  }
  return json({ results });
}

async function kick() {
  const raw = await curlText("https://kick.com/stream/livestreams/en", {
    headers: ["accept: application/json"],
  });
  const parsed = JSON.parse(raw) as {
    data?: {
      session_title?: string;
      viewer_count?: number;
      thumbnail?: { src?: string };
      channel?: {
        slug?: string;
        user?: { username?: string };
      };
    }[];
  };
  const streams = (parsed.data || [])
    .filter((item) => item.channel?.slug)
    .slice(0, 24)
    .map((item) => ({
      slug: item.channel!.slug,
      name: item.channel?.user?.username || item.channel!.slug,
      title: item.session_title || "Live",
      viewers: item.viewer_count || 0,
      thumbnail: item.thumbnail?.src || "",
    }));
  return json({ streams });
}

async function handle(request: Request) {
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") || "";
  const q = params.get("q") || "";
  try {
    if (kind === "youtube") return await youtube(q);
    if (kind === "twitch") return await twitch();
    if (kind === "tiktok") return await tiktok(q);
    if (kind === "kick") return await kick();
    if (kind === "search") return await search(q);
    return json({ error: "Unknown kind" }, 400);
  } catch {
    return json({ error: "Could not load that" }, 502);
  }
}

export const Route = createFileRoute("/api/media")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
    },
  },
});
