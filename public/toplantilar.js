// Ortaklara özel: toplantılar, kararlar, işler, notlar. Yazılar Telegram grubundan gelir, bu yüzden hep düz metin basılır.
{
  const M = globalThis.MENDOS, { $, el, gun, an } = M;
  const DURUM = { planli: 'Planlandı', suruyor: 'Şu an sürüyor', bitti: 'Bitti', iptal: 'İptal edildi' };
  const gunMu = (t) => /^\d{4}-\d\d-\d\d$/.test(t || '');
  const zaman = (t) => t && !Number.isNaN(Date.parse(t)) ? an(t) : '';
  const dizi = (x) => Array.isArray(x) ? x : [];
  const liste = (ad, l, f = (x) => x) => dizi(l).length ? [el('h4', '', ad), el('ul', '', ...l.map((x) => el('li', '', f(x))))] : [];
  const is = (x) => `${x.kim}: ${x.is}${gunMu(x.tarih) ? ` (${gun(x.tarih)})` : ''}`;
  const ic = (x) => el('div', 'rapor-metin', x.ozet ? el('p', '', x.ozet) : null, ...liste('Gündem', x.gundem), ...liste('Kararlar', x.kararlar), ...liste('Yapılacaklar', x.isler, is), ...liste('Açık konular', x.acik));
  const acilir = (ad, ek, x, acik) => { const d = el('details', 'rapor', el('summary', '', ad, el('span', '', ek)), ic(x)); d.open = acik; return d; };

  M.toplantilar = (t) => {
    const T = dizi(t?.toplantilar), G = dizi(t?.gunler), N = dizi(t?.notlar);
    $('toplanti-ic').replaceChildren(...(T.length + G.length + N.length ? [
      ...(T.length ? [el('h3', 'grup', 'Toplantılar'), ...T.map((x, i) => acilir(x.konu || `Toplantı ${x.no}`, [zaman(x.zaman), DURUM[x.durum]].filter(Boolean).join(', '), x, i === 0))] : []),
      ...(G.length ? [el('h3', 'grup', 'Gün gün'), ...G.map((x, i) => acilir(gunMu(x.tarih) ? gun(x.tarih) : 'Gün', '', x, i === 0 && !T.length))] : []),
      ...(N.length ? [el('h3', 'grup', 'Notlar'), el('ul', 'bulunan', ...N.map((x) => el('li', '', el('p', '', x.metin), el('p', 'ne', [x.kim, zaman(x.zaman)].filter(Boolean).join(', ')))))] : []),
    ] : [el('p', 'ne', 'Henüz kayıt yok. Gruptaki kararlar ve toplantı notları burada birikecek.')]));
  };
}
