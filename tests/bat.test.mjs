// baslat.bat boşluklu ve Türkçe adlı temiz bir klasörde gerçekten açılıyor mu?
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KOK, bosPort } from '../araclar/tarayici.mjs';

const kok = fileURLToPath(KOK);
const gecici = mkdtempSync(join(tmpdir(), 'ilan-'));
const kopya = join(gecici, 'Yeni İlan (şık) & deneme');
for (const d of ['uygulama', 'calistir.py', 'baslat.bat', 'telefondan-kullan.bat']) cpSync(join(kok, d), join(kopya, d), { recursive: true });
test.after(() => rmSync(gecici, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));
const win = { skip: process.platform !== 'win32' && 'yalnızca Windows' };

test('bat dosyaları CRLF ve düz ASCII', () => {
  for (const d of ['baslat.bat', 'telefondan-kullan.bat']) {
    const m = readFileSync(join(kok, d), 'latin1');
    assert.match(m, /^[\x20-\x7e\t\r\n]+$/, d);
    assert.doesNotMatch(m, /(?<!\r)\n/, d);
  }
});

test('temiz kopyada çift tıklanmış gibi açılır', win, async () => {
  const port = await bosPort(), kayit = join(gecici, 'cikti.txt'), f = openSync(kayit, 'w');
  // Gerçek tarayıcı penceresi açmak yerine açılacak adresi yazan küçük bir program
  const acilan = join(gecici, 'acilan.txt'), sahte = join(gecici, 'sahte.py');
  writeFileSync(sahte, `import sys; open(${JSON.stringify(acilan)}, 'w').write(sys.argv[1])`);
  const p = spawn('cmd.exe', ['/d', '/s', '/c', `""${join(kopya, 'baslat.bat')}" --port ${port}"`], { cwd: tmpdir(), windowsVerbatimArguments: true, stdio: ['ignore', f, f], windowsHide: true, env: { ...process.env, ILANDENETLE_SESSIZ: '1', BROWSER: `python ${sahte.replaceAll('\\', '/')} %s` } });
  try {
    let y;
    for (let i = 0; i < 100 && !y; i++) { y = await fetch(`http://127.0.0.1:${port}/ilandenetle/`).catch(() => null); if (!y) await new Promise((r) => { setTimeout(r, 100); }); }
    assert.ok(y, `açılmadı: ${readFileSync(kayit, 'utf8')}`);
    assert.match(await y.text(), /İlanDenetle/);
    assert.match(readFileSync(kayit, 'utf8'), /İlanDenetle çalışıyor/);
    for (let i = 0; i < 50 && !existsSync(acilan); i++) await new Promise((r) => { setTimeout(r, 100); });
    assert.equal(readFileSync(acilan, 'utf8'), `http://127.0.0.1:${port}/ilandenetle/`);
  } finally {
    spawnSync('taskkill', ['/T', '/F', '/PID', String(p.pid)], { windowsHide: true });
    closeSync(f);
  }
});

test('Python yoksa ne yapılacağını söyler', win, () => {
  const y = spawnSync('cmd.exe', ['/d', '/s', '/c', `""${join(kopya, 'baslat.bat')}""`], { windowsVerbatimArguments: true, encoding: 'utf8', timeout: 20000, windowsHide: true, env: { SystemRoot: process.env.SystemRoot, PATH: `${process.env.SystemRoot}\\System32`, ILANDENETLE_SESSIZ: '1' } });
  assert.equal(y.status, 1);
  assert.match(y.stdout, /python\.org\/downloads/);
});
