import test from 'node:test';
import assert from 'node:assert/strict';
import { taslakYaz } from '../uygulama/denetim/taslak.js';
import { denetle } from '../uygulama/denetim/denetle.js';
import { KATEGORILER, alanlar } from '../uygulama/denetim/sorular.js';
import { ORNEKLER } from '../uygulama/ornekler.js';
import { duzelt } from '../uygulama/depo.js';

const tel = ORNEKLER[0];

test('kötü ilanın temizi: sözler çıkar, bilgi kalır', () => {
  const t = taslakYaz(tel);
  assert.equal(t.baslik, 'iPhone 11, 128 GB, faturalı');
  assert.equal(t.fiyat, '14.500 TL');
  assert.doesNotMatch(t.metin, /sıfır|ölücü|son fiyat|!|ararsan|dedim|pazarlık/i);
  assert.match(t.metin, /Kutusu faturası var\./);
  assert.match(t.metin, /Takas olmaz\./);
  assert.match(t.metin, /Fiyat sabit\./);
});

test('sağdaki puan soldakinden yüksektir, güven cezası kalmaz', () => {
  for (const x of ORNEKLER) {
    const t = taslakYaz(x), e = denetle(x), y = denetle({ baslik: t.baslik, aciklama: t.metin, fiyat: t.fiyat, kategori: x.kategori });
    assert.ok(y.puan > e.puan + 15, `${x.ad} ${e.puan} -> ${y.puan}`);
    assert.ok(y.guvenPuan <= 3, `${x.ad}: ${y.bulgular.map((b) => b.id)}`);
  }
});

test('hiçbir bilgi uydurulmaz: taslaktaki her sözcük ilanda ya da cevapta var', () => {
  const EK = new Set('fiyat sabit diğer bilgiler özellikleri durumu yanında verilenler garanti ve fatura teslimat takas gb tl jant faturalı salcano bisiklet çekyat'.split(' '));
  const kok = (s) => new Set(s.toLocaleLowerCase('tr').match(/[\p{L}\d]+/gu));
  for (const x of ORNEKLER) {
    const t = taslakYaz(x), var1 = kok(`${x.baslik} ${x.aciklama} ${x.fiyat} 128 11 14.500 6.500 3.500 iphone faturası`);
    for (const s of kok(`${t.baslik}\n${t.metin}`)) assert.ok(var1.has(s) || EK.has(s), `${x.ad}: "${s}" nereden geldi?`);
  }
});

test('bütün sorular cevaplanınca ilan ASILIR ve soru kalmaz', () => {
  for (const kategori of Object.keys(KATEGORILER)) {
    const cevaplar = Object.fromEntries(alanlar(kategori).map((a) => [a.id, a.coklu ? { secim: [a.parcalar[0]], ek: '' } : a.yaz ? { secim: 'yaz', ek: a.yaz.sayi ? String(Math.max(a.yaz.min, Math.min(a.yaz.max, 21))) : a.yaz.ornek } : { secim: 0, ek: a.secenek[0][2]?.ornek ?? '' }]));
    const t = taslakYaz({ baslik: '', aciklama: '', fiyat: '5000', kategori, cevaplar });
    const d = denetle({ baslik: t.baslik || 'Ahşap kitaplık 80x200', aciklama: t.metin, fiyat: t.fiyat, kategori });
    assert.deepEqual(d.eksikler.map((a) => a.id), [], kategori);
    assert.ok(d.puan >= 90, `${kategori} ${d.puan} ${d.bulgular.map((b) => b.id)}`);
  }
});

test('cevap kendi bölümüne yazılır, sorusu satırda durur', () => {
  const t = taslakYaz({ baslik: 'Samsung A52', aciklama: 'Temiz telefon', fiyat: '5000', kategori: 'telefon', cevaplar: { garanti: { secim: 1 }, pil: { secim: 'yaz', ek: '86' }, fatura: { gec: true } } });
  assert.deepEqual(t.bolumler.find((b) => b.grup === 'belge').satirlar, [{ grup: 'belge', metin: 'Garantisi bitti.', soru: 'garanti' }]);
  assert.match(t.metin, /Durumu:\n- Pil sağlığı %86\./);
  assert.doesNotMatch(t.metin, /aturası/);
});

