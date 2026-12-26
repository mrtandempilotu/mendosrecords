import { vitrin } from '../lib/vitrin.js';

// Herkese açık: YouTube kanalımızdaki videolar ve çıkmış parçalar. Ajan bilgisi buradan dönmez.
export async function GET() {
  try {
    return Response.json(await vitrin(), { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400' } });
  } catch (e) {
    console.error('vitrin:', e.message);
    return Response.json({ videolar: [], cikislar: [] }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
  }
}
