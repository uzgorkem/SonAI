# SonAI mobil (Android, sonra iPhone)

React Native + Expo ile yazıldı. Web uygulamasıyla **aynı API'yi** (`/api/v1`) kullanır; arka uçta değişiklik gerekmez.

## Telefonda denemek (Expo Go, 5 dakika)

1. Android telefona Play Store'dan **Expo Go** uygulamasını kurun.
2. Bilgisayarda (Node.js 20+ kurulu olmalı):
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
3. Ekranda çıkan **QR kodunu** Expo Go ile okutun. Uygulama telefonda açılır; kodda yaptığınız her değişiklik anında telefona yansır.
   - Telefon ve bilgisayar aynı Wi-Fi'de olmalı. Değilse `npx expo start --tunnel` kullanın.

## Giriş ve sunucu

- Varsayılan sunucu: `https://sonai-api.onrender.com` (`app.json` → `extra.apiUrl`).
- Giriş ekranında **Çiftçi olarak dene** şifresiz demo hesabıyla girer (sunucuda `Demo:Enabled` açık olmalı).
- Sunucu yoksa ya da uykudaysa **İnternetsiz örnek verilerle aç** düğmesi çıkar: web uygulamasının örnek veri katmanı (`src/demo`) telefonda çalışır, hiçbir şey sunucuya gitmez.
- Giriş ekranının altındaki **Değiştir** (ya da Diğer → Sunucu ayarı) ile başka bir API adresi verilebilir. Bilgisayarınızda çalışan API için `http://192.168.x.x:5080` yazın (telefon aynı ağda olmalı).

## Ekranlar (çiftçi)

| Sekme / ekran | Ne yapar | API |
|---|---|---|
| Ana sayfa | Dikkat edilecekler (don, kritik uyarı, reçete son günü, geciken iş), bugünün havası + 5 gün, büyük işlem düğmeleri, yapılacak reçeteler, yaklaşan işler, araziler | `/fields`, `/weather/field/{id}`, `/alerts`, `/prescriptions`, `/calendar` |
| Arazilerim, arazi sayfası | Arazi kartları, bugünkü hava ve uyarılar, iş geçmişi (düzenle / sil), mühendis onayı ve notu | `/fields`, `/fields/{id}/activities` |
| Yaptığım işi kaydet | Arazi → ne yaptınız → ürün (katalogdan öneri) ve miktar → bugün/dün/başka gün → not ve fotoğraf (kamera ya da galeri) | `POST /fields/{id}/activities`, `PUT /fields/activities/{id}`, `/products`, `/uploads` |
| Takvim | Hatırlatıcılar, reçete son günleri, destek/hibe ve sigorta tarihleri; "Yaptım" (arazili işte geçmişe de yazar), silme, hatırlatıcı ekleme | `/calendar`, `/calendar/reminders` |
| Mesajlar, sohbet | Mühendislerle sohbet, okundu tikleri, okunmamış rozeti, paylaşılan arazi/reçete kartları | `/chat/...` |
| Reçetelerim | Uygulanacak ve geçmiş reçeteler, ürün ve doz, son gün, hasat bekleme süresi | `/prescriptions` |
| Hava durumu | Arazi seçimi, uyarılar (don, rüzgar, yağış, ilaçlama saatleri), 7 günlük tahmin | `/weather/field/{id}` |
| Diğer | Hesap bilgisi, web sitesini açma, sunucu ayarı, çıkış | |

Şimdilik web sitesinde kalanlar: arazi sınırı çizme (harita), reçete uygulama bildirimi (GPS), mühendis ekranları, forum, destek/sigorta ayrıntıları, hesaplayıcılar, AI teşhis.

## Mağazaya hazırlık (APK / Play Store)

Expo'nun bulut derleme servisi (EAS) ile, bilgisayarda Android Studio gerekmeden:
```bash
npx eas-cli@latest login                                  # ücretsiz Expo hesabı
npx eas-cli@latest build -p android --profile preview      # telefona doğrudan kurulabilen .apk
npx eas-cli@latest build -p android --profile production   # Play Store için .aab
```
iPhone sürümü aynı koddan `-p ios` ile derlenir (Apple geliştirici hesabı gerekir).

## Kod yapısı

```
src/app/            Ekranlar (Expo Router: her dosya bir sayfa)
  (tabs)/           Alt menü: Ana sayfa, Arazilerim, Takvim, Mesajlar, Diğer
src/api/            client.js (HTTP, jeton, sunucu/demo seçimi), services.js (web ile aynı uç noktalar)
src/context/        Oturum ve okunmamış mesaj sayısı
src/components/     Ortak arayüz parçaları ve renkler
src/demo/           Web'in örnek veri katmanının kopyası (internetsiz mod)
src/lib/            Tarih, hava, sabitler
```
Oturum jetonu telefonun güvenli deposunda (`expo-secure-store`) tutulur.
