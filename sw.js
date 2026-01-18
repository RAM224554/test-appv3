
const CACHE_NAME = 'vote-app-v1';
const ASSETS = [
  '/',
  '/index.html',
  'https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600&display=swap'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

self.addEventListener('fetch', (event) => {
  // สำหรับ API หรือ Apps Script ไม่ให้ Cache เพื่อเอาข้อมูลสดใหม่
  if (event.request.url.includes('google.com') || event.request.url.includes('action=')) {
    return fetch(event.request);
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});
