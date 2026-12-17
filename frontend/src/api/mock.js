// Sunucusuz demo modu: .NET API ile aynı uç noktaları ve yanıt biçimini tarayıcıda taklit eder.
// Sadece önizleme içindir (VITE_DEMO=1). Gerçek kurulumda istekler backend'e gider.

import { prescriptionRoutes, seedPrescriptions } from './mockPrescriptions'
import { libraryRoutes, upgradeDb } from './mockLibrary'
import { chatRoutes, seedChat } from './mockChat'
import { socialRoutes, seedSocial } from './mockSocial'
import { areaM2 } from '../lib/geo'
import { satelliteRoutes } from './mockSatellite'
import { planningRoutes, seedPlanning } from './mockPlanning'

const KEY = 'sonai.demo.v1'
const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }
const h = (n) => new Date(Date.now() + n * 3600e3).toISOString()

function seed() {
  const U = (id, fullName, email, role, district, village, phone) => ({ id, fullName, email, role, district, village, phone, city: 'Ankara' })
  const users = [
    U(1, 'Zir. Müh. Ayşe Demir', 'muhendis@sonai.app', 'Engineer', 'Polatlı', 'Merkez', '0532 000 00 01'),
    U(2, 'Mehmet Yılmaz', 'mehmet@sonai.app', 'Farmer', 'Polatlı', 'Yassıhüyük', '0532 111 11 11'),
    U(3, 'Hasan Kaya', 'hasan@sonai.app', 'Farmer', 'Haymana', 'Oyaca', '0533 222 22 22'),
    U(4, 'Fatma Arslan', 'fatma@sonai.app', 'Farmer', 'Beypazarı', 'Karaşar', '0534 333 33 33'),
    U(5, 'Ali Çelik', 'ali@sonai.app', 'Farmer', 'Ayaş', 'Bayram', '0535 444 44 44'),
    U(6, 'Emine Şahin', 'emine@sonai.app', 'Farmer', 'Çubuk', 'Esenboğa', '0536 555 55 55'),
  ]
  const F = (id, userId, name, village, crop, ago, areaDecare, irrigationType, latitude, longitude, note = null) =>
    ({ id, userId, name, village, crop, plantingDate: d(-ago), areaDecare, irrigationType, latitude, longitude, note })
  const fields = [
    F(1, 2, 'Yassıhüyük Tarla', 'Yassıhüyük', 'Buğday', 70, 85, 'Kuru', 39.6262, 32.0581, 'Kıraç arazi, geçen yıl nohut ekiliydi.'),
    F(2, 2, 'Dere Kenarı', 'Polatlı', 'Mısır', 200, 32, 'Pivot', 39.5845, 32.1612),
    F(3, 3, 'Oyaca Üst Tarla', 'Oyaca', 'Buğday', 65, 120, 'Kuru', 39.461, 32.495),
    F(4, 4, 'Karaşar Seralar', 'Karaşar', 'Domates', 40, 6, 'Damla', 40.1692, 31.9201, 'Örtüaltı, 2 tünel sera.'),
    F(5, 4, 'Ceviz Bahçesi', 'Beypazarı', 'Ceviz', 2200, 14, 'Damla', 40.1601, 31.948),
    F(6, 5, 'Bayram Köyü Bahçe', 'Bayram', 'Elma', 1800, 18, 'Damla', 40.0201, 32.3459, 'Granny Smith ve Starking.'),
    F(7, 6, 'Esenboğa Tarla', 'Esenboğa', 'Nohut', 60, 40, 'Kuru', 40.115, 32.995),
  ]
  let aid = 0
  const A = (fieldId, type, ago, product, dose, note) => ({ id: ++aid, fieldId, type, date: d(-ago), product, dose, note, photoUrl: null, createdAt: d(-ago) + 'T09:00:00Z' })
  const activities = [
    A(1, 'Ekim', 70, 'Bezostaja-1 tohum', '22 kg/da', 'Mibzerle ekildi.'), A(1, 'Gubreleme', 70, 'DAP (18-46-0)', '15 kg/da', 'Taban gübresi ekimle birlikte.'),
    A(1, 'Gubreleme', 10, 'Üre (%46)', '10 kg/da', 'Kardeşlenme öncesi üst gübre.'), A(2, 'Hasat', 25, null, null, 'Dekara 1.350 kg verim.'),
    A(3, 'Ekim', 65, 'Esperia tohum', '20 kg/da', null), A(3, 'Ilaclama', 14, 'Herbisit (2,4-D)', '100 ml/da', 'Geniş yapraklı yabancı ot.'),
    A(4, 'Ekim', 40, 'Domates fidesi', '2.200 adet/da', 'Fide dikimi.'), A(4, 'Sulama', 3, null, 'Damla 45 dk', null),
    A(4, 'Ilaclama', 7, 'Bakırlı preparat', 'Etiket dozunda', 'Mildiyöye karşı koruyucu.'), A(5, 'Budama', 20, null, null, 'Kuru dallar alındı.'),
    A(6, 'Budama', 12, null, null, 'Kış budaması başladı.'), A(6, 'Hasat', 50, null, null, 'Dekara 3,2 ton.'), A(7, 'Capalama', 30, null, null, null),
  ]
  // Örnek mühendis geri bildirimi
  Object.assign(activities[2], { quantity: 10, unit: 'kg/dekar', dose: null, reviewStatus: 'Onaylandi', engineerNote: 'Doz uygun. Yağıştan önce atmanız iyi olmuş.', reviewerName: 'Zir. Müh. Ayşe Demir', reviewedAt: d(-9) + 'T12:00:00Z' })
  Object.assign(activities[5], { reviewStatus: 'Goruldu', reviewerName: 'Zir. Müh. Ayşe Demir', reviewedAt: d(-13) + 'T12:00:00Z' })
  const alerts = [
    { id: 1, createdById: 1, title: 'Süne erken uyarısı', message: 'Kışlaklardan ova inişine hazırlık dönemi. Buğday ekili arazilerde mart başından itibaren kontrol yapınız, yoğunluk eşiği aşılırsa mühendise bildiriniz.', crop: 'Buğday', district: null, severity: 'Uyari', validUntil: d(30), createdAt: h(-30) },
    { id: 2, createdById: 1, title: 'Don riski: gece sıcaklıkları -6°C', message: 'Önümüzdeki günlerde gece sıcaklıkları sıfırın altına inecek. Sera havalandırmalarını kapatın, damla sulama hatlarını boşaltın.', crop: null, district: null, severity: 'Kritik', validUntil: d(7), createdAt: h(-10) },
    { id: 3, createdById: 1, title: 'Domates mildiyösü riski', message: 'Seralarda yüksek nem ve 15-22°C sıcaklık mildiyöyü artırır. Havalandırmayı artırın, alt yaprakları kontrol edin.', crop: 'Domates', district: 'Beypazarı', severity: 'Uyari', validUntil: d(14), createdAt: h(-5) },
  ]
  let gid = 0
  const G = (crop, name, kind, symptoms, riskPeriod, control) => ({ id: ++gid, crop, name, kind, symptoms, riskPeriod, control })
  const guide = [
    G('Buğday', 'Süne', 'Zararli', 'Emgi yapılan başaklarda beyazlaşma, danede buruşma ve kalite kaybı.', 'Mart-Haziran (kışlaktan iniş, ergin ve nimf dönemi)', 'Eşik değer aşılırsa mücadele; doğal düşmanları (yumurta parazitoitleri) koruyun. Hasadı geciktirmeyin.'),
    G('Buğday', 'Sarı pas', 'Hastalik', 'Yapraklarda damarlar boyunca sıra halinde sarı püstüller.', 'Nisan-Mayıs, serin ve nemli havalar', 'Dayanıklı çeşit kullanın, aşırı azottan kaçının, ilk belirtide mühendise danışın.'),
    G('Buğday', 'Kök ve kökboğazı çürüklüğü', 'Hastalik', 'Ocaklarda sararma, kökboğazında kahverengileşme, akbaşak.', 'Kardeşlenme - başaklanma', 'Ekim nöbeti uygulayın, tohum ilaçlaması yapın, sık ekimden kaçının.'),
    G('Mısır', 'Mısır koçan kurdu', 'Zararli', 'Koçanda ve gövdede delikler, tepe püskülünde kırılma.', 'Haziran-Ağustos', 'Feromon tuzaklarla takip, hasat artıklarını toprağa gömün.'),
    G('Elma', 'Elma içkurdu', 'Zararli', 'Meyvede giriş deliği ve talaş benzeri pislik, erken meyve dökümü.', 'Mayıs-Eylül (çiçek sonrası)', 'Feromon tuzakla uçuş takibi, kurtlu meyveleri toplayın, tahmin-uyarı sistemine göre uygulama.'),
    G('Elma', 'Karaleke', 'Hastalik', 'Yaprak ve meyvede zeytin yeşili-siyah kadifemsi lekeler, meyvede çatlama.', 'Nisan-Haziran yağışlı dönemler', 'Dökülen yaprakları toplayın, budama ile havalanmayı artırın, yağış sonrası koruyucu uygulama.'),
    G('Elma', 'Ateş yanıklığı', 'Hastalik', 'Çiçek ve sürgünlerde yanmış görünüm, sürgün ucunda çoban değneği kıvrımı.', 'Çiçeklenme, ılık ve nemli havalar', 'Hastalıklı dalları 30 cm sağlamdan kesin, aletleri dezenfekte edin, bakırlı preparat.'),
    G('Domates', 'Domates mildiyösü', 'Hastalik', 'Yaprakta yağlı görünümlü lekeler, alt yüzde beyaz küf, meyvede kahverengi sert lekeler.', 'Serin-nemli dönemler, sera içi yüksek nem', 'Havalandırma, damla sulama, hastalıklı bitkileri uzaklaştırma, koruyucu bakırlı uygulama.'),
    G('Domates', 'Erken yanıklık', 'Hastalik', 'Alt yapraklarda iç içe halkalı kahverengi lekeler.', 'Sıcak ve nemli dönemler', 'Ekim nöbeti, alt yaprakların temizlenmesi, dengeli gübreleme.'),
    G('Domates', 'Domates güvesi (Tuta absoluta)', 'Zararli', 'Yaprakta galeriler, meyvede delikler.', 'Tüm sezon, özellikle seralarda', 'Feromon ve ışık tuzakları, böcek tülü, hasat sonu bitki artıklarını imha.'),
    G('Ceviz', 'Ceviz yaprak lekesi (Antraknoz)', 'Hastalik', 'Yaprakta yuvarlak kahverengi lekeler, erken yaprak dökümü.', 'İlkbahar yağışlı dönem', 'Dökülen yaprakları toplayın, koruyucu bakırlı uygulama.'),
    G('Ceviz', 'Ceviz içkurdu', 'Zararli', 'Meyvede delik, içte kurt pisliği, erken döküm.', 'Mayıs-Ağustos', 'Feromon tuzakla takip, dökülen meyveleri toplayın.'),
    G('Nohut', 'Nohut antraknozu', 'Hastalik', 'Gövde ve yapraklarda koyu kenarlı lekeler, bitkide kuruma.', 'Nisan-Haziran, serin yağışlı', 'Dayanıklı çeşit, sertifikalı ve ilaçlı tohum, ekim nöbeti.'),
  ]
  const analyses = [{
    id: 1, userId: 4, fieldId: 4, crop: 'Domates', symptoms: 'Yapraklarda kahverengi, iç içe halkalı lekeler var. Alt yapraklardan başladı.', photoUrl: null,
    topDiagnosis: 'Erken yanıklık (Alternaria solani)', confidence: 0.78, provider: 'demo', createdAt: h(-6),
    candidates: [
      { name: 'Erken yanıklık (Alternaria solani)', kind: 'Hastalık', confidence: 0.78, description: 'Alt yapraklarda iç içe halkalı kahverengi lekeler.', firstSteps: ['Hastalıklı alt yaprakları toplayıp imha edin.', 'Yaprak ıslanmasını azaltın, sulamayı sabah yapın.', 'Mühendis önerisiyle ruhsatlı fungisit uygulayın.'] },
      { name: 'Domates mildiyösü (Phytophthora infestans)', kind: 'Hastalık', confidence: 0.15, description: 'Yağlı görünümlü, hızla büyüyen lekeler.', firstSteps: ['Sera havalandırmasını artırın.'] },
      { name: 'Besin eksikliği (Magnezyum)', kind: 'Fizyolojik', confidence: 0.07, description: 'Damar arası sararma.', firstSteps: ['Toprak/yaprak analizi yaptırın.'] },
    ],
  }]
  const questions = [
    { id: 1, userId: 4, fieldId: 4, aiAnalysisId: 1, title: 'Domates yapraklarında halkalı leke', body: 'Yapay zeka erken yanıklık dedi. Hangi ilacı kullanmalıyım, hasada 3 hafta var.', photoUrl: null, status: 'Bekliyor', answer: null, answeredById: null, answeredAt: null, createdAt: h(-5) },
    { id: 2, userId: 2, fieldId: 1, aiAnalysisId: null, title: 'Üst gübre zamanı', body: 'Buğday 3-4 yapraklı. Üreyi şimdi mi atayım yoksa şubatı mı bekleyeyim?', photoUrl: null, status: 'Yanitlandi', answer: 'Kardeşlenme başlangıcında (şubat sonu - mart başı) toprak tavdayken dekara 8-10 kg üre atın. Şu an don riski var, bekleyin.', answeredById: 1, answeredAt: h(-24), createdAt: h(-48) },
    { id: 3, userId: 5, fieldId: 6, aiAnalysisId: null, title: 'Elmada kış budaması', body: 'Kış budamasına başladım, budama yaralarına macun sürmem gerekiyor mu?', photoUrl: null, status: 'Bekliyor', answer: null, answeredById: null, answeredAt: null, createdAt: h(-20) },
  ]
  const posts = [
    { id: 1, userId: 3, crop: 'Buğday', district: 'Haymana', content: 'Bu yıl ekimden sonra yağış az oldu, çıkış düzensiz. Sizde durum nasıl?', photoUrl: null, createdAt: h(-24),
      replies: [{ id: 1, userId: 2, content: "Polatlı'da da aynı, geç ekilenler daha kötü.", isEngineerApproved: false, createdAt: h(-20) },
        { id: 2, userId: 1, content: "Düzensiz çıkışta ilkbaharda üst gübreyi 2'ye bölün. Kardeşlenme döneminde azot eksikliği verimi doğrudan düşürür.", isEngineerApproved: true, createdAt: h(-10) }] },
    { id: 2, userId: 4, crop: 'Domates', district: 'Beypazarı', content: 'Serada gece ısıtma için ne kullanıyorsunuz? Soba mı, sıcak hava üfleyici mi?', photoUrl: null, createdAt: h(-8),
      replies: [{ id: 3, userId: 5, content: 'Biz küçük serada soba kullanıyoruz, baca gazına dikkat.', isEngineerApproved: false, createdAt: h(-6) }] },
    { id: 3, userId: 6, crop: 'Nohut', district: 'Çubuk', content: 'Nohutta antraknoz için dayanıklı çeşit önerisi olan var mı?', photoUrl: null, createdAt: h(-3), replies: [] },
  ]
  return { users, fields, activities, alerts, guide, analyses, questions, posts, me: null, seq: 100 }
}

