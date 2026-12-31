// Yeni ilanı yazar. Kaynağı yalnızca satıcının kendi metni ve verdiği cevaplardır, hiçbir bilgi uydurmaz.
import { basHarf, birlestir, bul, kesisir, kucuk, sade } from './metin.js';
import { GRUPLAR, KATEGORILER, alan, alanlar, cevabiAra, cevapCumlesi, markaBul } from './sorular.js';
import { KALIPLAR, kaliplariAra } from './kaliplar.js';
import { asilFiyat, metindekiFiyatlar } from './fiyat.js';
import { adlariDuzelt, bagirmayiKes, baslikHarfi, yazimDuzelt } from './yazim.js';

const KESIK = '\u0001';
const BASLIK_BOYU = 60;

// Yalnız kaldığında hiçbir şey anlatmayan sözcükler
const BOS = new Set(`satilik satiyorum satilacak satilacaktir satilir satis fiyat fiyati fiyatim fiyatidir tl lira lutfen olarak urun urunum urunumuz urunu telefon telefonum telefonumu telefonu cihaz cihazim cihazi laptop laptopum
bilgisayar bilgisayarim bisiklet bisikletim bisikletimi koltuk masa bu su bir cok gayet gercekten durumda durumdadir kondisyonda var ve ama icin sadece yalnizca arkadaslar merhaba merhabalar selam selamlar slm mrb herkese iyi gunler
gunlerde kullanin tesekkurler tesekkur ederim simdiden ilan ilanim ilani ilandir sahibinden alici alicisina alacak hayirli olsun gibi de da ki ise son net arayin arayiniz arayabilirsiniz ulasin ulasabilirsiniz detay detaylar detayli
bilgi mesaj atin yazin yazabilirsiniz sorulariniz sorularinizi soru numaram numara tel cep iletisim irtibat bana benim sahibi olur bilginize dikkat not uygun uyguna fiyatla fiyata fiyatli pazarlik temiz dedim diyorum isteyen isteyenler ilgilenen ilgilenenler yazsin arasin`.split(/\s+/));
const bosMu = (s) => (sade(s).match(/[a-z0-9]+/g) ?? []).every((x) => BOS.has(x));

