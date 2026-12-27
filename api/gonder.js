import { head } from '@vercel/blob';
import { randomBytes } from 'node:crypto';
import { cevap, siteden } from '../lib/imza.js';
import { acikAnahtar, adresi, esit, kimGirdi, muhur, uzunLink } from '../lib/oturum.js';
import { AYLIK, EN_BUYUK, kapakYolu, listeDegistir, listeOku, videoYolu, yuklemeAdresi } from '../lib/dagitim.js';

const VIDEO = { mp4: 'video/mp4', mov: 'video/quicktime' }, KAPAK = { jpg: 'image/jpeg', png: 'image/png' };
const KAPAK_BOYUT = 10 * 1024 * 1024;
const boyutTamam = (n, ust) => Number.isInteger(n) && n > 0 && n <= ust;

// Ortak panelinden video yükleme. Dosya tarayıcıdan doğrudan depoya gider, buradan geçmez.
// 1) {ad, boyut, uzanti, kapak, kapakBoyut} -> yükleme adresleri ve bilet  2) {bilet, muhur} -> yükleme bitti, listeye ekle
/** Bölüm, Hermes sunucusu videoları almaya başlayınca (ilk sorusunda liste dosyası oluşur) görünür. */
export async function GET(request) {
  try {
    const ozet = await kimGirdi(request);
    if (!ozet) return cevap({ hata: 'giriş gerekli' }, 401);
    return cevap({ hazir: (await listeOku(false)).var, anahtar: await acikAnahtar(ozet), uzun: await uzunLink(ozet) });
  } catch (e) {
    console.error('gönder:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}

export async function POST(request) {
  if (!siteden(request)) return cevap({ hata: 'yetki yok' }, 403);
  try {
    const ozet = await kimGirdi(request);
    if (!ozet) return cevap({ hata: 'giriş gerekli' }, 401);
    let d;
    try {
      const ham = await request.text();
      if (ham.length > 5000) throw new Error();
      d = JSON.parse(ham);
      if (typeof d !== 'object' || !d) throw new Error();
    } catch { return cevap({ hata: 'veri bozuk' }, 400); }

    if (d.bilet !== undefined) {
      if (typeof d.bilet !== 'string' || typeof d.muhur !== 'string' || !esit(d.muhur, await muhur('gonder', d.bilet))) return cevap({ hata: 'yetki yok' }, 403);
      const v = JSON.parse(d.bilet);
      if (v.ozet !== ozet) return cevap({ hata: 'yetki yok' }, 403);
      const { size } = await head(videoYolu(v));   // yüklenmemişse hata verir, yarım video listeye girmez
      if (v.kapak) await head(kapakYolu(v));
      const kim = await adresi(ozet);
      await listeDegistir((l) => {
        if (l.videolar.some((x) => x.id === v.id)) return false;
        l.bayt += size;
        l.videolar.push({ id: v.id, kim, ad: v.ad, boyut: size, uzanti: v.uzanti, kapak: v.kapak, zaman: Date.now() });
      });
      return cevap({ tamam: true });
    }

    if (!Object.hasOwn(VIDEO, d.uzanti) || !boyutTamam(d.boyut, EN_BUYUK)) return cevap({ hata: 'video uygun değil' }, 400);
    if (d.kapak && (!Object.hasOwn(KAPAK, d.kapak) || !boyutTamam(d.kapakBoyut, KAPAK_BOYUT))) return cevap({ hata: 'kapak uygun değil' }, 400);
    if ((await listeOku()).bayt + d.boyut > AYLIK) return cevap({ hata: 'aylık yer doldu' }, 507);
    const v = { id: randomBytes(16).toString('hex'), ozet, ad: String(d.ad || 'Video').slice(0, 120), uzanti: d.uzanti, kapak: d.kapak || '' };
    const bilet = JSON.stringify(v);
    const [video, kapak] = await Promise.all([yuklemeAdresi(videoYolu(v), VIDEO[v.uzanti], d.boyut), v.kapak ? yuklemeAdresi(kapakYolu(v), KAPAK[v.kapak], d.kapakBoyut) : '']);
    return cevap({ bilet, muhur: await muhur('gonder', bilet), video, kapak });
  } catch (e) {
    console.error('gönder:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}
