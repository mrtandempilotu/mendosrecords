// İki sayfanın (şirket sayfası ve ortak paneli) birlikte kullandığı parçalar.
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

  const bugun = () => gunKey(new Date());
  const cek = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch { return null; } };

  // Çıkan parçalar parcalar.json dosyasından, yeni videolar ve sunucuda kaydedilen çıkışlar /api/vitrin'den gelir.
  let parcaListe = [], videoListe = [];
  const sade = (s) => s.toLocaleLowerCase('tr').trim();
  const vitrin = (async () => {
    const [p, v, yedek] = await Promise.all([cek('/parcalar.json'), cek('/api/vitrin'), cek('/videolar.json')]);
    const l = Array.isArray(p) ? p : [];
    for (const c of v?.cikislar || []) {
      const e = l.find((x) => sade(x.ad) === sade(c.ad));
      if (e) e.link ||= c.link; else l.push({ ...c, kim: c.kim.replace(/ & /g, ', '), kapak: '' });
    }
    parcaListe = l.sort((a, b) => b.tarih.localeCompare(a.tarih));
    videoListe = (v?.videolar?.length ? v.videolar : yedek || []).filter((x) => /^[\w-]{11}$/.test(x.id));
  })();
  const ciktiMi = (p) => p.tarih <= bugun();
  const https = (u) => /^https:\/\/[^\s/@:]+\.[^\s/@:]+(\/|$)/.test(u || '');
  const link = (u, ...ic) => { const a = el('a', '', ...ic); if (https(u)) { a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; } return a; };
  const dinle = (u) => /^https:\/\/open\.spotify\.com\//.test(u) ? "Spotify'da dinle" : 'Dinle';
  const videoAdres = (v) => `https://www.youtube.com/watch?v=${v.id}`;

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

  if ($('pikap')) pikap();
  if ($('dalga')) dalga();

  globalThis.MENDOS = { $, el, link, https, dinle, an, gunKey, gunAy, gunAdi, tarihten, saat, buyuk, sayi, bugun, cek, vitrin, ciktiMi, videoAdres, TZ,
    site: { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' }, parcalar: () => parcaListe, videolar: () => videoListe, gun: (s) => gunAy(tarihten(s)), veri: () => null };
}
