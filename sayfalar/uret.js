// Aramalarda çıkan sayfaları parcalar.json'dan üretir: ana sayfa, parça ve sanatçı sayfaları, hakkında (Türkçe, İngilizce), sitemap.xml.
// Vercel her yayında çalıştırır. Elle: node sayfalar/uret.js
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const SITE = 'https://www.mendosrecords.com';
const KOK = new URL('../public/', import.meta.url);
const LABEL = `${SITE}/#label`;
const HESAPLAR = {
  Instagram: 'https://www.instagram.com/mendosrecords/',
  TikTok: 'https://www.tiktok.com/@mendosrecords',
  YouTube: 'https://www.youtube.com/@MendosRecords',
  Facebook: 'https://www.facebook.com/profile.php?id=61597949227775',
};
const SANATCILAR = [
  { ad: 'Ceyhun Aksoy', spotify: 'https://open.spotify.com/artist/1deBWJe3fH3i0C1KWBTEjv' },
  { ad: 'Engin Türel', diger: 'Engin Turel', spotify: 'https://open.spotify.com/artist/5W0jcTxLKEgyg6fWXvsVyh', instagram: 'https://www.instagram.com/enginturel/' },
  { ad: 'Serkan Kazanasmaz', spotify: 'https://open.spotify.com/artist/7D3Bvc6ZUrbGdibWPVVPz6', instagram: 'https://www.instagram.com/serkankazanazmaz/' },
];
const TR = 'Mendos Records, üç DJ\'in kurduğu, Türkiye\'den bağımsız bir elektronik müzik label\'ı. Deep house, techno, progressive house, dark techno ve afro house.';
const EN = 'Mendos Records is an independent electronic music label from Türkiye, founded by three DJs. Deep house, techno, progressive house, dark techno and afro house.';

