import { BlobPreconditionFailedError, del, get, issueSignedToken, presignUrl, put } from '@vercel/blob';

// Bekleyen videoların listesi tek dosyada durur. Depoda list() çağrılmaz: ayda 2.000 yazma/listeleme hakkı var, aşılırsa bütün panel 30 gün kapanır.
const LISTE = 'dagitim/liste.json', GUN = 864e5;
export const EN_BUYUK = 300 * 1024 * 1024, AYLIK = 7 * 1024 ** 3;
const taze1 = (l) => (l || []).filter((v) => Date.now() - v.zaman < GUN);
const buAy = () => new Date().toISOString().slice(0, 7);
export const videoYolu = (v) => `dagitim/${v.id}/video.${v.uzanti}`;
export const kapakYolu = (v) => `dagitim/${v.id}/kapak.${v.kapak}`;

/** taze değilse CDN'deki kopya kullanılır, o okuma ücretsiz haktan düşmez. */
export async function listeOku(taze = true) {
  const r = await get(LISTE, { access: 'private', useCache: !taze });
  const d = r?.stream ? JSON.parse(await new Response(r.stream).text()) : null;
  return { var: Boolean(d), etag: r?.blob.etag.replace(/^W\//, ''), ay: buAy(), bayt: d?.ay === buAy() ? d.bayt : 0, videolar: taze1(d?.videolar), anahtarlar: taze1(d?.anahtarlar) };
}
/** Aynı anda iki kişi yazarsa ikincisi yeniden okuyup dener. */
export async function listeDegistir(degistir) {
  for (let i = 0; ; i++) {
    const l = await listeOku();
    if (degistir(l) === false) return;
    try {
      await put(LISTE, JSON.stringify({ ay: l.ay, bayt: l.bayt, videolar: l.videolar, anahtarlar: l.anahtarlar }), { access: 'private', addRandomSuffix: false, contentType: 'application/json', ...(l.var && i < 3 ? { ifMatch: l.etag } : { allowOverwrite: true }) });
      return;
    } catch (e) {
      if (!(e instanceof BlobPreconditionFailedError) || i >= 3) throw e;
    }
  }
}
const imzali = async (pathname, operation, sure, ek = {}) => {
  const validUntil = Date.now() + sure;
  const { ttlDays, addRandomSuffix, ...sinir } = ek;
  const t = await issueSignedToken({ pathname, operations: [operation], validUntil, ...sinir });
  return (await presignUrl(t, { operation, pathname, access: 'private', validUntil, ...ek })).presignedUrl;
};
export const yuklemeAdresi = (yol, tur, boyut) => imzali(yol, 'put', 2 * 36e5, { allowedContentTypes: [tur], maximumSizeInBytes: boyut, addRandomSuffix: false, ttlDays: 1 });
export const indirmeAdresi = (yol) => imzali(yol, 'get', 36e5);
export const sil = (v) => del([videoYolu(v), ...(v.kapak ? [kapakYolu(v)] : [])]);
