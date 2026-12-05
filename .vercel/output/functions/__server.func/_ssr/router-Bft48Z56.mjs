import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, _ as createFileRoute, b as require_jsx_runtime, d as Scripts, f as HeadContent, g as lazyRouteComponent, h as Outlet, m as createRouter, v as createRootRoute, y as useRouter } from "../_libs/@tanstack/react-router+[...].mjs";
import { t as TriangleAlert } from "../_libs/lucide-react.mjs";
import { a as union, i as string, n as number, r as object, t as literal } from "../_libs/zod.mjs";
import { execFile } from "node:child_process";
//#region node_modules/.nitro/vite/services/ssr/assets/router-Bft48Z56.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FALLBACK_MESSAGE = "An unexpected error occurred. Try reloading the page.";
function errorMessage(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return FALLBACK_MESSAGE;
}
function AppErrorComponent({ error }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-red-500",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "size-10",
					strokeWidth: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Something went wrong"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-md text-sm break-words text-zinc-500 dark:text-zinc-400",
				children: errorMessage(error)
			})
		]
	});
}
/**
* Path-based preview hosts serve the dev server under `/{port_id}/` and strip
* that prefix before forwarding, so SSR sees `/` while the browser URL keeps the
* prefix. TanStack Start resets `basepath` on hydration, so a `rewrite` keeps
* client routing and generated links aligned with the public URL.
*/
var PATH_BASED_PREVIEW_HOSTS = /* @__PURE__ */ new Set([
	"preview.grok.genai.mil",
	"preview.grok.mil",
	"preview.grokgsac.com"
]);
var PORT_ID_PREFIX = /^\/hds-[a-z0-9]+-\d+-[a-z0-9]+(?=\/|$)/i;
function previewPathPrefix(hostname, pathname) {
	if (!PATH_BASED_PREVIEW_HOSTS.has(hostname.toLowerCase())) return void 0;
	return PORT_ID_PREFIX.exec(pathname)?.[0];
}
function prefixRewrite(prefix) {
	return {
		input: ({ url }) => {
			if (url.pathname === prefix) url.pathname = "/";
			else if (url.pathname.startsWith(`${prefix}/`)) url.pathname = url.pathname.slice(prefix.length);
			return url;
		},
		output: ({ url }) => {
			url.pathname = `${prefix}${url.pathname}`;
			return url;
		}
	};
}
function previewPathRewrite() {
	if (typeof window === "undefined") return void 0;
	const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
	return prefix ? prefixRewrite(prefix) : void 0;
}
/**
* App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
*
*   <AuthProvider><Outlet /></AuthProvider>
*
* Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
* its `useSession()` works standalone — so this is a passthrough today. It's
* kept as the single, stable mount point for any future client-side providers
* (e.g. a toast or theme provider) without churning the root shell.
*/
function AuthProvider({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
var CONNECTOR_TOKEN_READY_EVENT = "grok:connector-token-ready";
function isGrokEmbedderOrigin(origin) {
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		const host = url.hostname.toLowerCase();
		if (host === "grok.com" || host.endsWith(".grok.com")) return true;
		if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
		return false;
	} catch {
		return false;
	}
}
function isSandboxPreviewGuestHost(hostname) {
	const host = hostname.toLowerCase();
	return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}
function isRemintPreviewPair(guestHost, parentHost) {
	const guest = guestHost.toLowerCase();
	const parent = parentHost.toLowerCase();
	const i = guest.indexOf(".preview.");
	if (i <= 0) return false;
	const label = guest.slice(0, i);
	const rest = guest.slice(i + 9);
	if (label.includes(".") || !rest.includes(".")) return false;
	return parent === rest || parent === `grok.${rest}`;
}
function resolveParentEmbedderOrigin(parentIsSelf, referrer, ancestorOrigin, guestHostname = "") {
	if (parentIsSelf) return null;
	for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) try {
		const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") continue;
		if (isGrokEmbedderOrigin(url.origin)) return url.origin;
		if (isSandboxPreviewGuestHost(guestHostname) || isRemintPreviewPair(guestHostname, url.hostname)) return url.origin;
	} catch {}
	return null;
}
/**
* Guest side of the grok-web ↔ sandbox preview postMessage bridge.
*
* Activates only when this page is framed by an allowlisted Grok embedder.
* Top-level runs (download/export, local `npm run dev`, deployed sites) noop.
*/
var PREVIEW_BRIDGE_CHANNEL = "grok-preview-bridge";
var EnvelopeSchema = object({
	channel: literal(PREVIEW_BRIDGE_CHANNEL),
	version: number().int().positive(),
	type: string().min(1)
});
var HelloSchema = EnvelopeSchema.extend({ type: literal("hello") });
var NavigateSchema = EnvelopeSchema.extend({
	type: literal("navigate"),
	path: string().min(1)
});
var HistorySchema = EnvelopeSchema.extend({
	type: literal("history"),
	delta: union([literal(-1), literal(1)])
});
var ConnectorTokenReadySchema = EnvelopeSchema.extend({ type: literal("connector-token-ready") });
function isSafeBridgePath(path) {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
	try {
		return new URL(path, "https://preview.invalid").origin === "https://preview.invalid";
	} catch {
		return false;
	}
}
/**
* Origin of the Grok embedder framing this page, or null when the page runs
* top-level (download/export, local `npm run dev`, deployed sites) or under a
* non-Grok parent. Client-only; null during SSR.
*/
function resolveCurrentEmbedderOrigin() {
	if (typeof window === "undefined") return null;
	const ancestorOrigin = typeof location.ancestorOrigins !== "undefined" && location.ancestorOrigins.length > 0 ? location.ancestorOrigins[0] : null;
	return resolveParentEmbedderOrigin(window.parent === window, document.referrer, ancestorOrigin, window.location.hostname);
}
/**
* Install host↔guest messaging. Returns a dispose function.
* Noops (returns a no-op dispose) when not embedded under a Grok parent.
*/
function installPreviewHostBridge(options = {}) {
	const parentOrigin = resolveCurrentEmbedderOrigin();
	if (parentOrigin === null) return () => {};
	const ROOT_STATE_KEY = "__grokPreviewBridgeRoot";
	const originalPushState = window.history.pushState.bind(window.history);
	const originalReplaceState = window.history.replaceState.bind(window.history);
	const isAtHistoryRoot = () => {
		const state = window.history.state;
		return Boolean(state && typeof state === "object" && state[ROOT_STATE_KEY] === true);
	};
	try {
		const current = window.history.state;
		if (!(current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, ROOT_STATE_KEY))) {
			const isRoot = window.history.length <= 1;
			originalReplaceState(current && typeof current === "object" ? {
				...current,
				[ROOT_STATE_KEY]: isRoot
			} : { [ROOT_STATE_KEY]: isRoot }, "", window.location.href);
		}
	} catch {}
	const post = (message) => {
		window.parent.postMessage(message, parentOrigin);
	};
	const reportLocation = () => {
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "location",
			path: window.location.pathname || "/",
			search: window.location.search,
			hash: window.location.hash
		});
	};
	const reportRoutes = () => {
		const paths = options.getRoutePaths?.() ?? [];
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "routes",
			paths
		});
	};
	const defaultNavigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		try {
			const url = new URL(path, window.location.origin);
			if (url.origin !== window.location.origin) return;
			const next = `${url.pathname}${url.search}${url.hash}`;
			window.history.pushState(window.history.state, "", next);
			window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
		} catch {}
	};
	const navigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		if (options.navigate) {
			options.navigate(path);
			return;
		}
		defaultNavigate(path);
	};
	const announce = () => {
		reportLocation();
		reportRoutes();
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "ready"
		});
	};
	const onHello = (data) => {
		if (!HelloSchema.safeParse(data).success) return;
		announce();
	};
	const onNavigate = (data) => {
		const parsed = NavigateSchema.safeParse(data);
		if (!parsed.success) return;
		navigate(parsed.data.path);
		queueMicrotask(reportLocation);
	};
	const onHistory = (data) => {
		const parsed = HistorySchema.safeParse(data);
		if (!parsed.success) return;
		if (parsed.data.delta === -1 && isAtHistoryRoot()) return;
		window.history.go(parsed.data.delta);
	};
	const onConnectorTokenReady = (data) => {
		if (!ConnectorTokenReadySchema.safeParse(data).success) return;
		window.dispatchEvent(new Event(CONNECTOR_TOKEN_READY_EVENT));
	};
	const hostMessageHandlers = /* @__PURE__ */ new Map([
		["hello", onHello],
		["navigate", onNavigate],
		["history", onHistory],
		["connector-token-ready", onConnectorTokenReady]
	]);
	const onMessage = (event) => {
		if (event.source !== window.parent) return;
		if (event.origin !== parentOrigin) return;
		const envelope = EnvelopeSchema.safeParse(event.data);
		if (!envelope.success || envelope.data.version !== 1) return;
		hostMessageHandlers.get(envelope.data.type)?.(event.data);
	};
	const onPopState = () => {
		reportLocation();
	};
	const onHashChange = () => {
		reportLocation();
	};
	window.history.pushState = (data, unused, url) => {
		const next = data && typeof data === "object" ? {
			...data,
			[ROOT_STATE_KEY]: false
		} : data;
		originalPushState(next, unused, url);
		reportLocation();
	};
	window.history.replaceState = (data, unused, url) => {
		const next = isAtHistoryRoot() ? {
			...data && typeof data === "object" ? data : {},
			[ROOT_STATE_KEY]: true
		} : data;
		originalReplaceState(next, unused, url);
		reportLocation();
	};
	window.addEventListener("message", onMessage);
	window.addEventListener("popstate", onPopState);
	window.addEventListener("hashchange", onHashChange);
	announce();
	return () => {
		window.removeEventListener("message", onMessage);
		window.removeEventListener("popstate", onPopState);
		window.removeEventListener("hashchange", onHashChange);
		window.history.pushState = originalPushState;
		window.history.replaceState = originalReplaceState;
	};
}
/** Collect static path patterns from a TanStack route tree (best-effort). */
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		const full = typeof record.fullPath === "string" ? record.fullPath : typeof record.path === "string" ? record.path : null;
		if (full !== null && full !== "") paths.add(full.startsWith("/") ? full : `/${full}`);
		else if (full === "") paths.add("/");
		const children = record.children;
		if (Array.isArray(children)) for (const child of children) walk(child);
		else if (children && typeof children === "object") for (const child of Object.values(children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
var styles_default = "/assets/styles-D-N2dvoX.css";
var APP_NAME = "NinjaOS";
var Route$5 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: APP_NAME },
			{
				name: "theme-color",
				content: "#0a0a0a"
			}
		],
		links: [
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: "/__grok/manifest.webmanifest"
			},
			{
				rel: "apple-touch-icon",
				href: "/__grok/icon-180.png"
			}
		]
	}),
	component: () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
		] })]
	})
});
var $$splitComponentImporter = () => import("./routes-Ds5LfB5Q.mjs");
var Route$4 = createFileRoute("/")({ component: lazyRouteComponent($$splitComponentImporter, "component") });
var UA$2 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var MAX_BYTES$2 = 3e7;
function allowed(hostname) {
	const host = hostname.toLowerCase().replace(/\.$/, "");
	return host.endsWith(".tiktokcdn.com") || host.endsWith(".tiktokcdn-us.com") || host.endsWith(".tiktokv.com") || host.endsWith(".muscdn.com") || host.endsWith(".ibyteimg.com") || host === "tikwm.com" || host.endsWith(".tikwm.com");
}
async function handle$2(request) {
	const raw = new URL(request.url).searchParams.get("u");
	if (!raw) return new Response("Missing url", { status: 400 });
	let target;
	try {
		target = new URL(raw);
	} catch {
		return new Response("Blocked", { status: 400 });
	}
	if (target.protocol !== "https:" && target.protocol !== "http:" || !allowed(target.hostname)) return new Response("Blocked", { status: 400 });
	try {
		const upstream = await fetch(target, {
			headers: {
				"user-agent": UA$2,
				referer: "https://www.tiktok.com/",
				accept: "*/*"
			},
			redirect: "follow",
			signal: AbortSignal.timeout(2e4)
		});
		const type = (upstream.headers.get("content-type") || "").toLowerCase();
		if (!upstream.ok || type.includes("text/html")) return new Response("Could not load media", { status: 502 });
		if (Number(upstream.headers.get("content-length") || 0) > MAX_BYTES$2) return new Response("Too large", { status: 413 });
		return new Response(upstream.body, {
			status: 200,
			headers: {
				"content-type": type || "application/octet-stream",
				"cache-control": "private, max-age=300"
			}
		});
	} catch {
		return new Response("Could not load media", { status: 502 });
	}
}
var Route$3 = createFileRoute("/api/file")({ server: { handlers: { GET: ({ request }) => handle$2(request) } } });
var BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var MAX_BYTES$1 = 8e6;
function isPrivateHost(hostname) {
	const host = hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
	if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host === "::1" || host === "0.0.0.0") return true;
	const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
	if (!match) return false;
	const parts = match.slice(1).map(Number);
	if (parts.some((part) => part > 255)) return true;
	const [a, b] = parts;
	if (a === 10 || a === 127 || a === 0) return true;
	if (a === 169 && b === 254) return true;
	if (a === 172 && b >= 16 && b <= 31) return true;
	if (a === 192 && b === 168) return true;
	return false;
}
function publicUrl(value, base) {
	try {
		const next = new URL(value, base);
		if (next.protocol !== "http:" && next.protocol !== "https:") return null;
		if (next.username || next.password || isPrivateHost(next.hostname)) return null;
		return next;
	} catch {
		return null;
	}
}
function escapeAttr(value) {
	return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}
