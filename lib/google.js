import { createPublicKey, randomBytes, verify } from 'node:crypto';
import ISTEMCI from '../google-istemci.js';

// Google yalnızca bu adreslere geri döner. Site www'lu adreste açılır, diğeri oraya yönlenir.
// Vercel'de bu yön değişse de giriş çalışsın diye ikisi de Google'da kayıtlıdır.
export const ADRESLER = ['www.mendosrecords.com', 'mendosrecords.com'];
const CEREZ = '__Host-mendos-g';

/** Google'ın giriş sayfasına yönlendirir. Çerezdeki tek kullanımlık değer, dönen cevabın bu tarayıcıya ait olduğunu gösterir. */
export function yonlendir(adres) {
  const tek = randomBytes(24).toString('base64url');
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search = new URLSearchParams({ client_id: ISTEMCI, redirect_uri: `https://${adres}/`, response_type: 'id_token', scope: 'openid email', nonce: tek, prompt: 'select_account' });
  return new Response(null, { status: 302, headers: { Location: u.href, 'Cache-Control': 'no-store', 'Set-Cookie': `${CEREZ}=${tek}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax` } });
}
export const tekSil = `${CEREZ}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

let anahtarlar = { zaman: 0, liste: [] };
async function anahtar(kid) {
  const bul = () => anahtarlar.liste.find((k) => k.kid === kid);
  const yas = Date.now() - anahtarlar.zaman;
  // Google anahtarlarını değiştirir. Tanınmayan anahtar için en çok dakikada bir yeniden sorulur.
  if (yas > 3600e3 || (!bul() && yas > 60e3)) {
    const r = await fetch('https://www.googleapis.com/oauth2/v3/certs', { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`Google anahtarları okunamadı: ${r.status}`);
    anahtarlar = { zaman: Date.now(), liste: (await r.json()).keys };
  }
  return bul();
}

/** Google'ın imzaladığı kimlik geçerliyse e-posta adresini, değilse null döner. */
export async function googleAdresi(request, kimlik) {
  const tek = (request.headers.get('cookie') || '').split(/;\s*/).find((x) => x.startsWith(`${CEREZ}=`))?.slice(CEREZ.length + 1);
  if (!ISTEMCI || !tek) return null;
  const [bas, icerik, imza] = kimlik.split('.');
  let b, k;
  try { [b, k] = [bas, icerik].map((x) => JSON.parse(Buffer.from(x, 'base64url'))); } catch { return null; }
  if (b?.alg !== 'RS256') return null;
  const jwk = await anahtar(b.kid);
  if (!jwk || !verify('RSA-SHA256', Buffer.from(`${bas}.${icerik}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(imza, 'base64url'))) return null;
  const t = Date.now() / 1000;
  const gecerli = ['https://accounts.google.com', 'accounts.google.com'].includes(k.iss) && k.aud === ISTEMCI && k.nonce === tek
    && k.exp > t && k.iat < t + 300 && k.email_verified === true && typeof k.email === 'string'
    // Google yalnızca Gmail ve kendi yönettiği alan adları için adresin sahibini kesin bilir.
    && (/@gmail\.com$/i.test(k.email) || Boolean(k.hd));
  return gecerli ? k.email.toLowerCase() : null;
}