let db
try { db = JSON.parse(localStorage.getItem(KEY)) } catch { db = null }
if (!db) db = seed()
if (!db.products) seedPrescriptions(db, d, h)
upgradeDb(db)
seedChat(db)
seedSocial(db)
seedPlanning(db)
try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* yok */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* kota dolarsa bellekte devam */ } }
const nextId = () => ++db.seq

class HttpErr extends Error { constructor(m, s) { super(m); this.status = s } }
const ok = (data, message = null) => ({ data, success: true, message })
const fail = (message, status = 400) => { throw new HttpErr(message, status) }
const me = () => db.users.find((u) => u.id === db.me) || fail('Oturum yok', 401)
const isEng = () => me().role === 'Engineer'
// Mühendis yalnızca onaylı takipçisi olan çiftçilerin verisini görür (backend: IFarmerAccessService).
const canSee = (ownerId) => ownerId === db.me || (isEng() && (db.follows ?? []).some((l) => l.engineerId === db.me && l.farmerId === ownerId && l.status === 'Onaylandi'))
const user = (id) => db.users.find((u) => u.id === id)
const r2 = (n) => Math.round(n * 100) / 100

const fieldDto = (f) => {
  const acts = db.activities.filter((a) => a.fieldId === f.id)
  const u = user(f.userId)
  return { ...f, farmerName: u.fullName, farmerPhone: u.phone, activityCount: acts.length, lastActivityDate: acts.length ? acts.map((a) => a.date).sort().at(-1) : null, areaM2: Math.round(f.boundary ? areaM2(f.boundary) : f.areaDecare * 1000) }
}
const visibleFields = () => db.fields.filter((f) => canSee(f.userId))
const getField = (id) => visibleFields().find((f) => f.id === +id) || fail('Kayıt bulunamadı.', 404)
const alertDto = (a) => ({ ...a, createdByName: user(a.createdById)?.fullName })
const aiDto = (a) => ({ ...a, farmerName: user(a.userId)?.fullName, fieldName: db.fields.find((f) => f.id === a.fieldId)?.name ?? null })
const qDto = (q) => {
  const f = db.fields.find((x) => x.id === q.fieldId), ai = db.analyses.find((x) => x.id === q.aiAnalysisId)
  return { ...q, farmerName: user(q.userId)?.fullName, fieldName: f?.name ?? null, crop: f?.crop ?? null, aiTopDiagnosis: ai?.topDiagnosis ?? null, aiConfidence: ai?.confidence ?? null, answeredByName: user(q.answeredById)?.fullName ?? null }
}
const postDto = (p) => ({
  ...p, authorName: user(p.userId)?.fullName, authorDistrict: user(p.userId)?.district, hasEngineerAnswer: p.replies.some((r) => r.isEngineerApproved),
  replies: [...p.replies].sort((a, b) => (b.isEngineerApproved - a.isEngineerApproved) || a.createdAt.localeCompare(b.createdAt))
    .map((r) => ({ ...r, authorName: user(r.userId)?.fullName, authorRole: user(r.userId)?.role })),
})
const auth = (u) => { db.me = u.id; persist(); const { password: _p, nationalId, ...rest } = u; return ok({ token: `demo-${u.id}`, expiresAt: h(12), user: { ...rest, nationalIdMasked: nationalId ? `${nationalId.slice(0, 3)}******${nationalId.slice(-2)}` : null, hasDiploma: !!u.diploma, language: u.language ?? 'tr' } }) }

