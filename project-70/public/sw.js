/*
 * Makes Project 70 open with no connection at all: on a train, in a dead spot,
 * or when the server is down. The help itself never needs a network.
 *
 * Pages come from this device first and are refreshed quietly in the
 * background. A new version only replaces the old one after every file it
 * needs has arrived, so the app can never be half updated.
 */
const CACHE = "project-70/1";
const PAGES = ["/", "/unblock", "/training", "/observatory", "/arena", "/archive", "/settings"];
const EXTRAS = ["/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(PAGES.map((page) => refresh(cache, page)));
      await Promise.all(EXTRAS.map((url) => cache.add(url).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "keep") return;
  const urls = event.data.urls.filter((u) => new URL(u).origin === self.location.origin);
  event.waitUntil(caches.open(CACHE).then((cache) => keep(cache, urls)));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") return event.respondWith(page(event, url));
  if (url.pathname.startsWith("/_next/static/") || EXTRAS.includes(url.pathname)) event.respondWith(file(request));
});

/** Files with a hash in their name never change. */
async function file(request) {
  const cache = await caches.open(CACHE);
  const found = await cache.match(request, { ignoreVary: true });
  if (found) return found;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

async function page(event, url) {
  const cache = await caches.open(CACHE);
  const path = PAGES.includes(url.pathname) ? url.pathname : null;
  const found = path && (await cache.match(path, { ignoreVary: true }));
  if (found) {
    event.waitUntil(refresh(cache, path).catch(() => {}));
    return found;
  }
  try {
    return await fetch(event.request);
  } catch {
    return (await cache.match("/")) ?? Response.error();
  }
}

/** Fetch a page and everything it points to, and only then put it in place. */
async function refresh(cache, path) {
  const response = await fetch(path, { cache: "no-cache", credentials: "same-origin" });
  if (!response.ok) return;
  const html = await response.clone().text();
  await keep(cache, assets(html).map((p) => new URL(p, self.location.origin).href));
  await cache.put(path, response);
}

const assets = (text) => [...new Set(text.match(/\/_next\/static\/[^"'\\)\s?]+/g) ?? [])];

async function keep(cache, urls) {
  await Promise.all(
    urls.map(async (url) => {
      if (await cache.match(url, { ignoreVary: true })) return;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      await cache.put(url, response.clone());
      // Fonts and pictures are named inside the stylesheet, relative to it.
      if (/\.css($|\?)/.test(url)) {
        const css = await response.text();
        const inside = [...css.matchAll(/url\(\s*["']?([^"')]+)/g)].map((m) => m[1]).filter((u) => !u.startsWith("data:"));
        await keep(cache, inside.map((u) => new URL(u, url).href).filter((u) => new URL(u).origin === self.location.origin));
      }
    }),
  );
}
