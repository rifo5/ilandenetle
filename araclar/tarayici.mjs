// Testler ve görüntü araçları için: kurulu Chrome ya da Edge'i görünmeden açar, sunucuyu başlatır.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const KOK = new URL('../', import.meta.url);
export const UYGULAMA = new URL('uygulama/', KOK);

export async function tarayiciAc(secenek = {}) {
  for (const channel of ['chrome', 'msedge']) {
    try { return await chromium.launch({ channel, headless: true, ...secenek }); } catch (h) { if (channel === 'msedge') throw h; }
  }
}

export const bosPort = () => new Promise((tamam) => {
  const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => tamam(port)); });
});

/** calistir.py'yi başlatır. Dönüş: { adres, port, kapat } */
export async function sunucuAc(...arg) {
  const port = await bosPort();
  const p = spawn('python', ['-X', 'utf8', fileURLToPath(new URL('calistir.py', KOK)), '--tarayici-acma', '--port', String(port), ...arg], { windowsHide: true });
  let cikti = '';
  await new Promise((tamam, hata) => {
    p.stdout.on('data', (d) => { cikti += d; if (cikti.includes('Kapatmak için')) tamam(); });
    p.stderr.on('data', (d) => { cikti += d; });
    p.on('exit', (k) => hata(new Error(`sunucu kapandı (${k}): ${cikti}`)));
  });
  return { port, adres: `http://127.0.0.1:${port}/ilandenetle/`, cikti: () => cikti, kapat: () => new Promise((t) => { p.removeAllListeners('exit'); p.on('exit', t); p.kill(); }) };
}
