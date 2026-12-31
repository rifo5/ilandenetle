import test from 'node:test';
import assert from 'node:assert/strict';
import { basHarf, birlestir, sade, sirala } from '../uygulama/denetim/metin.js';
import { fiyatOku, metindekiFiyatlar } from '../uygulama/denetim/fiyat.js';
import { gizliBilgiler } from '../uygulama/denetim/gizli.js';
import { adlariDuzelt, bagirmayiKes, bagiranYerler, baslikHarfi, yazimDuzelt } from '../uygulama/denetim/yazim.js';

test('sade metin asıl metinle aynı uzunlukta kalır, yoksa işaretler kayar', () => {
  for (const s of ['İSTANBUL ığüşöç IĞÜŞÖÇ', 'emoji 📱 ve â î û', '“tırnak” ’', 'ß ﬁ İ\u0307']) assert.equal(sade(s).length, s.length, s);
  assert.equal(sade('ÇİZİĞİ ŞARJLI'), 'cizigi sarjli');
});

test('baş harf Türkçe büyür, iPhone ve i5 bozulmaz', () => {
  assert.equal(basHarf('ilk sahibinden'), 'İlk sahibinden');
  for (const s of ['iPhone 13', 'i5 işlemci', 'i310100f', 'iPad Air']) assert.equal(basHarf(s), s);
});

test('üst üste binen parçalar tek parça olur, sayım Türkçe yazılır', () => {
  assert.deepEqual(birlestir([{ bas: 5, son: 9 }, { bas: 0, son: 6 }, { bas: 12, son: 14 }]), [{ bas: 0, son: 9 }, { bas: 12, son: 14 }]);
  assert.equal(sirala(['a', 'b', 'c']), 'a, b ve c');
});

test('fiyat her yazılışta doğru okunur', () => {
  for (const [g, tl] of [['12500', 12500], ['12.500', 12500], ['12.500 TL', 12500], ['12 500', 12500], ['₺12500', 12500], ['12.500,00', 12500], ['12,5 bin', 12500], ['12bin', 12000], ['1.250.000', 1250000]]) {
    assert.equal(fiyatOku(g)?.tl, tl, g);
  }
  assert.equal(fiyatOku(''), null);
  assert.equal(fiyatOku('12500').yazi, '12.500 TL');
});

test('yanlış ya da temsilî fiyat uyarılır', () => {
  for (const g of ['bilmem', 'abc', '-5', '0']) assert.ok(fiyatOku(g).hata, g);
  for (const g of ['1', '1 TL', '123456', '99999999']) assert.ok(fiyatOku(g).temsili, g);
});

test('açıklamadaki tutar bulunur, garanti süresi ve GB fiyat sanılmaz', () => {
  assert.deepEqual(metindekiFiyatlar('Fiyatı 3.500 TL, 128 GB, 2 yıl garanti').map((x) => x.tl), [3500]);
  assert.deepEqual(metindekiFiyatlar('128 gb 8 gb ram 2023 model 5000 mah'), []);
});

test('telefon numarası nasıl saklanırsa saklansın bulunur', () => {
  for (const s of ['0500 000 00 00', '05000000000', '+90 500 000 00 00', '0(500) 000-00-00', '0.5.0.0.0.0.0.0.0.0.0', 'sıfır beş yüz sıfır sıfır sıfır sıfır sıfır sıfır sıfır', '0 beş yüz 000 sıfır sıfır 00']) {
    const g = gizliBilgiler(`ara ${s} bekliyorum`);
    assert.ok(g.some((x) => ['telefon', 'sakli'].includes(x.tur)), s);
  }
});

test('IBAN, e-posta ve link bulunur; sıradan sayılar numara sanılmaz', () => {
  assert.equal(gizliBilgiler('ornek@example.com')[0].tur, 'eposta');
  assert.equal(gizliBilgiler('TR00 0000 0000 0000 0000 0000 00')[0].tur, 'iban');
  assert.equal(gizliBilgiler('https://example.com/ilan')[0].tur, 'link');
  for (const s of ['128 GB, 5000 mAh, 2023 model', '200 x 90 x 80 cm', '12.500 TL', 'iki yıl önce üç bin beş yüz liraya aldım', 'WH-1000XM4', 'RTX 3050 4 GB, i5-1135G7']) assert.deepEqual(gizliBilgiler(s), [], s);
});

test('yazım düzelir, doğru sözcüğe dokunulmaz', () => {
  assert.equal(yazimDuzelt('orjinal sarzli kulaklik, hic kullanilmadi'), 'orijinal şarjlı kulaklık, hiç kullanılmadı');
  assert.equal(yazimDuzelt('ORJİNAL kutusu'), 'ORİJİNAL kutusu');
  const dogru = 'Kir tutmaz, on numara değil, ac kapa sorunsuz. Orijinal şarjlı.';
  assert.equal(yazimDuzelt(dogru), dogru);
});

test('bağırma bulunur ve küçülür, model adı bağırma sayılmaz', () => {
  assert.equal(bagiranYerler('ÇOK TEMİZ KULLANILDI ama eski').length, 1);
  for (const s of ['ASUS ROG STRIX RTX 3050', 'Kutu, fatura, LCD, HDMI', 'SAMSUNG GALAXY S23 FE', 'GO27Q24A 27 240 HZ OLED']) assert.deepEqual(bagiranYerler(s), [], s);
  assert.equal(bagirmayiKes('TAŞINDIĞIM İÇİN SATIYORUM'), 'Taşındığım için satıyorum'.replace('T', 't'));
  assert.equal(bagirmayiKes('500 MAH BATARYASI VARDIR AYNI ZAMANDA GARANTISI SÜRÜYOR').toLocaleLowerCase('tr').includes('bataryası vardır aynı zamanda garantisi sürüyor'), true);
});

test('marka, birim ve başlık harfleri', () => {
  assert.equal(adlariDuzelt('iphone 11 pro max 128gb'), 'iPhone 11 Pro Max 128 GB');
  assert.equal(adlariDuzelt('samsung 240hz monitör 3200mhz ram'), 'Samsung 240 Hz monitör 3200 MHz RAM');
  assert.equal(adlariDuzelt('İ5 1245h'), 'i5 1245h');
  assert.equal(baslikHarfi('temiz bisiklet 240 mm'), 'Temiz Bisiklet 240 mm');
});
