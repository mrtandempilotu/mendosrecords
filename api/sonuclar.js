import { cevap } from '../lib/imza.js';
import { kimGirdi, ozelBilgi } from '../lib/oturum.js';

// Yalnızca giriş yapan ortaklara.
export async function GET(request) {
  try {
    if (!await kimGirdi(request)) return cevap({ hata: 'giriş gerekli' }, 401);
    return cevap((await ozelBilgi()).sonuclar);
  } catch (e) {
    console.error('sonuçlar:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}
