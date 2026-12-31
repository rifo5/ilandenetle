// Yazım: bilinen yanlışlar, Türkçe harfsiz yazılmış sözcükler, tamamen büyük harf, marka ve birim adları.
import { basHarf, buyuk, kucuk, sade } from './metin.js';

// Yazılışı hiçbir yerde doğru olmayanlar. "kir", "on", "ac" gibi başka anlama gelebilecekler bilerek yok.
const YANLIS = {
  orjinal: 'orijinal', orginal: 'orijinal', orijnal: 'orijinal', orjinali: 'orijinali', orjinaldir: 'orijinaldir', sarz: 'şarj', sarzi: 'şarjı', sarzli: 'şarjlı',
  herkez: 'herkes', yanliz: 'yalnız', yanlizca: 'yalnızca', yalniz: 'yalnız', yalnizca: 'yalnızca', aliminyum: 'alüminyum', aluminyum: 'alüminyum', herseyi: 'her şeyi',
  hersey: 'her şey', birsey: 'bir şey', hicbirsey: 'hiçbir şey', yada: 'ya da', deyil: 'değil', laptob: 'laptop', aksesuvar: 'aksesuar', anroid: 'Android',
  bataria: 'batarya', makina: 'makine', makinasi: 'makinesi', birtane: 'bir tane', tabiki: 'tabii ki', supriz: 'sürpriz', kilofu: 'kılıfı', sogutma: 'soğutma',
  yurtdisi: 'yurt dışı', yurtdisindan: 'yurt dışından', tmz: 'temiz', tlf: 'telefon', fyt: 'fiyat', srnsz: 'sorunsuz', nmr: 'numara', msj: 'mesaj', bi: 'bir',
  klnlmis: 'kullanılmış', kullanlmis: 'kullanılmış', kullanlmadi: 'kullanılmadı', garantı: 'garanti', acill: 'acil',
};
// Türkçe harf kullanmadan yazılanlar
const HARFSIZ = Object.fromEntries(`çizik çiziği çizikler çiziksiz çizikleri çok değişen değişti değişmedi değiştirildi parça parçası parçalar değil için şarj şarjı şarjlı sağlığı sağlam sağlıklı
kılıf kılıfı kılıfıyla kulaklık kulaklığı kullanıldı kullanılmış kullanılmadı kullandım kullanıyorum kullanmıyorum satıyorum satılık satılıktır satılır alıcı alıcıya alıcısı ücretsiz ücreti ücret
kırık kırığı çatlak çatlağı çalışıyor çalışmıyor çalışır çalışmaktadır düşünmüyorum düşünülür ölçü ölçüsü ölçüleri işlemci işlemcisi ağustos üçüncü dört yıl yıldır yılı yıllık yılında gün günlük
hiç hiçbir içinde üzerinde üstünde altında yanında köşesinde köşede koltuğu ayakkabı ayakkabısı gömlek çocuk çocuğum büyük küçük yüksek düşük ürün ürünü ürünün görülebilir güzel düzgün lütfen
gönderirim gönderilir gönderilmez ödemeli öder ödeme öğrenci öğretmen taşınıyorum taşındım eşya eşyası eşyaları boş ağır kaydı kayıtlı kayıtsız türkçe kasası kasasında ekranında arıza arızası arızalı
arızasız hafıza hafızası açılmadı alındı aldım yapıldı yapılmadı yapılır bakımı bakımlı bakımları dışında satış yaşında kapağı kapağında ışığı yırtık yıkanabilir çamaşır bulaşık buzdolabı fırın ısıtıcı
arkadaşlar arkadaşım kılcal yazsın arasın sıfırlanmış dahildir dolayısıyla böyle şöyle öyle şekilde şekli yaklaşık karşı karşılıklı değiştim diğer başka masası sandalye çalışma çekyat yatağı ahşap çelik ağaç renkli kırmızı yeşil yazıcı gösteriyor tuşu tuşları`.split(/\s+/).map((s) => [sade(s), s]));
const SOZLUK = { ...HARFSIZ, ...YANLIS };

