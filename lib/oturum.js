import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

const AYAR = { access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 };
const CEREZ = '__Host-mendos', GUN = 30, KOD_SURE = 10 * 60e3;

async function oku(ad) {
  const r = await get(ad, { access: 'private', useCache: false });
  return r?.stream ? { veri: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag } : null;
}

// Oturum imzası için rastgele gizli değer. İlk kullanımda oluşur, yalnızca özel depoda durur.
let gizli;
async function gizliDeger() {
  if (gizli) return gizli;
  let k = await oku('gizli/oturum.json');
  if (!k) {
    try { await put('gizli/oturum.json', JSON.stringify({ deger: randomBytes(32).toString('hex') }), { ...AYAR, allowOverwrite: false }); } catch { /* aynı anda başka istek oluşturmuş olabilir */ }
    k = await oku('gizli/oturum.json');
  }
  if (!/^[0-9a-f]{64}$/.test(k?.veri.deger || '')) throw new Error('oturum değeri okunamadı');
  return (gizli = k.veri.deger);
}
const imza = (g, ne, s) => createHmac('sha256', g).update(`${ne}\0${s}`).digest('base64url');
const esit = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

let ozel = { zaman: 0 };
export async function ozelBilgi() {
  if (Date.now() - ozel.zaman > 60e3) ozel = { zaman: Date.now(), veri: (await oku('ozel.json'))?.veri };
  return ozel.veri;
}
export const adresDuzelt = (s) => String(s || '').trim().toLowerCase().slice(0, 254);
export const listede = async (eposta) => Boolean((await ozelBilgi())?.giris.some((x) => adresDuzelt(x) === eposta));

const kodYolu = (g, eposta) => `kod/${imza(g, 'yol', eposta)}.json`;

/** Yeni kod üretir. Dakikada bir, saatte beş kereden fazlası için null döner. */
export async function kodUret(eposta) {
  const g = await gizliDeger(), yol = kodYolu(g, eposta), eski = await oku(yol), t = Date.now();
  const once = (eski?.veri.gonderim || []).filter((x) => t - x < 3600e3);
  if (once.length >= 5 || t - (once.at(-1) || 0) < 60e3) return null;
  const kod = String(randomInt(1e6)).padStart(6, '0');
  const kayit = JSON.stringify({ ozet: imza(g, 'kod', `${eposta}\0${kod}`), son: t + KOD_SURE, deneme: 0, gonderim: [...once, t] });
  await put(yol, kayit, { ...AYAR, ...(eski ? { ifMatch: eski.etag } : { allowOverwrite: false }) });
  return kod;
}

/** Bir kod en çok 5 kez denenir ve bir kez kullanılır. Deneme, kod karşılaştırılmadan önce yazılır. */
export async function kodDogru(eposta, kod) {
  const g = await gizliDeger(), yol = kodYolu(g, eposta), k = await oku(yol);
  if (!k || !k.veri.ozet || Date.now() > k.veri.son || k.veri.deneme >= 5) return false;
  const tamam = esit(k.veri.ozet, imza(g, 'kod', `${eposta}\0${kod}`));
  try {
    await put(yol, JSON.stringify({ ...k.veri, deneme: k.veri.deneme + 1, ozet: tamam ? '' : k.veri.ozet }), { ...AYAR, ifMatch: k.etag });
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError) return false; // aynı anda başka deneme var
    throw e;
  }
  return tamam;
}

export async function cerez(eposta) {
  const icerik = Buffer.from(JSON.stringify({ e: eposta, s: Date.now() + GUN * 864e5 })).toString('base64url');
  return `${CEREZ}=${icerik}.${imza(await gizliDeger(), 'oturum', icerik)}; Path=/; Max-Age=${GUN * 86400}; HttpOnly; Secure; SameSite=Strict`;
}
export const cerezSil = `${CEREZ}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

/** Giriş yapan ortağın adresi. Adres listeden çıkarıldıysa oturum da geçersizdir. */
export async function kimGirdi(request) {
  const [icerik, i] = ((request.headers.get('cookie') || '').split(/;\s*/).find((x) => x.startsWith(`${CEREZ}=`)) || '').slice(CEREZ.length + 1).split('.');
  if (!icerik || !i || !esit(i, imza(await gizliDeger(), 'oturum', icerik))) return null;
  const { e, s } = JSON.parse(Buffer.from(icerik, 'base64url'));
  return Date.now() < s && await listede(e) ? e : null;
}
