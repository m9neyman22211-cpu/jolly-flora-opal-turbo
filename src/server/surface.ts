import { execFile } from "node:child_process";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function curlText(url: string, opts?: { body?: string; headers?: string[] }) {
  const args = ["-sS", "-L", "--compressed", "--max-time", "18", "-A", UA, "-H", "accept-language: en-US,en;q=0.9"];
  for (const header of opts?.headers ?? []) args.push("-H", header);
  if (opts?.body != null) args.push("-X", "POST", "--data-binary", opts.body);
  args.push(url);
  return new Promise<string>((resolve, reject) => {
    execFile("curl", args, { encoding: "utf8", maxBuffer: 6_000_000, timeout: 20000 }, (error, stdout) => {
      if (error && !stdout) reject(error);
      else resolve(stdout || "");
    });
  });
}

function esc(value: string) {
  const amp = "&" + "amp;";
  const lt = "&" + "lt;";
  const gt = "&" + "gt;";
  const quot = "&" + "quot;";
  return value.replace(/&/g, amp).replace(/</g, lt).replace(/>/g, gt).replace(/"/g, quot);
}

function bare(hostname: string) {
  return hostname.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
}

function shell(title: string, css: string, body: string) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><title>${esc(title)}</title><style>
    *{box-sizing:border-box} html,body{margin:0;min-height:100%} button,input{font:inherit;color:inherit} a{color:inherit}
    ${css}
  </style></head><body>${body}</body></html>`;
}

export function normalizeTarget(url: URL) {
  const host = bare(url.hostname);
  if (host === "duckduckgo.com" || (host.endsWith(".duckduckgo.com") && !host.startsWith("lite.") && !host.startsWith("safe."))) {
    const next = new URL("https://lite.duckduckgo.com/lite/");
    const q = url.searchParams.get("q") || "";
    if (q) next.searchParams.set("q", q);
    return next;
  }
  return url;
}

function videoIdOk(value: string | null | undefined) {
  return !!value && /^[\w-]{11}$/.test(value);
}

type Video = { id: string; title: string; author: string; thumbnail: string; views: string; length: string };

function textOf(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const record = node as { simpleText?: string; content?: string; runs?: { text?: string }[] };
  if (typeof record.simpleText === "string") return record.simpleText;
  if (typeof record.content === "string") return record.content;
  if (Array.isArray(record.runs)) return record.runs.map((run) => run?.text || "").join("");
  return "";
}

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
  if (videoIdOk(id) && !seen.has(id)) {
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

async function youtubeVideos(query: string) {
  const body = JSON.stringify({
    context: { client: { clientName: "WEB", clientVersion: "2.20251204.01.00", hl: "en", gl: "US" } },
    query: query.trim() || "trending",
  });
  const raw = await curlText("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
    body,
    headers: ["content-type: application/json", "origin: https://www.youtube.com"],
  });
  const videos: Video[] = [];
  collectVideos(JSON.parse(raw) as unknown, videos, new Set());
  return videos.slice(0, 24);
}

function youtubePage(query: string, videoId: string, videos: Video[]) {
  const cards = videos
    .map(
      (video) => `<a class="card" href="https://www.youtube.com/watch?v=${esc(video.id)}">
        <span class="thumb"><img src="${esc(video.thumbnail)}" alt=""><em>${esc(video.length)}</em></span>
        <strong>${esc(video.title)}</strong>
        <small>${esc(video.author)}${video.views ? ` · ${esc(video.views)}` : ""}</small>
      </a>`,
    )
    .join("");
  const player = videoId
    ? `<iframe class="player" src="https://www.youtube.com/embed/${esc(videoId)}?autoplay=1&rel=0&modestbranding=1" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
    : "";
  return shell(
    "YouTube",
    `body{background:#0f0f0f;color:#f1f1f1;font-family:"Segoe UI",Roboto,Arial,sans-serif}
    header{display:flex;gap:12px;align-items:center;padding:10px 16px;position:sticky;top:0;background:#0f0f0f;z-index:2}
    .logo{display:flex;align-items:center;gap:6px;text-decoration:none;font-weight:800;font-size:1.15rem;letter-spacing:-.04em;color:#fff}
    .logo i{width:28px;height:20px;border-radius:6px;background:#ff0033;display:inline-grid;place-items:center}
    .logo i:before{content:"";border-style:solid;border-width:5px 0 5px 9px;border-color:transparent transparent transparent #fff;margin-left:2px}
    form{flex:1;display:flex;max-width:720px}
    input{flex:1;background:#121212;border:1px solid #303030;border-right:0;border-radius:40px 0 0 40px;padding:10px 16px;outline:none}
    button{background:#222;border:1px solid #303030;border-radius:0 40px 40px 0;padding:0 18px;cursor:pointer}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px 12px;padding:8px 16px 40px}
    .card{text-decoration:none;color:inherit;display:flex;flex-direction:column;gap:6px}
    .thumb{position:relative;display:block;aspect-ratio:16/9;background:#202020;border-radius:12px;overflow:hidden}
    .thumb img{width:100%;height:100%;object-fit:cover;display:block}
    .thumb em{position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.8);font-style:normal;font-size:.75rem;padding:2px 5px;border-radius:4px}
    strong{font-size:.95rem;font-weight:600;line-height:1.3}
    small{color:#aaa}
    .player{display:block;width:100%;aspect-ratio:16/9;border:0;background:#000;max-height:72vh}`,
    `<header>
      <a class="logo" href="https://www.youtube.com/"><i></i>YouTube</a>
      <form action="https://www.youtube.com/results" method="get">
        <input name="search_query" value="${esc(query)}" placeholder="Search" aria-label="Search YouTube">
        <button type="submit" aria-label="Search">Search</button>
      </form>
    </header>
    ${player}
    <div class="grid">${cards || `<p style="color:#aaa;padding:24px">Nothing came back for that search.</p>`}</div>`,
  );
}