test('satır satır yazılmış ilanın düzeni bozulmaz', () => {
  const aciklama = 'İşlemci: Ryzen 5 3600\nEkran kartı: RTX 3050\n\nRAM: 16 GB DDR4\nSSD: 512 GB\nKasada küçük bir çizik var.';
  const t = taslakYaz({ baslik: 'Oyuncu bilgisayarı', aciklama, fiyat: '20000', kategori: 'bilgisayar', cevaplar: { garanti: { secim: 2 } } });
  assert.equal(t.metin, `${aciklama}\n\nDiğer bilgiler:\n- Garantisi yok.`);
});

test('geri koyunca söz yerine döner, yeniden çıkınca gider', () => {
  const x = { baslik: 'Samsung A52', aciklama: 'Kutusu var. Acil satılık. Çizik yok.', fiyat: '5000', kategori: 'telefon' };
  const t = taslakYaz(x);
  assert.equal(t.cikanlar.length, 1);
  assert.doesNotMatch(t.metin, /Acil/i);
  const g = taslakYaz({ ...x, geriKoy: [t.cikanlar[0].anahtar] });
  assert.match(g.metin, /Acil satılık/);
  assert.equal(g.cikanlar.length, 0);
});

test('başlık: ürünün adı korunur, 60 harfi geçmez, model metinden alınır', () => {
  const b = (baslik, aciklama, kategori) => taslakYaz({ baslik, aciklama, fiyat: '100', kategori }).baslik;
  assert.equal(b('ÇEKYAT SATILIK ACİL', '', 'mobilya'), 'Çekyat');
  assert.equal(b('satılık bisiklet', 'salcano 26 jant bisikletimi satıyorum', 'bisiklet'), 'Salcano Bisiklet, 26 jant');
  assert.equal(b('satılık telefon', 'samsung a52 128 gb', 'telefon'), 'Samsung A52, 128 GB');
  assert.equal(b('telefon', 'samsung şarj aleti veriyorum', 'telefon'), 'Telefon');
  assert.equal(b('ACİL SATILIK', 'temiz koltuk', 'mobilya'), 'Koltuk');
  const uzun = b('Lenovo IdeaPad 3 15ITL6 temiz dizüstü bilgisayar', '8 GB RAM 512 GB SSD, faturası var, garantisi devam ediyor', 'bilgisayar');
  assert.ok(uzun.length <= 60, uzun);
});

test('fiyat yalnız tek başınaysa açıklamadan çıkar', () => {
  const m = (aciklama) => taslakYaz({ baslik: 'Çekyat', aciklama, fiyat: '3500', kategori: 'mobilya' }).metin;
  assert.doesNotMatch(m('Çekyat temiz. Fiyatı 3500 TL. Takas olmaz.'), /3\.?500/);
  assert.match(m("Yenisi 9000 TL olan çekyatı 3500 TL'ye satıyorum."), /9000 TL olan çekyatı 3500 TL'ye satıyorum/);
});

test('ilan metni HTML ve garip girdilerle de çökmez', () => {
  for (const s of ['<img src=x onerror=alert(1)>', '$& $1 $$', '\u0001\u0001', '\r\n\r\n', '((((', 'a\tb', '📱'.repeat(50), '- \n- \n-']) {
    const t = taslakYaz({ baslik: s, aciklama: s, fiyat: s, kategori: 'diger' });
    assert.equal(typeof t.metin, 'string');
    assert.doesNotMatch(t.metin + t.baslik, /\u0001|undefined|null|NaN/, s);
  }
  assert.match(taslakYaz({ aciklama: 'Kutusu var. $& $1 yazıyor üstünde.', kategori: 'diger' }).metin, /\$& \$1 yazıyor/);
});

test('bozuk kayıt sayfayı düşürmez', () => {
  for (const x of [null, 5, 'a', [], {}, { id: 3 }]) assert.equal(duzelt(x), null);
  const d = duzelt({ id: 'a', baslik: 5, cevaplar: { kusur: null, pil: { secim: 'yaz', ek: '80' } }, geriKoy: [1, 'x'], elle: 'olmaz' });
  assert.deepEqual(d, { id: 'a', tarih: 0, kategori: null, baslik: '', fiyat: '', aciklama: '', cevaplar: { pil: { secim: 'yaz', ek: '80' } }, elle: null, geriKoy: ['x'], foto: [] });
});
