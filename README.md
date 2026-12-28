# Mendos Records

İki sayfa var. Ana sayfa herkese açıktır: çıkan parçalar ve altta kayan yeni videolar. `/ortak/` üç ortağın panelidir: analiz, ajanlar, yayınlar, yapılan işler, toplantılar, sonuçlar. Panelin bilgisi giriş yapmadan sunucudan da dönmez.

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
Paneli yalnızca izinli ortaklar görebilir. Giriş ana sayfadaki **Ortak girişi** düğmesinden yapılır; Google ve kişiye özel linkler ana sayfaya döner, oradan `/ortak/` sayfasına geçer. İki giriş yolu var: Google hesabı veya kişiye özel link.

Google girişi `https://www.mendosrecords.com` adresinden yapılır. İstemci kimliği `google-istemci.js` dosyasında, Google Cloud'daki kaydı "Mendos Records" projesindedir. Gizli anahtar kullanılmaz. Yalnızca izin listesindeki adresler girebilir.

Linki açan kişi o tarayıcıda 30 gün içeride kalır, sonra aynı linki yeniden açar.

Linkleri sunucudaki `linkler.py` üretir ve bu depoya girmez. Sunucuda ve sitede yalnızca linklerin SHA-256 özeti durur. Bir kişiye yeni link üretilince eski linki ve onunla açılan oturumlar kapanır. Linki başkasına verme, linki açan herkes girebilir.

## Bilmen gerekenler
- Herkese açık olan: `public/` klasöründeki dosyalar ve `/api/vitrin` (YouTube kanalımızdaki videolar, çıkmış parçalar). Sunucudan gelen geri kalan her şey giriş ister. Soru botu ajanları yalnızca giriş yapmış ortağa anlatır.
- Sayfa sunucuya bağlanmaz, bilgiyi sunucu gönderir. Sayfadan hiçbir ajan çalıştırılamaz veya değiştirilemez.
- Aramalara açık sayfalar (ana sayfa, `/parcalar/...`, `/sanatcilar/...`, `/hakkinda/`, `/en/`) ve `sitemap.xml` depoda durmaz: Vercel her yayında `node sayfalar/uret.js` ile `public/parcalar.json` ve `sayfalar/ana.html` dosyalarından üretir. Ana sayfayı `sayfalar/ana.html` içinde değiştir. Yerelde bakmak için önce bu komutu çalıştır.
- `public/c039af2ba65a21a1a2153dce1ee74659.txt` IndexNow (Bing) doğrulama dosyasıdır, gizli değildir, silme.
- `/ortak/` ve `/api/` kapalıdır: `vercel.json` içindeki `X-Robots-Tag` ve `public/ortak/index.html` içindeki `robots` satırı kalmalı.

## Yeni parça ekleme
YouTube kanalına yüklenen video birkaç saat içinde kendiliğinden kayan şeride girer. Sunucuda `yayin.py cikis` ile kaydedilen parça ve linki de çıkış günü kendiliğinden görünür. `public/videolar.json`, sunucudan haber gelmezse gösterilen yedek video listesidir. Kapak resmi için:

`public/parcalar.json` dosyasına bir satır ekle: ad, sanatçı, tarih, Spotify linki ve kapak adresi. İstersen `sure` (saniye) ve `tur` (yalnızca kesin biliniyorsa). Parçanın kendi sayfası ve site haritasındaki satırı kendiliğinden oluşur. Ad değişirse sayfa adresi de değişir.

## Video gönderme

- Ortak panelindeki "Video gönder" dosyayı tarayıcıdan doğrudan özel Blob'a yükler (`api/gonder.js`). Hermes sunucusu `api/dagitim.js` ile alır, indirince siler. Bölüm, sunucu ilk kez sorduktan sonra görünür.
- "Anahtar ekle" yalnızca `/ortak/#anahtar` adresinde ve Hermes sunucusunun izin verdiği kişiye görünür. Değer tarayıcıda sunucunun açık anahtarıyla (RSA-OAEP) şifrelenir, site yalnızca şifreli parçaları taşır.
- Uzun videolar siteden geçmez: panel, giriş yapan ortağa Hermes sunucusundaki yükleme sayfasının 24 saatlik imzalı linkini verir. Sunucu bu yolu açmadıysa düğme görünmez.
- `api/kapak.js`: Instagram'ın okuyacağı geçici kapak adresi, bir gün sonra silinir.
- Ücretsiz Blob sınırı (ayda 2.000 yazma/listeleme, 10.000 okuma, 10 GB indirme) aşılırsa bütün panel 30 gün kapanır. Bu yüzden `list()` çağrılmaz, ayda en çok 7 GB video alınır.
