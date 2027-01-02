// Site botu, iki sayfada da çalışır. Ajan sorularına yalnızca ortak panelinde cevap verir, çünkü bilgisi yalnızca orada yüklenir.
// Yazılan soru /api/sor üzerinden ücretsiz Nemotron'a gider.
// Hazır düğmeler ve Nemotron'un cevap veremediği anlar için aşağıdaki yerleşik cevaplar kullanılır.
{
  const M = globalThis.MENDOS;
  const sade = (s) => s.toLocaleLowerCase('tr').replace(/[ıçğöşüâî]/g, (h) => 'icgosuai'['ıçğöşüâî'.indexOf(h)]).replace(/[^a-z0-9]+/g, ' ').trim();
  const say = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' ve ' + l.at(-1);
  const AJAN = [
    [/\btrend/, 'Trend Araştırmacısı'], [/\binsta/, 'Instagram Uzmanı'], [/\btik ?tok/, 'TikTok Uzmanı'], [/\byou ?tube/, 'YouTube Uzmanı'],
    [/\bdj menajer/, 'DJ Menajeri'], [/\bbasin/, 'Basın Sorumlusu'], [/\bmenajer/, 'Menajer'], [/\banalist/, 'Analist'], [/\b(spotify|apple)/, 'Spotify ve Apple Music Uzmanı'],
  ];
  const ORTAK = [[/\bceyhun/, 'Ceyhun Aksoy'], [/\bengin/, 'Engin Türel'], [/\bserkan/, 'Serkan Kazanasmaz']];
  const ciktiMi = (v) => v.durum === 'yayinda' || v.durum === 'kismen';
  const cumle = { calisiyor: 'şu an çalışıyor', tamam: 'son işini bitirdi', bekliyor: 'sırasını bekliyor', hata: 'takıldı, son çalışmasını bitiremedi', gecikti: 'gecikti, saati geçti ama başlamadı', durdu: 'durduruldu', kurulmadi: 'henüz açılmadı' };

  const ileride = (t) => t && new Date(t) > Date.now();
  const ajanSoz = (a) => `${a.ad} ${cumle[a.durum] || a.durum}.${ileride(a.sonraki) ? ` Sıradaki çalışması ${M.an(a.sonraki)}.` : ''}`;
  const siradakiAjan = (d) => d.ajanlar.filter((a) => ileride(a.sonraki)).sort((x, y) => new Date(x.sonraki) - new Date(y.sonraki))[0];
  const siradakiVideo = (d) => d.videolar.find((v) => !ciktiMi(v));
  const parcaSoz = (p) => `${p.ad}, ${say(p.kim.split(', '))}. ${M.gun(p.tarih)} ${p.tarih.slice(0, 4)} tarihinde ${M.ciktiMi(p) ? 'çıktı' : 'çıkıyor'}.`;
  const parcaLink = (p) => ({ ad: `${p.ad}, ${M.dinle(p.link)}`, url: p.link });
  const linkli = (l) => l.filter((p) => p.link).map(parcaLink);

  // Panelin en üstündeki listeyle aynı bilgi. Liste gelmediyse eski yol çalışır.
  const yerli = (platform) => ({ youtube: 'y', instagram: 'i', tiktok: 't' })[platform];
  const siraSoz = (platform) => { const s = M.yayin?.veri()?.sirada.filter((x) => !platform || x.yerler.includes(yerli(platform)))[0]; return s ? `Sıradaki video ${s.ad}: ${M.yayin.neZaman(s.zaman)}.` : 'Sırada video yok.'; };

  function yayin(d, platform) {
    const y = M.yayin?.veri();
    if (y) {
      const c = y.yayin.filter((x) => x.yer.some((z) => z.d === 'gitti' && (!platform || z.y === yerli(platform))));
      if (!c.length) return { metin: `Henüz ${platform ? 'orada ' : ''}bir şey yayınlamadık. ${siraSoz(platform)}` };
      return { metin: `${c.length} videomuz yayında. En yenisi: ${c[0].ad}, ${M.yayin.neZaman(c[0].an)}. ${siraSoz(platform)}`, link: c[0].yer.filter((z) => z.d === 'gitti' && z.link && (!platform || z.y === yerli(platform))).map((z) => ({ ad: `${c[0].ad}, ${M.yayin.yerAdi[z.y]}`, url: z.link })) };
    }
    const l = d.videolar.filter((v) => ciktiMi(v) && (!platform || v.link[platform])).reverse();
    const s = siradakiVideo(d);
    const sonra = s ? ` Sıradaki video ${M.gun(s.tarih)} için planlandı.` : '';
    if (!l.length) return { metin: `Henüz ${platform ? 'orada ' : ''}bir şey yayınlamadık.${sonra}` };
    return { metin: `${l.length} videomuz yayında. En yenisi: ${l[0].ad}, ${M.gun(l[0].tarih)}.${sonra}`,
      link: Object.entries(l[0].link).filter(([p]) => !platform || p === platform).map(([p, url]) => ({ ad: `${l[0].ad}, ${M.site[p]}`, url })) };
  }

  function sirada(d) {
    const a = siradakiAjan(d), v = siradakiVideo(d), s = [];
    if (a) s.push(`Sırada ${a.ad} var, ${M.an(a.sonraki)}.`);
    if (M.yayin?.veri()) s.push(siraSoz()); else if (v) s.push(`Sıradaki video ${M.gun(v.tarih)} için planlandı.`);
    return { metin: s.join(' ') || 'Şu an planlanmış bir iş görünmüyor.' };
  }

  function durum(d, P) {
    const say2 = (x) => d.ajanlar.filter((a) => x.includes(a.durum)), s = [];
    const c = say2(['calisiyor']), h = say2(['hata', 'gecikti']);
    s.push(c.length ? `${say(c.map((a) => a.ad))} şu an çalışıyor.` : `Şu an çalışan ajan yok, ${say2(['bekliyor', 'tamam']).length} ajan hazır bekliyor.`);
    if (h.length) s.push(`${say(h.map((a) => a.ad))} takıldı, bakılması gerekiyor.`);
    if (P.length) s.push(`${P.length} parçamız Spotify'da, en yenisi ${P[0].ad}.`);
    const n = (M.yayin?.veri()?.yayin || d.videolar.filter(ciktiMi)).length;
    s.push(n ? `${n} video yayında.` : 'Henüz video yayınlamadık.');
    return { metin: `${s.join(' ')} ${sirada(d).metin}` };
  }

  function cevapla(soru) {
    const q = sade(soru), d = M.veri(), hepsi = M.parcalar(), P = hepsi.filter(M.ciktiMi), var_ = (r) => r.test(q);
    if (!q) return { metin: 'Bir soru yaz, bakayım.' };

    const parca = hepsi.filter((p) => ` ${q} `.includes(` ${sade(p.ad)}`)).sort((a, b) => b.ad.length - a.ad.length)[0];
    if (parca) return { metin: parcaSoz(parca), link: linkli([parca]) };

    if (var_(/\b(iletisim|mail|e posta|eposta|yazarim|ulas|demo)/)) return { metin: 'Bize mendosrecords@gmail.com adresinden yazabilirsin. Instagram ve TikTok\'ta @mendosrecords, YouTube\'da @MendosRecords.' };
    if (d && var_(/\b(dinlen|izlen|stream|takipci|begeni|kac kisi|sayilar)/)) {
      const t = d.videolar.flatMap((v) => Object.values(v.sayi || {})).reduce((x, s) => x + (s.izlenme || 0), 0);
      return { metin: `${t ? `Videolarımız toplam ${t.toLocaleString('tr')} kez izlendi.` : 'Henüz video sayısı yok.'} Takipçi ve izlenme sayılarının hepsi Analiz bölümünde.` };
    }
    const yayinMi = var_(/\b(yayin|paylas|post|video|reels|shorts)/);
    const platform = var_(/\binsta/) ? 'instagram' : var_(/\btik ?tok/) ? 'tiktok' : var_(/\byou ?tube/) ? 'youtube' : null;
    if (!d && (yayinMi || platform)) {
      const v = M.videolar()[0];
      return { metin: v ? `En yeni videomuz: ${v.ad}.` : 'Videolarımız YouTube\'da @MendosRecords, Instagram ve TikTok\'ta @mendosrecords hesabında.', link: v ? [{ ad: 'Videoyu izle', url: M.videoAdres(v) }] : [] };
    }
    if (yayinMi && !var_(/\buzman/)) return yayin(d, platform);

    const o = ORTAK.find(([r]) => var_(r));
    if (o) {
      const l = P.filter((p) => p.kim.includes(o[1]));
      return { metin: l.length ? `${o[1]} üç ortağımızdan biri. Sitede ${l.length} parçası var: ${say(l.map((p) => p.ad))}.` : `${o[1]} üç ortağımızdan biri.`, link: linkli(l).slice(0, 1) };
    }
    const a = AJAN.find(([r]) => var_(r));
    const aj = a && d?.ajanlar.find((x) => x.ad === a[1]);
    if (aj && !var_(/\b(parca|sarki|track)/)) return { metin: `${ajanSoz(aj)} İşi: ${aj.ne}` };

    if (var_(/\b(parca|sarki|track|single|muzik|album|cikan|cikti|dinle)/)) {
      if (!P.length) return { metin: 'Parça listesi şu an yüklenemedi.' };
      if (var_(/\b(kac|hepsi|liste|tum|butun|hangi)/)) return { metin: `Sitede ${P.length} parçamız var: ${say(P.map((p) => p.ad))}.` };
      return { metin: `En yeni parçamız: ${parcaSoz(P[0])} Toplam ${P.length} parçamız var.`, link: linkli(P).slice(0, 3) };
    }
    if (var_(/\b(konser|sahne|mekan|nerede cal|gece var|parti|booking|etkinlik)/)) return { metin: 'Gece ve etkinlik bilgisi bu sitede yok. Bunu ortaklara sorman gerekiyor.' };
    if (var_(/^(selam|slm|merhaba|mrb|hey|sa)\b/)) return { metin: d ? 'Selam! Ne durumdayız, ne çıktı, sırada ne var, sorabilirsin.' : 'Selam! Parçalarımızı, videolarımızı veya bizi sorabilirsin.' };
    if (var_(/\b(sag ?ol|tesekkur|eyvallah|super)/)) return { metin: 'Eyvallah, ben buradayım.' };
    if (!d) {
      if (var_(/\b(kimsiniz|kimsin|kim|mendos|sirket|ortak|dj|tarz|tur)/)) return { metin: 'Mendos Records üç DJ\'in kurduğu bir elektronik müzik şirketi: Ceyhun Aksoy, Engin Türel ve Serkan Kazanasmaz. Deep house, techno, progressive house, dark techno ve afro house yapıyoruz.' };
      return { metin: 'Bunu bilmiyorum. Parçalarımızı, videolarımızı, üç ortağımızı ve bize nasıl yazacağını sorabilirsin.' };
    }
    if (var_(/\b(takil|sorun|hata|gecik|bozul)/)) {
      const h = d.ajanlar.filter((x) => ['hata', 'gecikti'].includes(x.durum));
      return { metin: h.length ? h.map(ajanSoz).join(' ') : 'Takılan ajan yok.' };
    }
    if (var_(/\b(sirada|siradaki|sonra|ne zaman|plan|yarin|gelecek)/)) return sirada(d);
    if (var_(/\b(yapil|yapti|bitir|bitti|rapor|isler)/)) {
      const l = d.isler.slice(0, 4);
      return { metin: l.length ? 'Son yapılanlar: ' + l.map((x) => `${x.kim}: ${x.baslik}`).join(' ') : 'Henüz biten iş yok.' };
    }
    if (var_(/\b(ajan|agent|kim|calis|bugun)/)) {
      const g = {};
      for (const x of d.ajanlar) (g[cumle[x.durum] || x.durum] ||= []).push(x.ad);
      return { metin: Object.entries(g).map(([k, v]) => `${v.length === d.ajanlar.length ? `${v.length} ajanın hepsi` : say(v)} ${k}.`).join(' ') + (siradakiAjan(d) ? ` ${sirada(d).metin}` : '') };
    }
    if (var_(/\b(durum|naber|nbr|nasil gid|nasilsin|ne var|ne yok|neler|ozet)/)) return durum(d, P);
    return { metin: 'Bunu bilmiyorum. Ben yalnızca bu sitedekileri biliyorum: ajanların durumu, çıkan parçalar, yayınlanan videolar ve sıradaki işler.' };
  }
  globalThis.MENDOS_CEVAP = cevapla;

  if (globalThis.document) {
    const $ = (id) => document.getElementById(id), { el } = M;
    const yaz = (kim, metin, link = []) => {
      const m = el('div', `balon ${kim}`, el('p', '', metin), ...link.map((l) => {
        const a = el('a', '', l.ad);
        if (/^https:\/\//.test(l.url)) a.href = l.url;
        a.target = '_blank'; a.rel = 'noopener noreferrer';
        return a;
      }));
      $('bot-akis').append(m);
      $('bot-akis').scrollTop = kim === 'bot' ? m.offsetTop - 60 : $('bot-akis').scrollHeight;
    };
    const gecmis = [];
    let mesgul = false;
    // Cevapta adı geçen parça ve videoların linkleri. Linki model yazmaz, site ekler.
    const linkler = (m) => [
      ...linkli(M.parcalar().filter((p) => m.includes(p.ad))),
      ...(M.veri() ? [] : M.videolar().filter((v) => m.includes(v.ad)).map((v) => ({ ad: 'Videoyu izle', url: M.videoAdres(v) }))),
      ...(M.veri()?.videolar || []).filter((v) => ciktiMi(v) && m.includes(v.ad)).flatMap((v) => Object.entries(v.link).map(([p, url]) => ({ ad: `${v.ad}, ${M.site[p]}`, url }))),
    ].slice(0, 3);
    async function nemotron(soru) {
      const r = await fetch('/api/sor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ soru, once: gecmis.slice(-4) }), signal: AbortSignal.timeout(28000) });
      if (!r.ok) throw new Error(r.status);
      const { metin } = await r.json();
      return { metin, link: linkler(metin) };
    }
    const sor = async (s, hazir) => {
      s = s.trim(); if (!s || mesgul) return;
      mesgul = true;
      yaz('ben', s);
      let c;
      if (!hazir) {
        const b = el('div', 'balon bot bekle', el('p', '', 'Bakıyorum'), el('i'), el('i'), el('i'));
        $('bot-akis').append(b); $('bot-akis').scrollTop = $('bot-akis').scrollHeight;
        try { c = await nemotron(s); } catch { /* yerleşik cevaba düşer */ }
        b.remove();
      }
      c ||= cevapla(s);
      yaz('bot', c.metin, c.link);
      gecmis.push({ kim: 'ben', metin: s }, { kim: 'bot', metin: c.metin });
      mesgul = false;
    };
    const ac = (a) => {
      $('bot').hidden = !a; $('bot-ac').hidden = a; $('bot-ac').setAttribute('aria-expanded', a);
      if (a) { if (!$('bot-akis').children.length) yaz('bot', M.veri() ? 'Selam, ben Mendos botu. Ne durumdayız, ne çıktı, sırada ne var, bana sor.' : 'Selam, ben Mendos botu. Parçalarımızı, videolarımızı veya bizi sorabilirsin.'); if (matchMedia('(min-width:641px)').matches) $('bot-soru').focus(); } else $('bot-ac').focus();
    };
    $('bot-ac').addEventListener('click', () => ac(true));
    $('bot-kapat').addEventListener('click', () => ac(false));
    $('bot').addEventListener('keydown', (e) => { if (e.key === 'Escape') ac(false); });
    $('bot-form').addEventListener('submit', (e) => { e.preventDefault(); if (mesgul) return; sor($('bot-soru').value); $('bot-soru').value = ''; });
    $('bot-hazir').addEventListener('click', (e) => { if (e.target.closest('button')) sor(e.target.textContent, true); });
  }
}
