import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { KOK } from '../araclar/tarayici.mjs';
import { ORNEKLER } from '../uygulama/ornekler.js';
import { taslakYaz } from '../uygulama/denetim/taslak.js';
import { denetle } from '../uygulama/denetim/denetle.js';
import { KATEGORILER } from '../uygulama/denetim/sorular.js';

test('README\'deki örnek, sayılar ve bağlantılar programla aynı', () => {
  const r = readFileSync(new URL('README.md', KOK), 'utf8'), x = ORNEKLER[0];
  const cevaplar = { pil: { secim: 'yaz', ek: '86' }, kusur: { secim: 1, ek: 'Sol alt köşede 1 cm çizik' }, degisen: { secim: 0 }, garanti: { secim: 1 }, kayit: { secim: 0 }, neden: { secim: 0 }, kargo: { secim: 0 } };
  const t = taslakYaz({ ...x, cevaplar });
  for (const s of [x.baslik, ...x.aciklama.split('\n'), t.baslik, t.fiyat, ...t.metin.split('\n')]) assert.ok(r.includes(s), s);
  const yeni = denetle({ baslik: t.baslik, aciklama: t.metin, fiyat: t.fiyat, kategori: x.kategori }).puan;
  assert.ok(r.includes(`${denetle(x).puan} puan, ASILMAZ`) && r.includes(`${yeni} puan, ASILIR`));

  assert.equal(Object.keys(KATEGORILER).length, 10);
  assert.ok(r.includes(`${new Set(Object.values(KATEGORILER).flatMap((k) => k.alanlar)).size} ayrı soru`));
  const n = readdirSync(new URL('tests/', KOK)).filter((d) => d.endsWith('.test.mjs')).reduce((a, d) => a + (readFileSync(new URL(`tests/${d}`, KOK), 'utf8').match(/^\s*test\(/gm)?.length ?? 0), 0);
  // Döngüyle çoğalan testler: dört ekran boyu ve iki tema, dosyada birer kez yazılı
  assert.ok(r.includes(`${n + 3 + 1} test`), `testler: ${n + 4}`);
  for (const [, y] of r.matchAll(/(?:src="|\]\()(?!https?:)([^")]+)/g)) assert.ok(existsSync(new URL(y, KOK)), y);
});
