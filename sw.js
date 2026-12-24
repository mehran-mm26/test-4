/* بازی را روی گوشی نگه می‌دارد تا بدون اینترنت هم باز شود.
   نسخه ذخیره‌شده فوراً نمایش داده می‌شود و اگر اینترنت باشد،
   نسخه تازه در پس‌زمینه گرفته و در باز شدن بعدی استفاده می‌شود. */
const PREFIX = 'pantomime-', CACHE = PREFIX + 'v1', PAGE = 'index.html';
const NEEDED = [PAGE, 'Vazirmatn.woff2'], EXTRA = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const FILES = [...NEEDED, ...EXTRA];
const BASE = new URL('./', self.location).pathname;

async function refresh(file) {
  const res = await fetch(file, {cache: 'no-cache'});
  if (!res.ok || res.redirected) throw new Error('bad response: ' + file);
  /* صفحه هشدار یا ورود به وای‌فای نباید جای بازی ذخیره شود */
  if (file === PAGE && !(await res.clone().text()).includes('pantomime-fa-v1')) throw new Error('not the game page');
  await (await caches.open(CACHE)).put(file, res.clone());
  return res;
}
function fileOf(request) {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return null;
  const name = url.pathname.slice(BASE.length);
  return name === '' ? PAGE : FILES.includes(name) ? name : null;
}

/* نبودن آیکون نباید جلوی ذخیره خود بازی را بگیرد */
self.addEventListener('install', e => e.waitUntil(
  Promise.all([...NEEDED.map(refresh), ...EXTRA.map(f => refresh(f).catch(() => {}))]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const file = fileOf(e.request);
  if (!file) return;
  const fresh = refresh(file);
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(CACHE).then(c => c.match(file)).then(hit => hit || fresh.catch(() => fetch(e.request))));
});
