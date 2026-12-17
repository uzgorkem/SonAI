# SonAI · Akıllı Tarım ve Saha Danışmanlığı (Prototip)

Çiftçiler ve ziraat mühendisi için mobil öncelikli, yüksek kontrastlı web uygulaması.

- **Backend:** ASP.NET Core 8 Web API, N katmanlı mimari, EF Core + PostgreSQL, JWT (Farmer / Engineer rolleri), Swagger
- **Frontend:** React (Vite) + Tailwind CSS + Lucide + react-leaflet + Recharts. Sadece API'yi kullanır, istenirse tamamen değiştirilebilir.
- **Mobil:** React Native + Expo (`mobile/`), aynı API'yi kullanır. Android'de Expo Go ile denenir; ayrıntılar [mobile/README.md](mobile/README.md).

## Hızlı başlangıç

### Docker ile (tek komut)
```bash
docker compose up --build
```
- Web: http://localhost:8080
- API + Swagger: http://localhost:5080/swagger

### Elle
```bash
# 1) PostgreSQL: sonai / sonai kullanıcısı ve "sonai" veritabanı
# 2) API (ilk açılışta migration + demo verisi otomatik)
cd backend && dotnet run --project src/SonAI.WebAPI --urls http://localhost:5080
# 3) Web
cd frontend && npm install && npm run dev    # http://localhost:5173 (/api isteklerini 5080'e yönlendirir)
```

### Demo girişleri
Giriş ekranında **Çiftçi olarak gir / Ziraat Mühendisi olarak gir** ile tek tıkla girilir; üst bardaki **Rol** düğmesi rolü anında değiştirir.
Telefon veya e-posta ile giriş için tüm demo kullanıcıların şifresi `Demo123!` (ör. `0532 111 11 11` / `mehmet@sonai.app`, `muhendis@sonai.app`).
Sistem yöneticisi: `yonetici@sonai.app` / `Demo123!` (giriş ekranında "Sistem yöneticisi" düğmesi). Yönetici hesabı kayıt formuyla açılamaz, yalnızca tohum verisiyle gelir.
Demo girişi `appsettings.json` → `Demo:Enabled` ile kapatılır.

## Mimari

```
backend/src
├── SonAI.Core         IEntity, BaseEntity, IEntityRepository<T>, EfEntityRepositoryBase<T,TContext>, Result tipleri, ICurrentUser
├── SonAI.Entities     Concrete (tablolar), Enums, DTOs
├── SonAI.DataAccess   SonAIContext, I…Dal / Ef…Dal, EF configuration'ları, Migrations, DataSeeder (Ankara demo verisi)
├── SonAI.Business     I…Service / …Manager, FluentValidation, hesaplayıcılar, Open-Meteo hava servisi, AI analizci, JWT
└── SonAI.WebAPI       Controller'lar (/api/v1), JWT, Swagger, CORS, fotoğraf yükleme
```

Katman bağımlılığı tek yönlüdür: WebAPI → Business → DataAccess → Entities → Core.
Hesaplamalar (fide, gübre) ve hava uyarı kuralları iş katmanındadır; web, mobil veya başka bir istemci aynı sonucu alır.

### "Sök-tak": yeni entity eklemek (ör. `Harvest`)
1. `SonAI.Entities/Concrete/Harvest.cs` → `public class Harvest : BaseEntity { ... }`
   *DbContext'e DbSet yazmaya gerek yok; `IEntity` uygulayan her sınıf otomatik tablo olur.*
2. `SonAI.DataAccess/Abstract/Dals.cs` → `public interface IHarvestDal : IEntityRepository<Harvest> { }`
3. `SonAI.DataAccess/Concrete/EntityFramework/EfDals.cs` → `public class EfHarvestDal(SonAIContext c) : EfEntityRepositoryBase<Harvest, SonAIContext>(c), IHarvestDal { }`
   *DI kaydı otomatik (isim kuralı: `EfXDal` → `IXDal`).*
