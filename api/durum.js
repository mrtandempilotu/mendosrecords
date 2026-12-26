import { get } from '@vercel/blob';
import { cevap } from '../lib/imza.js';
import { kimGirdi } from '../lib/oturum.js';

// Ajanların durumu, yayınlar ve yapılan işler. Yalnızca giriş yapan ortaklara.
export async function GET(request) {
  try {
    if (!await kimGirdi(request)) return cevap({ hata: 'giriş gerekli' }, 401);
    const r = await get('durum.json', { access: 'private', useCache: false });
    if (!r?.stream) return cevap({ hata: 'veri yok' }, 503);
    const { ajanlar, videolar, isler, guncel } = JSON.parse(await new Response(r.stream).text());
    return cevap({ ajanlar, videolar, isler, guncel });
  } catch (e) {
    console.error('durum:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}