// --- Hava durumu (demo): koordinata göre tutarlı örnek veri + backend ile aynı uyarı kuralları ---
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
function weather(lat, lon) {
  const r = rng(Math.round(lat * 100) * 31 + Math.round(lon * 100) + new Date().getDate())
  const days = []
  for (let i = -14; i < 7; i++) {
    const max = Math.round((6 + 4 * Math.sin(i / 3) + r() * 3) * 10) / 10
    const min = Math.round((max - 7 - r() * 4) * 10) / 10
    days.push({ date: d(i), tempMax: max, tempMin: min, precipitation: r() < 0.3 ? Math.round(r() * 140) / 10 : 0, humidityMean: Math.round(55 + r() * 30), windMax: Math.round((8 + r() * 22) * 10) / 10, isForecast: i >= 0 })
  }
  const start = new Date(); start.setMinutes(0, 0, 0)
  const nextHours = Array.from({ length: 48 }, (_, k) => {
    const t = new Date(start.getTime() + k * 3600e3)
    return { time: t.toISOString(), temp: Math.round((2 + 6 * Math.sin(((t.getHours() - 9) / 24) * 2 * Math.PI) + r()) * 10) / 10, humidity: Math.round(60 + r() * 30), precipitation: 0, wind: Math.round((6 + r() * 18) * 10) / 10 }
  })
  const forecast = days.filter((x) => x.isForecast)
  const warnings = []
  const frost = forecast.filter((x) => x.tempMin <= 2)
  if (frost.length) {
    const w = frost.reduce((a, b) => (b.tempMin < a.tempMin ? b : a)); const c = w.tempMin <= 0
    warnings.push({ type: 'frost', level: c ? 'danger' : 'warning', title: c ? 'Don riski' : 'Hafif don ihtimali', message: `${frost.length} gün gece sıcaklığı 2°C altına iniyor. En düşük ${w.tempMin}°C (${w.date.slice(8, 10)}.${w.date.slice(5, 7)}).` })
  }
  const strong = forecast.filter((x) => x.windMax >= 40)
  if (strong.length) warnings.push({ type: 'wind', level: 'danger', title: 'Şiddetli rüzgar', message: `${strong.length} gün rüzgar 40 km/s üzerine çıkıyor. Sera ve örtüleri kontrol edin.` })
  const good = nextHours.slice(0, 24).filter((x) => { const hr = new Date(x.time).getHours(); return x.wind < 15 && x.temp >= 5 && x.temp <= 28 && hr >= 6 && hr <= 20 })
  warnings.push(good.length
    ? { type: 'spray', level: 'ok', title: 'İlaçlamaya uygun saatler var', message: `Önümüzdeki 24 saatte ${good.length} saat uygun (ilk: ${new Date(good[0].time).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}). Rüzgar 15 km/s altında.` }
    : { type: 'spray', level: 'warning', title: 'İlaçlamaya uygun değil', message: 'Önümüzdeki 24 saatte rüzgar, yağış veya sıcaklık ilaçlama için uygun değil (rüzgar sınırı 15 km/s, sıcaklık 5-28°C).' })
  const rain = forecast.filter((x) => x.precipitation >= 10)
  if (rain.length) warnings.push({ type: 'rain', level: 'warning', title: 'Yoğun yağış', message: `${rain.length} gün 10 mm üzeri yağış bekleniyor (en çok ${Math.max(...rain.map((x) => x.precipitation)).toFixed(1).replace('.0', '')} mm). Gübre ve ilaç uygulamasını erteleyin.` })
  return { latitude: lat, longitude: lon, source: 'Demo önizleme (örnek veri)', isDemoData: true, fetchedAt: new Date().toISOString(), past: days.filter((x) => !x.isForecast), forecast, nextHours, warnings }
}