4. `SonAI.Business` → `IHarvestService` + `HarvestManager` *(…Manager sınıfları otomatik kaydedilir)*
5. `SonAI.WebAPI/Controllers` → `HarvestsController : ApiControllerBase`
6. Migration: `dotnet ef migrations add AddHarvest -p src/SonAI.DataAccess -s src/SonAI.WebAPI`

Çıkarmak için aynı dosyaları silip yeni bir migration almak yeterli.

## Modüller ve API uçları

| Modül | Uç noktalar |
|---|---|
| 1 Arazi işaretleme | `GET/POST /fields`, `GET/PUT/DELETE /fields/{id}` |
| 2 Uygulama takibi | `GET/POST /fields/{id}/activities` |
| 3 Hava durumu | `GET /weather/field/{id}`, `GET /weather?lat&lon` (Open-Meteo, 14 gün geçmiş + 7 gün tahmin, don / rüzgar-ilaçlama / yağış uyarıları) |
| 4 Hastalık & uyarı | `GET /diseaseguide?crop=`, `GET/POST/DELETE /alerts` (çiftçiye sadece ektiği ürün ve ilçesine uyan uyarılar gelir) |
| 5 Fide hesabı | `POST /calculators/seedlings` (`saveToFieldId` ile arazi notuna kaydeder) |
| 6 Gübre hesabı | `POST /calculators/fertilizer/area`, `POST /calculators/fertilizer/nutrient` |
| 7 AI teşhis | `POST /aianalyses`, `GET /aianalyses` |
| 8 Soru & topluluk | `GET/POST /questions`, `POST /questions/{id}/answer`, `GET/POST /community/posts`, `POST /community/posts/{id}/replies` |
| Diğer | `POST /auth/login`, `POST /auth/register`, `GET /users/me`, `GET /users/me/diploma`, `POST /auth/demo-login`, `GET /dashboard`, `GET /users/farmers`, `POST /uploads` |

## Takvim, destek/hibe ve TARSİM hatırlatmaları

| Bölüm | Ne yapar | API |
|---|---|---|
| Takvim | Çiftçinin hatırlatıcıları (ekim, gübreleme, ilaçlama, sulama, hasat…), reçete son günleri, destek/hibe son başvuru günleri ve sigorta poliçesi bitişleri tek listede. Arazili iş "Yaptım" denince arazinin uygulama geçmişine de kayıt düşer. Telefon takvimine (.ics) aktarılabilir. | `/api/v1/calendar`, `/calendar/reminders` |
| Telefon bildirimi | Web Push (RFC 8291 aes128gcm + VAPID, ek paket yok). `ReminderWorker` her 30 dk'da bir bugünün hatırlatmalarını gönderir (08:00-21:00, Türkiye saati); her hatırlatma bir kez gider. iPhone'da uygulama ana ekrana eklenince çalışır. VAPID anahtarları ilk açılışta üretilip `SystemSetting` tablosunda saklanır (`Push:PublicKey`/`Push:PrivateKey` ile de verilebilir). | `/api/v1/push/key`, `/push/subscribe`, `/push/test` |
| Destek ve hibe | Bakanlık destekleri, hibeler ve TARSİM dönemleri (`SupportProgram`). Resmî API olmadığı için yönetici düzenler (Yönetim > Destek ve sigorta). Uygunluk ön kontrolü: ürün, il, dönüm, yaş ve ÇKS kaydı; çiftçinin arazilerinden ve beyanından (doğum yılı, ÇKS) hesaplanır. Uygun olmayanlar takvime girmez. | `/api/v1/supportprograms` |
| Tarım sigortası | Poliçe kaydı (arazi, tarih, teminat); bitişten 30, 7 ve 1 gün önce hatırlatma; poliçesi olmayan araziler listelenir. | `/api/v1/insurance` |

## Reçete ve uygulama takibi

