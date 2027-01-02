// Ortaklara özel sayılar. Veri sunucudan hazır gelir, burada yalnızca çizilir. Bilinmeyen sayı "–" görünür, 0 yazılmaz.
{
  const M = globalThis.MENDOS, { el, gun, an } = M;
  const kok = document.getElementById('analiz-ic');
  const say = (n) => n === null || n === undefined ? '–' : Number(n).toLocaleString('tr');
  const isaretli = (n) => (n > 0 ? '+' : '') + say(n);
  const bugun = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
  const gunler = (n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(bugun() + 'T12:00:00Z') - (n - 1 - i) * 864e5).toISOString().slice(0, 10));
  const dis = (u, ad) => { if (!/^https:\/\//.test(u || '')) return el('span', '', ad); const a = el('a', '', ad); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };

  // Logo ve kapak süstür, adı hep yanında yazar; bu yüzden alt metni boştur.
  const logolu = (ad, ic) => { const r = el('img'); r.src = `/logo/${ad}.svg`; r.alt = ''; return el('h3', 'logolu', r, el('span', '', ic)); };
  // YouTube kapağı video numarasıyla bulunur. Instagram kapağı sunucudan küçük resim olarak gelir. Resim yoksa ya da açılmazsa kutu kalır.
  const ytKapak = (u) => { const no = /^https:\/\/(?:www\.youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})(?![\w-])/.exec(u || '')?.[1]; return no && `https://i.ytimg.com/vi/${no}/mqdefault.jpg`; };
  const igKapak = (u) => /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(u || '') && u;
  const kapak = (u, yatay) => {
    const kutu = el('span', yatay ? 'kapak yatay' : 'kapak'), yok = () => { kutu.classList.add('bos'); kutu.replaceChildren('kapak yok'); };
    if (!u) { yok(); return kutu; }
    const r = el('img'); r.alt = ''; r.loading = 'lazy'; r.decoding = 'async'; r.referrerPolicy = 'no-referrer';
    r.addEventListener('error', yok);
    r.addEventListener('load', () => { if (yatay && r.naturalWidth <= 120) yok(); });      // YouTube olmayan video için 120 piksellik gri resim verir
    r.src = u; kutu.append(r);
    return kutu;
  };

  // birikim: o günkü toplam (takipçi gibi). Diğerleri o güne ait sayıdır ve dönem toplamı ayrıca gelir.
  const BOLUM = [
    { k: 'ig', ad: 'Instagram', logo: 'instagram', link: (d) => d.ad && `https://www.instagram.com/${d.ad}/`, hedef: 'takipçi', olcu: [
      ['takipci', 'Takipçi', true], ['erisim', 'Ulaşılan kişi'], ['izlenme', 'İzlenme'], ['begeni', 'Beğeni'], ['profil', 'Profile bakan'], ['yorum', 'Yorum'], ['paylasim', 'Paylaşım'], ['kaydetme', 'Kaydetme']] },
    { k: 'yt', ad: 'YouTube kanalımız', logo: 'youtube', link: () => 'https://www.youtube.com/@MendosRecords', hedef: 'abone', olcu: [['abone', 'Abone', true], ['izlenme', 'Toplam izlenme', true]] },
    { k: 'tt', ad: 'TikTok', logo: 'tiktok', bayat: 30, link: (d) => /^[\w.]+$/.test(d.ad || '') && `https://www.tiktok.com/@${d.ad}`, olcu: [
      ['izlenme', 'İzlenme', true], ['begeni', 'Beğeni', true], ['yorum', 'Yorum', true], ['paylasim', 'Paylaşım', true], ['video', 'Video', true]] },
    { k: 'arama', ad: 'Google araması', logo: 'google', olcu: [['gorunme', 'Aramada görünme'], ['tik', 'Siteye tıklama']] },
  ];
  const secili = { ig: 'takipci', yt: 'abone', tt: 'izlenme', arama: 'gorunme' };
  let veri = null, rakip = null, donem = 7;

  function sayilar(b, d) {
    const g = d.gunler || {}, liste = gunler(donem);
    return b.olcu.map(([k, ad, birikim]) => {
      const dizi = liste.map((t) => [t, g[t]?.[k] ?? null]);
      if (!birikim) return { k, ad, dizi, buyuk: d.toplam?.[donem]?.[k], alt: `son ${donem} gün` };
      const eski = Object.keys(g).filter((t) => g[t][k] !== undefined).sort(), bas = eski.filter((t) => t < liste[0]).at(-1) || eski[0];
      const fark = bas && bas !== bugun() ? d[k] - g[bas][k] : null;
      return { k, ad, dizi, buyuk: d[k], alt: fark === null ? 'kayıt bugün başladı' : bas < liste[0] ? `son ${donem} günde ${isaretli(fark)}` : `${gun(bas)} gününden beri ${isaretli(fark)}` };
    });
  }

  function grafik(o) {
    const ust = Math.max(1, ...o.dizi.map(([, v]) => v || 0)), dolu = o.dizi.filter(([, v]) => v !== null);
    const oku = el('p', 'gr-oku'), yaz = ([t, v]) => oku.replaceChildren(el('strong', '', say(v)), ` ${o.ad.toLocaleLowerCase('tr')}, ${gun(t)}`);
    if (!dolu.length) return el('div', 'grafik', el('p', 'ne', 'Bu dönem için kayıt yok.'));
    const son = dolu.at(-1); yaz(son);
    const cubuklar = el('div', 'gr-alan', ...o.dizi.map((x) => {
      const c = el('i'), kutu = el('span', x[1] === null ? 'yok' : x[1] === 0 ? 'sifir' : '', c);
      c.style.height = `${(x[1] || 0) / ust * 100}%`;
      if (x === son) kutu.classList.add('on');
      for (const olay of ['pointerenter', 'pointerdown']) kutu.addEventListener(olay, () => { cubuklar.querySelector('.on')?.classList.remove('on'); kutu.classList.add('on'); yaz(x); });
      return kutu;
    }));
    cubuklar.addEventListener('pointerleave', () => { cubuklar.querySelector('.on')?.classList.remove('on'); cubuklar.children[o.dizi.indexOf(son)].classList.add('on'); yaz(son); });
    cubuklar.setAttribute('role', 'img');
    cubuklar.setAttribute('aria-label', `${o.ad}, son ${donem} gün. En yüksek ${say(ust)}. Bütün günler aşağıdaki tabloda.`);
    return el('div', 'grafik', oku, el('div', 'gr-cerceve', el('span', 'gr-ust', say(ust)), cubuklar), el('div', 'gr-tarih', el('span', '', gun(o.dizi[0][0])), el('span', '', 'bugün')));
  }

  function tablo(basliklar, satirlar) {
    return el('div', 'tablo', el('table', '', el('tr', '', ...basliklar.map((x) => el('th', '', x))), ...satirlar.map((s) => el('tr', '', ...s.map((x) => el('td', '', x))))));
  }
  const acilir = (ad, ic, acik) => { const d = el('details', 'rapor', el('summary', '', ad), ic); d.open = Boolean(acik); return d; };

  // En üstteki listede her videonun sayıları buradan okunur: bağlantıdaki numara -> okunan sayılar
  const gonderiSayi = () => new Map(['ig', 'yt', 'tt'].flatMap((k) => (veri?.[k]?.son || []).map((x) => [M.yayin.kimlik(x.link), x])));

  function bolum(b, d) {
    const o = sayilar(b, d), adres = b.link?.(d), eskidi = d.zaman && Date.now() - new Date(d.zaman) > (b.bayat || 6) * 36e5;
    const kart = el('article', 'analiz-kart', logolu(b.logo, adres ? dis(adres, b.ad) : b.ad));
    if (b.k === 'tt') kart.id = 'tiktok';
    // Gönderiler sayıların üstünde. YouTube'unki kapalı gelir, aynı videolar sayfanın en üstünde var.
    if (d.son?.length) kart.append(acilir('Gönderiler', el('ul', 'bulunan', ...d.son.map((x) => el('li', 'kapakli', b.k === 'yt' ? kapak(ytKapak(x.link), true) : kapak(igKapak(x.kapak)), el('div', '', el('h4', '', dis(x.link, x.ad || 'Gönderi')),
      el('p', 'ne', [gun(x.tarih), ...[['izlenme', 'izlenme'], ['erisim', 'kişi'], ['begeni', 'beğeni'], ['yorum', 'yorum'], ['paylasim', 'paylaşım'], ['kaydetme', 'kaydetme']].filter(([k]) => x[k] !== undefined && x[k] !== null).map(([k, ad]) => `${say(x[k])} ${ad}`), ...(b.k === 'tt' && x.izlenme === undefined ? ['sayısı henüz gelmedi'] : [])].join(', ')))))), b.k !== 'yt'));
    const cizim = el('div'), ciz = () => cizim.replaceChildren(grafik(o.find((x) => x.k === secili[b.k])));
    kart.append(el('div', 'olculer', ...o.map((x) => {
      const t = el('button', '', el('span', '', x.ad), el('strong', '', say(x.buyuk)), el('small', '', x.alt));
      t.type = 'button'; t.setAttribute('aria-pressed', String(x.k === secili[b.k]));
      t.addEventListener('click', () => { secili[b.k] = x.k; for (const y of t.parentNode.children) y.setAttribute('aria-pressed', String(y === t)); ciz(); });
      return t;
    })), cizim);
    ciz();
    const kalan = b.hedef && d.hedef ? d.hedef - d[b.olcu[0][0]] : 0;
    if (kalan > 0) kart.append(el('p', 'hedef', `Sıradaki hedef ${say(d.hedef)} ${b.hedef}, ${say(kalan)} kişi kaldı.`));
    if (b.k === 'arama' && !d.toplam?.[28]?.gorunme) kart.append(el('p', 'ne', 'Site Google aramasına 27 Aralık’ta açıldı. İlk sayıların gelmesi birkaç günü bulabilir.'));
    if (b.k === 'tt') kart.append(el('p', 'ne', `Sayılar, paylaştığımız ${say(d.video)} videonun toplamıdır ve günde bir yenilenir.${d.guncel ? ` Son yenilenme: ${an(d.guncel)}.` : ''} Takipçi sayısı bu bağlantıdan gelmiyor.`));
    if (d.sorun) kart.append(el('p', 'uyari', 'Instagram erişim sayılarını şu an vermiyor.'));
    if (eskidi) kart.append(el('p', 'uyari', `Bu sayılar yenilenemiyor. Son okuma: ${an(d.zaman)}.`));
    if (d.kelime?.length) kart.append(acilir('Aranan kelimeler', tablo(['Kelime', 'Görünme', 'Tıklama'], d.kelime.map((x) => [x.ad, say(x.gorunme), say(x.tik)]))));
    kart.append(acilir('Gün gün sayılar', tablo(['Gün', ...o.map((x) => x.ad)], gunler(donem).map((t, i) => [gun(t), ...o.map((x) => say(x.dizi[i][1]))]).reverse())));
    return kart;
  }

  function parcalar(d) {
    const ust = Math.max(1, ...d.liste.map((x) => x.izlenme));
    const sira = (l) => el('ol', 'siralama', ...l.map((x) => {
      const c = el('i'); c.style.width = `${x.izlenme / ust * 100}%`;
      return el('li', 'kapakli', kapak(ytKapak(x.link), true), el('div', '', el('div', 'satir', dis(x.link, x.ad), el('strong', '', say(x.izlenme))), el('div', 'cizgi', c), el('p', 'ne', `${x.kim}, ${say(x.begeni)} beğeni`)));
    }));
    return el('article', 'analiz-kart', logolu('youtube', "Parçalarımız YouTube'da"), el('p', 'ne', `Toplam ${say(d.izlenme)} izlenme, ${d.liste.length} parça. Sayılar ${gun(d.tarih)} tarihli, parçaların çıktığı bütün kanallar dahil.`),
      sira(d.liste.slice(0, 5)), d.liste.length > 5 ? acilir('Diğer parçalar', sira(d.liste.slice(5))) : null);
  }

  // Rakip hesapların herkese açık sayıları. "Tipik" son 30 günün ortadaki değeridir.
  function rakipler(d) {
    const kart = el('article', 'analiz-kart', el('h3', '', 'Rakipler'), el('p', 'ne', `Benzer label’ların son ${d.gun} günü. ${gun(d.tarih)} günü okundu, her pazar yenilenir.`));
    const fark = (x) => say(x.takipci ?? x.abone) + (x.fark ? ` (${isaretli(x.fark)})` : '');
    if (d.dersler.length) kart.append(el('ul', 'dersler', ...d.dersler.map((x) => el('li', '', x))));
    for (const [k, ad, birim] of [['ig', "Instagram'da öne çıkanlar", 'beğeni'], ['yt', "YouTube'da öne çıkanlar", 'izlenme']]) {
      if (d.one[k].length) kart.append(acilir(ad, el('ul', 'bulunan', ...d.one[k].map((x) => { const ic = [el('h4', '', dis(x.link, x.yazi || x.tur)), el('p', 'ne', `${x.kim}, ${x.tur}, ${say(x.sayi)} ${birim}. Kendi tipik gönderisinin ${say(x.kat)} katı.`)]; return k === 'yt' ? el('li', 'kapakli', kapak(ytKapak(x.link), true), el('div', '', ...ic)) : el('li', '', ...ic); })), k === 'ig'));
    }
    const w = d.kelimeler;
    if (w) {
      const ic = el('div');
      if (w.oneri.length) ic.append(el('p', 'oneri', el('strong', '', 'Bizim için öneri: '), w.oneri.map((x) => `#${x}`).join(' ')));
      for (const [k, ad, on, birim] of [['ig_hashtag', "Instagram hashtag'i", '#', 'Gönderi'], ['yt_hashtag', "YouTube hashtag'i", '#', 'Video'], ['yt_anahtar', 'YouTube anahtar kelimesi', '', 'Video']]) {
        if (w[k].length) ic.append(tablo([ad, 'Hesap', birim, 'Etkisi'], w[k].map((x) => [on + x.kelime, say(x.hesap), say(x.gonderi), x.kat == null ? '–' : `${say(x.kat)} kat`])));
      }
      ic.append(el('p', 'ne', "Etkisi, bu kelimenin geçtiği gönderilerin hesabın tipik gönderisine oranıdır. Neden olduğu kesin değildir. Yalnızca gönderi yazısındaki hashtag'ler sayılır."));
      kart.append(acilir('Hashtag ve anahtar kelimeler', ic));
    }
    for (const [k, ad, b, adres] of [['ig', 'Instagram hesapları', ['Takipçi', 'Gönderi', 'Tipik beğeni'], (x) => `https://www.instagram.com/${x.hesap}/`], ['yt', 'YouTube kanalları', ['Abone', 'Video', 'Tipik izlenme'], (x) => `https://www.youtube.com/channel/${x.id}`]]) {
      const boy = (h) => (h.biz ? Infinity : h[k].takipci ?? h[k].abone ?? -1), l = d.hesaplar.filter((h) => h[k]).sort((x, y) => boy(y) - boy(x));
      if (l.length) kart.append(acilir(ad, tablo(['Hesap', ...b], l.map((h) => [h.biz ? el('strong', '', dis(adres(h[k]), h.ad)) : dis(adres(h[k]), h.ad), fark(h[k]), say(h[k].gonderi ?? h[k].video), say(h[k].tipik)]))));
    }
    if (d.once) kart.append(el('p', 'ne', `Parantez içi, ${gun(d.once)} gününden beri değişim.`));
    if (d.okunamayan) kart.append(el('p', 'ne', `${say(d.okunamayan)} hesap bu hafta okunamadı.`));
    return kart;
  }

  // Menüdeki TikTok düğmesi buraya iner. Veri yokken de boşa düşmez.
  const tiktokYok = () => { const kart = el('article', 'analiz-kart', logolu('tiktok', 'TikTok'), el('p', 'ne', 'Henüz veri yok.')); kart.id = 'tiktok'; return kart; };

  function ciz() {
    if (!veri) return kok.replaceChildren(el('p', 'ne', 'Sayılar henüz gelmedi. Sunucu iki saatte bir gönderir.'), tiktokYok(), ...(rakip ? [rakipler(rakip)] : []));
    const secim = el('div', 'donem', ...[7, 28].map((n) => { const t = el('button', '', `Son ${n} gün`); t.type = 'button'; t.setAttribute('aria-pressed', String(n === donem)); t.addEventListener('click', () => { donem = n; ciz(); kok.querySelector('.donem [aria-pressed=true]').focus(); }); return t; }));
    secim.setAttribute('role', 'group'); secim.setAttribute('aria-label', 'Dönem');
    kok.replaceChildren(secim, ...BOLUM.filter((b) => veri[b.k] || b.k === 'tt').map((b) => veri[b.k] ? bolum(b, veri[b.k]) : tiktokYok()), ...(veri.parca?.liste?.length ? [parcalar(veri.parca)] : []), ...(rakip ? [rakipler(rakip)] : []),
      el('p', 'ne', `Sayılar iki saatte bir Instagram, YouTube ve Google’dan okunur. Instagram ve Google son iki günü sonradan tamamlayabilir. ${veri.tt ? 'TikTok sayıları Buffer üzerinden gelir. Spotify' : 'TikTok ve Spotify'} henüz bağlı değil.`));
  }
  M.kapak = kapak; M.gonderiSayi = gonderiSayi;
  M.analiz = (d, r) => { veri = d || null; rakip = r || null; const ilk = !document.getElementById('tiktok'); ciz(); M.yayin.ciz(); if (ilk && location.hash === '#tiktok') requestAnimationFrame(() => document.getElementById('tiktok')?.scrollIntoView()); };   // panel bu işten hemen sonra görünür olur
  M.analizSil = () => { veri = rakip = null; kok.replaceChildren(); };
}
