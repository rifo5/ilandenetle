import { denetle } from './denetim/denetle.js';
import { taslakYaz } from './denetim/taslak.js';
import { KATEGORILER, alan, cevapCumlesi } from './denetim/sorular.js';
import { fiyatOku } from './denetim/fiyat.js';
import { fotoSirasi } from './fotograf.js';
import { ORNEKLER } from './ornekler.js';
import * as depo from './depo.js';

const $ = (id) => document.getElementById(id);
const azHareket = matchMedia('(prefers-reduced-motion: reduce)');

/** Öğe kurar. Metin her zaman metin olarak girer, HTML olarak yorumlanmaz. */
function o(ad, ozellik = {}, ...icerik) {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(ozellik)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...icerik.flat().filter((x) => x != null && x !== false));
  return e;
}
function simge(ad) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', `#i-${ad}`);
  s.setAttribute('aria-hidden', 'true');
  s.append(u);
  return s;
}

let ilan = depo.yeniIlan();
let ornek = false;
let hepsiAcik = false;
let sonuc = null, taslak = null, temizSonuc = null, sorular = [];
let yeniCevap = null;             // az önce cevaplanan soru, satırı bir an parlar
let kayitHatasi = false;

// ---------- hesap ----------

/** Bir ilanın denetimi, temiz taslağı ve taslağın denetimi. Sağdaki puan da aynı denetimden çıkar. */
function hesapla(x) {
  const s = denetle(x), t = taslakYaz({ ...x, kategori: s.kategori });
  const baslik = x.elle?.baslik ?? t.baslik, metin = x.elle?.metin ?? t.metin;
  return { sonuc: s, taslak: t, baslik, metin, temiz: denetle({ baslik, aciklama: metin, fiyat: t.fiyat, kategori: s.kategori }) };
}

const hukum = (p) => (p >= 85 ? ['ASILIR', 'iyi'] : p >= 50 ? ['AZ KALDI', 'orta'] : ['ASILMAZ', 'kotu']);

function muhur(yer, puan, ad) {
  yer.replaceChildren();
  yer.hidden = puan == null;
  if (puan == null) return;
  const [yazi, tur] = hukum(puan);
  yer.className = `muhur ${tur}`;
  yer.append(o('b', { 'aria-hidden': 'true' }, String(puan)), o('span', { 'aria-hidden': 'true' }, yazi), o('span', { class: 'gizle' }, `${ad}: 100 üzerinden ${puan}, ${yazi}`));
}

// ---------- sol kâğıt ----------

const ALANLAR = { baslik: $('baslik'), aciklama: $('aciklama') };

/** Yazının altındaki katmana aynı metni işaretleriyle yazar. */
function isaretle() {
  for (const [yer, kutu] of Object.entries(ALANLAR)) {
    const m = ilan[yer], p = sonuc.bulgular.flatMap((b) => b.parcalar).filter((x) => x.yer === yer && x.son > x.bas).sort((a, b) => a.bas - b.bas);
    const c = [];
    let son = 0;
    for (const x of p) {
      const bas = Math.max(x.bas, son);
      if (x.son <= bas) continue;
      c.push(m.slice(son, bas), o('mark', {}, m.slice(bas, x.son)));
      son = x.son;
    }
    c.push(m.slice(son), '\u200b');       // sondaki boş satır da yer kaplasın
    kutu.previousElementSibling.replaceChildren(...c);
  }
}

function kategoriYaz() {
  const s = $('kategori'), ad = KATEGORILER[sonuc.kategori]?.ad;
  s.options[0].textContent = !ilan.kategori && !sonuc.bos && sonuc.bulunan ? `${ad} (kendi buldu)` : 'Yazıdan anla';
  s.value = ilan.kategori ?? '';
}

function fiyatNotu() {
  const f = fiyatOku(ilan.fiyat), n = $('fiyat-notu');
  const hata = !!f && !f.tl;
  n.textContent = !f ? '' : hata ? f.hata : f.not ? `${f.yazi}. ${f.not}` : f.yazi === ilan.fiyat.trim() ? '' : f.yazi;
  n.classList.toggle('hata', hata || !!f?.temsili);
  if (hata) $('fiyat').setAttribute('aria-invalid', 'true'); else $('fiyat').removeAttribute('aria-invalid');
}

