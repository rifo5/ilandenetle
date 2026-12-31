// Gerçek tarayıcıda, kullanıcı gibi: yaz, kopar, düzenle, sil, yanlış gir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dugme, ortam, yaz } from './yardim.mjs';

const { sayfa } = await ortam(test);
const temiz = (p) => p.locator('#temiz').innerText();
const puan = async (p, n) => Number(await p.locator(`#muhur-${n} b`).textContent());

const TELEFON = { baslik: 'satılık samsung a52 ACİL', fiyat: '9000', aciklama: 'telefon 2 yıllık 128 gb. son fiyat pazarlık yok son fiyat!!! ara 0500 000 00 00' };

test('ilan yaz: işaretler, puanlar, temiz metin', async () => {
  const p = await sayfa();
  assert.match(await temiz(p), /sarı kâğıda yapıştır/);
  await yaz(p, TELEFON);
  assert.deepEqual(await p.locator('#aciklama').locator('xpath=preceding-sibling::div').locator('mark').allTextContents(), ['son fiyat', 'pazarlık yok', 'son fiyat', '!!!', '0500 000 00 00']);
  assert.match(await p.locator('#kategori option').first().textContent(), /Telefon \(kendi buldu\)/);
  assert.match(await temiz(p), /Samsung A52, 128 GB[\s\S]*9\.000 TL/);
  assert.doesNotMatch(await temiz(p), /0500|son fiyat|acil/i);
  assert.ok(await puan(p, 2) > await puan(p, 1) + 15);
  assert.deepEqual(p.hatalar, []);
});

test('şerit kopar: seçenek tek dokunuşta, yanlış değer uyarılır, düzelt, sil', async () => {
  const p = await sayfa();
  await yaz(p, TELEFON);
  const once = await puan(p, 2);
  await dugme(p, 'Pil sağlığı kaç?').click();
  await dugme(p, 'Yüzde kaç?').click();
  await p.locator('#s-ek').fill('860');
  await p.keyboard.press('Enter');
  assert.match(await p.locator('#soru .hata').textContent(), /1 ile 100 arasında/);
  await p.locator('#s-ek').fill('86');
  await p.keyboard.press('Enter');
  assert.match(await temiz(p), /Pil sağlığı %86\./);
  assert.equal(await dugme(p, 'Pil sağlığı kaç?').count(), 0);
  assert.ok(await puan(p, 2) > once);

  await dugme(p, 'Garantisi var mı?').click();
  await dugme(p, 'Bitti').click();
  assert.equal(await p.locator('#soru').evaluate((d) => d.open), false);
  assert.match(await temiz(p), /Garantisi bitti\./);

  await dugme(p, 'Cevabı değiştir: Pil sağlığı').click();
  assert.equal(await p.locator('#s-ek').inputValue(), '86');
  await p.locator('#s-ek').fill('91');
  await dugme(p, 'İlana yaz').click();
  assert.match(await temiz(p), /%91/);
  assert.doesNotMatch(await temiz(p), /%86/);

  await dugme(p, 'Cevabı değiştir: Pil sağlığı').click();
  await dugme(p, 'Cevabı sil').click();
  assert.doesNotMatch(await temiz(p), /Pil/);
  assert.equal(await dugme(p, 'Pil sağlığı kaç?').count(), 1);
  assert.deepEqual(p.hatalar, []);
});

test('birden çok seçmeli soru ve boş geçme', async () => {
  const p = await sayfa();
  await yaz(p, TELEFON);
  await dugme(p, 'Hepsini göster').click().catch(() => {});
  await dugme(p, 'Yanında ne var?').click();
  await dugme(p, 'İlana yaz').click();
  assert.match(await p.locator('#soru .hata').textContent(), /En az birini/);
  await dugme(p, 'kutusu').click();
  await dugme(p, 'kılıfı').click();
  await p.locator('#s-ek').fill('ekran koruyucu');
  await dugme(p, 'İlana yaz').click();
  assert.match(await temiz(p), /Yanında kutusu, kılıfı ve ekran koruyucu veriliyor\./);

  await dugme(p, 'Faturası var mı?').click();
  await dugme(p, 'Boş geç').click();
  assert.equal(await dugme(p, 'Faturası var mı?').count(), 0);
  assert.match(await temiz(p), /Boş geçtiklerin: Fatura/);
  await dugme(p, 'Fatura').click();
  await dugme(p, 'Yok').click();
  assert.match(await temiz(p), /Faturası yok\./);
});

test('bütün şeritler koparılınca ASILIR', async () => {
  const p = await sayfa();
  await yaz(p, TELEFON);
  for (let i = 0; i < 20; i++) {
    const b = p.locator('#seritler button').first();
    if (!await b.count()) break;
    await b.click();
    await p.locator('.secenekler button').first().click();
    if (await p.locator('#soru').evaluate((d) => d.open)) {
      if (await p.locator('#s-ek').isVisible()) await p.locator('#s-ek').fill('5');
      await dugme(p, 'İlana yaz').click();
    }
  }
  assert.equal(await p.locator('#seritler button').count(), 0);
  assert.match(await p.locator('#serit-notu').textContent(), /soracağı bir şey kalmadı/);
  assert.match(await p.locator('#muhur-2').innerText(), /ASILIR/);
});

