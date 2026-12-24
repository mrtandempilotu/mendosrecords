// Ortaklara özel sonuçlar. Giriş e-postaya gelen kodla yapılır, oturum çerezini tarayıcı tutar.
{
  const $ = (id) => document.getElementById(id);
  const { el, gun } = globalThis.MENDOS;
  const hatirla = { get: () => { try { return localStorage.getItem('mendos-giris'); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem('mendos-giris', '1') : localStorage.removeItem('mendos-giris'); } catch { /* kapalı olabilir */ } } };

  const link = (u, ad) => { const a = el('a', '', ad || u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };

  // Raporlar serbest yazılır. HTML hiç yorumlanmaz, yalnızca başlık, liste, tablo, kalın yazı ve https linkleri tanınır.
  const satir = (s) => {
    const cikti = [], kalip = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|(https:\/\/[^\s<>()|"'`]+)|\*\*([^*]+)\*\*/g;
    let son = 0;
    for (const m of s.matchAll(kalip)) {
      cikti.push(s.slice(son, m.index));
      const u = m[3]?.replace(/[.,;:]+$/, '');
      if (m[2]) cikti.push(link(m[2], m[1]));
      else if (u) cikti.push(link(u), m[3].slice(u.length));
      else cikti.push(el('strong', '', m[4]));
      son = m.index + m[0].length;
    }
    cikti.push(s.slice(son));
    return cikti.map((x) => typeof x === 'string' ? x.replace(/`/g, '') : x);
  };
  function metin(ham) {
    const kutu = el('div', 'rapor-metin'), L = ham.split(/\r?\n/);
    const LISTE = /^\s*([-*+]|\d+[.)])\s+/, TABLO = /^\s*\|/;
    for (let i = 0; i < L.length;) {
      const s = L[i];
      if (!s.trim() || /^\s*([-*_]\s*){3,}$/.test(s) || /^\s*```/.test(s)) { i++; continue; }
      if (/^#{1,6}\s/.test(s)) { kutu.append(el('h4', '', ...satir(s.replace(/^#+\s+/, '')))); i++; continue; }
      if (TABLO.test(s)) {
        const t = el('table');
        for (let ilk = true; i < L.length && TABLO.test(L[i]); i++) {
          if (/^[\s|:-]+$/.test(L[i])) continue;
          t.append(el('tr', '', ...L[i].trim().replace(/^\||\|$/g, '').split('|').map((h) => el(ilk ? 'th' : 'td', '', ...satir(h.trim())))));
          ilk = false;
        }
        kutu.append(el('div', 'tablo', t)); continue;
      }
      if (LISTE.test(s)) {
        const l = el(/^\s*\d/.test(s) ? 'ol' : 'ul');
        if (l.tagName === 'OL') l.start = parseInt(s, 10);
        for (; i < L.length && LISTE.test(L[i]); i++) l.append(el('li', '', ...satir(L[i].replace(LISTE, ''))));
        kutu.append(l); continue;
      }
      const p = [];
      for (; i < L.length && L[i].trim() && !/^#{1,6}\s/.test(L[i]) && !LISTE.test(L[i]) && !TABLO.test(L[i]); i++) p.push(L[i].replace(/^\s*>\s?/, ''));
      kutu.append(el('p', '', ...satir(p.join(' '))));
    }
    return kutu;
  }

  const grup = (ad, l, ek) => !l?.length ? [] : [el('h3', 'grup', ad), el('ul', 'bulunan', ...l.map((x) => el('li', '',
    el('h4', '', /^https:\/\//.test(x.link) ? link(x.link, x.ad) : x.ad, x.sehir ? `, ${x.sehir}` : ''),
    x.neden ? el('p', '', x.neden) : null, ...ek(x))))];
  const iletisim = (x) => [
    el('p', 'ne', x.iletisim && x.iletisim.toUpperCase() !== 'BULUNAMADI' ? `İletişim: ${x.iletisim}` : 'İletişim bulunamadı'),
    x.durum && x.durum !== 'doğrulandı' ? el('p', 'ne', x.durum) : null];

  function goster(d) {
    const parca = [
      ...grup("Bulunan DJ'ler, listeler ve radyolar", d.djler, iletisim),
      ...grup('Bulunan mekânlar', d.mekanlar, iletisim),
      ...grup('Sete uygun parçalar', d.oneriler?.filter((x) => x.tur === 'parca'), () => []),
      ...grup('Video fikirleri', d.oneriler?.filter((x) => x.tur === 'fikir'), () => []),
      ...(d.raporlar?.length ? [el('h3', 'grup', 'Raporlar ve taslaklar'), ...d.raporlar.map((r) => el('details', 'rapor', el('summary', '', r.kim, el('span', '', gun(r.tarih))), metin(r.metin)))] : []),
    ];
    $('sonuc-liste').replaceChildren(...(parca.length ? [...parca, el('p', 'ne', 'Bunları yapay zekâ yazar, yanlış olabilir. Birine yazmadan önce linkten kontrol et.')] : [el('p', '', 'Henüz sonuç yok. Ajanlar çalıştıkça burada görünecek.')]));
  }

  const ekran = (icerde) => { $('giris').hidden = icerde; $('sonuc-ic').hidden = !icerde; $('ust-giris').textContent = icerde ? 'Sonuçlar' : 'Ortak girişi'; hatirla.set(icerde); if (!icerde) $('sonuc-liste').replaceChildren(); };
  async function getir() {
    try {
      const r = await fetch('api/sonuclar');
      if (r.ok) { goster(await r.json()); ekran(true); return true; }
      if (r.status === 401) ekran(false);
      else $('giris-not').textContent = 'Sonuçlar şu an açılamıyor. Biraz sonra tekrar dene.';
    } catch { $('giris-not').textContent = 'Bağlantı yok. Tekrar dene.'; }
    return false;
  }

  const F = $('giris-form'), kodda = () => !$('giris-kod').hidden;
  const adim = (kod) => {
    $('giris-kod').hidden = !kod; $('giris-adres').hidden = kod; $('giris-geri').hidden = !kod;
    F.kod.required = kod; F.kod.value = ''; $('giris-gonder').textContent = kod ? 'Giriş yap' : 'Kod gönder';
    (kod ? F.kod : F.eposta).focus();
  };
  const HATA = { 400: 'Yazdığını kontrol et.', 401: 'Kod yanlış veya süresi geçmiş. Yeni kod isteyebilirsin.', 429: 'Çok hızlı denedin. Bir dakika bekle.', 503: 'Kod maili henüz bağlı değil, bu yüzden şu an kod gelmez. Mail kutuna bakmana gerek yok.' };
  F.addEventListener('submit', async (o) => {
    o.preventDefault();
    const eposta = F.eposta.value.trim(), g = kodda() ? { eposta, kod: F.kod.value } : { eposta };
    $('giris-gonder').disabled = true; $('giris-not').textContent = '';
    try {
      const r = await fetch('api/giris', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g) });
      if (!r.ok) $('giris-not').textContent = HATA[r.status] || 'Şu an olmuyor. Biraz sonra tekrar dene.';
      else if (g.kod === undefined) { adim(true); $('giris-not').textContent = `${eposta} listede varsa kod birazdan gelir. Gelmezse spam klasörüne bak.`; }
      else if (await getir()) adimSifirla();
    } catch { $('giris-not').textContent = 'Bağlantı yok. Tekrar dene.'; }
    $('giris-gonder').disabled = false;
  });
  const adimSifirla = () => { $('giris-kod').hidden = true; $('giris-adres').hidden = false; $('giris-geri').hidden = true; F.kod.required = false; F.reset(); $('giris-gonder').textContent = 'Kod gönder'; $('giris-not').textContent = ''; };
  $('giris-geri').addEventListener('click', () => { $('giris-not').textContent = ''; adim(false); });
  $('cikis').addEventListener('click', async () => { try { await fetch('api/giris', { method: 'DELETE' }); ekran(false); } catch { /* bağlantı yoksa oturum açık kalır */ } });

  $('ust-giris').addEventListener('click', () => { if (!$('giris').hidden) setTimeout(() => (kodda() ? F.kod : F.eposta).focus({ preventScroll: true }), 600); });
  // Sayfa hazır olunca görünür olduğu için linkteki bölüme burada inilir.
  if (location.hash === '#sonuclar') new MutationObserver((_, g) => { if (!$('panel').hidden) { g.disconnect(); setTimeout(() => $('sonuclar').scrollIntoView(), 300); } }).observe($('panel'), { attributes: true });

  // Hiç giriş yapmamış ziyaretçi için sunucuya boşuna sorulmaz.
  if (hatirla.get()) getir();
}