// --- AI demo: backend'deki DemoDiseaseAnalyzer ile aynı yaklaşım ---
const KW = ['leke', 'halka', 'sarı', 'sarar', 'pas', 'püstül', 'delik', 'kurt', 'küf', 'beyaz', 'kuru', 'kahverengi', 'galeri', 'çürü', 'solgun', 'yanık', 'yanmış', 'siyah', 'döküm', 'dökül', 'emgi', 'başak', 'meyve', 'yaprak', 'gövde', 'kök']
function analyze(crop, symptoms) {
  const text = (symptoms || '').toLocaleLowerCase('tr-TR'), keys = KW.filter((k) => text.includes(k))
  const r = rng([...(crop + text)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))
  const list = db.guide.filter((g) => g.crop === crop).map((g) => {
    const gt = (g.symptoms + ' ' + g.name).toLocaleLowerCase('tr-TR')
    return { g, s: 1 + keys.filter((k) => gt.includes(k)).length * 2 + r() * 0.6 }
  }).sort((a, b) => b.s - a.s).slice(0, 3).map(({ g, s }) => ({
    name: g.name, kind: g.kind === 'Hastalik' ? 'Hastalık' : 'Zararlı', s, description: g.symptoms,
    firstSteps: g.control.split(/[,.;]/).map((x) => x.trim()).filter((x) => x.length > 3).slice(0, 4).map((x) => x[0].toLocaleUpperCase('tr-TR') + x.slice(1) + '.'),
  }))
  list.push({ name: 'Besin eksikliği / fizyolojik bozukluk', kind: 'Fizyolojik', s: 0.8, description: 'Sararma veya renk değişimi bazen hastalık değil, besin eksikliği ya da su stresinden kaynaklanır.', firstSteps: ['Toprak ve yaprak analizi yaptırın.', 'Sulama düzenini kontrol edin.'] })
  const tot = list.reduce((a, x) => a + x.s, 0)
  return list.map(({ s, ...x }) => ({ ...x, confidence: r2(s / tot) })).sort((a, b) => b.confidence - a.confidence)
}