Mühendis (kontrol eden) reçete yazar, çiftçi sahadan uygulamayı bildirir; sistem her adımı otomatik kontrol eder.

| Bölüm | Ne yapar | API |
|---|---|---|
| Ürün kataloğu | İlaç, gübre, tohum ekle / düzenle / çıkar. Kullanılmış ürün silinmez, pasife alınır. İlaçta etken madde, IRAC/FRAC/HRAC grubu, bitki + hedef bazlı ruhsat (doz aralığı, PHI). | `/api/v1/products` |
| Reçete | Parsel, hedef, ürün ve doz. Ruhsat, doz aralığı, alan, stok ve direnç rotasyonu anında kontrol edilir (`/prescriptions/check`). Engel varsa onaylanamaz. Şablondan başlatılabilir. Durumlar: Taslak, Onaylandı, Kısmen Uygulandı, Tamamlandı, Süresi Doldu, İptal Edildi. | `/api/v1/prescriptions`, `/templates` |
| Uygulama bildirimi | Alan, miktar, zaman, GPS, fotoğraf, hava. Doz sapması (%10 uyarı, %25 engel), parsel dışı konum, riskli hava (rüzgar ≥15 km/sa, yağış, 5–28 °C dışı) işaretlenir. Stoktan SKT sırasına göre düşülür, tarla günlüğüne otomatik kayıt düşer. | `POST /prescriptions/{id}/applications` |
| PHI | Son ilaç uygulamasının bekleme süresi dolmadan hasat kaydı engellenir. | `/fields/{id}/phi` |
| Depo | Parti ve son kullanma tarihi; süresi geçen ürün reçetede ve uygulamada işaretlenir. | `/api/v1/stocks` |
| Denetim izi | `IAuditable` işaretli her entity için kim, ne zaman, neyi değiştirdi otomatik kaydedilir (DbContext). | `/api/v1/audit` |
| Parsel karnesi | Sezonluk reçete, uygulama, sapma ve etken madde toplamları; yazdırılabilir. | `/fields/{id}/scorecard` |

> Demo ruhsat, doz ve PHI değerleri örnektir; Tarım ve Orman Bakanlığı BKÜ veri tabanından alınmamıştır. Gerçek kullanımda katalog bu kaynaktan beslenmelidir.
> GPS kontrolü parsel poligonuyla yapılır (sınır dışına 75 m tolerans); poligonu olmayan eski kayıtlarda merkez + alan yarıçapına düşer.

## Kayıt, poligon harita ve kütüphaneler

| Bölüm | Ne yapar | API |
|---|---|---|
| Rol bazlı kayıt | Kayıt ekranı role göre değişir. Çiftçi: ad, soyad, telefon. Mühendis: ek olarak firma adı, T.C. kimlik no (11 hane + resmi sağlama algoritması) ve zorunlu diploma (PDF/JPG/PNG, en çok 5 MB, dosya imzası kontrol edilir). Telefon, e-posta ve T.C. tekildir. Giriş telefon veya e-posta ile. | `POST /auth/register` (multipart) |
| Gizli veriler | Diploma `App_Data/private` altında, web kökü dışında saklanır; yalnızca sahibi indirebilir. T.C. yalnızca sahibine maskeli döner (`100******46`). | `GET /users/me/diploma` |
| Yetki | Çiftçi yalnızca kendi arazi ve mahsullerini görür, ekler, düzenler, siler. Mühendis arazileri görüntüler (yazamaz, 403), ilaç / gübre / tohum / etken madde kütüphanesini yönetir. | |
| Poligon arazi | Uydu görünümünde köşelere tıklanarak çizilir; köşe sürüklenir, kenar ortasından köşe eklenir, çift tıkla silinir. Alan küresel formülle dönüm ve m² olarak hesaplanır; merkez otomatik. Sınır `jsonb` saklanır. | `/fields` (`boundary: [[lat,lng],…]`) |
| Mahsul | Mahsul adı, çeşit, ekim ve tahmini hasat tarihi, arazi. Arazinin güncel ürünü son mahsulden otomatik güncellenir. | `/api/v1/crops`, `/fields/{id}/...` |
| Gübre | Ad, tip (Organik / Kimyasal / Organomineral), form (Katı / Sıvı), N-P-K, uygulama dozajı notları. | `/api/v1/products` |
| Zirai ilaç + etken madde | Etken madde kütüphanesi (ad, IRAC/FRAC/HRAC grubu). Bir ilaca birden çok etken madde ve oranı (g/L, g/kg, %) dinamik eklenir / çıkarılır; ilaçtaki etken ve direnç grubu metni bunlardan türetilir, rotasyon kontrolü grup kümesiyle yapılır. Kullanımdaki etken madde silinemez. | `/api/v1/activeingredients` |

