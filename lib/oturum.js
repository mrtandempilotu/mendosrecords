import { get, put } from '@vercel/blob';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const AYAR = { access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 };
const CEREZ = '__Host-mendos', GUN = 30;

async function oku(ad) {
  const r = await get(ad, { access: 'private', useCache: false });
  return r?.stream ? JSON.parse(await new Response(r.stream).text()) : null;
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
  if (!/^[0-9a-f]{64}$/.test(k?.deger || '')) throw new Error('oturum değeri okunamadı');
  return (gizli = k.deger);
}
const imza = (g, ne, s) => createHmac('sha256', g).update(`${ne}\0${s}`).digest('base64url');
const esit = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

let ozel = { zaman: 0 };
export async function ozelBilgi() {
  if (Date.now() - ozel.zaman > 60e3) ozel = { zaman: Date.now(), veri: await oku('ozel.json') };
  return ozel.veri;
}
// Listedeki her satır: "e-posta özet". Link anahtarının kendisi hiçbir yerde saklanmaz, yalnızca SHA-256 özeti durur.
const listede = async (ozet) => /^[0-9a-f]{64}$/.test(ozet) && Boolean((await ozelBilgi())?.giris.some((x) => x.split(' ')[1] === ozet));

/** Link geçerliyse özetini, değilse null döner. */
export async function linkOzeti(anahtar) {
  const ozet = createHash('sha256').update(anahtar).digest('hex');
  return await listede(ozet) ? ozet : null;
}

/** Adres listedeyse oturumun bağlanacağı özeti, değilse null döner. */
export async function adresOzeti(adres) {
  const ozet = (await ozelBilgi())?.giris.map((x) => x.split(' ')).find(([e]) => e.toLowerCase() === adres)?.[1];
  return ozet && await listede(ozet) ? ozet : null;
}

export async function cerez(ozet) {
  const icerik = Buffer.from(JSON.stringify({ o: ozet, s: Date.now() + GUN * 864e5 })).toString('base64url');
  return `${CEREZ}=${icerik}.${imza(await gizliDeger(), 'oturum', icerik)}; Path=/; Max-Age=${GUN * 86400}; HttpOnly; Secure; SameSite=Strict`;
}
export const cerezSil = `${CEREZ}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

/** Geçerli oturum varsa kişinin özeti, yoksa false. Link iptal edildiyse onunla açılan oturumlar da geçersizdir. */
export async function kimGirdi(request) {
  const [icerik, i] = ((request.headers.get('cookie') || '').split(/;\s*/).find((x) => x.startsWith(`${CEREZ}=`)) || '').slice(CEREZ.length + 1).split('.');
  if (!icerik || !i || !esit(i, imza(await gizliDeger(), 'oturum', icerik))) return false;
  const { o, s } = JSON.parse(Buffer.from(icerik, 'base64url'));
  return Date.now() < s && await listede(o) && o;
}
/** Oturumun sahibinin adresi. */
export const adresi = async (ozet) => (await ozelBilgi()).giris.map((x) => x.split(' ')).find((x) => x[1] === ozet)?.[0] || '';

/** Anahtar ekleyebilen kişiye Hermes sunucusunun açık anahtarı, diğerlerine boş metin. Kimin ekleyebileceğini sunucu söyler. */
export const acikAnahtar = async (ozet) => { const a = (await ozelBilgi()).anahtar, k = a?.kim?.includes(await adresi(ozet)); return k && /^[A-Za-z0-9+/=]{300,1200}$/.test(a.acik) ? a.acik : ''; };

/** Uzun videoların doğrudan Hermes sunucusuna yüklendiği sayfanın kişiye özel, 24 saatlik linki. Sunucu bu yolu açmadıysa boş metin. */
export async function uzunLink(ozet) {
  const y = (await ozelBilgi()).yukle;
  if (!/^https:\/\/[a-z0-9.:-]+$/.test(y?.adres || '') || !/^[0-9a-f]{64}$/.test(y.gizli || '')) return '';
  const g = Buffer.from(JSON.stringify({ k: await adresi(ozet), s: Math.floor(Date.now() / 1000) + 86400 })).toString('base64url');
  return `${y.adres}/#${g}.${createHmac('sha256', Buffer.from(y.gizli, 'hex')).update(g).digest('hex')}`;
}

/** Site tarafında üretilen değerlerin sahte olmadığını gösteren kısa imza. */
export const muhur = async (ne, s) => createHmac('sha256', await gizliDeger()).update(`${ne}\0${s}`).digest('hex').slice(0, 32);
export { esit };
