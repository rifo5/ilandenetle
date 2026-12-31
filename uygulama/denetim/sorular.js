// Alıcının soracağı sorular. Her soru üç şey bilir: metinde cevabı var mı, nasıl cevaplanır, cevap ilana hangi cümleyle yazılır.
// `ara` kalıpları sade() metinde çalışır, bu yüzden küçük ve Türkçe harfsizdir.
import { basHarf, bul, kesisir, sirala } from './metin.js';

const SAYI = '(?:\\d+(?:[.,]\\d+)?|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|bir ?kac|yarim)';
const SURE = `${SAYI}(?: ?bucuk)? ?(?:gun|hafta|ay|yil|sene)`;
// Bir ilin adı geçiyorsa alıcı nereden alacağını biliyordur
const ILLER = 'adana|adiyaman|afyon|aksaray|amasya|ankara|antalya|artvin|aydin|balikesir|bartin|bilecik|bingol|bitlis|bolu|burdur|bursa|canakkale|cankiri|corum|denizli|diyarbakir|duzce|edirne|elazig|erzincan|erzurum|eskisehir|gaziantep|giresun|gumushane|hakkari|hatay|igdir|isparta|istanbul|izmir|kahramanmaras|karabuk|karaman|kars|kastamonu|kayseri|kilis|kirikkale|kirklareli|kirsehir|kocaeli|konya|kutahya|malatya|manisa|mardin|mersin|mugla|nevsehir|nigde|osmaniye|rize|sakarya|samsun|siirt|sinop|sivas|sanliurfa|sirnak|tekirdag|trabzon|tunceli|yalova|yozgat|zonguldak';
const nokta = (s) => (/[.!?]$/.test(s) ? s : `${s}.`);
const cumle = (s) => nokta(basHarf(s.trim()));

/** Grupların sırası, yeni ilandaki bölümlerin sırasıdır. */
export const GRUPLAR = {
  giris: '', ozellik: 'Özellikleri', durum: 'Durumu', yaninda: 'Yanında verilenler', belge: 'Garanti ve fatura', teslim: 'Teslimat ve takas',
};

const yazi = (soru, ornek, yaz = cumle, ek = {}) => ({ soru, ornek, yaz, ...ek });
const sayi = (soru, birim, min, max, yaz) => ({ soru, birim, min, max, yaz, sayi: true, ornek: '' });

// Hiç açılmamış ürünün çalışıp çalışmadığı, çizik olup olmadığı sorulmaz
const ACILMAMIS = /\b(?:kapali kutu(?![^.\n]{0,30}\b(?:al(?:di|in|ma)|indirim))|(?:kutusu |paketi |ambalaji )?(?:hic )?acilma(?:di|mis))\w*/;

