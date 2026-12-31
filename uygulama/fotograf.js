// Fotoğraf sırası önerileri. Alıcının baktığı ve sonradan sorduğu şeylerden derlendi, bir sitenin kuralı değildir.
const SIRA = {
  telefon: ['Ekranı açık, önden', 'Arkası, kılıfsız', 'Dört kenarı ve köşeleri yakından', 'Çizik ya da kırık varsa tam o yer', 'Pil sağlığı ekranı', 'Kutusu ve yanında verdiklerin'],
  bilgisayar: ['Açık hâlde, önden', 'Klavyesi', 'Kapağı ve altı', 'Sistem bilgisi ekranı (işlemci, RAM)', 'Kusuru varsa yakından', 'Adaptörü ve yanında verdiklerin'],
  konsol: ['Televizyona bağlı, çalışırken', 'Konsolun önü ve arkası', 'Kolları, çubukları yakından', 'Kusuru varsa yakından', 'Kabloları, kutusu, oyunları'],
  elektronik: ['Bütünü, önden', 'Çalışırken', 'Üstündeki model etiketi', 'Kusuru varsa yakından', 'Kutusu, kablosu, kumandası'],
  bisiklet: ['Sağ yandan, bütünü', 'Vites ve zincir', 'Frenler ve lastikler', 'Kadronun altı ve birleşme yerleri', 'Paslı, çizik yerleri yakından', 'Yanında verdiklerin'],
  beyazesya: ['Kapağı kapalı, önden', 'Kapağı açık, içi', 'Çalışırken', 'Model etiketi ve enerji sınıfı', 'Çizik, pas varsa yakından'],
  mobilya: ['Bütünü, gündüz ışığında', 'Yandan ve arkadan', 'Açılıyorsa açık hâli', 'Kumaşı ya da ahşabı yakından', 'Leke, sökük, çizik varsa yakından', 'Yanında metreyle, boyu anlaşılsın'],
  giyim: ['Önden, düz zeminde', 'Arkadan', 'Beden ve marka etiketi', 'Kumaşı ya da tabanı yakından', 'Leke, yıpranma varsa yakından'],
  kitap: ['Ön kapağı', 'Arka kapağı', 'Baskı yılının yazdığı sayfa', 'İçinden iki sayfa', 'Çizili, yırtık yer varsa orası'],
  diger: ['Bütünü, önden', 'Arkadan ve yandan', 'Marka ya da model etiketi', 'Kusuru varsa yakından', 'Yanında verdiklerin'],
};
export const fotoSirasi = (kategori) => SIRA[kategori] ?? SIRA.diger;
