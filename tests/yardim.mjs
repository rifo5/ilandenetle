import { sunucuAc, tarayiciAc } from '../araclar/tarayici.mjs';

/** Sunucu + görünmez tarayıcı. sayfa() her testte sıfırdan bir tarayıcı profiliyle açılır. */
export async function ortam(test, tarayiciSecenek) {
  const [s, t] = await Promise.all([sunucuAc(), tarayiciAc(tarayiciSecenek)]);
  let acik = [];
  test.afterEach(async () => { await Promise.all(acik.map((b) => b.close())); acik = []; });
  test.after(async () => { await t.close(); await s.kapat(); });
  const baglam = async (secenek = {}) => {
    const b = await t.newContext({ viewport: { width: 1280, height: 900 }, locale: 'tr-TR', reducedMotion: 'reduce', ...secenek });
    b.setDefaultTimeout(6000);
    // Test bilgisayarın gerçek panosuna dokunmasın
    await b.addInitScript(() => { if (navigator.clipboard) navigator.clipboard.writeText = async (x) => { window.kopya = x; }; });
    acik.push(b);
    return b;
  };
  const sayfa = async (secenek, adres = s.adres) => {
    const p = await (typeof secenek?.newPage === 'function' ? secenek : await baglam(secenek)).newPage();
    p.hatalar = [];
    p.on('pageerror', (e) => p.hatalar.push(String(e)));
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) p.hatalar.push(m.text()); });
    await p.goto(adres);
    return p;
  };
  return { s, baglam, sayfa };
}

export const dugme = (p, ad) => p.getByRole('button', { name: ad, exact: true });
export async function yaz(p, { baslik, fiyat, aciklama }) {
  if (baslik != null) await p.getByLabel('Başlık', { exact: true }).fill(baslik);
  if (fiyat != null) await p.getByLabel('Fiyat', { exact: true }).fill(fiyat);
  if (aciklama != null) await p.getByLabel('Açıklama', { exact: true }).fill(aciklama);
}
