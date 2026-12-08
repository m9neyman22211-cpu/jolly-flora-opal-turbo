import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent, type ReactNode } from "react";
import {
  MoreVertical,
} from "lucide-react";
import { games, type Game } from "@/data/games";
import sounds from "@/data/sounds.json";
import { askNinja } from "@/lib/ninja-chat";

const PASSWORD = "ninja932";

type ThemeId = "red" | "purple" | "blue" | "pink" | "halloween" | "christmas";
type EngineId = "brave" | "ddg" | "google";
type ViewId = "home" | "games" | "cloud" | "apps" | "movies" | "music" | "ai" | "sound" | "settings" | "frame";
type Phase = "lock" | "boot" | "desktop";
type Brand = "youtube" | "ytmusic" | "twitch" | "tiktok" | "kick" | "twitter" | "snapchat" | "discord" | "instagram";
type ProxyId = "scramjet" | "ultraviolet" | "corsproxy";

type Cloak = { id: string; name: string; title: string; icon: string };
type StoredShortcut = { id: string; name: string; url: string; cover: string };
type Snap = {
  theme: ThemeId;
  cloak: string;
  engine: EngineId;
  proxy: ProxyId;
  bg: string;
  logo: boolean;
  customCloaks: Cloak[];
};
type FrameState = {
  url: string;
  title: string;
  src: string;
  direct: boolean;
  status: "opening" | "ready" | "error";
  error: string;
  body?: string;
  tick: number;
};

const PROXIES: { id: ProxyId; label: string }[] = [
  { id: "scramjet", label: "Scramjet" },
  { id: "ultraviolet", label: "Ultraviolet" },
  { id: "corsproxy", label: "Corsproxy" },
];

const CLOUD_URL = "https://passports.govt.hu/launcher.html";
const MUSIC_URL = "https://evi.wtf/home";

const THEMES: ThemeId[] = ["red", "purple", "blue", "pink", "halloween", "christmas"];

const TAB_LINKS: { id: Exclude<ViewId, "frame" | "home" | "settings" | "cloud">; label: string }[] = [
  { id: "games", label: "Games" },
  { id: "apps", label: "Apps" },
  { id: "movies", label: "Movies" },
  { id: "music", label: "Music" },
  { id: "ai", label: "AI" },
  { id: "sound", label: "Soundboard" },
];
const ENGINES: Record<EngineId, { label: string; href: string }> = {
  brave: { label: "Brave", href: "https://search.brave.com/search?q=" },
  ddg: { label: "DuckDuckGo", href: "https://duckduckgo.com/?q=" },
  google: { label: "Google", href: "https://www.google.com/search?igu=1&hl=en&q=" },
};

const BUILTIN_CLOAKS: Cloak[] = [
  {
    id: "clever",
    name: "Clever",
    title: "Clever | Portal",
    icon: "https://www.google.com/s2/favicons?domain=clever.com&sz=64",
  },
  {
    id: "classroom",
    name: "Google Classroom",
    title: "Google Classroom",
    icon: "https://ssl.gstatic.com/classroom/favicon.png",
  },
  {
    id: "khan",
    name: "Khan Academy",
    title: "Khan Academy",
    icon: "https://cdn.kastatic.org/images/favicon.ico",
  },
  {
    id: "canvas",
    name: "Canvas",
    title: "Dashboard",
    icon: "https://du11hjcvx0uqb.cloudfront.net/dist/images/favicon-e10d657a73.ico",
  },
];

const BUILTIN_SHORTCUTS: { id: string; name: string; url: string; brand?: Brand; cover?: string }[] = [
  { id: "youtube", name: "YouTube", url: "https://www.youtube.com/", brand: "youtube" },
  { id: "twitch", name: "Twitch", url: "https://www.twitch.tv/", brand: "twitch" },
  {
    id: "tiktok",
    name: "TikTok",
    url: "https://www.tiktok.com/",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQg-JWMAX1apzfQmivmnEyvCijkgY0i-fbkVQPn8nDwrg&s=10",
  },
  {
    id: "kick",
    name: "Kick",
    url: "https://kick.com/",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1sIlISmU7P7ilWSkOShOwoiQgYAE_jb2D5jZHOlZuQA&s=10",
  },
];

const APPS: { id: string; name: string; url: string; brand: Brand; cover?: string }[] = [
  { id: "youtube", name: "YouTube", url: "https://www.youtube.com/", brand: "youtube" },
  { id: "ytmusic", name: "YouTube Music", url: "https://music.youtube.com/", brand: "ytmusic", cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQCCZ1yNSuZGI7AVLchI9dShTGHuql9w9UUVs6chNVl8Q&s=10" },
  {
    id: "tiktok",
    name: "TikTok",
    url: "https://www.tiktok.com/",
    brand: "tiktok",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQg-JWMAX1apzfQmivmnEyvCijkgY0i-fbkVQPn8nDwrg&s=10",
  },
  { id: "twitch", name: "Twitch", url: "https://www.twitch.tv/", brand: "twitch" },
  {
    id: "twitter",
    name: "Twitter",
    url: "https://x.com/",
    brand: "twitter",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT3eXCkOyHIi0AwkNpT2GA1wh5XSvomaJc95JJzd0P23Q&s=10",
  },
  {
    id: "snapchat",
    name: "Snapchat",
    url: "https://www.snapchat.com/",
    brand: "snapchat",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTRRa-vjJzgkMexSZOmIehzI43MTupiQ1kkVvgV--Z0jg&s=10",
  },
  {
    id: "discord",
    name: "Discord",
    url: "https://discord.com/app",
    brand: "discord",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTZD-G7Vj8hF7IEsoJtRQgamcK-sMStrjPGWIpXiZbCtg&s=10",
  },
  {
    id: "kick",
    name: "Kick",
    url: "https://kick.com/",
    brand: "kick",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1sIlISmU7P7ilWSkOShOwoiQgYAE_jb2D5jZHOlZuQA&s=10",
  },
  {
    id: "instagram",
    name: "Instagram",
    url: "https://www.instagram.com/",
    brand: "instagram",
    cover: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQkhK7A73evqNAziR8gEzVVz3BrqtX9dvJ5ibUb2uNJxw&s=10",
  },
];

type CatalogFilter = "all" | "featured" | "ports" | "flash" | "emulators" | "rhythm" | "tools";

const FILTERS: { id: CatalogFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "featured", label: "Featured" },
  { id: "ports", label: "Ports" },
  { id: "flash", label: "Flash" },
  { id: "emulators", label: "Emulators" },
  { id: "rhythm", label: "Rhythm" },
  { id: "tools", label: "Tools" },
];

const EMULATORS = new Set(["emulator", "nds", "n64", "psx", "gba", "nes", "gb", "genesis", "PS1", "snes", "Arcade", "dos"]);

