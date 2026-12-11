"use strict";

/* 只快取 App 本身的檔案，讓弱網路或離線時仍能開啟。
   翻譯請求是跨網域，一律不攔截，對話內容不會進入快取。 */
const CACHE_PREFIX = "duihua-fanyi-";
const CACHE = CACHE_PREFIX + "v2";
const SHELL = [
  "./",
  "hints.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  /* 同網域可能有其他專案（例如 GitHub Pages），只刪自己前綴的舊快取 */
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

/* 先回快取求快，背景再更新；新版會在下次開啟時生效 */
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  const key = request.mode === "navigate" ? new URL("./", self.registration.scope).href : request.url;
  const update = caches.open(CACHE).then(async (cache) => {
    const response = await fetch(key, { cache: "no-cache" });
    if (response.ok) await cache.put(key, response.clone());
    return response;
  });

  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(key)).then((cached) => cached || update)
  );
  /* 離線時背景更新必然失敗，已有快取可用，不需處理 */
  event.waitUntil(update.catch(() => undefined));
});
