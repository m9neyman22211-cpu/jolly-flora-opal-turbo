import { useEffect, useState } from "react";

export type Hub =
  | { kind: "youtube"; query: string; videoId: string }
  | { kind: "twitch"; channel: string }
  | { kind: "tiktok"; query: string }
  | { kind: "kick"; channel: string }
  | { kind: "search"; engine: "brave" | "ddg"; query: string };

export function classifyHub(url: string): Hub | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0] || "";
    return { kind: "youtube", query: "", videoId: /^[\w-]{11}$/.test(id) ? id : "" };
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
    const id = parsed.searchParams.get("v") || "";
    return {
      kind: "youtube",
      query: parsed.searchParams.get("search_query") || "",
      videoId: /^[\w-]{11}$/.test(id) ? id : "",
    };
  }
  if (host === "twitch.tv" || host.endsWith(".twitch.tv")) {
    const part = parsed.pathname.split("/").filter(Boolean)[0] || "";
    const skip = new Set(["directory", "search", "videos", "settings", "downloads", "popout"]);
    return { kind: "twitch", channel: skip.has(part) ? "" : part };
  }
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    return { kind: "tiktok", query: parsed.searchParams.get("q") || "" };
  }
  if (host === "kick.com" || host.endsWith(".kick.com")) {
    const part = parsed.pathname.split("/").filter(Boolean)[0] || "";
    const skip = new Set(["category", "categories", "browse", "following", "search"]);
    return { kind: "kick", channel: skip.has(part) ? "" : part };
  }
  if (host === "search.brave.com") {
    return { kind: "search", engine: "brave", query: parsed.searchParams.get("q") || "" };
  }
  if (host === "duckduckgo.com" || host.endsWith(".duckduckgo.com")) {
    return { kind: "search", engine: "ddg", query: parsed.searchParams.get("q") || "" };
  }
  return null;
}

type YouTubeVideo = {
  id: string;
  title: string;
  author: string;
  thumbnail: string;
  views: string;
  length: string;
};

type LiveStream = {
  login?: string;
  slug?: string;
  name: string;
  title: string;
  viewers: number;
  thumbnail: string;
};

type TikTokItem = {
  id: string;
  caption: string;
  author: string;
  cover: string;
  video: string;
  views: string;
};

type SearchHit = { title: string; url: string; snippet: string };

