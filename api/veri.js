import { put } from '@vercel/blob';
import { cevap, imzaTamam } from '../lib/imza.js';

// Sunucunun gönderdiği özet. Yalnızca "vitrin" herkese açıktır, gerisini ortaklar görür. Listede olmayan alan kaydedilmez.
export async function POST(request) {
  const ham = await request.text();
  if (ham.length > 500_000) return cevap({ hata: 'çok büyük' }, 413);
  if (!imzaTamam(request, ham)) return cevap({ hata: 'yetki yok' }, 401);
  let ozet;
  try {
    const { ajanlar, videolar, isler, guncel, vitrin } = JSON.parse(ham);
    if (![ajanlar, videolar, isler].every(Array.isArray)) throw new Error();
    ozet = JSON.stringify({ ajanlar, videolar, isler, guncel, vitrin });
  } catch {
    return cevap({ hata: 'veri bozuk' }, 400);
  }
  try {
    await put('durum.json', ozet, {
      access: 'private', allowOverwrite: true, addRandomSuffix: false,
      contentType: 'application/json', cacheControlMaxAge: 60,
    });
  } catch (e) {
    console.error(e);
    return cevap({ hata: 'kaydedilemedi, Blob bağlı mı?' }, 502);
  }
  return cevap({ tamam: true });
}