const OZEL = Object.fromEntries(`iPhone iPad MacBook AirPods iCloud Apple Samsung Galaxy Xiaomi Redmi Huawei Honor Oppo Realme OnePlus Nokia Motorola Android Lenovo IdeaPad ThinkPad Asus VivoBook ZenBook Acer HP Dell MSI
Monster Casper Toshiba Intel Ryzen AMD Nvidia RTX GTX SSD HDD NVMe RAM GB TB MB DDR4 DDR5 IPS OLED AMOLED LCD LED USB Palit Corsair Kingston Logitech Razer HDMI IMEI TV LG Sony JBL Philips Canon Nikon GoPro PlayStation Xbox Nintendo PS3 PS4 PS5 DualSense
DualShock Bianchi Salcano Kron Mosso Carraro Bisan Trek Shimano SRAM Arçelik Beko Bosch Siemens Vestel Profilo Altus Regal Dyson Tefal Nike Adidas Puma Converse Vans Zara Mavi IKEA İkea MDF Hz MHz GHz MP mAh cm kg TL PTT BTK
MediaMarkt Teknosa Vatan Türkiye İstanbul Ankara İzmir Bursa Antalya Adana Konya Gaziantep Kocaeli Mersin Kayseri Eskişehir Samsun Denizli Sakarya Trabzon Balıkesir Manisa Malatya Erzurum Diyarbakır Şanlıurfa Kastamonu
Kadıköy Beşiktaş Üsküdar Şişli Bakırköy Çankaya Keçiören Karşıyaka Bornova`.split(/\s+/).map((s) => [sade(s), s === 'İkea' ? 'IKEA' : s]));
// Sıradan sözcük olarak da kullanılanlar yalnızca bağıran metinde ya da başlıkta düzeltilir
const KARARSIZ = new Set(['mavi', 'vatan', 'monster', 'trek', 'honor', 'puma', 'vans', 'regal', 'mb', 'mp', 'konya', 'adana']);
const KISALTMA = new Set([...Object.entries(OZEL).filter(([, v]) => v === buyuk(v)).map(([k]) => k), 'xl', 'xxl', 'xs', 'fhd', 'uhd', 'qhd', 'nfc', 'gps', 'kdv', 'pc', 'ps', 'se', 'fe', 'xr', 'xs', 'ycm', 'ti', 'ii', 'iii', 'wh', 'rcx', 'odtu', 'itu', 'kpss', 'ales', 'yds', 'tyt', 'ayt', 'lgs', 'yks']);

const SOZCUK = /\p{L}+/gu;
const buyukMu = (s) => s.length > 1 && s === buyuk(s) && s !== kucuk(s);
const bicimle = (eski, yeni) => (yeni !== kucuk(yeni) ? yeni : buyukMu(eski) && eski.length > 2 ? buyuk(yeni) : eski[0] === buyuk(eski[0]) ? basHarf(yeni) : yeni);

/** Yanlış yazılmış sözcükler: [{ bas, son, eski, yeni }] */
export function yazimHatalari(metin) {
  const c = [];
  for (const m of metin.matchAll(SOZCUK)) {
    const a = sade(m[0]);
    const yeni = Object.hasOwn(SOZLUK, a) ? SOZLUK[a] : null;
    if (!yeni || kucuk(m[0]) === kucuk(yeni) || sade(yeni) === a && buyukMu(m[0]) && !/[IİŞĞÇÖÜ]/.test(buyuk(yeni))) continue;
    // "IŞIĞI" gibi büyük harfte I ile İ karışır, onu bağırma düzeltmesi halleder
    if (buyukMu(m[0]) && sade(yeni) === a && m[0].replace(/İ/g, 'I') === buyuk(yeni).replace(/İ/g, 'I')) continue;
    c.push({ bas: m.index, son: m.index + m[0].length, eski: m[0], yeni: bicimle(m[0], yeni) });
  }
  return c;
}

