// Ortaklara özel sonuçlar. Giriş Google ile veya kişiye özel linkle yapılır, oturum çerezini tarayıcı tutar.
{
  const M = globalThis.MENDOS, { $, el, gun } = M;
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

  let icerik = '', zaman = 0;
  const ekran = (icerde) => {
    $('yukleniyor').hidden = true; $('kapi').hidden = icerde; $('panel').hidden = !icerde;
    hatirla.set(icerde);
    if (!icerde) { icerik = ''; $('sonuc-liste').replaceChildren(); M.analizSil(); M.toplantilar(null); M.panel.sil(); M.yayin.sil(); M.anahtar(''); }
  };
  // Panel zaten açıksa eski bilgiyle açık kalır.
  const sorun = (m) => { if (!$('panel').hidden) return; $('yukleniyor').hidden = true; $('kapi').hidden = false; $('giris-not').textContent = m; };
  async function getir() {
    try {
      const r = await fetch('/api/sonuclar');
      if (r.ok) {
        const d = await r.json(), yeni = JSON.stringify(d); zaman = Date.now();
        if (yeni !== icerik) { icerik = yeni; goster(d); M.analiz(d.analiz, d.rakipler); M.toplantilar(d.toplantilar); }
        if ($('panel').hidden) { ekran(true); M.panel.ac(); M.yayin.ac(); M.gonder(); }
        return true;
      }
      if (r.status === 401) ekran(false);
      else sorun('Panel şu an açılamıyor. Biraz sonra tekrar dene.');
    } catch { sorun('Bağlantı yok. Tekrar dene.'); }
    return false;
  }

  const LINK = { 400: 'Link eksik kopyalanmış. Linkin tamamını aç.', 401: 'Bu link geçersiz veya iptal edilmiş. Yeni link iste.', 429: 'Çok hızlı denendi. Bir dakika bekleyip linki yeniden aç.' };
  const GOOGLE = { 401: 'Google girişi tamamlanamadı. Düğmeye yeniden bas.', 403: 'Bu Google hesabının izni yok. İzin verilen adresinle dene.', 429: 'Çok hızlı denendi. Bir dakika bekleyip yeniden dene.' };
  // Link anahtarı da Google'ın cevabı da adresin # bölümünde gelir, tarayıcı o bölümü sunucuya göndermez. Okununca adresten silinir.
  async function adrestenGir() {
    const p = new URLSearchParams(location.hash.slice(1));
    const link = p.has('giris'), google = p.has('id_token');
    if (!link && !google && !p.has('error')) return false;
    history.replaceState(null, '', location.pathname);
    $('yukleniyor').hidden = true; if ($('panel').hidden) $('kapi').hidden = false;
    if (!link && !google) $('giris-not').textContent = 'Google girişi iptal edildi.';
    else {
      const HATA = link ? LINK : GOOGLE;
      $('giris-not').textContent = 'Giriş yapılıyor…';
      try {
        const r = await fetch('/api/giris', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(link ? { anahtar: p.get('giris') } : { google: p.get('id_token') }) });
        $('giris-not').textContent = r.ok ? '' : HATA[r.status] || 'Şu an olmuyor. Biraz sonra yeniden dene.';
        if (r.ok) await getir();
      } catch { $('giris-not').textContent = 'Bağlantı yok. Yeniden dene.'; }
    }
    return true;
  }
  $('cikis').addEventListener('click', async () => { try { await fetch('/api/giris', { method: 'DELETE' }); ekran(false); } catch { /* bağlantı yoksa oturum açık kalır */ } });

  addEventListener('hashchange', adrestenGir);

  // Telefonda açık kalan sayfa yeniden öne gelince sayılar tazelenir.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('panel').hidden && Date.now() - zaman > 10 * 6e4) getir(); });

  // Hiç giriş yapmamış ziyaretçi için sunucuya boşuna sorulmaz.
  adrestenGir().then((denendi) => { if (denendi) return; if (hatirla.get()) getir(); else ekran(false); });
}
