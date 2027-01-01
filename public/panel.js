// Ortak paneli: yayınlar, yapılan işler. Bütün bilgi girişten sonra /api/durum'dan gelir.
{
  const M = globalThis.MENDOS, { $, el, an, gunAy, gunAdi, tarihten, sayi, cek, site: SITE } = M;
  const YAYIN = { yayinda: 'Yayında', kismen: 'Bazı hesaplarda yayında', onayli: 'Hazır, gününü bekliyor', onay: 'Onay bekliyor', eksik: 'Hazırlanıyor' };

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

    const cikti = (v) => v.durum === 'yayinda' || v.durum === 'kismen';
    const v = d.videolar.filter(cikti).reverse(), plan = d.videolar.filter((x) => !cikti(x));
    $('yayin-ozet').textContent = v.length ? `${v.length} video yayında.`
      : `Henüz bir şey yayınlanmadı.${plan.length ? ` İlk video ${gunAy(tarihten(plan[0].tarih))} için planlandı.` : ''}`;
    $('plan').hidden = !plan.length;
    $('plan-liste').replaceChildren(...plan.map((x) => el('li', '', el('strong', '', `${gunAy(tarihten(x.tarih))} ${gunAdi(tarihten(x.tarih))}`), el('span', 'ne', YAYIN[x.durum] || x.durum))));
    $('yayin-liste').replaceChildren(...v.map((x) => {
      const s = Object.entries(x.sayi || {}), topla = (k) => s.reduce((t, [, r]) => t + (r[k] || 0), 0);
      return el('li', 'cikti',
        el('p', 'alt', `${gunAy(tarihten(x.tarih))} ${gunAdi(tarihten(x.tarih))}, ${x.saat}`),
        el('h3', '', x.ad),
        x.parca ? el('p', 'ne', `Parça: ${x.parca}`) : null,
        x.metin ? el('p', 'metin', x.metin) : null,
        el('p', 'durum', YAYIN[x.durum] || x.durum),
        s.length ? el('p', 'ne', `${sayi(topla('izlenme'))} izlenme, ${sayi(topla('paylasim'))} paylaşım, ${sayi(topla('kaydetme'))} kaydetme`) : null,
        Object.keys(x.link).length ? el('div', 'linkler', ...Object.entries(x.link).filter(([, u]) => /^https:\/\//.test(u)).map(([p, u]) => {
          const a = el('a', '', `${SITE[p] || p}'da aç`.replace("TikTok'da", "TikTok'ta"));
          a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
          return a;
        })) : null);
    }));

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
  M.panel = { ac: yenile, sil: () => { veri = null; for (const x of ['yayin-liste', 'plan-liste', 'is-liste', 'guncel', 'yayin-ozet']) $(x).replaceChildren(); } };
}
