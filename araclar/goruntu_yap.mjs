// README görselleri: node araclar/goruntu_yap.mjs   (docs/kullanim.gif, masaustu.png, telefon.png)
// Yalnızca uygulamanın kendi örnek ilanlarını kullanır.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import gifenc from 'gifenc';
import { KOK, sunucuAc, tarayiciAc } from './tarayici.mjs';

const { GIFEncoder, applyPalette, quantize } = gifenc;
const yol = (ad) => fileURLToPath(new URL(`docs/${ad}`, KOK));
mkdirSync(yol(''), { recursive: true });
const s = await sunucuAc(), t = await tarayiciAc();
const dugme = (p, ad) => p.getByRole('button', { name: ad, exact: true });
async function sayfa(secenek) {
  const b = await t.newContext({ locale: 'tr-TR', ...secenek }), p = await b.newPage();
  await p.addInitScript(() => { navigator.clipboard.writeText = async () => {}; });
  await p.goto(s.adres);
  await p.evaluate(() => document.fonts.ready);
  return p;
}

async function gif() {
  const p = await sayfa({ viewport: { width: 1280, height: 880 }, deviceScaleFactor: 0.75 });
  await p.evaluate(() => {
    const i = document.createElement('div');
    i.id = 'imlec';
    i.popover = 'manual';
    Object.assign(i.style, { position: 'fixed', inset: 'auto', margin: '0', padding: '0', border: '0', background: 'none', left: '640px', top: '300px', pointerEvents: 'none', overflow: 'visible' });
    i.innerHTML = '<svg viewBox="0 0 24 24" style="width:34px;height:34px;stroke:#fff;stroke-width:1.6;fill:#111"><path d="M5 2l14 12-6.500 .7L16.500 22l-3 1.300-3.800-7.200L5 20z"/></svg>';
    document.body.append(i);
    i.showPopover();
  });
  const kareler = [];
  const cek = async (sure) => {
    const { data, width, height } = PNG.sync.read(await p.screenshot());
    kareler.push({ data: new Uint8Array(data), width, height, sure });
  };
  let x = 640, y = 300;
  const git = async (hx, hy) => {
    for (let i = 1; i <= 5; i++) {
      const k = 1 - (1 - i / 5) ** 2;
      await p.evaluate(([a, b]) => { const m = document.getElementById('imlec'); m.style.left = `${a}px`; m.style.top = `${b}px`; }, [x + (hx - x) * k, y + (hy - y) * k]);
      await cek(45);
    }
    [x, y] = [hx, hy];
  };
  // Pencere açılınca imleç altında kalmasın diye yeniden en üste alınır
  const uste = () => p.evaluate(() => { const m = document.getElementById('imlec'); m.hidePopover(); m.showPopover(); });
  const tikla = async (hedef, bekle = 350) => {
    const k = await hedef.boundingBox();
    await git(k.x + k.width / 2, k.y + Math.min(k.height / 2, 60));
    await p.mouse.move(x, y);
    await cek(120);
    await p.mouse.down();
    await p.mouse.up();
    await uste();
    // Düşen şerit gerçek zamanla değil, kare kare çekilir
    for (const an of await p.evaluate(() => document.querySelector('.dusen') ? [90, 230, 380, 520, 660, 790] : [])) {
      await p.evaluate((ms) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = ms; }), an);
      await cek(70);
    }
    await p.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    await p.waitForTimeout(60);
    await cek(bekle);
  };

  await cek(700);
  await tikla(dugme(p, 'Telefon'), 1100);
  for (let i = 1; i <= 4; i++) { await p.evaluate((d) => scrollTo(0, d), i * 52); await cek(60); }
  await cek(900);
  await tikla(dugme(p, 'Pil sağlığı kaç?'), 500);
  await tikla(dugme(p, 'Yüzde kaç?'), 200);
  await p.keyboard.type('8'); await cek(150);
  await p.keyboard.type('6'); await cek(350);
  await tikla(dugme(p, 'İlana yaz'), 600);
  await tikla(dugme(p, 'Çizik, kırık var mı?'), 300);
  await tikla(dugme(p, 'Var'), 250);
  await p.locator('#s-ek').fill('Sol alt köşede 1 cm çizik'); await cek(500);
  await tikla(dugme(p, 'İlana yaz'), 600);
  for (const [a, b] of [['Değişen parça var mı?', 'Yok'], ['Garantisi var mı?', 'Bitti'], ['Türkiye kayıtlı mı?', 'Türkiye cihazı'], ['Neden satıyorsun?', 'Yenisini aldım'], ['Kargo kimden?', 'Alıcı öder']]) {
    await tikla(dugme(p, a), 220);
    await tikla(dugme(p, b), 260);
  }
  await cek(900);
  await tikla(dugme(p, 'Açıklamayı kopyala'), 2600);

  const { width, height } = kareler[0], n = width * height;
  // Bütün karelerden örnek alınıp tek palet çıkarılır, renkler kareden kareye oynamasın
  const ornek = new Uint8Array(Math.ceil(kareler.length / 4) * Math.ceil(n / 7) * 4);
  let o = 0;
  for (let i = 0; i < kareler.length; i += 4) for (let j = 0; j < n; j += 7) { ornek.set(kareler[i].data.subarray(j * 4, j * 4 + 4), o); o += 4; }
  const palet = quantize(ornek.subarray(0, o), 255), bos = palet.length;
  const g = GIFEncoder();
  let onceki = null;
  for (const k of kareler) {
    const d = applyPalette(k.data, palet), cikti = d.slice();
    // Değişmeyen nokta saydam yazılır, dosya küçülür
    if (onceki) for (let i = 0; i < n; i++) if (d[i] === onceki[i]) cikti[i] = bos;
    g.writeFrame(cikti, width, height, { ...(onceki ? {} : { palette: [...palet, [0, 0, 0]] }), delay: k.sure, transparent: !!onceki, transparentIndex: bos, dispose: 1 });
    onceki = d;
  }
  g.finish();
  writeFileSync(yol('kullanim.gif'), g.bytes());
  console.log(`gif: ${kareler.length} kare, ${(kareler.reduce((a, k) => a + k.sure, 0) / 1000).toFixed(1)} sn, ${(g.bytes().length / 1e6).toFixed(2)} MB`);
}

async function duragan() {
  const m = await sayfa({ viewport: { width: 1280, height: 1070 }, deviceScaleFactor: 1.25, colorScheme: 'dark' });
  await dugme(m, 'Bisiklet').click();
  await m.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  for (const [soru, secenek] of [['Kadro boyu kaç?', 'M'], ['Kaç vites?', '21'], ['Faturası var mı?', 'Var'], ['Takas olur mu?', 'Olmaz']]) { await dugme(m, soru).click(); await dugme(m, secenek).click(); }
  await m.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
  await m.screenshot({ path: yol('masaustu.png') });
}
async function telefon() {
  const p = await sayfa({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await dugme(p, 'Çekyat').click();
  await p.screenshot({ path: yol('telefon.png') });
}
const hangi = process.argv[2];
await Promise.all([!hangi || hangi === 'gif' ? gif() : 0, !hangi || hangi === 'png' ? Promise.all([duragan(), telefon()]) : 0]);
await t.close();
await s.kapat();