const routes = [
  ['GET', /^\/auth\/demo-users$/, () => ok(db.users.filter((u) => u.email?.endsWith('@sonai.app')).sort((a, b) => a.role.localeCompare(b.role) * -1 || a.id - b.id).map(({ password: _p, nationalId: _n, ...u }) => u))],
  ['POST', /^\/auth\/demo-login$/, (_, b) => auth((b.userId ? db.users.find((u) => u.id === b.userId && u.role === b.role) : db.users.find((u) => u.role === b.role)) || fail('Kayıt bulunamadı.', 404))],
  ['PUT', /^\/users\/me\/language$/, (_, b) => { if (!['tr', 'en', 'de'].includes(b.language)) fail('Desteklenmeyen dil.'); user(db.me).language = b.language; persist(); return ok(null, 'Dil kaydedildi.') }],
  ['GET', /^\/users\/farmers$/, () => ok(db.users.filter((u) => u.role === 'Farmer' && canSee(u.id)).map((u) => {
    const fs = db.fields.filter((f) => f.userId === u.id)
    return { ...u, fieldCount: fs.length, totalDecare: fs.reduce((a, f) => a + f.areaDecare, 0), crops: [...new Set(fs.map((f) => f.crop))] }
  }))],
  ['GET', /^\/dashboard$/, () => {
    const eng = isEng(), fs = visibleFields(), ids = fs.map((f) => f.id)
    const acts = db.activities.filter((a) => ids.includes(a.fieldId)), qs = db.questions.filter((q) => eng || q.userId === db.me)
    const row = (a) => { const f = db.fields.find((x) => x.id === a.fieldId); return { id: a.id, fieldId: f.id, fieldName: f.name, crop: f.crop, farmerName: user(f.userId).fullName, type: a.type, date: a.date, product: a.product, quantity: a.quantity ?? null, unit: a.unit ?? null, reviewStatus: a.reviewStatus ?? null } }
    const sum = (arr, k) => arr.reduce((a, x) => a + x[k], 0), group = (arr, key, val) => {
      const o = {}; arr.forEach((x) => (o[key(x)] = (o[key(x)] || 0) + val(x))); return Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]))
    }
    const alerts = routes.find((r) => r[1].test('/alerts'))[2]().data
    return ok({
      role: eng ? 'Engineer' : 'Farmer', farmerCount: eng ? db.users.filter((u) => u.role === 'Farmer' && canSee(u.id)).length : 1,
      fieldCount: fs.length, totalDecare: sum(fs, 'areaDecare'),
      pendingQuestions: qs.filter((q) => q.status === 'Bekliyor').length, answeredQuestions: qs.filter((q) => q.status === 'Yanitlandi').length,
      activeAlerts: alerts.length, aiAnalysesLast7Days: db.analyses.filter((a) => canSee(a.userId) && a.createdAt >= h(-168)).length,
      activitiesLast30Days: acts.filter((a) => a.date >= d(-30)).length,
      decareByCrop: group(fs, (f) => f.crop, (f) => f.areaDecare), activitiesByType: group(acts.filter((a) => a.date >= d(-90)), (a) => a.type, () => 1),
      recentActivities: [...acts].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 6).map(row),
      ...(() => { const w = eng ? acts.filter((a) => !a.reviewStatus && a.date >= d(-30) && db.fields.find((x) => x.id === a.fieldId).userId !== db.me).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id) : []; return { awaitingReviewCount: w.length, awaitingReview: w.slice(0, 5).map(row) } })(),
    })
  }],
  ['GET', /^\/fields$/, () => ok(visibleFields().map(fieldDto).sort((a, b) => a.name.localeCompare(b.name, 'tr')))],
  ['GET', /^\/fields\/(\d+)$/, ([id]) => ok(fieldDto(getField(id)))],
  ['GET', /^\/fields\/(\d+)\/activities$/, ([id]) => { getField(id); return ok(db.activities.filter((a) => a.fieldId === +id).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)) }],
  ['POST', /^\/fields\/(\d+)\/activities$/, ([id], b) => {
    const f = getField(id); if (f.userId !== db.me) fail('Bu kayıt üzerinde yetkiniz yok.', 403)
    if (b.type === 'Hasat') {
      const p = rx.phi(id)
      if (p.safeHarvestDate && b.date < p.safeHarvestDate) fail(`Hasat engellendi: ilaç bekleme süresi (PHI) ${new Date(p.safeHarvestDate).toLocaleDateString('tr-TR')} tarihinde doluyor. ${p.reason ?? ''}`)
    }
    const a = { ...b, id: nextId(), fieldId: +id, createdAt: new Date().toISOString() }; db.activities.push(a); persist(); return ok(a, 'Uygulama kaydedildi.')
  }],
  ['PUT', /^\/fields\/activities\/(\d+)$/, ([id], b) => {
    const a = db.activities.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
    if (getField(a.fieldId).userId !== db.me) fail('Bu kayıt üzerinde yetkiniz yok.', 403)
    Object.assign(a, { type: b.type, date: b.date, product: b.product || null, dose: b.dose || null, note: b.note || null, photoUrl: b.photoUrl ?? null, quantity: b.quantity ?? null, unit: b.unit || null, reviewStatus: null })
    persist(); return ok(a, 'Uygulama güncellendi.')
  }],
  ['DELETE', /^\/fields\/activities\/(\d+)$/, ([id]) => {
    const a = db.activities.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
    if (getField(a.fieldId).userId !== db.me) fail('Bu kayıt üzerinde yetkiniz yok.', 403)
    db.activities = db.activities.filter((x) => x !== a); persist(); return ok(null, 'Uygulama silindi.')
  }],
  ['POST', /^\/fields\/activities\/(\d+)\/review$/, ([id], b) => {
    if (!isEng()) fail('Bu işlem için yetkiniz yok.', 403)
    const a = db.activities.find((x) => x.id === +id); if (!a || !canSee(getField(a.fieldId).userId)) fail('Kayıt bulunamadı.', 404)
    Object.assign(a, { reviewStatus: b.status, engineerNote: b.note?.trim() || a.engineerNote || null, reviewerName: me().fullName, reviewedAt: new Date().toISOString() })
    persist(); return ok(a, b.status === 'Onaylandi' ? 'Uygulama onaylandı.' : 'Görüldü olarak işaretlendi.')
  }],
  ['GET', /^\/weather\/field\/(\d+)$/, ([id]) => { const f = getField(id); return ok(weather(f.latitude, f.longitude)) }],
  ['GET', /^\/alerts$/, () => {
    let list = db.alerts.filter((a) => a.validUntil >= d(0))
    if (!isEng()) { const crops = db.fields.filter((f) => f.userId === db.me).map((f) => f.crop); list = list.filter((a) => (!a.crop || crops.includes(a.crop)) && (!a.district || a.district === me().district)) }
    const rank = { Kritik: 2, Uyari: 1, Bilgi: 0 }
    return ok(list.sort((a, b) => rank[b.severity] - rank[a.severity] || b.createdAt.localeCompare(a.createdAt)).map(alertDto))
  }],
  ['POST', /^\/alerts$/, (_, b) => {
    if (!isEng()) fail('Yetkiniz yok.', 403); if (!b.title?.trim() || !b.message?.trim()) fail('Başlık ve mesaj zorunludur.')
    const a = { ...b, id: nextId(), createdById: db.me, createdAt: new Date().toISOString() }; db.alerts.push(a); persist(); return ok(alertDto(a), 'Uyarı yayınlandı.')
  }],
  ['DELETE', /^\/alerts\/(\d+)$/, ([id]) => { db.alerts = db.alerts.filter((a) => a.id !== +id); persist(); return ok(null) }],
  ['GET', /^\/diseaseguide$/, (_, __, q) => ok(db.guide.filter((g) => !q.get('crop') || g.crop === q.get('crop')).sort((a, b) => a.crop.localeCompare(b.crop, 'tr') || a.name.localeCompare(b.name, 'tr')))],
  ['POST', /^\/calculators\/seedlings$/, (_, b) => {
    if (!(b.area > 0 && b.rowSpacingCm > 0 && b.plantSpacingCm > 0)) fail("Değerler 0'dan büyük olmalıdır.")
    const areaM2 = b.areaUnit === 'dekar' ? b.area * 1000 : b.area, per = 1 / ((b.rowSpacingCm / 100) * (b.plantSpacingCm / 100))
    const net = Math.ceil(areaM2 * per), total = Math.ceil(net * (1 + b.wastePercent / 100))
    const res = { areaM2: r2(areaM2), plantsPerM2: r2(per), netSeedlings: net, totalSeedlings: total, wasteSeedlings: total - net }
    if (b.saveToFieldId) {
      const f = getField(b.saveToFieldId)
      const line = `[${new Date().toLocaleDateString('tr-TR')}] Fide hesabı: ${b.area} ${b.areaUnit === 'dekar' ? 'da' : 'm²'}, ${b.rowSpacingCm}x${b.plantSpacingCm} cm, fire %${b.wastePercent} → net ${net.toLocaleString('tr-TR')}, toplam ${total.toLocaleString('tr-TR')} fide.`
      f.note = f.note ? f.note + '\n' + line : line; persist(); return ok(res, 'Arazi notlarına kaydedildi.')
    }
    return ok(res)
  }],
  ['POST', /^\/calculators\/fertilizer\/area$/, (_, b) => {
    const total = b.areaDecare * b.kgPerDecare, bags = Math.ceil(total / b.bagKg)
    return ok({ totalKg: r2(total), bags, lastBagKg: r2(total - (bags - 1) * b.bagKg) }, 'Toprak analizi ve uzman mühendis önerisine göre uygulayınız.')
  }],
  ['POST', /^\/calculators\/fertilizer\/nutrient$/, (_, b) => {
    if (!(b.nutrientPercent > 0 && b.nutrientPercent <= 100)) fail('Besin oranı %0-100 arası olmalıdır.')
    const per = (b.nutrientKgPerDecare * 100) / b.nutrientPercent, total = per * b.areaDecare
    return ok({ fertilizerKgPerDecare: r2(per), totalKg: r2(total), bags: Math.ceil(total / b.bagKg) }, 'Toprak analizi ve uzman mühendis önerisine göre uygulayınız.')
  }],
  ['GET', /^\/aianalyses$/, () => ok(db.analyses.filter((a) => canSee(a.userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(aiDto))],
  ['POST', /^\/aianalyses$/, (_, b) => {
    if (!b.crop) fail('Ürün seçiniz.')
    const c = analyze(b.crop, b.symptoms)
    const a = { id: nextId(), userId: db.me, fieldId: b.fieldId, crop: b.crop, symptoms: b.symptoms, photoUrl: b.photoUrl, topDiagnosis: c[0].name, confidence: c[0].confidence, candidates: c, provider: 'demo', createdAt: new Date().toISOString() }
    db.analyses.push(a); persist(); return ok(aiDto(a))
  }],
  ['GET', /^\/questions$/, () => ok(db.questions.filter((q) => canSee(q.userId)).sort((a, b) => (a.status === b.status ? b.createdAt.localeCompare(a.createdAt) : a.status === 'Bekliyor' ? -1 : 1)).map(qDto))],
  ['POST', /^\/questions$/, (_, b) => {
    if (!b.title?.trim() || !b.body?.trim()) fail('Başlık ve açıklama zorunludur.')
    const q = { ...b, id: nextId(), userId: db.me, status: 'Bekliyor', answer: null, answeredById: null, answeredAt: null, createdAt: new Date().toISOString() }
    db.questions.push(q); persist(); return ok(qDto(q), 'Sorunuz mühendise iletildi.')
  }],
  ['POST', /^\/questions\/(\d+)\/answer$/, ([id], b) => {
    const q = db.questions.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
    Object.assign(q, { answer: b.answer, status: 'Yanitlandi', answeredById: db.me, answeredAt: new Date().toISOString() }); persist(); return ok(qDto(q), 'Soru yanıtlandı.')
  }],
  ['GET', /^\/community\/posts$/, (_, __, q) => ok(db.posts.filter((p) => (!q.get('crop') || p.crop === q.get('crop')) && (!q.get('district') || p.district === q.get('district')))
    .map(postDto).sort((a, b) => (b.hasEngineerAnswer - a.hasEngineerAnswer) || b.createdAt.localeCompare(a.createdAt)))],
  ['POST', /^\/community\/posts$/, (_, b) => {
    if (!b.content?.trim()) fail('Paylaşım metni boş olamaz.')
    const p = { ...b, id: nextId(), userId: db.me, createdAt: new Date().toISOString(), replies: [] }; db.posts.push(p); persist(); return ok(postDto(p), 'Paylaşım yayınlandı.')
  }],
  ['POST', /^\/community\/posts\/(\d+)\/replies$/, ([id], b) => {
    const p = db.posts.find((x) => x.id === +id) || fail('Kayıt bulunamadı.', 404)
    p.replies.push({ id: nextId(), userId: db.me, content: b.content, isEngineerApproved: isEng(), createdAt: new Date().toISOString() }); persist(); return ok(postDto(p))
  }],
]

const rxRoutes = prescriptionRoutes({ db: () => db, ok, fail, me, isEng, canSee, user, nextId, persist, d, weather, getField, fieldDto })
const rx = rxRoutes.pop()
// Kütüphane/kayıt rotaları önce eşleşsin (login gibi aynı yolu ezenler dahil)
routes.unshift(...libraryRoutes({ db: () => db, ok, fail, me, isEng, canSee, user, nextId, persist, getField, fieldDto, refreshDerived: rx.refreshDerived }))
routes.push(...rxRoutes)
routes.push(...chatRoutes({ db: () => db, ok, fail, me, user, nextId, persist, canSee }))
routes.push(...satelliteRoutes({ ok, getField, visibleFields, user }))
routes.unshift(...planningRoutes({ db: () => db, ok, fail, me, isEng, user }))
routes.unshift(...socialRoutes({ db: () => db, ok, fail, me, user, nextId, persist, canSee }))

export async function mockRequest(method, path, body) {
  await new Promise((r) => setTimeout(r, 120))
  const [p, qs] = path.split('?')
  const q = new URLSearchParams(qs || '')
  for (const [m, re, fn] of routes) {
    const match = m === method && p.match(re)
    if (match) return fn(match.slice(1), body || {}, q)
  }
  fail(`Demo modunda desteklenmiyor: ${method} ${p}`, 404)
}

export const mockUpload = (file) => new Promise((res, rej) => {
  // Fotoğrafı küçültüp data URL olarak tutar (önizleme sunucuya yükleme yapmaz).
  const img = new Image(), url = URL.createObjectURL(file)
  img.onload = () => {
    const s = Math.min(1, 640 / Math.max(img.width, img.height)), c = document.createElement('canvas')
    c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.75))
  }
  img.onerror = () => rej(new Error('Fotoğraf okunamadı.'))
  img.src = url
})

export const resetDemo = () => { try { localStorage.removeItem(KEY) } catch { /* yok */ } location.reload() }
