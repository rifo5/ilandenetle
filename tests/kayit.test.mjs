// Kayıt, silme, tema ve evdeki ağdan açılış.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dugme, ortam } from './yardim.mjs';

const { s, baglam, sayfa } = await ortam(test, { args: ['--host-resolver-rules=MAP ev.agi.test 127.0.0.1'] });
const kayitlar = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ilandenetle.ilanlar') ?? '[]'));

test('yazılan ilan kendiliğinden kaydolur, yenileyince durur', async () => {
  const p = await sayfa(await baglam());
  await p.locator('#baslik').fill('Bianchi bisiklet');
  await p.locator('#aciklama').fill('26 jant, 21 vites');
  await dugme(p, 'Takas olur mu?').click();
  await dugme(p, 'Olmaz').click();
  await p.locator('#foto-0').check();
  await p.reload();
  assert.equal(await p.locator('#baslik').inputValue(), 'Bianchi bisiklet');
  assert.match(await p.locator('#temiz').innerText(), /Takas düşünmüyorum/);
  assert.equal(await p.locator('#foto-0').isChecked(), true);
  assert.equal(await p.locator('#ilanlarim').innerText(), 'İlanlarım (1)');
});

test('birkaç ilan: aç, sil, geri al', async () => {
  const p = await sayfa(await baglam());
  await p.locator('#baslik').fill('Çekyat');
  await dugme(p, 'Yeni ilan').click();
  assert.equal(await p.locator('#baslik').inputValue(), '');
  await p.locator('#baslik').fill('Sony kulaklık');
  await p.locator('#ilanlarim').click();
  assert.deepEqual(await p.locator('#liste .satir b').allTextContents(), ['Sony Kulaklık', 'Çekyat']);
  await dugme(p, 'Sil: Sony Kulaklık').click();
  assert.equal(await p.locator('#liste .satir').count(), 1);
  assert.equal((await kayitlar(p)).length, 1);
  await dugme(p, 'Geri al').click();
  assert.equal(await p.locator('#liste .satir').count(), 2);
  assert.equal(await p.locator('#baslik').inputValue(), 'Sony kulaklık');
  await p.locator('#liste .satir').nth(1).click();
  assert.equal(await p.locator('#baslik').inputValue(), 'Çekyat');
  await p.locator('#baslik').fill('');
  assert.deepEqual((await kayitlar(p)).map((x) => x.baslik), ['Sony kulaklık'], 'boşalan ilan listede kalmaz');
});

test('örnek ilan gerçek kayıtlara karışmaz', async () => {
  const p = await sayfa(await baglam());
  await dugme(p, 'Bisiklet').click();
  assert.equal(await p.locator('#ornek-notu').isVisible(), true);
  await p.locator('#baslik').fill('örneği değiştirdim');
  await p.locator('#seritler button').first().click();
  await p.keyboard.press('Escape');
  assert.deepEqual(await kayitlar(p), []);
  await p.reload();
  assert.equal(await p.locator('#baslik').inputValue(), '');
});

test('iki sekme birbirinin ilanını ezmez', async () => {
  const b = await baglam(), p1 = await sayfa(b), p2 = await sayfa(b);
  await p1.locator('#baslik').fill('Birinci');
  await p2.locator('#baslik').fill('İkinci');
  await p1.locator('#baslik').fill('Birinci ilan');
  assert.deepEqual((await kayitlar(p1)).map((x) => x.baslik).sort(), ['Birinci ilan', 'İkinci']);
  await p1.waitForFunction(() => document.getElementById('sayi').textContent === ' (2)');
});

test('bozuk ya da kapalı depo sayfayı düşürmez', async () => {
  const b = await baglam();
  await b.addInitScript(() => { localStorage.setItem('ilandenetle.ilanlar', '{bozuk'); localStorage.setItem('ilandenetle.tema', 'mor'); });
  const p = await sayfa(b);
  await p.locator('#baslik').fill('Koltuk');
  assert.deepEqual(p.hatalar, []);
  const b2 = await baglam();
  await b2.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('dolu', 'QuotaExceededError'); }; });
  const p2 = await sayfa(b2);
  await p2.locator('#baslik').fill('Koltuk');
  assert.match(await p2.locator('#bildirim').innerText(), /kayda izin vermiyor/);
  assert.match(await p2.locator('#temiz').innerText(), /Koltuk/);
  assert.deepEqual(p2.hatalar, []);
});

test('tema düğmesi sırayla değişir ve hatırlanır', async () => {
  const p = await sayfa(await baglam({ colorScheme: 'light' }));
  const zemin = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--siva').trim());
  const acik = await zemin();
  await p.locator('#tema').click();
  await p.locator('#tema').click();
  assert.notEqual(await zemin(), acik);
  await p.reload();
  assert.equal(await p.evaluate(() => document.documentElement.dataset.tema), 'koyu');
  await p.locator('#tema').click();
  assert.equal(await zemin(), acik);
});

test('evdeki ağdan http ile açılınca da kopyalar', async () => {
  const p = await sayfa(await baglam(), s.adres.replace('127.0.0.1', 'ev.agi.test'));
  assert.equal(await p.evaluate(() => isSecureContext || !!navigator.clipboard), false);
  // Seçileni yakala ama gerçek panoya yazdırma
  await p.evaluate(() => document.addEventListener('copy', (e) => { const a = document.activeElement; window.kopya = a.value.slice(a.selectionStart, a.selectionEnd); e.preventDefault(); }));
  await p.locator('#baslik').fill('satılık çekyat');
  await dugme(p, 'Başlığı kopyala').click();
  assert.equal(await p.evaluate(() => window.kopya), 'Çekyat');
  assert.match(await p.locator('#bildirim').innerText(), /Başlık kopyalandı/);
  assert.deepEqual(p.hatalar, []);
});
