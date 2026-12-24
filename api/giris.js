import { cevap } from '../lib/imza.js';
import { cerez, cerezSil, linkOzeti } from '../lib/oturum.js';

const sayac = new Map();
function cokMu(ip) {
  const t = Date.now();
  if (sayac.size > 5000) sayac.clear();
  const l = (sayac.get(ip) || []).filter((x) => t - x < 60_000);
  l.push(t); sayac.set(ip, l);
  return l.length > 10;
}

function siteden(request) {
  const s = request.headers.get('sec-fetch-site');
  // Eski Safari bu başlığı göndermez, onda Origin'e bakılır.
  return s ? s === 'same-origin' : request.headers.get('origin') === new URL(request.url).origin;
}

/** Kişiye özel linkteki anahtarla giriş. */
export async function POST(request) {
  if (!siteden(request)) return cevap({ hata: 'yetki yok' }, 403);
  if (cokMu(request.headers.get('x-real-ip') || '')) return cevap({ hata: 'çok deneme' }, 429);
  let anahtar;
  try {
    const ham = await request.text();
    if (ham.length > 500) throw new Error();
    ({ anahtar } = JSON.parse(ham));
    if (typeof anahtar !== 'string' || !/^[\w-]{32,64}$/.test(anahtar)) throw new Error();
  } catch {
    return cevap({ hata: 'link eksik' }, 400);
  }
  try {
    const ozet = await linkOzeti(anahtar);
    if (!ozet) return cevap({ hata: 'link geçersiz' }, 401);
    return cevap({ tamam: true }, 200, { 'Set-Cookie': await cerez(ozet) });
  } catch (e) {
    console.error('giriş:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}

export async function DELETE(request) {
  if (!siteden(request)) return cevap({ hata: 'yetki yok' }, 403);
  return cevap({ tamam: true }, 200, { 'Set-Cookie': cerezSil });
}
