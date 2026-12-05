type UvConfig = {
  prefix: string;
  encodeUrl: (url: string) => string;
};

type BareConnection = {
  setTransport: (path: string, args: unknown[]) => Promise<void>;
};

declare global {
  interface Window {
    Ultraviolet?: unknown;
    __uv$config?: UvConfig;
    BareMux?: {
      BareMuxConnection: new (worker: string) => BareConnection;
    };
  }
}

let ready: Promise<void> | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(message));
      },
    );
  });
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-uv="${src}"]`);
    if (existing?.dataset.ready === "1") {
      resolve();
      return;
    }
    const script = existing ?? document.createElement("script");
    const done = () => {
      script.dataset.ready = "1";
      resolve();
    };
    const fail = () => {
      script.remove();
      reject(new Error(`Could not load ${src}`));
    };
    script.addEventListener("load", done, { once: true });
    script.addEventListener("error", fail, { once: true });
    if (!existing) {
      script.src = src;
      script.async = false;
      script.dataset.uv = src;
      document.head.appendChild(script);
    }
  });
}

function waitForWorker(worker: ServiceWorker) {
  if (worker.state === "activated") return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Ultraviolet service worker never became ready.")), 10000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") {
        window.clearTimeout(timer);
        resolve();
      } else if (worker.state === "redundant") {
        window.clearTimeout(timer);
        reject(new Error("Ultraviolet worker failed to install."));
      }
    });
  });
}

async function boot() {
  await loadScript("/baremux/index.js");
  await loadScript("/uv/uv.bundle.js");
  await loadScript("/uv/uv.config.js");
  if (!window.Ultraviolet) throw new Error("Ultraviolet bundle didn't load.");
  if (!navigator.serviceWorker) throw new Error("This browser can't run the proxy.");
  const registration = await navigator.serviceWorker.register("/uv/sw.js", {
    scope: "/uv/",
    updateViaCache: "none",
  });
  const pending = registration.installing || registration.waiting;
  if (!registration.active && pending) await waitForWorker(pending);
  if (!registration.active) throw new Error("Ultraviolet service worker never became ready.");
  const Connection = window.BareMux?.BareMuxConnection;
  if (!Connection || !window.__uv$config) throw new Error("Ultraviolet didn't start.");
  const connection = new Connection("/baremux/worker.js");
  const bare = new URL("/bare/", location.href).href;
  await withTimeout(connection.setTransport("/baremod/index.mjs?v=2", [bare]), 20000, "Proxy transport didn't start.");
}

export function ensureUltraviolet() {
  if (!ready) {
    ready = boot().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

export async function ultravioletUrl(target: string) {
  await ensureUltraviolet();
  const config = window.__uv$config;
  if (!config) throw new Error("Ultraviolet isn't ready.");
  return config.prefix + config.encodeUrl(target);
}
