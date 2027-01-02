// Panelin en üstü: solda çıkan bütün videolar, sağda yayın sırası. Dar ekranda alt alta.
// Bilgi yalnızca girişten sonra gelir. Hiçbir düğme video göndermez, yalnızca yazı ve bağlantı vardır.
{
  const M = globalThis.MENDOS, { $, el, link, an, gunAy, gunAdi, saat, tarihten } = M;
  const YER = { y: 'YouTube', i: 'Instagram', f: 'Facebook', t: 'TikTok' };
  const DURUM = { gitti: 'gitti', gitmedi: 'gitmedi', alinamadi: 'bilgi alınamadı', gidiyor: 'gidiyor', gizli: 'gizli' };
  let veri = null, hepsi = false, son = 0, surer = null;

  const gunYaz = (d) => `${gunAy(d)} ${gunAdi(d)}`;
  const neZaman = (z) => {
    if (!z) return 'saati belli değil';
    if (z === 'hemen') return 'hemen çıkacak';
    if (typeof z === 'number') { const d = new Date(z * 1000); return `${gunYaz(d)}, ${saat(d)}`; }
    if (z.length <= 10) return gunYaz(tarihten(z));
    const d = new Date(`${z}:00+03:00`); return `${gunYaz(d)}, ${saat(d)}`;
  };
  const resim = (x) => M.kapak(/^[\w-]{11}$/.test(x.resim || '') && `https://i.ytimg.com/vi/${x.resim}/mqdefault.jpg`, true);
  const satir = (x, ...ic) => el('li', 'kapakli', resim(x), el('div', '', ...ic));
  const tur = (x) => x.kisa ? 'Short' : 'Uzun video';

  // Gittiği yerlerdeki sayıların toplamı. Okunmamış sayı 0 yazılmaz.
  const sayilar = (x) => {
    const S = M.gonderiSayi(), l = x.yer.filter((y) => y.d === 'gitti').map((y) => S.get(kimlik(y.link))).filter(Boolean);
    const s = ['izlenme', 'begeni'].map((k) => [k, l.filter((y) => typeof y[k] === 'number')]).filter(([, v]) => v.length).map(([k, v]) => `${v.reduce((t, y) => t + y[k], 0).toLocaleString('tr')} ${k === 'izlenme' ? 'izlenme' : 'beğeni'}`);
    return s.length ? s.join(', ') + (l.length > 1 ? ' (hepsi toplam)' : '') : 'Sayıları henüz gelmedi';
  };

  const bekleyen = (x) => satir(x, el('h4', '', x.ad), el('p', 'vakit', neZaman(x.zaman)),
    el('p', x.durum === 'hata' ? 'uyari' : 'ne', `${tur(x)}, ${x.yazi.toLocaleLowerCase('tr')}${x.neden ? `: ${x.neden}` : ''}`),
    el('p', 'ne', `Gideceği yerler: ${x.yerler.map((y) => YER[y]).join(', ') || 'belli değil'}`));
  const cikan = (x) => {
    const adres = x.yer.find((y) => y.d === 'gitti' && y.link)?.link;
    return satir(x, el('h4', '', adres ? link(adres, x.ad) : x.ad), el('p', 'ne', `${tur(x)}, ${neZaman(x.an)}`), el('p', 'ne', sayilar(x)),
      el('ul', 'yerler', ...x.yer.map((y) => { const s = `${YER[y.y]}: ${DURUM[y.d] || 'bilgi alınamadı'}`; return el('li', y.d, y.d === 'gitti' && y.link ? link(y.link, s) : s); })));
  };
  const yukle = () => { const a = el('a', '', 'Video yükle'); a.href = '#gonder'; return a; };
  const liste = (l, f) => el('ul', 'videolar', ...l.map(f));

  const kimlik = (u) => /(?:v=|\/)([\w-]{8,})\/?(?:\?.*)?$/.exec(u || '')?.[1];
  // Gönderiler kapalıyken iki satır gösterir ki yayın sırası aşağıda kaybolmasın. Sütun sayısı ekrana göre değişir.
  const sutun = (ul) => { const s = getComputedStyle(ul).gridTemplateColumns; return /px/.test(s) ? s.split(' ').length : 1; };
  function kisalt() {
    const ul = $('gonderiler'), dugme = $('hepsi'); if (!ul) return;
    const n = hepsi ? Infinity : 2 * sutun(ul); let gizli = 0;
    [...ul.children].forEach((x, i) => { x.hidden = i >= n; gizli += x.hidden; });
    dugme.hidden = !gizli && !hepsi; dugme.textContent = hepsi ? 'Daha az göster' : `Hepsini göster (${ul.children.length})`; dugme.setAttribute('aria-expanded', hepsi);
  }
  addEventListener('resize', kisalt);

  function ciz() {
    const kok = $('yayin-ic');
    if (!veri) kok.replaceChildren(el('p', 'ne', 'Video listesi şu an alınamıyor. Birkaç dakika sonra yeniden bak.'));
    else {
      const { sirada, yayin } = veri, ul = liste(yayin, cikan), dugme = el('button', 'daha');
      ul.id = 'gonderiler'; dugme.id = 'hepsi'; dugme.type = 'button'; dugme.addEventListener('click', () => { hepsi = !hepsi; kisalt(); });
      const eski = veri.bayat || Date.now() - Date.parse(veri.blok) > 13 * 36e5;
      kok.replaceChildren(...[eski && el('p', 'uyari', `Bu liste yenilenemiyor, son bilgi: ${an(veri.blok)}.`),
        veri.bozuk > 0 && el('p', 'uyari', `${veri.bozuk} videonun kaydı okunamadı, liste eksik olabilir.`),
        el('div', 'iki',
          el('div', '', el('h3', '', 'Gönderiler'), ...(yayin.length ? [ul, dugme] : [el('p', 'ne', 'Henüz bir şey yayınlanmadı.')])),
          el('div', 'sira', el('h3', '', 'Yayın sırası'), sirada.length ? liste(sirada, bekleyen) : el('p', 'ne', 'Sırada video yok. ', yukle())))].filter(Boolean));
      kisalt();
    }
  }

  const duzgun = (j) => j && Array.isArray(j.sirada) && Array.isArray(j.yayin) ? j : null;
  function getir() {
    return surer ||= (async () => {
      const j = duzgun(await M.cek('/api/durum?yayin')); son = Date.now();
      if (j ? JSON.stringify(j) !== JSON.stringify(veri) : !veri) { veri = j || veri; if (!$('panel').hidden) ciz(); }
    })().finally(() => { surer = null; });
  }
  // Bakılırken dakikada bir, 10 dakika dokunulmazsa 5 dakikada bir sorulur: deponun ücretsiz hakkı sınırlı.
  let dokunma = Date.now();
  for (const o of ['pointerdown', 'keydown', 'scroll']) addEventListener(o, () => { dokunma = Date.now(); }, { passive: true });
  const acik = () => !document.hidden && !$('panel').hidden;
  setInterval(() => { if (acik() && Date.now() - son >= (Date.now() - dokunma < 6e5 ? 59e3 : 299e3)) getir(); }, 15e3);
  document.addEventListener('visibilitychange', () => { dokunma = Date.now(); if (acik() && Date.now() - son > 2e4) getir(); });

  M.yayin = { ac: getir, ciz: () => { if (veri) ciz(); }, kimlik, neZaman, yerAdi: YER, veri: () => veri, sil: () => { veri = null; hepsi = false; $('yayin-ic').replaceChildren(); } };
}