function viewers(count: number) {
  if (!count) return "";
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M watching`;
  if (count >= 1_000) return `${Math.round(count / 1000)}K watching`;
  return `${count} watching`;
}

export function MediaHub({
  hub,
  onNavigate,
}: {
  hub: Hub;
  onNavigate: (url: string, title: string) => void;
}) {
  if (hub.kind === "youtube") return <YouTubePane initialQuery={hub.query} initialVideo={hub.videoId} />;
  if (hub.kind === "twitch") return <TwitchPane initialChannel={hub.channel} />;
  if (hub.kind === "tiktok") return <TikTokPane initialQuery={hub.query} />;
  if (hub.kind === "kick") return <KickPane initialChannel={hub.channel} />;
  return <SearchPane engine={hub.engine} initialQuery={hub.query} onNavigate={onNavigate} />;
}

function YouTubePane({ initialQuery, initialVideo }: { initialQuery: string; initialVideo: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [draft, setDraft] = useState(initialQuery);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [active, setActive] = useState(initialVideo);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancel = false;
    setState("loading");
    fetch(`/api/media?kind=youtube&q=${encodeURIComponent(query)}`)
      .then((res) => res.json())
      .then((data: { videos?: YouTubeVideo[] }) => {
        if (cancel) return;
        setVideos(data.videos || []);
        setState("ready");
      })
      .catch(() => {
        if (!cancel) setState("error");
      });
    return () => {
      cancel = true;
    };
  }, [query]);

  return (
    <div className="hub">
      <form
        className="hub-search"
        onSubmit={(event) => {
          event.preventDefault();
          setActive("");
          setQuery(draft.trim());
        }}
      >
        <input
          value={draft}
          placeholder="Search YouTube"
          aria-label="Search YouTube"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>
      {active ? (
        <iframe
          className="hub-embed"
          src={`https://www.youtube.com/embed/${active}?autoplay=1&rel=0`}
          title="YouTube"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="origin"
        />
      ) : null}
      <div className="hub-scroll">
        {state === "loading" ? <p className="hub-status">Loading YouTube...</p> : null}
        {state === "error" ? <p className="hub-status">YouTube didn't respond. Try the search again.</p> : null}
        {state === "ready" && videos.length === 0 ? <p className="hub-status">No videos for that search.</p> : null}
        <div className="hub-grid">
          {videos.map((video) => (
            <button key={video.id} type="button" className="hub-card" onClick={() => setActive(video.id)}>
              <span className="hub-thumb">
                <img src={video.thumbnail} alt="" />
                {video.length ? <em>{video.length}</em> : null}
              </span>
              <strong>{video.title}</strong>
              <small>
                {video.author}
                {video.views ? ` · ${video.views}` : ""}
              </small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function TwitchPlayer({ channel }: { channel: string }) {
  const [error, setError] = useState("");
  useEffect(() => {
    const video = document.getElementById("twitch-player") as HTMLVideoElement | null;
    if (!video) return;
    let dead = false;
    let player: { destroy: () => void } | null = null;
    setError("");
    void (async () => {
      const mod = await import("hls.js");
      if (dead) return;
      const Hls = mod.default;
      const src = `/api/hls?channel=${encodeURIComponent(channel)}`;
      if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: false, capLevelToPlayerSize: true });
        player = hls;
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) setError("That stream didn't start. Pick another channel.");
        });
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          const cap = hls.levels.findIndex((level) => (level.height || 0) >= 720);
          if (cap >= 0) hls.autoLevelCapping = cap;
          void video.play().catch(() => {});
        });
        hls.loadSource(src);
        hls.attachMedia(video);
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        void video.play().catch(() => {});
      } else {
        setError("Playback isn't supported in this browser.");
      }
    })();
    return () => {
      dead = true;
      player?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [channel]);

  return (
    <div className="hub-stage">
      <video id="twitch-player" controls autoPlay playsInline />
      {error ? <p className="hub-status">{error}</p> : null}
    </div>
  );
}

