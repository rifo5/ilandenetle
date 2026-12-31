// simge.svg'den png simgeleri üretir: node araclar/simge_yap.mjs
import { readFileSync } from 'node:fs';
import { tarayiciAc, UYGULAMA } from './tarayici.mjs';

const svg = readFileSync(new URL('simge.svg', UYGULAMA), 'utf8');
const t = await tarayiciAc();
for (const [ad, boy, tam] of [['simge-192', 192], ['simge-512', 512], ['simge-maske', 512, true]]) {
  const s = await t.newPage({ viewport: { width: boy, height: boy } });
  // Maske simgesinde telefon kenarları kırpar: resim ortada, zemin kenara kadar
  await s.setContent(tam
    ? `<body style="margin:0;background:linear-gradient(#e4e8e6 38%,#173c54 38% 41%,#2b6a94 41%)">${svg.replace('<svg ', `<svg width="${boy}" height="${boy}" style="scale:.86;display:block" `).replace(/<rect.*?\/>|<path d="M0 96a.*?\/>|<path d="M0 190h.*?\/>/g, '')}`
    : `<body style="margin:0;background:none">${svg.replace('<svg ', `<svg width="${boy}" height="${boy}" style="display:block" `)}`);
  await s.screenshot({ path: new URL(`${ad}.png`, UYGULAMA).pathname.slice(1).replaceAll('%20', ' '), omitBackground: !tam });
  await s.close();
}
await t.close();
