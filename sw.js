// 教材・画面を更新するときは版番号を上げる。各版が独立した一式を持つ。
const version = '0.5.0';
const scope = self.registration.scope;
const prefix = 'kanji-study:' + encodeURIComponent(scope) + ':';
const cacheName = prefix + version;
const files = [
  'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/catalog.js', 'js/quiz.js', 'js/views.js', 'js/study-views.js',
  'js/progress.js', 'js/storage.js', 'js/pwa.js', 'data/courses.json', 'data/words/hr.json',
  'data/words/automotive.json', 'data/words/business.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];
const urls = new Set(files.map(file => new URL(file,scope).href));
const entry = new URL('index.html',scope).href;

self.addEventListener('install',event => {
  // addAllは1件でも取得できないと一式の保存に失敗し、旧版が引き続き起動する。
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll([...urls].map(url => new Request(url,{cache:'reload'})))));
});

self.addEventListener('activate',event => {
  // skipWaitingを使わず、練習中のタブを閉じた後に切り替える。
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.hash = '';
  if (event.request.mode === 'navigate') url.search = '';
  let key = url.href;
  if (key === scope) key = entry;
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) || fetch(event.request);
  })());
});
