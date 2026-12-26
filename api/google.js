import { SITE, yonlendir } from '../lib/google.js';

// "Google ile giriş yap" düğmesi buraya gelir.
export function GET(request) {
  if (request.headers.get('host') !== new URL(SITE).host) return new Response(null, { status: 302, headers: { Location: `${SITE}/api/google`, 'Cache-Control': 'no-store' } });
  return yonlendir();
}
