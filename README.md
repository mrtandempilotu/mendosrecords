# Mendos Records

Ajansın durumunu, yayınlanan videoları ve yapılan işleri gösteren, herkese açık sayfa.

Site: https://mendosrecords.vercel.app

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

## Ortak girişini açma (bir kez)
Sonuçlar bölümünü (bulunan DJ'ler, fikirler, raporlar, taslaklar) yalnızca izinli e-postalar görebilir. Giriş, e-postaya gelen 6 haneli kodla yapılır.
1. Kodları gönderecek Gmail hesabında 2 adımlı doğrulamayı aç, [uygulama şifresi](https://myaccount.google.com/apppasswords) oluştur.
2. Vercel'de **Settings > Environment Variables**: `MAIL_ADRES` o Gmail adresi, `MAIL_SIFRE` uygulama şifresi. Depoya yazma.
3. **Redeploy** de.

İzinli adresler bu depoda durmaz. Sunucudaki `/etc/mendos-panel-giris.txt` dosyasında, satır başına bir adres olarak yazılır. Silinen adresin oturumu da kapanır.

## Bilmen gerekenler
- Sonuçlar bölümü dışındaki her şeyi herkes görebilir. Sunucu açık bölüme yalnızca özet gönderir: ajanın durumu, yayınlanan videolar, planlanan tarihler, yapılan işin adı. Taslak metin, rapor, iletişim bilgisi ve anahtar gelmez.
- Sayfa sunucuya bağlanmaz, bilgiyi sunucu gönderir. Sayfadan hiçbir ajan çalıştırılamaz veya değiştirilemez.
- Arama motorlarına kapalıdır. Google'da çıksın istersen `vercel.json` içindeki `X-Robots-Tag` satırını ve `public/index.html` içindeki `robots` satırını sil.
- `public/ilk.json`, canlı bilgi gelene kadar gösterilen başlangıç bilgisidir.

## Yeni parça ekleme
`public/parcalar.json` dosyasına bir satır ekle: ad, sanatçı, tarih, Spotify linki ve kapak adresi. En yeni parça en üstte durur.
