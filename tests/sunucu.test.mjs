import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { connect } from 'node:net';
import { fileURLToPath } from 'node:url';
import { KOK, UYGULAMA, sunucuAc } from '../araclar/tarayici.mjs';

const s = await sunucuAc();
test.after(() => s.kapat());
const al = (yol, ek) => fetch(new URL(yol, s.adres), { redirect: 'manual', ...ek });
/** fetch ".." içeren yolu kendisi temizler, bu yüzden ham istek */
const ham = (yol) => new Promise((tamam, hata) => {
  const b = connect(s.port, '127.0.0.1', () => b.write(`GET ${yol} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`));
  let y = '';
  b.on('data', (d) => { y += d; }).on('end', () => tamam(y)).on('error', hata);
});
const dosyalar = readdirSync(UYGULAMA, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => `${d.parentPath}/${d.name}`.replaceAll('\\', '/').split('/uygulama/').at(-1).replace(/^\//, ''));

test('sayfa kendi yolunda açılır, kök oraya yönlenir', async () => {
  const y = await al('/');
  assert.equal(y.status, 302);
  assert.equal(y.headers.get('location'), '/ilandenetle/');
  assert.equal((await al('/ilandenetle')).status, 302);
  assert.match(await (await al('./')).text(), /<title>İlanDenetle<\/title>/);
});

test('bütün dosyalar doğru türle gelir', async () => {
  for (const d of dosyalar) {
    const y = await al(d);
    assert.equal(y.status, 200, d);
    assert.equal(y.headers.get('x-uygulama'), 'IlanDenetle');
    assert.equal(y.headers.get('cache-control'), 'no-cache');
    if (d.endsWith('.js')) assert.match(y.headers.get('content-type'), /^text\/javascript/);
    assert.equal((await y.arrayBuffer()).byteLength, readFileSync(new URL(d, UYGULAMA)).length, d);
  }
});

test('klasörün dışına çıkılamaz', async () => {
  for (const y of ['/ilandenetle/../calistir.py', '/ilandenetle/%2e%2e/calistir.py', '/ilandenetle/..%5ccalistir.py', '/ilandenetle/%2e%2e%2fcalistir.py', '/ilandenetle/C:/Windows/win.ini', '/ilandenetle//etc', '/ilandenetle/app.js%00', '/ilandenetle/app.js::$DATA', '/ilandenetle/denetim', '/calistir.py', '/ilandenetle/yok.js']) {
    assert.match(await ham(y), /^HTTP\/1\.1 404/, y);
  }
});

test('çevrimdışı listesi klasörle aynı, dışarıdan hiçbir şey çağrılmıyor', () => {
  const liste = readFileSync(new URL('sw.js', UYGULAMA), 'utf8').match(/const DOSYALAR = \[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map((x) => x.slice(1, -1));
  assert.deepEqual(liste.map((x) => (x === './' ? 'index.html' : x)).sort(), dosyalar.filter((x) => x !== 'sw.js' && !x.endsWith('LICENSE.txt')).sort());
  for (const d of dosyalar.filter((x) => /\.(js|css|html)$/.test(x))) {
    const dis = (readFileSync(new URL(d, UYGULAMA), 'utf8').match(/https?:\/\/[^\s'"`)]+/g) ?? []).filter((x) => !/^https?:\/\/(github\.com\/rifo5\/ilandenetle|www\.w3\.org\/)/.test(x) && !x.includes('\\'));
    assert.deepEqual(dis, [], d);
  }
});

const calistir = (...a) => spawnSync('python', ['-X', 'utf8', fileURLToPath(new URL('calistir.py', KOK)), '--tarayici-acma', ...a], { encoding: 'utf8', timeout: 15000, windowsHide: true });

test('zaten açıksa ikinci sunucu kurmaz, telefon kipi için uyarır', () => {
  const y = calistir('--port', String(s.port));
  assert.equal(y.status, 0);
  assert.match(y.stdout, /zaten açık/);
  const t = calistir('--port', String(s.port), '--telefon');
  assert.equal(t.status, 1);
  assert.match(t.stderr, /O pencereyi kapat/);
});

test('port başka programdaysa ona yerleşmez', async () => {
  const b = createServer((_, y) => y.end('baska'));
  await new Promise((t) => { b.listen(0, '127.0.0.1', t); });
  const y = calistir('--port', String(b.address().port));
  b.close();
  b.closeAllConnections();
  assert.equal(y.status, 1);
  assert.match(y.stderr, /boş port bulunamadı/);
});
