import { execFile } from "node:child_process";
import { createFileRoute } from "@tanstack/react-router";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MAX_BYTES = 8_000_000;

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1" ||
    host === "0.0.0.0"
  ) {
    return true;
  }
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

function publicUrl(value: string, base?: URL) {
  try {
    const next = new URL(value, base);
    if (next.protocol !== "http:" && next.protocol !== "https:") return null;
    if (next.username || next.password || isPrivateHost(next.hostname)) return null;
    return next;
  } catch {
    return null;
  }
}

function escapeAttr(value: string) {
  return value.replace(/&/g, "&" + "amp;").replace(/"/g, "&" + "quot;");
}

function prepareHtml(html: string, pageUrl: URL) {
  let next = html.replace(
    /<meta[^>]*http-equiv=["'](?:content-security-policy|x-frame-options|refresh)["'][^>]*>/gi,
    "",
  );
  next = next.replace(/\starget=(["'])_(?:top|parent)\1/gi, ' target="_self"');
  next = next.replace(/((?:href|src|action|poster)\s*=\s*["'])\/\/([^"']+)/gi, "$1https://$2");
  next = next.replace(/url\(\s*["']?\/\/([^)"']+)/gi, "url(https://$1");
  const origin = pageUrl.origin;
  next = next.replace(/((?:href|src|action|poster)\s*=\s*["'])\/(?!\/)/gi, `$1${origin}/`);
  next = next.replace(/(\ssrcset\s*=\s*["'])([^"']*)/gi, (_match, pre: string, value: string) => {
    return pre + value.replace(/(^|,\s*)\/(?!\/)/g, `$1${origin}/`);
  });
  next = next.replace(/url\(\s*(["']?)\/(?!\/)/gi, `url($1${origin}/`);
  // crossorigin forces a CORS check that these sites never grant to us, so the real CSS/JS never runs.
  next = next.replace(/\s+integrity\s*=\s*(["']).*?\1/gi, "");
  next = next.replace(/\s+crossorigin\s*=\s*(["']).*?\1/gi, "");
  next = next.replace(/\scrossorigin(?=[\s>/])/gi, "");
  next = next.replace(/<base\b[^>]*>/gi, "");
  next = next.replace(/<iframe\b[^>]*\bsrc=["']https?:\/\/accounts\.google\.com\/[^"']*["'][^>]*>(?:\s*<\/iframe>)?/gi, "");

  const page = JSON.stringify(pageUrl.href);
  const bridge = `<script>(function(){var PAGE=${page};var SITE=new URL(PAGE).origin;function proxied(raw){try{var base=(document.baseURI&&/^https?:/i.test(document.baseURI))?document.baseURI:PAGE;var absUrl=new URL(raw,base);var siteUrl=null;if(absUrl.origin===SITE)siteUrl=absUrl;else if(location.protocol!=="about:"&&absUrl.origin===location.origin&&absUrl.pathname.indexOf("/api/frame")!==0)siteUrl=new URL(absUrl.pathname+absUrl.search+absUrl.hash,SITE+"/");if(!siteUrl)return null;var root=(location.origin&&location.origin!=="null")?location.origin:"";return root+"/api/frame?u="+encodeURIComponent(siteUrl.href)}catch(e){return null}}var ofetch=window.fetch;window.fetch=function(input,init){try{var raw=typeof input==="string"?input:input instanceof URL?String(input):input.url;var next=proxied(raw);if(next){if(typeof input==="string"||input instanceof URL)return ofetch(next,init);return ofetch(new Request(next,input),init)}}catch(e){}return ofetch(input,init)};var ox=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){var args=[].slice.call(arguments);try{var next=proxied(args[1]);if(next)args[1]=next}catch(e){}return ox.apply(this,args)};function guard(orig){return function(state,title,url){if(arguments.length<3||url==null)return orig.apply(this,arguments);try{var next=new URL(url,document.baseURI||PAGE);if(next.origin!==location.origin)return orig.call(this,state,title)}catch(e){return orig.call(this,state,title)}return orig.apply(this,arguments)}};history.pushState=guard(history.pushState.bind(history));history.replaceState=guard(history.replaceState.bind(history));function abs(u){try{return new URL(u,PAGE).href}catch(e){return ""}}function go(u,extra){var dest=abs(u);if(!dest||!/^https?:/i.test(dest))return;parent.postMessage(Object.assign({source:"ninja-frame",url:dest},extra||{}),"*")}document.addEventListener("click",function(e){var n=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!n)return;var h=n.getAttribute("href")||"";if(!h||h.charAt(0)==="#"||/^javascript:/i.test(h))return;e.preventDefault();e.stopPropagation();go(h)},true);document.addEventListener("submit",function(e){var f=e.target;if(!f||f.tagName!=="FORM")return;e.preventDefault();e.stopPropagation();var fd=new FormData(f);var method=(f.getAttribute("method")||"get").toLowerCase();var action=f.getAttribute("action")||PAGE;if(method==="post"){go(action,{method:"POST",body:new URLSearchParams(fd).toString()});return}var u=new URL(abs(action));fd.forEach(function(v,k){if(typeof v==="string")u.searchParams.append(k,v)});go(u.href)},true);window.open=function(u){go(String(u||""));return null};try{if(window.navigation){navigation.addEventListener("navigate",function(ev){var dest=ev.destination&&ev.destination.url;if(!dest||ev.destination.sameDocument)return;var next=dest;try{var u=new URL(dest);if(u.origin===location.origin){if(u.pathname.indexOf("/api/frame")===0)return;next=new URL(u.pathname+u.search+u.hash,SITE+"/").href}}catch(e){return}if(next===PAGE)return;if(ev.cancelable)ev.preventDefault();go(next)})}}catch(e){}try{["assign","replace"].forEach(function(name){var orig=Location.prototype[name];Location.prototype[name]=function(u){var dest=abs(String(u||""));if(dest&&dest!==PAGE){go(dest);return}return orig.apply(this,arguments)}})}catch(e){}try{var hrefDesc=Object.getOwnPropertyDescriptor(Location.prototype,"href");if(hrefDesc&&hrefDesc.set&&hrefDesc.configurable){Object.defineProperty(Location.prototype,"href",{configurable:true,enumerable:hrefDesc.enumerable,get:hrefDesc.get,set:function(u){var dest=abs(String(u||""));if(dest&&dest!==PAGE){go(dest);return}return hrefDesc.set.call(this,u)}})}}catch(e){}})();</script>`;
  const base = `<base href="${escapeAttr(pageUrl.href)}">`;
  const head = `${base}${bridge}`;
  if (/<head[^>]*>/i.test(next)) {
    return next.replace(/<head[^>]*>/i, (tag) => `${tag}${head}`);
  }
  return `<!DOCTYPE html><html><head>${head}</head><body>${next}</body></html>`;
}

function htmlResponse(body: string, url: string, status = 200, trust = false) {
  const challenged = /cdn-cgi\/challenge-platform|Just a moment\.\.\./i.test(body);
  const headers: Record<string, string> = {
    "content-type": "text/html; charset=utf-8",
    "cache-control": challenged || status >= 400 ? "no-store" : "private, max-age=30",
    "x-proxy-url": url,
  };
  if (trust) headers["x-proxy-trust"] = "1";
  return new Response(body, { status, headers });
}

function runCurl(args: string[]) {
  return new Promise<string>((resolve, reject) => {
    execFile(
      "curl",
      args,
      { encoding: "utf8", maxBuffer: MAX_BYTES + 4096, timeout: 22000 },
      (error, stdout) => {
        if (error && !stdout) {
          reject(error);
          return;
        }
        resolve(stdout);
      },
    );
  });
}

async function curlDocument(start: URL, method: "GET" | "POST", body?: string, contentType?: string) {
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
      "\n__NINJA_STATUS__%{http_code}\n__NINJA_TYPE__%{content_type}\n__NINJA_REDIR__%{redirect_url}",
    ];
    if (verb === "POST" && body) {
      args.push("-H", `content-type: ${contentType || "application/x-www-form-urlencoded"}`, "--data-binary", body);
    }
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
    return { raw, type, url: current, status };
  }
  return null;
}

async function fetchPublic(start: URL, init: RequestInit) {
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
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(20000),
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get("location");
      if (!location) return { error: htmlResponse("Bad redirect", current.href, 502) };
      const next = publicUrl(location, current);
      if (!next) return { error: htmlResponse("Blocked redirect", current.href, 400) };
      current = next;
      continue;
    }
    return { upstream, url: current };
  }
  return { error: htmlResponse("Too many redirects", current.href, 502) };
}

async function proxy(request: Request, method: "GET" | "POST") {
  const targetParam = new URL(request.url).searchParams.get("u");
  if (!targetParam) return new Response("Missing url", { status: 400 });
  const parsed = publicUrl(targetParam);
  if (!parsed) return new Response("Blocked", { status: 400 });
  const target = parsed;

  let fetched: Awaited<ReturnType<typeof fetchPublic>>;
  try {
    fetched = await fetchPublic(target, {
      method,
      body: method === "POST" ? await request.text() : undefined,
      headers:
        method === "POST"
          ? {
              "content-type":
                request.headers.get("content-type") || "application/x-www-form-urlencoded",
            }
          : undefined,
    });
  } catch {
    return htmlResponse("Could not reach that page", target.href, 502);
  }
  if (fetched.error) return fetched.error;
  const { upstream, url } = fetched;
  if (!upstream) return htmlResponse("Could not reach that page", target.href, 502);

  const length = Number(upstream.headers.get("content-length") || 0);
  if (length > MAX_BYTES) return htmlResponse("That page is too large", url.href, 413);

  let type = (upstream.headers.get("content-type") || "").toLowerCase();
  let raw = await upstream.text();
  let pageUrl = url;
  if (raw.length > MAX_BYTES) return htmlResponse("That page is too large", url.href, 413);

  const looksHtml = (value: string, contentType: string) =>
    contentType.includes("text/html") ||
    contentType.includes("xhtml") ||
    contentType.includes("text/plain") ||
    contentType === "" ||
    /^\s*(<!doctype html|<html|<head|<script|<base)/i.test(value);

  if (!looksHtml(raw, type) && upstream.status >= 400) {
    try {
      const rescued = await curlDocument(
        target,
        method,
        method === "POST" ? await request.clone().text() : undefined,
        request.headers.get("content-type") || undefined,
      );
      if (rescued && rescued.raw.length <= MAX_BYTES && looksHtml(rescued.raw, rescued.type)) {
        raw = rescued.raw;
        type = rescued.type || "text/html";
        pageUrl = rescued.url;
      }
    } catch {
      /* keep the original blocked response */
    }
  }

  if (raw.length > MAX_BYTES) return htmlResponse("That page is too large", pageUrl.href, 413);

  if (!looksHtml(raw, type)) {
    if (type.startsWith("image/")) {
      return htmlResponse(
        `<!DOCTYPE html><html><head><base href="${escapeAttr(pageUrl.href)}"></head><body style="margin:0;background:#111"><img src="${escapeAttr(pageUrl.href)}" alt="" style="max-width:100%"></body></html>`,
        pageUrl.href,
        200,
      );
    }
    return new Response(raw, {
      status: upstream.status || 200,
      headers: {
        "content-type": type || "text/plain; charset=utf-8",
        "cache-control": "private, max-age=60",
        "x-proxy-url": pageUrl.href,
      },
    });
  }

  return htmlResponse(prepareHtml(raw, pageUrl), pageUrl.href, 200);
}

export const Route = createFileRoute("/api/frame")({
  server: {
    handlers: {
      GET: ({ request }) => proxy(request, "GET"),
      POST: ({ request }) => proxy(request, "POST"),
    },
  },
});
