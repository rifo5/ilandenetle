// Sayfa çizilmeden önce çalışır ki koyu temada beyaz ekran yanıp sönmesin
try {
  const t = localStorage.getItem('ilandenetle.tema');
  if (t === 'acik' || t === 'koyu') document.documentElement.dataset.tema = t;
} catch { /* depolama kapalı, cihazın temasıyla devam */ }
