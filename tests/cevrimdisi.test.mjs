// baslat.bat kapalıyken açılış ve uygulama olarak yükleme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { sunucuAc } from '../araclar/tarayici.mjs';
import { ortam } from './yardim.mjs';

const { baglam, sayfa } = await ortam(test);

test('sunucu kapanınca da açılır, aynı porta başka program gelse de karışmaz, onun sayfasına dokunmaz', async () => {
  const s2 = await sunucuAc(), p = await sayfa(await baglam(), s2.adres);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  assert.equal(await p.evaluate(() => !!navigator.serviceWorker.controller), true);
  await p.locator('#baslik').fill('Çekyat');
  await s2.kapat();
  await p.reload();
  assert.equal(await p.locator('#baslik').inputValue(), 'Çekyat');
  assert.match(await p.locator('#muhur-1').innerText(), /ASILMAZ/);

  const baska = createServer((i, y) => { y.setHeader('Content-Type', 'text/html; charset=utf-8'); y.end('<h1>başka program</h1>'); });
  await new Promise((r) => { baska.listen(s2.port, '127.0.0.1', r); });
  try {
    await p.reload();
    assert.equal(await p.locator('h1').textContent(), 'KÖTÜ İLAN YAPIŞTIRMAK YASAKTIR');
    await p.goto(`http://127.0.0.1:${s2.port}/`);
    assert.equal(await p.locator('h1').textContent(), 'başka program');
  } finally {
    baska.close();
    baska.closeAllConnections();
  }
});

test('uygulama olarak yüklenebilir', async () => {
  const p = await sayfa(await baglam());
  const c = await p.context().newCDPSession(p);
  const { url, errors } = await c.send('Page.getAppManifest');
  assert.match(url, /manifest\.webmanifest$/);
  assert.deepEqual(errors, []);
  const { installabilityErrors } = await c.send('Page.getInstallabilityErrors');
  assert.deepEqual(installabilityErrors.filter((x) => x.errorId !== 'in-incognito'), []);
});