function TwitchPane({ initialChannel }: { initialChannel: string }) {
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [channel, setChannel] = useState(initialChannel);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancel = false;
    fetch("/api/media?kind=twitch")
      .then((res) => res.json())
      .then((data: { streams?: LiveStream[] }) => {
        if (cancel) return;
        setStreams(data.streams || []);
        setState("ready");
      })
      .catch(() => {
        if (!cancel) setState("error");
      });
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <div className="hub">
      {channel ? <TwitchPlayer channel={channel} /> : null}
      <div className="hub-scroll">
        {state === "loading" ? <p className="hub-status">Loading Twitch...</p> : null}
        {state === "error" ? <p className="hub-status">Twitch didn't respond.</p> : null}
        {state === "ready" && streams.length === 0 ? <p className="hub-status">No live channels right now.</p> : null}
        <div className="hub-grid">
          {streams.map((stream) => (
            <button
              key={stream.login}
              type="button"
              className="hub-card"
              onClick={() => setChannel(stream.login || "")}
            >
              <span className="hub-thumb">
                {stream.thumbnail ? <img src={stream.thumbnail} alt="" /> : null}
                <em>LIVE</em>
              </span>
              <strong>{stream.title}</strong>
              <small>
                {stream.name}
                {viewers(stream.viewers) ? ` · ${viewers(stream.viewers)}` : ""}
              </small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function TikTokPane({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [draft, setDraft] = useState(initialQuery);
  const [items, setItems] = useState<TikTokItem[]>([]);
  const [active, setActive] = useState<TikTokItem | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancel = false;
    setState("loading");
    fetch(`/api/media?kind=tiktok&q=${encodeURIComponent(query)}`)
      .then((res) => res.json())
      .then((data: { items?: TikTokItem[] }) => {
        if (cancel) return;
        setItems(data.items || []);
        setState("ready");
      })
      .catch(() => {
        if (!cancel) setState("error");
      });
    return () => {
      cancel = true;
    };
  }, [query]);

  return (
    <div className="hub">
      <form
        className="hub-search"
        onSubmit={(event) => {
          event.preventDefault();
          setActive(null);
          setQuery(draft.trim());
        }}
      >
        <input
          value={draft}
          placeholder="Search TikTok"
          aria-label="Search TikTok"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>
      {active ? (
        <div className="hub-stage">
          <video key={active.id} src={active.video} poster={active.cover || undefined} controls autoPlay playsInline />
          <p className="hub-caption">
            {active.author} — {active.caption}
          </p>
        </div>
      ) : null}
      <div className="hub-scroll">
        {state === "loading" ? <p className="hub-status">Loading TikTok...</p> : null}
        {state === "error" ? <p className="hub-status">TikTok didn't respond.</p> : null}
        {state === "ready" && items.length === 0 ? <p className="hub-status">No videos came back.</p> : null}
        <div className="hub-grid hub-grid-tall">
          {items.map((item) => (
            <button key={item.id} type="button" className="hub-card" onClick={() => setActive(item)}>
              <span className="hub-thumb tall">
                {item.cover ? <img src={item.cover} alt="" /> : null}
              </span>
              <strong>{item.caption}</strong>
              <small>{item.author}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function KickPane({ initialChannel }: { initialChannel: string }) {
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [channel, setChannel] = useState(initialChannel);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const src = channel ? `https://kick.com/${channel}` : "https://kick.com/";

  useEffect(() => {
    let cancel = false;
    fetch("/api/media?kind=kick")
      .then((res) => res.json())
      .then((data: { streams?: LiveStream[] }) => {
        if (cancel) return;
        setStreams(data.streams || []);
        setState("ready");
      })
      .catch(() => {
        if (!cancel) setState("error");
      });
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <div className="hub">
      <div className="hub-rail">
        <button type="button" className="hub-chip" onClick={() => setChannel("")}>
          Kick home
        </button>
        {streams.map((stream) => (
          <button
            key={stream.slug}
            type="button"
            className={`hub-chip ${channel === stream.slug ? "active" : ""}`}
            onClick={() => setChannel(stream.slug || "")}
          >
            {stream.thumbnail ? <img src={stream.thumbnail} alt="" /> : null}
            <span>
              <strong>{stream.name}</strong>
              <small>{stream.title}</small>
            </span>
          </button>
        ))}
        {state === "loading" ? <p className="hub-status">Loading channels...</p> : null}
        {state === "error" ? <p className="hub-status">Couldn't list channels.</p> : null}
      </div>
      <iframe className="hub-embed" src={src} title="Kick" allow="autoplay; fullscreen; encrypted-media" allowFullScreen />
    </div>
  );
}

function SearchPane({
  engine,
  initialQuery,
  onNavigate,
}: {
  engine: "brave" | "ddg";
  initialQuery: string;
  onNavigate: (url: string, title: string) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [draft, setDraft] = useState(initialQuery);
  const [results, setResults] = useState<SearchHit[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const label = engine === "brave" ? "Brave" : "DuckDuckGo";

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setState("ready");
      return;
    }
    let cancel = false;
    setState("loading");
    fetch(`/api/media?kind=search&q=${encodeURIComponent(query)}`)
      .then((res) => res.json())
      .then((data: { results?: SearchHit[] }) => {
        if (cancel) return;
        setResults(data.results || []);
        setState("ready");
      })
      .catch(() => {
        if (!cancel) setState("error");
      });
    return () => {
      cancel = true;
    };
  }, [query]);

  return (
    <div className="hub">
      <form
        className="hub-search"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(draft.trim());
        }}
      >
        <input
          value={draft}
          placeholder={`Search ${label}`}
          aria-label={`Search ${label}`}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>
      <div className="hub-scroll">
        <p className="hub-kicker">{label}</p>
        {state === "loading" ? <p className="hub-status">Searching...</p> : null}
        {state === "error" ? <p className="hub-status">Search didn't respond. Try again.</p> : null}
        {state === "ready" && query && results.length === 0 ? (
          <p className="hub-status">No results for that.</p>
        ) : null}
        <div className="hub-results">
          {results.map((hit) => (
            <button key={hit.url} type="button" className="hub-result" onClick={() => onNavigate(hit.url, hit.title)}>
              <small>{hit.url}</small>
              <strong>{hit.title}</strong>
              {hit.snippet ? <p>{hit.snippet}</p> : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
