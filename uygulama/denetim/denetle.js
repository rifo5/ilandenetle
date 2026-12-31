// İlanı denetler: neyi eksik, neresi güven düşürüyor, puanı kaç.
import { birlestir, bul, sade } from './metin.js';
import { alanlar, cevabiAra, kategoriBul } from './sorular.js';
import { gizliBilgiler } from './gizli.js';
import { baslikZayif } from './taslak.js';
import { KALIPLAR, kaliplariAra } from './kaliplar.js';
import { asilFiyat, fiyatYaz, metindekiFiyatlar, satisFiyatlari } from './fiyat.js';

export const EKSIK_PAY = 60, GUVEN_PAY = 40;

// Aynı ilanda ikisi birden geçerse biri yanlıştır
const VAR_YOK = [
  ['Fatura', /\bfatura(li\b|si? (var|mevcut|duruyor)| var)/, /\bfatura(siz\b|si? (yok|kayip)| yok)/],
  ['Garanti', /\bgaranti(li\b(?! (degil|bitti))|si? (var|suruyor|devam)| var)/, /\bgaranti(siz\b|si? (yok|bitti|bitmis|doldu)| yok)/],
  ['Takas', /\btakas\w* (olur|olabilir|yapilir|yaparim|dusunulur|degerlendir\w*)/, /\btakas\w* (yok|olmaz|yapmam|yapilmaz|dusunmuyorum|dusunulmez|kabul edilmez)/],
  ['Pazarlık', /\bpazarlik\w*( payi)? (var|olur|yapilir|mevcut)/, /\b(pazarlik\w*( payi)? (yok|olmaz)|son fiyat)/],
  ['Kutu', /\bkutu(lu\b|su (var|mevcut|duruyor))/, /\bkutu(suz\b|su (yok|kayip))/],
];
// "Ekranda çizik yok", "başka kusuru yok" bütün ürün için söylenmiş sayılmaz
const KUSURSUZ = /\b(kusursuz|hatasiz|ciziksiz)|(?<!(?:[dt][ae]|baska|disinda|haric|kadar|onemli|buyuk|ciddi),? )(?<!(?:[dt][ae]|baska|disinda|haric) hic(?:bir)? )\b(cizik|kusuru?|sorunu?|hasari?) (falan )?yok/;
const KUSURLU = /(?<!\bhic(?:bir)? )\b(cizi[kg](ler|i|leri)?|catla[kg]i?|kiri[kg]i?|ezi[kg]i?|goc[uk]\w*|arizali|bozuk|calismiyor|leke(si|li|ler)?)\b(?!(?:[^.\n]|\b(?:vb|vs)\.){0,60}\b(yok|degil|olma|olusma|bulunma)\w*)/;
const SIFIR = /\b(hic (kullanilmadi|kullanilmamis|kullanmadim)|kutusu (acilmadi|acilmamis)|sifir kutu\w*|(?<!\d )sifirdir)\b/;
const KULLANILMIS = /\b(\d+|bir|iki|uc|dort|bes) (gun|hafta|ay|yil|sene)\w* (kullan|once al)\w*|\baz kullanil\w*|\b(temiz|ozenli) kullanil\w*/;

