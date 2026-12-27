import { verify } from 'node:crypto';
import { ACIK_ANAHTAR } from '../acik-anahtar.js';

export const cevap = (veri, status = 200, basliklar = {}) => Response.json(veri, { status, headers: { 'Cache-Control': 'no-store', ...basliklar } });

// Sunucu özeti kendi gizli anahtarıyla imzalar. Site yalnızca açık anahtarı bilir, imzası tutmayan yazamaz.
export function imzaTamam(request, ham) {
  const zaman = request.headers.get('x-zaman') || '';
  if (!/^\d{10}$/.test(zaman) || Math.abs(Date.now() / 1000 - zaman) > 300) return false;
  try {
    return verify(null, Buffer.from(`${zaman}.${ham}`), ACIK_ANAHTAR, Buffer.from(request.headers.get('x-imza') || '', 'base64'));
  } catch {
    return false;
  }
}

/** İstek kendi sayfamızdan mı geliyor? */
export function siteden(request) {
  const s = request.headers.get('sec-fetch-site');
  // Eski Safari bu başlığı göndermez, onda Origin'e bakılır.
  return s ? s === 'same-origin' : request.headers.get('origin') === new URL(request.url).origin;
}
