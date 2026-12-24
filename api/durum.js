import { get } from '@vercel/blob';

// Herkese açık özet. Kısa süre önbellekte tutulur, böylece çok ziyaret kotayı bitirmez.
export async function GET() {
  try {
    const r = await get('durum.json', { access: 'private', useCache: false });
    if (r?.stream) {
      return new Response(r.stream, {
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600' },
      });
    }
  } catch (e) {
    console.error(e);
  }
  return Response.json({ hata: 'veri yok' }, { status: 503, headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
}
