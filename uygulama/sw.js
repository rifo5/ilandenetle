// İnternet ya da baslat.bat olmadan da açılsın diye dosyaların bir kopyasını tutar.
// Önce asıl adrese sorar, ulaşamazsa kopyayı verir: güncelleme varsa hep yenisi görünür.
const DEPO = 'ilandenetle-1';
const DOSYALAR = [
  './', 'app.js', 'depo.js', 'fotograf.js', 'manifest.webmanifest', 'ornekler.js', 'simge-192.png', 'simge-512.png', 'simge-maske.png', 'simge.svg', 'style.css', 'tema.js',
  'denetim/denetle.js', 'denetim/fiyat.js', 'denetim/gizli.js', 'denetim/kaliplar.js', 'denetim/metin.js', 'denetim/sayi.js', 'denetim/sorular.js', 'denetim/taslak.js', 'denetim/yazim.js',
  'yazitipi/overpass-latin-ext-wght-normal.woff2', 'yazitipi/overpass-latin-wght-normal.woff2', 'yazitipi/saira-stencil-one-latin-400-normal.woff2', 'yazitipi/saira-stencil-one-latin-ext-400-normal.woff2',
];
const YEREL = ['127.0.0.1', 'localhost'].includes(location.hostname);

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(DEPO).then((d) => d.addAll(DOSYALAR.map((x) => new Request(x, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('ilandenetle-') && x !== DEPO).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});

// Aynı portta başka bir program çalışıyor olabilir. Onun yanıtı bizim sayfanın yerine geçmesin.
const bizimMi = (r) => r.ok && (!YEREL || r.headers.get('X-Uygulama') === 'IlanDenetle');

async function yanitla(istek) {
  const depo = await caches.open(DEPO);
  const agdan = fetch(istek).then(async (r) => {
    if (!bizimMi(r)) throw new Error('yanıt bizim değil');
    await depo.put(istek, r.clone());
    return r;
  });
  const kopya = await depo.match(istek, { ignoreSearch: true });
  if (!kopya) return agdan;
  // Bağlantı var gibi görünüp yanıt gelmiyorsa kopyayla aç
  const bekle = new Promise((_, red) => { setTimeout(red, 3000, new Error('gecikti')); });
  return Promise.race([agdan, bekle]).catch(() => kopya);
}
self.addEventListener('fetch', (e) => {
  if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(yanitla(e.request));
});