Eski veritabanları için migration telefonları `05XXXXXXXXX` biçimine çevirir; `UpgradeSeeder` mevcut kullanıcıları ad/soyad olarak ayırır, eski ilaçları etken madde kütüphanesine bağlar ve poligonu olmayan arazilere aynı alanda örnek sınır çizer.

## Canlı mesajlaşma

| Bölüm | Ne yapar | API |
|---|---|---|
| Sohbet | Çiftçi ↔ mühendis birebir sohbet (her çift için tek sohbet). Mesajlar PostgreSQL'de kalıcıdır, yalnızca iki katılımcı görür. | `GET /chat/conversations`, `POST /chat/open/{userId}`, `GET/POST /chat/conversations/{id}/messages` |
| Anlık iletim | SignalR hub'ı `/hubs/chat` (JWT, `access_token` sorgu parametresiyle). Olaylar: `message`, `read`, `typing`. Bağlantı koparsa otomatik yeniden bağlanır, kaçan mesajlar REST'ten yeniden çekilir. | `/hubs/chat` |
| Okundu bilgisi | Sohbet açıkken gelen mesajlar okundu sayılır; gönderen tek tik (iletildi) / çift mavi tik (okundu) görür. Menüde okunmamış sayısı. | `POST /chat/conversations/{id}/read`, `GET /chat/unread` |
| Kayıt paylaşımı | Mesaja o sohbetteki çiftçinin arazisi, reçetesi (çiftçi taslakları görmez) veya teşhisi eklenir; kartla ilgili sayfaya gidilir. Mühendis arazi sayfasındaki "Yaz" ile araziyi ekli sohbet açar. | `GET /chat/conversations/{id}/shareables` |