const SERIT_EN = 46;
/** Cevapsız sorular, kâğıdın altındaki koparmalı şeritler. */
function seritleriCiz() {
  const ul = $('seritler'), sigan = Math.max(4, Math.floor(ul.clientWidth / SERIT_EN));
  const hepsi = sorular.map((a) => ({ id: a.id, soru: a.soru, onem: a.onem }));
  if (!sonuc.bos && (!sonuc.fiyat?.tl || sonuc.fiyat.temsili)) hepsi.unshift({ id: 'fiyat', soru: 'Kaç para?', onem: 3 });
  const gorunen = hepsiAcik ? hepsi : hepsi.slice(0, sigan);
  const yer = sonuc.bos ? sigan : Math.max(1, Math.ceil(gorunen.length / sigan)) * sigan;
  ul.style.setProperty('--n', sigan);
  ul.replaceChildren(...Array.from({ length: yer }, (_, i) => {
    const x = gorunen[i];
    if (!x) return o('li', { class: sonuc.bos ? 'bos' : 'kopuk', 'aria-hidden': 'true' });
    return o('li', { class: x.onem === 3 ? 'onemli' : null }, o('button', { type: 'button', 'data-soru': x.id, onclick: () => (x.id === 'fiyat' ? $('fiyat').focus() : soruAc(x.id)) }, o('span', {}, x.soru)));
  }));
  const kalan = hepsi.length - gorunen.length;
  $('serit-basi').hidden = sonuc.bos;
  $('serit-notu').textContent = !hepsi.length ? 'Alıcının soracağı bir şey kalmadı.' : `Alıcı bunları soracak. Bildiğini kopar, ilana yazılsın.${kalan > 0 ? ` Arkada ${kalan} soru daha var.` : ''}`;
  $('hepsi').hidden = !(kalan > 0 || (hepsiAcik && hepsi.length > sigan));
  $('hepsi').textContent = hepsiAcik ? 'Tek sıra göster' : 'Hepsini göster';
}

