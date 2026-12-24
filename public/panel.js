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

  // Ekranda görünmeyen kartların animasyonu durur, telefonun pili yorulmaz.
  const gozcu = new IntersectionObserver((k) => k.forEach((x) => x.target.classList.toggle('gorunur', x.isIntersecting)), { rootMargin: '80px' });

  let parcaListe = [];
  let veri = null, canli = false, hepsi = false;

  const tekrar = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

  // Baştaki pikap: plak, kenardaki nokta sırası, iğne kolu.
  function pikap() {
    $('pikap').innerHTML = `
      <circle cx="300" cy="300" r="292" fill="#1b1b20"/>
      <g class="plak">
        <circle cx="300" cy="300" r="284" fill="none" stroke="#8b8b94" stroke-width="7" stroke-dasharray="7 11.6"/>
        <circle cx="300" cy="300" r="268" fill="#050506"/>
        ${tekrar(13, (i) => `<circle cx="300" cy="300" r="${118 + i * 11}" fill="none" stroke="#fff" stroke-opacity="${i % 4 ? 0.09 : 0.24}" stroke-width="${i % 4 ? 1 : 2}"/>`)}
        <path d="M300 300 118 118a257 257 0 0 1 86-57ZM300 300l182 182a257 257 0 0 1-86 57Z" fill="#fff" fill-opacity=".09"/>
        <circle cx="300" cy="300" r="98" class="etiket"/>
        <path d="M252 332v-64h20l28 34 28-34h20v64h-22v-30l-26 32-26-32v30Z" fill="#0b0b0d"/>
        <circle cx="300" cy="222" r="6" fill="#0b0b0d"/><circle cx="300" cy="354" r="5" fill="#0b0b0d"/>
      </g>
      <g class="kol"><path d="M560 60 548 330 452 452" fill="none" stroke="#c9c9d1" stroke-width="11" stroke-linejoin="round"/><circle cx="560" cy="60" r="34" fill="#34343c"/><circle cx="560" cy="60" r="16" fill="#c9c9d1"/><path d="m462 428 20 16-36 44-26-20Z" fill="#f4f4f6"/></g>`;
  }

  // Sahne ekranındaki gibi kayan dalga formu. İki eş yarı, bu yüzden dikişsiz döner.
  function dalga() {
    const N = 200, w = 1200 / N;
    const boy = (i) => {
      const vurus = i % 10, bar = Math.floor(i / 40);
      const kick = bar === 3 ? 0 : Math.max(0, 1 - vurus / 4.5);
      const hat = (i + 5) % 10 < 2 ? 0.5 : 0;
      return 6 + 40 * Math.max(kick, hat, 0.22 + 0.16 * Math.sin(i * 1.7) * Math.cos(i * 0.43));
    };
    const yari = (x0) => tekrar(N, (i) => { const b = boy(i); return `M${(x0 + i * w).toFixed(1)} ${(50 - b).toFixed(1)}v${(2 * b).toFixed(1)}`; });
    $('dalga').firstElementChild.innerHTML = `<path d="${yari(0)}${yari(1200)}"/>`;
  }

  // Her ajanın işini anlatan kendi hareketli çizimi (160 x 100).
  const plakcik = (x) => `<g class="don"><circle cx="${x}" cy="44" r="26"/><circle cx="${x}" cy="44" r="8" class="dolu"/><path d="M${x} 32V20"/></g>`;
  const CIZIM = {
    'Trend Araştırmacısı': `<circle cx="80" cy="50" r="42"/><circle cx="80" cy="50" r="27" class="soluk"/><circle cx="80" cy="50" r="12" class="soluk"/>
      <g class="tara"><path d="M80 50V8A42 42 0 0 1 110 21Z" class="dolu yari"/><path d="M80 50V8"/></g>
      <circle cx="98" cy="34" r="4" class="dolu yan g1"/><circle cx="62" cy="64" r="4" class="dolu yan g3"/><circle cx="92" cy="74" r="3" class="dolu yan g2"/>`,
    'Instagram Uzmanı': `<path d="M44 26V12h14M116 26V12h-14M44 74v14h14M116 74v14h-14"/><g class="vur"><rect x="56" y="26" width="48" height="48" rx="13"/><circle cx="80" cy="50" r="12"/><circle cx="94" cy="36" r="2.5" class="dolu"/></g>`,
    'TikTok Uzmanı': `<rect x="54" y="4" width="52" height="92" rx="8"/><svg x="58" y="9" width="44" height="82" viewBox="0 0 44 82"><g class="kay">${tekrar(3, (i) => `<rect x="3" y="${3 + i * 82}" width="38" height="76" rx="4" class="dolu yari"/><path d="M17 ${28 + i * 82}v26l19-13Z" class="dolu"/>`)}</g></svg>`,
    'YouTube Uzmanı': `<rect x="26" y="8" width="108" height="66" rx="10"/><path d="M70 26v30l27-15Z" class="dolu vur"/><path d="M26 90h108" class="soluk kalin"/><path d="M26 90h108" class="kalin ilerle"/>`,
    'DJ Menajeri': `${plakcik(38)}${plakcik(122)}<path d="M46 88h68" class="soluk"/><rect x="74" y="79" width="12" height="18" rx="2" class="dolu gecis"/>`,
    'Basın Sorumlusu': `<circle cx="80" cy="50" r="7" class="dolu"/>${tekrar(3, (i) => `<circle cx="80" cy="50" r="46" class="yayil g${i}"/>`)}`,
    'Menajer': `${tekrar(32, (i) => `<rect x="${10 + (i % 8) * 18}" y="${15 + Math.floor(i / 8) * 18}" width="13" height="13" rx="2" class="${[0, 4, 10, 14, 17, 19, 22, 24, 28, 31].includes(i) ? 'dolu' : 'soluk'}"/>`)}<rect x="7" y="10" width="19" height="77" rx="3" class="adim"/>`,
    'Analist': tekrar(9, (i) => `<path d="M${24 + i * 14} 90V12" class="cubuk c${i}"/>`),
    'Spotify ve Apple Music Uzmanı': `<g class="cik"><g class="don2"><circle cx="86" cy="50" r="35"/><circle cx="86" cy="50" r="23" class="soluk"/><circle cx="86" cy="50" r="9" class="dolu"/><path d="M86 34V20"/></g></g><rect x="26" y="12" width="76" height="76" rx="3" class="kapak"/><path d="M42 58c14-6 30-6 44 1M42 46c16-7 34-6 48 2" />`,
  };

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
    document.documentElement.classList.toggle('calisan-var', d.ajanlar.some((a) => a.durum === 'calisiyor'));
    gozcu.disconnect();
    $('ajan-liste').replaceChildren(...d.ajanlar.map((a) => {
      const bugunMu = a.sonraki && gunKey(new Date(a.sonraki)) === bugun;
      const ekran = el('div', 'ekran');
      ekran.setAttribute('aria-hidden', 'true');
      ekran.innerHTML = `<svg viewBox="0 0 160 100">${CIZIM[a.ad] || ''}</svg>`;
      const li = el('li', Object.hasOwn(DURUM, a.durum) ? a.durum : '',
        ekran,
        el('div', 'yazi',
          el('p', 'gun', bugunMu ? 'Bugün' : a.gun), el('h3', '', a.ad), el('p', 'ne', a.not || a.ne),
          el('p', 'durum', DURUM[a.durum] || a.durum),
          a.sonraki ? el('p', 'zaman', `Sıradaki: ${an(a.sonraki)}`) : null,
          a.son ? el('p', 'zaman', `Son: ${an(a.son)}`) : null));
      gozcu.observe(li);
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

  // Çıkan parçalar public/parcalar.json dosyasından gelir. Yeni parça çıkınca oraya bir satır eklenir.
  async function parcalar() {
    const p = await cek('parcalar.json');
    $('parcalar').hidden = !Array.isArray(p) || !p.length;
    if ($('parcalar').hidden) return;
    parcaListe = p;
    $('parca-liste').replaceChildren(...p.map((x) => {
      const kapak = el('div', 'zarf-kapak', el('span', '', x.ad)); // kapak resmi yüklenmezse adı görünür
      if (/^#[0-9a-f]{6}$/i.test(x.renk)) kapak.style.backgroundColor = x.renk;
      if (/^https:\/\/i\.scdn\.co\//.test(x.kapak)) {
        const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.width = img.height = 300;
        img.addEventListener('error', () => img.remove());
        img.src = x.kapak; kapak.append(img);
      }
      const yas = (Date.now() - tarihten(x.tarih)) / 864e5;
      const a = el('a', '', el('div', 'zarf', el('div', 'disk'), kapak),
        el('h3', '', x.ad), el('p', 'ne', x.kim),
        el('p', yas < 30 ? 'cikis yeni' : 'cikis', yas < 30 ? 'Yeni çıktı' : new Intl.DateTimeFormat('tr', { timeZone: TZ, month: 'long', year: 'numeric' }).format(tarihten(x.tarih))),
        el('p', 'dinle', "Spotify'da dinle"));
      if (/^https:\/\/open\.spotify\.com\//.test(x.link)) a.href = x.link;
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      return el('li', '', a);
    }));
  }

  $('daha').addEventListener('click', () => { hepsi = true; ciz(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) yenile(); });
  setInterval(() => { if (!document.hidden) yenile(); }, 5 * 60e3);

  // bot.js bu bilgileri okur.
  globalThis.MENDOS = { el, an, site: SITE, veri: () => veri, canli: () => canli, parcalar: () => parcaListe, gun: (s) => gunAy(tarihten(s)) };

  pikap();
  dalga();
  parcalar();
  yenile();
}
