import { randomBytes } from 'node:crypto';
import { cevap, siteden } from '../lib/imza.js';
import { acikAnahtar, kimGirdi } from '../lib/oturum.js';
import { listeDegistir } from '../lib/dagitim.js';

const YER = ['instagram', 'buffer', 'youtube'];

// Telefondan girilen anahtar tarayıcıda şifrelenmiş gelir. Site onu açamaz, Hermes sunucusu alana kadar bekletir.
export async function POST(request) {
  if (!siteden(request)) return cevap({ hata: 'yetki yok' }, 403);
  try {
    const ozet = await kimGirdi(request);
    if (!ozet) return cevap({ hata: 'giriş gerekli' }, 401);
    if (!await acikAnahtar(ozet)) return cevap({ hata: 'yetki yok' }, 403);
    let d;
    try {
      const ham = await request.text();
      if (ham.length > 12_000) throw new Error();
      d = JSON.parse(ham);
      // 4096 bitlik RSA parçası tam 512 bayttır. Başka uzunluk, şifrelenmemiş yazı demektir ve alınmaz.
      if (!YER.includes(d.yer) || !Array.isArray(d.parcalar) || !d.parcalar.length || d.parcalar.length > 15 || !d.parcalar.every((p) => typeof p === 'string' && /^[A-Za-z0-9+/]{683}=$/.test(p))) throw new Error();
    } catch { return cevap({ hata: 'veri bozuk' }, 400); }
    // Aynı yer için bekleyen eski anahtarın yerine geçer.
    await listeDegistir((l) => { l.anahtarlar = [...l.anahtarlar.filter((x) => x.yer !== d.yer), { id: randomBytes(16).toString('hex'), yer: d.yer, parcalar: d.parcalar, zaman: Date.now() }]; });
    return cevap({ tamam: true });
  } catch (e) {
    console.error('anahtar:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}