Önizlemede (backend'siz) karşı taraf kısa bir otomatik yanıt verir; gerçek sürümde bu yoktur.

### Bildirimler
- Başka bir ekrandayken gelen mesaj sağ üstte kart olarak çıkar (7 sn, "Aç" ile sohbete gider); sekme başlığı `(n) SonAI` olur.
- Uygulama arka plandayken tarayıcı bildirimi gösterilir (sohbet başlığındaki "Bildirimleri aç" ile izin istenir).
- Menüde ve özetteki modül kartında okunmamış sayısı; sohbet açılınca okunmamış ilk mesajın üstünde "N okunmamış mesaj" çizgisi.
- Takip isteği, onay ve red olayları da (`follow` olayı) aynı kartla bildirilir.

## Takip sistemi (çiftçi ↔ mühendis bağlantısı)

| Adım | Kim | API |
|---|---|---|
| Mühendisleri listele, takip isteği gönder (isteğe bağlı not) | Çiftçi (`/muhendisler`) | `GET /follows/engineers`, `POST /follows` |
| İsteği onayla / reddet, bağlantıyı kaldır | Mühendis (`/ciftcilerim`) | `POST /follows/{id}/approve`, `POST /follows/{id}/reject`, `DELETE /follows/{id}` |
| Bekleyen istek sayısı (menü rozeti) | Mühendis | `GET /follows/pending-count` |

Mühendis yalnızca **onaylı bağlantısı olan** çiftçilerin arazi, mahsul, uygulama, teşhis, depo ve reçetelerini görür; reçete yazma, stok ekleme ve sohbet başlatma da buna bağlıdır. Kural tek yerde (`IFarmerAccessService`) tutulur ve tüm manager'lar onu kullanır. Onaydan önce çiftçinin telefonu da gösterilmez.

## Topluluk forumu ve Sistem Yöneticisi

- **Kategoriler:** yalnızca Sistem Yöneticisi ekler, düzenler, sıralar (`/yonetim/kategoriler`). Konusu olan kategori silinmez, pasife alınır.
- **Konular ve yanıtlar:** çiftçi ve mühendisler açar. Sahibi düzenler; yanıt almamış konusunu silebilir. Konu sahibi veya bir mühendis bir yanıtı "çözüm" olarak işaretler; mühendis yanıtları rozetle görünür.
- **Moderasyon:** yönetici konuyu sabitler, kilitler (yeni yanıt alınmaz), gizler; yanıtı gizler veya siler.
- **Yönetici paneli:** özet sayılar ve kullanıcı listesi (T.C. ve diploma gösterilmez).
- API: `GET/POST/PUT/DELETE /forum/categories`, `GET/POST /forum/topics`, `GET/PUT/DELETE /forum/topics/{id}`, `POST /forum/topics/{id}/moderate`, `POST /forum/topics/{id}/replies`, `PUT/DELETE /forum/replies/{id}`, `POST /forum/replies/{id}/accept|hide`, `GET /admin/stats`, `GET /admin/users`.

## Arazi eklerken il / ilçe / mahalle seçimi

Yeni arazi formunda il → ilçe → mahalle/köy seçilir; her seçimde harita o bölgeye uçar, çiftçi tarlasının köşelerine dokunur. İl ve ilçe arazi kaydına yazılır.
- Liste verisi: [turkey-neighbourhoods](https://github.com/melihkorkmaz/turkey-neighbourhoods) 4.0.3 (MIT), sunucuya gömülü (`turkey-admin.json.gz`, 81 il, 973 ilçe, ~73 bin mahalle/köy).
- Konum: OpenStreetMap Nominatim (saniyede en çok 1 istek, sonuçlar `GeoPlace` tablosunda önbelleklenir). Ulaşılamazsa ilçe, o da yoksa il merkezine düşer ve arayüz bunu söyler. Ayarlar `appsettings.json` → `Geo` (`Enabled`, `NominatimUrl`, `UserAgent`).
- API: `GET /geo/cities`, `GET /geo/cities/{code}/districts`, `GET /geo/cities/{code}/districts/{ilçe}/neighbourhoods`, `GET /geo/locate?city=&district=&neighbourhood=`.

### Özet ekranı (önem sırası, tüm modüller tek sayfada)

- **Çiftçi:** 1) acil uyarılar 2) bugünün havası + 5 gün, don riski olan araziler 3) "Ne yapmak istiyorsunuz?" büyük düğmeler 4) mühendisten gelen mesajlar 5) yapmanız gerekenler (reçeteler) 6) arazilerim + son yaptıklarım 7) hal fiyatları 8) tüm modüller.
- **Mühendis:** 1) acil uyarılar 2) don riski olan araziler 3) riskli araziler ve hava 4) reçete durumu 5) çiftçilerim + mini harita 6) istatistikler ve son uygulamalar 7) hal fiyatları 8) bekleyen işler (takip istekleri, cevap bekleyen mesajlar, onay bekleyen uygulamalar) 9) tüm modüller.
- Acil uyarılar çarpıyla kapatılır (tarayıcıda saklanır); içeriği değişen uyarı yeniden görünür. Çiftçide de bugünün havasının altında "Don riski olan araziler" vardır.