function kopar(id) {
  const b = document.querySelector(`[data-soru="${id}"]`);
  if (!b || azHareket.matches) return;
  const r = b.getBoundingClientRect(), k = b.parentElement.cloneNode(true);
  k.classList.add('dusen');
  k.firstElementChild.removeAttribute('data-soru');
  k.inert = true;
  Object.assign(k.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.append(k);
  k.animate([
    { transform: 'none' },
    { transform: 'translateY(14px) rotate(-7deg)', offset: 0.22, easing: 'ease-in' },
    { transform: `translate(${30 + Math.random() * 50}px, ${innerHeight - r.top + 60}px) rotate(${50 + Math.random() * 60}deg)` },
  ], { duration: 850 }).onfinish = () => k.remove();
}

// ---------- sağ kâğıt ----------

const simdiki = () => ({ baslik: ilan.elle?.baslik ?? taslak.baslik, metin: ilan.elle?.metin ?? taslak.metin });

function elleKutusu(id, ad, alanAdi, uzun) {
  const katman = o('div', { class: 'katman', 'aria-hidden': 'true' }, `${ilan.elle[alanAdi]}\u200b`);
  return [o('label', { for: id }, ad), o('div', { class: `alan${uzun ? ' uzun' : ''}` }, katman, o('textarea', { id, value: ilan.elle[alanAdi], maxlength: 20000, rows: 1, oninput: (e) => {
    ilan.elle[alanAdi] = e.target.value;
    katman.textContent = `${e.target.value}\u200b`;
    degisti({ temiz: false });
  } }))];
}

function temiziCiz() {
  const y = $('temiz');
  if (sonuc.bos) {
    y.replaceChildren(o('p', { class: 'bekleyen' }, 'Temiz ilan burada yazılacak.'), o('ol', { class: 'adimlar' },
      o('li', {}, 'İlanını sarı kâğıda yapıştır.'), o('li', {}, 'Altında çıkan sorulardan bildiklerini kopar, cevabını seç.'), o('li', {}, 'Buradaki başlığı ve açıklamayı kopyalayıp ilan sitesine yapıştır.')));
    return;
  }
  const c = [], fiyat = taslak.fiyat && o('p', { class: 'fiyat' }, taslak.fiyat);
  if (ilan.elle) {
    c.push(o('p', { class: 'not' }, 'Elle düzenliyorsun. Soldaki değişiklikler buraya işlenmez, kopardığın şeridin cevabı sona eklenir.'),
      ...elleKutusu('elle-baslik', 'Yeni başlık', 'baslik'), fiyat, ...elleKutusu('elle-metin', 'Yeni açıklama', 'metin', true));
  } else {
    c.push(o('h3', {}, taslak.baslik || 'Başlık yok'), fiyat);
    const satir = (x, etiket) => o(etiket, { class: x.soru ? `cevap${x.soru === yeniCevap ? ' yeni' : ''}` : null }, x.metin,
      x.soru && o('button', { type: 'button', class: 'kalem', 'aria-label': `Cevabı değiştir: ${alan(sonuc.kategori, x.soru).ad}`, onclick: () => soruAc(x.soru) }, simge('kalem')));
    for (const { grup, ad, satirlar } of taslak.bolumler) {
      if (grup === 'metin') c.push(o('div', { class: 'metin' }, satirlar.map((x) => o('p', { class: x.ara ? 'ara' : null }, x.metin))));
      else if (!ad) c.push(o('p', { class: 'giris' }, satirlar.flatMap((x) => [satir(x, 'span'), ' '])));
      else c.push(o('h4', {}, ad), o('ul', {}, satirlar.map((x) => satir(x, 'li'))));
    }
    if (!taslak.metin) c.push(o('p', { class: 'bekleyen' }, 'Açıklama için elimde bir şey yok. Şeritleri kopardıkça burası dolacak.'));
  }
  const kopya = (ad, ne, hangi) => o('button', { type: 'button', class: 'dugme', onclick: () => kopyala(simdiki()[hangi], ne) }, simge('kopya'), ad);
  c.push(o('div', { class: 'dugmeler' }, kopya('Başlığı kopyala', 'Başlık', 'baslik'), kopya('Açıklamayı kopyala', 'Açıklama', 'metin'),
    o('button', { type: 'button', class: 'duz', onclick: ilan.elle ? otomatigeDon : elleGec }, ilan.elle ? 'Otomatiğe dön' : 'Elle düzenle')), o('div', { id: 'kalan' }));
  y.replaceChildren(...c.filter(Boolean));
}

/** Yeni ilanda hâlâ duran sorunlar: programın kendi başına düzeltemediği şeyler */
function kalaniCiz() {
  const y = $('kalan');
  if (!y) return;
  const b = temizSonuc.bulgular.filter((x) => x.id !== 'kisa');
  const gec = Object.entries(ilan.cevaplar).filter(([id, c]) => c.gec && alan(sonuc.kategori, id));
  y.replaceChildren(
    ...(b.length ? [o('h4', {}, 'Bunları kendin düzelt'), o('ul', {}, b.map((x) => o('li', {}, o('b', {}, `${x.ad}.`), ` ${x.neden}`)))] : []),
    ...(gec.length ? [o('p', { class: 'gecilen' }, 'Boş geçtiklerin: ', gec.map(([id]) => o('button', { type: 'button', class: 'duz kucuk', onclick: () => soruAc(id) }, alan(sonuc.kategori, id).ad)))] : []));
}

function elleGec() {
  ilan.elle = simdiki();
  degisti();
  $('elle-metin').focus();
}
function otomatigeDon() {
  const eski = ilan.elle, hedef = ilan;
  ilan.elle = null;
  degisti();
  if (eski.baslik !== taslak.baslik || eski.metin !== taslak.metin) {
    bildir('Elle yazdıkların bırakıldı.', 'Geri al', () => { hedef.elle = eski; if (ilan === hedef) degisti(); else depo.kaydet(hedef); });
  }
}

// ---------- alt bölüm ----------

function goster(p) {
  const k = ALANLAR[p.yer];
  k.focus({ preventScroll: true });
  k.setSelectionRange(p.bas, p.son);
  k.closest('.alan').scrollIntoView({ block: 'center', behavior: azHareket.matches ? 'auto' : 'smooth' });
}

function altiCiz() {
  $('alt').hidden = sonuc.bos;
  if (sonuc.bos) return;
  const yer = (p) => {
    const s = ilan[p.yer].slice(p.bas, p.son).trim().replace(/\s+/g, ' ');
    return s && o('button', { type: 'button', title: 'İlanda göster', onclick: () => goster(p) }, s.length > 42 ? `${s.slice(0, 40)}…` : s);
  };
  $('bulgular').replaceChildren(sonuc.bulgular.length
    ? o('ul', {}, sonuc.bulgular.map((b) => o('li', {}, o('h3', {}, b.ad, o('span', { class: 'ceza', title: 'Puandan düşen' }, `−${Math.round(b.ceza)}`)), o('p', {}, b.neden),
      b.parcalar.length > 0 && o('div', { class: 'yerler' }, b.parcalar.slice(0, 5).map(yer).filter(Boolean), b.parcalar.length > 5 && ` ve ${b.parcalar.length - 5} yerde daha`))))
    : o('p', {}, 'Alıcıyı kaçıracak bir söz bulmadım.'));

  // Geri konan parça taslakta durur, burada da görünür ki vazgeçilebilsin
  const d = [...taslak.cikanlar, ...ilan.geriKoy.map((anahtar) => ({ anahtar, metin: anahtar.slice(anahtar.indexOf(':') + 1), neden: 'Geri koydun', geri: true }))];
  $('cikanlar').replaceChildren(d.length
    ? o('ul', {}, d.map((x) => o('li', {}, o('p', { class: x.geri ? null : 'cikan' }, x.metin), o('small', {}, x.neden),
      o('button', { type: 'button', class: 'duz kucuk', 'aria-label': `${x.geri ? 'Yine çıkar' : 'Geri koy'}: ${x.metin}`, onclick: () => {
        ilan.geriKoy = x.geri ? ilan.geriKoy.filter((y) => y !== x.anahtar) : [...ilan.geriKoy, x.anahtar];
        degisti();
      } }, x.geri ? 'Yine çıkar' : 'Geri koy'))))
    : o('p', {}, 'Hiçbir sözünü çıkarmadım.'));

  $('fotograflar').replaceChildren(o('ol', {}, fotoSirasi(sonuc.kategori).map((f, i) => o('li', {}, o('label', {}, o('input', { type: 'checkbox', id: `foto-${i}`, checked: ilan.foto.includes(f), onchange: (e) => {
    ilan.foto = e.target.checked ? [...ilan.foto, f] : ilan.foto.filter((x) => x !== f);
    sakla();
  } }), o('span', {}, f))))), o('p', { class: 'kucuk-not' }, 'Bu sıra benim önerim, bir sitenin kuralı değil.'));
}

// ---------- soru penceresi ----------

function soruAc(id) {
  const a = alan(sonuc.kategori, id), eski = ilan.cevaplar[id];
  const d = $('soru'), f = $('s-form');
  let secim = eski?.gec ? null : eski?.secim ?? (a.secenek || a.coklu ? null : 'yaz');
  const kutular = new Set(Array.isArray(secim) ? secim : []);
  const kutu = o('input', { id: 's-ek', autocomplete: 'off', maxlength: 200, value: eski?.ek ?? '' });
  const etiket = o('label', { for: 's-ek' }), birim = o('span', { class: 'birim' });
  const ekAlan = o('div', { class: 'ek' }, etiket, o('div', { class: 'ek-satir' }, kutu, birim));
  const hata = o('p', { class: 'hata', role: 'alert' });
  const yaz = o('button', { type: 'submit', class: 'dugme ana' }, 'İlana yaz');
  const secenekler = o('div', { class: 'secenekler', role: 'group', 'aria-labelledby': 's-baslik' });

  const girdi = () => (a.coklu ? { soru: 'Başka bir şey', ornek: 'Kılıf ve ekran koruyucu' } : secim === 'yaz' ? a.yaz : a.secenek?.[secim]?.[2]);
  const ciz2 = () => {
    const g = girdi();
    for (const b of secenekler.children) b.setAttribute('aria-pressed', String(b.dataset.d === String(secim) || kutular.has(b.dataset.d)));
    ekAlan.hidden = !g;
    yaz.hidden = secim == null && !a.coklu;
    if (!g) return;
    etiket.textContent = g.soru;
    kutu.placeholder = g.ornek ?? '';
    kutu.inputMode = g.sayi ? 'decimal' : 'text';
    birim.textContent = g.sayi ? g.birim : '';
  };
  const bitir = (cevap) => {
    const { cumle = '', hata: h } = cevapCumlesi(a, cevap);
    if (h) {
      hata.textContent = h;
      if (!ekAlan.hidden) { kutu.setAttribute('aria-invalid', 'true'); kutu.focus(); }
      return;
    }
    d.close();
    cevapla(id, cevap, cumle);
  };
  const sec = (deger) => {
    hata.textContent = '';
    kutu.removeAttribute('aria-invalid');
    if (deger === 'hicbiri') { bitir({ secim: 'hicbiri', ek: '' }); return; }
    if (a.coklu) {
      secim = null;
      if (!kutular.delete(deger)) kutular.add(deger);
      ciz2();
      return;
    }
    if (deger !== secim) kutu.value = eski?.secim === deger ? eski.ek ?? '' : '';
    secim = deger;
    ciz2();
    if (girdi()) kutu.focus(); else bitir({ secim, ek: '' });       // yazacak bir şey yoksa tek dokunuş yeter
  };
  const dugme = (deger, yazi) => o('button', { type: 'button', 'data-d': String(deger), onclick: () => sec(deger) }, yazi);
  if (a.coklu) secenekler.append(...a.parcalar.map((p) => dugme(p, p)), dugme('hicbiri', 'Hiçbiri'));
  else if (a.secenek) secenekler.append(...a.secenek.map(([ad], i) => dugme(i, ad)), ...(a.yaz ? [dugme('yaz', a.yaz.soru)] : []));

  f.replaceChildren(...[o('h2', { id: 's-baslik' }, a.soru), o('p', { class: 'neden' }, a.neden), secenekler.children.length > 0 && secenekler, ekAlan, hata,
    o('div', { class: 'dugmeler' }, yaz,
      eski && !eski.gec && o('button', { type: 'button', class: 'duz', onclick: () => { d.close(); cevapla(id, null); } }, 'Cevabı sil'),
      !eski && o('button', { type: 'button', class: 'duz', onclick: () => bitir({ gec: true }) }, 'Boş geç'),
      o('button', { type: 'button', class: 'duz', onclick: () => d.close() }, 'Vazgeç'))].filter(Boolean));
  f.onsubmit = (e) => { e.preventDefault(); bitir({ secim: a.coklu ? [...kutular] : secim, ek: kutu.value }); };
  kutu.oninput = () => { hata.textContent = ''; kutu.removeAttribute('aria-invalid'); };
  ciz2();
  d.showModal();
  if (secim === 'yaz') kutu.focus(); else (secenekler.querySelector('[aria-pressed=true]') ?? secenekler.firstElementChild)?.focus();
}

function cevapla(id, cevap, cumle = '') {
  const a = alan(sonuc.kategori, id), eski = ilan.cevaplar[id], hedef = ilan;
  const eskiCumle = eski ? cevapCumlesi(a, eski).cumle ?? '' : '';
  if (cevap) { kopar(id); ilan.cevaplar[id] = cevap; } else delete ilan.cevaplar[id];
  if (ilan.elle) ilan.elle.metin = elleIsle(ilan.elle.metin, eskiCumle, cumle);
  yeniCevap = cevap && !cevap.gec ? id : null;
  degisti();
  yeniCevap = null;
  if (cevap?.gec) bildir(`"${a.soru}" boş geçildi.`, 'Geri al', () => { if (ilan === hedef) { delete ilan.cevaplar[id]; degisti(); } });
  // Klavyeyle ilerleyen sıradaki şeritten devam etsin
  (document.querySelector('#seritler button') ?? document.querySelector('#temiz .dugme'))?.focus({ preventScroll: true });
}

/** Elle düzenlenen metinde cevabın eski cümlesi duruyorsa yenisiyle değişir, yoksa yenisi sona eklenir. */
function elleIsle(metin, eski, yeni) {
  if (eski && metin.includes(eski)) {
    if (yeni) return metin.replace(eski, () => yeni);
    return metin.split('\n').flatMap((s) => { const k = s.replace(eski, '').trim(); return s.includes(eski) && (!k || k === '-') ? [] : [s.replace(eski, '').trimEnd()]; }).join('\n');
  }
  if (!yeni || metin.includes(yeni)) return metin;
  const m = metin.trimEnd();
  return `${m}${m && '\n'}${/(^|\n)- [^\n]*$/.test(m) ? '- ' : ''}${yeni}`;
}

// ---------- kopyala, bildir ----------

async function kopyala(metin, ne) {
  if (!metin.trim()) { bildir(`${ne} boş, kopyalanacak bir şey yok.`); return; }
  let oldu = false;
  try { await navigator.clipboard.writeText(metin); oldu = true; } catch {
    // Evdeki ağdan http ile açıldığında pano arayüzü yoktur, eski yol çalışır
    const k = o('textarea', { value: metin, class: 'gizle', 'aria-hidden': 'true' }), odak = document.activeElement;
    document.body.append(k);
    k.select();
    try { oldu = document.execCommand('copy'); } catch { /* aşağıda söylenir */ }
    k.remove();
    odak?.focus({ preventScroll: true });
  }
  bildir(oldu ? `${ne} kopyalandı.` : 'Tarayıcı kopyalamaya izin vermedi. "Elle düzenle" deyip metni kendin seç.');
}

let bildirimSaati;
function bildir(yazi, dugme, is) {
  const b = $('bildirim');
  clearTimeout(bildirimSaati);
  const kapat = () => b.replaceChildren();
  b.replaceChildren(o('div', {}, o('span', {}, yazi), dugme && o('button', { type: 'button', onclick: () => { kapat(); is(); } }, dugme)));
  bildirimSaati = setTimeout(kapat, dugme ? 9000 : 3500);
}

// ---------- kayıt ----------

function sayiYaz() {
  const n = depo.ilanlar().length;
  $('sayi').textContent = n ? ` (${n})` : '';
}

function sakla() {
  if (ornek) return;
  if (depo.bosMu(ilan)) { depo.sil(ilan.id); depo.acikYaz(null); } else {
    ilan.tarih = Date.now();
    const oldu = depo.kaydet(ilan) && depo.acikYaz(ilan.id);
    if (!oldu && !kayitHatasi) bildir('Tarayıcı kayda izin vermiyor. Sayfayı kapatırsan yazdıkların gider.');
    kayitHatasi = !oldu;
  }
  sayiYaz();
}

function ac(yeni, ornekMi = false) {
  ilan = yeni;
  ornek = ornekMi;
  hepsiAcik = false;
  ciz();
  if (!ornek) depo.acikYaz(depo.bosMu(ilan) ? null : ilan.id);
}

function listeyiCiz() {
  const d = depo.ilanlar(), tarih = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const satir = (x) => {
    const h = hesapla(x), ad = h.baslik || x.baslik.trim() || 'Başlıksız ilan';
    return o('li', {}, o('button', { type: 'button', class: 'satir', onclick: () => { $('liste').close(); ac(x); } }, o('b', {}, ad), o('small', {}, `${tarih.format(x.tarih)}${h.sonuc.bos ? '' : `, yeni ilanın puanı ${h.temiz.puan ?? 0}`}`)),
      o('button', { type: 'button', class: 'duz ikon', 'aria-label': `Sil: ${ad}`, onclick: () => {
        const acikti = !ornek && ilan.id === x.id;
        depo.sil(x.id);
        if (acikti) ac(depo.yeniIlan());
        listeyiCiz();
        sayiYaz();
        bildir(`"${ad}" silindi.`, 'Geri al', () => { depo.kaydet(x); if (acikti && depo.bosMu(ilan)) ac(x); if ($('liste').open) listeyiCiz(); sayiYaz(); });
        ($('l-ic').querySelector('.satir') ?? $('l-kapat')).focus();
      } }, simge('sil')));
  };
  $('l-ic').replaceChildren(o('h2', { id: 'l-baslik' }, 'İlanlarım'),
    d.length ? o('ul', {}, d.map(satir)) : o('p', {}, 'Henüz kayıtlı ilan yok. Yazdığın ilan kendiliğinden buraya düşer.'),
    o('p', { class: 'kucuk-not' }, 'İlanların bu tarayıcıda durur. Tarayıcı verilerini temizlersen silinir.'),
    o('div', { class: 'dugmeler' }, o('button', { type: 'button', id: 'l-kapat', class: 'dugme', onclick: () => $('liste').close() }, 'Kapat')));
}

// ---------- çizim ----------

/** temiz: sağdaki kâğıt da yeniden çizilsin mi, kutular: soldaki yazı kutuları da doldurulsun mu (yazarken imleç kaymasın) */
function ciz({ temiz = true, kutular = true } = {}) {
  ({ sonuc, taslak, temiz: temizSonuc } = hesapla(ilan));
  sorular = sonuc.bos ? [] : (temizSonuc.bos ? sonuc : temizSonuc).eksikler.filter((a) => !Object.hasOwn(ilan.cevaplar, a.id));
  if (kutular) { for (const ad of ['baslik', 'aciklama', 'fiyat']) $(ad).value = ilan[ad]; }
  $('ornek-notu').hidden = !ornek;
  $('ornekler').hidden = !sonuc.bos;
  isaretle();
  kategoriYaz();
  fiyatNotu();
  seritleriCiz();
  muhur($('muhur-1'), sonuc.puan, 'İlanının puanı');
  muhur($('muhur-2'), sonuc.bos ? null : temizSonuc.puan, 'Yeni ilanın puanı');
  if (temiz) temiziCiz();
  kalaniCiz();
  altiCiz();
}
function degisti(secenek) { ciz(secenek); sakla(); }

// ---------- bağla ----------

for (const ad of ['baslik', 'aciklama', 'fiyat']) {
  const kutu = $(ad);
  kutu.addEventListener('input', () => {
    // Başlık tek satırdır, yapıştırılan satır sonu boşluk olur
    if (ad === 'baslik' && /[\r\n]/.test(kutu.value)) { const y = kutu.selectionStart; kutu.value = kutu.value.replace(/[\r\n]/g, ' '); kutu.setSelectionRange(y, y); }
    ilan[ad] = kutu.value;
    degisti({ kutular: false, temiz: !ilan.elle || ad === 'fiyat' });
  });
}
$('baslik').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('aciklama').focus(); } });
$('kategori').append(o('option', { value: '' }, 'Yazıdan anla'), ...Object.entries(KATEGORILER).map(([id, k]) => o('option', { value: id }, k.ad)));
$('kategori').addEventListener('change', (e) => { ilan.kategori = e.target.value || null; degisti(); });
$('hepsi').addEventListener('click', () => { hepsiAcik = !hepsiAcik; seritleriCiz(); });
$('yeni').addEventListener('click', () => { ac(depo.yeniIlan()); $('baslik').focus(); });
// Bildirim açık pencerenin arkasında kalmasın diye pencereyle birlikte taşınır
$('ilanlarim').addEventListener('click', () => { listeyiCiz(); $('liste').showModal(); $('liste').append($('bildirim')); });
$('liste').addEventListener('close', () => document.body.append($('bildirim')));
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
$('ornekler').append(o('span', {}, 'Örnekle dene:'), ...ORNEKLER.map(({ ad, ...x }) => o('button', { type: 'button', class: 'duz', onclick: () => ac({ ...depo.yeniIlan(), ...x }, true) }, ad)));

