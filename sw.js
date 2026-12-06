/* PocketMusic Service Worker：纯前端 PWA 离线外壳。
 * 原则：只缓存本站应用外壳（HTML/CSS/JS/图标），第三方检索接口、封面、试听音频一律走网络，
 * 不缓存第三方版权内容，也不在 SW 里存储任何凭据。
 */
const CACHE = 'pf-shell-v1';

const SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './js/config.js',
  './js/cache.js',
  './js/transport.js',
  './js/aggregator.js',
  './js/app.js',
  './js/sources/netease.js',
  './js/sources/kugou.js',
  './js/sources/qq.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // 逐个写入：个别资源缺失不会让整份外壳缓存失败
      Promise.all(SHELL.map((url) => cache.add(url).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isNavigation(req) {
  return req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 仅接管同源请求；跨域（检索 API、封面、试听音频）直连网络，不进缓存
  if (url.origin !== self.location.origin) return;

  // 页面导航：网络优先，离线时回退到缓存的 index.html
  if (isNavigation(req)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 静态外壳：陈旧-优先（后台回源更新），二次打开更快
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