const THEME_LABEL: Record<ThemeId, string> = {
  red: "Ninja (Default)",
  purple: "Purple",
  blue: "Blue",
  pink: "Pink",
  halloween: "Fall",
  christmas: "Xmas",
};

function matchesFilter(game: Game, filter: CatalogFilter) {
  if (filter === "all") return true;
  if (filter === "featured") return game.featured;
  if (filter === "ports") return game.tags.includes("port");
  if (filter === "flash") return game.tags.includes("flash");
  if (filter === "tools") return game.tags.includes("tools");
  if (filter === "rhythm") return game.tags.includes("fnf");
  return game.tags.some((tag) => EMULATORS.has(tag));
}

const TABS: { id: Exclude<ViewId, "frame" | "cloud">; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "games", label: "Games" },
  { id: "apps", label: "Apps" },
  { id: "movies", label: "Movies" },
  { id: "music", label: "Music" },
  { id: "ai", label: "AI" },
  { id: "sound", label: "Soundboard" },
  { id: "settings", label: "Settings" },
];

function readString(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function isTheme(value: string): value is ThemeId {
  return THEMES.includes(value as ThemeId);
}

function isEngine(value: string): value is EngineId {
  return value === "brave" || value === "ddg" || value === "google";
}

function isProxy(value: string): value is ProxyId {
  return value === "scramjet" || value === "ultraviolet" || value === "corsproxy";
}

function isCloak(value: unknown): value is Cloak {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.name === "string" &&
    typeof row.title === "string" &&
    typeof row.icon === "string"
  );
}

function isShortcut(value: unknown): value is StoredShortcut {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.name === "string" &&
    typeof row.url === "string" &&
    typeof row.cover === "string"
  );
}

function safeHttp(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (/["'()]/.test(url.href)) return "";
    return url.href;
  } catch {
    return "";
  }
}

function wallpaperUrl(value: string) {
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(value)) return value;
  return safeHttp(value);
}

function loadsDirect(url: string) {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  // jsDelivr serves these game files as text/plain, so a direct iframe shows the source.
  if (host === "cdn.jsdelivr.net" || host.endsWith(".jsdelivr.net")) return false;
  if (host === "chatex.ai" || host.endsWith(".chatex.ai")) return true;
  if (host === "catflix.mov" || host.endsWith(".catflix.mov")) return true;
  // Niche cloud games launch through their own page, which has to stay on that host.
  return false;
}

function needsHtmlProxy(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "cdn.jsdelivr.net" || host.endsWith(".jsdelivr.net");
  } catch {
    return false;
  }
}

function toUrl(value: string) {
  const q = value.trim();
  if (!q || /\s/.test(q)) return null;
  try {
    if (/^https?:\/\//i.test(q)) return new URL(q).href;
    if (/^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(q)) return new URL(`https://${q}`).href;
  } catch {
    return null;
  }
  return null;
}

function resolveCloak(id: string, custom: Cloak[]) {
  if (!id || id === "none") return null;
  return BUILTIN_CLOAKS.find((cloak) => cloak.id === id) ?? custom.find((cloak) => cloak.id === id) ?? null;
}

function applyCloak(cloak: Cloak | null) {
  document.title = cloak?.title ?? "NinjaOS";
  let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = cloak?.icon ?? "/favicon.svg";
}

function sameSnap(a: Snap, b: Snap) {
  return (
    a.theme === b.theme &&
    a.cloak === b.cloak &&
    a.engine === b.engine &&
    a.proxy === b.proxy &&
    a.bg === b.bg &&
    a.logo === b.logo &&
    JSON.stringify(a.customCloaks) === JSON.stringify(b.customCloaks)
  );
}

function writeSnap(snap: Snap) {
  try {
    localStorage.setItem("ninjaos-theme", snap.theme);
    localStorage.setItem("ninjaos-cloak", snap.cloak);
    localStorage.setItem("ninjaos-engine", snap.engine);
    localStorage.setItem("ninjaos-proxy", snap.proxy);
    localStorage.setItem("ninjaos-bg", snap.bg);
    localStorage.setItem("ninjaos-logo", snap.logo ? "1" : "0");
    localStorage.setItem("ninjaos-custom-cloaks", JSON.stringify(snap.customCloaks));
  } catch {
    /* storage can be blocked; the session still works */
  }
}

function BrandMark({ brand }: { brand: Brand }) {
  if (brand === "youtube") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#ffffff" />
        <rect x="10" y="18" width="44" height="28" rx="8" fill="#ff0033" />
        <polygon points="28,24 28,40 42,32" fill="#ffffff" />
      </svg>
    );
  }
  if (brand === "ytmusic") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#ff0033" />
        <circle cx="26" cy="40" r="6" fill="#fff" />
        <path d="M32 40V20l16-4v8l-16 4" fill="#fff" />
      </svg>
    );
  }
  if (brand === "twitch") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#ffffff" />
        <path fill="#9146ff" d="M18 14h28v22l-7 7H27l-5 5v-5h-4V14z" />
        <rect x="26" y="22" width="4" height="10" fill="#ffffff" />
        <rect x="35" y="22" width="4" height="10" fill="#ffffff" />
      </svg>
    );
  }
  if (brand === "tiktok") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#111111" />
        <path fill="#25f4ee" d="M28 16h5.2c.5 3.6 2.4 6.2 6 7.1v4.6c-2.4-.4-4.5-1.4-6.2-2.8V43a7.2 7.2 0 1 1-5-6.8V16z" transform="translate(-1.6 0)" />
        <path fill="#fe2c55" d="M28 16h5.2c.5 3.6 2.4 6.2 6 7.1v4.6c-2.4-.4-4.5-1.4-6.2-2.8V43a7.2 7.2 0 1 1-5-6.8V16z" transform="translate(1.6 0)" />
        <path fill="#ffffff" d="M28 16h5.2c.5 3.6 2.4 6.2 6 7.1v4.6c-2.4-.4-4.5-1.4-6.2-2.8V43a7.2 7.2 0 1 1-5-6.8V16z" />
      </svg>
    );
  }
  if (brand === "kick") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#111111" />
        <path fill="#53fc18" d="M16 16h10v32H16zm10 0h8l14 16-14 16h-8l14-16z" />
      </svg>
    );
  }
  if (brand === "twitter") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#111111" />
        <path fill="#ffffff" d="M18 18h6.2l7.2 9.4L39.2 18H46L35.4 31.2 47 46h-6.2l-8-10.4L24.2 46H17l11.2-14.6z" />
      </svg>
    );
  }
  if (brand === "snapchat") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#fffc00" />
        <path fill="#111111" d="M32 14c6 0 8 4.2 8 8.2 0 2.2.4 3.4 1.4 4.4 1.6 1.4 3.6.8 3.6 2.6 0 1.4-1.6 2-2.8 2.2.2 1.6-.2 2.6-1.6 3.2-1 .4-1.4 1.2-.8 2.4 1.2 2.4-.4 3.6-2.4 3.6-1.2 0-1.8.8-2.2 1.8-.6 1.6-2 2.6-3.2 2.6s-2.6-1-3.2-2.6c-.4-1-1-1.8-2.2-1.8-2 0-3.6-1.2-2.4-3.6.6-1.2.2-2-.8-2.4-1.4-.6-1.8-1.6-1.6-3.2-1.2-.2-2.8-.8-2.8-2.2 0-1.8 2-1.2 3.6-2.6 1-1 1.4-2.2 1.4-4.4C24 18.2 26 14 32 14z" />
      </svg>
    );
  }
  if (brand === "discord") {
    return (
      <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#5865f2" />
        <path fill="#ffffff" d="M41.6 22.4A18 18 0 0 0 37 20l-.6 1.2a16 16 0 0 1 4 1.6 22 22 0 0 0-16.8 0 16 16 0 0 1 4-1.6L27 20a18 18 0 0 0-4.6 2.4C18.2 27.6 17 33 17.4 38.2A18 18 0 0 0 24 42l1.2-2a12 12 0 0 1-1.8-1c3.4 1.6 7.2 1.6 10.6 0a12 12 0 0 1-1.8 1l1.2 2a18 18 0 0 0 6.6-3.8c.6-5.2-.4-10.4-2.4-15zM28.2 35.2c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm7.6 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z" />
      </svg>
    );
  }
  return (
    <svg className="mark" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="ig" x1="0" y1="64" x2="64" y2="0">
          <stop offset="0" stopColor="#f9ce34" />
          <stop offset="0.5" stopColor="#ee2a7b" />
          <stop offset="1" stopColor="#6228d7" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#ig)" />
      <rect x="20" y="20" width="24" height="24" rx="7" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="32" cy="32" r="6" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="40.5" cy="23.5" r="1.8" fill="#fff" />
    </svg>
  );
}