async function youtube(url: URL) {
  const host = bare(url.hostname);
  let videoId = "";
  let query = "";
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] || "";
    videoId = videoIdOk(id) ? id : "";
  } else {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "watch") videoId = videoIdOk(url.searchParams.get("v")) ? url.searchParams.get("v") || "" : "";
    else if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") videoId = videoIdOk(parts[1]) ? parts[1] : "";
    else if (parts[0] === "results") query = url.searchParams.get("search_query") || url.searchParams.get("q") || "";
  }
  const videos = await youtubeVideos(query || (videoId ? "" : "trending"));
  return youtubePage(query, videoId, videos);
}

function viewers(count: number) {
  if (!count) return "";
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M watching`;
  if (count >= 1_000) return `${Math.round(count / 1000)}K watching`;
  return `${count} watching`;
}

type Live = { id: string; name: string; title: string; viewers: number; thumbnail: string };

async function twitchStreams(): Promise<Live[]> {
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
  return (parsed.data?.streams?.edges || [])
    .map((edge) => edge.node)
    .filter((node) => node?.broadcaster?.login)
    .map((node) => ({
      id: node!.broadcaster!.login!,
      name: node!.broadcaster!.displayName || node!.broadcaster!.login!,
      title: node!.title || "Live",
      viewers: node!.viewersCount || 0,
      thumbnail: node!.previewImageURL || "",
    }));
}

function twitchPage(channel: string, parentHost: string, streams: Live[]) {
  const parent = esc(parentHost || "localhost");
  const player = channel
    ? `<iframe class="player" src="https://player.twitch.tv/?channel=${esc(channel)}&parent=${parent}&autoplay=true" allow="autoplay; fullscreen" allowfullscreen title="Twitch"></iframe>`
    : "";
  const cards = streams
    .map(
      (stream) => `<a class="card" href="https://www.twitch.tv/${esc(stream.id)}">
        <span class="thumb">${stream.thumbnail ? `<img src="${esc(stream.thumbnail)}" alt="">` : ""}<em>LIVE</em></span>
        <strong>${esc(stream.title)}</strong>
        <small>${esc(stream.name)}${stream.viewers ? ` · ${esc(viewers(stream.viewers))}` : ""}</small>
      </a>`,
    )
    .join("");
  return shell(
    "Twitch",
    `body{background:#0e0e10;color:#efeff1;font-family:"Segoe UI",system-ui,sans-serif}
    header{display:flex;align-items:center;gap:16px;padding:10px 16px;background:#18181b;position:sticky;top:0}
    .logo{color:#bf94ff;font-weight:800;font-size:1.25rem;text-decoration:none;letter-spacing:-.03em}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;padding:16px}
    .card{text-decoration:none;color:inherit}
    .thumb{position:relative;display:block;aspect-ratio:16/9;background:#1f1f23;border-radius:8px;overflow:hidden}
    .thumb img{width:100%;height:100%;object-fit:cover;display:block}
    .thumb em{position:absolute;left:8px;top:8px;background:#eb0400;color:#fff;font-style:normal;font-size:.72rem;font-weight:800;padding:2px 6px;border-radius:4px}
    strong{display:block;margin-top:8px;font-size:.95rem}
    small{color:#adadb8}
    .player{width:100%;aspect-ratio:16/9;border:0;background:#000;max-height:72vh;display:block}`,
    `<header><a class="logo" href="https://www.twitch.tv/">Twitch</a></header>${player}<div class="grid">${cards}</div>`,
  );
}

async function twitch(url: URL, parentHost: string) {
  const part = url.pathname.split("/").filter(Boolean)[0] || "";
  const skip = new Set(["directory", "search", "videos", "settings", "downloads", "popout", "embed"]);
  const channel = skip.has(part) ? "" : part;
  const streams = await twitchStreams();
  return twitchPage(channel, parentHost, streams);
}

type Clip = { id: string; caption: string; author: string; cover: string; video: string };

function pushClip(out: Clip[], seen: Set<string>, clip: Clip) {
  if (!clip.id || seen.has(clip.id) || !clip.video) return;
  seen.add(clip.id);
  out.push(clip);
}

async function tiktokClips(query: string): Promise<Clip[]> {
  const clips: Clip[] = [];
  const seen = new Set<string>();
  if (!query) {
    const raw = await curlText("https://www.tikwm.com/api/feed/list?region=US&count=12", {
      headers: ["accept: application/json"],
    });
    const parsed = JSON.parse(raw) as {
      data?: { video_id?: string; title?: string; play?: string; cover?: string; author?: { unique_id?: string; nickname?: string } }[];
    };
    for (const video of parsed.data || []) {
      const caption = (video.title || "").trim();
      pushClip(clips, seen, {
        id: video.video_id || "",
        caption: caption && !/^\d{8,}$/.test(caption) ? caption : "TikTok",
        author: video.author?.nickname || video.author?.unique_id || "",
        cover: video.cover || "",
        video: video.play || "",
      });
    }
    return clips;
  }
  const page = await curlText(`https://www.tiktok.com/search/video?q=${encodeURIComponent(query)}`).catch(() => "");
  const match = page.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (match) {
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) {
        node.forEach(walk);
        return;
      }
      const record = node as Record<string, unknown>;
      const video = record.video as { playAddr?: string; cover?: string } | undefined;
      const author = record.author as { uniqueId?: string; nickname?: string } | undefined;
      const id = typeof record.id === "string" ? record.id : "";
      const desc = typeof record.desc === "string" ? record.desc.trim() : "";
      if (id && video?.playAddr && author?.uniqueId) {
        pushClip(clips, seen, {
          id,
          caption: desc && !/^\d{8,}$/.test(desc) ? desc : `@${author.uniqueId}`,
          author: author.nickname || author.uniqueId,
          cover: video.cover || "",
          video: video.playAddr,
        });
      }
      for (const value of Object.values(record)) walk(value);
    };
    try {
      walk(JSON.parse(match[1]) as unknown);
    } catch {
      /* ignore */
    }
  }
  return clips.slice(0, 12);
}

function mediaSrc(url: string) {
  if (!url) return "";
  return `/api/file?u=${encodeURIComponent(url)}`;
}

function tiktokPage(query: string, clips: Clip[]) {
  const cards = clips
    .map(
      (clip) => `<article>
        <video src="${esc(mediaSrc(clip.video))}" ${clip.cover ? `poster="${esc(mediaSrc(clip.cover))}"` : ""} controls playsinline preload="metadata"></video>
        <strong>${esc(clip.caption)}</strong>
        <small>${esc(clip.author)}</small>
      </article>`,
    )
    .join("");
  return shell(
    "TikTok",
    `body{background:#000;color:#fff;font-family:"Segoe UI",system-ui,sans-serif}
    header{position:sticky;top:0;background:#000;padding:12px;display:flex;gap:10px;align-items:center;z-index:2}
    .logo{font-weight:800;letter-spacing:-.04em;text-decoration:none}
    form{flex:1;display:flex;background:#121212;border-radius:999px;overflow:hidden;border:1px solid #2a2a2a}
    input{flex:1;background:transparent;border:0;padding:10px 14px;outline:none}
    button{background:#fe2c55;border:0;padding:0 16px;font-weight:700;cursor:pointer}
    main{max-width:440px;margin:0 auto;display:flex;flex-direction:column;gap:18px;padding:8px 12px 48px}
    video{width:100%;aspect-ratio:9/16;background:#111;border-radius:12px;object-fit:cover}
    strong{display:block;margin-top:8px}
    small{color:#aaa}`,
    `<header>
      <a class="logo" href="https://www.tiktok.com/">TikTok</a>
      <form action="https://www.tiktok.com/search" method="get">
        <input name="q" value="${esc(query)}" placeholder="Search" aria-label="Search TikTok">
        <button type="submit">Search</button>
      </form>
    </header>
    <main>${cards || `<p style="color:#aaa">Nothing came back. Try another search.</p>`}</main>`,
  );
}

async function kickStreams(): Promise<Live[]> {
  const raw = await curlText("https://kick.com/stream/livestreams/en", {
    headers: ["accept: application/json"],
  });
  const parsed = JSON.parse(raw) as {
    data?: {
      session_title?: string;
      viewer_count?: number;
      thumbnail?: { src?: string };
      channel?: { slug?: string; user?: { username?: string } };
    }[];
  };
  return (parsed.data || [])
    .filter((item) => item.channel?.slug)
    .slice(0, 24)
    .map((item) => ({
      id: item.channel!.slug!,
      name: item.channel?.user?.username || item.channel!.slug!,
      title: item.session_title || "Live",
      viewers: item.viewer_count || 0,
      thumbnail: item.thumbnail?.src || "",
    }));
}

function kickPage(channel: string, streams: Live[]) {
  const player = channel
    ? `<iframe class="player" src="https://player.kick.com/${esc(channel)}" allow="autoplay; fullscreen" allowfullscreen title="Kick"></iframe>`
    : "";
  const cards = streams
    .map(
      (stream) => `<a class="card" href="https://kick.com/${esc(stream.id)}">
        <span class="thumb">${stream.thumbnail ? `<img src="${esc(stream.thumbnail)}" alt="">` : ""}<em>LIVE</em></span>
        <strong>${esc(stream.title)}</strong>
        <small>${esc(stream.name)}${stream.viewers ? ` · ${esc(viewers(stream.viewers))}` : ""}</small>
      </a>`,
    )
    .join("");
  return shell(
    "Kick",
    `body{background:#0b0e0f;color:#fff;font-family:"Segoe UI",system-ui,sans-serif}
    header{padding:12px 16px;background:#111517;position:sticky;top:0}
    .logo{color:#53fc18;font-weight:800;font-size:1.3rem;text-decoration:none}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;padding:16px}
    .card{text-decoration:none;color:inherit}
    .thumb{position:relative;display:block;aspect-ratio:16/9;background:#151a1c;border-radius:10px;overflow:hidden}
    .thumb img{width:100%;height:100%;object-fit:cover}
    .thumb em{position:absolute;left:8px;top:8px;background:#53fc18;color:#041208;font-style:normal;font-weight:800;font-size:.72rem;padding:2px 6px;border-radius:4px}
    strong{display:block;margin-top:8px}
    small{color:#9aa}
    .player{width:100%;aspect-ratio:16/9;border:0;background:#000;display:block;max-height:72vh}`,
    `<header><a class="logo" href="https://kick.com/">Kick</a></header>${player}<div class="grid">${cards}</div>`,
  );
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
    /* keep tracking link */
  }
  return href;
}

export async function bravePage(query: string) {
  let rows = "";
  if (query.trim()) {
    const page = await curlText(`https://www.bing.com/search?q=${encodeURIComponent(query)}&count=10&setlang=en`);
    const blocks = page.match(/<li class="b_algo"[\s\S]*?<\/li>/g) || [];
    const items: string[] = [];
    for (const block of blocks) {
      const link = block.match(/<h2>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!link) continue;
      const amp = new RegExp("&" + "amp;", "g");
      const title = link[2].replace(/<[^>]+>/g, "").replace(amp, "&").replace(/&#39;/g, "'").trim();
      const href = decodeBing(link[1].replace(amp, "&"));
      const snippet = ((block.match(/<p[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "")
        .replace(/<[^>]+>/g, "")
        .replace(amp, "&")
        .replace(/&#39;/g, "'")
        .trim();
      if (!title || !/^https?:/i.test(href)) continue;
      items.push(
        `<article><a href="${esc(href)}">${esc(title)}</a><small>${esc(href)}</small>${snippet ? `<p>${esc(snippet)}</p>` : ""}</article>`,
      );
      if (items.length >= 8) break;
    }
    rows = items.join("") || `<p class="empty">No results for that.</p>`;
  }
  return shell(
    query ? `${query} - Brave Search` : "Brave Search",
    `body{background:#1e2028;color:#e8e6e3;font-family:"Segoe UI",system-ui,sans-serif}
    header{padding:18px 16px 8px;max-width:760px;margin:0 auto}
    .logo{color:#fb542b;font-weight:800;font-size:1.35rem;text-decoration:none}
    form{display:flex;margin-top:12px;background:#2a2d36;border-radius:999px;overflow:hidden;border:1px solid #3a3d48}
    input{flex:1;background:transparent;border:0;padding:12px 16px;outline:none}
    button{background:#fb542b;color:#fff;border:0;padding:0 18px;font-weight:700;cursor:pointer}
    main{max-width:760px;margin:0 auto;padding:8px 16px 48px}
    article{padding:14px 0;border-bottom:1px solid #2e313a}
    article a{color:#8ab4f8;font-size:1.15rem;text-decoration:none}
    small{display:block;color:#9aa37a;margin:4px 0;word-break:break-all}
    p{margin:6px 0 0;color:#c8c6c2;line-height:1.45}
    .empty{color:#aaa}`,
    `<header>
      <a class="logo" href="https://search.brave.com/">Brave Search</a>
      <form action="https://search.brave.com/search" method="get">
        <input name="q" value="${esc(query)}" placeholder="Search the web" aria-label="Search Brave">
        <button type="submit">Search</button>
      </form>
    </header>
    <main>${rows}</main>`,
  );
}

function parentHost(header: string) {
  const host = header.split(",")[0]?.trim() || "";
  return host.replace(/:\d+$/, "");
}

export async function surfacePage(url: URL, hostHeader: string) {
  const host = bare(url.hostname);
  try {
    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtu.be" ||
      host === "youtube-nocookie.com"
    ) {
      return await youtube(url);
    }
    if (host === "twitch.tv" || host.endsWith(".twitch.tv")) {
      return await twitch(url, parentHost(hostHeader));
    }
    if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
      const query = url.searchParams.get("q") || "";
      return tiktokPage(query, await tiktokClips(query));
    }
    if (host === "kick.com" || host.endsWith(".kick.com")) {
      const part = url.pathname.split("/").filter(Boolean)[0] || "";
      const skip = new Set(["category", "categories", "browse", "following", "search", "video"]);
      return kickPage(skip.has(part) ? "" : part, await kickStreams());
    }
    if (host === "search.brave.com") {
      return await bravePage(url.searchParams.get("q") || "");
    }
  } catch {
    return null;
  }
  return null;
}
