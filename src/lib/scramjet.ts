type BareConnection = {
  setTransport: (path: string, args: unknown[]) => Promise<void>;
};

type ScramjetController = {
  init: () => Promise<void>;
  encodeUrl: (url: string) => string;
};

declare global {
  interface Window {
    BareMux?: {
      BareMuxConnection: new (worker: string) => BareConnection;
    };
    $scramjetLoadController?: () => {
      ScramjetController: new (config: Record<string, unknown>) => ScramjetController;
    };
  }
}

let ready: Promise<ScramjetController> | null = null;
let controller: ScramjetController | null = null;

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
    const existing = document.querySelector<HTMLScriptElement>(`script[data-sj="${src}"]`);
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
      script.dataset.sj = src;
      document.head.appendChild(script);
    }
  });
}

function waitForWorker(worker: ServiceWorker) {
  if (worker.state === "activated") return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Scramjet worker timed out.")), 10000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") {
        window.clearTimeout(timer);
        resolve();
      } else if (worker.state === "redundant") {
        window.clearTimeout(timer);
        reject(new Error("Scramjet worker failed to install."));
      }
    });
  });
}

async function boot() {
  await loadScript("/scram/scramjet.all.js");
  await loadScript("/baremux/index.js");
  const factory = window.$scramjetLoadController;
  const Connection = window.BareMux?.BareMuxConnection;
  if (!factory || !Connection) throw new Error("Scramjet didn't load.");
  if (!navigator.serviceWorker) throw new Error("This browser can't run the proxy.");
  const loaded = factory();
  const next = new loaded.ScramjetController({
    prefix: "/scramjet/",
    files: {
      wasm: "/scram/scramjet.wasm.wasm",
      all: "/scram/scramjet.all.js",
      sync: "/scram/scramjet.sync.js",
    },
    flags: {
      rewriterLogs: false,
      scramitize: false,
    },
  });
  await withTimeout(next.init(), 10000, "Scramjet didn't start.");
  const registration = await navigator.serviceWorker.register("/sjsw.js?v=4", { updateViaCache: "none" });
  const pending = registration.installing || registration.waiting;
  if (!registration.active && pending) await waitForWorker(pending);
  if (!registration.active) throw new Error("Scramjet didn't start.");
  const connection = new Connection("/baremux/worker.js");
  const bare = new URL("/bare/", location.href).href;
  await withTimeout(connection.setTransport("/baremod/index.mjs?v=2", [bare]), 20000, "Proxy transport didn't start.");
  controller = next;
  return next;
}

export function ensureScramjet() {
  if (!ready) {
    ready = boot().catch((error) => {
      ready = null;
      controller = null;
      throw error;
    });
  }
  return ready;
}

export async function scramjetUrl(target: string) {
  const current = controller ?? (await ensureScramjet());
  return current.encodeUrl(target);
}