function Dialog({
  open,
  labelledBy,
  children,
}: {
  open: boolean;
  labelledBy: string;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setLeaving(false);
      return;
    }
    if (!mounted) return;
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setLeaving(false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  if (!mounted) return null;
  return (
    <div className={leaving ? "modal-root leaving" : "modal-root"}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  );
}

function GameCard({
  game,
  onOpen,
  onMenu,
}: {
  game: Game;
  onOpen: () => void;
  onMenu: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <article className="game">
      <button className="game-open" type="button" onClick={onOpen}>
        <div className="cover">
          <img
            src={game.cover}
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        </div>
        <p>{game.name}</p>
        <span className="author">{game.author || "gn-math"}</span>
      </button>
      <button className="game-more" type="button" aria-label={`Options for ${game.name}`} onClick={onMenu}>
        <MoreVertical size={16} aria-hidden="true" />
      </button>
    </article>
  );
}

function Starfield() {
  return (
    <div className="starfield">
      <div className="twinkles">
        {Array.from({ length: 22 }, (_, index) => (
          <i
            key={index}
            style={{
              left: `${(index * 41) % 100}%`,
              top: `${(index * 29) % 86}%`,
              animationDelay: `${(index % 8) * 0.35}s`,
            }}
          />
        ))}
      </div>
      {Array.from({ length: 12 }, (_, index) => (
        <b
          key={index}
          style={{
            left: `${3 + ((index * 8) % 94)}%`,
            animationDelay: `${(index * 0.47) % 4.2}s`,
            animationDuration: `${2.6 + (index % 5) * 0.45}s`,
            height: `${54 + (index % 4) * 18}px`,
          }}
        />
      ))}
    </div>
  );
}

function Jack({ className, plain }: { className: string; plain?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 80 96">
      <path d="M37 14c2-10 12-9 12 1-4 2-8 2-12-1z" fill="#15803d" />
      <ellipse cx="40" cy="56" rx="30" ry="32" fill="#ea580c" />
      <ellipse cx="26" cy="56" rx="13" ry="29" fill="#fb923c" />
      <ellipse cx="54" cy="56" rx="13" ry="29" fill="#c2410c" />
      <path d="M40 30c1 10 1 22 0 32" stroke="#9a3412" strokeWidth="2" fill="none" opacity="0.55" />
      {!plain && (
        <>
          <path d="M20 46l12 9-11 4z" fill="#1c0a02" />
          <path d="M60 46L48 55l11 4z" fill="#1c0a02" />
          <path d="M26 70c5 8 23 8 28 0-5 4-9 5-14 5s-9-1-14-5z" fill="#1c0a02" />
          <circle cx="24" cy="50" r="2.2" fill="#ffedd5" />
          <circle cx="56" cy="50" r="2.2" fill="#ffedd5" />
        </>
      )}
    </svg>
  );
}

function HauntedHouse() {
  return (
    <svg className="house" viewBox="0 0 300 210">
      <path d="M18 210V108l46-6V58L150 12l86 46v44l48 6V210Z" fill="#120a16" />
      <path d="M64 58 150 16l86 42" fill="#1a1020" />
      <rect className="win" x="132" y="78" width="34" height="42" rx="2" fill="#f97316" />
      <rect className="win delay" x="88" y="100" width="24" height="28" fill="#fb923c" />
      <rect className="win" x="188" y="100" width="24" height="28" fill="#fdba74" />
      <path d="M128 210V156h44v54" fill="#07040a" />
      <path d="M248 72V36" stroke="#6b7280" strokeWidth="3" />
      <circle cx="248" cy="30" r="5" fill="#f8fafc" opacity="0.8" />
      <path d="M8 210c18-28 8-52-6-70" stroke="#1f2937" strokeWidth="5" fill="none" />
    </svg>
  );
}

const FLAKES = [
  { x: "22%", y: "78%", dx: "-36px", dy: "42px", d: "0s", s: "7px", dur: "1.5s" },
  { x: "38%", y: "84%", dx: "-18px", dy: "48px", d: "-0.4s", s: "5px", dur: "1.7s" },
  { x: "54%", y: "80%", dx: "10px", dy: "46px", d: "-0.9s", s: "6px", dur: "1.4s" },
  { x: "70%", y: "76%", dx: "28px", dy: "40px", d: "-0.2s", s: "4px", dur: "1.8s" },
  { x: "84%", y: "70%", dx: "40px", dy: "28px", d: "-1.1s", s: "6px", dur: "1.6s" },
  { x: "14%", y: "62%", dx: "-44px", dy: "18px", d: "-0.6s", s: "5px", dur: "1.9s" },
  { x: "46%", y: "68%", dx: "-8px", dy: "34px", d: "-1.3s", s: "8px", dur: "1.5s" },
  { x: "62%", y: "88%", dx: "16px", dy: "52px", d: "-0.7s", s: "5px", dur: "1.3s" },
  { x: "30%", y: "90%", dx: "-24px", dy: "36px", d: "-1.5s", s: "4px", dur: "1.6s" },
  { x: "76%", y: "86%", dx: "22px", dy: "44px", d: "-0.3s", s: "7px", dur: "1.8s" },
  { x: "50%", y: "58%", dx: "-30px", dy: "22px", d: "-1.0s", s: "4px", dur: "2s" },
  { x: "90%", y: "82%", dx: "34px", dy: "30px", d: "-1.6s", s: "5px", dur: "1.4s" },
];

function SleighRide() {
  return (
    <div className="sleigh">
      <div className="sleigh-bob">
        <img className="sleigh-art" src="/santa-sleigh.png" alt="" />
        <img className="santa-hand" src="/santa-hand.png" alt="" />
        <span className="flakes">
          {FLAKES.map((flake, index) => (
            <i
              key={index}
              style={{
                "--x": flake.x,
                "--y": flake.y,
                "--dx": flake.dx,
                "--dy": flake.dy,
                "--d": flake.d,
                "--s": flake.s,
                "--dur": flake.dur,
              } as CSSProperties}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

const BULB_COLORS = ["#e11d48", "#16a34a", "#eab308", "#2563eb", "#f97316", "#dc2626", "#22c55e", "#38bdf8", "#facc15"];

function XmasLights() {
  return (
    <span className="xmas-lights" aria-hidden="true">
      <svg className="xmas-wire" viewBox="0 0 600 88" preserveAspectRatio="none">
        <path d="M6 18 C 36 32, 70 4, 112 18 S 180 34, 230 14 S 300 2, 360 18 S 440 36, 500 14 S 555 6, 594 20" />
        <path d="M6 70 C 40 56, 84 86, 136 70 S 210 52, 270 74 S 350 92, 420 70 S 500 50, 594 74" />
      </svg>
      <span className="lights top">
        {BULB_COLORS.map((color, index) => (
          <i key={`t-${index}`} style={{ "--c": color } as CSSProperties} />
        ))}
      </span>
      <span className="lights bot">
        {BULB_COLORS.map((color, index) => (
          <i key={`b-${index}`} style={{ "--c": color } as CSSProperties} />
        ))}
      </span>
    </span>
  );
}

function Scene({ theme, off }: { theme: ThemeId; off: boolean }) {
  if (off) return null;
  const kind = theme === "halloween" ? "halloween" : theme === "christmas" ? "christmas" : "stars";
  return (
    <div className={`scene scene-${kind}`} aria-hidden="true">
      {kind === "stars" && <Starfield />}
      {kind === "halloween" && (
        <>
          <i className="bat b1" />
          <i className="bat b2" />
          <HauntedHouse />
          <Jack className="lantern l1" />
          <Jack className="lantern l2" plain />
          <Jack className="lantern l3" />
          <Jack className="lantern l4" plain />
        </>
      )}
      {kind === "christmas" && (
        <>
          <div className="snow">
            {Array.from({ length: 16 }, (_, index) => (
              <i
                key={index}
                style={{
                  left: `${(index * 6.2) % 100}%`,
                  animationDelay: `${(index % 8) * 0.6}s`,
                  animationDuration: `${7 + (index % 5)}s`,
                }}
              />
            ))}
          </div>
          <SleighRide />
        </>
      )}
    </div>
  );
}

function NinjaChat() {
  const [model, setModel] = useState<"grok" | "chatgpt" | "claude">("grok");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const reply = await askNinja({ data: { model, messages: next } });
      if (!reply.ok) {
        setError(reply.error);
        return;
      }
      setMessages((list) => [...list, { role: "assistant", content: reply.text }]);
    } catch {
      setError("AI didn't answer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chat">
      <div className="subbar">
        <h2>AI</h2>
        <label className="model-pick">
          Models
          <select
            aria-label="Models"
            value={model}
            onChange={(event) => setModel(event.target.value as "grok" | "chatgpt" | "claude")}
          >
            <option value="grok">Grok</option>
            <option value="chatgpt">ChatGPT</option>
            <option value="claude">Claude</option>
          </select>
        </label>
      </div>
      <div className="chat-log">
        {messages.map((message, index) => (
          <p key={index} className={message.role === "user" ? "bubble me" : "bubble"}>
            {message.content}
          </p>
        ))}
        {busy && <p className="bubble">Thinking…</p>}
        {error && <p className="error">{error}</p>}
      </div>
      <form className="chat-form" onSubmit={send}>
        <input
          className="field"
          value={draft}
          placeholder="Message"
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Message"
        />
        <button className="primary" type="submit" disabled={busy || !draft.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

function ProxiedFrame({
  url,
  title,
  body,
  frameRef,
}: {
  url: string;
  title: string;
  body?: string;
  frameRef?: { current: HTMLIFrameElement | null };
}) {
  const localRef = useRef<HTMLIFrameElement>(null);
  const [phase, setPhase] = useState<"opening" | "ready" | "error">("opening");
  const ref = frameRef ?? localRef;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let dead = false;
    const ctrl = new AbortController();
    setPhase("opening");
    fetch(`/api/frame?u=${encodeURIComponent(url)}`, {
      signal: ctrl.signal,
      method: body ? "POST" : "GET",
      headers: body ? { "content-type": "application/x-www-form-urlencoded" } : undefined,
      body,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Couldn't open this site.");
        const html = await res.text();
        if (dead) return;
        const doc = node.contentDocument;
        if (!doc) throw new Error("Couldn't open this site.");
        doc.open();
        doc.write(html);
        doc.close();
        if (!dead) setPhase("ready");
      })
      .catch((error: unknown) => {
        if (dead || (error instanceof DOMException && error.name === "AbortError")) return;
        if (!dead) setPhase("error");
      });
    return () => {
      dead = true;
      ctrl.abort();
    };
  }, [url, body, ref]);

  return (
    <>
      {phase === "opening" && <p className="stage-msg overlay">Opening…</p>}
      {phase === "error" && <p className="stage-msg overlay">Couldn't open this site.</p>}
      <iframe
        ref={ref}
        title={title}
        src="about:blank"
        style={{ visibility: phase === "ready" ? "visible" : "hidden" }}
        allow="fullscreen; autoplay; encrypted-media; picture-in-picture; clipboard-write"
        allowFullScreen
      />
    </>
  );
}

function NinjaBoard() {
  const [query, setQuery] = useState("");
  const [playing, setPlaying] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sounds;
    return sounds.filter((sound) => sound.name.toLowerCase().includes(q));
  }, [query]);

  function play(file: string) {
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    if (playing === file) {
      audio.pause();
      setPlaying("");
      return;
    }
    audio.src = `/sounds/${file}`;
    audio.currentTime = 0;
    void audio.play();
    setPlaying(file);
    audio.onended = () => setPlaying("");
  }

  return (
    <div className="board">
      <div className="subbar">
        <h2>Ninja Board</h2>
      </div>
      <div className="board-tools">
        <input
          className="field"
          aria-label="Search sounds"
          placeholder="Search sounds"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="board-grid">
        {list.length === 0 && <p className="muted">No sounds match that.</p>}
        {list.map((sound) => (
          <button
            key={sound.file}
            type="button"
            className={playing === sound.file ? "sound-btn on" : "sound-btn"}
            onClick={() => play(sound.file)}
          >
            {sound.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function CloudSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button className={on ? "cloud-switch on" : "cloud-switch"} type="button" aria-pressed={on} onClick={onToggle}>
      Cloud
      <i />
    </button>
  );
}

export function NinjaOS() {
  const [phase, setPhase] = useState<Phase>("lock");
  const [password, setPassword] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [view, setView] = useState<ViewId>("home");
  const [returnView, setReturnView] = useState<ViewId>("home");
  const [theme, setTheme] = useState<ThemeId>("red");
  const [engine, setEngine] = useState<EngineId>("brave");
  const [proxy, setProxy] = useState<ProxyId>("scramjet");
  const [cloak, setCloak] = useState("none");
  const [bg, setBg] = useState("");
  const [logoOn, setLogoOn] = useState(true);
  const [customCloaks, setCustomCloaks] = useState<Cloak[]>([]);
  const [cloakDraft, setCloakDraft] = useState("");
  const [cloakError, setCloakError] = useState("");
  const [baseline, setBaseline] = useState<Snap | null>(null);
  const [askSave, setAskSave] = useState(false);
  const [pending, setPending] = useState<ViewId | null>(null);
  const [shortcuts, setShortcuts] = useState<StoredShortcut[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [storeReady, setStoreReady] = useState(false);
  const [query, setQuery] = useState("");
  const [gameQuery, setGameQuery] = useState("");
  const [gameFilter, setGameFilter] = useState<CatalogFilter>("all");
  const [showPw, setShowPw] = useState(false);
  const [bgDraft, setBgDraft] = useState("");
  const [bgName, setBgName] = useState("");
  const [gateOpen, setGateOpen] = useState(false);
  const [frame, setFrame] = useState<FrameState | null>(null);
  const [urlDraft, setUrlDraft] = useState("");
  const [menu, setMenu] = useState<{ game: Game; x: number; y: number } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [shortcutKind, setShortcutKind] = useState<"site" | "tab">("site");
  const [shortcutName, setShortcutName] = useState("");
  const [shortcutLink, setShortcutLink] = useState("");
  const [shortcutTab, setShortcutTab] = useState<(typeof TAB_LINKS)[number]["id"]>("games");
  const [shortcutError, setShortcutError] = useState("");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const moviesRef = useRef<HTMLIFrameElement>(null);
  const openSeq = useRef(0);
  const openRef = useRef<
    (url: string, title: string, from?: ViewId, body?: string) => Promise<void>
  >(async () => {});

  const snap = (): Snap => ({ theme, cloak, engine, proxy, bg, logo: logoOn, customCloaks });

  useEffect(() => {
    const storedTheme = readString("ninjaos-theme", "red");
    const storedEngine = readString("ninjaos-engine", "brave");
    const storedProxy = readString("ninjaos-proxy", "scramjet");
    const storedCloak = readString("ninjaos-cloak", "none");
    const storedBg = readString("ninjaos-bg", "");
    const storedLogo = readString("ninjaos-logo", "1");
    const storedCloaks = readJson("ninjaos-custom-cloaks");
    const storedShortcuts = readJson("ninjaos-shortcuts");
    const storedHidden = readJson("ninjaos-hidden-shortcuts");
    const nextCloaks = Array.isArray(storedCloaks) ? storedCloaks.filter(isCloak) : [];
    if (isTheme(storedTheme)) setTheme(storedTheme);
    if (isEngine(storedEngine)) setEngine(storedEngine);
    if (isProxy(storedProxy)) setProxy(storedProxy);
    setCloak(storedCloak);
    setBg(storedBg);
    setLogoOn(storedLogo !== "0");
    setCustomCloaks(nextCloaks);
    if (Array.isArray(storedShortcuts)) setShortcuts(storedShortcuts.filter(isShortcut));
    if (Array.isArray(storedHidden)) {
      setHidden(storedHidden.filter((item): item is string => typeof item === "string"));
    }
    applyCloak(resolveCloak(storedCloak, nextCloaks));
    setStoreReady(true);
  }, []);

  useEffect(() => {
    if (!storeReady) return;
    applyCloak(resolveCloak(cloak, customCloaks));
  }, [cloak, customCloaks, storeReady]);

  useEffect(() => {
    if (!storeReady) return;
    try {
      localStorage.setItem("ninjaos-shortcuts", JSON.stringify(shortcuts));
      localStorage.setItem("ninjaos-hidden-shortcuts", JSON.stringify(hidden));
    } catch {
      /* ignore quota / private mode */
    }
  }, [shortcuts, hidden, storeReady]);

  useEffect(() => {
    if (phase !== "boot") return;
    const timer = window.setTimeout(() => {
      setPhase("desktop");
      setView("home");
      setGateOpen(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data as { source?: string; url?: string; method?: string; body?: string } | null;
      if (!data || data.source !== "ninja-frame" || typeof data.url !== "string") return;
      void openRef.current(data.url, data.url, undefined, data.method === "POST" ? data.body : undefined);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const filtered = useMemo(() => {
    const q = gameQuery.trim().toLowerCase();
    return games
      .filter((game) => matchesFilter(game, gameFilter) && (!q || game.name.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [gameQuery, gameFilter]);

  const featuredGames = useMemo(() => {
    if (gameFilter !== "all") return [];
    const q = gameQuery.trim().toLowerCase();
    return games
      .filter((game) => game.featured && (!q || game.name.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [gameQuery, gameFilter]);

  const wallpaper = wallpaperUrl(bg);

  function go(next: ViewId) {
    if (view === "settings" && next !== "settings") {
      if (baseline && !sameSnap(baseline, snap())) {
        setPending(next);
        setAskSave(true);
        return;
      }
      setBaseline(null);
      setView(next);
      return;
    }
    if (next === "settings" && view !== "settings") {
      setBaseline(snap());
      setView("settings");
      return;
    }
    setView(next);
  }

  function closeSave(save: boolean) {
    const dest = pending;
    setAskSave(false);
    setPending(null);
    if (save) {
      const next = snap();
      writeSnap(next);
      setBaseline(next);
      if (dest) setView(dest);
      return;
    }
    if (baseline) {
      setTheme(baseline.theme);
      setCloak(baseline.cloak);
      setEngine(baseline.engine);
      setProxy(baseline.proxy);
      setBg(baseline.bg);
      setLogoOn(baseline.logo);
      setCustomCloaks(baseline.customCloaks);
    }
    setCloakDraft("");
    setCloakError("");
  }

  function panic() {
    const storedTheme = readString("ninjaos-theme", "red");
    const storedEngine = readString("ninjaos-engine", "brave");
    const storedProxy = readString("ninjaos-proxy", "scramjet");
    const storedBg = readString("ninjaos-bg", "");
    const storedLogo = readString("ninjaos-logo", "1");
    const storedCloaks = readJson("ninjaos-custom-cloaks");
    const nextCloaks = Array.isArray(storedCloaks) ? storedCloaks.filter(isCloak) : [];
    if (isTheme(storedTheme)) setTheme(storedTheme);
    if (isEngine(storedEngine)) setEngine(storedEngine);
    if (isProxy(storedProxy)) setProxy(storedProxy);
    setBg(storedBg);
    setLogoOn(storedLogo !== "0");
    setCustomCloaks(nextCloaks);
    setCloak("classroom");
    try {
      localStorage.setItem("ninjaos-cloak", "classroom");
    } catch {
      /* ignore */
    }
    applyCloak(resolveCloak("classroom", nextCloaks));
    setFrame(null);
    setBaseline(null);
    setAskSave(false);
    setPending(null);
    setCloakDraft("");
    setCloakError("");
    setView("home");
  }

  async function openTarget(url: string, title: string, from?: ViewId, body?: string) {
    if (from && from !== "frame" && from !== "settings") setReturnView(from);
    const seq = ++openSeq.current;
    const direct = loadsDirect(url);
    setUrlDraft(url);
    setView("frame");
    if (direct) {
      setFrame({ url, title, src: url, direct: true, status: "ready", error: "", tick: seq });
      return;
    }
    setFrame({ url, title, src: "", direct: false, status: "ready", error: "", body, tick: seq });
  }
  openRef.current = openTarget;

  function openShortcut(url: string, name: string) {
    if (url.startsWith("tab:")) {
      const next = url.slice(4) as ViewId;
      go(next);
      return;
    }
    void openTarget(url, name, "home");
  }

  function saveShortcut() {
    const name = shortcutName.trim();
    if (shortcutKind === "tab") {
      const tab = TAB_LINKS.find((item) => item.id === shortcutTab);
      if (!tab) return;
      setShortcuts((list) => [
        ...list,
        { id: `tab-${tab.id}-${Date.now()}`, name: name || tab.label, url: `tab:${tab.id}`, cover: "" },
      ]);
    } else {
      const href = toUrl(shortcutLink);
      if (!href) {
        setShortcutError("That link doesn't look right.");
        return;
      }
      let host = "site";
      try {
        host = new URL(href).hostname.replace(/^www\./, "");
      } catch {
        /* keep fallback */
      }
      setShortcuts((list) => [
        ...list,
        {
          id: `link-${Date.now()}`,
          name: name || host,
          url: href,
          cover: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`,
        },
      ]);
    }
    setShortcutName("");
    setShortcutLink("");
    setShortcutError("");
    setAddOpen(false);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    const direct = toUrl(q);
    if (direct) {
      void openTarget(direct, direct, "home");
      return;
    }
    void openTarget(ENGINES[engine].href + encodeURIComponent(q), q, "home");
  }

  function addCloak() {
    let raw = cloakDraft.trim();
    if (!raw) return;
    if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
    let host = "";
    try {
      host = new URL(raw).hostname.replace(/^www\./, "");
    } catch {
      setCloakError("That link doesn't look right.");
      return;
    }
    const item: Cloak = {
      id: `custom-${Date.now()}`,
      name: host,
      title: host,
      icon: `https://www.google.com/s2/favicons?domain=${host}&sz=64`,
    };
    setCustomCloaks((list) => [...list, item]);
    setCloak(item.id);
    setCloakDraft("");
    setCloakError("");
  }

  function addShortcut(game: Game) {
    setShortcuts((list) => {
      if (list.some((item) => item.url === game.url)) return list;
      return [...list, { id: `game-${game.id}`, name: game.name, url: game.url, cover: game.cover }];
    });
    setMenu(null);
  }

  function removeShortcut(id: string) {
    if (BUILTIN_SHORTCUTS.some((item) => item.id === id)) {
      setHidden((list) => (list.includes(id) ? list : [...list, id]));
      return;
    }
    setShortcuts((list) => list.filter((item) => item.id !== id));
  }

  function full(node: HTMLIFrameElement | null) {
    if (!node) return;
    void node.requestFullscreen();
  }

  function openAboutBlank() {
    const popup = window.open("about:blank");
    if (!popup) return;
    const quote = String.fromCharCode(34);
    const src = location.href.replace(/"/g, "");
    const title = document.title.replace(/[<&"]/g, "");
    popup.document.open();
    popup.document.write(
      "<!DOCTYPE html><html><head><title>" +
        title +
        "</title><style>html,body{margin:0;height:100%;background:#fff}iframe{border:0;width:100%;height:100%}</style></head><body><iframe src=" +
        quote +
        src +
        quote +
        "></iframe></body></html>",
    );
    popup.document.close();
    setGateOpen(false);
  }

  const visibleBuiltins = BUILTIN_SHORTCUTS.filter((item) => !hidden.includes(item.id));
  const activeTab = view === "frame" ? returnView : view === "cloud" ? "games" : view;

  if (phase === "lock") {
    return (
      <div className="os screen lock" data-theme={theme} data-logo={logoOn ? "on" : "off"}>
        <Scene theme={theme} off={!!wallpaper} />
        <form
          className={attempts ? "lock-card shake" : "lock-card"}
          key={attempts}
          onSubmit={(event) => {
            event.preventDefault();
            if (password !== PASSWORD) {
              setAttempts((count) => count + 1);
              return;
            }
            setPhase("boot");
          }}
        >
          <h1 className="logo">
            ninja<span>os</span>
          </h1>
          <p className="muted">Enter password</p>
          <div className="stack">
            <div className="pw">
              <input
                className="field"
                type={showPw ? "text" : "password"}
                value={password}
                autoFocus
                autoComplete="off"
                placeholder="Password"
                aria-label="Password"
                onChange={(event) => setPassword(event.target.value)}
              />
              <button className="show" type="button" onClick={() => setShowPw((value) => !value)}>
                {showPw ? "Hide" : "Show"}
              </button>
            </div>
            <button className="primary unlock" type="submit">
              Unlock
            </button>
            <p className="error">{attempts > 0 ? "Wrong password." : ""}</p>
          </div>
        </form>
      </div>
    );
  }

  if (phase === "boot") {
    return (
      <div className="os screen boot" data-theme={theme} data-logo={logoOn ? "on" : "off"}>
        <Scene theme={theme} off={!!wallpaper} />
        <div className="boot-card">
          <h1>NinjaOS</h1>
          <p className="muted">Starting</p>
          <div className="boot-track" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="os"
      data-theme={theme}
      data-logo={logoOn ? "on" : "off"}
      style={wallpaper ? { backgroundImage: `url("${wallpaper}")` } : undefined}
    >
      <Scene theme={theme} off={!!wallpaper} />
      <header className="topbar">
        <h1 className="brand logo">
          ninja<span>os</span>
        </h1>
        <nav className="tabs" aria-label="Desktop">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? "tab active" : "tab"}
              onClick={() => go(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <button className="panic" type="button" onClick={panic}>
          Panic
        </button>
      </header>

      <main key={view} className={view === "movies" || view === "music" || view === "ai" || view === "sound" || view === "cloud" || view === "frame" ? "view fill" : "view"}>
        {view === "home" && (
          <div className="home">
            <h2 className="home-logo logo">
              ninja<span>os</span>
            </h2>
            <form className={theme === "christmas" ? "search lit" : "search"} onSubmit={onSearch}>
              {theme === "christmas" && <XmasLights />}
              <input
                aria-label="Search the web"
                placeholder={`Search ${ENGINES[engine].label} or type a URL...`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button className="primary search-go" type="submit">
                Search
              </button>
            </form>
            <div className="add-row">
              <button className="primary" type="button" onClick={() => setAddOpen(true)}>
                Add shortcut
              </button>
            </div>
            {visibleBuiltins.length + shortcuts.length === 0 ? (
              <p className="empty">No shortcuts yet.</p>
            ) : (
              <div className="shortcuts">
                {visibleBuiltins.map((item) => (
                  <article className="shortcut" key={item.id}>
                    <button className="shortcut-open" type="button" onClick={() => openShortcut(item.url, item.name)}>
                      <div className="tile">
                        {item.cover ? (
                          <img src={item.cover} alt="" />
                        ) : (
                          item.brand && <BrandMark brand={item.brand} />
                        )}
                      </div>
                      <p>{item.name}</p>
                    </button>
                    <button className="remove-link" type="button" onClick={() => removeShortcut(item.id)}>
                      Remove shortcut
                    </button>
                  </article>
                ))}
                {shortcuts.map((item) => (
                  <article className="shortcut" key={item.id}>
                    <button className="shortcut-open" type="button" onClick={() => openShortcut(item.url, item.name)}>
                      <div className="tile">
                        {item.cover ? <img src={item.cover} alt="" /> : <span className="tile-letter">{item.name.slice(0, 1)}</span>}
                      </div>
                      <p>{item.name}</p>
                    </button>
                    <button className="remove-link" type="button" onClick={() => removeShortcut(item.id)}>
                      Remove shortcut
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {view === "games" && (
          <div className="games-wrap">
            <div className="games-head">
              <div>
                <h2>Games</h2>
                <p className="count">
                  {filtered.length} of {games.length} from GN-Math
                </p>
              </div>
              <div className="games-tools">
                <input
                  className="field"
                  aria-label="Search games"
                  placeholder="Search games"
                  value={gameQuery}
                  onChange={(event) => setGameQuery(event.target.value)}
                />
                <span className="sort">Name</span>
                <CloudSwitch on={false} onToggle={() => go("cloud")} />
              </div>
            </div>
            <div className="filters" role="tablist" aria-label="Game filters">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={gameFilter === item.id ? "chip on" : "chip"}
                  onClick={() => setGameFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {featuredGames.length > 0 && (
              <>
                <p className="kicker">Featured</p>
                <div className="games">
                  {featuredGames.map((game) => (
                    <GameCard
                      key={`f-${game.id}`}
                      game={game}
                      onOpen={() => void openTarget(game.url, game.name, "games")}
                      onMenu={(event) => {
                        const rect = event.currentTarget.getBoundingClientRect();
                        const width = 180;
                        const x = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
                        const y = Math.min(rect.bottom + 6, window.innerHeight - 64);
                        setMenu({ game, x, y });
                      }}
                    />
                  ))}
                </div>
              </>
            )}
            <p className="kicker">{gameFilter === "all" ? "All games" : FILTERS.find((item) => item.id === gameFilter)?.label}</p>
            <div className="games">
              {filtered.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  onOpen={() => void openTarget(game.url, game.name, "games")}
                  onMenu={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    const width = 180;
                    const x = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8));
                    const y = Math.min(rect.bottom + 6, window.innerHeight - 64);
                    setMenu({ game, x, y });
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {view === "cloud" && (
          <div className="embed">
            <div className="subbar">
              <div>
                <h2>Cloud</h2>
                <p>Niche cloud games</p>
              </div>
              <CloudSwitch on onToggle={() => go("games")} />
            </div>
            <div className="stage">
              <iframe src={CLOUD_URL} title="Cloud games" allow="fullscreen; autoplay; encrypted-media; pointer-lock" allowFullScreen />
            </div>
          </div>
        )}

        {view === "apps" && (
          <div className="games-wrap">
            <div className="games-head">
              <div>
                <h2>Apps</h2>
                <p className="count">{APPS.length} apps</p>
              </div>
            </div>
            <div className="apps">
              {APPS.map((app) => (
                <button className="app" key={app.id} type="button" onClick={() => void openTarget(app.url, app.name, "apps")}>
                  <div className="tile">
                    {app.cover ? <img src={app.cover} alt="" /> : <BrandMark brand={app.brand} />}
                  </div>
                  <p>{app.name}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {view === "movies" && (
          <div className="embed">
            <div className="subbar">
              <div>
                <h2>Movies</h2>
                <p>Catflix</p>
              </div>
              <button
                className="reload"
                type="button"
                onClick={() => {
                  if (moviesRef.current) moviesRef.current.src = "https://catflix.mov/";
                }}
              >
                Reload
              </button>
            </div>
            <div className="stage">
              <iframe
                ref={moviesRef}
                src="https://catflix.mov/"
                title="Movies"
                allow="fullscreen; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        {view === "music" && (
          <div className="embed">
            <div className="subbar">
              <div>
                <h2>Music</h2>
                <p>Evi</p>
              </div>
            </div>
            <div className="stage">
              <ProxiedFrame url={MUSIC_URL} title="Music" />
            </div>
          </div>
        )}

        {view === "ai" && <NinjaChat />}

        {view === "sound" && <NinjaBoard />}

        {view === "settings" && (
          <div className="settings-wrap">
            <h2>Settings</h2>

            <section className="panel">
              <p className="kicker">Appearance</p>
              <div className="opt-list" role="listbox" aria-label="Theme">
                {THEMES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    className={theme === tone ? "opt on" : "opt"}
                    aria-selected={theme === tone}
                    onClick={() => setTheme(tone)}
                  >
                    {THEME_LABEL[tone]}
                  </button>
                ))}
              </div>
            </section>

            <section className="panel">
              <p className="kicker">Logo</p>
              <div className="opt-list">
                <button type="button" className={logoOn ? "opt on" : "opt"} onClick={() => setLogoOn(true)}>
                  Animated
                </button>
                <button type="button" className={!logoOn ? "opt on" : "opt"} onClick={() => setLogoOn(false)}>
                  Still
                </button>
              </div>
            </section>

            <section className="panel">
              <p className="kicker">Background</p>
              <label className="drop">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") {
                        setBgDraft(reader.result);
                        setBgName(file.name);
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                />
                {bgName || "Choose an image"}
              </label>
              <div className="bg-actions">
                <button
                  className="primary apply"
                  type="button"
                  onClick={() => {
                    if (bgDraft) setBg(bgDraft);
                  }}
                >
                  Apply
                </button>
                <button
                  className="remove-bg"
                  type="button"
                  onClick={() => {
                    setBg("");
                    setBgDraft("");
                    setBgName("");
                  }}
                >
                  Remove
                </button>
              </div>
            </section>

            <section className="panel">
              <p className="kicker">Search</p>
              <div className="opt-list">
                {(Object.keys(ENGINES) as EngineId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={engine === id ? "opt on" : "opt"}
                    onClick={() => setEngine(id)}
                  >
                    {id === "brave" ? "Brave (Default)" : ENGINES[id].label}
                  </button>
                ))}
              </div>
            </section>

            <section className="panel">
              <p className="kicker">Proxy</p>
              <div className="opt-list" role="listbox" aria-label="Proxy">
                {PROXIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={proxy === item.id ? "opt on" : "opt"}
                    aria-selected={proxy === item.id}
                    onClick={() => setProxy(item.id)}
                  >
                    {item.label}
                    {item.id === "scramjet" ? " (Default)" : ""}
                  </button>
                ))}
              </div>
            </section>

            <section className="panel">
              <p className="kicker">Tab cloaker</p>
              <div className="opt-list">
                <button type="button" className={cloak === "none" ? "opt on" : "opt"} onClick={() => setCloak("none")}>
                  NinjaOS
                </button>
                {BUILTIN_CLOAKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={cloak === item.id ? "opt on" : "opt"}
                    onClick={() => setCloak(item.id)}
                  >
                    {item.name}
                  </button>
                ))}
                {customCloaks.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={cloak === item.id ? "opt on" : "opt"}
                    onClick={() => setCloak(item.id)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
              <div className="cloak-row">
                <input
                  className="field"
                  aria-label="Cloak site link"
                  placeholder="Paste a site link"
                  value={cloakDraft}
                  onChange={(event) => setCloakDraft(event.target.value)}
                />
                <button className="primary apply" type="button" onClick={addCloak}>
                  Add A Cloak
                </button>
              </div>
              {cloakError && <p className="error">{cloakError}</p>}
            </section>
          </div>
        )}

        {view === "frame" && frame && (
          <div className="frame">
            <div className="framebar">
              <button className="text-btn" type="button" onClick={() => go(returnView)}>
                Back
              </button>
              {returnView !== "games" && (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const next = toUrl(urlDraft) ?? urlDraft.trim();
                    if (!next) return;
                    void openTarget(next, next);
                  }}
                >
                  <input
                    aria-label="Address"
                    value={urlDraft}
                    spellCheck={false}
                    onChange={(event) => setUrlDraft(event.target.value)}
                  />
                  <button className="text-btn" type="submit">
                    Go
                  </button>
                </form>
              )}
              <button className="text-btn" type="button" disabled={frame.status !== "ready"} onClick={() => full(frameRef.current)}>
                Full
              </button>
            </div>
            <div className="stage">
              {frame.status === "opening" && <p className="stage-msg">Opening…</p>}
              {frame.status === "error" && <p className="stage-msg">Couldn't open this site. {frame.error}</p>}
              {frame.status === "ready" && frame.direct && (
                <iframe
                  key={frame.src}
                  ref={frameRef}
                  src={frame.src}
                  title={frame.title}
                  allow="fullscreen; autoplay; encrypted-media; picture-in-picture; clipboard-write"
                  allowFullScreen
                />
              )}
              {frame.status === "ready" && !frame.direct && (
                <ProxiedFrame
                  key={frame.tick}
                  url={frame.url}
                  body={frame.body}
                  title={frame.title}
                  frameRef={frameRef}
                />
              )}
            </div>
          </div>
        )}
      </main>

      <Dialog open={askSave} labelledBy="save-title">
        <h2 id="save-title">Save Changes?</h2>
        <p className="muted">You changed settings.</p>
        <div className="modal-actions">
          <button className="primary" type="button" onClick={() => closeSave(true)}>
            Save
          </button>
          <button className="ghost" type="button" onClick={() => closeSave(false)}>
            Don't Save
          </button>
        </div>
      </Dialog>

      <Dialog open={addOpen} labelledBy="add-shortcut-title">
        <h2 id="add-shortcut-title">Add shortcut</h2>
        <form
          className="shortcut-form"
          onSubmit={(event) => {
            event.preventDefault();
            saveShortcut();
          }}
        >
          <input
            className="field"
            aria-label="Shortcut name"
            placeholder="Name"
            value={shortcutName}
            onChange={(event) => setShortcutName(event.target.value)}
          />
          <div className="opt-list">
            <button type="button" className={shortcutKind === "site" ? "opt on" : "opt"} onClick={() => setShortcutKind("site")}>
              Site link
            </button>
            <button type="button" className={shortcutKind === "tab" ? "opt on" : "opt"} onClick={() => setShortcutKind("tab")}>
              Tab
            </button>
          </div>
          {shortcutKind === "site" ? (
            <input
              className="field"
              aria-label="Site link"
              placeholder="https://example.com"
              value={shortcutLink}
              onChange={(event) => setShortcutLink(event.target.value)}
            />
          ) : (
            <div className="opt-list">
              {TAB_LINKS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={shortcutTab === tab.id ? "opt on" : "opt"}
                  onClick={() => setShortcutTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
          {shortcutError && <p className="error">{shortcutError}</p>}
          <div className="bg-actions">
            <button className="primary apply" type="submit">
              Add
            </button>
            <button className="remove-bg" type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      </Dialog>
      <Dialog open={gateOpen && view === "home"} labelledBy="gate-title">
        <h2 id="gate-title">Want To Gatekeep The Link?</h2>
        <p className="muted">Open this desktop in a blank tab, or stay here.</p>
        <div className="modal-actions">
          <button className="primary" type="button" onClick={openAboutBlank}>
            Open In about:blank
          </button>
          <button className="ghost" type="button" onClick={() => setGateOpen(false)}>
            I'm Good!
          </button>
        </div>
      </Dialog>

      {menu && (
        <>
          <button className="scrim" type="button" aria-label="Close menu" onClick={() => setMenu(null)} />
          <div className="popmenu" style={{ top: menu.y, left: menu.x }}>
            <button type="button" onClick={() => addShortcut(menu.game)}>
              {shortcuts.some((item) => item.url === menu.game.url) ? "Added" : "Add to shortcuts"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
