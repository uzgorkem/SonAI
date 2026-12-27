# SonAI'yi Render'da yayına alma

Depodaki `render.yaml` dosyası üç parçayı birlikte kurar:

| Parça | Render adı | Ne işe yarar |
|---|---|---|
| PostgreSQL | `sonai-db` | Veritabanı (Frankfurt) |
| API (.NET 8, Docker) | `sonai-api` | Sunucu, canlı sohbet (SignalR), demo verisi |
| Web (statik site) | `sonai-web` | Kullanıcıların açtığı uygulama |

> Render hesap başına yalnızca **bir ücretsiz PostgreSQL**'e izin verir. Hesabında zaten bir ücretsiz veritabanı varsa kurulum "cannot have more than one active free tier database" hatası verir. Çözüm: yeni bir Render hesabı aç ya da eski ücretsiz veritabanını sil.

## Adımlar (yaklaşık 10 dk + derleme bekleme süresi)

1. https://dashboard.render.com adresinde GitHub hesabınla giriş yap.
2. Sağ üstte **New → Blueprint**'e tıkla.
3. **uzgorkem/SonAI** deposunu seç. Render GitHub erişimi isterse izin ver.
   - Dal: `main`. PR birleştirilmediyse `kayit-harita` dalını seç.
4. Render `render.yaml` dosyasını okuyup üç parçayı listeler. Blueprint'e bir ad ver (ör. `sonai`) ve **Deploy Blueprint**'e tıkla.
5. Bekle. İlk API derlemesi 5–10 dk sürer. Web sitesi 2–3 dk sürer.
6. Bittiğinde **sonai-web** servisine gir ve üstteki adresi aç (ör. `https://sonai-web.onrender.com`).
   - Demo hesaplarıyla tek tıkla giriş yapılabilir.

### Adresler farklı çıkarsa

Ad dolu olduğunda Render adın sonuna ek koyar (ör. `sonai-api-x7k2.onrender.com`). Böyle olursa:

- **sonai-api → Environment**: `CORS_ORIGINS` değerini web sitesinin gerçek adresi yap, kaydet.
- **sonai-web → Environment**: `VITE_API_URL` değerini API'nin gerçek adresi yap, kaydet. Ardından **Manual Deploy → Clear build cache & deploy** çalıştır.

Belirti: giriş ekranında "sunucuya ulaşılamadı" ya da tarayıcı konsolunda CORS hatası.

## API "Failed to connect to 127.0.0.1:5432" ya da "DATABASE_URL ayarlı değil" hatası veriyorsa

API veritabanı adresini bilmiyor demektir. Şunları yap:

1. Render'da veritabanına gir (**sonai-db** ya da kullandığın başka bir veritabanı).
2. **Connections** bölümünden **Internal Database URL**'i kopyala.
   - Neon kullanıyorsan oradaki `postgresql://...` adresini kopyala.
3. **sonai-api → Environment**'a gir. `DATABASE_URL` satırına bu adresi yapıştır (satır yoksa **Add Environment Variable** ile ekle) ve **Save Changes**'e bas.
4. Render API'yi kendiliğinden yeniden başlatır. Başlamazsa **Manual Deploy → Deploy latest commit**'e bas.

## Bilinmesi gerekenler (ücretsiz plan)

- **Uyuma:** API 15 dk kimse kullanmazsa uyur. Sonraki ilk açılış yaklaşık 1 dk sürer.
  - Starter plan (aylık ~7 $) bunu kaldırır.
- **Veritabanı süresi:** Ücretsiz PostgreSQL 30 gün sonra sona erer.
  - Kalıcı kullanım için `sonai-db` planını `basic-256mb` yap.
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

- `DB_SCHEMA` (varsayılan `sonai`): SonAI tabloları bu şemada oluşturulur. Böylece veritabanı başka bir uygulamayla paylaşılsa bile tablolar karışmaz.

- API, Render'ın verdiği `PORT` ve `DATABASE_URL` (postgresql://…) değişkenlerini okur (`Program.cs`).
- `CORS_ORIGINS` virgülle ayrılmış adres listesidir. `https://` yazılmazsa eklenir.
- `VITE_API_URL` derleme anında web sitesine gömülür. Değiştirdikten sonra yeniden derlemek gerekir.
- Uygulama HashRouter kullanır (`#/...`). Bu yüzden statik sitede ek yönlendirme kuralı gerekmez.
- Canlı sohbet (SignalR, WebSocket) Render'da ek ayar gerektirmez.

## Tarla sağlığı (uydu) bağlantısı

Uydu verisi Copernicus Data Space'teki Sentinel Hub API'sinden (ücretsiz katman) iki günde bir kontrol edilir, yeni çekim varsa kaydedilir.
Bilgiler girilmeden önce sayfa demo modunda "Örnek veri" gösterir; demo kapalıysa "veri bekleniyor" der.

1. https://dataspace.copernicus.eu adresinden ücretsiz hesap aç ve e-postanı doğrula.
2. https://shapps.dataspace.copernicus.eu/dashboard/#/account/settings adresine aynı hesapla gir.
3. **User Settings** sekmesinde **OAuth clients → Create**. Ad ver (ör. `sonai`), süre olarak **Never expire** seç, SPA kutusunu **işaretleme**, **Create**.
4. Açılan pencerede **Client ID** ve **Client secret**'ı kopyala. Secret bir daha gösterilmez.
5. Render'da **sonai-api → Environment**'a gir:
   - `Satellite__ClientId` = Client ID
   - `Satellite__ClientSecret` = Client secret
   - **Save Changes**.

Notlar:
- Açma/kapama: `Satellite__Enabled` = `false` yapılırsa Tarla sağlığı bağlantıları gizlenir, uyduya istek atılmaz.
- Güncelleme: sunucu her 6 saatte bir, son kontrolünden 2 gün geçmiş (`Satellite__RefreshDays`) arazileri günceller. Ücretsiz planda sunucu uyuyabildiği
  için kaçan güncellemeler sunucu uyanınca tamamlanır. Bir arazi ilk kez açıldığında verisi hemen çekilir.
- Birleşik görüntü: son 3 çekim (en fazla 20 gün) bulutsuz oranına ve tarihine göre ağırlıklandırılır; kural `SatelliteComposite.cs` içinde.
  Çekimler 90 gün saklanır (`Satellite__KeepScenesDays`).
- Kota: arazi başına ayda en fazla ~45 istek (15 istatistik, kalanı yeni çekimlerin görüntüleri). Copernicus panelinden kullanımı izleyin;
  arazi sayısı 200'ü geçerse `Satellite__RefreshDays` değerini büyütün.
- Copernicus'a ulaşılamazsa sayfa son kaydedilen veriyi gösterir; uygulamanın geri kalanı etkilenmez. ~1 gün sonra yeniden denenir.
- Veriler yeni tablolarda tutulur (`FieldSatelliteObservation`, `FieldSatelliteScene`, `FieldSatelliteState`); var olan tablolara dokunulmaz.