### Hal fiyatları
Özette il seçmeli "Hal fiyatları" kartı: en son bültenin ürün, birim, en düşük / en yüksek / ortalama fiyatı; bülten tarihi ve kaynak her zaman yazılır.
- Kaynaklar "sök-tak": `IMarketPriceProvider` uygulayan her sınıf otomatik kaydedilir ve il listesine eklenir (`SonAI.Business/Market`). Şu an: **İzmir Büyükşehir Belediyesi açık verisi** (anahtarsız JSON, iş günleri yayımlanır; hafta sonunda son iş günü gösterilir). Sonuçlar `Market:CacheMinutes` kadar bellekte tutulur.
- Ülke genelini tek yerden veren ücretsiz resmî bir API yok: Ticaret Bakanlığı Hal Kayıt Sistemi fiyatları dışarıya API olarak açmıyor. İstanbul, Konya, Balıkesir gibi belediyelerin verileri güncel/erişilebilir olduğunda ya da ücretli bir toplayıcı (CollectAPI vb.) seçildiğinde yeni sağlayıcı olarak eklenir.
- API: `GET /marketprices/sources`, `GET /marketprices/{ilKodu}`.

## Arazi uygulama kayıtları ve mühendis takibi

- **Çiftçi:** Arazilerim'den bir arazi seçilir, üstteki büyük **Yeni uygulama ekle** düğmesiyle form açılır: tür (Zirai ilaçlama, Gübreleme, Sulama, Toprak işleme, Ekim/Dikim, Hasat, Çapalama, Budama, Diğer), ürün (ilaç/gübre/tohumda katalogdan seçilir ya da elle yazılır), miktar + birim (kg, litre, ml, g, adet, kg/dekar…), tarih (varsayılan bugün), not ve fotoğraf. Geçmiş en yeniden eskiye listelenir; her kayıt **düzenlenebilir / silinebilir**. Düzenlenen kaydın mühendis işareti sıfırlanır (not kalır).
- **Mühendis:** menüde **Uygulamalar** (`/uygulamalar`): önce aramalı listeden çiftçi, sonra arazi seçilir; kayıtlar zaman çizelgesinde görünür. Her kayıt **Görüldü** / **Onayla** ile işaretlenir, not eklenebilir; çiftçi bunu kendi kaydının altında görür. Yalnızca bağlı (onaylı) çiftçiler görünür.
- API: `PUT /fields/activities/{id}` (çiftçi), `DELETE /fields/activities/{id}` (çiftçi), `POST /fields/activities/{id}/review` `{ status: Goruldu|Onaylandi, note }` (mühendis). Migration `ActivityReview` (Quantity, Unit, ReviewStatus, EngineerNote, ReviewedById, ReviewerName, ReviewedAt).

## Çiftçi ana sayfası (herkesin kullanabileceği sade ekran)

Çiftçi girişte tek bir ekranda her şeyi görür ve buradan iş yapar (`pages/shared/FarmerHome.jsx`):
- **Bugünün havası:** büyük sıcaklık, tek cümle ("Açık hava · gece -3°"), don/yağmur için sade uyarı ("Bugün ilaç ve gübre atmayın, yağmur yıkar."), 5 günlük küçük şerit. Birden fazla arazi varsa üstte arazi seçilir.
- **Dikkat edin:** en önemli 3 uyarı, gerekiyorsa "Aç" düğmesiyle.
- **Ne yapmak istiyorsunuz?** büyük düğmeler: Yaptığım işi kaydet, Mühendisime yaz, Hastalık mı var?, Reçetelerim, Arazilerim, Hava durumu, Hal fiyatları, Diğer.
  - *Yaptığım işi kaydet* sayfadan çıkmadan 3 adımda kayıt alır: arazi → ne yaptınız → ne zaman (Bugün/Dün).
  - *Mühendisime yaz* bağlı mühendise doğrudan mesaj gönderir; bağlı mühendis yoksa mühendis bulmaya yönlendirir.
