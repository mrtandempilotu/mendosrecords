# Mendos Records

Ajansın durumunu, yayınlanan videoları ve yapılan işleri gösteren, herkese açık sayfa.

Site: https://mendosrecords.com

## Vercel'e alma
1. Bu klasördeki her şeyi GitHub deposuna yükle.
2. Vercel'de **Add New > Project** ile depoyu seç, ayarlara dokunmadan **Deploy** de. Sayfa hemen açılır ve hazırlık bilgisini gösterir.

## Canlı bilgiyi açma (bir kez)
1. Vercel'de projeyi aç: **Storage > Create > Blob**. Erişimi **Private** seç ve projeye bağla.
2. Sunucudaki `kur.sh` ilk çalışmada bir anahtar çifti oluşturur ve açık anahtarı yazar. Onu `acik-anahtar.js` dosyasına koy. Gizli anahtar sunucudan çıkmaz. Açık anahtar gizli değildir, onunla yalnızca imza kontrol edilir.
3. **Deployments** bölümünden **Redeploy** de.

## Soru botunu Nemotron'a bağlama (bir kez)
1. [openrouter.ai/keys](https://openrouter.ai/keys) sayfasında bu site için ayrı bir anahtar oluştur.
2. Vercel'de **Settings > Environment Variables**: adı `OPENROUTER_API_KEY`, değeri bu anahtar. Depoya yazma.
3. **Redeploy** de.

Bot yalnızca ücretsiz Nemotron modellerini kullanır. Ücretsiz günlük hak OpenRouter hesabının tamamı için ortaktır, bu yüzden hakkın yarısı bitince bot yapay zekâyı bırakır ve yerleşik cevaplarla devam eder. Anahtar yokken de böyle çalışır.

## Ortak girişi
Sonuçlar bölümünü (bulunan DJ'ler, fikirler, raporlar, taslaklar) yalnızca izinli ortaklar görebilir. İki giriş yolu var: Google hesabı veya kişiye özel link.

Google girişi `https://www.mendosrecords.com` adresinden yapılır. İstemci kimliği `google-istemci.js` dosyasında, Google Cloud'daki kaydı "Mendos Records" projesindedir. Gizli anahtar kullanılmaz. Yalnızca izin listesindeki adresler girebilir.

Linki açan kişi o tarayıcıda 30 gün içeride kalır, sonra aynı linki yeniden açar.

Linkleri sunucudaki `linkler.py` üretir ve bu depoya girmez. Sunucuda ve sitede yalnızca linklerin SHA-256 özeti durur. Bir kişiye yeni link üretilince eski linki ve onunla açılan oturumlar kapanır. Linki başkasına verme, linki açan herkes girebilir.

## Bilmen gerekenler
- Sonuçlar bölümü dışındaki her şeyi herkes görebilir. Sunucu açık bölüme yalnızca özet gönderir: ajanın durumu, yayınlanan videolar, planlanan tarihler, yapılan işin adı. Taslak metin, rapor, iletişim bilgisi ve anahtar gelmez.
- Sayfa sunucuya bağlanmaz, bilgiyi sunucu gönderir. Sayfadan hiçbir ajan çalıştırılamaz veya değiştirilemez.
- Arama motorlarına kapalıdır. Google'da çıksın istersen `vercel.json` içindeki `X-Robots-Tag` satırını ve `public/index.html` içindeki `robots` satırını sil.
- `public/ilk.json`, canlı bilgi gelene kadar gösterilen başlangıç bilgisidir.

## Yeni parça ekleme
`public/parcalar.json` dosyasına bir satır ekle: ad, sanatçı, tarih, Spotify linki ve kapak adresi. En yeni parça en üstte durur.
