# SonAI · Uygulamada yapılabilecek her şey

Rollere ve bölümlere göre, sade bir dille. Üç hesap türü var: **Çiftçi**, **Ziraat mühendisi**, **Sistem yöneticisi**.

## Herkes için ortak

- **Giriş ve kayıt:** e-posta/telefon ve şifreyle giriş; çiftçi ya da mühendis olarak kayıt (mühendis kaydında diploma yüklenir). Önizlemede tek tıkla demo girişi.
- **İlk kullanım rehberi:** ilk girişte kısa tanıtım ("Atla" ile geçilebilir).
- **Mesajlaşma (canlı):** çiftçi ile mühendis arasında anlık sohbet; fotoğraf gönderme; mesaja arazi, reçete ya da teşhis ekleme; okundu işaretleri; "N okunmamış mesaj" çizgisi; tarayıcı bildirimleri; menüde okunmamış sayısı.
- **Topluluk (forum):** kategoriler, konu açma, cevap yazma; mühendislerin yanında "Mühendis" rozeti, mühendisin cevapladığı konular işaretli.
- **Hesabım:** kişisel bilgiler (T.C. kimlik no maskeli), mühendis için diploma görüntüleme.
- **Hastalık ve zararlı rehberi:** ürüne göre hastalık/zararlı, belirti, dönem ve korunma bilgisi.
- **Hal fiyatları:** il seçimi (şimdilik İzmir hali), sebze/meyve/ithal sekmeleri, ürün arama, en düşük/en yüksek/ortalama fiyat, bülten tarihi ve kaynak.
- **Hava durumu:** arazinin konumuna göre 7 günlük tahmin (Open-Meteo), don, yağış, rüzgar uyarıları ve ilaçlamaya uygun saatler.

## Çiftçi

**Ana sayfa (Özet), önem sırasıyla:**
1. Dikkat edin: don, fırtına, yoğun yağış, mühendis uyarıları, hasat yasağı, yeni ve süresi dolan reçeteler; çarpıyla kapatılabilir.
2. Bugünün havası: büyük sıcaklık, tek cümlelik açıklama, 5 günlük şerit; birden fazla arazide arazi seçimi. Altında don riski olan araziler.
3. "Ne yapmak istiyorsunuz?" büyük düğmeler: Yaptığım işi kaydet, Mühendisime yaz, Hastalık mı var?, Reçetelerim, Arazilerim, Hava durumu, Hal fiyatları, Diğer.
4. Mühendisten gelen okunmamış mesajlar.
5. Yapmanız gerekenler: uygulanacak reçeteler ve son günleri.
6. Arazilerim (bugünkü hava ve "İş kaydet") ve son yaptığım uygulamalar.
7. Hal fiyatları.
8. Tüm modüller.

**Arazilerim**
- Arazi ekleme: il / ilçe / mahalle-köy seçimi, harita oraya gider; haritada köşeleri işaretleyerek sınır çizme; alan (dönüm, m²) otomatik hesaplanır; ürün, ekim tarihi, sulama türü, not.
- Arazi düzenleme ve silme.
- Arazi sayfası: alan, sulama, ekim tarihi, harita, Google/Apple Haritalar bağlantıları, hasat bekleme süresi uyarısı.
- **Uygulama kayıtları:** "Yeni uygulama ekle" ile tür (zirai ilaçlama, gübreleme, sulama, toprak işleme, ekim/dikim, hasat, çapalama, budama, diğer), ürün (katalogdan seçme ya da yazma), miktar ve birim, tarih (bugün/dün/başka gün), not ve fotoğraf. Geçmiş en yeniden eskiye; düzenleme ve silme. Mühendisin "gördü/onayladı" işareti ve notu kaydın altında görünür.
- Hasat bekleme süresi dolmadan hasat kaydı engellenir.
- Arazinin mahsulleri, reçeteleri, hava durumu ve notları sekmelerde.
- **Arazi karnesi:** yazdırılabilir özet.