const NUMARA_ONU = /(?:\b(?:hizli|detay|detayli|bilgi|icin|whatsapp|iltsm|iltsim|ilt|tel|telefon|gsm|cep|no|numaram|numarasi|iletisim|irtibat|bana|beni|ulasmak icin|arayin|numaradan|su|bu)\b\s*[:=.,-]?\s*)+$/;
const NUMARA_ARDI = /^(?:'?(?:den|dan|ten|tan))?(?:\s*(?:nolu|numarali|numaradan|numarasindan|telefondan|numarayi))*(?:\s*(?:beni |bana )?(?:arayin\w*|arayabilirsiniz|ulasin\w*|ulasabilirsiniz|yazin\w*|yazabilirsiniz|mesaj atin\w*))?/;

const SINIR = /[.,;:!?\n|()•]|\s[-–]\s/g;

/**
 * Kesilecek yeri cümleyi bozmayacak hâle getirir. Bozmadan kesilemiyorsa null: o söz yerinde kalır, satıcı kendisi düzeltir.
 */
function kesimAyarla(metin, s, p, id, kategori) {
  if (id === 'telefon') {
    return { bas: p.bas - (s.slice(0, p.bas).match(NUMARA_ONU)?.[0].length ?? 0), son: p.son + s.slice(p.son).match(NUMARA_ARDI)[0].length };
  }
  if (id === 'emoji' || id === 'kisisel') return p;
  let kb = 0, ks = s.length;
  for (const m of s.matchAll(SINIR)) {
    if (/[.,]/.test(m[0]) && /\d/.test(s[m.index - 1] ?? '') && /\d/.test(s[m.index + 1] ?? '')) continue;      // 6.1, 12,5
    if (m.index < p.bas) kb = m.index + m[0].length;
    else if (m.index >= p.son) { ks = m.index; break; }
  }
  const sol = s.slice(kb, p.bas), sag = s.slice(p.son, ks);
  const solBos = bosMu(sol), sagBos = bosMu(sag);
  if (solBos && sagBos) return { bas: kb, son: ks };
  if (solBos) return p;
  const sozcuk = (x) => x.match(/[a-z0-9]+/g)?.length ?? 0;
  const baslikta = metin.length < 120 && !metin.includes('\n');
  if (!baslikta && sozcuk(sol) + sozcuk(sag) > 9 && !/[.,;]/.test(s.slice(Math.max(0, p.bas - 160), p.bas).trim())) return p;      // noktasız uzun yazı, bol() ayıracak
  // Geriye bir iki anlamsız sözcük kalacaksa cümleciğin tamamı gider
  const bilgi = (x) => alanlar(kategori).some((a) => cevabiAra(a, x).length);
  if (sozcuk(sol) + sozcuk(sag) <= 3 && !bilgi(`${sol} ${sag}`) && s[kb - 1] !== ',') return { bas: kb, son: ks };
  if (id === 'acil') return { bas: p.bas, son: p.bas + (s.slice(p.bas, p.son).match(/^(cok )?acil(en)?/)?.[0].length ?? p.son - p.bas) };
  // "... makul tutulduğu için [ciddi alıcılar yazsın]": öncesi bu söze bağlı
  if (sagBos && BAGLI_SON.test(sol.trim())) return sozcuk(sol) <= 5 ? { bas: kb, son: ks } : null;
  if (!sagBos) return id === 'abarti' ? { bas: p.bas, son: p.bas + s.slice(p.bas, p.son).replace(/ bir$/, '').length } : null;
  // "Kozmetik olarak sıfırdan farksız": geriye anlamlı bir şey kalmıyorsa hepsi gider, bilgi varsa yalnızca övgü
  if (bilgi(sol)) return p;
  // "Kasa, ekran, klavye kusursuzdur": virgüller sayım, son parçayı koparmak ötekileri öksüz bırakır
  if (s[kb - 1] === ',') {
    const cb = Math.max(...['.', '!', '?', ';', ':', '\n'].map((x) => s.lastIndexOf(x, p.bas - 1))) + 1;
    return sozcuk(s.slice(cb, p.bas)) <= 8 && !bilgi(s.slice(cb, p.bas)) ? { bas: cb, son: ks } : sozcuk(sol) <= 2 ? null : { bas: kb, son: ks };
  }
  return sozcuk(sol) <= 5 ? { bas: kb, son: ks } : null;
}

/** "son fiyat pazarlık yok", "ciddi alıcılar yazsın boş yere meşgul etmeyin": yan yana duran aynı tür sözler tek parçadır */
const bitistir = (s, p) => p.reduce((c, x) => {
  const o = c.at(-1);
  if (o && /^[ ,]*$/.test(s.slice(o.son, x.bas))) o.son = Math.max(o.son, x.son); else c.push({ ...x });
  return c;
}, []);

/** Çıkarılacak parçalar: [{ bas, son, id, neden, metin, anahtar }] */
function cikacaklar(metin, kategori, geriKoy, baslikMi = false) {
  const s = sade(metin);
  const kaliplar = kaliplariAra(metin, s);
  const c = [];
  for (const k of KALIPLAR) {
    if (!k.sil) continue;
    for (const p of bitistir(s, kaliplar.get(k.id) ?? [])) {
      // Başlıkta yalnız kalıbın kendisi gider: "ÇEKYAT SATILIK ACİL" başlığında ürünün adı kalmalı
      const y = baslikMi && k.id !== 'telefon' ? p : kesimAyarla(metin, s, p, k.id, kategori);
      if (!y) continue;
      const parca = metin.slice(y.bas, y.son).trim();
      const anahtar = `${k.id}:${sade(parca)}`;
      if (parca && !geriKoy.has(anahtar) && !c.some((x) => kesisir(x, y))) c.push({ ...y, id: k.id, neden: k.ad, metin: parca, anahtar });
    }
  }
  return c.sort((a, b) => a.bas - b.bas);
}

const kes = (metin, parcalar) => parcalar.reduceRight((s, p) => s.slice(0, p.bas) + KESIK + s.slice(p.son), metin);

// Kendi başına cümle olan kalıplar. Noktasız yazılmış metin buralardan bölünür.
// İkinci öğe yoksa satıcının kendi sözü kalır.
const PARCALAR = [
  [/\bkutu(?:su)?(?:,| ve| \+| ile)? ?fatura(?:si)? (?:tam|var|mevcut(?:tur)?|duruyor)\b|\bkutulu(?:,| ve)? ?faturali\b|\bfaturali(?:,| ve)? ?kutulu\b/, 'Kutusu ve faturası var.'],
  [/\bfatura(?:si)? (?:var|mevcut|duruyor)(?:tur|dir)?\b|\bfaturali(?:dir)?\b/, 'Faturası var.'],
  [/\bfatura(?:si)? (?:yok|kayip)(?:tur)?\b|\bfaturasiz(?:dir)?\b/, 'Faturası yok.'],
  [/\bkutu(?:su)? (?:var|mevcut|duruyor)(?:tur|dir)?\b|\bkutulu(?:dur)?\b/, 'Kutusu var.'],
  [/\bkutu(?:su)? yok(?:tur)?\b|\bkutusuz(?:dur)?\b/, 'Kutusu yok.'],
  [/\bgaranti(?:si)? (?:var|devam ediyor|suruyor)(?:dir)?\b|\bgarantili(?:dir)?\b/, 'Garantisi devam ediyor.'],
  [/\bgaranti(?:si)? (?:bitti|bitmis|doldu)(?:tir)?\b/, 'Garantisi bitti.'],
  [/\bgaranti(?:si)? yok(?:tur)?\b|\bgarantisiz(?:dir)?\b/, 'Garantisi yok.'],
  [/\btakas(?: teklifi)?(?: icin)? (?:yok(?:tur)?|olmaz|yapmam|yapmiyorum|yapilmaz|dusunmuyorum|dusunulmez|kabul edilmez|istemiyorum|sormayin|yazmayin|teklif etmeyin)\b/, 'Takas düşünmüyorum.'],
  [/\btakas (?:olur|olabilir|yapilir|yaparim|dusunulur|dusunurum|degerlendirilir)\b/, 'Takas olur.'],
  [/\bpil sagligi ?:? ?%? ?(\d{2,3})\b|\bbatarya(?: sagligi)? ?:? ?%? ?(\d{2,3})\b|\bpil ?%? ?(\d{2,3})\b/, (m) => `Pil sağlığı %${m[1] ?? m[2] ?? m[3]}.`],
  [/\bdegisen(?:i| parca| parcasi)? yok(?:tur)?\b|\bdegisensiz\b/, 'Değişen parçası yok.'],
  [/\bkargo(?: ucreti)? (?:aliciya ait(?:tir)?|alicidan|alici oder)\b|\balici odemeli(?: kargo)?\b/, 'Kargo ücretini alıcı öder.'],
  [/\bkargo(?: ucreti)? (?:bana ait|benden|bedava|ucretsiz|dahil)\b|\bucretsiz kargo\b/, 'Kargo ücreti benden.'],
  [/\b(?:(?:\w+[dt][ae]|\w+) )?(?:hic(?:bir)? )?(?:cizik|kirik|catlak|darbe|ezik)(?:,? ?(?:cizik|kirik|catlak|darbe|ezik))* yok(?:tur)?\b/],
  [/\bsadece elden(?: teslim)?(?: olur| edilir)?\b|\byalnizca elden(?: teslim)?\b/, 'Yalnızca elden teslim.'],
];
// Böyle biten ya da başlayan parça öbürüne bağlıdır, araya giremeyiz
const BAGLI_SON = /(?:\b(?:ve|ile|veya|ya da|hem|de|da|ama|fakat|ancak|icin|olan|bir)|,|\w{2}n[iu]n|\w{3}[iu]n)$/;
const BAGLI_BAS = /^(?:ve|ile|veya|ya da|ama|fakat|ancak|de|da|ki|ise|olan|oldugu|olarak|durumda|icin|,)\b|^,/;

/** Tek cümleyi, güvenle bölünebiliyorsa parçalarına ayırır. */
function bol(cumle) {
  const s = sade(cumle);
  const p = [];
  for (const [r, yeni] of PARCALAR) {
    for (const m of s.matchAll(new RegExp(r.source, 'g'))) {
      const x = { bas: m.index, son: m.index + m[0].length, yeni: typeof yeni === 'function' ? yeni(m) : yeni };
      if (!p.some((y) => kesisir(x, y))) p.push(x);
    }
  }
  if (!p.length) return [cumle];
  p.sort((a, b) => a.bas - b.bas);
  const c = [];
  let son = 0, bosluk = 0;
  for (const x of [...p, { bas: cumle.length, son: cumle.length }]) {
    const ara = cumle.slice(son, x.bas).trim(), a = sade(ara);
    if (/\b(?:ve|ile|veya)\b/.test(a)) return [cumle];
    if (ara && !bosMu(ara)) {
      if ((x.bas < cumle.length && BAGLI_SON.test(a)) || (son > 0 && BAGLI_BAS.test(a))) return [cumle];
      bosluk++;
      // "dijital faturası var": tek sözcük arkasındaki kalıba aittir
      if (!/\s/.test(a) && x.son > x.bas) { c.push(cumle.slice(x.bas - (cumle.slice(son, x.bas).trimStart().length), x.son)); son = x.son; continue; }
      c.push(ara);
    }
    if (x.son > x.bas) c.push(x.yeni ?? cumle.slice(x.bas, x.son));
    son = x.son;
  }
  // Tek bir kalıp ve yanında söz varsa bu normal bir cümledir
  return p.length === 1 && bosluk ? [cumle] : c;
}

/** Virgülle ayrılmış bilgiler tek tek cümle olabilir mi? "128 GB, kutulu, takas olmaz" evet, "kutusu, kablosu var" hayır. */
function virgulBol(cumle, kategori) {
  const p = cumle.split(/\s*[,;]\s+|\s+[-–|/]\s+/);
  if (p.length < 2) return [cumle];
  const dolu = p.filter((x) => !bosMu(x.replaceAll(KESIK, ' ')));
  if (dolu.length < p.length && dolu.length) return virgulBol(dolu.join(', '), kategori);
  const kendiBasina = (x) => {
    const s = sade(x);
    if (BAGLI_BAS.test(s) || BAGLI_SON.test(s)) return false;
    return PARCALAR.some(([r]) => new RegExp(`^(?:${r.source})$`).test(s.trim())) || (/\b(var|yok|olur|olmaz|\w+(dir|tir|dur|tur|yor|di|ti|du|tu|rim|rum|ir|ur))$/.test(s) && alanlar(kategori).some((a) => cevabiAra(a, s).length));
  };
  return p.every(kendiBasina) ? p : [cumle];
}

/** Metni cümlelere ayırır. "6.1 inç", "12.500", "3. kat" bölünmez. */
export function cumleler(metin) {
  const c = [];
  for (const satir of metin.split('\n')) {
    const t = satir.replace(/^[\s\-•*·–—>✓✔►▶●■◆+]+/, '').trim();
    let son = 0;
    for (const m of t.matchAll(/[.!?…]+/g)) {
      const sonra = t.slice(m.index + m[0].length), once = t.slice(son, m.index);
      if (!/^[\s\u0001]|^$|^\p{Lu}/u.test(sonra)) continue;
      if (m[0] === '.' && (/(?<!\d)\d{1,2}$/.test(once) || (/(?:\d|\b(?:no|vb|vs|vd|tel|cad|mah|sok))$/i.test(once) && /^\s*[\p{Ll}\d]/u.test(sonra)))) continue;
      c.push(t.slice(son, m.index));
      son = m.index + m[0].length;
    }
    c.push(t.slice(son));
  }
  return c.filter((x) => x.trim());
}

const SELAM = /^(?:(?:herkese |hepinize )?(?:merhabalar|merhaba|selamlar|selam|slm|mrb|selam[uü]n aleyk[uü]m|iyi g[uü]nler)(?: herkese)?|arkada[sş]lar)[\s,.!]+/i;

// "fanlardır.sıfır": noktadan sonra boşluk. "incehesap.com" gibi adreslere dokunmaz.
const NOKTA_ARASI = /(?<![\p{L}\p{N}.@/-][.@/])((?<!\S)[\p{L}'’-]{3,})([.!?])(?!(?:com|net|org|tr|io|co|gov|edu|me|app|dev|info|exe|bat|zip|pdf|jpe?g|png)\b)(\p{L}{3,}(?![.\p{L}]))/gu;

function toparla(s) {
  return s.replace(/([.!?])\s*\u0001\s*[.!?]+/g, '$1').replaceAll(KESIK, ' ').trim().replace(SELAM, '').replace(SELAM, '')
    .replace(/!+/g, '').replace(/[*#=~_>+<-]{3,}|[►▶●★☆✔✓◆■♦]+/g, ' ')
    .replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.;:])(?=\s|$)/g, '$1').replace(/([,;:])(?:\s*[,;:])+/g, '$1').replace(/,\s*([.!?])/g, '$1').replace(/([.!?])\s*,/g, '$1')
    .replace(/^[\s,.;:\-–|/&]+|[\s,.;:\-–|/&]+$/g, '')
    .replace(NOKTA_ARASI, (_, a, n, b) => `${a}${n} ${basHarf(b)}`)
    .replace(/^(?:ve|ama|fakat|ancak|ayrıca|lütfen)\s+/i, '').replace(/\s+(?:ve|ama|fakat|ancak|lütfen)$/i, '').trim();
}

function grupBul(kategori, cumle) {
  const s = sade(cumle);
  let en = null;
  for (const a of alanlar(kategori)) {
    const p = cevabiAra(a, s)[0];
    if (!p) continue;
    if (a.id === 'urun') return 'giris';
    if (!en || p.bas < en.bas) en = { bas: p.bas, grup: a.grup };
  }
  return en?.grup ?? 'giris';
}

/** Satıcı metni zaten satırlara ayırmışsa ya da uzun yazmışsa düzeni ona aittir. */
function duzenliMi(metin) {
  const dolu = metin.split('\n').filter((x) => x.replaceAll(KESIK, '').trim());
  return dolu.length >= 4 || (metin.length > 450 && (metin.match(/[.!?](?:\s|$)/g)?.length ?? 0) >= 4)
    || /(?:^|[.!?]\s+)(?:bu nedenle|bu yuzden|o yuzden|bunun|ayrica|yani|bu sayede)\b/.test(sade(metin));
}

/** Satırlar. Tek parça uzun yazı üçer cümlelik paragraflara bölünür. */
function paragraflar(metin) {
  if (metin.trim().includes('\n') || metin.length < 400) return metin.split('\n');
  const c = [];
  let p = '';
  for (const x of metin.split(/(?<=(?<!\d)[.!?])\s+(?=\p{Lu})/u)) {
    if (p.length + x.length > 240 && p) { c.push(p, ''); p = ''; }
    p = p ? `${p} ${x}` : x;
  }
  return [...c, p];
}

/** Kesimden geriye kalan bir işe yaramaz mı? "İltşm:", "Üzülerek" */
const artikMi = (t, kategori) => bosMu(t) || (/^\S+$/.test(t) && !alanlar(kategori).some((a) => cevabiAra(a, sade(t)).length));

/** Tutar tek başına mı duruyor? "Fiyatı 5.000 TL." evet, "5.000 TL'ye satıyorum" hayır. */
function yalnizMi(metin, p, cikan) {
  const kapali = kes(metin, [...cikan, { ...p, tutar: true }].sort((a, b) => a.bas - b.bas).map((x) => (x.tutar ? x : { ...x }))).split(KESIK);
  const i = cikan.filter((x) => x.bas < p.bas).length;
  const sol = sade(kapali[i]).split(/[.,;:!?\n|()]|\s[-–]\s/).at(-1), sag = sade(kapali[i + 1]).split(/[.,;:!?\n|()+]|\s[-–]\s/)[0];
  return (bosMu(sol) || /\b(?:yok|var|olmaz|olur)\s*$/.test(sol)) && bosMu(sag) && !/^['’\w]/.test(sag);
}

const SABIT = 'Fiyat sabit.';

// Başlığa girebilecek kısa bilgiler. Yalnızca metinde ya da cevaplarda varsa yazılır.
const kisa = (r, yaz) => (s) => { const m = s.match(r); return m ? yaz(m) : null; };
const OLGULAR = {
  hafiza: kisa(/\b(16|32|64|128|256|512|825|1024) ?gb\b|\b([12]) ?tb\b/, (m) => (m[1] ? `${m[1]} GB` : `${m[2]} TB`)),
  ram: kisa(/\b(\d{1,3}) ?gb ram\b/, (m) => `${m[1]} GB RAM`),
  disk: kisa(/\b(\d{3}) ?gb ssd\b|\b([12]) ?tb ssd\b/, (m) => (m[1] ? `${m[1]} GB SSD` : `${m[2]} TB SSD`)),
  beden: kisa(/\bbedeni (xxs|xs|s|m|l|xl|xxl)\b|\b(xxs|xs|s|m|l|xl|xxl) beden\b|\b(3[2-9]|4[0-8]) numara\b/, (m) => (m[3] ? `${m[3]} numara` : `${(m[1] ?? m[2]).toUpperCase()} beden`)),
  kadro: kisa(/\bkadro boyu (xs|s|m|l|xl)\b/, (m) => `${m[1].toUpperCase()} kadro`),
  jant: kisa(/\b(\d{2}(?:,\d)?) jant\b/, (m) => `${m[1]} jant`),
  olcu: kisa(/\b(\d{2,3}) ?x ?(\d{2,3})(?: ?x ?(\d{2,3}))?\b/, (m) => `${[m[1], m[2], m[3]].filter(Boolean).join('x')} cm`),
  kapasite: kisa(/\b(\d{1,3}) ?(kg|kilo|litre|lt)\b/, (m) => `${m[1]} ${/^k/.test(m[2]) ? 'kg' : 'litre'}`),
  baski: kisa(/\b(\d{1,2})\. ?bask\w+/, (m) => `${m[1]}. baskı`),
  fatura: kisa(/\bfaturali\b|\bfaturasi (?:var|duruyor|mevcut)|\bve faturasi var/, () => 'faturalı'),
  garanti: kisa(/\bgarantisi (?:devam|var|suruyor)|\bgarantili\b/, () => 'garantili'),
};

/** Başlıkta ne marka ne model var: "bisiklet", "temiz laptop" */
export const baslikZayif = (baslik, kategori) => {
  const s = sade(baslik).match(/[a-z0-9]+/g) ?? [];
  const tani = KATEGORILER[kategori].tani;
  return !/\d/.test(baslik) && s.filter((x) => !BOS.has(x) && !tani.some((r) => x.match(r))).length < 2;
};

function urunAdi(kategori, metin) {
  const a = alan(kategori, 'urun');
  const p = a && cevabiAra(a, sade(metin)).sort((x, y) => x.bas - y.bas || y.son - x.son)[0];
  if (!p) return '';
  const ardi = metin.slice(p.son).match(/^(?: (?:pro|max|plus|mini|air|ultra|note|lite|fe|slim|digital))+/i)?.[0] ?? '';
  return metin.slice(p.bas, p.son) + ardi;
}

function baslikYap(baslik, kategori, govde, aciklama, cevaplar, geriKoy) {
  const s = sade(baslik);
  const at = [...cikacaklar(baslik, kategori, geriKoy, true), ...bul(/\bsatili[kg]\w*|\b(ter|cok )?temiz( (kullanil\w*|ve sorunsuz))?\b|\bsorunsuz\b/, s),
    ...metindekiFiyatlar(baslik).filter((x) => baslik[x.bas - 1] !== '+' && bosMu(baslik.slice(x.son).split(/[|,/!(-]/)[0])),
    ...bul(/(?![\u00a9\u00ae\u2122])\p{Extended_Pictographic}[\ufe0f\u200d]*/u, baslik), ...bul(/\bson fiyat\w*|\bpazarlik\w* \w+/, s)];
  let b = toparla(kes(baslik, birlestir(at)));
  b = baslikHarfi(adlariDuzelt(yazimDuzelt(bagirmayiKes(b, true)), true)).replace(/[.!?]+$/, '');

  const a = alan(kategori, 'urun');
  if (a && !cevabiAra(a, sade(b)).length) {
    const yazilan = cevaplar.urun?.secim === 'yaz' ? (cevaplar.urun.ek ?? '').trim() : '';
    // Metinden bulunan model yalnızca "satılık telefon" gibi hiçbir şey demeyen başlığa eklenir
    const u = yazilan || (baslikZayif(b, kategori) ? baslikHarfi(adlariDuzelt(urunAdi(kategori, govde), true)) : '');
    const m = markaBul(sade(govde)), urun = sade(b).match(/[a-z]{4,}/g)?.at(-1);
    if (u) b = bosMu(b) ? basHarf(u) : `${basHarf(u)}, ${b}`;
    // Model yok ama "salcano 26 jant bisikletimi" yazılmış: "Bisiklet" -> "Salcano Bisiklet"
    else if (m && urun && baslikZayif(b, kategori) && !markaBul(sade(b)) && sade(govde).slice(m.son).match(/^[^.,;!\n]{0,30}/)[0].includes(` ${urun}`)) b = `${baslikHarfi(adlariDuzelt(kucuk(govde.slice(m.bas, m.son)), true))} ${b}`;
  }
  // Başlıktan geriye bir şey kalmadıysa ürünün açıklamadaki adı
  if (!b) b = baslikHarfi(KATEGORILER[kategori].tani.flatMap((r) => bul(r, sade(aciklama))).map((p) => kucuk(aciklama.slice(p.bas, p.son)))[0] ?? '');
  if (!b) return '';
  const govdeSade = sade(govde);
  for (const { id } of alanlar(kategori)) {
    const o = OLGULAR[id]?.(govdeSade);
    if (!o || sade(b).replace(/ /g, '').includes(sade(o).replace(/ /g, '')) || (id === 'hafiza' && OLGULAR.hafiza(sade(b)))) continue;
    if (b.length + o.length + 2 <= BASLIK_BOYU) b += `, ${o}`;
  }
  return b;
}

/**
 * Yeni ilan: { baslik, fiyat, metin, bolumler: [{ grup, ad, satirlar: [{ metin, soru?, ara? }] }], cikanlar: [{ metin, neden, anahtar }] }
 * cevaplar: { soruId: { secim, ek } }, geriKoy: çıkarılmasın denen parçaların anahtarları
 */
export function taslakYaz({ baslik = '', aciklama = '', fiyat = '', kategori = 'diger', cevaplar = {}, geriKoy = [] }) {
  const geri = new Set(geriKoy);
  const cikan = cikacaklar(aciklama, kategori, geri);
  // Fiyatın yeri ayrı. Açıklamadaki satış fiyatı, fiyat kutusu doluysa çıkar.
  const f = asilFiyat(fiyat, aciklama);
  const tutarlar = f?.tl ? metindekiFiyatlar(aciklama).filter((x) => x.tl === f.tl && !cikan.some((c) => kesisir(c, x)) && yalnizMi(aciklama, x, cikan))
    .map((x) => ({ ...x, bas: x.bas - (sade(aciklama.slice(0, x.bas)).match(/(?:\b(?:satis |son |istedigim )?fiyat\w*\s*[:=–-]?\s*)$/)?.[0].length ?? 0) }))
    .filter((x) => !cikan.some((c) => kesisir(c, x))) : [];
  const sabit = cikan.some((c) => c.id === 'pazarlik') && !/\bpazarlik\w*( payi)? (var|olur|yapilir)/.test(sade(aciklama));

  const kesik = kes(aciklama, [...cikan, ...tutarlar].sort((x, y) => x.bas - y.bas));
  const satir = (t) => basHarf(adlariDuzelt(yazimDuzelt(bagirmayiKes(t))));
  const duzenli = duzenliMi(kesik);
  const satirlar = [];
  const gorulen = new Set();
  const ekle = (grup, yeni, ek) => {
    const k = sade(yeni).replace(/[^a-z0-9%]+/g, ' ').trim();
    if (!k || gorulen.has(k)) return;
    gorulen.add(k);
    satirlar.push({ grup, metin: yeni, ...ek });
  };

  if (duzenli) {
    // Satıcının sırası ve satırları korunur
    let ara = false;
    for (const ham of paragraflar(kesik)) {
      const on = ham.match(/^\s*(?:[-•*·–✓✔►▶●■◆]+\s*)?/)[0].trim();
      const govde = ham.slice(ham.match(/^\s*(?:[-•*·–✓✔►▶●■◆]+\s*)?/)[0].length);
      const son = /[.!?:…]\s*$/.exec(govde.replaceAll(KESIK, ' '))?.[0].trim().replace('!', '.') ?? '';
      const t = toparla(govde);
      if (!t || (ham.includes(KESIK) && artikMi(t, kategori))) { ara ||= !ham.trim(); continue; }
      ekle('metin', `${on ? '- ' : ''}${satir(t)}${/[.!?:…]$/.test(t) ? '' : son}`, ara && satirlar.length ? { ara: true } : {});
      ara = false;
    }
  } else {
    for (const c of cumleler(kesik)) {
      for (const v of virgulBol(c, kategori)) {
        const parcalar = v.includes(KESIK) && !/[,;]/.test(v) ? bol(v.replaceAll(KESIK, ' ').replace(/\s+/g, ' ').trim()) : bol(v);
        for (const p of parcalar) {
          const t = toparla(p);
          if (!t || bosMu(t) || (c.includes(KESIK) && artikMi(t, kategori))) continue;
          const d = satir(t);
          ekle(grupBul(kategori, d), /[.!?…)]$/.test(d) ? d : `${d}${/\?/.test(p) ? '?' : '.'}`);
        }
      }
    }
  }
  for (const a of alanlar(kategori)) {
    const { cumle } = cevapCumlesi(a, cevaplar[a.id]);
    if (cumle) ekle(duzenli ? 'ek' : a.grup, cumle, { soru: a.id });
  }
  if (sabit) ekle(duzenli ? 'ek' : 'teslim', SABIT);

  const bolumler = [];
  for (const [grup, ad] of Object.entries({ metin: '', ek: 'Diğer bilgiler', ...GRUPLAR })) {
    const g = satirlar.filter((x) => x.grup === grup);
    if (g.length) bolumler.push({ grup, ad, satirlar: g });
  }
  const metin = bolumler.map(({ grup, ad, satirlar: g }) => {
    if (grup === 'metin') return g.map((x) => (x.ara ? `\n${x.metin}` : x.metin)).join('\n');
    return ad ? `${ad}:\n${g.map((x) => `- ${x.metin}`).join('\n')}` : g.map((x) => x.metin).join(' ');
  }).join('\n\n');
  const baslikCikan = cikacaklar(baslik, kategori, geri, true);
  const cikanlar = [...baslikCikan, ...cikan].filter((x, i, d) => d.findIndex((y) => y.anahtar === x.anahtar) === i).map(({ metin: m, neden, anahtar, id }) => ({ metin: m, neden, anahtar, id }));
  return { baslik: baslikYap(baslik, kategori, `${baslik}\n${metin}`, aciklama, cevaplar, geri), fiyat: f?.tl && !f.temsili ? f.yazi : '', metin, bolumler, cikanlar };
}
