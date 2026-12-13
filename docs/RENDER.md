# SonAI'yi Render'da yayına alma

Depodaki `render.yaml` dosyası iki servisi kurar. Veritabanını sen seçersin, çünkü Render hesap başına yalnızca bir ücretsiz PostgreSQL'e izin verir:

| Parça | Render adı | Ne işe yarar |
|---|---|---|
| API (.NET 8, Docker) | `sonai-api` | Sunucu, canlı sohbet (SignalR), demo verisi |
| Web (statik site) | `sonai-web` | Kullanıcıların açtığı uygulama |

## 0. Veritabanı adresini hazırla

Üç yoldan birini seç:

- **A) Neon (ücretsiz, süresiz):**
  1. https://neon.tech adresinde GitHub ile kaydol.
  2. Yeni proje aç. Bölge olarak Frankfurt'u (AWS eu-central-1) seç.
  3. **Connect** penceresindeki `postgresql://...` adresini kopyala.
- **B) Render'daki eski ücretsiz veritabanını sil (kullanmıyorsan):**
  1. Eski veritabanını sil.
  2. **New → PostgreSQL** ile `sonai-db` aç: Free plan, bölge Frankfurt.
  3. **Internal Database URL**'i kopyala.
- **C) Ücretli Render PostgreSQL (Basic, aylık ~6 $):**
  1. **New → PostgreSQL** ile aç.
  2. **Internal Database URL**'i kopyala.

Eski veritabanını başka bir uygulama kullanıyorsa onu SonAI için paylaşma. Tablo adları çakışabilir.

## Adımlar (yaklaşık 10 dk + derleme bekleme süresi)

1. https://dashboard.render.com adresinde GitHub hesabınla giriş yap.
2. Sağ üstte **New → Blueprint**'e tıkla.
3. **uzgorkem/SonAI** deposunu seç. Render GitHub erişimi isterse izin ver.
   - Dal: `main`. PR birleştirilmediyse `kayit-harita` dalını seç.
4. Render `render.yaml` dosyasını okuyup üç parçayı listeler. Blueprint'e bir ad ver (ör. `sonai`). **DATABASE_URL** sorulunca 0. adımda kopyaladığın adresi yapıştır. Sonra **Deploy Blueprint**'e tıkla.
5. Bekle. İlk API derlemesi 5–10 dk sürer. Web sitesi 2–3 dk sürer.
6. Bittiğinde **sonai-web** servisine gir ve üstteki adresi aç (ör. `https://sonai-web.onrender.com`).
   - Demo hesaplarıyla tek tıkla giriş yapılabilir.

### Adresler farklı çıkarsa

Ad dolu olduğunda Render adın sonuna ek koyar (ör. `sonai-api-x7k2.onrender.com`). Böyle olursa:

- **sonai-api → Environment**: `CORS_ORIGINS` değerini web sitesinin gerçek adresi yap, kaydet.
- **sonai-web → Environment**: `VITE_API_URL` değerini API'nin gerçek adresi yap, kaydet. Ardından **Manual Deploy → Clear build cache & deploy** çalıştır.

Belirti: giriş ekranında "sunucuya ulaşılamadı" ya da tarayıcı konsolunda CORS hatası.

## Bilinmesi gerekenler (ücretsiz plan)

- **Uyuma:** API 15 dk kimse kullanmazsa uyur. Sonraki ilk açılış yaklaşık 1 dk sürer.
  - Starter plan (aylık ~7 $) bunu kaldırır.
- **Veritabanı süresi:** Render'ın ücretsiz PostgreSQL'i 30 gün sonra sona erer. Neon'un ücretsiz planında böyle bir süre yok.
- **Dosyalar kalıcı değil:** Yüklenen fotoğraflar ve diploma dosyaları sunucu yeniden başlayınca silinir.
  - Kalıcı olması için ücretli plan + Render Disk gerekir. Disk şu yollara bağlanır:
    - `/app/wwwroot/uploads`
    - `/app/App_Data`
- **Demo modu açık:** Tek tıkla demo girişleri ve rol değiştirme herkese açık. Bu sürüm yalnızca tanıtım içindir, gerçek veri girmeyin.
  - Gerçek kullanıma geçerken `sonai-api → Environment` altında:
    - `Demo__Enabled` = `false`
    - `Demo__Seed` = `false`
- **JWT anahtarı:** Render rastgele üretir (`TokenOptions__SecurityKey`). Elle bir şey girmen gerekmez.
- **Veritabanı tabloları:** Açılışta kendiliğinden oluşur (migration). Demo verisi de otomatik yüklenir.

## Teknik notlar

- API, Render'ın verdiği `PORT` değişkenini ve senin girdiğin `DATABASE_URL` (postgresql://…, `?sslmode=...` kısmı yok sayılır, SSL otomatik) değişkenlerini okur (`Program.cs`).
- `CORS_ORIGINS` virgülle ayrılmış adres listesidir. `https://` yazılmazsa eklenir.
- `VITE_API_URL` derleme anında web sitesine gömülür. Değiştirdikten sonra yeniden derlemek gerekir.
- Uygulama HashRouter kullanır (`#/...`). Bu yüzden statik sitede ek yönlendirme kuralı gerekmez.
- Canlı sohbet (SignalR, WebSocket) Render'da ek ayar gerektirmez.