function celiskiler(s, kategori, fiyat, aciklama, baslikBoyu) {
  const c = [];
  const ekle = (neden, ...k) => {
    const p = k.map((x) => bul(x, s)[0]).filter(Boolean);
    if (p.length === k.length) c.push({ neden, parcalar: p });
  };
  for (const [ad, v, y] of VAR_YOK) ekle(`${ad} için hem var hem yok gibi yazmışsın.`, v, y);
  ekle('Hem kusursuz diyorsun hem kusur söylüyorsun.', KUSURSUZ, KUSURLU);
  ekle('Hem kullanılmadı diyorsun hem kullanıldı.', SIFIR, KULLANILMIS);
  if (kategori === 'telefon') {
    const gb = bul(/\b(64|128|256|512) ?gb\b/, s);
    const farkli = gb.find((p) => parseInt(s.slice(p.bas), 10) !== parseInt(s.slice(gb[0].bas), 10));
    if (farkli) c.push({ neden: `Bir yerde ${parseInt(s.slice(gb[0].bas), 10)} GB, bir yerde ${parseInt(s.slice(farkli.bas), 10)} GB yazıyor.`, parcalar: [gb[0], farkli] });
  }
  if (fiyat?.tl && !fiyat.temsili) {
    // Birden çok tutar varsa birkaç ürün birlikte satılıyordur
    const t = satisFiyatlari(aciklama), f = t[0];
    if (new Set(t.map((x) => x.tl)).size === 1 && f.tl !== fiyat.tl && f.tl > fiyat.tl * 0.5 && f.tl < fiyat.tl * 2) c.push({ neden: `Fiyat ${fiyat.yazi}, açıklamada ${fiyatYaz(f.tl)} yazıyor.`, parcalar: [{ bas: f.bas + baslikBoyu, son: f.son + baslikBoyu }] });
  }
  return c;
}

function baslikSorunlari(baslik, s, kategori, urunVar) {
  const c = [];
  if (!baslik.trim()) return [{ neden: 'Başlık boş. Alıcı önce başlığı görür.', ceza: 8 }];
  const satilik = bul(/\bsatili[kg]\w*/, s);
  if (satilik.length) c.push({ neden: '"Satılık" yazmana gerek yok, her ilan zaten satılık. Yerine model yaz.', ceza: 2, parcalar: satilik });
  if (baslik.trim().length > 60) c.push({ neden: `Başlık ${baslik.trim().length} harf. Uzun başlığın sonu listede kesilir, 60'ı geçme.`, ceza: 3 });
  const f = metindekiFiyatlar(baslik);
  if (f.length) c.push({ neden: 'Fiyatın kendi yeri var, başlıkta yer kaplamasın.', ceza: 2, parcalar: f });
  if (urunVar && baslikZayif(baslik, kategori) && !urunVar.some((p) => p.bas < baslik.length)) c.push({ neden: 'Modeli açıklamaya yazmışsın ama başlıkta yok. Aramada başlığa bakılır.', ceza: 5 });
  return c;
}

/**
 * ilan: { baslik, aciklama, fiyat, kategori }
 * Dönüş: { bos, kategori, puan, eksikPuan, guvenPuan, eksikler, bilinen, bulgular }
 * bulgular: [{ id, ad, neden, ceza, parcalar: [{ yer, bas, son }] }]
 */
