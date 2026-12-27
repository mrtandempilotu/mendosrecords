// Ortak panelinden video gönderme. Dosya doğrudan depoya yüklenir, oradan Hermes sunucusu alıp Telegram grubuna düşürür.
{
  const $ = (id) => document.getElementById(id);
  const not = $('gonder-not'), cubuk = $('gonder-cubuk'), dugme = $('gonder-form').querySelector('button');
  const MB = 1024 * 1024;
  const VIDEO = { mp4: 'video/mp4', mov: 'video/quicktime' }, KAPAK = { jpg: 'image/jpeg', png: 'image/png' };
  const uzanti = (f, tur) => Object.keys(tur).find((u) => f.type === tur[u]) || Object.keys(tur).find((u) => f.name.toLowerCase().replace(/\.jpeg$/, '.jpg').endsWith('.' + u));
  const HATA = { 401: 'Oturumun kapanmış. Sayfayı yenileyip yeniden gir.', 507: 'Bu ayki ücretsiz video hakkı doldu.' };
  const istek = async (g) => {
    const r = await fetch('/api/gonder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g) });
    if (!r.ok) throw Object.assign(new Error(), { yazi: HATA[r.status] });
    return r.json();
  };
  // fetch yükleme yüzdesi vermez, bu yüzden XMLHttpRequest.
  const yukle = (adres, dosya, tur, ilerle) => new Promise((tamam, olmadi) => {
    const x = new XMLHttpRequest();
    x.open('PUT', adres);
    x.setRequestHeader('x-api-version', '13'); x.setRequestHeader('x-vercel-blob-access', 'private'); x.setRequestHeader('x-content-type', tur);
    x.upload.onprogress = (e) => { if (e.lengthComputable) ilerle(e.loaded / e.total); };
    x.onload = () => (x.status < 300 ? tamam() : olmadi(new Error('')));
    x.onerror = x.onabort = () => olmadi(new Error(''));
    x.send(dosya);
  });
  // Panel açılınca bir kez sorulur.
  globalThis.MENDOS.gonder = async () => {
    try { const r = await fetch('/api/gonder'), hazir = r.ok && (await r.json()).hazir; $('gonder').hidden = $('gonder-link').hidden = !hazir; } catch { /* bölüm gizli kalır */ }
  };
  let surer = false;
  addEventListener('beforeunload', (e) => { if (surer) e.preventDefault(); });

  $('gonder-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = $('gonder-video').files[0], k = $('gonder-kapak').files[0];
    if (surer || !v) return;
    const vu = uzanti(v, VIDEO), ku = k && uzanti(k, KAPAK);
    if (!vu) { not.textContent = 'Bu dosya MP4 ya da MOV değil.'; return; }
    if (v.size > 300 * MB) { not.textContent = `Video ${Math.round(v.size / MB)} MB. En çok 300 MB olabilir.`; return; }
    if (k && (!ku || k.size > 10 * MB)) { not.textContent = 'Kapak JPG ya da PNG olmalı, en çok 10 MB.'; return; }
    surer = true; dugme.disabled = true; cubuk.hidden = false; cubuk.value = 0;
    not.textContent = 'Yükleniyor. Bitene kadar bu sayfayı açık tut.';
    // Telefonun ekranı kapanırsa yükleme durur.
    const uyanik = await navigator.wakeLock?.request('screen').catch(() => null);
    try {
      const y = await istek({ ad: v.name.replace(/\.[^.]+$/, ''), boyut: v.size, uzanti: vu, kapak: ku || '', kapakBoyut: k?.size || 0 });
      if (k) await yukle(y.kapak, k, KAPAK[ku], () => {});
      await yukle(y.video, v, VIDEO[vu], (o) => { cubuk.value = o * 100; not.textContent = `Yükleniyor, %${Math.floor(o * 100)}. Bitene kadar bu sayfayı açık tut.`; });
      await istek({ bilet: y.bilet, muhur: y.muhur });
      $('gonder-form').reset();
      not.textContent = 'Video yüklendi. Birkaç dakika içinde Telegram grubuna düşer, onayı orada verirsiniz.';
    } catch (h) {
      not.textContent = h.yazi || 'Yüklenemedi. Bağlantını kontrol edip Gönder’e yeniden bas.';
    } finally {
      surer = false; dugme.disabled = false; cubuk.hidden = true; uyanik?.release().catch(() => {});
    }
  });
}