const TEMALAR = { oto: 'Cihazın teması', acik: 'Açık tema', koyu: 'Koyu tema' };
function temaUygula(t, soyle) {
  if (t === 'oto') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t;
  $('tema').setAttribute('aria-label', `Görünüm: ${TEMALAR[t]}`);
  $('tema').title = TEMALAR[t];
  if (soyle) bildir(TEMALAR[t]);
}
let tema = Object.hasOwn(TEMALAR, depo.temaOku()) ? depo.temaOku() : 'oto';
temaUygula(tema);
$('tema').addEventListener('click', () => {
  const s = Object.keys(TEMALAR);
  tema = s[(s.indexOf(tema) + 1) % s.length];
  depo.temaYaz(tema);
  temaUygula(tema, true);
});

ac(depo.ilanlar().find((x) => x.id === depo.acikId()) ?? depo.yeniIlan());
sayiYaz();

let sigan = 0;
new ResizeObserver(([x]) => { const y = Math.floor(x.contentRect.width / SERIT_EN); if (y !== sigan) { sigan = y; seritleriCiz(); } }).observe($('seritler'));
addEventListener('storage', (e) => { if (e.key === depo.DEPO_ADI) { sayiYaz(); if ($('liste').open) listeyiCiz(); } });

let yuklemeIstegi = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); yuklemeIstegi = e; $('yukle').hidden = false; });
addEventListener('appinstalled', () => { $('yukle').hidden = true; });
$('yukle').addEventListener('click', async () => { $('yukle').hidden = true; await yuklemeIstegi?.prompt(); yuklemeIstegi = null; });

navigator.serviceWorker?.register('sw.js').catch(() => { /* çevrimdışı açılmaz, gerisi çalışır */ });
