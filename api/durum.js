import { get, put } from '@vercel/blob';
import { cevap, imzaTamam } from '../lib/imza.js';
import { kimGirdi } from '../lib/oturum.js';

const oku = async (ad) => { const r = await get(ad, { access: 'private', useCache: false }); return r?.stream ? JSON.parse(await new Response(r.stream).text()) : null; };

// Ajanların durumu ve yapılan işler; "?yayin" ile sıradaki ve çıkan videolar. Yalnızca giriş yapan ortaklara.
export async function GET(request) {
  try {
    if (!await kimGirdi(request)) return cevap({ hata: 'giriş gerekli' }, 401);
    const yayin = new URL(request.url).searchParams.has('yayin'), d = await oku(yayin ? 'yayin.json' : 'durum.json');
    if (!d) return cevap({ hata: 'veri yok' }, 503);
    if (yayin) return cevap(d);
    const { ajanlar, videolar, isler, guncel } = d;
    return cevap({ ajanlar, videolar, isler, guncel });
  } catch (e) {
    console.error('durum:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}

// Video listesini sunucu gönderir. Ayrı dosya açılmadı: ücretsiz planda en çok 12 api dosyası olabiliyor.
export async function POST(request) {
  const ham = await request.text();
  if (ham.length > 500_000) return cevap({ hata: 'çok büyük' }, 413);
  if (!imzaTamam(request, ham)) return cevap({ hata: 'yetki yok' }, 401);
  let ozet;
  try {
    const { sirada, yayin, bozuk, bayat, blok, guncel } = JSON.parse(ham);
    if (![sirada, yayin].every(Array.isArray)) throw new Error();
    ozet = JSON.stringify({ sirada, yayin, bozuk, bayat, blok, guncel });
  } catch {
    return cevap({ hata: 'veri bozuk' }, 400);
  }
  try {
    await put('yayin.json', ozet, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 });
  } catch (e) {
    console.error(e);
    return cevap({ hata: 'kaydedilemedi, Blob bağlı mı?' }, 502);
  }
  return cevap({ tamam: true });
}