const uygula = (metin, d) => d.reduceRight((s, x) => s.slice(0, x.bas) + x.yeni + s.slice(x.son), metin);
export const yazimDuzelt = (metin) => uygula(metin, yazimHatalari(metin));

const SIRADAN = new Set(`acil satilik temiz tertemiz cok sifir ayarinda kutulu faturali garantili kutusu faturasi garantisi var yok son fiyat pazarlik olur olmaz takas icin sadece elden kargo sorunsuz hatasiz kusursuz kacirmayin
firsat uygun ucuz fiyata full orijinal telefon bisiklet laptop masa koltuk cekyat buzdolabi hic kullanilmadi kullanilmamis ilk sahibinden alici yazmasin aramasin lutfen dikkat bu ve ile ama daha en da de ki mi az ya metre`.split(/\s+/));
// Baştan sona kalın ünlülü ve I'lı söz: BATARYASI, AYNI, KULLANIM
const kalinMi = (s) => s.length > 3 && /^[^EİÖÜQWX]*$/.test(s) && /[AIOU][^AIOU]+I/.test(s);
const turkceMi = (s) => /[ÇĞİÖŞÜçğışöü]|(?:LI|DIR|TIR|LIK|SIZ|INDA|INDAN|ILDI|ILIR|MIS|YOR|SIN|NIN|LARI|ARIM)$/.test(s) || kalinMi(s) || SIRADAN.has(sade(s)) || Object.hasOwn(SOZLUK, sade(s));

/** Peş peşe büyük harfle yazılmış yerler. Kısaltma ve model adları sayılmaz. */
export function bagiranYerler(metin) {
  const c = [];
  const cokSatir = (metin.match(/\n\s*\S/g)?.length ?? 0) >= 3;
  for (const satir of metin.matchAll(/[^\n]+/g)) {
    // "TEKNİK ÖZELLİKLER:" ara başlıktır, bağırmak değil
    if (cokSatir && satir.index > 0 && (satir[0].match(/\p{L}+/gu)?.length ?? 0) <= 3) continue;
    let dizi = null;
    // "MARKA AB12CD 24 İNÇ 144 HZ MONİTÖR" ürün künyesidir
    const kunye = (satir[0].match(/[\p{L}\p{N}]*\d[\p{L}\p{N}]*/gu)?.length ?? 0) >= 4;
    const kapat = () => {
      // "ASUS TUF GAMING" model adıdır, "ÇOK TEMİZ KULLANILDI" bağırmaktır: Türkçe sözcük sayısına bakılır
      if (dizi && dizi.harf >= 9 && !(kunye && dizi.turkce < 4) && (dizi.turkce >= 2 || (dizi.turkce && dizi.n >= 4))) c.push({ bas: dizi.bas, son: dizi.son });
      dizi = null;
    };
    for (const m of satir[0].matchAll(/[\p{L}\p{N}]+/gu)) {
      const s = m[0], bas = satir.index + m.index;
      if (/^\d+$/.test(s) || KISALTMA.has(sade(s)) || (/\d/.test(s) && s === buyuk(s))) continue;      // araya girebilir, diziyi bozmaz
      if (!buyukMu(s) && !(dizi && s === buyuk(s) && s.length === 1)) { kapat(); continue; }
      dizi ??= { bas, n: 0, harf: 0, turkce: 0 };
      dizi.n++;
      if (turkceMi(s)) dizi.turkce++;
      dizi.harf += s.length;
      dizi.son = bas + s.length;
    }
    kapat();
  }
  return c;
}

// İngilizce klavyeyle yazılan "GARANTISI" "garantısı" olmasın: ince ünlüden sonra ı gelmez, bu köklerde de hiç gelmez
const INCE_KOK = /^(garanti|fiyat|ilan|ilk|iki|bir|biri|hic|icin|ihtiyac|iade|indirim|siyah|kitap|limit|iyi|dijital|bilgi|birlikte|yeni|temiz)/;
const kucukTr = (s) => {
  const kok = sade(s).match(INCE_KOK)?.[0].length ?? 0;
  let k = kucuk(s), onceki = '';
  k = k.slice(0, kok).replace(/ı/g, 'i') + k.slice(kok);
  return k.replace(/[aeıioöuü]/g, (h) => (onceki = h === 'ı' && /[eiöü]/.test(onceki) ? 'i' : h));
};

