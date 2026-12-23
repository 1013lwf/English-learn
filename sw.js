const CACHE_NAME = "english-learn-v8";
const ASSET_VER = "20261223-1";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=" + ASSET_VER,
  "./chapters.js?v=" + ASSET_VER,
  "./audio-manifest.js?v=" + ASSET_VER,
  "./app.js?v=" + ASSET_VER,
  "./manifest.json?v=" + ASSET_VER,
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./unit6-game/index.html",
  "./unit6-game/style.css?v=5",
  "./unit6-game/ga-kernel.js?v=5",
  "./unit6-game/audio-manifest.js?v=5",
  "./unit6-game/sfx.js?v=5",
  "./unit6-game/rules.js?v=5",
  "./unit6-game/scene.js?v=5",
  "./unit6-game/shell.js?v=5"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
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

function networkFirst(req) {
  return fetch(req).then((resp) => {
    if (resp && resp.status === 200) {
      const clone = resp.clone();
      caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
    }
    return resp;
  }).catch(() =>
    caches.match(req).then((cached) => cached || caches.match("./index.html"))
  );
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 朗读音频：Range 请求（iOS Safari 播放 MP3 会发 Range）直接走网络，不缓存 206 分片响应；
  // 普通音频请求仍缓存优先，保证离线也能听；页面/脚本/样式一律联网优先，断网再回退缓存。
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

  // 页面与脚本：网络优先，保证更新（如回看上一题、语音修复）能及时生效；离线时回退缓存
  e.respondWith(networkFirst(req));
});
