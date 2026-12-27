// Telefondan anahtar ekleme. Yalnızca /ortak/#anahtar adresiyle açılınca görünür, bağlantı yenilenecekken kullanılır. Değer bu sayfadan çıkmadan Hermes sunucusunun açık anahtarıyla şifrelenir.
{
  const $ = (id) => document.getElementById(id);
  const form = $('anahtar-form'), not = $('anahtar-not'), kutu = $('anahtar-deger'), dugme = form.querySelector('button');
  let acik = '';
  globalThis.MENDOS.anahtar = (a) => { acik = a || ''; kutu.value = ''; $('anahtar').hidden = !acik || location.hash !== '#anahtar'; if (!$('anahtar').hidden) $('anahtar').scrollIntoView(); };

  async function sifrele(yazi) {
    const k = await crypto.subtle.importKey('spki', Uint8Array.from(atob(acik), (c) => c.charCodeAt(0)), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const b = new TextEncoder().encode(yazi), parca = [];
    for (let i = 0; i < b.length; i += 400) parca.push(btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, k, b.subarray(i, i + 400))))));
    return parca;
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const yazi = kutu.value.trim();
    if (!yazi) return;
    if (yazi.length > 5000) { not.textContent = 'Bu çok uzun, bir anahtara benzemiyor.'; return; }
    dugme.disabled = true; not.textContent = 'Kaydediliyor…';
    try {
      const r = await fetch('/api/anahtar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ yer: $('anahtar-yer').value, parcalar: await sifrele(yazi) }) });
      if (!r.ok) throw new Error();
      kutu.value = '';
      not.textContent = 'Şifrelenip kaydedildi. Hermes sunucusu en geç bir saat içinde alır.';
    } catch { not.textContent = 'Kaydedilemedi. Biraz sonra yeniden dene.'; }
    dugme.disabled = false;
  });
}
