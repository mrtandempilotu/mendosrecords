// Google ve kişiye özel giriş linkleri ana sayfaya gelir, giriş ise /ortak/ sayfasında tamamlanır. Bilgi # bölümünde kalır, sunucuya gitmez.
{
  const p = new URLSearchParams(location.hash.slice(1));
  if (['giris', 'id_token', 'error'].some((x) => p.has(x)) || location.hash === '#sonuclar') location.replace('/ortak/' + location.hash);
}
