// Güven düşüren kalıplar. Kalıplar sade() metinde aranır.
// ceza: puandan kaç düşer. sil: yeni ilandan çıkarılır. Sıra, ekrandaki sıradır.
import { birlestir, bul } from './metin.js';
import { gizliBilgiler } from './gizli.js';
import { bagiranYerler, yazimHatalari } from './yazim.js';

const SUS = '(?:arama|yazma|mesgul|rahatsiz|mesaj|gelme|sorma|uzak)\\w*(?: (?:etme|atma|yazma|dur)\\w*)?';
const r = (s) => new RegExp(s);

export const KALIPLAR = [
  { id: 'acil', ad: 'Acele ettiriyor', ceza: 7, sil: true,
    neden: '"Acil" yazınca alıcı ya sıkıştığını düşünüp fiyat kırar ya da işin içinde bir şey arar.',
    ara: [/\b(cok )?acil(en|inden)?( (olarak|ihtiyactan( dolayi)?|nakit ihtiyacindan( dolayi)?|paraya ihtiyacim var))?( (satilik(tir)?|satilacak(tir)?|satiyorum|satilir|satis))?\b(?! (durum|servis))/, /\b(nakit )?(paraya )?(sikistim|sikisik)\w*/, /\b(acil )?ihtiyactan( dolayi)? (acil )?satilik\w*/, /\bbugun (alana|alirsan\w*|son)\b[^.\n]{0,12}/] },
  { id: 'azar', ad: 'Alıcıyı azarlıyor', ceza: 9, sil: true,
    neden: 'Ciddi alıcı da bunu okuyor ve "uğraşılmaz" deyip geçiyor.',
    ara: [r(`\\bciddi (?:olmayan|dusunmeyen|alici olmayan)\\w*(?: \\w+){0,2}? ${SUS}`), r(`\\b(?:sadece |yalnizca |lutfen )*ciddi alici\\w*(?: disinda\\w*)?(?:(?: (?:arasin|yazsin|ulassin|iletisime gecsin|mesaj (?:at|yaz)\\w+|lutfen|(?!mesaj)${SUS}))+|(?=\\s*(?:[.,!\\n]|$)))`),
      r(`\\b(?:bos yere|bosuna|bosu bosuna|gereksiz(?: yere)?|keyfi)(?: \\w+)? ${SUS}`), /\b(mesgul|rahatsiz) (etme|edil)\w*/, r(`\\bolucu\\w*(?: \\w+){0,2}? ${SUS}`), /\bolucu\w*/,
      r(`\\b(?:almayacak|alici|niyeti|parasi|butcesi) ?(?:olan|olmayan|yetmeyen)?\\w*(?: \\w+)? (?:arama|yazma|mesgul|rahatsiz)(?:sin|yin|yiniz|asin|ma)\\w*(?: (?:etme|atma)\\w*)?`),
      /\blaf olsun diye[^.\n]{0,20}/, /\b(engellerim|engellenir|engel yer|cevap (vermem|verilmez|yazmam))\w*/, /\bson ne olur\w*[^.!?\n]{0,24}/, /\bkesfe gelme\w*/] },
  { id: 'pazarlik', ad: 'Pazarlığı tekrar tekrar kapatıyor', ceza: 8, sil: true, enAz: 2,
    neden: 'Bir kez söylemek yeter. Tekrarlayınca kavga eder gibi duruyor.',
    ara: [/\b(bu )?son fiyat(i|im|tir|imdir|idir|dir)?\b/, /\bfiyat(i|im|imiz)? (son(dur)?|net(tir)?|sabit(tir)?)\b/, /\bnet fiyat\b/, /\bpazarlik\w*( payi| sansi)? (yok(tur)?|olmaz|yapmam|yapmiyorum|yapilmaz|kabul etm\w+|sunmayin\w*|teklif etmeyin\w*|istemeyin\w*|dusunmuyorum|sormayin\w*|yapamam)/, /\bpazarliksiz\w*/, /\bindirim (olmaz|yok|istemeyin|yapmam|yapilmaz)/, /\b(1|bir|tek)? ?kurus (asagi|dusmem|inmem|inmez|olmaz)\w*( (olmaz|inmem|inmez|dusmem|vermem))?/] },
  { id: 'kapora', ad: 'Önden para istiyor', ceza: 12, sil: true,
    neden: 'İkinci elde en bilinen dolandırıcılık yolu bu. Dürüst olsan da kuşku uyandırır. Elden ya da sitenin güvenli ödemesiyle sat.',
    ara: [/\bkap[ao]r[ao]\w*( (atana?|gonderene?|yatirana?|verene?|ile|karsiligi|alinir|alirim|istiyorum|atmadan|almadan|yatiran))?( (ayrilir|ayiririm|ayirtilir|alir|rezerve|verilir|veririm|satilir|tutulur|tutmam|vermem))?\b/, /\b(once|onden|pesin|on) (odeme|para|havale)\w*( (isterim|istiyorum|alinir|alirim|yapan\w*|gonder\w*|yatir\w*))?/, /\b(havale|eft|fast|iban)\w* (yapana?|atana?|gonderene?|yatirana?)\w*( (gonderirim|kargolarim|ayiririm|veririm|gonderilir))?/, /\bparayi (yatir|gonder|at)\w*( (gonder|kargola)\w*)?/] },
  { id: 'telefon', ad: 'Metinde telefon numarası var', ceza: 8, sil: true, gizli: ['telefon', 'sakli'],
    neden: 'Numaran herkese açık kalır. İlan sitesinin kendi telefon alanına yaz ya da mesajlaşmayı kullan.' },
  { id: 'yonlendir', ad: 'Siteden dışarı çağırıyor', ceza: 6, sil: true, gizli: ['link'],
    neden: 'Dolandırıcılar da konuşmayı WhatsApp\'a taşır. Alıcı bunu artık biliyor.',
    ara: [/\b(isteyen(ler)? |ilgilenen(ler)? |sadece |yalnizca )?(whats? ?app?|whatsap+|watsa?pp?|vatsap|wp|telegram|instagram|insta|dm)('?(tan|dan|ten|den|a|e|da|de))?( (hatti\w*|uzerinden|numara\w*|adresim\w*))?( (yazin\w*|yazsin\w*|yaz|yazabilir\w*|ulasin\w*|ulassin\w*|ulasabilir\w*|mesaj at\w*|iletisime gecin\w*|donus yapilir|aktif|var|gelin))?\b/] },
  { id: 'kisisel', ad: 'Kişisel bilgin açıkta', ceza: 10, sil: true, gizli: ['iban', 'kimlik', 'imei', 'eposta'],
    neden: 'IBAN, kimlik no, IMEI ve e-posta ilanda herkese görünür. Yalnızca gerçekten alan kişiye ver.' },
  { id: 'fiyatgizli', ad: 'Fiyatı saklıyor', ceza: 9, sil: true,
    neden: 'Fiyatı sormak zorunda kalan alıcı, fiyatı yazan ilana geçer.',
    ara: [/\bfiyat(i)? (icin|ogrenmek icin)? ?(arayin|yazin|mesaj|ozel|dm|ulasin|sorunuz|sorun\b)\w*( (atin|yazin|gelin)\w*)?/, /\bfiyat (temsili|semboli[kg]|gecersiz|gercek degil)\w*/, /\b(teklif (bekliyorum|usulu|verin)|en yuksek teklif\w*)( \w+ir\b)?/] },
  { id: 'abarti', ad: 'Övüyor ama bir şey söylemiyor', ceza: 5, sil: true,
    neden: 'Bu sözleri her ilan yazıyor. Yerine ölçülebilen bir şey yaz: süre, yüzde, santim.',
    ara: [/\b(bu )?(buyuk )?firsat(i|lar)?( urunu)?( kacmaz| kacirma\w*|tir)?\b/, /\bkac(irmayin\w*|maz|irma)\b/, /\bbu fiyata (yok|bulamaz\w*|bulunmaz|bir daha\w*|kacmaz)( \w*maz\w*)?/, /\bpiyasa(nin|sinin|dan)? (cok |en )?(altinda\w*|ucuz\w*|uygun\w*|dusuk\w*)( fiyat\w*)?/, /\b(10|on) numara( (5|bes) yildiz)?( \w+dir\b)?/, /\bsifir(dan)? (ayarinda|farksiz|gibi|farki yok)\w*/, /\bsifiri aratma\w*/, /\b(canavar|jilet|roket|bomba)( gibi)?\b/, /\b(kelepir|emsalsiz|sahane|efsane|muhtesem|kusursuz|hatasiz)(dir|dur)?( (bir|durumda\w*|kondisyon\w*))?\b/, /\b(mukemmel|harika)(dir)?( (bir|durumda\w*|kondisyonda\w*))?\b/, /(?<!\d )\bsuper(dir)?\b(?! (amoled|retina|hizli))( (bir|durumda\w*))?/, /\b(esi benzeri|bir benzeri) yok\w*/, /\b(ilk )?(goren|gelen) (alir|kapar)\b/, /\bfiyat(i)? performans( urunu| canavari)?\w*/] },
  { id: 'yemin', ad: '"Bana güven" diyor', ceza: 5, sil: true,
    neden: 'Güven sözle olmaz. Fatura, yakın fotoğraf ya da çalışırken çekilmiş video koy.',
    ara: [/\bguvenilir( (bir )?(satici|kisi)\w*|im|iz)?\b/, /\bdolandirici degil\w*/, /\b(vallahi|valla|billahi|yeminle|yemin eder\w*)\b/, /\b(emin olabilir|pisman olmaz|memnun kalir|gonul rahatligi|ic(i|in|iniz) rahat ols)\w*( (ile )?(al|kullan)\w*)?(?! \w+ (ed|al))/, /\bgaranti (ederim|ediyorum|veriyorum)\b/] },
  { id: 'buyuk', ad: 'Büyük harfle bağırıyor', ceza: 7, neden: 'Tamamı büyük harf olan metin hem zor okunur hem bağırıyor gibi durur.', bulucu: bagiranYerler },
  { id: 'unlem', ad: 'Fazla işaret', ceza: 5, neden: 'Üst üste ünlem ve yıldız, reklam gibi gösterir.',
    ara: [/!( ?!)+|\?{2,}|[!?]{3,}/, /[.,]{4,}/, /[*#=~_>+<-]{3,}|[►▶●★☆✔✓◆■♦]{2,}/] },
  { id: 'emoji', ad: 'Fazla emoji', ceza: 4, enAz: 4, sil: true, neden: 'Bir iki tanesi göze batmaz, fazlası ciddiyeti götürür.',
    ara: [/(?![\u00a9\u00ae\u2122\u25b6\u2714])\p{Extended_Pictographic}[\ufe0f\u{1f3fb}-\u{1f3ff}]*(?:\u200d\p{Extended_Pictographic}\ufe0f?)*/u] },
  { id: 'yazim', ad: 'Yazım yanlışı', ceza: 4, neden: 'Özensiz yazılmış ilan, özensiz kullanılmış ürün gibi okunur.', bulucu: yazimHatalari },
];

/** Metindeki kalıplar: Map(id -> [{bas, son}]) */
export function kaliplariAra(metin, sadeMetin) {
  const gizli = gizliBilgiler(metin);
  const c = new Map();
  for (const k of KALIPLAR) {
    const p = [...(k.bulucu?.(metin) ?? []), ...(k.ara ?? []).flatMap((x) => bul(x, sadeMetin)), ...gizli.filter((g) => k.gizli?.includes(g.tur))];
    // Numaranın içindeki sözcükler başka kalıba sayılmasın
    const temiz = k.gizli || k.bulucu ? p : p.filter((x) => !gizli.some((g) => g.bas <= x.bas && x.son <= g.son));
    if (temiz.length) c.set(k.id, k.bulucu ? temiz : birlestir(temiz));
  }
  return c;
}
