// İlana yazılmaması gereken bilgiler: telefon (rakamla, harfle, yazıyla), IBAN, kimlik, IMEI, e-posta, adres çubuğu linki.
import { kesisir, sade } from './metin.js';
import { rakamDizisi, sayiSozleri } from './sayi.js';

const CEP = /^(90|0)?5\d{9}$/;
const EN_COK_SOZ = 16;       // en uzun okunuşu: doksan beş yüz otuz iki yüz yirmi üç kırk beş altmış yedi
const rakamla = (s) => s.replace(/o/g, '0').replace(/[il]/g, '1');

function rakamliTelefon(s) {
  // 0532..., 0 5 3 2, O532 (harf O), 0️⃣5️⃣, +90 (532): araya en çok üç işaret girebilir
  const r = /(?<![0-9a-z])(?:\+?9[^0-9a-z]{0,2}0[^0-9a-z]{0,3})?(?:[0o][^0-9a-z]{0,3})?5(?:[^0-9a-z\n]{0,3}[0-9oil]){9}(?![0-9])/g;
  const c = [];
  for (const m of s.matchAll(r)) {
    const govde = m[0];
    if ((govde.match(/\d/g) ?? []).length < 7) continue;
    if (!CEP.test(rakamla(govde).replace(/\D/g, ''))) continue;
    const sakli = /[oil]/.test(govde) || /(?:\d[^0-9a-z]{1,3}){7}/.test(govde);
    c.push({ bas: m.index, son: m.index + govde.length, tur: sakli ? 'sakli' : 'telefon' });
  }
  // Sabit hat ve 0850: yalnızca baştaki sıfırla birlikte
  for (const m of s.matchAll(/(?<![0-9a-z.,])0[ (]{0,2}(?:[234]\d\d|850)[ )-]{0,3}\d{3}[ -]?\d{2}[ -]?\d{2}(?!\d)/g)) {
    c.push({ bas: m.index, son: m.index + m[0].length, tur: 'telefon' });
  }
  return c;
}

function yaziylaTelefon(s) {
  const c = [];
  let dizi = [];
  const kapat = () => {
    // Başa ya da sona ilgisiz bir sayı yapışmış olabilir: "iki beş yüz otuz iki ..."
    ara: for (let i = 0; i < dizi.length; i++) {
      for (let j = Math.min(dizi.length, i + EN_COK_SOZ); j > i; j--) {
        const p = dizi.slice(i, j);
        const yazi = p.filter((x) => x.yazi).reduce((n, x) => n + x.sozler.length, 0);
        if (yazi < 3) break;
        if (CEP.test(rakamDizisi(p.flatMap((x) => x.sozler)))) {
          c.push({ bas: p[0].bas, son: p.at(-1).son, tur: 'sakli' });
          i = j - 1;             // aynı satırda ikinci bir numara olabilir
          continue ara;
        }
      }
    }
    dizi = [];
  };
  let onceki = 0;
  for (const m of s.matchAll(/[a-z]+|\d+/g)) {
    const rakam = /\d/.test(m[0]);
    const sozler = rakam ? [m[0]] : sayiSozleri(m[0]);
    if (dizi.length && !/^[^\n]{0,3}$/.test(s.slice(onceki, m.index))) kapat();
    if (sozler && !sozler.includes('bin')) dizi.push({ bas: m.index, son: m.index + m[0].length, sozler, yazi: !rakam });
    else kapat();
    onceki = m.index + m[0].length;
  }
  kapat();
  return c;
}

export function kimlikNoMu(s) {
  if (!/^[1-9]\d{10}$/.test(s)) return false;
  const d = [...s].map(Number);
  const tek = d[0] + d[2] + d[4] + d[6] + d[8], cift = d[1] + d[3] + d[5] + d[7];
  return (((tek * 7 - cift) % 10) + 10) % 10 === d[9] && d.slice(0, 10).reduce((a, b) => a + b, 0) % 10 === d[10];
}

export function imeiMi(s) {
  if (!/^\d{15}$/.test(s) || /^(\d)\1+$/.test(s)) return false;
  const t = [...s].reduce((n, h, i) => { const x = Number(h) * (i % 2 ? 2 : 1); return n + (x > 9 ? x - 9 : x); }, 0);
  return t % 10 === 0;
}

/** [{ bas, son, tur }]: telefon, sakli, iban, kimlik, imei, eposta, link */
export function gizliBilgiler(metin) {
  const s = sade(metin);
  const c = [];
  const ekle = (r, tur, kosul) => {
    for (const m of s.matchAll(r)) {
      if (kosul && !kosul(m[0].replace(/\D/g, ''))) continue;
      c.push({ bas: m.index, son: m.index + m[0].length, tur });
    }
  };
  ekle(/\btr ?\d{2}(?: ?\d{4}){5} ?\d{2}\b/g, 'iban');
  ekle(/(?<!\d)\d{6}[ -]?\d{2}[ -]?\d{6}[ -]?\d(?!\d)/g, 'imei', imeiMi);
  ekle(/(?<!\d)[1-9]\d{10}(?!\d)/g, 'kimlik', kimlikNoMu);
  ekle(/(?<![a-z0-9._+-])[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/g, 'eposta');
  // "incehesap.com üzerinden aldım" link değil, nereden alındığıdır
  ekle(/https?:\/\/\S+|\bwww\.\S+|\b[a-z0-9-]+\.(?:com|net|org)(?:\.tr)?(?:\/\S*)?(?!'?[dt][ae]n\b| (?:uzerinden|sitesinden|adresinden)\b)(?![\w.])/g, 'link');
  for (const p of [...rakamliTelefon(s), ...yaziylaTelefon(s)]) if (!c.some((x) => kesisir(x, p))) c.push(p);
  return c.sort((a, b) => a.bas - b.bas);
}