function prepareHtml(html, pageUrl) {
	let next = html.replace(/<meta[^>]*http-equiv=["'](?:content-security-policy|x-frame-options|refresh)["'][^>]*>/gi, "");
	next = next.replace(/\starget=(["'])_(?:top|parent)\1/gi, " target=\"_self\"");
	const hasBase = /<base\b/i.test(next);
	const head = `${`<script>(function(){var PAGE=${JSON.stringify(pageUrl.href)};function prox(u){try{var abs=new URL(u,PAGE);if(abs.protocol!=="http:"&&abs.protocol!=="https:")return u;if(abs.origin===location.origin&&abs.pathname==="/api/frame")return abs.pathname+abs.search;return "/api/frame?u="+encodeURIComponent(abs.href);}catch(e){return u;}}var of=window.fetch;window.fetch=function(input,init){try{if(typeof input==="string")input=prox(input);else if(input&&input.url)input=new Request(prox(input.url),input);}catch(e){}return of.call(this,input,init);};var oo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var args=[].slice.call(arguments);if(typeof args[1]==="string")args[1]=prox(args[1]);return oo.apply(this,args);};function abs(u){try{return new URL(u,PAGE).href}catch(e){return ""}}function go(u,extra){var dest=abs(u);if(!dest||!/^https?:/i.test(dest))return;parent.postMessage(Object.assign({source:"ninja-frame",url:dest},extra||{}),"*")}document.addEventListener("click",function(e){var n=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!n)return;var h=n.getAttribute("href")||"";if(!h||h.charAt(0)==="#"||/^javascript:/i.test(h))return;e.preventDefault();e.stopPropagation();go(h)},true);document.addEventListener("submit",function(e){var f=e.target;if(!f||!f.tagName||f.tagName!=="FORM")return;e.preventDefault();e.stopPropagation();var fd=new FormData(f);var method=(f.getAttribute("method")||"get").toLowerCase();var action=f.getAttribute("action")||PAGE;if(method==="post"){go(action,{method:"POST",body:new URLSearchParams(fd).toString()});return}var u=new URL(abs(action));fd.forEach(function(v,k){if(typeof v==="string")u.searchParams.append(k,v)});go(u.href)},true);window.open=function(u){go(String(u||""));return null}})();<\/script>`}${hasBase ? "" : `<base href="${escapeAttr(pageUrl.href)}">`}`;
	if (/<head[^>]*>/i.test(next)) return next.replace(/<head[^>]*>/i, (tag) => `${tag}${head}`);
	return `<!DOCTYPE html><html><head>${head}</head><body>${next}</body></html>`;
}
function htmlResponse(body, url, status = 200) {
	return new Response(body, {
		status,
		headers: {
			"content-type": "text/html; charset=utf-8",
			"cache-control": "private, max-age=30",
			"x-proxy-url": url
		}
	});
}
function runCurl(args) {
	return new Promise((resolve, reject) => {
		execFile("curl", args, {
			encoding: "utf8",
			maxBuffer: 8004096,
			timeout: 22e3
		}, (error, stdout) => {
			if (error && !stdout) {
				reject(error);
				return;
			}
			resolve(stdout);
		});
	});
}
async function curlDocument(start, method, body, contentType) {
	let current = start;
	let verb = method;
	for (let hop = 0; hop < 5; hop += 1) {
		const next = publicUrl(current.href);
		if (!next) return null;
		current = next;
		const args = [
			"-sS",
			"--compressed",
			"--max-redirs",
			"0",
			"--max-time",
			"20",
			"-A",
			BROWSER_UA,
			"-H",
			"accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
			"-H",
			"accept-language: en-US,en;q=0.9",
			"-X",
			verb,
			"-w",
			"\n__NINJA_STATUS__%{http_code}\n__NINJA_TYPE__%{content_type}\n__NINJA_REDIR__%{redirect_url}"
		];
		if (verb === "POST" && body) args.push("-H", `content-type: ${contentType || "application/x-www-form-urlencoded"}`, "--data-binary", body);
		args.push(current.href);
		const output = await runCurl(args);
		const marker = output.lastIndexOf("\n__NINJA_STATUS__");
		if (marker < 0) return null;
		const raw = output.slice(0, marker);
		const meta = output.slice(marker).split("\n");
		const status = Number(meta[1]?.replace("__NINJA_STATUS__", "") || 0);
		const type = (meta[2]?.replace("__NINJA_TYPE__", "") || "").toLowerCase();
		const redir = meta[3]?.replace("__NINJA_REDIR__", "") || "";
		if (status >= 300 && status < 400 && redir) {
			const location = publicUrl(redir, current);
			if (!location) return null;
			current = location;
			verb = "GET";
			continue;
		}
		return {
			raw,
			type,
			url: current,
			status
		};
	}
	return null;
}
function escapeHtml(value) {
	return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function decodeBing$1(href) {
	try {
		const packed = new URL(href, "https://www.bing.com").searchParams.get("u");
		if (packed && packed.startsWith("a1")) {
			const b64 = packed.slice(2).replace(/-/g, "+").replace(/_/g, "/");
			const pad = b64 + "=".repeat((4 - b64.length % 4) % 4);
			const real = Buffer.from(pad, "base64").toString("utf8");
			if (real.startsWith("http")) return real;
		}
	} catch {}
	return href;
}
function isBotWall(html) {
	const text = html.toLowerCase();
	return text.includes("flagged as being suspicious") || text.includes("unusual traffic") || text.includes("bots use duckduckgo") || text.includes("please enable javascript on your web browser") || text.includes("detected unusual traffic");
}
async function renderResults(query) {
	const search = new URL("https://www.bing.com/search");
	search.searchParams.set("q", query);
	const doc = await curlDocument(search, "GET");
	if (!doc) return null;
	const blocks = doc.raw.match(/<li class="b_algo"[\s\S]*?<\/li>/g) || [];
	const items = [];
	for (const block of blocks) {
		const link = block.match(/<h2>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
		if (!link) continue;
		const title = link[2].replace(/<[^>]+>/g, "").replace(/&/g, "&").replace(/&#39;/g, "'").trim();
		let href = decodeBing$1(link[1].replace(/&/g, "&"));
		const snippet = ((block.match(/<p>([\s\S]*?)<\/p>/) || [])[1] || "").replace(/<[^>]+>/g, "").replace(/&/g, "&").replace(/&#39;/g, "'").trim();
		if (!title || !/^https?:/i.test(href)) continue;
		items.push({
			title,
			href,
			snippet
		});
		if (items.length >= 8) break;
	}
	if (!items.length) return null;
	const rows = items.map((item) => `<article class="item"><a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a>${item.snippet ? `<p>${escapeHtml(item.snippet)}</p>` : ""}<small>${escapeHtml(item.href)}</small></article>`).join("");
	return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(query)}</title><style>
    body{margin:0;background:#0a0a0a;color:#eee;font-family:"Segoe UI",system-ui,sans-serif}
    main{max-width:740px;margin:0 auto;padding:28px 16px 64px}
    h1{font-size:1.3rem;font-weight:650;margin:0 0 8px}
    .item{padding:16px 0;border-bottom:1px solid #222}
    a{color:#9ec1ff;font-size:1.12rem;text-decoration:none}
    p{color:#bbb;line-height:1.45;margin:8px 0 0}
    small{display:block;margin-top:6px;color:#666;word-break:break-all}
  </style></head><body><main><h1>Results for ${escapeHtml(query)}</h1>${rows}</main></body></html>`;
}
async function fetchPublic(start, init) {
	let current = start;
	for (let hop = 0; hop < 5; hop += 1) {
		const upstream = await fetch(current, {
			method: init.method,
			body: init.body,
			redirect: "manual",
			headers: {
				"user-agent": BROWSER_UA,
				accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
				"accept-language": "en-US,en;q=0.9",
				...init.headers ?? {}
			},
			signal: AbortSignal.timeout(2e4)
		});
		if (upstream.status >= 300 && upstream.status < 400) {
			const location = upstream.headers.get("location");
			if (!location) return { error: htmlResponse("Bad redirect", current.href, 502) };
			const next = publicUrl(location, current);
			if (!next) return { error: htmlResponse("Blocked redirect", current.href, 400) };
			current = next;
			continue;
		}
		return {
			upstream,
			url: current
		};
	}
	return { error: htmlResponse("Too many redirects", current.href, 502) };
}
async function proxy(request, method) {
	const targetParam = new URL(request.url).searchParams.get("u");
	if (!targetParam) return new Response("Missing url", { status: 400 });
	const target = publicUrl(targetParam);
	if (!target) return new Response("Blocked", { status: 400 });
	let fetched;
	try {
		fetched = await fetchPublic(target, {
			method,
			body: method === "POST" ? await request.text() : void 0,
			headers: method === "POST" ? { "content-type": request.headers.get("content-type") || "application/x-www-form-urlencoded" } : void 0
		});
	} catch {
		return htmlResponse("Could not reach that page", target.href, 502);
	}
	if (fetched.error) return fetched.error;
	const { upstream, url } = fetched;
	if (!upstream) return htmlResponse("Could not reach that page", target.href, 502);
	if (Number(upstream.headers.get("content-length") || 0) > MAX_BYTES$1) return htmlResponse("That page is too large", url.href, 413);
	let type = (upstream.headers.get("content-type") || "").toLowerCase();
	let raw = await upstream.text();
	let pageUrl = url;
	if (raw.length > MAX_BYTES$1) return htmlResponse("That page is too large", url.href, 413);
	const looksHtml = (value, contentType) => contentType.includes("text/html") || contentType.includes("xhtml") || contentType.includes("text/plain") || contentType === "" || /^\s*(<!doctype html|<html|<head|<script|<base)/i.test(value);
	if (!looksHtml(raw, type) && upstream.status >= 400) try {
		const rescued = await curlDocument(target, method, method === "POST" ? await request.clone().text() : void 0, request.headers.get("content-type") || void 0);
		if (rescued && rescued.raw.length <= MAX_BYTES$1 && looksHtml(rescued.raw, rescued.type)) {
			raw = rescued.raw;
			type = rescued.type || "text/html";
			pageUrl = rescued.url;
		}
	} catch {}
	if (raw.length > MAX_BYTES$1) return htmlResponse("That page is too large", pageUrl.href, 413);
	if (!looksHtml(raw, type)) {
		if (type.startsWith("image/")) return htmlResponse(`<!DOCTYPE html><html><head><base href="${escapeAttr(pageUrl.href)}"></head><body style="margin:0;background:#111"><img src="${escapeAttr(pageUrl.href)}" alt="" style="max-width:100%"></body></html>`, pageUrl.href, 200);
		return new Response(raw, {
			status: upstream.status || 200,
			headers: {
				"content-type": type || "text/plain; charset=utf-8",
				"cache-control": "private, max-age=60",
				"x-proxy-url": pageUrl.href
			}
		});
	}
	if (isBotWall(raw)) {
		const query = pageUrl.searchParams.get("q") || pageUrl.searchParams.get("p") || "";
		if (query) try {
			const built = await renderResults(query);
			if (built) raw = built;
		} catch {
			raw = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
		}
	}
	return htmlResponse(prepareHtml(raw, pageUrl), pageUrl.href, 200);
}
var Route$2 = createFileRoute("/api/frame")({ server: { handlers: {
	GET: ({ request }) => proxy(request, "GET"),
	POST: ({ request }) => proxy(request, "POST")
} } });
var UA$1 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var MAX_BYTES = 12e6;
function curlText$1(url) {
	return new Promise((resolve, reject) => {
		execFile("curl", [
			"-sS",
			"-L",
			"--compressed",
			"--max-time",
			"20",
			"-A",
			UA$1,
			url
		], {
			encoding: "utf8",
			maxBuffer: MAX_BYTES,
			timeout: 22e3
		}, (error, stdout) => {
			if (error && !stdout) reject(error);
			else resolve(stdout || "");
		});
	});
}
function hostAllowed(hostname) {
	const host = hostname.toLowerCase().replace(/\.$/, "");
	return host === "ttvnw.net" || host.endsWith(".ttvnw.net") || host === "jtvnw.net" || host.endsWith(".jtvnw.net") || host.endsWith(".live-video.net") || host.endsWith(".cloudfront.net") || host.endsWith(".akamaized.net");
}
function publicHls(value, base) {
	try {
		const next = new URL(value, base);
		if (next.protocol !== "https:" && next.protocol !== "http:") return null;
		if (!hostAllowed(next.hostname)) return null;
		return next;
	} catch {
		return null;
	}
}
function rewritePlaylist(body, pageUrl) {
	return body.split(/\r?\n/).map((line) => {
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
	}).join("\n");
}
function playlistResponse(body) {
	return new Response(body, {
		status: 200,
		headers: {
			"content-type": "application/vnd.apple.mpegurl",
			"cache-control": "no-store"
		}
	});
}
async function masterFor(login) {
	const raw = await new Promise((resolve, reject) => {
		execFile("curl", [
			"-sS",
			"--compressed",
			"--max-time",
			"20",
			"-A",
			UA$1,
			"-H",
			"content-type: application/json",
			"-H",
			"Client-ID: kimne78kx3ncx6brgo4mv6wki5h1ko",
			"--data-binary",
			JSON.stringify({
				query: "query($login:String!){streamPlaybackAccessToken(channelName:$login,params:{platform:\"web\",playerBackend:\"mediaplayer\",playerType:\"site\"}){value signature}}",
				variables: { login }
			}),
			"https://gql.twitch.tv/gql"
		], {
			encoding: "utf8",
			maxBuffer: 2e6,
			timeout: 22e3
		}, (error, stdout) => {
			if (error && !stdout) reject(error);
			else resolve(stdout || "");
		});
	});
	const parsed = JSON.parse(raw);
	const token = parsed.data?.streamPlaybackAccessToken?.value;
	const sig = parsed.data?.streamPlaybackAccessToken?.signature;
	if (!token || !sig) return null;
	const master = new URL(`https://usher.ttvnw.net/api/channel/hls/${login}.m3u8`);
	master.searchParams.set("client_id", "kimne78kx3ncx6brgo4mv6wki5h1ko");
	master.searchParams.set("token", token);
	master.searchParams.set("sig", sig);
	master.searchParams.set("allow_source", "true");
	master.searchParams.set("allow_audio_only", "true");
	const body = await curlText$1(master.href);
	if (!body.includes("#EXTM3U")) return null;
	return playlistResponse(rewritePlaylist(body, master.href));
}
async function proxyUrl(target) {
	const upstream = await fetch(target, {
		headers: {
			"user-agent": UA$1,
			accept: "*/*"
		},
		redirect: "follow",
		signal: AbortSignal.timeout(2e4)
	});
	const type = (upstream.headers.get("content-type") || "").toLowerCase();
	if (!upstream.ok) return new Response("Stream unavailable", { status: 502 });
	if (type.includes("mpegurl") || type.includes("mpegURL") || target.pathname.endsWith(".m3u8")) return playlistResponse(rewritePlaylist(await upstream.text(), target.href));
	if (Number(upstream.headers.get("content-length") || 0) > MAX_BYTES) return new Response("Too large", { status: 413 });
	return new Response(upstream.body, {
		status: 200,
		headers: {
			"content-type": type || "application/octet-stream",
			"cache-control": "no-store"
		}
	});
}
async function handle$1(request) {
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
var Route$1 = createFileRoute("/api/hls")({ server: { handlers: { GET: ({ request }) => handle$1(request) } } });
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
function curlText(url, opts) {
	const args = [
		"-sS",
		"-L",
		"--compressed",
		"--max-time",
		"20",
		"-A",
		UA
	];
	for (const header of opts?.headers ?? []) args.push("-H", header);
	if (opts?.body != null) args.push("-X", "POST", "--data-binary", opts.body);
	args.push(url);
	return new Promise((resolve, reject) => {
		execFile("curl", args, {
			encoding: "utf8",
			maxBuffer: 6e6,
			timeout: 22e3
		}, (error, stdout) => {
			if (error && !stdout) reject(error);
			else resolve(stdout || "");
		});
	});
}
function json(data, status = 200) {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "private, max-age=30"
		}
	});
}
function textOf(node) {
	if (!node) return "";
	if (typeof node === "string") return node;
	if (typeof node !== "object") return "";
	const record = node;
	if (typeof record.simpleText === "string") return record.simpleText;
	if (typeof record.content === "string") return record.content;
	if (Array.isArray(record.runs)) return record.runs.map((run) => run?.text || "").join("");
	return "";
}
function collectVideos(node, out, seen) {
	if (!node || typeof node !== "object") return;
	if (Array.isArray(node)) {
		for (const child of node) collectVideos(child, out, seen);
		return;
	}
	const record = node;
	const nested = record.videoRenderer || record.compactVideoRenderer || record.gridVideoRenderer;
	const source = nested && typeof nested === "object" ? nested : record;
	const id = typeof source.videoId === "string" ? source.videoId : "";
	if (/^[\w-]{11}$/.test(id) && !seen.has(id)) {
		const title = textOf(source.title) || textOf(source.headline);
		if (title) {
			seen.add(id);
			const thumbs = source.thumbnail?.thumbnails;
			const thumb = thumbs?.[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
			out.push({
				id,
				title,
				author: textOf(source.ownerText) || textOf(source.shortBylineText) || textOf(source.longBylineText),
				thumbnail: thumb.startsWith("//") ? `https:${thumb}` : thumb,
				views: textOf(source.viewCountText) || textOf(source.shortViewCountText),
				length: textOf(source.lengthText)
			});
		}
	}
	for (const value of Object.values(record)) collectVideos(value, out, seen);
}
async function youtube(query) {
	const q = query.trim() || "trending";
	const raw = await curlText("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
		body: JSON.stringify({
			context: { client: {
				clientName: "WEB",
				clientVersion: "2.20251204.01.00",
				hl: "en",
				gl: "US"
			} },
			query: q
		}),
		headers: ["content-type: application/json"]
	});
	const parsed = JSON.parse(raw);
	const videos = [];
	collectVideos(parsed, videos, /* @__PURE__ */ new Set());
	return json({ videos: videos.slice(0, 24) });
}
async function twitch() {
	const raw = await curlText("https://gql.twitch.tv/gql", {
		body: JSON.stringify({ query: "query { streams(first: 24) { edges { node { title viewersCount broadcaster { login displayName } previewImageURL(width: 440, height: 248) } } } }" }),
		headers: ["content-type: application/json", "Client-ID: kimne78kx3ncx6brgo4mv6wki5h1ko"]
	});
	return json({ streams: (JSON.parse(raw).data?.streams?.edges || []).map((edge) => edge.node).filter((node) => node?.broadcaster?.login).map((node) => ({
		login: node.broadcaster.login,
		name: node.broadcaster.displayName || node.broadcaster.login,
		title: node.title || "Live",
		viewers: node.viewersCount || 0,
		thumbnail: node.previewImageURL || ""
	})) });
}
function collectTikTok(node, out, seen) {
	if (!node || typeof node !== "object") return;
	if (Array.isArray(node)) {
		for (const child of node) collectTikTok(child, out, seen);
		return;
	}
	const record = node;
	const video = record.video;
	const author = record.author;
	const id = typeof record.id === "string" ? record.id : "";
	if (id && video?.playAddr && author?.uniqueId && !seen.has(id)) {
		seen.add(id);
		const stats = record.stats;
		const cover = video.cover || video.originCover || "";
		out.push({
			id,
			caption: typeof record.desc === "string" && record.desc ? record.desc : `@${author.uniqueId}`,
			author: author.nickname || author.uniqueId,
			cover: cover ? `/api/file?u=${encodeURIComponent(cover)}` : "",
			video: `/api/file?u=${encodeURIComponent(video.playAddr)}`,
			views: stats?.playCount ? String(stats.playCount) : ""
		});
	}
	for (const value of Object.values(record)) if (value && typeof value === "object") collectTikTok(value, out, seen);
}
async function tiktok(query) {
	const q = query.trim();
	const pages = q ? [`https://www.tiktok.com/search/video?q=${encodeURIComponent(q)}`, "https://www.tiktok.com/foryou"] : [
		"https://www.tiktok.com/foryou",
		"https://www.tiktok.com/explore",
		"https://www.tiktok.com/@tiktok"
	];
	const htmls = await Promise.all(pages.map((page) => curlText(page).catch(() => "")));
	const items = [];
	const seen = /* @__PURE__ */ new Set();
	for (const html of htmls) {
		const match = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
		if (!match) continue;
		try {
			collectTikTok(JSON.parse(match[1]), items, seen);
		} catch {}
	}
	if (q && items.length < 4) try {
		const extra = await curlText(`https://www.tikwm.com/api/feed/search?keywords=${encodeURIComponent(q)}&count=12&region=US`, { headers: ["accept: application/json"] });
		const parsed = JSON.parse(extra);
		for (const video of parsed.data?.videos || []) {
			if (!video.video_id || !video.play || seen.has(video.video_id)) continue;
			seen.add(video.video_id);
			items.push({
				id: video.video_id,
				caption: video.title || "TikTok",
				author: video.author?.nickname || video.author?.unique_id || "",
				cover: video.cover ? `/api/file?u=${encodeURIComponent(video.cover)}` : "",
				video: `/api/file?u=${encodeURIComponent(video.play)}`,
				views: video.play_count ? String(video.play_count) : ""
			});
		}
	} catch {}
	return json({ items: items.slice(0, 24) });
}
function decodeEntities(value) {
	const amp = "&amp;";
	const quot = "&quot;";
	const apos = "&apos;";
	const lt = "&lt;";
	const gt = "&gt;";
	const num = /* @__PURE__ */ new RegExp("&#(\\d+);", "g");
	return value.replace(/<[^>]+>/g, "").replaceAll(amp, "&").replaceAll(quot, "\"").replaceAll(apos, "'").replaceAll("&#39;", "'").replaceAll("&nbsp;", " ").replaceAll(lt, "<").replaceAll(gt, ">").replace(num, (_, code) => String.fromCharCode(Number(code))).replace(/\s+/g, " ").trim();
}
function decodeBing(href) {
	try {
		const packed = new URL(href, "https://www.bing.com").searchParams.get("u");
		if (packed?.startsWith("a1")) {
			const b64 = packed.slice(2).replace(/-/g, "+").replace(/_/g, "/");
			const pad = b64 + "=".repeat((4 - b64.length % 4) % 4);
			const real = Buffer.from(pad, "base64").toString("utf8");
			if (real.startsWith("http")) return real;
		}
	} catch {}
	return href;
}
async function search(query) {
	const q = query.trim();
	if (!q) return json({ results: [] });
	const blocks = (await curlText(`https://www.bing.com/search?q=${encodeURIComponent(q)}&count=10&setlang=en`)).match(/<li class="b_algo"[\s\S]*?<\/li>/g) || [];
	const results = [];
	for (const block of blocks) {
		const link = block.match(/<h2>\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
		if (!link) continue;
		const title = decodeEntities(link[2]);
		const url = decodeBing(decodeEntities(link[1]));
		const snippet = decodeEntities((block.match(/<p[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "");
		if (!title || !/^https?:/i.test(url)) continue;
		results.push({
			title,
			url,
			snippet
		});
		if (results.length >= 8) break;
	}
	return json({ results });
}
async function kick() {
	const raw = await curlText("https://kick.com/stream/livestreams/en", { headers: ["accept: application/json"] });
	return json({ streams: (JSON.parse(raw).data || []).filter((item) => item.channel?.slug).slice(0, 24).map((item) => ({
		slug: item.channel.slug,
		name: item.channel?.user?.username || item.channel.slug,
		title: item.session_title || "Live",
		viewers: item.viewer_count || 0,
		thumbnail: item.thumbnail?.src || ""
	})) });
}
async function handle(request) {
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
var Route = createFileRoute("/api/media")({ server: { handlers: { GET: ({ request }) => handle(request) } } });
var rootRouteChildren = {
	IndexRoute: Route$4.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$5
	}),
	ApiFileRoute: Route$3.update({
		id: "/api/file",
		path: "/api/file",
		getParentRoute: () => Route$5
	}),
	ApiFrameRoute: Route$2.update({
		id: "/api/frame",
		path: "/api/frame",
		getParentRoute: () => Route$5
	}),
	ApiHlsRoute: Route$1.update({
		id: "/api/hls",
		path: "/api/hls",
		getParentRoute: () => Route$5
	}),
	ApiMediaRoute: Route.update({
		id: "/api/media",
		path: "/api/media",
		getParentRoute: () => Route$5
	})
};
var routeTree = Route$5._addFileChildren(rootRouteChildren)._addFileTypes();
function getRouter() {
	return createRouter({
		routeTree,
		rewrite: previewPathRewrite(),
		defaultErrorComponent: AppErrorComponent
	});
}
//#endregion
export { getRouter };
