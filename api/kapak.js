import { get, put } from '@vercel/blob';
import { randomBytes } from 'node:crypto';
import { cevap, imzaTamam } from '../lib/imza.js';
import { esit, muhur } from '../lib/oturum.js';

// Instagram kapak resmini herkese açık bir adresten okur. Adres tahmin edilemez, resim bir gün sonra kendiliğinden silinir.
const yol = (id) => `kapak/${id}.jpg`;

export async function POST(request) {
  const ham = await request.text();
  if (ham.length > 4_300_000) return cevap({ hata: 'çok büyük' }, 413);
  if (!imzaTamam(request, ham)) return cevap({ hata: 'yetki yok' }, 401);
  let resim;
  try {
    resim = Buffer.from(JSON.parse(ham).resim, 'base64');
    if (resim.length > 3_145_728 || resim.readUIntBE(0, 3) !== 0xffd8ff) throw new Error();
  } catch {
    return cevap({ hata: 'JPEG değil ya da 3 MB üstünde' }, 400);
  }
  try {
    const rast = randomBytes(8).toString('hex'), id = rast + (await muhur('kapak', rast)).slice(0, 16);
    await put(yol(id), resim, { access: 'private', addRandomSuffix: false, contentType: 'image/jpeg', ttlDays: 1 });
    return cevap({ adres: `https://www.mendosrecords.com/api/kapak?id=${id}` });
  } catch (e) {
    console.error('kapak:', e.message);
    return cevap({ hata: 'kaydedilemedi' }, 502);
  }
}

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id') || '';
  try {
    // Bizim üretmediğimiz id için depoya hiç sorulmaz, ücretsiz okuma hakkı boşa gitmez.
    if (!/^[0-9a-f]{32}$/.test(id) || !esit(id.slice(16), (await muhur('kapak', id.slice(0, 16))).slice(0, 16))) return cevap({ hata: 'yok' }, 404);
    const r = await get(yol(id), { access: 'private' });
    if (!r?.stream) return cevap({ hata: 'yok' }, 404);
    return new Response(r.stream, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } });
  } catch (e) {
    console.error('kapak:', e.message);
    return cevap({ hata: 'şu an olmuyor' }, 502);
  }
}
