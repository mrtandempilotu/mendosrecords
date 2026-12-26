import { ADRESLER, yonlendir } from '../lib/google.js';

// "Google ile giriş yap" düğmesi buraya gelir. Çerez adrese bağlı olduğu için giriş, dönülecek adreste başlar.
export function GET(request) {
  const adres = request.headers.get('host');
  if (!ADRESLER.includes(adres)) return new Response(null, { status: 302, headers: { Location: `https://${ADRESLER[0]}/api/google`, 'Cache-Control': 'no-store' } });
  return yonlendir(adres);
}
