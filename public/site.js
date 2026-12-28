// Herkese açık şirket sayfası: çıkan parçalar ve altta kendi kendine kayan yeni videolar.
{
  const M = globalThis.MENDOS, { $, el, link, https, dinle, gunAy, tarihten, bugun, ciktiMi, videoAdres, TZ } = M;
  const kapak = (x, cls) => {
    const k = el('div', cls, el('span', '', x.ad)); // kapak resmi yüklenmezse adı görünür
    if (/^#[0-9a-f]{6}$/i.test(x.renk)) k.style.backgroundColor = x.renk;
    if (/^(https:\/\/i\.scdn\.co\/|\/kapak\/)/.test(x.kapak)) {
      const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.width = img.height = 300;
      img.addEventListener('error', () => img.remove());
      img.src = x.kapak; k.append(img);
    }
    return k;
  };
  const kimler = (s) => s.split(', ').join(' & ');
  function neZaman(x) {
    const fark = Math.round((tarihten(x.tarih) - tarihten(bugun())) / 864e5);
    if (fark > 1) return `${gunAy(tarihten(x.tarih))} günü çıkıyor`;
    if (fark === 1) return 'Yarın çıkıyor';
    if (fark === 0) return 'Bugün çıktı';
    return fark > -30 ? 'Yeni çıktı' : new Intl.DateTimeFormat('tr', { timeZone: TZ, month: 'long', year: 'numeric' }).format(tarihten(x.tarih));
  }
  // Parçalar sayfada hazır gelir (sayfalar/uret.js). Burada yalnızca çıkış yazısı güncellenir ve sunucudan gelen yeni parçalar eklenir.
  function parcalar(l) {
    const hazir = new Map([...$('parca-liste').children].map((li) => [li.dataset.ad, li]));
    $('parca-liste').replaceChildren(...l.map((x) => {
      const yeni = (Date.now() - tarihten(x.tarih)) / 864e5 < 30, li = hazir.get(x.ad);
      if (li) {
        const c = li.querySelector('.cikis');
        c.textContent = neZaman(x); c.classList.toggle('yeni', yeni);
        return li;
      }
      const ic = [el('div', 'zarf', el('div', 'disk'), kapak(x, 'zarf-kapak')), el('h3', '', x.ad), el('p', 'ne', kimler(x.kim)), el('p', yeni ? 'cikis yeni' : 'cikis', neZaman(x))];
      return el('li', '', https(x.link) ? link(x.link, ...ic, el('p', 'dinle', dinle(x.link))) : el('div', '', ...ic));
    }));
    $('parcalar').hidden = !l.length;
  }

  // Yeni videolar ve parçalar, en yeniden başlayarak kendi kendine kayar. Elle de kaydırılabilir.
  function akis(l) {
    const tum = [...M.videolar().map((v) => ({ tarih: v.tarih, tur: 'Video', ad: v.ad.split(' | ')[0], url: videoAdres(v), v })), ...l.filter(ciktiMi).map((x) => ({ tarih: x.tarih, tur: 'Parça', ad: x.ad, kim: kimler(x.kim), url: x.link, x }))]
      .sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, 12);
    if (!tum.length) return;
    const kutu = (o) => {
      let resim;
      if (o.v) {
        const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.addEventListener('error', () => img.remove());
        img.src = `https://i.ytimg.com/vi/${o.v.id}/hqdefault.jpg`; resim = el('div', 'akis-resim video', el('span', '', o.ad), img);
      } else resim = kapak(o.x, 'akis-resim');
      return (https(o.url) ? link : (_, ...ic) => el('div', '', ...ic))(o.url, resim, el('p', 'akis-tur', `${o.tur}, ${gunAy(tarihten(o.tarih))}`), el('p', 'akis-ad', o.ad), o.kim ? el('p', 'ne', o.kim) : null);
    };
    const serit = $('akis-serit'), tur = el('div', 'akis-tur-dizi', ...tum.map(kutu)), es = el('div', 'akis-tur-dizi', ...tum.map(kutu));
    es.setAttribute('aria-hidden', 'true'); es.inert = true;   // dikiş görünmesin diye ikinci kopya
    serit.replaceChildren(tur, es);
    $('akis').hidden = false;

    let yer = 0, once = 0, gorunur = false, bekle = 0, durdu = matchMedia('(prefers-reduced-motion:reduce)').matches, uzerinde = false;
    const dugme = $('akis-dur'), yaz = () => { dugme.textContent = durdu ? 'Kaydır' : 'Durdur'; };
    const adim = (t) => {
      if (!gorunur || durdu) return;
      const dt = Math.min(50, t - once); once = t;
      const boy = es.offsetLeft - tur.offsetLeft;
      if (uzerinde || t < bekle) yer = serit.scrollLeft;
      else {
        yer += dt * .045; if (yer >= boy) yer -= boy;
        serit.scrollLeft = yer;
      }
      requestAnimationFrame(adim);
    };
    const basla = () => { if (gorunur && !durdu) { once = performance.now(); yer = serit.scrollLeft; requestAnimationFrame(adim); } };
    new IntersectionObserver(([k]) => { const eski = gorunur; gorunur = k.isIntersecting; if (gorunur && !eski) basla(); }).observe(serit);
    dugme.addEventListener('click', () => { durdu = !durdu; yaz(); basla(); });
    serit.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') uzerinde = true; });
    serit.addEventListener('pointerleave', () => { uzerinde = false; });
    serit.addEventListener('focusin', () => { uzerinde = true; }); serit.addEventListener('focusout', () => { uzerinde = false; });
    for (const o of ['touchstart', 'touchmove', 'wheel']) serit.addEventListener(o, () => { bekle = performance.now() + 2500; }, { passive: true });
    yaz();
  }

  M.vitrin.then(() => { const l = M.parcalar(); if (l.length) parcalar(l); akis(l); });
}
