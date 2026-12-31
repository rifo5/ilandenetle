import test from 'node:test';
import assert from 'node:assert/strict';
import { denetle } from '../uygulama/denetim/denetle.js';
import { GRUPLAR, KATEGORILER, alanlar, cevabiAra, cevapCumlesi, kategoriBul } from '../uygulama/denetim/sorular.js';
import { KALIPLAR } from '../uygulama/denetim/kaliplar.js';
import { sade } from '../uygulama/denetim/metin.js';
import { fotoSirasi } from '../uygulama/fotograf.js';

const bulgu = (aciklama, ek = {}) => denetle({ baslik: 'Samsung Galaxy A52', fiyat: '5000', aciklama, kategori: 'telefon', ...ek }).bulgular.map((b) => b.id);

test('boş ilanda puan yok, tek harfte bile çökmez', () => {
  assert.equal(denetle({}).puan, null);
  assert.equal(denetle({ aciklama: ' \n ' }).bos, true);
  for (const s of ['a', '!', '0', '📱', '\u0000']) assert.ok(denetle({ aciklama: s }).puan >= 0, s);
});

test('her kalıp kendi örneğinde yakalanır', () => {
  const ORNEK = {
    acil: 'Acil satılık telefon', azar: 'Ciddi alıcılar yazsın, ölücüler uzak dursun', pazarlik: 'Son fiyat 5000, pazarlık yok, son fiyat', kapora: 'Kapora atana ayırırım',
    telefon: '0500 000 00 00 arayın', yonlendir: 'WhatsApp üzerinden yazın', kisisel: 'Hesap TR00 0000 0000 0000 0000 0000 00', fiyatgizli: 'Fiyat için arayın', abarti: 'Sıfır ayarında, kaçırmayın',
    yemin: 'Vallahi sorunsuz, güvenilir satıcı', buyuk: 'ÇOK TEMİZ KULLANILDI HİÇ DÜŞMEDİ', unlem: 'Telefon çok iyi!!!', emoji: '📱📱🔥🔥 telefon', yazim: 'orjinal şarj aleti var',
  };
  assert.deepEqual(Object.keys(ORNEK).sort(), KALIPLAR.map((k) => k.id).sort());
  for (const [id, m] of Object.entries(ORNEK)) assert.ok(bulgu(m).includes(id), id);
});

test('olağan ilan boşuna uyarılmaz', () => {
  const m = `Telefonu iki yıl önce aldım, yenisine geçtiğim için satıyorum. Pazarlık yok.
Ekranında çizik yok, kasanın sol alt köşesinde 1 cm çizik var. Pil sağlığı %86.
Kutusu ve faturası duruyor, garantisi Mart ayında bitti. Takas düşünmüyorum, kargo alıcıya ait. Kadıköy'den elden verebilirim.`;
  assert.deepEqual(bulgu(m), []);
  assert.deepEqual(bulgu('Acil durum numaraları kayıtlı değil, telefon sıfırlandı ve kutusuna kondu, kullanmaya hazır hâlde duruyor şu an.'), []);
});

test('kendisiyle çelişen ilan yakalanır', () => {
  for (const m of ['Faturası var. Faturası yok.', 'Hiç kullanılmadı, 2 yıl kullanıldı', '128 GB telefon, hafızası 256 GB', 'Kusursuz ama arka cam çatlak', 'Garantili, garantisi bitti']) assert.ok(bulgu(m).includes('celiski'), m);
  for (const m of ['Ekranda çizik yok, arkada çizik var', 'Garantisi devam ediyor, garantili', 'Takas olur, pazarlık olmaz']) assert.ok(!bulgu(m).includes('celiski'), m);
});

test('fiyat kutusu boşken açıklamadaki fiyat kullanılır, 1 TL gerçek sayılmaz', () => {
  const d = denetle({ baslik: 'Çekyat', aciklama: 'Fiyatı 3500 TL', kategori: 'mobilya' });
  assert.equal(d.fiyat.tl, 3500);
  assert.ok(d.bulgular.some((b) => b.id === 'fiyat'));
  assert.ok(bulgu('Temiz telefon', { fiyat: '1' }).includes('fiyat'));
});

test('işaretlenen her yer metnin içindedir ve doğru alanı gösterir', () => {
  const ilan = { baslik: 'ACİL SATILIK İPHONE 11!!!', aciklama: 'ÇOK TEMİZ!!! son fiyat, pazarlık yok\n0500 000 00 00', fiyat: '100', kategori: 'telefon' };
  for (const b of denetle(ilan).bulgular) for (const p of b.parcalar) assert.ok(p.bas >= 0 && p.son > p.bas && p.son <= ilan[p.yer].length, `${b.id} ${JSON.stringify(p)}`);
  const tel = denetle(ilan).bulgular.find((b) => b.id === 'telefon').parcalar[0];
  assert.equal(ilan.aciklama.slice(tel.bas, tel.son), '0500 000 00 00');
});