const ALANLAR = {
  urun: {
    soru: 'Tam modeli ne?', ad: 'Marka ve model', onem: 3, grup: 'giris',
    neden: 'Alıcı aramaya modeli yazar. Model yoksa ilanın aramada çıkmaz.',
    yaz: yazi('Marka ve model', 'Marka, model, yıl'),
  },
  hafiza: {
    soru: 'Kaç GB?', ad: 'Hafıza', onem: 3, grup: 'ozellik',
    neden: 'Aynı modelin fiyatı hafızasına göre değişir.',
    ara: [/\b(16|32|64|128|256|512|825) ?(gb|gig\w*|'?l[iu]k)\b/, /\b[12] ?(tb|tera\w*)\b/, /\b\d{1,2} ?(gb)? ?[/+] ?(64|128|256|512)\b/, /\bhafiza\w*[^.\n]{0,8}\d/],
    secenek: ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB'].map((x) => [x, `Hafızası ${x}.`]),
    yaz: sayi('Başka', 'GB', 4, 8192, (x) => `Hafızası ${x} GB.`),
  },
  pil: {
    soru: 'Pil sağlığı kaç?', ad: 'Pil sağlığı', onem: 3, grup: 'durum',
    neden: 'Telefonda en çok sorulan şey. Ayarlar > Pil bölümünde yazar.',
    ara: [/\b(pil|batarya|battery|bat)\b[^.\n]{0,24}?(%|yuzde)? ?\d{2,3}\b/, /(%|yuzde) ?\d{2,3} ?(pil|batarya|sagli[kg])/, /\bpil\w*[^.\n]{0,24}(degis|yeni|gidiyor|goturuyor|goster)/, /\bbatarya\w*[^.\n]{0,12}(degis|yeni|gidiyor|goturuyor|goster)/, /\bsarj\w*[^.\n]{0,20}\d+ ?(gun|saat)/, /\bbir sarj\w*[^.\n]{0,20}(gid|gun|saat)/],
    secenek: [['Telefon göstermiyor', 'Pil sağlığını telefon göstermiyor.', yazi('Bir şarjla ne kadar gidiyor?', 'bir gün', (x) => `Pil sağlığını telefon göstermiyor, bir şarjla ${x} gidiyor.`, { zorunsuz: true })]],
    yaz: sayi('Yüzde kaç?', '%', 1, 100, (x) => `Pil sağlığı %${x}.`),
  },
  degisen: {
    soru: 'Değişen parça var mı?', ad: 'Değişen parça', onem: 3, grup: 'durum',
    neden: 'Söylenmeyen değişen parça, buluşmada pazarlığı bitirir.',
    ara: [/\bdegis(en|im|ti|mis|medi|tiril\w*|meyen)\w*/, /\borijinal (ekran|parca|pil|batarya)/, /\b(ekran|pil|batarya|kasa)\w* orijinal/, /\b(tamir|onarim|onaril|servis)\w*/, /\b(hic )?acilma(di|mis)\w*/],
    secenek: [['Yok', 'Değişen ya da onarılan parçası yok.'], ['Var', '', yazi('Ne değişti, nerede?', 'Pil, yetkili serviste', (x) => `Değişen parçası: ${nokta(x)}`)]],
  },
  kayit: {
    soru: 'Türkiye kayıtlı mı?', ad: 'Kayıt', onem: 3, grup: 'belge',
    neden: 'Kaydı olmayan yurt dışı telefon bir süre sonra hatta kapanır.',
    ara: [/\bkayit(li|siz|i)\b(?! ?ses)/, /\bimei\b/, /\byurt ?disi/, /\b(tr|turkiye) (cihaz|telefon|garanti)\w*/, /\bpasaport/, /\bbtk\b/],
    secenek: [['Türkiye cihazı', 'Türkiye’den alındı, kayıtlı cihaz.'], ['Yurt dışı, kayıtlı', 'Yurt dışından geldi, kaydı yapıldı.'], ['Yurt dışı, kayıtsız', 'Yurt dışından geldi, kaydı yapılmadı.']],
  },
  hesap: {
    soru: 'Hesaptan çıkıldı mı?', ad: 'Hesap', onem: 1, grup: 'teslim',
    neden: 'Eski hesabı duran telefonu yeni sahibi kullanamaz.',
    ara: [/\b(icloud|google|apple|mi|samsung)? ?hesa[bp]\w*/, /\bicloud\b/, /\bsifirla(n|ya|y)\w*/],
    secenek: [['Sıfırlayıp vereceğim', 'Hesabımdan çıkıp sıfırlanmış olarak teslim edeceğim.']],
  },
  islemci: {
    soru: 'İşlemcisi ne?', ad: 'İşlemci', onem: 3, grup: 'ozellik',
    neden: 'Bilgisayarda fiyatı en çok belirleyen parça.',
    ara: [/\b(core )?i ?[3579]\b/, /\bi[3579]-?\d{3,5}\w*/, /\bryzen\b/, /\bultra ?[579]\b/, /\bceleron|pentium|xeon|athlon|snapdragon x\b/, /\bm[1-5]\b( (pro|max|air|cip|islemci))?/, /\bislemci\w*/],
    yaz: yazi('İşlemci', 'Intel i5-1135G7', (x) => `İşlemci: ${nokta(x)}`),
  },
  ram: {
    soru: 'RAM kaç GB?', ad: 'RAM', onem: 3, grup: 'ozellik',
    neden: 'Alıcı kendi işine yetip yetmeyeceğini buradan anlar.',
    ara: [/\b\d{1,3} ?(gb|gig\w*)? ?(ddr\d\w* ?)?(ram|bellek)\b/, /\bram\w*[^.\n]{0,8}\d{1,3}\b/, /\b(4|8|12|16|24|32|64) ?(gb)? ?[/+] ?\d{3}\b/, /\b(4|8|12|16|24|32|64) ?gb,? \d(\d\d)? ?[gt]b\b/, /\bram\b[^\n]{0,40}\d ?(\(x\d\))? ?gb/],
    secenek: ['8 GB', '16 GB', '32 GB'].map((x) => [x, `${x} RAM.`]),
    yaz: sayi('Başka', 'GB', 1, 512, (x) => `${x} GB RAM.`),
  },
  disk: {
    soru: 'Diski kaç GB?', ad: 'Disk', onem: 3, grup: 'ozellik',
    neden: 'SSD mi, kaç GB: alıcı ilk bunları karşılaştırır.',
    ara: [/\b(ssd|hdd|nvme|m\.?2)\b/, /\b(disk|depolama)\w*/],
    secenek: ['256 GB SSD', '512 GB SSD', '1 TB SSD'].map((x) => [x, `${x}.`]),
    yaz: yazi('Başka', '256 GB SSD ve 1 TB HDD'),
  },
  ekrankarti: {
    soru: 'Ekran kartı ne?', ad: 'Ekran kartı', onem: 2, grup: 'ozellik',
    neden: 'Oyun ya da çizim için bakan alıcı ilk bunu sorar.',
    ara: [/\b(rtx|gtx|rx|mx|arc) ?\d{3,4}\w*/, /\bekran kart\w*/, /\b[2-5]0[5-9]0( ?ti)?\b/, /\b(nvidia|geforce|radeon|iris|uhd graphics)\b/, /\bmacbook\b/],
    secenek: [['Dahili', 'Ekran kartı dahili.']],
    yaz: yazi('Ekran kartı', 'RTX 3050 4 GB', (x) => `Ekran kartı: ${nokta(x)}`),
  },
  ekran: {
    soru: 'Ekranı kaç inç?', ad: 'Ekran', onem: 1, grup: 'ozellik',
    neden: 'Çantaya sığar mı diye bakılır.',
    ara: [/\b\d{2}([.,]\d)? ?(inc|inch|"|'')/, /\b1[0-9][.,]\d\b/, /\b\d{2,3} ?ekran\b/],
    yaz: sayi('Ekran boyu', 'inç', 5, 120, (x) => `Ekranı ${x} inç.`),
  },
  sarjsure: {
    soru: 'Şarjı kaç saat?', ad: 'Pil süresi', onem: 2, grup: 'durum',
    neden: 'Okula, kütüphaneye götürecek olan alıcı bunu sorar.',
    ara: [/\b(pil|batarya|sarj)\w*[^.\n]{0,24}(\d|saat|dakika|yeni|degis|bitik|bitti|olu|tutmuyor|gidiyor|iyi)/, /\d ?(saat|sa)\b[^.\n]{0,12}(pil|batarya|sarj|gid)/, /\bfis(e|te) takili/],
    secenek: [['Yalnızca fişte çalışıyor', 'Pili bitik, yalnızca fişe takılıyken çalışıyor.']],
    yaz: sayi('Şarjsız kaç saat gidiyor?', 'saat', 0.5, 30, (x) => `Pili yaklaşık ${x} saat gidiyor.`),
  },
  calisiyor: {
    soru: 'Çalışıyor mu?', ad: 'Çalışma durumu', onem: 3, grup: 'durum',
    neden: 'Çalıştığını yazmayan ilan, bozuk olduğunu düşündürür.',
    ara: [/\bcalis(iyor|ir|mi|ma|an|mak|tir)\w*/, /\b(ariza|bozuk)\w*/, /\bsorunu? yok/, /\b(sorunsuz|sikintisiz|problemsiz)\b/, ACILMAMIS],
    secenek: [['Her şeyi çalışıyor', 'Her şeyi çalışıyor.'], ['Arızası var', '', yazi('Ne çalışmıyor?', 'Sol hoparlörden ses gelmiyor', (x) => `Arızası: ${nokta(x)}`)]],
  },
  kol: {
    soru: 'Kaç kol var?', ad: 'Kol', onem: 2, grup: 'yaninda',
    neden: 'İkinci kol pahalıdır, alıcı hesaba katar.',
    ara: [/\b(kol(u|lu|lar\w*)?|joystick|gamepad|dualsense|dualshock|joy-?con)\b/],
    secenek: [['1 kol', 'Bir kolu var.'], ['2 kol', 'İki kolu var.'], ['Kolu yok', 'Kolu yok.']],
  },
  oyun: {
    soru: 'Oyun veriyor musun?', ad: 'Oyunlar', onem: 1, grup: 'yaninda',
    neden: 'Yanında gelen oyun, aynı fiyata bir adım öne geçirir.',
    ara: [/\boyun(u|lar|lari|suz)?\b[^.\n]{0,30}(var|yok|ver|dahil|hediye|birlikte)/, /\b\d+ (adet )?oyun\b/, /\boyunsuz\b/, /\byanindaki oyunlar\b/],
    secenek: [['Oyun yok', 'Yanında oyun yok.'], ['Var', '', yazi('Hangileri?', 'Oyun adları', (x) => `Yanındaki oyunlar: ${nokta(x)}`)]],
  },
  kadro: {
    soru: 'Kadro boyu kaç?', ad: 'Kadro boyu', onem: 3, grup: 'ozellik',
    neden: 'Boyu uymayan bisiklet alınmaz. Alıcı önce kendine uyar mı diye bakar.',
    ara: [/\bkadro\w*[^.\n]{0,14}(\d|\b(xs|s|m|l|xl|small|medium|large)\b)/, /\b(\d{2}([.,]\d)?|xs|s|m|l|xl|small|medium|large)( ?(cm|inc|"))? (kadro|beden)/, /\bkadro boy\w*/],
    secenek: ['S', 'M', 'L', 'XL'].map((x) => [x, `Kadro boyu ${x}.`]),
    yaz: yazi('Başka', '18 inç, 1.70-1.80 boya uygun', (x) => `Kadro boyu ${nokta(x)}`),
  },
  jant: {
    soru: 'Kaç jant?', ad: 'Jant', onem: 3, grup: 'ozellik',
    neden: 'Yetişkin bisikleti mi, çocuk bisikleti mi olduğu buradan anlaşılır.',
    ara: [/\b[1-3]\d([.,]\d)? ?('|"|inc|lik|luk)? ?(jant|teker)\w*/, /\bjant\w*[^.\n]{0,8}\d{2}/, /\b700 ?c\b/],
    secenek: ['26', '27,5', '28', '29'].map((x) => [x, `${x} jant.`]),
    yaz: sayi('Başka', 'jant', 12, 36, (x) => `${x} jant.`),
  },
  vites: {
    soru: 'Kaç vites?', ad: 'Vites', onem: 2, grup: 'ozellik',
    neden: 'Yokuşlu yerde oturan alıcı buna bakar.',
    ara: [/\bvites\w*/, /\b\d ?x ?\d{1,2} ?(shimano|sram|microshift)/],
    secenek: [['Vitessiz', 'Vitessiz.'], ['7', '7 vites.'], ['21', '21 vites.'], ['24', '24 vites.']],
    yaz: sayi('Başka', 'vites', 1, 36, (x) => `${x} vites.`),
  },
  bakim: {
    soru: 'Bakımı yapıldı mı?', ad: 'Bakım', onem: 2, grup: 'durum',
    neden: 'Alıcı üstüne ne kadar masraf çıkacağını bilmek ister.',
    ara: [/\bbakim(i|lari)?\b[^.\n]{0,30}(yap|ist[ei]|gerek|yeni|gec|tam|\d)/, /\bson bakimi\b/, /\bbakimsiz/, /\b(zincir|balata|fren|lastik)\w*[^.\n]{0,20}(yeni|degis|ayar)/],
    secenek: [['Yakında yapıldı', '', yazi('Ne zaman, ne yapıldı?', 'Ekimde, zincir ve fren balatası', (x) => `Son bakımı: ${nokta(x)}`)], ['Bakım istiyor', 'Bakım istiyor, fiyatı buna göre.']],
  },
  olcu: {
    soru: 'Ölçüleri kaç?', ad: 'Ölçü', onem: 3, grup: 'ozellik',
    neden: 'Odasına, kapısından içeri sığacak mı? Ölçü yoksa kimse yola çıkmaz.',
    ara: [/\b\d{2,3}([.,]\d)? ?(cm)? ?[x*×] ?\d{2,3}/, /\b\d{2,3}([.,]\d+)? ?(cm|santim|metre|mt)\b/, /\b(en|boy|genislik|yukseklik|derinlik|uzunluk)\w*[^.\n]{0,6}\d/],
    yaz: yazi('En, boy, yükseklik', '200 x 90 x 80 cm', (x) => `Ölçüleri ${nokta(/[a-z]/i.test(x.replace(/x/gi, '')) ? x : `${x} cm`)}`),
  },
  malzeme: {
    soru: 'Neyden yapılmış?', ad: 'Malzeme', onem: 2, grup: 'ozellik',
    neden: 'Suntayla masif ağacın fiyatı aynı olmaz.',
    ara: [/\b(ahsap|masif|mdf|sunta\w*|metal|demir|celik|cam|plastik|kumas|deri|kadife|ceviz|mese|kayin|cam agaci|bambu|rattan|keten|laminat|lam)\b/],
    secenek: [['Masif ahşap', 'Masif ahşap.'], ['Sunta, MDF', 'Sunta ve MDF.'], ['Metal', 'Metal.'], ['Kumaş', 'Kumaş kaplı.']],
    yaz: yazi('Başka', 'Metal ayaklı, cam tablalı'),
  },
  tasima: {
    soru: 'Kaçıncı kattan?', ad: 'Taşıma', onem: 2, grup: 'teslim',
    neden: 'Kat, asansör ve sökülüp sökülmediği nakliye fiyatını belirler.',
    ara: [/\basansor\w*/, /\b(\d+|giris|zemin|birinci|ikinci|ucuncu|dorduncu|besinci)\.? kat(ta|tan|inda)?\b/, /\b(demonte|sokul\w*|sokup|sokulebilir)\b/],
    secenek: [['Asansör var', 'Asansörlü binadan alınacak.'], ['Asansör yok', '', yazi('Kaçıncı kat?', '3. kat', (x) => `${basHarf(/^\d+\.?$/.test(x) ? `${parseInt(x, 10)}. kat` : x)}, asansör yok.`)], ['Giriş kat', 'Giriş kattan alınacak.']],
  },
  nakliye: {
    soru: 'Nakliye kimden?', ad: 'Nakliye', onem: 3, grup: 'teslim',
    neden: 'Büyük eşyada alıcının ilk sorusu.',
    ara: [/\b(nakliye|tasima|kargo)\w*[^.\n]{0,24}(alici|bana|bende|benden|ait|size|sizden|dahil|yok|yapa?m|ucretsiz|anlas|karsi|ayarla)\w*/, /\balici\w*[^.\n]{0,14}(nakliye|tasi|kargo|al(ir|acak))\w*/, /\bucretsiz (nakliye|kargo|teslim)/, /\b(yerinden|evden|kapidan) (teslim|alin)\w*/],
    secenek: [['Alıcı ayarlar', 'Nakliyeyi alıcı ayarlar.'], ['Ben getiririm', '', yazi('Nereye kadar?', 'aynı ilçe içinde', (x) => `Nakliye benden: ${nokta(x)}`)]],
  },
  kapasite: {
    soru: 'Kaç kilo, kaç litre?', ad: 'Kapasite', onem: 3, grup: 'ozellik',
    neden: 'Kalabalık eve yeter mi, buradan anlaşılır.',
    ara: [/\b\d{1,4}([.,]\d)? ?(kg|kilo|lt|litre|l|btu|watt|w|kisilik|programli)\b/],
    yaz: yazi('Kapasite', '8 kg ya da 450 litre', (x) => `Kapasitesi ${nokta(x)}`),
  },
  enerji: {
    soru: 'Enerji sınıfı ne?', ad: 'Enerji sınıfı', onem: 1, grup: 'ozellik',
    neden: 'Elektrik faturasını düşünen alıcı sorar.',
    ara: [/\ba ?\+{1,3}/, /\benerji\w*/, /\b[a-g] sinifi\b/],
    secenek: ['A', 'B', 'C', 'D'].map((x) => [x, `Enerji sınıfı ${x}.`]),
    yaz: yazi('Başka', 'A++', (x) => `Enerji sınıfı ${nokta(x)}`),
  },
  beden: {
    soru: 'Bedeni ne?', ad: 'Beden', onem: 3, grup: 'ozellik',
    neden: 'Beden yoksa alıcı ilanı geçer.',
    ara: [/\b(xxs|xs|xl|xxl|xxxl|2xl|3xl|small|medium|large)\b/, /\b(3[2-9]|4[0-8])([.,]5)? ?(numara|no|beden)\b/, /\b(beden|numara|no)\w* ?:? ?([sml]|\d{2})\b/, /\b[sml] (beden|bedendir)\b/, /\b(standart|tek) beden\b/],
    secenek: ['S', 'M', 'L', 'XL'].map((x) => [x, `Bedeni ${x}.`]),
    yaz: yazi('Başka', '38 ya da 42 numara', (x) => `Bedeni ${nokta(x)}`),
  },
  giyim: {
    soru: 'Kaç kez giyildi?', ad: 'Kullanım', onem: 2, grup: 'durum',
    neden: '"Az giyildi" herkese göre değişir, sayı değişmez.',
    ara: [/\b(hic|bir|iki|uc|bir ?kac|\d+)( ?(kez|kere|defa|sefer))? giyil\w*/, /\betiket(li|i)\w*/, /\bgiyilme(di|mis)\w*/, /\b(sezon|kis|yaz) (giyil|kullanil)\w*/, new RegExp(`\\b${SURE}\\w* (giyil|kullanil)\\w*`)],
    secenek: [['Hiç, etiketi üstünde', 'Hiç giyilmedi, etiketi üstünde.'], ['1-2 kez', 'Bir iki kez giyildi.'], ['Bir sezon', 'Bir sezon giyildi.']],
    yaz: yazi('Başka', 'İki kış, haftada bir giyildi'),
  },
  orijinal: {
    soru: 'Orijinal mi?', ad: 'Orijinallik', onem: 2, grup: 'belge',
    neden: 'Yazmazsan alıcı en kötüsünü düşünür.',
    ara: [/\b(orijinal|orjinal|orginal|markasiz|replika|muadil)\w*/],
    secenek: [['Orijinal', 'Orijinal ürün.'], ['Markasız', 'Markasız ürün.']],
  },
  baski: {
    soru: 'Kaçıncı baskı?', ad: 'Baskı', onem: 3, grup: 'ozellik',
    neden: 'Hocanın istediği baskı değilse kitap işe yaramaz.',
    ara: [/\b(\d+\.?|birinci|ikinci|ucuncu|son) (baski|basim)\w*/, /\b(baski|basim)\w*[^.\n]{0,8}\d/, /\b20[0-3]\d\b/],
    yaz: yazi('Baskı ya da basım yılı', '5. baskı, 2024'),
  },
  cizili: {
    soru: 'Altı çizili mi?', ad: 'Sayfaların hâli', onem: 3, grup: 'durum',
    neden: 'Çizilmiş, çözülmüş kitap isteyen de var istemeyen de. Baştan bilsin.',
    ara: [/\bcizi(li|lmis|lme|k|m)\w*/, /\bcozul(mus|medi|memis)\w*/, /\bkaralan\w*/, /\b(not|yazi) (al|var|yok)\w*/, /\bfosforlu\b/],
    secenek: [['Tertemiz sayfa', 'Sayfalarında çizgi ve yazı yok.'], ['Kurşun kalem', 'Bazı sayfaları kurşun kalemle çizili.'], ['Fosforlu, tükenmez', 'Bazı sayfaları fosforlu ya da tükenmez kalemle çizili.'], ['Soruları çözülmüş', 'Soruları çözülmüş.']],
  },
  kusur: {
    soru: 'Çizik, kırık var mı?', ad: 'Kusur', onem: 3, grup: 'durum',
    neden: 'Kusuru sen söylersen güven, alıcı bulursa pazarlık doğar.',
    ara: [/\b(cizi[kg]|kirik|kirig|catla[kg]|ezi[kg]|gocu[kg]|leke|yirti[kg]|ariza|hasar|soku[kg]|darbe|bozuk|yipran|asin(ma|mis)|solma|solmus|kilcal|deforme|zarar)\w*/, /\bkusur(u|suz|lu|lari)?\b(?=[^.\n]{0,12}(yok|var|:))/, /\bpas(li|i|lanma|lanmis|siz)\b/, /\biz(i|ler|leri)? (yok|var)\b/, /\bolu piksel\w*/, /\b(hic\w*|her ?hangi)( bir)? (sorun|problem)\w*[^.\n]{0,10}yok/, /\b(sorunu|sikintisi|eksigi) (sikintisi )?yok/, /\bcalismiyor\w*/, ACILMAMIS],
    haric: [/\balti cizi\w*/, /\bbozuk para/],
    secenek: [['Yok', 'Bildiğim bir çiziği, kırığı ya da arızası yok.'], ['Var', '', yazi('Nerede, ne kadar?', 'Sol alt köşede 1 cm çizik', (x) => `Kusuru: ${nokta(x)}`)]],
  },
  sure: {
    soru: 'Ne kadar kullanıldı?', ad: 'Kullanım süresi', onem: 2, grup: 'giris',
    neden: '"Az kullanıldı" yerine süre yaz, alıcı kendisi karar versin.',
    ara: [new RegExp(`\\b${SURE}(dir|lik|liktir|dan|di)?\\b`), /\b20[0-3]\d\b/, /\b(hic )?(kullanilma(di|mis)|acilma(di|mis))\w*/, /\bhic kullanma\w*/, /\b(sifir kutu|sifir kapali kutu|kapali kutu(?![^.\n]{0,30}\b(?:al(?:di|in|ma)|indirim)))\w*/, /\bsifir(dir)?\b(?! (ayarinda|gibi|piyasa|fiyat|magaza|km|aratma|sayil|kapali))/, /\b(gecen|bu) (ay|yil|sene|hafta)\b/, /\byeni al(di|in)\w*/, /\b(?:ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)\w*[^.\n]{0,14}al(di|in)\w*/],
    haric: [new RegExp(`\\b${SURE}\\w* (daha )?(garanti|taksit)\\w*`), new RegExp(`\\b${SURE} once (test|sifirla|format|bakim|temizle|yika)\\w*`), new RegExp(`\\bgaranti(?!li)\\w*[^.\\n]{0,16}?${SURE}\\w*`), /\bgaranti(?!li)\w*(?:[^.\n]|\.(?=\d)){0,20}?20[0-3]\d/, /\b20[0-3]\d\W{0,3}\w{0,2} (tarihine )?(kadar|sonuna)[^.\n]{0,12}garanti/, /\b(aktif|fazla|pek|cok|surekli|duzenli|sik) (olarak )?kullanilma\w*/],
    secenek: [['Hiç', 'Hiç kullanılmadı.'], ['1 yıldan az', 'Bir yıldan az kullanıldı.'], ['1-2 yıl', '1-2 yıl kullanıldı.'], ['3 yıldan çok', '3 yıldan uzun kullanıldı.']],
    yaz: yazi('Başka', '8 ay', (x) => (/kullan|yasinda|yaşında/i.test(x) ? cumle(x) : `${basHarf(x.replace(/\.$/, ''))} kullanıldı.`)),
  },
  kutu: {
    soru: 'Yanında ne var?', ad: 'Yanında verilenler', onem: 2, grup: 'yaninda', coklu: true,
    neden: 'Eksik kablo ya da adaptör, alıcının cebinden çıkacak para demek.',
    ara: [/\bkutu\w*/, /\baksesuar\w*/, /\bsarj (alet|cihaz|adaptor|kablo)\w*/, /\b(adaptor|kablo|kilif|kulaklik|canta)\w*[^.\n]{0,30}(var|yok|ver|dahil|hediye|birlikte)/, /\byanin(da|a)\b/, /\bfull aksesuar/],
    parcalar: ['kutusu', 'şarj aleti', 'kablosu'],
    hicbiri: 'Yanında başka bir şey yok.',
  },
  garanti: {
    soru: 'Garantisi var mı?', ad: 'Garanti', onem: 3, grup: 'belge',
    neden: 'Garantisi süren ürün, bozulursa ne olacak sorusunu bitirir.',
    ara: [/\bgaranti\w*/],
    haric: [/\bgaranti (ed(er|iyor)|ver(ir|iyor))\w*/, /\b(memnuniyet|calisma) garanti\w*/],
    secenek: [['Sürüyor', 'Garantisi devam ediyor.', yazi('Ne zamana kadar?', 'Mart 2027', (x) => `Garantisi devam ediyor, bitişi ${nokta(x)}`, { zorunsuz: true })], ['Bitti', 'Garantisi bitti.'], ['Yok', 'Garantisi yok.']],
  },
  fatura: {
    soru: 'Faturası var mı?', ad: 'Fatura', onem: 3, grup: 'belge',
    neden: 'Fatura, ürünün senin olduğunu gösteren en kolay belge.',
    ara: [/\bfatura\w*/, /\b(satis )?fisi (var|yok|duruyor|mevcut)/],
    secenek: [['Var', 'Faturası var.'], ['Yok', 'Faturası yok.']],
  },
  neden: {
    soru: 'Neden satıyorsun?', ad: 'Satış nedeni', onem: 2, grup: 'giris',
    neden: 'Sebep yazmayınca alıcının aklına "bir sorunu mu var" gelir.',
    ara: [/\b(satis|satma) (neden|sebeb|sebep)\w*/, /\b\w+(dik|digim|digi|dugu|dugum|tigim|tigi|tugu|tugum|eceg\w+|acag\w+|mak|mek|m)? (icin|diye|dolayi) (satiyor|satilik|satilacak|satis|elden cik)\w*/, /\bihtiya[cg]\w*[^.\n]{0,14}(yok|kalma|fazla|dolayi|nedeni)/, /\bihtiyac fazlasi/, /\byeni(si|sini|ye)?( bir tane)? (al(di|in|ac)|gec)\w*/, /\b(kullanmiyor|kullanamiyor|kullanmadi)\w*/, /\bmezun\b/, /\b(tasin|askere|yurt disina|sehir degis)\w*/, /\bhediye (geldi|gelmis|edildi)/, /\bihtiyactan\b/, /\b(o|bu) (yuzden|nedenle|sebeple)\b[^.\n]{0,24}\bsat/, /\bnakit ihtiyac\w*/, /\bvazgec\w*/, /\b(kenarda|rafa|rafta|dolaba|dolapta|kosede|bosta) (kal|kaldir|dur|yat)\w*/, /\byeni (bilgisayar|telefon|laptop|bisiklet|\w+) al(di|in|ac)\w*/, /\bfazlali[kg]\w*/, /\bgec(ti[gk]\w*|ecegim\w*|is) (icin|yap\w*|oturu|dolayi)/],
    secenek: [['Yenisini aldım', 'Yenisini aldığım için satıyorum.'], ['Kullanmıyorum', 'Artık kullanmadığım için satıyorum.'], ['Taşınıyorum', 'Taşındığım için satıyorum.'], ['Mezun oluyorum', 'Mezun olduğum için satıyorum.']],
    yaz: yazi('Başka', 'Hediye geldi, bende zaten var'),
  },
  kargo: {
    soru: 'Kargo kimden?', ad: 'Kargo', onem: 2, grup: 'teslim',
    neden: 'Başka şehirdeki alıcı bunu bilmeden yazmaz.',
    ara: [/\bkargo\w*[^.\n]{0,26}(alici(ya|dan|da|nin|nindir)?\b|bana|bende|benden|ait|size|sizden|dahil|yok|olmaz|yapa?m|yapmiyor|gondermiyor|ucretsiz|bedava|karsi|satici|ode)\w*/, /\balici\w*[^.\n]{0,8}\bode\w*/, /\bkargo ucreti\w*[^.\n]{0,40}(kabul|ait|oder)/, /\bucretsiz kargo/, /\b(sadece|yalniz(ca)?|yalniz) elden/, /\bkarsi odemeli/, /\belden (teslim )?(sadece|yalniz)/],
    secenek: [['Alıcı öder', 'Kargo ücretini alıcı öder.'], ['Ben öderim', 'Kargo ücreti benden.'], ['Kargo yok', 'Kargo yok, yalnızca elden teslim.']],
  },
  elden: {
    soru: 'Nereden alırım?', ad: 'Elden teslim', onem: 2, grup: 'teslim',
    neden: 'İlçe ya da semt yeter. Açık adresini ilana yazma.',
    ara: [/\belden\b(?! ele)/, /\b(teslim|gorul|bulus)\w*[^.\n]{0,20}(\w+(da|de|dan|den|ta|te|'da|'de))\b/, /\b(elden teslim yok|elden olmaz)/, /\bgelip (al|gor|bak|test)\w*/, new RegExp(`\\b(${ILLER})\\b`)],
    haric: [/\b(sadece|yalniz(ca)?) elden\b(?! teslim \w)/],
    secenek: [['Elden olmaz', 'Elden teslim yok, yalnızca kargo.']],
    yaz: yazi('İlçe ya da semt', 'Kadıköy', (x) => `Elden teslim: ${nokta(basHarf(x))}`),
  },
  takas: {
    soru: 'Takas olur mu?', ad: 'Takas', onem: 2, grup: 'teslim',
    neden: 'Yazmazsan bunu soran mesajlara tek tek cevap verirsin.',
    ara: [/\btakas(?!la)\w*/],
    secenek: [['Olmaz', 'Takas düşünmüyorum.'], ['Olur', '', yazi('Neyle?', 'Tablet', (x) => `Takas olur: ${nokta(x)}`)]],
  },
};

const TELEFON_URUN = [/\bi ?phone ?(se|x[sr]?|\d{1,2}e?)\b/, /\bip ?1[0-9]\b/, /\b(samsung|galaxy|xiaomi|redmi|poco|huawei|honor|oppo|realme|vivo|oneplus|nokia|general mobile|gm|reeder|tecno|infinix|casper|omix|motorola|moto|pixel|nothing phone)\b[^.\n]{0,18}?(\b[a-z]{0,4}\d{1,4}[a-z]{0,4}\b|\bnote\b|\bedge\b|\bfold\b|\bflip\b|\bvia\b)/, /\b[asmz]\d{2}\b( ultra| fe| plus| ?5g)?/, /\bredmi note\b/];
const PC_URUN = [/\bmacbook( (air|pro))?\b/, /\b(ideapad|thinkpad|thinkbook|legion|yoga|loq|vivobook|zenbook|tuf|rog|expertbook|pavilion|victus|omen|probook|elitebook|envy|aspire|nitro|predator|swift|inspiron|vostro|latitude|xps|alienware|abra|tulpar|semruk|excalibur|nirvana|katana|modern|matebook|surface|satellite)\b/, /\b(lenovo|asus|acer|hp|dell|msi|monster|casper|huawei|toshiba|samsung|apple|game garaj|hometech)\b[^.\n]{0,16}?\b[a-z]{0,3}\d{1,4}[a-z0-9-]*\b/];
const MARKALAR = 'msi|gigabyte|rampage|corsair|kingston|sandisk|seagate|wd|intel|amd|nvidia|geforce|radeon|rtx|gtx|rx|ryzen|core|garmin|amazfit|tp-?link|zyxel|microsoft|creative|edifier|haylou|soundcore|baseus|everest|sony|samsung|lg|philips|jbl|canon|nikon|fujifilm|gopro|dji|logitech|razer|steelseries|hyperx|anker|bose|sennheiser|marshall|xiaomi|apple|huawei|lenovo|asus|aoc|benq|dell|hp|epson|brother|tcl|vestel|arcelik|beko|bosch|siemens|profilo|altus|regal|vestfrost|electrolux|whirlpool|dyson|tefal|arzum|fakir|karcher|philco|sunny|hisense|toshiba|casio|kindle|rowenta|delonghi|nespresso|bianchi|salcano|kron|mosso|carraro|bisan|trek|giant|specialized|scott|cannondale|merida|cube|ghost|b.?twin|decathlon|rockrider|riverside|umit|corelli|sedona|geotech|belderia|whistle|orbea|kuota|focus|xpg|phanteks|palit|zotac|sapphire|biostar|asrock|thermaltake|deepcool|nzxt|crucial|havit';
// "Salcano 26 jant": 26 model değil, ölçüdür
const OLCU_DEGIL = '(?! ?(?:jant|inc|vites|kg|kilo|lt|litre|gb|tb|hz|mhz|watt|tl|bin|lira|ay|yil|gun|kisilik|numara|beden)\\b)';
const MARKA_MODEL = new RegExp(`\\b(${MARKALAR})\\b[^.\\n]{0,20}?(\\b[a-z]{0,6}[- ]?\\d{1,4}[a-z0-9-]*\\b${OLCU_DEGIL}|\\b(ii|iii|iv|rcx|xrs|xct|ts|city|trex|snoop|ares|marlin|talon|rockhopper|serisi)\\b)`);
/** Metinde geçen marka: { bas, son } ya da undefined */
export const markaBul = (sadeMetin) => bul(new RegExp(`\\b(?:${MARKALAR})\\b`), sadeMetin)[0];
// Markası listede olmasa da model kodu: "EQ-3800", "9070XT", "d41". "ddr5", "240mm" kod değildir.
const KOD = /\b(?!(?:ddr|gddr|sata|usb|hdmi|ip|wifi|wi|am|lga|rev|cl|ps|win|windows|no|tl|gb|hz|x)-?\d)[a-z]{1,6}-?\d{2,5}[a-z]{0,3}\b|\b\d{4,5}(xt|x3d|x|f|k|kf|ti)\b/;
const EL_URUN = [MARKA_MODEL, KOD, /\b(airpods|ipad|apple watch|kindle|galaxy (tab|buds|watch)|firebuds|freebuds)\b/];
const KONSOL_URUN = [/\b(ps ?[1-5]|playstation ?[1-5]?|xbox( one| series)?( ?[xs])?|nintendo|switch|steam ?deck|rog ally|wii|psp|ps vita)\b/];

const EL = ['kusur', 'garanti', 'fatura', 'sure', 'kutu', 'neden', 'takas', 'kargo', 'elden'];

/** Her kategorinin soruları, önemli olandan başlayarak. İkinci öğe o kategoriye özel ayarlardır. */
export const KATEGORILER = {
  telefon: { ad: 'Telefon', alanlar: ['urun', 'hafiza', 'pil', 'kusur', 'degisen', 'garanti', 'fatura', 'kayit', 'sure', 'kutu', 'neden', 'takas', 'kargo', 'elden', 'hesap'],
    ozel: { urun: { ara: TELEFON_URUN, yaz: yazi('Marka ve model', 'Samsung Galaxy S23') }, kutu: { parcalar: ['kutusu', 'şarj kablosu', 'adaptörü', 'kılıfı', 'kulaklığı'] } },
    tani: [/\b(i ?phone|(cep |akilli )?telefon(u|um|umu)?|galaxy [asmz]\d{1,2}|redmi|poco|note \d+ pro|batarya sagligi|pil sagligi|cep telefonu)\b/g] },
  bilgisayar: { ad: 'Bilgisayar', alanlar: ['urun', 'islemci', 'ram', 'disk', 'ekrankarti', 'kusur', 'garanti', 'fatura', 'sarjsure', 'degisen', 'sure', 'kutu', 'neden', 'takas', 'kargo', 'elden', 'ekran'],
    ozel: { urun: { ara: PC_URUN, yaz: yazi('Marka ve model', 'Lenovo IdeaPad 3') }, kutu: { parcalar: ['kutusu', 'şarj adaptörü', 'çantası', 'faresi'] }, degisen: { neden: 'Yükseltilen ya da onarılan parçayı alıcı baştan bilmek ister.' } },
    tani: [/\b(laptop\w*|notebook\w*|bilgisayar(i|im|imi)?(?! (masa|koltug|veya calisma))|macbook|elitebook|thinkpad|ideapad|vivobook|zenbook|victus|nitro 5|legion|omen|dizustu|toplama|oyuncu pc)\b/g], birlikte: [/\b(ryzen|i[3579]|m[1-5]|islemci)\b/, /\b(rtx|gtx|rx|ekran karti)\b/, /\bram\b/, /\b(ssd|hdd|nvme|depolama)\b/, /\banakart\b/] },
  konsol: { ad: 'Oyun konsolu', alanlar: ['urun', 'hafiza', 'kol', 'calisiyor', 'kusur', 'garanti', 'fatura', 'sure', 'kutu', 'oyun', 'neden', 'takas', 'kargo', 'elden'],
    ozel: { urun: { ara: KONSOL_URUN, yaz: yazi('Model', 'PlayStation 4 Slim') }, hafiza: { onem: 2 }, kutu: { parcalar: ['kutusu', 'güç kablosu', 'HDMI kablosu'] } },
    tani: [/\b(ps ?[2-5]|playstation|xbox|nintendo|konsol\w*|dualsense|dualshock|joy-?con)\b/g] },
  elektronik: { ad: 'Diğer elektronik', alanlar: ['urun', 'calisiyor', ...EL],
    ozel: { urun: { ara: EL_URUN, yaz: yazi('Marka ve model', 'Sony WH-1000XM4') }, kutu: { parcalar: ['kutusu', 'şarj aleti', 'kablosu', 'kumandası'] } },
    tani: [/\b(tablet\w*|galaxy tab|ipad|kalemli|kulaklik\w*|airpods|monitor\w*|televizyon\w*|tv|kamera\w*|gopro|drone|fotograf makinesi|hoparlor\w*|akilli saat|saat|yazici|modem|projeksiyon|lens|mikrofon\w*|direksiyon\w*|pedal|klavye\w*|mouse|fare|ekran karti|rtx|gtx|anakart\w*|islemci|ram|ssd|psu|guc kaynagi|sogutucu\w*|hifi|amfi|dac|kablo|sarj aleti|powerbank|adaptor|logitech|hyperx|razer|steelseries|rampage|jbl|sennheiser|thrustmaster|raspberry|arduino|3d yazici|filament|\d{4,5} ?(x3d|kf|xt)|[3-5]0[5-9]0 ti|\d{2,3} ?hz|fan(lar)?|power supply|80 ?plus|[abhxz][4-9][1-9]0(m\w{0,2}|i|e|g\d)?|am[45]|ddr[345])\b/g, /\b80 ?\+/g] },
  bisiklet: { ad: 'Bisiklet', alanlar: ['urun', 'kadro', 'jant', 'vites', 'kusur', 'fatura', 'bakim', 'sure', 'kutu', 'neden', 'takas', 'kargo', 'elden'],
    ozel: { urun: { ara: [MARKA_MODEL], yaz: yazi('Marka ve model', 'Bianchi RCX 226') }, fatura: { neden: 'Çalıntı bisiklet çok. Fatura bu kuşkuyu bitirir.' }, kutu: { parcalar: ['kilidi', 'pompası', 'ışığı', 'kaskı', 'sulukluğu'], ara: [/\b(kilit|kilidi|pompa|kask|isik|far|suluk|canta|bagaj|camurluk)\w*[^.\n]{0,24}(var|yok|ver|dahil|hediye|birlikte)/, /\byanin(da|a)\b/, /\baksesuar\w*/] }, garanti: {} },
    tani: [/\b(bisiklet\w*|bianchi|salcano|kron|mosso|carraro|bisan|jant|kadro)\b/g] },
  beyazesya: { ad: 'Beyaz eşya', alanlar: ['urun', 'kapasite', 'calisiyor', 'kusur', 'olcu', 'sure', 'garanti', 'fatura', 'nakliye', 'tasima', 'neden', 'takas', 'elden', 'enerji'],
    ozel: { urun: { ara: [MARKA_MODEL], yaz: yazi('Marka ve model', 'Arçelik 8103 YCM') }, olcu: { onem: 2 }, garanti: { onem: 2 }, fatura: { onem: 2 }, sure: { onem: 3 } },
    tani: [/\b(buzdolabi|camasir makinesi|bulasik makinesi|kurutma makinesi|firin|ocak|klima|derin dondurucu|supurge|mikrodalga|davlumbaz|aspirator|kombi|sofben|ankastre)\b/g] },
  mobilya: { ad: 'Mobilya, ev eşyası', alanlar: ['olcu', 'malzeme', 'kusur', 'sure', 'nakliye', 'tasima', 'elden', 'neden', 'takas'],
    ozel: { sure: { onem: 3 }, elden: { onem: 3 } },
    tani: [/\b(koltuk|kanepe|cekyat|masa(si)?|sandalye|dolap|gardirop|kitaplik|yatak|baza|karyola|sehpa|komodin|hali|perde|raf|tv unitesi|berjer|ranza|mobilya|avize|ayna|vestiyer|(calisma|bilgisayar|yemek) masasi)\b/g] },
  giyim: { ad: 'Giyim, ayakkabı', alanlar: ['beden', 'giyim', 'kusur', 'orijinal', 'neden', 'kargo', 'elden', 'takas'],
    ozel: { kargo: { onem: 3 } },
    tani: [/\b(mont|kaban|ceket|elbise|pantolon|kazak|gomlek|ayakkabi|bot|cizme|sneaker|spor ayakkabi|tisort|t-shirt|etek|abiye|canta|esofman|sweat\w*|hirka|jean|kot|beden|numara ayakkabi|gelinlik|takim elbise)\b/g] },
  kitap: { ad: 'Kitap', alanlar: ['baski', 'cizili', 'kusur', 'kargo', 'elden', 'takas'],
    ozel: { kargo: { onem: 3 }, kusur: { onem: 2, soru: 'Yırtık, eksik var mı?', ara: [/\b(eksik|yirti[kg]|kopuk|leke|islak|yipran|kivri[kl]|sokuk|cilt|kapa[kg]i)\w*/], secenek: [['Yok', 'Yırtık ya da eksik sayfası yok.'], ['Var', '', yazi('Nerede, ne kadar?', 'Kapağının köşesi kıvrık', (x) => `Kusuru: ${nokta(x)}`)]] } },
    tani: [/\b(kitap\w*|kitab\w*|roman|soru bankasi|ders notu|ders notlari|yayin(lari|evi)|sozluk|ansiklopedi|ales|kpss|yks|tyt|ayt|lgs|yds)\b/g] },
  diger: { ad: 'Diğer', alanlar: ['kusur', 'sure', 'fatura', 'kutu', 'olcu', 'neden', 'takas', 'kargo', 'elden'],
    ozel: { olcu: { onem: 1 }, fatura: { onem: 1 }, kutu: { onem: 1, parcalar: ['kutusu', 'kullanım kılavuzu'] } }, tani: [] },
};

const hazir = new Map();
/** Kategorinin soruları, özel ayarları işlenmiş hâlde. */
export function alanlar(kategori) {
  if (!hazir.has(kategori)) {
    const k = KATEGORILER[kategori] ?? KATEGORILER.diger;
    hazir.set(kategori, k.alanlar.map((id) => ({ id, ara: [], haric: [], ...ALANLAR[id], ...k.ozel[id] })));
  }
  return hazir.get(kategori);
}
export const alan = (kategori, id) => alanlar(kategori).find((a) => a.id === id);

/** Sorunun cevabı metinde nerede geçiyor? */
export function cevabiAra(a, sadeMetin) {
  const haric = a.haric.flatMap((r) => bul(r, sadeMetin));
  return a.ara.flatMap((r) => bul(r, sadeMetin)).filter((p) => !haric.some((h) => kesisir(h, p)));
}

const EK = '(?:y?[iu]m?[iu]?|s[iu](?:n[iu])?|m|l[ae]r\\w*)?\\b';
/** Tanıma sözcükleri ekleriyle birlikte: telefon, telefonu, telefonumu */
const tani = (k) => (k.ekli ??= k.tani.map((r) => new RegExp(r.source.replace(/\\b$/, EK), 'g')));

/** Metinden kategori tahmini. Hiçbir işaret yoksa null. */
export function kategoriBul(sadeBaslik, sadeAciklama) {
  // Linkin içindeki ve "PC, telefon ile uyumlu" sözündeki adlar ürünün kendisi değildir
  sadeAciklama = sadeAciklama.replace(/https?:\S+|[^.\n]{0,80}\b(uyumlu|takas)\w*/g, ' ');
  let en = null, enCok = 0;
  for (const [id, k] of Object.entries(KATEGORILER)) {
    // Aynı sözcük on kez geçse de bir sayılır
    const cesit = (m) => new Set(tani(k).flatMap((r) => bul(r, m).map((p) => m.slice(p.bas, p.son)))).size;
    let puan = cesit(sadeBaslik) * 3 + cesit(sadeAciklama);
    if (k.birlikte?.filter((r) => r.test(`${sadeBaslik} ${sadeAciklama}`)).length >= 3) puan += 40;
    if (puan > enCok) { en = id; enCok = puan; }
  }
  return en;
}

const rakam = (s) => Number(s.trim().replace(',', '.').replace(/^%/, ''));

/**
 * Cevabı ilana girecek cümleye çevirir: { cumle } ya da { hata }.
 * cevap: { secim: sıra no | 'yaz' | ['kutusu', ...] | 'hicbiri', ek: 'yazılan' }
 */
export function cevapCumlesi(a, cevap) {
  if (!cevap || cevap.gec) return { cumle: '' };
  const ek = (cevap.ek ?? '').replace(/\s+/g, ' ').trim();
  if (a.coklu) {
    if (cevap.secim === 'hicbiri') return { cumle: a.hicbiri };
    const d = [...(cevap.secim ?? []), ...(ek ? [ek.replace(/\.$/, '')] : [])];
    return d.length ? { cumle: `Yanında ${sirala(d)} veriliyor.` } : { hata: 'En az birini seç ya da yaz.' };
  }
  let g, hazirCumle = '';
  if (cevap.secim === 'yaz') g = a.yaz;
  else {
    const s = a.secenek?.[cevap.secim];
    if (!s) return { hata: 'Birini seç.' };
    [, hazirCumle, g] = s;
  }
  if (!g || (!ek && g.zorunsuz)) return { cumle: hazirCumle };
  if (!ek) return { hata: g.sayi ? 'Rakamla yaz.' : 'Burayı doldur.' };
  if (g.sayi) {
    const n = rakam(ek);
    if (Number.isNaN(n)) return { hata: 'Rakamla yaz.' };
    if (n < g.min || n > g.max) return { hata: `${String(g.min).replace('.', ',')} ile ${g.max} arasında olmalı.` };
    return { cumle: g.yaz(String(n).replace('.', ',')) };
  }
  return { cumle: g.yaz(ek) };
}