- **Yapmanız gerekenler** (uygulanacak reçeteler), **Arazilerim** (her arazide bugünkü hava ve "İş kaydet") ve **Hal fiyatları**.
- Yan menü sadeleşti: Ana sayfa, Arazilerim, Mesajlar, Reçetelerim, Hastalık sor, Hava durumu; geri kalanlar "Diğer" başlığı altında.

## Dil desteği (Türkçe, İngilizce, Almanca)

> **Şu an kapalı:** arayüz yalnızca Türkçe. Altyapı ve sözlükler duruyor; açmak için `frontend/src/i18n/core.js` içinde `I18N_ENABLED = true` yapmak yeterli.

- Varsayılan dil Türkçe. Giriş ekranının sağ üstünde, menünün altında (mobilde üst çubukta) ve Profil sayfasında **TR / EN / DE** seçicisi var.
- Seçim kullanıcıya kaydedilir: `PUT /api/v1/users/me/language` (`tr`, `en`, `de`). Kullanıcı başka cihazdan girdiğinde kendi dili açılır (`Users.Language`, migration `UserLanguage`).
- Çeviriler `frontend/src/i18n/en.json` ve `de.json` içinde; anahtar Türkçe metnin kendisi. JSX'teki metinler ve `placeholder`, `title`, `aria-label` gibi öznitelikler özel JSX çalışma zamanıyla (`src/i18n/jsx-runtime.js`) otomatik çevrilir, bileşenlere `t()` eklemek gerekmez. `{0}` içeren anahtarlar kalıp olarak eşleşir ("{0} okunmamış mesaj").
- Yeni bir metin eklediğinizde iki sözlüğe aynı Türkçe anahtarla satır eklemeniz yeterli; çevirisi olmayan metin Türkçe görünür.
- Tarih ve sayı biçimleri seçilen dile göre (tr-TR, en-GB, de-DE).
- Bilinçli sınırlar: kullanıcıların yazdığı içerik (arazi adları, mesajlar, forum, uyarılar, reçete notları), ürün/hastalık kütüphanesi kayıtları ve hal ürün adları girildiği gibi kalır. Seçim kutularındaki değerler (ör. ürün "Buğday") veritabanına Türkçe kaydedilir, yalnızca görünen ad çevrilir.

## Render'da yayın

`render.yaml` API'yi (Docker), web sitesini (statik) ve PostgreSQL'i birlikte kurar. Adım adım anlatım ve ücretsiz plan sınırları: [docs/RENDER.md](docs/RENDER.md).

## Prototipteki bilinçli sınırlar (Faz 2)
- **AI analizi demo:** `DemoDiseaseAnalyzer` fotoğrafı işlemez; ürün + belirti metnini hastalık rehberiyle eşleştirir ve sonuçta "Demo analiz" etiketi görünür. Gerçek görsel modele geçmek için `IDiseaseAnalyzer` uygulayan yeni bir sınıf yazıp `BusinessServiceRegistration` içinde kaydı değiştirmek yeterli.
- **Hava durumu:** Open-Meteo'ya ulaşılamazsa servis açıkça "Örnek veri" etiketli veri döner (uygulama çökmez).
- Sesli soru, çevrimdışı (PWA) kuyruk, kapalı uygulamaya push bildirimi (service worker) ve SMS ile telefon doğrulama yok. Mühendis diploması yüklenir ama elle onay akışı yok.
- Fotoğraflar sunucu diskine (`wwwroot/uploads`) kaydedilir; üretimde nesne depolamaya taşınmalı.
- Üretim öncesi: JWT anahtarını ortam değişkeninden verin, `Demo:Enabled=false` yapın.

## Backend'siz önizleme
`cd frontend && npm run build:demo` tek bir `dist-demo/index.html` üretir. Bu sürüm API yerine tarayıcıda çalışan sahte bir katman (`src/api/mock.js`) kullanır, verileri tarayıcıda tutar. Sadece tanıtım içindir.