test('yanlış fiyat söylenir, boş fiyat şeridi kutuya götürür', async () => {
  const p = await sayfa();
  await yaz(p, { baslik: 'Çekyat', aciklama: 'temiz çekyat', fiyat: 'beş' + 'x' });
  assert.equal(await p.locator('#fiyat').getAttribute('aria-invalid'), 'true');
  assert.notEqual(await p.locator('#fiyat-notu').textContent(), '');
  await yaz(p, { fiyat: '' });
  await dugme(p, 'Kaç para?').click();
  assert.equal(await p.evaluate(() => document.activeElement.id), 'fiyat');
  await p.keyboard.type('3500');
  assert.equal(await p.locator('#fiyat-notu').textContent(), '3.500 TL');
  assert.equal(await dugme(p, 'Kaç para?').count(), 0);
});

test('geri koy, yine çıkar, ilanda göster', async () => {
  const p = await sayfa();
  await yaz(p, { baslik: 'Samsung A52 128 GB', fiyat: '9000', aciklama: 'Kutusu var. Acil satılık. Çizik yok.' });
  await dugme(p, 'Geri koy: Acil satılık').click();
  assert.match(await temiz(p), /Acil satılık/);
  await dugme(p, 'Yine çıkar: acil satilik').click();
  assert.doesNotMatch(await p.locator('#temiz h3, #temiz .giris').allInnerTexts().then((x) => x.join()), /Acil/);
  await p.locator('.yerler button').first().click();
  assert.equal(await p.evaluate(() => { const a = document.activeElement; return a.value.slice(a.selectionStart, a.selectionEnd); }), 'Acil satılık');
});

test('elle düzenle: yazılan korunur, şerit cevabı eklenir, otomatiğe dönüş geri alınır', async () => {
  const p = await sayfa();
  await yaz(p, TELEFON);
  await dugme(p, 'Elle düzenle').click();
  await p.locator('#elle-metin').fill('Kendi metnim.');
  await dugme(p, 'Garantisi var mı?').click();
  await dugme(p, 'Bitti').click();
  assert.equal(await p.locator('#elle-metin').inputValue(), 'Kendi metnim.\nGarantisi bitti.');
  await yaz(p, { aciklama: 'başka bir şey' });
  assert.equal(await p.locator('#elle-metin').inputValue(), 'Kendi metnim.\nGarantisi bitti.');
  await dugme(p, 'Açıklamayı kopyala').click();
  assert.equal(await p.evaluate(() => window.kopya), 'Kendi metnim.\nGarantisi bitti.');
  await dugme(p, 'Otomatiğe dön').click();
  assert.equal(await p.locator('#elle-metin').count(), 0);
  await dugme(p, 'Geri al').click();
  assert.equal(await p.locator('#elle-metin').inputValue(), 'Kendi metnim.\nGarantisi bitti.');
});

test('kopyalanan metin ekrandakiyle aynı, arayüz yazısı karışmaz', async () => {
  const p = await sayfa();
  await yaz(p, TELEFON);
  await dugme(p, 'Garantisi var mı?').click();
  await dugme(p, 'Yok').click();
  await dugme(p, 'Başlığı kopyala').click();
  assert.equal(await p.evaluate(() => window.kopya), 'Samsung A52, 128 GB');
  assert.match(await p.locator('#bildirim').innerText(), /Başlık kopyalandı/);
  await dugme(p, 'Açıklamayı kopyala').click();
  const k = await p.evaluate(() => window.kopya);
  assert.match(k, /Garantisi yok\./);
  assert.doesNotMatch(k, /değiştir|undefined|\?/);
});

test('ilana yazılan HTML çalışmaz, yazı olarak görünür', async () => {
  const p = await sayfa();
  await yaz(p, { baslik: '<img src=x onerror=alert(1)>', fiyat: '100', aciklama: '<script>window.kotu=1</script> <b>kalın</b> kutusu var' });
  assert.equal(await p.locator('#temiz img, #temiz b, .katman b, .katman img').count(), 0);
  assert.equal(await p.evaluate(() => window.kotu), undefined);
  assert.deepEqual(p.hatalar, []);
});

test('başlığa satır yapıştırılınca tek satır kalır, uzun metin kutuyu büyütür', async () => {
  const p = await sayfa();
  await p.locator('#baslik').fill('Samsung\nA52');
  assert.equal(await p.locator('#baslik').inputValue(), 'Samsung A52');
  const b1 = (await p.locator('#aciklama').boundingBox()).height;
  await yaz(p, { aciklama: 'satır\n'.repeat(40) });
  assert.ok((await p.locator('#aciklama').boundingBox()).height > b1 * 2);
  assert.equal(await p.locator('#aciklama').evaluate((e) => e.scrollHeight - e.clientHeight <= 1), true);
});

test('klavyeyle: şeritten şeride, Esc kapatır', async () => {
  const p = await sayfa();
  await yaz(p, TELEFON);
  await p.locator('#seritler button').first().focus();
  await p.keyboard.press('Enter');
  assert.equal(await p.locator('#soru').evaluate((d) => d.open), true);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#soru').evaluate((d) => d.open), false);
  await dugme(p, 'Garantisi var mı?').focus();
  for (let i = 0; i < 3; i++) await p.keyboard.press('Enter');      // aç, "Sürüyor", tarih yazmadan "İlana yaz"
  assert.match(await temiz(p), /Garantisi devam ediyor\./);
  assert.equal(await p.evaluate(() => !!document.activeElement.closest('#seritler')), true);
});
