import { put } from '@vercel/blob';
import { createHash, timingSafeEqual } from 'node:crypto';

const ozet = (s) => createHash('sha256').update(s).digest();
const cevap = (veri, status = 200) => Response.json(veri, { status, headers: { 'Cache-Control': 'no-store' } });

// Sunucu, ajansın özetini buraya gönderir. Anahtarı bilmeyen yazamaz.
export async function POST(request) {
  const anahtar = process.env.VERI_ANAHTARI || '';
  if (anahtar.length < 32) return cevap({ hata: 'VERI_ANAHTARI eksik veya 32 karakterden kısa' }, 500);
  if (!timingSafeEqual(ozet(request.headers.get('authorization') || ''), ozet(`Bearer ${anahtar}`))) return cevap({ hata: 'yetki yok' }, 401);
  const ham = await request.text();
  if (ham.length > 500_000) return cevap({ hata: 'çok büyük' }, 413);
  try {
    const d = JSON.parse(ham);
    if (![d.ajanlar, d.videolar, d.isler].every(Array.isArray)) throw new Error();
  } catch {
    return cevap({ hata: 'veri bozuk' }, 400);
  }
  try {
    await put('durum.json', ham, {
      access: 'private', allowOverwrite: true, addRandomSuffix: false,
      contentType: 'application/json', cacheControlMaxAge: 60,
    });
  } catch (e) {
    console.error(e);
    return cevap({ hata: 'kaydedilemedi, Blob bağlı mı?' }, 502);
  }
  return cevap({ tamam: true });
}