// Türkçe olduğu belli olmayan ve içinde I geçen söz (GIGABYTE) "gıgabyte" olmasın, olduğu gibi kalsın
const kucult = (s) => (KISALTMA.has(sade(s)) ? s : OZEL[sade(s)] ?? HARFSIZ[sade(s)] ?? (turkceMi(s) ? kucukTr(s) : s.length < 4 || s.includes('I') ? s : kucuk(s)));

/** hepsi: tek sözcük kalmış başlık gibi, dizi aramadan bütün metni küçült */
export function bagirmayiKes(metin, hepsi = false) {
  const yerler = hepsi && metin === buyuk(metin) ? [{ bas: 0, son: metin.length }] : bagiranYerler(metin);
  return uygula(metin, yerler.map((p) => ({
    ...p,
    yeni: metin.slice(p.bas, p.son).replace(/[\p{L}\p{N}]+/gu, (s) => (/\d/.test(s) ? s : kucult(s))).replace(/([.!?]\s+)(\p{Ll})/gu, (_, n, h) => n + buyuk(h))
      .replace(/^\p{Ll}/u, (h) => (/[.!?]\s*$/.test(metin.slice(0, p.bas)) ? buyuk(h) : h)),
  })));
}

/** iphone -> iPhone, 128gb -> 128 GB, macbook air -> MacBook Air */
export function adlariDuzelt(metin, kesin = false) {
  return metin
    .replace(/(\d) ?(gb|tb|hz|mhz|ghz|cm|kg|tl|mah)(?![\p{L}])/giu, (_, n, b) => `${n} ${OZEL[sade(b)]}`)
    .replace(/(?<![\p{L}\p{N}])[İIı]([3579])(?=[ -]?\d{3,5}|\s|$)/gu, 'i$1')
    .replace(/(\d+)['’]?(?:l[ıiuü]k)\b(?= ?(?:gb|hafıza|telefon|$))/giu, '$1 GB')
    .replace(SOZCUK, (s) => (!kesin && KARARSIZ.has(sade(s)) && s === kucuk(s) ? s : buyukMu(s) && OZEL[sade(s)] === basHarf(kucuk(OZEL[sade(s)] ?? '')) ? s : OZEL[sade(s)] ?? s))
    .replace(/\b(\d{3}) (?=(?:SSD|HDD)\b)/g, '$1 GB ')
    .replace(/\bps ?([1-5])\b/gi, 'PS$1')
    .replace(/\b(iPhone(?: \w+)?|MacBook|iPad|Galaxy \w+|Redmi(?: \w+)?|Honor \w+|Xiaomi \w+)((?: (?:pro|max|plus|mini|air|ultra|note|fe|se|lite))+)\b/gi, (_, a, b) => a + b.replace(/ \w+/g, (x) => (/ (fe|se)$/i.test(x) ? x.toUpperCase() : ` ${x[1].toUpperCase()}${x.slice(2).toLowerCase()}`)));
}

const KUCUK_KALAN = new Set(['ve', 'ile', 'de', 'da', 'mi', 'için', 'ya', 'cm', 'kg', 'mah', 'mm', 'ms', 'iphone', 'ipad', 'x']);
/** Başlıkta her sözcüğün ilk harfini büyütür, zaten karışık yazılmış olanlara (iPhone, 5G) dokunmaz. */
// a52, s23, wh-1000xm4: model kodu
const KOD = /^(?!i[3579])\p{Ll}{1,4}-?\d{2,}[\p{Ll}\d-]*$/u;
export const baslikHarfi = (s) => basHarf(s.replace(/\S+/g, (x) => (KOD.test(x) ? x.toUpperCase() : x === kucuk(x) && !KUCUK_KALAN.has(x) ? basHarf(x) : x)));
