const CACHE_NAME = "english-learn-v3";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=3",
  "./chapters.js?v=3",
  "./audio-manifest.js?v=3",
  "./app.js?v=3",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" })))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function isAudio(url) {
  return /\/audio\/[^/]+\.mp3$/.test(url.pathname);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 朗读音频：Range 请求（iOS Safari 播放 MP3 会发 Range）直接走网络，不缓存 206 分片响应；
  // 普通请求：缓存优先，未命中则联网并在成功（200）后按需缓存。
  if (isAudio(url)) {
    if (req.headers.has("range")) {
      e.respondWith(fetch(req));
      return;
    }
    e.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((resp) => {
            if (resp && resp.status === 200) cache.put(req, resp.clone()).catch(() => {});
            return resp;
          });
        })
      )
    );
    return;
  }

  // 页面与脚本：网络优先，保证更新（如语音修复）能及时生效；离线时回退缓存
  e.respondWith(
    fetch(req).then((resp) => {
      if (resp && resp.status === 200) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
