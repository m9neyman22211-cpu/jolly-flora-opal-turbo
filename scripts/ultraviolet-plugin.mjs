import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";

const types = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".map": "application/json",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
};

function serveRoot(urlPrefix, root, aliases = {}) {
  return (req, res, next) => {
    const pathOnly = (req.url || "").split("?")[0];
    if (pathOnly !== urlPrefix && !pathOnly.startsWith(`${urlPrefix}/`)) {
      next();
      return;
    }
    let rel = decodeURIComponent(pathOnly.slice(urlPrefix.length)).replace(/^\/+/, "");
    if (!rel) rel = "index.html";
    const aliased = aliases[rel];
    const file = aliased || normalize(join(root, rel));
    if (!aliased && !file.startsWith(normalize(root + sep))) {
      next();
      return;
    }
    if (!existsSync(file) || !statSync(file).isFile()) {
      next();
      return;
    }
    res.statusCode = 200;
    res.setHeader("content-type", types[extname(file)] || "application/octet-stream");
    res.setHeader("cache-control", "no-cache");
    createReadStream(file).pipe(res);
  };
}

export function ultravioletPlugin() {
  const bareMod = join(process.cwd(), "node_modules", "@mercuryworkshop", "bare-as-module3", "dist");
  return {
    name: "ninjaos-scramjet",
    async configureServer(server) {
      const { createBareServer } = await import("@tomphttp/bare-server-node");
      const bare = createBareServer("/bare/", {
        logErrors: true,
        connectionLimiter: {
          maxConnectionsPerIP: 100000,
          windowDuration: 1,
          blockDuration: 1,
        },
      });
      server.middlewares.use((req, res, next) => {
        if (!bare.shouldRoute(req)) {
          next();
          return;
        }
        bare.routeRequest(req, res).catch((error) => {
          console.error("[ninjaos] bare request failed", error);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.end("proxy failed");
          }
        });
      });
      server.middlewares.use(serveRoot("/scram", scramjetPath));
      server.middlewares.use(serveRoot("/baremux", baremuxPath));
      server.middlewares.use(serveRoot("/baremod", bareMod));

      const httpServer = server.httpServer;
      if (!httpServer || httpServer._ninjaBare) return;
      httpServer._ninjaBare = true;
      httpServer.prependListener("upgrade", (req, socket, head) => {
        if (!bare.shouldRoute(req)) return;
        bare.routeUpgrade(req, socket, head).catch(() => socket.destroy());
      });
    },
  };
}
