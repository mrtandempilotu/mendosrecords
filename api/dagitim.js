import { cevap, imzaTamam } from '../lib/imza.js';
import { indirmeAdresi, kapakYolu, listeDegistir, listeOku, sil, videoYolu } from '../lib/dagitim.js';

// Hermes sunucusu bekleyen videoları buradan alır, indirince siler. "kim" gönderenin e-posta adresidir, adı sunucuda bulunur.
export async function POST(request) {
  const ham = await request.text();
  if (ham.length > 1000) return cevap({ hata: 'çok büyük' }, 413);
  if (!imzaTamam(request, ham)) return cevap({ hata: 'yetki yok' }, 401);
  let d;
  try { d = JSON.parse(ham); } catch { return cevap({ hata: 'veri bozuk' }, 400); }
  try {
    if (d?.is === 'liste') {
      const l = await listeOku(false);
      if (!l.var) await listeDegistir(() => {});
      return cevap({ videolar: await Promise.all(l.videolar.map(async (v) => ({ id: v.id, kim: v.kim, ad: v.ad, boyut: v.boyut, video: await indirmeAdresi(videoYolu(v)), kapak: v.kapak ? await indirmeAdresi(kapakYolu(v)) : '' }))), anahtarlar: l.anahtarlar.map(({ id, yer, parcalar }) => ({ id, yer, parcalar })) });
    }
    if (d?.is === 'sil' && /^[0-9a-f]{32}$/.test(d.id)) {
      const l = await listeOku(), v = l.videolar.find((x) => x.id === d.id), ayri = (x) => x.id !== d.id;
      if (v) await sil(v);
      if (v || !l.anahtarlar.every(ayri)) await listeDegistir((y) => { y.videolar = y.videolar.filter(ayri); y.anahtarlar = y.anahtarlar.filter(ayri); });
      return cevap({ tamam: true });
    }
    return cevap({ hata: 'bilinmeyen iş' }, 400);
  } catch (e) {
    console.error('dağıtım:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}