**Diğer**
- **Hastalık sor (AI teşhis):** fotoğraf yükle, olası hastalık ve güven oranı; sonucu tek tuşla mühendise gönderme; geçmiş teşhisler.
- **Reçetelerim:** mühendisin yazdığı reçeteler, ürünler ve dozlar; "Uygulama bildir" ile uygulanan alanı bildirme.
- **Mühendisler:** mühendis arama, takip isteği gönderme (notla), isteği geri çekme, takibi bırakma, mesaj yazma.
- **Ekinlerim (mahsuller):** arazilere göre ekili ürünler.
- **Hesapla:** gübre hesabı (alan bazlı ve saf besin N-P-K), fide hesabı.
- **Depom:** elimdeki ilaç/gübre/tohum stoku, son kullanma tarihi uyarıları.
- **Hava durumu sayfası:** arazi bazında ayrıntılı tahmin ve grafik.

## Ziraat mühendisi

**Özet, önem sırasıyla:**
1. Acil uyarılar (kritik hava, hasat yasağı, süresi dolan reçeteler); çarpıyla kapatılabilir.
2. Don riski olan araziler (çiftçi adı, en soğuk gece ve derece).
3. Riskli araziler ve hava durumu (grafikli).
4. Reçete durumu: onay bekleyen, uygulanmayan, süresi dolmak üzere.
5. Çiftçilerim ve mini harita.
6. İstatistikler (bağlı çiftçi, arazi, teşhis, uygulama), ürün dağılımı, son uygulamalar.
7. Hal fiyatları.
8. Bekleyen işler: takip istekleri, cevap bekleyen mesajlar, onay bekleyen uygulamalar.
9. Tüm modüller.

**Modüller**
- **Çiftçilerim:** takip isteklerini onaylama/reddetme, bağlı çiftçiler, telefon, arazileri, uygulamaları, reçete yazma, mesaj, bağlantıyı kaldırma.
- **Uygulamalar (saha takip):** aramalı çiftçi seçimi, ardından arazi seçimi; uygulama geçmişi zaman çizelgesinde; her kayda "Görüldü" ya da "Onayla" ve not.
- **Harita:** bağlı çiftçilerin tüm arazileri, çiftçiye göre süzme.
- **Reçeteler:** yeni reçete (çiftçi, parsel, hedef hastalık/zararlı, ürünler ve dozlar); anlık kontroller (ruhsat, doz aralığı, hasat bekleme süresi, etki grubu/direnç); taslak kaydetme, onaylama, iptal, silme; şablonlar; uygulama takibi.
- **Teşhisler:** çiftçilerin AI teşhis sonuçları.
- **Uyarı yayınla:** ürün ve ilçeye göre erken uyarı (bilgi/uyarı/kritik), geçerlilik tarihi.
- **Depolar:** kendi ve çiftçilerin stokları.
- **Kütüphane:** zirai ilaç, etken madde, gübre ve tohum kataloğu (ekleme, düzenleme, pasife alma); ruhsatlı ürün-hastalık-doz kayıtları.
- **Değişiklik geçmişi:** reçete, uygulama, katalog ve stok üzerindeki tüm işlemlerin kaydı.
- **Çiftçi görünümü:** demo için tek tıkla çiftçi rolüne geçiş.

## Sistem yöneticisi

- **Özet:** kullanıcı, forum ve kategori sayıları.
- **Forum kategorileri:** ekleme, düzenleme, silme, sıralama.
- **Kullanıcılar:** tüm kullanıcıların listesi (T.C. no ve diplomalar gösterilmez).
- **Forum yönetimi:** konuları sabitleme, kilitleme, konu ve cevap silme.

## Altyapı (görünmeyen ama çalışan)

- .NET 8 katmanlı arka uç, PostgreSQL, JWT ile rol bazlı yetki; çiftçinin verisini yalnızca onaylı bağlantısı olan mühendis görür.
- Canlı mesajlaşma (SignalR), hava (Open-Meteo), adres ve konum (Nominatim), hal fiyatları (İzmir Büyükşehir açık veri).
- Telefon ve masaüstüne uyumlu arayüz; internetsiz çalışan önizleme sürümü.
- Dil altyapısı (Türkçe, İngilizce, Almanca) hazır, şimdilik kapalı.
