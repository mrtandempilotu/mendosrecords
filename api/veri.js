import { put } from '@vercel/blob';
import { verify } from 'node:crypto';
import { ACIK_ANAHTAR } from '../acik-anahtar.js';

const cevap = (veri, status = 200) => Response.json(veri, { status, headers: { 'Cache-Control': 'no-store' } });

// Sunucu özeti kendi gizli anahtarıyla imzalar. Site yalnızca açık anahtarı bilir, imzası tutmayan yazamaz.
function imzaTamam(request, ham) {
  const zaman = request.headers.get('x-zaman') || '';
  if (!/^\d{10}$/.test(zaman) || Math.abs(Date.now() / 1000 - zaman) > 300) return false;
  try {
    return verify(null, Buffer.from(`${zaman}.${ham}`), ACIK_ANAHTAR, Buffer.from(request.headers.get('x-imza') || '', 'base64'));
  } catch {
    return false;
  }
}

export async function POST(request) {
  const ham = await request.text();
  if (ham.length > 500_000) return cevap({ hata: 'çok büyük' }, 413);
  if (!imzaTamam(request, ham)) return cevap({ hata: 'yetki yok' }, 401);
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