export function denetle({ baslik = '', aciklama = '', fiyat = '', kategori = null }) {
  const metin = `${baslik}\n${aciklama}`;
  const kay = baslik.length + 1;
  const s = sade(metin);
  const bulunan = kategoriBul(s.slice(0, kay - 1), s.slice(kay));
  kategori ??= bulunan ?? 'diger';
  if (!metin.trim()) return { bos: true, kategori, bulunan, puan: null, eksikler: [], bilinen: {}, bulgular: [] };

  const f = asilFiyat(fiyat, aciklama);
  const kaliplar = kaliplariAra(metin, s);
  // Telefon numarasının yazılışındaki "sıfır", linkteki "fatura" da cevap değildir
  const aranan = gizliBilgiler(metin).reduce((t, p) => t.slice(0, p.bas) + ' '.repeat(p.son - p.bas) + t.slice(p.son), s);
  const bilinen = {}, eksikler = [];
  let toplam = 0, eksik = 0;
  for (const a of alanlar(kategori)) {
    toplam += a.onem;
    const p = cevabiAra(a, aranan);
    if (p.length) bilinen[a.id] = birlestir(p);
    else { eksikler.push(a); eksik += a.onem; }
  }
  toplam += 3;
  if (!f?.tl || f.temsili) eksik += 3;

  const yerlestir = (p) => (p.bas >= kay ? { yer: 'aciklama', bas: p.bas - kay, son: p.son - kay } : { yer: 'baslik', bas: p.bas, son: Math.min(p.son, kay - 1) });
  const bulgular = [];
  for (const k of KALIPLAR) {
    const p = kaliplar.get(k.id) ?? [];
    if (p.length < (k.enAz ?? 1)) continue;
    // İkinci tekrardan sonrası cezayı biraz artırır, sınırsız büyütmez
    const ceza = Math.min(k.ceza * 1.5, k.ceza + p.length - (k.enAz ?? 1));
    bulgular.push({ id: k.id, ad: k.ad, neden: k.neden, ceza, parcalar: p.map(yerlestir) });
  }
  for (const c of celiskiler(s, kategori, f, aciklama, kay)) bulgular.unshift({ id: 'celiski', ad: 'Kendisiyle çelişiyor', neden: `${c.neden} Hangisi doğruysa öbürünü sil.`, ceza: 10, parcalar: c.parcalar.map(yerlestir) });
  if (f?.temsili) bulgular.push({ id: 'fiyat', ad: 'Fiyat gerçek durmuyor', neden: f.not, ceza: 8, parcalar: [] });
  else if (f?.metinden) bulgular.push({ id: 'fiyat', ad: 'Fiyat açıklamanın içinde', neden: 'Fiyatı kendi yerine yaz. Alıcı fiyata göre arar, açıklamaya bakmaz.', ceza: 3, parcalar: satisFiyatlari(aciklama).map((p) => ({ yer: 'aciklama', bas: p.bas, son: p.son })) });
  else if (f?.not) bulgular.push({ id: 'fiyat', ad: 'Fiyatın yazılışı garip', neden: `${f.not} Doğrusu: ${f.yazi}`, ceza: 3, parcalar: [] });
  for (const b of baslikSorunlari(baslik, s.slice(0, kay - 1), kategori, bilinen.urun)) bulgular.push({ id: 'baslik', ad: 'Başlık', parcalar: [], ...b, ...(b.parcalar && { parcalar: b.parcalar.map(yerlestir) }) });

  const sozcuk = aciklama.match(/\p{L}+/gu)?.length ?? 0;
  if (sozcuk < 12) bulgular.push({ id: 'kisa', ad: 'Açıklama çok kısa', neden: `${sozcuk ? `Yalnızca ${sozcuk} sözcük var.` : 'Açıklama boş.'} Alıcı her şeyi sormak zorunda kalır.`, ceza: 8, parcalar: [] });
  const muglak = bul(/\b(ter|cok |gayet )?temiz(dir)?\b|\b(sorunsuz|problemsiz|bakimli)\w*|\b(gayet |cok )?iyi durumda\w*|\baz kullanilmis\b/, s);
  if (muglak.length && !bilinen.kusur) bulgular.push({ id: 'muglak', ad: 'Ne demek istediği belli değil', neden: '"Temiz" herkese göre değişir. Çiziği, kırığı var mı, onu yaz.', ceza: 3, parcalar: muglak.map(yerlestir) });
  if (aciklama.length > 400 && !aciklama.trim().includes('\n')) bulgular.push({ id: 'duvar', ad: 'Tek parça uzun yazı', neden: 'Satır arası olmayan uzun metni telefonda kimse sonuna kadar okumaz.', ceza: 4, parcalar: [] });

  const eksikPuan = Math.round((EKSIK_PAY * eksik) / toplam);
  const guvenPuan = Math.round(Math.min(GUVEN_PAY, bulgular.reduce((n, b) => n + b.ceza, 0)));
  return { bos: false, kategori, bulunan, fiyat: f, puan: 100 - eksikPuan - guvenPuan, eksikPuan, guvenPuan, eksikler, bilinen, bulgular };
}
