// Lets the board open without an internet connection. Built into whiteboard/sw.js, so it
// only looks after that folder's page.
//
// The page itself always comes from the network when there is one, so an update shows up on
// the next visit. Files with a fingerprint in their name never change and come from the
// copy kept here.
const VERSION = "c023dfd02b";
const CACHE = `wd-board-${VERSION}`;
const PAGE = new URL("./", self.location).href;
const SHARED = ["../js/consent.js", "../images/logo.svg", "../images/favicon.svg"];
const PAGE_WAIT_MS = 5000; // on a connection that hangs, show the kept copy instead

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([PAGE, ...["./assets/index-sw1BFyd0.js","./assets/index-CjuwaEfU.css","./fonts/Assistant/Assistant-Bold.woff2","./fonts/Assistant/Assistant-Medium.woff2","./fonts/Assistant/Assistant-Regular.woff2","./fonts/Assistant/Assistant-SemiBold.woff2","./fonts/Nunito/Nunito-Regular-XRXI3I6Li01BKofiOc5wtlZ2di8HDIkhdTA3j6zbXWjgevT5.woff2","./fonts/Nunito/Nunito-Regular-XRXI3I6Li01BKofiOc5wtlZ2di8HDIkhdTQ3j6zbXWjgeg.woff2","./fonts/Nunito/Nunito-Regular-XRXI3I6Li01BKofiOc5wtlZ2di8HDIkhdTk3j6zbXWjgevT5.woff2","./fonts/Nunito/Nunito-Regular-XRXI3I6Li01BKofiOc5wtlZ2di8HDIkhdTo3j6zbXWjgevT5.woff2","./fonts/Nunito/Nunito-Regular-XRXI3I6Li01BKofiOc5wtlZ2di8HDIkhdTs3j6zbXWjgevT5.woff2","./fonts/Excalifont/Excalifont-Regular-349fac6ca4700ffec595a7150a0d1e1d.woff2","./fonts/Excalifont/Excalifont-Regular-3f2c5db56cc93c5a6873b1361d730c16.woff2","./fonts/Excalifont/Excalifont-Regular-41b173a47b57366892116a575a43e2b6.woff2","./fonts/Excalifont/Excalifont-Regular-623ccf21b21ef6b3a0d87738f77eb071.woff2","./fonts/Excalifont/Excalifont-Regular-a88b72a24fb54c9f94e3b5fdaa7481c9.woff2","./fonts/Excalifont/Excalifont-Regular-b9dcf9d2e50a1eaf42fc664b50a3fd0d.woff2","./fonts/Excalifont/Excalifont-Regular-be310b9bcd4f1a43f571c46df7809174.woff2"]].map((url) => new Request(new URL(url, PAGE), { cache: "no-cache" })));
    await Promise.allSettled(SHARED.map((url) => cache.add(new URL(url, PAGE))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // The previous version stays for tabs that are still open on it.
    const mine = (await caches.keys()).filter((name) => name.startsWith("wd-board-") && name !== CACHE);
    await Promise.all(mine.slice(0, -1).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

// The first visit loads before this file is in charge, so the page sends a list of what it
// used: fonts, the language, the tools that were opened.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "keep" || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(event.data.urls.map(async (url) => {
      if (isFixed(new URL(url)) && !(await caches.match(url))) await cache.add(url);
    }));
  })());
});

function isFixed(url) {
  return url.href.startsWith(`${PAGE}assets/`) || url.href.startsWith(`${PAGE}fonts/`) || url.href.startsWith(`${PAGE}pdf/`);
}

function isShared(url) {
  return SHARED.some((path) => new URL(path, PAGE).pathname === url.pathname) || url.href.startsWith(new URL("../images/templates/", PAGE).href);
}

async function keep(request, response) {
  if (response.ok && response.type === "basic") await (await caches.open(CACHE)).put(request, response);
}

async function fixedFile(event) {
  const kept = await caches.match(event.request);
  if (kept) return kept;
  const response = await fetch(event.request);
  event.waitUntil(keep(event.request, response.clone()));
  return response;
}

// Network first, the kept copy when that fails or hangs.
async function freshFile(event, key) {
  const network = fetch(event.request).then((response) => {
    event.waitUntil(keep(key, response.clone()));
    return response;
  });
  const kept = await (await caches.open(CACHE)).match(key) ?? await caches.match(key);
  if (!kept) return network;
  const wait = new Promise((resolve) => setTimeout(() => resolve(kept), PAGE_WAIT_MS));
  return Promise.race([network, wait]).catch(() => kept);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    if (url.origin + url.pathname === PAGE) event.respondWith(freshFile(event, PAGE));
  } else if (isFixed(url)) {
    event.respondWith(fixedFile(event));
  } else if (isShared(url)) {
    event.respondWith(freshFile(event, url.origin + url.pathname));
  }
});
