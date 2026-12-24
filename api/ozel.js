import { put } from '@vercel/blob';
import { cevap, imzaTamam } from '../lib/imza.js';

// Yalnızca giriş yapan ortakların göreceği sonuçlar ve girebilecek adresler. Sunucu gönderir, hiçbir açık adresten okunmaz.
export async function POST(request) {
  const ham = await request.text();
  if (ham.length > 500_000) return cevap({ hata: 'çok büyük' }, 413);
  if (!imzaTamam(request, ham)) return cevap({ hata: 'yetki yok' }, 401);
  try {
    const d = JSON.parse(ham);
    if (!Array.isArray(d.giris) || !d.giris.every((x) => typeof x === 'string') || typeof d.sonuclar !== 'object') throw new Error();
  } catch {
    return cevap({ hata: 'veri bozuk' }, 400);
  }
  try {
    await put('ozel.json', ham, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 });
  } catch (e) {
    console.error(e);
    return cevap({ hata: 'kaydedilemedi, Blob bağlı mı?' }, 502);
  }
  return cevap({ tamam: true });
}
