// Yazıyla yazılmış sayılar: "beş yüz otuz iki" -> "532". Hem saklanmış telefon numarası hem fiyat için.

const BIRLER = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 };
const ONLAR = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
const HEPSI = [...Object.keys(BIRLER), ...Object.keys(ONLAR), 'yuz', 'bin'].sort((a, b) => b.length - a.length);

/** "besyuzotuziki" -> ["bes","yuz","otuz","iki"]. İçinde sayı olmayan bir şey kalırsa null. */
export function sayiSozleri(sozcuk) {
  const c = [];
  while (sozcuk) {
    const s = HEPSI.find((x) => sozcuk.startsWith(x));
    if (!s) return null;
    c.push(s);
    sozcuk = sozcuk.slice(s.length);
  }
  return c.length ? c : null;
}

/** Peş peşe okunan sayıları rakam dizisine çevirir: ["sifir","bes","yuz","otuz","iki"] -> "0532" */
export function rakamDizisi(sozler) {
  let s = '';
  for (let i = 0; i < sozler.length;) {
    if (/^\d+$/.test(sozler[i])) { s += sozler[i++]; continue; }
    let n = 0, yuzlu = false;
    if (sozler[i] === 'yuz') { n = 100; yuzlu = true; i++; }
    else if (sozler[i + 1] === 'yuz' && BIRLER[sozler[i]] > 1) { n = BIRLER[sozler[i]] * 100; yuzlu = true; i += 2; }
    let onlu = false;
    if (sozler[i] in ONLAR) { n += ONLAR[sozler[i++]]; onlu = true; }
    if (sozler[i] in BIRLER && ((!yuzlu && !onlu) || BIRLER[sozler[i]] > 0)) n += BIRLER[sozler[i++]];
    else if (!yuzlu && !onlu) { i++; continue; }
    s += n;
  }
  return s;
}

/** ["on","iki","bin","bes","yuz"] -> 12500 */
export function sayiDegeri(sozler) {
  let toplam = 0, n = 0;
  for (const s of sozler) {
    if (s in BIRLER) n += BIRLER[s];
    else if (s in ONLAR) n += ONLAR[s];
    else if (s === 'yuz') n = (n || 1) * 100;
    else if (s === 'bin') { toplam += (n || 1) * 1000; n = 0; }
  }
  return toplam + n;
}
