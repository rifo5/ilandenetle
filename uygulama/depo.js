// Kayıtlı ilanlar tarayıcının kendi deposunda durur, hiçbir yere gönderilmez.
const ILANLAR = 'ilandenetle.ilanlar', ACIK = 'ilandenetle.acik', TEMA = 'ilandenetle.tema';

const oku = (ad) => { try { return localStorage.getItem(ad); } catch { return null; } };
const yaz = (ad, deger) => {
  try { if (deger == null) localStorage.removeItem(ad); else localStorage.setItem(ad, deger); return true; } catch { return false; }
};

const metin = (x) => (typeof x === 'string' ? x : '');
/** Depodan gelen kaydı kontrol eder. Elle bozulmuş ya da eski bir kayıt sayfayı düşürmesin. */
export function duzelt(x) {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string') return null;
  const cevaplar = x.cevaplar && typeof x.cevaplar === 'object' && !Array.isArray(x.cevaplar) ? Object.entries(x.cevaplar).filter(([, c]) => c && typeof c === 'object') : [];
  return {
    id: x.id, tarih: Number(x.tarih) || 0, kategori: typeof x.kategori === 'string' ? x.kategori : null,
    baslik: metin(x.baslik), fiyat: metin(x.fiyat), aciklama: metin(x.aciklama), cevaplar: Object.fromEntries(cevaplar),
    elle: x.elle && typeof x.elle === 'object' ? { baslik: metin(x.elle.baslik), metin: metin(x.elle.metin) } : null,
    geriKoy: Array.isArray(x.geriKoy) ? x.geriKoy.filter((y) => typeof y === 'string') : [],
    foto: Array.isArray(x.foto) ? x.foto.filter((y) => typeof y === 'string') : [],
  };
}

export const yeniIlan = () => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, tarih: Date.now(), kategori: null, baslik: '', fiyat: '', aciklama: '', cevaplar: {}, geriKoy: [], foto: [], elle: null });
export const bosMu = (x) => !(x.baslik + x.fiyat + x.aciklama).trim() && !x.elle && !Object.keys(x.cevaplar).length;

export function ilanlar() {
  let d;
  try { d = JSON.parse(oku(ILANLAR) ?? '[]'); } catch { d = []; }
  return (Array.isArray(d) ? d : []).map(duzelt).filter(Boolean).sort((a, b) => b.tarih - a.tarih);
}

// Önce depodaki son hâl okunur: başka sekmede eklenen ilan ezilmesin
export const kaydet = (ilan) => yaz(ILANLAR, JSON.stringify([ilan, ...ilanlar().filter((x) => x.id !== ilan.id)]));
export const sil = (id) => yaz(ILANLAR, JSON.stringify(ilanlar().filter((x) => x.id !== id)));

export const acikId = () => oku(ACIK);
export const acikYaz = (id) => yaz(ACIK, id);
export const temaOku = () => oku(TEMA) ?? 'oto';
export const temaYaz = (t) => yaz(TEMA, t === 'oto' ? null : t);
export const DEPO_ADI = ILANLAR;
