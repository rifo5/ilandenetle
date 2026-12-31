// Fiyatın yazılışını düzeltir. Fiyatın yüksek mi düşük mü olduğuna karışmaz.
import { sade } from './metin.js';
import { sayiDegeri, sayiSozleri } from './sayi.js';

const EN_COK = 100_000_000;
const TEMSILI = /^(1+|1?2345?6?7?8?9?|123|9{4,}|0+)$/;

export const fiyatYaz = (n) => `${n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} TL`;

const hata = (mesaj) => ({ tl: null, hata: mesaj });

/** { tl, yazi, not } ya da { tl: null, hata }. Boş bırakılmışsa null. */
export function fiyatOku(girdi) {
  const ham = girdi.trim();
  if (!ham) return null;
  let s = sade(ham).replace(/\s+/g, ' ');
  if (/[$€£]|\b(dolar|euro|avro|usd|eur|gbp|sterlin)\b/.test(s)) return hata('Fiyatı TL olarak yaz.');
  s = s.replace(/₺|\b(tl|try|lira(dir|ya)?|turk lirasi)\b/g, ' ').replace(/(\d)(tl|lira)\b/g, '$1 ').replace(/,-|\.-/g, ' ').trim();
  if (/^-/.test(s)) return hata('Fiyat eksi olamaz.');

  let tl = null, not = '';
  let m;
  if (/^[a-z ]+$/.test(s)) {
    const sozler = s.split(' ').map(sayiSozleri);
    if (sozler.length && sozler.every(Boolean)) tl = sayiDegeri(sozler.flat());
    if (tl) not = 'Yazıyla yazılan fiyatı alıcı bir bakışta okuyamaz.';
  } else if ((m = s.match(/^(\d{1,3}(?:[.,]\d{1,2})?) ?(?:bin|b|k)(?: ?(\d{1,3}))?$/))) {
    tl = Math.round(Number(m[1].replace(',', '.')) * 1000) + Number(m[2] ?? 0);
    not = 'Kısaltma yerine tam rakamı yaz.';
  } else if ((m = s.match(/^\d+$/))) {
    tl = Number(s);
  } else if ((m = s.match(/^(\d{1,3}(?:[. ]\d{3})+)(?:,(\d{2}))?$/))) {
    tl = Number(m[1].replace(/[. ]/g, '') + '.' + (m[2] ?? 0));
  } else if ((m = s.match(/^(\d{1,3}(?:,\d{3})+)(?:\.(\d{2}))?$/))) {
    tl = Number(m[1].replace(/,/g, '') + '.' + (m[2] ?? 0));
    not = 'Türkçede virgül kuruşu ayırır. Binler için nokta koy.';
  } else if ((m = s.match(/^(\d{4,}),(\d{2})$/))) {
    tl = Number(`${m[1]}.${m[2]}`);
  } else if ((m = s.match(/^(\d{1,3})[.,](\d{1,2})$/))) {
    const n = Number(m[1] + m[2].padEnd(3, '0'));
    return hata(`${ham} belirsiz: ${fiyatYaz(Number(`${m[1]}.${m[2]}`))} mi, ${fiyatYaz(n)} mi? Tam rakamı yaz.`);
  } else if (/^\d[\d., ]*\d$/.test(s)) {
    tl = Number(s.replace(/\D/g, ''));
    not = 'Noktalar yanlış yerdeydi.';
  }

  if (tl === null || Number.isNaN(tl)) return hata('Fiyatı rakamla yaz. Örnek: 12.500');
  if (tl <= 0) return hata('Fiyat sıfırdan büyük olmalı.');
  if (tl > EN_COK) return hata('Bu fiyat çok yüksek. Fazladan sıfır yazmış olabilirsin.');
  const yazi = fiyatYaz(tl);
  if (TEMSILI.test(String(tl)) && (tl < 10 || tl > 99)) {
    return { tl, yazi, temsili: true, not: 'Bu fiyat gerçek durmuyor. Fiyata göre arayan alıcı ilanını hiç görmez.' };
  }
  return { tl, yazi, not };
}

/** Metinde satış fiyatı olan tutar. "Sıfırı 40.000 TL", "faturası 30.000 TL" başka fiyatlardır, sayılmaz. */
export function satisFiyatlari(metin) {
  const s = sade(metin);
  return metindekiFiyatlar(metin).filter((x) => !/(sifir|yeni|magaza|piyasa|fatura|aldim|alindi|almistim|etiket|taksit|kargo|nakliye|masraf|ustune|ekle|liste|site|internet|deger\w*)\w*(?:[^.\n]|\.(?=\d)){0,40}$/.test(s.slice(0, x.bas))
    && !/^['’]?(ye|ya|den|dan)? ?(aldim|almistim|alindi|masraf|kargo|ustune|fark|indirim)/.test(s.slice(x.son)));
}

/** Fiyat kutusu boşsa ve açıklamada tek bir satış fiyatı varsa onu kullanır. */
export function asilFiyat(fiyat, aciklama) {
  const f = fiyatOku(fiyat);
  if (f) return f;
  const t = satisFiyatlari(aciklama);
  return t.length && t.every((x) => x.tl === t[0].tl) ? { tl: t[0].tl, yazi: fiyatYaz(t[0].tl), not: '', metinden: true } : null;
}

/** Metnin içinde geçen TL tutarları. */
export function metindekiFiyatlar(metin) {
  const s = sade(metin);
  const c = [];
  for (const m of s.matchAll(/(?<![\d.,])(\d[\d.,]*(?: ?bin)?(?: \d{3})?) ?(?:(?:tl|lira)\b|₺)|₺ ?(\d[\d.,]*)/g)) {
    const f = fiyatOku((m[1] ?? m[2]).replace(/[.,]$/, ''));
    if (f?.tl) c.push({ tl: f.tl, bas: m.index, son: m.index + m[0].length });
  }
  return c;
}
