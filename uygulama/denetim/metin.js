// Yazıyı aramaya uygun hâle getirir. Uzunluk hiç değişmez: sade metindeki yer, asıl metindeki yerin aynısıdır.

const HARF = {
  ı: 'i', İ: 'i', I: 'i', ş: 's', Ş: 's', ğ: 'g', Ğ: 'g', ç: 'c', Ç: 'c', ö: 'o', Ö: 'o', ü: 'u', Ü: 'u',
  â: 'a', Â: 'a', î: 'i', Î: 'i', û: 'u', Û: 'u', '’': "'", '‘': "'", '`': "'", '´': "'", '“': '"', '”': '"', '\u00a0': ' ',
};

export function sade(metin) {
  let s = '';
  for (let i = 0; i < metin.length; i++) {
    const h = metin[i];
    s += HARF[h] ?? (h >= 'A' && h <= 'Z' ? h.toLowerCase() : h);
  }
  return s;
}

/** Kalıbın geçtiği yerler. Metin önceden sadeleştirilmiş olmalı. */
export function bul(kalip, sadeMetin) {
  const r = kalip.global ? kalip : new RegExp(kalip.source, kalip.flags + 'g');
  return Array.from(sadeMetin.matchAll(r), (m) => ({ bas: m.index, son: m.index + m[0].length })).filter((p) => p.son > p.bas);
}

export const kesisir = (a, b) => a.bas < b.son && b.bas < a.son;

/** Üst üste binen parçaları tek parça yapar, sıraya dizer. */
export function birlestir(parcalar) {
  const c = [];
  for (const p of [...parcalar].sort((a, b) => a.bas - b.bas || b.son - a.son)) {
    const o = c.at(-1);
    if (o && p.bas < o.son) o.son = Math.max(o.son, p.son);
    else c.push({ ...p });
  }
  return c;
}

export const kucuk = (s) => s.toLocaleLowerCase('tr');
export const buyuk = (s) => s.toLocaleUpperCase('tr');
/** İlk harfi büyütür. iPhone, iPad, i5 gibi adlara dokunmaz. */
export const basHarf = (s) => (/^\W*i(?:P(?:hone|ad)|Cloud|[3579](?:\b|\d{3}))/.test(s) ? s : s.replace(/^([^\p{L}\p{N}]*)(\p{L})/u, (_, o, h) => o + buyuk(h)));

/** ["a","b","c"] -> "a, b ve c" */
export const sirala = (d) => (d.length < 2 ? d.join('') : `${d.slice(0, -1).join(', ')} ve ${d.at(-1)}`);