const kacis = (s) => String(s).replace(/[&<>"]/g, (h) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[h]);
const adres = (s) => s.toLocaleLowerCase('tr').replace(/[ıçğöşüâî]/g, (h) => 'icgosuai'['ıçğöşüâî'.indexOf(h)]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tarih = (t, dil) => new Intl.DateTimeFormat(dil, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(t));
const dakika = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const tam = (u) => new URL(u, SITE).href;
const ld = (...o) => `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': o }).replace(/</g, '\\u003c')}\n</script>`;
const dis = (u, ad, cls = '') => `<a${cls && ` class="${cls}"`} href="${kacis(u)}" target="_blank" rel="noopener noreferrer">${ad}</a>`;

const parcalar = JSON.parse(await readFile(new URL('parcalar.json', KOK), 'utf8')).sort((a, b) => b.tarih.localeCompare(a.tarih));
for (const p of parcalar) { p.sayfa = `/parcalar/${adres(p.ad)}/`; p.kisiler = p.kim.split(', '); }
if (new Set(parcalar.map((p) => p.sayfa)).size !== parcalar.length) throw new Error('parcalar.json: iki parçanın sayfa adresi aynı');
for (const s of SANATCILAR) { s.sayfa = `/sanatcilar/${adres(s.ad)}/`; s.id = `${SITE}${s.sayfa}#kisi`; }

const sanatci = (ad) => SANATCILAR.find((s) => s.ad === ad);
const kisi = (ad) => { const s = sanatci(ad); return { '@type': 'Person', ...(s && { '@id': s.id, url: SITE + s.sayfa, ...(s.diger && { alternateName: s.diger }) }), name: ad }; };
const kisiLink = (ad) => sanatci(ad) ? `<a href="${sanatci(ad).sayfa}">${kacis(ad)}</a>` : kacis(ad);
const label = {
  '@type': 'Organization', '@id': LABEL, name: 'Mendos Records', url: `${SITE}/`, logo: `${SITE}/ikon.png`, image: `${SITE}/ikon.png`, description: EN,
  email: 'mendosrecords@gmail.com', founder: SANATCILAR.map((s) => kisi(s.ad)),
  knowsAbout: ['Deep house', 'Techno', 'Progressive house', 'Dark techno', 'Afro house'], sameAs: Object.values(HESAPLAR),
};
const kirinti = (ad, yol) => ({ '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Mendos Records', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: ad, item: SITE + yol }] });

const zarf = (p, tembel = true) => `<div class="zarf"><div class="disk"></div><div class="zarf-kapak"><span>${kacis(p.ad)}</span>${p.kapak ? `<img src="${kacis(p.kapak)}" alt="${kacis(`${p.ad} kapağı`)}" width="300" height="300"${tembel ? ' loading="lazy"' : ''}>` : ''}</div></div>`;
const kart = (p) => `<li data-ad="${kacis(p.ad)}"><a href="${p.sayfa}">${zarf(p)}<h3>${kacis(p.ad)}</h3><p class="ne">${kacis(p.kisiler.join(' & '))}</p><p class="cikis">${tarih(p.tarih, 'tr')}</p></a>${p.link ? dis(p.link, "Spotify'da dinle", 'dinle') : ''}</li>`;
const liste = (l) => `<ul class="parca-liste">\n${l.map(kart).join('\n')}\n</ul>`;

function sayfa({ yol, dil = 'tr', baslik, aciklama, resim = '/ikon.png', tur = 'website', bilgi, govde, diller = '' }) {
  return `<!DOCTYPE html>
<html lang="${dil}">
<head>
<meta charset="utf-8">
<title>${kacis(baslik)}</title>
<meta name="description" content="${kacis(aciklama)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0b0b0d">
<link rel="canonical" href="${SITE}${yol}">
${diller}<meta property="og:type" content="${tur}">
<meta property="og:site_name" content="Mendos Records">
<meta property="og:title" content="${kacis(baslik)}">
<meta property="og:description" content="${kacis(aciklama)}">
<meta property="og:url" content="${SITE}${yol}">
<meta property="og:image" content="${kacis(tam(resim))}">
<meta name="twitter:card" content="summary">
${bilgi}
<link rel="icon" href="/ikon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/ikon.png">
<link rel="stylesheet" href="/panel.css">
</head>
<body class="alt-sayfa">
<main>
<a class="geri" href="/">Mendos Records</a>
${govde}
</main>
<footer>
  <a href="/">${dil === 'en' ? 'Home' : 'Ana sayfa'}</a>
  ${dil === 'en' ? '<a href="/hakkinda/" hreflang="tr" lang="tr">Türkçe</a>' : '<a href="/hakkinda/">Hakkında</a>\n  <a href="/en/" hreflang="en" lang="en">English</a>'}
  ${Object.entries(HESAPLAR).map(([ad, u]) => dis(u, ad)).join('\n  ')}
  <a href="mailto:mendosrecords@gmail.com">mendosrecords@gmail.com</a>
</footer>
</body>
</html>
`;
}

function parcaSayfasi(p) {
  const kim = p.kisiler.join(' & '), ortak = p.kisiler.filter(sanatci);
  const kapak = (p.kapak || '/ikon.png').replace('ab67616d00001e02', 'ab67616d0000b273'); // paylaşım resmi için büyük boy
  const tr = `${p.ad}, ${kim} imzalı ${p.tur ? `${p.tur.toLocaleLowerCase('tr')} parçası` : 'elektronik müzik parçası'}. Çıkış tarihi ${tarih(p.tarih, 'tr')}${p.sure ? `, süresi ${dakika(p.sure)}` : ''}.`;
  const en = `${p.ad} is ${p.tur ? `a ${p.tur.toLowerCase()} track` : 'an electronic music track'} by ${kim}. Release date: ${tarih(p.tarih, 'en-GB')}${p.sure ? `. Length: ${dakika(p.sure)}` : ''}.`;
  const diger = parcalar.filter((x) => x !== p && x.kisiler.some((k) => ortak.includes(k))).slice(0, 5);
  return sayfa({
    yol: p.sayfa, baslik: `${p.ad} - ${kim} | Mendos Records`, aciklama: `${tr} ${p.link ? "Spotify'da dinle." : ''}`.trim(), resim: kapak, tur: 'music.song',
    bilgi: ld({
      '@type': 'MusicRecording', '@id': `${SITE}${p.sayfa}#parca`, name: p.ad, url: SITE + p.sayfa, image: tam(kapak), datePublished: p.tarih, description: en,
      ...(p.tur && { genre: p.tur }), ...(p.sure && { duration: `PT${Math.floor(p.sure / 60)}M${p.sure % 60}S` }), ...(p.link && { sameAs: p.link }), byArtist: p.kisiler.map(kisi),
    }, kirinti(p.ad, p.sayfa)),
    govde: `<article class="parca">
${zarf(p, false)}
<div>
<h1>${kacis(p.ad)}</h1>
<p class="kimler">${p.kisiler.map(kisiLink).join(' & ')}</p>
<p>${kacis(tr)}</p>
<p lang="en">${kacis(en)}</p>
${p.link ? dis(p.link, "Spotify'da dinle", 'buyuk') : ''}
</div>
</article>
${diger.length ? `<section><h2>Diğer parçalar</h2>${liste(diger)}</section>` : ''}`,
  });
}

function sanatciSayfasi(s) {
  const l = parcalar.filter((p) => p.kisiler.includes(s.ad)), adlar = l.slice(0, 3).map((p) => p.ad).join(', ');
  const tr = `${s.ad}, DJ ve Mendos Records'un üç kurucusundan biri. Parçaları arasında ${adlar} var.`;
  const en = `${s.ad} is a DJ and one of the three founders of Mendos Records, an independent electronic music label from Türkiye. Tracks include ${adlar}.`;
  return sayfa({
    yol: s.sayfa, baslik: `${s.ad} | DJ, Mendos Records`, aciklama: tr, resim: l[0]?.kapak, tur: 'profile',
    bilgi: ld({ ...kisi(s.ad), jobTitle: 'DJ', description: en, sameAs: [s.spotify, s.instagram].filter(Boolean), worksFor: { '@type': 'Organization', '@id': LABEL, name: 'Mendos Records', url: `${SITE}/` } }, kirinti(s.ad, s.sayfa)),
    govde: `<h1>${kacis(s.ad)}</h1>
<p>${kacis(tr)}</p>
<p lang="en">${kacis(en)}</p>
<p class="linkler">${dis(s.spotify, 'Spotify')}${s.instagram ? dis(s.instagram, 'Instagram') : ''}</p>
<section><h2>Parçaları</h2>${liste(l)}</section>`,
  });
}

const diller = `<link rel="alternate" hreflang="tr" href="${SITE}/hakkinda/">\n<link rel="alternate" hreflang="en" href="${SITE}/en/">\n`;
const kurucular = SANATCILAR.map((s) => kisiLink(s.ad)).join(', ');
const son = parcalar[0];
const hakkinda = () => sayfa({
  yol: '/hakkinda/', baslik: 'Mendos Records hakkında | Bağımsız house ve techno label\'ı', aciklama: TR, diller, bilgi: ld(label),
  govde: `<h1>Mendos Records hakkında</h1>
<p>${kacis(TR)}</p>
<h2>Kurucular kim?</h2>
<p>Mendos Records'u üç DJ kurdu: ${kurucular}.</p>
<h2>Hangi tarzlarda müzik var?</h2>
<p>Deep house, techno, dub techno, dark techno, progressive house ve afro house.</p>
<h2>Son parça hangisi?</h2>
<p><a href="${son.sayfa}">${kacis(son.ad)}</a>, ${son.kisiler.map(kisiLink).join(' & ')}. Çıkış tarihi ${tarih(son.tarih, 'tr')}.</p>
<h2>Nereden dinlenir, nasıl ulaşılır?</h2>
<p>Parçalar Spotify'da, videolar <a href="${HESAPLAR.YouTube}">YouTube kanalımızda</a>. Bize <a href="mailto:mendosrecords@gmail.com">mendosrecords@gmail.com</a> adresinden yazabilirsin.</p>`,
});
const ingilizce = () => sayfa({
  yol: '/en/', dil: 'en', baslik: 'Mendos Records | Independent House & Techno Label from Türkiye', aciklama: EN, diller, bilgi: ld(label),
  govde: `<h1>Mendos Records</h1>
<p>${kacis(EN)}</p>
<h2>Who founded Mendos Records?</h2>
<p>Three DJs: ${kurucular}.</p>
<h2>What kind of music is it?</h2>
<p>Deep house, techno, dub techno, dark techno, progressive house and afro house.</p>
<h2>What is the latest track?</h2>
<p><a href="${son.sayfa}">${kacis(son.ad)}</a> by ${son.kisiler.map(kisiLink).join(' & ')}. Release date: ${tarih(son.tarih, 'en-GB')}.</p>
<h2>Where can I listen, and how do I get in touch?</h2>
<p>The tracks are on Spotify and the videos are on <a href="${HESAPLAR.YouTube}">our YouTube channel</a>. Write to <a href="mailto:mendosrecords@gmail.com">mendosrecords@gmail.com</a>.</p>
<h2>Tracks by our artists</h2>
<ul class="duz">
${parcalar.map((p) => `<li><a href="${p.sayfa}">${kacis(p.ad)}</a>, ${kacis(p.kisiler.join(' & '))}, ${tarih(p.tarih, 'en-GB')}</li>`).join('\n')}
</ul>`,
});

async function ana() {
  let s = await readFile(new URL('ana.html', import.meta.url), 'utf8');
  const parca = {
    BILGI: ld(label, { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'Mendos Records', url: `${SITE}/`, inLanguage: 'tr', publisher: { '@id': LABEL } }),
    KADRO: SANATCILAR.map((x) => `<li>${kisiLink(x.ad)}</li>`).join(''),
    PARCALAR: `\n${parcalar.map(kart).join('\n')}\n`,
  };
  for (const [ad, ic] of Object.entries(parca)) {
    if (!s.includes(`<!--${ad}-->`)) throw new Error(`ana.html: ${ad} yeri yok`);
    s = s.replace(`<!--${ad}-->`, () => ic);
  }
  return s;
}

const sayfalar = {
  '/': await ana(), '/hakkinda/': hakkinda(), '/en/': ingilizce(),
  ...Object.fromEntries(SANATCILAR.map((s) => [s.sayfa, sanatciSayfasi(s)])),
  ...Object.fromEntries(parcalar.map((p) => [p.sayfa, parcaSayfasi(p)])),
};
for (const d of ['parcalar', 'sanatcilar', 'hakkinda', 'en']) await rm(new URL(`${d}/`, KOK), { recursive: true, force: true });
for (const [yol, html] of Object.entries(sayfalar)) {
  const d = new URL(`.${yol}`, KOK);
  await mkdir(d, { recursive: true });
  await writeFile(new URL('index.html', d), html);
}
await writeFile(new URL('sitemap.xml', KOK), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.keys(sayfalar).map((y) => `  <url><loc>${SITE}${y}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`${Object.keys(sayfalar).length} sayfa yazıldı`);
