// Ekran boyları, koyu tema ve okunabilirlik.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dugme, ortam, yaz } from './yardim.mjs';

const { sayfa } = await ortam(test);

for (const [ad, secenek] of [['telefon boyu', { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true }], ['küçük telefon, koyu', { viewport: { width: 320, height: 640 }, colorScheme: 'dark' }], ['tablet', { viewport: { width: 820, height: 1100 } }], ['geniş', { viewport: { width: 1920, height: 1000 } }]]) {
  test(`${ad}: yana taşma yok, düğmeler dokunulacak kadar büyük`, async () => {
    const p = await sayfa(secenek);
    const bak = () => p.evaluate(() => ({ tasma: document.documentElement.scrollWidth - innerWidth, kucuk: [...document.querySelectorAll('button, select, input:not([type=checkbox])')].filter((b) => b.offsetParent && (b.offsetHeight < 32 || b.offsetWidth < 28)).map((b) => b.textContent || b.id) }));
    assert.deepEqual(await bak(), { tasma: 0, kucuk: [] });
    await dugme(p, 'Telefon').click();
    if (secenek.isMobile) {
      await p.evaluate(() => { document.getElementById('sayi').textContent = ' (2)'; });
      assert.ok((await p.locator('.ust').boundingBox()).height < 75, 'menü tek satırda');
    }
    assert.deepEqual(await bak(), { tasma: 0, kucuk: [] });
    await dugme(p, 'Garantisi var mı?').click();
    const k = await p.locator('#soru').boundingBox();
    assert.ok(k.x >= 0 && k.x + k.width <= secenek.viewport.width);
    await dugme(p, 'Bitti').click();
    await yaz(p, { baslik: 'w'.repeat(200), aciklama: 'ÇokUzunBoşluksuzSöz'.repeat(30) });
    assert.equal((await bak()).tasma, 0);
  });
}

// WCAG AA: yazı ile altındaki renk arasında en az 4,5 (büyük yazıda 3) kat fark
for (const colorScheme of ['light', 'dark']) {
  test(`okunabilirlik, ${colorScheme}`, async () => {
    const p = await sayfa({ colorScheme });
    await dugme(p, 'Telefon').click();
    await dugme(p, 'Garantisi var mı?').click();
    await dugme(p, 'Bitti').click();
    await yaz(p, { fiyat: 'olmaz' });
    const kotu = await p.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const kagitsiz = (e) => e.closest('.ust, .yazi') && !e.closest('.levha');
      const rgb = (r) => { c.clearRect(0, 0, 1, 1); c.fillStyle = r; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
      const par = ([r, g, b]) => [r, g, b].map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i], 0);
      const kok = getComputedStyle(document.documentElement);
      const zemin = (e) => { if (kagitsiz(e)) return rgb(kok.getPropertyValue('--siva')); for (let x = e; x; x = x.parentElement) { const b = rgb(getComputedStyle(x).backgroundColor); if (b[3] > 250) return b; } return rgb(kok.getPropertyValue('--boya')); };
      const y = [];
      for (const e of document.querySelectorAll('body *')) {
        if (!e.offsetParent || e.closest('.gizle, .katman') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
        const st = getComputedStyle(e), a = par(rgb(st.color)), b = par(zemin(e.matches('textarea, input') ? e.parentElement : e));
        const oran = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), px = parseFloat(st.fontSize);
        if (oran < (px >= 24 || (px >= 18.6 && st.fontWeight >= 700) ? 3 : 4.5)) y.push(`${e.textContent.trim().slice(0, 25)} ${oran.toFixed(2)}`);
      }
      return y;
    });
    assert.deepEqual(kotu, []);
  });
}
