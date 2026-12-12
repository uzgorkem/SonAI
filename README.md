# SonAI · Akıllı Tarım ve Saha Danışmanlığı (Prototip)

Çiftçiler ve ziraat mühendisi için mobil öncelikli, yüksek kontrastlı web uygulaması.

- **Backend:** ASP.NET Core 8 Web API, N katmanlı mimari, EF Core + PostgreSQL, JWT (Farmer / Engineer rolleri), Swagger
- **Frontend:** React (Vite) + Tailwind CSS + Lucide + react-leaflet + Recharts. Sadece API'yi kullanır, istenirse tamamen değiştirilebilir.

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
E-posta ile giriş için tüm demo kullanıcıların şifresi `Demo123!` (ör. `mehmet@sonai.app`, `muhendis@sonai.app`).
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
| Diğer | `POST /auth/login`, `POST /auth/demo-login`, `GET /dashboard`, `GET /users/farmers`, `POST /uploads` |

## Prototipteki bilinçli sınırlar (Faz 2)
- **AI analizi demo:** `DemoDiseaseAnalyzer` fotoğrafı işlemez; ürün + belirti metnini hastalık rehberiyle eşleştirir ve sonuçta "Demo analiz" etiketi görünür. Gerçek görsel modele geçmek için `IDiseaseAnalyzer` uygulayan yeni bir sınıf yazıp `BusinessServiceRegistration` içinde kaydı değiştirmek yeterli.
- **Hava durumu:** Open-Meteo'ya ulaşılamazsa servis açıkça "Örnek veri" etiketli veri döner (uygulama çökmez).
- Poligon çizimi, sesli soru, çevrimdışı (PWA) kuyruk, bildirimler, kayıt ekranı arayüzü yok.
- Fotoğraflar sunucu diskine (`wwwroot/uploads`) kaydedilir; üretimde nesne depolamaya taşınmalı.
- Üretim öncesi: JWT anahtarını ortam değişkeninden verin, `Demo:Enabled=false` yapın.

## Backend'siz önizleme
`cd frontend && npm run build:demo` tek bir `dist-demo/index.html` üretir. Bu sürüm API yerine tarayıcıda çalışan sahte bir katman (`src/api/mock.js`) kullanır, verileri tarayıcıda tutar. Sadece tanıtım içindir.
