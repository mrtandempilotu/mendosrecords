// Ortak paneli: yapılan işler. Yayınlar yayin.js'te. Bütün bilgi girişten sonra /api/durum'dan gelir.
{
  const M = globalThis.MENDOS, { $, el, an, gunAy, tarihten, cek } = M;

  let veri = null, hepsi = false;

  function yasYaz() {
    if (!veri) return;
    const dk = Math.floor((Date.now() - new Date(veri.guncel)) / 6e4), g = $('guncel');
    // VPS değişiklik yoksa saatte bir haber verir.
    g.className = dk > 150 ? 'eski' : '';
    g.textContent = dk > 150 ? `Sunucudan haber gelmiyor. Son bilgi: ${an(veri.guncel)}.`
      : `Son bilgi: ${an(veri.guncel)}`;
  }

  function ciz() {
    const d = veri;
    yasYaz();

    document.documentElement.classList.toggle('calisan-var', d.ajanlar.some((a) => a.durum === 'calisiyor'));

    const isler = hepsi ? d.isler : d.isler.slice(0, 12);
    $('is-liste').replaceChildren(...(isler.length ? isler.map((x) => {
      const t = el('time', '', gunAy(tarihten(x.tarih))); t.dateTime = x.tarih;
      return el('li', '', t, el('div', '', el('h3', '', x.baslik), el('p', 'ne', x.kim)));
    }) : [el('li', 'bos', 'Ajanlar çalıştıkça işleri burada birikecek.')]));
    $('daha').hidden = hepsi || d.isler.length <= 12;
  }

  // Bilgi yalnızca girişten sonra istenir. Oturum bittiyse sonuclar.js giriş ekranına döner.
  async function yenile() {
    const j = await cek('/api/durum');
    if (!j) { if (veri) yasYaz(); else $('guncel').textContent = 'Bilgi şu an alınamıyor.'; return; }
    const degisti = JSON.stringify(j) !== JSON.stringify(veri);
    veri = j;
    if (degisti) ciz(); else yasYaz();
  }
  $('daha').addEventListener('click', () => { hepsi = true; ciz(); });
  const acik = () => !document.hidden && !$('panel').hidden;
  document.addEventListener('visibilitychange', () => { if (acik()) yenile(); });
  setInterval(() => { if (acik()) yenile(); }, 5 * 60e3);

  M.veri = () => veri;
  M.panel = { ac: yenile, sil: () => { veri = null; for (const x of ['is-liste', 'guncel']) $(x).replaceChildren(); } };
}