test('puan 0-100 arasında, cezalar tavanı aşmaz', () => {
  const d = denetle({ baslik: 'ACİL!!! KAÇIRMAYIN SATILIK', fiyat: '1', kategori: 'telefon', aciklama: 'ACİL SATILIK!!! son fiyat son fiyat pazarlık yok ölücüler yazmasın kapora atana 0500 000 00 00 whatsapp orjinal vallahi 📱📱📱📱📱' });
  assert.equal(d.guvenPuan, 40);
  assert.ok(d.puan >= 0 && d.puan <= 20, String(d.puan));
});

test('kategori yazıdan bulunur', () => {
  for (const [b, k] of [['iPhone 11 128 GB', 'telefon'], ['Lenovo IdeaPad laptop', 'bilgisayar'], ['PS4 Slim 2 kol', 'konsol'], ['Sony kulaklık', 'elektronik'], ['Bianchi bisiklet 26 jant', 'bisiklet'], ['Arçelik buzdolabı', 'beyazesya'],
    ['Üçlü koltuk', 'mobilya'], ['Bilgisayar masası', 'mobilya'], ['Kışlık mont L beden', 'giyim'], ['TYT soru bankası', 'kitap'], ['Biostar B650MT AM5 DDR5', 'elektronik'], ['Şemsiye', null]]) assert.equal(kategoriBul(sade(b), ''), k, b);
});

test('her kategori eksiksiz tanımlı', () => {
  for (const [id, k] of Object.entries(KATEGORILER)) {
    assert.ok(k.ad && fotoSirasi(id).length >= 5, id);
    for (const a of alanlar(id)) {
      assert.ok(a.soru && a.ad && a.neden && a.onem >= 1 && a.onem <= 3 && a.grup in GRUPLAR, `${id}.${a.id}`);
      assert.ok(a.secenek || a.yaz || a.coklu, `${id}.${a.id} cevaplanamıyor`);
      assert.ok(a.soru.length <= 24, `${a.soru} şeride sığmaz`);
    }
  }
});

// Cevap ilana yazılınca soru bir daha sorulmamalı: bütün kategorilerin bütün seçenekleri tek tek denenir
test('her cevabın cümlesi kendi sorusunun cevabı sayılır', () => {
  let n = 0;
  for (const id of Object.keys(KATEGORILER)) {
    for (const a of alanlar(id)) {
      const cevaplar = [];
      a.secenek?.forEach(([, , g], i) => { cevaplar.push({ secim: i, ek: g ? g.ornek || '5' : '' }); if (g?.zorunsuz) cevaplar.push({ secim: i, ek: '' }); });
      if (a.yaz) cevaplar.push({ secim: 'yaz', ek: a.yaz.sayi ? String(Math.min(a.yaz.max, Math.max(a.yaz.min, 21))) : a.yaz.ornek });
      if (a.coklu) cevaplar.push({ secim: a.parcalar, ek: '' }, { secim: [a.parcalar[0]], ek: 'kılıf' }, { secim: 'hicbiri' });
      for (const c of cevaplar) {
        const { cumle, hata } = cevapCumlesi(a, c);
        assert.ok(!hata && cumle, `${id}.${a.id} ${JSON.stringify(c)} ${hata}`);
        assert.match(cumle, /^[\p{Lu}\d%].*[.!?]$/u, cumle);
        assert.ok(cevabiAra(a, sade(cumle)).length, `${id}.${a.id}: "${cumle}" tanınmadı`);
        n++;
      }
    }
  }
  assert.ok(n > 300, String(n));
});

test('yanlış cevap kabul edilmez', () => {
  const pil = alanlar('telefon').find((a) => a.id === 'pil'), kutu = alanlar('telefon').find((a) => a.id === 'kutu'), kusur = alanlar('telefon').find((a) => a.id === 'kusur');
  for (const ek of ['', '0', '101', 'iyi', '-5', '8a']) assert.ok(cevapCumlesi(pil, { secim: 'yaz', ek }).hata, ek);
  assert.equal(cevapCumlesi(pil, { secim: 'yaz', ek: ' %86 ' }).cumle, 'Pil sağlığı %86.');
  assert.ok(cevapCumlesi(kutu, { secim: [], ek: '' }).hata);
  assert.ok(cevapCumlesi(kusur, { secim: 1, ek: '  ' }).hata);
  assert.ok(cevapCumlesi(kusur, { secim: 99 }).hata);
  assert.equal(cevapCumlesi(kusur, { gec: true }).cumle, '');
});

test('uzun ve kötü niyetli metin sayfayı kilitlemez', () => {
  for (const s of ['1 '.repeat(5000), 'a'.repeat(20000), '!'.repeat(20000), 'sıfır beş yüz '.repeat(1400), 'son fiyat pazarlık yok '.repeat(900), 'SATILIK '.repeat(2500), '@.'.repeat(10000)]) {
    const t = performance.now();
    denetle({ baslik: 'x', aciklama: s });
    assert.ok(performance.now() - t < 1500, `${s.slice(0, 20)} ${Math.round(performance.now() - t)} ms`);
  }
});
