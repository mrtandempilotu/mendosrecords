import { get } from '@vercel/blob';

const yazi = (x, n) => String(x ?? '').slice(0, n);
const liste = (x) => Array.isArray(x) ? x.slice(0, 30) : [];

/** Sunucunun gönderdiği özetten yalnızca herkese açık alanları alır. */
export async function vitrin() {
  const r = await get('durum.json', { access: 'private', useCache: false });
  const v = r?.stream ? JSON.parse(await new Response(r.stream).text()).vitrin : null;
  return {
    videolar: liste(v?.videolar).map((x) => ({ id: yazi(x.id, 11), ad: yazi(x.ad, 150), tarih: yazi(x.tarih, 10) })),
    cikislar: liste(v?.cikislar).map((x) => ({ ad: yazi(x.ad, 120), kim: yazi(x.kim, 150), tarih: yazi(x.tarih, 10), link: yazi(x.link, 300) })),
  };
}
