# İlanDenetle

**İlanın günlerdir duruyor, kimse yazmıyor.** Buraya yapıştır: alıcının soracağı ama senin yazmadığın şeyleri çıkarsın, güven düşüren sözleri göstersin, yerine asılacak temiz ilanı yazsın.

Sayfa bir sokak duvarıdır. Sol tarafa kendi ilanını asarsın, altında "Garantisi var mı?", "Kargo kimden?" gibi koparmalı şeritler sallanır. Bildiğini kopardıkça cevabı sağdaki temiz ilana yazılır.

Bilmediğini uydurmaz: yeni ilandaki her bilgi ya senin metninden ya da verdiğin cevaptan gelir.

**[Tarayıcıda aç](https://rifo5.github.io/ilandenetle/)**, kurulum istemez, telefonda da çalışır.

![Sarı kâğıttaki kötü ilanın altından soru şeritleri koparılıyor, cevaplar sağdaki beyaz ilana yazılıyor, puanı 61'den 92'ye çıkıyor](docs/kullanim.gif)

## Önce, sonra

Programdaki uydurma örnek. Soldaki yapıştırıldı, yedi şerit koparıldı, sağdaki çıktı:

<table>
<tr><th width="50%">24 puan, ASILMAZ</th><th width="50%">92 puan, ASILIR</th></tr>
<tr valign="top"><td>

**ACİL SATILIK İPHONE 11!!! KAÇIRMAYIN**

14500

ÇOK TEMİZ KULLANILDI sıfır ayarında 128gb telefon!!!<br>
kutusu faturası var. son fiyat pazarlık yok<br>
takas olmaz, ölücüler yazmasın. son fiyat dedim<br>
ararsan sıfır beş yüz sıfır sıfır sıfır sıfır sıfır sıfır sıfır

</td><td>

**iPhone 11, 128 GB, faturalı**

14.500 TL

Çok temiz kullanıldı 128 GB telefon.<br>
Kutusu faturası var.<br>
Takas olmaz.

Diğer bilgiler:
- Pil sağlığı %86.
- Kusuru: Sol alt köşede 1 cm çizik.
- Değişen ya da onarılan parçası yok.
- Garantisi bitti.
- Türkiye’den alındı, kayıtlı cihaz.
- Yenisini aldığım için satıyorum.
- Kargo ücretini alıcı öder.
- Fiyat sabit.

</td></tr>
</table>

## Başlat

En kısası [rifo5.github.io/ilandenetle](https://rifo5.github.io/ilandenetle/) adresini açmak. Kendi bilgisayarında çalıştırmak istersen [Python](https://www.python.org/downloads) 3.9 ya da üstü gerekir. Kurarken **Add python.exe to PATH** kutusunu işaretle.

1. Bu sayfada **Code > Download ZIP** de ve klasörü çıkar.
2. `baslat.bat` dosyasına çift tıkla. Kurulacak bir şey yok, internet de istemez.
3. İlanını sarı kâğıda yapıştır. Önce denemek istersen altındaki örneklerden birine bas.

**Uygulama olarak yükle:** Chrome ya da Edge'de adres çubuğunun sağındaki yükleme simgesine bas. Android'de Chrome menüsünden **Ana ekrana ekle** de. İlanDenetle kendi penceresiyle açılır, sonra internet de `baslat.bat` da gerekmez.

**İnternetsiz telefondan:** `telefondan-kullan.bat` dosyasını aç, yazdığı adresi aynı Wi-Fi'daki telefonunda aç. İlanların hangi cihazda yazdıysan orada kalır.

## Neler yapıyor

- **Eksikleri sorar:** Telefonda pil sağlığı ve kayıt, bisiklette kadro boyu, çekyatta ölçü ve kat. On ayrı kategori, 39 ayrı soru. Kategoriyi yazıdan kendisi anlar.
- **Neyin alıcı kaçırdığını gösterir:** "Acil", "ölücüler yazmasın", üst üste "son fiyat", büyük harf, kapora isteme, 1 TL fiyat. Her birinin yanında nedeni yazar.
- **Numaranı ve kişisel bilgini yakalar:** Rakamla, noktalarla ya da "sıfır beş yüz…" diye yazıyla saklanmış telefon, IBAN, kimlik numarası, IMEI, e-posta.
- **Çelişkiyi söyler:** Bir yerde "faturalı", bir yerde "faturası yok" yazmışsan.
- **Temizini yazar:** Başlığı, fiyatı, bölümlere ayrılmış açıklamayı. Zaten satır satır yazdıysan düzenini bozmaz, yalnızca temizler.
- **Son söz sende:** Çıkardığı her sözü geri koyabilir, yeni metni elle düzenleyebilirsin.
- **Fotoğraf sırası önerir:** Kategoriye göre önce neyi, sonra neyi çekeceğini listeler.
- **İlanlarını saklar:** Kendiliğinden kaydeder. Örnekler kayıtlarına karışmaz.

<p>
  <img src="docs/masaustu.png" alt="Koyu temada örnek bisiklet ilanı, altında kalan soru şeritleri, yanında temiz ilan" width="72%">
  <img src="docs/telefon.png" alt="Telefon boyunda örnek çekyat ilanı ve şeritler" width="25%">
</p>

## Ne kadar doğru buluyor?

Bir donanım forumunun herkese açık ikinci el ilanlarıyla denedim, sonucu tek tek elle saydım. Her grup programın daha önce görmediği ilanlardı. Bir grupta çıkan hataları düzeltip sıradakine geçtim.

| | 1. grup | 2. grup | 3. grup |
|---|---|---|---|
| İlan | 28 | 30 | 22 |
| "Bunu yazmamışsın" dediği | 242 | 245 | 192 |
| aslında yazılmış olan | 6 | 5 | 12 |
| "Bunu yazmışsın" dediği | 113 | 137 | 100 |
| aslında yazılmamış olan | 1 | 3 | 5 |
| Güven uyarısı | 19 | 26 | 7 |
| boş yere verilen | 4 | 4 | 2 |
| Yeni metninde bozukluk kalan ilan | 3 | 3 | 5 |
| Kategorisi doğru bulunan ilan | 19 | 20 | 18 |

Yani yeni metin aşağı yukarı yedi ilanda bir elle düzeltme istedi. Üçüncü gruptaki hatalar da düzeltildi ama ondan sonra yeni bir grupla ölçmedim. İlanların çoğu bilgisayar parçasıydı. **Kopyalamadan önce sağdaki metni bir oku.**

## İlanların nereye gidiyor?

Hiçbir yere. Yazdıkların tarayıcının kendi deposunda durur, sayfanın internete bağlanması [CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) ile kapalıdır. Tarayıcı verilerini temizlersen kayıtlı ilanların da silinir.

İnternetteki sayfayı GitHub barındırır. Sayfayı açtığını görür, yazdıklarını görmez.

`baslat.bat` yalnızca kendi bilgisayarına (`127.0.0.1`) açılır. `telefondan-kullan.bat` sayfayı ev ağına da açar ama ağdakiler yalnızca boş sayfayı görür, senin ilanlarını göremez.

## Sınırları

- Yapay zekâ yok, sözcük kalıpları var. Alışılmadık bir anlatımı kaçırabilir, imayı ve şakayı anlamaz.
- Yukarıdaki ölçüm forum ilanlarıyla yapıldı. Sahibinden ve Letgo ilanlarıyla ölçülmedi. Bisiklet, mobilya, giyim ve kitap yalnızca uydurma ilanlarla denendi.
- Puan benim verdiğim ağırlıklarla çıkar. İlanın satılıp satılmayacağını söylemez.
- Fiyat önermez, piyasaya bakmaz. İlan sitelerinin kurallarını da bilmez.
- Fotoğrafını görmez, yalnızca ne çekeceğini söyler.
- Araba, ev ve iş ilanı için soruları yok.
- Türkçe ilanlar için. İngilizce metinde yalnızca birkaç şeyi tanır.
- Kayıtlı ilanlar tarayıcıya ve adrese bağlıdır. İnternetteki sayfada yazdığın, `baslat.bat` ile açılanda görünmez. 8017 portu doluysa başka porttan açılır, o zaman eski ilanların görünmez. Program bunu söyler.
- `telefondan-kullan.bat` ile açılan adres ancak bilgisayarda o pencere açıkken çalışır ve `http` olduğu için telefona yüklenemez. Yüklemek için internetteki sayfayı kullan.
- Uygulama olarak yükleme koşulları ve çevrimdışı açılış denendi, yükleme penceresinin kendisine tıklanmadı.
- Gerçek bir telefonda, Firefox'ta ve Safari'de denenmedi. Telefon görünümü Chrome'da telefon boyutuyla denendi. Yalnızca Windows 11'de çalıştırıldı.

## Nasıl çalışıyor

1. **`denetim/metin.js`** yazıyı Türkçe harfsiz küçük harfe çevirir ama uzunluğunu değiştirmez. Bulunan yer böylece asıl metinde birebir işaretlenir.
2. **`denetim/sorular.js`** kategorileri ve soruları tutar. Her soru, cevabının metinde geçip geçmediğini de, cevabın ilana hangi cümleyle yazılacağını da bilir.
3. **`denetim/kaliplar.js`** güven düşüren sözleri, **`gizli.js`** numara ve kişisel bilgileri arar.
4. **`denetim/taslak.js`** çıkarılacak sözleri cümleyi bozmadan keser, kalanı bölümlere dizer. Bozmadan kesemiyorsa dokunmaz, "kendin düzelt" der.
5. **`denetim/denetle.js`** puanı verir. Sağdaki puan ayrı hesaplanmaz, yeni ilan aynı denetimden geçer.
6. **`sw.js`** dosyaların kopyasını tutar, sayfa çevrimdışı da açılır. **`calistir.py`** yalnızca `uygulama` klasörünü sunan küçük bir sunucudur.

Çatısız JavaScript ve Python'un kendi kütüphanesi. Yazı tipleri [Saira Stencil One](https://fonts.google.com/specimen/Saira+Stencil+One) ve [Overpass](https://overpassfont.org), [lisansları](uygulama/yazitipi/LICENSE.txt) yanında.

## Geliştirme

```bash
npm install
npm test
```

70 test bir dakikadan kısa sürer, arayüz testleri kurulu Chrome ya da Edge'i görünmeden kullanır. README görselleri `node araclar/goruntu_yap.mjs` ile üretilir.

Yeni soru eklemek için `sorular.js` içindeki `ALANLAR`'a bir kayıt, kategorinin listesine de adını yaz. Test, her cevabın kendi sorusunca tanındığını kendiliğinden denetler.

## Sırada ne var

- Sahibinden ve Letgo'da sık satılan ürünlerle yeni bir ölçüm
- Araba ve ev ilanı için kategori şablonları
- Kendi yazdığın eski ilanlarla fiyat karşılaştırma
