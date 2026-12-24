{
  const $ = (id) => document.getElementById(id);
  // Bütün veri metin olarak eklenir, HTML olarak yorumlanmaz.
  const el = (tag, cls, ...ic) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...ic.filter((x) => x !== null && x !== undefined && x !== ''));
    return e;
  };
  const TZ = 'Europe/Istanbul';
  const gunKey = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
  const saat = (d) => new Intl.DateTimeFormat('tr', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(d);
  const gunAy = (d) => new Intl.DateTimeFormat('tr', { timeZone: TZ, day: 'numeric', month: 'long' }).format(d);
  const gunAdi = (d) => new Intl.DateTimeFormat('tr', { timeZone: TZ, weekday: 'long' }).format(d);
  const tarihten = (s) => new Date(s + 'T12:00:00+03:00');
  const goreli = (d) => {
    const fark = Math.round((tarihten(gunKey(d)) - tarihten(gunKey(new Date()))) / 864e5);
    if (fark === 0) return 'bugün';
    if (fark === 1) return 'yarın';
    if (fark === -1) return 'dün';
    return fark > 0 && fark < 7 ? gunAdi(d) : gunAy(d);
  };
  const an = (iso) => { const d = new Date(iso); return `${goreli(d)} ${saat(d)}`; };
  const buyuk = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
  const sayi = (n) => Number(n || 0).toLocaleString('tr');

  const DURUM = { calisiyor: 'Şu an çalışıyor', tamam: 'Son işini bitirdi', bekliyor: 'Sırasını bekliyor', hata: 'Takıldı', gecikti: 'Gecikti', durdu: 'Durduruldu', kurulmadi: 'Henüz açılmadı' };
  const YAYIN = { yayinda: 'Yayında', kismen: 'Bazı hesaplarda yayında', onayli: 'Hazır, gününü bekliyor', onay: 'Onay bekliyor', eksik: 'Hazırlanıyor' };
  const SITE = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };

  let veri = null, canli = false, hepsi = false;

  function deniz() {
    let s = '';
    for (let i = 0; i < 9; i++) {
      const y = 30 + i * i * 3.6 + i * 4, g = 3 + i * 1.7, b = 70 + i * 34;
      let d = `M-40 ${y}`;
      for (let x = -40, k = i; x < 1240; x += b, k++) d += ` q${b / 2} ${k % 2 ? g : -g} ${b} 0`;
      s += `<path d="${d} V320 H-40Z" fill="hsl(${186 - i} 56% ${9 + i * 1.5}%)"/>`;
    }
    $('deniz').innerHTML = s;
  }

  function baslik(d) {
    const a = d.ajanlar;
    if (!canli) return `${a.length} ajan göreve hazır`;
    const c = a.filter((x) => x.durum === 'calisiyor').map((x) => x.ad);
    if (c.length) return `${c.join(' ve ')} şu an çalışıyor`;
    const h = a.filter((x) => x.durum === 'hata' || x.durum === 'gecikti').map((x) => x.ad);
    if (h.length === 1) return `${h[0]} takıldı, bakılması gerekiyor`;
    if (h.length) return `${h.length} ajan takıldı, bakılması gerekiyor`;
    const s = a.filter((x) => x.sonraki).sort((x, y) => new Date(x.sonraki) - new Date(y.sonraki));
    if (!s.length) return 'Ajanlar hazır, çalışma saatleri henüz açılmadı';
    const ad = s.filter((x) => x.sonraki === s[0].sonraki).map((x) => x.ad).join(' ve ');
    return `Sırada ${ad} var, ${an(s[0].sonraki)}`;
  }

  function yasYaz() {
    if (!veri) return;
    const dk = Math.floor((Date.now() - new Date(veri.guncel)) / 6e4), g = $('guncel');
    // VPS değişiklik yoksa saatte bir haber verir.
    g.className = canli && dk > 150 ? 'eski' : '';
    g.textContent = !canli ? `Canlı bağlantı henüz açılmadı. Bu bilgi ${gunAy(new Date(veri.guncel))} tarihli.`
      : dk > 150 ? `Sunucudan haber gelmiyor. Son bilgi: ${an(veri.guncel)}.`
      : `Son bilgi: ${an(veri.guncel)}`;
  }

  function ciz() {
    const d = veri;
    $('baslik').textContent = baslik(d);
    yasYaz();

    const bugun = gunKey(new Date());
    $('ajan-liste').replaceChildren(...d.ajanlar.map((a) => {
      const bugunMu = a.durum === 'calisiyor' || [a.son, a.sonraki].some((t) => t && gunKey(new Date(t)) === bugun);
      const li = el('li', [bugunMu && 'bugun', ['hata', 'gecikti'].includes(a.durum) && 'sorun'].filter(Boolean).join(' '),
        el('span', 'gun', a.gun),
        el('div', '', el('h3', '', a.ad), el('p', 'ne', a.not || a.ne)),
        el('div', 'sag', el('p', 'durum', DURUM[a.durum] || a.durum),
          el('p', 'zaman', [a.son && `Son: ${an(a.son)}`, a.sonraki && `Sıradaki: ${an(a.sonraki)}`].filter(Boolean).join(' · '))));
      return li;
    }));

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

  const cek = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch { return null; } };

  async function yenile() {
    let j = await cek('api/durum'), ilk = false;
    if (!j && !veri) { j = await cek('ilk.json'); ilk = true; } // canlı bilgi henüz yoksa başlangıç bilgisi
    if (!j) {
      if (!veri) $('yukleniyor').textContent = 'Bilgi şu an alınamıyor. Biraz sonra tekrar dene.';
      else yasYaz();
      return;
    }
    const degisti = JSON.stringify(j) !== JSON.stringify(veri);
    veri = j; canli = !ilk;
    $('panel').hidden = false; $('yukleniyor').hidden = true;
    if (degisti) ciz(); else yasYaz();
  }

  $('daha').addEventListener('click', () => { hepsi = true; ciz(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) yenile(); });
  setInterval(() => { if (!document.hidden) yenile(); }, 5 * 60e3);

  deniz();
  yenile();
}
